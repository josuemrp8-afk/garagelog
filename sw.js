const C = 'garagelog-v8';
const FILES = ['./', 'index.html', 'app.js', 'manifest.json', 'icon.svg', 'icon-maskable.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];
const ASSET_RE = /(?:^|\/)assets\/[^/]+\.js$/i;
const IMG_RE = /\.(png|jpe?g|svg|ico)$/i;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C)
    .then(c => Promise.allSettled(FILES.map(f => c.add(f))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (ASSET_RE.test(url.pathname) || IMG_RE.test(url.pathname)) {
    e.respondWith(caches.open(C).then(async c => {
      const hit = await c.match(e.request);
      const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => null);
      return hit || (await net) || Response.error();
    }));
    return;
  }
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(async () => (await caches.match(e.request)) ||
    (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
