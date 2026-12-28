// Lectura cómoda (1.5.0): los perfiles cumplen la norma de espaciado de texto (WCAG 1.4.12), ningún renglón pasa de 80 letras, el texto no se
// justifica y las fórmulas se reconocen para no separarlas ni partirlas.
//   node --no-warnings tools/pruebas/lectura.mjs
import fs from 'node:fs';
import { PERFILES, LIMITES } from '../../src/accesibilidad_calc.js';
import { hallarFormulas } from '../../src/formulas_texto.js';

let mal = 0;
const ok = (que, si, extra = '') => { if (!si) mal++; console.log(`${si ? 'bien' : 'MAL '} ${que}${si || extra === '' ? '' : ` · ${extra}`}`); };

/* ---------- perfiles ---------- */
for (const [id, p] of Object.entries(PERFILES)) {
  ok(`${id}: renglón de 1,5 o más y hasta 80 letras`, p.alto >= 1.5 && p.ancho <= 80);
  ok(`${id}: lo que trae se puede volver a poner a mano`, Object.keys(LIMITES).every((k) => p[k] >= LIMITES[k][0] && p[k] <= LIMITES[k][1]));
}
ok('«Más espacio» cumple WCAG 1.4.12: letras 0,12 em y palabras 0,16 em', PERFILES.espacio.sep >= 0.12 && PERFILES.espacio.pal >= 0.16);
// la letra «Más legible» va dentro de la app: los perfiles solo piden pesos que existen (con uno intermedio saldría todo en negrita)
const FUENTES = new URL('../../fuentes/', import.meta.url), pesos = fs.readdirSync(FUENTES).map((f) => /^atkinson-hyperlegible-next-latin-(\d+)-normal\.woff2$/.exec(f)).filter(Boolean).map((m) => +m[1]);
ok('la letra legible está en normal y negrita, y es WOFF2', pesos.join() === '400,700' && pesos.every((w) => fs.readFileSync(new URL(`atkinson-hyperlegible-next-latin-${w}-normal.woff2`, FUENTES)).toString('latin1', 0, 4) === 'wOF2'));
ok('los perfiles con letra legible usan solo esos pesos', Object.values(PERFILES).filter((p) => p.letra === 'legible').every((p) => pesos.includes(p.peso)));
ok('los créditos de las letras están escritos', /Nunito Project Authors[^]*Atkinson Hyperlegible Next Project Authors/.test(fs.readFileSync(new URL('LICENCIAS.txt', FUENTES), 'utf8')));
ok('a mano se llega al 200 % de tamaño (WCAG 1.4.4)', LIMITES.tam[1] >= 2);

/* ---------- estilos ---------- */
const css = fs.readFileSync(new URL('../../src/plantilla.html', import.meta.url), 'utf8');
const reglas = [...css.matchAll(/^\s*([^{}@\n]+)\{([^{}]*)\}/gm)].map((m) => [m[1], m[2]]);
ok('ningún texto de la app va justificado ni corta palabras solo', !reglas.some(([, d]) => /text-align:\s*justify|hyphens:\s*auto/.test(d)));
ok('las fórmulas no se separan ni se parten', reglas.some(([s, d]) => s.includes('.fq') && /letter-spacing:\s*0/.test(d)) && reglas.some(([s, d]) => s.trim() === '.fq' && /nowrap/.test(d)));

/* ---------- fórmulas dentro del texto ---------- */
const F = (t) => hallarFormulas(t).map((f) => f.texto).join(' | ');
for (const [t, sale] of [
  ['El agua (H₂O) y el CO₂ del aire.', 'H₂O | CO₂'],
  ['La sal es NaCl: iones Na⁺ y Cl⁻.', 'NaCl | Na⁺ | Cl⁻'],
  ['2 H₂ + O₂ → 2 H₂O', 'H₂ | O₂ | H₂O'],
  ['Ca(OH)₂ y Al₂(SO₄)₃', 'Ca(OH)₂ | Al₂(SO₄)₃'],
  ['SO₄²⁻, NH₄⁺ y Fe³⁺', 'SO₄²⁻ | NH₄⁺ | Fe³⁺'],
  ['El monóxido, CO, no se ve.', 'CO'],
  ['NaCl(ac) en el vaso', 'NaCl(ac)'],
  ['C₁₂H₂₂O₁₁', 'C₁₂H₂₂O₁₁'],
  // esto no son fórmulas
  ['No toque el vaso. Se ve así. He aquí la LUZ, el OA 13 y la UV.', ''],
  ['En Chile, la CONAF y el ADN. HOY NO.', ''],
  ['Con el sodio (Na) y el silicio (Si) solos no cambia nada.', ''],
  ['Neón, Cobalto y Nitrógeno son nombres.', ''],
]) ok(`«${t}» → ${sale || 'ninguna'}`, F(t) === sale, F(t));

console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
