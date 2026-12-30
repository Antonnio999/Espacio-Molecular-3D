// Formación de enlaces: que ningún átomo quede encima de otro (1.6.0). Cálculo puro (sin THREE ni documento), se prueba en Node.
//
// Al dejar un átomo justo donde ya había otro, los dos quedaban en el mismo punto: sin una dirección que los separara, ninguna fuerza los
// movía y se veían los dos colores y los dos símbolos en una sola bola.

const AIRE = 0.06; // entre las dos bolas
/** Lo más cerca que pueden estar los centros de dos átomos, según el radio de sus bolas */
export const contactoMinimo = (ra, rb) => ra + rb + AIRE;

/**
 * El lugar libre más cercano a p para una bola de radio r. otros: [{ p: {x, y, z}, r }] · der, arr: los ejes de la pantalla (largo 1), porque
 * el átomo se corre hacia donde la persona lo ve, no hacia el fondo. Devuelve { x, y, z }: p tal cual, si no toca a nadie.
 */
export function lugarLibre(p, r, otros, der = { x: 1, y: 0, z: 0 }, arr = { x: 0, y: 1, z: 0 }) {
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), en = (o, c, s, L) => ({ x: o.x + (der.x * c + arr.x * s) * L, y: o.y + (der.y * c + arr.y * s) * L, z: o.z + (der.z * c + arr.z * s) * L });
  const cabe = (q) => otros.every((o) => dist(q, o.p) >= contactoMinimo(r, o.r) - 1e-6);
  if (cabe(p)) return { x: p.x, y: p.y, z: p.z };
  // alrededor de los que toca, y de los que tocaría al correrse: el punto más cercano a donde se quería dejar
  let mejor = null;
  for (const o of otros) {
    const d = { x: p.x - o.p.x, y: p.y - o.p.y, z: p.z - o.p.z }, u = d.x * der.x + d.y * der.y + d.z * der.z, v = d.x * arr.x + d.y * arr.y + d.z * arr.z;
    const L = contactoMinimo(r, o.r) + 1e-3, g0 = Math.hypot(u, v) > 1e-4 ? Math.atan2(v, u) : 0;
    for (let i = 0; i < 48; i++) {
      const g = g0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 24, q = en(o.p, Math.cos(g), Math.sin(g), L);
      if (!cabe(q)) continue;
      const lejos = dist(q, p); if (!mejor || lejos < mejor.lejos - 1e-6) mejor = { ...q, lejos };
    }
  }
  return mejor ? { x: mejor.x, y: mejor.y, z: mejor.z } : { x: p.x, y: p.y, z: p.z };
}

/**
 * Cuánto correr cada uno de dos átomos que se metieron uno en el otro. fijo: 'a' o 'b' si a ese lo lleva la persona (se corre solo el otro).
 * Devuelve null si no se tocan, o { a, b } con lo que se mueve cada uno. Si están en el mismo punto, se separan hacia los lados.
 */
export function separar(a, b, ra, rb, fijo = '') {
  let x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; const d = Math.hypot(x, y, z), min = contactoMinimo(ra, rb);
  if (d >= min) return null;
  if (d < 1e-4) { x = 1; y = 0; z = 0; } else { x /= d; y /= d; z /= d; }
  const falta = min - d, ka = fijo === 'a' ? 0 : fijo === 'b' ? falta : falta / 2, kb = falta - ka;
  return { a: { x: -x * ka, y: -y * ka, z: -z * ka }, b: { x: x * kb, y: y * kb, z: z * kb } };
}
