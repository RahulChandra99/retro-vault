import { items, addPrice, homeCurrency, convert, settings } from "../store.js";
import { money } from "../calc.js";
import { links, linkButtons } from "../regions.js";
import { esc, toast } from "../util.js";
import { setDraft } from "./item.js";
import { itemRow } from "./collection.js";

const API = "https://api.tcgdex.net/v2/en";
const ui = { tab: "search", q: "", page: 1, results: [], set: null, sets: null };

async function get(path) {
  const r = await fetch(API + path);
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

// TCGdex also lists Pokemon TCG Pocket (the phone game). Those aren't real cards.
const isPocket = (id = "") => /^(A\d+[a-z]?|B\d+[a-z]?|P-[A-Z])(-|$)/.test(id);

const img = (base, q = "low") => (base ? `${base}/${q}.webp` : "");

// Cardmarket's "-holo" fields are its reverse holo prices. TCGplayer splits by print.
const TCGP_KEYS = { normal: ["normal"], holo: ["holofoil"], reverse: ["reverse-holofoil", "reverseHolofoil"], first: ["1st-edition-holofoil", "1stEditionHolofoil", "1st-edition", "1stEdition"] };

export function pricesFromCard(card, variant = "normal") {
  const out = [];
  const cm = card.pricing?.cardmarket;
  if (cm) {
    const v = variant === "reverse" ? cm["trend-holo"] ?? cm["avg30-holo"] : cm.trend ?? cm.avg30;
    if (v != null) out.push({ source: "cardmarket", value: v, cur: cm.unit || "EUR" });
  }
  const tp = card.pricing?.tcgplayer;
  if (tp) {
    const keys = [...(TCGP_KEYS[variant] || []), ...Object.keys(tp).filter((k) => tp[k] && typeof tp[k] === "object")];
    const k = keys.find((k) => tp[k]?.marketPrice != null);
    if (k) out.push({ source: "tcgplayer", value: tp[k].marketPrice, cur: tp.unit || "USD" });
  }
  return out;
}

export async function fetchCardPrices(id, variant) {
  return pricesFromCard(await get(`/cards/${encodeURIComponent(id)}`), variant);
}

export default function cards(el) {
  el.innerHTML = `
    <div class="spread"><h1>Pokemon cards</h1><a class="chip" href="#/learn/pokemon">Beginner guide</a></div>
    <div class="chips">
      ${[["search", "Search"], ["sets", "Browse sets"], ["mine", "My cards"]].map(([k, l]) => `<span class="chip ${ui.tab === k ? "on" : ""}" data-tab="${k}">${l}</span>`).join("")}
    </div>
    <div id="detail"></div>
    <div id="body"></div>
    <p class="small muted" style="margin-top:16px">Card data and prices from TCGdex, which pulls Cardmarket (EUR) and TCGplayer (USD) daily. Converted to ${homeCurrency()} at ECB rates.</p>`;

  el.querySelector(".chips").addEventListener("click", (e) => {
    const t = e.target.dataset.tab;
    if (t) { ui.tab = t; ui.set = null; cards(el); }
  });
  const body = el.querySelector("#body");
  if (ui.tab === "search") searchTab(body, el);
  if (ui.tab === "sets") setsTab(body, el);
  if (ui.tab === "mine") mineTab(body);
}

function grid(list) {
  return `<div class="cardgrid">${list.filter((c) => !isPocket(c.id)).map((c) => `<button class="pcard" data-card="${esc(c.id)}">
      ${c.image ? `<img src="${esc(img(c.image))}" alt="" loading="lazy">` : `<div style="aspect-ratio:245/342;display:grid;place-items:center;background:var(--panel-2);border-radius:6px" class="muted small">No image</div>`}
      <div class="n">${esc(c.name)}</div><div class="s">${esc(c.id)}</div></button>`).join("")}</div>`;
}

function wireGrid(root, el) {
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-card]");
    if (b) showCard(el, b.dataset.card);
  });
}

