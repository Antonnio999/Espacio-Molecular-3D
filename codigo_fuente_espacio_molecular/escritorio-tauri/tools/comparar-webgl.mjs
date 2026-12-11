// Compara las capturas de medir-webgl.mjs (antes y después): cuánto cambió cada imagen y una vista lado a lado.
//   node tools/comparar-webgl.mjs            → verificacion\fase3-v2\comparacion\ y la tabla en pantalla
import fs from 'node:fs';
import path from 'node:path';
import { leerPng, escribirPng } from './png.mjs';

const BASE = path.resolve(import.meta.dirname, '..', 'verificacion', 'fase3-v2');
const salida = path.join(BASE, 'comparacion');
fs.mkdirSync(salida, { recursive: true });

for (const n of fs.readdirSync(path.join(BASE, 'antes')).filter((x) => x.endsWith('.png')).sort()) {
  const a = leerPng(path.join(BASE, 'antes', n)), b = leerPng(path.join(BASE, 'despues', n));
  let algo = 0, mucho = 0;
  for (let i = 0; i < a.rgba.length; i += 4) {
    const d = Math.max(Math.abs(a.rgba[i] - b.rgba[i]), Math.abs(a.rgba[i + 1] - b.rgba[i + 1]), Math.abs(a.rgba[i + 2] - b.rgba[i + 2]));
    if (d > 12) algo++;
    if (d > 48) mucho++;
  }
  const tot = a.ancho * a.alto, SEP = 12, ancho = a.ancho * 2 + SEP;
  const rgba = new Uint8Array(ancho * a.alto * 4).fill(90);
  for (let y = 0; y < a.alto; y++) {
    rgba.set(a.rgba.subarray(y * a.ancho * 4, (y + 1) * a.ancho * 4), y * ancho * 4);
    rgba.set(b.rgba.subarray(y * a.ancho * 4, (y + 1) * a.ancho * 4), (y * ancho + a.ancho + SEP) * 4);
  }
  escribirPng(path.join(salida, n), { ancho, alto: a.alto, rgba }); // izquierda: antes · derecha: después
  console.log(`${n.padEnd(34)} píxeles distintos: ${(100 * algo / tot).toFixed(2).padStart(6)} %   muy distintos: ${(100 * mucho / tot).toFixed(2).padStart(6)} %`);
}
