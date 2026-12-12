// Offline cache. Bump VERSION when files change so phones pick up the update.
const VERSION = "dh-v119";
const JS = ["program", "core", "views", "garage-skills", "race", "crew", "runner", "backup-commute", "habits-bikes", "life", "boot", "alignment", "weekly", "tabs", "mottos", "habitpage", "habitstats"].map(n => `js/${n}.js`);
const FILES = ["./", "index.html", "css/app.css", ...JS, "noquarter.webmanifest", "noquarter-192.png", "noquarter-512.png", "noquarter-maskable-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache:"reload"})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // network first for the page so updates arrive; cache fallback offline
    if (req.mode === "navigate") { e.respondWith(fetch(req).then(r => { if (!r.ok) return caches.match("index.html").then(c => c || r); const cp = r.clone(); caches.open(VERSION).then(c => c.put("index.html", cp)); return r; }).catch(() => caches.match("index.html"))); return; }
    // manifest and icons: network first, so a new name or icon is never served stale
    if (/\.(webmanifest|png)$/.test(url.pathname)) { e.respondWith(fetch(req, {cache:"no-cache"}).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); return r; }).catch(() => caches.match(req))); return; }
    // scripts and styles: network first too, so the page and its code always come from the same release
    e.respondWith(fetch(req, {cache:"no-cache"}).then(r => { if (r.ok){ const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); } return r; }).catch(() => caches.match(req, {ignoreSearch:true})));
  } else if (url.hostname.endsWith("fonts.googleapis.com") || url.hostname.endsWith("fonts.gstatic.com")) {
    e.respondWith(caches.open(VERSION + "-fonts").then(c => c.match(req).then(r => r || fetch(req).then(res => { c.put(req, res.clone()); return res; }))));
  }
});
