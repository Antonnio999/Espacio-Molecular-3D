// Verificación de la expansión v2.0 sobre el archivo suelto, SIN abrir ventanas (Edge sin pantalla):
// recorre todas las secciones y la pantalla de inicio, anota todo error de consola, revisa que los controles no se solapen y saca capturas.
//
//   node tools/verificar-v2.mjs                  (antes: node ../tools/build.mjs)
//   node tools/verificar-v2.mjs --salida=fase1-v2 --solo=modelos-cuatro --guion=cuatro
//
// Capturas e informe en verificacion\<salida>\ (fuera de git).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Cdp, esperar } from './cdp.mjs';
import { leerPng } from './png.mjs';

const AQUI = path.resolve(import.meta.dirname, '..');            // escritorio-tauri
const FUENTE = path.resolve(AQUI, '..');                         // codigo_fuente_espacio_molecular
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const SALIDA = path.join(AQUI, 'verificacion', arg('salida', 'fase1-v2'));
const SOLO = arg('solo', '');
const GUION = arg('guion', '');
// --reposo=si: en cada sección que quede quieta, comprueba que la imagen congelada sea igual a una recién dibujada
const REPOSO = arg('reposo', '');
const PERFIL = path.join(AQUI, 'verificacion', `.perfil-v2-${process.pid}`);
const SUELTO = path.resolve(FUENTE, arg('archivo', 'dist/Espacio_Molecular_3D.html'));
const PUERTO = 9336;
// otros tamaños: --tamanos=390x844,844x390
const TAMANOS = arg('tamanos', '1366x768,1920x1080').split(',').map((t) => t.split('x').map(Number));

const SECCIONES = [
  'inicio-tarjetas', 'inicio-mapa',
  'libre', 'materia-estados', 'materia-mezclas',
  'entorno-universo', 'entorno-cuerpo', 'entorno-aire', 'entorno-corteza', 'entorno-chon', 'entorno-bio', 'entorno-litio',
  'modelos-cuatro', 'modelos-democrito', 'modelos-leyes', 'modelos-dalton', 'modelos-thomson', 'modelos-millikan', 'modelos-rutherford', 'modelos-bohr', 'modelos-cuantico', 'modelos-chadwick', 'modelos-comparar',
  'atomo-armar', 'atomo-isotopos', 'atomo-particulas',
  'tabla-tabla3d', 'tabla-historia', 'tabla-propiedades', 'tabla-alcalinos', 'tabla-armar',
  'enlace-formacion', 'enlace-octeto', 'enlace-prediccion', 'enlace-covalente', 'enlace-ionico', 'enlace-metalico', 'enlace-redes', 'enlace-propiedades',
  'fuerzas-geometria', 'fuerzas-polaridad', 'fuerzas-puentes', 'fuerzas-dipolo',
  'experimentos-electrica', 'experimentos-globo', 'experimentos-llama', 'experimentos-calor', 'experimentos-conveccion', 'experimentos-temperatura', 'circuitos-circuito', 'circuitos-casa',
  'reacciones', 'desafios',
];

if (!fs.existsSync(SUELTO)) { console.error('Falta', SUELTO, '→ correr antes: node tools/build.mjs'); process.exit(2); }
fs.mkdirSync(SALIDA, { recursive: true });
fs.rmSync(PERFIL, { recursive: true, force: true });

