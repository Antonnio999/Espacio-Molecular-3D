// Piel pareja (1.4.1): cuerpos de animales de una sola superficie suave, sin costuras entre la panza, el cuello y las patas.
//   - Un cuerpo se describe con huesos que engordan y se funden entre sí; piel() lo envuelve con una malla.
//   - pintar() recorta la malla justo por el borde de una mancha: el borde sale limpio de cerca y de lejos, sin imágenes.
// Son cuentas puras, sin navegador: se revisan en tools/pruebas/arte3d.mjs.
import * as THREE from 'three';

/** Junta dos formas con una transición suave de ancho k */
const fundir = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/**
 * huesos: [[[x, y, z, grosor], [x, y, z, grosor], ancho, cuánto se funde], …] → campo(x, y, z): la distancia a la piel, negativa adentro.
 * Cada hueso va de un punto al otro y cambia de grosor; ancho: cuánto más ancho que alto es (en z).
 */
export function cuerpo(huesos, k = 0.1) {
  const H = huesos.map(([[ax, ay, az, ra], [bx, by, bz, rb], w = 1, u = k]) => { const dx = bx - ax, dy = by - ay, dz = (bz - az) / w; return { ax, ay, az, ra, dx, dy, dz, dr: rb - ra, w, u, l: 1 / (dx * dx + dy * dy + dz * dz || 1) }; });
  return (x, y, z) => {
    let d = 1e3;
    for (let i = 0; i < H.length; i++) {
      const h = H[i], px = x - h.ax, py = y - h.ay, pz = (z - h.az) / h.w; let t = (px * h.dx + py * h.dy + pz * h.dz) * h.l; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const a = px - h.dx * t, b = py - h.dy * t, c = pz - h.dz * t, q = Math.sqrt(a * a + b * b + c * c) - h.ra - h.dr * t;
      d = i ? fundir(d, q, h.u) : q;
    }
    return d;
  };
}

const ESQ = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, i >> 2]);
const LADOS = ESQ.flatMap((a, i) => [1, 2, 4].filter((b) => !(i & b)).map((b) => [i, i | b]));
/** Envuelve un campo con una malla pareja. min, max: la caja donde está; celda: el tamaño de cada cuadrito */
export function piel(campo, { min, max, celda }) {
  const n = min.map((a, e) => Math.ceil((max[e] - a) / celda) + 1), en = (i, j, k) => i + n[0] * (j + n[1] * k);
  const S = new Float32Array(n[0] * n[1] * n[2]), quien = new Int32Array(S.length).fill(-1), pos = [], nor = [], idx = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) S[en(i, j, k)] = campo(min[0] + i * celda, min[1] + j * celda, min[2] + k * celda);
  const E = celda * 0.05, rumbo = ([x, y, z]) => [campo(x + E, y, z) - campo(x - E, y, z), campo(x, y + E, z) - campo(x, y - E, z), campo(x, y, z + E) - campo(x, y, z - E)].map((q) => q / (2 * E));
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const v = ESQ.map(([a, b, c]) => S[en(i + a, j + b, k + c)]), dentro = v.filter((q) => q < 0).length;
    if (!dentro || dentro === 8) continue;
    const p = [0, 0, 0]; let m = 0;
    for (const [a, b] of LADOS) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); m++; for (let e = 0; e < 3; e++) p[e] += ESQ[a][e] + (ESQ[b][e] - ESQ[a][e]) * t; }
    const q = [i, j, k].map((c, e) => min[e] + (c + p[e] / m) * celda);
    let g = rumbo(q);
    for (let vuelta = 0; vuelta < 2; vuelta++) { // se arrima a la superficie de verdad
      const d = campo(...q), l = g[0] ** 2 + g[1] ** 2 + g[2] ** 2 || 1, paso = Math.max(-0.5, Math.min(0.5, d / l / celda)) * celda;
      for (let e = 0; e < 3; e++) q[e] -= g[e] * paso;
      g = rumbo(q);
    }
    const l = Math.hypot(...g) || 1;
    quien[en(i, j, k)] = pos.length / 3; pos.push(...q); nor.push(g[0] / l, g[1] / l, g[2] / l);
  }
  const lejos = (a, b) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) for (let e = 0; e < 3; e++) {
    const c = [i, j, k], a = (e + 1) % 3, b = (e + 2) % 3; if (!c[a] || !c[b]) continue;
    const d = [...c]; d[e]++; const s = S[en(...c)] < 0; if (s === S[en(...d)] < 0) continue;
    const Q = [[1, 1], [0, 1], [0, 0], [1, 0]].map(([u, w]) => { const t = [...c]; t[a] -= u; t[b] -= w; return quien[en(...t)]; });
    if (!s) Q.reverse();
    if (Q.some((x) => x < 0)) continue;
    if (lejos(Q[0], Q[2]) <= lejos(Q[1], Q[3])) idx.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]); else idx.push(Q[1], Q[2], Q[3], Q[1], Q[3], Q[0]);
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setIndex(idx);
  return G;
}

