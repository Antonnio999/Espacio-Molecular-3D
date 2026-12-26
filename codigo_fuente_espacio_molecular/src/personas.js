// Personas (1.4.1): un hombre y una mujer de proporciones naturales, con ropa, pelo y cara, para toda la aplicación.
//   - persona({ quien: 'hombre' | 'mujer', … }) entrega tres geometrías puras: el cuerpo y los dos brazos, que nacen en el hombro.
//   - ponerPersona(K, { … }) las deja listas en la escena, con sus sombras: { g, brazoI, brazoD, alto }.
//   - Los dos comparten el esqueleto: la boca, el cuello, el pecho y el antebrazo quedan a la misma altura (MARCAS). Así, lo que una
//     escena señala en el cuerpo (Elementos traza) calza en los dos.
//   - Todo se arma con «fundas»: cortes de lado a lado unidos por una curva suave. Cada prenda es su propia funda, con su orilla.
// Medidas y topes se revisan en tools/pruebas/arte3d.mjs.
import * as THREE from 'three';
import { LIVIANO } from './dispositivo.js';
import { unir, tubo } from './paisaje.js';

const FINO = !LIVIANO;
/** Alturas de una persona de 1,8 (se multiplican por alto / 1,8). antebrazo: [distancia al centro, alto] */
export const MARCAS = { ojos: 1.677, boca: 1.606, cuello: 1.527, pecho: 1.244, antebrazo: [0.235, 1.01] };

/* ---------- colores: tonos medios, que se distinguen sobre fondos claros y oscuros ---------- */
export const TRAJES = {
  hombre: { ropa: '#4C82AE', abajo: '#5C6B85', piel: '#D9A67E', pelo: '#46342A', zapato: '#6E7C92', forro: '#E8E4DA' },
  mujer: { ropa: '#4F9C90', abajo: '#7C5E88', piel: '#DBA880', pelo: '#7A4B32', zapato: '#8A6A52', forro: '#F0E7D8' },
};
const tinte = (hex, k) => { const c = new THREE.Color(hex), h = {}; c.getHSL(h); return `#${c.setHSL(h.h, h.s, Math.min(0.94, h.l * k)).getHexString()}`; };

