// Altiplano (1.4.1): las figuras del norte de Chile que usa la maqueta del litio. Geometrías puras, siempre iguales.
//   - volcan(): cono de laderas cóncavas con cráter, quebradas, franjas de roca y nieve que baja por las quebradas (como el Licancabur).
//   - cerros(): lomas bajas de capas de colores, delante de los volcanes.
//   - y lo que rodea a las piscinas: acopio de sal, caseta de bombas, paneles solares, manga de viento, señal y pasarela.
// Es decorado: nada de aquí dice cuánto litio hay. Los topes de triángulos se revisan en tools/pruebas/arte3d.mjs.
import * as THREE from 'three';
import { LIVIANO } from './dispositivo.js';
import { unir, tubo, bloque, ruido, TONO } from './paisaje.js';

const FINO = !LIVIANO;
const _c = new THREE.Color();
const rgb = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };
const mezcla = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const frenar = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function forma(pos, idx, col) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const NIEVE = rgb('#F6F9FD');
// roca volcánica del altiplano: del pie a la cima
const ESTRATOS = ['#B59A80', '#A08372', '#BFA288', '#8E7369', '#AD9080', '#7E6B69', '#9A8279', '#867271'].map(rgb), HONDA = rgb('#5A4B4E');

/**
 * Volcán apoyado en y = 0. r: radio del pie; ancho: cuánto se estira o se aplasta en z; crater: radio de la boca (parte de r);
 * cono: qué tan cóncava es la ladera; barrancos: cuántas quebradas; nieve: desde qué parte del alto (2 = sin nieve)
 */
export function volcan({ r = 3, alto = 4, ancho = 1, crater = 0.13, cono = 1.4, barrancos = 13, nieve = 0.7, semilla = 1 } = {}, fino = FINO) {
  const n = fino ? 64 : 30, m = fino ? 17 : 9, f = ruido(semilla), pos = [], col = [], idx = [];
  const filo = (a) => Math.abs(Math.sin(a * barrancos / 2 + 0.9 * f(Math.cos(a) * 1.5 + 7, Math.sin(a) * 1.5))) ** 0.7; // 0 en el fondo de la quebrada, 1 en el lomo
  for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) {
    const t = (j / m) ** 0.9, a = i / n * Math.PI * 2, v = filo(a), onda = f(Math.cos(a) * 2.2, Math.sin(a) * 2.2 + 3), s = Math.sin(Math.min(1, t * 1.1) * Math.PI) ** 0.8;
    const R = r * (crater + (1 - crater) * t) * (1 + 0.075 * onda * t + 0.06 * (v - 0.6) * s), y = alto * ((1 - t) ** cono - 0.055 * (1 - v) * s) * (1 + 0.012 * onda * (1 - t)) + alto * 0.03 * f(Math.cos(a) * 5, Math.sin(a) * 5 + t * 6) * s;
    pos.push(Math.cos(a) * R, j === m ? -0.06 : Math.max(-0.05, y), Math.sin(a) * R * ancho);
    const h = y / alto, capa = h * 7.5 + 1.5 * f(Math.cos(a) * 2.4 + semilla, Math.sin(a) * 2.4 + h * 3), k = Math.max(0, Math.floor(capa)) % ESTRATOS.length;
    const roca = mezcla(mezcla(ESTRATOS[k], ESTRATOS[(k + 1) % ESTRATOS.length], frenar(capa - Math.floor(capa), 0.7, 1)), HONDA, 0.5 * (1 - v) * s);
    col.push(...mezcla(roca, NIEVE, frenar(h - nieve + 0.07 * f(Math.cos(a) * 6, Math.sin(a) * 6 + h * 9) + 0.34 * (1 - v) ** 1.5 * s, -0.015, 0.03)));
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  // la boca: baja un poco hacia adentro
  const b0 = pos.length / 3, hondo = Math.min(alto * 0.07, r * crater * 0.7), dentro = mezcla(HONDA, NIEVE, nieve < 1 ? 0.55 : 0);
  for (let i = 0; i < n; i++) { pos.push(pos[i * 3] * 0.6, pos[i * 3 + 1] - hondo, pos[i * 3 + 2] * 0.6); col.push(...dentro); }
  pos.push(0, alto - hondo * 1.15, 0); col.push(...dentro);
  for (let i = 0; i < n; i++) { const q = (i + 1) % n; idx.push(i, b0 + i, q, q, b0 + i, b0 + q, b0 + i, b0 + n, b0 + q); }
  return forma(pos, idx, col);
}

