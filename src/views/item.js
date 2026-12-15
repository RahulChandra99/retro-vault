import { getItem, saveItem, deleteItem, addPrice, homeCurrency, settings, PRICE_SOURCES, convert } from "../store.js";
import { money, latest, sellOptions, marketValue, cost, profit } from "../calc.js";
import { links, linkButtons, SYMBOLS } from "../regions.js";
import { chart, COLORS } from "../charts.js";
import { esc, num, today, toast, fmtDate } from "../util.js";
import { KINDS, STATUSES } from "./collection.js";
import { CONSOLES } from "../data/consoles.js";
import { fetchCardPrices } from "./cards.js";

let draft = null;
export const setDraft = (d) => { draft = d; };

const CONDITIONS = {
  game: ["Loose", "Boxed (no manual)", "CIB", "Sealed"],
  console: ["Loose", "Boxed", "CIB", "Sealed"],
  accessory: ["Loose", "Boxed", "Sealed"],
  card: ["Near Mint", "Lightly Played", "Moderately Played", "Heavily Played", "Damaged", "Graded"],
  sealed: ["Sealed", "Opened"],
  disc: ["Complete", "Missing slipcover or extras", "Disc only", "Sealed"],
};
export const DISC_FORMATS = ["Blu-ray", "4K UHD", "3D Blu-ray", "DVD"];
const SOURCE_CUR = { cardmarket: "EUR", tcgplayer: "USD", pricecharting: "USD" };

const opt = (vals, sel) => vals.map((v) => { const [k, l] = Array.isArray(v) ? v : [v, v]; return `<option value="${esc(k)}" ${k === sel ? "selected" : ""}>${esc(l)}</option>`; }).join("");
const curOpts = (sel) => opt(Object.keys(SYMBOLS), sel);

