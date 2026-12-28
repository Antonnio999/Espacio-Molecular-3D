// La web instalada, de verdad: un sitio igual al de GitHub Pages (con su subcarpeta) servido desde este computador, un Edge sin ventana y en
// silencio, y la conexión que se corta, se cuelga o entrega versiones nuevas y rotas. Las reglas sueltas las prueba tools/pruebas/sin_internet.mjs.
//
//   node tools/probar-sin-internet.mjs                                       (antes: node ../tools/build.mjs)
//   node tools/probar-sin-internet.mjs --partes=basico,colgada,nueva,rota,historia,vista,archivo --salida=sin-internet
//   node tools/probar-sin-internet.mjs --partes=capturas                     vuelve a sacar las dos capturas del manifiesto
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { esperar } from './cdp.mjs';
import { JS_SOLAPES, abrirEdge } from './edge.mjs';

const AQUI = path.resolve(import.meta.dirname, '..'), FUENTE = path.resolve(AQUI, '..'), RAIZ = path.resolve(FUENTE, '..'), WEB = path.join(FUENTE, 'dist/web');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const PARTES = arg('partes', 'basico,colgada,nueva,rota,historia,vista,archivo').split(','), SALIDA = path.join(AQUI, 'verificacion', arg('salida', 'sin-internet'));
const SUELTO = path.join(FUENTE, 'dist/Espacio_Molecular_3D.html'), PUERTO = 8772, SITIO = `http://127.0.0.1:${PUERTO}/Espacio-Molecular-3D/`, Q = JSON.stringify;
if (!fs.existsSync(path.join(WEB, 'sw.js'))) { console.error('Falta dist/web → correr antes: node ../tools/build.mjs'); process.exit(2); }
fs.rmSync(SALIDA, { recursive: true, force: true }); fs.mkdirSync(SALIDA, { recursive: true });

/* ---------- las versiones: la armada, una más nueva, una que no parte y las publicadas ---------- */
const archivos = (dir) => Object.fromEntries(fs.readdirSync(dir, { recursive: true }).filter((f) => fs.statSync(path.join(dir, f)).isFile()).map((f) => [f.replace(/\\/g, '/'), fs.readFileSync(path.join(dir, f))]));
const ACTUAL = archivos(WEB), PLANTILLA = fs.readFileSync(path.join(FUENTE, 'web/sw.plantilla.js'), 'utf8'), INFO = JSON.parse(ACTUAL['version.json'].toString()), FECHA = INFO.version;
const huella = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 12);
function otra(fecha, app, tocar = (t) => t) {
  const html = Buffer.from(tocar(ACTUAL['index.html'].toString().replace(`content="${FECHA}"`, `content="${fecha}"`)));
  return { ...ACTUAL, 'index.html': html, 'version.json': Buffer.from(JSON.stringify({ ...INFO, version: fecha, version_app: app })), 'sw.js': Buffer.from(PLANTILLA.replaceAll('__VERSION__', huella(html)).replace('__FECHA__', fecha).replace('__APP__', app).replace('__PESO__', String(html.length))) };
}
const NUEVA = otra('2099-01-01 00:00:00', '9.9.9'), ROTA = otra('2099-02-01 00:00:00', '9.9.10', (t) => t.replace('*/\n(()=>{', '*/\n(()=>{throw new Error("rota a propósito");'));
const publicada = (tag) => Object.fromEntries(['index.html', 'sw.js', 'version.json', 'manifest.webmanifest', ...execFileSync('git', ['ls-tree', '-r', '--name-only', tag, 'iconos'], { cwd: RAIZ }).toString().trim().split('\n')].map((f) => [f, execFileSync('git', ['show', `${tag}:${f}`], { cwd: RAIZ, maxBuffer: 64e6 })]));

