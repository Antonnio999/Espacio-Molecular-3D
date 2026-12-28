// Prueba de los colores de la Tabla periódica 3D (src/modos/paleta_tabla.js), sin navegador.
//   node --no-warnings tools/pruebas/colores-tabla.mjs
// Sale con error si:
//   - algún color deja la tinta de la casilla con contraste menor a 4,5 a 1 (WCAG AA),
//   - dos categorías de una misma opción se parecen demasiado (ΔE2000 < 12; < 15 si son vecinas en la tabla),
//   - en la paleta "Colores seguros" dos categorías vecinas se confunden con daltonismo (ΔE2000 < 8 simulado),
//   - la escala de los relieves no baja de claridad de forma pareja.
// El color en pantalla se mide aparte, sobre capturas reales: escritorio-tauri/tools/capturar-tabla.mjs.
import { ELEMENTOS } from '../../src/data/elementos.js';
import { PALETA, PALETA_SEGURA, ESCALA, colorEscala, TINTA, SIN_DATO } from '../../src/modos/paleta_tabla.js';
import { rgb, contraste, lab, CVD, de2000 } from '../color_medidas.mjs';

const fallas = [];
const f1 = (x) => x.toFixed(1).replace('.', ',');

// 1) contraste de la tinta sobre cada color
const todos = new Map();
for (const [nombre, pal] of [['normal', PALETA], ['segura', PALETA_SEGURA]]) for (const [op, m] of Object.entries(pal)) for (const [k, c] of Object.entries(m)) todos.set(`${nombre}/${op}/${k}`, c);
for (let i = 0; i <= 40; i++) todos.set(`escala/${i / 40}`, colorEscala(i / 40));
todos.set('sin dato', SIN_DATO);
let peor = null;
for (const [k, c] of todos) { const x = contraste(c, TINTA); if (!peor || x < peor[1]) peor = [k, x, c]; if (x < 4.5) fallas.push(`contraste ${f1(x)} con ${k} ${c}`); }
console.log(`Contraste de la tinta: el más bajo es ${f1(peor[1])} a 1 (${peor[0]} ${peor[2]}); mínimo pedido 4,5`);

// 2) parejas de categorías, y cuáles son vecinas en la tabla (casillas que se tocan)
const pos = new Map(ELEMENTOS.map((e) => [`${e.x},${e.y}`, e]));
function vecinas(op) {
  const s = new Set();
  for (const e of ELEMENTOS) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const o = pos.get(`${e.x + dx},${e.y + dy}`);
    if (o && o[op] !== e[op]) s.add([e[op], o[op]].sort().join(' | '));
  }
  return s;
}
for (const [nombre, pal] of [['normal', PALETA], ['segura', PALETA_SEGURA]]) {
  for (const [op, m] of Object.entries(pal)) {
    const ks = Object.keys(m).filter((k) => ELEMENTOS.some((e) => e[op] === k)), vec = vecinas(op);
    for (const [vista, mat] of Object.entries(CVD)) {
      let min = Infinity, par = '', minV = Infinity, parV = '';
      for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
        const d = de2000(lab(m[ks[i]], mat), lab(m[ks[j]], mat)), p = [ks[i], ks[j]].sort().join(' | ');
        if (d < min) { min = d; par = p; }
        if (vec.has(p) && d < minV) { minV = d; parV = p; }
      }
      const linea = `${nombre.padEnd(6)} ${op.padEnd(5)} ${vista.padEnd(12)} ΔE mín. ${f1(min).padStart(5)} (${par})  vecinas ${minV === Infinity ? '—' : f1(minV)} (${parV})`;
      if (vista === 'normal') {
        if (min < 12) fallas.push(`${nombre} ${op}: ${par} se parecen (ΔE ${f1(min)})`);
        if (minV < 15) fallas.push(`${nombre} ${op}: vecinas ${parV} se parecen (ΔE ${f1(minV)})`);
      } else if (nombre === 'segura' && minV < 8) fallas.push(`segura ${op} con ${vista}: vecinas ${parV} se confunden (ΔE ${f1(minV)})`);
      console.log(linea);
    }
  }
}

// 3) la escala baja de claridad de forma pareja y de punta a punta cambia mucho
const L = Array.from({ length: 21 }, (_, i) => lab(colorEscala(i / 20))[0]);
for (let i = 1; i < L.length; i++) if (!(L[i] < L[i - 1])) fallas.push(`la escala no baja de claridad entre ${(i - 1) / 20} y ${i / 20}`);
const punta = de2000(lab(ESCALA[0]), lab(ESCALA[ESCALA.length - 1]));
console.log(`Escala: claridad L* de ${f1(L[0])} a ${f1(L[20])}; ΔE de punta a punta ${f1(punta)}`);
if (punta < 40) fallas.push('la escala cambia poco de punta a punta');
const croma = (m) => { const v = Object.values(m).map((c) => { const [, a, b] = lab(c); return Math.hypot(a, b); }); return v.reduce((s, x) => s + x, 0) / v.length; };
console.log(`Viveza (croma CIELAB promedio) de "Familia": normal ${f1(croma(PALETA.serie))}, segura ${f1(croma(PALETA_SEGURA.serie))}`);

if (fallas.length) { console.log(`\nFALLA (${fallas.length}):`); fallas.forEach((x) => console.log('  ' + x)); process.exit(1); }
console.log('\nTodo bien: contraste, categorías distintas y escala pareja.');
