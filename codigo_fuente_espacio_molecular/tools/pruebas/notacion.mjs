// Prueba del motor de notación matemática (src/notacion_mat.js), sin navegador. Fase 9A.
//   node --no-warnings tools/pruebas/notacion.mjs
// Grupos 1 a 12 del Anexo C del plan de la Fase 9 más los casos nuevos de conCifras (cifras significativas con la
// parte entera más larga que las cifras pedidas) y de unidadFinal. Sale con error si algo falla.
import * as N from '../../src/notacion_mat.js';

let bien = 0, mal = 0;
const ok = (c, nombre, detalle = '') => { if (c) bien++; else { mal++; console.log('✗', nombre, detalle); } };
const igual = (a, b, nombre) => ok(a === b, nombre, `\n   esperado: ${JSON.stringify(b)}\n   obtenido: ${JSON.stringify(a)}`);
const lanza = (fn, codigo, nombre) => { try { fn(); ok(false, nombre, '(no lanzó)'); } catch (e) { ok(e.codigo === codigo, nombre, `codigo ${e.codigo}`); } };
const O = (p) => N.opciones(p);
const txt = (x, o = {}, d = 2) => N.aTexto(N.ecuacion(x, O(o), { d }).arbol.c);

/* ===== 1. racionales y lectura ===== */
ok(N.Q(6, 4).n === 3n && N.Q(6, 4).d === 2n, 'Q simplifica 6/4 → 3/2');
ok(N.Q(3, -6).n === -1n && N.Q(3, -6).d === 2n, 'Q pone el signo arriba');
lanza(() => N.Q(1, 0), 'division_cero', 'Q con denominador 0');
for (const [t, n, d] of [['18,02', 901n, 50n], ['18.02', 901n, 50n], ['-3,5', -7n, 2n], ['−3,5', -7n, 2n], ['6,022e23', 602200000000000000000000n, 1n], ['6,022 × 10²³', 602200000000000000000000n, 1n], ['1,5e-3', 3n, 2000n], ['0', 0n, 1n], ['007', 7n, 1n]]) {
  const r = N.leerDecimal(t).q; ok(r.n === n && r.d === d, `leerDecimal(${t})`, `${r.n}/${r.d}`);
}
ok(N.leerDecimal(0.1).q.d === 10n, 'leerDecimal(0.1) es 1/10 exacto (no el float binario)');
ok(N.leerDecimal(18.015).q.n === 3603n, 'leerDecimal(18.015) = 3603/200');
for (const t of ['', 'abc', '1,2,3', '1e999', '12a', NaN, Infinity, null]) lanza(() => N.leerDecimal(t), 'numero', `leerDecimal rechaza ${String(t)}`);
ok(N.leerDecimal('2,50').decimales === 2, 'decimales guardados (2,50 → 2)');

/* ===== 2. sin redondeo intermedio ===== */
{ // 1/3 · 3 = 1 exacto
  const x = N.producto(N.cociente(N.dato('1'), N.dato('3')), N.dato('3'));
  ok(N.evaluar(x).q.n === 1n && N.evaluar(x).q.d === 1n, '(1/3)·3 = 1 exacto');
  igual(txt(x, {}, 2), '1 / 3 · 3 = 1,00', '(1/3)·3 escrito con 2 decimales');
  // 0,1 + 0,2 = 0,3 exacto (en float da 0,30000000000000004)
  ok(N.evaluar(N.suma(N.dato('0,1'), N.dato('0,2'))).q.n === 3n, '0,1 + 0,2 = 3/10');
}

/* ===== 3. redondeo y cifras ===== */
const cas = [['2,345', 2, '2,35'], ['-2,345', 2, '−2,35'], ['2,344', 2, '2,34'], ['0,005', 2, '0,01'], ['-0,004', 2, '0,00'], ['1234,5', 1, '1.234,5'], ['999', 0, '999'], ['12345,678', 2, '12.345,68'], ['1000', 0, '1.000']];
for (const [t, d, e] of cas) igual(N.decimalFijo(N.leerDecimal(t).q, d), e, `decimalFijo(${t}, ${d})`);
const cif = [['2,345', 3, '2,35'], ['9,996', 3, '10,0'], ['0,0001234', 3, '1,23 × 10⁻⁴'], ['6,022e23', 3, '6,02 × 10²³'], ['6,022e23', 4, '6,022 × 10²³'], ['1234,5', 4, '1.235'], ['18,0153', 4, '18,02'], ['0,0123', 2, '0,012'], ['999999', 3, '1,00 × 10⁶'], ['100', 2, '100'], ['0', 3, '0,00'], ['-0,5', 2, '−0,50']];
for (const [t, c, e] of cif) igual(N.conCifras(N.leerDecimal(t).q, c), e, `conCifras(${t}, ${c})`);

