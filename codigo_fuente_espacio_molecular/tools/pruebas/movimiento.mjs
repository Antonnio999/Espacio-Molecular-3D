// Movimiento y calma (1.5.0): con la app quieta el reproductor avanza por pasos sin saltarse ninguno, hay un solo lugar que decide cuánto se
// mueve la app, y nadie más le pregunta al sistema por su cuenta.
//   node --no-warnings tools/pruebas/movimiento.mjs
import fs from 'node:fs';
import path from 'node:path';
import { saltar, estado, total, inicio, durDe } from '../../src/reproductor_calc.js';

let mal = 0;
const ok = (que, si, extra = '') => { if (!si) mal++; console.log(`${si ? 'bien' : 'MAL '} ${que}${si || extra === '' ? '' : ` · ${extra}`}`); };

/* ---------- el reproductor por pasos ---------- */
const P = [{ t: 'a', dur: 2 }, { t: 'b', dur: 3 }, { t: 'c' }];
const vistos = []; let t = 0;
for (let i = 0; i < 9 && t < total(P); i++) { t = saltar(P, t); vistos.push(estado(P, t, false)); }
ok('tres pasos son tres toques', vistos.length === 3, vistos.length);
ok('cada toque muestra el final de su paso, en orden', vistos.every((e, i) => e.paso === i && e.k > 0.999), vistos.map((e) => `${e.paso}:${e.k.toFixed(3)}`).join(' '));
ok('solo el último queda como terminado', vistos.map((e) => e.fin).join() === 'false,false,true');
ok('a mitad de un paso, el toque termina ese paso', estado(P, saltar(P, 0.7), false).paso === 0 && estado(P, saltar(P, inicio(P, 1) + 0.001), false).paso === 1);
ok('en el final ya no avanza', saltar(P, total(P)) === total(P));
const uno = [{ dur: 8 }]; const partes = []; for (t = 0; t < 8;) { t = saltar(uno, t); partes.push(t); }
ok('con un solo paso se ve en cuatro partes', partes.join() === '2,4,6,8', partes.join());
ok('un paso sin duración vale 3 s, igual que al reproducir', durDe({}) === 3);

/* ---------- un solo lugar decide ---------- */
const SRC = path.resolve(import.meta.dirname, '../../src'), archivos = [];
const andar = (d) => { for (const a of fs.readdirSync(d, { withFileTypes: true })) { const r = path.join(d, a.name); if (a.isDirectory()) andar(r); else if (a.name.endsWith('.js')) archivos.push(r); } };
andar(SRC);
const leer = (r) => fs.readFileSync(path.join(SRC, r), 'utf8');
const preguntan = archivos.filter((r) => fs.readFileSync(r, 'utf8').includes('prefers-reduced-motion')).map((r) => path.basename(r));
ok('solo accesibilidad.js le pregunta al sistema', preguntan.join() === 'accesibilidad.js', preguntan.join(', '));
ok('y lo lee una sola vez: después manda el aviso de cambio', (leer('accesibilidad.js').match(/pide\.matches/g) || []).length === 1);
const css = leer('plantilla.html');
ok('en los estilos manda data-mov, y el sistema solo mientras carga', (css.match(/@media \(prefers-reduced-motion/g) || []).length === 1 && /prefers-reduced-motion: reduce\) \{\s*:root:not\(\[data-mov\]\)/.test(css));
const main = leer('main.js');
ok('la cámara, el corrimiento de la vista, el polvo y el reloj de la escena obedecen', /nivelMovimiento\(\);\s*\n\s*if \(dur !== 'vivo'/.test(main) && /\[0\.001, 0\.35, 0\.7\]\[nivelMovimiento\(\)\]/.test(main) && /polvo\.rotation\.y \+= dt \* 0\.002 \* nivelMovimiento\(\)/.test(main) && /actualizar\(app, dtE, app\.t\)/.test(main));
ok('«Necesito calma» está en Más, en el Modo docente y en Ajustes', css.includes('id="btnCalma"') && leer('momentos.js').includes('interruptorCalma(app)') && leer('ajustes_acceso.js').includes('interruptorCalma(app)'));

console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
