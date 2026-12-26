// Zona libre de la pantalla: el rectángulo más grande que no tapa ningún recuadro. Es cálculo puro (sin documento ni
// Three.js) para poder probarlo en Node; main.js junta las cajas de lo que está a la vista y pide el resultado.

const limpia = (t, W, H, aire) => {
  const c = { x0: Math.max(0, t.x0 - aire), y0: Math.max(0, t.y0 - aire), x1: Math.min(W, t.x1 + aire), y1: Math.min(H, t.y1 + aire) };
  return c.x1 - c.x0 > 0.5 && c.y1 - c.y0 > 0.5 && t.x1 > t.x0 && t.y1 > t.y0 ? c : null;
};
const unicos = (l) => [...new Set(l)].sort((a, b) => a - b);

// La ventana por donde se mira la escena: la pantalla sin las franjas que tapan un lado entero o casi (el riel, «Leer» abierto, la barra
// de abajo, el título de la sala). Lo que queda detrás de ellas no se ve; las cajas sueltas no la achican.
export function ventanaDe(W, H, tapas, parte = 0.8) {
  const v = { x0: 0, y0: 0, x1: W, y1: H };
  for (let vez = 0; vez < 2; vez++) for (const t of tapas) { // dos vueltas: el panel empieza donde termina el riel
    if (t.y1 - t.y0 >= parte * H) {
      if (t.x0 <= v.x0 + 12) v.x0 = Math.max(v.x0, Math.min(t.x1, W)); else if (t.x1 >= v.x1 - 12) v.x1 = Math.min(v.x1, Math.max(t.x0, 0));
    } else if (t.x1 - t.x0 >= parte * (v.x1 - v.x0)) {
      if (t.y0 <= v.y0 + 12) v.y0 = Math.max(v.y0, Math.min(t.y1, H)); else if (t.y1 >= v.y1 - 12) v.y1 = Math.min(v.y1, Math.max(t.y0, 0));
    }
  }
  return v.x1 - v.x0 > 40 && v.y1 - v.y0 > 40 ? v : { x0: 0, y0: 0, x1: W, y1: H };
}

// Cuánto se podría agrandar en w × h algo cuya forma es «prop» (ancho dividido por alto)
export const tamanoEn = (w, h, prop) => (prop > 0 ? Math.min(w / prop, h) : Math.sqrt(w * h));

/* W, H: tamaño de la pantalla · tapas: [{ x0, y0, x1, y1 }] · prop: forma de lo que se quiere mostrar (ancho / alto; 0: no se sabe)
   aire: separación con cada recuadro · minimo: parte de la pantalla (0 a 1) bajo la cual no vale la pena y se entrega entera.
   Gana el rectángulo donde el modelo se ve más grande; si la diferencia es chica (hasta 8 %), el de mayor superficie: así
   el modelo no se va a un rincón por ganar unos pocos píxeles. */
export function mayorLibre({ W, H, tapas = [], prop = 0, aire = 8, minimo = 0.05 }) {
  const entera = { x0: 0, x1: W, y0: 0, y1: H, W, H, entera: true };
  if (!(W > 0) || !(H > 0)) return entera;
  const c = tapas.map((t) => limpia(t, W, H, aire)).filter(Boolean);
  if (!c.length) return entera;
  const ys = unicos([0, H, ...c.flatMap((t) => [t.y0, t.y1])]);
  const todos = [];
  for (let i = 0; i < ys.length; i++) for (let j = ys.length - 1; j > i; j--) {
    const y0 = ys[i], y1 = ys[j], h = y1 - y0;
    // lo que tapa esta franja, de izquierda a derecha: los huecos entre medio son los rectángulos posibles
    const enFranja = c.filter((t) => t.y0 < y1 - 0.01 && t.y1 > y0 + 0.01).sort((a, b) => a.x0 - b.x0);
    let x = 0;
    for (const t of [...enFranja, { x0: W, x1: W }]) {
      const w = t.x0 - x;
      if (w > 0.5) {
        todos.push({ x0: x, x1: t.x0, y0, y1, s: tamanoEn(w, h, prop), sup: w * h });
      }
      x = Math.max(x, t.x1);
    }
  }
  const tope = 0.92 * Math.max(0, ...todos.map((r) => r.s));
  const mejor = todos.filter((r) => r.s >= tope).sort((a, b) => b.sup - a.sup || b.s - a.s)[0];
  if (!mejor || mejor.sup < minimo * W * H) return entera;
  return { x0: mejor.x0, x1: mejor.x1, y0: mejor.y0, y1: mejor.y1, W, H, entera: false };
}
