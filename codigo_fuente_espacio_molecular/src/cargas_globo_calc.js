// La forma del globo y el lugar de cada carga sobre ella. Sin Three: lo usan el dibujo (kit_globos.js) y su prueba de Node.
// Cada ficha + o − va acostada sobre la goma, como una calcomanía: por fuera de la superficie y sin cambiar la silueta desde ningún ángulo.
export const SOBRE = 0.016; // cuánto queda la ficha por fuera de la goma
const BOCA = [[0, -1.62], [0.15, -1.62], [0.2, -1.58], [0.19, -1.53], [0.09, -1.46], [0.075, -1.4]];
const CUERPO = [[0.1, -1.34], [0.3, -1.14], [0.62, -0.93], [0.93, -0.6], [1.1, -0.2], [1.15, 0.15], [1.05, 0.55], [0.8, 0.88], [0.46, 1.1], [0, 1.19]];
const PASOS = 26, ORO = Math.PI * (3 - Math.sqrt(5));

// curva suave que pasa por los puntos (la misma cuenta que THREE.SplineCurve)
function suave(P, t) {
  const n = P.length, p = (n - 1) * t, i = Math.min(n - 1, Math.floor(p)), w = p - i, w2 = w * w, w3 = w2 * w;
  const a = P[i === 0 ? i : i - 1], b = P[i], c = P[i > n - 2 ? n - 1 : i + 1], d = P[i > n - 3 ? n - 1 : i + 2];
  return [0, 1].map((k) => { const v0 = (c[k] - a[k]) / 2, v1 = (d[k] - b[k]) / 2; return (2 * b[k] - 2 * c[k] + v0 + v1) * w3 + (-3 * b[k] + 3 * c[k] - 2 * v0 - v1) * w2 + v0 * w + b[k]; });
}
const BORDE = Array.from({ length: PASOS + 1 }, (_, i) => { const [x, y] = suave(CUERPO, i / PASOS); return [Math.max(0, x), y]; }); // de la boca hacia arriba
/** El borde del globo, de abajo hacia arriba: [distancia al eje, altura] */
export const perfilGlobo = () => [...BOCA, ...BORDE].map((p) => [...p]);

// hacia dónde mira la goma en cada punto del borde (promedio de sus dos tramos): [hacia afuera, hacia arriba]
const uno = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const TRAMO = BORDE.slice(1).map((b, i) => uno(b[1] - BORDE[i][1], BORDE[i][0] - b[0]));
const MIRA = BORDE.map((_, i) => (i === PASOS ? [0, 1] : i === 0 ? TRAMO[0] : uno(TRAMO[i - 1][0] + TRAMO[i][0], TRAMO[i - 1][1] + TRAMO[i][1])));

/** Dónde está un punto respecto de la goma: d, a qué distancia (negativa si está adentro); n: hacia dónde mira la goma ahí cerca */
export function enGlobo(x, y, z) {
  const r = Math.hypot(x, z); let mejor = Infinity, s = 0, k = 0;
  for (let i = 0; i < PASOS; i++) {
    const [ax, ay] = BORDE[i], bx = BORDE[i + 1][0] - ax, by = BORDE[i + 1][1] - ay, w = Math.max(0, Math.min(1, ((r - ax) * bx + (y - ay) * by) / (bx * bx + by * by)));
    const d = Math.hypot(r - ax - bx * w, y - ay - by * w); if (d < mejor) { mejor = d; s = i; k = w; }
  }
  const [ax, ay] = BORDE[s], [bx, by] = BORDE[s + 1], [u, v] = uno(MIRA[s][0] * (1 - k) + MIRA[s + 1][0] * k, MIRA[s][1] * (1 - k) + MIRA[s + 1][1] * k);
  const fuera = (r - ax - (bx - ax) * k) * u + (y - ay - (by - ay) * k) * v, c = r > 1e-6 ? x / r : 1, e = r > 1e-6 ? z / r : 0;
  return { d: fuera < 0 ? -mejor : mejor, n: { x: u * c, y: v, z: u * e } };
}
const sobre = (r, y, giro) => { const q = enGlobo(r * Math.cos(giro), y, r * Math.sin(giro)), k = SOBRE - q.d; return { p: { x: r * Math.cos(giro) + q.n.x * k, y: y + q.n.y * k, z: r * Math.sin(giro) + q.n.z * k }, n: q.n }; };

