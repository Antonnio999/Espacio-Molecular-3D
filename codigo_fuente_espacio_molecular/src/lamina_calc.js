// Cuentas de «Crear lámina» (sin THREE ni página: se prueban en tools/pruebas/lamina.mjs): medidas de la hoja, mosaico, encuadre, barra de
// escala, reparto de la orilla, transparencia y los datos que van escritos dentro del PNG.

/* ---------- tamaños ---------- */
// ppp: puntos por pulgada (al insertarla en Word o imprimirla mide lo que dice). letra: lo mínimo que debe medir la letra, en píxeles de la
// hoja: 8 puntos en papel; en una diapositiva, lo que se lee desde el fondo de la sala
export const TAMANOS = [
  { id: 'diapositiva', t: 'Diapositiva', w: 3840, h: 2160, letra: 26 },
  { id: 'carta', t: 'Carta', w: 3300, h: 2550, ppp: 300 },
  { id: 'media', t: 'Media carta', w: 2550, h: 1650, ppp: 300 },
  { id: 'cuadrada', t: 'Cuadrada', w: 2048, h: 2048, letra: 24 },
  { id: 'pantalla', t: 'Pantalla' },
];
export const FONDOS = [['blanco', 'Blanco'], ['tema', 'Del tema'], ['transparente', 'Transparente']];
export const ETIQUETAS = [['todas', 'Todos'], ['principales', 'Principales'], ['ninguna', 'Ninguno'], ['numeros', 'Números']];
export const TOPE_CELULAR = 2560;
const PUNTOS = 8; // la letra más chica que se acepta en papel

/** Medidas de la hoja en píxeles. vista: { w, h, dpr } de la pantalla. tope: el lado más largo que se permite (0 = sin tope) */
export function medidas(id, vista, tope = 0) {
  const T = TAMANOS.find((x) => x.id === id) || TAMANOS[0];
  let w = T.w, h = T.h, ppp = T.ppp || 0, letra = ppp ? PUNTOS / 72 * ppp : T.letra;
  if (!w) { w = Math.round(vista.w * vista.dpr); h = Math.round(vista.h * vista.dpr); letra = 0; }
  const k = tope && Math.max(w, h) > tope ? tope / Math.max(w, h) : 1;
  return { id: T.id, W: Math.round(w * k), H: Math.round(h * k), ppp: ppp * k, letra: letra * k };
}

/** Baldosas que cubren W × H sin huecos ni repetidos: [{ x, y, w, h }] */
export function mosaico(W, H, lado = 1024) {
  const l = [];
  for (let y = 0; y < H; y += lado) for (let x = 0; x < W; x += lado) l.push({ x, y, w: Math.min(lado, W - x), h: Math.min(lado, H - y) });
  return l;
}

/** Qué parte de la pantalla va en la hoja: la zona donde está el modelo queda entera y centrada en el hueco libre de la hoja. s: píxeles de
 *  la hoja por cada píxel de la pantalla; (x, y): el punto de la pantalla que cae en la esquina de la hoja */
export function encaje(zona, hueco) {
  const zw = Math.max(1, zona.x1 - zona.x0), zh = Math.max(1, zona.y1 - zona.y0), hw = Math.max(1, hueco.x1 - hueco.x0), hh = Math.max(1, hueco.y1 - hueco.y0);
  const s = Math.min(hw / zw, hh / zh);
  return { s, x: (zona.x0 + zona.x1) / 2 - (hueco.x0 + hueco.x1) / 2 / s, y: (zona.y0 + zona.y1) / 2 - (hueco.y0 + hueco.y1) / 2 / s };
}

