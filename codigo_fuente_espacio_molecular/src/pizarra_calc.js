// Pizarra efímera (1.6.0), la parte sin página: simplificar y suavizar un trazo, enderezar un garabato a flecha o círculo, deshacer y rehacer,
// el trazo que se desvanece, el que sigue a un átomo, quién dibuja y quién gira, y los colores para cada fondo. Lo prueba tools/pruebas/pizarra.mjs.
// Un trazo: { tipo: 'lapiz' | 'resaltador' | 'flecha' | 'circulo', p: [[x, y], …], g: grosor, color, ancla?, nace?, dura? }
//   flecha: p = [cola, punta] · circulo: p = [centro, [radio x, radio y]]
// Un trazo ya puesto no se toca: al cambiarlo entra uno nuevo en su lugar (cambiar), y así deshacer lo devuelve tal como estaba.

export const HERRAMIENTAS = [['girar', 'Mover la vista'], ['seleccionar', 'Seleccionar'], ['lapiz', 'Lápiz'], ['resaltador', 'Resaltador'], ['flecha', 'Flecha'], ['circulo', 'Círculo'], ['goma', 'Borrar un trazo']];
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

/** El círculo que se arrastra: nace en el punto donde se apretó y llega hasta el cursor, hacia cualquier lado. redondo: con Mayúscula, sin quedar ovalado */
export function ovaloEntre([x0, y0], [x1, y1], redondo = false) {
  let dx = x1 - x0, dy = y1 - y0; if (redondo) { const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = dx < 0 ? -m : m; dy = dy < 0 ? -m : m; }
  return [[x0 + dx / 2, y0 + dy / 2], [Math.abs(dx) / 2, Math.abs(dy) / 2]];
}
/** Uno casi plano se abre hasta el tamaño menor, siempre desde el punto donde nació */
export const ovaloFirme = (ini, fin, redondo) => { const f = (a, b) => (Math.abs(b - a) >= 2 * MENOR ? b : a + (b < a ? -2 : 2) * MENOR); return ovaloEntre(ini, [f(ini[0], fin[0]), f(ini[1], fin[1])], redondo); };

/* ---------- volver a elegir un trazo ya hecho ---------- */
/** El trazo que se toca en q: el más cercano a menos de alcance píxeles (si dos empatan, el de encima); si no hay, el círculo más chico que lo encierra.
 *  ver(t): { x, y, k } si se dibuja corrido (pegado al modelo), o null si ahora no se ve */
export function enPunto(lista, q, alcance = 12, ver = () => ({ x: 0, y: 0, k: 1 })) {
  let mejor = null, d = Infinity, dentro = null, area = Infinity;
  for (const t of lista) {
    const v = ver(t); if (!v) continue;
    const p = [(q[0] - v.x) / v.k, (q[1] - v.y) / v.k], l = distancia(t, p) * v.k; if (l <= alcance && l <= d) { d = l; mejor = t; }
    if (t.tipo === 'circulo') { const [[x, y], [a, b]] = t.p, s = a * b * v.k * v.k; if (a && b && ((p[0] - x) / a) ** 2 + ((p[1] - y) / b) ** 2 <= 1 && s <= area) { area = s; dentro = t; } }
  }
  return mejor || dentro;
}
/** Una copia del trazo tal como se ve ahora: suelta del modelo, para moverla o estirarla */
export const copiaDe = (t, v = { x: 0, y: 0, k: 1 }) => { const { ancla, nace, ...r } = t; const f = ([x, y]) => [x * v.k + v.x, y * v.k + v.y]; return { ...r, g: t.g * v.k, p: t.tipo === 'circulo' ? [f(t.p[0]), t.p[1].map((n) => n * v.k)] : t.p.map(f) }; };
/** Mientras se raya, Ctrl (o ⌘) es solo para los atajos: ni sola ni con otra tecla mueve la cámara */
export const soloAtajo = (e, activa) => !!activa && (e.key === 'Control' || e.key === 'Meta' || !!e.ctrlKey || !!e.metaKey);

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
/** Un trazo por otro, en el mismo lugar de la pila: deshacer lo deja como estaba */
export const cambiar = (z, t, otro) => (z.lista.includes(t) ? cambia(z, z.lista.map((x) => (x === t ? otro : x))) : z);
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