/** n lugares repartidos por toda la goma, a la misma distancia unos de otros (sin el cuello, que es muy angosto) */
export function lugaresGlobo(n, giro = 0.6) {
  const B = BORDE.filter(([, y]) => y > -0.88), area = [0];
  for (let i = 1; i < B.length; i++) area.push(area[i - 1] + (B[i][0] + B[i - 1][0]) / 2 * Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]));
  return Array.from({ length: n }, (_, i) => {
    const a = area[area.length - 1] * (i + 0.5) / n, j = Math.max(1, area.findIndex((v) => v >= a)), k = (a - area[j - 1]) / (area[j] - area[j - 1]);
    return sobre(B[j - 1][0] + (B[j][0] - B[j - 1][0]) * k, B[j - 1][1] + (B[j][1] - B[j - 1][1]) * k, ORO * i + giro);
  });
}
const anchoEn = (y) => { for (let i = 1; i <= PASOS; i++) if (BORDE[i][1] >= y) { const [ax, ay] = BORDE[i - 1], [bx, by] = BORDE[i]; return ax + (bx - ax) * (y - ay) / (by - ay); } return 0; };
const CY = 0.1, AX = 1.15, AY = 1.02; // el óvalo del frente
/** n lugares solo por el lado que se ve de frente (+z), para poder contarlos: ninguno tan a la orilla que no se lea, ni dos encimados */
export function lugaresFrente(n, hasta = 0.88) {
  const P = Array.from({ length: n }, (_, i) => { const k = Math.sqrt((i + 0.5) / n) * hasta; return [Math.cos(ORO * i) * k * AX, CY + Math.sin(ORO * i) * k * AY]; });
  const poner = ([x, y]) => { const r = anchoEn(y), c = Math.max(-r * 0.92, Math.min(r * 0.92, x)); return sobre(r, y, Math.atan2(Math.sqrt(r * r - c * c), c)); };
  // se empujan entre sí hasta quedar parejos, sin salir del óvalo (siempre la misma cuenta: quedan siempre en el mismo lugar)
  const JUSTO = 0.42;
  for (let v = 0; v < 90; v++) {
    const L = P.map(poner);
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
      const a = L[i].p, b = L[j].p, d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); if (d >= JUSTO) continue;
      const dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], l = Math.hypot(dx, dy) || 1, e = (JUSTO - d) * 0.25;
      P[i][0] += dx / l * e; P[i][1] += dy / l * e; P[j][0] -= dx / l * e; P[j][1] -= dy / l * e;
    }
    for (const q of P) { const k = Math.hypot(q[0] / AX, (q[1] - CY) / AY); if (k > hasta) { q[0] *= hasta / k; q[1] = CY + (q[1] - CY) * hasta / k; } }
  }
  return P.map(poner);
}

/** Reparte los lugares entre protones y electrones bien mezclados: cada uno va lo más lejos posible de los de su mismo signo. Así, con pocos
 *  electrones ya cubren todo el globo, y en uno neutro ningún lado queda con más + o más − */
export function repartir(lugares, nMas, neutro = nMas) {
  const queda = [...lugares], mas = [], menos = [], lejos = (l, L) => Math.min(9, ...L.map((q) => Math.hypot(l.p.x - q.p.x, l.p.y - q.p.y, l.p.z - q.p.z)));
  const sacar = (L, otro) => { let k = 0, m = -1; queda.forEach((l, i) => { const v = L.length ? lejos(l, L) - 0.35 * lejos(l, otro) : otro.length ? -lejos(l, otro) + 9 : 1; if (v > m) { m = v; k = i; } }); L.push(queda.splice(k, 1)[0]); };
  while (queda.length) { if (mas.length < nMas) sacar(mas, menos); if (queda.length && (menos.length < neutro || mas.length >= nMas)) sacar(menos, mas); }
  return { mas, menos };
}

/** Cuánto puede girar una ficha de radio r hacia quien mira, a esa distancia de la superficie, sin que su orilla la toque */
export const giroLibre = (d, r) => (d >= r ? Math.PI : Math.asin(Math.max(0, (d - 0.004) / r)));