/* ---------- el sitio ---------- */
let sitio = ACTUAL, colgado = false; const pedidos = [], TIPOS = { html: 'text/html; charset=utf-8', json: 'application/json', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png', webp: 'image/webp' };
const servidor = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = p.startsWith('/Espacio-Molecular-3D/') ? p.slice(22) || 'index.html' : null; pedidos.push(f || p);
  if (colgado) return; // conecta y no responde nunca: el wifi del colegio sin salida a internet
  if (!f || !sitio[f]) { res.writeHead(404).end(); return; }
  const e = `"${huella(sitio[f])}"`; // como GitHub Pages: con etiqueta y diez minutos de vigencia
  if (req.headers['if-none-match'] === e) { res.writeHead(304, { ETag: e, 'Cache-Control': 'max-age=600' }).end(); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[f.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'max-age=600', ETag: e }); res.end(sitio[f]);
});
const conectar = () => new Promise((ok, no) => { servidor.once('error', no); servidor.listen(PUERTO, '127.0.0.1', ok); }), cortar = () => new Promise((ok) => { servidor.closeAllConnections(); servidor.close(ok); });
await conectar();

const informe = []; let fallas = 0;
const log = (s) => { console.log(s); informe.push(s); };
const ver = (si, que, det = '') => { if (!si) fallas++; log(`${si ? '  ✓' : 'FALLA:'} ${que}${si || det === '' ? '' : ` · ${typeof det === 'string' ? det : Q(det)}`}`); return !!si; };

