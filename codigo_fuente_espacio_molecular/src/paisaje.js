// Paisaje (1.4.1): la maqueta que comparten las escenas de la naturaleza y la industria. Terreno cortado con sus capas, cordillera,
// agua, árboles, plantas, nubes, fábrica, autos y personas, todo hecho por código (ni un modelo ni una imagen).
//   - FORMAS: geometrías puras, sin navegador. Cada figura es UNA sola malla: sus colores van en los vértices, así que un árbol
//     entero (tronco, ramas y copa) se dibuja de una vez y con el mismo material que los demás.
//   - crearPaisaje(app): los materiales, las mallas listas para poner y la limpieza al salir (K.dispose()).
//   - fino: en celular las mismas figuras salen con menos de la mitad de los triángulos.
// Medidas y colores se revisan en tools/pruebas/arte3d.mjs. El decorado va con colores apagados: lo vivo es lo que se estudia.
import * as THREE from 'three';
import { LIVIANO } from './dispositivo.js';
import { azar, orillar, sinOrilla } from './arte3d.js';
import { microtex } from './microtex.js';

const FINO = !LIVIANO;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const frenar = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/* ---------- colores del decorado (saturación de 45 % para abajo; agua y Sol aparte) ---------- */
export const TONO = {
  pasto: '#7FA468', pastoOscuro: '#5F8A55', tierra: '#B79B7A', tierraHonda: '#97795C', roca: '#8B7B6E', rocaClara: '#A99B8C',
  salar: '#C9B48E', costra: '#EDE8DC', arena: '#D3C29C', hojaClara: '#6FA564', hoja: '#4F8A52', hojaOscura: '#3D7048', seco: '#A08A5E',
  tronco: '#8A694D', raiz: '#D9CBB2', monte: '#A48C78', monteOscuro: '#836D5E', nieve: '#F6F8FB', nube: '#F1F4F8', nubeGris: '#8C96A8',
  hormigon: '#B9B6AD', muro: '#D9CFBC', techo: '#8C5F52', metal: '#8A93A3', metalOscuro: '#4A5568', ventana: '#5E7A8C', goma: '#2B2E35',
  llanta: '#C3CAD4', camion: '#5B7FA3', auto: '#6C8DA8', naranjo: '#BE8E68', carbon: '#33363D', piel: '#E2B48C',
};

/* ---------- unir piezas en una sola malla ---------- */
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V(), _v = V(), _s = V();
const lineal = (hex) => { _c.set(hex); return [_c.r, _c.g, _c.b]; };
const mezclar = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const escalar3 = (e) => (Array.isArray(e) ? _s.set(...e) : _s.setScalar(e));
/** Cambia de lugar, de giro y de tamaño una pieza: { en: [x,y,z], giro: [x,y,z], escala: n | [x,y,z] } */
const pieza = (geo, tono, { en = [0, 0, 0], giro = [0, 0, 0], escala = 1 } = {}) => ({ geo, tono, en, giro, escala });
// piezas: [{ geo, tono: '#hex' | (x, y, z, nx, ny, nz) → [r, g, b] }]. Sin tono, la pieza conserva los colores que ya trae.
// suelo: altura del suelo; cerca de él todo se oscurece un poco, como en una maqueta de verdad (no hace falta otra sombra)
export function unir(piezas, { suelo = null, alto = 0.5, sombra = 0.28 } = {}) {
  let nv = 0, ni = 0;
  for (const { geo } of piezas) { const n = geo.attributes.position.count; nv += n; ni += geo.index ? geo.index.count : n; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v0 = 0, i0 = 0;
  for (const { geo, tono, en = [0, 0, 0], giro = [0, 0, 0], escala = 1 } of piezas) {
    const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, fijo = typeof tono === 'string' ? lineal(tono) : null;
    _m.compose(_p.set(...en), _q.setFromEuler(_e.set(...giro)), escalar3(escala)); _n.getNormalMatrix(_m);
    for (let i = 0; i < P.count; i++) {
      _p.fromBufferAttribute(P, i).applyMatrix4(_m); _v.fromBufferAttribute(N, i).applyMatrix3(_n).normalize();
      let c = fijo || (tono ? tono(_p.x, _p.y, _p.z, _v.x, _v.y, _v.z) : [C.getX(i), C.getY(i), C.getZ(i)]);
      if (suelo !== null) { const k = 1 - sombra * (1 - frenar(_p.y, suelo, suelo + alto)); c = c.map((x) => x * k); }
      const j = (v0 + i) * 3;
      pos[j] = _p.x; pos[j + 1] = _p.y; pos[j + 2] = _p.z; nor[j] = _v.x; nor[j + 1] = _v.y; nor[j + 2] = _v.z; col[j] = c[0]; col[j + 1] = c[1]; col[j + 2] = c[2];
    }
    const n = geo.index ? geo.index.count : P.count;
    for (let i = 0; i < n; i++) idx[i0 + i] = v0 + (geo.index ? geo.index.getX(i) : i);
    v0 += P.count; i0 += n;
    geo.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
const desde = (pos, idx, nor) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  if (nor) { g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; }
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let i = 0; i < N.count; i++) if (!(N.getX(i) || N.getY(i) || N.getZ(i))) N.setY(i, 1); // la punta de una hoja, donde todo se junta
  return g;
};
export const triangulos = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

/* ---------- ruido suave y repetible: de −1 a 1 ---------- */
export function ruido(semilla) {
  const r = azar(semilla), T = Array.from({ length: 256 }, () => r() * 2 - 1), en = (i, j) => T[(((i * 73) ^ (j * 151)) & 255)];
  const capa = (x, z) => {
    const i = Math.floor(x), j = Math.floor(z), u = frenar(x - i, 0, 1), w = frenar(z - j, 0, 1);
    return (en(i, j) * (1 - u) + en(i + 1, j) * u) * (1 - w) + (en(i, j + 1) * (1 - u) + en(i + 1, j + 1) * u) * w;
  };
  return (x, z) => capa(x, z) * 0.7 + capa(x * 2.3 + 17, z * 2.3 - 9) * 0.3;
}

/* ---------- formas simples ---------- */
const torno = (perfil, n) => new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), n);
// caja con las aristas suavizadas: una sola cara de chaflán por arista (44 triángulos; redondeada de verdad serían 300)
// Con r = 0 es una caja de 12, para los detalles chicos.
export function bloque(w, h, d, r = Math.min(w, h, d) * 0.12) {
  if (!r) return new THREE.BoxGeometry(w, h, d);
  const X = w / 2, Y = h / 2, Z = d / 2, pos = [], idx = [], nor = [];
  const cara = (ps, n) => { const b = pos.length / 3; ps.forEach((p) => { pos.push(...p); nor.push(...n); }); for (let i = 1; i < ps.length - 1; i++) idx.push(b, b + i, b + i + 1); };
  const orden = (ps, n) => { const [a, b, c] = ps.map((p) => V(...p)); return b.sub(a).cross(c.sub(a)).dot(V(...n)) < 0 ? [...ps].reverse() : ps; };
  const L = [X, Y, Z], ejes = [[1, 2], [2, 0], [0, 1]];
  for (let e = 0; e < 3; e++) for (const s of [-1, 1]) {
    const [a, b] = ejes[e], p = (u, v) => { const q = [0, 0, 0]; q[e] = s * L[e]; q[a] = u * (L[a] - r); q[b] = v * (L[b] - r); return q; }, n = [0, 0, 0]; n[e] = s;
    cara(orden([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], n), n);
  }
  const k = Math.SQRT1_2, t = 1 / Math.sqrt(3);
  for (let e = 0; e < 3; e++) for (const s of [-1, 1]) for (const u of [-1, 1]) { // las 12 aristas
    const [a, b] = ejes[e], p = (enA, l) => { const q = [0, 0, 0]; q[e] = l * (L[e] - r); q[a] = s * (enA ? L[a] : L[a] - r); q[b] = u * (enA ? L[b] - r : L[b]); return q; }, n = [0, 0, 0]; n[a] = s * k; n[b] = u * k;
    cara(orden([p(true, -1), p(true, 1), p(false, 1), p(false, -1)], n), n);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { // las 8 esquinas
    const n = [x * t, y * t, z * t];
    cara(orden([[x * X, y * (Y - r), z * (Z - r)], [x * (X - r), y * Y, z * (Z - r)], [x * (X - r), y * (Y - r), z * Z]], n), n);
  }
  return desde(pos, idx, nor);
}
const cilindro = (r, h, n = 14, rb = r) => new THREE.CylinderGeometry(r, rb, h, n, 1);
/** Tubo que se adelgaza por un camino [[x, y, z, radio], …] */
export function tubo(puntos, n = 6, pasos = 0) {
  const c = new THREE.CatmullRomCurve3(puntos.map(([x, y, z]) => V(x, y, z))), k = pasos || (puntos.length - 1) * 3, pos = [], idx = [];
  const marcos = c.computeFrenetFrames(k, false), r = (u) => { const q = u * (puntos.length - 1), i = Math.min(puntos.length - 2, Math.floor(q)); return puntos[i][3] + (puntos[i + 1][3] - puntos[i][3]) * (q - i); };
  for (let i = 0; i <= k; i++) {
    const p = c.getPoint(i / k), R = r(i / k);
    for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; _v.copy(marcos.normals[i]).multiplyScalar(Math.cos(a) * R).addScaledVector(marcos.binormals[i], Math.sin(a) * R).add(p); pos.push(_v.x, _v.y, _v.z); }
  }
  for (let i = 0; i < k; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  const p = c.getPoint(1); pos.push(p.x, p.y, p.z);
  for (let j = 0; j < n; j++) idx.push(k * n + j, k * n + (j + 1) % n, pos.length / 3 - 1);
  return desde(pos, idx);
}
// esfera sin costura (icosaedro con los vértices compartidos), para poder abollarla
function esferaPareja(detalle) {
  const g = new THREE.IcosahedronGeometry(1, detalle), P = g.attributes.position, ver = new Map(), pos = [], idx = [];
  for (let i = 0; i < P.count; i++) {
    const p = [P.getX(i), P.getY(i), P.getZ(i)], k = p.map((x) => Math.round(x * 1e4)).join();
    if (!ver.has(k)) { ver.set(k, pos.length / 3); pos.push(...p); }
    idx.push(ver.get(k));
  }
  g.dispose();
  return { pos, idx };
}
/** Varias bolas abolladas que forman un bulto (una copa, una nube). bolas: [[x, y, z, radio, achatado]]. Lo que queda adentro no se hace. */
export function racimo(bolas, { detalle = 2, base = -Infinity, abolladura = 0.08, semilla = 7 } = {}) {
  const f = ruido(semilla), { pos: E, idx: I } = esferaPareja(detalle), pos = [], idx = [];
  const dentro = (x, y, z, yo) => bolas.some(([a, b, c, r, k = 1], j) => j !== yo && ((x - a) ** 2 + ((y - b) / k) ** 2 + (z - c) ** 2) < (r * 0.93) ** 2);
  bolas.forEach(([x, y, z, r, k = 1], b) => {
    const n0 = pos.length / 3, hundido = [];
    for (let i = 0; i < E.length; i += 3) {
      const q = r * (1 + abolladura * f(E[i] * 2.1 + b * 5, E[i + 1] * 2.1 + E[i + 2] * 1.7)), px = x + E[i] * q, py = Math.max(base, y + E[i + 1] * q * k), pz = z + E[i + 2] * q;
      pos.push(px, py, pz); hundido.push(dentro(px, py, pz, b));
    }
    for (let i = 0; i < I.length; i += 3) if (!(hundido[I[i]] && hundido[I[i + 1]] && hundido[I[i + 2]])) idx.push(n0 + I[i], n0 + I[i + 1], n0 + I[i + 2]);
  });
  const usados = [...new Set(idx)].sort((a, b) => a - b), nuevo = new Map(usados.map((v, i) => [v, i]));
  return desde(usados.flatMap((v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]]), idx.map((v) => nuevo.get(v)));
}

