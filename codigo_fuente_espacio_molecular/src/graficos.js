// Recursos gráficos compartidos: geometrías, materiales y textos en 3D
import * as THREE from 'three';
import { colorDe, tintaSobre } from './quimica.js';
import { LIVIANO as MOVIL, MODESTO } from './dispositivo.js';

// en celulares y equipos modestos las esferas y cilindros tienen menos caras (se ven casi igual y se dibujan más rápido)
export const GEO = {
  esfera: MOVIL ? new THREE.SphereGeometry(1, 22, 16) : MODESTO ? new THREE.SphereGeometry(1, 28, 20) : new THREE.SphereGeometry(1, 34, 24),
  esferaB: new THREE.SphereGeometry(1, 16, 12),
  cil: new THREE.CylinderGeometry(1, 1, 1, MOVIL ? 12 : 18, 1),
  cono: new THREE.ConeGeometry(1, 1, MOVIL ? 14 : 20),
  toro: new THREE.TorusGeometry(1, 0.012, 8, 128),
};

const cacheMat = new Map();
export function matElemento(s) {
  if (!cacheMat.has(s)) {
    cacheMat.set(s, new THREE.MeshStandardMaterial({ color: new THREE.Color(colorDe(s)), roughness: 0.32, metalness: 0.02, envMapIntensity: 0.9 }));
  }
  return cacheMat.get(s);
}
const cacheColor = new Map();
export function matColor(hex, extra = {}) {
  const k = hex + JSON.stringify(extra);
  if (!cacheColor.has(k)) cacheColor.set(k, new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.35, metalness: 0.02, envMapIntensity: 0.9, ...extra }));
  return cacheColor.get(k);
}
export const MAT = {
  enlaceH: matColor('#D6D9DF'),
  electron: matColor('#2B5FD9', { emissive: new THREE.Color('#1A3FA0'), emissiveIntensity: 0.25 }),
  par: matColor('#24324A'),
  libre: matColor('#F2A100', { emissive: new THREE.Color('#B87800'), emissiveIntensity: 0.25 }),
  ionico: matColor('#9AA3B2'),
  halo: new THREE.MeshBasicMaterial({ color: '#1E6BFF', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.BackSide }),
  haloMol: new THREE.MeshBasicMaterial({ color: '#1E6BFF', transparent: true, opacity: 0.08, depthWrite: false, side: THREE.BackSide }),
  medida: new THREE.LineBasicMaterial({ color: '#E0571F', depthTest: false, transparent: true }),
  lp: new THREE.MeshStandardMaterial({ color: '#7FA7FF', transparent: true, opacity: 0.22, roughness: 0.5, depthWrite: false }),
};

