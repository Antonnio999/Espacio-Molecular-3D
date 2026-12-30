// Líneas de campo eléctrico (1.6.0): van de + a −, siguen al campo en cada punto, no se cruzan, se apartan entre dos globos iguales y unen al globo con la lana.
import { campoEn, seguirLinea, repasar, salidas, trazar, papelPolarizado } from '../../src/campo_calc.js';
let ok = 0, mal = 0;
const comprobar = (v, t) => { if (v) ok++; else { mal++; console.log('MAL ' + t); } };
const F1 = (x, q, y = 0) => ({ x, y, z: 0, q, r: 0.95 }), CAJA = [-8.4, -4.6, -4.4, 8.4, 6, 4.4], S = salidas();
const nace = (f, i, desde = S) => ({ x: f.x, y: f.y, z: f.z, q: f.q, r: 1, desde, fuente: i });
// ¿la línea avanza en la dirección del campo? el menor coseno entre cada tramo y el campo en su punto medio
const acuerdo = (F, p) => { let m = 1; for (let i = 3; i < p.length; i += 3) { const t = [0, 1, 2].map((e) => p[i + e] - p[i - 3 + e]), c = [0, 1, 2].map((e) => (p[i + e] + p[i - 3 + e]) / 2), E = campoEn(F, ...c); m = Math.min(m, (t[0] * E.x + t[1] * E.y + t[2] * E.z) / (Math.hypot(...t) * Math.hypot(E.x, E.y, E.z) || 1)); } return m; };

