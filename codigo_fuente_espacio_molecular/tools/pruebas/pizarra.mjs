// Pizarra efímera (1.6.0): simplificar, suavizar, enderezar 20 garabatos, deshacer y rehacer, la tinta que se desvanece, lo pegado al modelo,
// los colores en los 6 temas y la tecla Y con los atajos de una letra apagados.
//   node --no-warnings tools/pruebas/pizarra.mjs
import * as Z from '../../src/pizarra_calc.js';
import { TEMA3D } from '../../src/temas.js';
import { filtrarTecla } from '../../src/accesibilidad_calc.js';

let bien = 0, mal = 0;
const ok = (c, n, d = '') => { if (c) bien++; else { mal++; console.log('✗', n, d); } };
const igual = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n, `\n   esperado: ${JSON.stringify(b)}\n   obtenido: ${JSON.stringify(a)}`);
// azar repetible
const azar = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const seg = ([x, y], [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, k = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0; return Math.hypot(x - ax - k * dx, y - ay - k * dy); };

/* ===== simplificar no se aparta más de 1 px ===== */
for (let n = 1; n <= 12; n++) {
  const r = azar(n), p = []; let x = 300, y = 300, a = r() * 6; for (let i = 0; i < 400; i++) { a += (r() - 0.5) * 0.5; x += Math.cos(a) * 3; y += Math.sin(a) * 3; p.push([x, y]); }
  const s = Z.simplificar(p, 1); let m = 0, j = 0; // cada punto se compara con el tramo que lo reemplaza
  for (const q of p) { if (j + 2 < s.length && q === s[j + 1]) j++; m = Math.max(m, seg(q, s[j], s[j + 1])); }
  ok(m <= 1 + 1e-9 && s.length < p.length * 0.6 && s[0] === p[0] && s.at(-1) === p.at(-1), `trazo ${n}: ${p.length} → ${s.length} puntos, se aparta ${m.toFixed(2)} px`);
}
igual(Z.simplificar([[0, 0]]), [[0, 0]], 'un punto'); igual(Z.simplificar([[0, 0], [5, 0], [10, 0]]), [[0, 0], [10, 0]], 'una recta queda en sus dos puntas');
ok(Z.simplificar(Array.from({ length: 60000 }, (_, i) => [i, Math.sin(i / 9) * 40])).length > 100, 'un trazo larguísimo no agota la pila');
{ const p = [[0, 0], [10, 5], [20, 0], [30, 9]], c = Z.curva(p); ok(c.length === 3 && c.every((t, i) => t[4] === p[i + 1][0] && t[5] === p[i + 1][1]), 'la curva pasa por cada punto'); igual(Z.curva([[1, 1]]), [], 'de un punto no sale curva'); }

/* ===== 20 garabatos ===== */
const tiembla = (p, r, k) => p.map(([x, y]) => [x + (r() - 0.5) * k, y + (r() - 0.5) * k]);
const elipse = (cx, cy, a, b, de, hasta, n = 60) => Array.from({ length: n }, (_, i) => { const t = de + (hasta - de) * i / (n - 1); return [cx + a * Math.cos(t), cy + b * Math.sin(t)]; });
const recta = (a, b, n = 40, curva = 0) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), s = Math.sin(t * Math.PI) * curva * l; return [a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / l * s, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / l * s]; });
const R = azar(7), P = Math.PI, garabatos = [
  ['círculo cerrado', elipse(200, 200, 60, 60, 0, 2 * P), 'circulo'], ['círculo que no cierra', elipse(300, 200, 50, 52, 0.3, 1.85 * P), 'circulo'], ['círculo que se pasa', elipse(200, 200, 70, 66, 0, 2.25 * P), 'circulo'],
  ['círculo al revés', elipse(200, 200, 40, 41, 0, -2 * P), 'circulo'], ['círculo chico', elipse(100, 100, 16, 16, 0, 2 * P), 'circulo'], ['círculo grande', elipse(600, 400, 260, 250, 1, 1 + 2 * P, 150), 'circulo'],
  ['óvalo ancho', elipse(300, 300, 120, 50, 0, 2 * P), 'circulo'], ['óvalo alto', elipse(300, 300, 45, 110, 2, 2 + 1.95 * P), 'circulo'],
  ['flecha a la derecha', recta([50, 50], [250, 60]), 'flecha'], ['flecha hacia arriba', recta([200, 400], [210, 120]), 'flecha'], ['flecha en diagonal', recta([400, 400], [150, 180]), 'flecha'], ['flecha apenas curva', recta([50, 200], [350, 220], 50, 0.05), 'flecha'], ['flecha corta', recta([50, 50], [90, 74]), 'flecha'],
  ['flecha con su punta dibujada', [...recta([50, 200], [300, 200]), ...recta([300, 200], [265, 180], 12), ...recta([265, 180], [300, 200], 12), ...recta([300, 200], [266, 222], 12)], 'flecha'], ['flecha con media punta', [...recta([100, 400], [300, 260]), ...recta([300, 260], [258, 262], 10)], 'flecha'],
  ['zigzag', [...recta([50, 50], [100, 150]), ...recta([100, 150], [150, 50]), ...recta([150, 50], [200, 150])], null], ['una ele', [...recta([50, 50], [50, 250]), ...recta([50, 250], [200, 250])], null], ['una ese', Array.from({ length: 80 }, (_, i) => [100 + Math.sin(i / 79 * 2 * P) * 60, 50 + i * 3]), null],
  ['un punto', [[10, 10], [11, 10], [11, 11], [10, 11]], null], ['un cuadrado', [...recta([50, 50], [250, 50]), ...recta([250, 50], [250, 250]), ...recta([250, 250], [50, 250]), ...recta([50, 250], [50, 50])], null],
];
igual(garabatos.length, 20, 'son 20 garabatos');
for (const [n, p, e] of garabatos) for (const k of [0, 3]) { const r = Z.reconocer(tiembla(p, R, k)); ok((r ? r.tipo : null) === e, `${n}${k ? ', con pulso' : ''}`, `salió ${r && r.tipo}`); }
{ const c = Z.reconocer(elipse(200, 200, 60, 58, 0, 2 * P)); ok(Math.hypot(c.p[0][0] - 200, c.p[0][1] - 200) < 2 && c.p[1][0] === c.p[1][1], 'casi redondo queda redondo, en su lugar'); const o = Z.reconocer(elipse(300, 300, 120, 50, 0, 2 * P)); ok(o.p[1][0] > 2 * o.p[1][1], 'un óvalo sigue siendo óvalo'); const f = Z.reconocer(garabatos[13][1]); ok(Math.hypot(f.p[1][0] - 300, f.p[1][1] - 200) < 1, 'la punta de la flecha queda donde se dibujó'); }