// Paleta activa para las etiquetas 3D (ver temas.js)
let temaId = 'claro', tema3d = null;
export function ponerTema3D(id, cfg) { temaId = id; tema3d = cfg || null; limpiarTexturasTexto(); }
export function temaActual() { return temaId; }
function rgba(c) {
  if (!c) return null;
  c = String(c).trim();
  if (c[0] === '#') { const x = c.length === 4 ? c.slice(1).split('').map(d => d + d).join('') : c.slice(1, 7); return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16), 1]; }
  const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v[3] ?? 1];
}
function lum(c) { const v = rgba(c); return v ? (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255 : 0; }
function mezclar(c, con, k) { const a = rgba(c), b = rgba(con); if (!a || !b) return c; const r = (i) => Math.round(a[i] * (1 - k) + b[i] * k); return `rgb(${r(0)}, ${r(1)}, ${r(2)})`; }
function tono(c) { const v = rgba(c); if (!v) return null; const col = new THREE.Color(v[0] / 255, v[1] / 255, v[2] / 255); const hsl = {}; col.getHSL(hsl); return hsl; }
function colorSeguro(c) {
  const t = tono(c); if (!t || t.s < 0.35 || t.l < 0.15 || t.l > 0.85) return c;
  const g = t.h * 360;
  if (g >= 85 && g <= 170) return '#0072B2'; // verdes → azul
  if (g < 18 || g > 335) return '#D55E00'; // rojos → bermellón
  return c;
}
function adaptar(opt) {
  // “fijo”: el texto va pintado sobre un átomo, no sobre el fondo, así que la paleta no lo cambia
  if (!tema3d || opt.fijo) return opt;
  let { color = '#17202E', fondo = null, borde = null, contorno = null } = opt;
  if (tema3d.seguro) return { ...opt, color: colorSeguro(color), fondo: fondo && lum(fondo) < 0.75 ? colorSeguro(fondo) : fondo, borde: borde ? colorSeguro(borde) : borde };
  const texto = (c) => (lum(c) < 0.32 ? tema3d.tinta : lum(c) > 0.8 ? c : tema3d.oscuro ? mezclar(c, '#FFFFFF', 0.42) : c);
  if (fondo && lum(fondo) > 0.72) { // tarjeta clara → tarjeta de la paleta
    fondo = tema3d.tarjeta; borde = borde ? (lum(borde) > 0.6 ? tema3d.borde : (tema3d.oscuro ? mezclar(borde, '#FFFFFF', 0.3) : borde)) : borde; color = texto(color);
  } else if (!fondo) {
    if (lum(color) < 0.32) { color = tema3d.tinta; if (contorno && lum(contorno) > 0.7) contorno = tema3d.oscuro ? 'rgba(0,0,0,0.6)' : contorno; }
    else if (tema3d.oscuro && lum(color) <= 0.8) color = mezclar(color, '#FFFFFF', 0.42);
  }
  return { ...opt, color, fondo, borde, contorno };
}

// Texto como sprite (siempre mira a la cámara)
const cacheTex = new Map();
export function texTexto(texto, opt = {}) {
  opt = adaptar(opt);
  const { color = '#17202E', fondo = null, borde = null, peso = 900, tam = 64, padding = 14, contorno = null } = opt;
  const k = [temaId, texto, color, fondo, borde, peso, tam, contorno].join('|');
  if (cacheTex.has(k)) { const t = cacheTex.get(k); cacheTex.delete(k); cacheTex.set(k, t); return t; }
  if (cacheTex.size > (MOVIL ? 140 : 320)) { // se liberan los textos más antiguos (si alguno sigue en uso, se vuelve a cargar solo)
    let i = 0;
    for (const [kk, t] of cacheTex) { if (i++ >= (MOVIL ? 50 : 110)) break; t.dispose(); cacheTex.delete(kk); }
  }
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d');
  const fuente = `${peso} ${tam}px Nunito, "Segoe UI", system-ui, sans-serif`;
  g.font = fuente;
  const lineas = String(texto).split('\n'), paso = Math.ceil(tam * 1.32);
  const w = Math.ceil(Math.max(...lineas.map((l) => g.measureText(l).width))) + padding * 2;
  const hgt = paso * lineas.length + padding;
  cv.width = Math.max(8, w); cv.height = hgt;
  g.font = fuente; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (fondo) {
    g.fillStyle = fondo;
    const r = (paso + padding) / 2.2;
    g.beginPath(); if (g.roundRect) g.roundRect(2, 2, cv.width - 4, hgt - 4, r); else g.rect(2, 2, cv.width - 4, hgt - 4); g.fill();
    if (borde) { g.lineWidth = 4; g.strokeStyle = borde; g.stroke(); }
  }
  lineas.forEach((l, i) => {
    const y = hgt / 2 + tam * 0.04 + (i - (lineas.length - 1) / 2) * paso;
    if (contorno) { g.lineWidth = tam * 0.16; g.strokeStyle = contorno; g.lineJoin = 'round'; g.strokeText(l, cv.width / 2, y); }
    g.fillStyle = color; g.fillText(l, cv.width / 2, y);
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData = { aspecto: cv.width / hgt, lineas: lineas.length, tam };
  cacheTex.set(k, t);
  return t;
}
export function limpiarTexturasTexto() { cacheTex.forEach(t => t.dispose()); cacheTex.clear(); }

export function spriteTexto(texto, alto = 0.5, opt = {}) {
  const t = texTexto(texto, opt);
  // sin el ajuste de tono de la escena: así el blanco se ve blanco y no gris
  const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: opt.depthTest ?? true, toneMapped: false });
  const s = new THREE.Sprite(m);
  s.scale.set(alto * t.userData.aspecto, alto, 1);
  s.renderOrder = opt.orden ?? 5;
  s.userData.alto = alto;
  s.userData.lineas = t.userData.lineas;
  s.userData.dice = String(texto);
  // “letrero” = texto informativo (no el símbolo pegado a un átomo): entra en los niveles Todos / Al pasar / Ninguno
  s.userData.letrero = !!opt.fondo || String(texto).length > 3;
  return s;
}
export function cambiarTexto(s, texto, opt = {}) {
  const t = texTexto(texto, opt);
  s.material.map = t; s.material.needsUpdate = true;
  s.userData.lineas = t.userData.lineas;
  s.userData.dice = String(texto);
  s.scale.set(s.userData.alto * t.userData.aspecto, s.userData.alto, 1);
}
// símbolo pintado sobre un átomo: blanco con borde oscuro, y al revés en los átomos muy claros (como el hidrógeno)
export function estiloSimbolo(color) {
  return lum(color) > 0.75
    ? { color: '#17202E', contorno: 'rgba(255,255,255,0.92)', tam: 72, padding: 10, fijo: true }
    : { color: '#FFFFFF', contorno: 'rgba(20,28,42,0.82)', tam: 72, padding: 10, fijo: true };
}
export function spriteSimbolo(s, alto, color) {
  return spriteTexto(s, alto, estiloSimbolo(color));
}

// Etiqueta que siempre mira a la cámara: en cada dibujo se pone sobre la cara de su esfera que se está viendo.
// Debe ser hija directa de la esfera, y la esfera medir 1 de radio antes de escalarla (GEO.esfera).
const _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
export function alFrente(s, holgura = 1.06) {
  s.position.set(0, 0, 0);
  s.material.depthTest = true; // otra esfera que esté delante la tapa, como corresponde
  s.userData.letrero = false; // va pegada a su esfera: no se apaga ni se corre con los letreros
  s.onBeforeRender = (_r, _s, cam) => {
    const p = s.parent;
    if (!p) return;
    _c.setFromMatrixPosition(p.matrixWorld);
    _d.setFromMatrixPosition(cam.matrixWorld).sub(_c).normalize();
    _c.addScaledVector(_d, p.getWorldScale(_e).x * holgura);
    s.matrixWorld.setPosition(_c);
  };
  return s;
}

// Cilindro entre dos puntos
const Y = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3();
export function ponerCilindro(m, a, b, r) {
  _v.subVectors(b, a);
  const L = _v.length();
  m.position.copy(a).addScaledVector(_v, 0.5);
  m.scale.set(r, Math.max(L, 1e-4), r);
  if (L > 1e-6) m.quaternion.setFromUnitVectors(Y, _v.multiplyScalar(1 / L));
}

// Flecha 3D (cilindro + cono)
export function flecha(color = '#E0571F', r = 0.05) {
  const g = new THREE.Group();
  const mat = matColor(color);
  const c = new THREE.Mesh(GEO.cil, mat), p = new THREE.Mesh(GEO.cono, mat);
  g.add(c, p);
  g.userData = { c, p, r };
  return g;
}
export function ponerFlecha(f, a, b) {
  const { c, p, r } = f.userData;
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  if (L < 1e-5) { f.visible = false; return; }
  f.visible = true;
  const largoPunta = Math.min(L * 0.35, r * 5);
  const fin = a.clone().addScaledVector(d, (L - largoPunta) / L);
  ponerCilindro(c, a, fin, r);
  p.position.copy(fin).addScaledVector(d, largoPunta / L / 2);
  p.scale.set(r * 2.6, largoPunta, r * 2.6);
  p.quaternion.setFromUnitVectors(Y, d.normalize());
}

// Línea punteada hecha de puntos (se ve bien en cualquier equipo)
export function lineaPuntos(n, color = '#7A8499', r = 0.045) {
  const g = new THREE.Group();
  const mat = matColor(color);
  for (let i = 0; i < n; i++) g.add(new THREE.Mesh(GEO.esferaB, mat));
  g.children.forEach(m => m.scale.setScalar(r));
  return g;
}
export function ponerLineaPuntos(g, a, b, margenA = 0, margenB = 0) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  if (L < 1e-5) return;
  d.multiplyScalar(1 / L);
  const ini = margenA, fin = L - margenB, n = g.children.length;
  g.children.forEach((m, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    m.position.copy(a).addScaledVector(d, ini + (fin - ini) * t);
  });
}

