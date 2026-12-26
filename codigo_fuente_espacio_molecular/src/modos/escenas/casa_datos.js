// Fase 10D · La casa en 3D: medidas, bornes y recorridos de los cables, y lo que tiene que quedar apoyado.
// Sin three.js ni DOM: la prueba tools/pruebas/fase10d.mjs revisa que todo cable llegue a sus bornes, que nada flote y que los
// cables que corren juntos queden separados. casa.js construye la escena con estos mismos números.
import { revisarCables, flotantes } from '../../cables_calc.js';

/* ---------- el cascarón de la casa ---------- */
export const Y_SUELO = -3.4;      // cara de arriba del suelo
export const Y_LOSA = 0.68;       // cara de arriba de la losa entre los dos pisos
export const Y_BAJO_LOSA = 0.52;  // cara de abajo de esa losa (el techo del living)
export const Y_CIELO = 3.78;      // cara de abajo del cielo (el techo del dormitorio y del lavadero)
export const Y_MESON = -2.16;     // cara de arriba del mesón de la cocina
export const Z_MURO = -1.1;       // cara de adelante del muro del fondo
export const PROF = [-1.4, 1.15]; // de dónde a dónde llegan los pisos
export const CASA_X = [-7.4, 8.6]; // de lado a lado
// la entrada: el tablero con sus palancas, el medidor y la barra de tierra
export const X_TABLERO = -5.93, X_PALANCA = -6.85, MEDIDOR = [-6.7, 3.05], X_BARRA = -6.15;
export const SEPARA = 0.08;       // distancia entre cables que corren juntos

/* ---------- aparatos: dónde está el grupo de cada uno y qué tan abajo le llega el cuerpo ---------- */
export const POS = {
  inc: [-1.4, 2.4], led: [0.2, -0.45], tv: [-2.55, -2.15], estufa: [0.25, -2.675], hervidor: [2.7, -1.585],
  micro: [5, -1.65], refri: [7.45, -1.575], lavadora: [5, 1.425],
};
// lo más bajo del dibujo de cada aparato, respecto de su grupo (casa.js lo construye así; revisar() lo mide de verdad)
export const ABAJO_LOCAL = { tv: -1.25, estufa: -0.725, hervidor: -0.575, micro: -0.51, refri: -1.825, lavadora: -0.745 };

/* ---------- bornes (x, y, z) ---------- */
const BORNE_APARATO = {
  inc: [-1.4, 3.55, 0], led: [0.2, 0.36, 0], tv: [-2.9, -3.04, -0.55], estufa: [0.25, -3.14, -0.3],
  hervidor: [2.7, -1.985, -0.49], micro: [5, -1.4, -0.45], refri: [7.45, -0.5, -0.6], lavadora: [5, 1.2, -0.55],
};
export const BORNES = {
  tab_luz: [-4.525, -0.3, -0.95], tab_enchufes: [-4.525, -1.2, -0.95], tab_cocina: [-4.525, -2.1, -0.95],
  tab_neutro_enchufes: [-4.525, -1.06, -0.95], tab_neutro_cocina: [-4.525, -1.96, -0.95], tab_tierra: [-5.75, -2.95, -1.06],
  ...Object.fromEntries(Object.entries(BORNE_APARATO).map(([id, p]) => [id, p])),
  // empalmes de la tierra y bornes de tierra y de vuelta de los aparatos
  j_d: [-3.68, -2.95, -1.06], j_c: [2.04, 0.98, -1.06], j_a: [2.98, 0.12, -1.06], j_b: [5.14, 0.12, -1.06],
  hervidor_t: [2.98, -1.985, -0.47], micro_t: [5.14, -1.3, -0.45], refri_t: [7.59, -0.5, -0.6], lavadora_t: [5.14, 1.2, -0.55], estufa_t: [0.34, -3.3, -0.3],
  hervidor_n: [2.84, -1.845, -0.47], estufa_n: [0.39, -3.0, -0.3],
};

