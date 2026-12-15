import { items } from "../store.js";
import { money, marketValue, cashValue, cost, profit } from "../calc.js";
import { esc } from "../util.js";

export const KINDS = { game: "Game", console: "Console", accessory: "Accessory", card: "Pokemon card", sealed: "Sealed product", disc: "Blu-ray / DVD" };
export const STATUSES = { owned: "Owned", "for-sale": "For sale", sold: "Sold", wishlist: "Wishlist" };
const ICON = { game: "▣", console: "▲", accessory: "◎", card: "◆", sealed: "▦", disc: "◉" };

export function itemRow(i) {
  const v = i.status === "sold" ? null : marketValue(i);
  const p = profit(i);
  const thumb = i.image ? `<img class="thumb" src="${esc(i.image)}" alt="" loading="lazy">` : `<div class="thumb">${ICON[i.kind] || "▣"}</div>`;
  const sub = [i.kind === "card" ? i.set : i.platform, i.edition, i.condition, i.qty > 1 ? `x${i.qty}` : ""].filter(Boolean).map(esc).join(" · ");
  const right =
    i.status === "sold"
      ? `<div>${money(i.sellPrice, i.sellCur)}</div><div class="small ${p >= 0 ? "pos" : "neg"}">${p == null ? "" : (p >= 0 ? "+" : "") + money(p)}</div>`
      : `<div>${v == null && cashValue(i) != null ? `<span class="small muted">CeX cash</span> ${money(cashValue(i))}` : money(v)}</div><div class="small ${p == null ? "muted" : p >= 0 ? "pos" : "neg"}">${p == null ? (cost(i) != null ? "paid " + money(cost(i)) : "") : (p >= 0 ? "+" : "") + money(p)}</div>`;
  return `<a class="li" href="#/item/${encodeURIComponent(i.id)}">${thumb}
    <div class="main"><div class="t">${esc(i.title || "Untitled")}</div><div class="sub">${sub} ${i.status !== "owned" ? `<span class="badge ${i.status}">${STATUSES[i.status]}</span>` : ""}</div></div>
    <div class="num">${right}</div></a>`;
}

const SORTS = {
  recent: ["Recently changed", (a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "")],
  value: ["Value high to low", (a, b) => (marketValue(b) || 0) - (marketValue(a) || 0)],
  profit: ["Profit high to low", (a, b) => (profit(b) ?? -1e9) - (profit(a) ?? -1e9)],
  name: ["Name A to Z", (a, b) => (a.title || "").localeCompare(b.title || "")],
};

// Kept outside the view so a background sync re-render doesn't reset filters.
const state = { kind: "all", status: "active", sort: "recent", q: "" };

export default function collection(el, { query }) {
  for (const k of ["kind", "status", "sort"]) if (query.get(k)) state[k] = query.get(k);

  el.innerHTML = `
    <div class="spread"><h1>Collection</h1><a class="btn primary" href="#/item/new">+ Add</a></div>
    <input id="q" type="search" placeholder="Search your collection" style="margin-bottom:10px" value="${esc(state.q)}">
    <div class="chips" id="kinds"></div>
    <div class="chips" id="statuses"></div>
    <div class="spread" style="margin-bottom:6px"><span class="muted small" id="count"></span>
      <select id="sort" style="width:auto;padding:6px 10px;font-size:13px">${Object.entries(SORTS).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join("")}</select></div>
    <div class="card" style="padding:4px 12px"><div class="list" id="list"></div></div>`;

  const kinds = { all: "All", game: "Games", console: "Consoles", accessory: "Accessories", card: "Cards", sealed: "Sealed", disc: "Discs" };
  const statuses = { active: "In collection", ...STATUSES, all: "Everything" };

  function paint() {
    el.querySelector("#kinds").innerHTML = Object.entries(kinds).map(([k, v]) => `<span class="chip ${state.kind === k ? "on" : ""}" data-kind="${k}">${v}</span>`).join("");
    el.querySelector("#statuses").innerHTML = Object.entries(statuses).map(([k, v]) => `<span class="chip ${state.status === k ? "on" : ""}" data-status="${k}">${v}</span>`).join("");
    el.querySelector("#sort").value = state.sort;
    const q = state.q.toLowerCase();
    const list = items()
      .filter((i) => state.kind === "all" || i.kind === state.kind)
      .filter((i) => state.status === "all" || (state.status === "active" ? i.status === "owned" || i.status === "for-sale" : i.status === state.status))
      .filter((i) => !q || [i.title, i.platform, i.set, i.barcode, i.notes].join(" ").toLowerCase().includes(q))
      .sort(SORTS[state.sort][1]);
    el.querySelector("#count").textContent = `${list.length} item${list.length === 1 ? "" : "s"}`;
    el.querySelector("#list").innerHTML = list.map(itemRow).join("") || `<div class="empty">Nothing matches.</div>`;
  }

  el.querySelector("#kinds").addEventListener("click", (e) => { const k = e.target.dataset.kind; if (k) { state.kind = k; paint(); } });
  el.querySelector("#statuses").addEventListener("click", (e) => { const s = e.target.dataset.status; if (s) { state.status = s; paint(); } });
  el.querySelector("#sort").addEventListener("change", (e) => { state.sort = e.target.value; paint(); });
  el.querySelector("#q").addEventListener("input", (e) => { state.q = e.target.value; paint(); });
  paint();
}
