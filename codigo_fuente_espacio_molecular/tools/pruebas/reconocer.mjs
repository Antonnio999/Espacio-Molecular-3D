// Laboratorio libre (1.6.0): el nombre de lo armado sale de su fórmula y de sus enlaces reales. Un isómero, una molécula a medio armar o una
// combinación libre nunca llevan el nombre de otra sustancia.
import { quimica, mundoNuevo, THREE } from './sin-navegador.mjs';
import { reconocer, huella, formulaSimple } from '../../src/reconocer_calc.js';
const { MOLECULAS } = quimica;
let ok = 0, mal = 0;
const comprobar = (v, t) => { if (v) ok++; else { mal++; console.log('MAL ' + t); } };

/* 1. todo el catálogo se reconoce a sí mismo, armado de verdad en el laboratorio y con los átomos en cualquier orden */
let s = 7; const azar = () => (s = (s * 48271) % 2147483647) / 2147483647;
for (const m of MOLECULAS) {
  const w = mundoNuevo(), A = w.agregarMolecula(m.k, new THREE.Vector3()), c = w.compDe((A || w.atomos)[0]);
  if (w.comps.length !== 1) { comprobar(false, `${m.k}: queda en ${w.comps.length} piezas`); continue; }
  comprobar(c.rec && c.rec.mol && c.rec.mol.k === m.k && c.nombre === m.n, `${m.k}: se reconoce (${c.rec && c.rec.estado} ${c.nombre})`);
  const o = c.atomos.map((_, i) => i).sort(() => azar() - 0.5), idx = new Map(c.atomos.map((a, i) => [a, o[i]])), sim = []; c.atomos.forEach((a, i) => { sim[o[i]] = a.s; });
  const r = reconocer({ simbolos: sim, enlaces: c.enlaces.map((e) => (azar() < 0.5 ? [idx.get(e.a), idx.get(e.b), e.o, e.t] : [idx.get(e.b), idx.get(e.a), e.o, e.t])), carga: c.carga, libres: c.atomos.reduce((q, a) => q + w.electrones(a).libres, 0) });
  comprobar(r.mol && r.mol.k === m.k, `${m.k}: igual con los átomos en otro orden (${r.estado})`);
}

/* 2. armadas a mano, átomo por átomo */
const armar = (simbolos, enlaces) => { const w = mundoNuevo(), A = simbolos.map((e, i) => w.agregarAtomo(e, new THREE.Vector3(i * 1.6, (i % 3) * 0.7, (i % 2) * 0.5))); for (const [i, j, o = 1] of enlaces) for (let k = 0; k < o; k++) w.enlazar(A[i], A[j], { guardar: false, colocar: false }); return { w, c: w.compDe(A[0]) }; };
for (const [nombre, sim, en] of [
  ['Agua', ['O', 'H', 'H'], [[0, 1], [0, 2]]], ['Dióxido de carbono', ['O', 'C', 'O'], [[0, 1, 2], [1, 2, 2]]], ['Amoníaco', ['N', 'H', 'H', 'H'], [[0, 1], [0, 2], [0, 3]]],
  ['Metano', ['C', 'H', 'H', 'H', 'H'], [[0, 1], [0, 2], [0, 3], [0, 4]]], ['Oxígeno', ['O', 'O'], [[0, 1, 2]]], ['Nitrógeno', ['N', 'N'], [[0, 1, 3]]], ['Cloruro de hidrógeno', ['H', 'Cl'], [[0, 1]]],
  ['Etanol', ['C', 'C', 'O', 'H', 'H', 'H', 'H', 'H', 'H'], [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [1, 6], [1, 7], [2, 8]]], ['Cloruro de sodio', ['Na', 'Cl'], [[0, 1]]], ['Diclorometano', ['C', 'H', 'H', 'Cl', 'Cl'], [[0, 1], [0, 2], [0, 3], [0, 4]]],
]) { const { c } = armar(sim, en); comprobar(c.nombre === nombre, `armado a mano: ${nombre} (salió ${c.nombre}, ${c.rec.estado})`); }

/* 3. nunca un nombre falso */
const eter = armar(['C', 'O', 'C', 'H', 'H', 'H', 'H', 'H', 'H'], [[0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [2, 6], [2, 7], [2, 8]]).c;
comprobar(eter.nombre === null && eter.rec.estado === 'isomero' && eter.rec.parecida.k === 'etanol', `dimetil éter no es etanol (${eter.nombre}, ${eter.rec.estado})`);
const medio = armar(['O', 'C', 'O'], [[0, 1], [1, 2]]).c;
comprobar(medio.nombre === null && medio.rec.estado === 'incompleta' && medio.rec.parecida.k === 'co2', `O–C–O con enlaces simples todavía no es CO₂ (${medio.nombre}, ${medio.rec.estado})`);
const o2 = armar(['O', 'O'], [[0, 1, 1]]).c; comprobar(o2.nombre === null && o2.rec.estado === 'incompleta', `O–O con un enlace todavía no es O₂ (${o2.nombre})`);
const c2 = armar(['C', 'H', 'H'], [[0, 1], [0, 2]]).c; comprobar(c2.nombre === null && c2.rec.estado === 'armando', `CH₂ sigue armándose (${c2.nombre}, ${c2.rec.estado})`);
const libre = armar(['C', 'C', 'Cl', 'F', 'H', 'H', 'H', 'H'], [[0, 1], [0, 2], [1, 3], [0, 4], [0, 5], [1, 6], [1, 7]]).c;
comprobar(libre.nombre === null && libre.rec.estado === 'propia' && libre.formula === 'C2H4ClF', `una combinación libre lleva su fórmula y nada más (${libre.nombre}, ${libre.rec.estado}, ${libre.formula})`);
const isoButano = armar(['C', 'C', 'C', 'C', ...Array(10).fill('H')], [[0, 1], [0, 2], [0, 3], [0, 4], ...[1, 2, 3].flatMap((k, i) => [0, 1, 2].map((q) => [k, 5 + i * 3 + q]))]).c;
comprobar(isoButano.nombre === null && isoButano.rec.estado === 'isomero', `el isobutano no se llama butano (${isoButano.nombre})`);
comprobar(armar(['C'], []).c.rec.estado === 'atomo' && armar(['C'], []).c.nombre === 'Carbono', 'un átomo suelto lleva su nombre');

/* 4. piezas del cálculo */
comprobar(formulaSimple({ Na: 32, Cl: 32 }) === 'NaCl' && formulaSimple({ H: 2, O: 1 }) === null, 'la proporción de una red');
comprobar(huella(['C', 'O', 'O'], [[0, 1, 2], [0, 2, 1]], true) !== huella(['C', 'O', 'O'], [[0, 1, 2], [0, 2, 2]], true), 'la huella justa distingue un enlace doble de uno simple');
const red = reconocer({ simbolos: Array.from({ length: 64 }, (_, i) => (i % 2 ? 'Cl' : 'Na')), enlaces: Array.from({ length: 63 }, (_, i) => [i, i + 1, 1, 'ion']) });
comprobar(red.estado === 'red' && red.nombre === 'Cloruro de sodio' && red.simple === 'NaCl', `una red de sal es cloruro de sodio (${red.estado}, ${red.nombre}, ${red.simple})`);
const t0 = performance.now(); for (let i = 0; i < 200; i++) reconocer({ simbolos: eter.atomos.map((a) => a.s), enlaces: eter.enlaces.map((e) => [eter.atomos.indexOf(e.a), eter.atomos.indexOf(e.b), e.o, e.t]) });
comprobar(performance.now() - t0 < 400, 'reconocer no pesa');
console.log(`reconocer: ${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
