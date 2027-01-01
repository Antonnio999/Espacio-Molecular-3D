// Lectura en voz alta (1.5.0): cómo se dice cada cosa, que ninguna frase sea más larga de lo que aguanta un navegador, y qué voz se elige.
//   node --no-warnings tools/pruebas/voz.mjs
import './sin-navegador.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { hablar, aFrases, ordenarVoces, elegirVoz, numero, LARGO } from '../../src/voz_calc.js';
import { MOLECULAS } from '../../src/data/moleculas.js';
import { TERMINOS } from '../../src/glosario_datos.js';

let mal = 0, casos = 0;
const ok = (que, si, extra = '') => { casos++; if (!si) { mal++; console.log(`MAL  ${que}${extra === '' ? '' : ` · ${extra}`}`); } };
const dice = (t, esperado) => { const r = hablar(t); ok(`«${t}»`, r === esperado, `\n       dice    «${r}»\n       debería «${esperado}»`); };

/* ---------- fórmulas ---------- */
dice('H₂O', 'hache dos o'); dice('Fe₂O₃', 'efe e dos, o tres'); dice('CO₂', 'ce o dos'); dice('NaCl', 'ene a ce ele'); dice('H₂SO₄', 'hache dos ese o cuatro');
dice('CaCO₃', 'ce a ce o tres'); dice('C₆H₁₂O₆', 'ce seis, hache doce, o seis'); dice('Ca(OH)₂', 'ce a, o hache, dos veces'); dice('Al₂(SO₄)₃', 'a ele dos, ese o cuatro, tres veces');
dice('NH₃', 'ene hache tres'); dice('O₂', 'o dos'); dice('CH₄', 'ce hache cuatro'); dice('KOH', 'ka o hache'); dice('El agua (H₂O) es polar.', 'El agua, hache dos o, es polar.');
dice('CO₂(g)', 'ce o dos, gas'); dice('CO y NO', 'ce o y NO'); dice('Hay 2 H₂O.', 'Hay 2 moléculas de hache dos o.');
/* ---------- iones ---------- */
dice('Na⁺', 'ion sodio, carga uno más'); dice('Cl⁻', 'ion cloruro, carga uno menos'); dice('Ca²⁺', 'ion calcio, carga dos más'); dice('SO₄²⁻', 'ion sulfato, carga dos menos'); dice('NH₄⁺', 'ion amonio, carga uno más');
dice('OH⁻', 'ion hidróxido, carga uno menos'); dice('El ion Na⁺ es chico.', 'El ion sodio, carga uno más, es chico.'); dice('Un Ca²⁺ y dos Cl⁻.', 'Un ion calcio, carga dos más, y dos iones cloruro, carga uno menos.'); dice('Fe³⁺', 'ion hierro, carga tres más'); dice('O²⁻', 'ion óxido, carga dos menos');
/* ---------- ecuaciones ---------- */
dice('2 H₂ + O₂ → 2 H₂O', 'dos moléculas de hache dos, más una de o dos, producen dos de hache dos o');
dice('4 Fe + 3 O₂ → 2 Fe₂O₃', 'cuatro de efe e, más tres de o dos, producen dos de efe e dos, o tres');
dice('C + O₂ → CO₂', 'ce, más o dos, producen ce o dos'); dice('CaCO₃ → CaO + CO₂', 'ce a ce o tres, produce ce a o, más ce o dos');
dice('N₂ + 3 H₂ ⇌ 2 NH₃', 'una molécula de ene dos, más tres de hache dos, está en equilibrio con dos de ene hache tres');
dice('Zn → Zn²⁺ + 2 e⁻', 'una de zeta ene, produce una de ion zinc, carga dos más, más dos electrones');
dice('4 Fe + 3 O₂ + 2n H₂O → 2 Fe₂O₃·nH₂O', 'cuatro de efe e, más tres de o dos, más dos ene de hache dos o, producen dos de efe e dos, o tres, por ene hache dos o');
dice('CuSO₄·5H₂O', 'ce u ese o cuatro, cinco hache dos o'); dice('Li, Na, K…', 'ele i, ene a, K.'); dice('Si no hay sal, no cruje. He visto la red.', 'Si no hay sal, no cruje. He visto la red.');
// 1.° medio: el matraz y los globos
dice('NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂', 'ene a hache ce o tres, más ce hache tres ce o o hache, producen ce hache tres ce o o ene a, más hache dos o, más ce o dos');
dice('2,72 atm', 'dos coma setenta y dos atmósferas'); dice('La balanza marca 0,52 g menos.', 'La balanza marca cero coma cincuenta y dos gramos menos.');
/* ---------- partículas, isótopos y configuración ---------- */
dice('6 p⁺ · 6 n⁰ · 6 e⁻', '6 protones, 6 neutrones, 6 electrones'); dice('cede 1 e⁻', 'cede 1 electrón'); dice('un e⁻ libre', 'un electrón libre');
dice('¹⁴C', 'carbono catorce'); dice('⁴He', 'helio cuatro'); dice('1s² 2s² 2p⁶', 'uno ese dos, dos ese dos, dos pe seis');
/* ---------- números y unidades ---------- */
dice('6,02 · 10²³', 'seis coma cero dos por diez elevado a veintitrés'); dice('6,022 × 10²³ partículas', 'seis coma cero veintidós por diez elevado a veintitrés partículas'); dice('10⁻⁹ m', 'diez elevado a menos nueve metros'); dice('masa en kg por mL', 'masa en kilogramos por mililitro');
dice('25 °C', '25 grados Celsius'); dice('0,1 mol/L', 'cero coma uno mol por litro'); dice('1 mol', 'un mol'); dice('2 mol', '2 moles'); dice('18,02 g/mol', 'dieciocho coma cero dos gramos por mol');
dice('1 g/mL', 'un gramo por mililitro'); dice('−20 °C', 'menos 20 grados Celsius'); dice('298 K', '298 kelvin'); dice('2 000 W', '2000 watts'); dice('de cada 10 000 moléculas', 'de cada 10000 moléculas');
dice('220 V y 10 A', '220 volts y 10 amperes'); dice('5 kWh', '5 kilowatts hora'); dice('78 %', '78 por ciento'); dice('104,5°', 'ciento cuatro coma cinco grados'); dice('8,96 g/cm³', 'ocho coma noventa y seis gramos por centímetro cúbico');
dice('1,24', 'uno coma veinticuatro'); dice('14,007', 'catorce coma cero cero siete'); dice('10–20 °C', '10 a 20 grados Celsius'); dice('En 1774', 'En 1774'); dice('3 metales', '3 metales'); dice('400 ppm', '400 partes por millón');
/* ---------- signos, siglas y cursos ---------- */
dice('8.° básico y 1.° medio', 'octavo básico y primero medio'); dice('OA 5', 'objetivo de aprendizaje 5'); dice('el pH', 'el pe hache'); dice('luz UV', 'luz u ve'); dice('δ+ y δ−', 'delta más y delta menos');
dice('óxido de hierro(III)', 'óxido de hierro tres'); dice('el sodio (Na) cede', 'el sodio, ene a, cede'); dice('núcleos (+) y par (−)', 'núcleos más y par menos'); dice('T ≈ 25 °C', 'T aproximadamente 25 grados Celsius');
dice('masa = 4 g', 'masa es igual a 4 gramos'); dice('2 × 3', '2 por 3'); dice('sólido → líquido', 'sólido pasa a líquido'); dice('«redes» y “átomos”', 'redes y átomos'); dice('K = °C + 273,15', 'K es igual a grados Celsius más doscientos setenta y tres coma quince'); dice('p. ej. la sal', 'por ejemplo la sal'); dice('No tiene nada raro.', 'No tiene nada raro.');
ok('números en palabras', [21, 31, 100, 101, 555, 1000, 21000, 118].map(numero).join('|') === 'veintiuno|treinta y uno|cien|ciento uno|quinientos cincuenta y cinco|mil|veintiún mil|ciento dieciocho', [21, 31, 100, 101, 555, 1000, 21000, 118].map(numero).join('|'));

