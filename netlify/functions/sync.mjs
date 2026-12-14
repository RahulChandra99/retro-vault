import { getStore } from "@netlify/blobs";

// One blob per sync key. The key is the SHA-256 of the user's sync code,
// hashed in the browser, so the raw code never reaches the server.
const KEY_RE = /^[a-f0-9]{64}$/;
const MAX_BYTES = 4 * 1024 * 1024;

export default async (req) => {
  const key = req.headers.get("x-sync-key") || "";
  if (!KEY_RE.test(key)) return json({ error: "bad sync key" }, 400);

  const store = getStore({ name: "vault", consistency: "strong" });

  if (req.method === "GET") {
    const data = await store.get(key, { type: "json" });
    return json(data || { items: [], settings: {}, savedAt: null });
  }

  if (req.method === "PUT") {
    const text = await req.text();
    if (text.length > MAX_BYTES) return json({ error: "too large" }, 413);
    let body;
    try { body = JSON.parse(text); } catch { return json({ error: "bad json" }, 400); }
    if (!body || !Array.isArray(body.items)) return json({ error: "missing items" }, 400);
    body.savedAt = new Date().toISOString();
    await store.setJSON(key, body);
    return json({ ok: true, savedAt: body.savedAt });
  }

  return json({ error: "method not allowed" }, 405);
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

export const config = { path: "/api/sync" };
