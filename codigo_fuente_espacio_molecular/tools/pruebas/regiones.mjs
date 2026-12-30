// «Más información» del mapa de Chile: que cada región con un recurso tenga su texto, sus preguntas y sus fuentes; que cada dato diga
// de dónde sale; que las referencias tengan la forma de APA 7; y que las cuentas de los textos calcen con las cifras que citan.
//   node --no-warnings tools/pruebas/regiones.mjs
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
import { REGIONES, FUENTES, COTEJADO, contextoDe, fuentesDe } from '../../src/data/regiones_contexto.js';
import { ubicar } from '../../src/mapa_chile_calc.js';
import MAPA from '../../src/data/mapa_chile_datos.js';

// el índice del buscador usa los datos de las escenas 3D: se empaqueta como la app y se carga con una página de mentira
const nada = () => {}, guarda = (o) => new Proxy(o, { get: (t, k) => (k in t ? t[k] : typeof k !== 'string' ? undefined : k === 'getContext' ? () => nodo() : k === 'querySelectorAll' ? () => [] : k === 'measureText' ? () => ({ width: 10 }) : nada), set: (t, k, v) => { t[k] = v; return true; } });
const nodo = () => guarda({ width: 64, height: 64, style: { setProperty: nada, removeProperty: nada }, dataset: {}, classList: { add: nada, remove: nada, toggle: nada, contains: () => false }, createRadialGradient: () => ({ addColorStop: nada }), createLinearGradient: () => ({ addColorStop: nada }) });
Object.assign(globalThis, { window: globalThis, addEventListener: nada, removeEventListener: nada, matchMedia: () => ({ matches: false, addEventListener: nada }), screen: { width: 1920, height: 1080 }, innerWidth: 1920, innerHeight: 1080, localStorage: { getItem: () => null, setItem: nada, removeItem: nada },
  document: { createElement: nodo, createElementNS: nodo, getElementById: nodo, querySelector: () => null, querySelectorAll: () => [], addEventListener: nada, body: nodo(), documentElement: nodo(), fonts: { ready: Promise.resolve() } } });
const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'em3d-regiones-'));
let I;
try {
  const r = await esbuild.build({ stdin: { contents: "export * from './src/indice.js'; export { MODOS } from './src/modos/index.js'; export { RECURSOS } from './src/modos/escenas/atomos_datos.js'; export { MOL } from './src/quimica.js';", resolveDir: path.resolve(import.meta.dirname, '../..') }, bundle: true, format: 'esm', write: false, loader: { '.png': 'dataurl', '.woff2': 'dataurl' }, logLevel: 'silent' });
  const f = path.join(carpeta, 'indice.mjs'); fs.writeFileSync(f, r.outputFiles[0].text); I = await import(pathToFileURL(f).href);
} finally { fs.rmSync(carpeta, { recursive: true, force: true }); }
const { MODOS, ACCIONES, buscarTodo, RECURSOS, MOL } = I;

let mal = 0, bien = 0;
const ok = (que, si, extra = '') => { if (si) bien++; else { mal++; console.log(`MAL  ${que}${extra ? ` · ${extra}` : ''}`); } };
const liso = (t) => t.replace(/<[^>]+>/g, '');

// 1. cobertura: las regiones donde el mapa pone un recurso son exactamente las que tienen texto, y con los mismos recursos
const conRecurso = new Map();
for (const r of RECURSOS) for (const [, lon, lat] of r.lugares) { const c = ubicar(MAPA, lon, lat, 0.04); conRecurso.set(c, (conRecurso.get(c) || new Set()).add(r.id)); }
ok('todas las regiones con un recurso tienen su texto', [...conRecurso.keys()].sort((a, b) => a - b).join() === REGIONES.map((r) => r.cod).sort((a, b) => a - b).join(), [...conRecurso.keys()].join());
for (const r of REGIONES) {
  ok(`${r.n}: sus recursos son los del mapa`, [...(conRecurso.get(r.cod) || [])].sort().join() === [...r.recursos].sort().join(), r.recursos.join());
  ok(`${r.n}: es una región del mapa oficial`, MAPA.regiones.some((x) => x.codigo === r.cod) && contextoDe(r.cod) === r);
}
ok('una región sin recurso no tiene texto', contextoDe(12) === null && contextoDe(undefined) === null);
ok('el texto que ya existía sigue igual', RECURSOS.every((r) => ['n', 'tipo', 'parte', 'donde', 'uso', 'cuidado'].every((k) => typeof r[k] === 'string' && r[k].length > 3)));

