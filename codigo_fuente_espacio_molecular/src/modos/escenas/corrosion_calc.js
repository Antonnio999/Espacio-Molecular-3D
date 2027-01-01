// A2 · Hierro en la costa y en la altura (1.7.0). Las cuentas de la placa de acero, sin gráficos: las revisa tools/pruebas/corrosion.mjs.
// Un solo estado alimenta la placa, la balanza, el micrómetro, la lupa y la ecuación.
//
// Lo medido: metal que perdió el acero al carbono en un año en Huasco (67 µm), Isla de Pascua (52 µm) y Putre (cerca de 10 µm). Vera, R., Puentes, M.,
// Araya, R., Rojas, P. y Carvajal, A. (2012). Mapa de corrosión atmosférica de Chile. Revista de la Construcción, 11(2), 61-72.
// Todo lo demás es modelo [diseño] y la pantalla lo dice: los niveles de humedad y sal (0 a 10, sin unidad), lo que hay entre un lugar y otro, y cómo
// avanza mes a mes. El modelo pasa justo por los tres datos.
import { masaMolar } from './estequio_calc.js';

export const LUGARES = {
  putre: { n: 'Putre', um: 10, h: 5, s: 0, cerca: true },
  huasco: { n: 'Huasco', um: 67, h: 8, s: 8 },
  pascua: { n: 'Isla de Pascua', um: 52, h: 8, s: 5 },
  taller: { n: 'Taller', um: null, h: 1, s: 0 },
};
export const MEDIDOS = ['huasco', 'pascua', 'putre'];            // de más a menos corrosión
export const MUESTRAS = ['placa', 'limpia', 'sucia', 'azufre'];  // sin pintar · limpia y pintada · pintada sobre el óxido · hierro con azufre
export const MESES = [0, 3, 6, 12], CELDAS = 40;
const entre = (x, a, b) => Math.min(b, Math.max(a, Number.isFinite(x) ? x : a));

// µm al año = K · (humedad − SECO) · (1 + A · sal^Q). K, A y Q salen de los tres datos
const SECO = 0.2, { putre: P, huasco: H, pascua: I } = LUGARES, agua = (h) => Math.max(0, h / 10 - SECO), K = P.um / agua(P.h);
const por = (l) => l.um / (K * agua(l.h)) - 1, Q = Math.log(por(H) / por(I)) / Math.log(H.s / I.s), A = por(H) / (H.s / 10) ** Q;
/** Metal que se pierde en un año con ese aire, en µm */
export function alAno(h, s) { const x = K * agua(entre(h, 0, 10)) * (1 + A * (entre(s, 0, 10) / 10) ** Q); return Math.round(x * 1e6) / 1e6; }
export const lugarDe = (h, s) => Object.keys(LUGARES).find((k) => LUGARES[k].h === h && LUGARES[k].s === s) || null;

/* la placa: 10 × 10 × 0,4 cm, con sus dos caras al aire. Densidad del hierro: 7,87 g/cm³ (Royal Society of Chemistry, tabla periódica) */
const DENSIDAD = 7.87, CARAS = 200, VOLUMEN = 40;
export const PLACA_G = VOLUMEN * DENSIDAD;
/** Gramos de Fe₂O₃ que da cada gramo de hierro: 1,43 (4 Fe + 3 O₂ → 2 Fe₂O₃) */
export const POR_GRAMO = masaMolar('Fe2O3') / (2 * masaMolar('Fe'));
export const hierroDe = (um) => um * 1e-4 * CARAS * DENSIDAD;    // gramos de hierro que hay en esas micras
export const AZUFRE = { fe: 0.1 * masaMolar('Fe'), s: 0.1 * masaMolar('S') }; // 0,1 mol de cada uno: se acaban juntos

const avance = (meses) => (meses / 12) ** 0.7;                    // se va frenando: el óxido ya formado estorba un poco
const ECUACION = '4 Fe + 3 O₂ + 2 H₂O → 4 FeO(OH)', CALCULO = '4 Fe + 3 O₂ → 2 Fe₂O₃', SULFURO = 'Fe + S → FeS';

