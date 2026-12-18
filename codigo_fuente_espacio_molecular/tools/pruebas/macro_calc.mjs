// Prueba de los cálculos de los modelos macroscópicos (src/macro_calc.js), sin navegador. Fase 9B.
//   node --no-warnings tools/pruebas/macro_calc.mjs
// Mezcla de sal o azúcar con agua (exacta, 0 g sin división por cero, saturación) y valla de hierro con O₂
// (10 g de Fe → 150/1117 mol de O₂, 0,134 con 3 cifras; barrido de 1 a 100 g con el avance siempre entre 0 y 1).
import * as N from '../../src/notacion_mat.js';
import * as C from '../../src/macro_calc.js';

let bien = 0, mal = 0;
const ok = (c, nombre, detalle = '') => { if (c) bien++; else { mal++; console.log('✗', nombre, detalle); } };
const igual = (a, b, nombre) => ok(a === b, nombre, `\n   esperado: ${JSON.stringify(b)}\n   obtenido: ${JSON.stringify(a)}`);
const frac = (q) => `${q.n}/${q.d}`;
const O = (p) => N.opciones(p);
const txt = (x, o = {}, d = 2) => N.aTexto(N.ecuacion(x, O(o), { d }).arbol.c);
const PALABRAS_PROHIBIDAS = /tach|cancel|elimin|se van|desaparec/i;

/* ===== 1. mezcla: masa total = soluto + agua, exacta ===== */
{
  const m = C.mezcla({ soluto: 'sal', g: 10, mL: 100 });
  igual(frac(m.masaAgua), '100/1', 'masa del agua = 100 mL · 1,00 g/mL = 100 g');
  igual(frac(m.masaTotal), '110/1', 'masa total = 10 g + 100 g = 110 g');
  igual(frac(m.disuelto), '10/1', '10 g de sal en 100 mL se disuelven por completo');
  igual(frac(m.sedimento), '0/1', 'sin sedimento');
  igual(frac(m.porcentaje), '100/11', 'concentración = 10/110 · 100 = 100/11 % m/m exacto');
  igual(N.decimalFijo(m.porcentaje, 2), '9,09', 'concentración 9,09 %');
  igual(N.conCifras(m.porcentaje, 3), '9,09', 'concentración con 3 cifras');
  ok(!m.saturada, 'no está saturada');
  // la expresión que dibuja la vista da lo mismo que el cálculo
  igual(frac(N.evaluar(C.exprMasaAgua(m)).q), '100/1', 'expresión de la masa del agua');
  igual(N.evaluar(C.exprMasaAgua(m)).u.map((f) => f.s + f.e).join(''), 'g1', 'mL · g/mL queda en gramos');
  igual(frac(N.evaluar(C.exprMasaTotal(m)).q), '110/1', 'expresión de la masa total');
  igual(txt(C.exprMasaTotal(m)), '10 g + 100 g = 110,00 g', 'masa total escrita');
  igual(frac(N.evaluar(C.exprConcentracion(m)).q), '100/11', 'expresión de la concentración');
}
/* ===== 2. 0 g de soluto: solo agua, concentración 0, sin dividir por cero ===== */
{
  const m = C.mezcla({ soluto: 'azucar', g: 0, mL: 100 });
  ok(m.sinSoluto, '0 g = sin soluto');
  igual(frac(m.masaTotal), '100/1', '0 g: la masa total es la del agua');
  igual(frac(m.porcentaje), '0/1', '0 g: concentración 0');
  igual(txt(C.exprConcentracion(m), {}, 1), '0 g / 100 g · 100 = 0,0', '0 g escrito sin dividir por cero');
}
/* ===== 3. sin agua nunca se divide por cero ===== */
{
  const m = C.mezcla({ soluto: 'sal', g: 5, mL: 0 });
  ok(!m.hayAgua && m.porcentaje === null && m.n.porcentaje === null, 'sin agua no hay concentración (no se divide por cero)');
  igual(frac(m.sedimento), '5/1', 'sin agua, todo el soluto queda sin disolver');
  igual(frac(m.masaTotal), '5/1', 'sin agua, la masa total es la del soluto');
}
/* ===== 4. saturación: la sal tiene un límite, el azúcar de mesa tarda mucho en alcanzarlo ===== */
{
  const m = C.mezcla({ soluto: 'sal', g: 60, mL: 100 });
  igual(frac(m.disuelto), '36/1', '60 g de sal en 100 mL: solo se disuelven 36 g');
  igual(frac(m.sedimento), '24/1', 'quedan 24 g en el fondo');
  igual(frac(m.masaTotal), '160/1', 'la masa total sigue siendo 160 g (se conserva)');
  ok(m.saturada, 'saturada');
  const a = C.mezcla({ soluto: 'azucar', g: 60, mL: 100 });
  ok(!a.saturada && frac(a.sedimento) === '0/1', '60 g de azúcar en 100 mL se disuelven por completo');
}
/* ===== 5. la masa total y la masa dividida nunca se contradicen, en todo el rango ===== */
{
  let malos = 0;
  for (const s of Object.keys(C.SOLUTOS)) for (let g = 0; g <= C.LIMITES_MEZCLA.gMax; g += 1) for (let mL = C.LIMITES_MEZCLA.mlMin; mL <= C.LIMITES_MEZCLA.mlMax; mL += C.LIMITES_MEZCLA.mlPaso) {
    const m = C.mezcla({ soluto: s, g, mL });
    const suma = m.n.disuelto + m.n.sedimento, p = m.n.porcentaje;
    if (Math.abs(suma - g) > 1e-9 || Math.abs(m.n.masaTotal - (g + mL)) > 1e-9 || !(p >= 0 && p <= 100)) malos++;
  }
  ok(malos === 0, 'barrido de la mezcla: disuelto + sedimento = soluto, masa total = g + mL y concentración entre 0 y 100', `${malos} casos malos`);
}

