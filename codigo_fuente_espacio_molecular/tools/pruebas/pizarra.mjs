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
igual(Z.HERRAMIENTAS.length, 7, 'siete herramientas, con «Seleccionar»');

/* ===== ajustar una figura antes de fijarla ===== */
{
  const lim = { x0: 5, y0: 5, x1: 795, y1: 595 }, c = () => ({ tipo: 'circulo', p: [[200, 200], [50, 40]], g: 4, color: 'tinta' }), f = () => ({ tipo: 'flecha', p: [[100, 100], [200, 150]], g: 4, color: 'rojo' }), cj = (p) => Z.caja({ tipo: 'circulo', p, g: 4 });
  igual([Z.esFigura(c()), Z.esFigura(f()), Z.esFigura({ tipo: 'lapiz', p: [[0, 0]] }), Z.esFigura(null)], [true, true, false, false], 'solo la flecha y el círculo se ajustan');
  igual(Z.moverFigura(c(), 30, -20, lim), [[230, 180], [50, 40]], 'mover un círculo no cambia su tamaño'); igual(Z.moverFigura(f(), 10, 10, lim), [[110, 110], [210, 160]], 'mover una flecha la lleva entera');
  igual(Z.moverFigura(c(), -999, 999, lim), [[55, 555], [50, 40]], 'no se sale de la pantalla'); igual(Z.moverFigura(f(), 9999, 0, lim), [[695, 100], [795, 150]], 'la flecha tampoco');
  { const t = c(), foto = JSON.stringify(t); Z.moverFigura(t, 5, 5, lim); Z.tirarFigura(t, 'tam', 9, 9, lim); igual(JSON.stringify(t), foto, 'la figura de partida no se toca: se tira siempre desde ella'); }
  { const p = Z.tirarFigura(c(), 'ancho', 40, 99, lim), b = cj(p); igual([b.x0, b.y0, b.x1, b.y1], [150, 160, 290, 240], 'ancho: crece a la derecha y el alto queda igual'); }
  { const p = Z.tirarFigura(c(), 'alto', 99, 20, lim), b = cj(p); igual([b.x0, b.y0, b.x1, b.y1], [150, 160, 250, 260], 'alto: crece hacia abajo y el ancho queda igual'); }
  { const p = Z.tirarFigura(c(), 'tam', 50, 0, lim), b = cj(p); ok(b.x0 === 150 && b.y0 === 160 && Math.abs(p[1][0] / p[1][1] - 50 / 40) < 1e-9 && b.x1 === 300, 'tamaño: crece sin deformarse, desde la misma esquina', JSON.stringify(b)); }
  for (const q of ['ancho', 'alto', 'tam']) { const p = Z.tirarFigura(c(), q, -9999, -9999, lim), g = Z.tirarFigura(c(), q, 9999, 9999, lim), b = cj(g); ok(Math.min(...p[1]) >= Z.MENOR - 1e-9, `${q}: hay un tamaño menor`, p); ok(b.x1 <= lim.x1 + 1e-9 && b.y1 <= lim.y1 + 1e-9, `${q}: y uno mayor, el de la pantalla`, JSON.stringify(b)); }
  igual(Z.tirarFigura(f(), 'punta', 50, 50, lim), [[100, 100], [250, 200]], 'la punta se lleva sola'); igual(Z.tirarFigura(f(), 'cola', -50, 0, lim), [[50, 100], [200, 150]], 'la cola también');
  { const p = Z.tirarFigura(f(), 'punta', -100, -50, lim); ok(Math.abs(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) - Z.CORTA) < 1e-9, 'una flecha no se queda sin largo', p); }
  const pisa = (a, b) => a[0] < b.x1 && a[1] > b.x0 && a[2] < b.y1 && a[3] > b.y0; let malos = 0, n = 0;
  for (const s of [32, 40]) for (const t of [c(), f(), { ...c(), p: [[20, 20], [14, 14]] }, { ...c(), p: [[400, 300], [390, 290]] }, { ...c(), p: [[780, 580], [14, 14]] }, { ...f(), p: [[790, 10], [760, 10]] }]) for (const tapas of [[], [{ x0: 0, y0: 0, x1: 60, y1: 500 }], [{ x0: 740, y0: 0, x1: 800, y1: 600 }, { x0: 0, y0: 0, x1: 800, y1: 50 }]]) {
    const m = Z.mandos(t, s, lim, tapas), R = [m.mover, m.listo, m.quitar].map(([x, y]) => [x - s / 2, x + s / 2, y - s / 2, y + s / 2]); n++;
    if (R.some((r) => r[0] < lim.x0 - 0.01 || r[1] > lim.x1 + 0.01 || r[2] < lim.y0 - 0.01 || r[3] > lim.y1 + 0.01 || tapas.some((q) => pisa(r, q))) || R[1][0] - R[0][1] < 5.9 || R[0][0] - R[2][1] < 5.9 || Object.values(m.tiradores).some(([x, y]) => x - 0.45 * s < lim.x0 - 5.01 || x + 0.45 * s > lim.x1 + 5.01 || y - 0.45 * s < lim.y0 - 5.01 || y + 0.45 * s > lim.y1 + 5.01)) malos++;
  }
  igual(malos, 0, `«borrar», «mover» y ✓ quedan dentro de la pantalla, separados y sin tapar la interfaz (${n} casos)`);
  { const m = Z.mandos(c(), 32, lim); ok(m.arriba && m.mover[0] === 200 && m.mover[1] < m.caja.y0 && m.listo[0] === m.caja.x1, 'mover va arriba al medio y ✓ arriba a la derecha', JSON.stringify(m)); }
  // confirmar deja un solo paso; descartar deja todo como antes
  const z = Z.pizarraNueva(), t = c(); Z.agregar(z, { tipo: 'lapiz', p: [[1, 1]], g: 4 }); Z.agregar(z, t); t.p = Z.moverFigura(t, 30, 0, lim); t.p = Z.tirarFigura(t, 'ancho', 20, 0, lim); igual([z.lista.length, z.atras.length], [2, 2], 'ajustar no llena la historia'); Z.deshacer(z); igual(z.lista.length, 1, 'quitarla deja lo de antes'); Z.rehacer(z); igual(z.lista[1].p[0][0], 240, 'y rehacer la trae como quedó');
}

