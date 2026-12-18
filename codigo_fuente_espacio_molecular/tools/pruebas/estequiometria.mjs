// Cuentas de “Estequiometría” (OA 20): fórmulas, masas molares, mol, limitante, rendimiento y fotosíntesis.
//   node --no-warnings tools/pruebas/estequiometria.mjs
import * as E from '../../src/modos/escenas/estequio_calc.js';
import * as D from '../../src/modos/escenas/estequio_datos.js';
import { MOLECULAS } from '../../src/data/moleculas.js';
import { ELEMENTOS } from '../../src/data/elementos.js';
import { OAS, buscarOA } from '../../src/curriculo.js';

let mal = 0;
const comprobar = (nombre, ok, detalle = '') => { if (!ok) mal++; console.log(`${ok ? 'bien' : 'MAL '} ${nombre}${ok ? '' : ` → ${detalle}`}`); };
const igual = (nombre, a, b) => comprobar(`${nombre} = ${b}`, a === b, String(a));
const cerca = (nombre, a, b, d = 5e-4) => comprobar(`${nombre} = ${b}`, Math.abs(a - b) <= d, String(a));
const error = (nombre, f, codigo) => { let c = 'sin error'; try { f(); } catch (e) { c = e.codigo || e.message; } igual(nombre, c, codigo); };
const { cifra, cientifica, masaMolar, ErrorQuimico } = E;

/* ---------- 1. lector de fórmulas ---------- */
for (const [f, v] of [['H2O', 'H2 O1'], ['Ca(OH)2', 'Ca1 O2 H2'], ['Ca(OH)₂', 'Ca1 O2 H2'], ['Al2(SO4)3', 'Al2 S3 O12'], ['Al₂(SO₄)₃', 'Al2 S3 O12'],
  ['(NH4)2SO4', 'N2 H8 S1 O4'], ['CH3COOH', 'C2 H4 O2'], ['CuSO4·5H2O', 'Cu1 S1 O9 H10'], ['CuSO4*5H2O', 'Cu1 S1 O9 H10'], ['Fe4(Fe(CN)6)3', 'Fe7 C18 N18'], ['CO', 'C1 O1'], ['Co', 'Co1'], ['H2 O', 'H2 O1']]) {
  igual(`leer ${f}`, Object.entries(E.leerFormula(f)).map(([s, n]) => s + n).join(' '), v);
}
for (const [f, c] of [['', 'vacia'], ['2H2O', 'coeficiente'], ['co2', 'minuscula'], ['Xx2', 'elemento'], ['J2', 'elemento'], ['Ca(OH2', 'parentesis'], ['CaOH)2', 'parentesis'], ['Ca()2', 'parentesis'], ['H0', 'subindice'], ['H02', 'subindice'], ['Na+', 'caracter'], ['CuSO4·', 'vacia']]) {
  error(`“${f}” se rechaza`, () => E.leerFormula(f), c);
}
error('una fórmula que no es texto se rechaza', () => E.leerFormula(null), 'vacia');
comprobar('los errores son ErrorQuimico y dicen dónde', (() => { try { E.leerFormula('Ca(OH2'); } catch (e) { return e instanceof ErrorQuimico && e.pos === 2; } return false; })());
igual('escribir Al2(SO4)3', E.txFormula('Al2(SO4)3'), 'Al₂(SO₄)₃');
igual('escribir el hidrato (el 5 no es subíndice)', E.txFormula('CuSO4·5H2O'), 'CuSO₄·5H₂O');

