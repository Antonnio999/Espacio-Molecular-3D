// Quien viene de una versión publicada no pierde nada (1.5.0): se abre esa versión de verdad, se usa como la usaría un docente, y después se
// abre la de ahora en el mismo navegador, con los datos que quedaron. Sin ventanas, en silencio y sin internet: la versión anterior sale de su
// etiqueta de git y los dos sitios los entrega un servidor de este computador.
//
//   node tools/probar-migracion.mjs                                  (antes: node ../tools/build.mjs)
//   node tools/probar-migracion.mjs --desde=v1.4.1 --vias=web,suelto,escritorio --salida=migracion
//
//   web         el sitio instalado como app: el service worker anterior tiene que entregar la página nueva, y después abrir sin conexión
//   suelto      el archivo .html que se abre con doble clic: otro nombre de archivo, los mismos datos
//   escritorio  la app de Windows ya instalada, que descarga la página nueva y la usa con el puente de su propia versión
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { esperar } from './cdp.mjs';
import { abrirEdge } from './edge.mjs';

const AQUI = path.resolve(import.meta.dirname, '..'), FUENTE = path.resolve(AQUI, '..'), RAIZ = path.resolve(FUENTE, '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const DESDE = arg('desde', 'v1.4.1'), VIAS = arg('vias', 'web,suelto,escritorio').split(','), PUERTO = Number(arg('puerto', '9338'));
const SALIDA = path.join(AQUI, 'verificacion', arg('salida', 'migracion')), ANTES = path.join(SALIDA, `sitio-${DESDE}`), DESPUES = path.join(FUENTE, 'dist/web');
const CLASE = path.join(FUENTE, 'tools/pruebas/clase-guardada-1.3.0.json'), NUEVA = path.join(FUENTE, 'dist/Espacio_Molecular_3D.html');
const VERSION = JSON.parse(fs.readFileSync(path.join(AQUI, 'src-tauri/tauri.conf.json'), 'utf8')).version;
if (!fs.existsSync(path.join(DESPUES, 'index.html'))) { console.error('Falta dist/web → correr antes: node ../tools/build.mjs'); process.exit(2); }

/* ---------- la versión anterior, tal como se publicó ---------- */
const git = (...a) => execFileSync('git', a, { cwd: RAIZ, maxBuffer: 64e6 });
fs.rmSync(SALIDA, { recursive: true, force: true }); fs.mkdirSync(path.join(ANTES, 'iconos'), { recursive: true });
for (const f of ['index.html', 'sw.js', 'version.json', 'manifest.webmanifest', ...git('ls-tree', '-r', '--name-only', DESDE, 'iconos').toString().trim().split('\n')]) fs.writeFileSync(path.join(ANTES, f), git('show', `${DESDE}:${f}`));
const PUENTE = git('show', `${DESDE}:codigo_fuente_espacio_molecular/escritorio-tauri/src-tauri/src/puente.js`).toString().replace('__EM3D_VERSION_APP__', DESDE.slice(1));

/* ---------- el sitio: primero entrega la versión anterior, después la nueva, después nada ---------- */
let carpeta = ANTES;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const sitio = http.createServer((req, res) => {
  const f = path.join(carpeta, path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/[\\/]$/, `${path.sep}index.html`));
  if (!f.startsWith(carpeta) || !fs.existsSync(f)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(fs.readFileSync(f));
});
const abrirSitio = () => new Promise((ok, mal) => { sitio.once('error', mal); sitio.listen(8771, '127.0.0.1', ok); });
const cerrarSitio = () => new Promise((ok) => { sitio.closeAllConnections(); sitio.close(ok); });
await abrirSitio();

const informe = []; let fallas = 0;
const log = (s) => { console.log(s); informe.push(s); };
const ver = (si, que, det = '') => { if (!si) fallas++; log(`${si ? '  ✓' : 'FALLA:'} ${que}${si || det === '' ? '' : ` · ${typeof det === 'string' ? det : JSON.stringify(det)}`}`); return !!si; };

const nav = await abrirEdge({ aqui: AQUI, pagina: NUEVA, url: 'http://127.0.0.1:8771/', puerto: PUERTO, prefijo: 'migra' });
const { c, errores, donde } = nav, js = (t) => c.eval(t), Q = JSON.stringify;
const abrir = async (url) => {
  await c.enviar('Page.navigate', { url: 'about:blank' }); await esperar(150); // al salir, la app guarda lo que estaba a medias
  await c.enviar('Page.navigate', { url }); await esperar(150);
  if (!(await nav.lista())) throw new Error(`No cargó ${url}`);
  await esperar(250);
};
const ir = async (id, sub = null, pausa = 550) => { await js(`__em3d.irModo(${Q(id)}, ${Q(sub)})`); await esperar(pausa); };
// el botón que dice eso, tocado por su nombre
const tocar = async (sel, texto = '', pausa = 200) => {
  const hay = await js(`(() => { const n = (e) => e.textContent.replace(/\\s+/g, ' ').trim(), l = [...document.querySelectorAll(${Q(sel)})], t = ${Q(texto)}; const b = t ? l.find((e) => n(e) === t) || l.find((e) => n(e).includes(t)) : l[0]; if (!b) return false; b.click(); return true; })()`);
  if (!hay) ver(false, `está el botón ${sel} ${texto}`);
  await esperar(pausa);
};
const CODIGO = { Escape: 27, Enter: 13 };
const tecla = async (key, { ctrl = false, pausa = 250 } = {}) => {
  const letra = [...key].length === 1, b = { key, code: letra ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: CODIGO[key] || key.toUpperCase().charCodeAt(0), modifiers: ctrl ? 2 : 0 };
  await c.enviar('Input.dispatchKeyEvent', { type: letra && !ctrl ? 'keyDown' : 'rawKeyDown', ...b, ...(letra && !ctrl ? { text: key } : {}) });
  await esperar(60); await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(pausa);
};
const hasta = async (que, tope) => { const fin = Date.now() + tope; while (Date.now() < fin) { if (await js(`!!(${que})`)) return true; await esperar(100); } return false; };
const LEWIS_LISTA = `!/todavía no hay/.test(document.getElementById('btnHoja').title)`; // la hoja tiene algo que mostrar recién cuando la molécula se arma
const sinFoco = () => js(`document.activeElement && document.activeElement.blur()`);
const cerrarTodo = async () => { for (let i = 0; i < 4 && await js(`!!document.querySelector('.dlg:not([hidden]), #ajustes:not([hidden]), #ayuda:not([hidden])')`); i++) await tecla('Escape'); };

/* ---------- lo que queda guardado y lo que la app muestra con eso ---------- */
const guardado = () => js(`Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('em3d-')).sort().map((k) => { let v = localStorage.getItem(k); try { v = JSON.parse(v); } catch (_) {} return [k.slice(5), v]; }))`);
const imagenes = () => js(`new Promise((ok) => { const r = indexedDB.open('em3d-cuaderno', 1); r.onerror = () => ok(null); r.onupgradeneeded = () => { r.transaction.abort(); }; r.onsuccess = () => { const d = r.result; if (!d.objectStoreNames.contains('img')) { d.close(); return ok([]); } const s = d.transaction('img').objectStore('img'), a = s.getAllKeys(), b = s.getAll(); b.onsuccess = () => { d.close(); ok(a.result.map((k, i) => [k, b.result[i].size])); }; }; })`);
const enUso = () => js(`(() => { const a = __em3d; return { tema: document.documentElement.dataset.tema || 'claro', calidad: a.ajustes.calidad, escala: a.raiz.classList.contains('grande'), polvo: a.polvo.visible, teclas: a.ajustes.teclas,
  docente: !!a.ajustes.docente, ocultas: a.ajustes.ocultarRespuestas !== false, sonido: document.getElementById('btnSonido').getAttribute('aria-pressed'), letreros: a.letreros.nivel, clase: a.clase.actual().id, huella: a.huellaPreset(),
  curso: (document.querySelector('#portada .segb[aria-pressed="true"]') || {}).textContent, vistas: [...document.querySelectorAll('#portada .tj-av')].map((e) => e.textContent.trim()).join('|'), casillas: [...document.querySelectorAll('#hotbar .hb-el')].map((e) => e.textContent).join() }; })()`);
// Los átomos del laboratorio se asientan un pelo (menos de 0,03) cada vez que se abre, también en la versión anterior: eso no es un cambio
const mismoLab = (a, b) => !!a && !!b && a.atomos.length === b.atomos.length && Q(a.enlaces) === Q(b.enlaces) && a.atomos.every((x, i) => x.s === b.atomos[i].s && Math.hypot(...x.p.map((v, k) => v - b.atomos[i].p[k])) < 0.1);
const distintas = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => Q(a[k]) !== Q(b[k]));

