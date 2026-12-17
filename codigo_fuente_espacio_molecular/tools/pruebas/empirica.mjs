// Fórmula empírica y molecular (Estequiometría, pestaña “Fórmula”): porcentajes, gramos y combustión.
//   node --no-warnings tools/pruebas/empirica.mjs
import * as E from '../../src/modos/escenas/estequio_calc.js';

let bien = 0, mal = 0;
const grupos = {};
function caso(grupo, que, real, esperado) {
  const ok = JSON.stringify(real) === JSON.stringify(esperado);
  grupos[grupo] = (grupos[grupo] || 0) + 1;
  if (ok) bien++; else { mal++; console.log(`MAL [${grupo}] ${que}\n   dio:     ${JSON.stringify(real)}\n   esperaba: ${JSON.stringify(esperado)}`); }
}
const lanza = (fn) => { try { fn(); return null; } catch (e) { return e.codigo || e.message; } };
// [fórmula, tradicional, Stock, sistemática]
function tres(grupo, c, f, t, s, x) {
  caso(grupo, `${f} fórmula`, c.formula, f);
  caso(grupo, `${f} nombres`, [c.nombres.tradicional, c.nombres.stock, c.nombres.sistematica], [t, s, x]);
}

/* ---------- 14. fórmula empírica y molecular (datos inventados, con masas de la app) ---------- */
const emp = (d, o) => E.formulaEmpirica(d, o);
const r1 = emp([{ s: 'Fe', v: 69.94 }, { s: 'O', v: 30.06 }]);
caso('empírica', 'Fe 69,94 % → ×2 → Fe2O3', [r1.k, r1.formula], [2, 'Fe2O3']);
const r2 = emp([{ s: 'Fe', v: 72.36 }, { s: 'O', v: 27.64 }]);
caso('empírica', 'Fe 72,36 % → 1 : 1,33 → ×3 → Fe3O4', [+r2.pasos[1].razon.toFixed(2), r2.k, r2.formula], [1.33, 3, 'Fe3O4']);
const r3 = emp([{ s: 'C', v: 81.71 }, { s: 'H', v: 18.29 }]);
caso('empírica', 'C 81,71 % → 1 : 2,67 → ×3 → C3H8', [r3.k, r3.formula], [3, 'C3H8']);
const r4 = emp([{ s: 'C', v: 90.51 }, { s: 'H', v: 9.49 }]);
caso('empírica', 'C 90,51 % → 1 : 1,25 → ×4 → C4H5', [+r4.pasos[1].razon.toFixed(2), r4.k, r4.formula], [1.25, 4, 'C4H5']);
const r5 = emp([{ s: 'C', v: 90.85 }, { s: 'H', v: 9.15 }]);
caso('empírica', 'C 90,85 % → 1 : 1,2 → ×5 → C5H6', [r5.k, r5.formula], [5, 'C5H6']);
const r6 = emp([{ s: 'C', v: 40.0 }, { s: 'H', v: 6.71 }, { s: 'O', v: 53.29 }]);
caso('empírica', 'C, H, O → CH2O (×1)', [r6.k, r6.formula], [1, 'CH2O']);
const r7 = emp([{ s: 'P', v: 43.64 }, { s: 'O', v: 56.36 }]);
caso('empírica', 'P 43,64 % → 1 : 2,5 → ×2 → P2O5', [r7.k, r7.formula], [2, 'P2O5']);
const r8 = emp([{ s: 'Fe', v: 69.9 }, { s: 'O', v: 30.1 }]);
caso('empírica', 'datos redondeados a 1 decimal también dan Fe2O3', r8.formula, 'Fe2O3');
const r9 = emp([{ s: 'Mg', v: 3.65 }, { s: 'O', v: 2.4 }], { modo: 'g' });
caso('empírica', 'en gramos: 3,65 g Mg + 2,40 g O → MgO', r9.formula, 'MgO');
const r10 = emp([{ s: 'Na', v: 32.37 }, { s: 'S', v: 22.57 }, { s: 'O', v: 45.06 }]);
caso('empírica', 'Na, S, O → Na2SO4 (ternario, menor = S)', r10.formula, 'Na2SO4');
const comb = E.analisisCombustion({ muestra: 3.22, co2: 6.16, h2o: 3.78 });
caso('empírica', 'combustión: 3,22 g de muestra → C2H6O', comb.formula, 'C2H6O');
const comb2 = E.analisisCombustion({ muestra: 2.9, co2: 8.8, h2o: 4.5 });
caso('empírica', 'combustión sin oxígeno: C2H5', [comb2.formula, comb2.pasos.length], ['C2H5', 2]);
caso('empírica', 'porcentajes que no suman 100', lanza(() => emp([{ s: 'C', v: 50 }, { s: 'H', v: 10 }])), 'suma');
caso('empírica', 'símbolo inexistente', lanza(() => emp([{ s: 'Xx', v: 50 }, { s: 'H', v: 50 }])), 'elemento');
caso('empírica', 'multiplicador: 1,5→2; 1,33→3; 1,25→4; 1,2→5; 1,167→6; 1,1→null', [[1, 1.5], [1, 1.333], [1, 1.25], [1, 1.2], [1, 1.1667], [1, 1.43]].map((r) => E.multiplicador(r)), [2, 3, 4, 5, 6, null]);
const m1 = E.formulaMolecular('CH2O', 180.2);
caso('molecular', 'CH2O y 180,2 g/mol → ×6 → C6H12O6', [m1.ni, m1.formula], [6, 'C6H12O6']);
caso('molecular', 'CH2O y 60,1 → C2H4O2', E.formulaMolecular('CH2O', 60.1).formula, 'C2H4O2');
caso('molecular', 'P2O5 y 283,9 → P4O10', E.formulaMolecular('P2O5', 283.9).formula, 'P4O10');
caso('molecular', 'C4H5 y 106,2 → C8H10', E.formulaMolecular('C4H5', 106.2).formula, 'C8H10');
caso('molecular', 'C2H5 y 58,1 → C4H10', E.formulaMolecular('C2H5', 58.1).formula, 'C4H10');
caso('molecular', 'HO y 34,0 → H2O2', E.formulaMolecular('HO', 34.0).formula, 'H2O2');
caso('molecular', 'masa que no es múltiplo', lanza(() => E.formulaMolecular('CH2O', 100)), 'noMultiplo');
caso('molecular', 'empírica = molecular (n = 1)', E.formulaMolecular('C3H8', 44.1).formula, 'C3H8');
caso('diagnóstico', 'respuestas típicas', ['Fe2O3', 'Fe4O6', 'FeO2', 'Fe70O30', 'FeO3', 'Fe2'].map((t) => E.diagnosticoEmpirica(t, r1)),
  ['bien', 'sinSimplificar', 'redondeoForzado', 'usoPorcentajes', 'lejos', 'elementos']);


