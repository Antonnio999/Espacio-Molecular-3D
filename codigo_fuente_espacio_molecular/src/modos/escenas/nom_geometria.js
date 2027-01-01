// Geometrías de “Compuestos y nomenclatura” (OA 19): aniones poliatómicos, moléculas y racimos de iones.
// Solo números (sin three.js): las escenas los dibujan y tools/pruebas/nomenclatura.mjs revisa que los átomos cuadren.
import { MOLECULAS } from '../../data/moleculas.js';
import { leerFormula } from './estequio_calc.js';

const uni = ([x, y, z]) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const por = (d, k) => [d[0] * k, d[1] * k, d[2] * k];
const mas = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const at = (s, [x, y, z]) => [s, x, y, z];

/* ---------- direcciones alrededor de un átomo central ---------- */
export const DIRECCIONES = {
  lineal1: [[1, 0, 0]],
  lineal: [[-1, 0, 0], [1, 0, 0]],
  angular: [[-0.82, -0.57, 0], [0.82, -0.57, 0]],
  plana: [[0, 1, 0], [-0.866, -0.5, 0], [0.866, -0.5, 0]],
  piramidal: [[0, -0.34, 0.94], [0.82, -0.34, -0.47], [-0.82, -0.34, -0.47]],
  forma_t: [[0, 1, 0], [0, -1, 0], [1, 0, 0]],
  tetraedrica: [[0, 1, 0], [-0.82, -0.33, 0.47], [0.82, -0.33, 0.47], [0, -0.33, -0.94]],
  balancin: [[0, 1, 0], [0, -1, 0], [0.87, 0, 0.5], [0.87, 0, -0.5]],
  bipiramide: [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-0.5, 0, 0.87], [-0.5, 0, -0.87]],
  piramide_cuadrada: [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]],
  octaedrica: [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]],
  bipiramide5: [[0, 1, 0], [0, -1, 0], [1, 0, 0], [0.31, 0, 0.95], [-0.81, 0, 0.59], [-0.81, 0, -0.59], [0.31, 0, -0.95]],
};
const L_XO = 1.45, L_H = 0.96;

/* ---------- aniones con oxígeno ---------- */
export function formaOxo(X, nO) {
  if (nO >= 4) return 'tetraedrica';
  if (nO === 3) return ['N', 'C', 'B'].includes(X) ? 'plana' : 'piramidal';
  return nO === 2 ? 'angular' : 'lineal1';
}
export const NOMBRE_FORMA = { tetraedrica: 'tetraédrico', plana: 'plano', piramidal: 'piramidal', angular: 'angular', lineal1: 'lineal' };
// enlaces dobles: uno por cada O que no lleva la carga (N y P, uno solo)
const dobles = (X, nO, carga) => (X === 'N' || X === 'P' ? 1 : Math.max(0, nO - carga));
export function anionOxo(X, nO, carga) {
  const forma = formaOxo(X, nO), d = dobles(X, nO, carga);
  const dirs = DIRECCIONES[forma].slice(0, nO);
  return {
    forma,
    at: [at(X, [0, 0, 0]), ...dirs.map((v) => at('O', por(uni(v), L_XO)))],
    b: dirs.map((_, i) => [0, i + 1, i < d ? 2 : 1]),
    dirs,
  };
}
// oxoácido: los H van en los O con enlace simple (en H₃PO₃ y H₃PO₂ sobran H que van unidos al fósforo)
export function oxoacidoGeo(X, nO, nH) {
  const a = anionOxo(X, nO, nH);
  const atomos = [...a.at], enlaces = [...a.b];
  const simples = a.b.filter((l) => l[2] === 1).map((l) => l[1]);
  const enO = Math.min(nH, simples.length);
  for (let i = 0; i < enO; i++) {
    const o = simples[simples.length - 1 - i], p = atomos[o].slice(1), d = uni(p);
    const lado = uni([-d[1] || 0.6, d[0] || 0, (i % 2 ? -0.5 : 0.5)]);
    atomos.push(at('H', mas(p, por(uni(mas(por(d, 0.45), lado)), L_H))));
    enlaces.push([o, atomos.length - 1, 1]);
  }
  const libres = [[0, -1, 0], [0.5, -0.6, 0.62], [-0.5, -0.6, -0.62]];
  for (let i = enO; i < nH; i++) {
    atomos.push(at('H', por(uni(libres[i - enO]), 1.35)));
    enlaces.push([0, atomos.length - 1, 1]);
  }
  return { forma: a.forma, at: atomos, b: enlaces };
}

/* ---------- moléculas ---------- */
// las de la biblioteca de la app (sin las iónicas)
const BIBLIOTECA = new Map();
for (const m of MOLECULAS) if (m.cat !== 'ionicos' && m.cat !== 'iones' && !BIBLIOTECA.has(m.f)) BIBLIOTECA.set(m.f, m);

