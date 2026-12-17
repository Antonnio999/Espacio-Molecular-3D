// OA 13 y OA 15: estructuras de carbono, clasificación de muestras, composiciones, CO₂ y curva de los elementos traza.
//   node --no-warnings tools/pruebas/atomos_vida.mjs
import * as D from '../../src/modos/escenas/atomos_datos.js';

let mal = 0;
const comprobar = (ok, nombre, detalle = '') => { if (!ok) mal++; console.log(`${ok ? 'bien' : 'MAL '} ${nombre}${ok ? '' : ` → ${detalle}`}`); };
const grados = (e) => { const g = e.pos.map(() => 0); e.enl.forEach(([i, j]) => { g[i]++; g[j]++; }); return g; };
const distancias = (e) => e.enl.map(([i, j]) => D.DIST(e.pos[i], e.pos[j]));
const todas = (l, v, tol = 0.01) => l.every((x) => Math.abs(x - v) < tol);

/* estructuras */
const d = D.diamante();
const gd = grados(d);
comprobar(todas(distancias(d), 1.545), 'diamante: enlaces de 1,54 Å');
comprobar(Math.max(...gd) === 4 && Math.min(...gd) >= 2, 'diamante: máximo 4 vecinos y ninguno suelto', `${Math.min(...gd)}–${Math.max(...gd)}`);
comprobar(d.pos.length >= 25 && d.pos.length <= 60, `diamante: ${d.pos.length} átomos`);
const gr = D.grafeno();
comprobar(todas(distancias(gr), 1.42), 'grafeno: enlaces de 1,42 Å');
comprobar(Math.max(...grados(gr)) === 3, 'grafeno: cada carbono tiene como mucho 3 vecinos');
comprobar(gr.pos.every((p) => Math.abs(p[2]) < 1e-9), 'grafeno: una sola lámina plana');
const gt = D.grafito();
const z = [...new Set(gt.pos.map((p) => p[2].toFixed(3)))].map(Number).sort((a, b) => a - b);
comprobar(z.length === 3 && Math.abs(z[1] - z[0] - 3.35) < 0.001, 'grafito: 3 láminas separadas 3,35 Å', z.join());
comprobar(gt.enl.every(([i, j]) => gt.capa[i] === gt.capa[j]), 'grafito: no hay enlaces entre láminas');
const c = D.fulereno();
comprobar(c.pos.length === 60 && c.enl.length === 90, `C60: ${c.pos.length} átomos y ${c.enl.length} enlaces`);
comprobar(grados(c).every((g) => g === 3), 'C60: cada carbono tiene 3 vecinos');
comprobar(todas(distancias(c), 1.44), 'C60: lados de 1,44 Å');
comprobar(c.anillos[5].length === 12 && c.anillos[6].length === 20, `C60: ${c.anillos[5].length} pentágonos y ${c.anillos[6].length} hexágonos`);

/* muestras */
for (const m of D.MUESTRAS) {
  const el = D.elementosDe(m), especies = m.especies.length;
  const esperado = especies > 1 ? 'mezcla' : el.length === 1 ? 'elemento' : 'compuesto';
  comprobar(m.clase === esperado, `${m.id}: ${m.clase}`, `por sus átomos sería ${esperado}`);
  comprobar(m.clase === 'mezcla' ? m.part === null : !!D.PARTICULAS[m.part], `${m.id}: tipo de partículas`);
}
comprobar(D.MUESTRAS.length === 10 && new Set(D.MUESTRAS.map((m) => m.id)).size === 10, '10 muestras distintas');
comprobar(Object.keys(D.PARTICULAS).every((p) => D.MUESTRAS.some((m) => m.part === p)), 'hay muestras de los 4 tipos de partículas');

