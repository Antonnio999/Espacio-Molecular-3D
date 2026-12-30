// La forma del globo y el lugar de cada carga sobre ella. Sin Three: lo usan el dibujo (kit_globos.js) y su prueba de Node.
//   · Cada carga + o − es un botón curvo, pegado a la goma: su orilla queda hundida en ella y su cara, apenas por fuera, sigue la misma curva.
//     Por eso no se separa del globo ni queda de canto como una lámina: al mirarlo de lado se ve el relieve, y los demás siguen a la vista.
//   · Las cargas van repartidas por toda la goma, también por detrás: se ven desde cualquier lado.

/* ---------- la forma ----------
   Arriba, media elipse. Abajo, una gota que se afina hasta el cuello: parte con la misma curvatura que la de arriba (de ahí sale AFINA), así que
   no se nota dónde se juntan. El cuello se une con una curva suave, y después vienen el nudo y el labio de la boca. */
const ANCHO = 1.13, MEDIO = 0.13, ALTO = 1.06, BAJO = 1.47, CUELLO = 0.075, AFINA = BAJO * BAJO / (2 * ALTO * ALTO);
const NUDO_BOCA = [[0, -1.53], [0.08, -1.575], [0.15, -1.612], [0.172, -1.62], [0.189, -1.611], [0.192, -1.592], [0.178, -1.572], [0.13, -1.532], [0.094, -1.502], [0.079, -1.482],
  [0.098, -1.47], [0.123, -1.453], [0.135, -1.428], [0.13, -1.402], [0.11, -1.382], [0.087, -1.369]];
const anchoEn = (y) => {
  if (y >= MEDIO) return ANCHO * Math.sqrt(Math.max(0, 1 - ((y - MEDIO) / ALTO) ** 2));
  const s = Math.min(1, (MEDIO - y) / BAJO); return Math.cbrt((ANCHO * (1 - s * s) ** AFINA) ** 3 + CUELLO ** 3);
};
const ABAJO = 30, ARRIBA = 24, PASOS = ABAJO + ARRIBA;
// de la boca hacia arriba, con los puntos más juntos donde más se curva
const BORDE = Array.from({ length: PASOS + 1 }, (_, i) => {
  const y = i <= ABAJO ? MEDIO - BAJO * Math.cos(i / ABAJO * Math.PI / 2) : MEDIO + ALTO * Math.sin((i - ABAJO) / ARRIBA * Math.PI / 2);
  return [i === PASOS ? 0 : anchoEn(y), y];
});
/** El borde del globo, de abajo hacia arriba: [distancia al eje, altura] */
export const perfilGlobo = () => [...NUDO_BOCA, ...BORDE].map((p) => [...p]);
/** Cuánto más oscura es la goma a esa altura: en el cuello y el nudo se estiró menos, así que es más gruesa */
export const gruesa = (y) => { const k = Math.min(1, Math.max(0, (y + 1.36) / 0.62)); return 0.6 + 0.4 * k * k * (3 - 2 * k); };

// hacia dónde mira la goma en cada punto del borde (promedio de sus dos tramos): [hacia afuera, hacia arriba]
const uno = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const TRAMO = BORDE.slice(1).map((b, i) => uno(b[1] - BORDE[i][1], BORDE[i][0] - b[0]));
const MIRA = BORDE.map((_, i) => (i === PASOS ? [0, 1] : i === 0 ? TRAMO[0] : uno(TRAMO[i - 1][0] + TRAMO[i][0], TRAMO[i - 1][1] + TRAMO[i][1])));

/** Dónde está un punto respecto de la goma: d, a qué distancia (negativa si está adentro); n: hacia dónde mira la goma ahí cerca; j: el punto del borde más cercano */
export function enGlobo(x, y, z) {
  const r = Math.hypot(x, z); let mejor = Infinity, s = 0, k = 0;
  for (let i = 0; i < PASOS; i++) {
    const [ax, ay] = BORDE[i], bx = BORDE[i + 1][0] - ax, by = BORDE[i + 1][1] - ay, w = Math.max(0, Math.min(1, ((r - ax) * bx + (y - ay) * by) / (bx * bx + by * by)));
    const d = Math.hypot(r - ax - bx * w, y - ay - by * w); if (d < mejor) { mejor = d; s = i; k = w; }
  }
  const [ax, ay] = BORDE[s], [bx, by] = BORDE[s + 1], [u, v] = uno(MIRA[s][0] * (1 - k) + MIRA[s + 1][0] * k, MIRA[s][1] * (1 - k) + MIRA[s + 1][1] * k);
  const fuera = (r - ax - (bx - ax) * k) * u + (y - ay - (by - ay) * k) * v, c = r > 1e-6 ? x / r : 1, e = r > 1e-6 ? z / r : 0;
  return { d: fuera < 0 ? -mejor : mejor, n: { x: u * c, y: v, z: u * e }, j: k < 0.5 ? s : s + 1 };
}