const nav = await abrirEdge({ aqui: AQUI, pagina: SUELTO, url: SITIO, puerto: Number(arg('puerto', '9340')), prefijo: 'sinred' }).catch((e) => { console.error(e); process.exit(3); });
const { c, errores, donde } = nav, js = (t) => c.eval(t);
const hasta = async (que, tope = 15000) => { const fin = Date.now() + tope; while (Date.now() < fin) { if (await js(`!!(${que})`).catch(() => false)) return true; await esperar(60); } return false; };
const LISTA = `window.__em3d && !document.getElementById('carga')`, SENAL = `[...document.querySelectorAll('.sin-red.lista')].some((e) => !e.hidden)`, FECHA_AHORA = `document.querySelector('meta[name="em3d-version"]').content`;
const abrir = async (url = SITIO, tope = 20000) => { await c.enviar('Page.navigate', { url: 'about:blank' }); await esperar(120); const t = Date.now(); await c.enviar('Page.navigate', { url }).catch(() => {}); const si = await hasta(LISTA, tope); return si ? Date.now() - t : 0; };
const recargar = async (tope = 20000) => { await js('window.__antes = 1').catch(() => {}); const t = Date.now(); await c.enviar('Page.reload'); return await hasta(`window.__antes === undefined && ${LISTA}`, tope) ? Date.now() - t : 0; };
const copias = () => js(`(async () => { const l = []; for (const k of await caches.keys()) if (k !== 'em3d-estado') for (const r of await (await caches.open(k)).keys()) if (/\\.html$|\\/$/.test(new URL(r.url).pathname)) l.push(k.slice(5)); return l; })()`);
const red = async (si) => { await c.enviar('Network.enable'); await c.enviar('Network.emulateNetworkConditions', { offline: !si, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); if (si) await conectar(); else await cortar(); };
const limpio = async (que = ACTUAL) => { sitio = que; colgado = false; await c.enviar('Page.navigate', { url: 'about:blank' }); await esperar(150); await c.enviar('Storage.clearDataForOrigin', { origin: `http://127.0.0.1:${PUERTO}`, storageTypes: 'all' }); await c.enviar('Network.clearBrowserCache'); };
const dibuja = () => js(`(() => { const a = __em3d, c = document.createElement('canvas'); c.width = 160; c.height = 90; a.renderer.render(a.scene, a.camera); const x = c.getContext('2d'); x.drawImage(a.renderer.domElement, 0, 0, 160, 90); const d = x.getImageData(0, 0, 160, 90).data, s = new Set(); for (let k = 0; k < d.length; k += 4) s.add((d[k] >> 4) << 8 | (d[k + 1] >> 4) << 4 | d[k + 2] >> 4); return s.size; })()`);
const captura = (n) => c.captura(path.join(SALIDA, `${n}.png`));
const sinSolapes = async (que) => { const s = await js(JS_SOLAPES); ver(!s.length, `${que}: nada encimado`, s); };
const BOTON = `document.querySelector('#portada .btn-novedad')`;

const HACE = {
  /* ---------- se guarda, se corta internet y se usa ---------- */
  async basico() {
    await limpio(); ver(await abrir() > 0, 'la web abre'); const antes = pedidos.length;
    ver(await hasta(SENAL), 'la portada avisa «✓ Lista para usar sin internet»', await js(`[...document.querySelectorAll('.sin-red')].map((e) => [e.hidden, e.textContent])`));
    const r = await js(`navigator.serviceWorker.getRegistration().then((r) => ({ alcance: r.scope, activo: r.active && r.active.state, espera: !!r.waiting, manda: !!navigator.serviceWorker.controller, veces: 1 }))`);
    ver(r.alcance === SITIO && r.activo === 'activated' && !r.espera && r.manda, 'el service worker quedó activo, con el alcance de la subcarpeta', r); ver((await copias()).join() === huella(ACTUAL['index.html']), 'hay una sola copia y su huella es la de la página', await copias());
    const m = await c.enviar('Page.getAppManifest'); ver(m.url === `${SITIO}manifest.webmanifest` && !(m.errors || []).length, 'el navegador lee el manifiesto sin reparos', m.errors);
    const ins = await c.enviar('Page.getInstallabilityErrors').catch(() => null); if (ins) ver(!ins.installabilityErrors.filter((e) => e.errorId !== 'in-incognito').length, 'y la considera instalable', ins.installabilityErrors);
    for (const f of ['capturas/ancha.webp', 'capturas/angosta.webp', 'iconos/icono-mascara-512.png']) ver(await js(`fetch(${Q(f)}, { cache: 'reload' }).then((r) => r.ok && r.blob()).then((b) => createImageBitmap(b)).then((i) => i.width)`).catch(() => 0) > 0, `${f} se puede ver`);
    log(`    (pedidos después de abrir: ${pedidos.slice(antes).join(', ')})`);
    donde('sin internet'); await red(false); const vivo = await fetch(SITIO).then(() => true, () => false); ver(!vivo && !(await js('navigator.onLine')), 'internet cortado: el sitio no responde y el navegador lo sabe');
    const ms = await recargar(); ver(ms > 0, `sin internet se recarga y abre (${ms} ms)`); ver(await js(`performance.getEntriesByType('navigation')[0].workerStart > 0`), 'la entregó el service worker'); ver(await hasta(SENAL), 'y sigue diciendo que está lista');
    for (const s of ['enlace-ionico', 'sustancias-alotropos', 'vida-tierra', 'circuitos-casa', 'reacciones', 'tabla-tabla3d', 'modelos-bohr', 'libre', 'fuerzas-geometria', 'estequiometria-mol']) { const [id, ...x] = s.split('-'); await js(`__em3d.irModo(${Q(id)}, ${x.length ? Q(x.join('-')) : 'null'})`); await esperar(700); const n = await dibuja(); ver(n > 8, `sin internet, ${s} se dibuja (${n} tonos)`); }
    await js(`__em3d.irModo('enlace', 'ionico')`); await esperar(900); const enlace = await js(`(() => { __em3d.girarVista(1, 0.4); return new Promise((ok) => setTimeout(() => ok(__em3d.compartir.url()), 900)); })()`);
    const local = SITIO + enlace.slice(enlace.indexOf('#')); await abrir(local); await esperar(600); ver(await js(`__em3d.modoId + '-' + __em3d.subId`) === 'enlace-ionico', `sin internet, un código QR ya visitado abre su escena (${enlace.slice(enlace.indexOf('#')).slice(0, 40)}…)`); await captura('sin-internet-escena');
    for (const [h, que, si] of [['#libre', 'Laboratorio libre', `__em3d.modoId === 'libre'`], ['#tabla', 'Tabla periódica', `__em3d.modoId === 'tabla'`], ['#glosario', 'Glosario', `[...document.querySelectorAll('.dlg:not([hidden]) h2')].some((e) => /Glosario/.test(e.textContent))`], ['#inicio-mapa', 'Mi avance', `__em3d.modoId === 'inicio' && !!document.querySelector('#portada .en-mapa')`]]) { await abrir(SITIO + h); ver(await hasta(si, 3000), `acceso directo del ícono «${que}»`); }
    await red(true); donde('basico');
  },
  /* ---------- conecta y no responde ---------- */
  async colgada() {
    await limpio(); await abrir(); await hasta(SENAL); colgado = true; const ms = []; for (let i = 0; i < 3; i++) ms.push(await recargar()); colgado = false; servidor.closeAllConnections();
    const n = await js(`(() => { const n = performance.getEntriesByType('navigation')[0]; return Math.round(n.responseEnd); })()`); ver(ms.every((x) => x > 0) && n < 1500, `con el wifi que conecta y no responde, la página llega en ${n} ms (dibujada en ${ms.join(', ')} ms)`);
  },
  /* ---------- sale una versión nueva ---------- */
  async nueva() {
    await limpio(); await abrir(); await hasta(SENAL); await js(`localStorage.setItem('em3d-prueba', '"queda"')`); sitio = NUEVA;
    await js(`__em3d.ponerDocente(true)`); await recargar(); await hasta(`navigator.serviceWorker.getRegistration().then ? true : true`); let espera = false; for (let i = 0; i < 100 && !espera; i++) { espera = await js(`navigator.serviceWorker.getRegistration().then((r) => !!r.waiting)`); await esperar(100); }
    ver(espera && await js(FECHA_AHORA) === FECHA, 'la nueva se guarda aparte y se sigue en la de siempre'); await esperar(3200); ver(await js(`__em3d.ajustes.docente && ![...document.querySelectorAll('.btn-novedad')].some((b) => b.getClientRects().length)`), 'en Modo docente no se avisa nada, aunque ya esté guardada');
    await js(`__em3d.ponerDocente(false); __em3d.irModo('inicio')`); ver(await hasta(`${BOTON} && ${BOTON}.getClientRects().length && /¿Usarla ahora\\?/.test(${BOTON}.textContent)`, 6000), 'fuera de él, la portada pregunta: «Hay una versión nueva. ¿Usarla ahora?»', await js(`${BOTON} && ${BOTON}.textContent`)); await captura('version-nueva'); await sinSolapes('portada con la versión nueva');
    ver((await copias()).length === 2, 'hay dos copias: la que se usa y la nueva'); await js(`window.__antes = 1`); await esperar(1500); ver(await js(`window.__antes === 1`), 'no se recarga sola');
    await js(`${BOTON}.click()`); ver(await hasta(`window.__antes === undefined && ${LISTA} && ${FECHA_AHORA} === '2099-01-01 00:00:00'`), 'al aceptar, se abre la nueva', await js(FECHA_AHORA)); ver(await hasta(SENAL), 'y queda lista sin internet'); await esperar(400); ver((await copias()).join() === huella(NUEVA['index.html']), 'recién ahí se borra la anterior', await copias());
    ver(await js(`localStorage.getItem('em3d-prueba')`) === '"queda"', 'lo guardado sigue igual'); await red(false); ver(await recargar() > 0 && await js(FECHA_AHORA) === '2099-01-01 00:00:00', 'sin internet abre la nueva'); await red(true);
    // el camino tranquilo: nadie acepta, se cierra la app y la próxima vez ya es la nueva
    await limpio(); await abrir(); await hasta(SENAL); sitio = NUEVA; await recargar(); for (let i = 0; i < 100 && !(await js(`navigator.serviceWorker.getRegistration().then((r) => !!r.waiting)`)); i++) await esperar(100); await c.enviar('Page.navigate', { url: 'about:blank' }); await esperar(1200); await abrir(); ver(await js(FECHA_AHORA) === '2099-01-01 00:00:00', 'si nadie acepta, al cerrar y volver a abrir ya es la nueva');
  },
  /* ---------- sale una versión que no parte ---------- */
  async rota() {
    await limpio(); await abrir(); await hasta(SENAL); sitio = ROTA; await recargar(); for (let i = 0; i < 100 && !(await js(`navigator.serviceWorker.getRegistration().then((r) => !!r.waiting)`)); i++) await esperar(100);
    donde('rota a propósito'); await c.enviar('Page.navigate', { url: 'about:blank' }); await esperar(1200); await abrir(SITIO, 2500); ver(await js(FECHA_AHORA) === '2099-02-01 00:00:00' && !(await js(`!!(${LISTA})`)), 'la versión rota no parte'); await esperar(400);
    ver(await abrir() > 0 && await js(FECHA_AHORA) === FECHA, 'la siguiente apertura vuelve a la anterior, que funciona', await js(FECHA_AHORA)); await red(false); ver(await recargar() > 0 && await js(FECHA_AHORA) === FECHA, 'también sin internet'); await red(true); donde('rota');
    // se dañan los datos guardados: se nota, se pide a internet y se repara
    await limpio(); await abrir(); await hasta(SENAL); await js(`(async () => { const k = (await caches.keys()).find((x) => x !== 'em3d-estado'); await (await caches.open(k)).put('./index.html', new Response('<html>a medi')); })()`); ver(await abrir() > 0, 'con la copia dañada abre igual, desde internet'); ver(await hasta(SENAL), 'y la copia se repara sola'); await red(false); ver(await recargar() > 0, 'sin internet, la reparada abre'); await red(true);
  },
  /* ---------- 1.4.1 → 1.5.0 → la de ahora, con progreso ---------- */
  async historia() {
    const v141 = publicada('v1.4.1'), v150 = publicada('v1.5.0'); await limpio(v141); await abrir(); for (let i = 0; i < 100 && !(await js(`!!navigator.serviceWorker.controller`)); i++) await esperar(100); ver(await js(`document.querySelector('#portada .pt-version').textContent`) === 'v1.4.1', 'parte con la 1.4.1 instalada');
    await js(`__em3d.irModo('enlace', 'ionico')`); await esperar(500); await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ ...JSON.parse(localStorage.getItem('em3d-ajustes') || '{}'), tema: 'pizarra', v: 2 }))`); await abrir(); const foto = () => js(`JSON.stringify(Object.keys(localStorage).filter((k) => !/ultimo|progreso|ajustes/.test(k)).sort().map((k) => [k, localStorage.getItem(k)]))`), g = await foto();
    const otroDia = () => c.enviar('Network.clearBrowserCache'); // GitHub Pages deja usar la página ya bajada durante diez minutos: aquí ya pasaron
    sitio = v150; await otroDia(); await abrir(); await esperar(1500); await abrir(); ver(await js(`document.querySelector('#portada .pt-version').textContent`) === 'v1.5.0', 'pasa a la 1.5.0'); await esperar(800);
    sitio = ACTUAL; await otroDia(); await abrir(); ver(await js(FECHA_AHORA) === FECHA, 'y de la 1.5.0 a la de ahora, en la primera apertura con internet'); ver(await hasta(SENAL), 'sin preguntar nada (ya es la que está abierta) y lista sin internet'); await esperar(500); ver((await copias()).join() === huella(ACTUAL['index.html']), 'de las copias viejas no queda ninguna', await copias());
    ver(await js(`document.documentElement.dataset.tema`) === 'pizarra' && await foto() === g, 'con la paleta y lo guardado intactos'); await red(false); ver(await recargar() > 0 && await js(FECHA_AHORA) === FECHA, 'sin internet abre la de ahora'); await red(true);
  },
  /* ---------- cómo se ve, en los 4 tamaños ---------- */
  async vista() {
    for (const [w, al] of [[1920, 1080], [1366, 768], [390, 844], [844, 390]]) {
      const t = `${w}x${al}`, cel = Math.min(w, al) < 500; await limpio(); await nav.tam([w, al]); await abrir(); await hasta(SENAL); await esperar(400); await sinSolapes(`${t} portada`); await captura(`portada-${t}`);
      const e = await js(`(() => { const s = [...document.querySelectorAll('#portada .sin-red')].find((x) => !x.hidden), p = document.getElementById('portada'); p.scrollTop = 1e6; const r = s.getBoundingClientRect(), o = [...document.querySelectorAll('#portada .pt-autor, #portada .pt-version, #portada .pt-temas')].map((x) => x.getBoundingClientRect()), pisa = o.some((q) => r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1); const v = { r: [r.left, r.top, r.right, r.bottom].map(Math.round), letra: parseFloat(getComputedStyle(s).fontSize), pisa, tarjeta: !!document.querySelector('.pt-instalar') && document.querySelector('.pt-instalar').getClientRects().length > 0, ancho: p.scrollWidth - p.clientWidth }; p.scrollTop = 0; return v; })()`);
      ver(!e.pisa && e.r[0] >= 0 && e.r[2] <= w && e.r[3] <= al && e.letra >= 12 && e.ancho <= 1, `${t}: la señal se lee y cabe`, e); ver(!e.tarjeta, `${t}: en la primera visita no hay tarjeta para instalar`);
      const ofrecer = () => js(`window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt() { window.__pidio = 1; }, userChoice: Promise.resolve({ outcome: 'dismissed' }) }))`), hay = () => js(`(() => { const t = document.querySelector('.pt-instalar'); return !!t && t.getClientRects().length > 0; })()`);
      await abrir(); await ofrecer(); await esperar(300); ver(await hay() === (w === 390), `${t}: en la segunda ${w === 390 ? 'aparece la tarjeta' : 'tampoco (el botón está abajo, como siempre)'}`); await sinSolapes(`${t} con la opción de instalar`); if (w === 390) { await captura(`tarjeta-${t}`); await js(`document.querySelector('.pt-inst-x').click()`); await abrir(); await ofrecer(); await esperar(300); ver(!(await hay()), `${t}: si la cierran, no vuelve`); }
      await js(`document.getElementById('btnAjustes').click()`); await esperar(300); ver(await js(`/✓ Lista para usar sin internet · versión \\d/.test([...document.querySelectorAll('#ajustes .sin-red')].map((x) => x.textContent).join())`), `${t}: Ajustes dice la señal con su versión`);
      await js(`[...document.querySelectorAll('#ajustes .btn')].find((b) => b.textContent === 'Preparar el curso').click()`); await esperar(350);
      const d = await js(`(() => { const d = document.getElementById('prepararCurso'), r = d.querySelector('.dlg-caja').getBoundingClientRect(), q = d.querySelector('svg.qr').getBoundingClientRect(), cu = d.querySelector('.dlg-cuerpo'); return { abierta: !d.hidden, fuera: r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1, qr: Math.round(q.width), pasos: d.querySelectorAll('.cur-eq li').length, letra: Math.min(...[...d.querySelectorAll('li, p, h3')].map((x) => parseFloat(getComputedStyle(x).fontSize))), ancho: cu.scrollWidth - cu.clientWidth, alto: cu.scrollHeight - cu.clientHeight, dibujos: Math.min(...[...d.querySelectorAll('.cur-dib svg')].map((x) => x.getBoundingClientRect().width)) }; })()`);
      ver(d.abierta && !d.fuera && d.ancho <= 1 && d.pasos === 6 && d.letra >= 12 && d.qr >= (cel ? 190 : 300) && d.dibujos >= 18 && (cel || d.alto <= 1), `${t}: «Preparar el curso» cabe${cel ? '' : ' entera'}, con un código de ${d.qr} px`, d); await captura(`curso-${t}`); await js(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    }
    await nav.tam([1366, 768]);
    for (const t of ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo']) { await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ v: 2, tema: '${t}' }))`); await abrir(); await hasta(SENAL); const k = await js(`({ barra: document.querySelector('meta[name="theme-color"]').content.toLowerCase(), fondo: getComputedStyle(document.documentElement).getPropertyValue('--fondo').trim().toLowerCase() })`); ver(k.barra === k.fondo, `paleta ${t}: la barra del teléfono la acompaña (${k.barra})`, k); await captura(`portada-${t}`); }
  },
  /* ---------- el archivo suelto y la app de Windows no registran nada ---------- */
  async archivo() {
    await nav.tam([1366, 768]); const n = errores.length; await abrir(pathToFileURL(SUELTO).href); await esperar(3500); const e = await js(`(async () => ({ protocolo: location.protocol, manifiesto: !!document.querySelector('link[rel="manifest"]'), senal: document.querySelectorAll('.sin-red').length, registro: navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations().then((l) => l.length, () => 0) : 0 }))()`);
    ver(e.protocolo === 'file:' && !e.manifiesto && !e.senal && !e.registro, 'el archivo suelto abre con file:// y no registra nada', e); await js(`__em3d.irModo('enlace', 'ionico')`); await esperar(900); ver(await dibuja() > 8 && errores.length === n, 'dibuja su escena con 0 errores de consola', errores.slice(n));
    await js(`document.getElementById('btnAjustes').click()`); await esperar(250); ver(await js(`[...document.querySelectorAll('#ajustes .btn')].some((b) => b.textContent === 'Preparar el curso') && !document.querySelector('#ajustes .btn-instalar')`), 'en Ajustes está «Preparar el curso» y no ofrece instalar');
    await c.enviar('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.hostname === 'em3d.localhost') { window.__EM3D_ESCRITORIO__ = 'tauri'; window.escritorio = { version: '1.5.0', novedad: () => null }; }` });
    await abrir(`http://em3d.localhost:${PUERTO}/Espacio-Molecular-3D/index.html?exe=1`); await esperar(1500); const w = await js(`(async () => ({ host: location.hostname, manifiesto: !!document.querySelector('link[rel="manifest"]'), senal: document.querySelectorAll('.sin-red').length, registro: navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations().then((l) => l.length, () => 0) : 0 }))()`); ver(w.host === 'em3d.localhost' && w.manifiesto && !w.senal && !w.registro && errores.length === n, 'la app de Windows con la página bajada de la web tampoco registra nada', { w, e: errores.slice(n) });
  },
  /* ---------- las dos capturas que muestra el navegador al instalar ---------- */
  async capturas() {
    const dir = path.join(FUENTE, 'web/capturas'); fs.mkdirSync(dir, { recursive: true });
    for (const [n, w, al, k, s] of [['ancha', 1280, 720, 1, ['enlace', 'ionico']], ['angosta', 390, 844, 2, ['enlace', 'ionico']]]) { await limpio(); await nav.tam([w, al]); await c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: al, screenWidth: w, screenHeight: al, deviceScaleFactor: k, mobile: false }); await abrir(); await js(`__em3d.irModo(${Q(s[0])}, ${Q(s[1])})`); await esperar(3000); const { data } = await c.enviar('Page.captureScreenshot', { format: 'webp', quality: 82 }); fs.writeFileSync(path.join(dir, `${n}.webp`), Buffer.from(data, 'base64')); ver(true, `${n}.webp: ${Math.round(Buffer.from(data, 'base64').length / 1024)} kB`); }
    await nav.tam([1366, 768]);
  },
};
try { for (const p of PARTES) { log(`\n— ${p}`); donde(p); await HACE[p](); } } catch (e) { ver(false, 'la prueba llegó al final', String((e && e.stack) || e)); }
// sin conexión el navegador anota por su cuenta lo que no pudo pedir, y la versión rota da su error a propósito: no son errores de la app
const propios = errores.filter((e) => !/ERR_CONNECTION_REFUSED|ERR_INTERNET_DISCONNECTED|ERR_EMPTY_RESPONSE|ERR_CONNECTION_RESET|rota a propósito/.test(e));
ver(!propios.length, `0 errores y advertencias de consola (aparte de ${errores.length - propios.length} avisos del navegador al cortar internet a propósito)`, propios.slice(0, 12).join('\n'));
log(`\n${fallas ? `${fallas} fallas` : 'Todo bien'}`); fs.writeFileSync(path.join(SALIDA, 'informe.txt'), informe.join('\n') + '\n');
servidor.closeAllConnections(); servidor.close(); nav.terminar(fallas ? 1 : 0);