// Esfera de átomo sencilla (para escenas que no usan el mundo molecular)
export function esferaElemento(s, r) {
  const m = new THREE.Mesh(GEO.esfera, matElemento(s));
  m.scale.setScalar(r);
  return m;
}

export function liberar(obj) {
  obj.traverse(o => {
    if (o.isSprite) o.material.dispose();
    if (o.userData && o.userData.propio) { o.geometry?.dispose(); if (o.material && !o.material.userData?.compartido) o.material.dispose?.(); }
  });
}

export function arco(centro, a, b, radio, color = '#E0571F') {
  const u = new THREE.Vector3().subVectors(a, centro).normalize();
  const w = new THREE.Vector3().subVectors(b, centro).normalize();
  const ang = u.angleTo(w);
  const n = new THREE.Vector3().crossVectors(u, w);
  if (n.lengthSq() < 1e-4) { // en línea recta (180°) no hay un plano propio: el arco se dibuja por debajo, donde no tapa los átomos
    n.set(Math.abs(u.y) > 0.9 ? 1 : 0, Math.abs(u.y) > 0.9 ? 0 : 1, 0).cross(u);
  }
  n.normalize();
  const pts = [];
  for (let i = 0; i <= 32; i++) {
    const q = new THREE.Quaternion().setFromAxisAngle(n, ang * i / 32);
    pts.push(centro.clone().add(u.clone().applyQuaternion(q).multiplyScalar(radio)));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true }));
  l.renderOrder = 6; l.userData.propio = true;
  return { linea: l, ang: THREE.MathUtils.radToDeg(ang), medio: pts[16] };
}

export { tintaSobre };