/* ---------- los botones ----------
   Un solo molde de radio 1: su cara cae con la curva de una esfera (−u²/2) más un relieve que se redondea hacia la orilla y termina bajo la goma.
   Al ponerlo se escala: r a lo ancho y r²·curva a lo alto. Así cada uno toma la curvatura del lugar donde está. */
export const RELIEVE = [[0, 0.62], [0.5, 0.62], [0.86, 0.6], [0.95, 0.4], [1, -0.42]]; // [distancia al centro, alto sobre la goma]
export const moldeBoton = () => RELIEVE.map(([u, h]) => [u, h - u * u / 2]);
/** Cuánto se escala el molde a lo alto */
export const altoBoton = (r, curva) => r * r * curva;
// curvatura media de la goma en el tramo j del borde: el promedio de lo que se dobla hacia arriba y de lo que se dobla alrededor
export function curvaEn(j) {
  const a = Math.max(1, j - 1), b = Math.min(PASOS - 1, j + 1), giro = Math.acos(Math.min(1, MIRA[a][0] * MIRA[b][0] + MIRA[a][1] * MIRA[b][1]));
  let largo = 0; for (let i = a; i < b; i++) largo += Math.hypot(BORDE[i + 1][0] - BORDE[i][0], BORDE[i + 1][1] - BORDE[i][1]);
  return (giro / largo + MIRA[j][0] / Math.max(0.05, BORDE[j][0])) / 2;
}
// lado: hacia dónde va el palito del −, siempre acostado (alrededor del globo)
const sobre = (r, y, giro, j) => {
  const q = enGlobo(r * Math.cos(giro), y, r * Math.sin(giro)), k = -q.d;
  return { p: { x: r * Math.cos(giro) + q.n.x * k, y: y + q.n.y * k, z: r * Math.sin(giro) + q.n.z * k }, n: q.n, lado: { x: Math.sin(giro), y: 0, z: -Math.cos(giro) }, curva: curvaEn(j) };
};
/** n lugares repartidos por toda la goma, a la misma distancia unos de otros (sin el cuello, que es muy angosto) */
const ORO = Math.PI * (3 - Math.sqrt(5));
export function lugaresGlobo(n, giro = 0.6) {
  const desde = BORDE.findIndex(([, y]) => y > -0.86), B = BORDE.slice(desde), area = [0];
  for (let i = 1; i < B.length; i++) area.push(area[i - 1] + (B[i][0] + B[i - 1][0]) / 2 * Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]));
  return Array.from({ length: n }, (_, i) => {
    const a = area[area.length - 1] * (i + 0.5) / n, j = Math.max(1, area.findIndex((v) => v >= a)), k = (a - area[j - 1]) / (area[j] - area[j - 1]);
    return sobre(B[j - 1][0] + (B[j][0] - B[j - 1][0]) * k, B[j - 1][1] + (B[j][1] - B[j - 1][1]) * k, ORO * i + giro, desde + (k > 0.5 ? j : j - 1));
  });
}

/** Reparte los lugares entre protones y electrones bien mezclados: cada uno va lo más lejos posible de los de su mismo signo. Así, con pocos
 *  electrones ya cubren todo el globo, y en uno neutro ningún lado queda con más + o más − */
export function repartir(lugares, nMas, neutro = nMas) {
  const queda = [...lugares], mas = [], menos = [], lejos = (l, L) => Math.min(9, ...L.map((q) => Math.hypot(l.p.x - q.p.x, l.p.y - q.p.y, l.p.z - q.p.z)));
  const sacar = (L, otro) => { let k = 0, m = -1; queda.forEach((l, i) => { const v = L.length ? lejos(l, L) - 0.35 * lejos(l, otro) : otro.length ? -lejos(l, otro) + 9 : 1; if (v > m) { m = v; k = i; } }); L.push(queda.splice(k, 1)[0]); };
  while (queda.length) { if (mas.length < nMas) sacar(mas, menos); if (queda.length && (menos.length < neutro || mas.length >= nMas)) sacar(menos, mas); }
  return { mas, menos };
}

/** Un electrón que viaja de un cuerpo a otro se ve de frente. Al llegar se va acostando: cuánto puede girar un botón de radio r hacia quien mira,
 *  a esa distancia de la superficie, sin que su orilla se meta en ella */
export const giroLibre = (d, r) => (d >= r ? Math.PI : Math.asin(Math.max(0, d / r)));
