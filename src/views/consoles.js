import { CONSOLES, TIERS } from "../data/consoles.js";
import { watchFor, logWatch, settings, homeCurrency, convert } from "../store.js";
import { money } from "../calc.js";
import { links, linkButtons } from "../regions.js";
import { esc, num, toast, fmtDate } from "../util.js";
import { setDraft } from "./item.js";

const ui = { sort: "price", kind: "all", open: null };

function lastPrice(id) {
  const w = watchFor(id);
  const p = w?.prices?.[w.prices.length - 1];
  return p ? { ...p, home: convert(p.value, p.cur) } : null;
}

export default function consoles(el) {
  const s = settings();
  const rows = CONSOLES.filter((c) => ui.kind === "all" || c.kind === ui.kind).map((c) => ({ ...c, price: lastPrice(c.id) }));
  const sorters = {
    price: (a, b) => (b.price?.home ?? -1) - (a.price?.home ?? -1) || b.tier - a.tier,
    tier: (a, b) => b.tier - a.tier || a.year - b.year,
    year: (a, b) => a.year - b.year,
  };
  rows.sort(sorters[ui.sort]);
  const max = Math.max(1, ...rows.map((r) => r.price?.home || 0));
  const priced = rows.filter((r) => r.price).length;

  el.innerHTML = `
    <h1>Console ladder</h1>
    <p class="muted">Every major retro console, ranked. The tier is a rough guide to what a working loose console costs. Tap one, check CeX or eBay sold, and log the price you see. Your logged prices drive the ranking and stay synced.</p>
    <div class="chips">
      ${[["price", "Your prices, high to low"], ["tier", "Tier, high to low"], ["year", "Oldest first"]].map(([k, l]) => `<span class="chip ${ui.sort === k ? "on" : ""}" data-sort="${k}">${l}</span>`).join("")}
    </div>
    <div class="chips">
      ${[["all", "All"], ["home", "Home"], ["handheld", "Handheld"], ["addon", "Add-ons"]].map(([k, l]) => `<span class="chip ${ui.kind === k ? "on" : ""}" data-kind="${k}">${l}</span>`).join("")}
    </div>
    <p class="small muted">${priced} of ${rows.length} priced by you. Tiers: ${Object.entries(TIERS).map(([k, v]) => `<span class="tier t${k}">${v}</span>`).join(" ")}</p>
    <div class="card ladder" style="padding:4px 12px">${rows.map((c) => `
      <details class="console" data-id="${c.id}" ${ui.open === c.id ? "open" : ""}>
        <summary>
          <div class="spread"><div><strong>${esc(c.name)}</strong> <span class="tier t${c.tier}">${TIERS[c.tier]}</span><div class="small muted">${esc(c.maker)} · ${c.year}</div></div>
          <div class="num" style="text-align:right">${c.price ? `<div>${money(c.price.home)}</div><div class="small muted">${fmtDate(c.price.date)}</div>` : `<span class="small muted">not priced</span>`}</div></div>
          ${c.price ? `<div class="bar" style="width:${(c.price.home / max) * 100}%;margin-top:6px"></div>` : ""}
        </summary>
        <div class="body">
          <p>${esc(c.check)}</p>
          ${linkButtons(links(s.region, `${c.name.split(" / ")[0].replace(/\(.*\)/, "")} console`))}
          <form class="row log" data-id="${c.id}" style="margin-top:8px">
            <input name="v" inputmode="decimal" placeholder="Price you saw (${homeCurrency()})" style="flex:1;min-width:140px">
            <button type="submit">Log price</button>
            <button type="button" class="ghost" data-own="${c.id}">I own one</button>
          </form>
          ${(watchFor(c.id)?.prices || []).length > 1 ? `<p class="small muted" style="margin-top:8px">History: ${watchFor(c.id).prices.slice(-6).map((p) => `${money(p.value, p.cur, 0)} (${fmtDate(p.date)})`).join(", ")}</p>` : ""}
        </div>
      </details>`).join("")}
    </div>`;

  el.addEventListener("click", (e) => {
    const sort = e.target.dataset.sort, kind = e.target.dataset.kind, own = e.target.dataset.own;
    if (sort) { ui.sort = sort; consolesRerender(el); }
    if (kind) { ui.kind = kind; consolesRerender(el); }
    if (own) {
      const c = CONSOLES.find((x) => x.id === own);
      setDraft({ kind: "console", title: c.name, platform: c.name, condition: "Loose" });
      location.hash = "#/item/new";
    }
  });
  el.querySelectorAll("details").forEach((d) => d.addEventListener("toggle", () => { if (d.open) ui.open = d.dataset.id; }));
  el.querySelectorAll("form.log").forEach((f) =>
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = num(f.v.value);
      if (v == null) return;
      ui.open = f.dataset.id;
      logWatch(f.dataset.id, v, homeCurrency()); // triggers a re-render via onChange
      toast("Logged");
    })
  );
}

function consolesRerender(el) {
  const fresh = el.cloneNode(false);
  el.replaceWith(fresh);
  consoles(fresh);
}
