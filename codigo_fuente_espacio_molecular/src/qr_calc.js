// Código QR hecho aquí mismo, sin internet y sin dependencias (1.5.0, bloque E). Escrito desde la norma ISO/IEC 18004: solo modo byte, versiones
// 1 a 12 y corrección M (se recupera con un 15 % dañado: un reflejo, una mancha del proyector). Puro: no sabe de la página ni de los enlaces.
//   codigoQR('https://…') → { version, lado, mascara, en(x, y) }   · null si no cabe en la versión 12 (287 bytes)
const CORRIGE = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22]; // bytes de corrección por bloque, por versión
const BLOQUES = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8];
export const VERSION_MAXIMA = 12;

const modulosDeDatos = (v) => { let n = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; } return n; };
const bytesTotales = (v) => Math.floor(modulosDeDatos(v) / 8);
const bytesDeDatos = (v) => bytesTotales(v) - CORRIGE[v] * BLOQUES[v];
/** Cuántos bytes de texto caben en una versión */
export const capacidad = (v) => bytesDeDatos(v) - (v < 10 ? 2 : 3);
// centros de las marcas de alineación
export function alineacion(v) { if (v < 2) return []; const n = Math.floor(v / 7) + 2, fin = 4 * v + 10; if (n === 2) return [6, fin]; return [6, (6 + fin) / 2, fin]; }

/* ---------- aritmética en GF(256) y corrección de errores Reed-Solomon ---------- */
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const por = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function generador(n) {
  let g = [1];
  for (let i = 0; i < n; i++) { const s = new Array(g.length + 1).fill(0); g.forEach((c, k) => { s[k] ^= c; s[k + 1] ^= por(c, EXP[i]); }); g = s; }
  return g;
}
export function correccion(datos, n) {
  const g = generador(n), r = new Uint8Array(n);
  for (const d of datos) { const f = d ^ r[0]; r.copyWithin(0, 1); r[n - 1] = 0; for (let i = 0; i < n; i++) r[i] ^= por(g[i + 1], f); }
  return r;
}

/* ---------- del texto a los bytes en el orden en que se dibujan ---------- */
export function bytesDe(texto, v) {
  const t = new TextEncoder().encode(texto), total = bytesDeDatos(v), b = new Uint8Array(total);
  let en = 0; const pon = (valor, bits) => { for (let i = bits - 1; i >= 0; i--, en++) if ((valor >>> i) & 1) b[en >> 3] |= 128 >> (en & 7); };
  pon(4, 4); pon(t.length, v < 10 ? 8 : 16); // modo byte y largo
  for (const x of t) pon(x, 8);
  en = Math.min(total * 8, en + 4); en = Math.ceil(en / 8) * 8; // cierre
  for (let k = en >> 3, r = 0; k < total; k++, r ^= 1) b[k] = r ? 0x11 : 0xec;
  return b;
}
function intercalar(datos, v) {
  const n = BLOQUES[v], ec = CORRIGE[v], total = bytesTotales(v), corto = Math.floor(total / n) - ec, largos = total % n, l = [];
  for (let i = 0, k = 0; i < n; i++) { const m = corto + (i >= n - largos ? 1 : 0), d = datos.subarray(k, k + m); k += m; l.push({ d, c: correccion(d, ec) }); }
  const r = [];
  for (let k = 0; k <= corto; k++) for (const x of l) if (k < x.d.length) r.push(x.d[k]);
  for (let k = 0; k < ec; k++) for (const x of l) r.push(x.c[k]);
  return r;
}

/* ---------- la matriz ---------- */
export const MASCARAS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => (x * y) % 2 + (x * y) % 3, (x, y) => ((x * y) % 2 + (x * y) % 3) % 2, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2];
/** Los 15 bits de formato: corrección M (00) y máscara, con su propia corrección */
export function bitsFormato(m) { let r = m; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); return ((m << 10) | r) ^ 0x5412; }
export function bitsVersion(v) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); return (v << 12) | r; }

