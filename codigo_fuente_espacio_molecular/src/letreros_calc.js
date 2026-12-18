// Fase 10A · Cálculo puro de los letreros 3D (sin THREE ni DOM): tamaño en pantalla con tope, zona prohibida y hueco libre.
// Rectángulos en píxeles de pantalla: { x, y, w, h } con (x, y) = esquina superior izquierda.

// Factor de escala que deja el alto en pantalla entre minPx y maxPx. Antes solo se agrandaba (sin tope): con la cámara
// cerca, un letrero de 0,5 unidades llegaba a medir cientos de píxeles (texto gigante de Alótropos).
export function factorAlto(altoPx, { minPx = 15, maxPx = 64, agranda = 1.9 } = {}) {
  if (!(altoPx > 0)) return 1;
  if (altoPx < minPx) return Math.min(minPx / altoPx, agranda);
  if (altoPx > maxPx) return maxPx / altoPx;
  return 1;
}

export const pisa = (a, b, umbral = 0.14) => {
  const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ix > 0 && iy > 0 && ix * iy > umbral * Math.min(a.w * a.h, b.w * b.h);
};

// ¿el rectángulo queda dentro del área libre (la que no tapan panel, barra de abajo ni cartel de arriba)?
// area: { x0, x1, y0, y1 } como la devuelve app.areaLibre().
export function dentro(r, area, holgura = 4) {
  return r.x >= area.x0 - holgura && r.x + r.w <= area.x1 + holgura && r.y >= area.y0 - holgura && r.y + r.h <= area.y1 + holgura;
}

// Desplazamientos a probar, en múltiplos del ancho (dx) y del alto (dy). Antes solo había [0, +1,08, −1,08] en vertical.
// ±1,08 en horizontal separa de verdad dos letreros del mismo ancho (con ±0,6 seguían pisándose en un 40 %);
// ±0,6 queda para esquivar letreros más angostos sin alejarse tanto.
export const OPCIONES = [[0, 0], [0, -1.08], [0, 1.08], [1.08, 0], [-1.08, 0], [0.6, 0], [-0.6, 0], [0.6, -1.08], [-0.6, -1.08], [0, -2.16]];

// Primer hueco que no pisa a los ya puestos y queda dentro del área. null si no hay ninguno (el letrero se atenúa).
export function elegirHueco(r, ocupados, area, opciones = OPCIONES) {
  for (const [kx, ky] of opciones) {
    const c = { x: r.x + kx * r.w, y: r.y + ky * r.h, w: r.w, h: r.h };
    if (area && !dentro(c, area)) continue;
    if (!ocupados.some((o) => pisa(c, o))) return { ...c, dx: kx * r.w, dy: ky * r.h };
  }
  return null;
}

// ¿Hay una esfera (átomo) más cerca de la cámara que tape el centro del letrero? esferas: [{ x, y, r, prof }] en píxeles,
// prof = distancia a la cámara. Sirve para que un rótulo de ángulo o un δ+ no se dibuje encima de un átomo de adelante.
export function tapado(c, prof, esferas, margen = 0.02) {
  return esferas.some((e) => e.prof < prof * (1 - margen) && Math.hypot(c.x - e.x, c.y - e.y) < e.r * 0.92);
}

// Toque con tolerancia: el punto proyectado más cercano al puntero dentro de tolPx; si hay varios, el más cercano a la cámara.
// puntos: [{ id, x, y, r, prof }] (r = radio en pantalla). Devuelve el id o null. Sirve para los H chicos de C, H, O y N.
export function masCercano(puntos, x, y, tolPx = 18) {
  let mejor = null;
  for (const p of puntos) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d > Math.max(tolPx, (p.r || 0) + 8)) continue;
    if (!mejor || p.prof < mejor.prof - 1e-6 || (Math.abs(p.prof - mejor.prof) < 1e-6 && d < mejor.d)) mejor = { ...p, d };
  }
  return mejor ? mejor.id : null;
}