const CON_PARES = ['O', 'S', 'N', 'P', 'Cl', 'Br', 'I', 'Se'];
function estrella(C, L, n) {
  const halogeno = ['Cl', 'Br', 'I'].includes(C);
  const forma = n === 1 ? 'lineal1' : n === 2 ? (CON_PARES.includes(C) ? 'angular' : 'lineal')
    : n === 3 ? (halogeno ? 'forma_t' : C === 'B' || C === 'C' ? 'plana' : 'piramidal')
      : n === 4 ? (C === 'S' ? 'balancin' : 'tetraedrica') : n === 5 ? (halogeno ? 'piramide_cuadrada' : 'bipiramide') : n === 6 ? 'octaedrica' : 'bipiramide5';
  const largo = n >= 5 || L === 'I' || L === 'Br' ? 1.8 : 1.55;
  return {
    at: [at(C, [0, 0, 0]), ...DIRECCIONES[forma].slice(0, n).map((v) => at(L, por(uni(v), largo)))],
    b: Array.from({ length: n }, (_, i) => [0, i + 1, 1]),
  };
}
// X₂Yₙ con n impar: un Y hace de puente entre los dos X y el resto queda en las puntas
function puente(X, Y, n) {
  const porX = (n - 1) / 2;
  const atomos = [at(Y, [0, 0, 0]), at(X, [-1.45, 0.45, 0]), at(X, [1.45, 0.45, 0])];
  const enlaces = [[0, 1, 1], [0, 2, 1]];
  const puntas = porX === 1 ? [[0.35, 1, 0]] : porX === 2 ? [[0.3, 1, 0.1], [1, -0.35, 0.1]] : [[0.1, 1, 0], [0.9, -0.2, 0.6], [0.5, -0.5, -0.8]];
  [-1, 1].forEach((lado, k) => {
    for (let i = 0; i < porX; i++) {
      const [x, y, z] = uni(puntas[i]);
      atomos.push(at(Y, mas(atomos[k + 1].slice(1), por([x * lado, y, z], 1.4))));
      enlaces.push([k + 1, atomos.length - 1, 2]);
    }
  });
  return { at: atomos, b: enlaces };
}
// sólidos de red: se dibuja un trozo (no son moléculas sueltas)
function trozoDeRed(f) {
  if (f === 'BN') {
    const atomos = [], enlaces = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      atomos.push(at(i % 2 ? 'N' : 'B', [1.45 * Math.cos(a), 1.45 * Math.sin(a), 0]));
      enlaces.push([i, (i + 1) % 6, 1]);
    }
    return { at: atomos, b: enlaces, red: true };
  }
  const [C, L] = f === 'SiO2' ? ['Si', 'O'] : f === 'Si3N4' ? ['Si', 'N'] : ['P', 'N'];
  const atomos = [at(C, [0, 0, 0])], enlaces = [];
  DIRECCIONES.tetraedrica.forEach((v) => {
    const d = uni(v);
    atomos.push(at(L, por(d, 1.5)));
    enlaces.push([0, atomos.length - 1, 1]);
    atomos.push(at(C, por(d, 2.9)));
    enlaces.push([atomos.length - 2, atomos.length - 1, 1]);
  });
  return { at: atomos, b: enlaces, red: true };
}
export const DE_RED = new Set(['SiO2', 'BN', 'Si3N4', 'P3N5']);
export function molecula(formula, familia = '') {
  if (DE_RED.has(formula)) return trozoDeRed(formula);
  const c = leerFormula(formula);
  if (familia === 'oxoácido') {
    const X = Object.keys(c).find((s) => s !== 'H' && s !== 'O');
    return oxoacidoGeo(X, c.O, c.H);
  }
  const m = BIBLIOTECA.get(formula);
  if (m) return { at: m.at.map(([s, x, y, z]) => [s, x, y, z]), b: m.b.filter((l) => l[3] !== 'ion').map(([i, j, o]) => [i, j, o]) };
  if (formula === 'BH3') return estrella('B', 'H', 3);
  const els = Object.keys(c);
  if (els.length !== 2) throw new Error(`Sin geometría para ${formula}`);
  const [a, b] = els;
  if (c[a] === 1 && c[b] === 1) return { at: [at(a, [-0.8, 0, 0]), at(b, [0.8, 0, 0])], b: [[0, 1, 1]] };
  if (c[a] === 1) return estrella(a, b, c[b]);
  if (c[b] === 1) return estrella(b, a, c[a]);
  if (c[a] === 2 && c[b] % 2 === 1) return puente(a, b, c[b]);
  if (c[b] === 2 && c[a] % 2 === 1) return puente(b, a, c[a]);
  throw new Error(`Sin geometría para ${formula}`);
}

