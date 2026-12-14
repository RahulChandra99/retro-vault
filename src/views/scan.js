import { items, addPrice, getItem, settings, homeCurrency } from "../store.js";
import { links, linkButtons, SYMBOLS } from "../regions.js";
import { money, sellOptions } from "../calc.js";
import { esc, num, toast } from "../util.js";
import { setDraft } from "./item.js";
import { CONSOLES } from "../data/consoles.js";

const SCANS_KEY = "rv:scans";
const recentScans = () => JSON.parse(localStorage.getItem(SCANS_KEY) || "[]");
function remember(scan) {
  const list = [scan, ...recentScans().filter((s) => s.code !== scan.code)].slice(0, 25);
  localStorage.setItem(SCANS_KEY, JSON.stringify(list));
}

function guessPlatform(title = "") {
  const t = title.toLowerCase();
  const byLength = [...CONSOLES].sort((a, b) => b.name.length - a.name.length);
  for (const c of byLength) {
    for (const n of c.name.toLowerCase().replace(/\(.*\)/, "").split(" / ")) {
      const re = new RegExp(`\\b${n.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
      if (re.test(t)) return c.name;
    }
  }
  if (t.includes("playstation 2") || t.includes("ps2")) return "PlayStation 2";
  if (t.includes("gamecube")) return "GameCube";
  return "";
}

export default function scan(el) {
  let controls = null;
  let reader = null;

  el.innerHTML = `
    <h1>Scan</h1>
    <div class="card">
      <div class="scanner" id="cam" hidden><video id="video" playsinline muted></video><div class="aim"></div><div class="hint">Line the barcode up in the box</div></div>
      <div class="row" style="margin-top:10px">
        <button class="primary" id="start">Start camera</button>
        <button id="stop" hidden>Stop</button>
      </div>
      <form id="manual" class="row" style="margin-top:12px">
        <input name="code" inputmode="numeric" placeholder="Or type the barcode digits" style="flex:1;min-width:180px">
        <button type="submit">Look up</button>
      </form>
    </div>
    <div id="result"></div>
    <div class="card"><h3>Recent scans</h3><div class="list" id="recent"></div></div>`;

  const video = el.querySelector("#video");
  const startBtn = el.querySelector("#start");
  const stopBtn = el.querySelector("#stop");

  async function start() {
    // ZXing is most of the bundle, so it only loads when the camera is used.
    const [{ BrowserMultiFormatReader }, { DecodeHintType, BarcodeFormat }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
    const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E]]]);
    reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 });
    el.querySelector("#cam").hidden = false;
    startBtn.hidden = true; stopBtn.hidden = false;
    try {
      controls = await reader.decodeFromConstraints({ video: { facingMode: "environment" } }, video, (res) => {
        if (!res) return;
        stop();
        navigator.vibrate?.(60);
        handle(res.getText());
      });
    } catch (e) {
      stop();
      toast(e.name === "NotAllowedError" ? "Camera blocked. Allow it in your browser settings." : "Couldn't start the camera");
    }
  }
  function stop() {
    controls?.stop(); controls = null;
    el.querySelector("#cam").hidden = true;
    startBtn.hidden = false; stopBtn.hidden = true;
  }
  startBtn.addEventListener("click", start);
  stopBtn.addEventListener("click", stop);
  el.querySelector("#manual").addEventListener("submit", (e) => {
    e.preventDefault();
    const code = e.target.code.value.replace(/\D/g, "");
    if (code.length < 8) return toast("Barcodes are 8 to 14 digits");
    handle(code);
  });

  async function handle(code, prior) {
    const res = el.querySelector("#result");
    const owned = items().filter((i) => i.barcode === code);
    let info = prior || { code, title: "", image: "" };
    const draw = () => paintResult(res, info, owned);
    draw();
    res.scrollIntoView({ behavior: "smooth", block: "start" });
    if (!prior) {
      try {
        const r = await fetch(`/api/upc?code=${code}`);
        const j = await r.json();
        if (j.found) info = { ...info, title: j.title, image: j.image, platform: guessPlatform(j.title) };
        else info.lookup = j.error || "Not in the barcode database. Type the title in.";
      } catch {
        info.lookup = "Barcode lookup isn't available right now. Type the title in.";
      }
      remember({ code, title: info.title, at: Date.now() });
      draw();
      paintRecent();
    }
  }

  function paintResult(res, info, owned) {
    const s = settings();
    const home = homeCurrency();
    const sym = SYMBOLS[home] || home;
    res.innerHTML = `<div class="card">
      <div class="spread"><div class="small muted">Barcode ${esc(info.code)}</div>${owned.length ? `<span class="badge for-sale">You own ${owned.length}</span>` : ""}</div>
      ${info.image ? `<img src="${esc(info.image)}" alt="" style="max-height:120px;border-radius:8px;margin:8px 0">` : ""}
      <label>Title<input id="r-title" value="${esc(info.title)}" placeholder="${info.title ? "" : "Looking it up..."}"></label>
      ${info.lookup ? `<p class="small muted">${esc(info.lookup)}</p>` : ""}
      <div id="r-links"></div>
      <div class="form" style="grid-template-columns:1fr 1fr">
        <label>CeX sells for (${sym})<input id="r-sell" inputmode="decimal"></label>
        <label>CeX cash (${sym})<input id="r-cash" inputmode="decimal"></label>
        <label>CeX voucher (${sym})<input id="r-voucher" inputmode="decimal"></label>
        <label>eBay sold avg (${sym})<input id="r-ebay" inputmode="decimal"></label>
      </div>
      <div id="r-opts"></div>
      <div class="row">
        <button class="primary" id="r-add">Add to vault</button>
        ${owned.length ? `<button id="r-log">Log prices on my copy</button>` : ""}
        <button class="ghost" id="r-next">Scan next</button>
      </div></div>`;

    const titleIn = res.querySelector("#r-title");
    const paintLinks = () => { res.querySelector("#r-links").innerHTML = linkButtons(links(s.region, titleIn.value, { barcode: info.code })); };
    titleIn.addEventListener("input", () => { info.title = titleIn.value; paintLinks(); });
    paintLinks();

    const prices = () => [["cex-sell", "#r-sell"], ["cex-cash", "#r-cash"], ["cex-voucher", "#r-voucher"], ["ebay-sold", "#r-ebay"]]
      .map(([src, sel]) => [src, num(res.querySelector(sel).value)]).filter(([, v]) => v != null);
    const paintOpts = () => {
      const p = Object.fromEntries(prices());
      const os = sellOptions({ cexCash: p["cex-cash"], cexVoucher: p["cex-voucher"], ebaySold: p["ebay-sold"], feePct: s.ebayFeePct, postage: s.postage });
      const sell = p["cex-sell"];
      res.querySelector("#r-opts").innerHTML = (sell != null && p["cex-cash"] != null ? `<p class="small muted">CeX pays ${Math.round((p["cex-cash"] / sell) * 100)}% of its shelf price in cash.</p>` : "") +
        (os.length > 1 ? `<div style="margin-bottom:12px">${os.map((o) => `<div class="option"><div>${o.label}<div class="small muted">${esc(o.note)}</div></div><div class="net">${money(o.net)}</div></div>`).join("")}</div>` : "");
    };
    res.querySelectorAll("input[inputmode=decimal]").forEach((i) => i.addEventListener("input", paintOpts));

    res.querySelector("#r-add").addEventListener("click", () => {
      const at = new Date().toISOString();
      setDraft({
        title: titleIn.value.trim(), barcode: info.code, image: info.image || "", platform: info.platform || "",
        prices: prices().map(([source, value]) => ({ source, value, cur: home, date: at })),
      });
      location.hash = "#/item/new";
    });
    res.querySelector("#r-log")?.addEventListener("click", () => {
      let rec = getItem(owned[0].id);
      const ps = prices();
      if (!ps.length) return toast("Type at least one price first");
      for (const [src, v] of ps) rec = addPrice(rec, src, v, home);
      toast(`Logged ${ps.length} price${ps.length > 1 ? "s" : ""}`);
      location.hash = `#/item/${rec.id}`;
    });
    res.querySelector("#r-next").addEventListener("click", () => { res.innerHTML = ""; start(); });
  }

  function paintRecent() {
    const list = recentScans();
    const box = el.querySelector("#recent");
    box.innerHTML = list.length
      ? list.map((s) => `<a class="li" href="#" data-code="${esc(s.code)}"><div class="main"><div class="t">${esc(s.title || "Unknown title")}</div><div class="sub">${esc(s.code)}</div></div></a>`).join("")
      : `<div class="muted small">Scanned barcodes show up here, handy at a car boot sale.</div>`;
  }
  el.querySelector("#recent").addEventListener("click", (e) => {
    const a = e.target.closest("[data-code]");
    if (!a) return;
    e.preventDefault();
    const s = recentScans().find((x) => x.code === a.dataset.code);
    handle(s.code, { code: s.code, title: s.title, platform: guessPlatform(s.title) });
  });
  paintRecent();

  return () => stop();
}
