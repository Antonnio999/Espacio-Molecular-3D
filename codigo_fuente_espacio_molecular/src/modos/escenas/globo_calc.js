// Las cuentas del bicarbonato con vinagre (1.7.0): el matraz sobre la balanza (B1, OA 18) y los cinco globos (D2, OA 20). Sin gráficos ni página:
// la prueba tools/pruebas/globo.mjs revisa que no se pierda ni un átomo, que la masa de todo sea siempre la misma y que las cantidades de la 1.6.0
// den la misma lectura (117,72 → 117,20 g con globo). Un solo estado alimenta la balanza, el globo, el manómetro, la lupa y la ecuación.
//
// Es un modelo [diseño]: todo el CO₂ sale del líquido (en la realidad una parte queda disuelta) y el corcho salta al llegar a 3 atm. Un corcho de
// verdad salta antes o después, según lo apretado que esté. La pantalla lo dice.
import { REACC, especie, atomosDe } from './reac_datos.js';
import { limitante, masaMolar, redondear, cifra } from './estequio_calc.js';
import { VOL_MOLAR_20C, DENS_AIRE, SOPORTE, GLOBO, MATRAZ_L, REACCIONES } from './conservacion_calc.js';

export const EC = REACCIONES.bicarbonato.ec, BICARBONATO = 'NaHCO3', ACIDO = 'CH3COOH', CO2 = 'CO2';
export const PARTE_ACIDO = 0.05;       // vinagre al 5 %: 5 g de ácido acético en cada 100 g
export const VOL_MOLAR_25C = 24.465;   // L/mol, gas ideal a 25 °C y 1 atm
export const NOMBRE = { [BICARBONATO]: 'bicarbonato', [ACIDO]: 'ácido acético' };
const entre = (x, a, b) => Math.min(b, Math.max(a, Number.isFinite(x) ? x : a));

/** Lo que reacciona y lo que sobra, en gramos y en mol */
export function mezcla(bicarbonato, acido) {
  const r = limitante(EC, { [BICARBONATO]: bicarbonato, [ACIDO]: acido }), s = r.sobra.reduce((a, b) => (b.g > a.g ? b : a));
  return { mol: r.xi, co2: r.xi * masaMolar(CO2), estado: r.estado, limita: r.limitante[0] || null, sobra: { f: s.g > 0 ? s.f : null, g: s.g, mol: s.mol } };
}

/* ---------- B1 · El matraz que «pierde» masa ---------- */
export const CIERRES = ['abierto', 'tapon', 'globo', 'valvula'];
export const CLASICO = { vinagre: 80, bicarbonato: 1.5 };          // lo que se pone desde la 1.6.0
export const VINAGRE = [20, 120, 10], BICARB = [0.5, 5, 0.5];       // mínimo, máximo y paso, en gramos
export const FRASCO = 58.3;   // frasco de paredes gruesas con su válvula, en gramos
export const SALTA = 3;       // atm: con esto el corcho salta
export const UNIDADES_MAX = 5; // veces que la lupa dibuja la ecuación, como máximo

/** Aire que queda sobre el líquido, en litros. Con 80 g de vinagre, los 0,25 L de siempre */
export const aireLibre = (vinagre) => MATRAZ_L + (CLASICO.vinagre - vinagre) / 1000;
const soporteDe = (cierre) => (cierre === 'valvula' ? FRASCO : SOPORTE) + (cierre === 'globo' ? GLOBO : 0);

function atomos(unidades, van, afuera) {
  const R = REACC.bicarbonato, suma = (l, n) => { const c = atomosDe(l), o = {}; for (const s in c) o[s] = c[s] * n; return o; };
  const total = suma(R.r, unidades), sale = afuera ? suma([['co2', 1]], van) : {}, dentro = {}, fuera = {};
  for (const s in total) { fuera[s] = sale[s] || 0; dentro[s] = total[s] - fuera[s]; }
  return { dentro, fuera, total };
}