export default function item(el, { args }) {
  const isNew = args[0] === "new";
  const existing = isNew ? null : getItem(args[0]);
  if (!isNew && !existing) { el.innerHTML = `<div class="empty">That item doesn't exist any more. <a href="#/collection">Back</a></div>`; return; }
  const home = homeCurrency();
  let it = existing || { kind: "game", status: "owned", qty: 1, buyDate: today(), buyCur: home, region: "PAL", ...(draft || {}) };
  draft = null;
  const cleanups = [];

  function paint() {
    cleanups.splice(0).forEach((f) => f());
    const k = it.kind;
    const isCard = k === "card";
    const sold = it.status === "sold";
    const query = isCard ? [it.title, it.number, it.set].filter(Boolean).join(" ") : [it.title, it.platform].filter(Boolean).join(" ");
    const mv = marketValue(it);
    const p = profit(it);

    el.innerHTML = `
      <a href="#/collection" class="muted small">← Collection</a>
      <div class="spread"><h1>${isNew ? "Add item" : esc(it.title || "Untitled")}</h1></div>
      ${!isNew ? `<div class="tiles" style="grid-template-columns:repeat(3,1fr)">
        <div class="tile"><div class="k">Paid</div><div class="v">${money(cost(it))}</div></div>
        <div class="tile"><div class="k">${sold ? "Sold (net)" : "Market"}</div><div class="v">${sold ? money(convert((it.sellPrice ?? 0) - (it.sellFees || 0), it.sellCur)) : money(mv)}</div></div>
        <div class="tile"><div class="k">${sold ? "Profit" : "Gain"}</div><div class="v ${p == null ? "" : p >= 0 ? "pos" : "neg"}">${p == null ? "–" : money(p)}</div></div>
      </div>` : ""}
      ${it.image ? `<img src="${esc(it.image)}" alt="" style="max-height:220px;max-width:100%;border-radius:10px;margin-bottom:12px;display:block">` : ""}
      ${query ? `<div class="card" style="padding:10px 14px"><div class="small muted">Check prices</div>${linkButtons(links(settings().region, query, { barcode: it.barcode, card: isCard, disc: k === "disc" }))}</div>` : ""}
      <form id="f" autocomplete="off">
        <fieldset><legend>What is it</legend><div class="form">
          <label>Type<select name="kind">${opt(Object.entries(KINDS), k)}</select></label>
          <label>Status<select name="status">${opt(Object.entries(STATUSES), it.status)}</select></label>
          <label class="full">Title<input name="title" required value="${esc(it.title)}" placeholder="${isCard ? "Charizard ex" : k === "disc" ? "Twin Peaks: From Z to A" : "Pokemon Yellow"}"></label>
          ${k === "disc" ? `
            <label>Format<select name="platform">${opt(DISC_FORMATS, it.platform || "Blu-ray")}</select></label>
            <label>Edition<input name="edition" value="${esc(it.edition)}" placeholder="Steelbook, Arrow, Criterion..."></label>
            <label>Condition<select name="condition">${opt(CONDITIONS.disc, it.condition)}</select></label>
            <label>Barcode<input name="barcode" inputmode="numeric" value="${esc(it.barcode)}"></label>`
          : isCard ? `
            <label>Set<input name="set" value="${esc(it.set)}"></label>
            <label>Number<input name="number" value="${esc(it.number)}" placeholder="125/165"></label>
            <label>Variant<select name="variant">${opt([["normal", "Normal"], ["holo", "Holo"], ["reverse", "Reverse holo"], ["first", "1st Edition"], ["other", "Other"]], it.variant || "normal")}</select></label>
            <label>Rarity<input name="rarity" value="${esc(it.rarity)}"></label>
            <label>Condition<select name="condition">${opt(CONDITIONS.card, it.condition || "Near Mint")}</select></label>
            <label>Grade<input name="grade" value="${esc(it.grade)}" placeholder="PSA 9, or blank if raw"></label>`
          : `
            <label>Platform<input name="platform" list="platforms" value="${esc(it.platform)}" placeholder="${k === "sealed" ? "Pokemon TCG" : "Game Boy"}"></label>
            <label>Region<select name="region">${opt(["PAL", "NTSC-U", "NTSC-J", "Other"], it.region || "PAL")}</select></label>
            <label>Condition<select name="condition">${opt(CONDITIONS[k] || CONDITIONS.game, it.condition)}</select></label>
            <label>Barcode<input name="barcode" inputmode="numeric" value="${esc(it.barcode)}"></label>`}
          <label>Quantity<input name="qty" type="number" min="1" inputmode="numeric" value="${it.qty || 1}"></label>
        </div></fieldset>

        <fieldset><legend>Bought</legend><div class="form">
          <label>Price paid (each)<input name="buyPrice" inputmode="decimal" value="${it.buyPrice ?? ""}"></label>
          <label>Currency<select name="buyCur">${curOpts(it.buyCur || home)}</select></label>
          <label>Date<input name="buyDate" type="date" value="${esc(it.buyDate)}"></label>
          <label>From<input name="buyFrom" value="${esc(it.buyFrom)}" placeholder="CeX, car boot, eBay..."></label>
        </div></fieldset>

        ${it.status === "sold" || it.status === "for-sale" ? `
        <fieldset><legend>${sold ? "Sold" : "Selling"}</legend><div class="form">
          ${sold ? `
            <label>Sold for<input name="sellPrice" inputmode="decimal" value="${it.sellPrice ?? ""}"></label>
            <label>Fees and postage<input name="sellFees" inputmode="decimal" value="${it.sellFees ?? ""}"></label>
            <label>Date<input name="sellDate" type="date" value="${esc(it.sellDate || today())}"></label>
            <label>Sold on<input name="sellTo" value="${esc(it.sellTo)}" placeholder="eBay, CeX cash, Vinted..."></label>
            <label>Currency<select name="sellCur">${curOpts(it.sellCur || home)}</select></label>`
          : `<label>Asking price<input name="askPrice" inputmode="decimal" value="${it.askPrice ?? ""}"></label>
             <label>Listed on<input name="sellTo" value="${esc(it.sellTo)}"></label>`}
        </div></fieldset>` : ""}

        ${!isCard ? `
        <fieldset><legend>CeX prices today (optional, ${SYMBOLS[home] || home})</legend><div class="form" style="grid-template-columns:1fr 1fr 1fr">
          <label>They sell<input name="cexSell" inputmode="decimal"></label>
          <label>Cash<input name="cexCash" inputmode="decimal"></label>
          <label>Voucher<input name="cexVoucher" inputmode="decimal"></label>
        </div></fieldset>` : ""}

        <label>Notes<textarea name="notes" rows="2">${esc(it.notes)}</textarea></label>
        <div class="row" style="margin-bottom:18px">
          <button class="primary" type="submit">${isNew ? "Add to vault" : "Save"}</button>
          ${!isNew ? `<button type="button" class="danger ghost" id="del">Delete</button>` : ""}
        </div>
      </form>

      ${!isNew ? `
      <div class="card"><div class="spread"><h3>Price history</h3>${it.tcgdexId ? `<button id="refresh" class="chip">Refresh from TCGdex</button>` : ""}</div>
        ${(it.prices || []).length ? `<div class="chart-box"><canvas id="c-hist"></canvas></div>` : `<p class="muted small">No prices logged yet. Open CeX or eBay sold above, then log what you see.</p>`}
        <form id="pf" class="row" style="margin-top:10px">
          <select name="source" style="flex:2;min-width:140px">${opt(Object.entries(PRICE_SOURCES).map(([k, v]) => [k, v.label]), isCard ? "cardmarket" : "ebay-sold")}</select>
          <input name="value" inputmode="decimal" placeholder="Price" style="flex:1;min-width:80px" required>
          <select name="cur" style="width:90px">${curOpts(isCard ? "EUR" : home)}</select>
          <button type="submit">Log</button>
        </form>
        ${(it.prices || []).length ? `<table class="ptable" style="margin-top:10px">${[...it.prices].reverse().slice(0, 12).map((p) => `<tr><td>${fmtDate(p.date)}</td><td>${esc(PRICE_SOURCES[p.source]?.label || p.source)}</td><td class="r">${money(p.value, p.cur)}</td></tr>`).join("")}</table>` : ""}
      </div>
      ${!sold ? `<div class="card"><h3>Best way to sell it</h3><div id="opts"></div></div>` : ""}` : ""}
      <datalist id="platforms">${CONSOLES.map((c) => `<option value="${esc(c.name)}">`).join("")}<option value="Pokemon TCG"></datalist>`;

    const f = el.querySelector("#f");
    // Type and status change which fields exist, so repaint with what's typed so far.
    f.kind.addEventListener("change", () => { it = { ...it, ...read(f), condition: undefined }; paint(); });
    f.status.addEventListener("change", () => { it = { ...it, ...read(f) }; paint(); });
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const vals = read(f);
      let rec = saveItem({ ...it, ...vals });
      const quick = [["cex-sell", num(f.cexSell?.value)], ["cex-cash", num(f.cexCash?.value)], ["cex-voucher", num(f.cexVoucher?.value)]].filter(([, v]) => v != null);
      for (const [s, v] of quick) rec = addPrice(rec, s, v, home);
      toast(isNew ? "Added" : "Saved");
      if (isNew) location.hash = `#/item/${rec.id}`;
      else { it = rec; paint(); }
    });
    el.querySelector("#del")?.addEventListener("click", () => {
      if (confirm(`Delete "${it.title}"? This removes it from every synced device.`)) { deleteItem(it.id); location.hash = "#/collection"; }
    });

    const pf = el.querySelector("#pf");
    if (pf) {
      pf.source.addEventListener("change", () => { pf.cur.value = SOURCE_CUR[pf.source.value] || home; });
      pf.addEventListener("submit", (e) => {
        e.preventDefault();
        const v = num(pf.value.value);
        if (v == null) return;
        it = addPrice(getItem(it.id), pf.source.value, v, pf.cur.value);
        toast("Price logged");
        paint();
      });
    }
    el.querySelector("#refresh")?.addEventListener("click", async (e) => {
      e.target.disabled = true;
      try {
        const ps = await fetchCardPrices(it.tcgdexId, it.variant);
        let rec = getItem(it.id);
        for (const p of ps) rec = addPrice(rec, p.source, p.value, p.cur);
        it = rec;
        toast(ps.length ? "Prices updated" : "No prices listed for this card");
        paint();
      } catch { toast("Couldn't reach TCGdex"); e.target.disabled = false; }
    });

    const hist = el.querySelector("#c-hist");
    if (hist) cleanups.push(historyChart(hist, it));

    const optsEl = el.querySelector("#opts");
    if (optsEl) {
      const s = settings();
      const g = (src) => latest(it, [src])?.home ?? null;
      const ebay = g("ebay-sold") ?? g("pricecharting") ?? g("cardmarket") ?? g("tcgplayer");
      const os = sellOptions({ cexCash: g("cex-cash"), cexVoucher: g("cex-voucher"), ebaySold: ebay, feePct: s.ebayFeePct, postage: s.postage });
      optsEl.innerHTML = os.length
        ? os.map((o) => `<div class="option"><div><div>${o.label}</div><div class="small muted">${esc(o.note)}</div></div><div class="net">${money(o.net)}</div></div>`).join("") +
          `<p class="small muted" style="margin-top:8px">eBay figure uses the latest eBay sold or market price you logged. Change fees in Settings.</p>`
        : `<p class="muted small">Log a CeX cash or voucher price and an eBay sold price to compare.</p>`;
    }
  }

  paint();
  return () => cleanups.forEach((f) => f());
}

