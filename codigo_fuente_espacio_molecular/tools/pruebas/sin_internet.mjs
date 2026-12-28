// La web guardada en el equipo: las reglas del service worker con un navegador de mentira (caches, fetch y clients simulados), la lista de lo que
// se guarda, el manifiesto con sus íconos y que ni el archivo suelto ni la app de Windows registren nada.
//   node --no-warnings tools/pruebas/sin_internet.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const RAIZ = path.resolve(import.meta.dirname, '../..'), leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
let bien = 0, mal = 0;
const ok = (que, si, det = '') => { if (si) bien++; else { mal++; console.log(`MAL  ${que}${det === '' ? '' : ` · ${typeof det === 'string' ? det : JSON.stringify(det)}`}`); } };
const PLANTILLA = leer('web/sw.plantilla.js'), sha = (t) => crypto.createHash('sha256').update(t).digest('hex').slice(0, 12);

/* ---------- el navegador de mentira ---------- */
const SITIO = 'https://ejemplo.github.io/Espacio-Molecular-3D/';
class Copias { // CacheStorage: vive entre un service worker y el siguiente, como en el navegador
  constructor() { this.m = new Map(); }
  async open(n) {
    if (!this.m.has(n)) this.m.set(n, new Map()); const c = this.m.get(n), url = (r) => new URL(typeof r === 'string' ? r : r.url, SITIO).href;
    return { match: async (r) => { const x = c.get(url(r)); return x ? new Response(x.datos.slice(0), { headers: x.headers }) : undefined; }, put: async (r, resp) => { if (this.lleno) throw new Error('QuotaExceededError'); c.set(url(r), { datos: await resp.arrayBuffer(), headers: [...resp.headers] }); }, keys: async () => [...c.keys()].map((u) => ({ url: u })) };
  }
  async keys() { return [...this.m.keys()]; }
  async delete(n) { return this.m.delete(n); }
  async has(n) { return this.m.has(n); }
}
const publicar = (html, fecha, app = '1.5.0') => ({ html, fecha, app, huella: sha(html), sw: PLANTILLA.replaceAll('__VERSION__', sha(html)).replace('__FECHA__', fecha).replace('__APP__', app).replace('__PESO__', String(Buffer.byteLength(html))) });
function montar(version, mundo) {
  const oyen = {}, registro = { saltos: 0, tomado: 0, mensajes: [], pedidos: mundo.pedidos };
  const self = { addEventListener: (t, f) => { oyen[t] = f; }, registration: { scope: SITIO }, skipWaiting: async () => { registro.saltos++; }, clients: { claim: async () => { registro.tomado++; }, matchAll: async () => [{ postMessage: (m) => registro.mensajes.push(m) }] } };
  const pedir = async (r, op = {}) => { const u = new URL(typeof r === 'string' ? r : r.url, SITIO).href; mundo.pedidos.push(`${u.slice(SITIO.length)}|${op.cache || ''}`); return mundo.red(u.slice(SITIO.length), op); };
  vm.runInNewContext(version.sw, { self, caches: mundo.copias, fetch: pedir, crypto: crypto.webcrypto, Response, URL, Uint8Array, setTimeout: (f, ms) => setTimeout(f, ms >= 1000 ? 30 : ms), clearTimeout, Date: mundo.Date, Number, JSON, Promise, Object, console });
  const correr = async (t, extra = {}) => { const esperas = []; let resp; const e = { waitUntil: (p) => { esperas.push(p); p.catch(() => {}); }, respondWith: (p) => { resp = p; }, ...extra }; oyen[t](e); const r = resp === undefined ? undefined : await resp; await Promise.all(esperas); return r; };
  return { registro, instalar: () => correr('install'), activar: () => correr('activate'),
    pide: (u, mode = 'navigate', method = 'GET') => correr('fetch', { request: { url: new URL(u, SITIO).href, mode, method } }),
    dice: async (d) => { let r; await correr('message', { data: d, ports: [{ postMessage: (x) => { r = x; } }] }); return r; } };
}
function mundoNuevo(v) {
  const m = { copias: new Copias(), pedidos: [], sitio: v, corte: false, colgada: false, ahora: 1e12 };
  m.Date = class extends Date { static now() { return m.ahora; } };
  m.red = async (f) => {
    if (m.corte) throw new TypeError('Failed to fetch'); if (m.colgada) return new Promise(() => {});
    if (f === '' || f === 'index.html') return new Response(m.sitio.html, { headers: { 'Content-Type': 'text/html' } });
    if (m.sinIconos && f.startsWith('iconos/')) return new Response('', { status: 404 });
    return new Response(`archivo ${f}`);
  };
  return m;
}
const texto = async (r) => (r ? r.text() : r), copias = async (m) => (await m.copias.keys()).filter((k) => k !== 'em3d-estado');
const A = publicar('<html>versión A, niño ✓</html>'.repeat(50), '2026-01-01 10:00:00'), B = publicar('<html>versión B</html>'.repeat(60), '2026-02-01 10:00:00', '1.6.0'), C = publicar('<html>versión C</html>'.repeat(60), '2026-03-01 10:00:00', '1.7.0');

