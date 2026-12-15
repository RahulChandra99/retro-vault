import { items, homeCurrency } from "../store.js";
import { totals, money, marketValue, cost, netSale } from "../calc.js";
import { chart, COLORS } from "../charts.js";
import { itemRow } from "./collection.js";

export default function home(el) {
  const t = totals();
  const all = items();
  const cleanups = [];

  const gain = t.market - t.ownedCost;
  el.innerHTML = `
    <div class="spread"><h1>Your vault</h1>
      <div class="row mobile-only"><a class="chip" href="#/learn">Learn</a><a class="chip" href="#/settings">Settings</a></div>
    </div>
    <div class="tiles">
      <div class="tile"><div class="k">Owned</div><div class="v">${t.ownedCount}</div><div class="s">${t.forSale} for sale · ${t.wishlist} wanted</div></div>
      <div class="tile"><div class="k">Total spent</div><div class="v">${money(t.spent, undefined, 0)}</div><div class="s">incl. sold items</div></div>
      <div class="tile"><div class="k">Market value</div><div class="v">${money(t.market, undefined, 0)}</div><div class="s">${t.unpriced ? `${t.unpriced} item${t.unpriced > 1 ? "s" : ""} unpriced` : "everything priced"}</div></div>
      <div class="tile"><div class="k">Paper gain</div><div class="v ${gain >= 0 ? "pos" : "neg"}">${money(gain, undefined, 0)}</div><div class="s">value minus cost of what you own</div></div>
      <div class="tile"><div class="k">CeX cash now</div><div class="v">${money(t.cash, undefined, 0)}</div><div class="s">if you traded it all in</div></div>
      <div class="tile"><div class="k">Realised profit</div><div class="v ${t.realized >= 0 ? "pos" : "neg"}">${money(t.realized, undefined, 0)}</div><div class="s">from ${money(t.salesIn, undefined, 0)} in sales</div></div>
    </div>
    ${all.length ? "" : `<div class="card empty"><p><strong>Nothing here yet.</strong></p><p>Scan a game's barcode or search for a Pokemon card to start. New to this? Read a guide first.</p>
      <div class="row" style="justify-content:center"><a class="btn primary" href="#/scan">Scan a barcode</a><a class="btn" href="#/cards">Find a card</a><a class="btn" href="#/learn">Guides</a></div></div>`}
    <div class="two-col">
      <div class="card"><h3>Money in and out by month</h3><div class="chart-box"><canvas id="c-months"></canvas></div></div>
      <div class="card"><h3>Value by platform</h3><div class="chart-box"><canvas id="c-platform"></canvas></div></div>
    </div>
    <div class="two-col">
      <div class="card"><div class="spread"><h3>Most valuable</h3><a class="small" href="#/collection?sort=value">All</a></div><div class="list" id="top"></div></div>
      <div class="card"><div class="spread"><h3>Recent activity</h3><a class="small" href="#/collection">All</a></div><div class="list" id="recent"></div></div>
    </div>`;

  // monthly spend vs sales, last 12 months
  const months = [];
  const d = new Date();
  for (let i = 11; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    months.push(m.toISOString().slice(0, 7));
  }
  const spend = months.map((m) => all.filter((i) => (i.buyDate || "").startsWith(m) && i.status !== "wishlist").reduce((s, i) => s + (cost(i) || 0) * (i.qty || 1), 0));
  const sales = months.map((m) => all.filter((i) => i.status === "sold" && (i.sellDate || "").startsWith(m)).reduce((s, i) => s + (netSale(i) || 0), 0));
  cleanups.push(chart(el.querySelector("#c-months"), {
    type: "bar",
    data: {
      labels: months.map((m) => new Date(m + "-01").toLocaleDateString(undefined, { month: "short" })),
      datasets: [
        { label: "Spent", data: spend, backgroundColor: COLORS[3], borderRadius: 4 },
        { label: "Sold (net)", data: sales, backgroundColor: COLORS[2], borderRadius: 4 },
      ],
    },
    options: { scales: { y: { ticks: { callback: (v) => money(v, homeCurrency(), 0) } } }, plugins: { legend: { position: "bottom" } } },
  }));

  // value by platform
  const byP = {};
  for (const i of all.filter((x) => x.status === "owned" || x.status === "for-sale")) {
    const key = i.kind === "card" ? "Pokemon cards" : i.kind === "disc" ? "Blu-ray / DVD" : i.platform || "Other";
    byP[key] = (byP[key] || 0) + (marketValue(i) ?? cost(i) ?? 0) * (i.qty || 1);
  }
  const plat = Object.entries(byP).sort((a, b) => b[1] - a[1]).slice(0, 8);
  cleanups.push(chart(el.querySelector("#c-platform"), {
    type: "bar",
    data: { labels: plat.map((p) => p[0]), datasets: [{ data: plat.map((p) => p[1]), backgroundColor: COLORS[0], borderRadius: 4 }] },
    options: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { ticks: { callback: (v) => money(v, homeCurrency(), 0) } } } },
  }));

  const owned = all.filter((i) => i.status === "owned" || i.status === "for-sale");
  const top = [...owned].sort((a, b) => (marketValue(b) || 0) - (marketValue(a) || 0)).slice(0, 5);
  el.querySelector("#top").innerHTML = top.map(itemRow).join("") || `<div class="muted small">Log some prices to see this.</div>`;
  const recent = [...all].sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || "")).slice(0, 6);
  el.querySelector("#recent").innerHTML = recent.map(itemRow).join("") || `<div class="muted small">Nothing yet.</div>`;

  return () => cleanups.forEach((f) => f());
}
