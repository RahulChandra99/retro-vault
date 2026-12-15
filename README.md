# Retro Vault

A collection tracker for retro games and Pokemon cards that runs on my iPhone and my PC from the same data. Scan a game's barcode at a car boot sale, check what CeX would pay, log it, and see the whole collection's value and my real buy/sell profit on the Home screen.

![Retro Vault home screen](docs/screenshot.jpg)

## What it does

- **Barcode scanner.** Uses the phone camera (ZXing) to read EAN/UPC codes, looks the title up, and opens CeX, PriceCharting and eBay sold listings for it. You type in the CeX sell, cash and voucher prices and it tells you whether CeX cash, CeX voucher or eBay (after fees and postage) puts the most in your pocket.
- **Blu-ray and DVD flips.** Film barcodes are spotted as discs automatically (format from the title: Blu-ray, 4K UHD, 3D, DVD). Type the price on the charity shop sticker and it says whether the CeX voucher clears a simple rule of thumb: 4x the sticker under £1, 3x up to £10, 2.5x above that. Buying one adds it with the sticker price already filled in.
- **Price history.** Every price you log is a dated snapshot, so each item gets its own chart over time.
- **Ledger.** What you paid, where, when. Mark things for sale or sold with fees, and the Home screen shows realised profit, paper gain and money in and out per month.
- **Console ladder.** 31 retro consoles with what to check before buying each one, a rough price tier, and your own logged prices ranking them high to low.
- **Pokemon cards.** Search or browse every set via TCGdex, with live Cardmarket and TCGplayer prices converted to your currency. Add cards by variant, condition and grade, and refresh prices in one tap.
- **Guides.** A beginner guide to retro collecting and one to Pokemon cards, built into the app.
- **Works offline.** After one visit with signal, the app, the guides and the scanner all work with none. Anything you add saves on the phone and syncs when you're back online. Barcode title lookup and card prices need a connection.
- **Sync.** No account. Create a private sync code on one device, type it on the other.

## Why CeX prices are typed in, not fetched

CeX's API sits behind Cloudflare and blocks anything that isn't a real browser on their own site. Scraping around that would break weekly and isn't fair on them. So the app deep-links straight to the CeX product page by barcode (CeX uses the barcode as the product id for most games) and you copy three numbers across. It takes a few seconds and it never breaks.

## Running it

```bash
npm install
npx netlify-cli dev
```

That serves the app on http://localhost:8888 with the two serverless functions:

- `netlify/functions/upc.mjs` turns a barcode into a title through UPCitemdb's free tier (100 lookups a day, cached in Netlify Blobs). It has to be server-side because UPCitemdb's CORS only allows its own site.
- `netlify/functions/sync.mjs` stores one JSON document per sync code in Netlify Blobs. The browser sends a SHA-256 of the code, never the code itself.

`npm run dev` runs the front end alone, without barcode lookup or sync.

To use it on an iPhone, open the deployed site in Safari, then Share and Add to Home Screen. The camera needs HTTPS, so it won't scan over plain http on your local network.

## How it's built

Vanilla JS and Vite, no framework. Chart.js for charts. Data lives in localStorage and syncs by merging record by record on `updatedAt`, with deletes kept as tombstones so they reach the other device.

Built with Claude Code. I designed what it does and how it should work, and tested it against the real APIs. See [NOTES-AI.md](NOTES-AI.md) for what the AI got wrong along the way and how each thing was caught.
