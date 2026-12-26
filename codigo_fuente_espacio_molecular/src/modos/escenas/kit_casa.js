// Las piezas de La casa, fundidas en pocas mallas: el cascarón entero es una, los muros otra, cada aparato una (más lo que se enciende),
// y los bornes, las palancas y los puntos que corren por los cables van de una sola vez. Así la casa se dibuja con pocas llamadas.
// Las medidas que la prueba revisa (dónde se apoya cada cosa) vienen de casa_datos.js.
import * as THREE from 'three';
import { juntar, juntarTonos, cajita, copias, matMadera } from '../../piezas.js';
import * as CD from './casa_datos.js';

const caja = (w, a, d) => new THREE.BoxGeometry(w, a, d);
const cil = (r, alto, n = 20, rb = r) => new THREE.CylinderGeometry(r, rb, alto, n, 1);
const T = { muro: '#CDBFA6', losa: '#D9CDB8', teja: '#C4513F', tejaClara: '#DB6B55', blanco: '#F3F5F8', gris: '#97A2B2', oscuro: '#28303F', madera: '#C89B6A', hoja: '#FFFFFF', cielo: '#A9D8F5' };

/* ---------- el cascarón ---------- */
const ANCHO = CD.CASA_X[1] - CD.CASA_X[0], MEDIO = (CD.CASA_X[0] + CD.CASA_X[1]) / 2, HONDO = CD.PROF[1] - CD.PROF[0], Z0 = (CD.PROF[0] + CD.PROF[1]) / 2;
const ventana = (x, y, w, a) => [
  [[caja(w, a, 0.04), [x, y, -1.08]], T.cielo],
  ...[[0, a / 2, w + 0.16, 0.1], [0, -a / 2, w + 0.3, 0.12], [-w / 2, 0, 0.1, a], [w / 2, 0, 0.1, a], [0, 0, 0.06, a], [0, 0, w, 0.06]].map(([dx, dy, an, al]) => [[caja(an, al, 0.09), [x + dx, y + dy, -1.06]], T.hoja]),
];

