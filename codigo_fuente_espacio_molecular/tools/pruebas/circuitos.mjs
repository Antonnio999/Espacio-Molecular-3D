// Prueba los cálculos de circuitos y de la boleta:  node --no-warnings tools/pruebas/circuitos.mjs
import { resolver, corriente, kwhMes, costo, LIMITE_AUTOMATICO } from '../../src/modos/escenas/circuito_calc.js';

let malas = 0;
const casi = (a, b) => a === b || Math.abs(a - b) < 1e-9;
function ver(que, obtenido, esperado) {
  const ok = casi(obtenido, esperado);
  if (!ok) malas++;
  console.log(`${ok ? 'ok ' : 'MAL'} ${que}: ${obtenido}${ok ? '' : ` (se esperaba ${esperado})`}`);
}
const base = { V: 6, cerrado: true, R: 12 };

let c = resolver({ ...base, tipo: 'serie', puestas: [true, true] });
ver('serie 2: resistencia total', c.Req, 24);
ver('serie 2: corriente', c.I, 0.25);
ver('serie 2: voltaje en cada una', c.amp[0].V, 3);
ver('serie 2: potencia en cada una', c.amp[1].P, 0.75);
c = resolver({ ...base, tipo: 'serie', puestas: [true, false, true] });
ver('serie con una suelta: corriente', c.I, 0);
ver('serie con una suelta: voltaje en el hueco', c.amp[1].V, 6);
ver('serie con una suelta: las otras no brillan', c.amp[0].P, 0);
c = resolver({ ...base, tipo: 'paralelo', puestas: [true, true] });
ver('paralelo 2: resistencia total', c.Req, 6);
ver('paralelo 2: corriente total', c.I, 1);
ver('paralelo 2: voltaje en cada una', c.amp[0].V, 6);
ver('paralelo 2: potencia total', c.P, 6);
c = resolver({ ...base, tipo: 'paralelo', puestas: [true, false] });
ver('paralelo con una suelta: la otra sigue', c.amp[0].P, 3);
ver('paralelo con una suelta: corriente total', c.I, 0.5);
c = resolver({ ...base, tipo: 'paralelo', cerrado: false, puestas: [true, true] });
ver('interruptor abierto: corriente', c.I, 0);
ver('interruptor abierto: resistencia total', c.Req, 6);
c = resolver({ ...base, tipo: 'serie', puestas: [] });
ver('sin ampolletas: corriente', c.I, 0);

ver('hervidor de 2000 W a 220 V (A, 2 decimales)', Math.round(corriente(2000) * 100) / 100, 9.09);
ver('hervidor + estufa supera el automático', corriente(3500) > LIMITE_AUTOMATICO ? 1 : 0, 0);
ver('hervidor + estufa + lavadora supera el automático', corriente(4000) > LIMITE_AUTOMATICO ? 1 : 0, 1);
ver('LED 9 W, 5 h al día (kWh al mes)', kwhMes(9, 5), 1.35);
ver('incandescente 60 W, 5 h al día (kWh al mes)', kwhMes(60, 5), 9);
ver('9 kWh a $200', costo(9, 200), 1800);

console.log(malas ? `\n${malas} prueba(s) MAL` : '\nTodo bien');
process.exit(malas ? 1 : 0);
