// A2 · Hierro en la costa y en la altura (1.7.0): los tres lugares dan justo el dato medido, lo que queda entre medio nunca se llama medición, la
// balanza sube lo que dice la ecuación y no se pierde ningún átomo.   node --no-warnings tools/pruebas/corrosion.mjs
import { lugaresDe, LUGARES, MEDIDOS, MUESTRAS, CELDAS, PLACA_G, POR_GRAMO, AZUFRE, alAno, lugarDe, hierroDe, estado, picaduras } from '../../src/modos/escenas/corrosion_calc.js';
import { REACC, atomosDe, especie } from '../../src/modos/escenas/reac_datos.js';
import fs from 'node:fs';

let mal = 0, n = 0;
const ok = (que, v, extra = '') => { n++; if (!v) { mal++; console.log(`MAL  ${que}${extra !== '' ? `  → ${extra}` : ''}`); } };
const cerca = (a, b, e = 1e-6) => Math.abs(a - b) <= e, igual = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

// los datos
for (const [k, um] of [['huasco', 67], ['pascua', 52], ['putre', 10]]) {
  const l = LUGARES[k], e = estado({ h: l.h, s: l.s, mes: 12 });
  ok(`${l.n}: ${um} µm al año, justo`, e.um === um && l.um === um, e.um); ok(`${l.n}: al año y sin pintar es una medición`, e.origen === 'medido');
  for (const mes of [0, 3, 6, 11.9]) ok(`${l.n}, mes ${mes}: es modelo`, estado({ h: l.h, s: l.s, mes }).origen === 'modelo');
  for (const muestra of ['limpia', 'sucia', 'azufre']) ok(`${l.n}, ${muestra}: es modelo`, estado({ h: l.h, s: l.s, mes: 12, muestra }).origen === 'modelo');
}
ok('el taller no es una medición y no se oxida', estado({ ...LUGARES.taller, mes: 12 }).origen === 'modelo' && estado({ ...LUGARES.taller, mes: 12 }).um === 0 && LUGARES.taller.um === null);
ok('el orden es Huasco, Isla de Pascua, Putre', MEDIDOS.map((k) => LUGARES[k].um).join() === '67,52,10');

// la interpolación nunca se rotula como medición, y se comporta
let medidos = 0;
for (let h = 0; h <= 10; h += 0.5) for (let s = 0; s <= 10; s += 0.5) {
  const e = estado({ h, s, mes: 12 }); if (e.origen === 'medido') medidos++; else ok('entre medio es modelo', e.origen === 'modelo');
  ok(`h ${h}, s ${s}: más humedad nunca corroe menos`, h === 0 || alAno(h, s) >= alAno(h - 0.5, s)); ok(`h ${h}, s ${s}: más sal nunca corroe menos`, s === 0 || alAno(h, s) >= alAno(h, s - 0.5));
  ok(`h ${h}, s ${s}: valor razonable`, e.um >= 0 && e.um < 120, e.um);
  // los átomos, en todo el tablero
  ok(`h ${h}, s ${s}: mismos átomos`, igual(atomosDe(e.particulas.antes), atomosDe(e.particulas.despues)), JSON.stringify(e.particulas)); ok(`h ${h}, s ${s}: caben en la lupa`, e.particulas.antes.reduce((a, [, q]) => a + q, 0) <= 30);
}
ok('solo tres puntos del tablero son mediciones', medidos === 3, medidos);
ok('sin humedad no hay óxido, aunque haya sal', alAno(0, 10) === 0 && alAno(2, 10) === 0 && alAno(1, 0) === 0);
ok('cada lugar se reconoce por su aire', Object.entries(LUGARES).every(([k, l]) => lugarDe(l.h, l.s) === k) && lugarDe(3, 3) === null);

// la balanza
ok('1 g de hierro da 1,43 g de óxido', cerca(POR_GRAMO, 1.43, 0.001), POR_GRAMO);
for (const k of ['putre', 'huasco', 'pascua']) for (const mes of [0, 3, 6, 12]) {
  const e = estado({ h: LUGARES[k].h, s: LUGARES[k].s, mes });
  ok(`${k} mes ${mes}: óxido = 1,43 × hierro`, cerca(e.medidas.oxido, POR_GRAMO * e.medidas.hierro)); ok(`${k} mes ${mes}: la balanza sube justo el oxígeno`, cerca(e.medidas.masa - PLACA_G, e.medidas.oxido - e.medidas.hierro) && cerca(e.medidas.cambio, e.medidas.oxido - e.medidas.hierro));
  ok(`${k} mes ${mes}: nunca pesa menos`, e.medidas.cambio >= 0 && (mes === 0 || e.medidas.cambio > 0));
}
ok('5,6 g de hierro suman 2,4 g', cerca(5.6 * (POR_GRAMO - 1), 2.4, 0.01)); ok('67 µm son 10,5 g de hierro en esta placa', cerca(hierroDe(67), 10.55, 0.01), hierroDe(67));