const LOMAS = ['#D8C3A0', '#C49A78', '#D9BE9A', '#A97F6C', '#C9A586', '#94787A'].map(rgb), PIE = rgb('#EADFC9');
/** Cerros bajos de capas. perfil(u): alto a lo largo, de u = 0 a 1. Nacen del suelo por los cuatro lados */
export function cerros({ ancho = 28, fondo = 3, alto = 1.5, perfil = () => 1, semilla = 5 } = {}, fino = FINO) {
  const nx = fino ? 96 : 44, nz = fino ? 18 : 8, f = ruido(semilla), pos = [], col = [], idx = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, w = j / nz, x = (u - 0.5) * ancho, z = (w - 0.5) * fondo, borde = !i || !j || i === nx || j === nz;
    const cae = Math.sin(Math.min(1, w * 1.05) * Math.PI) ** 0.75 * Math.min(1, u * 14, (1 - u) * 14), quebrada = Math.abs(f(x * 1.15, 2 + z * 0.22)) ** 0.6; // las quebradas bajan hacia el salar
    const y = alto * perfil(u) * cae * (0.5 + 0.3 * f(x * 0.42 + 9, 1) + 0.55 * quebrada);
    pos.push(x, borde ? -0.12 : Math.max(-0.1, y), z);
    const capa = Math.max(0, y) * 3.6 + 0.35 * f(x * 0.25, 4) + 20, k = Math.floor(capa), a = LOMAS[k % LOMAS.length], b = LOMAS[(k + 1) % LOMAS.length];
    col.push(...mezcla(mezcla(mezcla(a, b, frenar(capa - k, 0.75, 1)), HONDA, 0.42 * (1 - Math.min(1, quebrada * 1.7))), PIE, 1 - frenar(y, 0.02, 0.2)));
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, c + 1, a, c + 1, a + 1); }
  return forma(pos, idx, col);
}

/** Acopio de sal cosechada: un montón blanco con su falda */
export function acopio({ r = 1, alto = 0.7, semilla = 3 } = {}, fino = FINO) {
  const n = fino ? 22 : 12, m = fino ? 6 : 4, f = ruido(semilla), pos = [0, alto, 0], col = [...NIEVE], idx = [], falda = rgb('#DCD3C0');
  for (let j = 1; j <= m; j++) for (let i = 0; i < n; i++) {
    const t = j / m, a = i / n * Math.PI * 2, R = r * t * (1 + 0.09 * f(Math.cos(a) * 2, Math.sin(a) * 2) + 0.05 * f(a * 5, t * 3));
    pos.push(Math.cos(a) * R, j === m ? -0.05 : alto * (1 - t) ** 0.92 * (1 + 0.1 * f(a * 4, t * 5)), Math.sin(a) * R); col.push(...mezcla(NIEVE, falda, t * t * 0.8));
  }
  for (let i = 0; i < n; i++) idx.push(0, 1 + (i + 1) % n, 1 + i);
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  return forma(pos, idx, col);
}

const caja = (w, h, d, x, y, z, tono, chaflan = 0, giro) => ({ geo: chaflan ? bloque(w, h, d, chaflan) : new THREE.BoxGeometry(w, h, d), tono, en: [x, y, z], ...(giro ? { giro } : {}) });
const palo = (puntos, r, tono, n = 6) => ({ geo: tubo(puntos.map((p) => [...p, r]), n, 0), tono });
const ACERO = TONO.metalOscuro, LATA = '#C9CFD8';