/** Los bordes de lo dibujado en un cuadro RGBA (filas de abajo hacia arriba, como las entrega WebGL), en partes de 0 a 1. null: no hay nada */
export function contorno(d, w, h, minimo = 24) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0, k = y * w * 4 + 3; x < w; x++, k += 4) if (d[k] > minimo) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0: x0 / w, x1: (x1 + 1) / w, y0: 1 - (y1 + 1) / h, y1: 1 - y0 / h };
}
/** La zona del modelo sin el aire que sobra alrededor: así llena la hoja. Nunca muestra menos de lo dibujado dentro de la zona ni agranda más de `tope` */
export function ajustar(zona, lleno, { aire = 0.05, tope = 2.2 } = {}) {
  if (!lleno) return zona;
  const zw = zona.x1 - zona.x0, zh = zona.y1 - zona.y0, m = Math.max(lleno.x1 - lleno.x0, lleno.y1 - lleno.y0) * aire;
  const eje = (a, b, z0, z1, largo) => {
    let p = Math.max(z0, a - m), q = Math.min(z1, b + m); if (q <= p) return [z0, z1];
    const falta = largo / tope - (q - p); if (falta > 0) { p -= falta / 2; q += falta / 2; if (p < z0) { q += z0 - p; p = z0; } if (q > z1) { p -= q - z1; q = z1; } }
    return [p, q];
  };
  const [x0, x1] = eje(lleno.x0, lleno.x1, zona.x0, zona.x1, zw), [y0, y1] = eje(lleno.y0, lleno.y1, zona.y0, zona.y1, zh);
  return { x0, x1, y0, y1 };
}

/* ---------- barra de escala ---------- */
const escrito = (x) => String(x).replace('.', ',');
/** El número redondo (1, 2 o 5 × 10ⁿ) más grande que cabe en `cabe` píxeles. pxPorPm: píxeles que mide un picómetro */
export function barraEscala(pxPorPm, cabe) {
  if (!(pxPorPm > 0) || !(cabe > 0) || !Number.isFinite(pxPorPm)) return null;
  const tope = cabe / pxPorPm;
  let mejor = 0;
  for (let n = Math.floor(Math.log10(tope)) - 1; n <= Math.floor(Math.log10(tope)) + 1; n++) for (const u of [1, 2, 5]) { const v = Number((u * 10 ** n).toPrecision(1)); if (v <= tope * (1 + 1e-9) && v > mejor) mejor = v; }
  if (!(mejor > 0)) return null;
  return { pm: mejor, px: mejor * pxPorPm, texto: mejor >= 1000 ? `${escrito(Number((mejor / 1000).toPrecision(3)))} nm` : `${escrito(mejor)} pm` };
}

/* ---------- reparto de la orilla: título arriba; leyenda, escala y crédito abajo ---------- */
/** anchos: lo que mide cada dato de la leyenda, la escala y el crédito. Devuelve dónde va cada cosa y el hueco que queda para el modelo */
export function reparto({ W, H, titulo = false, leyenda = [], escala = 0, credito = 0 }) {
  const u = Math.min(W, H) / 1000, m = Math.round(28 * u), letra = Math.max(11, Math.round(14.5 * u)), grande = Math.max(16, Math.round(30 * u));
  const fila = Math.round(letra * 1.9), sep = Math.round(letra * 1.6), r = { u, margen: m, letra, grande, leyenda: [] };
  let y1 = H - m, y0 = m;
  if (titulo) { r.titulo = { x: W / 2, y: m + grande * 0.6 }; y0 = Math.round(m + grande * 1.6); }
  if (escala || credito) {
    // si no caben en una línea, el crédito baja a la suya
    const dos = escala && credito && escala + credito + sep > W - 2 * m;
    if (credito) r.credito = { x: W - m, y: y1 - letra * 0.5 };
    if (escala) r.escala = { x: m, y: y1 - letra * 0.5 - (dos ? fila : 0) };
    y1 -= fila * (dos ? 2 : 1);
  }
  if (leyenda.length) {
    const filas = [[]]; let usa = 0;
    leyenda.forEach((w, i) => { const f = filas[filas.length - 1]; if (f.length && usa + sep + w > W - 2 * m) { filas.push([i]); usa = w; } else { usa += (f.length ? sep : 0) + w; f.push(i); } });
    filas.forEach((f, k) => {
      const ancho = f.reduce((a, i) => a + leyenda[i], 0) + sep * (f.length - 1), y = y1 - letra * 0.5 - fila * (filas.length - 1 - k);
      let x = (W - ancho) / 2;
      for (const i of f) { r.leyenda[i] = { x, y }; x += leyenda[i] + sep; }
    });
    y1 -= fila * filas.length;
  }
  r.hueco = { x0: m, y0, x1: W - m, y1: Math.max(y0 + 1, y1) };
  return r;
}

