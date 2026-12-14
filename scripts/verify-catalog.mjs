import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => fs.readFileSync(path.join(root, file));
const files = new Set(["/"]);
const index = read("index.html").toString();
const app = read("app.js").toString();
const sandbox = { window: {} };
vm.runInNewContext(read("catalog.js").toString(), sandbox, { filename: "catalog.js" });

const { APP_CATALOG: catalog, orderAppCatalog } = sandbox.window;
assert.ok(Array.isArray(catalog) && catalog.length, "The app catalog must contain apps");
assert.equal(Number(index.match(/data-total-count>(\d+)</)?.[1]), catalog.length, "The homepage count must match the catalog");

for (const name of ["styles.css", "catalog.js", "app.js"]) {
  const source = [...index.matchAll(/(?:src|href)="(\/[^"]+)"/g)]
    .map((match) => match[1])
    .find((url) => url.startsWith(`/${name}?v=`));
  assert.ok(source, `The homepage must load a versioned ${name}`);
  files.add(source);
}

const ids = new Set();
const storeUrls = new Set();
const storePatterns = {
  googlePlay: /^https:\/\/play\.google\.com\/store\/apps\/details\?id=[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/,
  appStore: /^https:\/\/apps\.apple\.com\/us\/app\/[a-z0-9-]+\/id\d+$/
};
for (const entry of catalog) {
  for (const key of ["id", "name", "category", "description", "icon", "screenshot", "screenshotAlt", "accent"]) {
    assert.ok(typeof entry[key] === "string" && entry[key].trim(), `${entry.id || "Unknown app"} needs ${key}`);
  }
  assert.ok(!ids.has(entry.id), `Duplicate app ID ${entry.id}`);
  ids.add(entry.id);
  assert.ok(!entry.orientation || entry.orientation === "landscape", `Invalid preview orientation for ${entry.id}`);

  for (const [kind, asset] of [["icons", entry.icon], ["screenshots", entry.screenshot]]) {
    assert.match(asset, new RegExp(`^/assets/${kind}/[a-z0-9-]+\\.(?:webp|png|jpg)$`));
    assert.ok(read(asset.slice(1)).length, `Missing image for ${entry.id}`);
  }
  files.add(entry.icon);
  files.add(entry.screenshotVersion ? `${entry.screenshot}?v=${entry.screenshotVersion}` : entry.screenshot);

  for (const kind of ["support", "privacy"]) {
    const url = entry[`${kind}Url`];
    if (!url) continue;
    assert.match(url, new RegExp(`^/[a-z0-9-]+/${kind}/$`), `${entry.id} needs a public ${kind} route`);
    assert.ok(read(`${url.slice(1)}index.html`).length, `Missing ${kind} page for ${entry.id}`);
    files.add(url);
  }

  if (entry.stores) {
    assert.ok(Object.keys(entry.stores).length, `Empty store list for ${entry.id}`);
    for (const [store, url] of Object.entries(entry.stores)) {
      assert.ok(storePatterns[store]?.test(url), `${entry.id} needs a public ${store} product URL`);
      assert.ok(!storeUrls.has(url), `Duplicate store URL ${url}`);
      storeUrls.add(url);
    }
  }
}

const orderSource = app.match(/const featuredOrder = \[([\s\S]*?)\];/)?.[1] || "";
const renderedIds = [...orderSource.matchAll(/"([a-z0-9-]+)"/g)].map((match) => match[1]);
assert.equal(renderedIds.length, ids.size, "Every app must render once");
assert.deepEqual(new Set(renderedIds), ids, "The featured order must contain every catalog ID");
const ordered = [...orderAppCatalog(catalog, renderedIds)];
const releaseCount = catalog.filter((entry) => entry.stores).length;
assert.ok(ordered.slice(0, releaseCount).every((entry) => entry.stores), "Released apps must render first");
assert.ok(ordered.slice(releaseCount).every((entry) => !entry.stores), "Coming-soon apps must follow released apps");
assert.doesNotMatch([index, app, read("catalog.js")].join("\n"), /testflight|closed test|apps\/testing/i);
assert.match(app, /Google Play · Coming soon/);
assert.match(index, /mailto:italianbrosco@proton\.me/);

if (process.argv[2]) {
  const base = process.argv[2];
  const urls = [...files];
  for (let offset = 0; offset < urls.length; offset += 8) {
    await Promise.all(urls.slice(offset, offset + 8).map(async (url) => {
      const response = await fetch(new URL(url, base), { signal: AbortSignal.timeout(15000) });
      assert.ok(response.ok, `${url} returned HTTP ${response.status}`);
      const filename = url.endsWith("/") ? `${url.slice(1)}index.html` : url.slice(1).split("?")[0];
      const body = Buffer.from(await response.arrayBuffer());
      assert.ok(body.equals(read(filename)), `The served ${url} differs from the verified catalog files`);
    }));
  }
}

const googlePlay = catalog.filter((entry) => entry.stores?.googlePlay).length;
const appStore = catalog.filter((entry) => entry.stores?.appStore).length;
console.log(`Verified ${catalog.length} app tiles, ${googlePlay} public Google Play links, and ${appStore} public App Store links.`);
