// El quemador de la cocina (1.7.0): entre 40 % y 130 % de aire no se pierde ni aparece ningún átomo, con aire suficiente no hay CO ni hollín, y con
// poco aire la escena nunca dice «sin CO».
//   node --no-warnings tools/pruebas/quemador.mjs
import * as Q from '../../src/modos/escenas/quemador_calc.js';
import { especie, atomosDe } from '../../src/modos/escenas/reac_datos.js';

let mal = 0, n = 0;
const ok = (que, v, extra = '') => { n++; if (!v) { mal++; console.log(`MAL  ${que}${extra !== '' ? `  → ${extra}` : ''}`); } };
const cerca = (a, b, t = 1e-9) => Math.abs(a - b) < t;
const cuenta = (l) => { const r = {}; for (const [k, m] of l) for (const [s] of especie(k).at) r[s] = (r[s] || 0) + m; return JSON.stringify(Object.entries(r).sort()); };
const deTexto = (t) => t.split(' + ').map((x) => { const m = /^(\d+) (.+)$/.exec(x); return [{ 'CH₄': 'ch4', 'O₂': 'o2', 'CO₂': 'co2', CO: 'co', C: 'C', 'H₂O': 'h2o' }[m ? m[2] : x], m ? +m[1] : 1]; });

/* ---------- conservación, en 181 valores de aire (y en los de la perilla) ---------- */
let antes = null;
for (let i = 0; i <= 180; i++) {
  const a = 40 + i / 2, r = Q.repartir(1, a / 50, false), e = Q.estado(a), d = e.particulas, que = `${a} %`;
  ok(`${que}: carbono`, cerca(r.co2 + r.co + r.C + r.ch4, 1)); ok(`${que}: hidrógeno`, cerca(2 * r.h2o + 4 * r.ch4, 4)); ok(`${que}: oxígeno`, cerca(2 * r.co2 + r.co + r.h2o + 2 * r.o2, a / 25));
  ok(`${que}: nada negativo`, Object.values(r).every((x) => x >= 0), JSON.stringify(r));
  ok(`${que}: la lupa conserva los átomos`, cuenta(d.antes) === cuenta(d.despues), `${cuenta(d.antes)} / ${cuenta(d.despues)}`);
  ok(`${que}: moléculas enteras y hasta 30`, [...d.antes, ...d.despues].every(([, m]) => Number.isInteger(m) && m > 0) && Math.max(...[d.antes, d.despues].map((l) => l.reduce((s, [, m]) => s + m, 0))) <= 30);
  const [izq, der] = e.simbolos.ecuacion.split(' → ').map(deTexto);
  ok(`${que}: la ecuación está balanceada`, cuenta(izq) === cuenta(der), e.simbolos.ecuacion);
  ok(`${que}: con los coeficientes más chicos`, [2, 3, 5].every((p) => [...izq, ...der].some(([, m]) => m % p)), e.simbolos.ecuacion);
  if (a >= 100) ok(`${que}: sin CO ni hollín`, r.co === 0 && r.C === 0 && e.medidas.co === 0 && e.medidas.hollin === 0 && e.medidas.tiempo === 1 && !e.error && e.macro.mezcla === 0);
  else ok(`${que}: con poco aire siempre hay CO y la llama avisa`, r.co > 0 && e.medidas.co >= 1 && !!e.error && e.macro.mezcla > 0.2 && e.macro.alto > 1.1, JSON.stringify(e.medidas));
  ok(`${que}: medidas dentro de su escala`, e.medidas.co >= 0 && e.medidas.co <= 100 && e.medidas.hollin >= 0 && e.medidas.hollin <= 100 && e.medidas.tiempo >= 1 && e.medidas.tiempo <= 3);
  // todo cambia de a poco: ningún salto al mover la perilla
  if (antes) { ok(`${que}: sin saltos`, Math.abs(e.medidas.tiempo - antes.medidas.tiempo) <= 0.1001 && Math.abs(e.macro.mezcla - antes.macro.mezcla) < (a === 100 ? 0.3 : 0.06) && Math.abs(e.macro.hollin - antes.macro.hollin) < 0.05); ok(`${que}: con más aire no demora más`, e.medidas.tiempo <= antes.medidas.tiempo); }
  antes = e;
}
for (let c = 1; c <= 12; c++) for (let o = 1; o <= 30; o++) { const r = Q.repartir(c, o); ok(`${c} CH₄ y ${o} O₂: enteros y exactos`, Object.values(r).every((x) => Number.isInteger(x) && x >= 0) && r.co2 + r.co + r.C + r.ch4 === c && 2 * r.co2 + r.co + r.h2o + 2 * r.o2 === 2 * o && r.h2o === 2 * (c - r.ch4), JSON.stringify(r)); ok(`${c} CH₄ y ${o} O₂: completa solo con el doble`, (r.co2 === c) === (o >= 2 * c)); }