/* ---------- 2. masas molares (tres decimales: exactas con las masas de la Tabla) ---------- */
for (const [f, m] of Object.entries({ H2: 2.016, N2: 28.014, O2: 31.998, H2O: 18.015, CO2: 44.009, CO: 28.01, NH3: 17.031, CH4: 16.043, C6H12O6: 180.156, NaCl: 58.44, SO3: 80.057, H2SO4: 98.072,
  CaCO3: 100.086, 'Ca(OH)2': 74.092, 'Mg(OH)2': 58.319, 'Al2(SO4)3': 342.132, CuSO4: 159.602, 'CuSO4·5H2O': 249.677, ZnSO4: 161.436, Cu: 63.546, Zn: 65.38, C12H22O11: 342.297, 'CO(NH2)2': 60.056 })) cerca(`M(${f})`, masaMolar(f), m, 1e-9);
const Q = Object.fromEntries(ELEMENTOS.map((e) => [e.s, e.m]));
const neutras = MOLECULAS.filter((m) => !/[⁺⁻]/.test(m.f));
comprobar(`las ${neutras.length} moléculas neutras de la biblioteca dan la misma masa que sus átomos`, neutras.length === 108 && neutras.every((m) => Math.abs(masaMolar(m.f) - m.at.reduce((a, [s]) => a + Q[s], 0)) < 1e-9));
for (const [f, p] of [['H2O', 'H 11,2 O 88,8'], ['CO2', 'C 27,3 O 72,7'], ['NH3', 'N 82,2 H 17,8'], ['NaCl', 'Na 39,3 Cl 60,7'], ['CaCO3', 'Ca 40,0 C 12,0 O 48,0'], ['Ca(OH)2', 'Ca 54,1 O 43,2 H 2,7'], ['C6H12O6', 'C 40,0 H 6,7 O 53,3'], ['Al2(SO4)3', 'Al 15,8 S 28,1 O 56,1']]) {
  igual(`composición de ${f}`, E.desglose(f).map((x) => `${x.s} ${cifra(x.pct, 1)}`).join(' '), p);
  igual(`composición de ${f}: suma`, cifra(E.desglose(f).reduce((a, x) => a + E.redondear(x.pct, 1), 0), 1), '100,0');
}

/* ---------- 3. masa ↔ mol ↔ partículas ---------- */
igual('1 mol', cientifica(E.particulasDeMol(1)), '6,022 × 10²³');
igual('2 mol', cientifica(E.particulasDeMol(2)), '1,204 × 10²⁴');
igual('36 g de agua, mol', cifra(E.molDeMasa(36, 'H2O'), 3), '1,998');
igual('36 g de agua, moléculas', cientifica(E.particulasDeMol(E.molDeMasa(36, 'H2O'))), '1,203 × 10²⁴');
igual('1 mol de agua, átomos de H', cientifica(E.atomosDeMol(1, 'H2O', 'H')), '1,204 × 10²⁴');
igual('1 mol de agua, átomos en total', cientifica(E.atomosDeMol(1, 'H2O')), '1,807 × 10²⁴');
igual('0,5 mol de glucosa', `${cifra(E.masaDeMol(0.5, 'C6H12O6'))} g`, '90,08 g');
igual('3,011 × 10²³ moléculas de CO₂', `${cifra(E.molDeParticulas(3.011e23), 3)} mol · ${cifra(E.masaDeMol(E.molDeParticulas(3.011e23), 'CO2'))} g`, '0,500 mol · 22,00 g');
igual('0 g son 0 partículas', cientifica(E.particulasDeMol(E.molDeMasa(0, 'H2O'))), '0');
for (const f of ['H2O', 'C6H12O6', 'Al2(SO4)3']) comprobar(`ida y vuelta en ${f}`, [0, 0.05, 1, 36, 250].every((g) => Math.abs(E.masaDeMol(E.molDeParticulas(E.particulasDeMol(E.molDeMasa(g, f))), f) - g) < 1e-9));
error('masa negativa', () => E.molDeMasa(-1, 'H2O'), 'negativo');
error('masa que no es número', () => E.molDeMasa(NaN, 'H2O'), 'numero');

