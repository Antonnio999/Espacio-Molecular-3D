// Buscador de toda la app (1.5.0): cómo se compara, qué hay en el índice y qué sale primero en 130 búsquedas de verdad.
//   node --no-warnings tools/pruebas/buscador_global.mjs            (con «--ver=palabra» muestra los primeros resultados)
// El índice usa los datos de las escenas 3D: se empaqueta con esbuild, como la app, y se carga con una página de mentira.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';
import { formasDe, plano, mover, recordar, cuantos, crearBuscador } from '../../src/buscador_calc.js';
import { esBuscar, rotulo } from '../../src/plataforma.js';
import { filtrarTecla } from '../../src/accesibilidad_calc.js';

let mal = 0, n = 0;
const ok = (que, si, detalle = '') => { n++; if (!si) { mal++; console.log(`MAL  ${que}${detalle ? ` → ${detalle}` : ''}`); } };
const igual = (que, a, b) => ok(que, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

/* ---------- la página de mentira ---------- */
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const nada = () => {};
const guarda = (base) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : typeof k !== 'string' ? undefined : k === 'getContext' ? () => lienzo : k === 'querySelectorAll' ? () => [] : nada), set: (t, k, v) => { t[k] = v; return true; } });
const lienzo = guarda({ measureText: () => ({ width: 10 }), createRadialGradient: () => ({ addColorStop: nada }), createLinearGradient: () => ({ addColorStop: nada }) });
const nodo = () => guarda({ width: 64, height: 64, style: { setProperty: nada, removeProperty: nada }, dataset: {}, classList: { add: nada, remove: nada, toggle: nada, contains: () => false } });
Object.assign(globalThis, { window: globalThis, addEventListener: nada, removeEventListener: nada, matchMedia: () => ({ matches: false, addEventListener: nada }), screen: { width: 1920, height: 1080 }, innerWidth: 1920, innerHeight: 1080, location: { hash: '', search: '', protocol: 'file:', href: 'file:///app' }, localStorage: { getItem: () => null, setItem: nada, removeItem: nada }, requestAnimationFrame: nada,
  document: { createElement: nodo, createElementNS: nodo, getElementById: nodo, querySelector: () => null, querySelectorAll: () => [], addEventListener: nada, body: nodo(), documentElement: nodo(), fonts: { ready: Promise.resolve() } } });
const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'em3d-buscador-'));
let I;
try {
  const r = await esbuild.build({ stdin: { contents: "export * from './src/indice.js'; export { MODOS } from './src/modos/index.js'; export { MOMENTOS } from './src/momentos_datos.js';", resolveDir: raiz }, bundle: true, format: 'esm', write: false, loader: { '.png': 'dataurl' }, define: { EM3D_VERSION: '"0.0.0"' }, logLevel: 'error' });
  const f = path.join(carpeta, 'indice.mjs');
  fs.writeFileSync(f, r.outputFiles[0].text);
  I = await import(pathToFileURL(f).href);
} finally { fs.rmSync(carpeta, { recursive: true, force: true }); }

/* ---------- escrituras ---------- */
igual('subíndices y cargas en una sola escritura', ['H₂O', 'SO₄²⁻', 'Ca(OH)₂', 'Na⁺'].map(plano), ['H2O', 'SO42-', 'Ca(OH)2', 'Na+']);
ok('las formas de un ion', ['so4', 'so42-', 'so4-2', 'so4--'].every((x) => formasDe('SO4²⁻').includes(x)), formasDe('SO4²⁻').join(' '));
ok('con y sin paréntesis', ['ca(oh)2', 'caoh2'].every((x) => formasDe('Ca(OH)₂').includes(x)));
ok('un ion de carga 1', ['na', 'na+', 'na+1', 'na1+'].every((x) => formasDe('Na⁺').includes(x)), formasDe('Na⁺').join(' '));