/* ===== deshacer y rehacer ===== */
{
  const t = (n) => ({ tipo: 'lapiz', p: [[n, n]], g: 4, color: 'tinta', n }), z = Z.pizarraNueva(), fotos = [z.lista], paso = (f) => { f(); fotos.push(z.lista); };
  igual([Z.deshacer(z), Z.rehacer(z)], [false, false], 'vacía no hay nada que deshacer');
  for (let i = 0; i < 5; i++) paso(() => Z.agregar(z, t(i))); paso(() => Z.quitar(z, z.lista[2])); paso(() => Z.agregar(z, t(9))); paso(() => Z.limpiar(z)); paso(() => Z.agregar(z, t(10)));
  for (let i = fotos.length - 2; i >= 0; i--) { Z.deshacer(z); ok(z.lista === fotos[i], `deshacer ${fotos.length - 1 - i}: queda exactamente como estaba`); } ok(!Z.deshacer(z), 'y ahí se termina');
  for (let i = 1; i < fotos.length; i++) { Z.rehacer(z); ok(z.lista === fotos[i], `rehacer ${i}: exacto`); } ok(!Z.rehacer(z), 'y ahí se termina');
  Z.deshacer(z); Z.agregar(z, t(11)); ok(!Z.rehacer(z), 'dibujar después de deshacer empieza otra historia');
  const antes = z.atras.length; Z.quitar(z, t(99)); igual(z.atras.length, antes, 'borrar donde no hay nada no cuenta como un paso'); Z.limpiar(z); const v = z.atras.length; Z.limpiar(z); igual(z.atras.length, v, 'ni borrar todo dos veces');
  for (let i = 0; i < 400; i++) Z.agregar(z, t(i)); ok(z.atras.length <= Z.MAX_PASOS && z.lista.length <= Z.MAX_TRAZOS, 'la historia y los trazos tienen tope');
  const y = Z.pizarraNueva(), a = t(1), b = t(2), c = t(3); for (const q of [a, b, c]) Z.agregar(y, q); Z.olvidar(y, [b]); igual(y.lista.map((q) => q.n), [1, 3], 'lo que se desvaneció ya no está'); Z.deshacer(y); igual(y.lista.map((q) => q.n), [1], 'y deshacer no lo trae de vuelta'); Z.deshacer(y); igual(y.lista, [], 'ni deja pasos que no hacen nada'); ok(!Z.deshacer(y), 'fin');
}