const nav = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find((r) => fs.existsSync(r));
if (!nav) { console.error('No se encontró Microsoft Edge'); process.exit(2); }
const edge = spawn(nav, ['--headless=new', `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${PERFIL}`, '--window-size=1920,1080',
  '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
// se cierra el navegador entero (con sus procesos hijos) y se borra el perfil de prueba
const terminar = async (codigo) => {
  try { await Promise.race([c.enviar('Browser.close'), esperar(3000)]); } catch { /* nada */ }
  try { edge.kill(); } catch { /* nada */ }
  await esperar(600);
  try { fs.rmSync(PERFIL, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch { /* quedó en uso */ }
  process.exit(codigo);
};

async function paginaVacia() {
  for (let i = 0; i < 200; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
      const p = lista.find((t) => t.type === 'page');
      if (p) return p;
    } catch { /* todavía no */ }
    await esperar(100);
  }
  throw new Error('Edge no abrió el puerto de pruebas');
}

// si la prueba falla a medio camino, el navegador de prueba no queda abierto
for (const ev of ['uncaughtException', 'unhandledRejection']) process.once(ev, (e) => { console.error(e); terminar(3); });
const errores = [];
let donde = 'carga';
const informe = [];
const log = (s) => { console.log(s); informe.push(s); };

const c = await Cdp.conectar((await paginaVacia()).webSocketDebuggerUrl);
await c.enviar('Runtime.enable');
await c.enviar('Log.enable');
await c.enviar('Page.enable');
c.on('Runtime.exceptionThrown', (p) => errores.push(`[${donde}] excepción: ${p.exceptionDetails.exception?.description || p.exceptionDetails.text}`));
c.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error' || p.type === 'warning' || p.type === 'assert') errores.push(`[${donde}] console.${p.type}: ${p.args.map(a => a.value ?? a.description).join(' ')}`); });
c.on('Log.entryAdded', (p) => { if (p.entry.level === 'error') errores.push(`[${donde}] ${p.entry.text} ${p.entry.url || ''}`); });

const tam = async ([w, h]) => { await c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await esperar(350); };

// cajas de la interfaz que no se deben pisar entre sí
const JS_SOLAPES = `(()=>{
  const sel = '#panel, #vistaCtl, #arribaCentro .selector-grande, #arribaCentro .btn-centro, #arribaCentro .instruccion, #arribaCentro .ins-q, #barra > *, .panel-der, #ficha, #hotbar, #desafio, .ficha-enlace, .geo-flotante, .pt-marca h1, .pt-filtro, .pt-tarjetas, .pt-mapa, .pt-pie, .pt-inst, .pt-esquina, .pt-temas, .tablero';
  const cajas = [...document.querySelectorAll(sel)].filter(e => !e.hidden && e.offsetParent !== null && e.getBoundingClientRect().width > 0)
    .map(e => ({ n: (e.id || e.className || e.tagName).toString().split(' ')[0], r: e.getBoundingClientRect(), e }));
  const out = [];
  for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
    const a = cajas[i], b = cajas[j];
    if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (ix > 2 && iy > 2) out.push(a.n + ' ∩ ' + b.n + ' (' + Math.round(ix) + '×' + Math.round(iy) + ')');
  }
  const W = innerWidth, H = innerHeight;
  for (const a of cajas) if (a.r.left < -1 || a.r.top < -1 || a.r.right > W + 1 || a.r.bottom > H + 1) out.push(a.n + ' se sale de la pantalla');
  return out;
})()`;

await tam(TAMANOS[0]);
// --url=http://127.0.0.1:8765/ prueba la web servida (ver servidor-local.mjs) en vez del archivo suelto
await c.enviar('Page.navigate', { url: arg('url', '') || pathToFileURL(SUELTO).href });
for (let i = 0; i < 150; i++) {
  await esperar(100);
  if (await c.eval(`!!window.__em3d && !document.getElementById('carga')`).catch(() => false)) break;
}

const ir = async (seccion) => {
  const [id, ...resto] = seccion.split('-');
  donde = seccion;
  await c.eval(`__em3d.irModo(${JSON.stringify(id)}, ${resto.length ? JSON.stringify(resto.join('-')) : 'null'})`);
  await esperar(1300);
};
const captura = async (nombre) => { await c.captura(path.join(SALIDA, `${nombre}.png`)); };

// píxeles distintos entre dos capturas
const distintos = (a, b) => { let n = 0; for (let i = 0; i < a.rgba.length; i += 4) if (Math.max(Math.abs(a.rgba[i] - b.rgba[i]), Math.abs(a.rgba[i + 1] - b.rgba[i + 1]), Math.abs(a.rgba[i + 2] - b.rgba[i + 2])) > 12) n++; return n; };
let quietas = [], malas = 0;
async function revisarReposo(s) {
  // sin el polvo del fondo (solo avanza cuando se dibuja) y sin la interfaz, que tiene sus propias transiciones
  await c.eval(`(()=>{const e=document.createElement('style'); e.id='solo3d'; e.textContent='#app > *:not(#lienzo){visibility:hidden !important}'; document.head.append(e); __em3d.polvo.visible=false; __em3d.despertar(100);})()`);
  await esperar(2500);
  const cuadro = () => c.eval('__em3d.renderer.info.render.frame');
  const f0 = await cuadro(); await esperar(1000);
  if (await cuadro() === f0) {
    const A = path.join(PERFIL, 'quieta.png'), B = path.join(PERFIL, 'redibujada.png');
    await c.captura(A);
    await c.eval('__em3d.despertar(200)'); await esperar(700);
    await c.captura(B);
    const n = distintos(leerPng(A), leerPng(B));
    quietas.push(s);
    if (n > 200) {
      // se guardan las dos para poder ver qué cambió
      malas++; fs.copyFileSync(A, path.join(SALIDA, `reposo-${s}-congelada.png`)); fs.copyFileSync(B, path.join(SALIDA, `reposo-${s}-redibujada.png`));
      log(`REPOSO ${s}: la imagen congelada difiere en ${n} píxeles de una recién dibujada`);
    }
  }
  await c.eval(`(()=>{document.getElementById('solo3d').remove(); __em3d.polvo.visible=__em3d.ajustes.polvo; __em3d.despertar(100);})()`);
}

const lista = SOLO ? SOLO.split(',') : SECCIONES;
let conSolapes = 0;
for (const t of TAMANOS) {
  await tam(t);
  log(`— ${t[0]}×${t[1]}`);
  for (const s of lista) {
    await ir(s);
    await captura(`${s}_${t[0]}x${t[1]}`);
    const solapes = await c.eval(JS_SOLAPES);
    if (solapes.length) { conSolapes++; log(`SOLAPE ${s}: ${solapes.join(' · ')}`); }
    // en la vista con que se entra a cada sección no debería haber letreros apagados por lejanos: se anota si los hay
    const lejanos = await c.eval('__em3d.letreros.lejanos || 0');
    if (lejanos) log(`letreros lejanos ${s}: ${lejanos}`);
    if (REPOSO) await revisarReposo(s);
  }
  if (GUION) {
    const guion = await import(`./guion-${GUION}.mjs`);
    await ir(guion.seccion);
    await guion.correr({ c, esperar, captura: async (n) => { await captura(`${n}_${t[0]}x${t[1]}`); const so = await c.eval(JS_SOLAPES); if (so.length) { conSolapes++; log(`SOLAPE ${n}: ${so.join(' · ')}`); } }, log, tam: t, marcar: (d) => { donde = d; } });
  }
}

if (REPOSO) log(`\nQuedan en reposo (${quietas.length}): ${[...new Set(quietas)].join(', ')} · imágenes congeladas que no coinciden: ${malas}`);
log(`\nSecciones recorridas: ${lista.length} en ${TAMANOS.length} tamaños · pantallas con solapes: ${conSolapes} · errores de consola: ${errores.length}`);
errores.slice(0, 40).forEach(log);
fs.writeFileSync(path.join(SALIDA, 'informe.txt'), informe.join('\n') + '\n');
// terminar() necesita la conexión abierta para pedirle al navegador que se cierre: no cerrarla antes
terminar(errores.length || malas ? 1 : 0);