/* ---------- primera visita ---------- */
{
  const m = mundoNuevo(A), a = montar(A, m); await a.instalar(); await a.activar();
  ok('guarda la página con el nombre de su huella', (await copias(m)).join() === `em3d-${A.huella}`);
  ok('no se salta la fila por su cuenta', a.registro.saltos === 0); ok('atiende la página que la instaló', a.registro.tomado === 1);
  ok('cuenta cuánto lleva', a.registro.mensajes.length && a.registro.mensajes.every((x) => x.tipo === 'guardando' && x.avance >= 0 && x.avance <= 99), a.registro.mensajes);
  ok('primero pregunta si lo bajado sigue vigente', m.pedidos[0] === 'index.html|no-cache' && m.pedidos.filter((p) => p.startsWith('index.html')).length === 1, m.pedidos);
  const e = await a.dice({ tipo: 'estado' }); ok('dice que está lista', e.lista === true && e.app === '1.5.0' && e.fecha === A.fecha, e);
  m.corte = true; ok('sin internet abre la guardada', await texto(await a.pide('./')) === A.html); ok('también index.html y un enlace con datos', await texto(await a.pide('./index.html?x=1#e1.enlace')) === A.html);
  ok('y sigue diciendo que está lista', (await a.dice({ tipo: 'estado' })).lista === true);
  ok('los íconos salen de la copia', await texto(await a.pide('./iconos/icono-192.png', 'no-cors')) === 'archivo iconos/icono-192.png');
  for (const [u, mode] of [['./version.json', 'cors'], ['./sw.js', 'same-origin'], ['./LICENSE', 'navigate'], ['./archivo_proyecto/otra.html', 'navigate'], ['https://otro.sitio/x', 'cors'], ['../otro-proyecto/', 'navigate'], ['./index.html', 'cors']]) ok(`no se mete con ${u} (${mode})`, await a.pide(u, mode) === undefined);
  ok('ni con lo que no es GET', await a.pide('./', 'navigate', 'POST') === undefined);
}
/* ---------- red que conecta y no responde ---------- */
{ const m = mundoNuevo(A), a = montar(A, m); await a.instalar(); await a.activar(); m.colgada = true; m.pedidos.length = 0; ok('con la red colgada abre igual, sin preguntarle', await texto(await a.pide('./')) === A.html && !m.pedidos.length, m.pedidos); }
/* ---------- guardar a medias ---------- */
{
  const m = mundoNuevo(A), a = montar(A, m); m.sinIconos = true; await a.instalar(); await a.activar();
  ok('sin íconos, la página se guarda igual', (await a.dice({ tipo: 'estado' })).lista === true); m.sinIconos = false; await a.dice({ tipo: 'estado' });
  m.corte = true; ok('y los íconos se completan después', await texto(await a.pide('./iconos/icono-512.png', 'no-cors')) === 'archivo iconos/icono-512.png');
  const m2 = mundoNuevo({ ...A, html: A.html.slice(0, 300) }), b = montar(A, m2); let fallo = false; await b.instalar().catch(() => { fallo = true; });
  ok('una página cortada no se instala ni deja restos', fallo && !(await copias(m2)).length, await copias(m2)); ok('y se intentó bajarla entera', m2.pedidos.join() === 'index.html|no-cache,index.html|reload', m2.pedidos);
  const m3 = mundoNuevo(A), d = montar(A, m3); m3.copias.lleno = true; fallo = false; await d.instalar().catch(() => { fallo = true; }); ok('sin espacio en el equipo tampoco', fallo);
}
/* ---------- llega una versión nueva ---------- */
{
  const m = mundoNuevo(A), a = montar(A, m); await a.instalar(); await a.activar(); await a.dice({ tipo: 'abrio', fecha: A.fecha });
  m.sitio = B; const b = montar(B, m); await b.instalar();
  ok('la nueva se guarda aparte', (await copias(m)).length === 2); ok('y espera: no toma el mando sola', b.registro.saltos === 0);
  ok('mientras tanto se abre la de siempre', await texto(await a.pide('./')) === A.html); ok('quien pregunta sabe cuál es', (await b.dice({ tipo: 'info' })).app === '1.6.0');
  await b.dice({ tipo: 'usar' }); ok('cambia cuando la persona acepta', b.registro.saltos === 1); await b.activar();
  ok('la anterior se conserva hasta que la nueva abra bien', (await copias(m)).length === 2); ok('ahora abre la nueva', await texto(await b.pide('./')) === B.html);
  await b.dice({ tipo: 'abrio', fecha: A.fecha }); ok('una pestaña con la versión anterior no la da por buena', (await copias(m)).length === 2);
  await b.dice({ tipo: 'abrio', fecha: B.fecha }); ok('abrió bien: queda una sola copia', (await copias(m)).join() === `em3d-${B.huella}`);
  await b.dice({ tipo: 'fallo', fecha: B.fecha }); ok('un error después de haber abierto bien no la descarta', await texto(await b.pide('./')) === B.html);
}
/* ---------- la nueva no parte ---------- */
{
  const hasta = async () => { const m = mundoNuevo(A), a = montar(A, m); await a.instalar(); await a.activar(); await a.dice({ tipo: 'abrio', fecha: A.fecha }); m.sitio = B; const b = montar(B, m); await b.instalar(); await b.activar(); return { m, b }; };
  { const { b } = await hasta(); ok('se intenta con la nueva', await texto(await b.pide('./')) === B.html); await b.dice({ tipo: 'fallo', fecha: B.fecha }); ok('si dio error al partir, la siguiente abre la anterior', await texto(await b.pide('./')) === A.html); }
  { const { b } = await hasta(); await b.pide('./'); ok('cerrarla antes de tiempo una vez no la descarta', await texto(await b.pide('./')) === B.html); ok('dos veces sin abrir bien: vuelve la anterior', await texto(await b.pide('./')) === A.html); }
  { const { m, b } = await hasta(); await b.dice({ tipo: 'fallo', fecha: B.fecha }); m.corte = true; ok('la anterior abre también sin internet', await texto(await b.pide('./')) === A.html); m.ahora += 25 * 3600e3; ok('al día siguiente se le da otra oportunidad', await texto(await b.pide('./')) === B.html); }
  { const { m, b } = await hasta(); await b.dice({ tipo: 'fallo', fecha: B.fecha }); m.sitio = C; const c = montar(C, m); await c.instalar(); await c.activar(); ok('una versión siguiente la reemplaza de inmediato', await texto(await c.pide('./')) === C.html); ok('sin juntar más de dos copias', (await copias(m)).length === 2, await copias(m)); await c.dice({ tipo: 'fallo', fecha: C.fecha }); ok('y si esa también falla, se vuelve a la última que abrió bien', await texto(await c.pide('./')) === A.html); }
}
/* ---------- copia dañada ---------- */
{
  const m = mundoNuevo(A), a = montar(A, m); await a.instalar(); await a.activar(); await a.dice({ tipo: 'abrio', fecha: A.fecha });
  const danar = async () => (await m.copias.open(`em3d-${A.huella}`)).put('./index.html', new Response(A.html.slice(0, 500)));
  await danar(); ok('una copia dañada no se entrega: se pide a internet', await texto(await a.pide('./')) === A.html); m.corte = true; ok('y queda reparada', await texto(await a.pide('./')) === A.html);
  await danar(); ok('dañada y sin internet, no se anuncia como lista', (await a.dice({ tipo: 'estado' })).lista === false); ok('y no se muestra a medias', (await a.pide('./')).type === 'error');
  m.corte = false; ok('al volver internet se guarda sola', (await a.dice({ tipo: 'estado' })).lista === true);
}
/* ---------- quien viene del service worker de la 1.4.1 o la 1.5.0 ---------- */
{
  const m = mundoNuevo(A); await (await m.copias.open(`em3d-${A.huella}`)).put('./index.html', new Response(A.html)); await (await m.copias.open('em3d-0123456789ab')).put('./index.html', new Response('otra cosa'));
  m.sitio = B; const b = montar(B, m); await b.instalar(); await b.activar(); ok('conserva la copia sana de antes y bota la que no calza', (await copias(m)).sort().join() === [`em3d-${A.huella}`, `em3d-${B.huella}`].sort().join(), await copias(m));
  await b.pide('./'); await b.dice({ tipo: 'abrio', fecha: B.fecha }); ok('y termina con una sola', (await copias(m)).join() === `em3d-${B.huella}`);
}
/* ---------- la persona pide actualizar y la copia nueva no se pudo guardar ---------- */
{ const m = mundoNuevo(A), a = montar(A, m); await a.instalar(); await a.activar(); m.sitio = B; await a.dice({ tipo: 'internet' }); ok('esa vez se le pide a internet', await texto(await a.pide('./')) === B.html); ok('y solo esa vez', await texto(await a.pide('./')) === A.html); await a.dice({ tipo: 'internet' }); m.corte = true; ok('sin internet, abre la guardada', await texto(await a.pide('./')) === A.html); ok('un mensaje raro no hace nada', await a.dice({ tipo: 'constructor' }) === undefined && await a.dice(null) === undefined); }

