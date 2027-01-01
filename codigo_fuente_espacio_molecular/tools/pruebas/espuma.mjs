// A4 · Agua oxigenada y una papa (1.7.0): el orden se mantiene a toda temperatura, rápido o lento llega a la misma altura, y nada se pierde.
// También los números y las partículas de los 6 casos de Evidencias.   node --no-warnings tools/pruebas/espuma.mjs
import { LUGARES, QUE, TROZOS, TEMP, TOPE, DURA, MOLECULAS, PARTE, rapidez, altura, medidas, estado, cambios, comparar } from '../../src/modos/escenas/espuma_calc.js';
import { DATOS, estadoDe, LUGARES_AGUA } from '../../src/modos/escenas/evidencias_calc.js';
import { REACC, atomosDe, especie } from '../../src/modos/escenas/reac_datos.js';
import { masaMolar } from '../../src/modos/escenas/estequio_calc.js';
import fs from 'node:fs';

let mal = 0, n = 0;
const ok = (que, v, extra = '') => { n++; if (!v) { mal++; console.log(`MAL  ${que}${extra !== '' ? `  → ${extra}` : ''}`); } };
const cerca = (a, b, e = 1e-6) => Math.abs(a - b) <= e, igual = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
const TEMPS = []; for (let t = TEMP[0]; t <= TEMP[1]; t += TEMP[2]) TEMPS.push(t);

for (const temp of TEMPS) for (const trozos of Object.keys(TROZOS)) {
  const r = Object.fromEntries(Object.keys(QUE).map((que) => [que, rapidez({ que, temp, trozos })])), d = `${temp} °C, ${trozos}`;
  ok(`${d}: MnO₂ > papa cruda > Fe₂O₃`, r.mn > r.cruda && r.cruda > r.fe, JSON.stringify(r)); ok(`${d}: la papa cruda es mucho más lenta que el MnO₂`, r.mn > 1.9 * r.cruda);
  ok(`${d}: la papa cocida pierde casi todo el efecto`, r.cocida < 0.05 * r.cruda && altura({ que: 'cocida', temp, trozos }, DURA) < 25); ok(`${d}: sin nada casi no pasa nada`, r.nada < r.cocida && altura({ que: 'nada', temp, trozos }, DURA) < 4);
}
for (const que of Object.keys(QUE)) for (const trozos of Object.keys(TROZOS)) for (let i = 1; i < TEMPS.length; i++) ok(`${que}: más caliente, más rápido`, rapidez({ que, temp: TEMPS[i], trozos }) > rapidez({ que, temp: TEMPS[i - 1], trozos }));
ok('más picada, más rápida', rapidez({ ...PARTE, trozos: 'molido' }) > rapidez(PARTE) && rapidez(PARTE) > rapidez({ ...PARTE, trozos: 'entero' })); ok('el tamaño no cambia a los óxidos, que ya son polvo', rapidez({ que: 'mn', temp: 20, trozos: 'entero' }) === rapidez({ que: 'mn', temp: 20, trozos: 'molido' }));
// la misma altura final: rápido, lento, caliente o frío
const LARGO = 1e7; for (const que of Object.keys(QUE)) for (const temp of TEMPS) ok(`${que} a ${temp} °C llega a la misma altura final`, cerca(altura({ que, temp, trozos: 'trozos' }, LARGO), TOPE));
ok('en un minuto, MnO₂ y papa muy picada ya llegaron a lo mismo', altura({ que: 'mn', temp: 20, trozos: 'molido' }, DURA) - altura({ que: 'cruda', temp: 20, trozos: 'molido' }, DURA) < 1);
// el gráfico: cada 10 s, sin bajar
const m = medidas(PARTE); ok('se mide cada 10 s, de 0 a 60', m.map(([t]) => t).join() === '0,10,20,30,40,50,60' && m[0][1] === 0 && m.every(([, v], i) => !i || v >= m[i - 1][1])); ok('a medio camino, solo lo ya medido', medidas(PARTE, 25).length === 3);
// partículas y catalizador
const e = estado(PARTE, 30); ok('2 H₂O₂ → 2 H₂O + O₂, mismos átomos', igual(atomosDe(e.particulas.antes), atomosDe(e.particulas.despues)) && e.particulas.antes[0][1] === MOLECULAS && igual(atomosDe(REACC.descomposicion.r), atomosDe(REACC.descomposicion.p)));
for (const que of ['cruda', 'cocida', 'mn', 'fe']) for (const t of [0, 10, 30, 60]) ok(`${que} a los ${t} s: el catalizador no se gasta`, estado({ ...PARTE, que }, t).medidas.catalizador === 100);
ok('lo que queda y la espuma suman siempre lo mismo', [0, 7, 30, 60].every((t) => { const q = estado(PARTE, t).medidas; return cerca(q.espuma + q.queda, TOPE); })); ok('la lupa avanza con la espuma', cerca(estado(PARTE, 30).van, (5 * altura(PARTE, 30)) / TOPE));
ok('a los 30 s (29,99 en «Movimiento suave») ya está ese punto', medidas(PARTE, 29.99).length === 4);
{ // en la lupa nada toca el aro, ni el catalizador, ni otra molécula del mismo lado
  const esc = 0.37 / 3; let borde = 0, junto = 9, centro = 9;
  for (const lado of LUGARES) {
    const M = lado.flatMap(([k, P]) => P.map(([x, y]) => { const A = especie(k).at, c = [1, 2].map((d) => A.reduce((t, a) => t + a[d], 0) / A.length); return A.map((a) => [x + (a[1] - c[0]) * esc, y + (a[2] - c[1]) * esc]); }));
    M.forEach((m, i) => { for (const [x, y] of m) { borde = Math.max(borde, Math.hypot(x, y)); centro = Math.min(centro, Math.hypot(x, y)); } for (let j = 0; j < i; j++) for (const a of m) for (const b of M[j]) junto = Math.min(junto, Math.hypot(a[0] - b[0], a[1] - b[1])); });
  }
  ok('en la lupa nada toca el aro', borde < 0.91, borde.toFixed(3)); ok('ni una molécula encima de otra', junto > 0.09, junto.toFixed(3)); ok('ni encima del catalizador', centro > 0.34, centro.toFixed(3));
}
ok('errores: papa cocida y óxido de hierro', estado({ ...PARTE, que: 'cocida' }, 60).error === 'papa-cocida' && estado({ ...PARTE, que: 'fe' }, 60).error === 'cualquier-oxido' && estado(PARTE, 60).error === null);
// una sola variable a la vez
ok('sin cambios', cambios(PARTE, PARTE).length === 0 && !comparar(PARTE, PARTE).justa); ok('una variable', comparar(PARTE, { ...PARTE, temp: 35 }).justa); ok('dos variables: avisa', !comparar(PARTE, { ...PARTE, temp: 35, trozos: 'molido' }).justa && /no se puede saber/.test(comparar(PARTE, { ...PARTE, temp: 35, trozos: 'molido' }).dice));
ok('papa contra óxido: el tamaño no cuenta', comparar(PARTE, { que: 'mn', temp: 20, trozos: 'molido' }).justa);

