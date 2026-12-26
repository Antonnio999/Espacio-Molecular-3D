// Alcalinos en agua: cada vaso es independiente (reloj, fenómeno y ficha), las fichas nunca se tocan y su letra se lee.
//   node --no-warnings tools/pruebas/alcalinos.mjs
import assert from 'node:assert/strict';
import { METALES, FORMAS, FICHA_Y, anchoFicha, lugarDe, momentoDe, textoFicha, enLineas, altoFicha, letraQueCabe, caidaDe, LENTO } from '../../src/alcalinos_calc.js';
import { TEMA3D, TEMAS } from '../../src/temas.js';
import { estiloLetrero, contraste } from '../../src/letreros_color.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const de = (s) => METALES.find((m) => m.s === s);

// 1. un vaso solo, dos juntos o los cinco: cada ficha dice exactamente lo mismo que si estuviera sola
const correr = (echados, hasta = 12, dt = 1 / 30) => { // echados: { símbolo: segundo en que se echa }
  const t = Object.fromEntries(METALES.map((m) => [m.s, -1])), dice = Object.fromEntries(METALES.map((m) => [m.s, []]));
  for (let i = 0; i * dt < hasta; i++) for (const m of METALES) {
    if (t[m.s] < 0 && echados[m.s] !== undefined && i >= Math.round(echados[m.s] / dt)) t[m.s] = 0; else if (t[m.s] >= 0) t[m.s] += dt;
    dice[m.s].push(JSON.stringify(textoFicha(m, t[m.s])));
  }
  return dice;
};
const juntos = correr({ Li: 0, Cs: 0 }), todos = correr({ Li: 0, Na: 0, K: 0, Rb: 0, Cs: 0 }), seguidos = correr({ Li: 0, Cs: 1.5, Rb: 2 });
ok(juntos.Li.join() === correr({ Li: 0 }).Li.join() && juntos.Cs.join() === correr({ Cs: 0 }).Cs.join(), 'litio y cesio juntos: cada uno igual que solo');
ok(METALES.every((m) => todos[m.s].join() === correr({ [m.s]: 0 })[m.s].join()), 'los cinco a la vez: cada uno igual que solo');
ok(seguidos.Cs.join() === correr({ Cs: 1.5 }).Cs.join() && seguidos.Rb.join() === correr({ Rb: 2 }).Rb.join(), 'echados en momentos distintos: cada reloj parte cuando cae el suyo');
ok(['Na', 'K', 'Rb'].every((s) => juntos[s].every((x) => JSON.parse(x).pasa === 'Sin probar')), 'los vasos que no se tocaron siguen «Sin probar»');
const a1 = juntos.Li.map((x) => JSON.parse(x)), a2 = juntos.Cs.map((x) => JSON.parse(x));
ok(a1.some((x, i) => x.fase === 'reacciona' && a2[i].fase === 'reacciona' && x.pasa !== a2[i].pasa), 'los dos cuentan lo suyo en el mismo instante');

// 2. fases y cronómetro
for (const m of METALES) {
  ok(momentoDe(m, -1).fase === 'espera' && momentoDe(m, caidaDe(m) / 2).fase === 'cae' && momentoDe(m, m.dur * 0.7).fase === 'reacciona' && momentoDe(m, m.dur).fase === 'listo', `${m.n}: espera, cae, reacciona y termina`);
  let antes = -1, sube = true; for (let t = 0; t <= m.dur; t += 0.05) { const r = momentoDe(m, t).reloj; sube = sube && r >= antes; antes = r; }
  ok(sube, `${m.n}: el cronómetro nunca retrocede`);
  const f = textoFicha(m, m.dur + 5), fin = (m.real || m.dur).toFixed(1).replace('.', ',');
  ok(f.reloj === `✓ ${fin} s` && f.pasa === m.ve && f.avance === 1, `${m.n}: termina en ${fin} s y se queda ahí`);
  ok((f.nota === LENTO) === !!m.real, `${m.n}: ${m.real ? 'avisa' : 'no dice'} cámara lenta`);
}
ok(METALES.every((m, i) => !i || (m.real || m.dur) < (METALES[i - 1].real || METALES[i - 1].dur)), 'más abajo en el grupo, más rápido');

// 3. las fichas no se tocan en ninguna forma y todas quedan dentro del encuadre
for (const [forma, f] of Object.entries(FORMAS)) {
  const L = METALES.map((_, i) => { const [x, y] = lugarDe(forma, i); return [x - anchoFicha(forma) / 2, y + FICHA_Y - f.alto, x + anchoFicha(forma) / 2, y + FICHA_Y]; });
  let chocan = 0; L.forEach((a, i) => L.slice(i + 1).forEach((b) => { if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) chocan++; }));
  ok(chocan === 0, `${forma}: 0 fichas encimadas`);
  ok(L.every((a) => a[0] >= f.caja[0] && a[2] <= f.caja[2] && a[1] >= f.caja[1] && a[3] <= f.caja[3]), `${forma}: todas dentro del encuadre`);
  // el átomo de la repisa de abajo no llega a la ficha de la de arriba
  if (f.filas.length > 1) { const techo = Math.max(...f.filas[1].map((i) => lugarDe(forma, i)[1] + f.atomo + 0.12 + METALES[i].capas.length * 0.29)); ok(techo < Math.min(...f.filas[0].map((i) => L[i][1])), `${forma}: las dos repisas no se pisan`); }
}
ok(Object.entries(FORMAS).every(([k, f]) => anchoFicha(k) < f.paso), 'la ficha es más angosta que su columna');

// 4. la letra: caben los cinco textos completos, partidos por palabras
const medir = (t, tam) => t.length * 0.56 * tam; // ancho medio de una letra de Nunito gruesa
ok(enLineas('Se funde en una bolita que corre', 12 * 0.56, (t) => medir(t, 1)).join(' ') === 'Se funde en una bolita que corre', 'partir en líneas no pierde palabras');
for (const [forma, f] of Object.entries(FORMAS)) {
  const w = anchoFicha(forma) - 0.39, alto = f.alto - 0.26, l = letraQueCabe(w, alto, medir, f.corta);
  ok(l > 0.3, `${forma}: letra de ${l.toFixed(2)} unidades`);
  ok(METALES.every((m) => altoFicha(textoFicha(m, m.dur, f.corta), l, w, medir) <= alto + 1e-6), `${forma}: los cinco textos caben`);
}

// 5. contraste de cada color de las fichas con su fondo, en las seis paletas
for (const { id } of TEMAS) {
  const t = TEMA3D[id], min = id === 'contraste' ? 7 : 4.5;
  const peor = Math.min(...[...METALES.map((m) => m.tono), '#17202E'].map((c) => contraste(estiloLetrero({ color: c }, t).color, t.halo)));
  ok(peor >= min, `${id}: contraste ${peor.toFixed(2)} : 1`);
}
console.log(`alcalinos: ${n} comprobaciones, todo bien`);
