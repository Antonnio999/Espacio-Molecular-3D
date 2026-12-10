// Lectura y escritura mínima de PNG (8 bits, RGB o RGBA, sin entrelazado: lo que entrega DevTools), solo con zlib.
// La usa comparar-recorrido.mjs. Solo para verificación.
import fs from 'node:fs';
import zlib from 'node:zlib';

/** Lee un PNG y lo devuelve como { ancho, alto, rgba: Uint8Array }. */
export function leerPng(archivo) {
  const b = fs.readFileSync(archivo);
  let o = 8, ancho = 0, alto = 0, tipo = 0;
  const idat = [];
  while (o < b.length) {
    const largo = b.readUInt32BE(o), t = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + largo);
    if (t === 'IHDR') {
      ancho = d.readUInt32BE(0); alto = d.readUInt32BE(4); tipo = d[9];
      if (d[8] !== 8 || d[12] !== 0 || (tipo !== 2 && tipo !== 6)) throw new Error(`${archivo}: PNG no soportado`);
    } else if (t === 'IDAT') idat.push(d);
    else if (t === 'IEND') break;
    o += 12 + largo;
  }
  const bpp = tipo === 6 ? 4 : 3, fila = ancho * bpp, crudo = zlib.inflateSync(Buffer.concat(idat));
  const px = new Uint8Array(fila * alto), rgba = new Uint8Array(ancho * alto * 4);
  for (let y = 0; y < alto; y++) {
    const f = crudo[y * (fila + 1)], ini = y * (fila + 1) + 1, d = y * fila;
    for (let x = 0; x < fila; x++) {
      const a = x >= bpp ? px[d + x - bpp] : 0, arriba = y ? px[d - fila + x] : 0, c = x >= bpp && y ? px[d - fila + x - bpp] : 0;
      let v = crudo[ini + x];
      if (f === 1) v += a;
      else if (f === 2) v += arriba;
      else if (f === 3) v += (a + arriba) >> 1;
      else if (f === 4) { const p = a + arriba - c, pa = Math.abs(p - a), pb = Math.abs(p - arriba), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? arriba : c; }
      px[d + x] = v & 255;
    }
  }
  for (let i = 0, j = 0; i < ancho * alto; i++, j += bpp) { rgba[4 * i] = px[j]; rgba[4 * i + 1] = px[j + 1]; rgba[4 * i + 2] = px[j + 2]; rgba[4 * i + 3] = bpp === 4 ? px[j + 3] : 255; }
  return { ancho, alto, rgba };
}

/** Escribe una imagen { ancho, alto, rgba } como PNG RGB. */
export function escribirPng(archivo, { ancho, alto, rgba }) {
  const crudo = Buffer.alloc((ancho * 3 + 1) * alto);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
    const i = 4 * (y * ancho + x), j = y * (ancho * 3 + 1) + 1 + 3 * x;
    crudo[j] = rgba[i]; crudo[j + 1] = rgba[i + 1]; crudo[j + 2] = rgba[i + 2];
  }
  const trozo = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t, 'latin1'), d]); const c = Buffer.alloc(4); c.writeUInt32BE(zlib.crc32(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(ancho, 0); ihdr.writeUInt32BE(alto, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(archivo, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', ihdr), trozo('IDAT', zlib.deflateSync(crudo, { level: 9 })), trozo('IEND', Buffer.alloc(0))]));
}

/** Achica una imagen promediando bloques de k×k píxeles. */
export function achicar({ ancho, alto, rgba }, k) {
  const an = Math.floor(ancho / k), al = Math.floor(alto / k), s = new Uint8Array(an * al * 4);
  for (let y = 0; y < al; y++) for (let x = 0; x < an; x++) {
    const t = [0, 0, 0];
    for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) { const i = 4 * ((y * k + dy) * ancho + x * k + dx); t[0] += rgba[i]; t[1] += rgba[i + 1]; t[2] += rgba[i + 2]; }
    const j = 4 * (y * an + x); s[j] = t[0] / (k * k); s[j + 1] = t[1] / (k * k); s[j + 2] = t[2] / (k * k); s[j + 3] = 255;
  }
  return { ancho: an, alto: al, rgba: s };
}
