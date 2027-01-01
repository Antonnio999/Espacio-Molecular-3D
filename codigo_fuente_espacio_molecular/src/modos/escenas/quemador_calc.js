// Las cuentas del quemador de la cocina (1.7.0). Sin gráficos: la prueba tools/pruebas/quemador.mjs revisa que no se pierda ni aparezca ningún
// átomo entre 40 % y 130 % de aire. Un solo estado alimenta la escena, la lupa, la ecuación y los medidores: así no se contradicen.
//
// Es un modelo [diseño]: 100 % de aire son 2 O₂ por cada CH₄. El hidrógeno se quema primero (agua); con el oxígeno que queda, el carbono sale como
// CO₂, CO u hollín. Bajo 55 % también sobra gas sin quemar. En una llama real los productos salen más mezclados, y la pantalla lo dice.
// En todo el tramo con poco aire queda algo de CO: así nadie lee «0» cuando la cocina sigue siendo peligrosa.

export const AIRE_MIN = 40, AIRE_MAX = 130, PASO = 5;
export const ATAJOS = { mucho: 110, poco: 70, casi: 50 }; // los tres botones de siempre
const MUESTRA = [5, 6, 7, 8, 9, 10], TOPE = 30; // de cuántas moléculas de metano puede ser la muestra de la lupa, y cuántas caben en el vidrio

/** Reparto exacto. n CH₄ y o O₂ (enteros o no) → cuánto queda de cada cosa. C, H y O de los dos lados son siempre iguales */
export function repartir(n, o, entero = Number.isInteger(n) && Number.isInteger(o)) {
  let q = Math.min(n, 0.9 * o); // cuánto gas alcanza a quemarse
  // con moléculas enteras, lo más cerca posible de ese valor: sin que sobren a la vez gas y oxígeno, y dejando siempre oxígeno para algo de CO
  if (entero) q = Math.max(Math.min(Math.round(q - 1e-9), n, o - 1), Math.min(n, Math.ceil((2 * o) / 3 - 1e-9), o));
  const r = 2 * o - 2 * q; // átomos de O que quedan para el carbono, después del agua
  const co2 = Math.max(0, Math.min(q, r - q)), co = Math.max(0, Math.min(r, 2 * q - r)), C = Math.max(0, q - co2 - co);
  const lim = (x) => (Math.abs(x) < 1e-9 ? 0 : x);
  return { co2: lim(co2), co: lim(co), C: lim(C), h2o: 2 * q, o2: lim((r - 2 * co2 - co) / 2), ch4: lim(n - q) };
}

// Energía que entrega cada camino, por mol de CH₄ quemado (agua como vapor). Sale de las entalpías de formación del NIST Chemistry WebBook,
// SRD 69 (consultado el 31-12-2026), en kJ/mol: CH₄ −74,87 y CO₂ −393,51; CO −110,53; H₂O gas −241,83
const F = { ch4: -74.87, co2: -393.51, co: -110.53, h2o: -241.83 };
export const ENERGIA = { co2: -(F.co2 + 2 * F.h2o - F.ch4), co: -(F.co + 2 * F.h2o - F.ch4), C: -(2 * F.h2o - F.ch4) };

/** La muestra de la lupa: el grupo más chico de moléculas enteras que dice lo mismo que los medidores (80 CO y 20 de hollín de cada 100 son
 *  4 y 1 de cada 5). Con poco aire siempre falta al menos un O₂: nunca sale sin CO → { n, o, P } */
export function muestra(a, uno = repartir(1, a / 50, false)) {
  let mejor = null;
  for (const n of MUESTRA) {
    const o = a < 100 ? Math.min(2 * n - 1, Math.round((n * a) / 50 - 1e-9)) : Math.round((n * a) / 50 + 1e-9), P = repartir(n, o, true);
    const sale = P.co2 + P.co + P.C + P.h2o + P.o2 + P.ch4, lejos = ['co2', 'co', 'C', 'ch4'].reduce((s, k) => s + Math.abs(P[k] / n - uno[k]), 0);
    if (Math.max(n + o, sale) <= TOPE && (!mejor || lejos < mejor.lejos - 1e-6)) mejor = { n, o, P, lejos };
  }
  return mejor;
}

