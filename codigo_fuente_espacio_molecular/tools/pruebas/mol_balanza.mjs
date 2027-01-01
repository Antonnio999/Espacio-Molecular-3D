// D1 «Balanza de 1 mol, lado a lado» (1.7.0): masas, volúmenes y partículas de las 7 muestras, los cubos a escala y hacia dónde baja cada plato.
//   node --no-warnings tools/pruebas/mol_balanza.mjs
import { THREE } from './sin-navegador.mjs';
import fs from 'node:fs';
import { MUESTRAS } from '../../src/modos/escenas/estequio_datos.js';
import { masaMolar, NA } from '../../src/modos/escenas/estequio_calc.js';
import { POR_CM, CUBO, MAX_MOL, GIRO, PARTES, muestra, gramosDe, ladoDe, pesar, masaComun, errorDe, vaiven, sumaDe, molTexto, cuentaDe } from '../../src/modos/escenas/mol_balanza_calc.js';
import { ERRORES, CORTOS, cubo } from '../../src/modos/escenas/mol_balanza.js';
import { taller } from '../../src/modos/escenas/taller.js';
import { fallasDeErrores, consecuencia } from '../../src/modos/escenas/kit_errores.js';
import { FUENTES, ADEMAS } from '../../src/fichas_docente/fuentes.js';

let mal = 0, n = 0;
const ok = (que, v, extra = '') => { n++; if (!v) { mal++; console.log(`MAL  ${que}${extra !== '' ? `  → ${extra}` : ''}`); } }, cerca = (a, b, t) => Math.abs(a - b) <= t;

/* ---------- las 7 muestras: gramos y cm³ de 1 mol, como en el plan ---------- */
const PLAN = { H2O: [18.0, 18], NaCl: [58.4, 27], C: [12.0, 5.3], Fe: [55.8, 7.1], Cu: [63.5, 7.1], Al: [27.0, 10.0], C12H22O11: [342.3, 216] };
ok('son las 7 del plan y todas tienen nombre corto', MUESTRAS.length === 7 && Object.keys(PLAN).every((f) => muestra(f) && CORTOS[f]), MUESTRAS.map((m) => m.f).join());
for (const [f, [g, cm3]] of Object.entries(PLAN)) { const e = pesar({ f: [f, 'H2O'], g: [gramosDe(f, 1), 18] }).lados[0]; ok(`${f}: 1 mol son ${g} g y ${cm3} cm³`, cerca(e.g, g, 0.06) && cerca(e.cm3, cm3, cm3 * 0.015), `${e.g} ${e.cm3}`); ok(`${f}: 1 mol tiene 6,022 × 10²³ partículas`, cerca(e.N / NA, 1, 1e-12) && cerca(NA / 6.02214076e23, 1, 1e-4), String(e.N)); }
const escena = fs.readFileSync(new URL('../../src/modos/escenas/mol_balanza.js', import.meta.url), 'utf8');
ok('la página dice el valor exacto del SI con su fuente', escena.includes('6,02214076 × 10²³') && escena.includes('BIPM'));

/* ---------- la densidad del hierro: el número de la tabla del NIST y su fuente a la vista ---------- */
const datos = fs.readFileSync(new URL('../../src/modos/escenas/estequio_datos.js', import.meta.url), 'utf8');
ok('hierro: 7,874 g/cm³, 55,845 g/mol y 7,09 cm³ por mol', muestra('Fe').d === 7.874 && cerca(masaMolar('Fe'), 55.845, 1e-6) && cerca(masaMolar('Fe') / 7.874, 7.09, 0.005));
ok('hierro: la fuente está en el comentario del dato, con su año', /NIST/.test(datos) && /2004/.test(datos) && /Hubbell/.test(datos));
ok('hierro: y en la bibliografía de las dos fichas', /NIST/.test(FUENTES.hubbell04.r) && /2004/.test(FUENTES.hubbell04.r) && ['mol', 'molar'].every((k) => ['hubbell04', 'bipm', 'ciaaw'].every((q) => ADEMAS[`estequiometria-${k}`].includes(q))));

/* ---------- los cubos de la escena: el volumen que se dibuja contra el real, con menos de 1 % de error ---------- */
{
  const G = new THREE.Group(), tl = taller(G), cajas = {};
  for (const m of MUESTRAS) { const g = cubo(tl, m, G), malla = g.children[0]; malla.geometry.computeBoundingBox(); const b = malla.geometry.boundingBox; cajas[m.f] = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]; }
  let peor = 0;
  for (const f of Object.keys(PLAN)) for (const mol of [0.5, 1, 2]) { const lado = ladoDe(f, gramosDe(f, mol)), [a, b, c] = cajas[f].map((x) => (x * lado) / POR_CM), real = gramosDe(f, mol) / muestra(f).d; peor = Math.max(peor, Math.abs((a * b * c) / real - 1)); }
  ok('el volumen dibujado es el real en las 7 muestras, con ½, 1 y 2 mol', peor < 0.01, `${(peor * 100).toFixed(3)} %`);
  tl.salir(); console.log(`Cubos a escala: el peor error es ${(peor * 100).toFixed(3)} %`);
}

