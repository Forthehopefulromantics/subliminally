/* Becoming Her OS service worker.
   Keeps the app shell available when the connection drops: network first so updates
   always arrive, with the last good copy as the fallback. It never touches /api or any
   other origin, so private data is never cached here. Your data itself lives in the
   database; offline editing is not part of Phase 1. */
const CACHE = 'bhos-shell-v1';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/os/', '/os/css/os.css', '/os/js/main.js']).catch(() => {}))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/os/')) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request).then((m) => m || (e.request.mode === 'navigate' ? caches.match('/os/') : Response.error()))));
});