/* ===== 6. valla de hierro: 10 g de Fe → 150/1117 mol de O₂ ===== */
{
  const v = C.valla({ gFe: 10, nO2: '0,20' });
  igual(frac(v.necesario), '150/1117', '10 g Fe necesitan 150/1117 mol de O₂ (exacto)');
  igual(N.conCifras(v.necesario, 3), '0,134', '0,134 mol de O₂ con 3 cifras');
  igual(frac(v.avance), '1/1', 'con 0,20 mol de O₂ sobra: el hierro es el limitante y reacciona todo');
  igual(v.limitante, 'Fe', 'limita el hierro');
  igual(frac(v.molOxido), '100/1117', '2 Fe₂O₃ por 4 Fe: 100/1117 mol de Fe₂O₃');
  const chain = C.exprO2Necesario(10);
  igual(frac(N.evaluar(chain).q), '150/1117', 'la cadena g Fe → mol Fe → mol O₂ da lo mismo');
  igual(txt(chain, { division: 'inverso' }, 3), '10 g Fe · 1 mol Fe · (55,85 g Fe)⁻¹ · 3 mol O₂ · (4 mol Fe)⁻¹ = 0,134 mol O₂', 'cadena en inverso: solo multiplicaciones');
  const ad = N.analisisDimensional(chain);
  igual(ad.pasos.at(-1).texto, 'mol O₂', 'el análisis termina en mol O₂');
  const todo = JSON.stringify(ad) + txt(chain, { unidades: 'separada' });
  ok(!PALABRAS_PROHIBIDAS.test(todo), 'análisis dimensional sin palabras prohibidas', todo.match(PALABRAS_PROHIBIDAS)?.[0]);
  // la masa se conserva: Fe que reacciona + O₂ que se gasta = Fe₂O₃ que se forma
  ok(Math.abs(v.n.gFeUsado + v.n.gO2Usado - v.n.gOxido) < 0.01, `se conserva la masa: ${v.n.gFeUsado.toFixed(3)} + ${v.n.gO2Usado.toFixed(3)} ≈ ${v.n.gOxido.toFixed(3)} g`);
}
/* ===== 7. O₂ limitante ===== */
{
  const v = C.valla({ gFe: 10, nO2: '0,05' });
  igual(v.limitante, 'O2', '0,05 mol de O₂ no alcanzan para 10 g de Fe: limita el O₂');
  igual(frac(v.avance), frac(N.dividirQ(N.leerDecimal('0,05').q, v.necesario)), 'avance = O₂ disponible / O₂ necesario')
  ok(v.n.avance > 0.37 && v.n.avance < 0.38, `avance ≈ 0,373 (${v.n.avance.toFixed(4)})`);
  ok(Math.abs(v.n.sobraO2) < 1e-12 && v.n.sobraFe > 0, 'se gasta todo el O₂ y sobra hierro');
  const e = C.valla({ gFe: 55.85 * 4 / 3 * 0.1, nO2: '0,10' });
  igual(e.limitante, 'exacto', 'proporción exacta: ninguno sobra');
}
/* ===== 8. 0 g de hierro (y 0 mol de O₂): no hay reacción ===== */
{
  const v = C.valla({ gFe: 0, nO2: '0,20' });
  ok(v.sinHierro && v.limitante === 'ninguno' && frac(v.avance) === '0/1', '0 g de Fe: sin hierro no hay reacción');
  igual(frac(v.necesario), '0/1', '0 g de Fe necesitan 0 mol de O₂');
  const w = C.valla({ gFe: 10, nO2: '0' });
  ok(w.sinO2 && frac(w.avance) === '0/1', 'sin O₂ no hay reacción');
}
/* ===== 9. barrido de 1 a 100 g de hierro: el avance queda entre 0 y 1 y nunca pasa lo que permite el O₂ ===== */
{
  let malos = 0, casos = 0;
  for (const nO2 of C.O2_OPCIONES) for (let g = 1; g <= 100; g++) {
    casos++;
    const v = C.valla({ gFe: g, nO2 });
    const a = v.n.avance, disp = Number(nO2.replace(',', '.'));
    const mal = !(a >= 0 && a <= 1) || v.n.necesario * a > disp + 1e-12 || v.n.sobraO2 < -1e-12 || v.n.sobraFe < -1e-12
      || Math.abs(v.n.gFeUsado + v.n.gO2Usado - v.n.gOxido) > 0.01 || (a < 1 && Math.abs(v.n.necesario * a - disp) > 1e-12);
    if (mal) { malos++; if (malos < 4) console.log('  caso malo', g, nO2, a); }
  }
  ok(malos === 0, `barrido de 1 a 100 g × ${C.O2_OPCIONES.length} cantidades de O₂ (${casos} casos): avance entre 0 y 1, nunca pasa lo que permite el O₂ y la masa se conserva`, `${malos} malos`);
}

console.log(`\nbien ${bien}${mal ? `, MAL ${mal}` : ''}`);
if (mal) process.exit(1);
console.log('Todo bien');