/* ---------- la versión anterior, usada de verdad ---------- */
async function usarAnterior() {
  await tocar('#portada .segb', '1.° medio');
  // Ajustes: paleta, calidad, tamaño, letreros, partículas y dos teclas cambiadas a letras que la versión nueva usa (I y Q)
  await js(`document.getElementById('btnAjustes').click()`); await esperar(300);
  await tocar('#ajustes .tema-b', 'Pizarra', 500); await tocar('#ajustes .segb', 'Media'); await tocar('#ajustes .segb', 'Grande'); await tocar('#ajustes .segb', 'Al pasar');
  await tocar('#ajustes .interr', 'Partículas de fondo'); await tocar('#ajustes .interr', 'Mostrar frases de ayuda');
  const cambiar = async (accion, k) => { await js(`[...document.querySelectorAll('#ajustes .tecla-fila')].find((f) => f.firstChild.textContent === ${Q(accion)}).querySelector('button').click()`); await tecla(k); };
  await cambiar('Mostrar u ocultar la barra rápida', 'q'); await cambiar('Izquierda', 'i');
  await cerrarTodo();
  await js(`document.getElementById('btnSonido').click()`); await esperar(150);
  // secciones vistas, una pregunta de cierre bien respondida, el panel ensanchado y la hoja de Lewis abierta
  for (const [m, s] of [['materia', 'estados'], ['modelos', 'bohr'], ['tabla', 'tabla3d'], ['nomenclatura', 'fabrica'], ['enlace', 'covalente']]) await ir(m, s, 350);
  await hasta(LEWIS_LISTA, 9000); await js(`document.getElementById('btnHoja').click()`); await esperar(300);
  const borde = await js(`(() => { __em3d.panelEn('completo'); const r = document.getElementById('panelTirador').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); await esperar(500);
  const raton = (type, x, y, m = {}) => c.enviar('Input.dispatchMouseEvent', { type, x, y, ...m });
  const [bx, by] = await js(`(() => { const r = document.getElementById('panelTirador').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`) || borde;
  await raton('mouseMoved', bx, by); await raton('mousePressed', bx, by, { button: 'left', buttons: 1, clickCount: 1 });
  for (let i = 1; i <= 6; i++) { await raton('mouseMoved', bx + i * 18, by, { button: 'left', buttons: 1 }); await esperar(40); }
  await raton('mouseReleased', bx + 108, by, { button: 'left', buttons: 0, clickCount: 1 }); await esperar(400);
  await ir('cotidianas', 'evidencias', 500);
  await js(`(() => { document.querySelector('#barra .rp-vel')?.click(); document.querySelector('#barra .baccion').click(); })()`); await hasta(`__em3d.anuncio.hayPregunta()`, 15000);
  await js(`(async () => { const p = (n) => new Promise((k) => setTimeout(k, n)), q = document.querySelector('.preguntas-caja'); if (q.hidden) { document.querySelector('.preguntas-btn').click(); await p(250); }
    for (let i = 0; i < 6 && !/✓/.test(q.textContent); i++) { const o = q.querySelectorAll('.pq-cuerpo button')[i]; if (!o) break; o.click(); await p(200); } })()`);
  // laboratorio: dos moléculas armadas, una casilla de la barra vaciada, y un desafío logrado aparte
  await ir('libre', null);
  await js(`(() => { const m = __em3d.extra.mundoLab, V = __em3d.camera.position.constructor; m.agregarMolecula('h2o', new V(-3, 0, 0)); m.agregarMolecula('ch4', new V(3, 0, 0)); document.querySelectorAll('.hb-slot')[2].dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); })()`); await esperar(500);
  await ir('desafios', null, 700); await tocar('button.des', 'Construya una molécula de agua');
  await js(`(() => { const V = __em3d.camera.position.constructor; __em3d.extra.mundoLab.agregarMolecula('h2o', new V(0, 0, 0)); })()`); await esperar(500);
  await tocar('#desafio button', 'Comprobar', 400); await tocar('#desafio button', 'Salir', 700);
  // cuaderno (una nota, una imagen y el ticket), la clase de un objetivo y una clase guardada en un archivo
  await ir('enlace', 'ionico'); await js(`__em3d.abrirCuaderno()`); await esperar(250);
  await js(`document.querySelector('.cu-nueva').value = 'Predicción: el sodio entrega un electrón al cloro ⟶ Na⁺ y Cl⁻'`); await tocar('.cu-guardar-nota'); await tocar('.cu-imagen', '', 1200); await cerrarTodo();
  await js(`__em3d.abrirTicket()`); await esperar(250); await js(`(() => { for (const i of [0, 1]) document.querySelectorAll('.tk-preg')[i].querySelector('.tk-op').click(); document.querySelector('.tk-semaforo .btn').click(); })()`); await tocar('.tk-guardar'); await cerrarTodo();
  await js(`__em3d.darClase('8-13')`); await esperar(700); await js(`__em3d.ponerDocente(false)`); await esperar(300);
  await js(`__em3d.abrirPreset()`); await esperar(300);
  const { root } = await c.enviar('DOM.getDocument', { depth: 0 }), { nodeId } = await c.enviar('DOM.querySelector', { nodeId: root.nodeId, selector: '#presetArchivo' });
  await c.enviar('DOM.setFileInputFiles', { files: [CLASE], nodeId }); await esperar(900); await cerrarTodo();
}

// La versión anterior se usa a mano una sola vez. Las demás vías parten de lo mismo que ella dejó guardado (textos e imagen)
let sembrado = null;
const cosechar = () => js(`(async () => { const d = await new Promise((ok) => { const r = indexedDB.open('em3d-cuaderno', 1); r.onsuccess = () => ok(r.result); }), s = d.transaction('img').objectStore('img'), de = (r) => new Promise((ok) => { r.onsuccess = () => ok(r.result); });
  const [ids, blobs] = await Promise.all([de(s.getAllKeys()), de(s.getAll())]); d.close(); const img = []; for (let i = 0; i < ids.length; i++) img.push([ids[i], await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(blobs[i]); })]);
  return { textos: Object.entries(localStorage).filter(([k]) => k.startsWith('em3d-')), img }; })()`);
const sembrar = (d) => js(`(async () => { const d = ${Q(d)}; for (const [k, v] of d.textos) localStorage.setItem(k, v);
  const b = await new Promise((ok) => { const r = indexedDB.open('em3d-cuaderno', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => ok(r.result); }), blobs = await Promise.all(d.img.map(async ([k, u]) => [k, await (await fetch(u)).blob()]));
  await new Promise((ok) => { const t = b.transaction('img', 'readwrite'); for (const [k, v] of blobs) t.objectStore('img').put(v, k); t.oncomplete = ok; }); b.close(); })()`);

/* ---------- una vía completa ---------- */
async function via(nombre, viejo, nuevo) {
  log(`\n— ${nombre}: ${DESDE} → ${VERSION}`); donde(`${nombre}: ${DESDE}`);
  carpeta = ANTES;
  await abrir(viejo);
  await js(`new Promise((ok) => { localStorage.clear(); const r = indexedDB.deleteDatabase('em3d-cuaderno'); r.onsuccess = r.onerror = r.onblocked = () => ok(1); })`);
  await abrir(viejo);
  const vieja = await js(`document.querySelector('#portada .pt-version').textContent`);
  ver(vieja === DESDE, `parte en la versión publicada (${vieja})`);
  if (!sembrado) await usarAnterior(); else await sembrar(sembrado);
  if (nombre === 'web') ver(await js(`navigator.serviceWorker.ready.then(() => !!navigator.serviceWorker.controller || new Promise((ok) => setTimeout(() => ok(!!navigator.serviceWorker.controller), 1500)))`), 'el sitio anterior quedó instalado (service worker al mando)');
  await abrir(viejo); // como la dejó la propia versión anterior al volver a abrirla: así, lo que cambie después es de la nueva
  const g0 = await guardado(), i0 = await imagenes(), u0 = await enUso();
  if (nombre === VIAS[0]) fs.writeFileSync(path.join(SALIDA, 'guardado-antes.json'), JSON.stringify({ g0, i0, u0 }, null, 1));
  if (!sembrado) sembrado = await cosechar();
  const claves = Object.keys(g0), falta = ['ajustes', 'ayudas', 'cuaderno', 'curso', 'desafios', 'hoja-lewis', 'hotbar', 'lab', 'letreros', 'panel-ancho', 'panel-tamano', 'preset', 'progreso', 'ruta-oa', 'sonido', 'ultimo'].filter((k) => !claves.includes(k));
  ver(!falta.length && claves.some((k) => k.startsWith('ticket')) && i0.length === 1, `la versión anterior dejó datos de todo tipo: ${claves.length} claves y ${i0.length} imagen`, { falta, claves, i0 });
  const hitos = Object.values(g0.progreso || {}).reduce((n, x) => n + Object.keys(x.h).length, 0), vistas = Object.values(g0.progreso || {}).filter((x) => x.v).length;
  ver(vistas >= 8 && hitos >= 1 && g0.lab.atomos.length === 23 && g0.desafios.agua === 1 && g0.ajustes.docente === true, `con ${vistas} secciones vistas, ${hitos} logro${hitos === 1 ? '' : 's'}, ${g0.lab.atomos.length} átomos en el laboratorio, un desafío logrado y el Modo docente puesto`);
  await c.captura(path.join(SALIDA, `${nombre}-1-antes.png`));

  /* se abre la nueva */
  donde(`${nombre}: ${VERSION}`); carpeta = DESPUES;
  await abrir(nuevo);
  // desde la 1.6.0 la web guarda la versión nueva aparte y sigue en la de siempre hasta que la persona acepta, o hasta que cierra y vuelve a abrir
  if (nombre === 'web' && await js(`document.querySelector('#portada .pt-version').textContent`) === DESDE) {
    let lista = false; for (let i = 0; i < 100 && !lista; i++) { lista = await js(`navigator.serviceWorker.getRegistration().then((r) => !!(r && r.waiting))`); if (!lista) await esperar(200); }
    ver(lista && await js(`document.querySelector('#portada .pt-version').textContent`) === DESDE, `la ${VERSION} se guarda aparte y se sigue en la ${DESDE} sin interrumpir`, { lista }); await abrir(nuevo);
  }
  const esNueva = await js(`!!__em3d.interrogar && !!__em3d.compartir && !!__em3d.abrirBuscador`), rotulo = await js(`document.querySelector('#portada .pt-version').textContent`);
  ver(esNueva && rotulo === (nombre === 'escritorio' ? DESDE : `v${VERSION}`), `se abre la página nueva (la portada dice ${rotulo}${nombre === 'escritorio' ? ', la del programa instalado' : ''})`, { esNueva, rotulo });
  const g1 = await guardado(), i1 = await imagenes(), u1 = await enUso();
  // el avance de cada tarjeta es el mismo; el total solo puede crecer, cuando la versión nueva trae más secciones en ese módulo (1.7.0: «La caja de pigmentos»)
  { const A = u0.vistas.split('|'), B = u1.vistas.split('|'), n = (t) => /^(\d+) de (\d+) (.+)$/.exec(t); if (A.length === B.length && A.every((t, i) => { const x = n(t), y = n(B[i]); return t === B[i] || (x && y && x[1] === y[1] && +y[2] > +x[2] && x[3] === y[3]); })) u1.vistas = u0.vistas; }
  ver(!distintas(g0, g1).length, `las ${claves.length} claves guardadas siguen idénticas, sin una de más ni de menos`, distintas(g0, g1).map((k) => [k, g0[k], g1[k]]));
  ver(Q(i0) === Q(i1), 'la imagen del cuaderno sigue ahí, del mismo tamaño', { i0, i1 });
  ver(!distintas(u0, u1).length, `y se usan: paleta «${u1.tema}», calidad ${u1.calidad}, menús grandes, sonido encendido, letreros «${u1.letreros}», Modo docente, clase guardada y el avance de cada tarjeta`, distintas(u0, u1).map((k) => [k, u0[k], u1[k]]));
  const a = await js(`({ ...document.documentElement.dataset })`);
  ver(a.teclas === 'si' && a.atomos === 'siempre' && a.mov === '2' && !('lectura' in a) && !('calma' in a) && !('regla' in a), 'lo nuevo parte como venía la app: colores de siempre, letra de siempre, movimiento completo y atajos puestos', a);
  await c.captura(path.join(SALIDA, `${nombre}-2-portada.png`));

  /* lo guardado, abierto en la nueva */
  await ir('libre', null, 800);
  ver(await js(`__em3d.extra.mundoLab.atomos.length`) === g0.lab.atomos.length, 'el laboratorio muestra lo que quedó armado: los ejemplos con que parte y las dos moléculas agregadas');
  await js(`__em3d.ponerDocente(false)`); await esperar(400); await sinFoco();
  const barra = () => js(`document.getElementById('hotbar').hidden`), b0 = await barra(); await tecla('q'); const b1 = await barra(), abrioQ = await js(`!!document.querySelector('#compartir:not([hidden]), #compartirGrande:not([hidden])')`); await cerrarTodo(); await tecla('q');
  ver(b0 !== b1 && await barra() === b0 && !abrioQ, 'la Q que la persona había puesto para la barra rápida sigue siendo de la barra en el laboratorio (no abre Compartir)', { b0, b1, abrioQ });
  const mira = () => js(`__em3d.controls.target.toArray()`), m0 = await mira();
  await c.enviar('Input.dispatchKeyEvent', { type: 'keyDown', key: 'i', code: 'KeyI', text: 'i', windowsVirtualKeyCode: 73 }); await esperar(450); await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', key: 'i', code: 'KeyI', windowsVirtualKeyCode: 73 }); await esperar(200);
  const m1 = await mira(), corrio = Math.hypot(...m0.map((v, k) => v - m1[k]));
  ver(corrio > 0.05 && !(await js(`__em3d.interrogar.tapa('nombres')`)), `la I que había puesto para ir a la izquierda sigue moviendo la vista (${corrio.toFixed(2)}) y no tapa los nombres`);
  await js(`__em3d.abrirCuaderno()`); await esperar(600);
  const cu = await js(`({ n: document.querySelectorAll('.cu-ent').length, nota: /entrega un electrón al cloro ⟶ Na⁺ y Cl⁻/.test(document.querySelector('.cu-lista').textContent), img: [...document.querySelectorAll('.cu-img')].map((i) => i.complete && i.naturalWidth > 0) })`); await cerrarTodo();
  ver(cu.n === 3 && cu.nota && cu.img.length === 1 && cu.img[0], 'el cuaderno abre con su nota, su ticket y su imagen', cu);
  const cl = await js(`({ huella: __em3d.huellaPreset(), paradas: __em3d.rutaAula().secciones.length, ticket: __em3d.presetTicket('1m-20').preguntas.length })`);
  ver(cl.huella === g0.preset.huella && cl.paradas === 3 && cl.ticket === 2, 'la clase guardada está activa y completa: 3 paradas y sus preguntas', cl);
  await ir('enlace', 'covalente', 500); await hasta(LEWIS_LISTA, 9000); await esperar(200);
  ver(await js(`!!document.querySelector('.pd-lewis') && document.querySelector('.pd-lewis').offsetWidth > 0`), 'la hoja de Lewis se abre sola, como la dejó');

  /* lo nuevo, encima de esos datos */
  await ir('enlace', 'ionico'); await sinFoco();
  await tecla('i'); const con = await js(`({ si: __em3d.interrogar.tapa('nombres'), guardado: JSON.parse(localStorage.getItem('em3d-letreros')) })`); await tecla('i');
  ver(con.si && con.guardado === 'pasar' && await js(`!__em3d.interrogar.tapa('nombres') && __em3d.letreros.nivel === 'pasar'`), 'Interrogar tapa los nombres y, al salir, los letreros vuelven a «Al pasar»', con);
  await sinFoco(); await tecla('q'); const qr = await js(`({ abierto: !document.getElementById('compartir').hidden, qr: !!document.querySelector('#compartir svg.qr'), url: document.getElementById('cmpEnlace').value })`); await cerrarTodo();
  ver(qr.abierto && qr.qr && /#.*enlace-ionico|#e1\./.test(qr.url), 'Compartir muestra el código QR y el enlace', qr);
  await tecla('k', { ctrl: true }); await c.enviar('Input.insertText', { text: 'cobre' }); await esperar(250); const bus = await js(`({ abierto: !document.getElementById('buscador').hidden, n: document.querySelectorAll('.bus-op').length })`); await cerrarTodo();
  ver(bus.abierto && bus.n > 0, `el buscador encuentra (${bus.n} resultados para «cobre»)`, bus);
  const son = () => js(`document.getElementById('btnSonido').getAttribute('aria-pressed')`);
  await js(`__em3d.calma(true)`); await esperar(200); const mudo = await son(), quieto = await js(`document.documentElement.dataset.mov`); await js(`__em3d.calma(false)`); await esperar(200);
  ver(mudo === 'false' && quieto === '0' && await son() === 'true' && await js(`document.documentElement.dataset.mov`) === '2', '«Necesito calma» deja todo quieto y en silencio, y al salir vuelve el sonido que tenía');
  await js(`document.getElementById('btnAjustes').click()`); await esperar(300);
  ver(await js(`document.querySelector('#ajustes .tema-b[aria-pressed="true"] b').textContent`) === 'Pizarra' && await js(`!!document.querySelector('#ajustesCuerpo [data-perfil]')`), 'Ajustes muestra la paleta de antes y la parte nueva de Accesibilidad');
  await tocar('#ajustesCuerpo [data-perfil="comoda"]'); await tocar('#ajustesCuerpo [aria-label="Colores de los átomos"] .segb', 'Distinguibles'); await cerrarTodo();
  await c.captura(path.join(SALIDA, `${nombre}-3-en-uso.png`));

  /* al volver a abrirla: lo nuevo quedó en su propia clave y lo de antes no se movió */
  await js(`__em3d.ponerDocente(true)`); await abrir(nuevo);
  const g2 = await guardado(), cambio = distintas(g0, g2).filter((k) => !['ultimo', 'progreso', 'lab'].includes(k));
  ver(cambio.join() === 'accesibilidad' && g2.accesibilidad.lectura === 'comoda' && g2.accesibilidad.color === 'distinguibles', 'después de usar lo nuevo y volver a abrir, solo se agregó la clave «accesibilidad»', cambio.map((k) => [k, g0[k], g2[k]]));
  ver(mismoLab(g0.lab, g2.lab), 'lo armado en el laboratorio sigue igual, átomo por átomo y enlace por enlace');
  ver(Object.entries(g0.progreso).every(([k, x]) => g2.progreso[k] && g2.progreso[k].v >= x.v && Object.keys(x.h).every((h) => g2.progreso[k].h[h])), 'el avance solo creció: ninguna sección ni logro se perdió');
  const at = await js(`({ ...document.documentElement.dataset })`); ver(at.tema === 'pizarra' && at.lectura === 'comoda' && at.atomos === 'distinguibles', 'la paleta de antes y la lectura cómoda conviven', at);

  /* lo que llegó en la 1.6.0, encima de lo mismo: preguntas propias, barra de la pizarra, tecla de la casa y pasos con minutos */
  await js(`__em3d.ponerDocente(false)`); await ir('enlace', 'ionico', 700); await sinFoco();
  await js(`(() => { const p = __em3d.preguntas; p.abrir(null); })()`); await esperar(250);
  await js(`(() => { const e = document.querySelector('#pgNueva'); e.click(); })()`); await esperar(150);
  await js(`(() => { const e = document.getElementById('pgQ'); e.value = '¿Qué pasa con el electrón del sodio?'; e.dispatchEvent(new Event('input', { bubbles: true })); })()`); await tocar('#pgListo'); await cerrarTodo();
  await tecla('y', { pausa: 400 }); const piz = await js(`({ on: !!__em3d.pizarra.activa, menos: !!document.querySelector('[data-p="menos"]') })`);
  if (piz.menos) await tocar('[data-p="menos"]'); await tecla('Escape'); if (await js(`!!__em3d.pizarra.activa`)) await tecla('y');
  await js(`(() => { const c = __em3d.claseMia.leer(); __em3d.claseMia.poner({ titulo: c.titulo, paradas: [{ s: ['enlace', 'ionico'], min: 10 }, { s: ['enlace', 'covalente'], min: 15 }] }); })()`); await esperar(200);
  const g3 = await guardado(); await abrir(nuevo); const g4 = await guardado(), sumadas = distintas(g2, g4).filter((k) => !['ultimo', 'progreso', 'lab'].includes(k)).sort();
  ver(piz.on && !!g3.preguntas && g3.preguntas.l.length === 1 && Q(g3.preguntas) === Q(g4.preguntas) && sumadas.every((k) => ['ajustes', 'pizarra-barra', 'preguntas', 'preset', 'secuencia'].includes(k)), `lo de la 1.6.0 se guarda aparte y sigue al volver a abrir (${sumadas.join(', ')})`, { piz, sumadas, p: g3.preguntas });
  ver(Object.keys(g0).every((k) => k in g4) && Q({ ...g4.ajustes, docente: 0 }) === Q({ ...g0.ajustes, docente: 0 }) && Q(g4.cuaderno) === Q(g0.cuaderno) && Q(g4.desafios) === Q(g0.desafios) && Q(g4.hotbar) === Q(g0.hotbar) && g4.accesibilidad.lectura === 'comoda', 'y no falta ninguna clave de antes: ajustes, cuaderno, desafíos, barra rápida y accesibilidad iguales', distintas(g0, g4));
  const sinAula = (p) => Object.fromEntries(Object.entries(p).filter(([k]) => !['aula', 'app', 'creado'].includes(k)).map(([k, v]) => [k, v])); ver(!distintas(sinAula(g0.preset.preset), sinAula(g4.preset.preset)).length && (g4.preset.preset.aula.paradas || []).length === 2, 'la clase guardada recibe los pasos con minutos y conserva su ficha y sus preguntas', { a: g0.preset.preset, b: g4.preset.preset });

  if (nombre === 'web') { // la copia guardada tiene que ser ya la nueva, y una sola
    await js(`navigator.serviceWorker.ready.then(() => new Promise((ok) => setTimeout(ok, 1500)))`);
    const copias = await js(`(async () => { const l = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) if (/(\\/|\\.html)$/.test(new URL(r.url).pathname)) l.push(k); return l; })()`), sello = /const CACHE = '([^']+)'/.exec(fs.readFileSync(path.join(DESPUES, 'sw.js'), 'utf8'))[1];
    ver(copias.join() === sello, `la copia sin conexión de la versión anterior se reemplazó por la nueva (${copias})`, { copias, sello });
    await cerrarSitio(); await abrir(nuevo);
    ver(await js(`!!__em3d.interrogar`) && !distintas(g4, await guardado()).length, 'y sin conexión abre la nueva, con todo lo guardado'); await abrirSitio();
  }
}

/* ---------- las tres vías ---------- */
try {
  const web = 'http://127.0.0.1:8771/';
  if (VIAS.includes('web')) await via('web', web, web);
  if (VIAS.includes('suelto')) {
    const publicado = path.join(RAIZ, `archivo_proyecto/versiones/${DESDE.slice(1)}/Espacio_Molecular_3D_${DESDE.slice(1)}.html`); // si no está el que se publicó, sirve la página del sitio
    await via('suelto', pathToFileURL(fs.existsSync(publicado) ? publicado : path.join(ANTES, 'index.html')).href, pathToFileURL(NUEVA).href);
  }
  if (VIAS.includes('escritorio')) {
    // el puente de la app instalada solo actúa en em3d.localhost; Rust se imita con respuestas vacías
    await c.enviar('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.hostname === 'em3d.localhost') window.__TAURI_INTERNALS__ = { invoke: () => Promise.resolve(false) };` });
    await c.enviar('Page.addScriptToEvaluateOnNewDocument', { source: PUENTE });
    const app = 'http://em3d.localhost:8771/index.html?exe=1'; await via('escritorio', app, app);
  }
} catch (e) { ver(false, 'la prueba llegó al final', String((e && e.stack) || e)); }
// sin conexión, el navegador anota por su cuenta que no pudo pedir version.json o la página: no es un error de la app
const propios = errores.filter((e) => !/ERR_CONNECTION_REFUSED|ERR_INTERNET_DISCONNECTED/.test(e));
ver(!propios.length, `sin errores ni advertencias en la consola${errores.length > propios.length ? ` (aparte de ${errores.length - propios.length} avisos del navegador al quedar sin conexión a propósito)` : ''}`, propios.slice(0, 12).join('\n'));
log(`\n${fallas ? `${fallas} fallas` : 'Todo bien'}`);
fs.writeFileSync(path.join(SALIDA, 'informe.txt'), informe.join('\n') + '\n');
sitio.closeAllConnections(); sitio.close();
nav.terminar(fallas ? 1 : 0);