/* ---------- recorridos: puntos (x, y) sobre el muro, que después se llevan a 3D ---------- */
const SALE_LUZ = [[-4.4, -0.3], [-4.22, -0.3]], SALE_ENCH = [[-4.4, -1.2], [-4.04, -1.2]], SALE_COC = [[-4.4, -2.1], [-3.86, -2.1], [-3.86, 0.82]];
const COCINA = [...SALE_COC, [1.9, 0.82], [1.9, -0.02]];
// z de cada cable: los que van en paralelo se separan SEPARA; cada circuito tiene su franja
const Z_TIERRA = -1.06, Z_VUELTA = { hervidor: -0.5, estufa: -0.42 };
export const RUTAS = {
  inc: { circ: 'luz', de: 'tab_luz', z: -0.98, p: [...SALE_LUZ, [-4.22, 3.55], [-1.4, 3.55]] },
  led: { circ: 'luz', de: 'tab_luz', z: -0.9, p: [...SALE_LUZ, [-4.22, 0.36], [0.2, 0.36]] },
  tv: { circ: 'enchufes', de: 'tab_enchufes', z: -0.98, p: [...SALE_ENCH, [-4.04, -3.04], [-2.9, -3.04]] },
  estufa: { circ: 'enchufes', de: 'tab_enchufes', z: -0.9, p: [...SALE_ENCH, [-4.04, -3.14], [0.25, -3.14]] },
  hervidor: { circ: 'cocina', de: 'tab_cocina', z: -0.82, p: [...COCINA, [2.7, -0.02], [2.7, -1.985]] },
  micro: { circ: 'cocina', de: 'tab_cocina', z: -0.74, p: [...COCINA, [5, -0.02], [5, -1.4]] },
  refri: { circ: 'cocina', de: 'tab_cocina', z: -0.66, p: [...COCINA, [5, -0.02], [7.45, -0.02], [7.45, -0.5]] },
  lavadora: { circ: 'cocina', de: 'tab_cocina', z: -0.58, p: [...SALE_COC, [1.9, 0.82], [5, 0.82], [5, 1.2]] },
};
// la tierra: un tronco con empalmes, y una bajada a cada aparato
const TRAMOS_TIERRA = [
  ['tierra_1', 'tab_tierra', 'j_d', [[-5.75, -2.95], [-3.68, -2.95]]],
  ['tierra_2', 'j_d', 'j_c', [[-3.68, -2.95], [-3.68, 0.98], [2.04, 0.98]]],
  ['tierra_3', 'j_c', 'j_a', [[2.04, 0.98], [2.04, 0.12], [2.98, 0.12]]],
  ['tierra_hervidor', 'j_a', 'hervidor_t', [[2.98, 0.12], [2.98, -1.985]]],
  ['tierra_4', 'j_a', 'j_b', [[2.98, 0.12], [5.14, 0.12]]],
  ['tierra_micro', 'j_b', 'micro_t', [[5.14, 0.12], [5.14, -1.3]]],
  ['tierra_refri', 'j_b', 'refri_t', [[5.14, 0.12], [7.59, 0.12], [7.59, -0.5]]],
  ['tierra_lavadora', 'j_c', 'lavadora_t', [[2.04, 0.98], [5.14, 0.98], [5.14, 1.2]]],
  ['tierra_estufa', 'j_d', 'estufa_t', [[-3.68, -2.95], [-3.68, -3.3], [0.34, -3.3]]],
];
const corrido = (pts) => pts.map(([x, y]) => [x + 0.14, y + 0.14]);

// una ruta sobre el muro (2D) → puntos 3D: sale del borne, corre a la profundidad z y entra al borne por su cara
function en3D(de, p, z, a) {
  const B = BORNES;
  return [[...B[de]], ...p.map(([x, y]) => [x, y, z]), [...B[a]]];
}

export const CABLES = [];
Object.entries(RUTAS).forEach(([id, r]) => CABLES.push({ id: `ida_${id}`, tipo: 'ida', aparato: id, circ: r.circ, de: r.de, a: id, puntos: en3D(r.de, r.p, r.z, id) }));
TRAMOS_TIERRA.forEach(([id, de, a, p]) => CABLES.push({ id, tipo: 'tierra', aparato: id.startsWith('tierra_') ? id.slice(7) : null, circ: 'tierra', de, a, puntos: en3D(de, p, Z_TIERRA, a) }));
[['hervidor', 'tab_neutro_cocina', RUTAS.hervidor], ['estufa', 'tab_neutro_enchufes', RUTAS.estufa]].forEach(([id, de, r]) => {
  CABLES.push({ id: `vuelta_${id}`, tipo: 'vuelta', aparato: id, circ: r.circ, de, a: `${id}_n`, puntos: en3D(de, corrido(r.p), Z_VUELTA[id], `${id}_n`) });
});
export const cable = (id) => CABLES.find((c) => c.id === id);