const mcd = (a, b) => (b ? mcd(b, a % b) : a);
const FORMULA = { ch4: 'CH₄', o2: 'O₂', co2: 'CO₂', co: 'CO', C: 'C', h2o: 'H₂O' };
export const NOMBRE = { ch4: 'metano', o2: 'oxígeno', co2: 'dióxido de carbono', co: 'monóxido de carbono', C: 'hollín (carbono)', h2o: 'agua' };
const lado = (l) => l.filter(([, n]) => n > 0).map(([k, n]) => `${n > 1 ? `${n} ` : ''}${FORMULA[k]}`).join(' + ');
export const contar = (l) => lado(l);

const suave = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export const limitar = (a) => Math.min(AIRE_MAX, Math.max(AIRE_MIN, Number.isFinite(a) ? a : 100));

/** Todo lo que se sabe de la cocina con ese aire (en %): { aire, macro, particulas, simbolos, medidas, error } */
export function estado(aire) {
  const a = limitar(aire), uno = repartir(1, a / 50, false), falta = Math.max(0, 100 - a) / 60; // 0 con aire de sobra, 1 con el mínimo
  const { n: ch4, o: o2, P } = muestra(a, uno), antes = [['ch4', ch4], ['o2', o2]], despues = [['co2', P.co2], ['co', P.co], ['C', P.C], ['h2o', P.h2o], ['o2', P.o2], ['ch4', P.ch4]].filter(([, n]) => n > 0);
  // la ecuación no lleva lo que sale igual que entró
  const r = [['ch4', ch4 - P.ch4], ['o2', o2 - P.o2]], p = [['co2', P.co2], ['co', P.co], ['C', P.C], ['h2o', P.h2o]].filter(([, n]) => n > 0), k = [...r, ...p].map(([, n]) => n).reduce(mcd);
  const sobra = [['o2', P.o2], ['ch4', P.ch4]].filter(([, n]) => n > 0);
  const energia = uno.co2 * ENERGIA.co2 + uno.co * ENERGIA.co + uno.C * ENERGIA.C, completa = a >= 100;
  return {
    aire: a,
    // lo que se ve: mezcla 0 azul → 1 naranja; alto y puntas cambian la forma de la llama, no solo su color
    macro: { mezcla: completa ? 0 : 0.25 + 0.75 * suave(100 - a, 0, 45), alto: completa ? 1 : 1.12 + 0.62 * falta, puntas: completa ? 0 : 0.25 + 0.75 * falta, hollin: uno.C, humo: suave(uno.C, 0.1, 0.8), vapor: energia / ENERGIA.co2, sobraAire: Math.max(0, a - 100) / 30 },
    particulas: { antes, despues },
    simbolos: { ecuacion: `${lado(r.map(([q, n]) => [q, n / k]))} → ${lado(p.map(([q, n]) => [q, n / k]))}`, sobra: sobra.length ? `${sobra[0][1] > 1 ? 'Sobran' : 'Sobra'} ${lado(sobra)} sin reaccionar` : '' },
    // co y hollin: de cada 100 moléculas de metano que entran · tiempo: veces lo que demora con la llama azul
    medidas: { co: Math.round(100 * uno.co), hollin: Math.round(100 * uno.C), gas: Math.round(100 * uno.ch4), tiempo: Math.round((10 * ENERGIA.co2) / energia) / 10 },
    completa,
    error: completa ? null : uno.C > 0.5 ? 'muy-poco-aire' : 'poco-aire',
  };
}

export const atajoDe = (aire) => Object.keys(ATAJOS).find((k) => ATAJOS[k] === aire) || null;
/** Una frase para la persona, según el estado */
export function frase(e) {
  if (e.completa) return e.medidas.co === 0 && e.simbolos.sobra ? 'Llama azul: hay oxígeno de sobra. Se forman CO₂ y agua, y lo que sobra sale igual que entró.' : 'Llama azul: el oxígeno alcanza justo. Se forman CO₂ y agua.';
  if (e.error === 'poco-aire') return 'Llama amarilla: falta oxígeno. Se forma monóxido de carbono (CO), que es venenoso' + (e.medidas.hollin ? ', y algo de hollín.' : '.');
  return `Llama naranja que humea: casi no hay oxígeno. Queda carbono sin quemar (hollín)${e.medidas.gas ? ' y gas sin quemar' : ''}, y también CO.`;
}
