// Offline-Betrieb: Seite aus dem Netz mit Rückfall auf den Speicher, Dateien mit Hash direkt aus dem Speicher.
const C = 'tueftel-v1';
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(C), r = await fetch('./', { cache: 'no-cache' }), h = await r.clone().text(); await c.put('./', r);
    await c.addAll([...h.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1])); await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then((c) => c.put('./', k))); } return r; }).catch(() => caches.match('./'))); return; }
  e.respondWith(caches.match(e.request).then((m) => m || fetch(e.request).then((r) => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then((c) => c.put(e.request, k))); } return r; })));
});
