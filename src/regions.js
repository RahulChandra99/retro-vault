// CeX runs a separate site per country. Prices on each are in local currency.
export const REGIONS = {
  uk: { label: "United Kingdom", cex: "uk.webuy.com", ebay: "www.ebay.co.uk", currency: "GBP" },
  ie: { label: "Ireland", cex: "ie.webuy.com", ebay: "www.ebay.ie", currency: "EUR" },
  in: { label: "India", cex: "in.webuy.com", ebay: "www.ebay.com", currency: "INR" },
  au: { label: "Australia", cex: "au.webuy.com", ebay: "www.ebay.com.au", currency: "AUD" },
  es: { label: "Spain", cex: "es.webuy.com", ebay: "www.ebay.es", currency: "EUR" },
  pt: { label: "Portugal", cex: "pt.webuy.com", ebay: "www.ebay.com", currency: "EUR" },
  nl: { label: "Netherlands", cex: "nl.webuy.com", ebay: "www.ebay.nl", currency: "EUR" },
  us: { label: "United States (no CeX)", cex: "uk.webuy.com", ebay: "www.ebay.com", currency: "USD" },
};

export const SYMBOLS = { GBP: "£", EUR: "€", USD: "$", INR: "₹", AUD: "A$" };

const q = (s) => encodeURIComponent(s.trim());

export function links(region, query, { barcode, card, disc } = {}) {
  const r = REGIONS[region] || REGIONS.uk;
  const out = [];
  if (barcode) out.push({ label: "CeX (barcode)", url: `https://${r.cex}/product-detail?id=${q(barcode)}` });
  if (query) {
    out.push({ label: "CeX search", url: `https://${r.cex}/search?stext=${q(query)}` });
    if (!card && !disc) out.push({ label: "PriceCharting", url: `https://www.pricecharting.com/search-products?type=prices&q=${q(query)}` });
    out.push({ label: "eBay sold", url: `https://${r.ebay}/sch/i.html?_nkw=${q(query)}&LH_Sold=1&LH_Complete=1` });
    if (card) {
      out.push({ label: "Cardmarket", url: `https://www.cardmarket.com/en/Pokemon/Products/Search?searchString=${q(query)}` });
      out.push({ label: "TCGplayer", url: `https://www.tcgplayer.com/search/pokemon/product?q=${q(query)}` });
    }
  } else if (barcode && !disc) {
    out.push({ label: "PriceCharting", url: `https://www.pricecharting.com/search-products?type=prices&q=${q(barcode)}` });
  }
  return out;
}

export function linkButtons(list) {
  return `<div class="links">${list
    .map((l) => `<a class="chip link" href="${l.url}" target="_blank" rel="noopener noreferrer">${l.label} ↗</a>`)
    .join("")}</div>`;
}
