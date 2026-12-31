// Espacio Molecular 3D · © 2026 Sebastián Ramírez · Todos los derechos reservados.
// Guarda la aplicación en el equipo: abre al instante, funciona sin internet y se actualiza sin apurar a nadie.
//
//   · Cada versión tiene su propia copia, y el nombre de la copia es la huella (sha256) de su página. Una copia a medias, dañada o de otra
//     versión no calza con su huella: no se usa ni se anuncia como lista.
//   · La copia guardada sale de inmediato. Si se publicó algo nuevo, el navegador lo nota porque este archivo cambió: la versión nueva se
//     guarda aparte y espera a que la persona la acepte («¿Usarla ahora?») o a que cierre la aplicación. Nunca se recarga sola.
//   · La copia anterior se borra recién cuando la nueva abrió bien una vez. Si la nueva no parte, se vuelve a la anterior.
//   · Solo se atiende la página, el manifiesto y los íconos. Todo lo demás (version.json, documentos, descargas) va directo a internet.
const CACHE = 'em3d-a0754276ac24';
const INFO = { huella: 'a0754276ac24', fecha: '2026-12-31 10:06:56', app: '1.6.0', peso: Number('3524911') };
// la página va una sola vez: './' y './index.html' son la misma
const PAGINA = './index.html';
const OTROS = ['./manifest.webmanifest', './iconos/icono-192.png', './iconos/icono-512.png', './iconos/icono-mascara-192.png', './iconos/icono-mascara-512.png', './iconos/apple-touch-icon.png'];
const ESTADO = 'em3d-estado', NOTA = './estado-sin-internet.json'; // qué copia abrió bien y cuántas veces se ha intentado con la nueva
const ESPERA = 6000, DIA = 24 * 3600 * 1000;
const esCopia = (k) => /^em3d-[0-9a-f]{12}$/.test(k);

/* ---------- copias ---------- */
async function huella(datos) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', datos));
  return [...h.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
// la página de esa copia, solo si está entera
async function sana(nombre) {
  try {
    const r = await (await caches.open(nombre)).match(PAGINA);
    if (!r) return null;
    const datos = await r.arrayBuffer();
    return await huella(datos) === nombre.slice(5) ? datos : null;
  } catch (_) { return null; }
}
const respuesta = (datos) => new Response(datos, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
async function leerEstado() {
  const vacio = { buena: null, intentos: 0, hora: 0, internet: false };
  try { const r = await (await caches.open(ESTADO)).match(NOTA); return r ? { ...vacio, ...await r.json() } : vacio; } catch (_) { return vacio; }
}
async function ponerEstado(e) {
  try { await (await caches.open(ESTADO)).put(NOTA, new Response(JSON.stringify(e), { headers: { 'Content-Type': 'application/json' } })); } catch (_) { /* sin espacio: se sigue igual */ }
}
// la copia de antes, mientras la nueva no haya abierto bien
async function anterior(buena) {
  const otras = (await caches.keys()).filter((k) => esCopia(k) && k !== CACHE).reverse();
  for (const k of otras.includes(buena) ? [buena, ...otras.filter((x) => x !== buena)] : otras) { const datos = await sana(k); if (datos) return { nombre: k, datos }; }
  return null;
}

/* ---------- guardar ---------- */
async function contar(m) {
  try { for (const c of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) c.postMessage(m); } catch (_) { /* nadie mira */ }
}
async function leerTodo(r) {
  if (!r.body || !r.body.getReader) return r.arrayBuffer();
  const lector = r.body.getReader(), partes = []; let n = 0, dicho = -1;
  for (;;) {
    const { done, value } = await lector.read(); if (done) break;
    partes.push(value); n += value.byteLength;
    const p = Math.min(99, Math.floor(n / INFO.peso * 20) * 5); if (p !== dicho) { dicho = p; contar({ tipo: 'guardando', avance: p, fecha: INFO.fecha }); }
  }
  const todo = new Uint8Array(n); let i = 0; for (const p of partes) { todo.set(p, i); i += p.byteLength; }
  return todo.buffer;
}
async function guardarPagina() {
  if (await sana(CACHE)) return;
  // primero se pregunta si lo que el navegador acaba de bajar sigue vigente (no gasta datos de nuevo); si no calza, se baja entero
  for (const cache of ['no-cache', 'reload']) {
    const r = await fetch(PAGINA, { cache });
    if (!r.ok) throw new Error(`La página respondió ${r.status}`);
    const datos = await leerTodo(r);
    if (await huella(datos) !== INFO.huella) continue;
    await (await caches.open(CACHE)).put(PAGINA, respuesta(datos));
    if (await sana(CACHE)) return;
  }
  throw new Error('La página bajada no es la de esta versión'); // el sitio se está publicando o algo la cambió en el camino: se intenta otro día
}
// un ícono que falla no deja a nadie sin la aplicación
async function guardarOtros() {
  const c = await caches.open(CACHE);
  await Promise.all(OTROS.map(async (u) => { try { if (await c.match(u)) return; const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await c.put(u, r); } catch (_) { /* la próxima vez */ } }));
}

self.addEventListener('install', (e) => {
  // si la página no se pudo guardar entera, esta versión no se instala y sigue la que había
  e.waitUntil(guardarPagina().then(guardarOtros).catch(async (x) => { await caches.delete(CACHE); throw x; }));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const est = await leerEstado(), antes = await anterior(est.buena);
    for (const k of await caches.keys()) if (esCopia(k) && k !== CACHE && !(antes && k === antes.nombre)) await caches.delete(k);
    await ponerEstado({ buena: est.buena === CACHE ? CACHE : antes ? antes.nombre : null, intentos: 0, hora: 0, internet: false });
    await self.clients.claim();
  })());
});

