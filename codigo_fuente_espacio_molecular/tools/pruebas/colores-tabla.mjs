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

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function labLin([R, G, B]) {
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
// Simulación de daltonismo (Machado, Oliveira y Fernandes 2009, severidad máxima), en RGB lineal
const CVD = {
  normal: null,
  protanopía: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopía: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopía: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const lab = (h, m = null) => {
  let c = rgb(h).map(lin);
  if (m) c = m.map((f) => Math.min(1, Math.max(0, f[0] * c[0] + f[1] * c[1] + f[2] * c[2])));
  return labLin(c);
};
function de2000(a, b) {
  const [L1, a1, b1] = a, [L2, a2, b2] = b, rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2, G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const ap1 = (1 + G) * a1, ap2 = (1 + G) * a2, Cp1 = Math.hypot(ap1, b1), Cp2 = Math.hypot(ap2, b2);
  const hp = (x, y) => { if (!x && !y) return 0; const h = Math.atan2(y, x) / rad; return h < 0 ? h + 360 : h; };
  const hp1 = hp(ap1, b1), hp2 = hp(ap2, b2), dL = L2 - L1, dC = Cp2 - Cp1;
  let dh = 0; if (Cp1 * Cp2) { dh = hp2 - hp1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
  const dH = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin(dh * rad / 2), Lm = (L1 + L2) / 2, Cpm = (Cp1 + Cp2) / 2;
  let hm = hp1 + hp2; if (Cp1 * Cp2) hm = Math.abs(hp1 - hp2) <= 180 ? hm / 2 : (hm < 360 ? (hm + 360) / 2 : (hm - 360) / 2);
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const SL = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cpm, SH = 1 + 0.015 * Cpm * T;
  const RT = -2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}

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