/* ===== 4. opciones ===== */
igual(O({ numero: 'raro', cifras: 7, division: 'inverso', loco: 1 }).division, 'inverso', 'opciones acepta lo válido');
igual(O({ numero: 'raro' }).numero, 'decimal', 'opciones ignora valores inválidos');
igual(O({ cifras: 7 }).cifras, null, 'cifras fuera de {2,3,4} → estándar');
ok(Object.isFrozen(O({})), 'opciones congeladas');

/* ===== 5. división en 5 notaciones (masa → mol) ===== */
const masaMol = N.cociente(N.dato('36,04', 'g H₂O'), N.dato('18,02', 'g H₂O/mol H₂O'));
const esperadoDiv = {
  fraccion: '36,04 g H₂O / (18,02 g H₂O / mol H₂O) = 2,000 mol H₂O',
  barra: '36,04 g H₂O / (18,02 g H₂O / mol H₂O) = 2,000 mol H₂O',
  dospuntos: '36,04 g H₂O : (18,02 g H₂O / mol H₂O) = 2,000 mol H₂O',
  obelo: '36,04 g H₂O ÷ (18,02 g H₂O / mol H₂O) = 2,000 mol H₂O',
  inverso: '36,04 g H₂O · (18,02 g H₂O · mol⁻¹ H₂O)⁻¹ = 2,000 mol H₂O',
};
for (const [m, e] of Object.entries(esperadoDiv)) igual(txt(masaMol, { division: m }, 3), e, `división ${m}`);
ok(!/[/:÷]/.test(txt(masaMol, { division: 'inverso' }, 3)), 'inverso: cálculo completo SIN signos de división');
igual(N.ecuacion(masaMol, O({ division: 'fraccion' }), { d: 3 }).arbol.c[0].k, 'frac', 'fracción vertical es un nodo frac');

/* ===== 6. representación numérica del resultado ===== */
igual(txt(masaMol, { numero: 'irreducible' }, 3), '36,04 g H₂O / (18,02 g H₂O / mol H₂O) = 2 mol H₂O', 'irreducible de 2 es 2');
igual(txt(masaMol, { numero: 'equivalente' }, 3), '36,04 g H₂O / (18,02 g H₂O / mol H₂O) = 3.604 / 1.802 mol H₂O', 'equivalente: datos ×100 sin simplificar');
igual(txt(masaMol, { numero: 'equivalente', division: 'inverso' }, 3), '36,04 g H₂O · (18,02 g H₂O · mol⁻¹ H₂O)⁻¹ = 3.604 · 1.802⁻¹ mol H₂O', 'equivalente en inverso');
const tres = N.cociente(N.dato('2'), N.dato('6'));
igual(txt(tres, { numero: 'irreducible' }), '2 / 6 = 1 / 3', 'irreducible 2/6 → 1/3');
igual(txt(tres, { numero: 'equivalente' }), '2 / 6 = 2 / 6', 'equivalente 2/6 queda 2/6');
igual(txt(tres, { numero: 'decimal' }), '2 / 6 = 0,33', 'decimal 2/6 → 0,33');
igual(txt(tres, { numero: 'decimal', cifras: 4 }), '2 / 6 = 0,3333', 'decimal 4 cifras');
igual(txt(tres, { numero: 'irreducible', division: 'dospuntos' }), '2 : 6 = 1 : 3', 'irreducible con dos puntos');
const feo = N.cociente(N.dato('1'), N.dato('55,85'));
const r = N.ecuacion(feo, O({ numero: 'irreducible' }), { d: 4 });
igual(r.aviso, null, '1/55,85 = 20/1117: denominador bajo el límite, sin aviso');
ok(N.aTexto(r.arbol.c).endsWith('= 20 / 1.117'), '1 / 55,85 = 20/1117 irreducible', N.aTexto(r.arbol.c));
const muyFeo = N.cociente(N.dato('1'), N.dato('6,022e23'));
igual(N.ecuacion(muyFeo, O({ numero: 'irreducible' }), { d: 2 }).aviso, 'fraccion_grande', '1/N_A irreducible → aviso y decimal');
igual(N.aTexto(N.ecuacion(muyFeo, O({ numero: 'irreducible', cifras: 3 })).arbol.c).split('= ')[1], '1,66 × 10⁻²⁴', '1/N_A con 3 cifras');

