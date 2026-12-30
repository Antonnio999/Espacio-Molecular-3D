// Globos que cuelgan de un hilo y globos que lleva la mano (Electricidad estática y Fuerzas eléctricas). Sin three.js ni DOM:
// se prueba en Node (tools/pruebas/pendulo.mjs).
//   · El que cuelga tiene peso y roce con el aire. El hilo solo tira: nunca se estira y, si el globo sube, queda flojo.
//   · Nada se atraviesa: el movimiento se reparte en tramos cortos y en cada uno se separa lo que se toca. Primero cede el que
//     cuelga; si ya no puede (llegó al tope de su hilo, al soporte…), cede el que lleva la mano. Si aun así no caben, o
//     habría un tirón, la mano avanza menos o se detiene donde estaba: por eso un globo nunca aparece al otro lado.
//   · Los globos, los hilos y los soportes se tocan según se ven de frente (x, y): tampoco se puede pasar por detrás de un hilo.
// Los lugares son objetos {x, y, z}: sirven los Vector3 de three.js, que se mueven ahí mismo.
export const AIRE = 0.004; // lo que se deja entre dos cosas que se tocan
const TRAMO = 0.15, TIRON = 0.3, PASO = 1 / 120, RAPIDEZ_MANO = 40, RAPIDEZ_EMPUJE = 14, RAPIDEZ_LIBRE = 14, ROCE = 0.03; // empujando a otro globo, la mano va más lento
const SUAVE = 0.12; // bajo esta rapidez dos globos que se tocan ya no rebotan
const JUSTO = 1e-9; // error de redondeo de las cuentas
const EJES = ['x', 'y', 'z'];
const copia = (a) => ({ x: a.x, y: a.y, z: a.z });
const poner = (a, b) => { a.x = b.x; a.y = b.y; a.z = b.z; };
const lejos = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const deFrente = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const entre = (v, a, b) => Math.min(b, Math.max(a, v));
// el punto del tramo a–b más cercano a p, y en qué parte del tramo está (0 a 1)
function enTramo(a, b, p) {
  const x = b.x - a.x, y = b.y - a.y, l = x * x + y * y;
  const s = l < 1e-9 ? 0 : entre(((p.x - a.x) * x + (p.y - a.y) * y) / l, 0, 1);
  return { s, q: { x: a.x + x * s, y: a.y + y * s, z: p.z } };
}
const enCaja = (k, p) => ({ x: entre(p.x, k.p.x - k.w, k.p.x + k.w), y: entre(p.y, k.p.y - k.h, k.p.y + k.h), z: entre(p.z, k.p.z - k.d, k.p.z + k.d) });

/** cuerpos: [{ p, r, v?, cuerda?: { p, L }, plano?, min?, max?, mano? }]. Con `cuerda` cuelga (peso y hilo); sin ella, se queda donde lo
 *  dejan. plano: solo se mueve de lado y de alto. mano: { p, k } es a dónde lo llevan y con qué rapidez lo siguen (null: suelto).
 *  barras: [{ a, b, r }] soportes fijos · cajas: [{ p, w, h, d, mano?, piso? }] medios lados; suelta, cae hasta `piso`
 *  rebote: con qué parte de su rapidez se separan dos globos que chocan (0: quedan pegados; la goma, cerca de la mitad) */
