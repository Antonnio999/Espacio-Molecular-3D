// «Crear lámina» (1.6.0, bloque F): las cuentas de src/lamina_calc.js. El dibujo de verdad se revisa en Edge (guion-lamina.mjs).
import zlib from 'node:zlib';
import { TAMANOS, medidas, mosaico, encaje, contorno, ajustar, barraEscala, reparto, agrandes, desfases, opacidadDe, pasarPixeles, enGris, crc32, conDatos, leerDatos, esPNG, descripcion } from '../../src/lamina_calc.js';
import { crearFichas } from '../../src/interrogar_calc.js';

let fallas = 0, van = 0;
const ok = (que, si, mas = '') => { van++; if (!si) { fallas++; console.log(`✗ ${que}${mas !== '' ? `: ${mas}` : ''}`); } };
const igual = (que, a, b) => ok(que, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const cerca = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

/* ---------- medidas ---------- */
const PC = { w: 1366, h: 768, dpr: 1 }, CEL = { w: 390, h: 844, dpr: 3 };
igual('los tamaños', TAMANOS.map((t) => { const m = medidas(t.id, PC); return `${m.id} ${m.W}×${m.H}`; }), ['diapositiva 3840×2160', 'carta 3300×2550', 'media 2550×1650', 'cuadrada 2048×2048', 'pantalla 1366×768']);
for (const t of TAMANOS) {
  const m = medidas(t.id, CEL, 2560), n = medidas(t.id, CEL);
  ok(`${t.id}: en el celular no pasa de 2560`, Math.max(m.W, m.H) <= 2560, `${m.W}×${m.H}`);
  ok(`${t.id}: y conserva su forma`, cerca(m.W / m.H, n.W / n.H, 0.002));
  if (n.ppp) ok(`${t.id}: y mide lo mismo en papel`, cerca(m.W / m.ppp, n.W / n.ppp, 0.01));
}
ok('Carta: 11 × 8,5 pulgadas', cerca(3300 / medidas('carta', PC).ppp, 11) && cerca(2550 / medidas('carta', PC).ppp, 8.5));
ok('en papel, la letra mínima mide 8 puntos', cerca(medidas('carta', PC).letra / 300 * 72, 8) && cerca(medidas('carta', CEL, 2560).letra / medidas('carta', CEL, 2560).ppp * 72, 8));
igual('un tamaño que no existe es la diapositiva', medidas('nada', PC).id, 'diapositiva');

/* ---------- mosaico ---------- */
for (const [W, H, lado] of [[3840, 2160, 1024], [3300, 2550, 1024], [2048, 2048, 1024], [1366, 768, 1024], [1170, 2532, 1024], [1024, 1024, 1024], [1025, 1, 1024], [37, 23, 7]]) {
  const l = mosaico(W, H, lado), chico = W * H < 5000;
  ok(`${W}×${H}: las baldosas suman justo la hoja`, l.reduce((a, b) => a + b.w * b.h, 0) === W * H);
  ok(`${W}×${H}: ninguna se sale ni está vacía`, l.every((b) => b.w > 0 && b.h > 0 && b.x + b.w <= W && b.y + b.h <= H && b.w <= lado && b.h <= lado));
  ok(`${W}×${H}: ninguna pisa a otra`, !l.some((a, i) => l.some((b, j) => j > i && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h)));
  if (chico) { const v = new Uint8Array(W * H); for (const b of l) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) v[(b.y + y) * W + b.x + x]++; ok(`${W}×${H}: cada píxel, una vez`, v.every((n) => n === 1)); }
}

/* ---------- encuadre ---------- */
for (const [z, h_] of [[{ x0: 100, y0: 60, x1: 1100, y1: 660 }, { x0: 60, y0: 120, x1: 3780, y1: 2000 }], [{ x0: 0, y0: 80, x1: 390, y1: 560 }, { x0: 40, y0: 40, x1: 2500, y1: 1300 }], [{ x0: 5, y0: 5, x1: 5, y1: 5 }, { x0: 0, y0: 0, x1: 10, y1: 10 }]]) {
  const e = encaje(z, h_), X = (x) => (x - e.x) * e.s, Y = (y) => (y - e.y) * e.s;
  ok('la zona del modelo cabe entera en el hueco', X(z.x0) >= h_.x0 - 1e-6 && X(z.x1) <= h_.x1 + 1e-6 && Y(z.y0) >= h_.y0 - 1e-6 && Y(z.y1) <= h_.y1 + 1e-6);
  ok('y queda al centro', cerca(X((z.x0 + z.x1) / 2), (h_.x0 + h_.x1) / 2) && cerca(Y((z.y0 + z.y1) / 2), (h_.y0 + h_.y1) / 2));
  ok('la escala es un número de verdad', Number.isFinite(e.s) && e.s > 0);
}

