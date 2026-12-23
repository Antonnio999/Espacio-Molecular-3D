// Utilidades compartidas por las escenas nuevas (experimentos y modelos del libro de 8° básico)
import * as THREE from 'three';
import { MOL, EL, colorDe } from '../../quimica.js';
import { GEO, matElemento, matColor, colorLetrero, ponerCilindro } from '../../graficos.js';

export const suave = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };

// Molécula pequeña (esferas y varillas) a partir de la biblioteca, para ilustrar sustancias dentro de una escena
const RADIO = { H: 0.26 };
export function miniMolecula(clave, escala = 0.55) {
  const m = MOL[clave];
  const g = new THREE.Group();
  if (!m) return g;
  const pos = m.at.map(a => new THREE.Vector3(a[1], a[2], a[3]).multiplyScalar(escala));
  m.at.forEach((a, i) => {
    const e = new THREE.Mesh(GEO.esfera, matElemento(a[0]));
    e.scale.setScalar((RADIO[a[0]] ?? 0.36) * escala * 1.6);
    e.position.copy(pos[i]);
    g.add(e);
  });
  m.b.forEach(b => {
    if (b[3] === 'ion') return;
    const c = new THREE.Mesh(GEO.cil, matColor('#B9C0CC'));
    ponerCilindro(c, pos[b[0]], pos[b[1]], 0.07 * escala * 1.6);
    g.add(c);
  });
  return g;
}

// Esfera simple de un átomo o ion
export function bolita(s, r) {
  const e = new THREE.Mesh(GEO.esfera, matElemento(s));
  e.scale.setScalar(r);
  return e;
}

// Materiales de laboratorio
export const vidrio = () => new THREE.MeshStandardMaterial({ color: '#D8E8F5', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
export const agua = (color = '#4C9BE0', op = 0.42) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity: op, roughness: 0.1, depthWrite: false });

// Color aproximado de una longitud de onda visible (nm)
export function colorLuz(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else r = 1;
  let f = 1;
  if (nm > 700) f = 0.35 + 0.65 * (780 - nm) / 80; else if (nm < 420) f = 0.35 + 0.65 * (nm - 380) / 40;
  const c = new THREE.Color(Math.min(1, r * f), Math.min(1, g * f), Math.min(1, b * f));
  return '#' + c.getHexString();
}

// Textura redonda y difusa (brillos, humo, chispas)
let texSuave = null;
export function texturaSuave() {
  if (texSuave) return texSuave;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  texSuave = new THREE.CanvasTexture(cv);
  return texSuave;
}

// Ficha de elemento dibujada en un lienzo (para tablas históricas, cartas y muestras)
export function texFicha(arriba, centro, abajo, { fondo = '#FFFFFF', borde = '#C9D1DE', tinta = '#17202E', ancho = 256, alto = 256, resalta = false } = {}) {
  const cv = document.createElement('canvas'); cv.width = ancho; cv.height = alto;
  const g = cv.getContext('2d');
  g.fillStyle = fondo;
  g.beginPath(); if (g.roundRect) g.roundRect(6, 6, ancho - 12, alto - 12, 24); else g.rect(6, 6, ancho - 12, alto - 12); g.fill();
  g.lineWidth = resalta ? 12 : 6; g.strokeStyle = borde; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5B667A';
  g.font = `800 ${Math.round(alto * 0.13)}px Nunito, system-ui, sans-serif`;
  if (arriba) g.fillText(arriba, ancho / 2, alto * 0.18);
  g.fillStyle = tinta; g.font = `900 ${Math.round(alto * (centro.length > 2 ? 0.3 : 0.38))}px Nunito, system-ui, sans-serif`;
  g.fillText(centro, ancho / 2, alto * 0.52);
  g.fillStyle = '#3A4558'; g.font = `800 ${Math.round(alto * 0.12)}px Nunito, system-ui, sans-serif`;
  if (abajo) g.fillText(abajo, ancho / 2, alto * 0.84);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function ficha(arriba, centro, abajo, opt = {}, tam = 1.6) {
  const tex = texFicha(arriba, centro, abajo, opt);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(tam * ((opt.ancho || 256) / (opt.alto || 256)), tam), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  m.userData.propio = true;
  m.userData.tex = tex;
  return conEspalda(m);
}
// Cartel plano que también se lee por detrás: lleva pegada una copia girada (con dibujo por los dos lados se vería al revés)
export function conEspalda(m) {
  const atras = new THREE.Mesh(m.geometry, m.material);
  atras.rotation.y = Math.PI;
  m.add(atras);
  return m;
}
export function liberarFicha(m) { if (m.userData.tex) m.userData.tex.dispose(); }

// Sonido corto (para las octavas de Newlands)
let ctx = null;
export function nota(frecuencia, dur = 0.5) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = frecuencia;
    gn.gain.setValueAtTime(0.0001, ctx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.02);
    gn.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(gn).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur + 0.05);
  } catch (_) { /* sin audio: no pasa nada */ }
}

