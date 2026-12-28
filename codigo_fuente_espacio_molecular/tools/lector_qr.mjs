// Lector mínimo de códigos QR, para las pruebas (1.5.0): lee la matriz como lo haría un celular. No usa nada del generador de la app: tiene sus
// propias tablas y su propia aritmética, así un error de src/qr_calc.js no se tapa solo.
const alineacion = (v) => (v < 2 ? [] : v < 7 ? [6, 4 * v + 10] : [6, 2 * v + 8, 4 * v + 10]);
const EXP = [1]; for (let i = 1; i < 255; i++) { let x = EXP[i - 1] * 2; if (x > 255) x ^= 285; EXP.push(x); }
const mult = (a, b) => { let r = 0; for (; b; b >>= 1) { if (b & 1) r ^= a; a <<= 1; if (a & 256) a ^= 285; } return r; };
const TABLA = { 1: [10, [16]], 2: [16, [28]], 3: [26, [44]], 4: [18, [32, 32]], 5: [24, [43, 43]], 6: [16, [27, 27, 27, 27]], 7: [18, [31, 31, 31, 31]], 8: [22, [38, 38, 39, 39]], 9: [22, [36, 36, 36, 37, 37]], 10: [26, [43, 43, 43, 43, 44]], 11: [30, [50, 51, 51, 51, 51]], 12: [22, [36, 36, 36, 36, 36, 36, 37, 37]] };
const TAPA = [(f, c) => (f + c) % 2 === 0, (f) => f % 2 === 0, (f, c) => c % 3 === 0, (f, c) => (f + c) % 3 === 0, (f, c) => ((f >> 1) + Math.floor(c / 3)) % 2 === 0, (f, c) => (f * c) % 2 + (f * c) % 3 === 0, (f, c) => ((f * c) % 2 + (f * c) % 3) % 2 === 0, (f, c) => ((f + c) % 2 + (f * c) % 3) % 2 === 0];
/** en(x, y): ¿es negro ese cuadro? L: cuadros por lado. Devuelve { texto, malos, mascara } o { error } */
export function leer(en, L) {
  const v = (L - 17) / 4, N = (f, c) => (en(c, f) ? 1 : 0);
  // formato: las dos copias
  const uno = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]].map(([f, c]) => N(f, c)).join('');
  const dos = [...Array.from({ length: 7 }, (_, i) => N(L - 1 - i, 8)), ...Array.from({ length: 8 }, (_, i) => N(8, L - 8 + i))].join('');
  if (uno !== dos) return { error: 'las dos copias del formato no coinciden' };
  const datosF = (parseInt(uno, 2) ^ 0x5412) >> 10; if (datosF >> 3 !== 0) return { error: 'no es corrección M' };
  const tapa = TAPA[datosF & 7], reservado = (f, c) => {
    if ((f < 9 && c < 9) || (f < 9 && c >= L - 8) || (f >= L - 8 && c < 9) || f === 6 || c === 6) return true;
    if (v >= 7 && ((f < 6 && c >= L - 11) || (c < 6 && f >= L - 11))) return true;
    const A = alineacion(v), u = A.length - 1; return A.some((a, i) => A.some((b, k) => !((!i && !k) || (!i && k === u) || (i === u && !k)) && Math.abs(f - a) <= 2 && Math.abs(c - b) <= 2));
  };
  const bits = []; let sube = true;
  for (let c = L - 1; c > 0; c -= 2) { if (c === 6) c--; for (let k = 0; k < L; k++) { const f = sube ? L - 1 - k : k; for (const q of [c, c - 1]) if (!reservado(f, q)) bits.push(N(f, q) ^ (tapa(f, q) ? 1 : 0)); } sube = !sube; }
  const palabras = []; for (let i = 0; i + 8 <= bits.length; i += 8) palabras.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const [ec, largos] = TABLA[v], bl = largos.map(() => []); let p = 0;
  for (let k = 0; k < Math.max(...largos); k++) largos.forEach((n, i) => { if (k < n) bl[i].push(palabras[p++]); });
  for (let k = 0; k < ec; k++) largos.forEach((_, i) => bl[i].push(palabras[p++]));
  if (p !== palabras.length) return { error: `sobran palabras: ${p} de ${palabras.length}` };
  let malos = 0; for (const b of bl) for (let i = 0; i < ec; i++) if (b.reduce((s, x) => mult(s, EXP[i]) ^ x, 0)) malos++;
  const d = bl.flatMap((b, i) => b.slice(0, largos[i])).map((x) => x.toString(2).padStart(8, '0')).join('');
  if (d.slice(0, 4) !== '0100') return { error: 'no es modo byte' };
  const q = v < 10 ? 8 : 16, n = parseInt(d.slice(4, 4 + q), 2), l = []; for (let i = 0; i < n; i++) l.push(parseInt(d.substr(4 + q + i * 8, 8), 2));
  return { texto: new TextDecoder().decode(new Uint8Array(l)), malos, mascara: datosF & 7 };
}