/* 1. el campo: ley de Coulomb */
{
  const a = campoEn([F1(0, 6)], 2, 0, 0), b = campoEn([F1(0, 6)], 4, 0, 0), c = campoEn([F1(0, -6)], 2, 0, 0);
  comprobar(a.x > 0 && Math.abs(a.x / b.x - 4) < 1e-3, 'al doble de distancia, la cuarta parte');
  comprobar(Math.abs(a.x + c.x) < 1e-9, 'una carga negativa hace el campo al revés: hacia ella');
  const m = campoEn([F1(-3, -6), F1(3, -6)], 0, 0, 0); comprobar(Math.hypot(m.x, m.y, m.z) < 1e-9, 'justo entre dos cargas iguales el campo es cero');
  const d = campoEn([F1(-3, -6), F1(3, 6)], 0, 0, 0); comprobar(d.x < -0.5, 'entre cargas distintas apunta de la + a la −');
}
/* 2. un globo solo, negativo: todas las líneas llegan a él, derechas */
{
  const F = [F1(0, -6)], L = trazar(F, [nace(F[0], 0)], CAJA);
  comprobar(L.length === S.length && L.every((l) => l.llega === 0 && l.sale === -1), `las ${L.length} llegan al globo y vienen de lejos`);
  comprobar(L.every((l) => acuerdo(F, l.p) > 0.9999), 'cada una sigue la dirección del campo, de afuera hacia el globo');
  comprobar(L.every((l) => Math.hypot(...l.p.slice(-3)) < Math.hypot(...l.p.slice(0, 3))), 'la punta queda en el globo');
  const P = [F1(0, 6)], M = trazar(P, [nace(P[0], 0)], CAJA); comprobar(M.every((l) => l.sale === 0 && l.llega === -1) && M.every((l) => Math.hypot(...l.p.slice(-3)) > 3), 'con carga positiva salen de él');
}
/* 3. dos globos con la misma carga: se apartan, ninguna pasa al otro lado ni une los dos */
for (const x of [1.25, 2.2, 3.1]) {
  const F = [F1(-x, -6), F1(x, -6)], L = trazar(F, [nace(F[0], 0), nace(F[1], 1, S.map(([a, b, c]) => [-a, b, c]))], CAJA);
  comprobar(L.length === 2 * S.length && L.every((l) => l.sale === -1), `separados ${2 * x}: ninguna línea va de un globo al otro`);
  comprobar(L.every((l) => { const lado = l.llega ? 1 : -1; for (let i = 0; i < l.p.length; i += 3) if (l.p[i] * lado < -1e-6) return false; return true; }), 'cada una se queda en su mitad: se repelen');
  comprobar(L.every((l) => acuerdo(F, l.p) > 0.985), `siguen al campo (la que menos, ${Math.min(...L.map((l) => acuerdo(F, l.p))).toFixed(4)})`);
  const dobla = L.filter((l) => { const a = l.p.slice(-3).map((v, e) => v - l.p[l.p.length - 6 + e]), b = l.p.slice(3, 6).map((v, e) => v - l.p[e]); return (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b)) < 0.8; }).length;
  comprobar(dobla >= 4, `las del medio se doblan (${dobla})`);
  comprobar(L.slice(0, S.length).every((l, i) => { const o = L[S.length + i]; return Math.abs(l.p[0] + o.p[0]) < 1e-6 && Math.abs(l.p[1] - o.p[1]) < 1e-6; }), 'el dibujo es parejo a los dos lados');
}
/* 4. globo − y lana +: las líneas salen de la lana y llegan al globo */
{
  const lana = [-1.24, -0.62, 0, 0.62, 1.24].flatMap((y) => [0.45, -0.45].map((z) => ({ x: 4.6, y: 0.45 + y, z, q: 0.6 }))), F = [F1(0.5, -6), ...lana], L = trazar(F, [nace(F[0], 0)], [-6.6, -4.4, -4.4, 8.6, 6, 4.4], [{ x: 4.6, y: 0.45, z: 0, w: 0.28, h: 1.48, d: 0.88 }]);
  const unen = L.filter((l) => l.sale > 0 && l.llega === 0).length;
  comprobar(unen >= S.length * 0.5 && L.every((l) => l.llega === 0), `${unen} de ${L.length} unen la lana con el globo y todas terminan en él`);
  comprobar(L.every((l) => acuerdo(F, l.p) > 0.95), `siguen al campo (${Math.min(...L.map((l) => acuerdo(F, l.p))).toFixed(4)})`);
  comprobar(L.filter((l) => l.sale > 0).every((l) => l.p.length / 3 < 145), 'terminan al entrar en la lana: no dan vueltas adentro');
}
/* 5. las líneas no se cruzan: en un punto el campo tiene una sola dirección, así que dos que casi se tocan van para el mismo lado */
{
  const F = [F1(-2.2, -6), F1(2.2, -6)], L = trazar(F, [nace(F[0], 0), nace(F[1], 1, S.map(([a, b, c]) => [-a, b, c]))], CAJA); let cruces = 0;
  for (let a = 0; a < L.length; a++) for (let b = 0; b < a; b++) for (let i = 3; i < L[a].p.length; i += 3) for (let j = 3; j < L[b].p.length; j += 3) {
    if (Math.hypot(L[a].p[i] - L[b].p[j], L[a].p[i + 1] - L[b].p[j + 1], L[a].p[i + 2] - L[b].p[j + 2]) > 0.05) continue;
    const u = [0, 1, 2].map((e) => L[a].p[i + e] - L[a].p[i - 3 + e]), v = [0, 1, 2].map((e) => L[b].p[j + e] - L[b].p[j - 3 + e]); if ((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v)) < 0.9) cruces++;
  }
  comprobar(cruces === 0, `0 cruces (${cruces})`);
}
/* 6. un papelito neutro: sus cargas se corren, suma cero, y el lado que mira al globo negativo queda + */
{
  const F = [F1(0, -6, 1)], p = { x: 0.8, y: -2.9, z: 0.3 }, [m, n] = papelPolarizado(F, p), D = (a) => Math.hypot(a.x, a.y - 1, a.z);
  comprobar(m.q > 0 && Math.abs(m.q + n.q) < 1e-12, 'el papelito sigue neutro'); comprobar(D(m) < D(n), 'el lado + es el que mira al globo');
  const G = [...F, m, n], fm = campoEn(F, m.x, m.y, m.z, {}), fn = campoEn(F, n.x, n.y, n.z, {}), f = (fm.y * m.q + fn.y * n.q); comprobar(f > 0, 'y por eso el globo lo tira hacia arriba: el lado + está más cerca');
  const l = seguirLinea(G, [m.x - m.x * 0.02, m.y + 0.05, m.z], 1, { caja: CAJA, nace: 1 }); comprobar(l.llega === 0, 'la línea que sale del papelito llega al globo');
  const lejos = papelPolarizado(F, { x: 3, y: -8, z: 0 }); comprobar(lejos[0].q < m.q, 'más lejos, se corren menos');
}
/* 7. puntos parejos para dibujar */
{
  const Q = new Float32Array(30), L = repasar([0, 0, 0, 1, 0, 0, 1, 2, 0, 1, 2, 4], 10, Q); let d = []; for (let i = 3; i < 30; i += 3) d.push(Math.hypot(Q[i] - Q[i - 3], Q[i + 1] - Q[i - 2], Q[i + 2] - Q[i - 1]));
  comprobar(L === 7 && Q[0] === 0 && Math.abs(Q[29] - 4) < 1e-6, 'conserva las puntas y el largo'); comprobar(Math.max(...d) < 0.79 && Math.min(...d) > 0.5, 'a distancias parejas');
  comprobar(new Set(S.map((s) => s.map((v) => v.toFixed(3)).join())).size === S.length && S.every((s) => Math.abs(Math.hypot(...s) - 1) < 1e-9), 'cada línea parte hacia un lado distinto'); comprobar(S.every(([x, y]) => Math.hypot(x, y) > 0.5) && S.every(([x, y, z]) => !(Math.abs(y) < 1e-6 && Math.abs(z) < 1e-6)), 'ninguna justo hacia el otro globo ni derecho a la cámara');
}
/* 8. una escena entera se calcula en menos de un cuadro */
{
  const lana = Array.from({ length: 10 }, (_, i) => ({ x: 4.6, y: i * 0.3 - 1, z: 0, q: 0.6, r: 0.3 })), F = [F1(0, -6), ...lana], t0 = performance.now(); for (let i = 0; i < 40; i++) trazar(F, [nace(F[0], 0)], CAJA); const ms = (performance.now() - t0) / 40;
  comprobar(ms < 12, `${ms.toFixed(2)} ms por cálculo`); console.log(`campo: ${ms.toFixed(2)} ms por cálculo completo`);
}
console.log(`campo: ${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