/** Todo lo que se sabe de la muestra: aire (h, s de 0 a 10), meses que han pasado (0 a 12) y qué hay en la balanza */
export function estado({ h = 5, s = 0, mes = 0, muestra = 'placa' } = {}) {
  const m = entre(mes, 0, 12), lugar = lugarDe(h, s), ano = alAno(h, s);
  if (muestra === 'azufre') {
    const g = AZUFRE.fe + AZUFRE.s;
    return { muestra, h, s, mes: m, lugar, ano, um: 0, um0: 0, origen: 'modelo', macro: { cubre: 0, levanta: 0 }, particulas: { antes: [['Fe', 8], ['S', 8]], despues: [['fes', 8]] }, simbolos: { ecuacion: SULFURO, calculo: '' }, medidas: { masa: g, cambio: 0, hierro: 0, oxido: 0 }, error: null };
  }
  const sucia = muestra === 'sucia', um0 = sucia ? ano : 0, um = muestra === 'limpia' ? 0 : ano * (sucia ? avance(12 + m) : avance(m)), fe = hierroDe(um), fe0 = hierroDe(um0);
  // en la lupa: cada vez son 4 Fe, 3 O₂ y 2 H₂O. Cerca de 0 no pasa nada; en la costa, dos veces. Siempre quedan metal y aire
  const veces = muestra === 'limpia' || ano < 2 ? 0 : Math.max(1, Math.min(2, Math.round((2 * ano) / H.um))), moja = agua(h) > 0 ? 7 : 0, n = { h2o: moja, o2: 10, Fe: 13 }; // el metal abajo
  const queda = [['h2o', n.h2o - 2 * veces], ['o2', n.o2 - 3 * veces], ['feooh', 4 * veces], ['Fe', n.Fe - 4 * veces]].filter(([, q]) => q > 0);
  const levanta = sucia ? entre((um - um0) / 14, 0, 1) : 0;
  return {
    muestra, h, s, mes: m, lugar, ano, um, um0, veces,
    // «medido» solo si es uno de los tres lugares, con la placa sin pintar y justo al año. Lo demás es modelo
    origen: muestra === 'placa' && m === 12 && MEDIDOS.includes(lugar) ? 'medido' : 'modelo',
    macro: { cubre: 1 - Math.exp(-um / 28), levanta },
    particulas: { antes: Object.entries(n).filter(([, q]) => q > 0), despues: queda },
    simbolos: { ecuacion: veces ? ECUACION : moja ? 'La pintura no deja pasar el agua ni el O₂' : 'Sin agua, el hierro casi no se oxida', calculo: veces ? CALCULO : '' },
    medidas: { masa: PLACA_G + fe * (POR_GRAMO - 1), cambio: (fe - fe0) * (POR_GRAMO - 1), hierro: fe, oxido: fe * POR_GRAMO },
    error: levanta > 0.05 ? 'pintar-sucio' : null,
  };
}

/** Dónde va cada partícula en la lupa, en un círculo de radio 1: el metal abajo, el aire arriba y la herrumbre entre los dos */
const fila = (y, n, paso) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * paso, y]), METAL = [...fila(-0.73, 5, 0.2), ...fila(-0.53, 4, 0.24), ...fila(-0.32, 4, 0.24)];
const AIRE = [...fila(0.74, 3, 0.3), ...fila(0.52, 4, 0.34), ...fila(0.3, 5, 0.34), ...fila(0.08, 5, 0.36)].map((p, i) => [p, 'owowowoowowowooow'[i]]); // o: O₂ · w: agua
const SAL = { antes: [-0.54, -0.18, 0.18, 0.54].flatMap((y, j) => [-0.54, -0.18, 0.18, 0.54].map((x, i) => [x, y, (i + j) % 2])), despues: [0.36, 0.12, -0.12, -0.36].flatMap((y, j) => (j % 2 ? [-0.12, 0.36] : [-0.36, 0.12]).map((x) => [x, y])) };
export function lugaresDe({ muestra, veces, particulas }) {
  if (muestra === 'azufre') return [[['Fe', SAL.antes.filter((p) => !p[2]).map(([x, y]) => [x, y])], ['S', SAL.antes.filter((p) => p[2]).map(([x, y]) => [x, y])]], [['fes', SAL.despues]]];
  const n = (l, k) => (l.find((x) => x[0] === k) || [0, 0])[1], lado = (l) => [['h2o', AIRE.filter((a) => a[1] === 'w').slice(0, n(l, 'h2o')).map((a) => a[0])], ['o2', AIRE.filter((a) => a[1] === 'o').slice(0, n(l, 'o2')).map((a) => a[0])], ['Fe', METAL.slice(0, n(l, 'Fe'))], ['feooh', veces > 1 ? [...fila(-0.47, 4, 0.38), ...fila(-0.2, 4, 0.38)] : fila(-0.26, 4, 0.42)]].filter(([k, P]) => P.length && n(l, k));
  return [lado(particulas.antes), lado(particulas.despues)];
}

/** En qué orden se oxida cada celda de la placa (0 a 1): parte en picaduras sueltas que crecen y se juntan. Siempre igual */
export function picaduras(n = CELDAS + 1, cuantas = 26, semilla = 7) {
  let a = semilla; const q = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
  const P = Array.from({ length: cuantas }, () => [q() * n, q() * n, 0.25 * q()]), v = new Float32Array(n * n);
  for (let i = 0; i < v.length; i++) { const x = i % n, y = Math.floor(i / n); v[i] = Math.min(...P.map(([px, py, t]) => t + Math.hypot(px - x, py - y) / n)) + 0.03 * q(); }
  const orden = [...v.keys()].sort((i, j) => v[i] - v[j]), r = new Float32Array(v.length);
  orden.forEach((i, k) => { r[i] = k / v.length; });
  return r;
}