/* ===== el círculo nace donde se aprieta y crece hacia el cursor, en los cuatro cuadrantes ===== */
{
  const c0 = [400, 300]; let malos = [];
  for (const [n, sx, sy] of [['abajo a la derecha', 1, 1], ['abajo a la izquierda', -1, 1], ['arriba a la derecha', 1, -1], ['arriba a la izquierda', -1, -1]]) for (const [w, h] of [[120, 80], [60, 200], [31, 31]]) {
    const fin = [c0[0] + sx * w, c0[1] + sy * h], b = Z.caja({ tipo: 'circulo', p: Z.ovaloEntre(c0, fin), g: 4 }), z = Z.caja({ tipo: 'circulo', p: Z.ovaloFirme(c0, fin), g: 4 });
    const esp = [Math.min(c0[0], fin[0]), Math.min(c0[1], fin[1]), Math.max(c0[0], fin[0]), Math.max(c0[1], fin[1])];
    for (const q of [b, z]) if ([q.x0, q.y0, q.x1, q.y1].some((v, i) => Math.abs(v - esp[i]) > 1e-9)) malos.push(`${n} ${w}×${h}`);
    const r = Z.caja({ tipo: 'circulo', p: Z.ovaloEntre(c0, fin, true), g: 4 }), m = Math.max(w, h), k = [sx > 0 ? r.x0 : r.x1, sy > 0 ? r.y0 : r.y1];
    if (Math.abs(r.x1 - r.x0 - m) > 1e-9 || Math.abs(r.y1 - r.y0 - m) > 1e-9 || Math.hypot(k[0] - 400, k[1] - 300) > 1e-9) malos.push(`redondo, ${n} ${w}×${h}`);
  }
  igual(malos, [], 'encierra exactamente la zona recorrida, y con Mayúscula queda redondo desde el mismo punto');
  { const b = Z.caja({ tipo: 'circulo', p: Z.ovaloFirme([100, 100], [200, 101]), g: 4 }); igual([b.x0, b.y0, b.x1, b.y1], [100, 100, 200, 128], 'uno casi plano se abre, sin moverse del punto donde nació'); }
  { const b = Z.caja({ tipo: 'circulo', p: Z.ovaloFirme([100, 100], [60, 97]), g: 4 }); igual([b.x0, b.y0, b.x1, b.y1], [60, 72, 100, 100], 'también hacia arriba y a la izquierda'); }
}