export { EL, colorDe };

// Notación de un núcleo: número másico arriba a la izquierda, número atómico abajo, símbolo grande
export function spriteNotacion(A, Z, S, alto = 1.2, { carga = '', color = '#17202E' } = {}) {
  const H = 160, cv = document.createElement('canvas');
  const g0 = cv.getContext('2d');
  const fS = `900 ${H * 0.56}px Nunito, system-ui, sans-serif`, fN = `800 ${H * 0.26}px Nunito, system-ui, sans-serif`;
  g0.font = fN; const wN = Math.max(g0.measureText(String(A)).width, g0.measureText(String(Z)).width);
  g0.font = fS; const wS = g0.measureText(S).width;
  g0.font = fN; const wQ = carga ? g0.measureText(carga).width + 6 : 0;
  const W = Math.ceil(28 + wN + 8 + wS + wQ + 28);
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  // sin caja: cada texto con su halo, en los colores de la paleta
  const letra = colorLetrero({ color }), numero = colorLetrero({ color: '#5B667A' });
  g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const poner = (t, x, y, fuente, lado, est, trazo) => { g.font = fuente; g.textAlign = lado; g.lineWidth = trazo; g.strokeStyle = est.halo; g.strokeText(t, x, y); g.fillStyle = est.color; g.fillText(t, x, y); };
  poner(S, 28 + wN + 8, H * 0.74, fS, 'left', letra, H * 0.08);
  poner(String(A), 28 + wN, H * 0.4, fN, 'right', numero, H * 0.05);
  poner(String(Z), 28 + wN, H * 0.86, fN, 'right', numero, H * 0.05);
  if (carga) poner(carga, 28 + wN + 8 + wS + 4, H * 0.4, fN, 'left', numero, H * 0.05);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
  s.renderOrder = 20; s.scale.set(alto * W / H, alto, 1);
  s.userData.tex = t;
  return s;
}

// Núcleo con protones (rojos) y neutrones (grises) usando mallas instanciadas
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
export function nucleoInst(Z, N, r = 0.22) {
  const g = new THREE.Group();
  const tot = Z + N;
  const R = r * Math.cbrt(tot) * 1.05;
  const pts = [];
  for (let i = 0; i < tot; i++) {
    const k = (i + 0.5) / tot, phi = Math.acos(1 - 2 * k), th = Math.PI * (1 + Math.sqrt(5)) * i;
    pts.push(new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi)).multiplyScalar(R * Math.cbrt(k)));
  }
  // repartir protones y neutrones de forma pareja
  const esP = (i) => Math.floor((i + 1) * Z / tot) > Math.floor(i * Z / tot);
  const ip = new THREE.InstancedMesh(GEO.esfera, matColor('#E5484D'), Math.max(1, Z));
  const iN = new THREE.InstancedMesh(GEO.esfera, matColor('#9AA3B2'), Math.max(1, N));
  let a = 0, b = 0;
  pts.forEach((v, i) => {
    _m.compose(v, _q, _s.setScalar(r));
    if (esP(i)) ip.setMatrixAt(a++, _m); else iN.setMatrixAt(b++, _m);
  });
  g.add(ip); if (N > 0) g.add(iN);
  g.userData.inst = [ip, iN];
  g.userData.radio = R + r;
  return g;
}