/* ===== la tinta que se desvanece ===== */
igual([Z.vivo({}, 1e9), Z.vivo({ nace: 1000 }, 1000), Z.vivo({ nace: 1000 }, 6000), Z.vivo({ nace: 1000 }, 7000), Z.vivo({ nace: 1000 }, 9999)], [1, 1, 1, 0, 0], 'dura 6 segundos'); ok(Z.vivo({ nace: 0 }, 5550) > 0 && Z.vivo({ nace: 0 }, 5550) < 1, 'y se va de a poco');

/* ===== borrar uno ===== */
ok(Z.distancia({ tipo: 'lapiz', p: [[0, 0], [100, 0]], g: 4 }, [50, 10]) === 8, 'a un trazo'); ok(Z.distancia({ tipo: 'circulo', p: [[0, 0], [50, 50]], g: 4 }, [0, 0]) > 45, 'el centro de un círculo no es el círculo'); ok(Z.distancia({ tipo: 'circulo', p: [[0, 0], [50, 50]], g: 4 }, [50, 1]) < 1, 'su orilla sí'); ok(Z.distancia({ tipo: 'lapiz', p: [[5, 5]], g: 4 }, [5, 5]) === 0, 'a un punto');
{ const c = Z.caja({ tipo: 'flecha', p: [[0, 0], [100, 0]], g: 6 }); ok(c.y0 < -8 && c.y1 > 8, 'la caja de una flecha incluye su punta'); }

/* ===== quién dibuja y quién gira ===== */
const q = (e, s) => Z.quien(e, { herramienta: 'lapiz', ...s });
igual([q({ tipo: 'mouse' }), q({ tipo: 'mouse', boton: 2 }), q({ tipo: 'touch' }), q({ tipo: 'touch', dedos: 2 }), q({ tipo: 'pen' }), q({ tipo: 'touch' }, { lapiz: true }), q({ tipo: 'pen' }, { lapiz: true }), q({ tipo: 'mouse' }, { espacio: true }), q({ tipo: 'mouse' }, { herramienta: 'girar' })],
  ['trazo', 'vista', 'trazo', 'vista', 'trazo', 'vista', 'trazo', 'vista', 'vista'], 'mouse, dedo, dos dedos, lápiz digital, espacio y «Mover la vista»');

/* ===== pegado al modelo, y cambio de tamaño ===== */
{ const v = Z.llevar({ x: 100, y: 100, prof: 10 }, { x: 300, y: 50, prof: 5 }); igual([100 * v.k + v.x, 100 * v.k + v.y, v.k], [300, 50, 2], 'el trazo sigue al átomo y crece al acercarse'); const n = Z.llevar({ x: 7, y: 9, prof: 3 }, { x: 7, y: 9, prof: 3 }); igual([n.k, n.x, n.y], [1, 0, 0], 'si nada se movió, no se mueve'); }
{ const t = { tipo: 'circulo', p: [[683, 384], [40, 40]], g: 4 }, r = Z.reubicar(t, { w: 1366, h: 768 }, { w: 844, h: 390 }), v = Z.reubicar(r, { w: 844, h: 390 }, { w: 1366, h: 768 }); igual(r.p[0], [422, 195], 'el centro sigue al centro'); ok(Math.abs(v.p[1][0] - 40) < 1e-9 && Math.abs(v.p[0][0] - 683) < 1e-9, 'girar el celular y volver lo deja igual'); }

/* ===== colores ===== */
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const [id, t] of Object.entries(TEMA3D)) {
  const c = Z.tonos(!!t.oscuro, t.tinta), min = id === 'contraste' ? 7 : 4.5;
  for (const [k] of Z.COLORES) ok(con(c[k], t.fondo) >= min && con(c[k], c.borde) >= 3, `${id}, ${k}: ${con(c[k], t.fondo).toFixed(1)} a 1 con el fondo y ${con(c[k], c.borde).toFixed(1)} con su borde`);
  ok(new Set(Z.COLORES.map(([k]) => c[k])).size === 3, `${id}: tres colores distintos`);
}

/* ===== la tecla Y ===== */
const y = (alt) => ({ key: 'y', code: 'KeyY', altKey: !!alt, ctrlKey: false, metaKey: false, shiftKey: false });
igual([filtrarTecla(y(), 'si', false), filtrarTecla(y(), 'no', false), filtrarTecla(y(), 'alt', false)], ['pasa', 'calla', 'calla'], 'sola: funciona, y se apaga con el ajuste'); ok(typeof filtrarTecla(y(true), 'alt', false) === 'object', 'con Alt, si se pidió así');
igual(Z.HERRAMIENTAS.length, 6, 'seis herramientas');
console.log(`pizarra: ${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