/* ---------- ajustar una figura recién hecha, antes de fijarla ---------- */
export const esFigura = (t) => !!t && (t.tipo === 'circulo' || t.tipo === 'flecha');
export const MENOR = 14, CORTA = 26; // el radio más chico de un círculo y el largo menor de una flecha
const acota = (v, a, b) => (b < a ? (a + b) / 2 : Math.max(a, Math.min(b, v)));
const puntas = (t) => (t.tipo !== 'flecha' ? caja(t) : { x0: Math.min(t.p[0][0], t.p[1][0]), y0: Math.min(t.p[0][1], t.p[1][1]), x1: Math.max(t.p[0][0], t.p[1][0]), y1: Math.max(t.p[0][1], t.p[1][1]) });
/** La figura corrida dx, dy sin salirse de lim { x0, y0, x1, y1 }. Devuelve los puntos nuevos; la original no cambia */
export function moverFigura(t, dx, dy, lim) {
  const b = puntas(t); dx = acota(dx, lim.x0 - b.x0, lim.x1 - b.x1); dy = acota(dy, lim.y0 - b.y0, lim.y1 - b.y1);
  const f = ([x, y]) => [x + dx, y + dy]; return t.tipo === 'circulo' ? [f(t.p[0]), t.p[1].slice()] : t.p.map(f);
}
/** Tirar de un punto: 'ancho', 'alto' o 'tam' (los dos a la vez, sin deformar) en un círculo o en un trazo a mano; 'cola' o 'punta' en una flecha */
export function tirarFigura(t, que, dx, dy, lim) {
  if (t.tipo === 'flecha') {
    const i = que === 'cola' ? 0 : 1, o = t.p[1 - i], q = [acota(t.p[i][0] + dx, lim.x0, lim.x1), acota(t.p[i][1] + dy, lim.y0, lim.y1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]);
    if (l < CORTA) { const u = l > 0.5 ? [(q[0] - o[0]) / l, (q[1] - o[1]) / l] : [(t.p[i][0] - o[0]) / (Math.hypot(t.p[i][0] - o[0], t.p[i][1] - o[1]) || 1), (t.p[i][1] - o[1]) / (Math.hypot(t.p[i][0] - o[0], t.p[i][1] - o[1]) || 1)]; q[0] = o[0] + u[0] * CORTA; q[1] = o[1] + u[1] * CORTA; }
    return i ? [o.slice(), q] : [q, o.slice()];
  }
  // la esquina de arriba a la izquierda no se mueve: crece hacia donde se tira
  const b = caja(t), w = b.x1 - b.x0, al = b.y1 - b.y0; let W = w, H = al;
  if (t.tipo !== 'circulo') { // a mano: se estira entero. Una línea derecha no tiene alto (o ancho) que estirar, y uno que ya era chico no se agranda solo
    const hay = [w > 1, al > 1], menor = [w, al].map((v) => Math.min(v, 2 * MENOR)), tope = [Math.max(w, lim.x1 - b.x0), Math.max(al, lim.y1 - b.y0)], lados = [[w, dx], [al, dy]].map(([v, d], i) => ({ v, d, menor: menor[i], tope: tope[i] })).filter((_, i) => hay[i]);
    if (!lados.length) return t.p.map((q) => q.slice());
    if (que === 'ancho') { if (hay[0]) W = acota(w + dx, menor[0], tope[0]); } else if (que === 'alto') { if (hay[1]) H = acota(al + dy, menor[1], tope[1]); } else {
      const k = acota(Math.max(...lados.map((l) => (l.v + l.d) / l.v)), Math.max(...lados.map((l) => l.menor / l.v)), Math.min(...lados.map((l) => l.tope / l.v))); W = w * k; H = al * k;
    }
    return t.p.map(([x, y]) => [b.x0 + (hay[0] ? (x - b.x0) * W / w : x - b.x0), b.y0 + (hay[1] ? (y - b.y0) * H / al : y - b.y0)]);
  }
  if (que === 'ancho') W = acota(w + dx, 2 * MENOR, lim.x1 - b.x0); else if (que === 'alto') H = acota(al + dy, 2 * MENOR, lim.y1 - b.y0); else {
    const k = acota(Math.max((w + dx) / w, (al + dy) / al), (2 * MENOR) / Math.min(w, al), Math.min((lim.x1 - b.x0) / w, (lim.y1 - b.y0) / al)); W = w * k; H = al * k;
  }
  return [[b.x0 + W / 2, b.y0 + H / 2], [W / 2, H / 2]];
}
const pisa = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
/** El lugar más cercano a (x, y) donde cabe un recuadro de w × h dentro de lim sin pisar nada. Si no hay ninguno, el pedido, pero siempre dentro */
export function lugarLibre({ x, y, w, h }, tapas, lim, aire = 6) {
  const X = (v) => Math.max(lim.x0, Math.min(v, lim.x1 - w)), Y = (v) => Math.max(lim.y0, Math.min(v, lim.y1 - h)), x0 = X(x), y0 = Y(y);
  const T = tapas.filter((t) => t.x1 > lim.x0 && t.x0 < lim.x1 && t.y1 > lim.y0 && t.y0 < lim.y1), libre = (a, b) => !T.some((t) => pisa({ x0: a, y0: b, x1: a + w, y1: b + h }, t));
  if (libre(x0, y0)) return { x: x0, y: y0, libre: true };
  const xs = [x0, ...T.flatMap((t) => [t.x0 - w - aire, t.x1 + aire])].filter((v) => v === X(v)), ys = [y0, ...T.flatMap((t) => [t.y0 - h - aire, t.y1 + aire])].filter((v) => v === Y(v));
  let mejor = null, d = Infinity;
  for (const a of xs) for (const b of ys) { const l = Math.hypot(a - x0, b - y0); if (l < d && libre(a, b)) { d = l; mejor = { x: a, y: b, libre: true }; } }
  return mejor || { x: x0, y: y0, libre: false };
}
/** Dónde van el marco y sus botones. s: tamaño de un botón. Mover va arriba al medio, borrar a su izquierda y ✓ arriba a la derecha; si arriba no caben, van debajo */
export function mandos(t, s, lim, tapas = []) {
  const m = t.g / 2 + 7, b = caja(t), c = { x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m };
  for (const [a, z] of [['x0', 'x1'], ['y0', 'y1']]) { const falta = 28 - (c[z] - c[a]); if (falta > 0) { c[a] -= falta / 2; c[z] += falta / 2; } }
  const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2, izq = s + 6, ancho = izq + Math.max(s * 2 + 6, (c.x1 - c.x0) / 2 + s); // desde el borde izquierdo de «borrar» hasta el derecho de ✓
  const d = s * 0.45 - 5, entero = ([x, y]) => [acota(x, lim.x0 + d, lim.x1 - d), acota(y, lim.y0 + d, lim.y1 - d)]; // en la orilla de la pantalla, los puntos se ven enteros
  const tiradores = Object.fromEntries(Object.entries(t.tipo === 'flecha' ? { cola: t.p[0], punta: t.p[1] } : { ancho: [c.x1, cy], alto: [cx, c.y1], tam: [c.x1, c.y1] }).map(([k, q]) => [k, entero(q)]));
  const arriba = c.y0 - s - 8 >= lim.y0, y = arriba ? c.y0 - s - 8 : c.y1 + 18, f = lugarLibre({ x: cx - s / 2 - izq, y, w: ancho, h: s }, tapas, lim);
  return { caja: c, quitar: [f.x + s / 2, f.y + s / 2], mover: [f.x + izq + s / 2, f.y + s / 2], listo: [f.x + ancho - s / 2, f.y + s / 2], tiradores, arriba };
}

