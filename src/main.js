import "./style.css";
import { $, $$, toast } from "./util.js";
import { onChange, onSync, syncNow, syncState, syncCode, loadFx } from "./store.js";
import home from "./views/home.js";
import collection from "./views/collection.js";
import item from "./views/item.js";
import scan from "./views/scan.js";
import consoles from "./views/consoles.js";
import cards from "./views/cards.js";
import learn from "./views/learn.js";
import settings from "./views/settings.js";

const ROUTES = { "": home, collection, item, scan, consoles, cards, learn, settings };
let cleanup = null;
let current = null;

function parse() {
  const [path, query] = location.hash.replace(/^#\/?/, "").split("?");
  const [name, ...rest] = path.split("/");
  return { name, args: rest.map(decodeURIComponent), query: new URLSearchParams(query || "") };
}

export function render() {
  const route = parse();
  const view = ROUTES[route.name] || home;
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
  current = route;
  // Fresh element each time so listeners from the last view don't pile up.
  const old = $("#view");
  const el = old.cloneNode(false);
  old.replaceWith(el);
  cleanup = view(el, route) || null;
  const navName = route.name === "item" ? "collection" : route.name || "home";
  $$("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === navName));
}

// Re-render on data changes, except on views with live inputs, which manage
// their own refresh (re-rendering would wipe what you're typing).
const LIVE = new Set(["item", "scan", "settings"]);
onChange(() => { if (!LIVE.has(current?.name)) render(); });

function paintSync() {
  const pill = $("#sync-pill");
  if (!syncCode()) { pill.innerHTML = `<a href="#/settings">Sync off</a>`; pill.className = "sync-pill off"; return; }
  const label = { syncing: "Syncing…", idle: "Synced", error: "Sync failed", off: "Sync off", offline: "Offline, will sync later", auth: "Sign in to sync" }[syncState.status];
  pill.textContent = label;
  pill.title = syncState.error || (syncState.at ? `Last sync ${syncState.at.toLocaleTimeString()}` : "");
  pill.className = `sync-pill ${syncState.status}`;
}
onSync(paintSync);
// The status pill is hidden on phones, so a lapsed login needs a toast.
let warnedAuth = false;
onSync(() => {
  if (syncState.status === "auth" && !warnedAuth) {
    warnedAuth = true;
    toast("Saved on this phone. Reload the app and sign in to Netlify to sync.");
  }
  if (syncState.status === "idle") warnedAuth = false;
});

window.addEventListener("hashchange", render);
window.addEventListener("online", () => syncNow());
window.addEventListener("offline", () => {
  toast("You're offline. Everything still saves on this device.");
  if (syncCode()) { syncState.status = "offline"; paintSync(); }
});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") syncNow(); });

render();
paintSync();
loadFx();
syncNow();

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register("/sw.js").then(() => {
    // Load the barcode scanner code once while online so the service worker
    // caches it. Otherwise the first scan at a car boot with no signal fails.
    if (navigator.onLine) setTimeout(() => { import("@zxing/browser"); import("@zxing/library"); }, 4000);
  }).catch(() => {});
}
