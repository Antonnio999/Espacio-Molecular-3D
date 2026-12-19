// Fase 10D · Reparte rótulos en una sola dirección (el eje Y de un gráfico) sin que se pisen y sin cambiar su orden.
// items: [{ id, y }] (y = posición deseada, en px, hacia abajo). gap: separación mínima. lo/hi: límites.
export function repartir(items, gap, lo = -Infinity, hi = Infinity) {
  const orden = items.map((it, i) => ({ ...it, i })).sort((a, b) => a.y - b.y || a.i - b.i);
  const n = orden.length;
  if (!n) return [];
  const y = orden.map((o) => Math.min(hi, Math.max(lo, o.y)));
  for (let k = 1; k < n; k++) y[k] = Math.max(y[k], y[k - 1] + gap); // empuja hacia abajo
  if (y[n - 1] > hi) { y[n - 1] = hi; for (let k = n - 2; k >= 0; k--) y[k] = Math.min(y[k], y[k + 1] - gap); } // y de vuelta hacia arriba
  if (y[0] < lo) { y[0] = lo; for (let k = 1; k < n; k++) y[k] = Math.max(y[k], y[k - 1] + gap); } // no cabe: se respeta lo y se acepta salir de hi
  const out = new Array(n);
  orden.forEach((o, k) => { out[o.i] = { id: o.id, y: y[k], movido: Math.abs(y[k] - o.y) > 0.5 }; });
  return out;
}