function searchTab(body, el) {
  body.innerHTML = `<form id="sf" class="row" style="margin-bottom:12px">
      <input name="q" type="search" placeholder="Card name, like Pikachu, or an id like sv08-238" value="${esc(ui.q)}" style="flex:1">
      <button class="primary" type="submit">Search</button></form>
    <div id="res">${ui.results.length ? grid(ui.results) : `<p class="muted small">Search by Pokemon name. Results come back oldest set first, open a card to see its set and price.</p>`}</div>
    <div id="more"></div>`;
  wireGrid(body.querySelector("#res"), el);
  const more = body.querySelector("#more");
  const paintMore = (n) => { more.innerHTML = n === 30 ? `<button id="mb" style="margin-top:12px;width:100%">Load more</button>` : ""; };
  if (ui.results.length) paintMore(ui.results.length % 30 === 0 ? 30 : 0);

  async function run(append) {
    const q = ui.q.trim();
    if (!q) return;
    const res = body.querySelector("#res");
    if (!append) res.innerHTML = `<p class="muted">Searching…</p>`;
    try {
      if (/^[a-z0-9.]+-[a-z0-9]+$/i.test(q) && /\d/.test(q)) {
        const c = await get(`/cards/${encodeURIComponent(q)}`).catch(() => null);
        if (c) { ui.results = [c]; res.innerHTML = grid(ui.results); paintMore(0); return; }
      }
      const page = await get(`/cards?name=${encodeURIComponent(q)}&pagination:page=${ui.page}&pagination:itemsPerPage=30`);
      ui.results = append ? [...ui.results, ...page] : page;
      res.innerHTML = ui.results.length ? grid(ui.results) : `<p class="muted">No cards called that. Check the spelling.</p>`;
      paintMore(page.length);
    } catch {
      res.innerHTML = `<p class="muted">Couldn't reach TCGdex. Try again in a minute.</p>`;
    }
  }
  body.querySelector("#sf").addEventListener("submit", (e) => { e.preventDefault(); ui.q = e.target.q.value; ui.page = 1; run(false); });
  more.addEventListener("click", (e) => { if (e.target.id === "mb") { ui.page++; run(true); } });
}

async function setsTab(body, el) {
  if (ui.set) {
    body.innerHTML = `<button class="ghost" id="back">← All sets</button><p class="muted">Loading set…</p>`;
    body.querySelector("#back").addEventListener("click", () => { ui.set = null; setsTab(body, el); });
    try {
      const s = await get(`/sets/${encodeURIComponent(ui.set)}`);
      body.innerHTML = `<button class="ghost" id="back">← All sets</button>
        <div class="row" style="margin:10px 0">${s.logo ? `<img src="${esc(s.logo)}.webp" alt="" style="height:50px">` : ""}<div><h2 style="margin:0">${esc(s.name)}</h2>
        <div class="small muted">${esc(s.serie?.name || "")} · ${esc(s.releaseDate || "")} · ${s.cardCount?.official ?? "?"} cards, ${s.cardCount?.total ?? "?"} with secret rares</div></div></div>
        <div id="sg">${grid(s.cards || [])}</div>`;
      body.querySelector("#back").addEventListener("click", () => { ui.set = null; setsTab(body, el); });
      wireGrid(body.querySelector("#sg"), el);
    } catch { body.innerHTML += `<p class="muted">Couldn't load that set.</p>`; }
    return;
  }
  body.innerHTML = `<input id="sfilter" type="search" placeholder="Filter sets" style="margin-bottom:12px"><div id="sl"><p class="muted">Loading sets…</p></div>`;
  try {
    ui.sets ||= (await get("/sets")).filter((s) => !isPocket(s.id)).reverse();
  } catch { body.querySelector("#sl").innerHTML = `<p class="muted">Couldn't reach TCGdex.</p>`; return; }
  const paint = (f = "") => {
    const list = ui.sets.filter((s) => s.name.toLowerCase().includes(f.toLowerCase()));
    body.querySelector("#sl").innerHTML = `<div class="setgrid">${list.map((s) => `<button class="setbtn" data-set="${esc(s.id)}">
      ${s.logo ? `<img src="${esc(s.logo)}.webp" alt="" loading="lazy">` : `<div style="height:44px"></div>`}<div>${esc(s.name)}</div><div class="s">${esc(s.id)} · ${s.cardCount?.official ?? "?"} cards</div></button>`).join("")}</div>`;
  };
  paint();
  body.querySelector("#sfilter").addEventListener("input", (e) => paint(e.target.value));
  body.querySelector("#sl").addEventListener("click", (e) => {
    const b = e.target.closest("[data-set]");
    if (b) { ui.set = b.dataset.set; setsTab(body, el); }
  });
}

