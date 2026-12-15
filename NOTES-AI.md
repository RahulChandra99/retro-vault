# Notes on building this with AI

What Claude Code generated, what was wrong with it, how it was found, and how it was fixed.

## CeX has no usable API from outside
The first plan was to call CeX's `wss2.cex.uk.webuy.io/v3/boxes` endpoint for live prices. A test request from the command line came back as a Cloudflare "you have been blocked" page with a 403. Rather than fight it, the app links to CeX by barcode and asks for the three prices. Lesson: test the data source before designing a feature around it.

## UPCitemdb works with curl but not in a browser
The barcode lookup returned results fine from curl, but its `Access-Control-Allow-Origin` header only allows `www.upcitemdb.com`. Found by checking the response headers before writing any front-end code. Fixed with a small Netlify function that proxies the lookup and caches results so the 100-a-day limit lasts.

## TCGdex mixes in Pokemon TCG Pocket
Browsing sets showed things like "A3b" and "Eevee Grove" next to real sets. Those are from the phone game TCG Pocket, not physical cards. Found by looking at the set grid in the browser. Fixed by filtering out set ids matching the Pocket pattern (`A1`, `B2a`, `P-A`...), checked against the full set list.

## Cardmarket's "-holo" price fields
TCGdex returns Cardmarket fields like `trend` and `trend-holo`. For a holo-only card the `-holo` price was almost double. Those fields are Cardmarket's reverse holo prices, so the app uses `trend` for normal and holo cards and `trend-holo` only for reverse holos.

## "Market value" picked the wrong price
With CeX's shelf price and an eBay sold price both logged at the same moment, the value shown was the CeX one, because the code just took the latest by timestamp and they tied. eBay sold is closer to what something's actually worth. Found by reading the item page after a test scan. Fixed by ranking same-day prices by source: eBay sold, then PriceCharting, then card market prices, then CeX.

## Event listeners piling up
Each re-render called the view function again on the same element, so click handlers stacked. On the console ladder "I own one" would have fired several times after a few syncs. Fixed in the router by swapping in a fresh element for every render.

## Layout bugs only visible in the browser
- A global `button { display: inline-flex }` rule put set logos beside their names instead of above.
- Long titles in the two-column panels pushed the grid wider than the screen. CSS grid children default to `min-width: auto`, so they needed `min-width: 0`.
Both were spotted in screenshots, not in code review.

## Offline mode was broken twice over
The first service worker looked fine in code review. Tested properly (headless Chrome, load once, cut the network, reload) the app came up blank. Two separate bugs:
- The worker only takes control after the first page load, so the main script and stylesheet were never cached. Only files fetched later, like the barcode scanner, were. Fixed by reading `index.html` at install time and caching every `/assets/` file it references.
- Even then, cached files didn't match. The server sends `Vary: Origin`, module scripts are requested with an `Origin` header, and the precached copies were stored without one. Fixed with `ignoreVary: true` on cache lookups.
It also used to cache whatever came back, which would have saved Netlify's login page as the app. Now only real 200 responses are kept.

The in-app browser used for the other tests doesn't support service workers at all, so none of this showed up there. Lesson: test offline in a real browser with the network actually off.

## Still untested
The camera scanner itself, and offline mode on iOS Safari (tested offline in desktop Chrome only). The browser used for testing has no camera, so ZXing decoding has only been exercised through the manual barcode box. First real test is on the iPhone.
