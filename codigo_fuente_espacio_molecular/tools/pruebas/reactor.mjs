// Las cuentas de D4 «Fábrica de agua y amoníaco» (src/modos/escenas/reactor_calc.js) y el reparto de sus moléculas en la lupa.
// Uso: node --no-warnings tools/pruebas/reactor.mjs
import { THREE } from './sin-navegador.mjs';
import fs from 'node:fs';
import { FABRICA, VECES_MAX, fabricar, medir, gramosDe, dice, ecuacionDe, repartir, lugaresDe } from '../../src/modos/escenas/reactor_calc.js';
import { limitanteEnteros, leerFormula, balance, txEcuacion } from '../../src/modos/escenas/estequio_calc.js';
import { ECS } from '../../src/modos/escenas/estequio_datos.js';
import { lupa } from '../../src/modos/escenas/kit_lupa.js';
import { plano, ERRORES } from '../../src/modos/escenas/reactor.js';
import { fallasDeErrores, consecuencia } from '../../src/modos/escenas/kit_errores.js';
import { taller } from '../../src/modos/escenas/taller.js';
import { especie } from '../../src/modos/escenas/reac_datos.js';
import { radioDe } from '../../src/modos/escenas/reac_comun.js';

let n = 0, mal = 0; const ok = (que, v, extra = '') => { n++; if (!v) { mal++; if (mal < 40) console.log(`✗ ${que}${extra === '' ? '' : ` → ${extra}`}`); } };
let s = 11; const azar = (k) => { s = (s * 48271) % 2147483647; return s % k; };
const atomos = (id, hay) => { const c = {}; hay.forEach((m, i) => { for (const [e, q] of Object.entries(leerFormula(FABRICA[id].f[i]))) c[e] = (c[e] || 0) + q * m; }); return JSON.stringify(Object.entries(c).sort()); };
const IDS = Object.keys(FABRICA);

/* ---------- las dos ecuaciones son las de siempre ---------- */
for (const id of IDS) { const { f, c } = FABRICA[id], ec = { r: [[f[0], c[0]], [f[1], c[1]]], p: [[f[2], c[2]]] }; ok(`${id}: está balanceada`, balance(ec).ok !== false && atomos(id, [c[0], c[1], 0]) === atomos(id, [0, 0, c[2]])); ok(`${id}: es la misma de la 1.6.0`, [...ECS[id].r, ...ECS[id].p].every(([q, m]) => [...ec.r, ...ec.p].some((x) => x[0] === q && x[1] === m)), txEcuacion(ECS[id])); }
ok('se escriben bien', ecuacionDe('amoniaco') === 'N₂ + 3 H₂ → 2 NH₃' && ecuacionDe('agua') === '2 H₂ + O₂ → 2 H₂O');

/* ---------- 200 cantidades al azar, hacia adelante y hacia atrás: no se pierde un átomo ni un gramo ---------- */
for (let i = 0; i < 200; i++) {
  const id = IDS[i % 2], a = azar(19), b = azar(19), t = `${id} ${a} + ${b}`, e = fabricar(id, a, b), { c } = FABRICA[id], g0 = gramosDe(id, [a, b, 0]);
  for (let x = -0.5; x <= e.tope + 1; x += 0.25) for (const y of [x, e.max - x]) { const q = fabricar(id, a, b, y); ok(`${t}, x = ${y}: los mismos átomos`, atomos(id, q.hay) === atomos(id, [a, b, 0]), q.hay); ok(`${t}, x = ${y}: la misma masa`, Math.abs(gramosDe(id, q.hay) - g0) < 1e-9); ok(`${t}, x = ${y}: nada queda en negativo y no pasa de lo que alcanza`, q.hay.every((m) => m >= 0) && q.van >= 0 && q.van <= e.max && q.hechas <= e.max); }
  ok(`${t}: al final no alcanza para otra`, e.sobra[0] < c[0] || e.sobra[1] < c[1]); ok(`${t}: fin solo si hubo algo que hacer`, e.fin === e.max > 0);
  const f = FABRICA[id].f, L = limitanteEnteros({ r: [[f[0], c[0]], [f[1], c[1]]], p: [[f[2], c[2]]] }, { [f[0]]: a, [f[1]]: b }); ok(`${t}: igual que limitanteEnteros()`, JSON.stringify(L).includes(String(e.max)), JSON.stringify(L));
}
// lo que se puede elegir en la escena: uno llega justo a cero y los gramos enteros también suman
for (const id of IDS) for (let p = 1; p <= VECES_MAX; p++) for (let q = 1; q <= VECES_MAX; q++) {
  const { c } = FABRICA[id], a = p * c[0], b = q * c[1], e = fabricar(id, a, b), t = `${id} ${a} + ${b}`;
  ok(`${t}: el que limita llega justo a cero`, e.limita === null ? e.sobra.join() === '0,0' : e.sobra[e.limita] === 0 && e.sobra[1 - e.limita] > 0, e.sobra);
  for (let x = 0; x <= e.max; x++) { const h = fabricar(id, a, b, x).hay, g = (l) => l.reduce((r, m, i) => r + medir(id, i, m, 'gramos'), 0); ok(`${t}, x = ${x}: los gramos en pantalla suman lo mismo`, Math.abs(g(h) - g([a, b, 0])) <= 1, `${g(h)} ≠ ${g([a, b, 0])}`); }
}
ok('28 g de N₂ y 6 g de H₂ dan 34 g de NH₃', medir('amoniaco', 0, 1, 'gramos') === 28 && medir('amoniaco', 1, 3, 'gramos') === 6 && medir('amoniaco', 2, 2, 'gramos') === 34);
ok('N2 del plan: con 5 N₂ y 9 H₂ sobran 2 N₂', (() => { const e = fabricar('amoniaco', 5, 9); return e.max === 3 && e.tope === 5 && e.limita === 1 && e.sobra.join() === '2,0' && dice('amoniaco', e.final) === '2 N₂ y 6 NH₃'; })());
ok('3 + 1 no da 4: salen 2', fabricar('amoniaco', 1, 3).final.join() === '0,0,2'); ok('a medias todavía no cuenta', fabricar('amoniaco', 1, 3, 0.6).hay.join() === '1,3,0');