/* ---------- 4. ecuaciones, mol a mol y masa a masa ---------- */
for (const [id, total] of Object.entries({ agua: 36.03, amoniaco: 34.062, sulfurico: 98.072, fotosintesis: 372.144, cobre: 224.982 })) {
  const ec = D.ECS[id], m = E.masasDeEcuacion(ec), s = (l) => l.reduce((a, x) => a + x, 0);
  comprobar(`${E.txEcuacion(ec)} está balanceada y conserva ${cifra(total, 3)} g`, E.balance(ec).ok && Math.abs(s(m.r) - total) < 1e-9 && Math.abs(s(m.p) - total) < 1e-9, `${s(m.r)} ${s(m.p)}`);
}
comprobar('una ecuación sin balancear se detecta', !E.balance({ r: [['H2', 1], ['O2', 1]], p: [['H2O', 1]] }).ok);
error('una sustancia que no está en la ecuación', () => E.molAMol(D.ECS.agua, 'CO2', 1, 'H2O'), 'especie');
cerca('2 mol de N₂ → mol de NH₃', E.molAMol(D.ECS.amoniaco, 'N2', 2, 'NH3'), 4, 1e-12);
cerca('2 mol de N₂ → mol de H₂', E.molAMol(D.ECS.amoniaco, 'N2', 2, 'H2'), 6, 1e-12);
for (const [ec, de, g, a, r] of [['agua', 'H2', 4, 'H2O', '35,74'], ['agua', 'H2', 4, 'O2', '31,74'], ['amoniaco', 'N2', 14, 'NH3', '17,02'], ['amoniaco', 'N2', 14, 'H2', '3,02'], ['amoniaco', 'NH3', 34, 'H2', '6,04'],
  ['sulfurico', 'SO3', 40, 'H2SO4', '49,00'], ['fotosintesis', 'CO2', 44, 'C6H12O6', '30,02'], ['fotosintesis', 'C6H12O6', 90, 'CO2', '131,91'], ['fotosintesis', 'C6H12O6', 90, 'H2O', '54,00'], ['fotosintesis', 'C6H12O6', 90, 'O2', '95,91']]) {
  igual(`${g} g de ${de} → g de ${a}`, cifra(E.masaAMasa(D.ECS[ec], de, g, a)), r);
}

