// Color de los letreros 3D en cada paleta (cálculo puro, sin THREE ni DOM: se prueba en tools/pruebas/contraste.mjs).
// Los letreros son texto sin caja ni borde: el tono de la letra dice lo que antes decía la caja, y un halo fino del
// color del fondo la separa de lo que tenga detrás. Aquí se elige ese par, siempre con contraste suficiente.

// "#RGB", "#RRGGBB", "rgb(r, g, b)" o "rgba(r, g, b, a)" → [r, g, b, a]
export function rgba(c) {
  if (!c) return null;
  c = String(c).trim();
  if (c[0] === '#') { const x = c.length === 4 ? c.slice(1).split('').map((d) => d + d).join('') : c.slice(1, 7); return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16), 1]; }
  const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v[3] ?? 1];
}
// brillo a ojo, de 0 a 1 (para decidir si un color es claro u oscuro)
export function brillo(c) { const v = rgba(c); return v ? (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]) / 255 : 0; }
const hex = (v) => `#${v.slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
const mezclar = (a, b, k) => hex(rgba(a).map((x, i) => x * (1 - k) + rgba(b)[i] * k));

// contraste WCAG entre dos colores (de 1 a 21)
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luz = (c) => { const [r, g, b] = rgba(c); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
export function contraste(a, b) { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

// tono (grados), saturación y claridad
function hsl(c) {
  const [r, g, b] = rgba(c).map((x) => x / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
  if (!d) return { h: 0, s: 0, l };
  const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d / (1 - Math.abs(2 * l - 1)), l };
}
// ¿es un color de verdad (rojo, azul…) y no un negro, un gris o un pastel?
const vivo = (c) => { const t = hsl(c); return t.s >= 0.35 && t.l >= 0.15 && t.l <= 0.7; };
// paleta «Colores seguros»: verdes → azul, rojos → bermellón
function seguro(c) {
  const t = hsl(c); if (t.s < 0.35 || t.l < 0.15 || t.l > 0.85) return c;
  return t.h >= 85 && t.h <= 170 ? '#0072B2' : t.h < 18 || t.h > 335 ? '#D55E00' : c;
}

// opt: el estilo que pide la sección. `fondo` y `borde` ya no se dibujan: solo dicen de qué color es el letrero.
// tema: una entrada de TEMA3D. Devuelve { color, halo }.
export function estiloLetrero({ color = '#17202E', fondo = null, borde = null, contorno = null, fijo = false } = {}, tema) {
  // texto pintado sobre un átomo (o blanco con borde oscuro, que va sobre un objeto): la paleta no lo cambia
  if (fijo || (!fondo && contorno && brillo(color) > 0.8 && brillo(contorno) < 0.5)) return { color, halo: contorno };
  let c = color;
  if (fondo && brillo(fondo) <= 0.72) c = fondo; // era blanco sobre una caja de color: ahora la letra es de ese color
  else if (borde && !vivo(color) && brillo(color) < 0.32 && vivo(borde)) c = borde; // letra negra con borde de color
  if (tema.seguro) c = seguro(c);
  if (!vivo(c) && brillo(c) < 0.32) c = tema.tinta;
  // se aclara (o se oscurece) sin cambiar de tono hasta que se lea sobre el halo y sobre el fondo de la escena
  const hacia = tema.oscuro ? '#FFFFFF' : '#000000', base = hex(rgba(c));
  const lee = (x) => contraste(x, tema.halo) >= tema.minimo && contraste(x, tema.fondo) >= tema.minimo;
  c = base;
  for (let k = 0.04; !lee(c) && k <= 1.001; k += 0.04) c = mezclar(base, hacia, Math.min(1, k));
  return { color: c, halo: tema.halo };
}