function dibujar(v, bytes, mascara) {
  const L = 17 + 4 * v, m = new Uint8Array(L * L), fijo = new Uint8Array(L * L);
  const pon = (x, y, si) => { m[y * L + x] = si ? 1 : 0; fijo[y * L + x] = 1; };
  for (let i = 0; i < L; i++) { pon(6, i, i % 2 === 0); pon(i, 6, i % 2 === 0); } // líneas de ritmo
  for (const [cx, cy] of [[3, 3], [L - 4, 3], [3, L - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { // las tres esquinas
    const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < L && y >= 0 && y < L) pon(x, y, d !== 2 && d !== 4);
  }
  const A = alineacion(v), u = A.length - 1;
  A.forEach((cx, i) => A.forEach((cy, k) => { if ((!i && !k) || (!i && k === u) || (i === u && !k)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pon(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const f = bitsFormato(mascara), bf = (i) => (f >>> i) & 1;
  for (let i = 0; i <= 5; i++) pon(8, i, bf(i));
  pon(8, 7, bf(6)); pon(8, 8, bf(7)); pon(7, 8, bf(8));
  for (let i = 9; i < 15; i++) pon(14 - i, 8, bf(i));
  for (let i = 0; i < 8; i++) pon(L - 1 - i, 8, bf(i));
  for (let i = 8; i < 15; i++) pon(8, L - 15 + i, bf(i));
  pon(8, L - 8, 1);
  if (v >= 7) { const w = bitsVersion(v); for (let i = 0; i < 18; i++) { const a = L - 11 + (i % 3), b = Math.floor(i / 3), si = (w >>> i) & 1; pon(a, b, si); pon(b, a, si); } }
  // los datos, en zigzag de abajo a arriba y desde la derecha, ya con la máscara
  const tapa = MASCARAS[mascara]; let i = 0;
  for (let der = L - 1; der >= 1; der -= 2) {
    if (der === 6) der = 5;
    for (let k = 0; k < L; k++) for (let j = 0; j < 2; j++) {
      const x = der - j, y = ((der + 1) & 2) === 0 ? L - 1 - k : k, p = y * L + x;
      if (fijo[p]) continue;
      const bit = i < bytes.length * 8 ? (bytes[i >> 3] >>> (7 - (i & 7))) & 1 : 0; i++;
      m[p] = bit ^ (tapa(x, y) === 0 ? 1 : 0);
    }
  }
  return { L, m };
}
// lo difícil que es de leer (norma, 7.8.3): rachas, cuadros de 2 × 2, dibujos parecidos a una esquina y desequilibrio
function castigo({ L, m }) {
  let p = 0, negros = 0;
  const linea = (lee) => {
    let racha = 0, antes = -1, h = 0;
    for (let i = 0; i < L; i++) {
      const c = lee(i); if (c === antes) { racha++; if (racha === 5) p += 3; else if (racha > 5) p++; } else { antes = c; racha = 1; }
      h = ((h << 1) | c) & 0x7ff; if (i >= 10 && (h === 0x5d0 || h === 0x05d)) p += 40;
    }
  };
  for (let y = 0; y < L; y++) { linea((i) => m[y * L + i]); linea((i) => m[i * L + y]); }
  for (let y = 0; y < L - 1; y++) for (let x = 0; x < L - 1; x++) { const c = m[y * L + x]; if (c === m[y * L + x + 1] && c === m[(y + 1) * L + x] && c === m[(y + 1) * L + x + 1]) p += 3; }
  for (const c of m) negros += c;
  return p + Math.floor(Math.abs(negros * 20 - L * L * 10) / (L * L)) * 10;
}

export function codigoQR(texto, { minima = 1, mascara = null } = {}) {
  const largo = new TextEncoder().encode(texto).length;
  let v = minima; while (v <= VERSION_MAXIMA && capacidad(v) < largo) v++;
  if (v > VERSION_MAXIMA) return null;
  const bytes = intercalar(bytesDe(texto, v), v);
  let mejor = null;
  for (let k = 0; k < 8; k++) { if (mascara !== null && k !== mascara) continue; const d = dibujar(v, bytes, k), c = castigo(d); if (!mejor || c < mejor.c) mejor = { ...d, c, k }; }
  const { L, m } = mejor;
  return { version: v, lado: L, mascara: mejor.k, bytes, en: (x, y) => x >= 0 && y >= 0 && x < L && y < L && m[y * L + x] === 1 };
}

/** El dibujo como un solo trazo de SVG, con la zona blanca de 4 cuadros alrededor: { d, lado } */
export function trazoQR(q, zona = 4) {
  let d = '';
  for (let y = 0; y < q.lado; y++) for (let x = 0; x < q.lado; x++) { if (!q.en(x, y)) continue; let n = 1; while (q.en(x + n, y)) n++; d += `M${x + zona} ${y + zona}h${n}v1h-${n}z`; x += n - 1; }
  return { d, lado: q.lado + 2 * zona };
}
