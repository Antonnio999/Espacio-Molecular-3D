// B3 · Balanceo vivo: las reacciones, las tres pistas, lo que pasa sin balancear y los subíndices.
//   node --no-warnings tools/pruebas/pistas.mjs
import * as P from '../../src/modos/escenas/pistas_calc.js';
import { MOLECULAS } from '../../src/data/moleculas.js';
let mal = 0, n = 0;
const ok = (t, si, d = '') => { n++; if (!si) { mal++; console.log(`✗ ${t} ${d}`); } };
const suma = (c) => JSON.stringify(Object.entries(c).filter(([, x]) => x).sort());
const poner = (coef, x) => { const c = { r: [...coef.r], p: [...coef.p] }; c[x.lado][x.i] = x.n; return c; };
const azar = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);

ok('once reacciones, las nueve de siempre primero y en su orden', P.REACCIONES.map((r) => r.id).join() === 'agua,metano,amoniaco,hcl,nacl,carbono,peroxido,propano,fotosintesis,hierro,butano');
for (const r of P.REACCIONES) {
  const S = P.solucion(r), uno = P.enUno(r);
  ok(`${r.id}: sus coeficientes balancean`, P.balanceada(r, S)); ok(`${r.id}: y son los más chicos`, P.veces(S) === 1);
  ok(`${r.id}: caben en el tope`, [...S.r, ...S.p].every((x) => x <= P.topeDe(r))); ok(`${r.id}: un estado por sustancia`, r.estados.r.length === r.r.length && r.estados.p.length === r.p.length);
  ok(`${r.id}: tiene una parecida`, P.reaccionDe(P.PARECIDA[r.id]) && P.PARECIDA[r.id] !== r.id);
  // tres pistas desde cualquier estado, y ninguna termina la ecuación
  const casos = [uno, ...Array.from({ length: 200 }, () => ({ r: r.r.map(() => 1 + Math.floor(azar() * P.topeDe(r))), p: r.p.map(() => 1 + Math.floor(azar() * P.topeDe(r))) }))];
  for (const c of casos) {
    const L = P.pistas(r, c), ya = P.balanceada(r, c);
    ok(`${r.id} ${JSON.stringify(c)}: tres pistas con texto`, L.length === 3 && L.every((x) => x.t && x.t.length <= 190 && !/undefined|NaN/.test(x.t)), L.map((x) => x.t).join(' | '));
    ok(`${r.id}: las dos primeras no ponen números`, !L[0].pone && !L[1].pone);
    if (ya) { ok(`${r.id}: balanceada no pone nada`, !L[2].pone); continue; }
    ok(`${r.id} ${JSON.stringify(c)}: la tercera no la termina`, !L[2].pone || !P.balanceada(r, poner(c, L[2].pone)));
    if (L[2].pone) ok(`${r.id}: y el número que pone es correcto`, L[2].pone.n === S[L[2].pone.lado][L[2].pone.i] && c[L[2].pone.lado][L[2].pone.i] !== L[2].pone.n);
    // siguiendo solo las pistas se llega
    let q = c; for (let v = 0; v < 8 && !P.balanceada(r, q); v++) { const x = P.pistas(r, q)[2]; if (x.pone) q = poner(q, x.pone); else { const i = ['r', 'p'].flatMap((l) => r[l].map((_, j) => ({ lado: l, i: j, n: S[l][j] }))).find((y) => q[y.lado][y.i] !== y.n); q = poner(q, i); } }
    ok(`${r.id}: con las pistas se llega a un balance`, P.balanceada(r, q));
    // reaccionar sin balancear no pierde ni inventa átomos
    const R = P.reaccionar(r, c), antes = P.contar(r.r, c.r), sale = P.contar(r.p, R.sale), queda = P.contar(r.r, R.enteras), total = {};
    for (const x of [sale, queda, R.sueltos]) for (const [s, m] of Object.entries(x)) total[s] = (total[s] || 0) + m;
    ok(`${r.id} ${JSON.stringify(c)}: los mismos átomos`, suma(antes) === suma(total)); ok(`${r.id}: sin balancear nunca es exacta`, !R.exacta);
    ok(`${r.id}: no salen más de las escritas`, R.sale.every((x, i) => x >= 0 && x <= c.p[i])); ok(`${r.id}: se cuenta en palabras`, /Sin usar|Faltaron|No alcanzó/.test(P.frase(r, R)) && !/undefined/.test(P.frase(r, R)));
  }
  ok(`${r.id}: balanceada reacciona completa`, P.reaccionar(r, S).exacta);
}
// casos con nombre
const agua = P.reaccionDe('agua'), uno = P.enUno(agua), R = P.reaccionar(agua, uno);
{ const b = P.reaccionDe('butano'), R = P.reaccionar(b, P.enUno(b)); ok('varios átomos sueltos se nombran juntos', P.sinUsar(b, R) === '3 C y 10 H sueltos', P.sinUsar(b, R)); }
ok('1 H₂ + 1 O₂ → 1 H₂O: sobra un oxígeno suelto', R.sale.join() === '1' && R.sueltos.O === 1, JSON.stringify(R)); ok('y lo dice', P.frase(agua, R) === 'Alcanzó para 1 H₂O. Sin usar: 1 O suelto.', P.frase(agua, R));
ok('2 H₂ + 2 O₂ → 2 H₂O: queda un O₂ entero', P.sinUsar(agua, P.reaccionar(agua, { r: [2, 2], p: [2] })) === '1 O₂');
ok('2 H₂ + 1 O₂ → 3 H₂O: falta para una', P.frase(agua, P.reaccionar(agua, { r: [2, 1], p: [3] })) === 'Alcanzó para 2 H₂O. Faltaron átomos para 1 H₂O.');
ok('pista 1 del agua', P.pistas(agua, uno)[0].t === 'Cuente el oxígeno: hay 2 a la izquierda y 1 a la derecha.');
ok('pista 2 del propano: el carbono o el hidrógeno, no el oxígeno', /^Empiece por el (carbono|hidrógeno)/.test(P.pistas(P.reaccionDe('propano'), P.enUno(P.reaccionDe('propano')))[1].t));
ok('un solo número pendiente: se pregunta, no se pone', !P.pistas(P.reaccionDe('hcl'), P.enUno(P.reaccionDe('hcl')))[2].pone);
ok('4, 2 y 4 está balanceada al doble', P.balanceada(agua, { r: [4, 2], p: [4] }) && P.veces({ r: [4, 2], p: [4] }) === 2);
ok('lo que falta, en palabras', P.falta({ r: 2, p: 1 }) === 'falta 1 a la derecha' && P.falta({ r: 2, p: 6 }) === 'faltan 4 a la izquierda' && P.falta({ r: 2, p: 2 }) === '');
// subíndices: siempre a otra sustancia que existe en la biblioteca
for (const [k, [a]] of Object.entries(P.OTRAS)) ok(`${k} → ${a}: existe y es otra`, MOLECULAS.some((m) => m.k === a) && suma(P.atomosEn(k)) !== suma(P.atomosEn(a)) && Object.keys(P.atomosEn(k)).sort().join() === Object.keys(P.atomosEn(a)).sort().join());
ok('H₂O pasa a H₂O₂', P.cambiarSubindice('h2o').k === 'h2o2' && /agua oxigenada/.test(P.cambiarSubindice('h2o').dice)); ok('H₂ no tiene otra que se sostenga', !P.cambiarSubindice('h2').existe);
console.log(mal ? `${mal} de ${n} fallas` : `Todo bien: ${n} comprobaciones`); process.exit(mal ? 1 : 0);
