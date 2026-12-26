// La Tierra y los seres vivos: las piezas que van a los lados del gráfico, cada una sobre su propio pedestal (1.4.1).
//   - corteza: un bloque de tierra cortado limpio, con sus capas de roca, cantos suaves, minerales a la vista y suelo arriba.
//   - agua: un trozo de mar en una caja de vidrio: fondo de arena, peces, y la superficie que ondula sin salirse del borde.
//   - aire: un trozo de cielo del mismo tamaño: suelo con un árbol, y nubes bajas, medias y altas.
// Los tres miden lo mismo (ANCHO × FONDO × ALTO) para que se comparen de igual a igual. Son decorado: la cantidad la dicen las barras.
import * as THREE from 'three';
import { LIVIANO } from '../../dispositivo.js';
import { azar } from '../../arte3d.js';
import { unir, bloque, tubo, ruido, nube, rocas, arbol, terreno, TONO } from '../../paisaje.js';

const FINO = !LIVIANO;
export const ANCHO = 3.5, FONDO = 2.5, ALTO = 3.3, PEDESTAL = 0.36;
const _c = new THREE.Color();
const rgb = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };
const mezcla = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const frenar = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** contorno de un rectángulo de esquinas redondas: [[x, z, nx, nz], …], mirando desde arriba en el sentido en que las caras miran afuera */
export function contorno(w, d, r, n) {
  const A = w / 2 - r, B = d / 2 - r, out = [], arco = Math.max(3, Math.round(n / 10)), lados = [[A, B, 0], [-A, B, 1], [-A, -B, 2], [A, -B, 3]];
  lados.forEach(([cx, cz, q], i) => {
    for (let k = 0; k <= arco; k++) { const a = (q + k / arco) * Math.PI / 2; out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    const [sx, sz] = lados[(i + 1) % 4], a = (q + 1) * Math.PI / 2, x0 = cx + Math.cos(a) * r, z0 = cz + Math.sin(a) * r, x1 = sx + Math.cos(a) * r, z1 = sz + Math.sin(a) * r, m = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / ((w + d) * 2) * n));
    for (let k = 1; k < m; k++) out.push([x0 + (x1 - x0) * k / m, z0 + (z1 - z0) * k / m, Math.cos(a), Math.sin(a)]);
  });
  return out;
}
function forma(pos, idx, col) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
// una pared que sigue el contorno. filas: [[y | (x, z) → y, cuánto sale, color | (x, y, z) → color], …] de arriba a abajo
function pared(C, filas) {
  const pos = [], col = [], idx = [], n = C.length;
  filas.forEach(([y, sale, c]) => C.forEach(([x, z, nx, nz]) => { const h = typeof y === 'function' ? y(x, z) : y; pos.push(x + nx * sale, h, z + nz * sale); col.push(...(typeof c === 'function' ? c(x, h, z) : c)); }));
  for (let f = 0; f < filas.length - 1; f++) for (let i = 0; i < n; i++) { const a = f * n + i, b = f * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  return forma(pos, idx, col);
}
// la tapa: anillos desde el contorno hasta el centro, con relieve. alto(x, z, k): k = 0 en el borde, 1 al centro
function tapa(C, anillos, sale, alto, color) {
  const pos = [], col = [], idx = [], n = C.length;
  for (let j = 0; j <= anillos; j++) { const k = j / anillos, s = 1 - k; if (j === anillos) { const y = alto(0, 0, 1); pos.push(0, y, 0); col.push(...color(0, y, 0)); break; }
    C.forEach(([x, z, nx, nz]) => { const px = (x + nx * sale) * s, pz = (z + nz * sale) * s, y = alto(px, pz, k); pos.push(px, y, pz); col.push(...color(px, y, pz)); }); }
  for (let j = 0; j < anillos; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; if (j === anillos - 1) idx.push(a, anillos * n, b); else idx.push(a, a + n, b, b, a + n, b + n); }
  return forma(pos, idx, col);
}

/** Pedestal de museo: apoya en y = 0 y su cara de arriba queda en PEDESTAL. redondo: el de la persona; si no, del tamaño de los trozos */
export function pedestal(redondo = false, fino = FINO) {
  if (redondo) { const n = fino ? 48 : 28, torno = (p, tono) => ({ geo: new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n), tono }), H = PEDESTAL; return unir([torno([[1.5, 0], [1.5, 0.09], [1.46, 0.12]], '#8E97A6'), torno([[1.46, 0.12], [1.4, 0.12], [1.4, H - 0.05], [1.35, H], [1.34, H], [0, H]], '#CDD2DA')]); }
  const w = ANCHO + 0.6, d = FONDO + 0.6; return unir([{ geo: bloque(w + 0.16, 0.12, d + 0.16, 0.04), tono: '#8E97A6', en: [0, 0.06, 0] }, { geo: bloque(w, PEDESTAL - 0.1, d, 0.06), tono: '#CDD2DA', en: [0, 0.1 + (PEDESTAL - 0.1) / 2, 0] }]);
}