/* ---------- lo que tiene que quedar apoyado ---------- */
export const APOYOS = [
  { id: 'suelo', arriba: Y_SUELO, x0: -7.55, x1: 8.75, z0: PROF[0], z1: PROF[1] },
  { id: 'losa', arriba: Y_LOSA, x0: -4.4, x1: 8.6, z0: PROF[0], z1: PROF[1] },
  { id: 'meson', arriba: Y_MESON, x0: 1.8, x1: 6.1, z0: -0.95, z1: 0.55 },
  { id: 'cielo', tipo: 'techo', abajo: Y_CIELO, x0: -7.5, x1: 8.7, z0: PROF[0], z1: PROF[1] },
  { id: 'techo_living', tipo: 'techo', abajo: Y_BAJO_LOSA, x0: -4.4, x1: 8.6, z0: PROF[0], z1: PROF[1] },
  { id: 'muro_fondo', tipo: 'pared', eje: 'z', valor: Z_MURO, y0: Y_SUELO, y1: Y_CIELO, a0: CASA_X[0], a1: CASA_X[1] },
];
const abajoDe = (id) => POS[id][1] + ABAJO_LOCAL[id];
export const OBJETOS = [
  { id: 'inc', anclaje: 'techo', arriba: Y_CIELO, x: POS.inc[0], z: 0 },
  { id: 'led', anclaje: 'techo', arriba: Y_BAJO_LOSA, x: POS.led[0], z: 0 },
  ...['tv', 'estufa', 'hervidor', 'micro', 'refri', 'lavadora'].map((id) => ({ id, abajo: abajoDe(id), x: POS[id][0], z: 0 })),
  { id: 'tablero', anclaje: 'pared', eje: 'z', cara: Z_MURO, x: X_TABLERO, y: -0.32, z: Z_MURO },
  { id: 'medidor', anclaje: 'pared', eje: 'z', cara: Z_MURO, x: MEDIDOR[0], y: MEDIDOR[1], z: Z_MURO },
  { id: 'barra_tierra', anclaje: 'pared', eje: 'z', cara: Z_MURO, x: X_BARRA, y: -2.95, z: Z_MURO },
];

/* ---------- revisión ---------- */
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
// puntos cada `paso` a lo largo de una poligonal
function muestras(pts, paso = 0.05) {
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(dist(a, b) / paso));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[2] + (b[2] - a[2]) * k / n]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}
// menor distancia entre dos cables, sin contar lo que queda cerca de un borne o empalme que comparten (ahí se juntan a propósito)
export function distanciaEntreCables(c1, c2, cerca = 0.5) {
  const comunes = [c1.puntos[0], c1.puntos[c1.puntos.length - 1]].filter((p) => [c2.puntos[0], c2.puntos[c2.puntos.length - 1]].some((q) => dist(p, q) < 0.05));
  const m1 = muestras(c1.puntos).filter((p) => !comunes.some((c) => dist(p, c) < cerca));
  const m2 = muestras(c2.puntos).filter((p) => !comunes.some((c) => dist(p, c) < cerca));
  let mejor = Infinity;
  for (const p of m1) for (const q of m2) { const d = dist(p, q); if (d < mejor) mejor = d; }
  return mejor;
}
export function revisarDatos(sep = SEPARA - 0.005) {
  const err = [...revisarCables(CABLES, BORNES)];
  flotantes(OBJETOS, APOYOS).forEach((id) => err.push(`${id} flota`));
  for (let i = 0; i < CABLES.length; i++) for (let j = i + 1; j < CABLES.length; j++) {
    const d = distanciaEntreCables(CABLES[i], CABLES[j]);
    if (d < sep) err.push(`${CABLES[i].id} y ${CABLES[j].id} se encimarían (${d.toFixed(3)})`);
  }
  return err;
}
