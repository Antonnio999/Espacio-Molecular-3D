// Las cuentas de D4 «Fábrica de agua y amoníaco» (1.7.0, OA 20): cuánto entra, cuánto queda y qué sobra en cualquier instante de la reacción.
// Sin página ni gráficos: se prueba con tools/pruebas/reactor.mjs. Es un modelo ideal: reacciona todo lo que puede. En la industria la mezcla no
// se convierte entera y hacen falta presión, calor y un catalizador.
import { masaMolar, txFormula } from './estequio_calc.js';

// f: los dos reactivos y el producto · k: su molécula en la lupa · c: los coeficientes. Cada reactivo entra de a su coeficiente (el H₂ de a 2 o de
// a 3): así siempre hay uno que llega justo a cero, y las moléculas, los mol y los gramos cuentan lo mismo
export const FABRICA = {
  amoniaco: { n: 'Amoníaco', f: ['N2', 'H2', 'NH3'], k: ['n2', 'h2', 'nh3'], c: [1, 3, 2], parte: [4, 9] },
  agua: { n: 'Agua', f: ['H2', 'O2', 'H2O'], k: ['h2', 'o2', 'h2o'], c: [2, 1, 2], parte: [8, 3] },
};
export const VECES_MAX = 6; // hasta 6 recetas: 24 moléculas en la lupa (el tope del celular es 30)
export const UNIDADES = { moleculas: 'moléculas', mol: 'mol', gramos: 'g' };
export const ecuacionDe = (id) => { const { f, c } = FABRICA[id], t = (i) => `${c[i] > 1 ? `${c[i]} ` : ''}${txFormula(f[i])}`; return `${t(0)} + ${t(1)} → ${t(2)}`; };

/** El reactor con a y b moléculas después de x recetas (x puede ir a medias) →
 *  max: recetas que alcanzan · tope: las que alcanzarían si el otro no faltara · hay: [A, B, producto] · limita: 0, 1 o null si se acaban juntos */
export function fabricar(id, a, b, x = Infinity) {
  const { c } = FABRICA[id], m = [Math.floor(a / c[0]), Math.floor(b / c[1])], max = Math.min(...m), tope = Math.max(...m);
  const van = Math.min(max, Math.max(0, x)), hechas = Math.floor(van + 1e-9), quedan = (n) => [a - c[0] * n, b - c[1] * n, c[2] * n];
  return { id, a, b, max, tope, van, hechas, fin: max > 0 && van >= max - 1e-9, hay: quedan(hechas), final: quedan(max), sobra: quedan(max).slice(0, 2), limita: m[0] === m[1] ? null : m[0] < m[1] ? 0 : 1 };
}
/** n moléculas de la sustancia i, en la unidad pedida. Cada molécula dibujada vale 1 mol */
export const medir = (id, i, n, unidad) => (unidad === 'gramos' ? Math.round(n * masaMolar(FABRICA[id].f[i])) : n);
export const gramosDe = (id, hay) => hay.reduce((s, n, i) => s + n * masaMolar(FABRICA[id].f[i]), 0);
/** «2 N₂», «2 N₂ y 3 H₂» o «nada» */
export const dice = (id, hay) => { const L = hay.map((n, i) => (n ? `${n} ${txFormula(FABRICA[id].f[i])}` : '')).filter(Boolean); return L.length > 1 ? `${L.slice(0, -1).join(', ')} y ${L[L.length - 1]}` : L[0] || 'nada'; };

/** n lugares en un círculo de radio 1, por filas parejas y centradas: { lugares: [[x, y], …], espacio (alto de una fila), ancho (el menor de un lugar) } */
export function lugaresDe(n) {
  for (let filas = 2; ; filas++) {
    const alto = 1.72 / filas, ys = Array.from({ length: filas }, (_, i) => 0.86 - alto * (i + 0.5)), cuerda = ys.map((y) => 1.92 * Math.sqrt(Math.max(0, 1 - (Math.abs(y) + alto * 0.36) ** 2))), hay = cuerda.map((q) => Math.floor(q / (alto * 1.04)));
    let total = hay.reduce((s, x) => s + x, 0); if (total < n) continue;
    for (; total > n; total--) { const mayor = Math.max(...hay); hay[total % 2 ? hay.indexOf(mayor) : hay.lastIndexOf(mayor)]--; } // se quita de la fila más llena
    const w = hay.map((c, i) => Math.min(cuerda[i] / c, alto * 1.7)); // se abren hasta ocupar su fila
    return { espacio: alto, ancho: Math.min(...w), lugares: ys.flatMap((y, i) => Array.from({ length: hay[i] }, (_, j) => [(j - (hay[i] - 1) / 2) * w[i], y])) };
  }
}

/** Qué molécula va en cada lugar de la lupa y con quién reacciona. lugares: [[x, y], …], uno por molécula →
 *  entran: [{ i (sustancia), lugar, turno (o null si sobra) }] · salen: [{ lugar, turno }], el producto en los lugares que se desocupan */
export function repartir(id, a, b, lugares) {
  const { c } = FABRICA[id], { max } = fabricar(id, a, b), n = a + b, orden = Array.from({ length: n }, (_, i) => i).sort((p, q) => ((p * 7919 + 13) % 101) - ((q * 7919 + 13) % 101) || p - q);
  const entran = orden.map((lugar, j) => ({ i: j < a ? 0 : 1, lugar, turno: null })).sort((p, q) => p.lugar - q.lugar), uno = c[0] === 1 ? 0 : 1, salen = []; // uno: de la que va una sola por receta
  const lejos = (p, q) => (lugares[p.lugar][0] - lugares[q.lugar][0]) ** 2 + (lugares[p.lugar][1] - lugares[q.lugar][1]) ** 2;
  for (let t = 0; t < max; t++) {
    const eje = entran.find((q) => q.i === uno && q.turno === null); eje.turno = t;
    const junto = entran.filter((q) => q.i !== uno && q.turno === null).sort((p, q) => lejos(p, eje) - lejos(q, eje)).slice(0, c[1 - uno]); junto.forEach((q) => { q.turno = t; });
    [eje, junto[0]].forEach((q) => salen.push({ lugar: q.lugar, turno: t }));
  }
  return { entran, salen };
}