/* ---------- mismo número: las 21 parejas ---------- */
const F = Object.keys(PLAN);
for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) for (const mol of [0.5, 1, 2]) {
  const f = [F[i], F[j]], e = pesar({ f, g: f.map((q) => gramosDe(q, mol)) }), pesado = gramosDe(f[0], 1) > gramosDe(f[1], 1) ? 0 : 1;
  ok(`${f} con ${mol} mol: 125 y 125 partículas, y baja el que pesa más`, e.igualNumero && !e.igualMasa && e.lados.every((q) => q.bolas === CUBO) && e.baja === pesado && Math.sign(e.giro) === (pesado ? 1 : -1) && Math.abs(e.giro) <= GIRO && !e.error);
  const inv = pesar({ f: [...f].reverse(), g: [...f].reverse().map((q) => gramosDe(q, mol)) }); ok(`${f}: al revés es el espejo`, inv.baja === 1 - e.baja && cerca(inv.giro, -e.giro, 1e-12));
}
/* ---------- misma masa: la balanza queda pareja y el número ya no es el mismo ---------- */
for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) {
  const f = [F[i], F[j]], m = masaComun(f), e = pesar({ f, g: [m, m] }), liviana = masaMolar(f[0]) < masaMolar(f[1]) ? 0 : 1;
  ok(`${f} con la misma masa: pareja, hay más de la que pesa menos y se reconoce el error`, e.igualMasa && e.baja === null && e.giro === 0 && !e.igualNumero && e.lados[liviana].bolas === CUBO && e.lados[1 - liviana].bolas < CUBO && e.error === 'igual-masa' && e.lados.every((q) => q.n <= MAX_MOL + 1e-9), `${m} ${e.lados.map((q) => q.bolas)}`);
  ok(`${f}: las bolitas guardan la razón de partículas`, cerca(e.lados[1 - liviana].bolas / CUBO, e.lados[1 - liviana].N / e.lados[liviana].N, 0.5 / CUBO + 1e-9));
}
ok('27,9 g de hierro y 31,8 g de cobre tienen el mismo número de átomos', pesar({ f: ['Fe', 'Cu'], g: [27.9, 31.8] }).igualNumero && !pesar({ f: ['Fe', 'Cu'], g: [27.9, 27.9] }).igualNumero);

/* ---------- lo que se predijo ---------- */
const AC = pesar({ f: ['Al', 'Cu'], g: [gramosDe('Al', 1), gramosDe('Cu', 1)] });
ok('predecir «ninguno» con 1 mol de cada una', errorDe(AC, 'no') === 'pesa-igual'); ok('predecir el cubo más grande, que pesa menos', AC.grande === 0 && errorDe(AC, '0') === 'mas-grande'); ok('acertar no deja nota, y sin predecir tampoco', errorDe(AC, '1') === null && errorDe(AC) === null);

/* ---------- errores de la escena (Regla 4) ---------- */
ok('declara 3 errores completos', Object.keys(ERRORES).length === 3 && !fallasDeErrores(ERRORES).length, fallasDeErrores(ERRORES).join());
{ let e = pesar({ f: PARTES.molar, g: [1, 1] }); const esc = { errores: ERRORES, montar: ({ f = PARTES.mol, mol, masa }) => { e = pesar({ f, g: masa ? [masaComun(f), masaComun(f)] : f.map((q) => gramosDe(q, mol)) }); }, foto: () => ({ giro: e.giro, bolas: e.lados.map((q) => q.bolas) }) };
  consecuencia(esc, 'pesa-igual'); ok('1 · la balanza se inclina fuerte', Math.abs(e.giro) > 0.9 * GIRO && e.igualNumero, String(e.giro)); consecuencia(esc, 'igual-masa'); ok('2 · pareja, con 125 contra 20', e.giro === 0 && e.lados.map((q) => q.bolas).join() === '125,20', e.lados.map((q) => q.bolas).join()); consecuencia(esc, 'mas-grande'); ok('3 · baja el cubo más chico', e.baja === 1 && e.grande === 0); }

/* ---------- lo que se escribe ---------- */
ok('la balanza parte en 0 al soltar y termina asentada', cerca(vaiven(0), 0, 1e-9) && vaiven(1) === 1 && Math.max(...Array.from({ length: 50 }, (_, i) => vaiven(i / 50))) < 1.5);
ok('la suma de masas atómicas da la masa molar', F.every((f) => { const s = sumaDe(f).reduce((a, l) => { const [, k, , m] = l.split(' '); void k; return a + parseFloat(l) * +m.replace(',', '.'); }, 0); return cerca(s, masaMolar(f), 0.06); }), sumaDe('H2O').join(' · '));
ok('los mol se escriben con coma', molTexto(1) === '1' && molTexto(0.5) === '0,5' && molTexto(0.326) === '0,33' && /18,02 g\/mol = 18,0 g/.test(cuentaDe(pesar({ f: ['H2O', 'Fe'], g: [18.015, 1] }).lados[0])), cuentaDe(pesar({ f: ['H2O', 'Fe'], g: [18.015, 1] }).lados[0]));

console.log(mal ? `\n${mal} fallas de ${n}` : `Balanza de 1 mol: ${n} comprobaciones\n\nTodo bien`);
process.exit(mal ? 1 : 0);
