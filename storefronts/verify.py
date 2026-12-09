#!/usr/bin/env python3
"""Check a storefront manifest and optionally compare its public listing."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import Request, urlopen


class ListingPage(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.metadata = {}
        self.screenshots = []
        self.feed(html)

    def handle_starttag(self, tag, attributes):
        values = dict(attributes)
        if tag == "meta" and "property" in values and "content" in values:
            self.metadata[values["property"]] = values["content"]
        if tag == "img" and re.fullmatch(r"Screenshot [0-9]+ of [0-9]+", values.get("alt", "")):
            self.screenshots.append(play_asset_id(values["src"]))


def fetch(url):
    request = Request(url, headers={"User-Agent": "Mozilla/5.0", "Accept-Language": "en-US,en;q=0.9"})
    with urlopen(request, timeout=25) as response:
        return response.read().decode("utf-8")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def placement_assets(listing, slot):
    return [
        asset
        for placement in listing["placements"] if placement["slot"] == slot
        for asset in placement["assets"]
    ]


def verify_files(manifest, listing):
    root = manifest.parent.resolve()
    indexed_assets = {}
    for group in listing["placements"]:
        assets = group["assets"]
        require(assets, f"{group['slot']} is empty")
        for position, asset in enumerate(assets, 1):
            name = asset["file"]
            file = (root / name).resolve()
            require(file.is_relative_to(root) and name not in indexed_assets, f"Invalid or repeated file {name}")
            require(position == asset["position"], f"Unexpected position for {name}")
            require(sha256(file.read_bytes()).hexdigest() == asset["sha256"], f"Checksum changed for {name}")
            indexed_assets[name] = asset
    for gallery in listing["webGalleryOrder"]:
        require(all(name in indexed_assets for name in gallery["files"]), f"Unknown file in {gallery['device']} order")
    return indexed_assets


def apple_screenshot_id(artwork):
    return artwork["template"].split("/thumb/", 1)[1].split("/{w}", 1)[0]


def apple_artwork_url(artwork):
    return artwork["template"].format(
        w=artwork["width"], h=artwork["height"], c=artwork["crop"], f="png"
    )


def check_apple(listing, indexed, html):
    item = re.search(r'<script type="application/json" id="serialized-server-data"[^>]*>(.*?)</script>', html, re.S)
    require(item, "The App Store product page format changed")
    page = json.loads(item[1])["data"][0]["data"]
    require(urlsplit(page["canonicalURL"]).path.endswith("/id" + listing["appId"]), "Different Apple app ID")
    lookup = "https://itunes.apple.com/lookup?" + urlencode(
        {"id": listing["appId"], "country": listing["country"].lower()}
    )
    software = json.loads(fetch(lookup))["results"]
    version = next((item["version"] for item in software if str(item.get("trackId")) == listing["appId"]), None)
    require(version == listing["version"], f"Live App Store version is {version}")

    actual = {"app-icon": apple_artwork_url(page["lockup"]["icon"]),
              "share-preview": ListingPage(html).metadata.get("og:image")}
    header = (page.get("uber") or {}).get("artwork")
    if header:
        actual["product-page-header"] = apple_artwork_url(header)
    for slot in ("app-icon", "share-preview", "product-page-header"):
        saved = [asset["sourceUrl"] for asset in placement_assets(listing, slot)]
        require(saved == ([actual[slot]] if slot in actual else []), f"App Store {slot} changed")

    devices = {"phone": "iPhone", "pad": "iPad"}
    web = {}
    for key, shelf in page["shelfMapping"].items():
        if key.startswith("product_media_"):
            device = devices[shelf["contentsMetadata"]["platform"]["appPlatform"]]
            items = shelf["items"]
            require(all("screenshot" in item for item in items), f"{device} App Store gallery now has other media")
            web[device] = [apple_screenshot_id(item["screenshot"]) for item in items]
    expected = {
        gallery["device"]: [indexed[name]["storefrontId"] for name in gallery["files"]]
        for gallery in listing["webGalleryOrder"]
    }
    require(web == expected, "App Store gallery media or order changed")


def play_asset_id(url):
    return urlsplit(url).path.split("=", 1)[0]


def check_play(listing, indexed, html):
    page = ListingPage(html)
    params = parse_qs(urlsplit(page.metadata.get("og:url", "")).query)
    require(params.get("id") == [listing["packageName"]], "Different Google Play package")
    require(re.search(r">\s*Install\s*<", html), "Google Play install is absent from the selected storefront")
    expected_order = [
        play_asset_id(indexed[name]["sourceUrl"])
        for gallery in listing["webGalleryOrder"]
        for name in gallery["files"]
    ]
    require(page.screenshots == expected_order, "Google Play gallery media or order changed")

    item = re.search(r"AF_initDataCallback\(\{key: 'ds:5'.*?\bdata:", html, re.S)
    require(item, "The Google Play product page format changed")
    data, _ = json.JSONDecoder().raw_decode(html[item.end():].lstrip())
    fields = data[1][2]
    # The product payload includes the feature graphic even without a video.
    actual = {"icon": fields[95][0][3][2], "featureGraphic": fields[96][0][3][2]}
    for slot, url in actual.items():
        saved = [play_asset_id(asset["sourceUrl"]) for asset in placement_assets(listing, slot)]
        require(saved == [play_asset_id(url)], f"Google Play {slot} changed")


def verify(path, live):
    doc = json.loads(path.read_text(encoding="utf-8"))
    require(doc["schemaVersion"] == 1, "Unsupported storefront manifest version")
    count = 0
    for listing in doc["listings"]:
        assets = verify_files(path, listing)
        count += len(assets)
        if live:
            check, hostname = {
                "app-store": (check_apple, "apps.apple.com"),
                "google-play": (check_play, "play.google.com"),
            }[listing["store"]]
            url = urlsplit(listing["url"])
            require(url.scheme == "https" and url.netloc == hostname, f"Unexpected storefront URL {listing['url']}")
            check(listing, assets, fetch(listing["url"]))
    print(f"{doc['app']}: {count} files verified" + (" and public media/order matched" if live else ""))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Also compare the public listing")
    parser.add_argument("manifests", nargs="+", type=Path)
    args = parser.parse_args()
    with ThreadPoolExecutor(max_workers=4) as pool:
        checks = [(path, pool.submit(verify, path, args.live)) for path in args.manifests]
        failed = False
        for path, future in checks:
            try:
                future.result()
            except Exception as error:
                print(f"{path}: {error}")
                failed = True
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(main())