/* ---------- fundas ---------- */
// curva que pasa por todos los valores sin inventar bultos entre ellos (Fritsch y Carlson)
function curva(v) {
  const d = v.slice(1).map((x, i) => x - v[i]), m = v.map((_, i) => (!i ? d[0] : i === v.length - 1 ? d[i - 1] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
  return (i, t) => { const a = t * t, b = a * t; return v[i] * (2 * b - 3 * a + 1) + m[i] * (b - 2 * a + t) + v[i + 1] * (3 * a - 2 * b) + m[i + 1] * (b - a); };
}
/**
 * Une cortes horizontales [alto, medio ancho, medio fondo, x, z] de abajo hacia arriba o al revés.
 * n: lados; pasos: cortes intermedios; cuadrado: 2 es una elipse, más alto es más cuadrado; pliegues(altura de 0 a 1, ángulo) → cuánto
 * se agranda ahí; abierta: ángulo que queda abierto al frente (una chaqueta), con sus dos orillas dobladas hacia adentro.
 */
export function funda(cortes, { n = 16, pasos = 2, cuadrado = 2, pliegues = null, abierta = 0 } = {}) {
  const C = cortes[0][0] <= cortes[cortes.length - 1][0] ? cortes : [...cortes].reverse(), pos = [], idx = [];
  const [Y, A, F, X, Z] = [0, 1, 2, 3, 4].map((k) => curva(C.map((c) => c[k] || 0)));
  const filas = []; for (let i = 0; i < C.length - 1; i++) for (let p = 0; p < pasos; p++) filas.push([i, p / pasos]); filas.push([C.length - 2, 1]);
  const m = abierta ? n + 3 : n, e = 2 / cuadrado, pot = (x) => Math.sign(x) * Math.abs(x) ** e;
  filas.forEach(([i, t], f) => {
    for (let j = 0; j < m; j++) {
      const orilla = abierta && (!j || j === m - 1), q = abierta ? Math.min(n, Math.max(0, j - 1)) / n : j / n;
      const a = abierta ? Math.PI / 2 + abierta / 2 + q * (Math.PI * 2 - abierta) : q * Math.PI * 2, k = (orilla ? 0.88 : 1) * (pliegues ? pliegues(f / (filas.length - 1), a) : 1);
      pos.push(X(i, t) + pot(Math.cos(a)) * A(i, t) * k, Y(i, t), Z(i, t) + pot(Math.sin(a)) * F(i, t) * k);
    }
  });
  const lados = abierta ? m - 1 : m;
  for (let f = 0; f < filas.length - 1; f++) for (let j = 0; j < lados; j++) { const a = f * m + j, b = f * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
  if (!abierta) for (const [f, c] of [[0, C[0]], [filas.length - 1, C[C.length - 1]]]) { // tapas
    const o = pos.length / 3; pos.push(c[3] || 0, c[0], c[4] || 0);
    for (let j = 0; j < m; j++) { const a = f * m + j, b = f * m + (j + 1) % m; if (f) idx.push(a, o, b); else idx.push(a, b, o); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const enTabla = (tabla, x) => { let i = 1; while (i < tabla.length - 1 && x > tabla[i][0]) i++; const [a, va] = tabla[i - 1], [b, vb] = tabla[i], k = Math.min(1, Math.max(0, (x - a) / (b - a))), s = k * k * (3 - 2 * k); return va + (vb - va) * s; };
// el pelo: una cáscara con espesor sobre el cráneo. hasta: [ángulo desde la frente, cuánto baja desde la coronilla]; espesor(ángulo, bajada)
const CRANEO = { y: 1.675, r: [0.094, 0.106, 0.107] };
function cabellera(hasta, espesor, n, m) {
  const pos = [], idx = [], [rx, ry, rz] = CRANEO.r;
  for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) {
    const a = j / n * Math.PI * 2 - Math.PI, u = i === m ? 1 : (i / (m - 1)) * 0.95, b = u * enTabla(hasta, Math.abs(a)), g = i === m ? -0.006 : espesor(a, u) * (i ? 1 + 0.12 * Math.sin(a * 11 + u * 5) * Math.min(1, u * 3) : 1);
    pos.push(Math.sin(b) * Math.sin(a) * (rx + g), CRANEO.y + Math.cos(b) * (ry + g), Math.sin(b) * Math.cos(a) * (rz + g));
  }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < n; j++) N.setXYZ(j, 0, 1, 0); // la coronilla: todos sus puntos son el mismo
  return g;
}

/* ---------- la figura ---------- */
/**
 * Persona apoyada en y = 0 y mirando a +z. Devuelve { cuerpo, brazoI, brazoD, hombro }: las geometrías de los brazos nacen en el
 * hombro (hombro = [±x, y]).
 *   quien: 'hombre' | 'mujer' · prenda: 'polera' | 'chaqueta' (manga larga, abierta sobre una polera) · falda: true | false
 *   ropa, abajo, piel, pelo, zapato, forro: colores · sentada: sin piernas (quedan escondidas en el asiento)
 */
export function persona({ quien = 'hombre', prenda = 'polera', falda = quien === 'mujer', alto = 1.8, sentada = false, ...colores } = {}, fino = FINO) {
  const ella = quien === 'mujer', c = { ...TRAJES[ella ? 'mujer' : 'hombre'], ...colores }, s = alto / 1.8, P = [], abrigo = prenda === 'chaqueta';
  const n = fino ? 18 : 10, ch = fino ? 12 : 7, pasos = fino ? 2 : 1, poner = (geo, tono, extra) => P.push({ geo, tono, ...extra }), bola = (k = 8) => new THREE.SphereGeometry(1, fino ? k : 6, fino ? Math.ceil(k * 0.7) : 4);
  const ribete = tinte(c.ropa, 0.76), suela = '#EDEFF2';

  /* piernas y calzado */
  if (!sentada) for (const l of [-1, 1]) {
    const x = l * (ella ? 0.074 : 0.09);
    if (falda) poner(funda([[0.62, 0.052, 0.06, x, 0], [0.5, 0.044, 0.05, x, 0.004], [0.44, 0.042, 0.047, x, -0.002], [0.34, 0.045, 0.053, x, -0.012], [0.22, 0.034, 0.04, x, -0.008], [0.12, 0.026, 0.032, x, -0.004], [0.07, 0.028, 0.036, x, 0]], { n: ch, pasos }), c.piel);
    else {
      const k = ella ? 0.9 : 1;
      poner(funda([[0.93, 0.07 * k, 0.09 * k, x * 0.9, -0.002], [0.84, 0.088 * k, 0.1 * k, x * 0.96, 0], [0.7, 0.08 * k, 0.09 * k, x, 0.004], [0.5, 0.062 * k, 0.068 * k, x, 0.008], [0.36, 0.06 * k, 0.067 * k, x, -0.006], [0.2, 0.054 * k, 0.06 * k, x, -0.004], [0.085, 0.055 * k, 0.062 * k, x, 0]], { n: ch, pasos }), c.abajo);
      poner(funda([[0.1, 0.057 * k, 0.064 * k, x, 0], [0.066, 0.058 * k, 0.066 * k, x, 0.001]], { n: ch, pasos: 1 }), tinte(c.abajo, 0.78)); // la basta
    }
    const q = ella ? 0.9 : 1, forma = { n: fino ? 14 : 8, pasos, cuadrado: 2.4 }, dx = x + l * 0.006;
    poner(funda([[0.001, 0.043 * q, 0.122 * q, dx, 0.044], [0.008, 0.047 * q, 0.128 * q, dx, 0.044], [0.027, 0.046 * q, 0.126 * q, dx, 0.044]], { ...forma, pasos: 1 }), suela);
    poner(funda([[0.024, 0.043 * q, 0.12 * q, dx, 0.043], [0.045, 0.042 * q, 0.112 * q, dx, 0.038], [0.068, 0.039 * q, 0.086 * q, dx, 0.016], [0.09, 0.037 * q, 0.056 * q, x, -0.012], [falda ? 0.1 : 0.115, 0.034 * q, 0.046 * q, x, -0.014]], forma), c.zapato);
    if (fino) for (const z of [0.052, 0.076]) poner(new THREE.BoxGeometry(0.044 * q, 0.006, 0.009), suela, { en: [dx, 0.082 - (z - 0.03) * 0.5, z], giro: [0.55, 0, 0] }); // cordones
  }
  /* cadera, falda y torso */
  if (falda && !sentada) poner(funda([[0.54, 0.192, 0.156, 0, 0], [0.548, 0.203, 0.165, 0, 0], [0.62, 0.196, 0.157, 0, 0], [0.72, 0.184, 0.145, 0, 0], [0.82, 0.172, 0.132, 0, 0], [0.9, 0.156, 0.117, 0, 0], [0.965, 0.13, 0.095, 0, 0.002], [0.992, 0.124, 0.09, 0, 0.002]],
    { n: fino ? 36 : 16, pasos: 1, pliegues: fino ? (u, a) => 1 + 0.035 * (1 - u) * Math.sin(a * 12) : null }), c.abajo);
  else poner(funda(ella ? [[0.8, 0.02, 0.02, 0, -0.01], [0.835, 0.084, 0.07, 0, -0.004], [0.875, 0.143, 0.106, 0, 0], [0.92, 0.154, 0.114, 0, 0], [0.99, 0.126, 0.092, 0, 0.002]] : [[0.8, 0.02, 0.02, 0, -0.01], [0.835, 0.09, 0.066, 0, -0.004], [0.875, 0.15, 0.1, 0, 0], [0.93, 0.163, 0.11, 0, 0], [0.97, 0.158, 0.106, 0, 0]], { n, pasos }), c.abajo);
  if (ella && !abrigo) poner(funda([[0.968, 0.136, 0.101, 0, 0.002], [0.972, 0.138, 0.103, 0, 0.002], [0.998, 0.132, 0.098, 0, 0.002], [1.002, 0.126, 0.092, 0, 0.002]], { n, pasos: 1 }), tinte(c.abajo, 0.72)); // pretina
  const torso = ella
    ? [[0.975, 0.128, 0.093, 0, 0.002], [1.03, 0.119, 0.086, 0, 0.002], [1.1, 0.12, 0.087, 0, 0.003], [1.18, 0.132, 0.098, 0, 0.008], [1.265, 0.145, 0.112, 0, 0.014], [1.33, 0.153, 0.105, 0, 0.009], [1.395, 0.164, 0.092, 0, 0], [1.435, 0.156, 0.08, 0, -0.005], [1.468, 0.112, 0.067, 0, -0.01], [1.492, 0.072, 0.058, 0, -0.01], [1.507, 0.056, 0.053, 0, -0.008]]
    : [[0.9, 0.166, 0.113, 0, 0], [0.96, 0.168, 0.115, 0, 0], [1.03, 0.162, 0.109, 0, 0.001], [1.11, 0.16, 0.107, 0, 0.003], [1.21, 0.172, 0.115, 0, 0.007], [1.31, 0.186, 0.121, 0, 0.009], [1.38, 0.193, 0.112, 0, 0.004], [1.43, 0.184, 0.095, 0, -0.004], [1.47, 0.132, 0.077, 0, -0.01], [1.496, 0.084, 0.065, 0, -0.01], [1.512, 0.064, 0.059, 0, -0.008]];
  const cuadrado = ella ? 2.1 : 2.3, crece = (d) => (([y, a, f, x, z]) => [y, a + d, f + d, x, z]);
  poner(funda(torso, { n, pasos, cuadrado }), abrigo ? c.forro : c.ropa);
  if (!ella && !abrigo) poner(funda([[0.889, 0.166, 0.113], [0.891, 0.1705, 0.1175], [0.915, 0.1715, 0.1185], [0.918, 0.167, 0.114]], { n, pasos: 1, cuadrado }), ribete); // basta de la polera
  if (abrigo) {
    const largo = ella ? [[0.86, 0.17, 0.128, 0, 0], [0.93, 0.158, 0.118, 0, 0]] : [[0.84, 0.166, 0.115, 0, 0]];
    poner(funda([...largo, ...torso].filter(([y], i) => i < largo.length || y > largo[largo.length - 1][0] + 0.03).map(crece(0.013)), { n: n + 4, pasos, cuadrado, abierta: 0.62 }), c.ropa);
    poner(funda([[1.482, 0.098, 0.082, 0, -0.012], [1.51, 0.08, 0.075, 0, -0.012], [1.538, 0.078, 0.073, 0, -0.016]], { n: n + 4, pasos: 1, abierta: 1.1 }), ribete); // cuello levantado
  } else { const aro = new THREE.TorusGeometry(1, 0.13, fino ? 6 : 4, n); aro.rotateX(Math.PI / 2); poner(aro, ribete, { en: [0, ella ? 1.502 : 1.507, -0.006], escala: ella ? [0.058, 0.058, 0.055] : [0.066, 0.066, 0.061], giro: [0.16, 0, 0] }); }
  /* cuello y cabeza */
  const w = ella ? 0.88 : 1;
  poner(funda([[1.46, 0.066 * w, 0.058 * w, 0, -0.01], [1.5, 0.056 * w, 0.055 * w, 0, -0.008], [1.535, 0.052 * w, 0.053 * w, 0, -0.004], [1.585, 0.056 * w, 0.058 * w, 0, 0.002]], { n: ch, pasos }), tinte(c.piel, 0.93));
  const j = ella ? 0.93 : 1; // mandíbula
  poner(funda([[1.546, 0.018 * j, 0.018, 0, 0.052], [1.55, 0.038 * j, 0.034, 0, 0.047], [1.569, 0.062 * j, 0.06, 0, 0.03], [1.6, 0.079 * j, 0.083, 0, 0.013], [1.635, 0.089 * (j + 1) / 2, 0.099, 0, 0.004], [1.675, 0.0935, 0.106], [1.715, 0.091, 0.1025], [1.75, 0.072, 0.081], [1.771, 0.041, 0.047], [1.779, 0.006, 0.007]], { n, pasos: 1, cuadrado: 2.1 }), c.piel);
  const negro = '#2A2A30', ceja = tinte(c.pelo, 0.8), labio = ella ? '#B0605A' : '#A5665A';
  for (const l of [-1, 1]) {
    poner(bola(10), negro, { en: [l * 0.036, MARCAS.ojos, 0.0957], escala: [0.0098, 0.0138, 0.0062], giro: [0, l * 0.34, 0] });
    if (fino) poner(bola(6), '#FFFFFF', { en: [l * 0.036 + 0.0034, MARCAS.ojos + 0.0055, 0.1016], escala: 0.003 });
    poner(tubo([[l * 0.019, 1.705, 0.1022, 0.0026], [l * 0.036, 1.7105, 0.0978, ella ? 0.0032 : 0.0044], [l * 0.056, 1.704, 0.0865, 0.002]], fino ? 5 : 4, fino ? 4 : 2), ceja);
    poner(bola(8), tinte(c.piel, 0.95), { en: [l * 0.0935, 1.661, -0.004], escala: [0.012, 0.024, 0.016], giro: [0, l * 0.3, 0] }); // orejas
  }
  poner(funda([[1.631, 0.004, 0.004, 0, 0.104], [1.636, 0.013, 0.0125, 0, 0.1075], [1.65, 0.009, 0.011, 0, 0.106], [1.68, 0.005, 0.006, 0, 0.1025]], { n: fino ? 8 : 5, pasos: 1 }), tinte(c.piel, 0.97)); // nariz
  poner(tubo([[-0.026, MARCAS.boca + 0.005, 0.0885, 0.0016], [-0.013, MARCAS.boca - 0.0015, 0.0962, 0.0036], [0, MARCAS.boca - 0.003, 0.0982, 0.0042], [0.013, MARCAS.boca - 0.0015, 0.0962, 0.0036], [0.026, MARCAS.boca + 0.005, 0.0885, 0.0016]], fino ? 6 : 4, fino ? 8 : 4), labio);
  /* pelo con volumen */
  const vuelta = fino ? 30 : 16, filas = fino ? 10 : 6;
  if (ella) {
    poner(cabellera([[0, 0.96], [0.45, 1.1], [0.85, 1.42], [1.15, 1.72], [1.5, 1.8], [Math.PI, 1.7]], (a, u) => 0.021 + 0.007 * Math.sin(Math.min(1, u * 1.15) * Math.PI) - 0.004 * Math.exp(-((a - 0.28) ** 2) * 40) * (1 - u), vuelta, filas), c.pelo);
    // la melena cae por los lados y por atrás hasta los hombros; el cuello queda a la vista por delante
    poner(funda([[1.36, 0.052, 0.018, 0, -0.112], [1.375, 0.085, 0.03, 0, -0.108], [1.43, 0.106, 0.043, 0, -0.092], [1.5, 0.117, 0.058, 0, -0.068], [1.57, 0.121, 0.076, 0, -0.046], [1.63, 0.1225, 0.09, 0, -0.033], [1.68, 0.121, 0.1, 0, -0.026], [1.725, 0.108, 0.098, 0, -0.022], [1.755, 0.075, 0.075, 0, -0.02]], { n: vuelta, pasos: 1, pliegues: fino ? (u, a) => 1 + 0.028 * Math.sin(a * 13) * (1 - u * 0.6) : null }), c.pelo);
  } else {
    // más largo arriba y peinado hacia un lado; corto en las sienes y en la nuca
    poner(cabellera([[0, 1.0], [0.4, 1.06], [0.78, 1.3], [1.05, 1.5], [1.28, 1.98], [1.5, 1.98], [1.75, 1.78], [2.3, 2.25], [Math.PI, 2.35]], (a, u) => 0.007 + 0.017 * Math.max(0, 1 - Math.max(0, u - 0.35) * 1.5 * Math.min(1, Math.abs(a))) + 0.012 * Math.exp(-(((a + 0.25) / 0.55) ** 2)) * Math.sin(Math.min(1, u) * Math.PI), vuelta, filas), c.pelo);
  }

  /* brazos: nacen en el hombro y cuelgan */
  const g = ella ? 0.85 : 1, hombro = ella ? 0.168 : 0.19;
  const brazo = (l) => {
    const lado = (y) => l * (y > -0.06 ? -0.052 * ((y + 0.06) / 0.1) ** 1.6 : 0.014 * Math.min(1, (-0.06 - y) / 0.25)); // arriba se mete en el torso
    const Q = [], pon = (cortes, tono, o = {}) => Q.push({ geo: funda(cortes.map(([y, a, f, z = 0]) => [y, a * g, f * g, lado(y), z]), { n: ch, pasos: 1, ...o }), tono });
    if (abrigo) { pon([[0.04, 0.026, 0.05], [0.025, 0.05, 0.066], [-0.015, 0.065, 0.071], [-0.08, 0.065, 0.069], [-0.2, 0.057, 0.06], [-0.31, 0.053, 0.056, 0.004], [-0.42, 0.049, 0.051, 0.014], [-0.53, 0.044, 0.046, 0.03]], c.ropa); pon([[-0.515, 0.047, 0.049, 0.028], [-0.55, 0.046, 0.048, 0.034]], ribete, { pasos: 1 }); } else {
      pon([[0.034, 0.024, 0.045], [0.02, 0.046, 0.06], [-0.015, 0.059, 0.065], [-0.07, 0.06, 0.064], [-0.15, 0.056, 0.059], [-0.205, 0.056, 0.059]], c.ropa); pon([[-0.195, 0.0585, 0.0615], [-0.22, 0.0585, 0.0615], [-0.222, 0.05, 0.052]], ribete, { pasos: 1 });
    }
    const mano = [[-0.545, 0.0255, 0.0285, 0.034], [-0.572, 0.0225, 0.032, 0.039], [-0.598, 0.0205, 0.038, 0.045], [-0.63, 0.019, 0.04, 0.05], [-0.665, 0.017, 0.036, 0.056], [-0.7, 0.0135, 0.027, 0.06], [-0.714, 0.006, 0.012, 0.061]];
    pon([...(abrigo ? [[-0.5, 0.03, 0.032, 0.028]] : [[-0.15, 0.045, 0.047], [-0.24, 0.043, 0.045, 0.001], [-0.31, 0.039, 0.041, 0.004], [-0.37, 0.042, 0.043, 0.01], [-0.46, 0.036, 0.037, 0.021]]), ...mano], c.piel);
    const x = l * 0.015; Q.push({ geo: tubo([[x, -0.575, 0.068 * g, 0.012 * g], [x - l * 0.004, -0.612, 0.092 * g, 0.012 * g], [x - l * 0.006, -0.648, 0.1 * g, 0.009 * g]], fino ? 7 : 5, fino ? 5 : 3), tono: c.piel }); // pulgar
    return unir(Q).scale(s, s, s);
  };
  return { cuerpo: unir(P).scale(s, s, s), brazoI: brazo(-1), brazoD: brazo(1), hombro: [hombro * s, 1.425 * s] };
}

/** Cuerpo y brazos en una sola malla, para una persona que no se mueve. giro: cuánto se separan los brazos; adelante: cuánto se levantan */
export function personaQuieta({ separa = [0.1, 0.1], adelante = [0, 0], ...o } = {}, fino = FINO) {
  const p = persona(o, fino);
  return unir([{ geo: p.cuerpo }, { geo: p.brazoI, en: [-p.hombro[0], p.hombro[1], 0], giro: [-adelante[0], 0, -separa[0]] }, { geo: p.brazoD, en: [p.hombro[0], p.hombro[1], 0], giro: [-adelante[1], 0, separa[1]] }]);
}

const TELA = (K) => K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0, envMapIntensity: 0.9 }));
const telas = new WeakMap(); // el mismo material para todas las personas de una escena
export const telaDe = (K) => { if (!telas.has(K)) telas.set(K, TELA(K)); return telas.get(K); };

/** Persona lista para la escena: { g, brazoI, brazoD, alto }. Los brazos giran en el hombro (rotation.x / rotation.z). */
export function ponerPersona(K, { sombra = true, alto = 1.8, ...o } = {}) {
  const f = persona({ alto, ...o }), g = new THREE.Group(), material = telaDe(K), s = alto / 1.8, separa = o.quien === 'mujer' ? 0.13 : 0.08;
  g.add(K.malla(f.cuerpo, { material }));
  const [brazoI, brazoD] = [-1, 1].map((l) => { const b = new THREE.Group(); b.position.set(l * f.hombro[0], f.hombro[1], 0); b.rotation.z = l * separa; b.add(K.malla(l < 0 ? f.brazoI : f.brazoD, { material })); g.add(b); return b; });
  if (sombra) K.sombras([[0, 0.012 * s, 0.03 * s, 0.32 * s, 0.24 * s]], g);
  return { g, brazoI, brazoD, alto };
}

/* ---------- hombre o mujer: lo elige quien usa la app y vale para todas las escenas hasta que se cierra ---------- */
export const PERSONAS = [['mujer', 'Mujer'], ['hombre', 'Hombre']];
let elegida = 'mujer';
export const quienEs = () => elegida;
/** Las dos figuras ya armadas y una sola a la vista. poner(quien) cambia cuál se ve, sin crear ni borrar nada. */
export function pareja(K, opciones = {}) {
  const g = new THREE.Group(), dos = Object.fromEntries(PERSONAS.map(([quien]) => { const p = ponerPersona(K, { ...opciones, quien }); g.add(p.g); return [quien, p]; }));
  const poner = (quien) => { elegida = quien; for (const k in dos) dos[k].g.visible = k === quien; };
  poner(elegida);
  return { g, dos, poner, quien: quienEs };
}
