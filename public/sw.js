// App files: network first, falling back to cache, so updates land straight
// away online and the app still opens offline. Images (box art, card scans)
// are cache first since they never change. API calls are never cached.
const APP = "rv-app-v4";
const IMG = "rv-img-v1";

// The page loads before this worker takes control, so its script and CSS
// would never be cached. Read them out of index.html and cache them up front.
async function precache() {
  const c = await caches.open(APP);
  const res = await fetch("/", { cache: "no-cache" });
  if (!res.ok || res.redirected) return;
  const html = await res.clone().text();
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  await c.put("/", res);
  await c.addAll(["/manifest.webmanifest", "/icon.svg", "/apple-touch-icon.png", ...assets]);
}

self.addEventListener("install", (e) => {
  e.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== APP && k !== IMG).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (req.destination === "image") {
    e.respondWith(
      caches.open(IMG).then((c) =>
        caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((r) => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }))
      )
    );
    return;
  }

  if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  e.respondWith(
    fetch(req)
      .then((r) => {
        // Only keep real app files, never an error or login page.
        if (r.ok && !r.redirected) { const copy = r.clone(); caches.open(APP).then((c) => c.put(req, copy)); }
        return r;
      })
      // ignoreVary: servers often send "Vary: Origin", and module script
      // requests carry an Origin header the precached copies were stored without.
      .catch(() => caches.match(req, { ignoreVary: true }).then((r) => r || (req.mode === "navigate" ? caches.match("/") : Response.error())))
  );
});
