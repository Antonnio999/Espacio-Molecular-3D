// Las moléculas que se arman paso a paso en Enlace químico: electrones de valencia, enlaces, octeto o dueto, cargas y forma.
// Se revisan dos veces: con las cuentas de enlace_formacion.js y armándolas de verdad con el motor de la app (mundo.js).
import { THREE, mundoNuevo, quimica } from './sin-navegador.mjs';
const { FORMACION, CATEGORIAS, cuentaFinal, totales, frases, revisarMolecula, deFormula } = await import('../../src/enlace_formacion.js');
const { EL, esMetal, esNoble, porZ, configuracion, porNivel, contar, formulaTexto, tipoEnlace, nombreDe } = quimica;

let bien = 0; const mal = [];
const es = (ok, que) => { if (ok) bien++; else mal.push(que); };
const suma = (L) => L.reduce((a, b) => a + b, 0);

// 1. están las tres categorías completas, sin repetir números ni fórmulas
const PIDE = { homo: ['H₂', 'Cl₂', 'O₂', 'N₂'], bin: ['H₂O', 'CO₂', 'NH₃', 'CH₄', 'HCl', 'NaCl', 'MgO'], ter: ['HCN', 'NaOH', 'CH₃OH', 'H₂CO₃'] };
for (const [cat, L] of Object.entries(PIDE)) for (const f of L) es(deFormula(f) && deFormula(f).cat === cat, `falta ${f} en «${CATEGORIAS[cat].t}»`);
for (const sec of ['covalente', 'ionico']) { const ids = FORMACION.filter((m) => m.sec === sec).map((m) => m.id); es(new Set(ids).size === ids.length, `${sec}: números repetidos`); }
es(new Set(FORMACION.map((m) => m.f)).size === FORMACION.length, 'hay fórmulas repetidas');
// los pares y electrones de cada una, escritos aparte (no salen de las mismas cuentas)
const PARES = { 'H₂': 1, 'Cl₂': 1, 'O₂': 2, 'N₂': 3, 'H₂O': 2, 'CO₂': 4, 'NH₃': 3, 'CH₄': 4, HCl: 1, HCN: 4, 'CH₃OH': 5, 'H₂CO₃': 6, NaOH: 1 };
const PASAN = { NaCl: 1, KBr: 1, MgO: 2, 'CaCl₂': 2, 'Na₂O': 2, 'Al₂O₃': 6, NaOH: 1 };
const VALENCIA = { H: 1, C: 4, N: 5, O: 6, Cl: 7, Br: 7, Na: 1, K: 1, Mg: 2, Ca: 2, Al: 3 };
// ángulo del átomo central, en grados
const ANGULO = { 'H₂O': 104.5, 'CO₂': 180, 'NH₃': 107, 'CH₄': 109.5, HCN: 180, 'CH₃OH': 109.5, 'H₂CO₃': 120 };

