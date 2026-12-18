// Prueba de contraste de las 6 paletas de la app (src/plantilla.html), sin navegador.
//   node --no-warnings tools/pruebas/contraste.mjs
// Sale con error si en alguna paleta un texto queda con contraste menor a 4,5 a 1 (WCAG AA) sobre su fondo:
//   texto y texto suave sobre el panel y sobre las cajas, y el texto de los botones pintados con --vivo o --solido.
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../src/plantilla.html', import.meta.url), 'utf8');
const vars = (bloque) => Object.fromEntries([...bloque.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const bloque = (selector) => {
  const i = css.indexOf(`\n${selector} {`);
  if (i < 0) throw new Error(`no está la paleta ${selector}`);
  return vars(css.slice(i, css.indexOf('\n}', i)));
};
const raiz = bloque(':root');
const PALETAS = [['claro', raiz], ...['noche', 'pizarra', 'papel', 'contraste', 'daltonismo'].map((t) => [t, { ...raiz, ...bloque(`:root[data-tema="${t}"]`) }])];

// "#RRGGBB" o "rgba(r, g, b, a)" → [r, g, b, a]
const color = (v) => {
  let m = /^#([0-9a-f]{6})$/i.exec(v);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1);
  m = /^rgba?\(([^)]+)\)$/.exec(v);
  if (m) { const n = m[1].split(',').map(Number); return [n[0], n[1], n[2], n[3] ?? 1]; }
  throw new Error(`color sin leer: ${v}`);
};
const sobre = (a, b) => a.slice(0, 3).map((x, i) => x * a[3] + b[i] * (1 - a[3])).concat(1);
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// [qué es, color del texto, color del fondo]
const PARES = [
  ['texto sobre el panel', '--tinta', '--panel'],
  ['texto suave sobre el panel', '--suave', '--panel'],
  ['texto sobre una caja', '--tinta', '--sup'],
  ['texto suave sobre una caja', '--suave', '--sup'],
  ['texto del botón elegido (--vivo)', '--sobre-vivo', '--vivo'],
  ['texto del botón oscuro (--solido)', '--sobre-solido', '--solido'],
];

let malos = 0, casos = 0;
for (const [nombre, p] of PALETAS) {
  const linea = [];
  for (const [que, texto, fondo] of PARES) {
    // los fondos semitransparentes se ven sobre el fondo de la app
    const f = sobre(color(p[fondo]), color(p['--fondo']));
    const r = contraste(sobre(color(p[texto]), f), f);
    casos++;
    linea.push(r.toFixed(2));
    if (r < 4.5) { malos++; console.log(`MAL  ${nombre}: ${que} ${p[texto]} sobre ${p[fondo]} = ${r.toFixed(2)} : 1`); }
  }
  console.log(`${nombre.padEnd(11)} ${linea.join('  ')}`);
}
console.log(`\nbien ${casos - malos} de ${casos} casos`);
if (malos) { console.log(`${malos} contrastes bajo 4,5 : 1`); process.exit(1); }
console.log('Todo bien');