/* composición */
for (const k of Object.keys(D.COMPOSICION)) {
  const t = D.ELEMENTOS_BARRA.reduce((s, e) => s + D.valorBarra(k, e), 0);
  comprobar(Math.abs(t - 100) < 0.01 && D.ELEMENTOS_BARRA.every((e) => D.valorBarra(k, e) >= 0), `${k}: suma 100 %`, t.toFixed(3));
}
const orden = (k) => ['O', 'C', 'H', 'N'].map((e) => D.valorBarra(k, e)).reduce((a, b) => a + b, 0);
comprobar(orden('cuerpo') > 95, `cuerpo: O, C, H y N son ${orden('cuerpo').toFixed(1)} % de la masa`);
comprobar(orden('corteza') < 50, 'corteza: casi todo lo que no es O es Si y metales');

/* CO2 */
comprobar(D.co2En(1750) === 277 && D.co2En(2024) === 425, 'CO₂: extremos');
comprobar(D.co2En(2000) > 365 && D.co2En(2000) < 374, `CO₂ en 2000: ${D.co2En(2000)}`);
let sube = true; for (let a = 1751; a <= 2024; a++) if (D.co2En(a) < D.co2En(a - 1)) sube = false;
comprobar(sube, 'CO₂: nunca baja en la serie');

/* cifras cotejadas contra las fuentes anotadas en atomos_datos.js (se toleran las diferencias entre tablas) */
const cerca = (v, ref, tol) => Math.abs(v - ref) <= tol;
const MLO = { 1970: 325.68, 1990: 354.45, 2010: 390.10, 2024: 424.61 }, LAW = { 1750: 276.8, 1800: 282.6, 1850: 286.8, 1900: 296.1, 1950: 311.2 };
comprobar(Object.entries({ ...LAW, ...MLO }).every(([a, v]) => cerca(D.co2En(+a), v, 2)), 'CO₂: a menos de 2 ppm de los hielos de Law Dome y de Mauna Loa');
const CRC = { O: 46.1, Si: 28.2, Al: 8.23, Fe: 5.63, Ca: 4.15, H: 0.14, C: 0.02, N: 0.0019 };
comprobar(Object.entries(CRC).every(([e, v]) => cerca(D.COMPOSICION.corteza[e], v, v * 0.06)), 'corteza: como el CRC Handbook');
const HUHEEY = { 'C–C': 346, 'Si–Si': 222, 'C–H': 411, 'Si–H': 318, 'C–O': 358, 'Si–O': 452 };
comprobar(Object.entries(HUHEEY).every(([e, v]) => cerca(D.ENERGIA_ENLACE[e], v, 5)), 'energías de enlace: a menos de 5 kJ/mol de la tabla');

/* traza */
comprobar([0, 20, 50, 75, 100].map(D.zona).join() === 'poco,poco,justo,mucho,mucho', 'zonas de cantidad');
comprobar(D.salud(50) > 95 && D.salud(0) < 20 && D.salud(100) < 30, 'curva: baja en los dos extremos', `${D.salud(0)} ${D.salud(50)} ${D.salud(100)}`);
comprobar(D.TRAZA.every((t) => t.poco && t.justo && t.mucho && t.donde), 'cada elemento traza tiene sus textos');

/* cadenas y recursos */
comprobar(D.formulaCadena('C', 4) === 'C₄H₁₀' && D.formulaCadena('Si', 1) === 'SiH₄' && D.formulaCadena('Si', 3) === 'Si₃H₈', 'fórmulas de cadenas');
comprobar(D.ENERGIA_ENLACE['C–C'] > D.ENERGIA_ENLACE['Si–Si'] && D.ENERGIA_ENLACE['Si–O'] > D.ENERGIA_ENLACE['Si–Si'], 'energías: C–C y Si–O firmes, Si–Si débil');
const dentro = (lon, lat) => {
  let n = false; const P = D.CHILE_NORTE;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) n = !n;
  }
  return n;
};
for (const r of D.RECURSOS) for (const [n, lon, lat] of r.lugares) comprobar(dentro(lon, lat), `${r.id}: ${n} queda dentro del mapa`);

console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