function mineTab(body) {
  const mine = items().filter((i) => i.kind === "card" || i.kind === "sealed");
  body.innerHTML = `<div class="row" style="margin-bottom:12px"><button class="primary" id="refresh">Refresh card prices</button>
      <a class="btn" href="#/collection?kind=card">Open in Collection</a></div>
    <div class="card" style="padding:4px 12px"><div class="list">${mine.map(itemRow).join("") || `<div class="empty">No cards yet. Search for one and add it.</div>`}</div></div>`;
  body.querySelector("#refresh").addEventListener("click", async (e) => {
    const btn = e.target;
    const todo = mine.filter((i) => i.tcgdexId && i.status !== "sold");
    if (!todo.length) return toast("No cards linked to TCGdex yet");
    btn.disabled = true;
    let n = 0;
    for (const it of todo) {
      btn.textContent = `Refreshing ${++n} of ${todo.length}…`;
      try {
        const ps = await fetchCardPrices(it.tcgdexId, it.variant);
        let rec = it;
        for (const p of ps) rec = addPrice(rec, p.source, p.value, p.cur);
      } catch {}
    }
    toast(`Updated ${todo.length} card${todo.length > 1 ? "s" : ""}`);
  });
}

async function showCard(el, id) {
  const box = el.querySelector("#detail");
  box.innerHTML = `<div class="card"><p class="muted">Loading card…</p></div>`;
  box.scrollIntoView({ behavior: "smooth", block: "start" });
  let c;
  try { c = await get(`/cards/${encodeURIComponent(id)}`); } catch { box.innerHTML = `<div class="card muted">Couldn't load that card.</div>`; return; }
  const variants = Object.entries(c.variants || {}).filter(([, v]) => v).map(([k]) => ({ normal: "normal", holo: "holo", reverse: "reverse", firstEdition: "first" }[k])).filter(Boolean);
  const vLabel = { normal: "Normal", holo: "Holo", reverse: "Reverse holo", first: "1st Edition" };
  const owned = items().filter((i) => i.tcgdexId === c.id);
  const number = `${c.localId}/${c.set?.cardCount?.official ?? "?"}`;

  const priceRows = (variants.length ? variants : ["normal"]).map((v) => {
    const ps = pricesFromCard(c, v);
    return `<tr><td>${vLabel[v]}</td>${["cardmarket", "tcgplayer"].map((src) => {
      const p = ps.find((x) => x.source === src);
      return `<td class="r">${p ? `${money(p.value, p.cur)}<div class="small muted">${money(convert(p.value, p.cur))}</div>` : "–"}</td>`;
    }).join("")}</tr>`;
  }).join("");

  box.innerHTML = `<div class="card"><div class="two-col">
      <div>${c.image ? `<img src="${esc(img(c.image, "high"))}" alt="" style="width:100%;max-width:320px;border-radius:12px;display:block;margin:0 auto">` : ""}</div>
      <div>
        <div class="spread"><h2 style="margin-top:0">${esc(c.name)}</h2><button class="ghost" id="close">✕</button></div>
        <p class="muted">${esc(c.set?.name || "")} · ${esc(number)} · ${esc(c.rarity || "")}</p>
        ${owned.length ? `<p><span class="badge for-sale">You own ${owned.length}</span></p>` : ""}
        <table class="ptable"><tr><td class="muted">Variant</td><td class="r muted">Cardmarket trend</td><td class="r muted">TCGplayer market</td></tr>${priceRows}</table>
        ${linkButtons(links(settings().region, `${c.name} ${c.localId}`, { card: true }))}
        <div class="row" style="margin-top:10px">
          <select id="v" style="width:auto">${(variants.length ? variants : ["normal"]).map((v) => `<option value="${v}">${vLabel[v]}</option>`).join("")}</select>
          <button class="primary" id="add">Add to vault</button>
          <button id="want">Wishlist</button>
        </div>
      </div></div></div>`;

  box.querySelector("#close").addEventListener("click", () => { box.innerHTML = ""; });
  const go = (status) => {
    const variant = box.querySelector("#v").value;
    const at = new Date().toISOString();
    setDraft({
      kind: "card", status, title: c.name, set: c.set?.name || "", number, rarity: c.rarity || "", variant,
      condition: "Near Mint", tcgdexId: c.id, image: c.image ? img(c.image, "high") : "", platform: "Pokemon TCG",
      prices: pricesFromCard(c, variant).map((p) => ({ ...p, date: at })),
    });
    location.hash = "#/item/new";
  };
  box.querySelector("#add").addEventListener("click", () => go("owned"));
  box.querySelector("#want").addEventListener("click", () => go("wishlist"));
}