/* ---------- corteza ---------- */
// de arriba a abajo: [nombre, hasta qué alto baja, cuánto sobresale, color, cuánto varía]
export const CAPAS = [['suelo', 2.62, -0.01, '#6B5240', 0.1], ['arcilla', 2.24, 0.03, '#A9705A', 0.07], ['arenisca', 1.72, -0.02, '#D0AC78', 0.06], ['caliza', 1.3, 0.035, '#DCD3BC', 0.05], ['lutita', 0.92, -0.015, '#7C808A', 0.08], ['granito', 0.4, 0.03, '#B08F88', 0.2], ['basalto', 0, 0, '#4F525C', 0.1]];
export function corteza(fino = FINO) {
  const f = ruido(41), r = azar(5), C = contorno(ANCHO, FONDO, 0.24, fino ? 78 : 36), P = [], TECHO = 2.95;
  const limite = (y, k) => (x, z) => (y <= 0 ? 0 : y + 0.055 * x * (1 - k * 0.1) + 0.07 * f(x * 0.8 + k * 5, z * 0.8 + 3));
  const borde = (x, z) => TECHO + 0.05 * x + 0.05 * f(x * 1.4, z * 1.4 + 9);
  let arriba = borde;
  CAPAS.forEach(([, hasta, sale, hex, varia], k) => {
    const c = rgb(hex), abajo = limite(hasta, k), techo = arriba, tono = (x, y, z) => { const q = 1 + varia * (varia > 0.15 ? f(x * 7, y * 7 + z * 7) : 0.6 * f(x * 2.2, y * 9 + z * 2.2)); return c.map((v) => v * q); };
    const medio = (t) => (x, z) => techo(x, z) + (abajo(x, z) - techo(x, z)) * t;
    P.push({ geo: pared(C, fino ? [[techo, sale - 0.026, tono], [(x, z) => techo(x, z) - 0.035, sale, tono], [medio(0.5), sale + 0.006, tono], [(x, z) => abajo(x, z) + 0.03, sale, tono], [abajo, sale - 0.022, tono]] : [[techo, sale - 0.02, tono], [medio(0.5), sale, tono], [abajo, sale - 0.02, tono]]) });
    arriba = abajo;
  });
  // arriba: suelo con lomas suaves y roca que asoma en lo más alto
  const TIERRA = rgb('#7A5F48'), PASTO = rgb('#7F9A62'), ROCA = rgb('#9A938A'), lomas = (x, z, k) => borde(x, z) + frenar(k, 0, 0.55) * (0.12 + 0.17 * f(x * 1.1 + 4, z * 1.1) + 0.05 * f(x * 3, z * 3));
  P.push({ geo: tapa(C, fino ? 9 : 5, -0.045, lomas, (x, y, z) => mezcla(mezcla(TIERRA, PASTO, frenar(f(x * 1.6 + 2, z * 1.6), -0.15, 0.25)), ROCA, frenar(y - 0.05 * x, 3.13, 3.24))) });
  const alSuelo = (x, z) => lomas(x, z, 1 - Math.max(Math.abs(x) / (ANCHO / 2), Math.abs(z) / (FONDO / 2)));
  P.push({ geo: rocas({ lista: [[0, 0, 0.3, '#9C948A'], [0.34, 0.14, 0.18, '#B0A79B'], [-0.24, 0.22, 0.13, '#857D74']], semilla: 12 }, fino), en: [-0.62, alSuelo(-0.62, 0.1) - 0.05, 0.05] }, { geo: rocas({ lista: [[0, 0, 0.17, '#A89F93'], [0.2, 0.1, 0.1, '#8F877D']], semilla: 15 }, fino), en: [0.95, alSuelo(0.95, 0.45) - 0.03, 0.45] });
  // minerales que asoman en la cara de adelante y en los costados: cristales chicos en racimos
  for (const [x, y, lado, tono, cuantos] of [[-1.05, 1.02, 0, '#7FB3A0', 5], [0.72, 0.62, 0, '#D8B66A', 5], [1.18, 2.0, 0, '#C9D6E2', 4], [-0.3, 0.2, 0, '#A88BB8', 4], [0.2, 1.08, 1, '#7FB3A0', 4], [-0.5, 0.64, -1, '#D8B66A', 4]]) for (let k = 0; k < cuantos; k++) {
    const t = 0.05 + r() * 0.05, u = x + (r() - 0.5) * 0.36, v = y + (r() - 0.5) * 0.18; P.push({ geo: new THREE.OctahedronGeometry(t), tono, en: lado ? [lado * (ANCHO / 2 + 0.01), v, u] : [u, v, FONDO / 2 + 0.01], giro: [r() * 3, r() * 3, r() * 3], escala: [1, 1.35, 1] });
  }
  return unir(P);
}

