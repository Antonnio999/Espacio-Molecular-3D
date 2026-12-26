// Las 48 moléculas de agua de «Estados de la materia» (1.4.1): hielo, agua líquida y vapor, sin que se metan unas en otras. Cálculo puro.
//   sólido: cada una vibra en su puesto · líquido: se deslizan y caen · gas: vuelan y rebotan
// Al congelarse, cada puesto lo toma la molécula más cercana; al hervir se van las de más arriba.
import { crearChoques, azarDe } from '../../choques3d_calc.js';

export const CAJA = { x: 4.6, y: 4.2, z: 3.2 };
const FILAS = [4, 3, 4], SEPARA = [1.5, 1.45, 1.42];
const VECES = 60; // las cuentas de roce se dan «por cuadro» de 1/60 s

export function crearAgua({ bolas, semilla = 1, lugar = (x, y, z) => ({ x, y, z }), giro = (x, y, z, w) => ({ x, y, z, w }) }) {
  const az = azarDe(semilla), r = () => az() * 2 - 1;
  // puestos del hielo, de abajo hacia arriba. Las vecinas van giradas un cuarto de vuelta: así los hidrógenos de una quedan en el hueco de la otra
  const puestos = [];
  for (let j = 0; j < FILAS[1]; j++) for (let i = 0; i < FILAS[0]; i++) for (let k = 0; k < FILAS[2]; k++) {
    const t = (i + j + k) % 2 ? Math.SQRT1_2 : 0;
    puestos.push({ x: (i - 1.5) * SEPARA[0], y: -CAJA.y + 1 + j * SEPARA[1], z: (k - 1.5) * SEPARA[2], q: [0, t, 0, t ? t : 1], de: null });
  }
  const cuerpos = puestos.map((s) => ({ p: lugar(s.x + 0.2 * r(), s.y + 0.6 + 0.4 * az(), s.z + 0.2 * r()), v: { x: r(), y: r(), z: r() }, w: { x: r(), y: r(), z: r() }, q: giro(...s.q), m: 1, k: 1, bolas, rebote: 0.2, fase: 'liquido', puesto: null }));
  const choques = crearChoques({ cuerpos, min: { x: -CAJA.x, y: -CAJA.y, z: -CAJA.z }, max: CAJA, vueltas: 8 });
  const de = (f) => cuerpos.filter((c) => c.fase === f), lejos = (c, s) => (c.p.x - s.x) ** 2 + (c.p.y - s.y) ** 2 + (c.p.z - s.z) ** 2;
  const elegir = (L, nota) => L.reduce((a, b) => (a === null || nota(b) < nota(a) ? b : a), null);
  const pasar = (c, fase) => { if (c.puesto) { c.puesto.de = null; c.puesto = null; } c.fase = fase; c.rebote = fase === 'gas' ? 1 : 0.2; };
  const ocupar = (c, s) => { pasar(c, 'solido'); c.puesto = s; s.de = c; };
  let solidas = 0, revisar = 0;

  function repartir(nH, nV) {
    while (solidas > nH) pasar(puestos[--solidas].de, 'liquido');
    let gas = de('gas').length;
    while (gas > nV) { pasar(elegir(de('gas'), (c) => c.p.y), 'liquido'); gas--; }
    while (solidas < nH) { const s = puestos[solidas++]; ocupar(elegir(de('liquido').length ? de('liquido') : de('gas'), (c) => lejos(c, s)), s); }
    gas = de('gas').length;
    while (gas < nV) { const c = elegir(de('liquido'), (x) => -x.p.y); if (!c) break; pasar(c, 'gas'); c.v.y = Math.abs(c.v.y) + 1; gas++; }
  }
  // si otra molécula quedó más cerca de un puesto que su dueña, cambian de papel: ninguna tiene que atravesar a las demás para llegar
  function cambiarDuenas() {
    for (let i = 0; i < solidas; i++) {
      const s = puestos[i], c = s.de, d = lejos(c, s);
      if (d < 0.2) continue;
      const o = elegir(cuerpos.filter((x) => x !== c && x.fase !== 'gas'), (x) => lejos(x, s));
      if (!o || lejos(o, s) > d * 0.7) continue;
      const t = o.puesto; pasar(o, 'liquido'); pasar(c, 'liquido'); ocupar(o, s); if (t) ocupar(c, t);
    }
  }
  function mover(h, T) {
    const ag = Math.max(0.05, (T + 60) / 200), por = (k) => Math.pow(k, h * VECES);
    for (const c of cuerpos) {
      const { v, w } = c; let roce = 1, gira = 1;
      if (c.fase === 'solido') {
        const s = c.puesto, a = ag * 9 * h;
        v.x += (s.x - c.p.x) * 22 * h + r() * a; v.y += (s.y - c.p.y) * 22 * h + r() * a; v.z += (s.z - c.p.z) * 22 * h + r() * a;
        roce = por(0.86); gira = por(0.8);
        // vuelve a la orientación de su puesto; el agua es igual por los dos lados, así que toma el giro más corto
        const q = c.q, m = [s.q, [-s.q[2], s.q[3], s.q[0], -s.q[1]]].map((p) => [p, p[0] * q.x + p[1] * q.y + p[2] * q.z + p[3] * q.w]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0], g = (m[1] < 0 ? -1 : 1) * 30 * h, [mx, my, mz, mw] = m[0];
        // giro que falta: puesto · actual⁻¹ (su parte vectorial apunta por el eje)
        w.x += g * (mx * q.w - mw * q.x - my * q.z + mz * q.y); w.y += g * (my * q.w - mw * q.y - mz * q.x + mx * q.z); w.z += g * (mz * q.w - mw * q.z - mx * q.y + my * q.x);
        w.x += r() * ag * 20 * h; w.y += r() * ag * 20 * h; w.z += r() * ag * 20 * h;
      } else if (c.fase === 'liquido') {
        const a = ag * 14 * h, b = ag * 40 * h;
        v.x += r() * a; v.y += r() * a - 6 * h; v.z += r() * a; w.x += r() * b; w.y += r() * b; w.z += r() * b;
        roce = por(0.93); gira = por(0.93);
      } else {
        v.x += r() * 2 * h; v.y += r() * 2 * h; v.z += r() * 2 * h;
        const l = Math.hypot(v.x, v.y, v.z), va = 3 + ag * 4, g = Math.hypot(w.x, w.y, w.z);
        if (l < 0.1) { v.x = r(); v.y = 0.5; v.z = r(); } else roce = 1 + (va / l - 1) * Math.min(1, h * 2);
        gira = g > 3 ? por(0.95) : 1; w.x += r() * 2 * h; w.y += r() * 2 * h; w.z += r() * 2 * h;
      }
      v.x *= roce; v.y *= roce; v.z *= roce; w.x *= gira; w.y *= gira; w.z *= gira;
    }
  }
  choques.acomodar();
  return {
    cuerpos, puestos,
    /** nH, nV: cuántas son hielo y cuántas vapor · T: temperatura en °C */
    avanzar(dt, { nH, nV, T }) {
      repartir(nH, nV);
      revisar += dt; if (revisar > 0.25) { revisar = 0; cambiarDuenas(); }
      choques.avanzar(dt, (h) => mover(h, T));
    },
    /** hielo recién hecho: cada una en su puesto (para partir de ahí sin esperar) */
    helar() { repartir(48, 0); puestos.forEach((s) => { Object.assign(s.de.v, { x: 0, y: 0, z: 0 }); s.de.p.x = s.x; s.de.p.y = s.y; s.de.p.z = s.z; }); },
  };
}
