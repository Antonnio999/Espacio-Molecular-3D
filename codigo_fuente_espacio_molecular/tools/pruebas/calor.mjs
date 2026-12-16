// Prueba los cálculos del equilibrio térmico:  node --no-warnings tools/pruebas/calor.mjs
import { equilibrio, tau, duracion, estado, calorTotal } from '../../src/modos/escenas/calor_calc.js';

let malas = 0;
function ver(que, obtenido, esperado, margen = 1e-9) {
  const ok = Math.abs(obtenido - esperado) <= margen;
  if (!ok) malas++;
  console.log(`${ok ? 'ok ' : 'MAL'} ${que}: ${obtenido}${ok ? '' : ` (se esperaba ${esperado})`}`);
}
const d1 = (x) => Math.round(x * 10) / 10;

// los 4 casos de referencia de la auditoría: [masa A, T A, masa B, T B, temperatura final, calor total en kJ (1 decimal)]
const CASOS = [
  [100, 80, 100, 20, 50, 12.5],
  [300, 80, 300, 20, 50, 37.6],
  [300, 80, 100, 5, 61.25, 23.5],
  [100, 80, 300, 20, 35, 18.8],
];
for (const [mA, TA, mB, TB, Tf, Q] of CASOS) {
  const que = `${mA} g a ${TA} °C + ${mB} g a ${TB} °C`;
  ver(`${que}: temperatura final`, equilibrio(mA, TA, mB, TB), Tf);
  ver(`${que}: calor total (kJ)`, d1(calorTotal(mA, TA, mB, TB)), Q);
  const lejos = estado(100 * tau(mA, mB), mA, TA, mB, TB); // mucho rato después: ya en equilibrio
  ver(`${que}: A y B terminan iguales`, lejos.A - lejos.B, 0, 1e-9);
  ver(`${que}: calor que pasó al final (kJ)`, d1(lejos.Q), Q);
}

ver('τ con 100 g + 100 g (minutos)', tau(100, 100), 2);
ver('τ con 300 g + 300 g', tau(300, 300), 6);
ver('τ con 300 g + 100 g', tau(300, 100), 3);
const ini = estado(0, 300, 80, 100, 5);
ver('al partir, A', ini.A, 80);
ver('al partir, B', ini.B, 5);
ver('al partir, calor', ini.Q, 0);

// las 16 combinaciones de la pantalla: al terminar la animación quedan a menos de 0,6 °C, la energía se conserva
// y lo que pierde A es lo que dice el contador
let peor = 0, energia = 0;
for (const mA of [100, 300]) for (const mB of [100, 300]) for (const TA of [80, 60]) for (const TB of [20, 5]) {
  for (const t of [0, 0.3, 1, 2.5, 5].map((k) => k * tau(mA, mB))) {
    const s = estado(t, mA, TA, mB, TB);
    energia = Math.max(energia, Math.abs(mA * s.A + mB * s.B - mA * TA - mB * TB), Math.abs(s.Q - mA * 4.18 * (TA - s.A) / 1000));
  }
  const fin = estado(duracion(mA, mB), mA, TA, mB, TB);
  peor = Math.max(peor, fin.A - fin.B);
}
ver('16 combinaciones: la mayor diferencia al terminar es menor que 0,6 °C', peor < 0.6 ? 1 : 0, 1);
console.log(`    (la mayor es ${peor.toFixed(3)} °C)`);
ver('16 combinaciones: la energía se conserva en todo momento', energia, 0, 1e-9);

console.log(malas ? `\n${malas} prueba(s) MAL` : '\nTodo bien');
process.exit(malas ? 1 : 0);
