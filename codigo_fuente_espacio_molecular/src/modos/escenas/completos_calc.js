// Las cuentas de D5 «Del completo a las moléculas» (1.7.0, OA 20): se arman completos de a una receta hasta que algo se acaba. No usa las cuentas
// de la reacción a propósito: tools/pruebas/completos.mjs comprueba que dan lo mismo que N₂ + 3 H₂ → 2 NH₃. Sin página ni gráficos.

// una receta: 1 pan largo, que se corta en dos, y 3 vienesas, que también → 2 completos con medio pan y 3 medias vienesas. El tomate nunca falta
export const RECETA = { pan: 1, vienesa: 3, tomate: 1, salen: 2 };
export const TOPE = { pan: 4, vienesa: 12 }, PARTE = { pan: 4, vienesa: 6 };
export const ECUACION = 'N₂ + 3 H₂ → 2 NH₃', RECETA_TXT = '1 pan + 3 vienesas → 2 completos';

/** Arma recetas de a una, hasta hasta veces → lo que queda en la mesa */
export function armar(panes, vienesas, hasta = Infinity) {
  let pan = panes, vienesa = vienesas, tomate = Math.max(5, panes + 1), veces = 0;
  const alcanza = { pan: Math.floor(pan / RECETA.pan), vienesa: Math.floor(vienesa / RECETA.vienesa), tomate };
  while (veces < hasta && pan >= RECETA.pan && vienesa >= RECETA.vienesa && tomate >= RECETA.tomate) { pan -= RECETA.pan; vienesa -= RECETA.vienesa; tomate -= RECETA.tomate; veces++; }
  return { veces, completos: veces * RECETA.salen, sobra: { pan, vienesa, tomate }, alcanza };
}
/** La mesa terminada: además, cuál limita ('pan', 'vienesa' o null si se acaban juntos) y si es el que tiene más unidades */
export function mesa(panes, vienesas) {
  const r = armar(panes, vienesas), a = panes * RECETA.vienesa, b = vienesas * RECETA.pan, limita = a === b ? null : a < b ? 'pan' : 'vienesa';
  return { panes, vienesas, ...r, limita, enganoso: limita !== null && (limita === 'pan') !== (panes < vienesas), filas: Math.max(panes, Math.ceil(vienesas / RECETA.vienesa)) };
}
const DE = { pan: ['pan', 'panes', 'N₂'], vienesa: ['vienesa', 'vienesas', 'H₂'] };
/** «sobran 2 panes», «sobra 1 H₂» o «no sobra nada» */
export const loQueSobra = (m, mol = false) => { const L = ['pan', 'vienesa'].filter((k) => m.sobra[k]).map((k) => `${m.sobra[k]} ${DE[k][mol ? 2 : m.sobra[k] > 1 ? 1 : 0]}`), n = m.sobra.pan + m.sobra.vienesa; return n ? `sobra${n > 1 ? 'n' : ''} ${L.join(' y ')}` : 'no sobra nada'; };
/** Qué error explica la nota: predijo ('pan', 'vienesa' o 'juntos') el que tenía menos unidades, y limitaba el otro */
export const errorDe = (m, predijo) => (m.enganoso && predijo === (m.panes < m.vienesas ? 'pan' : 'vienesa') ? 'hay-menos' : null);

/** Los lugares de cada fila, en la lupa (círculo de radio 1): los mismos para la comida y para las moléculas. alto: el de la fila i de n */
export const altoDe = (i, n) => ((n - 1) / 2 - i) * 0.4;
/** Qué molécula va en cada lugar y en qué turno reacciona. → [antes, después], como lo pide enSuLugar (kit_lupa.js) */
export function lugares(m) {
  const y = (i) => altoDe(i, m.filas), t = (i, hay) => (i < m.veces && hay ? i : null);
  const n2 = Array.from({ length: m.panes }, (_, i) => [-0.42, y(i), t(i, true)]), h2 = Array.from({ length: m.vienesas }, (_, j) => { const i = Math.floor(j / 3); return [0.07 + 0.235 * (j % 3), y(i), t(i, true)]; });
  const nh3 = Array.from({ length: m.completos }, (_, j) => [j % 2 ? 0.34 : -0.34, y(Math.floor(j / 2)), Math.floor(j / 2)]), quedan = (L) => L.filter((q) => q[2] === null);
  return [[['n2', n2], ['h2', h2]], [['nh3', nh3], ['n2', quedan(n2)], ['h2', quedan(h2)]]].map((l) => l.filter(([, P]) => P.length));
}