export function crearColgantes({ cuerpos, barras = [], cajas = [], g = 9.8, freno = 0.6, hilo = 0.03, rebote = 0 }) {
  cuerpos.forEach((c) => { c.v = c.v || { x: 0, y: 0, z: 0 }; });
  cajas.forEach((k) => { k.v = k.v || { x: 0, y: 0, z: 0 }; });
  const rango = (c) => (c.mano ? 2 : c.cuerda ? 0 : 1); // cuál cede primero: el que cuelga, después el que está quieto, al final el de la mano
  const mover = (c, n, q) => {
    if (!q) return;
    const f = c.plano ? q / Math.max(0.3, n.x * n.x + n.y * n.y) : q;
    c.p.x += n.x * f; c.p.y += n.y * f; if (!c.plano) c.p.z += n.z * f;
  };
  // empuja c para que quede a `min` del punto q
  function apartar(c, q, min) {
    const d = lejos(c.p, q);
    if (d >= min) return 0;
    const n = d > 1e-6 ? { x: (c.p.x - q.x) / d, y: (c.p.y - q.y) / d, z: (c.p.z - q.z) / d } : { x: 0, y: 1, z: 0 };
    mover(c, n, min - d); return min - d;
  }
  function vuelta(cedenTodos) {
    let peor = 0;
    for (let i = 0; i < cuerpos.length; i++) for (let j = i + 1; j < cuerpos.length; j++) {
      const a = cuerpos[i], b = cuerpos[j], d = deFrente(a.p, b.p), min = a.r + b.r + AIRE;
      if (d >= min) continue;
      const n = d > 1e-6 ? { x: (a.p.x - b.p.x) / d, y: (a.p.y - b.p.y) / d, z: 0 } : { x: 1, y: 0, z: 0 };
      const ra = a.tope ? 3 : rango(a), rb = b.tope ? 3 : rango(b), wa = cedenTodos || ra === rb ? 0.5 : ra < rb ? 1 : 0; // el que llegó a su tope ya no cede
      mover(a, n, (min - d) * wa); mover(b, n, -(min - d) * (1 - wa)); peor = Math.max(peor, min - d);
    }
    for (const b of cuerpos) if (b.cuerda) for (const a of cuerpos) { // el hilo también se toca: un globo no lo cruza, lo empuja
      if (a === b) continue;
      const { s, q } = enTramo(b.cuerda.p, b.p, a.p), d = lejos(a.p, q), min = a.r + hilo + AIRE;
      if (s > 0.98 || d >= min) continue;
      const n = d > 1e-6 ? { x: (a.p.x - q.x) / d, y: (a.p.y - q.y) / d, z: (a.p.z - q.z) / d } : { x: 1, y: 0, z: 0 };
      if (!cedenTodos && s > 0.3 && !b.mano && !b.tope) mover(b, n, -(min - d) / s); else mover(a, n, min - d);
      peor = Math.max(peor, min - d);
    }
    for (const c of cuerpos) {
      let q = 0;
      for (const t of barras) q = Math.max(q, apartar(c, enTramo(t.a, t.b, c.p).q, c.r + t.r + AIRE));
      for (const k of cajas) q = Math.max(q, apartar(c, enCaja(k, c.p), c.r + AIRE));
      if (c.cuerda && !c.mano && (q > 0 || (c.max && c.p.y > c.max.y))) c.tope = true;
      peor = Math.max(peor, q);
      for (const e of EJES) {
        if (c.min && c.p[e] < c.min[e]) { peor = Math.max(peor, c.min[e] - c.p[e]); c.p[e] = c.min[e]; }
        if (c.max && c.p[e] > c.max[e]) { peor = Math.max(peor, c.p[e] - c.max[e]); c.p[e] = c.max[e]; }
      }
      if (c.cuerda) { const { p, L } = c.cuerda, d = lejos(c.p, p); if (d > L) { peor = Math.max(peor, d - L); for (const e of EJES) c.p[e] = p[e] + (c.p[e] - p[e]) * L / d; } }
    }
    return peor;
  }
  /** Lo más que se pisan dos cosas (0 o menos: nada se pisa) */
  function masMetido() {
    let m = -Infinity;
    cuerpos.forEach((a, i) => {
      cuerpos.forEach((b, j) => {
        if (j > i) m = Math.max(m, a.r + b.r - deFrente(a.p, b.p));
        if (j !== i && b.cuerda) { const { s, q } = enTramo(b.cuerda.p, b.p, a.p); if (s <= 0.98) m = Math.max(m, a.r + hilo - lejos(a.p, q)); }
      });
      barras.forEach((t) => { m = Math.max(m, a.r + t.r - lejos(a.p, enTramo(t.a, t.b, a.p).q)); });
      cajas.forEach((k) => { m = Math.max(m, a.r - lejos(a.p, enCaja(k, a.p))); });
      if (a.cuerda) m = Math.max(m, lejos(a.p, a.cuerda.p) - a.cuerda.L - AIRE / 2);
      for (const e of EJES) { if (a.min) m = Math.max(m, a.min[e] - a.p[e]); if (a.max) m = Math.max(m, a.p[e] - a.max[e]); }
    });
    return m;
  }
  const caben = () => {
    cuerpos.forEach((c) => { c.tope = c.yaTope; });
    for (let i = 0; i < 14; i++) if (vuelta(false) < 1e-6) break;
    if (masMetido() > JUSTO) for (let i = 0; i < 40; i++) if (vuelta(true) < 1e-6) break;
    return masMetido() <= JUSTO;
  };
  // antes de cada tramo: quién está ya en su tope (contra un soporte, la lana o lo más alto) y qué mano está empujando a uno que cuelga
  function mirarContactos() {
    for (const c of cuerpos) {
      c.yaTope = !!c.cuerda && !c.mano && ((c.max && c.p.y > c.max.y - ROCE) || barras.some((t) => lejos(c.p, enTramo(t.a, t.b, c.p).q) < c.r + t.r + ROCE) || cajas.some((k) => lejos(c.p, enCaja(k, c.p)) < c.r + ROCE));
      c.empuja = !!c.mano && cuerpos.some((b) => b !== c && ((b.cuerda && deFrente(c.p, enTramo(b.cuerda.p, b.p, c.p).q) < c.r + hilo + ROCE) || deFrente(b.p, c.p) < c.r + b.r + ROCE));
    }
  }
  const llevar = (o, h) => {
    const q = 1 - Math.exp(-o.mano.k * h), m = o.mano.p, d = lejos(m, o.p) * q, tope = (o.empuja ? RAPIDEZ_EMPUJE : RAPIDEZ_MANO) * h, f = d > tope ? q * tope / d : q;
    for (const e of EJES) if (!(o.plano && e === 'z')) o.p[e] += (m[e] - o.p[e]) * f;
  };
  const F = { x: 0, y: 0, z: 0 };
  function tramo(h, fuerza) {
    const antes = cuerpos.map((c) => copia(c.p)), antesK = cajas.map((k) => copia(k.p));
    mirarContactos();
    cajas.forEach((k) => {
      if (k.mano) { k.v.y = 0; llevar(k, h); }
      else if (k.piso !== undefined && k.p.y > k.piso) { k.v.y -= g * h; k.p.y = Math.max(k.piso, k.p.y + k.v.y * h); } else k.v.y = 0;
      for (const e of EJES) { if (k.min) k.p[e] = Math.max(k.min[e], k.p[e]); if (k.max) k.p[e] = Math.min(k.max[e], k.p[e]); }
    });
    cuerpos.forEach((c) => {
      if (c.mano) { llevar(c, h); return; }
      if (!c.cuerda) return;
      F.x = F.y = F.z = 0; if (fuerza) fuerza(c, F);
      const f = Math.exp(-freno * h);
      c.v.x = (c.v.x + F.x * h) * f; c.v.y = (c.v.y + (F.y - g) * h) * f; c.v.z = c.plano ? 0 : (c.v.z + F.z * h) * f;
      const w = Math.hypot(c.v.x, c.v.y, c.v.z), q = w > RAPIDEZ_LIBRE ? RAPIDEZ_LIBRE / w : 1;
      for (const e of EJES) { c.v[e] *= q; c.p[e] += c.v[e] * h; }
    });
    // si no hay lugar, o alguno daría un tirón, la mano avanza solo una parte (o nada)
    const meta = cuerpos.map((c) => copia(c.p)), metaK = cajas.map((k) => copia(k.p));
    const hasta = (o, a, b, q) => { for (const e of EJES) o.p[e] = a[e] + (b[e] - a[e]) * q; };
    const bien = [1, 0.4, 0.1, 0].some((q) => {
      cajas.forEach((k, i) => { hasta(k, antesK[i], metaK[i], q); if (q < 1) k.v.y = 0; });
      cuerpos.forEach((c, i) => hasta(c, antes[i], meta[i], c.cuerda && !c.mano ? 1 : q));
      return caben() && cuerpos.every((c, i) => lejos(c.p, antes[i]) < TIRON);
    });
    if (!bien) cuerpos.forEach((c, i) => poner(c.p, antes[i]));
    const venian = rebote ? cuerpos.map((c) => copia(c.v)) : null; // con qué rapidez venían, antes de tocarse
    cuerpos.forEach((c, i) => {
      for (const e of EJES) c.v[e] = (c.p[e] - antes[i][e]) / h;
      if (c.tope && c.v.y > 0) c.v.y *= 0.6; // arrinconado contra algo fijo pierde el impulso: no sale disparado hacia arriba
    });
    if (rebote) rebotar(venian);
  }
  // dos que chocan se devuelven parte de la rapidez con que se acercaban. El que lleva la mano no cambia la suya
  function rebotar(venian) {
    for (let i = 0; i < cuerpos.length; i++) for (let j = i + 1; j < cuerpos.length; j++) {
      const a = cuerpos[i], b = cuerpos[j], d = deFrente(a.p, b.p), libreA = a.cuerda && !a.mano, libreB = b.cuerda && !b.mano;
      if (d > a.r + b.r + AIRE * 2 || d < 1e-6 || (!libreA && !libreB)) continue;
      const x = (a.p.x - b.p.x) / d, y = (a.p.y - b.p.y) / d, va = libreA ? venian[i] : a.v, vb = libreB ? venian[j] : b.v;
      const venia = (va.x - vb.x) * x + (va.y - vb.y) * y, va2 = (a.v.x - b.v.x) * x + (a.v.y - b.v.y) * y;
      if (venia > -SUAVE) continue; // apenas se tocan: se quedan juntos, sin temblar
      const falta = -venia * rebote - va2; if (falta <= 0) continue;
      const ka = libreA && libreB ? 0.5 : libreA ? 1 : 0;
      a.v.x += x * falta * ka; a.v.y += y * falta * ka; b.v.x -= x * falta * (1 - ka); b.v.y -= y * falta * (1 - ka);
    }
  }
  return {
    /** Avanza dt segundos. fuerza(cuerpo, F) escribe en F la fuerza de las cargas · cadaTramo: para las pruebas */
    avanzar(dt, { fuerza = null, cadaTramo = null } = {}) {
      if (!(dt > 0)) return;
      const viaje = Math.max(0, ...[...cuerpos, ...cajas].filter((o) => o.mano).map((o) => Math.min(RAPIDEZ_MANO * dt, lejos(o.mano.p, o.p) * (1 - Math.exp(-o.mano.k * dt)))));
      const n = Math.max(1, Math.ceil(dt / PASO - 1e-6), Math.ceil(viaje / TRAMO));
      const inicio = [...cuerpos, ...cajas].map((o) => copia(o.p));
      for (let i = 0; i < n; i++) { tramo(dt / n, fuerza); if (cadaTramo) cadaTramo(); }
      cajas.forEach((k, i) => { const a = inicio[cuerpos.length + i]; k.v.x = (k.p.x - a.x) / dt; k.v.z = (k.p.z - a.z) / dt; });
    },
    masMetido,
    /** ¿Algo se mueve todavía? */
    vivo: () => [...cuerpos, ...cajas].some((o) => o.mano || Math.hypot(o.v.x, o.v.y, o.v.z) > 0.01),
  };
}

/** El hilo dibujado: puntos entre a y b de un hilo de largo L. Tirante es una recta; si sobra hilo, cuelga hacia abajo. */
export function curvaHilo(a, b, L, n = 10) {
  const d = lejos(a, b), pandeo = d < L ? 0.433 * Math.sqrt(L * L - d * d) : 0, out = [];
  const u = d > 1e-6 ? { x: (b.x - a.x) / d, y: (b.y - a.y) / d, z: (b.z - a.z) / d } : { x: 0, y: 1, z: 0 };
  let c = { x: u.y * u.x, y: u.y * u.y - 1, z: u.y * u.z }, l = Math.hypot(c.x, c.y, c.z); // hacia abajo, de lado al hilo
  if (l < 0.05) { c = { x: -1, y: 0, z: 0 }; l = 1; }
  for (let i = 0; i <= n; i++) { const t = i / n, s = 4 * t * (1 - t) * pandeo / l; out.push({ x: a.x + (b.x - a.x) * t + c.x * s, y: a.y + (b.y - a.y) * t + c.y * s, z: a.z + (b.z - a.z) * t + c.z * s }); }
  return out;
}
