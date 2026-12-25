// Recursos gráficos compartidos: geometrías, materiales y textos en 3D
import * as THREE from 'three';
import { colorDe, tintaSobre } from './quimica.js';
import { LIVIANO as MOVIL, MODESTO } from './dispositivo.js';
import { TEMA3D } from './temas.js';
import { estiloLetrero, brillo } from './letreros_color.js';
import { deAtomo } from './arte3d.js';

// en celulares y equipos modestos las esferas y cilindros tienen menos caras (se ven casi igual y se dibujan más rápido)
export const GEO = {
  esfera: MOVIL ? new THREE.SphereGeometry(1, 22, 16) : MODESTO ? new THREE.SphereGeometry(1, 28, 20) : new THREE.SphereGeometry(1, 34, 24),
  esferaB: MOVIL ? new THREE.SphereGeometry(1, 16, 12) : new THREE.SphereGeometry(1, 20, 14),
  cil: new THREE.CylinderGeometry(1, 1, 1, MOVIL ? 14 : 24, 1),
  cono: new THREE.ConeGeometry(1, 1, MOVIL ? 20 : 32),
  toro: new THREE.TorusGeometry(1, 0.012, 8, 128),
};

// los materiales de estas dos cachés los usan muchas piezas a la vez: ninguna escena los suelta al salir (liberarGrupo)
const comunes = new WeakSet();
export const esComun = (material) => comunes.has(material);
const cacheMat = new Map();
export function matElemento(s) {
  if (!cacheMat.has(s)) {
    cacheMat.set(s, deAtomo(new THREE.MeshStandardMaterial({ color: new THREE.Color(colorDe(s)), roughness: 0.32, metalness: 0.02, envMapIntensity: 0.9 })));
    comunes.add(cacheMat.get(s));
  }
  return cacheMat.get(s);
}
const cacheColor = new Map();
export function matColor(hex, extra = {}) {
  const k = hex + JSON.stringify(extra);
  if (!cacheColor.has(k)) {
    cacheColor.set(k, deAtomo(new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.35, metalness: 0.02, envMapIntensity: 0.9, ...extra })));
    comunes.add(cacheColor.get(k));
  }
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

// Paleta activa para los letreros 3D (ver temas.js y letreros_color.js)
let temaId = 'claro', tema3d = TEMA3D.claro;
export function ponerTema3D(id) { temaId = TEMA3D[id] ? id : 'claro'; tema3d = TEMA3D[temaId]; limpiarTexturasTexto(); }
export function temaActual() { return temaId; }
export function tema3D() { return tema3d; }
export const colorLetrero = (opt) => estiloLetrero(opt, tema3d);

// Texto como sprite (siempre mira a la cámara): letra con un halo fino, sin caja ni borde.
// `fondo` y `borde` no se pintan: marcan que es un letrero y de qué color va la letra. Solo `cara: true` (la pantalla
// de una balanza, que es parte del objeto) conserva su fondo.
const HALO = 0.24; // grosor del trazo respecto del tamaño de la letra: la mitad queda por fuera
const cacheTex = new Map();
export function texTexto(texto, opt = {}) {
  const { fondo = null, peso = 900, tam = 64, padding = 14, fijo = false, cara = false } = opt;
  const { color, halo } = cara ? { color: opt.color, halo: null } : colorLetrero(opt);
  const k = [temaId, texto, color, halo, cara && fondo, peso, tam, padding, fijo].join('|');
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
  const trazo = tam * (fijo ? 0.16 : HALO);
  // con caja, el lienzo dejaba `padding` alrededor; el texto suelto solo necesita lugar para su halo, y así choca menos
  const conCaja = paso * lineas.length + padding, suelto = !fijo && !cara;
  const margen = suelto ? Math.ceil(trazo / 2) + 1 : padding;
  const hgt = suelto ? paso * (lineas.length - 1) + Math.ceil(tam * 1.22) + margen * 2 : conCaja;
  cv.width = Math.max(8, Math.ceil(Math.max(...lineas.map((l) => g.measureText(l).width))) + margen * 2); cv.height = hgt;
  g.font = fuente; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (suelto) {
    // fondo del color del halo, casi transparente (no se ve): sin esto, al achicar el texto el borde se mezcla con el
    // negro de los píxeles vacíos y queda una sombra gris alrededor
    g.globalAlpha = 0.005; g.fillStyle = halo; g.fillRect(0, 0, cv.width, hgt); g.globalAlpha = 1;
  }
  if (cara) {
    g.fillStyle = fondo;
    g.beginPath(); if (g.roundRect) g.roundRect(0, 0, cv.width, hgt, tam * 0.16); else g.rect(0, 0, cv.width, hgt); g.fill();
  }
  const cadaLinea = (dibujar) => lineas.forEach((l, i) => dibujar(l, cv.width / 2, hgt / 2 + tam * 0.04 + (i - (lineas.length - 1) / 2) * paso));
  // primero todos los halos: el de una línea no alcanza a tapar las letras de la otra
  if (halo) { g.lineWidth = trazo; g.strokeStyle = halo; g.lineJoin = 'round'; cadaLinea((l, x, y) => g.strokeText(l, x, y)); }
  g.fillStyle = color; cadaLinea((l, x, y) => g.fillText(l, x, y));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  // orilla: lo que ocupa el halo a cada lado, en altos
  // cuerpo: cuánto mide respecto del mismo letrero con caja. Al aplicarlo a la escala, la letra conserva su tamaño
  t.userData = { aspecto: cv.width / hgt, lineas: lineas.length, tam, cuerpo: hgt / conCaja, orilla: suelto ? margen / hgt : 0 };
  cacheTex.set(k, t);
  return t;
}
export function limpiarTexturasTexto() { cacheTex.forEach(t => t.dispose()); cacheTex.clear(); }

function medidas(s, t, texto) {
  const { aspecto, cuerpo, lineas, orilla } = t.userData, alto = s.userData.alto * cuerpo;
  s.scale.set(alto * aspecto, alto, 1);
  Object.assign(s.userData, { lineas, cuerpo, orilla, dice: String(texto) });
}
export function spriteTexto(texto, alto = 0.5, opt = {}) {
  const t = texTexto(texto, opt);
  // sin el ajuste de tono de la escena: así el blanco se ve blanco y no gris
  const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: opt.depthTest ?? true, toneMapped: false });
  const s = new THREE.Sprite(m);
  s.renderOrder = opt.orden ?? 5;
  s.userData.alto = alto;
  medidas(s, t, texto);
  // “letrero” = texto informativo (no el símbolo pegado a un átomo): entra en los niveles Todos / Al pasar / Ninguno
  s.userData.letrero = !!opt.fondo || String(texto).length > 3;
  return s;
}
export function cambiarTexto(s, texto, opt = {}) {
  const t = texTexto(texto, opt);
  s.material.map = t; s.material.needsUpdate = true;
  medidas(s, t, texto);
}
// símbolo pintado sobre un átomo: blanco con borde oscuro, y al revés en los átomos muy claros (como el hidrógeno)
export function estiloSimbolo(color) {
  return brillo(color) > 0.75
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