/* ===== «Seleccionar»: qué trazo se toca, y cambiar uno ya hecho ===== */
{
  const lin = { tipo: 'lapiz', p: [[0, 0], [100, 0]], g: 4, color: 'tinta' }, fl = { tipo: 'flecha', p: [[0, 40], [100, 40]], g: 4, color: 'rojo' }, gran = { tipo: 'circulo', p: [[50, 20], [200, 150]], g: 4, color: 'azul' }, chico = { tipo: 'circulo', p: [[300, 20], [30, 30]], g: 4, color: 'azul' }, L = [lin, fl, gran, chico], en = (x, y, a) => L.indexOf(Z.enPunto(L, [x, y], a));
  igual([en(50, 5), en(50, 36), en(250, 20), en(300, 50)], [0, 1, 2, 3], 'se elige la línea que se toca'); igual(en(50, 90), 2, 'dentro de un círculo, sin tocar otra cosa, se elige ese círculo'); igual(en(300, 20), 3, 'y si hay uno dentro de otro lado, el suyo'); igual(en(600, 600), -1, 'lejos de todo no se elige nada');
  igual(en(50, 20), 2, 'con el mouse, a 18 píxeles de la línea, no la toma'); ok([0, 1].includes(en(50, 20, 22)), 'con el dedo, a 18 píxeles, toma la línea y no el círculo de afuera');
  { const dos = [lin, { ...lin }]; igual(dos.indexOf(Z.enPunto(dos, [50, 0])), 1, 'de dos iguales, el de encima'); }
  { const adentro = { tipo: 'circulo', p: [[50, 20], [60, 60]], g: 4 }; igual(Z.enPunto([adentro, gran], [90, 60], 2), adentro, 'de dos círculos uno dentro del otro, el más chico'); }
  igual(Z.enPunto([lin], [50, 0], 12, () => null), null, 'el que ya no se ve no se elige'); igual(Z.enPunto([lin], [300, 100], 12, () => ({ x: 200, y: 100, k: 2 })), lin, 'uno pegado al modelo se toca donde se ve ahora');
  { const f = JSON.stringify(gran), k = Z.copiaDe({ ...gran, ancla: { o: 1 }, nace: 5 }, { x: 10, y: 20, k: 2 }); igual([k.p, k.g, k.ancla, k.nace, k.color], [[[110, 60], [400, 300]], 8, undefined, undefined, 'azul'], 'la copia queda donde se ve, suelta del modelo'); Z.copiaDe(gran).p[0][0] = 999; igual(JSON.stringify(gran), f, 'y el original no cambia'); }
  // mover, estirar, cambiar el color y borrar uno solo, y deshacer cada cosa
  const lim = { x0: 5, y0: 5, x1: 795, y1: 595 }, z = Z.pizarraNueva(); for (const t of L) Z.agregar(z, t); const foto = z.lista, n0 = z.atras.length;
  const c1 = Z.copiaDe(fl); Z.cambiar(z, fl, c1); c1.p = Z.moverFigura(c1, 50, 60, lim); igual([z.lista.indexOf(c1), z.lista.length, fl.p[0]], [1, 4, [0, 40]], 'el cambiado entra en el mismo lugar y el de antes no se toca');
  const c2 = Z.copiaDe(c1); Z.cambiar(z, c1, c2); c2.color = 'azul'; Z.quitar(z, c2); igual([z.lista.length, z.lista.includes(lin), z.lista.includes(gran)], [3, true, true], 'borrar uno no toca a los demás'); igual(z.atras.length - n0, 3, 'cada cosa es un paso');
  Z.deshacer(z); igual(z.lista[1].color, 'azul', 'deshacer 1: vuelve el borrado'); Z.deshacer(z); igual([z.lista[1].color, z.lista[1].p[0]], ['rojo', [50, 100]], 'deshacer 2: vuelve su color'); Z.deshacer(z); ok(z.lista === foto, 'deshacer 3: vuelve a su lugar, exacto'); igual(Z.cambiar(z, { p: [] }, c1).lista, foto, 'cambiar uno que ya no está no hace nada');
  // los trazos a mano también se mueven y se estiran
  const m = { tipo: 'lapiz', p: [[100, 100], [150, 140], [200, 120]], g: 4 }, cj = (p) => { const b = Z.caja({ tipo: 'lapiz', p, g: 4 }); return [b.x0, b.y0, b.x1, b.y1]; };
  igual(Z.moverFigura(m, 10, -20, lim), [[110, 80], [160, 120], [210, 100]], 'a mano: se mueve entero'); igual(cj(Z.moverFigura(m, -999, 0, lim)), [5, 100, 105, 140], 'sin salirse de la pantalla');
  igual(cj(Z.tirarFigura(m, 'ancho', 100, 50, lim)), [100, 100, 300, 140], 'el ancho, sin tocar el alto'); igual(cj(Z.tirarFigura(m, 'alto', 50, 40, lim)), [100, 100, 200, 180], 'el alto, sin tocar el ancho'); igual(cj(Z.tirarFigura(m, 'tam', 100, 0, lim)), [100, 100, 300, 180], 'los dos a la vez, sin deformarlo');
  { const r = { tipo: 'lapiz', p: [[100, 100], [200, 100]], g: 4 }; igual(Z.tirarFigura(r, 'alto', 0, 50, lim), r.p, 'una línea derecha no tiene alto que estirar'); igual(Z.tirarFigura(r, 'tam', 50, 0, lim), [[100, 100], [250, 100]], 'pero sí se alarga'); igual(Z.tirarFigura({ ...r, p: [[7, 7]] }, 'tam', 50, 50, lim), [[7, 7]], 'y un punto queda igual'); }
  for (const q of ['ancho', 'alto', 'tam']) for (const d of [-9999, 9999]) { const b = cj(Z.tirarFigura(m, q, d, d, lim)); ok(b.every(Number.isFinite) && b[2] - b[0] >= 27.9 && b[3] - b[1] >= 27.9 && b[2] <= 795.01 && b[3] <= 595.01, `a mano, ${q}: tiene un tamaño menor y uno mayor`, b.join()); }
}