/* ---------- todo lo que hay en la app se puede leer ---------- */
const RARO = /[₀-₉⁰¹²³⁴-⁹⁺⁻→⇌≈≤≥×÷·«»“”δ]/u;
const fx = (f) => f.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
const mudas = MOLECULAS.filter((m) => { const r = hablar(m.cat === 'iones' ? 'H₂O' : fx(m.f)); return RARO.test(r) || /\d/.test(r) || !r; });
ok(`las ${MOLECULAS.length} fórmulas de la app se dicen en palabras`, !mudas.length, mudas.slice(0, 5).map((m) => m.f).join(', '));
const textos = [...TERMINOS.map((x) => x.def), ...MOLECULAS.flatMap((m) => [m.d, m.v].filter(Boolean))];
const SRC = path.resolve(import.meta.dirname, '../../src/modos');
const andar = (d) => { for (const a of fs.readdirSync(d, { withFileTypes: true })) { const r = path.join(d, a.name); if (a.isDirectory()) andar(r); else if (a.name.endsWith('.js')) for (const m of fs.readFileSync(r, 'utf8').matchAll(/texto\(\s*(['"`])((?:(?!\1)[^\\]|\\.)*)\1/g)) if (!m[2].includes('${')) textos.push(m[2].replace(/<sub>(\d+)<\/sub>/g, (_, n) => fx(n)).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, '\u00A0').replace(/\\u([0-9A-Fa-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\(.)/g, '$1')); } };
andar(SRC);
let largas = [], raras = [], huecos = [], n = 0;
for (const t of textos) {
  const l = aFrases(t); n += l.length;
  for (const f of l) { if (f.dice.length > LARGO) largas.push(`${f.dice.length}: ${f.dice.slice(0, 80)}`); if (RARO.test(f.dice) || /undefined|NaN|,,|\s,|\p{Ll}\p{Lu}/u.test(f.dice)) raras.push(`${t.slice(f.i, f.fin).slice(0, 70)} → ${f.dice.slice(0, 260)}`); }
  let fin = 0; for (const f of l) { if (/[\p{L}\d]/u.test(t.slice(fin, f.i)) || f.i < fin) huecos.push(t.slice(fin, f.i + 20)); fin = f.fin; } if (/[\p{L}\d]/u.test(t.slice(fin))) huecos.push(t.slice(fin));
}
ok(`${textos.length} textos, ${n} frases: ninguna pasa de ${LARGO} letras`, textos.length > 300 && !largas.length, largas.slice(0, 4).join('\n       '));
if (process.argv.includes('--ver')) for (let k = 0; k < textos.length; k += 7) for (const f of aFrases(textos[k])) if (/[₀-₉⁺⁻→\d()/·×=]/.test(textos[k].slice(f.i, f.fin))) console.log(`${textos[k].slice(f.i, f.fin)}\n    ${f.dice}`);
ok('no queda ningún signo sin decir', !raras.length, `${raras.length}\n       ${raras.slice(0, 8).join('\n       ')}`);
ok('no se salta ni repite palabras', !huecos.length, huecos.slice(0, 4).join(' | '));
ok('las frases se parten bien', aFrases('Hola. ¿Cómo está? Bien, p. ej. hoy. En 8.° básico: 1,5 g.').map((f) => f.dice).join('|') === 'Hola.|¿Cómo está?|Bien, por ejemplo hoy.|En octavo básico:|uno coma cinco gramos.', aFrases('Hola. ¿Cómo está? Bien, p. ej. hoy. En 8.° básico: 1,5 g.').map((f) => f.dice).join('|'));

/* ---------- voces: listas como las que entregan los equipos ---------- */
const V = (name, lang, localService = true) => ({ name, lang, localService, voiceURI: name });
const LISTAS = {
  'Edge en Windows': [[V('Microsoft Zira - English (United States)', 'en-US'), V('Microsoft Catalina Online (Natural) - Spanish (Chile)', 'es-CL', false), V('Microsoft Helena - Spanish (Spain)', 'es-ES'), V('Microsoft Sabina - Spanish (Mexico)', 'es-MX')], 'Microsoft Sabina - Spanish (Mexico)'],
  'Chrome en Windows': [[V('Google español', 'es-ES', false), V('Google español de Estados Unidos', 'es-US', false), V('Microsoft Pablo - Spanish (Spain)', 'es-ES')], 'Microsoft Pablo - Spanish (Spain)'],
  'Safari en iPhone': [[V('Mónica', 'es-ES'), V('Paulina', 'es-MX'), V('Francisca', 'es-CL')], 'Francisca'],
  'Chrome en Android': [[V('español Estados Unidos', 'es_US'), V('español España', 'es_ES')], 'español Estados Unidos'],
  'solo en línea': [[V('Google español', 'es-ES', false), V('Google US English', 'en-US', false)], null],
  'lista vacía (Edge en Android)': [[], null],
};
for (const [equipo, [lista, quien]] of Object.entries(LISTAS)) { const e = elegirVoz(lista); ok(`${equipo}: elige ${quien || 'ninguna'}`, (e ? e.id : null) === quien, e && e.id); }
ok('una voz en línea se usa solo si la persona la eligió', elegirVoz(LISTAS['Edge en Windows'][0], 'Microsoft Catalina Online (Natural) - Spanish (Chile)').enLinea === true);
ok('si la voz elegida ya no está, vuelve a una del equipo', elegirVoz(LISTAS['Chrome en Windows'][0], 'Otra').id === 'Microsoft Pablo - Spanish (Spain)');
ok('nombres cortos y con su país', ordenarVoces(LISTAS['Edge en Windows'][0]).map((v) => v.nombre).join('|') === 'Sabina · México|Helena · España|Catalina · Chile', ordenarVoces(LISTAS['Edge en Windows'][0]).map((v) => v.nombre).join('|'));

console.log(mal ? `\n${mal} fallas de ${casos} casos` : `\nTodo bien: ${casos} casos · ${textos.length} textos de la app, ${n} frases`);
process.exit(mal ? 1 : 0);