/* ---------- Evidencias: los 6 casos ---------- */
const QUIMICOS = ['bicarbonato', 'cobre', 'cal', 'papel'], L20 = 24.055;
for (const [id, d] of Object.entries(DATOS)) {
  const a = estadoDe(id, 0), b = estadoDe(id, 1), A = atomosDe(a.particulas.antes), B = atomosDe(b.particulas.despues);
  ok(`${id}: mismos átomos`, igual(A, B)); ok(`${id}: ${QUIMICOS.includes(id) ? 'cambian las moléculas' : 'son las mismas moléculas'}`, (JSON.stringify(d.particulas.antes) !== JSON.stringify(d.particulas.despues)) === QUIMICOS.includes(id));
  ok(`${id}: evidencias a favor y en contra`, d.favor.length > 0 && d.contra.length > 0 && [...d.favor, ...d.contra].every((t) => t.length > 12 && t.length < 95));
  for (let k = 0; k <= 1; k += 0.05) { const e = estadoDe(id, k); ok(`${id} ${k.toFixed(2)}: números sanos`, [e.masa, e.temp, e.gas].every(Number.isFinite) && e.masa > 0 && e.gas >= 0); }
}
const g = (id) => DATOS[id].masa(0) - DATOS[id].masa(1);
ok('bicarbonato: lo que baja la balanza es el CO₂', cerca(g('bicarbonato') / masaMolar('CO2'), DATOS.bicarbonato.gas(1) / L20, 1e-9), g('bicarbonato')); ok('cobre y hielo: la masa no cambia', g('cobre') === 0 && g('hielo') === 0); ok('cal: la masa sube un poco', g('cal') < 0 && g('cal') > -0.2); ok('hervir: lo que falta es vapor', cerca(g('hervir') / masaMolar('H2O'), DATOS.hervir.gas(1) / 30.62, 1e-9));
for (const [id, pares] of Object.entries(LUGARES_AGUA)) for (const l of pares) { ok(`${id}: 9 lugares dentro del vidrio y sin encimarse`, l.length === 9 && l.every(([x, y]) => Math.hypot(x, y) < 0.9) && l.every(([x, y], i) => l.every(([u, v], j) => i === j || Math.hypot(x - u, y - v) > 0.3)), JSON.stringify(l)); }
const sep = (l) => Math.min(...l.flatMap(([x, y], i) => l.slice(i + 1).map(([u, v]) => Math.hypot(x - u, y - v)))); ok('en el vapor quedan más lejos que en el líquido', sep(LUGARES_AGUA.hervir[1]) > 1.3 * sep(LUGARES_AGUA.hervir[0]), [sep(LUGARES_AGUA.hervir[0]), sep(LUGARES_AGUA.hervir[1])]);
ok('un eslabón de celulosa es C₆H₁₀O₅', igual(atomosDe([['celulosa', 1]]), { C: 6, H: 10, O: 5 }) && especie('celulosa').b.every(([i, j]) => i < 21 && j < 21));
for (const f of ['espuma_calc.js', 'evidencias_calc.js']) ok(`${f}: sin gráficos ni página`, !/from 'three'|document\.|window\./.test(fs.readFileSync(new URL(`../../src/modos/escenas/${f}`, import.meta.url), 'utf8')));

console.log(`${n - mal}/${n} comprobaciones de la espuma y las evidencias`);
if (mal) process.exit(1);