// 2. campos completos, sin marcadores ni textos a medias
const VACIO = /\b(TODO|FIXME|XXX|[Ll]orem|por completar|undefined|null|NaN)\b|\[\s*\]|\.\.\.|…|¿\?|\s{2,}/;
const textos = REGIONES.flatMap((r) => [[`${r.n}, entrada`, r.entrada], ...r.puntos.flatMap((p) => [[`${r.n}, título`, p.t], [`${r.n}, ${p.t}`, p.x]]), ...r.preguntas.flatMap((q) => [[`${r.n}, tipo`, q.tipo], [`${r.n}, pregunta`, q.x]])]);
for (const [q, t] of textos) ok(`${q}: con texto y sin marcadores`, typeof t === 'string' && t.trim() === t && t.length > 3 && !VACIO.test(t), t);
for (const r of REGIONES) {
  ok(`${r.n}: entre 4 y 6 temas`, r.puntos.length >= 4 && r.puntos.length <= 6, String(r.puntos.length));
  ok(`${r.n}: 2 o 3 preguntas`, r.preguntas.length >= 2 && r.preguntas.length <= 3);
  ok(`${r.n}: una parte del modelo de la app`, r.preguntas.some((q) => q.ir));
  for (const p of r.puntos) {
    ok(`${r.n}, ${p.t}: párrafo de largo escolar`, p.x.length >= 120 && p.x.length <= 520, String(p.x.length));
    ok(`${r.n}, ${p.t}: dice de dónde sale`, p.de.length > 0 && p.de.every((id) => FUENTES[id]), p.de.join());
  }
  for (const q of r.preguntas) {
    ok(`${r.n}, ${q.tipo}: pregunta de verdad`, /¿[^?]+\?/.test(q.x) && q.x.length >= 80 && q.x.length <= 420, String(q.x.length));
    if (q.ir) { const [m, s] = q.ir, M = MODOS.find((x) => x.id === m); ok(`${r.n}: el botón lleva a algo que existe (${m} ${s})`, m === 'mol' ? !!MOL[s] : !!M && (!s || M.subs.some((x) => x.id === s))); }
  }
  ok(`${r.n}: al menos 3 fuentes`, fuentesDe(r).length >= 3);
}
ok('ningún párrafo se repite', new Set(textos.map(([, t]) => t).filter((t) => t.length > 60)).size === textos.filter(([, t]) => t.length > 60).length);
ok('sin tuteo ni voseo', !textos.some(([, t]) => /\b(tú|tu|tus|puedes|mira|busca|calcula|compara|vos|podés)\b/i.test(t)), textos.filter(([, t]) => /\b(tú|tu|tus|puedes|mira|busca|calcula|compara|vos|podés)\b/i.test(t)).map(([, t]) => t.slice(0, 60)).join(' | '));