/** Pisos, tabiques, techo y muebles: todo lo que nunca cambia, en una malla */
export function geoCascaron(palancas) {
  const faldon = Math.hypot(ANCHO / 2 + 0.2, 1.3), sube = Math.atan2(1.3, ANCHO / 2 + 0.2), P = [];
  const pon = (tono, geo, en, giro) => P.push([[geo, en, giro], tono]);
  pon(T.losa, cajita(CD.CASA_X[1] + 4.4, 0.16, HONDO, 0.04), [(CD.CASA_X[1] - 4.4) / 2, 0.6, Z0]); // entre los dos pisos
  pon(T.losa, cajita(ANCHO + 0.12, 0.16, HONDO, 0.04), [MEDIO, 3.86, Z0]);
  [[CD.CASA_X[0] - 0.02, 7.4, 0.14, 0.2], [-4.4, 7.2, 0.14, 0.2], [1.6, 3.2, 0.12, 2.2], [CD.CASA_X[1] + 0.02, 7.4, 0.14, 0.2]].forEach(([x, alto, an, y]) => pon(T.muro, caja(an, alto, 0.8), [x, y, -0.95]));
  // el techo a dos aguas, con su cumbrera y la chimenea
  [-1, 1].forEach((l) => {
    pon(T.teja, cajita(faldon, 0.2, HONDO + 0.1, 0.05), [MEDIO + l * (ANCHO / 4 + 0.1), 4.59, Z0], [0, 0, -l * sube]);
    pon(T.tejaClara, cajita(faldon, 0.09, 0.09, 0.03), [MEDIO + l * (ANCHO / 4 + 0.1), 4.61, CD.PROF[1] + 0.06], [0, 0, -l * sube]);
  });
  pon(T.tejaClara, cil(0.13, HONDO + 0.16, 12), [MEDIO, 5.28, Z0], [Math.PI / 2, 0, 0]);
  pon('#B7694F', caja(0.62, 1, 0.62), [5.3, 4.86, -0.55]); pon(T.losa, cajita(0.8, 0.14, 0.8, 0.04), [5.3, 5.4, -0.55]);
  // la ventanita redonda del entretecho y las ventanas del segundo piso
  pon(T.cielo, cil(0.24, 0.04, 24), [MEDIO, 4.86, CD.PROF[1] - 0.02], [Math.PI / 2, 0, 0]); pon(T.hoja, new THREE.TorusGeometry(0.25, 0.045, 8, 24), [MEDIO, 4.86, CD.PROF[1]]);
  P.push(...ventana(0.45, 2.35, 1.25, 1.2), ...ventana(7.2, 2.45, 1.4, 1.2));
  // la cama, con su respaldo, y el mesón con sus puertas
  pon('#7C62D6', cajita(2.3, 0.34, 0.95, 0.1), [-2.9, 1.0, 0.1]); pon(T.madera, cajita(2.4, 0.18, 1, 0.04), [-2.9, 0.77, 0.1]); pon(T.madera, cajita(0.14, 0.95, 1, 0.05), [-4.12, 1.15, 0.1]); pon(T.blanco, cajita(0.55, 0.2, 0.75, 0.08), [-3.65, 1.25, 0.1]);
  pon('#66717F', cajita(4.3, 0.18, 1.5, 0.05), [3.95, -2.25, -0.2]); pon('#EAF0F3', caja(4.2, 0.98, 1.3), [3.95, -2.85, -0.3]);
  [2.55, 3.95, 5.35].forEach((x) => { pon('#C7E3D3', cajita(1.3, 0.82, 0.06, 0.025), [x, -2.86, 0.36]); pon(T.gris, caja(0.34, 0.05, 0.05), [x, -2.55, 0.42]); });
  // el tablero, las cajas de sus palancas, el aro del medidor y la barra de tierra
  pon('#B9C6DA', cajita(2.75, 4.75, 0.3, 0.08), [CD.X_TABLERO, -0.32, CD.Z_MURO + 0.15]);
  palancas.forEach((y) => pon(T.oscuro, cajita(0.56, 0.78, 0.16, 0.05), [CD.X_PALANCA, y, -0.78]));
  pon(T.oscuro, new THREE.TorusGeometry(0.53, 0.06, 8, 32), [CD.MEDIDOR[0], CD.MEDIDOR[1], CD.Z_MURO + 0.5]); pon(T.oscuro, cil(0.53, 0.42, 28), [CD.MEDIDOR[0], CD.MEDIDOR[1], CD.Z_MURO + 0.21], [Math.PI / 2, 0, 0]);
  pon('#2E9E4B', cajita(1.35, 0.16, 0.2, 0.04), [CD.X_BARRA, -2.95, CD.Z_MURO + 0.1]);
  return juntarTonos(P);
}
/** Un color por zona, y el frontón bajo el techo. Aparte del cascarón: se ponen translúcidos al mirar la casa desde atrás */
export function geoMuros() {
  const zona = (x0, x1, y0, y1, tono) => [[caja(x1 - x0, y1 - y0, 0.3), [(x0 + x1) / 2, (y0 + y1) / 2, -1.25]], tono];
  // el frontón cierra el entretecho por delante y por detrás
  const fronton = () => new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(CD.CASA_X[0], 3.8), new THREE.Vector2(CD.CASA_X[1], 3.8), new THREE.Vector2(MEDIO, 5.18)]));
  return juntarTonos([
    zona(CD.CASA_X[0], -4.4, -3.4, 3.8, '#C9DCFA'), zona(-4.4, 1.6, -3.4, 0.6, '#FFDDA3'), zona(1.6, CD.CASA_X[1], -3.4, 0.6, '#BFECCB'),
    zona(-4.4, 1.6, 0.6, 3.8, '#D9C9FB'), zona(1.6, CD.CASA_X[1], 0.6, 3.8, '#B5E1FB'), [[fronton(), [0, 0, CD.PROF[1] - 0.05]], '#FFE9C9'], [[fronton(), [0, 0, -1.3]], '#FFE9C9'],
  ]);
}
export const ponerSuelo = (tl) => tl.malla(tl.guardar(cajita(ANCHO + 0.3, 0.24, HONDO, 0.06)), matMadera(tl, '#D9AE7C'), MEDIO, CD.Y_SUELO - 0.12, Z0);

