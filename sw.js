// Keeps a copy of the homepage on devices where the private part is set up, so it opens with no connection.
// Only these files are touched. Wheelbite, Lookahead and GitHub go straight to the network.
const KEEP = 'lucashole-2';
const FILES = ['/', '/style.css', '/sky.js', '/universe.js', '/personal/personal.js', '/personal/ui.js', '/personal/phone.js', '/phone.css', '/app.webmanifest', '/icons/icon-180.png', '/icons/icon-192.png', '/personal/photos.js', '/personal/exif.js', '/personal/link.js', '/personal/travel.js', '/personal/places.js', '/personal/globe.js', '/personal/space.js', '/personal/show.js', '/personal/samples.js', '/personal/rabbit.js', '/personal/web.js', '/personal/example.js', '/personal/example-trips.js', '/personal/chess.js', '/personal/chess-rules.js', '/personal/chess.css', '/personal/store.js', '/personal/text.js', '/personal/looks.js', '/personal/land.js', '/personal/cities.js', '/personal/landmarks.js', '/personal/qr.js'];
const BIG = ['/personal/cities.txt', '/personal/world.bin'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(KEEP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('lucashole-') && k !== KEEP).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (BIG.includes(url.pathname)) return e.respondWith(once(e.request));
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  if (FILES.includes(path)) e.respondWith(fresh(path));
});
// The newest version when there is a connection, the kept one when there is none or it is crawling.
async function fresh(path) {
  const c = await caches.open(KEEP), kept = await c.match(path);
  const net = fetch(new Request(path, { cache: 'no-cache' })).then(async (r) => { if (r.ok) await c.put(path, r.clone()); return r.ok || !kept ? r : kept.clone(); });
  if (!kept) return net;
  net.catch(() => {});
  return Promise.race([net.catch(() => kept.clone()), new Promise((ok) => setTimeout(() => ok(kept.clone()), 4000))]);
}
// The city list and the map are big and their address changes when they do, so one download is enough.
async function once(req) {
  const c = await caches.open(KEEP), kept = await c.match(req);
  if (kept) return kept;
  const r = await fetch(req);
  if (r.ok) { for (const k of await c.keys()) if (new URL(k.url).pathname === new URL(req.url).pathname) await c.delete(k); await c.put(req, r.clone()); }
  return r;
}