/* ---------- la lupa, la ecuación y los medidores dicen lo mismo (en cada paso de la perilla) ---------- */
for (let a = Q.AIRE_MIN; a <= Q.AIRE_MAX; a += Q.PASO) {
  const { medidas: m, particulas: d, simbolos: y } = Q.estado(a), n = d.antes[0][1], sale = Object.fromEntries(d.despues), cada100 = (k) => (100 * (sale[k] || 0)) / n, lejos = Math.max(Math.abs(cada100('co') - m.co), Math.abs(cada100('C') - m.hollin), Math.abs(cada100('ch4') - m.gas));
  ok(`${a} %: la lupa calza con los medidores`, lejos <= (a >= 60 || a === 50 ? 1e-9 : a === 55 ? 1.2 : 6.1), `lejos ${lejos.toFixed(1)}: ${Q.contar(d.despues)} de ${n}, medidores ${JSON.stringify(m)}`);
  if (a < 100) ok(`${a} %: en la lupa nunca falta el CO`, sale.co >= 1, Q.contar(d.despues));
  const c = deTexto(y.ecuacion.split(' → ')[1]), de = (l, k) => (l.find((x) => x[0] === k) || [0, 0])[1]; ok(`${a} %: la ecuación lleva la misma razón que la lupa`, ['co', 'C', 'co2'].every((k) => de(c, k) * sale.h2o === (sale[k] || 0) * de(c, 'h2o')), y.ecuacion);
}
{ const p = Q.estado(70); ok('70 %: 5 CH₄ + 7 O₂ → 4 CO + C + 10 H₂O, 80 y 20 de cada 100', p.simbolos.ecuacion === '5 CH₄ + 7 O₂ → 4 CO + C + 10 H₂O' && Q.contar(p.particulas.antes) === '5 CH₄ + 7 O₂' && Q.contar(p.particulas.despues) === '4 CO + C + 10 H₂O' && p.medidas.co === 80 && p.medidas.hollin === 20, p.simbolos.ecuacion); }

/* ---------- los tres atajos de siempre y lo que dicen ---------- */
const e = (k) => Q.estado(Q.ATAJOS[k]);
ok('«Mucho»: CH₄ + 2 O₂', e('mucho').simbolos.ecuacion === 'CH₄ + 2 O₂ → CO₂ + 2 H₂O', e('mucho').simbolos.ecuacion);
ok('«Poco»: CO y algo de hollín, como en la 1.6.0', e('poco').medidas.co > 0 && e('poco').medidas.hollin > 0 && e('poco').medidas.co > e('poco').medidas.hollin && /monóxido/.test(Q.frase(e('poco'))) && /hollín/.test(Q.frase(e('poco'))));
ok('«Muy poco»: más hollín que CO, y aun así hay CO', e('casi').medidas.hollin > e('casi').medidas.co && e('casi').medidas.co > 0 && /hollín/.test(Q.frase(e('casi'))) && /CO/.test(Q.frase(e('casi'))));
ok('cada atajo se reconoce y los demás valores no', Object.entries(Q.ATAJOS).every(([k, v]) => Q.atajoDe(v) === k) && Q.atajoDe(85) === null);
ok('la perilla llega a cada atajo', Object.values(Q.ATAJOS).every((v) => (v - Q.AIRE_MIN) % Q.PASO === 0));
ok('fuera de rango o sin número no se rompe', Q.estado(0).aire === 40 && Q.estado(999).aire === 130 && Q.estado(NaN).aire === 100);
// NIST Chemistry WebBook, SRD 69: 802,3 · 519,3 · 408,8 kJ por mol de CH₄
ok('energías según el NIST', cerca(Q.ENERGIA.co2, 802.3, 0.05) && cerca(Q.ENERGIA.co, 519.32, 0.05) && cerca(Q.ENERGIA.C, 408.79, 0.05), JSON.stringify(Q.ENERGIA));
ok('las especies existen para dibujarlas', ['ch4', 'o2', 'co2', 'co', 'C', 'h2o'].every((k) => especie(k) && especie(k).at.length) && typeof atomosDe === 'function');

console.log(mal ? `\n${mal} fallas de ${n}` : `Quemador: ${n} comprobaciones\n\nTodo bien`);
process.exit(mal ? 1 : 0);