/* ---------- abrir ---------- */
async function deInternet() {
  let reloj; const tope = new Promise((_, no) => { reloj = setTimeout(() => no(new Error('internet no responde')), ESPERA); });
  try { const r = await Promise.race([fetch(PAGINA, { cache: 'no-cache' }), tope]); if (!r.ok) throw new Error(`respondió ${r.status}`); return r; } finally { clearTimeout(reloj); }
}
async function abrir(e) {
  const est = await leerEstado();
  if (est.internet) { // la persona pidió actualizar y la copia nueva no se pudo guardar: esta vez se le pide a internet
    await ponerEstado({ ...est, internet: false });
    try { return await deInternet(); } catch (_) { /* queda la guardada */ }
  }
  const probada = est.buena === CACHE;
  if (!probada && est.intentos >= 2 && Date.now() - est.hora < DIA) { const a = await anterior(est.buena); if (a) return respuesta(a.datos); } // la nueva no parte
  const datos = await sana(CACHE);
  if (datos) {
    if (!probada) await ponerEstado({ ...est, intentos: est.intentos >= 2 ? 1 : est.intentos + 1, hora: Date.now() });
    return respuesta(datos);
  }
  // la copia se dañó o el navegador la borró: internet, y de paso se guarda otra vez
  try { const r = await deInternet(); e.waitUntil(caches.delete(CACHE).then(guardarPagina).then(guardarOtros).catch(() => {})); return r; }
  catch (_) { const a = await anterior(est.buena); return a ? respuesta(a.datos) : Response.error(); }
}
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url), raiz = new URL('./', self.registration.scope);
  if (u.origin !== raiz.origin || !u.pathname.startsWith(raiz.pathname)) return;
  const que = './' + u.pathname.slice(raiz.pathname.length);
  if (que === './' || que === PAGINA) { if (req.mode === 'navigate') e.respondWith(abrir(e)); return; }
  if (OTROS.includes(que)) e.respondWith(caches.open(CACHE).then((c) => c.match(que)).then((r) => r || fetch(req)));
});

/* ---------- lo que pide la página ---------- */
const HACER = {
  info: () => INFO,
  usar: () => self.skipWaiting(), // solo cuando la persona acepta (o cuando la página abierta ya es esta misma)
  // ¿ya se puede apagar internet? Se mira la copia de verdad, y si falta se guarda
  async estado() {
    let lista = !!(await sana(CACHE));
    if (!lista) { try { await guardarPagina(); lista = true; } catch (_) { /* sin internet o sin espacio */ } }
    if (lista) await guardarOtros();
    return { ...INFO, lista };
  },
  async abrio({ fecha }) {
    if (fecha !== INFO.fecha) return;
    await ponerEstado({ buena: CACHE, intentos: 0, hora: 0, internet: false });
    if (await sana(CACHE)) for (const k of await caches.keys()) if (esCopia(k) && k !== CACHE) await caches.delete(k);
  },
  async fallo({ fecha }) {
    const est = await leerEstado(); if (fecha === INFO.fecha && est.buena !== CACHE) await ponerEstado({ ...est, intentos: 2, hora: Date.now() });
  },
  async internet() { await ponerEstado({ ...await leerEstado(), internet: true }); return true; },
};
self.addEventListener('message', (e) => {
  const d = e.data || {}, hacer = Object.prototype.hasOwnProperty.call(HACER, d.tipo) ? HACER[d.tipo] : null; if (!hacer) return;
  e.waitUntil(Promise.resolve().then(() => hacer(d)).then((r) => { if (e.ports && e.ports[0]) e.ports[0].postMessage(r === undefined ? null : r); }).catch(() => {}));
});
