// La mesa de equilibrio de cargas (1.7.0, OA 19): cuándo se nivela, cuándo hay paréntesis, qué error es cada fórmula y qué no se ofrece como ion.
//   node --no-warnings tools/pruebas/mesa.mjs
import './sin-navegador.mjs';
import * as M from '../../src/modos/escenas/mesa_calc.js';
import { ionCation, ionAnion } from '../../src/modos/escenas/nomenclatura_calc.js';
import { RETOS_M1 } from '../../src/modos/escenas/retos_m1.js';
import { ERRORES } from '../../src/modos/escenas/mesa_cargas.js';
import { evaluar } from '../../src/retos_calc.js';
import { especie } from '../../src/modos/escenas/reac_datos.js';

let mal = 0, n = 0;
const ok = (que, v, extra = '') => { n++; if (!v) { mal++; if (mal < 40) console.log(`MAL  ${que}${extra !== '' ? `  → ${extra}` : ''}`); } };
const { mesa, OFRECE, revisarFormula, proporcion } = M, pares = OFRECE.cat.flatMap((c) => OFRECE.an.map((a) => [c, a])), justa = (c, a) => mesa(c, a, ...proporcion(ionCation(c), ionAnion(a)));

/* ---------- la mesa se nivela solo si la suma es 0, para todos los pares y todas las cantidades ---------- */
for (const [c, a] of pares) for (let i = 0; i <= M.TOPE; i++) for (let j = 0; j <= M.TOPE; j++) {
  const e = mesa(c, a, i, j), q = i * ionCation(c).carga + j * ionAnion(a).carga;
  ok(`${i} ${c} con ${j} ${a}: nivelada solo con carga 0`, e.macro.nivelada === (q === 0) && e.medidas.neta === q && Math.sign(e.macro.giro) === Math.sign(q) && Math.sign(M.posicion(q, false)) === Math.sign(q) && Math.sign(M.posicion(q, true)) === Math.sign(q));
  ok(`${i} ${c} con ${j} ${a}: la red solo se forma neutra, con los dos iones y la proporción más simple`, e.lista === (q === 0 && i > 0 && j > 0 && !!e.r && i === e.r.nC && j === e.r.nA));
  ok(`${i} ${c} con ${j} ${a}: si no se forma, se sabe por qué`, e.lista || i + j < 2 || (!!e.error && !!ERRORES[e.error]), e.error);
  ok(`${i} ${c} con ${j} ${a}: sin red no hay fórmula ni nombres`, e.lista ? !!e.simbolos.formula && !!e.simbolos.nombres : !e.simbolos.formula && !e.simbolos.nombres);
}
ok('en calma hay tres posiciones y nada más', new Set([-9, -4, -1, 0, 1, 3, 8].map((q) => M.posicion(q, true))).size === 3);

/* ---------- paréntesis: solo cuando un ion de varios átomos va dos veces o más, en todos los pares ---------- */
let con = 0, sin = 0;
for (const [c, a] of pares) {
  const e = justa(c, a); if (!e.lista) continue;
  const debe = (!!e.cat.poli && e.nC > 1) || (!!e.an.poli && e.nA > 1), hay = e.simbolos.formula.includes('(');
  ok(`${e.simbolos.formula}: ${debe ? 'lleva' : 'no lleva'} paréntesis`, debe === hay && e.simbolos.parentesis === debe); if (hay) con++; else sin++;
  ok(`${e.simbolos.formula}: su propia fórmula está bien`, revisarFormula(e.simbolos.formula, c, a) === 'bien' && revisarFormula(M.bajar(e.simbolos.formula), c, a) === 'bien');
  if (hay) ok(`${e.simbolos.formula}: sin paréntesis cae en su trampa`, revisarFormula(e.simbolos.formula.replace(/[()]/g, ''), c, a) === 'sin-parentesis');
}
ok('hay de los dos casos', con > 100 && sin > 100, `${con} y ${sin}`);
ok('ion de un solo átomo: nunca', !justa('Al3', 'O').simbolos.formula.includes('(') && justa('Al3', 'O').simbolos.formula === 'Al2O3');