/* ---------- la barra: por secciones, en el orden de cada quien y en cualquier lugar ---------- */
export const ORDEN = HERRAMIENTAS.map(([id]) => id), ESENCIALES = 3;
// de menos a más: cada paso agrega una sección entera
export const NIVELES = ['Las tres primeras herramientas', 'Todas las herramientas', 'También los colores', 'La barra completa'];
/** Qué botones se ven. La herramienta en uso se ve siempre, aunque su sección esté guardada: así se sabe con qué se está rayando */
export function visibles({ orden = ORDEN, nivel = NIVELES.length, herr = '' } = {}) {
  const l = nivel >= 2 ? orden.slice() : orden.slice(0, ESENCIALES); if (herr && !l.includes(herr)) l.push(herr);
  return { herramientas: l, colores: nivel >= 3, editar: nivel >= 4 };
}
export const pasoNivel = (n, d) => Math.max(1, Math.min(NIVELES.length, n + d));
/** Una herramienta, un lugar antes (-1) o después (1) */
export function correr(orden, id, d) { const i = orden.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= orden.length) return orden.slice(); const l = orden.slice(); [l[i], l[j]] = [l[j], l[i]]; return l; }
/** Lo guardado puede venir de otra versión o estar dañado: siempre salen todas las herramientas, una vez cada una. sitio y nivel van aparte para el celular */
export function sanearBarra(g) {
  const o = g && typeof g === 'object' && !Array.isArray(g) ? g : {}, l = Array.isArray(o.orden) ? [...new Set(o.orden.filter((x) => ORDEN.includes(x)))] : [];
  const nivel = (v) => (Number.isInteger(v) && v >= 1 && v <= NIVELES.length ? v : null), sitio = (v) => (Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && n >= 0 && n <= 1) ? v.slice() : null);
  const de = (v) => { const x = v && typeof v === 'object' ? v : {}; return { nivel: nivel(x.nivel), sitio: sitio(x.sitio) }; };
  return { v: 1, orden: [...l, ...ORDEN.filter((x) => !l.includes(x))], grande: de(o.grande), chica: de(o.chica) };
}
export const deFabrica = (b) => b.orden.join() === ORDEN.join() && [b.grande, b.chica].every((x) => x.nivel === null && x.sitio === null);
/** El lugar se guarda como parte de lo que la barra se puede correr (0 a 1): al girar o achicar la pantalla nunca queda fuera */
export const aParte = ({ x, y, w, h }, lim) => [[x, lim.x0, lim.x1 - w], [y, lim.y0, lim.y1 - h]].map(([v, a, b]) => (b > a ? Math.round(Math.max(0, Math.min(1, (v - a) / (b - a))) * 1e4) / 1e4 : 0));
export const deParte = ([px, py], { w, h }, lim) => ({ x: Math.round(lim.x0 + px * Math.max(0, lim.x1 - w - lim.x0)), y: Math.round(lim.y0 + py * Math.max(0, lim.y1 - h - lim.y0)) });
