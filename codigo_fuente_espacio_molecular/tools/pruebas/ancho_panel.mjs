// Borde arrastrable del panel «Leer» (src/ancho_calc.js): límites, cierre y tamaño de letra.
import assert from 'node:assert/strict';
import { MINIMO, CIERRA, limitesPanel, alArrastrar, escalaLetra } from '../../src/ancho_calc.js';

assert.ok(MINIMO >= 290 && MINIMO <= 310 && CIERRA < MINIMO, 'mínimo legible y cierre por debajo de él');
for (const ventana of [761, 1024, 1366, 1920, 2560]) for (const trabajo of [0, 352]) {
  const l = limitesPanel({ ventana, trabajo });
  assert.equal(l.min, Math.max(MINIMO, trabajo));
  assert.ok(l.max <= ventana / 2, `${ventana}: no pasa de la mitad de la ventana (${l.max})`);
  assert.ok(l.max >= l.min);
  // recorrido completo del puntero: nunca sale de los límites y solo se cierra a la izquierda del umbral
  let antes = 0;
  for (let x = -200; x <= ventana + 200; x += 7) {
    const r = alArrastrar(x, l);
    assert.equal(r.cerrado, x < CIERRA);
    assert.ok(r.ancho >= l.min && r.ancho <= l.max && r.ancho >= antes, 'ancho continuo y creciente');
    antes = r.ancho;
  }
}
// con una hoja abierta a la derecha no se mete bajo ella, y si no hay lugar queda en el mínimo
assert.equal(limitesPanel({ ventana: 1366, hasta: 500 }).max, 500);
assert.equal(limitesPanel({ ventana: 1366, hasta: 100 }).max, MINIMO);
// la letra crece de a poco: igual en los anchos de siempre, nunca más de 18 %
let k = 1;
for (let w = 300; w <= 1000; w += 5) { const e = escalaLetra(w); assert.ok(e >= k && e - k <= 0.021 && e <= 1.18); k = e; }
assert.equal(escalaLetra(300), 1);
assert.equal(escalaLetra(683), 1.18);
console.log('Todo bien: ancho del panel');