for (const m of FORMACION) {
  for (const p of revisarMolecula(m)) mal.push(p);
  const C = cuentaFinal(m), T = totales(m);
  es(T.pares === (PARES[m.f] || 0) && T.pasan === (PASAN[m.f] || 0), `${m.f}: ${T.pares} pares y ${T.pasan} electrones que pasan`);
  es(formulaTexto(contar(m.at)) === formulaTexto(contar(m.f.replace(/[₀-₉]/g, (d) => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)).match(/[A-Z][a-z]?\d*/g).flatMap((t) => Array(+(t.match(/\d+/) || [1])[0]).fill(t.replace(/\d/g, ''))))), `${m.f}: los átomos no calzan con la fórmula`);
  C.forEach((c, i) => {
    es(c.ve === VALENCIA[c.s], `${m.f}: ${c.s} con ${c.ve} electrones de valencia`);
    es(c.tiene === (c.s === 'H' ? 2 : 8), `${m.f}: ${c.s} (${i}) queda con ${c.tiene}`);
    // los iones de un compuesto solo iónico quedan con los electrones de un gas noble, nivel por nivel
    if (!T.pares) { const ne = EL[c.s].z - c.q, N = porZ(ne); es(N && esNoble(N.s) && porNivel(configuracion(ne)).filter(Boolean).pop() === 8, `${m.f}: ${c.s} con carga ${c.q} no queda como un gas noble`); }
  });
  es(suma(C.map((c) => c.q)) === 0, `${m.f}: no es neutra`);
  // los electrones no aparecen ni desaparecen
  es(suma(C.map((c) => c.ve)) === suma(C.map((c) => c.ve + c.recibe - c.cede)), `${m.f}: cambia el total de electrones`);
  // polar o apolar según la tabla de la app
  if (m.cat === 'homo') es(tipoEnlace(...m.at).tipo === 'apolar', `${m.f}: dos átomos iguales es apolar`);

  // 2. armada con el motor de la app, enlace por enlace y en el mismo orden
  const w = mundoNuevo(), n = m.at.length;
  const A = m.at.map((s, i) => w.agregarAtomo(s, new THREE.Vector3(...(m.pos ? m.pos[i] : [Math.cos((i / n) * 6.283) * 4, Math.sin((i / n) * 6.283) * 3]), 0)));
  for (const [i, j, o, t] of m.en) for (let k = 0; k < o; k++) {
    const r = w.enlazar(A[i], A[j], { guardar: false, colocar: k === 0 && !(m.f === 'Al₂O₃'), efecto: false });
    es(r.ok && r.enlace.t === t, `${m.f}: el motor no deja unir ${m.at[i]} y ${m.at[j]}${r.ok ? '' : `: ${r.msg}`}`);
  }
  w._recomponer();
  A.forEach((a, i) => {
    const e = w.electrones(a), c = C[i];
    es(e.libres === 0, `${m.f}: a ${a.s} (${i}) le quedan ${e.libres} electrones sin pareja`);
    es(e.q === c.q && e.cov === c.pares, `${m.f}: ${a.s} (${i}) con carga ${e.q} y ${e.cov} pares; deben ser ${c.q} y ${c.pares}`);
    if (!esMetal(a.s)) es(2 * e.lp + 2 * e.cov === c.tiene, `${m.f}: ${a.s} (${i}) tiene ${e.lp} pares libres y ${e.cov} compartidos`);
  });
  es(w.comps.length === 1 && w.comps[0].carga === 0, `${m.f}: queda en ${w.comps.length} partes`);
  if (ANGULO[m.f]) {
    for (let k = 0; k < 400; k++) w._relajar(w.comps[0], 4);
    const v = A[0].enl.map((e) => (e.a === A[0] ? e.b : e.a).p.clone().sub(A[0].p));
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const g = THREE.MathUtils.radToDeg(v[i].angleTo(v[j])); es(Math.abs(g - ANGULO[m.f]) < 3.5, `${m.f}: ángulo de ${g.toFixed(1)}° y debe ser ${ANGULO[m.f]}°`); }
  }
  // 3. las frases dicen lo mismo que las cuentas
  const F = frases(m);
  for (const c of C) es(new RegExp(`(al|a cada) ${c.s} le (falta|sobra)n? ${c.cede ? c.ve : c.meta - c.ve} e⁻`, 'i').test(F.antes), `${m.f}: «${F.antes}» no cuenta bien al ${c.s}`);
  if (T.pares) for (const c of C.filter((x) => !x.cede)) es(new RegExp(`(el|cada) ${c.s} cuenta ${c.tiene} e⁻ \\(${c.s === 'H' ? 'dueto' : 'octeto'}\\)`, 'i').test(F.fin), `${m.f}: «${F.fin}» no dice cómo queda ${c.s}`);
  es(Object.values(F).every((t) => (typeof t === 'function' ? t(1, 'Na', 'Cl', 1) : t).length <= 110), `${m.f}: frase demasiado larga`);
}
const dice = (f, k, t) => es(frases(deFormula(f))[k] === t, `${f}: «${frases(deFormula(f))[k]}» y debe decir «${t}»`);
dice('H₂O', 'antes', 'Al O le faltan 2 e⁻ y a cada H le falta 1 e⁻.');
dice('H₂O', 'fin', 'El O cuenta 8 e⁻ (octeto) y cada H cuenta 2 e⁻ (dueto).');
dice('NaCl', 'antes', 'Al Na le sobra 1 e⁻ y al Cl le falta 1 e⁻.');
dice('NaCl', 'iones', 'Quedan los iones Na⁺ y Cl⁻.');
dice('Al₂O₃', 'iones', 'Quedan los iones 2 Al³⁺ y 3 O²⁻.');
dice('NaOH', 'iones', 'Quedan los iones Na⁺ y OH⁻.');
dice('NaOH', 'fin', 'El O cuenta 8 e⁻ (octeto), el H cuenta 2 e⁻ (dueto) y el Na queda como Na⁺.');

if (mal.length) { console.error(`✗ enlaces-formacion: ${mal.length} fallas\n  ` + mal.slice(0, 30).join('\n  ')); process.exit(1); }
console.log(`✓ enlaces-formacion: ${bien} casos · ${FORMACION.map((m) => m.f).join(', ')}`);
