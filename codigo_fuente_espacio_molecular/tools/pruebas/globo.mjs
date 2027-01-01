// Las cuentas de B1 «El matraz que "pierde" masa» y D2 «El globo que deja de crecer» (src/modos/escenas/globo_calc.js).
// Uso: node --no-warnings tools/pruebas/globo.mjs
import { matrazCon, botella, mezcla, aireLibre, CIERRES, CLASICO, VINAGRE, BICARB, SALTA, FRASCO, BOTELLAS, TRAMO, QUIEBRE, ACIDO_G, ACIDO, BICARBONATO, UNIDADES_MAX } from '../../src/modos/escenas/globo_calc.js';
import { lectura, DENS_AIRE, SOPORTE } from '../../src/modos/escenas/conservacion_calc.js';
import { atomosDe } from '../../src/modos/escenas/reac_datos.js';

let n = 0, mal = 0;
const ok = (t, si, que = '') => { n++; if (!si) { mal++; console.log(`✗ ${t}${que === '' ? '' : ` → ${que}`}`); } };
const cerca = (a, b, m = 1e-9) => Math.abs(a - b) <= m;
const igual = (t, a, b) => ok(t, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const pasos = ([a, b, p]) => Array.from({ length: Math.round((b - a) / p) + 1 }, (_, i) => +(a + i * p).toFixed(3));

/* ---------- las cantidades de la 1.6.0 dan lo mismo que conservacion_calc.js ---------- */
for (const cierre of ['abierto', 'tapon', 'globo']) for (const k of [0, 0.25, 0.5, 0.75, 1]) for (const vacio of [false, true]) for (const decimales of [2, 3]) {
  const a = matrazCon({ ...CLASICO, cierre, k, vacio, decimales }), b = lectura({ reaccion: 'bicarbonato', recipiente: cierre, k, vacio, decimales }), t = `clásico ${cierre} k=${k}${vacio ? ' sin aire' : ''} (${decimales})`;
  ok(`${t}: misma lectura`, a.medidas.masa === b.lectura, `${a.medidas.masa} ≠ ${b.lectura}`);
  ok(`${t}: mismo empuje del aire`, cerca(a.empuje, b.empuje, 1e-12), `${a.empuje} ≠ ${b.empuje}`);
  ok(`${t}: misma masa real`, cerca(a.masaReal, b.masaReal, 1e-12)); ok(`${t}: misma masa al empezar`, cerca(a.inicial, b.inicial, 1e-12));
  for (const q of ['dentro', 'fuera', 'total']) igual(`${t}: mismos átomos (${q})`, a[q], b[q]);
}
igual('con globo, 117,72 → 117,20 g', [matrazCon({ cierre: 'globo', k: 0 }).medidas.masa, matrazCon({ cierre: 'globo' }).medidas.masa], [117.72, 117.2]);
igual('abierto, 115,62 → 114,83 g', [matrazCon({ k: 0 }).medidas.masa, matrazCon({}).medidas.masa], [115.62, 114.83]);
ok('con el tapón y lo de siempre, el corcho aguanta', !matrazCon({ cierre: 'tapon' }).macro.salto && matrazCon({ cierre: 'tapon' }).medidas.presion < SALTA, matrazCon({ cierre: 'tapon' }).medidas.presion);

/* ---------- con cualquier cantidad: ni la masa ni los átomos se pierden ---------- */
let peor = 0;
for (const vinagre of pasos(VINAGRE)) for (const bicarbonato of pasos(BICARB)) for (const cierre of CIERRES) for (let i = 0; i <= 10; i++) {
  const k = i / 10, e = matrazCon({ vinagre, bicarbonato, cierre, k }), t = `${vinagre} g + ${bicarbonato} g, ${cierre}, k=${k}`;
  peor = Math.max(peor, Math.abs(e.masaReal + e.afuera - e.inicial));
  ok(`${t}: la lectura es la masa menos el empuje`, cerca(e.medidas.masa, e.masaReal - e.empuje, 0.0051));
  ok(`${t}: solo hay empuje con globo`, cierre === 'globo' ? cerca(e.empuje, e.macro.globo * DENS_AIRE, 1e-12) : e.empuje === 0);
  const suma = atomosDe(e.particulas.antes), dice = atomosDe(e.particulas.despues);
  ok(`${t}: la lupa tiene los mismos átomos antes y después`, Object.keys(suma).every((s) => suma[s] === dice[s] && e.dentro[s] + e.fuera[s] === suma[s]));
  ok(`${t}: la lupa dibuja entre 1 y ${UNIDADES_MAX} veces la ecuación`, e.unidades >= 1 && e.unidades <= UNIDADES_MAX);
  ok(`${t}: la presión no baja de la del aire`, e.medidas.presion >= 1);
  if (cierre === 'tapon') ok(`${t}: el corcho salta justo al llegar a ${SALTA} atm`, e.macro.salto ? e.medidas.presion === 1 && e.afuera > 0 : e.medidas.presion <= SALTA + 1e-9 && e.afuera === 0);
  if (cierre === 'valvula' || cierre === 'globo') ok(`${t}: no sale nada`, e.afuera === 0);
  if (cierre === 'valvula') ok(`${t}: la balanza marca lo mismo`, cerca(e.medidas.masa, e.inicial, 0.0051) && e.medidas.presion < 10, e.medidas.presion);
}
ok('la masa de todo (matraz más lo que salió) nunca cambia, en los 4 cierres', peor < 1e-9, peor);
igual('qué error muestra cada cierre', CIERRES.map((cierre) => matrazCon({ cierre, bicarbonato: 3 }).error), ['abierto', 'tapon-salta', 'empuje', null]);
ok('con mucho gas el tapón salta y la balanza cae de golpe', (() => { const e = matrazCon({ cierre: 'tapon', bicarbonato: 3, k: 0 }), k = matrazCon({ cierre: 'tapon', bicarbonato: 3 }).macro.kSalta, a = matrazCon({ cierre: 'tapon', bicarbonato: 3, k: k - 0.01 }), d = matrazCon({ cierre: 'tapon', bicarbonato: 3, k: k + 0.01 }); return a.medidas.masa === e.medidas.masa && a.medidas.masa - d.medidas.masa > 0.5; })());
ok('el globo apretado vuelve a marcar lo del principio, sin perder gas', (() => { const e = matrazCon({ cierre: 'globo', apretado: true }); return e.medidas.masa === 117.72 && e.afuera === 0 && e.medidas.presion > 2; })());
ok('el globo clásico queda del mismo tamaño que en la 1.6.0', cerca(matrazCon({ cierre: 'globo' }).macro.infla, 1, 1e-4));
ok('el frasco con válvula pesa distinto, y se dice', FRASCO !== SOPORTE && matrazCon({ cierre: 'valvula' }).inicial === FRASCO + 81.5);
ok('el aire libre baja si hay más vinagre', aireLibre(120) < aireLibre(80) && cerca(aireLibre(80), 0.25) && aireLibre(120) > 0.2);
ok('reto N3: 5,0 g de bicarbonato con vinagre de sobra → 2,6 g menos', cerca(matrazCon({ bicarbonato: 5, vinagre: 120 }).afuera, 2.62, 0.005) && matrazCon({ bicarbonato: 5, vinagre: 120 }).sobra.f === ACIDO, matrazCon({ bicarbonato: 5, vinagre: 120 }).afuera);

/* ---------- la tabla de los globos: 2,5 g de ácido, 25 °C y 1 atm ---------- */
for (const [g, co2, litros, sobra, de] of [[1, 0.52, 0.29, 1.8, ACIDO], [2, 1.05, 0.58, 1.1, ACIDO], [3.5, 1.83, 1.02, 0, null], [5, 1.83, 1.02, 1.5, BICARBONATO]]) {
  const b = botella(g);
  igual(`${g} g → CO₂, volumen y sobrante`, [+b.co2.toFixed(2), +b.litros.toFixed(2), +b.sobra.g.toFixed(1), b.sobra.f], [co2, litros, sobra, de]);
}
let antes = 0;
for (const g of pasos(TRAMO)) {
  const b = botella(g), a = atomosDe(b.particulas.antes), d = atomosDe(b.particulas.despues);
  ok(`${g} g: los mismos átomos antes y después`, Object.keys(a).every((s) => a[s] === d[s]), JSON.stringify([a, d]));
  ok(`${g} g: ${g <= QUIEBRE ? 'más bicarbonato, más gas' : 'el globo ya no crece'}`, g <= QUIEBRE ? b.litros > antes + 0.1 : cerca(b.litros, antes, 0.001), `${antes} → ${b.litros}`);
  ok(`${g} g: la lupa y los gramos dicen lo mismo`, (b.sobran ? b.sobran.k : null) === { [ACIDO]: 'acetico', [BICARBONATO]: 'nahco3' }[b.sobra.f] || (!b.sobran && b.sobra.f === null), JSON.stringify([b.sobran, b.sobra]));
  ok(`${g} g: la masa se conserva`, (() => { const m = mezcla(g, ACIDO_G); return cerca(m.mol * (84.006 + 60.052) + m.sobra.g, g + ACIDO_G, 1e-6); })());
  antes = b.litros;
}
ok('la 4.ª y la 5.ª botella quedan iguales', BOTELLAS.length === 5 && cerca(botella(BOTELLAS[3]).litros, botella(BOTELLAS[4]).litros, 1e-12) && botella(BOTELLAS[2]).litros < botella(BOTELLAS[3]).litros);
ok('el globo más grande mide unos 12,5 cm', cerca(botella(5).diametro, 12.5, 0.05), botella(5).diametro);
ok('reto N3: 4,2 g + 2,4 g → limita el ácido y salen 1,76 g', (() => { const b = botella(4.2, 2.4); return b.limita === ACIDO && +b.co2.toFixed(2) === 1.76; })());

console.log(mal ? `\n${mal} de ${n} comprobaciones fallaron` : `Globo (B1 y D2): ${n} comprobaciones en orden · 117,72 → ${matrazCon({ cierre: 'globo' }).medidas.masa.toFixed(2).replace('.', ',')} g con globo`);
process.exit(mal ? 1 : 0);
