// Prueba de contraste de las 6 paletas de la app (src/plantilla.html), sin navegador.
//   node --no-warnings tools/pruebas/contraste.mjs
// Sale con error si en alguna paleta un texto queda con contraste menor a 4,5 a 1 (WCAG AA) sobre su fondo:
//   texto y texto suave sobre el panel y sobre las cajas, y el texto de los botones pintados con --vivo o --solido.
// También los letreros 3D (texto sin caja, src/letreros_color.js): cada color que usan las secciones contra su halo y
// contra el fondo de la escena, 4,5 a 1 en todas las paletas y 7 a 1 en «Alto contraste».
import { readFileSync, readdirSync } from 'node:fs';
import { TEMA3D, TEMAS } from '../../src/temas.js';
import { estiloLetrero, contraste as razon } from '../../src/letreros_color.js';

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

// ---------- letreros 3D ----------
const mal = (m) => { malos++; console.log(`MAL  ${m}`); };
// todos los estilos { color, fondo, borde } escritos en el código, más la letra oscura de siempre
const SRC = new URL('../../src/', import.meta.url), estilos = new Map([['base', { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5' }]]);
for (const f of readdirSync(SRC, { recursive: true }).filter((x) => x.endsWith('.js'))) {
  for (const [, dentro] of readFileSync(new URL(f.replaceAll('\\', '/'), SRC), 'utf8').matchAll(/\{([^{}]*\bcolor: '#[^{}]*)\}/g)) {
    const e = Object.fromEntries([...dentro.matchAll(/\b(color|fondo|borde|contorno): '([^']+)'/g)].map((m) => [m[1], m[2]]));
    if (e.color && /\b(fondo|borde|contorno|peso|tam):/.test(dentro) && !/cara: true|fijo: true/.test(dentro)) estilos.set(JSON.stringify(e), e);
  }
}
casos++; if (estilos.size < 40) mal(`solo se encontraron ${estilos.size} estilos de letrero en el código`);
console.log('\nLetreros 3D: contraste mínimo con el halo y con el fondo de la escena');
for (const { id } of TEMAS) {
  const t = TEMA3D[id], minimo = id === 'contraste' ? 7 : 4.5;
  casos++; if (!t) { mal(`${id}: falta en TEMA3D`); continue; }
  let peorH = 99, peorF = 99;
  for (const e of estilos.values()) {
    const r = estiloLetrero(e, t);
    if (r.halo !== t.halo) continue; // blanco con borde oscuro: va pintado sobre un átomo, no sobre el fondo
    casos++;
    const h = razon(r.color, r.halo), f = razon(r.color, t.fondo);
    peorH = Math.min(peorH, h); peorF = Math.min(peorF, f);
    if (Math.min(h, f) < minimo) mal(`${id}: ${JSON.stringify(e)} → ${r.color} = ${h.toFixed(2)} y ${f.toFixed(2)} : 1`);
  }
  // la línea guía es de adorno: basta 3 a 1 con el fondo
  casos++; if (razon(t.guia, t.fondo) < 3) mal(`${id}: línea guía ${t.guia} = ${razon(t.guia, t.fondo).toFixed(2)} : 1`);
  // el fondo declarado para los letreros es de verdad uno de los tonos del fondo de la app
  const app = PALETAS.find(([n]) => n === id)[1]['--fondo-app'];
  casos++; if (!app.includes(t.fondo)) mal(`${id}: ${t.fondo} no está en --fondo-app`);
  console.log(`${id.padEnd(11)} halo ${peorH.toFixed(2)}  fondo ${peorF.toFixed(2)}`);
}
// el color dice lo mismo que decía la caja
const tono = (e, t = 'claro') => estiloLetrero(e, TEMA3D[t]).color;
const canal = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const espera = (que, si) => { casos++; if (!si) mal(que); };
const [rR, , rB] = canal(tono({ color: '#FFFFFF', fondo: '#C8323C' })), [aR, , aB] = canal(tono({ color: '#FFFFFF', fondo: '#1E6BFF' }));
espera('blanco sobre caja roja: letra roja', rR > rB + 60);
espera('blanco sobre caja azul: letra azul', aB > aR + 60);
espera('la letra oscura sigue la tinta de cada paleta', TEMAS.every(({ id }) => tono({ color: '#17202E', fondo: '#FFFFFF', borde: '#D5DBE5' }, id) === TEMA3D[id].tinta));
espera('el símbolo pintado sobre un átomo no cambia con la paleta', tono({ color: '#17202E', contorno: '#FFFFFF', fijo: true }, 'noche') === '#17202E');

console.log(`\nbien ${casos - malos} de ${casos} casos`);
if (malos) { console.log(`${malos} casos mal`); process.exit(1); }
console.log('Todo bien');