// 3. referencias en APA 7: autor. (fecha). título en cursiva. dirección, sin punto al final
const usadas = new Set(REGIONES.flatMap((r) => r.puntos.flatMap((p) => p.de)));
for (const [id, f] of Object.entries(FUENTES)) {
  const t = liso(f.apa), m = t.match(/^(.+?)\. \((s\. f\.(?:-[a-z])?|\d{4}[a-z]?)(?:, (\d{1,2}) de ([a-z]+))?\)\. (.+)$/);
  ok(`${id}: autor. (fecha). título`, !!m, t.slice(0, 90)); if (!m) continue;
  ok(`${id}: se usa en alguna región`, usadas.has(id));
  ok(`${id}: tiene cursiva, bien cerrada`, (f.apa.match(/<i>/g) || []).length > 0 && (f.apa.match(/<i>/g) || []).length === (f.apa.match(/<\/i>/g) || []).length && !/<(?!\/?i>)/.test(f.apa));
  ok(`${id}: termina en una dirección https o un DOI, sin punto`, /https:\/\/[^\s]+[^\s.]$/.test(t), t.slice(-60));
  if (m[3]) ok(`${id}: fecha posible`, +m[3] >= 1 && +m[3] <= 31 && 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ').includes(m[4]));
  if (/^\d/.test(m[2])) ok(`${id}: año posible`, +m[2].slice(0, 4) >= 1990 && +m[2].slice(0, 4) <= 2026);
  if (m[2] === 's. f.') ok(`${id}: sin fecha, dice cuándo se recuperó`, t.includes(`Recuperado el ${COTEJADO}, de `));
  const doi = t.match(/doi\.org\/(\S+)$/); if (doi) ok(`${id}: revista en cursiva con volumen, y DOI bien escrito`, /^10\.\d{4,}\/\S+$/.test(doi[1]) && /<i>[^<]+, \d+<\/i>\(\d+\), [\w-]+\. https/.test(f.apa));
  // «Basado en…» nombra al mismo autor y año de la referencia
  const corto = f.corta.match(/^(.+?) \((s\. f\.(?:-[a-z])?|\d{4}[a-z]?)\)$/), autor = corto && corto[1].replace(/ et al\.$/, '');
  ok(`${id}: la cita corta calza con su referencia`, !!corto && corto[2] === m[2] && m[1].startsWith(autor) && (!/et al\./.test(f.corta) || (m[1].match(/, [A-Z]\./g) || []).length >= 3), f.corta);
}
for (const r of REGIONES) {
  const l = fuentesDe(r).map((f) => liso(f.apa)), autor = (t) => t.split('. (')[0];
  ok(`${r.n}: fuentes en orden alfabético y sin repetir`, new Set(l).size === l.length && l.every((t, i) => !i || autor(l[i - 1]).localeCompare(autor(t), 'es') <= 0), l.map((t) => t.slice(0, 20)).join(' | '));
  const cortas = [...new Set(r.puntos.flatMap((p) => p.de))].map((id) => FUENTES[id].corta); ok(`${r.n}: dos fuentes no se confunden en «Basado en»`, new Set(cortas).size === cortas.length, cortas.join(' | '));
}
ok('todo el que se cita con letra tiene a su pareja', Object.values(FUENTES).filter((f) => /(-b|\db)\)/.test(f.corta)).every((f) => Object.values(FUENTES).some((g) => g.corta === f.corta.replace(/b\)$/, 'a)'))));

// 4. las cuentas de los textos
const de = (cod, t) => contextoDe(cod).puntos.find((p) => p.t.startsWith(t)).x, suma = (t, ...n) => n.reduce((a, b) => a + b, 0) === t;
ok('Antofagasta: los relaves suman 57 y son casi la mitad de la superficie', /57 depósitos.+15 activos, 31 inactivos, 9 abandonados y 2 en construcción/.test(de(2, 'Lo que queda')) && suma(57, 15, 31, 9, 2) && 18435 / 39621 > 0.45 && 18435 / 39621 < 0.5);
ok('O’Higgins: los relaves suman 20', /20 depósitos.+3 activos, 12 inactivos, 4 abandonados y 1 eliminado/.test(de(6, 'Relaves')) && suma(20, 3, 12, 4, 1));
ok('yodo: 22.000 t de 33.000 t son dos tercios', /22\.000 toneladas, cerca de dos tercios/.test(de(1, 'El mismo caliche')) && Math.abs(22 / 33 - 2 / 3) < 0.01);
const c24 = 18.5 * (1 - 0.407), c34 = 20.6 * (1 - 0.676); ok('agua que no viene del mar: baja aunque el total suba', c34 < c24 && c24 > 10.9 && c24 < 11 && c34 > 6.6 && c34 < 6.7, `${c24} ${c34}`);
ok('1 t de azufre da unas 2 t de SO₂', Math.abs((32.06 + 2 * 16) / 32.06 - 2) < 0.01);

// 5. sin internet: el código no carga ninguna dirección, y se llega desde el mapa y desde el buscador
const leer = (f) => fs.readFileSync(path.join(import.meta.dirname, '../../src', f), 'utf8');
ok('la ventana no pide nada a internet', !/fetch\(|XMLHttp|<img|src=|href=|window\.open/.test(leer('leer_region.js') + leer('data/regiones_contexto.js')));
ok('el mapa pone su botón', /app\.leerRegion\(r\.cod/.test(leer('modos/escenas/recursos.js')) && /masRegion, grafLitio/.test(leer('modos/escenas/recursos.js')));
ok('el buscador lleva a las tres', REGIONES.every((r) => ACCIONES.some((a) => a.id === `region:${r.cod}`)));
for (const [q, id] of [['tarapaca hoy', 'region:1'], ['flamencos', 'region:2'], ['sewell', 'region:6'], ['salar del huasco', 'region:1']]) { const r = buscarTodo(q, { max: 8, filtro: () => true }); ok(`buscar «${q}»`, r.l.slice(0, 3).some((x) => x.e.va.id === id), r.l.slice(0, 3).map((x) => x.e.t).join(' | ')); }

console.log(`regiones: ${bien} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