/* ---------- letra que se lee ---------- */
const chocan = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/** Cuánto se agranda cada letrero para llegar al mínimo, sin que pise a otro que antes no pisaba. l: [{ x, y, w, h, letra, ax, ay }] en píxeles
 *  de la hoja, del más importante al menos; (ax, ay): el punto que no se mueve al agrandar, de 0 a 1 */
export function agrandes(l, minimo, tope = 1.8) {
  const con = (q, k) => ({ x: q.x + q.ax * q.w * (1 - k), y: q.y + q.ay * q.h * (1 - k), w: q.w * k, h: q.h * k }), ahora = l.map((q) => con(q, 1)), r = l.map(() => 1);
  l.forEach((q, i) => {
    const quiere = Math.min(tope, minimo / q.letra);
    if (!(quiere > 1.01)) return;
    const libres = ahora.filter((o, j) => j !== i && !chocan(ahora[i], o));
    for (let k = quiere; k > 1.01; k -= (quiere - 1) / 6) { const c = con(q, k); if (!libres.some((o) => chocan(c, o))) { ahora[i] = c; r[i] = k; break; } }
  });
  return r;
}

/* ---------- líneas: miden siempre 1 píxel, así que en una hoja grande se dibujan corridas hasta juntar el grosor que tenían ---------- */
export function desfases(grosor) {
  const n = Math.max(1, Math.min(4, Math.round(grosor))), l = [];
  if (n === 1) return [[0, 0]];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i - (n - 1) / 2, y = j - (n - 1) / 2; if (Math.hypot(x, y) <= n / 2 + 0.15) l.push([x, y]); }
  return l;
}
/** La transparencia de cada pasada para que, juntas, se vean como una sola de opacidad a */
export const opacidadDe = (a, grosor) => (a >= 1 ? 1 : 1 - (1 - a) ** (1 / Math.max(1, Math.min(4, Math.round(grosor)))));

/* ---------- de la tarjeta de video al PNG ---------- */
/** La tarjeta entrega la imagen de abajo hacia arriba y con cada color ya multiplicado por su transparencia. Aquí se da vuelta y se deshace
 *  esa multiplicación: si no, los bordes de los letreros quedan con una sombra oscura */
export function pasarPixeles(de, a, W, H, gris = false) {
  for (let y = 0; y < H; y++) {
    let i = (H - 1 - y) * W * 4, o = y * W * 4;
    for (let x = 0; x < W; x++, i += 4, o += 4) {
      const al = de[i + 3];
      if (!al) { a[o] = a[o + 1] = a[o + 2] = a[o + 3] = 0; continue; }
      let r = de[i], g = de[i + 1], b = de[i + 2];
      if (al < 255) { const k = 255 / al; r *= k; g *= k; b *= k; }
      if (gris) r = g = b = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      a[o] = r; a[o + 1] = g; a[o + 2] = b; a[o + 3] = al; // (el arreglo de destino redondea y pone tope solo)
    }
  }
  return a;
}
/** El mismo gris para lo que se escribe aparte (leyenda, fondo) */
export function enGris(hex) {
  const n = parseInt(hex.slice(1), 16), v = Math.round(0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255));
  return `#${v.toString(16).padStart(2, '0').repeat(3)}`.toUpperCase();
}

