import { getStore } from "@netlify/blobs";

// Barcode -> product title. UPCitemdb's free tier only allows its own site
// in CORS and caps at 100 lookups a day, so this proxies it and caches hits.
export default async (req) => {
  const code = new URL(req.url).searchParams.get("code") || "";
  if (!/^\d{8,14}$/.test(code)) return json({ error: "bad barcode" }, 400);

  const cache = getStore("upc-cache");
  const cached = await cache.get(code, { type: "json" });
  if (cached) return json({ ...cached, cached: true });

  const r = await fetch(`https://api.upcitemdb.com/prod/trial/lookup?upc=${code}`, {
    headers: { accept: "application/json" },
  });
  if (r.status === 429) return json({ error: "daily lookup limit hit, type the title instead" }, 429);
  if (!r.ok) return json({ error: `lookup failed (${r.status})` }, 502);

  const data = await r.json();
  const it = data.items?.[0];
  const result = it
    ? { found: true, code, title: it.title, brand: it.brand || "", category: it.category || "", image: it.images?.[0] || "" }
    : { found: false, code };
  await cache.setJSON(code, result);
  return json(result);
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json" } });
}

export const config = { path: "/api/upc" };