/* ---------- agua y aire: una caja con su fondo pintado, que se ve por dentro ---------- */
const telon = (C, alto, tonos) => { const T = tonos.map(([y, hex]) => [y, rgb(hex)]); return pared(C, T.map(([y, c]) => [y * alto, -0.015, c])); };
const marco = (C, y, r, tono, n) => { const pos = C.filter((_, i) => i % n === 0).map(([x, z]) => new THREE.Vector3(x, y, z)); return { geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pos, true, 'centripetal'), pos.length * 2, r, 6, true), tono }; };
function pez(largo, tono) {
  const g = new THREE.SphereGeometry(1, 12, 8).scale(largo * 0.5, largo * 0.21, largo * 0.1), cola = new THREE.ConeGeometry(largo * 0.17, largo * 0.26, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.3);
  return [{ geo: g, tono }, { geo: cola, tono, en: [-largo * 0.55, 0, 0] }];
}
const mover = (piezas, en, giro) => { const u = unir(piezas); return { geo: u, en, giro: [0, giro, 0] }; };

/** Trozo de mar. Devuelve { g, agua }: agua es la superficie, que ondula con el reloj del ambiente */
export function mar(K, fino = FINO) {
  const g = new THREE.Group(), n = fino ? 70 : 40, C = contorno(ANCHO, FONDO, 0.24, n), D = contorno(ANCHO - 0.03, FONDO - 0.03, 0.23, n), f = ruido(8), H = ALTO - 0.22, r = azar(12);
  const fondoMar = (x, z, k) => 0.3 + 0.16 * f(x * 1.1, z * 1.1) + 0.1 * x * 0.4 + frenar(k, 0, 0.6) * 0.05 * f(x * 4, z * 4), ARENA = rgb('#DCC9A0'), HONDA = rgb('#B79F7C');
  const enFondo = (x, z) => fondoMar(x, z, 0.5), P = [{ geo: tapa(D, fino ? 7 : 4, -0.02, fondoMar, (x, y) => mezcla(HONDA, ARENA, frenar(y, 0.2, 0.42))) }, { geo: pared(D, [[(x, z) => fondoMar(x, z, 0), -0.02, ARENA], [0.02, -0.02, HONDA]]) },
    { geo: rocas({ lista: [[0, 0, 0.26, '#7D8791'], [0.32, 0.1, 0.16, '#96A0A8'], [-0.26, 0.14, 0.12, '#6C767F']], semilla: 6 }, fino), en: [-0.95, enFondo(-0.95, 0.2) - 0.05, 0.2] }];
  for (let k = 0; k < (fino ? 9 : 6); k++) { const x = 0.55 + (r() - 0.5) * 1.1, z = -0.1 + (r() - 0.5) * 0.9, h = 0.55 + r() * 0.65, y = enFondo(x, z), s = (r() - 0.5) * 0.3; P.push({ geo: tubo([[x, y - 0.05, z, 0.035], [x + s, y + h * 0.4, z, 0.045], [x - s * 0.6, y + h * 0.75, z, 0.032], [x + s * 0.5, y + h, z, 0.006]], 5, fino ? 9 : 5), tono: k % 2 ? '#4F9A72' : '#6BAE7C' }); }
  for (const [x, y, z, q, tono, giro] of [[-0.55, 1.72, 0.45, 0.52, '#F0C27A', 0.25], [0.35, 2.15, 0.1, 0.4, '#F0C27A', 0.1], [0.95, 1.45, 0.55, 0.34, '#E9EEF2', Math.PI - 0.3], [-1.1, 1.15, -0.2, 0.32, '#E9EEF2', Math.PI + 0.2], [-0.1, 1.2, -0.4, 0.28, '#E9EEF2', Math.PI]]) P.push(mover(pez(q, tono), [x, y, z], giro));
  K.malla(unir(P), { padre: g });
  // el fondo de la caja, opaco y visto por dentro, da el azul que se hace más hondo; adelante, solo un vidrio de agua clara
  const dentro = K.guardar(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false }));
  K.malla(telon(D, H, [[1, '#8FD6EA'], [0.82, '#5DBBDD'], [0.55, '#2F8FC6'], [0.25, '#1C68A6'], [0, '#174F86']]), { padre: g, material: dentro });
  const claro = K.guardar(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }));
  const vidrio = K.malla(telon(C, H, [[1, '#BFEAF5'], [0.6, '#5FB4DC'], [0, '#1F5F9C']]), { padre: g, material: claro }); vidrio.renderOrder = 2;
  const agua = K.agua({ tono: '#4FB4DA', opacidad: 0.78, ola: 0.045, forma: { ancho: ANCHO - 0.06, fondo: FONDO - 0.06, orilla: 0.2 }, en: [0, H - 0.05, 0], padre: g });
  // borde terminado: canto de vidrio arriba y zócalo abajo
  K.malla(unir([marco(C, H + 0.05, 0.035, '#E3F1F6', fino ? 1 : 2), { geo: pared(C, [[H + 0.05, 0.012, rgb('#CFE6EF')], [H - 0.09, 0.012, rgb('#CFE6EF')]]) }, marco(C, 0.03, 0.045, '#5E7F96', fino ? 1 : 2)]), { padre: g, brillo: true });
  return { g, agua };
}

