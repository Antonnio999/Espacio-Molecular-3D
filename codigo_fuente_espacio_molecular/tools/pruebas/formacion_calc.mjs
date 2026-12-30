// Formación de enlaces: ningún átomo queda encima de otro (src/formacion_calc.js).
import { lugarLibre, separar, contactoMinimo } from '../../src/formacion_calc.js';

let n = 0, malos = 0;
const ok = (v, t) => { n++; if (!v) { malos++; console.error('MAL', t); } };
const P = (x, y, z = 0) => ({ x, y, z }), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/* ---------- dejar un átomo ---------- */
{
  const cl = { p: P(2.3, 0), r: 0.56 }, h = { p: P(-2.3, 0), r: 0.35 };
  const q = lugarLibre(P(0, 1), 0.49, [cl, h]); ok(q.x === 0 && q.y === 1, 'donde no hay nadie, queda donde se dejó');
  for (const [dx, dy] of [[0, 0], [0.2, 0], [-0.3, 0.4], [0, -0.7], [1e-6, 0]]) {
    const p = P(2.3 + dx, dy), s = lugarLibre(p, 0.49, [cl, h]);
    ok(dist(s, cl.p) >= contactoMinimo(0.49, 0.56) - 1e-6, `sobre el cloro (${dx}, ${dy}) queda al lado, a ${dist(s, cl.p).toFixed(3)}`);
    ok(dist(s, p) <= contactoMinimo(0.49, 0.56) + 0.01, 'y no se va lejos de donde se dejó');
    if (Math.hypot(dx, dy) > 0.1) ok(Math.abs(Math.atan2(s.y, s.x - 2.3) - Math.atan2(dy, dx)) < 1e-6, 'hacia el mismo lado en que se dejó');
  }
  // rodeado: el primer lugar libre, sin tocar a ninguno
  const corona = [cl, ...Array.from({ length: 5 }, (_, i) => ({ p: P(2.3 + Math.cos(i * 1.05) * 1.1, Math.sin(i * 1.05) * 1.1), r: 0.5 }))], s = lugarLibre(P(2.3, 0), 0.4, corona);
  ok(corona.every((o) => dist(s, o.p) >= contactoMinimo(0.4, o.r) - 1e-6), 'rodeado de átomos, encuentra un hueco que no toca a ninguno');
  // con la cámara girada se corre en el plano de la pantalla, no hacia el fondo
  const g = 0.9, der = P(Math.cos(g), 0, -Math.sin(g)), t = lugarLibre(P(2.3, 0, 0), 0.49, [cl], der, P(0, 1, 0)), frente = P(Math.sin(g), 0, Math.cos(g));
  ok(Math.abs((t.x - 2.3) * frente.x + t.z * frente.z) < 1e-6, 'con la vista girada se corre hacia un lado de la pantalla');
}
/* ---------- los que se meten uno en otro ---------- */
ok(separar(P(0, 0), P(3, 0), 0.5, 0.5) === null, 'separados: no se tocan');
for (const [b, fijo] of [[P(0, 0), ''], [P(0.3, 0.1), ''], [P(0.3, 0.1), 'a'], [P(0, 0), 'b'], [P(0, 0, 0.5), 'a']]) {
  const s = separar(P(0, 0), b, 0.5, 0.35, fijo), a2 = P(s.a.x, s.a.y, s.a.z), b2 = P(b.x + s.b.x, b.y + s.b.y, b.z + s.b.z);
  ok(Math.abs(dist(a2, b2) - contactoMinimo(0.5, 0.35)) < 1e-9, `se separan justo lo necesario (${JSON.stringify(b)}, lleva ${fijo || 'nadie'})`);
  if (fijo) ok(dist(P(0, 0, 0), fijo === 'a' ? s.a : s.b) === 0, 'el que lleva la persona no se corre');
  ok([...Object.values(s.a), ...Object.values(s.b)].every(Number.isFinite), 'también en el mismo punto exacto');
}
if (malos) { console.error(`${malos} de ${n} comprobaciones MAL`); process.exit(1); }
console.log(`${n} comprobaciones, 0 malas`);