/** Caseta de bombas (1,7 × 1,3, 1,5 de alto), con la bomba y sus cañerías al costado. Frente hacia +z */
export function caseta(fino = FINO) {
  const P = [caja(1.9, 0.1, 1.5, 0, 0.05, 0, '#A7A196', 0.03), caja(1.6, 1.12, 1.2, 0, 0.66, 0, '#E3E7EA', 0.03), caja(1.63, 0.26, 1.23, 0, 0.24, 0, '#4F7A8C'), caja(1.86, 0.09, 1.5, 0, 1.28, 0, '#56657A', 0.03, [0.07, 0, 0]),
    caja(0.42, 0.8, 0.05, -0.42, 0.52, 0.61, '#4F7A8C'), caja(0.05, 0.05, 0.04, -0.27, 0.52, 0.65, LATA), caja(0.58, 0.4, 0.05, 0.36, 0.78, 0.6, '#F4F6F8'), caja(0.5, 0.32, 0.05, 0.36, 0.78, 0.615, '#33485C'), caja(0.03, 0.32, 0.03, 0.36, 0.78, 0.64, '#F4F6F8'),
    palo([[0.7, 1.3, -0.5], [0.7, 2.15, -0.5]], 0.025, ACERO, 5), caja(0.34, 0.025, 0.025, 0.7, 2.02, -0.5, ACERO), caja(0.24, 0.025, 0.025, 0.7, 1.86, -0.5, ACERO)];
  if (fino) for (const y of [0.32, 0.4, 0.48]) P.push(caja(0.03, 0.03, 0.5, 0.82, y + 0.42, -0.2, '#9AA6B4')); // rejilla de ventilación
  return unir(P);
}
/** Bomba con su motor, sobre una base: entra por -x y sale por +z */
export function bomba(fino = FINO) {
  const n = fino ? 14 : 8, cil = (r, h, x, y, z, tono, giro) => ({ geo: new THREE.CylinderGeometry(r, r, h, n), tono, en: [x, y, z], giro });
  return unir([caja(0.9, 0.08, 0.5, 0, 0.04, 0, '#A7A196'), cil(0.15, 0.4, 0.16, 0.27, 0, '#4F7A8C', [0, 0, Math.PI / 2]), cil(0.2, 0.14, -0.16, 0.27, 0, LATA, [0, 0, Math.PI / 2]), cil(0.07, 0.12, 0.42, 0.27, 0, ACERO, [0, 0, Math.PI / 2])]);
}
/** Paneles solares en fila, inclinados hacia +z */
export function paneles({ n = 3, w = 0.92, h = 1.05, inclina = 0.62 } = {}) {
  const P = [], c = Math.cos(inclina), s = Math.sin(inclina), y0 = 0.34 + h / 2 * s;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w + 0.07), en = (u, v, fuera) => [x + u, y0 + v * s + fuera * c, -v * c + fuera * s], giro = [Math.PI / 2 - (Math.PI / 2 - inclina), 0, 0];
    const lamina = (a, l, g, u, v, fuera, tono) => P.push({ geo: new THREE.BoxGeometry(a, g, l), tono, en: en(u, v, fuera), giro });
    lamina(w, h, 0.05, 0, 0, 0, LATA); lamina(w - 0.07, h - 0.07, 0.02, 0, 0, 0.026, '#2F4566');
    for (const u of [-1 / 6, 1 / 6]) lamina(0.014, h - 0.07, 0.006, u * w, 0, 0.038, '#93A7C2');
    for (const v of [-0.25, 0, 0.25]) lamina(w - 0.07, 0.014, 0.006, 0, v * h, 0.038, '#93A7C2');
    for (const u of [-0.3, 0.3]) { P.push(caja(0.05, y0 - h * 0.3 * s, 0.05, x + u, (y0 - h * 0.3 * s) / 2, h * 0.3 * c, ACERO)); P.push(caja(0.05, y0 + h * 0.3 * s, 0.05, x + u, (y0 + h * 0.3 * s) / 2, -h * 0.3 * c, ACERO)); }
  }
  return unir(P);
}
/** Manga de viento: solo la tela, que nace en el origen y se extiende hacia +x */
export function manga(fino = FINO) {
  const n = fino ? 14 : 8, P = [], largo = 1.25, R = (u) => 0.19 - 0.1 * u, cae = (u) => -0.16 * u * u;
  for (let i = 0; i < 5; i++) {
    const a = i / 5, b = (i + 1) / 5, g = new THREE.CylinderGeometry(R(a), R(b), largo / 5, n, 1, true); g.rotateZ(Math.PI / 2);
    P.push({ geo: g, tono: i % 2 ? '#F3F1EC' : '#C08A66', en: [(a + b) / 2 * largo, cae((a + b) / 2), 0], giro: [0, 0, Math.atan2(cae(b) - cae(a), largo / 5)] });
  }
  const aro = new THREE.TorusGeometry(R(0), 0.016, 5, n); aro.rotateY(Math.PI / 2); P.push({ geo: aro, tono: ACERO });
  return unir(P);
}
/** Señal de seguridad sobria: un tablero con el triángulo de atención y dos líneas de texto dibujadas */
export function senal() {
  const tri = (r, z, tono) => { const g = new THREE.CylinderGeometry(r, r, 0.02, 3); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); return { geo: g, tono, en: [0, 1.27, z] }; };
  return unir([caja(0.06, 1.5, 0.06, -0.42, 0.75, 0, ACERO), caja(0.06, 1.5, 0.06, 0.42, 0.75, 0, ACERO), caja(1.16, 0.92, 0.05, 0, 1.16, 0.05, '#F4F6F8', 0.02), caja(1.04, 0.8, 0.012, 0, 1.16, 0.078, '#35506B'), caja(0.98, 0.74, 0.012, 0, 1.16, 0.084, '#F4F6F8'),
    tri(0.27, 0.095, '#2F3A48'), tri(0.215, 0.104, '#C6AC6E'), caja(0.035, 0.13, 0.012, 0, 1.3, 0.118, '#2F3A48'), caja(0.035, 0.035, 0.012, 0, 1.195, 0.118, '#2F3A48'), caja(0.72, 0.045, 0.012, 0, 0.97, 0.094, '#35506B'), caja(0.5, 0.045, 0.012, 0, 0.88, 0.094, '#35506B')]);
}
/** Pasarela con barandas para tomar muestras: nace en el origen (el borde de la piscina) y entra hacia -z */
export function pasarela({ largo = 1.3, ancho = 0.5 } = {}, fino = FINO) {
  const P = [caja(ancho, 0.05, largo, 0, 0.1, -largo / 2, '#9AA3AF')], h = 0.62;
  if (fino) for (let i = 0; i < 6; i++) P.push(caja(ancho, 0.012, 0.03, 0, 0.13, -largo * (i + 0.5) / 6, '#6B7685'));
  for (const l of [-1, 1]) {
    const x = l * ancho / 2;
    for (const z of [0, -largo / 2, -largo + 0.03]) P.push(caja(0.035, h, 0.035, x, 0.1 + h / 2, z, '#C6AC6E'));
    for (const y of [h, h * 0.55]) P.push(caja(0.032, 0.032, largo, x, 0.1 + y, -largo / 2, '#C6AC6E'));
    P.push(caja(0.05, 0.62, 0.05, x, -0.2, -largo + 0.1, ACERO)); // la pata, hasta el fondo
  }
  P.push(caja(ancho, 0.032, 0.032, 0, 0.1 + h, -largo + 0.03, '#C6AC6E'));
  return unir(P);
}
