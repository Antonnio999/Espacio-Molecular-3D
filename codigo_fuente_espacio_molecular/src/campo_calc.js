// Líneas de campo eléctrico (Fuerzas eléctricas, OA 8). Sin Three ni DOM: se prueba en Node (tools/pruebas/campo.mjs).
//   · El campo es la suma del que hace cada carga (ley de Coulomb): apunta desde lo positivo hacia lo negativo y se debilita con la distancia
//     al cuadrado. Un globo con carga pareja se comporta, por fuera, como si toda estuviera en su centro; la lana, como varias cargas en fila.
//   · Cada línea sigue la dirección del campo punto por punto: por eso nunca se cruzan, entre dos globos iguales se apartan y entre cargas
//     distintas van de una a la otra. No están dibujadas a mano: si los globos se mueven, se calculan de nuevo.
// Fuentes: [{ x, y, z, q, r }]. r: a esa distancia la línea ya llegó (queda dentro del cuerpo). Un cuerpo largo, como la lana, son varias fuentes dentro
// de una caja { x, y, z, w, h, d } (medios lados): la línea termina apenas entra en ella, porque adentro no se ve y el campo se anula en su centro.

/** El campo en un punto, en `E` */
export function campoEn(F, x, y, z, E = { x: 0, y: 0, z: 0 }) {
  E.x = E.y = E.z = 0;
  for (const f of F) { const a = x - f.x, b = y - f.y, c = z - f.z, d2 = a * a + b * b + c * c + 1e-9, k = f.q / (d2 * Math.sqrt(d2)); E.x += a * k; E.y += b * k; E.z += c * k; }
  return E;
}

const E1 = { x: 0, y: 0, z: 0 }, E2 = { x: 0, y: 0, z: 0 };
/** Sigue una línea desde (x, y, z). sentido: 1 a favor del campo, −1 en contra. Termina al llegar a una fuente, al salir de la caja o donde no hay campo.
 *  Devuelve { p: [x, y, z, x, y, z…], llega: la fuente donde terminó, el largo de F más el número de la caja, o −1 } */
export function seguirLinea(F, [x, y, z], sentido, { caja, cuerpos = [], paso = 0.1, tope = 150, nace = -1 } = {}) {
  const p = [x, y, z];
  for (let i = 0; i < tope; i++) {
    campoEn(F, x, y, z, E1); let l = Math.hypot(E1.x, E1.y, E1.z); if (l < 1e-5) break;
    let k = sentido * paso / 2 / l; // medio paso, se mira el campo ahí, y con ese se da el paso entero
    campoEn(F, x + E1.x * k, y + E1.y * k, z + E1.z * k, E2); l = Math.hypot(E2.x, E2.y, E2.z); if (l < 1e-5) break;
    k = sentido * paso / l; x += E2.x * k; y += E2.y * k; z += E2.z * k; p.push(x, y, z);
    for (let j = 0; j < cuerpos.length; j++) { const c = cuerpos[j]; if (Math.abs(x - c.x) < c.w && Math.abs(y - c.y) < c.h && Math.abs(z - c.z) < c.d) return { p, llega: F.length + j }; }
    for (let j = 0; j < F.length; j++) if (F[j].r && (j !== nace || i > 6) && Math.hypot(x - F[j].x, y - F[j].y, z - F[j].z) < F[j].r) return { p, llega: j };
    if (caja && (x < caja[0] || x > caja[3] || y < caja[1] || y > caja[4] || z < caja[2] || z > caja[5])) break;
  }
  return { p, llega: -1 };
}

/** Los mismos n puntos por línea, a igual distancia unos de otros. Devuelve su largo */
export function repasar(p, n, sale = new Float32Array(n * 3)) {
  const m = p.length / 3, L = [0]; for (let i = 1; i < m; i++) L.push(L[i - 1] + Math.hypot(p[3 * i] - p[3 * i - 3], p[3 * i + 1] - p[3 * i - 2], p[3 * i + 2] - p[3 * i - 1]));
  const largo = L[m - 1]; let j = 1;
  for (let i = 0; i < n; i++) {
    const s = largo * i / (n - 1); while (j < m - 1 && L[j] < s) j++;
    const k = m < 2 ? 0 : (s - L[j - 1]) / (L[j] - L[j - 1] || 1), a = 3 * (j - 1), b = m < 2 ? a : 3 * j;
    for (let e = 0; e < 3; e++) sale[3 * i + e] = p[a + e] + (p[b + e] - p[a + e]) * k;
  }
  return largo;
}

/** Hacia dónde salen las líneas de un globo: una corona de frente y otras dos inclinadas hacia adelante y hacia atrás. Van corridas medio lugar,
 *  para que ninguna salga justo hacia el otro globo: ahí el campo se anula y la línea no tendría a dónde ir */
export function salidas({ frente = 14, lado = 6, alto = 0.85 } = {}) {
  const S = Array.from({ length: frente }, (_, i) => { const a = (i + 0.5) / frente * 2 * Math.PI; return [Math.cos(a), Math.sin(a), 0]; });
  for (const s of [1, -1]) for (let i = 0; i < lado; i++) { const a = (i + (s > 0 ? 0.5 : 0)) / lado * 2 * Math.PI + 0.26; S.push([Math.cos(a) * Math.cos(alto), Math.sin(a) * Math.cos(alto), s * Math.sin(alto)]); }
  return S;
}

/** Las líneas de una escena. nacen: [{ x, y, z, q, desde: [[x, y, z]…], r, fuente }], los cuerpos de donde se trazan. Cada línea queda ordenada como el
 *  campo: de + a −. Devuelve [{ p, sale, llega }]: en qué fuente empieza y en cuál termina (−1: sigue más allá de lo que se ve) */
export function trazar(F, nacen, caja, cuerpos) {
  const L = [];
  for (const c of nacen) for (const [a, b, d] of c.desde) {
    const s = c.q > 0 ? 1 : -1, r = seguirLinea(F, [c.x + a * c.r, c.y + b * c.r, c.z + d * c.r], s, { caja, cuerpos, nace: c.fuente }); if (r.p.length < 9) continue;
    if (s > 0) L.push({ p: r.p, sale: c.fuente, llega: r.llega });
    else { const q = []; for (let i = r.p.length - 3; i >= 0; i -= 3) q.push(r.p[i], r.p[i + 1], r.p[i + 2]); L.push({ p: q, sale: r.llega, llega: c.fuente }); }
  }
  return L;
}

/** Un papelito neutro cerca de un cuerpo con carga: sus cargas se corren un poco y queda un par + − del tamaño que pide el campo. Son dos fuentes que
 *  suman cero, con la del signo contrario del lado del cuerpo */
export function papelPolarizado(F, { x, y, z }, medio = 0.09, cede = 0.05) {
  campoEn(F, x, y, z, E1); const l = Math.hypot(E1.x, E1.y, E1.z) || 1, a = E1.x / l * medio, b = E1.y / l * medio, c = E1.z / l * medio, q = Math.min(0.12, cede * l);
  return [{ x: x + a, y: y + b, z: z + c, q, r: 0.03 }, { x: x - a, y: y - b, z: z - c, q: -q, r: 0.03 }];
}
