// Service worker: la app funciona sin conexión.
const CACHE = 'focus-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon.png', './fonts/plus-jakarta-sans.woff2'];
// app.css, core.js y app.js van con ?v=versión: se leen de index.html para guardarlos también
const assetsOf = html => [...html.matchAll(/(?:src|href)="((?:app|core)\.(?:js|css)\?v=[^"]+)"/g)].map(m => './' + m[1]);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(CORE);
    try { const html = await (await fetch('./index.html', {cache:'no-store'})).text(); await c.addAll(assetsOf(html)); } catch(err){}
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Página: primero la red (para recibir actualizaciones), si no hay conexión, la copia guardada.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // version.json siempre desde la red, para saber si hay una versión nueva
  if (url.pathname.endsWith('/version.json')) return;
  if (url.origin !== location.origin) return;   // la app no carga nada de otros sitios
  // Archivos con versión (app.js?v=…): no cambian nunca; se guardan y se borran las versiones viejas
  if (url.searchParams.has('v')) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const r = await fetch(req);
      if (r.ok){
        c.put(req, r.clone());
        for (const k of await c.keys()){ const u = new URL(k.url); if (u.pathname === url.pathname && u.search !== url.search) c.delete(k); }
      }
      return r;
    }));
    return;
  }
  // Resto de archivos propios: la copia guardada y se actualiza por detrás.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