/* ---------- 5. reactivo limitante ---------- */
const lim = (ec, g) => { const x = E.limitante(D.ECS[ec], g); return `${x.estado} · limita ${x.limitante.join('+') || '—'} · forma ${x.forma.map((q) => `${cifra(q.g)} ${q.f}`).join(' ')} · sobra ${x.sobra.map((q) => `${cifra(q.g)} ${q.f}`).join(' ')}`; };
igual('28 g N₂ + 3 g H₂', lim('amoniaco', { N2: 28, H2: 3 }), 'sobra · limita H2 · forma 16,90 NH3 · sobra 14,10 N2 0,00 H2');
igual('14 g N₂ + 6 g H₂', lim('amoniaco', { N2: 14, H2: 6 }), 'sobra · limita N2 · forma 17,02 NH3 · sobra 0,00 N2 2,98 H2');
igual('10 g N₂ + 10 g H₂ (misma masa)', lim('amoniaco', { N2: 10, H2: 10 }), 'sobra · limita N2 · forma 12,16 NH3 · sobra 0,00 N2 7,84 H2');
igual('1 mol N₂ + 3 mol H₂ (exacta)', lim('amoniaco', { N2: masaMolar('N2'), H2: 3 * masaMolar('H2') }), 'exacta · limita — · forma 34,06 NH3 · sobra 0,00 N2 0,00 H2');
igual('28 g N₂ + 6 g H₂ (casi exacta)', lim('amoniaco', { N2: 28, H2: 6 }), 'casi · limita H2 · forma 33,79 NH3 · sobra 0,21 N2 0,00 H2');
igual('0 g de N₂', lim('amoniaco', { N2: 0, H2: 6 }), 'nada · limita N2 · forma 0,00 NH3 · sobra 0,00 N2 6,00 H2');
igual('0 g de H₂', lim('amoniaco', { N2: 28, H2: 0 }), 'nada · limita H2 · forma 0,00 NH3 · sobra 28,00 N2 0,00 H2');
igual('0 g de los dos', lim('amoniaco', { N2: 0, H2: 0 }), 'nada · limita N2+H2 · forma 0,00 NH3 · sobra 0,00 N2 0,00 H2');
igual('4 g H₂ + 16 g O₂', lim('agua', { H2: 4, O2: 16 }), 'sobra · limita O2 · forma 18,02 H2O · sobra 1,98 H2 0,00 O2');
igual('fotosíntesis con 44 g CO₂ + 10 g H₂O', lim('fotosintesis', { CO2: 44, H2O: 10 }), 'sobra · limita H2O · forma 16,67 C6H12O6 17,76 O2 · sobra 19,57 CO2 0,00 H2O');
error('gramos negativos', () => E.limitante(D.ECS.amoniaco, { N2: -1, H2: 3 }), 'negativo');
{ // al azar, con semilla: la masa no cambia, nada queda negativo y siempre se acaba algún reactivo
  let s = 12345, fallas = 0;
  const azar = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 5000; i++) for (const ec of Object.values(D.ECS)) {
    const x = E.limitante(ec, Object.fromEntries(ec.r.map(([f]) => [f, Math.round(azar() * 5000) / 10])));
    if (Math.abs(x.masaInicial - x.masaFinal) > 1e-9 * Math.max(1, x.masaInicial) || x.sobra.some((q) => q.g < 0) || !x.sobra.some((q) => q.g === 0)) fallas++;
  }
  igual('25.000 mezclas al azar: fallas', fallas, 0);
  let no = 0;
  for (let i = 1; i <= 1000; i++) for (const ec of Object.values(D.ECS)) if (E.limitante(ec, Object.fromEntries(ec.r.map(([f, c]) => [f, (i / 100) * c * masaMolar(f)]))).estado !== 'exacta') no++;
  igual('5.000 mezclas exactas: no reconocidas', no, 0);
}
{ // con moléculas: los botones de la escena nunca dejan dos sobrantes a la vez
  let dobles = 0;
  for (const n of [1, 2, 3, 4]) for (const k of [3, 6, 9, 12]) if (Object.values(E.limitanteEnteros(D.ECS.amoniaco, { N2: n, H2: k }).sobra).filter(Boolean).length > 1) dobles++;
  igual('N₂ 1–4 con H₂ 3–12: casos con dos sobrantes', dobles, 0);
  const t = (n, k) => { const x = E.limitanteEnteros(D.ECS.amoniaco, { N2: n, H2: k }); return `${x.forma.NH3} NH3, sobran ${x.sobra.N2} N2 y ${x.sobra.H2} H2, limita ${x.limitante.join('+') || '—'}`; };
  igual('3 N₂ + 6 H₂', t(3, 6), '4 NH3, sobran 1 N2 y 0 H2, limita H2');
  igual('1 N₂ + 9 H₂', t(1, 9), '2 NH3, sobran 0 N2 y 6 H2, limita N2');
  igual('2 N₂ + 6 H₂', t(2, 6), '4 NH3, sobran 0 N2 y 0 H2, limita —');
  igual('0 N₂ + 6 H₂', t(0, 6), '0 NH3, sobran 0 N2 y 6 H2, limita N2');
}

