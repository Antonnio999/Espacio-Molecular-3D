// Fase 10B · pruebas puras: sesión en memoria, Arma la tabla (textos, niveles, casillas y capas), viraje de la fenolftaleína y moléculas.
import assert from 'node:assert/strict';
import { crearSesion } from '../../src/sesion.js';
import { textoCapas, textoCarta, alcance, posicion, familia, capasDe, pistaTexto, claveCasilla } from '../../src/armar_tabla_textos.js';
import { colorVaso, opacidadAgua, INCOLORO } from '../../src/indicador_calc.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const s = crearSesion();
ok(s.leer('tabla') === null && s.leer('tabla', 3) === 3, 'vacío devuelve defecto');
const v = { puestos: [1, 2] }; s.guardar('tabla', v); v.puestos.push(9);
ok(s.leer('tabla').puestos.length === 2, 'guarda copia, no referencia');
const l = s.leer('tabla'); l.puestos.push(7);
ok(s.leer('tabla').puestos.length === 2, 'leer devuelve copia');
s.guardar('metales', { prueba: 'elec' }); s.borrar('tabla');
ok(s.leer('tabla') === null && s.leer('metales').prueba === 'elec', 'borrar(clave) solo borra esa');
s.borrarTodo(); ok(s.claves().length === 0, 'borrarTodo limpia');
ok(textoCapas([2, 8, 1]) === 'Capa 1: 2, Capa 2: 8, Capa 3: 1', 'capas sin punto medio');
ok(!/·/.test(textoCapas([2, 8, 8, 2])), 'nunca usa ·');
ok(textoCarta(3, 10, 11).avance === 'Elemento 3 de 10' && textoCarta(1, 10, 1).dato === '1 electrón (Z = 1)', 'carta');
const d = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
ok(d(colorVaso(0), INCOLORO) < 1e-9, 'antes de reaccionar: incoloro');
ok(d(colorVaso(0.05), INCOLORO) < 1e-9, 'apenas toca el agua: sigue incoloro');
ok(colorVaso(1)[0] > colorVaso(1)[1] * 2, 'al terminar: rosado');
ok(colorVaso(0.4)[1] < INCOLORO[1] && colorVaso(0.4)[1] > colorVaso(1)[1], 'viraje gradual');
ok(opacidadAgua(0) < opacidadAgua(1), 'opacidad sube con la base');
// moléculas nuevas (el mapa de Chile tiene su propia prueba: fase10b-mapa.mjs)
const { revisarMolecula } = await import('../../src/molecula_calc.js');
const c = 1.09 / Math.sqrt(3);
const ch4 = { atomos: [{ e: 'C', p: [0, 0, 0] }, { e: 'H', p: [c, c, c] }, { e: 'H', p: [-c, -c, c] }, { e: 'H', p: [-c, c, -c] }, { e: 'H', p: [c, -c, -c] }], enlaces: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] };
ok(revisarMolecula(ch4, { C: 1, H: 4 }).length === 0, 'metano correcto');
ok(revisarMolecula(ch4, { C: 1, H: 3 }).length > 0, 'fórmula equivocada se detecta');
const malo = JSON.parse(JSON.stringify(ch4)); malo.atomos[1].p = [2, 2, 2];
ok(revisarMolecula(malo, { C: 1, H: 4 }).some((e) => e.includes('mide')), 'enlace largo se detecta');
// N-H y O-H: antes la clave salía 'H-N' y 'H-O', no estaba en LARGO y el error pasaba en silencio.
const nh = (dd) => { const k = Math.sin(1.86), y = Math.cos(1.86); return [0, 1, 2].map((i) => [dd * k * Math.cos(i * 2.0944), dd * y, dd * k * Math.sin(i * 2.0944)]); };
const nh3 = (largo) => ({ atomos: [{ e: 'N', p: [0, 0, 0] }, ...nh(1.01).map((p, i) => ({ e: 'H', p: i === 0 ? p.map((v) => v * largo / 1.01) : p }))], enlaces: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] });
ok(revisarMolecula(nh3(1.01), { N: 1, H: 3 }).length === 0, 'amoníaco correcto pasa');
ok(revisarMolecula(nh3(1.30), { N: 1, H: 3 }).some((e) => e.includes('N-H') && e.includes('mide')), 'enlace N-H mal medido se detecta');
const ang = 104.5 * Math.PI / 360;
const h2o = (largo) => ({ atomos: [{ e: 'O', p: [0, 0, 0] }, { e: 'H', p: [0.96 * Math.sin(ang), 0.96 * Math.cos(ang), 0] }, { e: 'H', p: [-largo * Math.sin(ang), largo * Math.cos(ang), 0] }], enlaces: [[0, 1, 1], [0, 2, 1]] });
ok(revisarMolecula(h2o(0.96), { O: 1, H: 2 }).length === 0, 'agua correcta pasa');
ok(revisarMolecula(h2o(1.25), { O: 1, H: 2 }).some((e) => e.includes('O-H') && e.includes('mide')), 'enlace O-H mal medido se detecta');
// D12 · niveles, casillas, familias y capas
ok(alcance('base').length === 20 && alcance('ampliado').length === 36 && alcance('completa').length === 118 && alcance('otro').length === 20, 'niveles Base, Ampliado y Tabla completa');
const celdas = new Set(alcance('completa').map((z) => { const p = posicion(z); return p.fila ? `${p.fila}-${p.columna}` : `${p.periodo}-${p.grupo}`; }));
ok(celdas.size === 118, 'cada uno de los 118 elementos tiene su propia casilla');
const ps = (z) => { const p = posicion(z); return p.fila ? `${p.fila}-${p.columna}` : `${p.periodo}-${p.grupo}`; };
ok(ps(1) === '1-1' && ps(2) === '1-18' && ps(5) === '2-13' && ps(21) === '4-3' && ps(36) === '4-18' && ps(57) === 'lantanidos-1' && ps(71) === 'lantanidos-15' && ps(72) === '6-4' && ps(103) === 'actinidos-15' && ps(118) === '7-18', 'casillas de referencia');
ok(posicion(0) === null && posicion(119) === null && posicion(2.5) === null, 'Z fuera de rango');
ok(familia(1) === 'no_metal' && familia(3) === 'alcalino' && familia(12) === 'alcalinoterreo' && familia(14) === 'metaloide' && familia(13) === 'otro_metal' && familia(26) === 'transicion' && familia(17) === 'halogeno' && familia(18) === 'gas_noble' && familia(58) === 'lantanido' && familia(92) === 'actinido', 'familias');
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
ok(igual(capasDe(11), [2, 8, 1]) && igual(capasDe(20), [2, 8, 8, 2]) && igual(capasDe(26), [2, 8, 14, 2]) && igual(capasDe(24), [2, 8, 13, 1]) && igual(capasDe(29), [2, 8, 18, 1]) && igual(capasDe(36), [2, 8, 18, 8]) && capasDe(37) === null, 'capas hasta Z = 36 con Cr y Cu');
// el catálogo real: paracetamol (anillo aromático como orden 1,5) y las 4 moléculas del centro de C, H, O y N
const { MOLECULAS } = await import('../../src/data/moleculas.js');
const formulaDe = (f) => { const c = {}; const g = f.replace(/\(([^)]*)\)(\d*)/g, (_, d, n) => d.repeat(+n || 1)); for (const m of g.matchAll(/([A-Z][a-z]?)(\d*)/g)) c[m[1]] = (c[m[1]] || 0) + (m[2] ? +m[2] : 1); return c; };
for (const k of ['paracetamol', 'ch4', 'nh3', 'etanol', 'urea']) {
  const m = MOLECULAS.find((x) => x.k === k);
  ok(!!m, `catálogo: existe ${k}`);
  if (!m) continue;
  const atomos = m.at.map(([e, x, y, z]) => ({ e, p: [x, y, z] }));
  const enlaces = m.b.map(([i, j, o]) => { const a = atomos[i], b = atomos[j], d = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]); return [i, j, a.e === 'C' && b.e === 'C' && Math.abs(d - 1.39) < 0.05 ? 1.5 : o]; });
  const err = revisarMolecula({ atomos, enlaces }, formulaDe(m.f));
  ok(err.length === 0, `catálogo: ${k} (${m.f}) sin errores de fórmula, valencia ni largos: ${err.join('; ')}`);
}
// pistas en dos toques y casilla de cada Z
ok(pistaTexto(11, 1) === 'Z = 11: 1 electrón de valencia' && pistaTexto(11, 2) === 'Capa 1: 2, Capa 2: 8, Capa 3: 1', 'pista del sodio: valencia y luego capas');
ok(pistaTexto(50, 2) === 'Período 5, grupo 14' && !/Capa/.test(pistaTexto(50, 1) + pistaTexto(50, 2)), 'pista del Z = 50: período 5, grupo 14, sin capas');
ok(/columna 2/.test(pistaTexto(58, 2)) && claveCasilla(58) === 'L2' && claveCasilla(90) === 'A2' && claveCasilla(50) === '5-14' && claveCasilla(0) === null, 'cerio: fila de lantánidos, columna 2');
ok(pistaTexto(24, 2) === 'Capa 1: 2, Capa 2: 8, Capa 3: 13, Capa 4: 1' && pistaTexto(2, 1) === 'Z = 2: 2 electrones de valencia', 'pista del cromo y del helio');
ok(new Set(alcance('completa').map(claveCasilla)).size === 118, '118 casillas distintas');
// Datos reales del mapa (src/data/mapa_chile_datos.js, generados desde la capa de la BCN; Anexo E)
let mapa = null;
try { mapa = (await import('../../src/data/mapa_chile_datos.js')).default; } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
if (mapa) {
  const { revisarMapa, revisarCapitales, ubicar } = await import('../../src/mapa_chile_calc.js');
  ok(revisarMapa(mapa).length === 0, 'mapa real: ' + revisarMapa(mapa).join('; '));
  ok(revisarCapitales(mapa).length === 0, 'mapa real, capitales: ' + revisarCapitales(mapa).join('; '));
  ok(/BCN/.test(mapa.fuente), 'mapa real con la fuente de la BCN');
  ok(ubicar(mapa, -70.65, -33.45) === 13 && ubicar(mapa, -70.31, -18.48) === 15 && ubicar(mapa, -70.92, -53.16) === 12, 'Santiago, Arica y Punta Arenas caen en su región');
} else console.log('fase10b: falta src/data/mapa_chile_datos.js (Anexo E), se omiten 4 comprobaciones del mapa real');
console.log(`fase10b: ${n} comprobaciones OK`);