/* ---------- los ternarios del plan: se arman, se nombran y se rotulan ---------- */
for (const [c, a, f, familia, stock, parentesis] of [
  ['Na1', 'OH', 'NaOH', 'hidróxido', 'hidróxido de sodio', false], ['Ca2', 'OH', 'Ca(OH)2', 'hidróxido', 'hidróxido de calcio', true], ['Ca2', 'CO3', 'CaCO3', 'oxisal', 'carbonato de calcio', false], ['Na1', 'NO3', 'NaNO3', 'oxisal', 'nitrato de sodio', false],
  ['Cu2', 'SO4', 'CuSO4', 'oxisal', 'sulfato de cobre(II)', false], ['NH4', 'Cl', 'NH4Cl', 'sal de amonio', 'cloruro de amonio', false], ['Ca2', 'NO3', 'Ca(NO3)2', 'oxisal', 'nitrato de calcio', true], ['Al3', 'SO4', 'Al2(SO4)3', 'oxisal', 'sulfato de aluminio', true],
]) { const e = justa(c, a), s = e.simbolos; ok(`${f}: armado, nombrado y ternario`, e.lista && s.formula === f && s.clase === 'ternario' && M.familiaEnPantalla(s.familia).includes(familia) && s.nombres.stock === stock && s.parentesis === parentesis && Object.values(s.nombres).filter(Boolean).length >= 3, JSON.stringify(s)); ok(`${f}: tiene muestra real`, !!e.macro.muestra); ok(`${f}: dice por qué lleva o no paréntesis`, M.fraseParentesis(e).includes(parentesis ? 'pasa a ser paréntesis' : 'se borra') === !!(e.an.poli || e.cat.poli)); }
ok('el sulfato de cobre azul se rotula hidratado', justa('Cu2', 'SO4').macro.muestra.rotulo === 'hidratado, CuSO₄·5H₂O');
{ const e = justa('NH4', 'SO4'); ok('(NH₄)₂SO₄ sale como cuaternario y con paréntesis en el amonio', e.simbolos.formula === '(NH4)2SO4' && e.simbolos.clase === 'cuaternario' && e.simbolos.parentesis); }
{ const e = justa('Cd2', 'S'); ok('cadmio +2: CdS, sulfuro de cadmio', e.simbolos.formula === 'CdS' && e.simbolos.nombres.stock === 'sulfuro de cadmio' && e.simbolos.clase === 'binario'); }

/* ---------- los errores ---------- */
ok('CaOH₂ y CaOH: cada uno en su trampa', revisarFormula('CaOH₂', 'Ca2', 'OH') === 'sin-parentesis' && revisarFormula('CaOH', 'Ca2', 'OH') === 'carga-sin-sumar'); ok('CaOH₂ dice 1 Ca, 1 O y 2 H', M.leido('CaOH₂') === '1 Ca, 1 O y 2 H', M.leido('CaOH₂'));
for (const [t, c, a, r] of [['Ca2O2', 'Ca2', 'O', 'sin-simplificar'], ['Na(OH)', 'Na1', 'OH', 'parentesis-de-mas'], ['Al2(O)3', 'Al3', 'O', 'parentesis-de-mas'], ['CaNO3', 'Ca2', 'NO3', 'carga-sin-sumar'], ['AlO', 'Al3', 'O', 'carga-sin-sumar'], ['Al3O2', 'Al3', 'O', 'carga-sin-sumar'], ['CaN2O6', 'Ca2', 'NO3', 'sin-parentesis'], ['CaCl2', 'Ca2', 'OH', 'otros-iones'], ['', 'Ca2', 'OH', 'ilegible'], ['??', 'Ca2', 'OH', 'ilegible'], ['caoh2', 'Ca2', 'OH', 'sin-parentesis'], ['ca(oh)2', 'Ca2', 'OH', 'bien'], ['Ca[OH]2', 'Ca2', 'OH', 'bien']]) ok(`«${t}» → ${r}`, revisarFormula(t, c, a) === r, revisarFormula(t, c, a));
{ const e = mesa('Ca2', 'O', 2, 2); ok('Ca₂O₂: nivelada, pero pide la proporción más simple', e.macro.nivelada && !e.lista && e.error === 'sin-simplificar' && e.justa.join() === '1,1'); }
{ const e = mesa('NH4', 'OH', 1, 1); ok('NH₄⁺ con OH⁻: explicación y no un compuesto', e.macro.nivelada && !e.lista && !e.r && e.error === 'se-deshace' && /amoníaco/.test(e.porque) && !e.simbolos.formula); }
ok('se deshacen en NH₃ y H₂O sin perder átomos', (() => { const c = (l) => { const t = {}; l.forEach((k) => especie(k).at.forEach(([s]) => { t[s] = (t[s] || 0) + 1; })); return JSON.stringify(Object.entries(t).sort()); }; return c(['nh4', 'oh']) === c(['nh3', 'h2o']); })());
ok('dos del mismo signo: se alejan', mesa('Na1', 'Cl', 2, 0).error === 'mismo-signo' && mesa('Na1', 'Cl', 0, 3).error === 'mismo-signo' && mesa('Na1', 'Cl', 1, 0).error === null && mesa('Na1', 'Cl', 0, 0).error === null);
// cada error, al provocarlo, es de verdad ese error
for (const [id, e] of Object.entries(ERRORES)) { let r = null; e.efecto({ montar: (x) => { r = x; } }); ok(`${id}: lo que se pone en la mesa da ese error`, r && (id === 'sin-parentesis' ? M.leerEscrita(r.escrita, r.cat, r.an).id : M.mesa(r.cat, r.an, r.nC, r.nA).error) === id); }
ok('(NH₄)₂SO₄: la frase habla del ion que se repite', /^2 bloques NH₄⁺/.test(M.fraseParentesis(M.mesa('NH4', 'SO4', 2, 1))));
for (const id of ['inclinada', 'mismo-signo', 'sin-simplificar', 'sin-parentesis', 'se-deshace', 'no-se-forma']) ok(`${id}: tiene efecto y explicación`, ERRORES[id] && typeof ERRORES[id].efecto === 'function' && ERRORES[id].explica.length > 20);

