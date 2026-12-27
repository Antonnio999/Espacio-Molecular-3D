// Espacio Molecular 3D · © 2026 Sebastián Ramírez · Todos los derechos reservados.
// Guarda la aplicación en el equipo para que abra rápido y funcione sin internet.
// Con internet siempre se busca primero la versión más nueva; sin internet, se usa la guardada.
const CACHE = 'em3d-1ef4b8b55f7f';
// la página va una sola vez: './' y './index.html' son la misma, y al abrir siempre se busca './index.html'
const ARCHIVOS = ['./index.html', './manifest.webmanifest', './iconos/icono-192.png', './iconos/icono-512.png', './iconos/icono-mascara-192.png', './iconos/icono-mascara-512.png', './iconos/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('em3d-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // version.json siempre se pide a internet y nunca se guarda (dice si hay una versión más nueva)
  if (new URL(req.url).pathname.endsWith('/version.json')) return;
  const pagina = req.mode === 'navigate' || req.url.endsWith('/index.html');
  if (pagina) {
    // primero la red (con un tope de espera) y, si no hay conexión, la copia guardada
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await Promise.race([fetch(req), new Promise((_, no) => setTimeout(() => no(new Error('lento')), 6000))]);
        if (r && r.ok) { c.put('./index.html', r.clone()); return r; }
        throw new Error('sin respuesta');
      } catch (_) {
        return (await c.match('./index.html')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(req).then((m) => m || fetch(req).then((r) => { if (r && r.ok) caches.open(CACHE).then((c) => c.put(req, r.clone())); return r; })));
});
