// Pizarra efímera (1.6.0), la parte sin página: simplificar y suavizar un trazo, enderezar un garabato a flecha o círculo, deshacer y rehacer,
// el trazo que se desvanece, el que sigue a un átomo, quién dibuja y quién gira, y los colores para cada fondo. Lo prueba tools/pruebas/pizarra.mjs.
// Un trazo: { tipo: 'lapiz' | 'resaltador' | 'flecha' | 'circulo', p: [[x, y], …], g: grosor, color, ancla?, nace?, dura? }
//   flecha: p = [cola, punta] · circulo: p = [centro, [radio x, radio y]]

export const HERRAMIENTAS = [['girar', 'Mover la vista'], ['lapiz', 'Lápiz'], ['resaltador', 'Resaltador'], ['flecha', 'Flecha'], ['circulo', 'Círculo'], ['goma', 'Borrar un trazo']];
export const COLORES = [['tinta', 'Tinta'], ['rojo', 'Rojo'], ['azul', 'Azul']];
export const DURA = 6000, SE_VA = 900; // ms que vive la tinta que se desvanece, y cuánto de eso tarda en irse
export const BORDE = 1.5;              // px del borde contrario, a cada lado

/** Grosores según dónde se mira: en la sala se ve desde el fondo */
export const grosores = (sala) => (sala ? { lapiz: 6, resaltador: 26, flecha: 6, circulo: 6, minimo: 44 } : { lapiz: 4, resaltador: 18, flecha: 4, circulo: 4, minimo: 28 });
/** Los tres colores y su borde contrario, para un fondo claro u oscuro. Todos pasan 4,5:1 con su fondo y 3:1 con su borde */
export const tonos = (oscuro, tinta = oscuro ? '#FFFFFF' : '#17202E') => (oscuro ? { tinta, rojo: '#FFB3A8', azul: '#8EC5FF', borde: '#05080E' } : { tinta, rojo: '#B3261E', azul: '#0B4FB3', borde: '#FFFFFF' });

