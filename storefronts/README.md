# Italian Bros storefronts

Use these galleries to review the media customers see on the live [Apple App Store](https://apps.apple.com/us/developer/austin-ciminillo/id6789995676) and [Google Play](https://play.google.com/store/apps/developer?id=Italian+Bros+Co&hl=en_US&gl=US) listings. Each gallery links to the storefront and its manifest with source URLs, dimensions, file hashes, device slots, and display order.

The inventory covers 8 apps across 8 Apple App Store and 6 Google Play listings. It includes 133 images from the U.S. storefronts and the published versions’ English (U.S.) device placements. Each gallery shows its verification date.

| App | Snapshot | App Store | Google Play |
| --- | --- | --- | --- |
| CalcSpace | [Media and placements](https://github.com/italianbrosco/calcspace-support/tree/main/storefront) | [Live listing](https://apps.apple.com/us/app/calcspace/id6789995674) | [Live listing](https://play.google.com/store/apps/details?id=com.multicalc.multiCalc&hl=en_US&gl=US) |
| Deal Analyzer Suite | [Media and placements](https://github.com/italianbrosco/deal-analyzer-support/tree/main/storefront) | [Live listing](https://apps.apple.com/us/app/deal-analyzer-suite/id6790182110) | [Live listing](https://play.google.com/store/apps/details?id=com.theitalians.dealanalyzer&hl=en_US&gl=US) |
| Dicey Dice: 3D Dice Roller | [Media and placements](./dicey-dice/README.md) | [Live listing](https://apps.apple.com/us/app/dicey-dice-3d-dice-roller/id6805211632) | — |
| Dream Journal: AI Analyzer | [Media and placements](https://github.com/italianbrosco/dream-journal-support/tree/main/storefront) | [Live listing](https://apps.apple.com/us/app/dream-journal-ai-analyzer/id6798083909) | [Live listing](https://play.google.com/store/apps/details?id=com.italianbrosco.dreamjournalai&hl=en_US&gl=US) |
| Mortgage Calculator Suite | [Media and placements](https://github.com/italianbrosco/mortgage-calculator-support/tree/main/storefront) | [Live listing](https://apps.apple.com/us/app/mortgage-calculator-suite/id6790174039) | [Live listing](https://play.google.com/store/apps/details?id=com.theitalians.mortgagecalculator&hl=en_US&gl=US) |
| Mustard Seed Church | [Media and placements](./mustard-seed-church/README.md) | [Live listing](https://apps.apple.com/us/app/mustard-seed-church/id6805641084) | [Live listing](https://play.google.com/store/apps/details?id=com.mustardseedchurch.mascoutah&hl=en_US&gl=US) |
| PT Airman | [Media and placements](./pt-airman/README.md) | [Live listing](https://apps.apple.com/us/app/pt-airman/id6804261545) | — |
| Real or AI: Daily Challenge | [Media and placements](./real-or-ai/README.md) | [Live listing](https://apps.apple.com/us/app/real-or-ai-daily-challenge/id6799536279) | [Live listing](https://play.google.com/store/apps/details?id=com.italianbros.realorai&hl=en_US&gl=US) |

## Keep snapshots current

1. Before editing a storefront or reusing a listing asset, fetch the latest branch and open the app's gallery and manifest. Verify the exact bundle ID or package, live listing, locale, and device slot. Compare the signed-out product page with the provider's published state.
2. Use the latest public storefront as the baseline for the requested change. Carry forward the confirmed artwork and order of every placement outside the requested edit. Keep candidate art and review submissions in the release workspace while they are pending.
3. When the change appears to customers, or when you find a live change made elsewhere, refresh the gallery in the same release follow-through. Save the publicly delivered files in the matching store, locale, and slot directories. Update the manifest with the actual source URLs, one-based positions, dimensions, SHA-256 hashes, public carousel order, and verification date. Update the gallery links and remove superseded files from the current snapshot so history records the old set.
4. Check the current storefront again. Review any visual or ordering differences and verify the repo files before committing and pushing the refresh. When a provider exposes staged media, use the signed-out listing to decide what belongs in the published snapshot. If a device placement needs more evidence, record the confirmed public order and the placement that still needs verification.

Use the approved upload files for storefront submissions. Apple's CDN can render a different file encoding from the original upload. Preserve the device and locale placement recorded in the manifest when preparing an authorized release.

### Apple App Store

Match the current product page's version to an iOS release in App Store Connect. Read every published localization and screenshot and preview set for that version, including size-specific iPhone and iPad slots. Confirm the web gallery order from the public page. Capture the live store icon, featured artwork, and link preview where present. For a published App Preview, record its slot, position, poster and official playback link with the other media. Give verified custom product pages and event media their own URLs and identifiers. [Apple App Store Connect API](https://developer.apple.com/documentation/appstoreconnectapi)

### Google Play

Compare the public icon, feature graphic, and ordered carousel to Main store listing in Play Console. Read the package-scoped [listing locales](https://developers.google.com/android-publisher/api-ref/rest/v3/edits.listings/list) and [ordered image slots](https://developers.google.com/android-publisher/api-ref/rest/v3/edits.images/list) for device-specific placements. Confirm the assets against public media IDs or bytes before using that placement data. Include the official URL and display position of any live promo video. For a published custom listing or experiment, check the intended audience's live storefront and record the listing URL and targeting alongside the media.

### Verify a snapshot

From a checkout of this repository, pass the manifest path from the repo that owns the app's gallery.

```sh
python3 storefronts/verify.py --live /path/to/app/storefront/manifest.json
```

Run the command without `--live` for a local file and position check. With `--live` it also compares the public gallery order, the visible media IDs, and the public Apple release version. Check size-specific placements and targeted variants with the providers when updating them.