/* ---------- 15. errores de datos y redondeos ---------- */
const { masaMolar: masa } = E;
caso('datos', 'un solo elemento', lanza(() => emp([{ s: 'C', v: 100 }])), 'pocos');
caso('datos', 'elemento repetido', lanza(() => emp([{ s: 'C', v: 50 }, { s: 'C', v: 50 }])), 'repetido');
caso('datos', 'porcentaje negativo o no numérico', [lanza(() => emp([{ s: 'C', v: -10 }, { s: 'H', v: 110 }])), lanza(() => emp([{ s: 'C', v: NaN }, { s: 'H', v: 50 }]))], ['numero', 'numero']);
caso('datos', 'suman 99: se aceptan; 98,9: no', [emp([{ s: 'C', v: 74.1 }, { s: 'H', v: 24.9 }]).formula, lanza(() => emp([{ s: 'C', v: 74 }, { s: 'H', v: 24.9 }]))], ['CH4', 'suma']);
caso('datos', 'un cociente que no llega a entero ni con ×6', lanza(() => emp([{ s: 'C', v: 12.011 }, { s: 'O', v: 15.999 * 1.43 }], { modo: 'g' })), 'noEntero');
caso('combustión', 'el C y el H pesan más que la muestra', lanza(() => E.analisisCombustion({ muestra: 1, co2: 8.8, h2o: 4.5 })), 'masa');
const c3 = E.analisisCombustion({ muestra: 3.22, co2: 6.16, h2o: 3.78 });
caso('combustión', 'C + H + O = masa de la muestra', +(c3.mC + c3.mH + c3.mO).toFixed(9), 3.22);
caso('combustión', 'el O sale por diferencia', +c3.mO.toFixed(2), 1.12);
caso('molecular', 'masa molar 0, negativa o no numérica', [0, -5, 'x'].map((m) => lanza(() => E.formulaMolecular('CH2O', m))), ['numero', 'numero', 'numero']);
caso('molecular', 'glucosa: la masa de la molecular es 6 veces la empírica', +(masa('C6H12O6') / masa('CH2O')).toFixed(6), 6);
caso('escribir', 'subíndice 1 no se escribe y los ceros se saltan', E.escribirFormula({ C: 2, H: 6, O: 1, N: 0 }), 'C2H6O');
caso('diagnóstico', 'fórmula que no se puede leer', E.diagnosticoEmpirica('c2h6', c3), 'ilegible');
caso('diagnóstico', 'elementos de más', E.diagnosticoEmpirica('C2H6ON', c3), 'elementos');
/* ---------- resumen ---------- */
console.log('\nCasos por grupo:');
for (const [g, n] of Object.entries(grupos)) console.log(`  ${g.padEnd(28)} ${n}`);
console.log(`\n${bien} bien · ${mal} mal · total ${bien + mal}`);
console.log(mal ? '\nHay fallas' : '\nTodo bien');
process.exit(mal ? 1 : 0);