/* ---------- el trazo ---------- */
const aSegmento = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0; return Math.hypot(x - ax - k * dx, y - ay - k * dy); };
/** Douglas-Peucker: menos puntos sin apartarse más de tol píxeles. Sin recursión: un trazo largo no agota la pila */
export function simplificar(p, tol = 1) {
  if (p.length < 3) return p.slice();
  const queda = new Uint8Array(p.length), pila = [[0, p.length - 1]]; queda[0] = queda[p.length - 1] = 1;
  while (pila.length) {
    const [a, b] = pila.pop(); let m = 0, j = -1;
    for (let i = a + 1; i < b; i++) { const d = aSegmento(p[i], p[a], p[b]); if (d > m) { m = d; j = i; } }
    if (m > tol) { queda[j] = 1; pila.push([a, j], [j, b]); }
  }
  return p.filter((_, i) => queda[i]);
}
/** Catmull-Rom por los puntos, como curvas de Bézier: [c1x, c1y, c2x, c2y, x, y] por tramo */
export function curva(p) {
  const r = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
    r.push([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]]);
  }
  return r;
}
export const largo = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
export function caja(t) {
  if (t.tipo === 'circulo') { const [[x, y], [a, b]] = t.p; return { x0: x - a, y0: y - b, x1: x + a, y1: y + b }; }
  const l = t.tipo === 'flecha' ? [...t.p, ...punta(t.p[0], t.p[1], t.g)] : t.p, xs = l.map((q) => q[0]), ys = l.map((q) => q[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
/** Las dos barbas de la punta de una flecha */
export function punta([ax, ay], [bx, by], g) {
  const l = Math.hypot(bx - ax, by - ay) || 1, u = [(bx - ax) / l, (by - ay) / l], t = Math.min(Math.max(12, g * 4), l * 0.6), k = 0.55;
  return [1, -1].map((s) => [bx - t * (u[0] + s * k * u[1]), by - t * (u[1] - s * k * u[0])]);
}
/** A cuántos píxeles pasa un trazo de un punto: para borrar uno */
export function distancia(t, q) {
  if (t.tipo === 'circulo') {
    const [[x, y], [a, b]] = t.p; let m = Infinity;
    for (let i = 0; i < 48; i++) { const h = (i / 24) * Math.PI, k = ((i + 1) / 24) * Math.PI; m = Math.min(m, aSegmento(q, [x + a * Math.cos(h), y + b * Math.sin(h)], [x + a * Math.cos(k), y + b * Math.sin(k)])); }
    return Math.max(0, m - t.g / 2);
  }
  let m = t.p.length === 1 ? Math.hypot(q[0] - t.p[0][0], q[1] - t.p[0][1]) : Infinity;
  for (let i = 1; i < t.p.length; i++) m = Math.min(m, aSegmento(q, t.p[i - 1], t.p[i]));
  return Math.max(0, m - t.g / 2);
}

/* ---------- enderezar: al sostener el lápiz al final, un garabato pasa a flecha o a círculo ---------- */
const firme = (p) => largo(simplificar(p, 3)); // el largo sin contar el pulso de la mano
export function reconocer(p) {
  if (p.length < 4) return null;
  const L = largo(p); if (L < 40) return null;
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), W = x1 - x0, H = y1 - y0, a = p[0], z = p.at(-1), diag = Math.hypot(W, H);
  // cerrado y redondo: cada punto queda cerca de la elipse de su caja, y le da la vuelta
  if (Math.min(W, H) > 14 && Math.hypot(z[0] - a[0], z[1] - a[1]) < 0.42 * diag) {
    const c = [(x0 + x1) / 2, (y0 + y1) / 2], d = p.map((q) => Math.abs(Math.hypot((q[0] - c[0]) / (W / 2), (q[1] - c[1]) / (H / 2)) - 1)), vistos = new Set(p.map((q) => Math.floor((Math.atan2((q[1] - c[1]) / H, (q[0] - c[0]) / W) + Math.PI) / (Math.PI / 6)) % 12));
    if (d.reduce((s, v) => s + v, 0) / d.length < 0.11 && Math.max(...d) < 0.34 && vistos.size >= 9 && L < 1.7 * Math.PI * (W + H) / 2) {
      const parejo = Math.abs(W - H) < 0.18 * Math.max(W, H), m = (W + H) / 4; // casi redondo: círculo; si no, óvalo
      return { tipo: 'circulo', p: [c, parejo ? [m, m] : [W / 2, H / 2]] };
    }
  }
  // derecho hasta el punto más lejano; lo que sigue es, a lo más, la punta dibujada a mano
  const lejosDe = p.map((q) => Math.hypot(q[0] - a[0], q[1] - a[1])), D = Math.max(...lejosDe), k = lejosDe.findIndex((d) => d >= D - 4); // la primera vez que llega: al dibujar la punta se vuelve a pasar
  if (D < 30) return null;
  const f = p[k]; let m = 0; for (let i = 0; i <= k; i++) m = Math.max(m, aSegmento(p[i], a, f));
  const cola = p.slice(k), lejos = Math.max(0, ...cola.map((q) => Math.hypot(q[0] - f[0], q[1] - f[1])));
  if (m < Math.max(5, 0.09 * D) && firme(p.slice(0, k + 1)) < 1.12 * D + 4 && lejos < 0.45 * D && firme(cola) < 1.9 * D) return { tipo: 'flecha', p: [a.slice(), f.slice()] };
  return null;
}

/* ---------- deshacer y rehacer ---------- */
export const MAX_PASOS = 100, MAX_TRAZOS = 200;
/** lista: lo que se ve. Cada cambio guarda la lista entera (son referencias, no copias), así deshacer y rehacer son exactos */
export const pizarraNueva = () => ({ lista: [], atras: [], adelante: [] });
const cambia = (z, lista) => { z.atras.push(z.lista); if (z.atras.length > MAX_PASOS) z.atras.shift(); z.adelante = []; z.lista = lista; return z; };
export const agregar = (z, t) => cambia(z, [...z.lista, t].slice(-MAX_TRAZOS));
export const quitar = (z, t) => (z.lista.includes(t) ? cambia(z, z.lista.filter((x) => x !== t)) : z);
export const limpiar = (z) => (z.lista.length ? cambia(z, []) : z);
export function deshacer(z) { if (!z.atras.length) return false; z.adelante.push(z.lista); z.lista = z.atras.pop(); return true; }
export function rehacer(z) { if (!z.adelante.length) return false; z.atras.push(z.lista); z.lista = z.adelante.pop(); return true; }
/** Lo que ya se desvaneció sale también de la historia: deshacer no lo trae de vuelta */
export function olvidar(z, idos) {
  const s = new Set(idos), f = (l) => (l.some((t) => s.has(t)) ? l.filter((t) => !s.has(t)) : l), pocos = (h, l) => h.filter((x, i) => { const y = i + 1 < h.length ? h[i + 1] : l; return x.length !== y.length || x.some((t, k) => t !== y[k]); });
  z.lista = f(z.lista); z.atras = pocos(z.atras.map(f), z.lista); z.adelante = pocos(z.adelante.map(f), z.lista); return z;
}
/** Cuánto se ve un trazo ahora: 1 entero, 0 ya se fue. Sin fecha, se queda */
export const vivo = (t, ahora) => (t.nace == null ? 1 : Math.max(0, Math.min(1, (t.nace + DURA - ahora) / SE_VA)));

/* ---------- quién dibuja y quién gira ---------- */
/** e: { tipo: 'mouse' | 'touch' | 'pen', boton, dedos (contando este) }. lapiz: ¿ya se usó un lápiz digital? Entonces el dedo mueve la vista */
export function quien({ tipo, boton = 0, dedos = 1 }, { herramienta, espacio = false, lapiz = false }) {
  if (herramienta === 'girar' || espacio || boton !== 0) return 'vista';
  if (tipo === 'touch' && (dedos > 1 || lapiz)) return 'vista';
  return 'trazo';
}

/* ---------- pegado al modelo ---------- */
/** De los puntos dibujados a la pantalla de ahora. antes y ahora: { x, y, prof }, el punto del modelo en la pantalla */
export const llevar = (antes, ahora) => { const k = antes.prof / ahora.prof; return { k, x: ahora.x - antes.x * k, y: ahora.y - antes.y * k }; };
/** Al cambiar el tamaño de la ventana, la escena crece con el alto y desde el centro: los trazos, igual */
export function reubicar(t, de, a) {
  const k = a.h / de.h, f = ([x, y]) => [a.w / 2 + (x - de.w / 2) * k, a.h / 2 + (y - de.h / 2) * k];
  return { ...t, p: t.tipo === 'circulo' ? [f(t.p[0]), t.p[1].map((r) => r * k)] : t.p.map(f) };
}
