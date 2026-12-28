// El ambiente de estudio de la unidad de Enlace químico (1.4.1): un estrado redondo y bajo con la sombra de lo que se arma encima,
// un resplandor muy suave detrás y unas pocas motas que derivan despacio. Da profundidad sin competir con los átomos: es decorado (no
// cuenta para el encuadre, no se toca y queda fuera del grupo de la sección) y toma sus colores de la paleta puesta.
// Se acomoda solo a lo que la cámara está encuadrando: cada sección sigue decidiendo únicamente su propia caja.
// Queda bien por debajo de donde se trabaja: es una referencia de fondo, nunca una mesa a la altura de las moléculas (AIRE).
import * as THREE from 'three';
import { azar } from '../../arte3d.js';
import { LIVIANO } from '../../dispositivo.js';
import { coloresUI } from '../casillas.js';
import { decorado, propia } from '../comun.js';

const lienzo = (n, pintar) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  pintar(cv.getContext('2d'), n);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
};
const conAlfa = (hex, a) => { const c = new THREE.Color(hex); return `rgba(${Math.round(255 * c.clone().convertLinearToSRGB().r)},${Math.round(255 * c.clone().convertLinearToSRGB().g)},${Math.round(255 * c.clone().convertLinearToSRGB().b)},${a})`; };

const ENV = 0.36;
/** cuánto más abajo que la caja encuadrada va el estrado: 0,6 o un sexto de su alto */
export const AIRE = (alto) => Math.max(0.6, 0.16 * alto);
/**
 * piso(): la altura del estrado, si la sección la decide (en Formación es también el límite de los átomos).
 * bajo(): lo más bajo de lo que hay armado; si algo baja de la caja (al girar una molécula larga), el estrado baja con ello
 */