/* ---------- 6. rendimiento ---------- */
const teo = D.cobreTeorico();
igual('cobre teórico de 10 g de CuSO₄·5H₂O', cifra(teo), '2,55');
cerca('cobre teórico sin redondear', teo, 2.5451, 5e-5);
igual('zinc mínimo (se ponen 3,0 g)', cifra(E.molDeMasa(D.SAL.g, D.SAL.f) * masaMolar('Zn')), '2,62');
comprobar('el zinc está en exceso', D.SAL.zinc > E.molDeMasa(D.SAL.g, D.SAL.f) * masaMolar('Zn'));
igual('si se usara la fórmula sin agua (error)', cifra(E.masaAMasa(D.ECS.cobre, 'CuSO4', 10, 'Cu')), '3,98');
for (const [op, r] of [[{ filtrado: 'cuidado', seco: true }, '2,3 g 90,4 % posible'], [{ filtrado: 'pierde', seco: true }, '2,0 g 78,6 % posible'], [{ filtrado: 'cuidado', seco: false }, '2,9 g 113,9 % imposible'], [{ filtrado: 'pierde', seco: false }, '2,6 g 102,2 % imposible']]) {
  const g = D.cobrePesado(op), y = E.rendimiento(g, teo);
  igual(`cobre ${op.filtrado}${op.seco ? ' seco' : ' húmedo'}`, `${cifra(g, 1)} g ${cifra(y.pct, 1)} % ${y.estado}`, r);
}
igual('0 g obtenidos', E.rendimiento(0, 2).pct, 0);
igual('igual al teórico', E.rendimiento(2, 2).pct, 100);
igual('100,5 % es redondeo de la balanza', E.rendimiento(2.01, 2).estado, 'redondeo');
igual('101,5 % ya es imposible', E.rendimiento(2.03, 2).estado, 'imposible');
error('masa obtenida negativa', () => E.rendimiento(-1, 2), 'negativo');
error('masa teórica 0', () => E.rendimiento(1, 0), 'sinTeorico');
error('masa teórica negativa', () => E.rendimiento(1, -1), 'negativo');

/* ---------- 7. fotosíntesis: lo que entra es igual a lo que sale ---------- */
for (const [n, t] of [[1, '44,01 + 18,02 → 30,03 + 32,00 · total 62,02'], [3, '132,03 + 54,05 → 90,08 + 95,99 · total 186,07'], [6, '264,05 + 108,09 → 180,16 + 191,99 · total 372,14']]) {
  const g = E.masaDeMol(n, 'CO2'), [w, c6, o] = ['H2O', 'C6H12O6', 'O2'].map((f) => E.masaAMasa(D.ECS.fotosintesis, 'CO2', g, f));
  comprobar(`${n} mol de CO₂: entra = sale`, Math.abs(g + w - c6 - o) < 1e-9);
  igual(`${n} mol de CO₂`, `${cifra(g)} + ${cifra(w)} → ${cifra(c6)} + ${cifra(o)} · total ${cifra(g + w)}`, t);
}
{ // la suma de lo redondeado puede diferir en 0,01: no es materia nueva
  const m = E.masasDeEcuacion(D.ECS.fotosintesis);
  igual('reactantes, desfase al redondear', E.cuadre(m.r).desfase, 0);
  igual('productos, desfase al redondear', E.cuadre(m.p).desfase, 0.01);
  igual('con tres decimales no hay desfase', E.cuadre(m.p, 3).desfase, 0);
}

