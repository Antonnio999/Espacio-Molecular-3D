// Choques entre esferas (src/choques3d_calc.js): en las cajas de la app las partículas no se meten unas en otras ni se salen, y los rebotes
// conservan el impulso y la energía. Se simulan varios segundos de cada caja, con sus mismas cantidades, tamaños y velocidades.
import './sin-navegador.mjs';
import { crearChoques, crearApartar, masMetida, azarDe } from '../../src/choques3d_calc.js';
import { crearAgua, CAJA as CAJA_AGUA } from '../../src/modos/escenas/agua_calc.js';
import { simular, CAJA, RADIO, UNION } from '../../src/modos/escenas/choques_calc.js';
import { radioCov } from '../../src/quimica.js';

let n = 0, malos = 0;
const ok = (v, t) => { n++; if (!v) { malos++; console.error('MAL', t); } };
const V = (x = 0, y = 0, z = 0) => ({ x, y, z }), giroAlAzar = (az) => { const q = [az(), az(), az(), az()].map((x) => x * 2 - 1), l = Math.hypot(...q); return { x: q[0] / l, y: q[1] / l, z: q[2] / l, w: q[3] / l }; };
const cubo = (x, y, z) => ({ min: V(-x, -y, -z), max: V(x, y, z) });
const energia = (L) => L.reduce((s, c) => s + 0.5 * c.m * (c.v.x ** 2 + c.v.y ** 2 + c.v.z ** 2), 0);
const seSale = (L, c) => Math.max(...L.map((b) => Math.max(...['x', 'y', 'z'].map((e) => Math.max(b.p[e] + b.bolas[0][3] - c.max[e], c.min[e] + b.bolas[0][3] - b.p[e])))));