// pintada: limpia se protege, con óxido se levanta
const huasco = { h: 8, s: 8 }, sucia = estado({ ...huasco, mes: 12, muestra: 'sucia' }), limpia = estado({ ...huasco, mes: 12, muestra: 'limpia' });
ok('limpia y pintada no se oxida', limpia.um === 0 && limpia.error === null && limpia.medidas.cambio === 0); ok('pintada con óxido sigue oxidándose y se levanta', sucia.um > sucia.um0 && sucia.macro.levanta > 0.5 && sucia.error === 'pintar-sucio' && sucia.medidas.cambio > 0);
ok('recién pintada todavía no se levanta', estado({ ...huasco, mes: 0, muestra: 'sucia' }).macro.levanta === 0); ok('con aire seco no hay óxido que levante la pintura', estado({ h: 1, s: 0, mes: 12, muestra: 'sucia' }).error === null);
// sin oxígeno
const z = estado({ muestra: 'azufre', mes: 12 });
ok('hierro con azufre: Fe + S → FeS, sin oxígeno', z.simbolos.ecuacion === 'Fe + S → FeS' && igual(atomosDe(z.particulas.antes), atomosDe(z.particulas.despues)) && !atomosDe(z.particulas.antes).O); ok('ahí la balanza no cambia', z.medidas.cambio === 0 && cerca(z.medidas.masa, AZUFRE.fe + AZUFRE.s));
for (const id of ['hidratado', 'sulfuro', 'papel', 'herrumbre']) ok(`${id}: balanceada`, igual(atomosDe(REACC[id].r), atomosDe(REACC[id].p)));
ok('cuatro muestras', MUESTRAS.length === 4);

// las picaduras
const p = picaduras(), q = picaduras(); ok('la placa es de 40 × 40 celdas y siempre igual', p.length === (CELDAS + 1) ** 2 && p.every((v, i) => v === q[i]) && Math.min(...p) === 0 && Math.max(...p) < 1);
const W = CELDAS + 1, diez = [...p.keys()].filter((i) => p[i] < 0.1), vecina = diez.filter((i) => [1, -1, W, -W].some((d) => p[i + d] < 0.1)).length; ok('parte en manchas, no en puntos sueltos', vecina / diez.length > 0.8, vecina / diez.length);
// en la lupa nada toca el aro ni se encima, en ningún estado
{
  let borde = 0, junto = 9, donde = '';
  for (const muestra of ['placa', 'sucia', 'azufre']) for (let h = 0; h <= 10; h++) for (let s = 0; s <= 10; s += 2) for (const lado of lugaresDe(estado({ h, s, muestra, mes: 12 }))) {
    const esc = (muestra === 'azufre' ? 0.6 : 0.38) / 3, M = lado.flatMap(([k, P]) => P.map(([x, y]) => { const A = especie(k).at, c = [1, 2].map((d) => A.reduce((t, a) => t + a[d], 0) / A.length); return A.map((a) => [x + (a[1] - c[0]) * esc, y + (a[2] - c[1]) * esc]); }));
    M.forEach((m, i) => { for (const [x, y] of m) { const r = Math.hypot(x, y); if (r > borde) { borde = r; donde = `${muestra} ${h}-${s}`; } } for (let j = 0; j < i; j++) for (const a of m) for (const b of M[j]) junto = Math.min(junto, Math.hypot(a[0] - b[0], a[1] - b[1])); });
  }
  ok('en la lupa nada toca el aro', borde < 0.91, `${borde.toFixed(3)} en ${donde}`); ok('ni una partícula encima de otra', junto > 0.09, junto.toFixed(3));
}
ok('sin gráficos ni página', !/from 'three'|document\.|window\./.test(fs.readFileSync(new URL('../../src/modos/escenas/corrosion_calc.js', import.meta.url), 'utf8')));

console.log(`${n - mal}/${n} comprobaciones de la placa de acero`);
if (mal) process.exit(1);
