// Las cuentas de D1 «Balanza de 1 mol, lado a lado» (1.7.0, OA 20): masa, volumen, cantidad y partículas de lo que hay en cada plato, hacia dónde se
// inclina la balanza y cuántas bolitas muestra la lupa. Sin página ni gráficos: se prueba con tools/pruebas/mol_balanza.mjs.
import { masaMolar, desglose, txFormula, cifra, particulasDeMol } from './estequio_calc.js';
import { MUESTRAS } from './estequio_datos.js';

export const POR_CM = 0.34;      // una sola escala para todas las muestras: el tamaño que se ve es el dato
export const CUBO = 125;         // 5 × 5 × 5: las bolitas del plato que tiene más partículas
export const MAX_MOL = 2, GIRO = 0.23; // tope de la perilla; inclinación máxima, en radianes
export const PARTES = { mol: ['Fe', 'C12H22O11'], molar: ['H2O', 'NaCl'] }; // con qué pareja abre en cada sección
export const muestra = (f) => MUESTRAS.find((m) => m.f === f);
export const gramosDe = (f, n) => n * masaMolar(f);
/** Lado del cubo en la escena para g gramos de una sustancia */
export const ladoDe = (f, g) => Math.cbrt(g / muestra(f).d) * POR_CM;

/** Lo que hay en los dos platos. f: [fórmula, fórmula] · g: [gramos, gramos] → lados, hacia dónde baja (0, 1 o null), giro (+ si baja el derecho) y el error que se ve */
export function pesar({ f, g }) {
  const lados = f.map((x, i) => { const m = muestra(x), n = g[i] / masaMolar(x); return { f: x, m, n, g: g[i], M: masaMolar(x), cm3: g[i] / m.d, lado: ladoDe(x, g[i]), N: particulasDeMol(n) }; });
  const mas = Math.max(lados[0].n, lados[1].n), dif = g[1] - g[0], igualMasa = Math.abs(dif) < 0.05, igualNumero = Math.abs(lados[0].n - lados[1].n) <= 0.004 * mas;
  for (const q of lados) q.bolas = Math.max(1, Math.round((CUBO * q.n) / mas));
  return {
    lados, igualMasa, igualNumero, baja: igualMasa ? null : dif < 0 ? 0 : 1, giro: igualMasa ? 0 : GIRO * Math.tanh((6 * dif) / (g[0] + g[1])),
    grande: lados[0].cm3 > lados[1].cm3 ? 0 : 1, error: igualMasa && !igualNumero ? 'igual-masa' : null,
  };
}
/** Los gramos de «Igual masa»: hasta 1 mol de la que pesa más, sin pasar de 2 mol de la otra */
export const masaComun = (f) => { const M = f.map(masaMolar); return Math.min(MAX_MOL * Math.min(...M), Math.max(...M)); };
/** Qué error explica la nota. predijo: '0', '1' (el plato que bajaría), 'no' (ninguno) o null si no predijo */
export const errorDe = (e, predijo = null) => e.error || (predijo === null || e.baja === null || predijo === String(e.baja) ? null : predijo === 'no' ? 'pesa-igual' : +predijo === e.grande ? 'mas-grande' : null);
/** La balanza al soltar las muestras: se pasa un poco, vuelve y queda. q de 0 a 1 */
export const vaiven = (q) => (q >= 1 ? 1 : 1 - Math.exp(-5 * q) * Math.cos(11 * q));
/** La suma de masas atómicas, una línea por elemento: ['12 C × 12,011', '22 H × 1,008', …] */
export const sumaDe = (f) => desglose(f).map((d) => `${d.n} ${d.s} × ${cifra(d.m, 3)}`);
/** «1», «0,5» o «0,16» mol: con los decimales que hacen falta */
export const molTexto = (n) => { const r = Math.round(n * 100) / 100; return n < 0.1 ? cifra(n, 3) : String(r).replace('.', ','); };
/** Lo mismo con la fórmula, para la línea de la ecuación */
export const cuentaDe = (q) => `${txFormula(q.f)}: ${molTexto(q.n)} mol × ${cifra(q.M)} g/mol = ${cifra(q.g, 1)} g`;
