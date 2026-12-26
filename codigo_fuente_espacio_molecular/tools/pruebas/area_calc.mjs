// Zona libre de la pantalla (src/area_calc.js): el rectángulo que recibe el modelo no toca ningún recuadro y es el mejor
// para su forma. Se compara con una búsqueda a la fuerza y con los repartos reales de la 1.4.0.
import { mayorLibre, tamanoEn, ventanaDe } from '../../src/area_calc.js';

let n = 0, malos = 0;
const ok = (v, t) => { n++; if (!v) { malos++; console.error('MAL', t); } };
const caja = (x0, y0, w, h) => ({ x0, y0, x1: x0 + w, y1: y0 + h });
const parte = (a) => 100 * (a.x1 - a.x0) * (a.y1 - a.y0) / (a.W * a.H);
const pisa = (a, t, aire) => t.x0 - aire < a.x1 - 0.01 && t.x1 + aire > a.x0 + 0.01 && t.y0 - aire < a.y1 - 0.01 && t.y1 + aire > a.y0 + 0.01;

/* ---------- casos simples ---------- */
{
  const a = mayorLibre({ W: 1000, H: 500 });
  ok(a.entera && a.x1 === 1000 && a.y1 === 500, 'sin recuadros, toda la pantalla');
  const b = mayorLibre({ W: 1000, H: 500, tapas: [caja(0, 0, 200, 500)] });
  ok(b.x0 === 208 && b.x1 === 1000 && b.y0 === 0 && b.y1 === 500, 'una franja a la izquierda, con 8 px de aire');
  const c = mayorLibre({ W: 1000, H: 500, tapas: [caja(0, 0, 1000, 500)] });
  ok(c.entera, 'todo tapado: se entrega la pantalla entera');
  const d = mayorLibre({ W: 1000, H: 500, tapas: [caja(0, 0, 1000, 480)], aire: 0 });
  ok(d.entera, 'un hilo de 20 px no sirve');
  ok(mayorLibre({ W: 0, H: 0, tapas: [caja(0, 0, 5, 5)] }).entera, 'pantalla de 0 px no revienta');
  ok(mayorLibre({ W: 1000, H: 500, tapas: [caja(-300, -300, 200, 200), caja(2000, 0, 50, 50), caja(10, 10, 0, 40)] }).entera, 'lo de fuera de la pantalla y lo que mide 0 no cuenta');
  ok(tamanoEn(400, 100, 2) === 100 && tamanoEn(100, 100, 2) === 50, 'tamaño que alcanza una figura de 2 a 1');
}

/* ---------- la forma del modelo decide ---------- */
{
  // recuadro arriba a la izquierda: a su derecha queda un hueco alto; debajo, uno ancho
  const tapas = [caja(0, 0, 400, 300)], base = { W: 1000, H: 800, tapas, aire: 0 };
  const ancho = mayorLibre({ ...base, prop: 3 }), alto = mayorLibre({ ...base, prop: 0.5 });
  ok(ancho.x0 === 0 && ancho.y0 === 300, 'un modelo ancho va debajo del recuadro');
  ok(alto.x0 === 400 && alto.y0 === 0, 'uno alto va a su derecha');
  // empate de tamaño: se queda con el de más superficie
  const e = mayorLibre({ W: 1000, H: 400, tapas: [caja(300, 0, 100, 400)], aire: 0, prop: 0.5 });
  ok(e.x0 === 400 && e.x1 === 1000, 'con el mismo tamaño, gana el hueco de más superficie');
}

/* ---------- los repartos de la 1.4.0 ---------- */
{
  const riel = caja(0, 0, 56, 768), barra = caja(56, 720, 1310, 48), frase = caja(456, 688, 510, 28);
  const resumen = mayorLibre({ W: 1366, H: 768, tapas: [riel, barra, frase, caja(56, 0, 300, 200)], prop: 1.8 });
  const cerrado = mayorLibre({ W: 1366, H: 768, tapas: [riel, barra, frase, caja(64, 8, 220, 44)], prop: 1.8 });
  ok(parte(resumen) >= 55, `1366 con «Leer» en resumen: ${parte(resumen).toFixed(1)} %`);
  ok(parte(cerrado) >= 65 && parte(cerrado) > parte(resumen), `1366 con «Leer» cerrado: ${parte(cerrado).toFixed(1)} %`);
  const conHoja = mayorLibre({ W: 1366, H: 768, tapas: [riel, barra, frase, caja(56, 0, 300, 200), caja(1038, 8, 320, 420)], prop: 1.8 });
  ok(parte(conHoja) < parte(resumen) && !conHoja.entera, 'abrir una hoja achica la zona libre');
  const cel = mayorLibre({ W: 390, H: 844, tapas: [caja(0, 0, 390, 52), caja(0, 740, 390, 104), caja(0, 700, 390, 36)], prop: 0.9 });
  ok(cel.x0 === 0 && cel.x1 === 390 && cel.y0 === 60 && cel.y1 === 692, 'celular vertical: entre la fila de arriba y la frase');
}