/* ---------- iones ---------- */
// radio con que se dibuja cada ion suelto: los cationes chicos, los aniones grandes (proporciones aproximadas)
export const RADIO_ION = {
  H: 0.3, Li: 0.38, Na: 0.46, K: 0.56, Ag: 0.52, Mg: 0.4, Ca: 0.5, Ba: 0.6, Zn: 0.4, Cd: 0.48, Al: 0.36, Fe: 0.42, Cu: 0.42, Pb: 0.54, Sn: 0.5, Au: 0.54,
  Ni: 0.42, Co: 0.42, Hg: 0.52, Cr: 0.42, Mn: 0.42, F: 0.6, Cl: 0.74, Br: 0.8, I: 0.88, S: 0.78, O: 0.64, N: 0.7,
};
// cat y an son los iones del motor (ionCation / ionAnion): cómo se ve cada uno y cuánto ocupa
export function geoIon(ion) {
  if (ion.s === 'NH4') {
    return { at: [at('N', [0, 0, 0]), ...DIRECCIONES.tetraedrica.map((v) => at('H', por(uni(v), 1.0)))], b: [1, 2, 3, 4].map((i) => [0, i, 1]), R: 1.2, poli: true };
  }
  if (ion.s === 'OH') return { at: [at('O', [-0.3, 0, 0]), at('H', [0.66, 0, 0])], b: [[0, 1, 1]], R: 0.95, poli: true };
  if (ion.tipo === 'peroxido') return { at: [at('O', [-0.7, 0, 0]), at('O', [0.7, 0, 0])], b: [[0, 1, 1]], R: 1.2, poli: true };
  if (ion.tipo === 'oxo') { const g = anionOxo(ion.X, ion.nO, -ion.carga); return { at: g.at, b: g.b, R: ion.nO === 1 ? 1.2 : 1.85, poli: true, forma: g.forma }; }
  const r = RADIO_ION[ion.s] || 0.45;
  if (ion.atomos === 2) return { at: [at(ion.s, [-r * 0.85, 0, 0]), at(ion.s, [r * 0.85, 0, 0])], b: [[0, 1, 1]], R: r * 1.8, poli: false, r };
  return { at: [at(ion.s, [0, 0, 0])], b: [], R: r, poli: false, r };
}

// lugares de nC cationes y nA aniones intercalados en zigzag (cada vecino queda casi tocando al otro)
export function zigzag(gc, ga, nC, nA) {
  const orden = [];
  let c = nC, a = nA, toca = nC > nA;
  while (c || a) {
    if ((toca && c) || !a) { orden.push(true); c--; } else { orden.push(false); a--; }
    toca = !toca;
  }
  const d = gc.R + ga.R;
  const x = orden.map((_, i) => i * d * 0.78);
  const medio = (x[0] + x[x.length - 1]) / 2;
  return orden.map((esCat, i) => ({ esCat, x: x[i] - medio, y: orden.length > 2 ? (i % 2 ? -1 : 1) * d * 0.34 : 0, z: 0 }));
}
// trocito de red para los 1 : 1 de iones de un solo átomo (NaCl, MgO…): 3 × 3 × 2
function trozoIonico(gc, ga) {
  const a = (gc.R + ga.R) * 1.02, lista = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) {
    lista.push({ esCat: (i + j + k) % 2 === 1, x: (i - 1) * a, y: (j - 1) * a, z: (k - 0.5) * a });
  }
  return lista;
}

/* ---------- el modelo de un compuesto armado con combinarIones ---------- */
export const esIonico = (r) => r.cat.s === 'NH4' || !!r.cat.metal;
export function modelo(r) {
  if (!esIonico(r)) return { tipo: 'molecula', ...molecula(r.c.formula, r.c.familia) };
  const gc = geoIon(r.cat), ga = geoIon(r.an);
  const red = !gc.poli && !ga.poli && r.nC === 1 && r.nA === 1 && r.cat.atomos === 1;
  const lugares = red ? trozoIonico(gc, ga) : zigzag(gc, ga, r.nC, r.nA);
  const iones = lugares.map((l) => ({ ...l, q: l.esCat ? r.cat.carga : r.an.carga, ion: l.esCat ? r.cat : r.an, geo: l.esCat ? gc : ga }));
  if (r.an.s === 'OH') orientarOH(iones);
  return { tipo: 'iones', red, iones };
}
// el OH⁻ le muestra al catión su O (ahí está la carga negativa): el H queda hacia afuera
function orientarOH(iones) {
  const cationes = iones.filter((i) => i.esCat);
  const lejos = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  for (const oh of iones) {
    if (oh.esCat) continue;
    const c = cationes.reduce((m, i) => (lejos(i, oh) < lejos(m, oh) ? i : m));
    const u = uni([oh.x - c.x, oh.y - c.y, 0]);
    oh.geo = { ...oh.geo, at: [at('O', por(u, -0.3)), at('H', por(u, 0.66))] };
  }
}
