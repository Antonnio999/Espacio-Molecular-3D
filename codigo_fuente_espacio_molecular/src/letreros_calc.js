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

// (un recuadro fijo de la interfaz trae su propio umbral: a ese casi no se le puede pisar)
export const pisa = (a, b, umbral = b.umbral ?? 0.14) => {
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

// En una pantalla baja (menos de 340 px libres de alto) los textos chicos se pueden agrandar más que lo normal: lo justo
// para llegar a 13 px por línea, hasta 2,8 veces. Con más alto libre manda el tope de siempre.
export const PANTALLA_BAJA = 340;
export function topeAgranda(altoLinea, altoLibre, agranda = 1.9) {
  if (!(altoLinea > 0) || !(altoLibre < PANTALLA_BAJA)) return agranda;
  return Math.max(agranda, Math.min(2.8, 13.05 / altoLinea));
}

// Dónde va un letrero en este cálculo. `antes` = { lugar: { kx, ky } | null, ocupadoDesde, casaDesde } (lugar en múltiplos del
// ancho y del alto; null si todavía no tiene). Devuelve lo mismo, con el lugar nuevo (null: no cabe en ninguna parte).
//  · si su lugar sigue libre se queda, y si se ocupa espera un momento antes de cambiar (así no salta de lado a lado al girar)
//  · si está corrido y su lugar de siempre lleva ese mismo tiempo libre, vuelve a él. Para volver se le exige más
//    holgura que para quedarse: en el límite no va y viene.
export function decidirLugar(base, antes, ocupados, area, reloj, espera = 0.25) {
  const en = (l) => ({ x: base.x + l.kx * base.w, y: base.y + l.ky * base.h, w: base.w, h: base.h });
  const libre = (l, umbral) => { const c = en(l); return (!area || dentro(c, area)) && !ocupados.some((o) => pisa(c, o, umbral === undefined ? undefined : Math.min(umbral, (o.umbral ?? umbral * 2) / 2))); };
  const { lugar } = antes, casa = { kx: 0, ky: 0 };
  let casaDesde = null;
  if (lugar) {
    if ((lugar.kx || lugar.ky) && libre(casa, 0.07)) {
      casaDesde = antes.casaDesde ?? reloj;
      if (reloj - casaDesde >= espera) return { lugar: casa, ocupadoDesde: null, casaDesde: null };
    }
    if (libre(lugar)) return { lugar, ocupadoDesde: null, casaDesde };
    const ocupadoDesde = antes.ocupadoDesde ?? reloj;
    if (reloj - ocupadoDesde < espera) return { lugar, ocupadoDesde, casaDesde };
  }
  // el lugar de siempre se prueba primero
  const h = elegirHueco(base, ocupados, area);
  if (h) return { lugar: { kx: h.dx / base.w, ky: h.dy / base.h }, ocupadoDesde: null, casaDesde: null };
  if (area) {
    // ningún hueco cabe en el área: se lleva al borde del área, lo justo para quedar dentro, si ahí no pisa a otro
    const c = { x: Math.min(Math.max(base.x, area.x0), Math.max(area.x0, area.x1 - base.w)), y: Math.min(Math.max(base.y, area.y0), Math.max(area.y0, area.y1 - base.h)), w: base.w, h: base.h };
    if (!ocupados.some((o) => pisa(c, o))) return { lugar: { kx: (c.x - base.x) / base.w, ky: (c.y - base.y) / base.h }, ocupadoDesde: null, casaDesde: null };
  }
  return { lugar: null, ocupadoDesde: null, casaDesde: null };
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

// Línea guía: punto del borde del texto desde donde sale hacia el objeto que nombra, o null si están juntos (menos de 0,7
// altos de línea entre el borde y el objeto: ahí la línea sobra). Si el objeto está a un lado, sale a media altura.
// Rectángulo y punto en cualquier unidad, con la misma escala.
export function guiaHasta(r, p, alto) {
  const x = Math.min(Math.max(p.x, r.x), r.x + r.w), y = Math.min(Math.max(p.y, r.y), r.y + r.h);
  if (Math.hypot(p.x - x, p.y - y) <= 0.7 * alto) return null;
  return { x, y: Math.abs(p.x - x) > 0.7 * alto ? r.y + r.h / 2 : y };
}
