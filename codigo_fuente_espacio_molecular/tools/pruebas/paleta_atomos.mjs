// Colores de los átomos (1.5.0): que los principales se distingan con visión normal y con los tres daltonismos, que ninguno se aleje de su color
// tradicional, que el símbolo se lea sobre su esfera y que cambiar de paleta no deje átomos viejos y nuevos mezclados.
//   node --no-warnings tools/pruebas/paleta_atomos.mjs
import './sin-navegador.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { ELEMENTOS } from '../../src/data/elementos.js';
import { MOLECULAS } from '../../src/data/moleculas.js';
import { APROBADOS, DISTINGUIBLES, DALTONISMO, tintaAtomo } from '../../src/paleta_atomos.js';
import { colorDe, usarPaleta } from '../../src/quimica.js';
import { lab, CVD, de2000, contraste } from '../color_medidas.mjs';

let mal = 0;
const ok = (que, si, extra = '') => { if (!si) mal++; console.log(`${si ? 'bien' : 'MAL '} ${que}${extra === '' ? '' : ` · ${extra}`}`); };
const f1 = (x) => x.toFixed(1).replace('.', ',');
const col = Object.fromEntries(ELEMENTOS.map((e) => [e.s, e.col])), VISIONES = Object.keys(CVD);
const nueva = (s) => DISTINGUIBLES[s] || col[s];
const peorPar = (lista, de, v) => { let p = [99]; lista.forEach((a, i) => lista.slice(i + 1).forEach((b) => { const d = de2000(lab(de(a), CVD[v]), lab(de(b), CVD[v])); if (d < p[0]) p = [d, `${a}–${b}`]; })); return p; };

/* ---------- los 12 que más se usan ---------- */
const DOCE = ['H', 'C', 'N', 'O', 'Na', 'P', 'S', 'Cl', 'Fe', 'Cu', 'Ca', 'Mg'];
for (const v of VISIONES) { const [d, par] = peorPar(DOCE, nueva, v), [antes] = peorPar(DOCE, (s) => col[s], v); ok(`${v}: los 12 principales se distinguen (mínimo 11)`, d >= 11, `${par} ${f1(d)}; con los de siempre, ${f1(antes)}`); }

/* ---------- los 118 ---------- */
ok('son elementos que existen y colores bien escritos', Object.entries(DISTINGUIBLES).every(([s, c]) => col[s] && /^#[0-9A-F]{6}$/.test(c)) && Object.keys(APROBADOS).length === 21, `${Object.keys(DISTINGUIBLES).length} de ${ELEMENTOS.length} cambian`);
const lejos = Object.keys(DISTINGUIBLES).map((s) => [de2000(lab(nueva(s)), lab(col[s])), s]).sort((a, b) => b[0] - a[0])[0];
ok('ninguno se aleja más de 26 de su color tradicional', lejos[0] <= 26, `${lejos[1]} ${f1(lejos[0])}`);
const SOCIOS = ['H', 'C', 'N', 'O', 'F', 'S', 'Cl'], choca = [];
for (const { s } of ELEMENTOS) if (!APROBADOS[s]) for (const x of SOCIOS) for (const v of VISIONES) { const d = de2000(lab(nueva(s), CVD[v]), lab(nueva(x), CVD[v])); if (d < 11 - 0.05) choca.push(`${s}–${x} ${f1(d)} ${v}`); }
ok('los calculados no se confunden con los no metales que los acompañan', !choca.length, choca.slice(0, 5).join(', '));
// dentro de cada molécula de la app, dos elementos distintos no se confunden (bajo 8 ya cuesta)
const juntos = [];
for (const m of MOLECULAS) { const l = [...new Set(m.at.map((a) => a[0]))]; for (const v of VISIONES) { const [d, par] = peorPar(l, nueva, v); if (d < 8) juntos.push(`${m.f} ${par} ${f1(d)} ${v}`); } }
ok(`en las ${MOLECULAS.length} moléculas de la app no hay dos átomos que se confundan`, !juntos.length, juntos.slice(0, 5).join(', '));
const tinta = ELEMENTOS.map((e) => [contraste(tintaAtomo(nueva(e.s)), nueva(e.s)), e.s]).sort((a, b) => a[0] - b[0])[0];
ok('el símbolo se lee sobre cada esfera (4,5 a 1 o más)', tinta[0] >= 4.5, `${tinta[1]} ${f1(tinta[0])}`);

/* ---------- un solo interruptor ---------- */
const antes = ELEMENTOS.map((e) => colorDe(e.s)).join();
ok('de fábrica, los colores de siempre', antes === ELEMENTOS.map((e) => e.col).join());
usarPaleta(true); ok('con la paleta distinguible, colorDe entrega la nueva', colorDe('O') === '#B10A0A' && colorDe('H') === col.H);
usarPaleta(false); ok('y al volver, los mismos de antes', ELEMENTOS.map((e) => colorDe(e.s)).join() === antes);
const SRC = path.resolve(import.meta.dirname, '../../src'), cambian = [], leen = [];
const andar = (d) => { for (const a of fs.readdirSync(d, { withFileTypes: true })) { const r = path.join(d, a.name); if (a.isDirectory()) andar(r); else if (a.name.endsWith('.js')) { const t = fs.readFileSync(r, 'utf8'); if (/(?<!function )usarPaleta\(/.test(t)) cambian.push(a.name); if (/EL\[[^\]]+\]\??\.col\b/.test(t)) leen.push(a.name); } } };
andar(SRC);
ok('solo cambiarPaleta() cambia la paleta', cambian.join() === 'graficos.js', cambian.join(', '));
ok('y solo colorDe() lee el color de un elemento', leen.join() === 'quimica.js', leen.join(', '));

/* ---------- el simulador usa las mismas matrices que la prueba ---------- */
const pares = { deuteranopia: 'deuteranopía', protanopia: 'protanopía', tritanopia: 'tritanopía' };
ok('«Ver como…» usa las matrices de Machado y sus filas suman 1', Object.entries(pares).every(([a, b]) => { const m = DALTONISMO[a].m; return m.join() === CVD[b].flat().join() && [0, 3, 6].every((i) => Math.abs(m[i] + m[i + 1] + m[i + 2] - 1) < 0.002); }));

console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