/* ===== Ctrl, mientras se raya, es solo para los atajos ===== */
{
  const K = (key, m = {}) => ({ key, ctrlKey: key === 'Control', metaKey: key === 'Meta', shiftKey: false, altKey: false, ...m });
  igual([K('Control'), K('z', { ctrlKey: true }), K('y', { ctrlKey: true }), K('z', { ctrlKey: true, shiftKey: true }), K('Meta'), K('z', { metaKey: true }), K('w', { ctrlKey: true })].map((e) => Z.soloAtajo(e, true)), Array(7).fill(true), 'ni sola ni con otra tecla llega a mover la cámara');
  igual([K('w'), K('a'), K('Shift')].map((e) => Z.soloAtajo(e, true)), [false, false, false], 'las demás teclas siguen moviendo la vista'); igual([K('Control'), K('z', { ctrlKey: true })].map((e) => Z.soloAtajo(e, false)), [false, false], 'y sin la pizarra, Ctrl vuelve a bajar');
}

/* ===== la barra: secciones, orden y lugar ===== */
{
  const V = (nivel, herr = 'girar', orden) => Z.visibles({ orden, nivel, herr }), cuenta = (v) => v.herramientas.length + (v.colores ? 3 : 0) + (v.editar ? 2 : 0);
  igual([1, 2, 3, 4].map((n) => cuenta(V(n))), [3, 7, 10, 12], 'cada paso agrega una sección entera'); igual(V(1).herramientas, Z.ORDEN.slice(0, 3), 'lo más chico: tres herramientas');
  igual(V(1, 'goma').herramientas, [...Z.ORDEN.slice(0, 3), 'goma'], 'la herramienta en uso se ve aunque su sección esté guardada');
  igual([Z.pasoNivel(1, -1), Z.pasoNivel(4, 1), Z.pasoNivel(2, 1), Z.pasoNivel(3, -1)], [1, 4, 3, 2], 'los pasos tienen tope');
  let o = Z.ORDEN.slice(); for (const [id, d] of [['goma', -1], ['goma', -1], ['goma', -1], ['goma', -1], ['goma', -1], ['circulo', -1], ['seleccionar', 1]]) o = Z.correr(o, id, d); igual(V(1, 'girar', o).herramientas, ['girar', 'goma', 'lapiz'], 'reordenar cambia las tres primeras'); igual([...o].sort(), [...Z.ORDEN].sort(), 'sin perder ninguna');
  igual(Z.correr(Z.ORDEN, 'girar', -1), Z.ORDEN, 'la primera no sube más'); igual(Z.correr(Z.ORDEN, 'goma', 1), Z.ORDEN, 'ni la última baja'); igual(Z.correr(Z.ORDEN, 'nada', 1), Z.ORDEN, 'una que no existe no cambia nada');
  for (const roto of [null, undefined, 5, 'x', [], { orden: 7 }, { orden: ['x', '<img>', null] }, { grande: 3, chica: [] }, { grande: { nivel: 99, sitio: [2, 0] } }, { chica: { nivel: '2', sitio: [NaN, 0] } }]) { const b = Z.sanearBarra(roto); ok(b.orden.length === 7 && Z.deFabrica(b), `guardado roto (${JSON.stringify(roto)}): queda como venía`, JSON.stringify(b)); }
  igual(Z.sanearBarra({ orden: ['goma', 'lapiz', 'goma', 'otra'] }).orden, ['goma', 'lapiz', 'girar', 'seleccionar', 'resaltador', 'flecha', 'circulo'], 'las que falten se agregan al final y no se repiten');
  const bueno = { v: 1, orden: ['lapiz', 'goma', 'circulo', 'girar', 'seleccionar', 'resaltador', 'flecha'], grande: { nivel: 2, sitio: [0.25, 1] }, chica: { nivel: null, sitio: null } }; igual(Z.sanearBarra(JSON.parse(JSON.stringify(bueno))), bueno, 'lo guardado vuelve igual'); ok(!Z.deFabrica(bueno), 'y se sabe que cambió');
  let fuera = 0, ida = 0; const lim = (W, H) => ({ x0: 6, y0: 6, x1: W - 6, y1: H - 6 });
  for (const [W, H] of [[1920, 1080], [1366, 768], [390, 844], [844, 390]]) for (const [w, h] of [[52, 300], [96, 380], [300, 54]]) for (const p of [[0, 0], [1, 1], [0.5, 0.3], [1, 0]]) {
    const q = Z.deParte(p, { w, h }, lim(W, H)); if (q.x < 6 || q.y < 6 || q.x + w > W - 5 || q.y + h > Math.max(H - 5, h + 6)) fuera++; const r = Z.aParte({ ...q, w, h }, lim(W, H)); if (H > h + 12 && (Math.abs(r[0] - p[0]) > 0.01 || Math.abs(r[1] - p[1]) > 0.02)) ida++;
  }
  igual([fuera, ida], [0, 0], 'la barra nunca queda fuera al cambiar de pantalla, y vuelve al mismo lugar');
  const L = lim(1366, 768), panel = { x0: 0, y0: 0, x1: 408, y1: 640 }, pie = { x0: 0, y0: 720, x1: 1366, y1: 768 };
  const a = Z.lugarLibre({ x: 300, y: 200, w: 52, h: 300 }, [panel, pie], L); ok(a.libre && a.x === 414 && a.y === 200, 'si se suelta sobre un panel, va al lado', JSON.stringify(a)); igual(Z.lugarLibre({ x: 700, y: 100, w: 52, h: 300 }, [panel, pie], L), { x: 700, y: 100, libre: true }, 'donde no tapa nada, se queda');
  ok(!Z.lugarLibre({ x: 0, y: 0, w: 52, h: 300 }, [{ x0: 0, y0: 0, x1: 1366, y1: 768 }], L).libre, 'si no hay lugar, lo dice y queda dentro');
}
console.log(`pizarra: ${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