/** Pinta una malla por zonas: base es el color de todo y cada mancha { f, tono } pinta donde f(x, y, z) > 0, con el borde recortado */
export function pintar(g, base, manchas) {
  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  let P = Array.from(g.attributes.position.array), N = Array.from(g.attributes.normal.array), I = Array.from(g.index.array);
  const b0 = rgb(base); let C = Array.from({ length: P.length }, (_, i) => b0[i % 3]);
  for (const { f, tono } of manchas) {
    const T = rgb(tono), v = Array.from({ length: P.length / 3 }, (_, i) => f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])), P2 = [], N2 = [], C2 = [], I2 = [], ya = new Map();
    const poner = (k, p, q, c, pinta) => { if (ya.has(k)) return ya.get(k); const i = P2.length / 3; P2.push(...p); N2.push(...q); C2.push(...(pinta ? T : c)); ya.set(k, i); return i; };
    const tres = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]], punto = (i, d) => poner(`${i}${d}`, tres(P, i), tres(N, i), tres(C, i), d);
    const corte = (i, j, d) => { // dónde cruza el borde el lado i–j: se afina partiendo por la mitad
      const [a, b] = i < j ? [i, j] : [j, i], k = `${a}-${b}${d}`; if (ya.has(k)) return ya.get(k);
      const A = tres(P, a), B = tres(P, b), en = (t) => A.map((x, e) => x + (B[e] - x) * t); let t0 = 0, t1 = 1; const s = v[a] > 0;
      for (let q = 0; q < 7; q++) { const t = (t0 + t1) / 2; if (f(...en(t)) > 0 === s) t0 = t; else t1 = t; }
      const t = (t0 + t1) / 2, n = tres(N, a).map((x, e) => x + (N[b * 3 + e] - x) * t), l = Math.hypot(...n) || 1;
      return poner(k, en(t), n.map((x) => x / l), tres(C, a).map((x, e) => x + (C[b * 3 + e] - x) * t), d);
    };
    for (let t = 0; t < I.length; t += 3) {
      const Q = [I[t], I[t + 1], I[t + 2]], D = Q.map((i) => v[i] > 0), u = D[0] + D[1] + D[2];
      if (u === 0 || u === 3) { I2.push(...Q.map((i) => punto(i, u === 3))); continue; }
      const o = D.findIndex((d) => d === (u === 1)), [a, b, c] = [Q[o], Q[(o + 1) % 3], Q[(o + 2) % 3]], d = u === 1; // a: el que quedó solo de su lado
      I2.push(punto(a, d), corte(a, b, d), corte(a, c, d), corte(a, b, !d), punto(b, !d), punto(c, !d), corte(a, b, !d), punto(c, !d), corte(a, c, !d));
    }
    P = P2; N = N2; C = C2; I = I2;
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I);
  g.dispose();
  return G;
}
