// ¿Alguna sección deja geometrías o texturas en la memoria de video? Entra y sale varias veces de cada una y mira
// si los contadores de la tarjeta crecen sin parar. Edge sin ventana, sobre el archivo suelto (correr build.mjs antes).
//
//   node tools/medir-fugas.mjs                              (enlace-propiedades)
//   node tools/medir-fugas.mjs --solo=vida-recursos,circuitos-casa --veces=9 --tamano=1366x768
import path from 'node:path';
import { esperar } from './cdp.mjs';
import { abrirEdge } from './edge.mjs';

const AQUI = path.resolve(import.meta.dirname, '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const SOLO = arg('solo', 'enlace-propiedades').split(',');
const VECES = Math.max(4, Number(arg('veces', '9')));
const nav = await abrirEdge({ aqui: AQUI, pagina: path.resolve(AQUI, '..', arg('archivo', 'dist/Espacio_Molecular_3D.html')), puerto: 9338, prefijo: 'fugas' });
await nav.tam(arg('tamano', '1366x768').split('x').map(Number));

let malas = 0;
for (const s of SOLO) {
  const geo = [], tex = [];
  for (let i = 0; i < VECES; i++) {
    await nav.ir(s, 900);
    const m = await nav.c.eval('({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures })');
    geo.push(m.g); tex.push(m.t);
    await nav.ir(s === 'materia-estados' ? 'tabla-tabla3d' : 'materia-estados', 500); // otra sección, para salir de verdad
  }
  // la primera entrada llena las cachés (textos y formas compartidas): se mira desde la segunda en adelante
  const crece = (v) => v.slice(2).every((x, i) => x > v[i + 1]);
  const fuga = geo.at(-1) - geo[1], mala = crece(geo) || crece(tex);
  if (mala) malas++;
  console.log(`${mala ? 'FUGA' : 'ok  '} ${s}: geometrías ${geo.join(' → ')} (${fuga} de más) · texturas ${tex.join(' → ')}`);
}
console.log(`\nSecciones medidas: ${SOLO.length} · con fuga: ${malas} · errores de consola: ${nav.errores.length}`);
nav.errores.slice(0, 20).forEach((e) => console.log(e));
await esperar(100);
nav.terminar(malas || nav.errores.length ? 1 : 0);