/* ---------- barra de escala ---------- */
const redondo = (v) => { const m = v / 10 ** Math.floor(Math.log10(v) + 1e-9); return [1, 2, 5].some((u) => cerca(m, u, 1e-6)); };
for (let k = 0; k < 400; k++) {
  const px = 10 ** (-3 + k / 80), b = barraEscala(px, 600);
  if (!b || !redondo(b.pm) || b.px > 600 + 1e-6 || b.px < 600 / 2.5 - 1e-6 || !cerca(b.px, b.pm * px, 1e-6)) { ok(`barra de escala con ${px} px por pm`, false, JSON.stringify(b)); break; }
  if (k === 399) ok('la barra siempre es 1, 2 o 5 × 10ⁿ, cabe y ocupa al menos 2/5 de su lugar', true);
}
igual('100 pm', barraEscala(3, 400).texto, '100 pm'); igual('1000 pm se escribe 1 nm', barraEscala(0.3, 400).texto, '1 nm'); igual('medio nanómetro sigue en pm', barraEscala(0.5, 300).texto, '500 pm');
igual('con coma decimal', barraEscala(3000, 400).texto, '0,1 pm');
igual('sin medida no se inventa', [barraEscala(0, 400), barraEscala(NaN, 400), barraEscala(3, 0), barraEscala(Infinity, 9)], [null, null, null, null]);

/* ---------- la orilla ---------- */
for (const [W, H] of [[3840, 2160], [3300, 2550], [2550, 1650], [2048, 2048], [1366, 768], [844, 390], [1170, 2532]]) {
  const u = Math.min(W, H) / 1000;
  for (const n of [0, 1, 4, 10]) for (const [esc, cred] of [[0, 0], [300 * u, 0], [0, 700 * u], [420 * u, 760 * u]]) {
    const ley = Array.from({ length: n }, (_, i) => (90 + i * 13) * u), r = reparto({ W, H, titulo: true, leyenda: ley, escala: esc, credito: cred }), q = `${W}×${H} con ${n} colores${esc ? ', escala' : ''}${cred ? ', crédito' : ''}`;
    const filas = [r.titulo && { x0: 0, x1: W, y: r.titulo.y }, ...r.leyenda.map((p, i) => ({ x0: p.x, x1: p.x + ley[i], y: p.y })), r.escala && { x0: r.escala.x, x1: r.escala.x + esc, y: r.escala.y }, r.credito && { x0: r.credito.x - cred, x1: r.credito.x, y: r.credito.y }].filter(Boolean);
    ok(`${q}: todo dentro de la hoja`, filas.every((f) => f.x0 >= -1 && f.x1 <= W + 1 && f.y > 0 && f.y < H));
    ok(`${q}: nada encimado`, !filas.some((a, i) => filas.some((b, j) => j > i && Math.abs(a.y - b.y) < r.letra && a.x0 < b.x1 && b.x0 < a.x1)));
    ok(`${q}: el modelo se queda con más de la mitad del alto`, r.hueco.y1 - r.hueco.y0 > H * 0.5, (r.hueco.y1 - r.hueco.y0) / H);
    ok(`${q}: y nada escrito cae en su hueco`, filas.every((f) => f.y < r.hueco.y0 || f.y > r.hueco.y1));
  }
}
ok('en Carta, lo escrito en la orilla mide 8 puntos o más', reparto({ W: 3300, H: 2550 }).letra / 300 * 72 >= 8, reparto({ W: 3300, H: 2550 }).letra / 300 * 72);
{ const m = medidas('media', PC); ok('en Media carta la letra de la orilla no baja de 5,5 puntos', reparto({ W: m.W, H: m.H }).letra / m.ppp * 72 >= 5.5, reparto({ W: m.W, H: m.H }).letra / m.ppp * 72); }

