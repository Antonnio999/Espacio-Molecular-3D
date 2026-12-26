// Casillas de una tabla periódica dibujadas en una sola textura (el atlas). La misma jerarquía en todas las tablas 3D: el símbolo
// manda, el número atómico va arriba a la izquierda y el nombre aparece solo cuando hay lugar para leerlo.
import * as THREE from 'three';
import { tema3D } from '../graficos.js';

const FUENTE = 'Nunito, system-ui, sans-serif';
export const letra = (g, peso, px) => { g.font = `${peso} ${px}px ${FUENTE}`; };
/** Escribe un texto achicándolo si no cabe en `ancho` */
export function escribir(g, t, x, y, ancho, peso, px, minimo = 8) {
  letra(g, peso, px);
  const w = g.measureText(t).width;
  if (w > ancho) letra(g, peso, Math.max(minimo, px * ancho / w));
  g.fillText(t, x, y);
}
export function recuadro(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// nivel de detalle según cuántos píxeles mide la casilla en la pantalla: 0 solo el símbolo, 1 con su número, 2 con su nombre
export const DETALLE = [0, 30, 74];
export function detalleDe(px, antes = 0) {
  for (let d = 2; d > 0; d--) if (px >= DETALLE[d] * (antes >= d ? 0.92 : 1)) return d;
  return 0;
}
/** El número, el símbolo y el nombre de un elemento en un rectángulo de w × h */
export function pintarCasilla(g, e, w, h, detalle) {
  const alta = h > w * 1.3, m = w * 0.08;
  g.textBaseline = 'middle';
  if (detalle === 0) {
    g.textAlign = 'center';
    if (alta) escribir(g, String(e.z), w / 2, h * 0.24, w * 0.86, 700, w * 0.42);
    escribir(g, e.s, w / 2, h * (alta ? 0.63 : 0.53), w * 0.94, 900, w * (alta ? 0.76 : 0.72));
    return;
  }
  g.textAlign = 'left';
  escribir(g, String(e.z), m, h * (alta ? 0.13 : 0.17), w * 0.8, 800, w * (detalle === 1 ? 0.27 : 0.19));
  g.textAlign = 'center';
  escribir(g, e.s, w / 2, h * (detalle === 1 ? 0.62 : 0.52), w * 0.9, 900, w * (detalle === 1 ? 0.6 : 0.5));
  if (detalle === 2) escribir(g, e.n, w / 2, h * 0.83, w - m * 2, 700, w * 0.145);
}

/** Un atlas con n casillas de w × h. dibujar(g, i, w, h) pinta cada una; uv(i) dice dónde quedó [u0, v0, u1, v1] */
export function crearAtlas({ n, w, h, cols, escala = 1, dibujar }) {
  const cv = document.createElement('canvas'), filas = Math.ceil(n / cols);
  cv.width = Math.ceil(cols * w * escala); cv.height = Math.ceil(filas * h * escala);
  const g = cv.getContext('2d');
  g.scale(escala, escala);
  for (let i = 0; i < n; i++) {
    g.save();
    g.translate((i % cols) * w + 3, Math.floor(i / cols) * h + 3);
    dibujar(g, i, w - 6, h - 6);
    g.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export const uvDe = (i, { cols, w, h, n }) => {
  const W = cols * w, H = Math.ceil(n / cols) * h, x = (i % cols) * w + 3, y = Math.floor(i / cols) * h + 3;
  return [x / W, 1 - (y + h - 6) / H, (x + w - 6) / W, 1 - y / H];
};
/** Todas las tapas en una sola malla: 4 puntos por casilla. poner(i, x, y, z) mueve la suya */
export function tapasJuntas(n, ancho, hondo, uv, material) {
  const pos = new Float32Array(n * 12), uvs = new Float32Array(n * 8), idx = [];
  for (let i = 0; i < n; i++) {
    const [u0, v0, u1, v1] = uv(i), b = i * 4;
    uvs.set([u0, v1, u1, v1, u0, v0, u1, v0], i * 8);
    idx.push(b, b + 2, b + 1, b + 2, b + 3, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); geo.setIndex(idx);
  const malla = new THREE.Mesh(geo, material);
  malla.frustumCulled = false; malla.raycast = () => {}; malla.renderOrder = 1;
  return {
    malla,
    poner(i, x, y, z) {
      const a = ancho / 2, h = hondo / 2;
      pos.set([x - a, y, z - h, x + a, y, z - h, x - a, y, z + h, x + a, y, z + h], i * 12);
      geo.attributes.position.needsUpdate = true;
    },
  };
}

/** Los colores de la interfaz en la paleta puesta: sobre --sup y --sup2 el texto ya cumple el contraste */
export function coloresUI() {
  const c = getComputedStyle(document.documentElement), v = (k) => c.getPropertyValue(k).trim();
  return { sup: v('--sup'), sup2: v('--sup2'), gris: v('--gris'), tinta: v('--tinta'), suave: v('--suave'), borde: v('--borde'), control: v('--borde-control'), vivo: v('--vivo'), sobreVivo: v('--sobre-vivo'), oscuro: !!tema3D().oscuro };
}