/* ---------- 8. números escritos y tolerancia ---------- */
for (const [t, v] of [['18,02', 18.02], ['18.02', 18.02], ['1.234,5', 1234.5], ['1,234.5', 1234.5], [' 17 ', 17], ['3,', 3], ['−3', -3]]) igual(`leer “${t}”`, E.leerNumero(t), v);
for (const t of ['', 'abc', '1,2,3', '1e5', '12.34,5', '17 g']) comprobar(`“${t}” no es un número`, Number.isNaN(E.leerNumero(t)));
igual('miles igual que el resto de la app (es-CL)', cifra(1028.414), (1028.41).toLocaleString('es-CL'));
for (const [s, v] of [['Fe', '55,85'], ['Mg', '24,31'], ['Yb', '173,05']]) igual(`${s} con dos decimales`, cifra(Q[s]), v); // toFixed da 55,84 · 24,30 · 173,04
igual('sin cero negativo', cifra(-0.001), '0,00');
const ESCOLAR = { H: 1, C: 12, N: 14, O: 16, Na: 23, Mg: 24, Al: 27, S: 32, Cl: 35.5, Ca: 40, Fe: 56, Cu: 63.5, Zn: 65.4 };
const escolar = (f) => Object.entries(E.leerFormula(f)).reduce((a, [s, n]) => a + n * ESCOLAR[s], 0);
comprobar('se aceptan las masas molares con masas escolares', ['H2', 'N2', 'O2', 'H2O', 'CO2', 'NH3', 'C6H12O6', 'NaCl', 'SO3', 'H2SO4', 'CaCO3', 'Ca(OH)2', 'Al2(SO4)3', 'CuSO4·5H2O', 'Mg', 'Fe'].every((f) => E.coincide(escolar(f), masaMolar(f))));
for (const ej of Object.values(D.EJERCICIOS).flat()) {
  const { correcto, trampas } = D.resolver(ej), e = D.ECS[ej.ec], c = (f) => [...e.r, ...e.p].find((x) => x[0] === f)[1];
  const conEscolares = ((ej.g / escolar(ej.de)) / c(ej.de)) * c(ej.a) * escolar(ej.a);
  igual(`${ej.id}: con masas escolares (${cifra(conEscolares)}) está bien`, E.diagnostico(conEscolares, correcto, trampas), 'bien');
  for (const t of trampas) if (!E.coincide(t.valor, correcto)) igual(`${ej.id}: ${cifra(t.valor)} se reconoce`, E.diagnostico(t.valor, correcto, trampas), t.id);
}
igual('respuesta vacía', E.diagnostico(E.leerNumero(''), 17), 'ilegible');
igual('respuesta negativa', E.diagnostico(-17, 17), 'negativo');
igual('respuesta redondeada muy pronto', E.diagnostico(16.2, 17.02), 'redondeo');
comprobar('si lo correcto es 0, 0,1 no sirve', E.coincide(0, 0) && !E.coincide(0.1, 0));

/* ---------- 9. datos de las escenas ---------- */
comprobar('masa molar: la cantidad correcta está entre las tres opciones', D.OBJETIVOS.every((o) => { const c = E.leerFormula(o.f); return Object.keys(c).join() === Object.keys(o.op).join() && Object.entries(o.op).every(([s, l]) => l.length === 3 && new Set(l).size === 3 && l.includes(c[s]) && D.TABLA_CHICA.includes(s)); }));
for (const [f, v] of [['C', '5,3'], ['H2O', '18,1'], ['NaCl', '27,0'], ['C12H22O11', '215,7'], ['Al', '10,0'], ['Cu', '7,1']]) igual(`volumen de 1 mol de ${f} (cm³)`, cifra(D.volumenMolar(D.MUESTRAS.find((m) => m.f === f)), 1), v);

/* ---------- 10. currículum y buscador ---------- */
const oa = OAS.find((o) => o.id === '1m-20');
igual('secciones del OA 20', oa.secciones.map((s) => s.filter(Boolean).join('-')).join(' '), 'estequiometria-mol estequiometria-molar estequiometria-proporciones estequiometria-limitante estequiometria-rendimiento estequiometria-fotosintesis estequiometria-formula reacciones modelos-leyes modelos-dalton');
for (const q of ['mol', 'docena quimica', 'masa molar', 'reactivo limitante', 'limitnte', 'exceso', 'rendimiento', 'avogrado', 'fotosintesis', 'amoniaco', 'lluvia acida', 'receta', 'co2', 'OA 20']) comprobar(`buscar “${q}” encuentra el OA 20`, buscarOA(q).some((o) => o.id === '1m-20'), buscarOA(q).map((o) => o.id).join(' ') || 'nada');

console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
