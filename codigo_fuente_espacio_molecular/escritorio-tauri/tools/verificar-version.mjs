// Verifica el número de versión (abajo a la derecha de la pantalla de inicio) y el botón "Actualizar a vX.Y.Z",
// SIN abrir ventanas: Edge sin pantalla (headless) + servidores locales en 127.0.0.1. Nada se publica ni se instala.
//
//   node tools/verificar-version.mjs            (antes: node tools/armar.mjs --solo-html)
//
// Escenarios (cada uno con un perfil de navegador nuevo y vacío):
//   · web (como GitHub Pages) al día y con una versión oficial más nueva simulada por el servidor local;
//   · archivo suelto Espacio_Molecular_3D.html: al día con el version.json REAL publicado, con una versión nueva
//     simulada y sin internet (la consulta se intercepta dentro del navegador de prueba: el sitio real no cambia);
//   · página de la app Tauri con su puente real (puente.js) y el aviso exacto que manda Rust (actualizacion.rs).
// Escribe capturas e informe en verificacion\version-actualizar\ (fuera de git).
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Cdp, esperar } from './cdp.mjs';

const AQUI = path.resolve(import.meta.dirname, '..');            // escritorio-tauri
const FUENTE = path.resolve(AQUI, '..');                         // codigo_fuente_espacio_molecular
const SALIDA = path.join(AQUI, 'verificacion', 'version-actualizar');
// uno por corrida: así al terminar se sabe qué procesos de Edge son de esta prueba y cuáles no
const PERFIL = path.join(AQUI, 'verificacion', `.perfil-version-${process.pid}`);
const SUELTO = path.join(FUENTE, 'dist', 'Espacio_Molecular_3D.html');
const VERSION = JSON.parse(fs.readFileSync(path.join(AQUI, 'src-tauri', 'tauri.conf.json'), 'utf8')).version;
const NUEVA = '99.0.0'; // siempre mayor que la de la app: así no hay que tocarla en cada cierre
const DESCARGAS = 'https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest';
const PUERTO = 9334;
const AUTOR = 'Creado por Sebastián Ramírez · © 2026 · Todos los derechos reservados';
// el mismo texto que arma Novedad::js() en actualizacion.rs (lo revisa su prueba avisa_a_la_pagina_con_json)
const AVISO_RUST = (app, descargada) => `window.__em3dNovedad && window.__em3dNovedad(${JSON.stringify({ app, url: DESCARGAS, descargada })})`;

for (const f of [SUELTO, path.join(FUENTE, 'dist', 'web', 'index.html'), path.join(AQUI, 'app', 'index.html')]) {
  if (!fs.existsSync(f)) { console.error('Falta', f, '→ correr antes: node tools/armar.mjs --solo-html'); process.exit(2); }
}
fs.rmSync(SALIDA, { recursive: true, force: true });
fs.mkdirSync(SALIDA, { recursive: true });
fs.rmSync(PERFIL, { recursive: true, force: true });

const resultados = [];
const registro = [];
const log = (s) => { console.log(s); registro.push(s); };
function prueba(nombre, ok, detalle) {
  resultados.push({ nombre, ok: !!ok, detalle });
  log(`${ok ? 'BIEN ' : 'FALLA'} ${nombre}${detalle === undefined ? '' : ` · ${typeof detalle === 'string' ? detalle : JSON.stringify(detalle)}`}`);
}

/* ---------- peso: no necesita navegador ---------- */
// HTML: objetivo 10 MB, techo 30 MB (bajo los 32 MiB que acepta actualizacion.rs). EXE: objetivo 14 MB, techo 50 MB.
// El EXE es el HTML más unos 3,83 MB: si esa resta se sale de rango, el EXE engordó por su cuenta o lleva otra página.
{
  const RAIZ = path.resolve(FUENTE, '..'), mb = (b) => `${(b / 1e6).toFixed(2).replace('.', ',')} MB`;
  const pesar = (nombre, ruta, objetivo, techo) => {
    const b = fs.statSync(ruta).size;
    prueba(`Peso: ${nombre} bajo el techo de ${mb(techo)}`, b <= techo, `${b.toLocaleString('es-CL')} bytes`);
    if (b > objetivo) log(`AVISO ${nombre} pesa ${mb(b)}; el objetivo es ${mb(objetivo)}`);
    return b;
  };
  pesar('HTML de dist', SUELTO, 10e6, 30e6);
  const [html, exe] = ['html', 'exe'].map((x) => path.join(RAIZ, `Espacio Molecular 3D versión ${VERSION}.${x}`));
  if (fs.existsSync(html) && fs.existsSync(exe)) {
    const h = pesar(`HTML ${VERSION}`, html, 10e6, 30e6), e = pesar(`EXE ${VERSION}`, exe, 14e6, 50e6);
    prueba('Peso: EXE menos HTML entre 3,5 y 4,5 MB', e - h >= 3.5e6 && e - h <= 4.5e6, mb(e - h));
  } else log(`AVISO: falta el HTML o el EXE ${VERSION} en la raíz: su peso queda sin revisar (al cierre tienen que estar)`);
}

