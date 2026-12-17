// Cuentas de “Conservación de la masa” (OA 18): lo que marca la balanza según el recipiente, el gas que entra o sale,
// el empuje del aire sobre el globo, el asado y las mediciones de los grupos.
// No usa three.js ni la página: la prueba tools/pruebas/conservacion.mjs lo revisa solo.
import { masaAMasa, masaMolar, redondear } from './estequio_calc.js';
import { REACC, especie, atomosDe } from './reac_datos.js';

export const VOL_MOLAR_20C = 24.06; // L/mol (20 °C y 1 atm)
export const DENS_AIRE = 1.20;      // g/L
export const RES_BALANZA = 0.01;    // g: la balanza de la escena muestra dos decimales

export const SOPORTE = 34.12; // matraz con su vasito o cápsula, en gramos
export const GLOBO = 2.10;    // globo de goma, en gramos
export const MATRAZ_L = 0.25; // aire que cabe en el matraz tapado
export const FRAC_O2 = 0.21;  // parte del aire que es oxígeno

const conFormulas = (id) => {
  const lado = (l) => l.map(([k, n]) => [especie(k).f, n]);
  return { r: lado(REACC[id].r), p: lado(REACC[id].p) };
};
// gramos: reactivo que limita (o el metal). contenido: todo lo que se pone en el matraz. unidades: veces que la
// ecuación se dibuja con átomos (es un modelo: muestra la proporción, no la cantidad real)
export const REACCIONES = {
  bicarbonato: { id: 'bicarbonato', nombre: 'Vinagre + bicarbonato', ec: conFormulas('bicarbonato'), limita: 'NaHCO3', gramos: 1.5,
    contenido: 81.5, gas: { f: 'CO2', sentido: 'sale' }, unidades: 3, temp: -2 },
  herrumbre: { id: 'herrumbre', nombre: 'Virutilla de acero que arde', ec: conFormulas('herrumbre'), limita: 'Fe', gramos: 2,
    contenido: 2, gas: { f: 'O2', sentido: 'entra' }, unidades: 2, temp: 60 },
  precipitado: { id: 'precipitado', nombre: 'Dos disoluciones claras', ec: conFormulas('precipitado'), limita: 'CaCl2', gramos: 2.22,
    contenido: 104.34, gas: null, unidades: 3, temp: 0 },
};
export const RECIPIENTES = ['abierto', 'tapon', 'globo'];
// el globo no se usa con la virutilla: el gas entra, no sale
export const admite = (reaccion, recipiente) => !(reaccion === 'herrumbre' && recipiente === 'globo');

export const inicial = (reaccion, recipiente) => SOPORTE + REACCIONES[reaccion].contenido + (recipiente === 'globo' ? GLOBO : 0);

// qué parte del hierro alcanza a arder con el O₂ que queda dentro del matraz tapado
export function alcanceTapado() {
  const r = REACCIONES.herrumbre;
  const hayO2 = (MATRAZ_L * FRAC_O2) / VOL_MOLAR_20C;
  const haceFalta = masaAMasa(r.ec, 'Fe', r.gramos, 'O2') / masaMolar('O2');
  return Math.min(1, hayO2 / haceFalta);
}
// cuánto del reactivo llega a reaccionar (0 a 1); fraccion solo vale para la virutilla
export function avanceMaximo(reaccion, recipiente, fraccion = 1) {
  if (reaccion !== 'herrumbre') return 1;
  const f = Math.min(1, Math.max(0, fraccion));
  return recipiente === 'abierto' ? f : Math.min(f, alcanceTapado());
}

export function gasDe(reaccion, gramos) {
  const r = REACCIONES[reaccion];
  if (!r.gas) return null;
  const g = masaAMasa(r.ec, r.limita, gramos, r.gas.f);
  const mol = g / masaMolar(r.gas.f), litros = mol * VOL_MOLAR_20C;
  return { f: r.gas.f, sentido: r.gas.sentido, mol, g, litros, empuje: litros * DENS_AIRE };
}

// átomos del modelo dentro y fuera del sistema. k: avance de la reacción
export function atomosModelo(reaccion, recipiente, { k = 1, fraccion = 1 } = {}) {
  const r = REACCIONES[reaccion], R = REACC[reaccion], U = r.unidades;
  const max = avanceMaximo(reaccion, recipiente, fraccion);
  const unidades = max > 0 ? Math.max(1, Math.round(max * U)) : 0;
  const van = Math.round(Math.min(1, Math.max(0, k)) * unidades); // unidades que ya reaccionaron
  const total = {};
  const sumar = (a, l, n) => { const c = atomosDe(l); for (const s in c) a[s] = (a[s] || 0) + c[s] * n; return a; };
  // en la virutilla el hierro está todo; el O₂ solo el que se llega a usar
  if (reaccion === 'herrumbre') { sumar(total, [R.r[0]], U); sumar(total, [R.r[1]], unidades); }
  else sumar(total, R.r, U);
  const fuera = {};
  if (recipiente === 'abierto' && r.gas) {
    if (r.gas.sentido === 'sale') sumar(fuera, R.p.filter(([c]) => especie(c).f === r.gas.f), van);
    else sumar(fuera, R.r.filter(([c]) => especie(c).f === r.gas.f), unidades - van);
  }
  const dentro = {};
  for (const s in total) { dentro[s] = total[s] - (fuera[s] || 0); fuera[s] = fuera[s] || 0; }
  return { dentro, fuera, total, unidades, van };
}

