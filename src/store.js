import { now, uid, sha256Hex, debounce } from "./util.js";
import { REGIONS } from "./regions.js";

// Everything lives in one document: items (games, consoles, cards...), watch
// (logged prices for the console ladder) and settings. Every record carries
// updatedAt, and sync merges record by record so phone and PC edits don't
// clobber each other.
const DATA_KEY = "rv:data:v1";
const CODE_KEY = "rv:sync-code";
const FX_KEY = "rv:fx";

export const PRICE_SOURCES = {
  "cex-sell": { label: "CeX sells for", market: true },
  "cex-cash": { label: "CeX cash trade-in", market: false },
  "cex-voucher": { label: "CeX voucher trade-in", market: false },
  "ebay-sold": { label: "eBay sold", market: true },
  pricecharting: { label: "PriceCharting", market: true },
  cardmarket: { label: "Cardmarket trend", market: true },
  tcgplayer: { label: "TCGplayer market", market: true },
  other: { label: "Other", market: true },
};

const DEFAULT_SETTINGS = { region: "uk", ebayFeePct: 13, postage: 3.5, updatedAt: "" };

function blank() {
  return { items: [], watch: [], settings: { ...DEFAULT_SETTINGS } };
}

let data = load();
const listeners = new Set();

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(DATA_KEY));
    if (d && Array.isArray(d.items)) return { ...blank(), ...d, settings: { ...DEFAULT_SETTINGS, ...d.settings } };
  } catch {}
  return blank();
}

function persist() {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
  listeners.forEach((fn) => fn());
  scheduleSync();
}

export const onChange = (fn) => listeners.add(fn);

// ---- items ----
export const items = () => data.items.filter((i) => !i.deleted);
export const getItem = (id) => data.items.find((i) => i.id === id && !i.deleted);

export function saveItem(item) {
  const rec = { ...item, id: item.id || uid(), createdAt: item.createdAt || now(), updatedAt: now() };
  const idx = data.items.findIndex((i) => i.id === rec.id);
  if (idx >= 0) data.items[idx] = rec;
  else data.items.push(rec);
  persist();
  return rec;
}

export function deleteItem(id) {
  const it = data.items.find((i) => i.id === id);
  if (!it) return;
  // Tombstone instead of removing, so the delete wins on the other device too.
  Object.assign(it, { deleted: true, updatedAt: now() });
  persist();
}

export function addPrice(item, source, value, cur, date) {
  const prices = [...(item.prices || []), { source, value, cur, date: date || now() }];
  return saveItem({ ...item, prices });
}

// ---- console ladder prices ----
export const watchFor = (id) => data.watch.find((w) => w.id === id);
export function logWatch(id, value, cur) {
  const existing = watchFor(id) || { id, prices: [] };
  const rec = { ...existing, prices: [...existing.prices, { value, cur, date: now() }], updatedAt: now() };
  data.watch = [...data.watch.filter((w) => w.id !== id), rec];
  persist();
}

// ---- settings ----
export const settings = () => data.settings;
export function saveSettings(patch) {
  data.settings = { ...data.settings, ...patch, updatedAt: now() };
  persist();
}
export const homeCurrency = () => (REGIONS[data.settings.region] || REGIONS.uk).currency;

export function exportJSON() {
  return JSON.stringify(data, null, 2);
}
export function importJSON(text) {
  const d = JSON.parse(text);
  if (!d || !Array.isArray(d.items)) throw new Error("Not a Retro Vault backup");
  data = mergeDocs(data, d);
  persist();
}

// ---- merge ----
function mergeRecords(a = [], b = []) {
  const m = new Map();
  for (const r of [...a, ...b]) {
    const cur = m.get(r.id);
    if (!cur || (r.updatedAt || "") > (cur.updatedAt || "")) m.set(r.id, r);
  }
  return [...m.values()];
}

export function mergeDocs(local, remote) {
  return {
    items: mergeRecords(local.items, remote.items),
    watch: mergeRecords(local.watch, remote.watch),
    settings:
      (remote.settings?.updatedAt || "") > (local.settings?.updatedAt || "")
        ? { ...DEFAULT_SETTINGS, ...remote.settings }
        : local.settings,
  };
}

// ---- sync ----
export const syncCode = () => localStorage.getItem(CODE_KEY);
export const syncState = { status: "off", at: null, error: null };
const syncListeners = new Set();
export const onSync = (fn) => syncListeners.add(fn);
const setSync = (patch) => { Object.assign(syncState, patch); syncListeners.forEach((fn) => fn()); };

export function newSyncCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const chars = [...bytes].map((b) => alphabet[b % 32]).join("");
  return `RV-${chars.match(/.{4}/g).join("-")}`;
}

export function setSyncCode(code) {
  if (code) localStorage.setItem(CODE_KEY, code.trim().toUpperCase());
  else localStorage.removeItem(CODE_KEY);
  setSync({ status: code ? "idle" : "off", error: null });
}

let syncing = null;
export async function syncNow() {
  const code = syncCode();
  if (!code) return;
  if (syncing) return syncing;
  if (!navigator.onLine) { setSync({ status: "offline" }); return; }
  syncing = (async () => {
    setSync({ status: "syncing", error: null });
    try {
      const key = await sha256Hex(code);
      const headers = { "x-sync-key": key, "content-type": "application/json" };
      const r = await fetch("/api/sync", { headers });
      // The site sits behind Netlify's login. When that session lapses the API
      // answers 401 (or a login page), so say so instead of a vague failure.
      if (r.status === 401 || !(r.headers.get("content-type") || "").includes("json")) {
        setSync({ status: "auth", error: "Netlify login expired" });
        return;
      }
      if (!r.ok) throw new Error(`fetch ${r.status}`);
      const remote = await r.json();
      const merged = mergeDocs(data, remote);
      data = merged;
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
      listeners.forEach((fn) => fn());
      const w = await fetch("/api/sync", { method: "PUT", headers, body: JSON.stringify(merged) });
      if (!w.ok) throw new Error(`save ${w.status}`);
      setSync({ status: "idle", at: new Date() });
    } catch (e) {
      setSync({ status: "error", error: e.message });
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}

const scheduleSync = debounce(() => syncNow(), 2500);
if (syncCode()) syncState.status = "idle";

// ---- currency ----
// Rates are EUR-based from frankfurter.dev (ECB data), refreshed once a day.
let fx = JSON.parse(localStorage.getItem(FX_KEY) || "null");
export async function loadFx() {
  if (fx && fx.fetched === new Date().toISOString().slice(0, 10)) return;
  try {
    const r = await fetch("https://api.frankfurter.dev/v1/latest?from=EUR&to=GBP,USD,INR,AUD");
    const j = await r.json();
    fx = { rates: { EUR: 1, ...j.rates }, date: j.date, fetched: new Date().toISOString().slice(0, 10) };
    localStorage.setItem(FX_KEY, JSON.stringify(fx));
    listeners.forEach((fn) => fn());
  } catch {}
}
export const fxInfo = () => fx;

export function convert(value, from, to = homeCurrency()) {
  if (value == null) return null;
  if (!from || from === to) return value;
  if (!fx) return null;
  const a = fx.rates[from], b = fx.rates[to];
  if (!a || !b) return null;
  return (value / a) * b;
}