/** Todo lo que se sabe del matraz con esas cantidades y ese cierre. k: avance (0 a 1) · apretado: el globo apretado, sin que salga gas */
export function matrazCon({ vinagre = CLASICO.vinagre, bicarbonato = CLASICO.bicarbonato, cierre = 'abierto', k = 1, vacio = false, apretado = false, decimales = 2 } = {}) {
  const v = entre(vinagre, 1, 200), b = entre(bicarbonato, 0, 20), a = entre(k, 0, 1), m = mezcla(b, v * PARTE_ACIDO), aire = aireLibre(v);
  const antes = soporteDe(cierre) + v + b, g = m.co2 * a, litros = m.mol * a * VOL_MOLAR_20C, total = m.mol * VOL_MOLAR_20C;
  const kSalta = cierre === 'tapon' && 1 + total / aire > SALTA ? ((SALTA - 1) * aire) / total : null, salto = kSalta !== null && a >= kSalta;
  const abre = cierre === 'abierto' || salto, enGlobo = cierre === 'globo' && !apretado ? litros : 0;
  const afuera = abre ? g : 0, masaReal = antes - afuera, empuje = enGlobo && !vacio ? enGlobo * DENS_AIRE : 0;
  const unidades = m.mol > 0 ? Math.max(1, Math.min(UNIDADES_MAX, Math.round((m.mol * masaMolar(BICARBONATO)) / 0.5))) : 0, van = Math.round(a * unidades), A = atomos(unidades, van, abre);
  const final = a >= 1 && g > 0;
  return {
    vinagre: v, bicarbonato: b, cierre, k: a,
    macro: { salto, kSalta, globo: enGlobo, infla: Math.cbrt(enGlobo / 0.4296), niebla: abre ? Math.min(1, 0.35 + g / 1.6) : 0 },
    particulas: { antes: REACC.bicarbonato.r.map(([q, n]) => [q, n * unidades]), despues: REACC.bicarbonato.p.map(([q, n]) => [q, n * unidades]) },
    simbolos: { sobra: m.sobra.g > 0.05 ? `Sobran ${cifra(m.sobra.g, 1)} g de ${NOMBRE[m.sobra.f]} (no se dibujan)` : '' },
    medidas: { masa: redondear(masaReal - empuje, decimales), globo: enGlobo, presion: cierre === 'abierto' || salto || (cierre === 'globo' && !apretado) ? 1 : 1 + litros / aire },
    inicial: antes, masaReal, afuera, empuje, gas: { g, litros, mol: m.mol * a }, sobra: m.sobra, limita: m.limita, unidades, van, ...A,
    error: !final ? null : cierre === 'abierto' ? 'abierto' : salto ? 'tapon-salta' : empuje > 0.005 ? 'empuje' : null,
  };
}

/* ---------- D2 · El globo que deja de crecer ---------- */
export const ACIDO_G = 2.5;                 // 50 mL de vinagre al 5 %
export const BOTELLAS = [1, 2, 3, 4, 5];    // gramos de bicarbonato con que parte cada una
export const TRAMO = [0.5, 5, 0.5];         // mínimo, máximo y paso del deslizador
export const QUIEBRE = 3.5;                 // desde aquí el globo ya no crece
const POR_BICARBONATO = 0.5, ACIDOS = 7;    // cada bicarbonato dibujado son 0,5 g; las 7 de ácido, los 2,5 g (0,0059 mol cada una)

/** Una botella con su globo: gramos de bicarbonato → lo que se ve, se mide y se cuenta */
export function botella(bicarbonato, acido = ACIDO_G) {
  const m = mezcla(bicarbonato, acido), litros = m.mol * VOL_MOLAR_25C, casi = m.sobra.g < 0.05;
  const nB = Math.max(1, Math.round(bicarbonato / POR_BICARBONATO)), nA = Math.max(1, Math.round((acido * ACIDOS) / ACIDO_G)), n = Math.min(nB, nA);
  const lado = (l) => l.filter(([, c]) => c > 0);
  return {
    bicarbonato, acido, co2: m.co2, litros, diametro: 2 * Math.cbrt((3000 * litros) / (4 * Math.PI)), // cm, si el globo fuera una esfera
    limita: casi ? null : m.limita, sobra: { f: casi ? null : m.sobra.f, g: casi ? 0 : m.sobra.g }, estado: casi ? 'justo' : m.sobra.f === ACIDO ? 'acido' : 'bicarbonato',
    particulas: { antes: [['nahco3', nB], ['acetico', nA]], despues: lado([['acetatoNa', n], ['co2', n], ['h2o', n], ['nahco3', nB - n], ['acetico', nA - n]]) },
    sobran: nB > n ? { k: 'nahco3', n: nB - n } : nA > n ? { k: 'acetico', n: nA - n } : null,
  };
}
export const FORMULA = { nahco3: 'NaHCO₃', acetico: 'CH₃COOH', acetatoNa: 'CH₃COONa', co2: 'CO₂', h2o: 'H₂O' };
export const ECUACION = 'NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂';
export const nombreDe = (k) => especie(k).n;
/** Qué sobra, en una frase corta */
export const fraseSobra = (b) => (b.estado === 'justo' ? 'No sobra casi nada' : `Sobran ${cifra(b.sobra.g, 1)} g de ${NOMBRE[b.sobra.f]}`);