/* ===== 7. restas ===== */
const sobra = N.diferencia(N.dato('5,0', 'g'), N.dato('2,3', 'g'));
igual(txt(sobra, {}, 1), '5,0 g − 2,3 g = 2,7 g', 'resta clásica');
igual(txt(sobra, { resta: 'opuesto' }, 1), '5,0 g + (−2,3 g) = 2,7 g', 'resta como suma del opuesto');
lanza(() => N.evaluar(N.diferencia(N.dato('5', 'g'), N.dato('2', 'mol'))), 'unidades_distintas', 'g − mol no se puede');
lanza(() => N.evaluar(N.diferencia(N.dato('5', 'g H₂'), N.dato('2', 'g O₂'))), 'unidades_distintas', 'g H₂ − g O₂ no se puede (especies distintas)');
igual(txt(N.diferencia(N.dato('2,3', 'g'), N.dato('5,0', 'g')), {}, 1), '2,3 g − 5,0 g = −2,7 g', 'resta negativa con signo −');

/* ===== 8. unidades por modo ===== */
const uTxt = (u, m) => N.aTexto(N.presentarUnidad(N.unidad(u), m));
igual(uTxt('g/mol', 'fraccion'), 'g / mol', 'g/mol en fracción (texto)');
igual(N.presentarUnidad(N.unidad('g/mol'), 'fraccion')[0].k, 'frac', 'g/mol vertical es frac');
igual(uTxt('g/mol', 'barra'), 'g / mol', 'g/mol barra');
igual(uTxt('g/mol', 'dospuntos'), 'g / mol', 'unidades con dos puntos usan barra (D)');
igual(uTxt('g/mol', 'inverso'), 'g · mol⁻¹', 'g·mol⁻¹ en inverso');
igual(uTxt('J/(g·°C)', 'barra'), 'J / (g · °C)', 'J/(g·°C) barra con paréntesis');
igual(uTxt('J/(g·°C)', 'inverso'), 'J · g⁻¹ · °C⁻¹', 'J·g⁻¹·°C⁻¹');
igual(uTxt('1/mol', 'barra'), '1 / mol', '1/mol');
igual(uTxt('m^2', 'barra'), 'm²', 'm² (exponente positivo)');
igual(uTxt('mol^-1', 'inverso'), 'mol⁻¹', 'mol⁻¹');
ok(N.mismaUnidad(N.unidad('g·mol^-1'), N.unidad('g/mol')), 'g·mol⁻¹ es la misma unidad que g/mol');
ok(!N.mismaUnidad(N.unidad('mol H₂O'), N.unidad('mol H₂')), 'mol H₂O ≠ mol H₂');
ok(N.normalizarUnidad(N.unidad('g/g')).length === 0, 'g/g es adimensional');

/* ===== 9. cadena estequiométrica (Fe + O₂, valla de hierro) ===== */
const valla = N.producto(N.dato('10', 'g Fe'), N.cociente(N.dato('1', 'mol Fe'), N.dato('55,85', 'g Fe')), N.cociente(N.dato('3', 'mol O₂'), N.dato('4', 'mol Fe')));
const v = N.evaluar(valla);
ok(v.q.n === 150n && v.q.d === 1117n, '10 · (1/55,85) · (3/4) = 150/1117 exacto', `${v.q.n}/${v.q.d}`);
igual(N.aTexto(N.presentarUnidad(v.u, 'barra')), 'mol O₂', 'unidad final mol O₂');
igual(txt(valla, { division: 'inverso' }, 3), '10 g Fe · 1 mol Fe · (55,85 g Fe)⁻¹ · 3 mol O₂ · (4 mol Fe)⁻¹ = 0,134 mol O₂', 'cadena en inverso: solo multiplicaciones');