/* ---------- a la fuerza: 400 repartos al azar ---------- */
let semilla = 7;
const azar = () => (semilla = (semilla * 48271) % 2147483647) / 2147483647;
for (let k = 0; k < 400; k++) {
  const W = 200 + Math.round(azar() * 40) * 10, H = 200 + Math.round(azar() * 30) * 10, prop = [0, 0.5, 1, 1.8, 3][k % 5], aire = k % 3 ? 0 : 10;
  const tapas = Array.from({ length: 1 + Math.floor(azar() * 6) }, () => caja(Math.floor(azar() * W / 10) * 10, Math.floor(azar() * H / 10) * 10, 10 + Math.floor(azar() * 14) * 10, 10 + Math.floor(azar() * 10) * 10));
  const a = mayorLibre({ W, H, tapas, prop, aire, minimo: 0 });
  ok(a.x0 >= 0 && a.y0 >= 0 && a.x1 <= W && a.y1 <= H, `caso ${k}: dentro de la pantalla`);
  if (a.entera) continue;
  ok(!tapas.some((t) => pisa(a, t, aire)), `caso ${k}: no pisa ningún recuadro`);
  // en una cuadrícula de 10 px (todo cae en ella) se busca el mejor a mano
  const cw = W / 10, ch = H / 10, llena = Array.from({ length: ch }, (_, y) => Array.from({ length: cw }, (_, x) => tapas.some((t) => t.x0 - aire < (x + 1) * 10 && t.x1 + aire > x * 10 && t.y0 - aire < (y + 1) * 10 && t.y1 + aire > y * 10)));
  let mejor = 0;
  for (let y0 = 0; y0 < ch; y0++) {
    const libre = Array(cw).fill(true);
    for (let y1 = y0; y1 < ch; y1++) {
      let corre = 0;
      for (let x = 0; x < cw; x++) { if (llena[y1][x]) libre[x] = false; corre = libre[x] ? corre + 1 : 0; if (corre) mejor = Math.max(mejor, tamanoEn(corre * 10, (y1 - y0 + 1) * 10, prop)); }
    }
  }
  const suyo = tamanoEn(a.x1 - a.x0, a.y1 - a.y0, prop);
  ok(suyo >= mejor * 0.92 - 0.01, `caso ${k}: ${suyo.toFixed(1)} frente a ${mejor.toFixed(1)} a la fuerza`);
}

/* ---------- la ventana por donde se mira: solo la achican las franjas que tapan un lado entero ---------- */
{
  const W = 1366, H = 768, v = ventanaDe(W, H, [caja(56, 0, 300, 768), caja(0, 0, 56, 768), caja(56, 718, 1310, 50), caja(900, 80, 300, 240)]);
  ok(v.x0 === 356 && v.y0 === 0 && v.x1 === 1366 && v.y1 === 718, `riel, «Leer» abierto y barra: ${JSON.stringify(v)}`);
  const s = ventanaDe(W, H, [caja(56, 0, 300, 190), caja(500, 650, 300, 60)]);
  ok(s.x0 === 0 && s.y1 === 768, 'un panel plegado o una caja suelta no la achican');
  const t = ventanaDe(W, H, [caja(0, 0, 1366, 90), caja(1066, 0, 300, 768)]);
  ok(t.y0 === 90 && t.x1 === 1066, 'el título de la sala y una hoja a la derecha sí');
  const nada = ventanaDe(W, H, [caja(0, 0, 1350, 768)]);
  ok(nada.x0 === 0 && nada.x1 === W, 'si lo tapan todo, la pantalla entera');
}

console.log(`area_calc: bien ${n - malos} de ${n}`);
process.exit(malos ? 1 : 0);
