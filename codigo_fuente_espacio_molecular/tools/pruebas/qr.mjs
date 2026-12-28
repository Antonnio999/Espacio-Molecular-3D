// Código QR propio (1.5.0): vectores conocidos de la norma y un lector mínimo, escrito aparte, que lee la matriz de vuelta como lo haría un
// celular: formato, máscara, zigzag, bloques, corrección de errores y texto. Así no depende de «se ve bien».
import { codigoQR, capacidad, correccion, bitsFormato, bitsVersion, alineacion, trazoQR, VERSION_MAXIMA } from '../../src/qr_calc.js';
import { leer } from '../lector_qr.mjs';

let fallas = 0, van = 0;
const ok = (que, si, mas = '') => { van++; if (!si) { fallas++; console.log(`✗ ${que}${mas ? `: ${mas}` : ''}`); } };
const igual = (que, a, b) => ok(que, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

/* ---------- vectores de la norma ---------- */
igual('corrección de «HELLO WORLD» 1-M', [...correccion([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17], 10)], [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
igual('los 8 formatos con corrección M', [0, 1, 2, 3, 4, 5, 6, 7].map((m) => bitsFormato(m).toString(2).padStart(15, '0')), ['101010000010010', '101000100100101', '101111001111100', '101101101001011', '100010111111001', '100000011001110', '100111110010111', '100101010100000']);
igual('las versiones 7 a 12', [7, 8, 9, 10, 11, 12].map((v) => bitsVersion(v).toString(2).padStart(18, '0')), ['000111110010010100', '001000010110111100', '001001101010011001', '001010010011010011', '001011101111110110', '001100011101100010']);
igual('cuántos bytes caben en cada versión (tabla 7, M, byte)', Array.from({ length: 12 }, (_, i) => capacidad(i + 1)), [14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287]);
igual('marcas de alineación (anexo E)', [1, 2, 6, 7, 8, 10, 12].map(alineacion), [[], [6, 18], [6, 34], [6, 22, 38], [6, 24, 42], [6, 28, 50], [6, 32, 58]]);

/* ---------- el lector mínimo (tools/lector_qr.mjs: no usa nada del generador) ---------- */
const revisar = (t, op, que = `«${t.slice(0, 30)}»`) => { const q = codigoQR(t, op), r = leer(q.en, q.lado); ok(`se lee de vuelta ${que} (versión ${q.version}, máscara ${q.mascara})`, r.texto === t && r.malos === 0 && r.mascara === q.mascara, JSON.stringify(r).slice(0, 160)); return q; };

for (let v = 1; v <= VERSION_MAXIMA; v++) for (let m = 0; m < 8; m++) { const t = Array.from({ length: capacidad(v) }, (_, i) => 'abcdefgXYZ0189-_.#/:'[(i * 7 + v * 3 + m) % 21]).join(''); revisar(t, { mascara: m }, `lleno, v${v} m${m}`); }
for (let v = 1; v <= VERSION_MAXIMA; v++) { const n = capacidad(v); ok(`con ${n} bytes usa la versión ${v}`, codigoQR('x'.repeat(n)).version === v); }
let s = 7; const azar = () => (s = (s * 48271) % 2147483647) / 2147483647;
for (let i = 0; i < 200; i++) revisar(Array.from({ length: 1 + Math.floor(azar() * 286) }, () => String.fromCharCode(33 + Math.floor(azar() * 94))).join(''), {}, `al azar ${i}`);
revisar('Química: H₂O ñ 😀'); revisar('');
ok('lo que no cabe no se inventa', codigoQR('x'.repeat(288)) === null && codigoQR('ñ'.repeat(144)) === null);

/* ---------- el dibujo ---------- */
{
  const q = codigoQR('https://ejemplo.cl/#enlace-ionico'), t = trazoQR(q), pintados = new Set();
  for (const [, x, y, n] of t.d.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let k = 0; k < +n; k++) pintados.add(`${+x + k},${y}`);
  let mal = 0; for (let y = 0; y < t.lado; y++) for (let x = 0; x < t.lado; x++) if (pintados.has(`${x},${y}`) !== q.en(x - 4, y - 4)) mal++;
  ok('el trazo pinta justo los cuadros negros', !mal); ok('con 4 cuadros blancos alrededor', t.lado === q.lado + 8 && [...pintados].every((k) => k.split(',').every((n) => +n >= 4 && +n < t.lado - 4)));
}
{ const t = performance.now(); for (let i = 0; i < 20; i++) codigoQR(`https://ejemplo.cl/pagina/#e1.sustancias-zoom.${'A1b2'.repeat(12)}${i}`); const ms = (performance.now() - t) / 20; ok(`un QR en menos de 15 ms (${ms.toFixed(1)})`, ms < 15); }
console.log(`qr: ${van - fallas} de ${van}`);
if (fallas) process.exit(1);