/* ---------- letra que se lee ---------- */
{
  const c = (x, y, letra, w = 100) => ({ x, y, w, h: 24, letra, ax: 0.5, ay: 0.5 });
  igual('la que ya se lee no cambia', agrandes([c(0, 0, 40)], 33), [1]);
  ok('la chica llega al mínimo', cerca(agrandes([c(0, 0, 20)], 33)[0] * 20, 33));
  ok('con tope', agrandes([c(0, 0, 5)], 33)[0] === 1.8);
  const r = agrandes([c(0, 0, 20), c(112, 0, 20)], 33); ok("no crece si pisaría a la vecina", r[0] < 1.3 && 50 * (r[0] + r[1]) <= 112 + 1e-6, JSON.stringify(r));
  ok('las que ya se tocaban no se frenan entre sí', agrandes([c(0, 0, 20), c(50, 0, 20)], 33)[0] > 1.6);
}

/* ---------- líneas ---------- */
igual('una línea de 1 px va una vez', desfases(1.2), [[0, 0]]);
for (const g of [2, 3, 4, 9]) { const l = desfases(g), n = Math.min(4, g), xs = l.map((p) => p[0]); ok(`grosor ${g}: ${n} px de lado a lado, centrada`, cerca(Math.max(...xs) - Math.min(...xs), n - 1) && cerca(l.reduce((a, p) => a + p[0], 0), 0) && cerca(l.reduce((a, p) => a + p[1], 0), 0)); }
ok('varias pasadas suman la misma transparencia', [2, 3, 4].every((g) => cerca(1 - (1 - opacidadDe(0.7, g)) ** g, 0.7)) && opacidadDe(1, 3) === 1);

/* ---------- transparencia ---------- */
{
  // dos filas: la tarjeta las entrega de abajo hacia arriba y con el color multiplicado por su transparencia
  const de = Uint8Array.from([100, 50, 0, 128, 0, 0, 0, 0, /* arriba */ 255, 0, 0, 255, 10, 20, 30, 255]), a = pasarPixeles(de, new Uint8ClampedArray(16), 2, 2);
  igual('la fila de arriba queda arriba', [...a.slice(0, 8)], [255, 0, 0, 255, 10, 20, 30, 255]);
  igual('se deshace la multiplicación', [...a.slice(8, 12)], [199, 100, 0, 128]); igual('lo vacío queda vacío', [...a.slice(12)], [0, 0, 0, 0]);
  const g = pasarPixeles(de, new Uint8ClampedArray(16), 2, 2, true); ok('en gris, los tres colores iguales y la misma transparencia', [0, 4, 8].every((i) => g[i] === g[i + 1] && g[i] === g[i + 2]) && g[11] === 128);
  igual('el gris del rojo', enGris('#FF0000'), '#363636'); igual('blanco y negro no cambian', [enGris('#FFFFFF'), enGris('#000000')], ['#FFFFFF', '#000000']);
}

/* ---------- los datos dentro del PNG ---------- */
{
  const t32 = (n) => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], parte = (tipo, d) => { const x = [...Buffer.from(tipo), ...d]; return [...t32(d.length), ...x, ...t32(crc32(Uint8Array.from(x)))]; };
  igual('CRC conocido (IEND)', crc32(Buffer.from('IEND')), 0xAE426082);
  const png = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, ...parte('IHDR', [...t32(1), ...t32(1), 8, 6, 0, 0, 0]), ...parte('IDAT', [...zlib.deflateSync(Buffer.from([0, 1, 2, 3, 4]))]), ...parte('IEND', [])]);
  const con = conDatos(png, { ppp: 300, textos: { Title: 'Enlace iónico', Description: 'Se lee: Na⁺ y Cl⁻.', Vacio: '' } }), d = leerDatos(con);
  ok('sigue siendo un PNG sano', esPNG(con) && d.bien); igual('con sus medidas', [d.W, d.H, d.ppp], [1, 1, 300]);
  igual('y sus textos, con tildes y cargas', d.textos, { Title: 'Enlace iónico', Description: 'Se lee: Na⁺ y Cl⁻.' });
  igual('la imagen no cambia', [...con.slice(-(png.length - 33))], [...png.slice(33)]);
  const no = Uint8Array.from([1, 2, 3]); ok('lo que no es PNG vuelve igual', conDatos(no, { ppp: 300 }) === no && leerDatos(no) === null);
}