/* ---------- aparatos: el cuerpo de cada uno, respecto de su grupo ---------- */
export const CUERPOS = {
  // la lámpara cuelga de su soquete: el palo llega hasta el techo de su pieza (techo = altura del techo respecto de la lámpara)
  lampara: (techo) => juntarTonos([[[cil(0.035, techo - 0.49, 8), [0, (techo + 0.49) / 2, 0]], T.oscuro], [[cil(0.17, 0.26, 16), [0, 0.36, 0]], T.gris], [[cil(0.16, 0.05, 16), [0, techo - 0.025, 0]], T.oscuro]]),
  tv: () => juntarTonos([[[cajita(2.2, 1.35, 0.18, 0.05), [0, 0.1, 0]], T.oscuro], [[caja(0.2, 0.3, 0.25), [0, -0.72, 0]], T.oscuro], [[cajita(2.4, 0.18, 1.1, 0.05), [0, -0.93, 0]], T.madera],
    ...[-1, 1].map((l) => [[caja(0.18, 0.38, 0.8), [l, -1.06, 0]], T.madera])]),
  estufa: () => juntarTonos([[[cajita(1.2, 1.35, 0.6, 0.1), [0, -0.05, 0]], '#34405A'], [[caja(1.04, 1.12, 0.03), [0, -0.04, 0.3]], '#1B2231'], [[cil(0.07, 0.05, 14), [0.42, 0.655, 0.1]], T.gris]]),
  barras: () => juntar([0, 1, 2].map((i) => [cil(0.08, 0.95, 12), [0, -0.4 + i * 0.36, 0.36], [0, 0, Math.PI / 2]])),
  hervidor: () => juntar([[new THREE.LatheGeometry([[0, -0.575], [0.52, -0.575], [0.53, -0.5], [0.47, -0.1], [0.38, 0.34], [0.34, 0.41], [0, 0.44]].map(([x, y]) => new THREE.Vector2(x, y)), 28)], [cil(0.05, 0.34, 10, 0.12), [-0.46, 0.14, 0], [0, 0, 0.75]]]),
  asa: () => juntarTonos([[[new THREE.TorusGeometry(0.32, 0.06, 8, 24), [0.46, 0, 0]], T.oscuro], [[new THREE.SphereGeometry(0.08, 12, 8), [0, 0.49, 0]], T.oscuro], [[cil(0.55, 0.07, 28), [0, -0.53, 0]], T.oscuro]]),
  micro: () => juntarTonos([[[cajita(1.8, 1.02, 0.9, 0.08), [0, 0, 0]], T.blanco], [[caja(0.34, 0.78, 0.05), [0.65, 0, 0.46]], '#5B6677'], ...[0.2, 0, -0.2].map((y) => [[cil(0.07, 0.05, 12), [0.65, y, 0.5], [Math.PI / 2, 0, 0]], T.blanco])]),
  refri: () => juntarTonos([[[cajita(1.6, 3.45, 1.2, 0.1), [0, -0.1, 0]], T.blanco], [[caja(1.61, 0.05, 1.21), [0, 0.55, 0]], T.gris], [[cajita(0.09, 0.7, 0.09, 0.03), [-0.55, 1.05, 0.66]], T.gris], [[cajita(0.09, 1.05, 0.09, 0.03), [-0.55, -0.25, 0.66]], T.gris]]),
  lavadora: () => juntarTonos([[[cajita(1.35, 1.25, 1.1, 0.08), [0, -0.12, 0]], T.blanco], [[caja(1.2, 0.18, 0.04), [0, 0.37, 0.55]], '#C9D5E4'], [[cil(0.06, 0.06, 12), [0.45, 0.37, 0.58], [Math.PI / 2, 0, 0]], '#1E6BFF'],
    [[new THREE.TorusGeometry(0.4, 0.07, 8, 32), [0, -0.18, 0.56]], T.gris]]),
  tambor: () => juntarTonos([[[cil(0.38, 0.04, 28), [0, 0, 0], [Math.PI / 2, 0, 0]], '#234A78'], ...[0, 1, 2].map((i) => [[caja(0.3, 0.1, 0.05), [Math.cos(i * 2.094) * 0.18, Math.sin(i * 2.094) * 0.18, 0.03], [0, 0, i * 2.094]], '#6FBCF2'])]),
};