/* ---------- lo que se ofrece ---------- */
ok('los cinco iones de varios átomos del plan', M.VARIOS.join() === 'OH,CO3,NO3,SO4' && OFRECE.cat.includes('NH4') && M.VARIOS.every((a) => ionAnion(a).poli)); ok('quedan 17 en «Más aniones»', M.MAS_ANIONES.length === 17, M.MAS_ANIONES.length);
ok('cationes: solo metales y el amonio', OFRECE.cat.every((c) => c === 'NH4' || ionCation(c).metal) && new Set(OFRECE.cat).size === OFRECE.cat.length); ok('H₂O, CO₂ y HCl no se ofrecen como iones', !pares.some(([c, a]) => ['H2O', 'CO2', 'HCl', 'H2O2'].includes(justa(c, a).simbolos.formula)) && !OFRECE.cat.some((c) => /^(H|C|N|S|P|Cl)\d$/.test(c)));
for (let k = 0; k <= 8; k++) for (const g of [false, true]) { const [c, f] = M.surcos(k, g); ok(`${k} iones caben en sus surcos`, c * f >= k && c >= 2 && c <= 4 && f >= 1); }

/* ---------- retos ---------- */
const R = RETOS_M1['nomenclatura-fabrica'].retos;
for (const r of R) { const t = r.variantes.filter((v) => justa(v.cat, v.an).simbolos.clase === 'ternario').length; ok(`nivel ${r.nivel}: al menos la mitad son ternarios`, t * 2 >= r.variantes.length, `${t} de ${r.variantes.length}`); ok(`nivel ${r.nivel}: todos existen`, r.variantes.every((v) => justa(v.cat, v.an).lista)); }
const de = (k, f) => R[k].variantes.find((v) => v.f === f), todas = (k, L) => L.every((f) => de(k, f));
ok('N1 trae NaCl, NaOH y CaCO₃; N2, Al₂O₃, Ca(OH)₂ y Ca(NO₃)₂; N3, Cu₂O, CuO, Fe(OH)₃ y Al₂(SO₄)₃', todas(0, ['NaCl', 'NaOH', 'CaCO3']) && todas(1, ['Al2O3', 'Ca(OH)2', 'Ca(NO3)2']) && todas(2, ['Cu2O', 'CuO', 'Fe(OH)3', 'Al2(SO4)3']));
{ const v = de(1, 'Ca(OH)2'), a = evaluar(R[1], v, 'escribir', 'CaOH₂'), b = evaluar(R[1], v, 'escribir', 'CaOH'); ok('en el reto, CaOH₂ y CaOH dicen cosas distintas', a.id === 'sin-parentesis' && /un solo oxígeno/.test(a.mensaje) && /Cuántos OH⁻ necesita el Ca²⁺/.test(a.mensaje) && b.id === 'carga-sin-sumar' && !b.bien && evaluar(R[1], v, 'escribir', 'Ca(OH)2').bien, JSON.stringify([a, b])); }

console.log(mal ? `\n${mal} fallas de ${n}` : `Mesa de cargas: ${n} comprobaciones, ${pares.length} pares de iones\n\nTodo bien`);
process.exit(mal ? 1 : 0);
