// Acercarse a los modelos (src/acercar_calc.js): hasta dónde se llega, cuándo se corre la mira y cuánto detalle gana lo que se ve grande.
import { minimoDe, nuevaMira, densidad, ladosDe, nivelLados, achicaSimbolo, frenteSimbolo, avanceHasta, cercaDe, TOPE_APUNTADO, TOPE_VECINO } from '../../src/acercar_calc.js';
import { factor } from '../../src/letreros_calc.js';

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

/* ---------- 1.6.0: el símbolo no parpadea ni se vuelve loco de muy cerca ---------- */
for (const va of [0.6, 1.06, 1.16]) for (const r of [0.13, 0.24, 0.42, 1.2, 3]) for (const recto of [1, 0.9, 0.7]) {
  let antes = null;
  for (let u = 12; u > 1.13; u -= 0.01) {
    const { avance, k, aumento } = frenteSimbolo(u * r, r, va, recto);
    ok(avance >= Math.min(va * r, u * r * 0.98) - 1e-9 && avance < u * r, `queda entre la esfera y la cámara (a ${u.toFixed(2)} radios de ${r})`);
    ok(k > 0 && k <= 1 && Number.isFinite(aumento), 'nunca crece más que su esfera');
    const porte = aumento / u * Math.sqrt(u * u - 1); // respecto de su esfera
    if (antes !== null && u > 1.3) ok(Math.abs(Math.log(porte / antes)) < 0.06, `cambia de a poco (${u.toFixed(2)} radios, ${r}, ${recto}: ${antes.toFixed(3)} → ${porte.toFixed(3)})`);
    antes = porte;
  }
}
// la causa: medir el mismo símbolo desde su centro y desde su cara daba dos tamaños, y se alternaban. Sin tope, el tamaño no depende de eso
{
  const ppu = 1000, alto = 0.5, r = 0.42, d = 1.49, centro = alto * ppu / d, cara = alto * ppu / (d - 1.06 * r);
  ok(Math.abs(factor(centro, 20, 64, 1.9) / factor(cara, 20, 64, 1.9) - 1) > 0.3, 'con el tope de 64 px, un símbolo medido en dos lugares salta (así era)');
  ok(factor(centro, 20, Infinity, 1.9) === 1 && factor(cara, 20, Infinity, 1.9) === 1, 'pegado a su esfera ya no lleva tope: de cerca siempre mide lo mismo');
}
/* ---------- hasta dónde se llega a un átomo ---------- */
{
  const u = { x: 0, y: 0, z: -1 };
  ok(Math.abs(avanceHasta({ x: 0, y: 0, z: -10 }, u, 0.5, 1.05) - 8.95) < 1e-9, 'de frente, se detiene a la distancia pedida de su centro');
  ok(avanceHasta({ x: 3, y: 0, z: -10 }, u, 0.5, 1.05) === Infinity, 'si pasa por el lado, no estorba');
  ok(avanceHasta({ x: 0, y: 0, z: 10 }, u, 0.5, 1.05) === Infinity, 'el que queda atrás no cuenta');
  ok(avanceHasta({ x: 0, y: 0, z: -0.8 }, u, 0.5, 1.05) === 0, 'si ya está más cerca, no avanza más');
  ok(avanceHasta({ x: 0, y: 0, z: -0.3 }, u, 0.5, 1.05) === Infinity, 'quien está adentro puede salir');
  // la rueda, hasta el tope, apuntando un poco al lado del centro
  for (const r of [0.13, 0.24, 0.42, 2]) for (const lado of [0, 0.5 * r]) { let z = 20 * r; for (let i = 0; i < 300; i++) z -= Math.min(z * 0.05, avanceHasta({ x: lado, y: 0, z: -z }, u, r, TOPE_APUNTADO * r)); ok(Math.abs(Math.hypot(lado, z) / r - TOPE_APUNTADO) < 0.02, `una esfera de ${r} se ve entera y de cerca: a ${(Math.hypot(lado, z) / r).toFixed(2)} radios`); }
  ok(TOPE_VECINO > 1.06 && TOPE_APUNTADO > TOPE_VECINO, 'el que se apunta se detiene antes que el vecino');
}
/* ---------- plano de adelante ---------- */
for (let d = 0.2; d < 130; d *= 1.07) { const c = cercaDe(d); ok(c >= 0.05 && c <= 0.5 && c < 0.26 * d, `a ${d.toFixed(1)} se dibuja desde ${c.toFixed(3)}`); }
ok(cercaDe(40) / cercaDe(1) > 9, 'de lejos separa diez veces mejor dos superficies casi juntas');

if (malos) { console.error(`${malos} de ${n} comprobaciones MAL`); process.exit(1); }
console.log(`${n} comprobaciones, 0 malas`);
