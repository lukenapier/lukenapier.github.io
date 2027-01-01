// Keeps a copy of the homepage on devices where the private part is set up, so it opens with no connection.
// Only these files are touched. Wheelbite, Lookahead and GitHub go straight to the network.
const KEEP = 'lucashole-1';
const FILES = ['/', '/style.css', '/sky.js', '/universe.js', '/personal/personal.js', '/personal/store.js', '/personal/text.js', '/personal/looks.js', '/personal/land.js', '/personal/cities.js', '/personal/qr.js'];
const CITIES = '/personal/cities.txt';

self.addEventListener('install', (e) => e.waitUntil(caches.open(KEEP).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('lucashole-') && k !== KEEP).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname === CITIES) return e.respondWith(cities(e.request));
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
// The city list is big and its address changes when it does, so one download is enough.
async function cities(req) {
  const c = await caches.open(KEEP), kept = await c.match(req);
  if (kept) return kept;
  const r = await fetch(req);
  if (r.ok) { for (const k of await c.keys()) if (new URL(k.url).pathname === CITIES) await c.delete(k); await c.put(req, r.clone()); }
  return r;
}