/* ---------- servidores locales (imitan GitHub Pages) ---------- */
const hijos = [];
function servidor(carpeta, puerto, ...extra) {
  const h = spawn(process.execPath, [path.join(import.meta.dirname, 'servidor-local.mjs'), `--carpeta=${carpeta}`, `--puerto=${puerto}`, ...extra], { stdio: 'ignore' });
  hijos.push(h);
}
servidor(path.join(FUENTE, 'dist', 'web'), 8765);                                  // web al día
servidor(path.join(FUENTE, 'dist', 'web'), 8766, `--simular-app=${NUEVA}`);       // web con una versión nueva
servidor(path.join(AQUI, 'app'), 8767);                                            // página de escritorio (Tauri)

/* ---------- Edge sin pantalla ---------- */
const nav = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find((r) => fs.existsSync(r));
if (!nav) { console.error('No se encontró Microsoft Edge'); process.exit(2); }
// un Edge de una prueba anterior en el mismo puerto contestaría por el nuevo: mejor avisar
if (await fetch(`http://127.0.0.1:${PUERTO}/json/version`).then(() => true, () => false)) {
  console.error(`El puerto ${PUERTO} ya está ocupado (¿quedó una prueba anterior abierta?)`);
  for (const h of hijos) h.kill();
  process.exit(2);
}
const edge = spawn(nav, ['--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${PERFIL}`, '--window-size=1920,1080',
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

/* ---------- cierre: no queda ningún navegador sin ventana ni servidor abierto ---------- */
let navegador = null, cerrando = false;
// los procesos de Edge que usan el perfil de ESTA corrida (los hijos siguen vivos aunque se corte el primero)
function cerrarArbolEdge() {
  if (process.platform !== 'win32') return;
  if (edge.pid) spawnSync('taskkill', ['/PID', String(edge.pid), '/T', '/F'], { stdio: 'ignore' });
  spawnSync('powershell.exe', ['-NoProfile', '-Command',
    `Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${path.basename(PERFIL)}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { stdio: 'ignore' });
}
async function terminar(codigo) {
  if (cerrando) return; cerrando = true;
  try { if (navegador) await Promise.race([navegador.enviar('Browser.close'), esperar(3000)]); } catch { /* nada */ }
  try { navegador?.cerrar(); } catch { /* nada */ }
  await esperar(600);
  cerrarArbolEdge();
  for (const h of hijos) { try { h.kill(); } catch { /* nada */ } }
  await esperar(400);
  try { fs.rmSync(PERFIL, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 }); } catch { /* quedó en uso */ }
  process.exit(codigo);
}
for (const ev of ['uncaughtException', 'unhandledRejection']) process.once(ev, (e) => { console.error(e); terminar(3); });
for (const ev of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(ev, () => terminar(4));

async function json(ruta) {
  for (let i = 0; i < 200; i++) {
    try { return await (await fetch(`http://127.0.0.1:${PUERTO}${ruta}`)).json(); } catch { await esperar(100); }
  }
  throw new Error('Edge no abrió el puerto de pruebas');
}
navegador = await Cdp.conectar((await json('/json/version')).webSocketDebuggerUrl);
await navegador.enviar('Target.setDiscoverTargets', { discover: true });
// pestañas que se abren (y las direcciones que van tomando): para revisar a dónde lleva el botón
const pestanasNuevas = [];
const anotar = (p) => {
  if (p.targetInfo.type !== 'page') return;
  let t = pestanasNuevas.find((x) => x.targetId === p.targetInfo.targetId);
  if (!t) { t = { targetId: p.targetInfo.targetId, urls: [] }; pestanasNuevas.push(t); }
  if (p.targetInfo.url && !t.urls.includes(p.targetInfo.url)) t.urls.push(p.targetInfo.url);
};
navegador.on('Target.targetCreated', anotar);
navegador.on('Target.targetInfoChanged', anotar);
const abrioDescargas = () => pestanasNuevas.some((t) => t.urls.includes(DESCARGAS));

async function esperarQue(c, expr, ms) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    try { if (await c.eval(`!!(${expr})`)) return true; } catch { /* la página está cargando */ }
    await esperar(100);
  }
  return false;
}

/** Abre una página en un perfil nuevo (sin datos guardados ni service worker) del tamaño pedido. */
async function abrir({ url, ancho, alto, antes, proxy }) {
  const ctx = await navegador.enviar('Target.createBrowserContext', proxy ? { proxyServer: proxy } : {});
  const { targetId } = await navegador.enviar('Target.createTarget', { url: 'about:blank', browserContextId: ctx.browserContextId });
  const objetivo = (await json('/json/list')).find((t) => t.id === targetId);
  const c = await Cdp.conectar(objetivo.webSocketDebuggerUrl);
  c.ctx = ctx.browserContextId;
  c.reg = { errores: [], consola: [], red: [] };
  c.on('Runtime.exceptionThrown', (p) => c.reg.errores.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text));
  c.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error' || p.type === 'warning' || p.type === 'assert') c.reg.consola.push(`${p.type}: ${p.args.map((a) => a.value ?? a.description).join(' ')}`); });
  c.on('Log.entryAdded', (p) => { if (p.entry.level === 'error' || p.entry.level === 'warning') c.reg.consola.push(`${p.entry.level} (${p.entry.source}): ${p.entry.text} ${p.entry.url || ''}`.trim()); });
  c.on('Network.requestWillBeSent', (p) => { if (/^https?:/.test(p.request.url)) c.reg.red.push(p.request.url); });
  for (const d of ['Runtime.enable', 'Log.enable', 'Network.enable', 'Page.enable']) await c.enviar(d);
  await c.enviar('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: ancho < 768 });
  if (antes) await antes(c);
  await c.enviar('Page.navigate', { url });
  const lista = await esperarQue(c, `document.querySelector('#portada .pt-version') && !document.getElementById('carga')`, 40000);
  if (!lista) throw new Error(`No cargó la pantalla de inicio: ${url}`);
  await esperar(400);
  return c;
}
async function cerrar(c) {
  c.cerrar();
  try { await navegador.enviar('Target.disposeBrowserContext', { browserContextId: c.ctx }); } catch { /* nada */ }
}
async function captura(c, nombre, clip) {
  const r = await c.enviar('Page.captureScreenshot', clip ? { format: 'png', clip: { ...clip, scale: 2 } } : { format: 'png' });
  const archivo = path.join(SALIDA, `${nombre}.png`);
  fs.writeFileSync(archivo, Buffer.from(r.data, 'base64'));
  log(`      captura: ${archivo}`);
}

// Medidas de la pantalla de inicio (posiciones reales en la ventana, con el zoom que aplica encajarPortada)
const MEDIR = `(() => {
  const q = (s) => document.querySelector(s);
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom) }; };
  const vis = (el) => !!el && !el.hidden && el.getClientRects().length > 0 && !el.closest('[hidden]');
  const choca = (a, b, m = 0) => !!(a && b && a.x < b.r + m && b.x < a.r + m && a.y < b.b + m && b.y < a.b + m);
  const esq = r(q('#portada .pt-esquina')), ver = r(q('#portada .pt-version')), aut = r(q('#portada .pt-autor'));
  const tem = r(q('#portada .pt-temas')), caja = r(q('#portada .pt-caja')), logo = vis(q('#portada .pt-inst')) ? r(q('#portada .pt-inst')) : null;
  const btn = q('#portada .btn-novedad'), apl = q('#portada .btn-novedad-aplicar');
  const b = vis(btn) ? r(btn) : null, a = vis(apl) ? r(apl) : null;
  const piezas = [...document.querySelectorAll('#portada .tarjeta, #portada .pt-lab, #portada .pt-cont, #portada .pt-marca')].map(r);
  const otrosPie = [...document.querySelectorAll('#portada .pt-pie > *')].filter((e) => e !== btn && e !== apl && vis(e)).map(r);
  const autor = q('#portada .pt-autor');
  return {
    portada: vis(q('#portada')), version: q('#portada .pt-version')?.textContent || null, autor: autor?.textContent || null,
    ajustes: (window.__em3d && window.__em3d.ajustes && window.__em3d.ajustes.tema) || 'claro',
    boton: b ? btn.textContent : null, aplicar: a ? apl.textContent : null,
    separacion: ver && aut ? ver.x - aut.r : null,
    versionDentro: !!ver && ver.x >= 0 && ver.r <= innerWidth && ver.b <= innerHeight,
    autorCompleto: !!autor && autor.scrollWidth <= autor.clientWidth + 1 && aut.x >= 0,
    chocaTemas: choca(esq, tem, 4), chocaCaja: choca(esq, caja, 2), chocaLogo: choca(esq, logo, 2),
    botonEnPie: b ? !!btn.closest('.pt-pie') : null,
    botonChoca: b || a ? piezas.concat(otrosPie).some((p) => choca(b, p) || choca(a, p)) || choca(b, esq) || choca(a, esq) : null,
    botonDentro: b ? b.x >= 0 && b.r <= innerWidth && b.b <= innerHeight : null,
    gpu: (window.__em3d && window.__em3d.gpu) || '', rect: { esq, ver, aut, tem, caja, boton: b },
  };
})()`;
const COLORES = `(() => {
  const cs = (s, p) => getComputedStyle(document.querySelector(s))[p];
  return { texto: cs('#portada .pt-version', 'color'), fondo: cs('#portada .pt-version', 'backgroundColor'),
    autor: cs('#portada .pt-autor', 'color'), autorOpacidad: cs('#portada .pt-autor', 'opacity'),
    pagina: getComputedStyle(document.documentElement).getPropertyValue('--fondo').trim(),
    botonTexto: document.querySelector('.btn-novedad') ? cs('.btn-novedad', 'color') : null,
    botonFondo: document.querySelector('.btn-novedad') ? cs('.btn-novedad', 'backgroundColor') : null };
})()`;
const rgba = (s) => { const n = (String(s).match(/[\d.]+/g) || []).map(Number); return s.startsWith('#') ? [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1] : [n[0], n[1], n[2], n[3] ?? 1]; };
const sobre = (c, f) => [0, 1, 2].map((i) => c[i] * c[3] + f[i] * (1 - c[3]));
const lum = (c) => { const l = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

function revisarPortada(m, nombre, { boton }) {
  prueba(`${nombre}: se ve la versión v${VERSION} abajo a la derecha`, m.version === `v${VERSION}` && m.versionDentro, m.rect.ver);
  prueba(`${nombre}: derechos de autor intactos y sin cortes`, m.autor === AUTOR && m.autorCompleto);
  prueba(`${nombre}: versión separada de los derechos (≥ 8 px)`, m.separacion >= 8, `${m.separacion} px`);
  prueba(`${nombre}: la esquina no choca con la paleta, las tarjetas ni el logo`, !m.chocaTemas && !m.chocaCaja && !m.chocaLogo, { temas: m.chocaTemas, caja: m.chocaCaja, logo: m.chocaLogo });
  if (boton) {
    prueba(`${nombre}: aparece "${boton}" en la fila de abajo de la portada`, m.boton === boton && m.botonEnPie && m.botonDentro, m.rect.boton);
    prueba(`${nombre}: el botón no choca con tarjetas, otros botones ni la esquina`, m.botonChoca === false);
  } else {
    prueba(`${nombre}: NO aparece el botón de actualizar`, m.boton === null && m.aplicar === null);
  }
}
function revisarConsola(c, nombre, { permitir = [] } = {}) {
  const consola = c.reg.consola.filter((t) => !permitir.some((re) => re.test(t)));
  prueba(`${nombre}: sin errores de JavaScript ni en la consola`, c.reg.errores.length === 0 && consola.length === 0, c.reg.errores.concat(consola).slice(0, 4));
}

const TAMANOS = [[1920, 1080], [1366, 768]];
try {
  /* ---------- 1) web al día ---------- */
  for (const [w, h] of TAMANOS) {
    const c = await abrir({ url: 'http://127.0.0.1:8765/index.html', ancho: w, alto: h });
    await esperarQue(c, `performance.getEntriesByType('resource').some((e) => /version\\.json/.test(e.name))`, 8000);
    await esperar(800);
    const m = await c.eval(MEDIR);
    if (w === 1920) log(`      (tarjeta de video en Edge sin pantalla: ${m.gpu || 'sin dato'})`);
    revisarPortada(m, `Web al día ${w}×${h}`, { boton: null });
    prueba(`Web al día ${w}×${h}: consultó version.json del mismo sitio`, c.reg.red.some((u) => u.startsWith('http://127.0.0.1:8765/version.json')));
    revisarConsola(c, `Web al día ${w}×${h}`);
    await captura(c, `web-al-dia-${w}x${h}`);
    await captura(c, `web-al-dia-${w}x${h}-esquina`, { x: w - 520, y: h - 60, width: 520, height: 60 });
    await cerrar(c);
  }

  /* ---------- 1b) web sin conexión: la página queda guardada una sola vez y abre con el servidor apagado ---------- */
  {
    servidor(path.join(FUENTE, 'dist', 'web'), 8768);
    const suyo = hijos[hijos.length - 1];
    for (let i = 0; i < 50 && !await fetch('http://127.0.0.1:8768/version.json').then(() => true, () => false); i++) await esperar(100);
    const c = await abrir({ url: 'http://127.0.0.1:8768/', ancho: 1366, alto: 768 });
    const listo = await esperarQue(c, `navigator.serviceWorker && navigator.serviceWorker.controller`, 15000);
    // se recarga ya con el service worker al mando, que es cuando podría guardar una segunda copia
    await c.enviar('Page.reload'); await esperar(500);
    await esperarQue(c, `document.querySelector('#portada .pt-version') && !document.getElementById('carga')`, 20000);
    await esperar(800);
    const copias = await c.eval(`(async () => { const L = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) { const p = new URL(r.url).pathname; if (p.endsWith('/') || p.endsWith('.html')) L.push(k + ' ' + p); } return L; })()`);
    prueba('Web sin conexión: la página se guarda una sola vez', listo && copias.length === 1, copias);
    suyo.kill(); await esperar(400);
    const apagado = !await fetch('http://127.0.0.1:8768/version.json').then(() => true, () => false);
    await c.eval('window.__antes = 1');
    await c.enviar('Page.navigate', { url: 'http://127.0.0.1:8768/' });
    const abre = await esperarQue(c, `window.__antes === undefined && document.querySelector('#portada .pt-version') && !document.getElementById('carga')`, 20000);
    prueba('Web sin conexión: abre desde la copia guardada, con el servidor apagado', apagado && abre);
    await cerrar(c);
  }

  /* ---------- 2) web con una versión oficial más nueva (simulada por el servidor local) ---------- */
  for (const [w, h] of TAMANOS) {
    const c = await abrir({ url: 'http://127.0.0.1:8766/index.html', ancho: w, alto: h });
    const aparece = await esperarQue(c, `(() => { const b = document.querySelector('#portada .btn-novedad'); return b && !b.hidden; })()`, 10000);
    await esperar(500);
    const m = await c.eval(MEDIR);
    prueba(`Web con versión nueva ${w}×${h}: el botón aparece solo, en segundo plano`, aparece);
    revisarPortada(m, `Web con versión nueva ${w}×${h}`, { boton: `↻ Actualizar a v${NUEVA}` });
    await captura(c, `web-con-actualizacion-${w}x${h}`);
    if (w === 1366) {
      // entrar a un módulo: el botón no está ahí y no impide entrar
      await c.eval(`document.querySelector('#portada .pt-lab').click()`);
      const enModulo = await esperarQue(c, `window.__em3d.modoId === 'libre' && document.getElementById('portada').hidden`, 8000);
      await esperar(800);
      const visibles = await c.eval(`[...document.querySelectorAll('.btn-novedad, .btn-novedad-aplicar')].filter((b) => b.getClientRects().length > 0).length`);
      prueba('Web con versión nueva: se entra al Laboratorio libre sin problemas', enModulo);
      prueba('Web con versión nueva: dentro del módulo NO hay botón de actualizar', visibles === 0, `${visibles} visibles`);
      await captura(c, `web-con-actualizacion-en-laboratorio-${w}x${h}`);
      await c.eval(`window.__em3d.irModo('inicio')`);
      await esperarQue(c, `!document.getElementById('portada').hidden`, 5000);
      await esperar(500);
      const m2 = await c.eval(MEDIR);
      prueba('Web con versión nueva: al volver al inicio, el botón está de nuevo', m2.boton === `↻ Actualizar a v${NUEVA}`);
      // el botón recarga la página (con la versión nueva del sitio)
      await c.eval(`window.__recargaPrueba = 1; document.querySelector('#portada .btn-novedad').click()`);
      const recargo = await esperarQue(c, `window.__recargaPrueba === undefined && document.querySelector('#portada .pt-version')`, 15000);
      prueba('Web con versión nueva: el botón recarga la página', recargo);
    }
    revisarConsola(c, `Web con versión nueva ${w}×${h}`);
    await cerrar(c);
  }

  /* ---------- 3) archivo suelto al día (version.json REAL del sitio publicado) ---------- */
  const urlSuelto = pathToFileURL(SUELTO).href;
  for (const [w, h] of TAMANOS) {
    const c = await abrir({ url: urlSuelto, ancho: w, alto: h });
    const pidio = await esperarQue(c, `performance.getEntriesByType('resource').some((e) => /version\\.json/.test(e.name))`, 9000);
    await esperar(2500);
    const m = await c.eval(MEDIR);
    revisarPortada(m, `Archivo suelto ${w}×${h}`, { boton: null });
    prueba(`Archivo suelto ${w}×${h}: consultó version.json en GitHub Pages (https)`, pidio && c.reg.red.some((u) => u.startsWith('https://antonnio999.github.io/Espacio-Molecular-3D/version.json')));
    revisarConsola(c, `Archivo suelto ${w}×${h}`);
    await captura(c, `suelto-al-dia-${w}x${h}`);
    await cerrar(c);
  }

  /* ---------- 4) archivo suelto con versión nueva y sin internet (consulta interceptada en el navegador de prueba) ---------- */
  const interceptar = (respuesta) => async (c) => {
    await c.enviar('Fetch.enable', { patterns: [{ urlPattern: '*version.json*' }] });
    c.on('Fetch.requestPaused', (p) => {
      if (respuesta === 'sin-red') { c.enviar('Fetch.failRequest', { requestId: p.requestId, errorReason: 'InternetDisconnected' }).catch(() => {}); return; }
      c.enviar('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, body: Buffer.from(respuesta).toString('base64'),
        responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }] }).catch(() => {});
    });
  };
  {
    const [w, h] = [1366, 768];
    const simulado = JSON.stringify({ version: '2099-01-01 00:00:00', version_app: NUEVA, fecha: '2099-01-01', url_descarga: DESCARGAS });
    // proxy inexistente: nada de este perfil sale a internet (la pestaña de descargas no carga GitHub de verdad)
    const c = await abrir({ url: urlSuelto, ancho: w, alto: h, antes: interceptar(simulado), proxy: 'http://127.0.0.1:9' });
    await esperarQue(c, `(() => { const b = document.querySelector('#portada .btn-novedad'); return b && !b.hidden; })()`, 10000);
    await esperar(400);
    revisarPortada(await c.eval(MEDIR), `Archivo suelto con versión nueva ${w}×${h}`, { boton: `⤓ Actualizar a v${NUEVA}` });
    await captura(c, `suelto-con-actualizacion-${w}x${h}`);
    pestanasNuevas.length = 0;
    await c.eval(`document.querySelector('#portada .btn-novedad').click()`, true, true); // como un clic de la persona
    await esperar(1500);
    prueba('Archivo suelto: el botón abre la página oficial de descargas en una pestaña nueva', abrioDescargas(), pestanasNuevas.map((t) => t.urls));
    for (const t of pestanasNuevas) { try { await navegador.enviar('Target.closeTarget', { targetId: t.targetId }); } catch { /* nada */ } }
    prueba('Archivo suelto: la página sigue en la pantalla de inicio', await c.eval(`!document.getElementById('portada').hidden`));
    revisarConsola(c, `Archivo suelto con versión nueva ${w}×${h}`);
    await cerrar(c);

    const s = await abrir({ url: urlSuelto, ancho: w, alto: h, antes: interceptar('sin-red'), proxy: 'http://127.0.0.1:9' });
    await esperar(5000);
    const m = await s.eval(MEDIR);
    revisarPortada(m, `Archivo suelto sin internet ${w}×${h}`, { boton: null });
    prueba('Archivo suelto sin internet: sin errores de JavaScript ni mensajes de la app', s.reg.errores.length === 0 && !s.reg.consola.some((t) => /^(error|warning|assert):/.test(t)), s.reg.errores);
    const deRed = s.reg.consola.filter((t) => /\(network\)/.test(t));
    log(`      (líneas que escribe el propio navegador al fallar la conexión: ${deRed.length ? deRed.join(' | ') : 'ninguna'})`);
    await cerrar(s);
  }

  /* ---------- 5) página de la app Tauri con su puente real (Rust simulado con el mismo aviso) ---------- */
  {
    const [w, h] = [1366, 768];
    const puente = fs.readFileSync(path.join(AQUI, 'src-tauri', 'src', 'puente.js'), 'utf8').replace('__EM3D_VERSION_APP__', VERSION);
    const conPuente = async (c) => {
      // canal de Tauri simulado: aplicar_actualizacion responde true (Rust cambió la página); el resto, nada
      await c.enviar('Page.addScriptToEvaluateOnNewDocument', { source: `window.__TAURI_INTERNALS__ = { invoke: (cmd) => { (window.__llamadas = window.__llamadas || []).push(cmd); return Promise.resolve(cmd === 'aplicar_actualizacion' ? true : false); } };` });
      await c.enviar('Page.addScriptToEvaluateOnNewDocument', { source: puente });
    };
    // em3d.localhost: el mismo nombre que ve WebView2 en Windows (Edge lo resuelve a 127.0.0.1)
    const c = await abrir({ url: 'http://em3d.localhost:8767/index.html?exe=1', ancho: w, alto: h, antes: conPuente, proxy: 'http://127.0.0.1:9' });
    await esperar(3500);
    let m = await c.eval(MEDIR);
    prueba('Tauri: el puente da la versión del ejecutable', (await c.eval(`window.escritorio.version`)) === VERSION && m.version === `v${VERSION}`);
    revisarPortada(m, `Tauri al día ${w}×${h}`, { boton: null });
    prueba('Tauri: la página NO se conecta a internet (busca Rust)', !c.reg.red.some((u) => /version\.json/.test(u)), c.reg.red.filter((u) => !u.includes('em3d.localhost')));
    await captura(c, `tauri-al-dia-${w}x${h}`);
    await c.eval(AVISO_RUST(NUEVA, false));
    await esperar(300);
    revisarPortada(await c.eval(MEDIR), `Tauri con versión nueva ${w}×${h}`, { boton: `⤓ Actualizar a v${NUEVA}` });
    await captura(c, `tauri-con-actualizacion-${w}x${h}`);
    pestanasNuevas.length = 0;
    await c.eval(`document.querySelector('#portada .btn-novedad').click()`, true, true); // como un clic de la persona
    await esperar(1200);
    prueba('Tauri: el botón pide abrir la página de descargas (Rust la manda al navegador del sistema)', abrioDescargas(), pestanasNuevas.map((t) => t.urls));
    for (const t of pestanasNuevas) { try { await navegador.enviar('Target.closeTarget', { targetId: t.targetId }); } catch { /* nada */ } }
    await c.eval(AVISO_RUST(NUEVA, true));
    await esperar(300);
    m = await c.eval(MEDIR);
    prueba('Tauri con página ya descargada: aparece "Usar la versión descargada"', m.aplicar === '↻ Usar la versión descargada' && m.botonChoca === false, m.aplicar);
    await captura(c, `tauri-con-actualizacion-y-descarga-${w}x${h}`);
    await c.eval(`window.__recargaPrueba = 1; document.querySelector('#portada .btn-novedad-aplicar').click()`);
    const recargo = await esperarQue(c, `window.__recargaPrueba === undefined && document.querySelector('#portada .pt-version')`, 15000);
    prueba('Tauri: "Usar la versión descargada" llama a aplicar_actualizacion y recarga', recargo);
    revisarConsola(c, `Tauri ${w}×${h}`);
    await cerrar(c);
  }

  /* ---------- 6) paletas de color: contraste de la versión y del botón ---------- */
  {
    const c = await abrir({ url: 'http://127.0.0.1:8766/index.html', ancho: 1366, alto: 768 });
    await esperarQue(c, `(() => { const b = document.querySelector('#portada .btn-novedad'); return b && !b.hidden; })()`, 10000);
    const temas = await c.eval(`[...document.querySelectorAll('#portada .pt-temas .tema-p')].map((b) => b.getAttribute('aria-label'))`);
    for (let i = 0; i < temas.length; i++) {
      await c.eval(`document.querySelectorAll('#portada .pt-temas .tema-p')[${i}].click()`);
      await esperar(700);
      const k = await c.eval(COLORES);
      const fondo = rgba(k.pagina);
      const pastilla = sobre(rgba(k.fondo), fondo);
      const cv = contraste(rgba(k.texto), pastilla);
      const cb = k.botonFondo ? contraste(rgba(k.botonTexto), sobre(rgba(k.botonFondo), fondo)) : 0;
      prueba(`Paleta "${temas[i]}": versión legible (contraste ${cv.toFixed(1)}:1, mínimo 4,5) y botón (${cb.toFixed(1)}:1)`, cv >= 4.5 && cb >= 4.5);
      const m = await c.eval(MEDIR);
      prueba(`Paleta "${temas[i]}": nada se solapa`, !m.chocaTemas && !m.chocaCaja && m.separacion >= 8 && m.botonChoca === false);
      await captura(c, `paleta-${i + 1}-${temas[i].toLowerCase().replace(/[^a-z0-9]+/g, '-')}-1366x768-esquina`, { x: 1366 - 520, y: 768 - 60, width: 520, height: 60 });
      if (i === 1 || i === 4) await captura(c, `paleta-${i + 1}-${temas[i].toLowerCase().replace(/[^a-z0-9]+/g, '-')}-1366x768`);
    }
    revisarConsola(c, 'Paletas');
    await cerrar(c);
  }

  /* ---------- 7) ventanas más angostas ---------- */
  for (const [w, h, nombre] of [[1280, 720, 'notebook'], [1100, 700, 'ventana-mediana'], [900, 600, 'ventana-minima-tauri'], [375, 812, 'celular']]) {
    const c = await abrir({ url: 'http://127.0.0.1:8766/index.html', ancho: w, alto: h });
    await esperarQue(c, `(() => { const b = document.querySelector('#portada .btn-novedad'); return b && !b.hidden; })()`, 10000);
    await esperar(500);
    // desde la 1.4.0 la letra de la portada no se achica: en una ventana chica se desliza, y el pie se mira al llegar abajo
    const baja = await c.eval(`(() => { const p = document.getElementById('portada'); p.scrollTop = p.scrollHeight; return Math.round(p.scrollTop); })()`);
    await esperar(200);
    log(`      (hay que deslizar ${baja} px para ver el pie de la portada)`);
    revisarPortada(await c.eval(MEDIR), `Ventana ${w}×${h}`, { boton: `↻ Actualizar a v${NUEVA}` });
    await captura(c, `angosta-${nombre}-${w}x${h}`);
    await cerrar(c);
  }
} catch (e) {
  prueba('la verificación terminó sin errores', false, String(e && e.stack || e));
} finally {
  const fallas = resultados.filter((r) => !r.ok).length;
  log(`\n${resultados.length - fallas} de ${resultados.length} revisiones bien${fallas ? ` · ${fallas} con FALLA` : ''}`);
  try {
    fs.writeFileSync(path.join(SALIDA, 'informe.txt'), registro.join('\n') + '\n');
    fs.writeFileSync(path.join(SALIDA, 'informe.json'), JSON.stringify({ version: VERSION, simulada: NUEVA, resultados }, null, 2));
  } finally {
    await terminar(fallas ? 1 : 0);
  }
}