// lo que pasa en la balanza. vacio: la balanza está dentro de una campana sin aire (no hay empuje)
export function lectura({ reaccion, recipiente, k = 1, fraccion = 1, vacio = false, decimales = 2 }) {
  const r = REACCIONES[reaccion];
  const avance = avanceMaximo(reaccion, recipiente, fraccion) * Math.min(1, Math.max(0, k));
  const gas = gasDe(reaccion, r.gramos * avance);
  const antes = inicial(reaccion, recipiente);
  const masaReal = antes + (recipiente === 'abierto' && gas ? (gas.sentido === 'sale' ? -gas.g : gas.g) : 0);
  const empuje = recipiente === 'globo' && gas && gas.sentido === 'sale' && !vacio ? gas.empuje : 0;
  return { inicial: antes, masaReal, empuje, gas, avance, lectura: redondear(masaReal - empuje, decimales), ...atomosModelo(reaccion, recipiente, { k, fraccion }) };
}

export function veredicto(antes, despues) {
  const dm = redondear(despues - antes, 3);
  const pct = antes ? (100 * dm) / antes : 0;
  const estado = dm === 0 ? 'conserva' : Math.abs(dm) <= RES_BALANZA + 1e-9 ? 'error' : dm < 0 ? 'perdida' : 'ganancia';
  return { dm, pct, estado };
}

/* ---------- ¿adónde fue la masa? El carbón del asado (C + O₂ → CO₂) ---------- */
export const EC_CARBON = { r: [['C', 1], ['O2', 1]], p: [['CO2', 1]] };
export const ASADO = { carbon: 120, ceniza: 2.5 }; // gramos de carbón y porcentaje que queda como ceniza
export function asado({ carbon, ceniza } = ASADO) {
  const queda = (carbon * ceniza) / 100, c = carbon - queda;
  const o2 = masaAMasa(EC_CARBON, 'C', c, 'O2'), co2 = masaAMasa(EC_CARBON, 'C', c, 'CO2');
  return { carbon, queda, c, o2, co2, antes: carbon + o2, despues: queda + co2 };
}

/* ---------- mediciones de 4 grupos (datos inventados) ---------- */
export const GRUPOS = [
  { id: 'A', montaje: 'Tapón rígido', recipiente: 'tapon', antes: 115.62, despues: 115.61, causa: 'balanza',
    fue: 'La diferencia es de 0,01 g: es lo mínimo que distingue esta balanza.' },
  { id: 'B', montaje: 'Matraz abierto', recipiente: 'abierto', antes: 115.62, despues: 114.83, causa: 'gas',
    fue: 'El CO₂ que se formó (0,79 g) salió por la boca del matraz.' },
  { id: 'C', montaje: 'Con globo', recipiente: 'globo', antes: 117.72, despues: 117.20, causa: 'empuje',
    fue: 'Nada salió: el globo inflado desplaza aire y el aire lo empuja hacia arriba.' },
  { id: 'D', montaje: 'Tapón mal puesto', recipiente: 'tapon', antes: 115.62, despues: 115.31, causa: 'fuga',
    fue: 'Se escapó parte del gas por el tapón: menos que en un matraz abierto.' },
];
export const CAUSAS = [
  ['fuga', 'Se fugó gas'], ['gas', 'El gas salió'], ['empuje', 'Empuje del aire'], ['balanza', 'Error de la balanza'], ['agua', 'Se evaporó agua'],
];
// diferencia sin signo y en porcentaje de la masa inicial
export function cuentasGrupo(g) {
  const dm = redondear(Math.abs(g.despues - g.antes), 2);
  return { dm, pct: (100 * dm) / g.antes };
}
export const MEJORAS = [
  { id: 'tapon', t: 'Tapón rígido bien puesto', montaje: { recipiente: 'tapon' }, dice: 'Nada sale ni entra: compare la masa antes y después.' },
  { id: 'globo', t: 'Pesar el globo inflado aparte', montaje: { recipiente: 'globo' }, dice: 'Así se mide cuánto empuja el aire y se puede sumar.' },
  { id: 'balanza', t: 'Balanza de 0,001 g', montaje: { recipiente: 'tapon', decimales: 3 }, dice: 'Con tres decimales se ve mejor la diferencia, pero no arregla una fuga.' },
  { id: 'enfriar', t: 'Enfriar antes de pesar', montaje: { recipiente: 'tapon', termometro: true }, dice: 'Con el matraz a la temperatura del laboratorio no hay corrientes de aire que muevan el plato.' },
];
