// Prueba los cálculos de circuitos y de la boleta:  node --no-warnings tools/pruebas/circuitos.mjs
import { resolver, corriente, kwhMes, costo, APARATOS, CIRCUITOS_CASA, GENERAL, FUGA_MAX, porCircuito, fuga, cortocircuito, saltan, gastoDelMes, fraseBoleta } from '../../src/modos/escenas/circuito_calc.js';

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

/* la casa: automáticos por circuito y diferencial */
const casa = (...ids) => porCircuito(APARATOS.map((x) => ({ ...x, on: ids.includes(x.id) })));
const dos = (x) => Math.round(x * 100) / 100, uno = (x) => Math.round(x * 10) / 10;
const cuales = (p) => saltan(p).join() || 'nada';
ver('límites: alumbrado, enchufes, cocina y general (A)', [CIRCUITOS_CASA.luz.I, CIRCUITOS_CASA.enchufes.I, CIRCUITOS_CASA.cocina.I, GENERAL].join(), '10,16,16,40');
ver('diferencial: corta sobre (A)', FUGA_MAX, 0.03);
let amp = casa('refri', 'hervidor', 'micro', 'led');
ver('refrigerador + hervidor + microondas: cocina (A)', uno(amp.cocina), 15.2);
ver('con 15,2 A no salta nada', cuales({ amp }), 'nada');
amp = casa('refri', 'hervidor', 'micro', 'lavadora', 'led', 'tv', 'estufa');
ver('al sumar la lavadora: cocina (A)', uno(amp.cocina), 17.5);
ver('con 17,5 A salta solo la cocina', cuales({ amp }), 'cocina');
ver('la luz sigue bajo su límite (A)', uno(amp.luz), 0);
ver('los enchufes con televisor y estufa (A)', uno(amp.enchufes), 7.3);
ver('toda la casa encendida no pasa el general', uno(amp.luz + amp.enchufes + amp.cocina) < GENERAL, true);
ver('fuga por una persona (A)', dos(fuga()), 0.11);
amp = casa('hervidor');
ver('solo el hervidor: van y vuelven (A)', dos(amp.cocina), 9.09);
ver('con la fuga van (A)', dos(amp.cocina + fuga()), 9.2);
ver('fuga de 0,11 A: baja el diferencial y no el automático', cuales({ amp: { ...amp, cocina: amp.cocina + fuga() }, fuga: fuga() }), 'dif');
ver('la misma fuga sin diferencial: no corta nada', cuales({ amp: { ...amp, cocina: amp.cocina + fuga() }, fuga: fuga(), diferencial: false }), 'nada');
ver('cortocircuito: cientos de ampere', cortocircuito() > 300, true);
ver('cortocircuito en enchufes: salta solo ese automático', cuales({ amp: { ...casa('led'), enchufes: cortocircuito() } }), 'enchufes');

/* boleta */
const mes = gastoDelMes(APARATOS);
ver('boleta: ordenada de mayor a menor gasto', mes.every((x, i) => !i || mes[i - 1].kwh >= x.kwh), true);
ver('boleta: el hervidor gasta (kWh)', mes.find((x) => x.id === 'hervidor').kwh, 30);
ver('boleta: el refrigerador gasta (kWh)', mes.find((x) => x.id === 'refri').kwh, 45);
ver('boleta: la frase', fraseBoleta(APARATOS), 'El hervidor tiene más potencia, pero el refrigerador gasta más: 45 kWh contra 30, porque pasa más horas encendido.');
ver('boleta sin horas', fraseBoleta(APARATOS.map((x) => ({ ...x, horas: 0 }))), 'Con cero horas de uso no se gasta energía.');
ver('LED 9 W, 5 h al día (kWh al mes)', kwhMes(9, 5), 1.35);
ver('incandescente 60 W, 5 h al día (kWh al mes)', kwhMes(60, 5), 9);
ver('9 kWh a $200', costo(9, 200), 1800);

console.log(malas ? `\n${malas} prueba(s) MAL` : '\nTodo bien');
process.exit(malas ? 1 : 0);