/* ---------- datos dentro del PNG ---------- */
let tabla = null;
export function crc32(b) {
  if (!tabla) tabla = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  let c = 0xFFFFFFFF;
  for (let i = 0; i < b.length; i++) c = tabla[(c ^ b[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
const FIRMA = [137, 80, 78, 71, 13, 10, 26, 10];
export const esPNG = (b) => b.length > 33 && FIRMA.every((x, i) => b[i] === x);
function trozo(tipo, datos) {
  const r = new Uint8Array(datos.length + 12), v = new DataView(r.buffer);
  v.setUint32(0, datos.length); for (let i = 0; i < 4; i++) r[4 + i] = tipo.charCodeAt(i);
  r.set(datos, 8); v.setUint32(datos.length + 8, crc32(r.subarray(4, datos.length + 8)));
  return r;
}
/** Agrega al PNG sus textos ({ Title, Description… }, con tildes) y su tamaño en papel. Si no es un PNG, lo devuelve igual */
export function conDatos(png, { textos = {}, ppp = 0 } = {}) {
  if (!esPNG(png)) return png;
  const l = [], cod = new TextEncoder();
  if (ppp) { const d = new Uint8Array(9), v = new DataView(d.buffer), n = Math.round(ppp / 0.0254); v.setUint32(0, n); v.setUint32(4, n); d[8] = 1; l.push(trozo('pHYs', d)); }
  for (const [k, t] of Object.entries(textos)) if (t) l.push(trozo('iTXt', Uint8Array.from([...cod.encode(k), 0, 0, 0, 0, 0, ...cod.encode(t)])));
  const r = new Uint8Array(png.length + l.reduce((a, x) => a + x.length, 0));
  r.set(png.subarray(0, 33)); let en = 33; // la firma y la cabecera, siempre primero
  for (const x of l) { r.set(x, en); en += x.length; }
  r.set(png.subarray(33), en);
  return r;
}
/** Lo que lleva escrito un PNG (para las pruebas): { W, H, ppp, textos, bien } */
export function leerDatos(png) {
  if (!esPNG(png)) return null;
  const v = new DataView(png.buffer, png.byteOffset, png.byteLength), r = { W: v.getUint32(16), H: v.getUint32(20), ppp: 0, textos: {}, bien: true }, de = new TextDecoder();
  for (let i = 8; i + 12 <= png.length;) {
    const n = v.getUint32(i), tipo = String.fromCharCode(...png.subarray(i + 4, i + 8)), d = png.subarray(i + 8, i + 8 + n);
    if (v.getUint32(i + 8 + n) !== crc32(png.subarray(i + 4, i + 8 + n))) r.bien = false;
    if (tipo === 'pHYs') r.ppp = Math.round(v.getUint32(i + 8) * 0.0254);
    if (tipo === 'iTXt') { const c = d.indexOf(0); r.textos[de.decode(d.subarray(0, c))] = de.decode(d.subarray(c + 5)); }
    i += n + 12;
  }
  return r;
}

/* ---------- descripción, para quien no ve la imagen ---------- */
const enFila = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${/^h?[ií]/i.test(l[l.length - 1]) ? 'e' : 'y'} ${l[l.length - 1]}` : l[0] || '');
export function descripcion({ titulo, ejemplo = '', letreros = [], numeros = 0, leyenda = [], escala = '' }) {
  const vistos = [...new Set(letreros.map((t) => String(t).replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean))], hay = vistos.slice(0, 14), mas = vistos.length - hay.length;
  const f = [`Imagen del modelo 3D «${titulo}»${ejemplo ? `, con el ejemplo ${ejemplo}` : ''}.`];
  if (numeros) f.push(`Los nombres están tapados: hay ${numeros === 1 ? 'un elemento con número' : `${numeros} elementos con número`}, para responder.`);
  else if (hay.length) f.push(`Se lee: ${mas > 0 ? `${hay.join(', ')} y ${mas} más` : enFila(hay)}.`);
  if (leyenda.length) f.push(`Colores de los átomos: ${enFila(leyenda)}.`);
  if (escala) f.push(`${escala}.`);
  return f.join(' ');
}