/* ---------- descripción ---------- */
igual('descripción', descripcion({ titulo: 'Agua', ejemplo: 'H₂O', letreros: ['Oxígeno', 'Hidrógeno', 'Hidrógeno', ' '], leyenda: ['oxígeno', 'hidrógeno'], escala: 'La barra de escala mide 100 pm' }),
  'Imagen del modelo 3D «Agua», con el ejemplo H₂O. Se lee: Oxígeno y Hidrógeno. Colores de los átomos: oxígeno y hidrógeno. La barra de escala mide 100 pm.'.replace('Oxígeno y Hidrógeno', 'Oxígeno e Hidrógeno').replace('oxígeno y hidrógeno', 'oxígeno e hidrógeno'));
ok('con números no se escriben los nombres', !/Protón/.test(descripcion({ titulo: 'Átomo', letreros: ['Protón'], numeros: 3 })) && /3 elementos con número/.test(descripcion({ titulo: 'Átomo', numeros: 3 })));
ok('muchos letreros se resumen', / y 6 más\.$/.test(descripcion({ titulo: 'x', letreros: Array.from({ length: 20 }, (_, i) => `n${i}`) })));

/* ---------- la pauta: las fichas vuelven a quedar como estaban ---------- */
{
  const f = crearFichas(); f.registrar([{ id: 'a', texto: 'Protón', prio: 1 }, { id: 'b', texto: 'Neutrón' }, { id: 'c', texto: 'Electrón' }]);
  f.poner(2, 'visible'); f.poner(3, 'pista'); f.registrar([{ id: 'a', texto: 'Protón', prio: 1 }, { id: 'b', texto: 'Neutrón' }]); // el electrón ya no está a la vista
  const antes = f.foto(), como = () => [1, 2, 3].map((n) => f.ficha(n).estado).join();
  const era = como(); f.todo(true); igual('todas a la vista', como(), 'visible,visible,visible'); f.reponer(antes); igual('y después, igual que antes', como(), era);
}
/* ---------- el aire que sobra ---------- */
{
  const w = 40, h_ = 20, d = new Uint8Array(w * h_ * 4), pinta = (x, y) => { d[((h_ - 1 - y) * w + x) * 4 + 3] = 255; }; ok('un cuadro vacío no tiene bordes', contorno(d, w, h_) === null);
  pinta(10, 4); pinta(29, 14); const c = contorno(d, w, h_); ok('los bordes de lo dibujado, con la fila de arriba arriba', c.x0 === 10 / 40 && c.x1 === 30 / 40 && Math.abs(c.y0 - 4 / 20) < 1e-9 && Math.abs(c.y1 - 15 / 20) < 1e-9, JSON.stringify(c));
  const z = { x0: 100, x1: 1100, y0: 50, y1: 650 }, dentro = (a) => a.x0 >= z.x0 - 1e-9 && a.x1 <= z.x1 + 1e-9 && a.y0 >= z.y0 - 1e-9 && a.y1 <= z.y1 + 1e-9;
  ok('sin nada dibujado, la zona entera', ajustar(z, null) === z);
  const a = ajustar(z, { x0: 300, x1: 900, y0: 200, y1: 500 }); ok('deja un poco de aire alrededor', a.x0 === 270 && a.x1 === 930 && a.y0 === 170 && a.y1 === 530, JSON.stringify(a));
  const q = ajustar(z, { x0: 590, x1: 610, y0: 340, y1: 360 }); ok('algo muy chico no se agranda más del tope', Math.abs((q.x1 - q.x0) - 1000 / 2.2) < 1e-6 && Math.abs((q.y1 - q.y0) - 600 / 2.2) < 1e-6 && dentro(q), JSON.stringify(q));
  const e = ajustar(z, { x0: 100, x1: 130, y0: 620, y1: 650 }); ok('ni se sale de la zona si está en una esquina', dentro(e) && e.x0 === 100 && e.y1 === 650, JSON.stringify(e));
  const g = ajustar(z, { x0: 0, x1: 1366, y0: 0, y1: 768 }); ok('si llena la pantalla, queda la zona de siempre', g.x0 === z.x0 && g.x1 === z.x1 && g.y0 === z.y0 && g.y1 === z.y1);
  const p = ajustar(z, { x0: 0, x1: 60, y0: 0, y1: 768 }); ok('lo que queda detrás de un panel no manda', dentro(p) && p.x1 > p.x0);
}
console.log(`lamina: ${van - fallas} de ${van}`);
if (fallas) process.exit(1);
