// Acercarse a los modelos (src/acercar_calc.js): hasta dónde se llega, cuándo se corre la mira y cuánto detalle gana lo que se ve grande.
import { minimoDe, nuevaMira, densidad, ladosDe, nivelLados, achicaSimbolo } from '../../src/acercar_calc.js';

let n = 0, malos = 0;
const ok = (v, t) => { n++; if (!v) { malos++; console.error('MAL', t); } };

/* ---------- distancia mínima según la escena ---------- */
for (const lejos of [2, 7.3, 8.3, 17.7, 29.3, 40.3, 90]) {
  const m = minimoDe(lejos);
  ok(m >= 0.25 && m <= 1 && m < 1.2, `mínimo de una escena de ${lejos}: ${m}`);
}
ok(minimoDe(7) < minimoDe(17) && minimoDe(17) < minimoDe(40), 'la escena más grande se detiene un poco antes');

/* ---------- acercarse con la rueda: se llega a la superficie y no se atraviesa ---------- */
// mira: a qué distancia parte el centro del modelo; sup: a qué distancia está lo que se apunta
for (const [lejos, mira, sup] of [[8.3, 8.3, 7.8], [17.7, 17.7, 14], [40.3, 40.3, 52], [29.3, 29.3, 25], [7.3, 7.3, 9], [40, 40, 12], [20, 20, 30]]) {
  const min = minimoDe(lejos); let radio = mira, d = sup, corrida = false;
  for (let i = 0; i < 140; i++) {
    const r = nuevaMira(radio, d, lejos);
    if (r !== null) { ok(r === d, 'la mira queda en la superficie'); radio = Math.max(r, min); corrida = true; }
    const nuevo = Math.max(min, radio * 0.95), paso = radio - nuevo;
    radio = nuevo; d -= paso;
    ok(d > 0, `no atraviesa la superficie (escena ${lejos}, apunta a ${sup}, vuelta ${i}: ${d.toFixed(2)})`);
  }
  ok(d < Math.max(1.05, 0.06 * lejos) || (!corrida && d < 0.7 * mira), `llega cerca de la superficie (escena ${lejos}, apunta a ${sup}: queda a ${d.toFixed(2)})`);
}
ok(nuevaMira(10, null, 10) === null && nuevaMira(10, 0, 10) === null, 'apuntando al vacío no se mueve la mira');
ok(nuevaMira(2, 17, 10) === null, 'el telón del fondo no cuenta');
ok(nuevaMira(10, 9, 10) === null && nuevaMira(10, 11, 10) === null, 'cerca del centro del modelo la mira no se toca');

/* ---------- textos: más densos de cerca, sin ir y venir ---------- */
ok(densidad(60, 72) === 1 && densidad(100, 72) === 2 && densidad(200, 72) === 4 && densidad(400, 72) === 8, 'niveles de densidad');
ok(densidad(400, 72, 1, 4) === 4, 'respeta el tope del equipo');
ok(densidad(75, 72, 2) === 2 && densidad(60, 72, 2) === 1, 'baja solo con holgura');
for (let px = 10; px < 900; px += 7) for (const a of [1, 2, 4, 8]) {
  const d = densidad(px, 72, a);
  ok(densidad(px, 72, d) === d, `densidad estable a ${px} px desde ${a}`);
  ok(d === 8 || px / (72 * d) <= 1.13, `la letra de ${px} px no se estira más de un 13 %`);
}

/* ---------- curvas ---------- */
for (const r of [5, 20, 60, 200, 600]) { const l = Math.ceil(ladosDe(r)); ok(r * (1 - Math.cos(Math.PI / l)) <= 0.41, `con ${l} lados, un radio de ${r} px se ve redondo`); }
for (const propios of [8, 12, 18, 26]) for (let nec = 3; nec < 200; nec += 1.7) {
  const a = nivelLados(nec, propios);
  ok(a >= propios && a <= 112, `lados entre los propios y el tope (${propios}, ${nec})`);
  ok(a >= Math.min(nec / 1.15, 112), `alcanza para ${nec.toFixed(1)} lados (${a})`);
  ok(nivelLados(nec, propios, a === propios ? 0 : a) === a, `nivel estable en ${nec.toFixed(1)} lados`);
  ok(nivelLados(nec, propios, 0, 30) <= Math.max(propios, 24), 'no pasa de lo que se puede pagar');
}

/* ---------- símbolo pegado a su esfera: conserva su proporción ---------- */
ok(achicaSimbolo(20, 1, 1.15) === 1, 'de lejos no cambia');
for (const va of [1.05, 1.15, 1.3]) {
  let antes = 1;
  for (let u = 8; u > 1.02; u -= 0.02) { const k = achicaSimbolo(u, 1, va); ok(k <= antes + 1e-9 && k >= 0.1, `se achica de a poco (${u.toFixed(2)})`); antes = k; }
  // tamaño aparente del símbolo dividido por el de la esfera: nunca mayor que de lejos
  const razon = (u) => achicaSimbolo(u, 1, va) / (u - va) * Math.sqrt(u * u - 1);
  for (const u of [6, 4, 2.5, 1.8]) ok(razon(u) <= razon(8) * 1.001, `a ${u} radios no se ve más grande que su esfera`);
}
if (malos) { console.error(`${malos} de ${n} comprobaciones MAL`); process.exit(1); }
console.log(`${n} comprobaciones, 0 malas`);
