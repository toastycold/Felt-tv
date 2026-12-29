// Felt's service worker: makes the site installable, and lets solo games work offline.
// Online, every file comes fresh from the network (so updates show up right away) and a copy is
// kept. Offline, the kept copy is used, so any game opened before plays without a connection.
const FILES = 'felt-files-v1';
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
// The home page and solo page are kept from the start; everything else as it's used.
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(FILES).then((c) => Promise.all(['/', '/solo.html'].map((u) =>
    fetch(u).then((r) => r.ok && c.put(location.origin + u, r)).catch(() => {})))));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== FILES) await caches.delete(k);   // the old pages-only cache
  await self.clients.claim();
})()));

// One copy per file: ?v=53, ?game=hearts, ?fresh=… all share it (the page reads its own address).
const keyOf = (url) => { const u = new URL(url); return u.origin === location.origin ? u.origin + u.pathname : u.href; };

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const mine = url.origin === location.origin;
  if (!mine && !FONTS.test(req.url)) return;          // Firebase and the like: straight to the network
  if (mine && url.pathname === '/version.json') return; // the update check must always be live
  if (req.headers.has('range')) return;                // audio/video seeking
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') {
        const copy = res.clone();
        e.waitUntil(caches.open(FILES).then((c) => c.put(keyOf(req.url), copy)).catch(() => {}));
      }
      return res;
    } catch (err) {
      const hit = await caches.match(keyOf(req.url));
      if (hit) return hit;
      if (req.mode === 'navigate') return (await caches.match(`${location.origin}/index.html`)) || (await caches.match(`${location.origin}/`)) || Response.error();
      throw err;
    }
  })());
});