/* ---------- el índice ---------- */
let t = performance.now();
const B = I.buscador(), armar = performance.now() - t, E = B.entradas, deTipo = (x) => E.filter((e) => e.tipo === x);
ok('se arma rápido', armar < 400, `${armar.toFixed(0)} ms`);
igual('sin repetidos', E.map((e) => e.id).filter((x, i, l) => l.indexOf(x) !== i), []);
const secciones = I.MODOS.flatMap((m) => (m.id === 'inicio' ? ['inicio-tarjetas', 'inicio-mapa'] : m.subs ? m.subs.map((s) => `${m.id}-${s.id}`) : [m.id]));
igual('las 92 secciones', secciones.length, 92);
igual('todas las secciones están', secciones.filter((k) => !E.some((e) => e.id === `seccion:${k}`)), []);
igual('118 elementos, 120 moléculas, 178 conceptos y 13 OA', [deTipo('elemento').length, deTipo('molecula').length, deTipo('concepto').length, deTipo('oa').length], [118, 120, 178, 13]);
ok('cada entrada dice qué es, qué va a pasar y a dónde lleva', E.every((e) => I.TIPO[e.tipo] && e.t && e.d && e.va && e.va.a));
ok('todas llevan a una sección que existe', E.filter((e) => e.va.a === 'seccion').every((e) => { const m = I.MODOS.find((x) => x.id === e.va.modo); return m && (e.va.modo === 'inicio' || (m.subs ? m.subs.some((s) => s.id === e.va.sub) : e.va.sub === null)); }));
// las secciones con un selector de ejemplos los tienen en el índice; «¿Elemento, compuesto o mezcla?» no: sus nombres son la respuesta
const conEjemplos = new Set(deTipo('ejemplo').map((e) => e.id.split(':')[1])), selector = Object.entries(I.MOMENTOS).filter(([, x]) => x.ejemplo).map(([k]) => k);
igual('sección con ejemplos que falta', selector.filter((k) => !conEjemplos.has(k) && !['sustancias-clasificar', 'tabla-propiedades'].includes(k)), []);
igual('ejemplos de Enlace químico', ['enlace-covalente', 'enlace-ionico', 'enlace-formacion', 'enlace-prediccion', 'enlace-octeto', 'enlace-redes'].map((k) => deTipo('ejemplo').filter((e) => e.id.startsWith(`ejemplo:${k}:`)).length), [12, 7, 18, 16, 25, 4]);
ok('ningún título quedó vacío o a medias', E.every((e) => !/undefined|null|\[object/.test(`${e.t} ${e.d} ${e.alt.join(' ')} ${e.f || ''}`)));

/* ---------- a todo se llega ---------- */
const primeros = (q, max = 3) => I.buscarTodo(q, { max }).l.map((x) => x.e);
const porTitulo = E.filter((e) => !e.si).filter((e) => !primeros(e.t, 40).some((x) => x.id === e.id));
igual('cada entrada sale al escribir su título', porTitulo.map((e) => e.id), []);
igual('cada elemento, primero por su símbolo', deTipo('elemento').filter((e) => primeros(e.f, 1)[0].id !== e.id).map((e) => e.f), []);
igual('cada elemento, primero por su número', deTipo('elemento').filter((e) => primeros(String(e.num), 1)[0].id !== e.id).map((e) => e.f), []);
igual('cada molécula, entre las tres primeras por su fórmula, escrita sin subíndices', deTipo('molecula').filter((e) => !primeros(plano(e.f)).some((x) => x.id === e.id)).map((e) => e.f), []);
igual('y en minúsculas', deTipo('molecula').filter((e) => !primeros(plano(e.f).toLowerCase()).some((x) => x.id === e.id)).map((e) => e.f), []);
igual('cada sección, primera por su nombre', deTipo('seccion').filter((e) => e.id.startsWith('seccion:') && !primeros(e.t).some((x) => x.id === e.id)).map((e) => e.id), []);

/* ---------- 130 búsquedas con lo que se espera primero ---------- */
const s = (k) => `seccion:${k}`, mo = (k) => `molecula:${k}`, el = (k) => `elemento:${k}`, co = (k) => `concepto:${k}`, cp = (k) => `compuesto:${k}`;
const BUSQUEDAS = [
  // fórmulas, iones, símbolos y números, en distintas escrituras
  ['H2O', mo('h2o')], ['h2o', mo('h2o')], ['H₂O', mo('h2o')], ['H 2 O', mo('h2o')], ['CO2', mo('co2')], ['CO₂', mo('co2')], ['co2', mo('co2')], ['NaCl', mo('nacl')], ['nacl', mo('nacl')], ['NH3', mo('nh3')], ['NH₃', mo('nh3')], ['ch4', mo('ch4')],
  ['Fe2O3', cp('Fe2O3')], ['fe2o3', cp('Fe2O3')], ['Fe₂O₃', cp('Fe2O3')], ['so4', mo('so4')], ['SO4 2-', mo('so4')], ['SO₄²⁻', mo('so4')], ['so4-2', mo('so4')], ['NH4+', mo('nh4')], ['OH-', mo('oh')], ['no3-', mo('no3')], ['CO3 2-', mo('co3')],
  ['Ca(OH)2', mo('caoh2')], ['caoh2', mo('caoh2')], ['H2SO4', mo('h2so4')], ['C6H12O6', mo('glucosa')], ['CO', mo('co')], ['Co', el('Co')], ['Na+', el('Na')], ['Fe3+', el('Fe')], ['Cl-', el('Cl')], ['Au', el('Au')], ['au', el('Au')], ['79', el('Au')], ['26', el('Fe')], ['fe', el('Fe')], ['U', el('U')], ['KMnO4', cp('KMnO4')], ['FeS', cp('FeS')],
  // nombres, con y sin tildes
  ['agua', mo('h2o')], ['nitrógeno', el('N')], ['nitrogeno', el('N')], ['NITRÓGENO', el('N')], ['oro', el('Au')], ['covalente', s('enlace-covalente')], ['enlace covalente', s('enlace-covalente')], ['ionico', s('enlace-ionico')], ['enlace iónico', s('enlace-ionico')], ['geometria molecular', s('fuerzas-geometria')], ['tabla periodica', 'modulo:tabla'],
  ['óxido férrico', cp('Fe2O3')], ['oxido de hierro(III)', cp('Fe2O3')], ['trioxido de dihierro', cp('Fe2O3')], ['permanganato de potasio', cp('KMnO4')], ['cloruro férrico', mo('fecl3')], ['amoniaco', mo('nh3')], ['sulfato', mo('so4')], ['rutherford', s('modelos-rutherford')], ['bohr', s('modelos-bohr')], ['reactivo limitante', s('estequiometria-limitante')], ['mol', co('mol')], ['ph', co('ph')], ['catalizador', co('catalizador')], ['diamante', 'ejemplo:sustancias-alotropos:diamante'], ['fotosintesis', 'ejemplo:reacciones:fotosintesis'],
  ['salmuera', s('entorno-litio')], ['litio', el('Li')], ['cobre', el('Cu')], ['isotopos', co('isotopo')], ['polaridad', s('fuerzas-polaridad')], ['fermentación', s('cotidianas-fermentacion')], ['rendimiento', s('estequiometria-rendimiento')], ['electroscopio', s('cargas-electroscopio')], ['lluvia ácida', 'escena:cotidianas-atmosfera:4'], ['desafios', s('desafios')], ['pararrayos', s('cargas-riesgos')],
  ['OA 13', 'oa:8-13'], ['oa13', 'oa:8-13'], ['oa 20', 'oa:1m-20'], ['tema 4', 'modulo:sustancias'], ['mapa del curriculum', s('inicio-mapa')],
  // con faltas o a medio escribir
  ['balansear', s('reacciones')], ['valancear', s('reacciones')], ['enlase covalente', s('enlace-covalente')], ['covalentte', s('enlace-covalente')], ['ionicoo', s('enlace-ionico')], ['tabla periodca', s('tabla-tabla3d')], ['hidrojeno', el('H')], ['oxijeno', el('O')], ['nitrojeno', el('N')], ['carvono', el('C')], ['fosfro', el('P')], ['magnecio', el('Mg')], ['alumnio', el('Al')], ['mercuiro', el('Hg')], ['rutherfor', s('modelos-rutherford')], ['ruterford', s('modelos-rutherford')], ['tomson', s('modelos-thomson')],
  ['electronegatividd', s('tabla-tabla3d')], ['estequiometia', 'modulo:estequiometria'], ['neutralisacion', co('neutralizacion')], ['fermentasion', s('cotidianas-fermentacion')], ['combustion conpleta', 'escena:cotidianas-combustion:1'], ['bicarvonato', mo('hco3')], ['glucoza', mo('glucosa')], ['amoniako', mo('nh3')], ['metanno', mo('ch4')], ['corto circuito', s('circuitos-casa')], ['isotpos', co('isotopo')], ['polarida', s('fuerzas-polaridad')], ['electroscopo', s('cargas-electroscopio')], ['geometria molecula', s('fuerzas-geometria')],
  // como se dice en la casa, y preguntas
  ['sal de mar', mo('nacl')], ['sal de mesa', mo('nacl')], ['bencina', s('cotidianas-combustion')], ['pila', s('generacion-pila')], ['vinagre', mo('acetico')], ['agua oxigenada', 'ejemplo:nomenclatura-casa:H2O2'], ['panel solar', s('generacion-panel')], ['cuenta de la luz', s('circuitos-casa')], ['por qué flota el hielo', s('fuerzas-puentes')], ['¿por que se oxida el hierro?', s('cotidianas-oxidacion')], ['de qué está hecho el aire', s('entorno-aire')], ['mar de electrones', 'ejemplo:enlace-formacion:Metal'], ['budin de pasas', s('modelos-thomson')], ['fuegos artificiales', 'escena:experimentos-llama:5'], ['calentamiento global', s('cotidianas-atmosfera')], ['tungsteno', el('W')], ['cal viva', 'ejemplo:nomenclatura-casa:CaO'],
  // ajustes
  ['tecla de la casa', 'Tecla del botón Inicio'], ['cuadros por segundo', 'Cuadros por segundo'], ['borrar datos', 'Datos guardados en este computador'], ['wasd', 'Teclas para moverse y barra rápida'], ['notacion', 'Notación de los cálculos'], ['regla de lectura', 'Cómo quiero leer'], ['simulador de daltonismo', 'Colores de los átomos'], ['licencia', 'Versión y aviso de uso'],
  ['modo noche', 'Colores: Noche'], ['modo oscuro', 'Colores: Noche'], ['letra grande', 'Letra grande'], ['sin sonido', 'Apagar el sonido'], ['modo docente', 'Modo docente'], ['ajustes', 'Ajustes'], ['glosario', 'Glosario'], ['pantalla completa', 'Pantalla completa'], ['calma', 'Necesito calma'],
];
const es = (e, x) => e && (e.id === x || e.t === x);
let primero = 0;
for (const [q, x] of BUSQUEDAS) {
  const l = primeros(q);
  if (es(l[0], x)) primero++; else console.log(`     (no salió primero) ${q}: ${l.map((e) => `${e.id} «${e.t}»`).join(' | ') || 'nada'}`);
  ok(`«${q}» entre los tres primeros`, l.some((e) => es(e, x)), `se esperaba ${x}`);
}
ok(`${BUSQUEDAS.length} búsquedas: al menos 95 % en primer lugar`, primero / BUSQUEDAS.length >= 0.95, `${primero} de ${BUSQUEDAS.length}`);

/* ---------- orden, sin resultados y lo parecido ---------- */
const orden = primeros('metal', 40).map((e) => e.id);
ok('el título exacto va antes que las menciones', orden.indexOf(co('metal')) === 0);
ok('no todo lo de arriba se llama igual', new Set(primeros('agua', 8).map((e) => e.t)).size >= 4, primeros('agua', 8).map((e) => e.t).join(' | '));
igual('sin resultados', ['xyzw', 'qqqqq', '999', '???', ''].map((q) => I.buscarTodo(q).total), [0, 0, 0, 0, 0]);
{ const r = I.buscarTodo('enlace de los dinosaurios'); ok('si una palabra no existe, ofrece lo más parecido y lo dice', r.cerca && r.l.length > 0 && /parecido/.test(cuantos(r)), cuantos(r)); }
igual('lo que se anuncia', [cuantos({ l: [], total: 0 }), cuantos({ l: [1], total: 1 }), cuantos({ l: [1, 2], total: 2 }), cuantos({ l: Array(24), total: 90 })], ['Sin resultados', '1 resultado', '2 resultados', 'Más de 24 resultados']);
ok('se puede dejar fuera lo que no corresponde', I.buscarTodo('sonido', { filtro: (e) => e.t !== 'Apagar el sonido' }).l.every((x) => x.e.t !== 'Apagar el sonido'));

/* ---------- el buscador del menú ---------- */
const menu = (q) => [...I.seccionesDe(q)];
ok('por nombre', menu('covalente')[0] === 'enlace/covalente' && menu('bohr')[0] === 'modelos/bohr');
ok('por otro nombre y con faltas', menu('budin de pasas')[0] === 'modelos/thomson' && menu('balansear')[0] === 'reacciones/');
ok('por OA, los mismos de la pantalla de inicio', ['generacion/pila', 'generacion/panel', 'generacion/generador', 'generacion/matriz'].every((k) => menu('oa 9').includes(k)));
igual('nada, si no hay', menu('xyzw'), []);

/* ---------- teclado ---------- */
igual('flechas', [mover(0, 5, 'ArrowDown'), mover(4, 5, 'ArrowDown'), mover(0, 5, 'ArrowUp'), mover(1, 9, 'PageDown'), mover(8, 9, 'PageDown'), mover(3, 9, 'PageUp'), mover(2, 5, 'x'), mover(0, 0, 'ArrowDown')], [1, 0, 4, 6, 8, 0, 2, -1]);
const K = (o) => ({ key: 'k', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...o });
igual('Ctrl + K en Windows y ⌘K en Mac', [esBuscar(K({ ctrlKey: true }), false), esBuscar(K({ metaKey: true }), false), esBuscar(K({ ctrlKey: true }), true), esBuscar(K({ metaKey: true }), true), esBuscar(K({ ctrlKey: true, shiftKey: true }), false), esBuscar(K({}), false), esBuscar(K({ key: 'K', ctrlKey: true }), false)], [true, false, false, true, false, false, true]);
igual('cómo se escribe', [rotulo('buscar', false), rotulo('buscar', true)], ['Ctrl+K', '⌘K']);
// WCAG 2.1.4: «/» es de un solo carácter y obedece a Ajustes; Ctrl + K no es de una letra y nunca se apaga
const barra = { key: '/', code: 'Slash', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false };
igual('la tecla «/» con los atajos de una letra activados y apagados', [filtrarTecla(barra, 'si', false), filtrarTecla(barra, 'no', false)], ['pasa', 'calla']);
ok('con «Solo con Alt», sola no y con Alt sí', filtrarTecla(barra, 'alt', false) === 'calla' && filtrarTecla({ ...barra, altKey: true }, 'alt', false).key === '/');
igual('Ctrl + K pasa siempre', ['si', 'no', 'alt'].map((m) => filtrarTecla(K({ ctrlKey: true, code: 'KeyK' }), m, false)), ['pasa', 'pasa', 'pasa']);

/* ---------- recientes ---------- */
{ let l = []; for (const id of ['a', 'b', 'c', 'a', 'd', 'e', 'f']) l = recordar(l, { id }); igual('las últimas cinco, sin repetir', l.map((x) => x.id), ['f', 'e', 'd', 'a', 'c']); }
ok('lo que se busca no se guarda', !/almacen.*escribir|localStorage|sessionStorage|fetch\(/.test(fs.readFileSync(path.join(raiz, 'src/buscador.js'), 'utf8') + fs.readFileSync(path.join(raiz, 'src/buscador_calc.js'), 'utf8')));

/* ---------- velocidad ---------- */
{ const palabra = 'balanceo de ecuaciones quimicas'; let peor = 0; for (let v = 0; v < 3; v++) for (let i = 1; i <= palabra.length; i++) { const b = v ? B : crearBuscador(E); t = performance.now(); b.buscar(palabra.slice(0, i)); if (v) peor = Math.max(peor, performance.now() - t); } ok('cada letra se responde al tiro', peor < 40, `${peor.toFixed(1)} ms`); }

const ver = process.argv.find((a) => a.startsWith('--ver='));
if (ver) console.log(I.buscarTodo(ver.slice(6), { max: 12 }).l.map(({ e, nota }) => `${nota.toFixed(2)}  ${I.TIPO[e.tipo]}  ${e.t} ${e.f || ''}  · ${e.d}`).join('\n'));
console.log(mal ? `\n${mal} de ${n} comprobaciones con problemas (primero: ${primero} de ${BUSQUEDAS.length})` : `Buscador global: ${n} comprobaciones bien · ${primero} de ${BUSQUEDAS.length} búsquedas en primer lugar · índice ${armar.toFixed(0)} ms`);
process.exit(mal ? 1 : 0);