/* ===== 10. análisis dimensional sin "tachar" ===== */
const ad = N.analisisDimensional(masaMol);
igual(ad.pasos.map((p) => p.tipo).join(','), 'escribir,neutro,producto,resultado', 'pasos de g→mol');
igual(ad.pasos[1].texto, 'g H₂O · g⁻¹ H₂O = 1', 'unidad por su inverso = 1');
igual(ad.pasos.at(-1).texto, 'mol H₂O', 'unidad final');
const adV = N.analisisDimensional(valla);
igual(adV.pasos.filter((p) => p.tipo === 'neutro').length, 2, 'valla: dos pares forman 1 (g Fe y mol Fe)');
igual(adV.pasos.at(-1).texto, 'mol O₂', 'valla: queda mol O₂');
const todosTextos = [ad, adV, N.analisisDimensional(N.cociente(N.dato('4', 'J'), N.dato('2', 'J')))].flatMap((a) => a.pasos.flatMap((p) => [p.texto, p.explica])).join(' ');
ok(!/tach|cancel|elimin|se van|desaparec/i.test(todosTextos), 'ningún texto dice tachar, cancelar, eliminar, se van o desaparece');
ok(/elemento neutro/.test(todosTextos) && /inverso multiplicativo/.test(todosTextos), 'los textos nombran elemento neutro e inverso multiplicativo');
igual(N.analisisDimensional(N.dato('2', 'mol')).pasos.map((p) => p.tipo).join(','), 'escribir,resultado', 'una unidad sola no forma 1');
igual(N.analisisDimensional(N.cociente(N.dato('4', 'J'), N.dato('2', 'J'))).pasos.at(-1).texto, '1 (sin unidad)', 'J/J queda sin unidad');
const pot = N.analisisDimensional(N.producto(N.dato('2', 'm'), N.dato('3', 'm'), N.cociente(N.dato('1'), N.dato('4', 'm'))));
ok(pot.pasos.some((p) => p.tipo === 'potencia' && p.texto === 'm · m · m⁻¹ = m'), 'potencias: m·m·m⁻¹ = m', JSON.stringify(pot.pasos));
igual(N.aTexto(N.bloqueNumerico(masaMol, O({ division: 'inverso' }), { d: 3 }).arbol.c), '36,04 · 18,02⁻¹ = 2,000', 'bloque numérico separado');

/* ===== 11. voz (lector de pantalla) ===== */
igual(N.aVoz(N.ecuacion(sobra, O({ resta: 'opuesto' }), { d: 1 }).arbol.c), '5,0 g más abre paréntesis menos 2,3 g cierra paréntesis igual a 2,7 g', 'lectura en voz');

/* ===== 12. la opción nunca cambia el valor ===== */
for (const division of ['fraccion', 'barra', 'dospuntos', 'obelo', 'inverso']) for (const numero of ['decimal', 'irreducible', 'equivalente']) for (const resta of ['clasica', 'opuesto']) {
  const e1 = N.ecuacion(valla, O({ division, numero, resta }), { d: 3 }).valor.q;
  ok(e1.n === v.q.n && e1.d === v.q.d, `valor invariante ${division}/${numero}/${resta}`);
}

/* ===== 13. conCifras con la parte entera más larga que las cifras (corrección de 9A) ===== */
const cif2 = [['1234', 2, '1.200'], ['1234', 3, '1.230'], ['15678', 2, '16.000'], ['15678', 3, '15.700'], ['9996', 2, '10.000'], ['-1234', 2, '−1.200'], ['999999', 3, '1,00 × 10⁶'], ['123456', 3, '123.000'], ['99,96', 3, '100'], ['1500', 2, '1.500'], ['1250', 2, '1.300']];
for (const [t, c, e] of cif2) igual(N.conCifras(N.leerDecimal(t).q, c), e, `conCifras(${t}, ${c})`);
igual(txt(N.cociente(N.dato('2468'), N.dato('2')), { cifras: 2 }), '2.468 / 2 = 1.200', 'cifras 2 en una división que da 1234');

/* ===== 14. unidadFinal: unidades equivalentes (V/Ω = A) solo cambian lo que se escribe ===== */
{
  const I = N.cociente(N.dato('6', 'V'), N.dato('24', 'Ω'));
  igual(txt(I, {}, 2), '6 V / 24 Ω = 0,25 V / Ω', 'sin unidadFinal sale V/Ω');
  const e = N.ecuacion(I, O({}), { d: 2, unidadFinal: 'A' });
  igual(N.aTexto(e.arbol.c), '6 V / 24 Ω = 0,25 A', 'con unidadFinal sale A');
  ok(e.valor.q.n === 1n && e.valor.q.d === 4n, 'unidadFinal no cambia el valor');
}

console.log(`${bien} bien · ${mal} mal · total ${bien + mal}`);
process.exit(mal ? 1 : 0);