/* ---------- dos esferas de frente ---------- */
{
  const a = { p: V(-2), v: V(1), m: 1, bolas: [[0, 0, 0, 0.5]] }, b = { p: V(2), v: V(-1), m: 1, bolas: [[0, 0, 0, 0.5]] };
  const s = crearChoques({ cuerpos: [a, b] });
  for (let i = 0; i < 240; i++) s.avanzar(1 / 60);
  ok(Math.abs(a.v.x + 1) < 1e-6 && Math.abs(b.v.x - 1) < 1e-6, 'dos iguales de frente intercambian su velocidad');
  const c = { p: V(-2), v: V(2), m: 1, bolas: [[0, 0, 0, 0.3]] }, d = { p: V(0), v: V(0), m: 3, bolas: [[0, 0, 0, 0.6]] };
  const t = crearChoques({ cuerpos: [c, d] });
  for (let i = 0; i < 120; i++) t.avanzar(1 / 60);
  ok(Math.abs(c.v.x + 1) < 1e-6 && Math.abs(d.v.x - 1) < 1e-6, 'liviana contra pesada: rebotan como dice la física');
}
/* ---------- cajas de esferas sueltas: Cuerpo humano y Universo ---------- */
const radio = Object.fromEntries(['H', 'O', 'C', 'N', 'Ca', 'He', 'Ar'].map((x) => [x, (0.16 + 0.42 * radioCov(x)) * 1.25])); // como en entorno.js
for (const [nombre, cuenta] of [['Cuerpo humano', { H: 62, O: 24, C: 12, N: 1, Ca: 1 }], ['Universo', { H: 92, He: 7, O: 1 }]]) for (const semilla of [1, 2, 3]) {
  const az = azarDe(semilla), caja = cubo(9, 7.5, 5.5), L = [];
  for (const [s, k] of Object.entries(cuenta)) for (let i = 0; i < k; i++) L.push({ p: V((az() * 2 - 1) * 8, (az() * 2 - 1) * 6.5, (az() * 2 - 1) * 4.5), v: V(az() * 2 - 1, az() * 2 - 1, az() * 2 - 1), m: radio[s] ** 3, bolas: [[0, 0, 0, radio[s]]] });
  const s = crearChoques({ cuerpos: L, ...caja });
  ok(s.acomodar() < 0.01 && masMetida(L) < 0.02, `${nombre}: parten todas separadas (${masMetida(L).toFixed(3)})`);
  const e0 = energia(L); let peor = 0, sale = 0;
  for (let i = 0; i < 900; i++) { s.avanzar(i % 5 ? 1 / 60 : 1 / 24); peor = Math.max(peor, masMetida(L)); sale = Math.max(sale, seSale(L, caja)); }
  ok(peor < 0.05, `${nombre}, 15 s: ninguna se mete en otra (lo peor, ${(100 * peor).toFixed(1)} % de su radio)`);
  ok(sale < 0.01, `${nombre}: ninguna se sale de la caja (${sale.toFixed(3)})`);
  ok(Math.abs(energia(L) / e0 - 1) < 1e-6, `${nombre}: los choques conservan la energía (${(energia(L) / e0).toFixed(6)})`);
}
/* ---------- moléculas: Aire ---------- */
{
  const az = azarDe(5), caja = cubo(12, 8.5, 7), k = 0.75, L = [];
  for (let i = 0; i < 100; i++) L.push({ p: V((az() * 2 - 1) * 11, (az() * 2 - 1) * 7.5, (az() * 2 - 1) * 6), v: V((az() * 2 - 1) * 2.4, (az() * 2 - 1) * 2.4, (az() * 2 - 1) * 2.4), w: V(az() - 0.5, az() - 0.5, 0), q: giroAlAzar(az), m: 1, k, bolas: [[-0.55, 0, 0, 0.45], [0.55, 0, 0, 0.45]] });
  const s = crearChoques({ cuerpos: L, ...caja }); s.acomodar(); let peor = 0;
  for (let i = 0; i < 900; i++) { s.avanzar(1 / 60); peor = Math.max(peor, masMetida(L)); }
  ok(peor < 0.05, `Aire, 15 s: ninguna molécula se mete en otra (lo peor, ${(100 * peor).toFixed(1)} %)`);
  ok(L.every((c) => Math.abs(Math.hypot(c.q.x, c.q.y, c.q.z, c.q.w) - 1) < 1e-9 && [c.p.x, c.v.x, c.w.x].every(Number.isFinite)), 'Aire: los giros siguen sanos');
}
/* ---------- lleno hasta el tope: igual se reparten ---------- */
{
  const az = azarDe(9), caja = cubo(2.1, 2.1, 2.1), L = Array.from({ length: 60 }, () => ({ p: V(0.01 * az(), 0.01 * az(), 0.01 * az()), v: V(), m: 1, bolas: [[0, 0, 0, 0.4]] }));
  ok(crearChoques({ cuerpos: L, ...caja }).acomodar(600) < 0.02, `60 esferas que parten en el mismo punto se reparten en su caja (${masMetida(L).toFixed(3)})`);
}
/* ---------- Estados de la materia: hielo, agua, vapor y vuelta ---------- */
{
  const an = 104.5 / 2 * Math.PI / 180, d = 0.96, rk = (x) => 0.16 + 0.42 * radioCov(x), H = rk('H');
  const bolas = [[0, 0, 0, rk('O')], [Math.sin(an) * d, -Math.cos(an) * d, 0, H], [-Math.sin(an) * d, -Math.cos(an) * d, 0, H]];
  for (const semilla of [1, 2, 3]) {
    const A = crearAgua({ bolas, semilla }); let sale = 0;
    const tramo = (seg, f, que) => {
      let peor = 0;
      for (let i = 0; i < seg * 60; i++) { A.avanzar(1 / 60, f(i / (seg * 60))); if (i % 2) continue; peor = Math.max(peor, masMetida(A.cuerpos)); for (const c of A.cuerpos) for (const e of ['x', 'y', 'z']) sale = Math.max(sale, Math.abs(c.p[e]) + bolas[0][3] - CAJA_AGUA[e]); }
      ok(peor < 0.08, `${que}: ninguna molécula se mete en otra (lo peor, ${(100 * peor).toFixed(1)} %)`);
    };
    const lejos = () => A.cuerpos.filter((c) => c.puesto && Math.hypot(c.p.x - c.puesto.x, c.p.y - c.puesto.y, c.p.z - c.puesto.z) > 0.35).length;
    tramo(3, () => ({ nH: 0, nV: 0, T: 25 }), 'Agua líquida');
    tramo(5, (u) => ({ nH: Math.round(48 * u), nV: 0, T: 0 }), 'Se congela'); tramo(4, () => ({ nH: 48, nV: 0, T: -20 }), 'Hielo');
    ok(lejos() === 0, `Hielo: las 48 llegan a su puesto (faltan ${lejos()})`);
    tramo(4, (u) => ({ nH: Math.round(48 * (1 - u)), nV: 0, T: 0 }), 'Se derrite'); tramo(5, (u) => ({ nH: 0, nV: Math.round(48 * u), T: 100 }), 'Hierve');
    tramo(4, () => ({ nH: 0, nV: 48, T: 120 }), 'Vapor'); tramo(4, (u) => ({ nH: 0, nV: Math.round(48 * (1 - u)), T: 100 }), 'Se condensa');
    ok(sale < 0.05, `Estados: ninguna se sale de su caja (${sale.toFixed(3)})`);
  }
}
/* ---------- Rapidez y choques: las fotos que muestra la escena ---------- */
for (const temp of ['fria', 'templada', 'caliente']) for (const semilla of [7, 8]) {
  const s = simular({ temp, muchas: true, catalizador: temp === 'caliente', semilla }); let peor = 0, sale = 0;
  for (const f of s.fotos) {
    const L = []; for (let i = 0; i < s.n; i++) if (f.est[i] !== 3) L.push({ p: V(f.pos[2 * i], f.pos[2 * i + 1]), bolas: f.est[i] === 2 ? [[-UNION * RADIO, 0, 0, RADIO], [UNION * RADIO, 0, 0, RADIO]] : [[0, 0, 0, RADIO]] });
    peor = Math.max(peor, masMetida(L)); sale = Math.max(sale, ...L.map((c) => Math.max(CAJA.x0 - c.p.x, c.p.x - CAJA.x1, CAJA.y0 - c.p.y, c.p.y - CAJA.y1) + RADIO));
  }
  ok(peor < 0.2, `Rapidez, ${temp}: ni sueltas ni unidas se meten en otra (lo peor, ${(100 * peor).toFixed(1)} %)`);
  ok(sale < 0.02, `Rapidez, ${temp}: ninguna atraviesa la pared (${sale.toFixed(3)})`);
}
/* ---------- mar de electrones: pasan entre los iones ---------- */
{
  const az = azarDe(4), iones = [], el = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) iones.push({ p: V((i - 1.5) * 2.5, (j - 0.5) * 2.5, (k - 0.5) * 2.5), v: V(), fijo: true, bolas: [[0, 0, 0, 0.95]] });
  for (let i = 0; i < 48; i++) el.push({ p: V((az() * 2 - 1) * 5, (az() * 2 - 1) * 2.5, (az() * 2 - 1) * 2.5), v: V(), m: 1, bolas: [[0, 0, 0, 0.11]] });
  const s = crearChoques({ cuerpos: [...el, ...iones], ...cubo(5.1, 2.6, 2.6) }); s.acomodar(); let peor = 0, camino = 0;
  for (let i = 0; i < 600; i++) { s.avanzar(1 / 60, (h) => { for (const { v } of el) { for (const e of ['x', 'y', 'z']) v[e] += (az() * 2 - 1) * 6 * h; const l = Math.hypot(v.x, v.y, v.z); if (l > 2.6) for (const e of ['x', 'y', 'z']) v[e] *= 2.6 / l; } }); peor = Math.max(peor, masMetida([...el, ...iones])); camino += Math.hypot(el[0].v.x, el[0].v.y, el[0].v.z) / 60; }
  ok(peor < 0.1, `Mar de electrones: ninguno entra en un ion (lo peor, ${(100 * peor).toFixed(1)} %)`);
  ok(camino > 1 && iones.every((c) => Number.isInteger((c.p.x / 2.5 + 1.5))), 'los electrones siguen en movimiento y los iones no se corren');
}
/* ---------- bolitas llevadas por una corriente ---------- */
{
  const p = Array.from({ length: 60 }, (_, i) => V((i % 10) * 0.2, Math.floor(i / 10) * 0.2, 0.01 * (i % 3))), apartar = crearApartar(p, 0.13);
  for (let i = 0; i < 40; i++) apartar();
  ok(masMetida(p.map((q) => ({ p: q, bolas: [[0, 0, 0, 0.13]] }))) < 0.03, 'las bolitas de una corriente se hacen lugar');
}
if (malos) { console.error(`${malos} de ${n} comprobaciones MAL`); process.exit(1); }
console.log(`${n} comprobaciones, 0 malas`);
