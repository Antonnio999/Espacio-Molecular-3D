// ¿Alguna sección deja algo en la memoria al salir? Entra y sale varias veces de cada una y mira si los contadores crecen sin
// parar: geometrías, texturas y programas de la tarjeta de video; nodos de audio (con el sonido activado, sin que se oiga);
// y elementos de la página. Edge sin ventana, sobre el archivo suelto (correr build.mjs antes).
//
//   node tools/medir-fugas.mjs                              (enlace-propiedades)
//   node tools/medir-fugas.mjs --solo=vida-recursos,circuitos-casa --veces=9 --tamano=1366x768
//   node tools/medir-fugas.mjs --usar --solo=vida-carbono,materia-estados
//
// --usar: en cada visita además se usa la escena (el botón grande, el ♂/♀ y, donde hay panel con gráfico, cambia su ancho).
import path from 'node:path';
import { esperar } from './cdp.mjs';
import { abrirEdge } from './edge.mjs';

const AQUI = path.resolve(import.meta.dirname, '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const SOLO = arg('solo', 'enlace-propiedades').split(',');
const VECES = Math.max(4, Number(arg('veces', '9'))), USAR = process.argv.includes('--usar');
const nav = await abrirEdge({ aqui: AQUI, pagina: path.resolve(AQUI, '..', arg('archivo', 'dist/Espacio_Molecular_3D.html')), puerto: Number(arg('puerto', '9338')), prefijo: 'fugas' });
await nav.tam(arg('tamano', '1366x768').split('x').map(Number));
if (!nav.silencio) { console.error('Edge no quedó con --mute-audio'); await nav.terminar(2); }
const { c } = nav, js = (x) => c.eval(x);
await c.enviar('Performance.enable');

// Usa la escena como una persona: lo que se aprieta parte animaciones, sonidos y formas nuevas
const USO = `(async()=>{
  const espera = (ms) => new Promise((s) => setTimeout(s, ms)), a = __em3d, L = [];
  const ve = (e) => e && e.getBoundingClientRect().width > 0 && !e.disabled && e.getAttribute('aria-disabled') !== 'true';
  const fig = document.getElementById('btnFigura'); if (ve(fig)) { fig.click(); await espera(120); fig.click(); L.push('♂/♀'); }
  const t = document.getElementById('panelTirador');
  if (a.modoId === 'materia') { a.panelEn('completo'); await espera(200); for (const key of ['End', 'ArrowLeft', 'Home', 'End', 'Home']) { t.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); await espera(90); } L.push('ancho del panel ' + Math.round(document.getElementById('panel').getBoundingClientRect().width)); }
  const b = [...document.querySelectorAll('#barra .baccion, #arribaCentro .baccion, #barra .rp-paso')].filter(ve)[0]; if (b) { b.click(); L.push(b.textContent.trim().slice(0, 24) || b.getAttribute('aria-label')); }
  await espera(700); return L.join(' + ') || 'nada que apretar';
})()`;
const medir = async () => {
  for (let i = 0; i < 2; i++) await c.enviar('HeapProfiler.collectGarbage');
  const m = Object.fromEntries((await c.enviar('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  return { ...(await js('({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures, p: __em3d.renderer.info.programs.length, v: __em3d.sonido.estado().voces, k: __em3d.sonido.estado().capas.length })')), a: m.AudioHandlers, n: m.Nodes, e: m.JSEventListeners };
};
const QUE = { g: 'geometrías', t: 'texturas', p: 'programas', a: 'nodos de audio', n: 'elementos', e: 'escuchas' };

let malas = 0;
const medio = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const crece = (v) => v.slice(2).every((x, i) => x > v[i + 1]);
if (USAR) { await c.eval('__em3d.sonido.activar()', true, true); await esperar(300); console.log('sonido:', JSON.stringify(await js('__em3d.sonido.estado()'))); }
for (const s of SOLO) {
  const L = []; let uso = ''; const fuera = s.startsWith('materia-') ? 'tabla-historia' : 'materia-estados'; // otra sección, para salir de verdad
  for (let i = 0; i < VECES; i++) {
    await nav.ir(s, 700); if (USAR) uso = await js(USO);
    const dentro = USAR ? await js('__em3d.sonido.pedidos') : 0;
    const video = await js('({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures })'); // la escena puesta
    await nav.ir(fuera, USAR ? 900 : 500);
    L.push({ ...(await medir()), dentroG: video.g, dentroT: video.t, pedidos: dentro });
  }
  // la primera entrada llena las cachés (textos y formas compartidas): se mira desde la segunda en adelante. Los programas no pueden subir nada;
  // el audio se compara por su nivel de siempre (el del medio de tres visitas): el último sonido se desconecta recién con el que sigue,
  // así que una muestra puede traer uno de más. Una fuga de un solo nodo por visita ya da 5 de diferencia
  const v = (k) => L.map((x) => x[k]), sube = Object.keys(QUE).filter((k) => crece(v(k)) || (k === 'p' && v(k).at(-1) > v(k)[1]) || (k === 'a' && medio(v(k).slice(-3)) - medio(v(k).slice(1, 4)) >= 4));
  if (crece(v('dentroG')) || crece(v('dentroT'))) sube.push('dentro');
  if (sube.length) malas++;
  console.log(`${sube.length ? 'FUGA' : 'ok  '} ${s}${uso ? ` (${uso})` : ''}${sube.length ? ` · crece: ${sube.map((k) => QUE[k] || k).join(', ')}` : ''}`);
  console.log(`       dentro: geometrías ${v('dentroG').join(' ')} · texturas ${v('dentroT').join(' ')}`);
  console.log(`       al salir: ${Object.entries(QUE).map(([k, n]) => `${n} ${v(k).join(' ')}`).join(' · ')}${USAR ? ` · voces ${v('v').join(' ')} · capas ${v('k').join(' ')}` : ''}`);
}
console.log(`\nSecciones medidas: ${SOLO.length} · con fuga: ${malas} · errores de consola: ${nav.errores.length}`);
nav.errores.slice(0, 20).forEach((e) => console.log(e));
await esperar(100);
nav.terminar(malas || nav.errores.length ? 1 : 0);