function read(f) {
  const v = (n) => (f[n] ? f[n].value.trim() : undefined);
  const out = {
    kind: v("kind"), status: v("status"), title: v("title"), qty: Math.max(1, parseInt(v("qty")) || 1),
    buyPrice: num(v("buyPrice")), buyCur: v("buyCur"), buyDate: v("buyDate"), buyFrom: v("buyFrom"), notes: v("notes"),
  };
  for (const n of ["platform", "edition", "region", "condition", "barcode", "set", "number", "variant", "rarity", "grade", "sellDate", "sellTo", "sellCur"]) if (f[n]) out[n] = v(n);
  for (const n of ["sellPrice", "sellFees", "askPrice"]) if (f[n]) out[n] = num(v(n));
  return out;
}

function historyChart(canvas, it) {
  const ps = [...(it.prices || [])].sort((a, b) => a.date.localeCompare(b.date));
  const days = [...new Set(ps.map((p) => p.date.slice(0, 10)))];
  const sources = [...new Set(ps.map((p) => p.source))];
  return chart(canvas, {
    type: "line",
    data: {
      labels: days.map((d) => fmtDate(d)),
      datasets: sources.map((s, i) => ({
        label: PRICE_SOURCES[s]?.label || s,
        data: days.map((d) => {
          const p = ps.filter((x) => x.source === s && x.date.startsWith(d)).pop();
          return p ? convert(p.value, p.cur) : null;
        }),
        borderColor: COLORS[i % COLORS.length], backgroundColor: COLORS[i % COLORS.length], spanGaps: true, tension: 0.25, pointRadius: 3,
      })),
    },
    options: { plugins: { legend: { position: "bottom" } }, scales: { y: { ticks: { callback: (v) => money(v, homeCurrency(), 0) } } } },
  });
}
