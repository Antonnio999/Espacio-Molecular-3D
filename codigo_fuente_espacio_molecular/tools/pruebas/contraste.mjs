// Prueba de contraste de las 6 paletas de la app (src/plantilla.html), sin navegador.
//   node --no-warnings tools/pruebas/contraste.mjs
// Sale con error si en alguna paleta un texto queda con contraste menor a 4,5 a 1 (WCAG AA; 7 a 1 en «Alto contraste»)
// sobre cualquiera de las superficies donde puede caer, o si un borde de control, un interruptor apagado o el contorno de
// foco baja de 3 a 1. También revisa que un paso hecho (--ok) no se vea igual que el paso actual (--vivo).
// También los letreros 3D (texto sin caja, src/letreros_color.js): cada color que usan las secciones contra su halo y
// contra el fondo de la escena, 4,5 a 1 en todas las paletas y 7 a 1 en «Alto contraste».
import { readFileSync, readdirSync } from 'node:fs';
import { TEMA3D, TEMAS } from '../../src/temas.js';
import { estiloLetrero, contraste as razon } from '../../src/letreros_color.js';
import { ELEMENTOS } from '../../src/data/elementos.js';
import { DISTINGUIBLES, tintaAtomo } from '../../src/paleta_atomos.js';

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

// Superficies donde puede caer un texto o un control
const SUP = ['--panel', '--sup', '--sup2', '--gris', '--fondo'];
// [qué es, color, fondos, mínimo]: los textos piden 4,5 a 1 (7 en «Alto contraste»); lo que no es texto, 3 a 1
const PARES = [
  ['texto', '--tinta', [...SUP, '--vivo-suave', '--ok-suave', '--alerta-suave', '--aviso-suave'], 4.5],
  ['texto suave', '--suave', SUP, 4.5],
  ['activo o enlace', '--vivo', [...SUP, '--vivo-suave'], 4.5],
  ['correcto', '--ok', [...SUP, '--ok-suave'], 4.5],
  ['error', '--alerta', [...SUP, '--alerta-suave'], 4.5],
  ['cuidado', '--aviso', [...SUP, '--aviso-suave'], 4.5],
  ['texto sobre --vivo', '--sobre-vivo', ['--vivo'], 4.5],
  ['texto sobre --ok', '--sobre-ok', ['--ok'], 4.5],
  ['texto sobre --alerta', '--sobre-alerta', ['--alerta'], 4.5],
  ['texto sobre --solido', '--sobre-solido', ['--solido'], 4.5],
  ['borde de control', '--borde-control', SUP, 3],
  ['interruptor apagado', '--apagado', SUP, 3],
  ['perilla del interruptor apagado', '--sup', ['--apagado'], 3],
  ['perilla del interruptor encendido', '--sup', ['--vivo'], 3],
  ['contorno de foco', '--foco', [...SUP, '--vivo-suave'], 3],
  // el botón ♂/♀: su símbolo (también con el mouse encima)
  ['símbolo del botón de figura', '--suave', ['--panel', '--gris'], 4.5],
  // «Interrogar» (1.5.0): el número se lee desde el fondo de la sala y la ficha se separa de la escena
  ['número de una ficha', '--tinta', ['--sup'], 7],
  ['orilla de una ficha', '--vivo', ['--sup', '--fondo'], 3],
  ['banda sobre un texto', '--vivo', ['--vivo-suave'], 4.5],
];