/* ---------- el manifiesto ---------- */
const M = JSON.parse(leer('web/manifest.webmanifest'));
ok('identidad intacta: id, inicio y alcance', M.id === './' && M.start_url === './' && M.scope === './' && M.name === 'Espacio Molecular 3D' && M.display === 'standalone', M);
const png = (f) => { const b = fs.readFileSync(path.join(RAIZ, 'web', f)); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
for (const i of M.icons) ok(`ícono ${i.src} mide ${i.sizes}`, png(i.src) === i.sizes);
for (const t of ['192x192', '512x512']) for (const p of ['any', 'maskable']) ok(`hay ícono ${t} ${p}`, M.icons.some((i) => i.sizes === t && i.purpose === p));
const webp = (f) => { const b = fs.readFileSync(path.join(RAIZ, 'web', f)); if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return '?'; const t = b.toString('latin1', 12, 16); if (t === 'VP8 ') return `${b.readUInt16LE(26) & 0x3FFF}x${b.readUInt16LE(28) & 0x3FFF}`; if (t === 'VP8X') return `${b.readUIntLE(24, 3) + 1}x${b.readUIntLE(27, 3) + 1}`; const v = b.readUInt32LE(21); return `${(v & 0x3FFF) + 1}x${((v >> 14) & 0x3FFF) + 1}`; };
let peso = 0; for (const s of M.screenshots) { ok(`captura ${s.src} mide ${s.sizes}`, webp(s.src) === s.sizes, webp(s.src)); ok(`${s.src} dice qué muestra`, !!s.label && !!s.form_factor); peso += fs.statSync(path.join(RAIZ, 'web', s.src)).size; }
ok(`las capturas pesan poco (${Math.round(peso / 1024)} kB)`, peso < 260 * 1024); ok('una ancha y una angosta', M.screenshots.map((s) => s.form_factor).sort().join() === 'narrow,wide');
const secciones = [...leer('src/modos/index.js').matchAll(/\{ id: '(\w+)', grupo:/g)].map((x) => x[1]);
for (const s of M.shortcuts) { const d = s.url.replace('./#', ''); ok(`el acceso «${s.name}» lleva a algo que existe (${d})`, s.url.startsWith('./#') && (d === 'glosario' ? /hsh === 'glosario'/.test(leer('src/main.js')) : secciones.some((x) => d === x || d.startsWith(`${x}-`)))); }
ok('todas las direcciones son relativas (sirven en la subcarpeta de GitHub Pages)', [...M.icons, ...M.screenshots].every((x) => !/^(\/|https?:)/.test(x.src)) && !/['"`]\/(?!\/)[a-z]/.test(PLANTILLA.replace(/\/\/.*$/gm, '')));

/* ---------- la lista de lo que se guarda y el registro ---------- */
const lista = [...PLANTILLA.match(/const OTROS = \[([^\]]*)\]/)[1].matchAll(/'\.\/([^']+)'/g)].map((x) => x[1]);
for (const f of lista) ok(`existe ${f}`, fs.existsSync(path.join(RAIZ, 'web', f)));
ok('están los íconos del manifiesto', M.icons.every((i) => lista.includes(i.src))); ok('version.json no se guarda nunca', !lista.includes('version.json') && !lista.includes('sw.js'));
ok('no toma el mando al instalarse', !/skipWaiting/.test(PLANTILLA.slice(PLANTILLA.indexOf("addEventListener('install'"), PLANTILLA.indexOf('/* ---------- abrir'))) && (PLANTILLA.match(/skipWaiting\(/g) || []).length === 1);
const fuentes = fs.readdirSync(path.join(RAIZ, 'src'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => [f.replace(/\\/g, '/'), leer(`src/${f}`)]);
ok('sw.js se registra en un solo lugar', fuentes.filter(([, t]) => /serviceWorker[\s\S]{0,40}\.register\(|\bsw\.register\(/.test(t)).map(([f]) => f).join() === 'sin_internet.js');
const S = leer('src/sin_internet.js'); ok('y solo después de comprobar que es la web', S.indexOf('if (!ES_WEB) return;') > 0 && S.indexOf('if (!ES_WEB) return;') < S.indexOf("sw.register('sw.js')"));
const cond = S.match(/export const ES_WEB = ([^\n]+);/)[1], esWeb = (l, tauri, man = true) => vm.runInNewContext(cond, { window: tauri ? { __EM3D_ESCRITORIO__: 'tauri' } : {}, location: l, document: { querySelector: () => (man ? {} : null) } });
ok('en GitHub Pages sí', esWeb({ protocol: 'https:', hostname: 'antonnio999.github.io' }) === true);
ok('con doble clic no (file://)', !esWeb({ protocol: 'file:', hostname: '' }) && !esWeb({ protocol: 'file:', hostname: '' }, false, false)); ok('en la app de Windows no, aunque use la página descargada de la web', !esWeb({ protocol: 'http:', hostname: 'em3d.localhost' }, true) && !esWeb({ protocol: 'https:', hostname: 'em3d.localhost' }, true));
ok('no pide notificaciones', !fuentes.some(([, t]) => /Notification\.requestPermission|pushManager/.test(t)));

/* ---------- lo armado, si está ---------- */
const web = path.join(RAIZ, 'dist/web');
if (fs.existsSync(path.join(web, 'sw.js')) && /const INFO/.test(fs.readFileSync(path.join(web, 'sw.js'), 'utf8'))) {
  const sw = fs.readFileSync(path.join(web, 'sw.js'), 'utf8'), html = fs.readFileSync(path.join(web, 'index.html')), i = vm.runInNewContext(`${sw.match(/const INFO = [^\n]+/)[0]} INFO`, { Number }), v = JSON.parse(fs.readFileSync(path.join(web, 'version.json'), 'utf8'));
  ok('dist/web: la huella es la de su página', sha(html) === i.huella && sw.includes(`const CACHE = 'em3d-${i.huella}'`)); ok('dist/web: peso, fecha y versión calzan', i.peso === html.length && i.fecha === v.version && i.app === v.version_app && html.includes(`content="${i.fecha}"`), i); ok('dist/web: no quedó nada sin reemplazar', !/__[A-Z]+__/.test(sw));
  for (const f of [...lista, ...M.screenshots.map((s) => s.src)]) ok(`dist/web trae ${f}`, fs.existsSync(path.join(web, f)));
  ok('version.json conserva su formato', /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(v.version) && Object.keys(v).join() === 'version,version_app,fecha,url_descarga', v);
  const suelto = fs.readFileSync(path.join(RAIZ, 'dist/Espacio_Molecular_3D.html'), 'utf8'); ok('el archivo suelto no trae manifiesto ni avisos al service worker', !/rel="manifest" href/.test(suelto.slice(0, suelto.indexOf('</head>'))) && !/tipo:'fallo'/.test(suelto.slice(0, suelto.indexOf('</head>'))));
}
console.log(`sin_internet: ${bien} de ${bien + mal}`); process.exit(mal ? 1 : 0);
