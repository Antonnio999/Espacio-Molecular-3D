// La ventana que se estira (1.6.0): crece hacia el lado que se arrastra, sigue al puntero, no se sale de la pantalla ni queda inservible, y lo guardado
// de antes nunca la rompe.   node --no-warnings tools/pruebas/ventana.mjs
import { MINIMO, PASO, limites, ajustar, estirar, conTecla, sanear } from '../../src/ventana_calc.js';
let ok = 0, mal = 0;
const comprobar = (v, t) => { if (v) ok++; else { mal++; console.log('MAL ' + t); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), de = { w: 760, h: 700 }, L = limites(1334, 1048);

comprobar(igual(L, { minW: MINIMO.w, maxW: 1334, minH: MINIMO.h, maxH: 1048 }), 'los límites son los de la pantalla');
comprobar(igual(limites(358, 300), { minW: 358, maxW: 358, minH: 300, maxH: 300 }), 'en una pantalla más chica que el mínimo, manda la pantalla');
// el borde queda bajo el puntero: la ventana está centrada, así que un borde movido 60 px la agranda 120
for (const [lado, dx, dy, w, h] of [[{ x: 1, y: 0 }, 60, 35, 880, 700], [{ x: -1, y: 0 }, -60, 35, 880, 700], [{ x: 0, y: 1 }, 60, 35, 760, 770], [{ x: 1, y: 1 }, 60, 35, 880, 770], [{ x: 1, y: 1 }, -40, -50, 680, 600]]) {
  const r = estirar(de, dx, dy, lado, L); comprobar(igual(r, { w, h }), `lado ${JSON.stringify(lado)}, ${dx} y ${dy}: ${JSON.stringify(r)}`);
  if (lado.x) comprobar(Math.abs((r.w - de.w) / 2 * lado.x - dx) < 1, 'el borde sigue al puntero');
}
comprobar(igual(estirar(de, 5000, 5000, { x: 1, y: 1 }, L), { w: 1334, h: 1048 }), 'nunca se sale de la pantalla'); comprobar(igual(estirar(de, -5000, -5000, { x: 1, y: 1 }, L), MINIMO), 'ni queda tan chica que no sirva');
comprobar(igual(ajustar({ w: 1300, h: 1000 }, limites(990, 700)), { w: 990, h: 700 }), 'si la pantalla se achica, la ventana también');
comprobar(igual(conTecla(de, 'ArrowRight', L), { w: 760 + PASO, h: 700 }) && igual(conTecla(de, 'ArrowUp', L), { w: 760, h: 700 - PASO }), 'con las flechas'); comprobar(conTecla(de, 'Tab', L) === null && conTecla(de, 'a', L) === null, 'otra tecla no hace nada');
for (const x of [null, undefined, 5, 'x', {}, { w: 'a', h: 3 }, { w: NaN, h: 500 }, { w: 500 }, { w: 5, h: 5 }, { w: Infinity, h: 500 }, { amplia: 'si' }, []]) comprobar(sanear(x) === null, `lo guardado se descarta si no sirve: ${JSON.stringify(x)}`);
comprobar(igual(sanear({ w: 900.4, h: 640, otra: 1 }), { w: 900, h: 640 }) && igual(sanear({ amplia: true, w: 3 }), { amplia: true }), 'y se limpia si sirve');
console.log(`ventana: ${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