let malos = 0, casos = 0;
for (const [nombre, p] of PALETAS) {
  const linea = [];
  for (const [que, texto, fondos, base] of PARES) {
    const minimo = nombre === 'contraste' && base === 4.5 ? 7 : base;
    let peor = 99;
    for (const fondo of fondos) {
      casos++;
      if (!p[texto] || !p[fondo]) { malos++; console.log(`MAL  ${nombre}: falta ${p[texto] ? fondo : texto}`); continue; }
      const f = sobre(color(p[fondo]), color(p['--fondo'])); // un fondo semitransparente se vería sobre el de la app
      const r = contraste(sobre(color(p[texto]), f), f);
      peor = Math.min(peor, r);
      if (r < minimo) { malos++; console.log(`MAL  ${nombre}: ${que} (${texto} ${p[texto]}) sobre ${fondo} ${p[fondo]} = ${r.toFixed(2)} : 1, mínimo ${minimo}`); }
    }
    linea.push(peor.toFixed(1));
  }
  // el borde del botón ♂/♀, por dentro (el botón) y por fuera (el cielo de la escena, que en la esquina es donde menos contrasta)
  const [, a, k, b] = /#btnFigura \{[^}]*border: 1px solid color-mix\(in srgb, var\((--[\w-]+)\) (\d+)%, var\((--[\w-]+)\)\)/.exec(css), A = color(p[a]), B = color(p[b]), borde = A.map((x, i) => (x * k + B[i] * (100 - k)) / 100);
  let figura = 99;
  for (const f of [p['--panel'], p['--gris'], ...p['--fondo-app'].match(/#[0-9A-F]{6}/gi)]) { casos++; figura = Math.min(figura, contraste(borde, color(f))); }
  if (figura < 3.2) { malos++; console.log(`MAL  ${nombre}: el borde del botón de figura da ${figura.toFixed(2)} : 1, mínimo 3.2`); }
  linea.push(`♂/♀ ${figura.toFixed(1)}`);
  // el panel es opaco (en el celular se veían sombras del modelo detrás del texto) y «hecho» no es del color de «actual»
  casos += 2;
  if (color(p['--panel'])[3] !== 1) { malos++; console.log(`MAL  ${nombre}: --panel no es opaco`); }
  if (p['--ok'].toLowerCase() === p['--vivo'].toLowerCase()) { malos++; console.log(`MAL  ${nombre}: --ok y --vivo son el mismo color`); }
  console.log(`${nombre.padEnd(11)} ${linea.join('  ')}`);
}

// ---------- las partes de un nombre («óxido de cromo(VI)»): cada una con su color, sobre cualquier superficie ----------
{
  const partes = [...css.matchAll(/^\.nm-([a-z]+) \{[^}]*?\bcolor: var\((--[\w-]+)\)/gm)], textos = PARES.filter((x) => x[3] >= 4.5 && x[2].length >= SUP.length).map((x) => x[1]);
  casos++; if (partes.length < 3) { malos++; console.log(`MAL  nombres: solo ${partes.length} partes con color`); }
  const peor = PALETAS.map(([n, p]) => { const minimo = n === 'contraste' ? 7 : 4.5; let k = 99; for (const [, parte, v] of partes) for (const f of SUP) { casos++; const r = contraste(color(p[v]), color(p[f])); k = Math.min(k, r); if (r < minimo || !textos.includes(v)) { malos++; console.log(`MAL  ${n}: «${parte}» de un nombre (${v}) sobre ${f} = ${r.toFixed(2)} : 1, mínimo ${minimo}`); } } return `${n} ${k.toFixed(1)}`; });
  console.log(`\nPartes de un nombre (${partes.map((x) => x[1]).join(', ')}): ${peor.join(' · ')}`);
}

// ---------- gráfico en vivo ----------
// las reglas .gv-* salen de la paleta (nada escrito a mano) y cada curva se lee sobre el fondo del gráfico en todos los temas
{
  const reglas = css.split('\n').filter((l) => /^\.gv-/.test(l)), fijos = reglas.filter((l) => /#[0-9a-f]{3,8}\b|rgba?\(/i.test(l));
  casos++; if (reglas.length < 15 || fijos.length) { malos++; console.log(`MAL  gráfico: ${reglas.length} reglas, ${fijos.length} con el color escrito a mano ${fijos.join(' ').slice(0, 120)}`); }
  const curvas = new Set();
  for (const f of readdirSync(new URL('../../src/modos/escenas/', import.meta.url))) for (const [, s] of readFileSync(new URL(`../../src/modos/escenas/${f}`, import.meta.url), 'utf8').matchAll(/series: \[(.*)\]/g)) for (const [c] of s.matchAll(/#[0-9A-F]{6}/gi)) curvas.add(c);
  casos++; if (curvas.size < 8) { malos++; console.log(`MAL  gráfico: solo ${curvas.size} colores de curva`); }
  const peor = PALETAS.map(([n, p]) => { let k = 99; for (const c of curvas) { casos++; const r = razon(estiloLetrero({ color: c }, { ...TEMA3D[n], halo: p['--sup'], fondo: p['--sup'], minimo: 4.5 }).color, p['--sup']); k = Math.min(k, r); if (r < 4.5) { malos++; console.log(`MAL  ${n}: curva ${c} = ${r.toFixed(2)} : 1`); } } return `${n} ${k.toFixed(1)}`; });
  console.log(`\nCurvas del gráfico (${curvas.size} colores) sobre su fondo: ${peor.join(' · ')}`);
}

// ---------- lectura en voz alta: el párrafo que se está leyendo y la frase que suena ----------
{
  const parte = (re) => { const m = re.exec(css); if (!m) throw new Error(`no está ${re}`); return +m[1] / 100; };
  const kP = parte(/\n\.lec-on \{ background: color-mix\(in srgb, var\(--vivo\) (\d+)%/), kF = parte(/::highlight\(voz-frase\) \{ color: var\(--tinta\); background-color: color-mix\(in srgb, var\(--vivo\) (\d+)%/);
  console.log(`\nLectura en voz alta: ${PALETAS.map(([n, p]) => {
    const minimo = n === 'contraste' ? 7 : 4.5; let peor = 99;
    for (const f of ['--panel', '--sup', '--sup2']) {
      const parrafo = sobre([...color(p['--vivo']).slice(0, 3), kP], color(p[f])), frase = sobre([...color(p['--vivo']).slice(0, 3), kF], parrafo);
      for (const [que, r] of [['párrafo', contraste(color(p['--suave']), parrafo)], ['párrafo', contraste(color(p['--tinta']), parrafo)], ['frase', contraste(color(p['--tinta']), frase)]]) { casos++; peor = Math.min(peor, r); if (r < minimo) { malos++; console.log(`MAL  ${n}: ${que} sobre ${f} = ${r.toFixed(2)} : 1`); } }
    }
    return `${n} ${peor.toFixed(1)}`;
  }).join(' · ')}`);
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
  // las líneas de campo eléctrico son delgadas: se les pide lo mismo que a la letra
  casos++; if (!t.campo || razon(t.campo, t.fondo) < minimo) mal(`${id}: campo eléctrico ${t.campo} = ${t.campo ? razon(t.campo, t.fondo).toFixed(2) : 0} : 1`);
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

// ---------- símbolos sobre los átomos: los 3 niveles de «Colores de los átomos» en las 6 paletas ----------
console.log('\nSímbolo sobre el átomo: contraste mínimo de la letra (de siempre, con su contorno; en las otras dos, con la esfera misma)');
for (const { id } of TEMAS) {
  const linea = [];
  for (const nivel of ['siempre', 'distinguibles', 'senas']) {
    let peor = 99;
    for (const { s, col } of ELEMENTOS) {
      casos++;
      const esfera = nivel === 'siempre' ? col : DISTINGUIBLES[s] || col, n = [1, 3, 5].map((i) => parseInt(esfera.slice(i, i + 2), 16));
      const clara = (0.299 * n[0] + 0.587 * n[1] + 0.114 * n[2]) / 255 > 0.75;
      const letra = nivel === 'siempre' ? (clara ? '#17202E' : '#FFFFFF') : tintaAtomo(esfera), contorno = letra === '#FFFFFF' ? '#141C2A' : '#FFFFFF';
      const visto = estiloLetrero({ color: letra, contorno, fijo: true }, TEMA3D[id]).color; // ningún tema le cambia el color
      const r = razon(visto, nivel === 'siempre' ? contorno : esfera);
      peor = Math.min(peor, r); if (r < 4.5) mal(`${id}, ${nivel}: ${s} ${r.toFixed(2)} : 1`);
    }
    linea.push(`${nivel} ${peor.toFixed(1)}`);
  }
  console.log(`${id.padEnd(11)} ${linea.join('  ')}`);
}

// ---------- el código QR y su pantalla grande: iguales en los 6 temas, así que sus colores van escritos y no salen de la paleta ----------
{
  const js = readFileSync(new URL('../../src/compartir.js', import.meta.url), 'utf8');
  const regla = (/\.dlg\.cmpg \{([^}]*)\}/.exec(css) || [])[1] || '', de = (n) => (new RegExp(`(?:^|[;\\s])${n}:\\s*(#[0-9A-F]{6})`, 'i').exec(regla) || [])[1];
  casos++; if (!/style: 'fill:#fff;stroke:none'/.test(js) || !/style: 'fill:#000;stroke:none'/.test(js)) mal('el QR se dibuja negro sobre blanco y sin borde');
  casos++; if (!/\.cmp-qr \{ background: #FFFFFF;/.test(css) || de('background') !== '#FFFFFF') mal('el QR va siempre sobre blanco');
  for (const [que, c, min] of [['texto', '--tinta', 7], ['texto suave', '--suave', 4.5], ['orilla de los botones', '--borde-control', 3], ['contorno de foco', '--foco', 3]]) { casos++; const r = de(c) ? contraste(de(c), '#FFFFFF') : 0; if (r < min) mal(`QR ampliado, ${que}: ${r.toFixed(2)} : 1`); }
}

console.log(`\nbien ${casos - malos} de ${casos} casos`);
if (malos) { console.log(`${malos} casos mal`); process.exit(1); }
console.log('Todo bien');