/* ---------- cables ---------- */
// el recorrido con cada esquina redondeada (una curva corta de 4 puntos): los tramos derechos no gastan caras
function redondear(pts, r = 0.14) {
  const V = pts.map((p) => new THREE.Vector3(...p)).filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > 1e-6), out = [V[0]];
  for (let i = 1; i < V.length - 1; i++) {
    const v = V[i], a = V[i - 1].clone().sub(v), b = V[i + 1].clone().sub(v), la = a.length(), lb = b.length();
    if (a.dot(b) / (la * lb) < -0.98) { out.push(v); continue; } // va derecho
    a.multiplyScalar(Math.min(r, la / 2.2) / la); b.multiplyScalar(Math.min(r, lb / 2.2) / lb);
    for (const t of [0, 0.3, 0.7, 1]) out.push(v.clone().addScaledVector(a, (1 - t) * (1 - t)).addScaledVector(b, t * t));
  }
  out.push(V[V.length - 1]);
  return out;
}
/** Un cable por sus puntos: un anillo de caras en cada punto, sin torcerse */
export function geoCable(puntos, radio, lados = 7) {
  const P = redondear(puntos), pos = [], nor = [], idx = [], t = new THREE.Vector3(), antes = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion();
  P.forEach((p, i) => {
    t.set(0, 0, 0);
    if (i) t.add(b.copy(p).sub(P[i - 1]).normalize());
    if (i < P.length - 1) t.add(b.copy(P[i + 1]).sub(p).normalize());
    t.normalize();
    if (!i) n.set(Math.abs(t.z) < 0.9 ? 0 : 1, 0, Math.abs(t.z) < 0.9 ? 1 : 0).addScaledVector(t, -t.z * (Math.abs(t.z) < 0.9 ? 1 : 0) - t.x * (Math.abs(t.z) < 0.9 ? 0 : 1)).normalize();
    else n.applyQuaternion(q.setFromUnitVectors(antes, t)).normalize();
    antes.copy(t); b.crossVectors(t, n);
    for (let k = 0; k < lados; k++) {
      const a = k / lados * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), x = n.x * c + b.x * s, y = n.y * c + b.y * s, z = n.z * c + b.z * s;
      pos.push(p.x + x * radio, p.y + y * radio, p.z + z * radio); nor.push(x, y, z);
      if (i) { const u = (i - 1) * lados + k, w = (i - 1) * lados + (k + 1) % lados; idx.push(u, w, u + lados, w, w + lados, u + lados); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
export const geoBornes = (lugares, r = 0.055) => juntar(lugares.map((p) => [new THREE.IcosahedronGeometry(r, 1), p]));

/* ---------- los puntos que corren por los cables: todos en una malla, con el color de cada cable ---------- */
export function corrientes(tl, material, tope) {
  const c = copias(tl.guardar, new THREE.IcosahedronGeometry(1, 1), material, tope, tl.raiz), vivos = Array.from({ length: tope }, () => [0, 0, 0, 0]), tono = new Array(tope).fill(null), _c = new THREE.Color();
  for (let i = 0; i < tope; i++) c.malla.setColorAt(i, _c);
  let n = 0;
  return {
    malla: c.malla,
    empezar() { n = 0; },
    punto(x, y, z, r, color) {
      if (n >= tope) return;
      const v = vivos[n]; v[0] = x; v[1] = y; v[2] = z; v[3] = r;
      if (tono[n] !== color) { tono[n] = color; c.malla.setColorAt(n, _c.set(color)); c.malla.instanceColor.needsUpdate = true; }
      n++;
    },
    listo() { c.poner((i) => (i < n ? vivos[i] : null)); },
  };
}
