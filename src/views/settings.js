import { settings, saveSettings, syncCode, setSyncCode, newSyncCode, syncNow, syncState, onSync, exportJSON, importJSON, fxInfo, items } from "../store.js";
import { REGIONS } from "../regions.js";
import { esc, num, toast } from "../util.js";

export default function settingsView(el) {
  const paint = () => {
    const s = settings();
    const code = syncCode();
    const fx = fxInfo();
    el.innerHTML = `
      <h1>Settings</h1>
      <div class="card"><h3>Sync between phone and PC</h3>
        ${code ? `
          <p>This device is synced. To add another device, open Retro Vault there, go to Settings and enter this code.</p>
          <p><code id="code" style="font-size:17px;padding:6px 10px;display:inline-block">${esc(code)}</code></p>
          <p class="small muted">Anyone with this code can see and edit your collection. Keep it private. ${syncState.at ? `Last synced ${syncState.at.toLocaleTimeString()}.` : ""} ${syncState.error ? `<span class="neg">Last error: ${esc(syncState.error)}</span>` : ""}</p>
          <div class="row"><button id="copy">Copy code</button><button id="now">Sync now</button><button class="ghost danger" id="off">Stop syncing on this device</button></div>`
        : `
          <p>Your collection is saved on this device only. Turn on sync to see it on your phone and PC. No account needed, just a private code.</p>
          <div class="row"><button class="primary" id="make">Create a sync code</button></div>
          <form id="join" class="row" style="margin-top:12px"><input name="c" placeholder="Already have a code? RV-XXXX-..." style="flex:1;min-width:200px" autocapitalize="characters"><button type="submit">Join</button></form>`}
      </div>

      <div class="card"><h3>Region and prices</h3><div class="form">
        <label class="full">Where you buy and sell<select id="region">${Object.entries(REGIONS).map(([k, r]) => `<option value="${k}" ${s.region === k ? "selected" : ""}>${esc(r.label)} (${r.currency})</option>`).join("")}</select></label>
        <label>eBay fees (%)<input id="fee" inputmode="decimal" value="${s.ebayFeePct}"></label>
        <label>Typical postage<input id="post" inputmode="decimal" value="${s.postage}"></label>
      </div>
      <p class="small muted">Currency rates ${fx ? `from the ECB, dated ${esc(fx.date)}` : "not loaded yet"}. Used to convert card prices from EUR and USD.</p></div>

      <div class="card"><h3>Put it on your iPhone home screen</h3>
        <p>Open this site in Safari, tap the Share button, then "Add to Home Screen". It opens full screen like an app, and the camera scanner works from there.</p></div>

      <div class="card"><h3>Backup</h3>
        <p class="small muted">${items().length} items. Download a JSON backup now and then, sync isn't a backup.</p>
        <div class="row"><button id="exp">Download backup</button><label class="btn" style="margin:0;color:var(--text);font-size:15px">Restore from file<input type="file" id="imp" accept="application/json,.json" hidden></label></div>
      </div>`;

    const saveNums = () => saveSettings({ ebayFeePct: num(el.querySelector("#fee").value) ?? 13, postage: num(el.querySelector("#post").value) ?? 0 });
    el.querySelector("#region").addEventListener("change", (e) => { saveSettings({ region: e.target.value }); toast("Region saved"); });
    el.querySelector("#fee").addEventListener("change", saveNums);
    el.querySelector("#post").addEventListener("change", saveNums);

    el.querySelector("#make")?.addEventListener("click", async () => { setSyncCode(newSyncCode()); await syncNow(); paint(); });
    el.querySelector("#join")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const c = e.target.c.value.trim().toUpperCase();
      if (!/^RV(-[A-Z0-9]{4}){5}$/.test(c)) return toast("That doesn't look like a Retro Vault code");
      setSyncCode(c);
      await syncNow();
      toast(syncState.status === "error" ? "Sync failed" : "Synced");
      paint();
    });
    el.querySelector("#copy")?.addEventListener("click", () => navigator.clipboard.writeText(code).then(() => toast("Copied")));
    el.querySelector("#now")?.addEventListener("click", async () => { await syncNow(); paint(); toast(syncState.status === "error" ? "Sync failed" : "Synced"); });
    el.querySelector("#off")?.addEventListener("click", () => {
      if (confirm("Stop syncing on this device? Your data stays here and on the server.")) { setSyncCode(null); paint(); }
    });
    el.querySelector("#exp").addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([exportJSON()], { type: "application/json" }));
      a.download = `retro-vault-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    });
    el.querySelector("#imp").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try { importJSON(await file.text()); toast("Restored and merged"); paint(); } catch (err) { toast(err.message); }
    });
  };
  paint();
}
