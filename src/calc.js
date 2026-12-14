import { convert, homeCurrency, items } from "./store.js";
import { SYMBOLS } from "./regions.js";

export function money(v, cur = homeCurrency(), dp) {
  if (v == null || !Number.isFinite(v)) return "–";
  const s = SYMBOLS[cur] ?? cur + " ";
  const d = dp ?? (Math.abs(v) >= 1000 ? 0 : 2);
  const sign = v < 0 ? "-" : "";
  return `${sign}${s}${Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })}`;
}

// Latest snapshot from any of the given sources, converted to home currency.
// Same-day ties go to whichever source is listed first.
export function latest(item, sources) {
  const ps = (item.prices || []).filter((p) => sources.includes(p.source));
  if (!ps.length) return null;
  const rank = (p) => [p.date.slice(0, 10), -sources.indexOf(p.source), p.date];
  const better = (a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
  const p = ps.reduce((a, b) => (better(b, a) ? b : a));
  return { ...p, home: convert(p.value, p.cur) };
}

// Real sales beat shop shelf prices when both were logged the same day.
const MARKET = ["ebay-sold", "pricecharting", "cardmarket", "tcgplayer", "cex-sell", "other"];
export const marketValue = (item) => latest(item, MARKET)?.home ?? null;
export const cashValue = (item) => latest(item, ["cex-cash"])?.home ?? null;

export const cost = (item) => convert(item.buyPrice ?? null, item.buyCur);
export function netSale(item) {
  if (item.sellPrice == null) return null;
  return convert(item.sellPrice - (item.sellFees || 0), item.sellCur);
}
export function profit(item) {
  if (item.status === "sold") {
    const n = netSale(item);
    return n == null ? null : n - (cost(item) || 0);
  }
  const m = marketValue(item);
  return m == null || cost(item) == null ? null : m - cost(item);
}

export function totals() {
  const all = items();
  const owned = all.filter((i) => i.status === "owned" || i.status === "for-sale");
  const sold = all.filter((i) => i.status === "sold");
  const sum = (arr, f) => arr.reduce((s, i) => s + (f(i) || 0), 0);
  return {
    ownedCount: owned.reduce((s, i) => s + (i.qty || 1), 0),
    spent: sum(all.filter((i) => i.status !== "wishlist"), (i) => (cost(i) || 0) * (i.qty || 1)),
    ownedCost: sum(owned, (i) => (cost(i) || 0) * (i.qty || 1)),
    market: sum(owned, (i) => (marketValue(i) || 0) * (i.qty || 1)),
    cash: sum(owned, (i) => (cashValue(i) || 0) * (i.qty || 1)),
    unpriced: owned.filter((i) => marketValue(i) == null).length,
    realized: sum(sold, (i) => profit(i)),
    salesIn: sum(sold, netSale),
    forSale: all.filter((i) => i.status === "for-sale").length,
    wishlist: all.filter((i) => i.status === "wishlist").length,
  };
}

// eBay vs CeX: what actually lands in your pocket.
export function sellOptions({ cexCash, cexVoucher, ebaySold, feePct, postage }) {
  const out = [];
  if (cexCash != null) out.push({ label: "CeX cash", net: cexCash, note: "Instant, in store" });
  if (cexVoucher != null) out.push({ label: "CeX voucher", net: cexVoucher, note: "Only spendable at CeX" });
  if (ebaySold != null) {
    const net = ebaySold * (1 - feePct / 100) - postage;
    out.push({ label: "eBay", net, note: `${feePct}% fees and ${money(postage)} postage taken off` });
  }
  return out.sort((a, b) => b.net - a.net);
}
