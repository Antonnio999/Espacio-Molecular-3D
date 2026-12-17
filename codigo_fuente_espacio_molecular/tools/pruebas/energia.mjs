// OA 9: voltaje de las pilas, potencia del panel, voltaje del generador y la matriz eléctrica de Chile.
//   node --no-warnings tools/pruebas/energia.mjs
import * as E from '../../src/modos/escenas/energia_calc.js';

let mal = 0;
const comprobar = (ok, nombre, detalle = '') => { if (!ok) mal++; console.log(`${ok ? 'bien' : 'MAL '} ${nombre}${ok ? '' : ` → ${detalle}`}`); };
const cerca = (v, ref, tol) => Math.abs(v - ref) <= tol;

/* pilas */
comprobar(cerca(E.V_ZN_CU, 0.34 - -0.76, 1e-9), 'pila Zn/Cu: 1,10 V');
const [d, l, l4] = E.PILAS;
comprobar(!E.enciende(d.voltaje) && !E.enciende(l.voltaje) && E.enciende(l4.voltaje), 'el LED rojo solo enciende con los 4 limones en serie');
comprobar(cerca(l4.voltaje, 3.6, 1e-9), '4 limones en serie suman 3,6 V');
const m = E.masas(1);
comprobar(cerca(m.zn, 0.6538, 1e-4) && cerca(m.cu, 0.6355, 1e-4), 'por 0,01 mol: −0,65 g de Zn y +0,64 g de Cu');

/* panel */
comprobar(E.potencia(6) === 0 && E.potencia(20) === 0 && E.potencia(3) === 0, 'de noche no produce');
comprobar(cerca(E.potencia(13), 400, 1e-9), 'al mediodía solar, 400 W');
comprobar(cerca(E.potencia(13, true), 100, 1e-9), 'nublado, la cuarta parte');
comprobar(cerca(E.potencia(9), E.potencia(17), 1e-9), 'mañana y tarde son simétricas');
comprobar(cerca(E.energiaDia(false), 400 * 14 * 2 / Math.PI / 1000, 0.01), `energía de un día despejado: ${E.energiaDia(false).toFixed(2)} kWh`);
comprobar(cerca(E.energiaDia(true), E.energiaDia(false) / 4, 0.01), 'nublado, la cuarta parte de la energía');
comprobar(E.energiaHasta(6) === 0 && cerca(E.energiaHasta(13), E.energiaDia() / 2, 1e-9), 'a las 13:00 va la mitad de la energía del día');
comprobar(E.txHora(6) === '6:00' && E.txHora(13.5) === '13:30' && E.txHora(19.999) === '20:00', 'horas escritas', E.txHora(19.999));

/* generador */
comprobar([0, 0.1, 0.7].every((t) => E.voltaje(0, t) === 0), 'sin giro no hay voltaje');
const pico = (f) => Math.max(...Array.from({ length: 2000 }, (_, i) => E.voltaje(f, i / 1000)));
comprobar(cerca(pico(3), 100, 0.1) && cerca(pico(1.5), 50, 0.1), 'el máximo crece con la rapidez del giro', `${pico(1.5)} ${pico(3)}`);
comprobar(Math.min(...Array.from({ length: 1000 }, (_, i) => E.voltaje(1, i / 1000))) < -30, 'la corriente es alterna (cambia de signo)');
comprobar(E.CENTRALES.length === 5 && E.CENTRALES.every((c) => c.mueve && c.co2 && c.ojo), '5 centrales con su explicación');

/* matriz */
const total = E.MATRIZ.reduce((s, x) => s + x.pct, 0);
comprobar(cerca(total, 100, 0.2), `la matriz suma ${total.toFixed(1)} %`);
comprobar(E.MATRIZ.every((x, i) => !i || x.pct <= E.MATRIZ[i - 1].pct), 'ordenada de mayor a menor');
comprobar(cerca(E.sumaDe(true), 63.4, 0.05), `renovables: ${E.sumaDe(true).toFixed(1)} % (cerca de dos de cada tres)`);
comprobar(cerca(E.sumaDe(false), 34.4, 0.05), `fósiles (térmica convencional): ${E.sumaDe(false).toFixed(1)} %`);
const de = (id) => E.MATRIZ.find((x) => x.id === id).pct;
comprobar(cerca(de('solar') + de('eolica'), 37.4, 0.05) && de('hidro') === 23.9 && de('carbon') === 17.3 && de('gas') === 15.3, 'cifras 2025 de ACERA / Coordinador Eléctrico Nacional');
comprobar(E.ANIO_MATRIZ === 2025 && E.txPct(23.4) === '23,4 %', 'año y formato');

console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
