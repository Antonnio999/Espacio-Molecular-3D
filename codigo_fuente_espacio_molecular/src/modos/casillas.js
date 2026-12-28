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
/** Un párrafo del tamaño más grande que quepa en ancho × alto. tramos: [texto, peso, color]; las palabras unidas con \u00A0 no se separan */
export function parrafo(g, tramos, x, y, ancho, alto, { max, min, linea = 1.24, centrado = false }) {
  const palabras = tramos.flatMap(([t, peso, color]) => t.replace(/ (\(|e⁻)/g, '\u00A0$1').split(' ').map((p) => ({ p, peso, color })));
  const armar = (px) => {
    letra(g, 700, px); const esp = g.measureText(' ').width, L = [[]]; let w = 0, cabe = true;
    for (const q of palabras) {
      letra(g, q.peso, px); q.w = g.measureText(q.p).width;
      if (w && w + esp + q.w > ancho) { L.push([]); w = 0; }
      if (q.w > ancho) cabe = false;
      w += (w ? esp : 0) + q.w; L[L.length - 1].push(q); L[L.length - 1].w = w;
    }
    return { L, px, esp, cabe: cabe && L.length * px * linea <= alto };
  };
  let a = armar(max);
  for (let px = max; !a.cabe && px > min; ) a = armar(px = Math.max(min, px * 0.96));
  g.textBaseline = 'middle'; g.textAlign = 'left';
  a.L.forEach((ren, i) => {
    let cx = x + (centrado ? (ancho - ren.w) / 2 : 0);
    const cy = y + alto / 2 + (i - (a.L.length - 1) / 2) * a.px * linea;
    for (const q of ren) { letra(g, q.peso, a.px); g.fillStyle = q.color; g.fillText(q.p, cx, cy); cx += q.w + a.esp; }
  });
}
export function recuadro(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// nivel de detalle según cuántos píxeles mide la casilla en la pantalla: 0 solo el símbolo, 1 con su número, 2 con su nombre
export const DETALLE = [0, 30, 74];
export function detalleDe(px, antes = 0) {
  for (let d = 2; d > 0; d--) if (px >= DETALLE[d] * (antes >= d ? 0.92 : 1)) return d;
  return 0;
}
/** Una banda, siempre del mismo largo: ahí hay un texto tapado («Interrogar») */
export function banda(g, x, y, w, h) { g.save(); g.globalAlpha *= 0.24; recuadro(g, x, y, w, h, h * 0.4); g.fill(); g.restore(); }
/** El número, el símbolo y el nombre de un elemento en un rectángulo de w × h. ve: { s, n } dice si el símbolo y el nombre están a la vista */
export function pintarCasilla(g, e, w, h, detalle, ve = null) {
  const alta = h > w * 1.3, m = w * 0.08;
  if (ve && !ve.s) { // sin su símbolo manda el número: con él se pregunta
    g.textBaseline = 'middle'; g.textAlign = 'center';
    const n = detalle === 2;
    escribir(g, String(e.z), w / 2, h * (n ? 0.4 : 0.53), w * 0.9, 900, w * (n ? 0.4 : 0.52));
    if (n) { if (ve.n) escribir(g, e.n, w / 2, h * 0.83, w - m * 2, 700, w * 0.145); else banda(g, w * 0.2, h * 0.75, w * 0.6, w * 0.13); }
    return;
  }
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
  if (detalle === 2) { if (ve && !ve.n) banda(g, w * 0.2, h * 0.76, w * 0.6, w * 0.13); else escribir(g, e.n, w / 2, h * 0.83, w - m * 2, 700, w * 0.145); }
}

/** Un atlas con n casillas de w × h. dibujar(g, i, w, h) pinta cada una; uv(i) dice dónde quedó [u0, v0, u1, v1] */
export function crearAtlas({ n, w, h, cols, escala = 1, dibujar }) {
  const cv = document.createElement('canvas'), filas = Math.ceil(n / cols);
  cv.width = Math.ceil(cols * w * escala); cv.height = Math.ceil(filas * h * escala);
  const g = cv.getContext('2d');
  g.scale(escala, escala);
  const una = (i) => { g.save(); g.translate((i % cols) * w + 3, Math.floor(i / cols) * h + 3); dibujar(g, i, w - 6, h - 6); g.restore(); };
  for (let i = 0; i < n; i++) una(i);
  const t = new THREE.CanvasTexture(cv);
  t.userData.repintar = () => { g.clearRect(0, 0, cv.width / escala, cv.height / escala); for (let i = 0; i < n; i++) una(i); t.needsUpdate = true; };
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
  return { sup: v('--sup'), sup2: v('--sup2'), gris: v('--gris'), tinta: v('--tinta'), suave: v('--suave'), borde: v('--borde'), control: v('--borde-control'), vivo: v('--vivo'), sobreVivo: v('--sobre-vivo'), ok: v('--ok'), sobreOk: v('--sobre-ok'), oscuro: !!tema3D().oscuro };
}