function piedra(semilla, detalle = 1) {
  const { pos, idx } = esferaPareja(detalle), r = azar(semilla), k = Array.from({ length: pos.length / 3 }, () => 0.86 + r() * 0.22);
  for (let i = 0; i < pos.length; i++) pos[i] *= k[Math.floor(i / 3)];
  const g = desde(pos, idx).toNonIndexed(); g.computeVertexNormals(); return g;
}
/** Grupo de rocas facetadas: [[x, z, radio, '#tono'], …] */
export function rocas({ lista = [[0, 0, 0.66, '#968B7F'], [0.74, 0.12, 0.4, '#A99B8C'], [-0.64, 0.3, 0.3, '#857A70']], semilla = 8 } = {}, fino = FINO) {
  const r = azar(semilla);
  return unir(lista.map(([x, z, q, tono], i) => pieza(piedra(semilla + i, fino ? 2 : 1), tono, { en: [x, q * 0.62, z], giro: [0, r() * 6, 0], escala: [q, q * 0.8, q * 0.92] })), { suelo: 0, alto: 0.35, sombra: 0.35 });
}
/** Hoja: curva hacia abajo, con nervadura, dos caras. Nace en el origen y crece hacia +x. */
export function hoja(largo = 1, ancho = 0.4, cae = 0.35, n = 5) {
  const pos = [], idx = [];
  for (const cara of [1, -1]) {
    const b = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const u = i / n, w = ancho / 2 * Math.sin(Math.PI * Math.pow(u, 0.75)) ** 0.8, x = largo * u * (1 - 0.12 * cae * u), y = largo * (0.45 * u - (0.45 + cae) * u * u) * 0.8;
      for (const s of [-1, 0, 1]) pos.push(x, y + Math.abs(s) * w * 0.35 + cara * 0.012 * largo, s * w);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = b + i * 3 + j, c = a + 3; if (cara > 0) idx.push(a, a + 1, c, a + 1, c + 1, c); else idx.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  return desde(pos, idx);
}

/* ---------- terreno ---------- */
const lineas = (a, b, n, fijas) => {
  const l = [...fijas.filter((x) => x > a && x < b), a, b].sort((p, q) => p - q), paso = (b - a) / n, out = [];
  for (let i = 0; i < l.length - 1; i++) { const m = Math.max(1, Math.round((l[i + 1] - l[i]) / paso)); for (let k = 0; k < m; k++) out.push(l[i] + (l[i + 1] - l[i]) * k / m); }
  out.push(b);
  return out.filter((x, i) => !i || x - out[i - 1] > 1e-6);
};
/**
 * Un pedazo de terreno cortado como maqueta: techo con relieve, borde suavizado y un faldón con sus capas.
 *   ancho, fondo; radio de las esquinas; relieve(x, z) → alto; tono(x, z, y) → [r, g, b] | '#hex'
 *   capas: [[hasta qué alto baja, '#hex'], …] de arriba a abajo; la última marca el fondo de la maqueta
 *   xs, zs: líneas que la malla tiene que respetar (el borde de una piscina, la orilla de un lago)
 *   trama(x, z) → true donde lleva la textura del suelo (el resto usa un punto liso de ella)
 */
export function terreno({ ancho, fondo, radio = 0.8, relieve = () => 0, tono = TONO.pasto, capas = [[-1.2, TONO.tierra], [-2, TONO.roca]], xs = [], zs = [], trama = null, escalaTrama = 4, celda = 0, bisel = 0.14, semilla = 3 } = {}, fino = FINO) {
  const A = ancho / 2, F = fondo / 2, paso = celda || Math.max(ancho, fondo) / (fino ? 58 : 32), f = ruido(semilla + 50);
  const X = lineas(-A, A, ancho / paso, [-A + bisel, A - bisel, -A + radio, A - radio, ...xs]), Z = lineas(-F, F, fondo / paso, [-F + bisel, F - bisel, -F + radio, F - radio, ...zs]);
  const nx = X.length, nz = Z.length, pos = [], uv = [], col = [], idx = [], fijo = typeof tono === 'string' ? lineal(tono) : null;
  const color = (x, z, y) => { if (fijo) return fijo; const c = tono(x, z, y); return typeof c === 'string' ? lineal(c) : c; };
  // las esquinas de la cuadrícula se llevan a un cuarto de círculo
  const lugar = (x, z) => {
    const u = (Math.abs(x) - (A - radio)) / radio, w = (Math.abs(z) - (F - radio)) / radio;
    if (u <= 0 || w <= 0) return [x, z];
    return [Math.sign(x) * (A - radio + radio * u * Math.sqrt(1 - w * w / 2)), Math.sign(z) * (F - radio + radio * w * Math.sqrt(1 - u * u / 2))];
  };
  const alBorde = (x, z) => Math.min(A - Math.abs(x), F - Math.abs(z));
  const alto = (x, z, gx, gz) => { const d = Math.max(0, alBorde(gx, gz)), k = d >= bisel ? 0 : 1 - d / bisel; return relieve(x, z) - bisel * 0.6 * k * k; };
  const alt = [];
  for (const gz of Z) for (const gx of X) { const [x, z] = lugar(gx, gz), y = alto(x, z, gx, gz); pos.push(x, y, z); alt.push(y); }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    // la diagonal sigue el relieve: los taludes no salen dentados
    if (Math.abs(alt[a] - alt[d]) <= Math.abs(alt[b] - alt[c])) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d);
  }
  const techo = desde(pos, idx), N = techo.attributes.normal;
  const salP = [], salN = [], salC = [], salU = [], salI = [], listos = new Map();
  const punto = (i, conTrama) => {
    const k = `${i}${conTrama}`; if (listos.has(k)) return listos.get(k);
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; listos.set(k, salP.length / 3);
    salP.push(x, y, z); salN.push(N.getX(i), N.getY(i), N.getZ(i)); salC.push(...color(x, z, y)); salU.push(...(conTrama ? [x / escalaTrama, z / escalaTrama] : [0, 0]));
    return listos.get(k);
  };
  for (let t = 0; t < idx.length; t += 3) {
    const tri = [idx[t], idx[t + 1], idx[t + 2]], cx = tri.reduce((s, i) => s + pos[i * 3], 0) / 3, cz = tri.reduce((s, i) => s + pos[i * 3 + 2], 0) / 3, con = !!trama && trama(cx, cz);
    tri.forEach((i) => salI.push(punto(i, con)));
  }
  techo.dispose();
  // faldón: el contorno baja por cada capa. El límite entre dos capas ondula, como en un corte de tierra
  const borde = [];
  for (let i = 0; i < nx - 1; i++) borde.push((nz - 1) * nx + i);
  for (let j = nz - 1; j > 0; j--) borde.push(j * nx + nx - 1);
  for (let i = nx - 1; i > 0; i--) borde.push(i);
  for (let j = 0; j < nz - 1; j++) borde.push(j * nx);
  const m = borde.length, B = borde.map((i) => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
  const nor = B.map((_, i) => { const a = B[(i + m - 1) % m], b = B[(i + 1) % m]; return V(-(b.z - a.z), 0, b.x - a.x).normalize(); });
  const limite = (k, i) => (k < 0 ? B[i].y : capas[k][0] + (k === capas.length - 1 ? 0 : 0.16 * f(B[i].x * 0.55 + k * 9, B[i].z * 0.55) * Math.min(1, ancho / 14)));
  capas.forEach(([, hex], k) => {
    const c = lineal(hex), b0 = salP.length / 3;
    for (let fila = 0; fila < 2; fila++) for (let i = 0; i < m; i++) {
      const y = Math.min(B[i].y - 0.02 * (k + fila), limite(k - 1 + fila, i)), claro = (fila ? 0.9 : 1.02) * (1 + 0.05 * f(B[i].x * 3, B[i].z * 3 + k));
      salP.push(B[i].x, fila || k ? y : B[i].y, B[i].z); salN.push(nor[i].x, 0, nor[i].z); salC.push(...c.map((x) => x * claro)); salU.push(0, 0);
    }
    for (let i = 0; i < m; i++) { const q = (i + 1) % m; salI.push(b0 + i, b0 + m + i, b0 + q, b0 + q, b0 + m + i, b0 + m + q); }
  });
  // tapa de abajo
  const yb = capas[capas.length - 1][0], cb = lineal(capas[capas.length - 1][1]).map((x) => x * 0.6), t0 = salP.length / 3;
  salP.push(0, yb, 0); salN.push(0, -1, 0); salC.push(...cb); salU.push(0, 0);
  B.forEach((p) => { salP.push(p.x, yb, p.z); salN.push(0, -1, 0); salC.push(...cb); salU.push(0, 0); });
  for (let i = 0; i < m; i++) salI.push(t0, t0 + 1 + (i + 1) % m, t0 + 1 + i);
  const g = desde(salP, salI, salN);
  g.setAttribute('color', new THREE.Float32BufferAttribute(salC, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(salU, 2));
  return g;
}

/* ---------- cordillera ---------- */
/** picos: [[x, alto, ancho], …]. nieve: desde qué alto. Una sola malla facetada que nace del suelo por los cuatro lados. */
export function cordillera({ ancho = 24, fondo = 5, picos = [[-6, 3, 5], [0, 4, 6], [6, 3.2, 5]], nieve = 2.6, tono = TONO.monte, sombra = TONO.monteOscuro, semilla = 11, baja = 0.3 } = {}, fino = FINO) {
  const nx = fino ? 72 : 40, nz = fino ? 15 : 10, f = ruido(semilla), r = azar(semilla + 1), pos = [], idx = [];
  const alto = (x, z) => {
    let h = 0;
    for (const [px, ph, pw] of picos) { // cada cerro es una carpa con quebradas que bajan de la cima
      const dx = (x - px) / (pw / 2), dz = z / (fondo / 2), d = Math.hypot(dx, dz * 0.95), giro = Math.atan2(dz, dx);
      const quebrada = 0.13 * Math.sin(giro * 5 + px * 1.7) * Math.min(1, d * 2.5) * (1 - Math.min(1, d));
      h = Math.max(h, ph * Math.pow(Math.max(0, 1 - d + quebrada), 1.25));
    }
    return h * (1 + 0.14 * f(x * 0.8, z * 1.1)) + 0.1 * f(x * 1.6, z * 1.6) * Math.min(1, h);
  };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const orilla = !i || !j || i === nx || j === nz, mov = orilla ? 0 : 0.36;
    const x = -ancho / 2 + (i + (r() - 0.5) * mov) * ancho / nx, z = -fondo / 2 + (j + (r() - 0.5) * mov) * fondo / nz;
    pos.push(x, orilla ? -baja : alto(x, z) - baja * 0.4, z);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    if ([a, b, c, d].every((k) => pos[k * 3 + 1] < -baja * 0.2)) continue; // lo que queda bajo el suelo no se dibuja
    if (Math.abs(pos[a * 3 + 1] - pos[d * 3 + 1]) < Math.abs(pos[b * 3 + 1] - pos[c * 3 + 1])) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d);
  }
  const g = desde(pos, idx).toNonIndexed(); g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal, col = new Float32Array(P.count * 3), claro = lineal(tono), oscuro = lineal(sombra), blanco = lineal(TONO.nieve);
  for (let i = 0; i < P.count; i += 3) {
    const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, x = P.getX(i), z = P.getZ(i);
    const linea = nieve + 0.45 * f(x * 1.3 + 40, z * 1.3), c = y > linea && N.getY(i) > 0.28 ? blanco : mezclar(oscuro, claro, Math.min(1, 0.35 + 0.45 * frenar(y, 0, nieve) + 0.35 * r()));
    for (let k = 0; k < 3; k++) col.set(c, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/* ---------- agua: superficie con ondas; aOrilla vale 1 en el borde y 0 adentro ---------- */
/** Rectángulo de esquinas suaves (ancho, fondo) o laguna (contorno: ángulo → radio) */
export function superficieAgua({ ancho = 4, fondo = 3, contorno = null, orilla = 0.35 } = {}, fino = FINO) {
  const pos = [], ori = [], idx = [];
  if (contorno) {
    const n = fino ? 40 : 24, m = fino ? 5 : 3;
    pos.push(0, 0, 0); ori.push(0);
    for (let j = 1; j <= m + 1; j++) for (let i = 0; i < n; i++) { // el último anillo es la franja de la orilla
      const a = i / n * Math.PI * 2, R = contorno(a), q = j > m ? R : (R - orilla) * j / m;
      pos.push(Math.cos(a) * q, 0, Math.sin(a) * q); ori.push(j > m ? 1 : 0);
    }
    for (let i = 0; i < n; i++) idx.push(0, 1 + (i + 1) % n, 1 + i);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  } else {
    const paso = fino ? 0.4 : 0.8, A = ancho / 2, F = fondo / 2, X = lineas(-A, A, ancho / paso, [-A + orilla, A - orilla]), Z = lineas(-F, F, fondo / paso, [-F + orilla, F - orilla]);
    for (const z of Z) for (const x of X) { pos.push(x, 0, z); ori.push(Math.abs(x) > A - 1e-4 || Math.abs(z) > F - 1e-4 ? 1 : 0); }
    for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const a = j * X.length + i, c = a + X.length; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  const g = desde(pos, idx, pos.map((_, i) => (i % 3 === 1 ? 1 : 0)));
  g.setAttribute('aOrilla', new THREE.Float32BufferAttribute(ori, 1));
  return g;
}

/* ---------- plantas ---------- */
const verdeCopa = (claro, oscuro, y0, y1) => { const a = lineal(oscuro), b = lineal(claro); return (x, y, z, nx, ny) => mezclar(a, b, Math.min(1, 0.6 * frenar(y, y0, y1) + 0.45 * Math.max(0, ny))); };
/** tipo 'copa' (alto 3,3) o 'pino' (alto 3). partes: solo 'copa' o solo 'tronco', cuando la copa cambia de color aparte. */
export function arbol({ tipo = 'copa', claro = TONO.hojaClara, oscuro = TONO.hojaOscura, tronco = TONO.tronco, semilla = 5, parte = '' } = {}, fino = FINO) {
  const P = [], quiere = (p) => !parte || parte === p;
  if (tipo === 'pino') {
    if (quiere('tronco')) P.push(pieza(cilindro(0.1, 0.8, fino ? 8 : 6, 0.17), tronco, { en: [0, 0.4, 0] }));
    if (quiere('copa')) [[0.6, 1.35, 0.95], [1.25, 1.2, 0.76], [1.85, 1.15, 0.54]].forEach(([y, h, r], k) => {
      const n = fino ? 18 : 10, r1 = azar(semilla + k), dif = Array.from({ length: n }, (_, i) => (i % 2 ? 0.86 : 1.06) + r1() * 0.08), pos = [0, h, 0], idx = []; // faldas con puntas
      for (let j = 1; j <= 3; j++) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, q = r * [0, 0.42, 0.98, 0.35][j] * (j === 2 ? dif[i] : 1); pos.push(Math.cos(a) * q, j === 3 ? 0.14 : h * [1, 0.42, 0, 0][j] - (j === 2 && i % 2 === 0 ? 0.07 : 0), Math.sin(a) * q); }
      for (let i = 0; i < n; i++) { const b = (i + 1) % n; idx.push(0, 1 + b, 1 + i); for (let j = 0; j < 2; j++) { const a = 1 + j * n + i, c = 1 + j * n + b; idx.push(a, c, a + n, c, c + n, a + n); } }
      P.push(pieza(desde(pos, idx), verdeCopa(claro, oscuro, y, y + h), { en: [0, y, 0], giro: [0, k * 0.7, 0] }));
    });
  } else {
    if (quiere('tronco')) P.push(pieza(tubo([[0, 0, 0, 0.3], [0.02, 0.35, 0, 0.19], [-0.04, 1, 0, 0.15], [0.03, 1.7, 0, 0.1]], fino ? 8 : 5, fino ? 7 : 4), tronco),
      pieza(tubo([[-0.02, 0.9, 0, 0.09], [-0.3, 1.3, 0.05, 0.07], [-0.62, 1.6, 0.06, 0.05]], 5, 3), tronco), pieza(tubo([[0, 1.05, 0, 0.08], [0.32, 1.42, -0.04, 0.06], [0.6, 1.7, -0.05, 0.05]], 5, 3), tronco));
    if (quiere('copa')) P.push(pieza(racimo([[0, 2.15, 0, 0.95, 0.9], [-0.76, 1.8, 0.12, 0.62, 0.88], [0.8, 1.86, -0.06, 0.66, 0.88], [0.12, 2.8, 0.04, 0.58, 0.88], [0.05, 1.78, 0.5, 0.55, 0.85]], { detalle: fino ? 3 : 1, semilla, abolladura: 0.16 }), verdeCopa(claro, oscuro, 1.4, 3.1)));
  }
  return unir(P);
}
/** Planta con tallo, hojas curvas y (si se pide) raíces a la vista y nódulos. */
export function planta({ alto = 1.9, hojas = 7, ancho = 0.95, tono = TONO.hojaClara, oscuro = TONO.hoja, raices = 0, nodulos = null, semilla = 4 } = {}, fino = FINO) {
  const r = azar(semilla), n = fino ? 7 : 5, P = [pieza(tubo([[0, 0, 0, 0.1], [0.04, alto * 0.35, 0.02, 0.075], [-0.03, alto * 0.7, 0, 0.055], [0.02, alto, 0, 0.03]], fino ? 8 : 5, fino ? 8 : 5), oscuro)];
  const c = lineal(tono), o = lineal(oscuro), verde = (x, y, z, nx, ny) => mezclar(o, c, 0.4 + 0.6 * Math.max(0, ny));
  for (let i = 0; i < hojas; i++) { // de a pares, a un lado y al otro, más chicas hacia arriba
    const u = i / Math.max(1, hojas - 1), lado = i % 2 ? Math.PI : 0, l = ancho * (1 - 0.42 * u);
    P.push(pieza(hoja(l, l * 0.6, 0.3, n), verde, { en: [0, alto * (0.3 + 0.62 * u), 0], giro: [0.55, lado + (r() - 0.5) * 0.9, 0.3 + 0.25 * u] }));
  }
  P.push(pieza(hoja(ancho * 0.5, ancho * 0.26, 0.1, n), verde, { en: [0.02, alto * 0.97, 0], giro: [0, 0.6, 0.95] }));
  if (raices) for (const [x, z, l] of [[-0.5, 0.12, 0.8], [0.42, 0.1, 0.95], [0.02, 0.18, 1.3], [-0.25, 0.05, 1.1], [0.68, 0.15, 0.55]]) P.push(pieza(tubo([[0, 0.05, 0.02, 0.06], [x * 0.35, -l * 0.35 * raices, z * 0.5, 0.045], [x * 0.8, -l * 0.7 * raices, z, 0.03], [x, -l * raices, z, 0.012]], fino ? 6 : 4, fino ? 7 : 4), TONO.raiz));
  if (nodulos) nodulos.lugares.forEach(([x, y, z = 0.15, q = 0.12]) => P.push(pieza(new THREE.SphereGeometry(q, fino ? 12 : 8, fino ? 9 : 6), nodulos.tono, { en: [x, y, z] })));
  return unir(P);
}
/** Hongos: [[x, alto, radio], …] con sombrero, láminas claras y pintas. */
export function hongos({ lista = [[-0.45, 0.45, 0.3], [0.05, 0.66, 0.34], [0.5, 0.36, 0.26]], sombrero = '#A9705A', semilla = 2 } = {}, fino = FINO) {
  const P = [], r = azar(semilla), n = fino ? 16 : 10;
  lista.forEach(([x, a, q]) => {
    const z = (r() - 0.5) * 0.2, d = q / 0.3;
    P.push(pieza(torno([[0.0, 0], [0.1 * d, 0], [0.07 * d, a * 0.3], [0.062 * d, a]], Math.round(n * 0.6)), '#E9DFCF', { en: [x, 0, z] }));
    P.push(pieza(torno([[0.06 * d, 0.03 * d], [q * 0.94, -0.02 * d], [q, 0.03 * d], [q * 0.93, 0.11 * d], [q * 0.66, 0.21 * d], [q * 0.3, 0.26 * d], [0, 0.275 * d]], n), sombrero, { en: [x, a - 0.04, z], giro: [0.12, 0, (r() - 0.5) * 0.25] }));
    for (let i = 0; i < (fino ? 5 : 3); i++) { const g = r() * 0.6 + i * 1.256, k = 0.3 + 0.35 * (i % 2); P.push(pieza(new THREE.SphereGeometry(0.035 * d, 6, 4), '#F2EBDF', { en: [x + Math.cos(g) * q * k, a - 0.04 + (0.265 - 0.2 * k * k) * d, z + Math.sin(g) * q * k], escala: [1, 0.55, 1] })); }
  });
  return unir(P);
}

/* ---------- cielo ---------- */
/** Nube de base plana, de unas 5 unidades de ancho. */
export function nube({ claro = TONO.nube, oscuro = '#C3CBD8', escala = 1, semilla = 21 } = {}, fino = FINO) {
  const a = lineal(oscuro), b = lineal(claro);
  return unir([pieza(racimo([[-1.75, 0.3, 0, 0.72, 0.8], [-0.85, 0.62, 0.1, 0.98, 0.86], [0.35, 0.8, -0.05, 1.18, 0.86], [1.45, 0.52, 0.05, 0.86, 0.82], [2.15, 0.22, 0, 0.56, 0.8]], { detalle: fino ? 3 : 2, base: 0, semilla, abolladura: 0.07 }),
    (x, y, z, nx, ny) => mezclar(a, b, Math.min(1, 0.25 + 0.5 * frenar(y / escala, 0, 1.2) + 0.35 * Math.max(0, ny))), { escala })]);
}
/** El Sol: una esfera con rayos cortos, mirando a la cámara. */
export function sol({ r = 0.8, rayos = 10, claro = '#FFE08A', oscuro = '#F2B02E' } = {}, fino = FINO) {
  const a = lineal(oscuro), b = lineal(claro), P = [pieza(new THREE.SphereGeometry(r, fino ? 22 : 14, fino ? 14 : 9), (x, y, z, nx, ny, nz) => mezclar(a, b, Math.max(0, nz) ** 1.5))];
  for (let i = 0; i < rayos; i++) { const g = i / rayos * Math.PI * 2, l = r * (i % 2 ? 0.34 : 0.5), q = r * 1.2 + l / 2; P.push(pieza(fino ? new THREE.CapsuleGeometry(r * 0.085, l, 1, 6) : cilindro(r * 0.09, l * 1.2, 5), oscuro, { en: [Math.cos(g) * q, Math.sin(g) * q, 0], giro: [0, 0, g - Math.PI / 2] })); }
  return unir(P);
}

/* ---------- construcciones ---------- */
/** Fábrica (unas 2,4 de ancho; la chimenea llega a 2,7). userData.boca: por dónde sale el humo. */
export function fabrica({ muro = TONO.hormigon, techo = TONO.metalOscuro, chimenea = '#A88B7E' } = {}, fino = FINO) {
  const caja = (w, h, d, r) => bloque(w, h, d, fino ? r : 0);
  const P = [pieza(caja(2.5, 0.1, 1.2, 0.03), '#9A968C', { en: [0, 0.05, 0] }), pieza(caja(2.0, 1.0, 0.92, 0.05), muro, { en: [-0.1, 0.58, 0] })];
  for (let i = 0; i < 3; i++) { // techo de sierra, con su ventanal hacia un lado
    const x = -0.76 + i * 0.66, f = new THREE.Shape(); f.moveTo(-0.33, 0); f.lineTo(0.33, 0); f.lineTo(0.33, 0.06); f.lineTo(-0.27, 0.42); f.lineTo(-0.33, 0.42); f.closePath();
    P.push(pieza(new THREE.ExtrudeGeometry(f, { depth: 0.94, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 }), techo, { en: [x, 1.08, -0.47] }), pieza(caja(0.03, 0.26, 0.78, 0), '#B9CBD6', { en: [x - 0.355, 1.31, 0] }));
  }
  [-0.05, 0.4, 0.72].forEach((x) => P.push(pieza(caja(0.3, 0.34, 0.05, 0.015), '#E9E6DF', { en: [x, 0.72, 0.46] }), pieza(caja(0.23, 0.27, 0.05, 0), TONO.ventana, { en: [x, 0.72, 0.475] })));
  P.push(pieza(caja(0.5, 0.62, 0.05, 0.02), '#6C7480', { en: [-0.72, 0.4, 0.465] }));
  for (let i = 0; i < 4; i++) P.push(pieza(caja(0.46, 0.03, 0.03, 0), '#8A929E', { en: [-0.72, 0.2 + i * 0.13, 0.5] })); // portón enrollable
  P.push(pieza(torno([[0.27, 0], [0.25, 0.12], [0.2, 0.2], [0.15, 1.5], [0.19, 1.54], [0.19, 1.64], [0.13, 1.64], [0.12, 1.4], [0, 1.4]], fino ? 18 : 11), (x, y) => lineal(y > 2.42 || (y > 1.95 && y < 2.12) ? '#E4DCD2' : chimenea), { en: [1.08, 1.02, -0.02] }), pieza(caja(0.62, 1.0, 0.62, 0.04), muro, { en: [1.08, 0.56, 0] }));
  const g = unir(P, { suelo: 0.05, alto: 0.45, sombra: 0.22 }); g.userData.boca = V(1.08, 2.72, 0);
  return g;
}
/** Edificio con hileras de ventanas y remate. */
export function edificio({ ancho = 1, alto = 3, fondo = 1, tono = TONO.muro, ventana = TONO.ventana, remate = 'estanque' } = {}) {
  const P = [pieza(bloque(ancho, alto, fondo, 0.04), tono, { en: [0, alto / 2, 0] }), pieza(bloque(ancho + 0.08, 0.09, fondo + 0.08, 0.025), '#8D8A84', { en: [0, alto + 0.02, 0] })];
  const pisos = Math.max(2, Math.floor((alto - 0.35) / 0.42));
  for (let i = 0; i < pisos; i++) { // una franja de ventanas por piso, al frente y a los lados
    const y = 0.42 + i * ((alto - 0.5) / pisos);
    P.push(pieza(bloque(ancho * 0.8, 0.2, 0.03, 0), ventana, { en: [0, y, fondo / 2 + 0.005] }));
    for (const s of [-1, 1]) P.push(pieza(bloque(0.03, 0.2, fondo * 0.74, 0), ventana, { en: [s * (ancho / 2 + 0.005), y, 0] }));
    for (let k = 1; k < 3; k++) P.push(pieza(bloque(0.05, 0.22, 0.04, 0), tono, { en: [-ancho * 0.4 + k * ancho * 0.8 / 3, y, fondo / 2 + 0.01] }));
  }
  if (remate === 'estanque') P.push(pieza(cilindro(ancho * 0.17, 0.26, 10), TONO.metal, { en: [ancho * 0.18, alto + 0.2, -fondo * 0.1] }));
  else if (remate === 'caseta') P.push(pieza(bloque(ancho * 0.36, 0.28, fondo * 0.4, 0.03), tono, { en: [-ancho * 0.18, alto + 0.2, 0] }));
  return unir(P, { suelo: 0, alto: 0.5, sombra: 0.25 });
}

/* ---------- vehículos (miran a +x, apoyados en y = 0) ---------- */
const rueda = (P, x, y, z, r, a, n) => {
  const s = Math.sign(z) || 1;
  P.push(pieza(torno([[r * 0.5, -a / 2], [r * 0.86, -a / 2], [r, -a * 0.3], [r, a * 0.3], [r * 0.86, a / 2], [r * 0.6, a * 0.46]], n), TONO.goma, { en: [x, y, z], giro: [s * Math.PI / 2, 0, 0] }),
    pieza(torno([[r * 0.61, a * 0.46], [r * 0.5, a * 0.34], [r * 0.17, a * 0.42], [r * 0.14, a * 0.52], [0, a * 0.52]], n), TONO.llanta, { en: [x, y, z], giro: [s * Math.PI / 2, 0, 0] }));
};
const perfil = (puntos) => { const f = new THREE.Shape(); puntos.forEach((p, i) => (i ? (p.length === 4 ? f.quadraticCurveTo(...p) : f.lineTo(...p)) : f.moveTo(...p))); f.closePath(); return f; };
const lamina = (f, z, bisel, curvas) => { const g = new THREE.ExtrudeGeometry(f, { depth: z - 2 * bisel, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 1, curveSegments: curvas }); g.translate(0, 0, -(z - 2 * bisel) / 2); return g; };
/**
 * Auto de 4,4 de largo y 2,55 de alto. Las ruedas quedan en x = ±1,45 y el techo a 2,5: por ahí corre la corriente del rayo.
 * abierto: cabina hueca con pilares (se ve quién va adentro; el vidrio lo pone la escena con cabina()).
 */
export function auto({ tono = TONO.auto, abierto = false } = {}, fino = FINO) {
  const caja = (w, h, d, r) => bloque(w, h, d, fino ? r : 0);
  const P = [], n = fino ? 5 : 2, b = 0.07;
  P.push(pieza(lamina(perfil([[-2.12, 0.62], [-2.02, 0.55], [-1.98, 0.55], [-1.95, 1.06, -1.45, 1.08], [-0.95, 1.06, -0.92, 0.5], [0.92, 0.5], [0.95, 1.06, 1.45, 1.08], [1.95, 1.06, 1.98, 0.55], [2.06, 0.55], [2.14, 0.6, 2.14, 0.8], [2.12, 1.12, 1.8, 1.2], [1.35, 1.33], [-1.75, 1.36], [-2.1, 1.34, -2.13, 1.1]]), 1.6, b, n), tono));
  P.push(pieza(caja(2.3, 0.3, 1.2, 0), '#3A3E47', { en: [0, 0.68, 0] }), pieza(caja(3.9, 0.52, 1.02, 0), TONO.goma, { en: [0, 0.84, 0] })); // el piso y lo que tapa los huecos de las ruedas
  const cab = [[-1.75, 1.3], [-1.5, 2.2, -1.05, 2.42], [0.35, 2.42], [0.72, 2.38, 1.35, 1.3]];
  if (abierto) {
    P.push(pieza(lamina(perfil([[-1.12, 2.36], [0.42, 2.36], [0.36, 2.49], [-1.02, 2.5]]), 1.46, 0.05, n), tono));
    for (const s of [-1, 1]) for (const [x0, x1] of [[-1.68, -1.1], [-0.42, -0.36], [1.24, 0.4]]) P.push(pieza(tubo([[x0, 1.3, s * 0.68, 0.065], [(x0 + x1) / 2 + (x0 < -1 ? -0.1 : 0.06), 1.85, s * 0.66, 0.06], [x1, 2.4, s * 0.62, 0.06]], 6, 4), tono));
    for (const x of [-1.0, 0.05]) P.push(pieza(caja(0.42, 0.24, 1.1, 0.08), '#59616E', { en: [x + 0.12, 1.36, 0] }), pieza(caja(0.2, 0.75, 1.1, 0.08), '#59616E', { en: [x - 0.16, 1.62, 0], giro: [0, 0, 0.16] }));
  } else {
    P.push(pieza(lamina(perfil(cab), 1.36, 0.08, n), tono));
    for (const s of [-1, 1]) P.push(pieza(lamina(perfil([[-1.45, 1.42], [-1.25, 2.1, -0.95, 2.26], [-0.48, 2.28], [-0.48, 1.42]]), 0.06, 0.012, n), TONO.ventana, { en: [0, 0, s * 0.735] }), pieza(lamina(perfil([[-0.36, 1.42], [-0.36, 2.28], [0.3, 2.28], [0.56, 2.24, 1.04, 1.42]]), 0.06, 0.012, n), TONO.ventana, { en: [0, 0, s * 0.735] }));
    P.push(pieza(caja(0.05, 1.02, 1.16, 0), TONO.ventana, { en: [1.02, 1.84, 0], giro: [0, 0, 0.56] }), pieza(caja(0.05, 0.86, 1.14, 0), TONO.ventana, { en: [-1.6, 1.85, 0], giro: [0, 0, -0.42] }));
  }
  for (const s of [-1, 1]) {
    P.push(pieza(caja(0.07, 0.16, 0.34, 0.03), '#F4EFD9', { en: [2.15, 0.98, s * 0.52] }), pieza(caja(0.07, 0.16, 0.3, 0.03), '#A65F55', { en: [-2.16, 1.08, s * 0.54] }), pieza(caja(0.2, 0.045, 0.04, 0), TONO.metalOscuro, { en: [-0.55, 1.2, s * 0.82] }), pieza(caja(0.14, 0.12, 0.16, 0.04), tono, { en: [1.02, 1.5, s * 0.86] }));
    for (const x of [-1.45, 1.45]) rueda(P, x, 0.47, s * 0.68, 0.47, 0.3, fino ? 18 : 10);
  }
  P.push(pieza(caja(0.1, 0.16, 1.4, 0.04), TONO.metal, { en: [2.13, 0.62, 0] }), pieza(caja(0.1, 0.16, 1.4, 0.04), TONO.metal, { en: [-2.12, 0.66, 0] }));
  return unir(P);
}
/** El volante va del lado izquierdo del auto (mirando hacia adelante) */
export const volante = () => { const g = new THREE.TorusGeometry(0.2, 0.026, 6, 18); g.rotateY(Math.PI / 2); g.rotateZ(-0.35); return g; };
/** La cabina del auto abierto, para ponerle vidrio */
export const cabina = () => lamina(perfil([[-1.68, 1.32], [-1.45, 2.14, -1.06, 2.36], [0.36, 2.36], [0.68, 2.3, 1.24, 1.32]]), 1.28, 0.05, 4);
/** Camión aljibe: 3,1 de largo y 1,75 de alto. */
export function camion({ tono = TONO.camion, estanque = '#B8C0CA' } = {}, fino = FINO) {
  const caja = (w, h, d, r) => bloque(w, h, d, fino ? r : 0);
  const P = [], n = fino ? 20 : 12;
  P.push(pieza(caja(3.0, 0.14, 0.62, 0.03), TONO.metalOscuro, { en: [0, 0.46, 0] }));
  P.push(pieza(torno([[0, 0], [0.34, 0.02], [0.5, 0.1], [0.55, 0.22], [0.55, 1.68], [0.5, 1.8], [0.34, 1.88], [0, 1.9]], n), estanque, { en: [0.42, 1.08, 0], giro: [0, 0, Math.PI / 2] }));
  [-1.2, -0.52, 0.16].forEach((x) => P.push(pieza(new THREE.TorusGeometry(0.55, 0.03, 3, n), TONO.metal, { en: [x, 1.08, 0], giro: [0, Math.PI / 2, 0] })));
  P.push(pieza(cilindro(0.16, 0.12, 12), TONO.metalOscuro, { en: [-0.52, 1.66, 0] }), pieza(caja(1.3, 0.03, 0.26, 0), TONO.metalOscuro, { en: [-0.52, 1.64, 0] }));
  for (const x of [-1.05, 0]) for (const s of [-1, 1]) P.push(pieza(caja(0.12, 0.24, 0.1, 0), TONO.metalOscuro, { en: [x, 0.6, s * 0.28] }));
  P.push(pieza(lamina(perfil([[0.62, 0.42], [1.52, 0.42], [1.56, 0.44, 1.56, 0.5], [1.54, 0.98], [1.42, 1.6], [1.4, 1.66, 1.32, 1.66], [0.68, 1.66], [0.62, 1.66, 0.62, 1.6]]), 1.12, 0.05, 3), tono)); // cabina
  P.push(pieza(caja(0.04, 0.5, 0.9, 0), TONO.ventana, { en: [1.535, 1.27, 0], giro: [0, 0, 0.19] }));
  for (const s of [-1, 1]) {
    P.push(pieza(lamina(perfil([[0.78, 1.06], [1.4, 1.06], [1.3, 1.5], [0.78, 1.5]]), 0.05, 0.012, 2), TONO.ventana, { en: [0, 0, s * 0.565] }), pieza(caja(0.05, 0.1, 0.16, 0), '#F4EFD9', { en: [1.62, 0.66, s * 0.4] }), pieza(caja(0.05, 0.24, 0.1, 0), TONO.metalOscuro, { en: [1.4, 1.3, s * 0.68] }));
    for (const x of [-1.12, -0.52, 1.08]) rueda(P, x, 0.29, s * 0.44, 0.29, 0.22, fino ? 14 : 7);
  }
  P.push(pieza(caja(0.08, 0.16, 1.14, 0.03), TONO.metal, { en: [1.6, 0.46, 0] }));
  return unir(P);
}

/* ---------- animal y persona ---------- */
/** Vaca de 2,2 de largo, mirando a +x. */
export function vaca(fino = FINO) {
  const piel = '#F1EDE6', mancha = '#5B4E45', rosado = '#DDAFA6', negro = '#26262B', d = fino ? 2 : 1, P = [], claro = lineal(piel), oscuro = lineal(mancha);
  // el cuerpo es un solo bulto (panza, lomo y cuello): las manchas son parte de su color
  const lomo = tubo([[-0.93, 1.06, 0, 0.05], [-0.84, 1.03, 0, 0.34], [-0.5, 0.98, 0, 0.44], [-0.05, 0.94, 0, 0.47], [0.38, 0.98, 0, 0.43], [0.72, 1.12, 0, 0.32], [0.98, 1.29, 0, 0.21], [1.08, 1.35, 0, 0.1]], fino ? 18 : 10, fino ? 20 : 10);
  const manchas = [[-0.72, 1.12, 0.3, 0.3], [-0.02, 1.2, 0.42, 0.27], [0.45, 0.86, 0.42, 0.18], [-0.5, 1.1, -0.42, 0.3], [0.2, 1.05, -0.45, 0.26], [0.72, 1.25, 0.25, 0.14]];
  P.push(pieza(lomo, (x, y, z) => (manchas.some(([a, b, c, r]) => (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2 < r * r) ? oscuro : claro)));
  P.push(pieza(racimo([[1.04, 1.34, 0, 0.25, 0.95], [1.24, 1.24, 0, 0.19, 0.88]], { detalle: d, abolladura: 0.02 }), piel), pieza(new THREE.SphereGeometry(0.17, fino ? 12 : 8, fino ? 8 : 6), rosado, { en: [1.38, 1.19, 0], escala: [0.75, 0.8, 1.05] }));
  for (const s of [-1, 1]) {
    P.push(pieza(new THREE.SphereGeometry(0.028, 5, 4), negro, { en: [1.5, 1.22, s * 0.07] }), pieza(new THREE.SphereGeometry(0.045, 8, 6), negro, { en: [1.17, 1.43, s * 0.185] }), pieza(new THREE.SphereGeometry(0.015, 5, 4), '#FFFFFF', { en: [1.2, 1.45, s * 0.222] }));
    P.push(pieza(new THREE.SphereGeometry(1, 8, 6), mancha, { en: [0.94, 1.45, s * 0.31], escala: [0.07, 0.075, 0.17], giro: [s * 0.35, 0, 0] }), pieza(tubo([[1.0, 1.54, s * 0.12, 0.04], [1.02, 1.64, s * 0.19, 0.03], [1.05, 1.73, s * 0.18, 0.01]], 5, 4), '#E3D8C4'));
    for (const x of [-0.55, 0.5]) P.push(pieza(tubo([[x, 0.85, s * 0.23, 0.14], [x + 0.02, 0.42, s * 0.24, 0.075], [x, 0.1, s * 0.24, 0.075]], fino ? 8 : 5, 4), piel), pieza(cilindro(0.085, 0.11, fino ? 8 : 5, 0.1), negro, { en: [x, 0.055, s * 0.24] }));
  }
  P.push(pieza(new THREE.SphereGeometry(0.15, 10, 7), rosado, { en: [-0.3, 0.6, 0], escala: [1.1, 0.75, 0.9] }));
  P.push(pieza(tubo([[-0.84, 1.18, 0, 0.035], [-0.98, 0.95, 0.03, 0.026], [-0.98, 0.62, 0.02, 0.022]], 5, 5), piel), pieza(new THREE.SphereGeometry(0.075, 8, 6), mancha, { en: [-0.98, 0.56, 0.02], escala: [0.8, 1.4, 0.8] }));
  return unir(P);
}
/**
 * Persona de proporciones de adulto (alto en unidades de la escena), apoyada en y = 0 y mirando a +z.
 * Devuelve { cuerpo, brazoI, brazoD, hombro }: tres geometrías; las de los brazos nacen en el hombro (hombro = [±x, y]).
 */
export function persona({ ropa = '#5B7F9E', pantalon = '#4B566B', piel = TONO.piel, pelo = '#4A382D', alto = 1.8, sentada = false } = {}, fino = FINO) {
  const s = alto / 1.8, n = fino ? 9 : 6, P = [], B = (r, k = n + 3) => new THREE.SphereGeometry(r, k, Math.ceil(k * 0.75));
  if (!sentada) for (const l of [-1, 1]) { // sentada: las piernas quedan escondidas en el asiento
    P.push(pieza(tubo([[l * 0.078, 0.96, 0.004, 0.093], [l * 0.09, 0.74, 0.008, 0.087], [l * 0.1, 0.48, 0.012, 0.062], [l * 0.1, 0.3, 0, 0.06], [l * 0.1, 0.07, 0, 0.052]], n, fino ? 7 : 4), pantalon));
    P.push(pieza(racimo([[l * 0.104, 0.05, 0, 0.066, 0.8], [l * 0.11, 0.045, 0.11, 0.06, 0.72]], { detalle: 1, base: 0.002, abolladura: 0 }), '#33363D'));
  }
  // tronco torneado y aplastado: cadera, cintura, pecho y hombros en una sola curva
  P.push(pieza(torno([[0, 0.835], [0.06, 0.838], [0.13, 0.87], [0.165, 0.92], [0.17, 0.95]], n + 5), pantalon, { escala: [1, 1, 0.55] }));
  P.push(pieza(torno([[0.176, 0.92], [0.172, 1.0], [0.168, 1.1], [0.184, 1.25], [0.2, 1.38], [0.186, 1.46], [0.13, 1.515], [0.055, 1.54]], n + 5), ropa, { escala: [1.08, 1, 0.68] }));
  P.push(pieza(cilindro(0.046, 0.14, n, 0.054), piel, { en: [0, 1.56, 0] }), pieza(B(1), piel, { en: [0, 1.685, 0.005], escala: [0.092, 0.118, 0.103] }));
  P.push(pieza(new THREE.SphereGeometry(1, n + 5, n, 0, Math.PI * 2, 0, Math.PI * 0.56), pelo, { en: [0, 1.7, -0.008], escala: [0.104, 0.12, 0.116], giro: [-0.24, 0, 0] }));
  for (const l of [-1, 1]) P.push(pieza(B(0.011, 5), '#26262B', { en: [l * 0.036, 1.685, 0.104] }), pieza(B(0.02, 5), piel, { en: [l * 0.093, 1.675, 0], escala: [0.6, 1.1, 0.8] }));
  P.push(pieza(B(0.014, 5), piel, { en: [0, 1.66, 0.108] }));
  const brazo = (l) => { // manga con el hombro redondo, antebrazo y mano
    const g = unir([pieza(tubo([[-l * 0.05, 0.03, 0, 0.012], [-l * 0.012, 0, 0, 0.054], [l * 0.012, -0.1, 0, 0.052], [l * 0.02, -0.29, 0.01, 0.046]], n, fino ? 7 : 4), ropa),
      pieza(tubo([[l * 0.022, -0.26, 0.008, 0.038], [l * 0.022, -0.42, 0.03, 0.035], [l * 0.016, -0.57, 0.062, 0.028]], n, 3), piel), pieza(B(0.044, n - 1), piel, { en: [l * 0.014, -0.62, 0.072], escala: [0.75, 1.25, 0.95] })]);
    return g.scale(s, s, s);
  };
  const cuerpo = unir(P); cuerpo.scale(s, s, s);
  return { cuerpo, brazoI: brazo(-1), brazoD: brazo(1), hombro: [0.212 * s, 1.44 * s] };
}

/* ---------- la fábrica de cada escena ---------- */
// ondas: dos olas cruzadas. Suben y bajan los vértices de adentro (la orilla queda quieta) e inclinan la luz punto por punto
const OLA = `
uniform float uT; uniform float uOla;
vec3 ola(vec2 p) { // alto y pendientes
  vec2 a = vec2(1.9, 0.8), b = vec2(-0.9, 1.6), c = vec2(3.1, -2.3);
  float fa = dot(p, a) + uT * 1.1, fb = dot(p, b) - uT * 0.9, fc = dot(p, c) + uT * 1.4;
  return vec3(sin(fa) + sin(fb) + 0.4 * sin(fc), a.x * cos(fa) + b.x * cos(fb) + 0.4 * c.x * cos(fc), a.y * cos(fa) + b.y * cos(fb) + 0.4 * c.y * cos(fc));
}`;
function programaAgua(sh) {
  orillar(sh, this);
  sh.uniforms.uT = this.userData.uT; sh.uniforms.uOla = this.userData.uOla;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute float aOrilla;\nvarying float vBorde;\nvarying vec2 vEn;\nvarying vec3 vEjeX;\nvarying vec3 vEjeZ;${OLA}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    vBorde = aOrilla; vEn = (modelMatrix * vec4(position, 1.0)).xz; vEjeX = normalMatrix * vec3(1.0, 0.0, 0.0); vEjeZ = normalMatrix * vec3(0.0, 0.0, 1.0);
    transformed.y += ola(vEn).x * uOla * (1.0 - aOrilla);`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vBorde;\nvarying vec2 vEn;\nvarying vec3 vEjeX;\nvarying vec3 vEjeZ;${OLA}`)
    .replace('#include <color_fragment>', '#include <color_fragment>\nfloat bd = vBorde * vBorde;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.2 * bd);\ndiffuseColor.a *= 1.0 - 0.45 * bd;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 on = ola(vEn * 1.7);\nnormal = normalize(normal - (normalize(vEjeX) * on.y + normalize(vEjeZ) * on.z) * uOla * 1.6 * (1.0 - bd));');
}
const claveAgua = () => 'agua';

export function crearPaisaje(app) {
  const des = [], guardar = (x) => { des.push(x); return x; }, uT = { value: 0 };
  const mats = new Map(), mat = (k, hacer) => { if (!mats.has(k)) mats.set(k, guardar(hacer())); return mats.get(k); };
  const K = {
    guardar,
    // los dos acabados del decorado: mate (tierra, plantas, muros) y con algo de brillo (chapa, estanques, piel)
    mate: () => mat('mate', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 })),
    brillo: () => mat('brillo', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.08, envMapIntensity: 0.9 })),
    suelo: () => mat('suelo', () => sinOrilla(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }))), // visto casi de lado, la orilla lo mancharía
    // mate con una textura de suelo encima (se multiplica por el color de cada vértice)
    trama: (textura) => mat(`trama|${textura.uuid}`, () => sinOrilla(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, map: textura }))),
    /** Una geometría de FORMAS hecha malla, puesta en su lugar */
    malla(geo, { en = [0, 0, 0], giro = 0, escala = 1, brillo = false, material = null, padre = null } = {}) {
      const m = new THREE.Mesh(guardar(geo), material || (brillo ? K.brillo() : K.mate()));
      m.position.set(...en); m.rotation.y = giro; if (Array.isArray(escala)) m.scale.set(...escala); else m.scale.setScalar(escala);
      if (padre) padre.add(m);
      return m;
    },
    /** Agua viva: se mueve con el reloj del ambiente (la escena llama app.ambiente.usar() y soltar()) */
    agua({ tono = '#2E86C8', opacidad = 0.82, ola = 0.018, forma = {}, en = [0, 0, 0], padre = null, material = null } = {}) {
      const m = material || guardar(sinOrilla(Object.assign(new THREE.MeshStandardMaterial({ color: tono, transparent: true, opacity: opacidad, roughness: 0.12, metalness: 0, envMapIntensity: 1.1, depthWrite: false }), { onBeforeCompile: programaAgua, customProgramCacheKey: claveAgua })));
      if (!material) Object.assign(m.userData, { uT, uOla: { value: ola } });
      const o = new THREE.Mesh(guardar(superficieAgua(forma)), m);
      o.position.set(...en); o.renderOrder = 1;
      o.onBeforeRender = () => { uT.value = app.ambiente.t; };
      if (padre) padre.add(o);
      return o;
    },
    /** Sombras de contacto de todo lo que está quieto, en una sola malla: [[x, y, z, radio x, radio z], …] */
    sombras(lista, padre = null, fuerza = 1) {
      const pos = [], uv = [], idx = [];
      lista.forEach(([x, y, z, rx, rz = rx], i) => {
        for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x + a * rx * 1.3, y, z + b * rz * 1.3); uv.push((a + 1) / 2, (b + 1) / 2); }
        idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
      });
      const g = desde(pos, idx, pos.map((_, i) => (i % 3 === 1 ? 1 : 0))); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const m = mat(`sombra|${fuerza}`, () => new THREE.MeshBasicMaterial({ map: microtex.contacto(), transparent: true, depthWrite: false, toneMapped: false, opacity: fuerza, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
      const o = new THREE.Mesh(guardar(g), m); o.raycast = () => {}; o.userData.decorado = true;
      if (padre) padre.add(o);
      return o;
    },
    /** Velo de aire o de esmog: planos que se desvanecen en los bordes. perfil(u, v) → cuánto se ve ahí, de 0 a 1 */
    velo({ ancho, alto, planos = [0], tono = '#8FC1EA', opacidad = 0.2, perfil = (u, v) => Math.sin(v * Math.PI), en = [0, 0, 0], padre = null } = {}) {
      const nx = 14, ny = 8, pos = [], col = [], idx = [], borde = (u) => Math.min(1, u * 9, (1 - u) * 9);
      planos.forEach((z) => {
        const b = pos.length / 3;
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny; pos.push((u - 0.5) * ancho, v * alto, z); col.push(1, 1, 1, Math.max(0, perfil(u, v)) * borde(u) / planos.length); }
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
      });
      const g = desde(pos, idx, pos.map((_, i) => (i % 3 === 2 ? 1 : 0))); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      const o = new THREE.Mesh(guardar(g), guardar(new THREE.MeshBasicMaterial({ color: tono, vertexColors: true, transparent: true, opacity: opacidad, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false })));
      o.position.set(...en); o.raycast = () => {}; o.userData.decorado = true;
      if (padre) padre.add(o);
      return o;
    },
    /** Persona lista: { g, brazoI, brazoD, alto }. Los brazos giran en el hombro (rotation.x / rotation.z). */
    persona({ sombra = true, alto = 1.8, ...o } = {}) {
      const f = persona({ alto, ...o }), g = new THREE.Group(); g.add(K.malla(f.cuerpo, { brillo: true }));
      const [brazoI, brazoD] = [-1, 1].map((l) => { const b = new THREE.Group(); b.position.set(l * f.hombro[0], f.hombro[1], 0); b.rotation.z = l * 0.06; b.add(K.malla(l < 0 ? f.brazoI : f.brazoD, { brillo: true })); g.add(b); return b; });
      if (sombra) { const s = alto / 1.8; K.sombras([[0, 0.012 * s, 0.02 * s, 0.3 * s, 0.22 * s]], g); }
      return { g, brazoI, brazoD, alto };
    },
    dispose() { des.forEach((x) => x.dispose()); des.length = 0; mats.clear(); },
  };
  return K;
}