/** Trozo de cielo, del mismo tamaño que el de mar */
export function cielo(K, fino = FINO) {
  const g = new THREE.Group(), n = fino ? 70 : 40, C = contorno(ANCHO, FONDO, 0.24, n), D = contorno(ANCHO - 0.03, FONDO - 0.03, 0.23, n), f = ruido(3), H = ALTO;
  const lomas = (x, z) => 0.3 + 0.13 * f(x * 0.9 + 2, z * 0.9) + 0.12 * frenar(-z, 0, 1.1), e = 0.25; // el suelo se arma en grande y se achica
  const suelo = terreno({ ancho: (ANCHO - 0.06) / e, fondo: (FONDO - 0.06) / e, radio: 0.23 / e, bisel: 0.1, celda: fino ? 0.95 : 1.7, relieve: (x, z) => lomas(x * e, z * e) / e, tono: (x, z) => mezcla(rgb(TONO.pasto), rgb(TONO.pastoOscuro), frenar(f(x * 0.3, z * 0.3), -0.2, 0.4)), capas: [[0.55, TONO.tierra], [0.04, TONO.roca]] }, fino);
  K.malla(unir([{ geo: suelo, escala: e }, { geo: arbol({}, fino), en: [-0.95, lomas(-0.95, 0.15) - 0.02, 0.15], escala: 0.3 }, { geo: arbol({ semilla: 9 }, false), en: [-0.55, lomas(-0.55, -0.3) - 0.02, -0.3], escala: 0.22 }, { geo: arbol({ tipo: 'pino' }, false), en: [1.05, lomas(1.05, -0.2) - 0.02, -0.2], escala: 0.26 },
    // nubes: cúmulos abajo, una capa al medio y cirros arriba, cada una más plana y más alta que la anterior
    { geo: nube({ semilla: 21 }, fino), en: [0.55, 1.18, 0.15], escala: [0.36, 0.34, 0.34] }, { geo: nube({ semilla: 5 }, false), en: [-0.85, 1.66, -0.25], escala: [0.27, 0.22, 0.27] }, { geo: nube({ semilla: 14 }, false), en: [0.35, 2.2, -0.45], escala: [0.42, 0.11, 0.3] },
    ...[[-0.9, 2.72, 0.05, 0.6], [-0.2, 2.86, -0.3, 0.75], [0.85, 2.76, -0.05, 0.55]].map(([x, y, z, l]) => ({ geo: tubo([[x - l / 2, y, z, 0.006], [x - l * 0.2, y + 0.035, z, 0.035], [x + l * 0.2, y + 0.02, z, 0.03], [x + l / 2, y + 0.09, z, 0.005]], 6, fino ? 10 : 5), tono: '#F4F8FC', escala: 1 }))]), { padre: g });
  const dentro = K.guardar(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false }));
  K.malla(telon(D, H, [[1, '#3F7FBE'], [0.78, '#5E9FD6'], [0.5, '#93C5E8'], [0.22, '#CFE6F5'], [0, '#E6F2FA']]), { padre: g, material: dentro });
  const claro = K.guardar(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }));
  const vidrio = K.malla(telon(C, H, [[1, '#BBDDF4'], [0, '#EAF5FC']]), { padre: g, material: claro }); vidrio.renderOrder = 2;
  K.malla(unir([marco(C, H, 0.035, '#E6EFF7', fino ? 1 : 2), marco(C, 0.03, 0.045, '#6F87A0', fino ? 1 : 2)]), { padre: g, brillo: true });
  return { g };
}