/* ---------- la lupa: cada una en su lugar, en todo el recorrido ---------- */
for (const id of IDS) for (let p = 1; p <= VECES_MAX; p++) for (let q = 1; q <= VECES_MAX; q++) {
  const { c, k } = FABRICA[id], a = p * c[0], b = q * c[1], e = fabricar(id, a, b), t = `${id} ${a} + ${b}`, { lugares } = lugaresDe(a + b), R = repartir(id, a, b, lugares);
  ok(`${t}: un lugar por molécula`, lugares.length === a + b && new Set(R.entran.map((x) => x.lugar)).size === a + b && R.entran.filter((x) => x.i === 0).length === a);
  for (let u = 0; u < e.max; u++) ok(`${t}: la receta ${u + 1} lleva lo suyo`, [0, 1].every((i) => R.entran.filter((x) => x.turno === u && x.i === i).length === c[i]) && R.salen.filter((x) => x.turno === u).length === c[2]);
  ok(`${t}: lo que no reacciona es lo que sobra`, [0, 1].every((i) => R.entran.filter((x) => x.turno === null && x.i === i).length === e.sobra[i]));
  const P = plano(id, a, b, 3);
  for (let u = 0; u <= e.max; u++) { // al terminar cada receta, lo que hay a la vista no se encima ni pisa el aro
    const at = [...P.grupos[0].at.filter((x) => x.turno === null || x.turno >= u), ...P.grupos[1].at.filter((x) => x.turno !== null && x.turno < u)]; let peor = 9, orilla = 0;
    at.forEach((x, i) => { orilla = Math.max(orilla, Math.hypot(x.x, x.y) + radioDe(x.s) * P.esc); at.slice(i + 1).forEach((o) => { if (x.cx !== o.cx || x.cy !== o.cy) peor = Math.min(peor, Math.hypot(x.x - o.x, x.y - o.y) - (radioDe(x.s) + radioDe(o.s)) * P.esc); }); });
    ok(`${t}, receta ${u}: nada encimado`, peor > -0.02 && orilla < 3 * 0.985, `${peor.toFixed(3)} · ${orilla.toFixed(2)}`); ok(`${t}, receta ${u}: están todos los átomos`, at.length === P.grupos[0].at.length);
  }
  const G = new THREE.Group(), tl = taller(G), L = lupa(tl, { r: 3 }), sobran = k.slice(0, 2).map((x, i) => [x, e.sobra[i], 'sobra']).filter((x) => x[1]); L.receta({ antes: [[k[0], a], [k[1], b]], despues: [[k[2], e.final[2]], ...k.slice(0, 2).map((x, i) => [x, e.sobra[i]]).filter((x) => x[1])], marcas: { despues: sobran }, velo: sobran.length > 0, plan: P });
  const total = a * especie(k[0]).at.length + b * especie(k[1]).at.length;
  for (const x of [0, 0.3, 0.5, 0.77, 1, 0.5, 0]) { L.poner(x); let bolas = 0; L.g.traverse((o) => { if (o.isInstancedMesh && o.userData.conSimbolo) bolas += o.count; }); ok(`${t}, avance ${x}: están todos los átomos`, bolas === total, `${bolas} de ${total}`); }
  tl.salir();
}

/* ---------- los errores dejan el reactor en el caso que explican ---------- */
ok('D4 declara 2 errores completos', Object.keys(ERRORES).length === 2 && !fallasDeErrores(ERRORES).length, fallasDeErrores(ERRORES).join());
{ let m = { id: 'agua', a: 2, b: 1 }; const esc = { errores: ERRORES, montar: (x) => { m = x; }, foto: () => ({ ...m }) };
  consecuencia(esc, 'mitad-y-mitad'); const e = fabricar(m.id, m.a, m.b); ok('mitad y mitad: lo mismo de cada uno, y sobra', m.a === m.b && e.sobra[0] > 0, JSON.stringify(m));
  consecuencia(esc, 'se-suman'); const q = fabricar(m.id, m.a, m.b); ok('se suman: entran 4 y salen 2', m.a + m.b === 4 && q.final.join() === '0,0,2', JSON.stringify(m)); }
ok('las cuentas no usan la página', !/document\.|from 'three'/.test(fs.readFileSync(new URL('../../src/modos/escenas/reactor_calc.js', import.meta.url), 'utf8')));
console.log(mal ? `${mal} fallas de ${n}` : `Todo bien: ${n} comprobaciones`); process.exit(mal ? 1 : 0);