export function crearEstudio(app, { piso = null, bajo = null } = {}) {
  const UI = coloresUI(), g = new THREE.Group(), texturas = [];
  const tex = (n, f) => { const t = lienzo(n, f); texturas.push(t); return t; };
  const estrado = new THREE.Group(); g.add(estrado);
  // la base: solo la cara de arriba y el canto (mirada desde abajo no tapa nada)
  const perfil = [[0, 0], [0.97, 0], [0.985, -0.004], [0.996, -0.012], [1, -0.022], [1, -0.045]].map(([x, y]) => new THREE.Vector2(x, y));
  const tono = new THREE.Color(UI.sup2).lerp(new THREE.Color(UI.vivo), UI.oscuro ? 0.12 : 0.03).multiply(app.luz.neutro(ENV)); // se ve justo del color de la paleta
  const base = propia(new THREE.LatheGeometry(perfil.reverse(), LIVIANO ? 48 : 96), new THREE.MeshStandardMaterial({ color: tono, roughness: 0.6, metalness: 0, envMapIntensity: ENV, toneMapped: false }));
  // anillos finos y marcas, como un plato de laboratorio
  const dibujo = tex(LIVIANO ? 512 : 1024, (c, n) => {
    const m = n / 2, gr = c.createRadialGradient(m, m, 0, m, m, m);
    // la sombra de lo que flota encima (en las paletas oscuras no se vería: ahí es su reflejo)
    const s = UI.oscuro ? UI.vivo : '#1B2A44', a0 = UI.oscuro ? 0.3 : 0.24;
    for (const [k, v] of [[0, 1], [0.2, 0.8], [0.45, 0.3], [0.7, 0.06], [1, 0]]) gr.addColorStop(k, conAlfa(s, a0 * v));
    c.fillStyle = gr; c.fillRect(0, 0, n, n);
    c.strokeStyle = conAlfa(UI.vivo, UI.oscuro ? 0.42 : 0.26);
    for (const [r, w] of [[0.6, 0.0022], [0.9, 0.0045]]) { c.lineWidth = n * w; c.beginPath(); c.arc(m, m, m * r, 0, 7); c.stroke(); }
    for (let i = 0; i < 72; i++) {
      const a = i * Math.PI / 36, largo = i % 6 ? 0.025 : 0.055;
      c.lineWidth = n * (i % 6 ? 0.002 : 0.0035);
      c.beginPath(); c.moveTo(m + Math.cos(a) * m * 0.9, m + Math.sin(a) * m * 0.9); c.lineTo(m + Math.cos(a) * m * (0.9 - largo), m + Math.sin(a) * m * (0.9 - largo)); c.stroke();
    }
  });
  const plato = propia(new THREE.CircleGeometry(0.95, 64), new THREE.MeshBasicMaterial({ map: dibujo, transparent: true, depthWrite: false, toneMapped: false }));
  plato.rotation.x = -Math.PI / 2; plato.position.y = 0.004; plato.renderOrder = -3;
  estrado.add(base, plato);
  // el resplandor queda siempre detrás de lo que se estudia, mirando a la cámara
  const luz = tex(256, (c, n) => {
    const m = n / 2, gr = c.createRadialGradient(m, m, 0, m, m, m), a = UI.oscuro ? 0.26 : 0.15;
    for (const [k, v] of [[0, 1], [0.35, 0.62], [0.7, 0.18], [1, 0]]) gr.addColorStop(k, conAlfa(UI.vivo, a * v));
    c.fillStyle = gr; c.fillRect(0, 0, n, n);
  });
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, transparent: true, depthWrite: false, toneMapped: false }));
  halo.renderOrder = -5; g.add(halo);
  let motas = null;
  if (!LIVIANO) {
    const al = azar(41), n = 20, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = al() * Math.PI * 2, r = 0.75 + al() * 0.75; pos.set([Math.cos(a) * r, 0.08 + al() * 1.35, Math.sin(a) * r], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const punto = tex(32, (c, k) => { const gr = c.createRadialGradient(k / 2, k / 2, 0, k / 2, k / 2, k / 2); gr.addColorStop(0, conAlfa(UI.vivo, 1)); gr.addColorStop(1, conAlfa(UI.vivo, 0)); c.fillStyle = gr; c.fillRect(0, 0, k, k); });
    motas = new THREE.Points(geo, new THREE.PointsMaterial({ map: punto, size: 0.075, transparent: true, opacity: UI.oscuro ? 0.5 : 0.3, depthWrite: false, toneMapped: false }));
    motas.userData.propio = true; motas.renderOrder = -4; estrado.add(motas);
  }
  decorado(g); g.userData.telon = true; g.visible = false; app.scene.add(g); // telon: en una lámina con fondo blanco o transparente no va
  app.ambiente.usar();

  const c = new THREE.Vector3(), t = new THREE.Vector3(), d = new THREE.Vector3(), meta = { x: 0, y: 0, z: 0, r: 1, alto: 1 }, es = { ...meta };
  let lista = false;
  return {
    grupo: g,
    actualizar(dt) {
      const caja = app.libreCfg && app.libreCfg.caja;
      if (!caja || caja.isEmpty()) return;
      caja.getCenter(c); caja.getSize(t);
      Object.assign(meta, { x: c.x, z: c.z, y: Math.min(piso ? piso() : caja.min.y - AIRE(t.y), bajo ? bajo() - 0.3 : Infinity), r: Math.max(1.5, Math.hypot(t.x, t.z) * 0.44), alto: t.y });
      const k = lista ? Math.min(1, dt * 4) : 1;
      let cambia = !lista; lista = true;
      if (meta.y < es.y) { es.y = meta.y; cambia = true; } // para bajar no espera: nada alcanza a hundirse en él
      for (const q in meta) { const f = meta[q] - es[q]; if (Math.abs(f) > 1e-3) { es[q] += f * k; cambia = true; } else es[q] = meta[q]; }
      g.visible = true;
      if (cambia) { estrado.position.set(es.x, es.y, es.z); estrado.scale.setScalar(es.r); }
      c.set(es.x, es.y + es.alto * 0.5, es.z);
      d.copy(c).sub(app.camera.position).normalize();
      halo.position.copy(c).addScaledVector(d, es.r * 1.1);
      halo.scale.setScalar(Math.max(es.r * 3.6, es.alto * 2.4));
      plato.rotation.z = app.ambiente.t * 0.035;
      if (motas) motas.rotation.y = app.ambiente.t * 0.02;
    },
    salir() {
      app.ambiente.soltar();
      if (g.parent) g.parent.remove(g);
      g.traverse((o) => { if (o.isSprite) o.material.dispose(); else if (o.userData.propio) { o.geometry.dispose(); o.material.dispose(); } });
      texturas.forEach((x) => x.dispose());
    },
  };
}
