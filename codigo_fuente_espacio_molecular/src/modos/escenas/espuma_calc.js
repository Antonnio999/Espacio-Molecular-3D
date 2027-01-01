// A4 · Agua oxigenada y una papa (1.7.0). Las cuentas de la espuma, sin gráficos: las revisa tools/pruebas/espuma.mjs.
//
// Dato: el orden de rapidez (MnO₂ rápido, papa cruda mucho más lenta, Fe₂O₃ casi nada, y la papa hervida pierde casi todo el efecto). Royal Society of
// Chemistry (s. f.). Hydrogen peroxide decomposition using different catalysts. RSC Education; Saupe, S. G. (s. f.). Spuds McSaupe plays with peroxide.
// Las alturas y los tiempos son modelo [diseño]: van en «unidades de espuma», nunca en centímetros, y la pantalla lo dice.
export const QUE = {
  cruda: { n: 'Papa cruda', corto: 'papa cruda', k: 0.02, sube: 1.5, papa: true },   // enzima: el calor suave la apura menos que a un óxido
  cocida: { n: 'Papa cocida', corto: 'papa cocida', k: 0.0004, sube: 1.5, papa: true },
  mn: { n: 'MnO₂', corto: 'óxido de manganeso', k: 0.25, sube: 2 },
  fe: { n: 'Fe₂O₃', corto: 'óxido de hierro', k: 0.0015, sube: 2 },
  nada: { n: 'Nada', corto: 'nada', k: 0.0001, sube: 2 },
};
// un cubo de papa, el mismo cortado en 8 o en 64: la misma papa con 1, 2 o 4 veces la superficie
export const TROZOS = { entero: { n: 'Entero', cubos: 1, cara: 1 }, trozos: { n: 'En trozos', cubos: 8, cara: 2 }, molido: { n: 'Muy picado', cubos: 64, cara: 4 } };
export const TEMP = [5, 40, 5], TOPE = 100, DURA = 60, CADA = 10, MOLECULAS = 10;
export const PARTE = { que: 'cruda', temp: 20, trozos: 'trozos' };
export const ECUACION = '2 H₂O₂ → 2 H₂O + O₂';

/** Qué tan rápido va: parte del agua oxigenada que queda y se descompone en cada segundo */
export function rapidez({ que, temp, trozos }) { const q = QUE[que]; return q.k * q.sube ** ((temp - 20) / 10) * (q.papa ? TROZOS[trozos].cara : 1); }
/** Altura de la espuma a los t segundos. Todas van hacia el mismo tope: el catalizador cambia el tiempo, no la cantidad */
export const altura = (c, t) => TOPE * (1 - Math.exp(-rapidez(c) * Math.max(0, t)));
/** Lo que se anota cada 10 segundos: [[0, 0], [10, …], …] */
export const medidas = (c, hasta = DURA) => Array.from({ length: Math.floor(hasta / CADA + 0.01) + 1 }, (_, i) => [i * CADA, Math.round(altura(c, i * CADA))]);

/** Todo lo que se sabe de la probeta a los t segundos */
export function estado(c, t = 0) {
  const a = altura(c, t), parte = a / TOPE, final = altura(c, DURA), veces = MOLECULAS / 2;
  return {
    ...c, t, altura: a, final, van: parte * veces, casi: final < 12,
    particulas: { antes: [['h2o2', MOLECULAS]], despues: [['h2o', MOLECULAS], ['o2', veces]] },
    medidas: { espuma: a, queda: TOPE - a, catalizador: c.que === 'nada' ? 0 : 100 },
    simbolos: { ecuacion: ECUACION }, error: c.que === 'cocida' ? 'papa-cocida' : c.que === 'fe' ? 'cualquier-oxido' : null,
  };
}
/** Dónde va cada molécula en la lupa, en un círculo de radio 1: un anillo alrededor del catalizador. De a dos, por turnos: [x, y, turno] */
const anillo = (n, r, f, gira = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + gira) / n) * 2 * Math.PI; return [r * Math.sin(a), r * Math.cos(a), f(i)]; }), par = (i) => Math.floor(i / 2);
export const LUGARES = [[['h2o2', anillo(MOLECULAS, 0.69, par)]], [['h2o', anillo(MOLECULAS, 0.74, par)], ['o2', anillo(MOLECULAS / 2, 0.5, (i) => i, 0.25)]]];
const NOMBRE = { que: 'lo que se agrega', temp: 'la temperatura', trozos: 'el tamaño de los trozos' };
/** Qué cambió entre dos pruebas. El tamaño solo cuenta si las dos llevan papa: los óxidos ya vienen en polvo */
export const cambios = (a, b) => Object.keys(NOMBRE).filter((k) => a[k] !== b[k] && (k !== 'trozos' || (QUE[a.que].papa && QUE[b.que].papa)));
/** ¿Se puede saber qué influyó? */
export function comparar(a, b) {
  const l = cambios(a, b);
  return { cambian: l, justa: l.length === 1, dice: !l.length ? 'Las dos pruebas son iguales: sirve para ver si el resultado se repite.' : l.length === 1 ? `Solo cambió ${NOMBRE[l[0]]}: la diferencia se debe a eso.` : `Cambiaron ${l.map((k) => NOMBRE[k]).join(' y ')}: no se puede saber cuál influyó.` };
}
export const describir = (c) => `${QUE[c.que].n}${QUE[c.que].papa ? ` ${TROZOS[c.trozos].n.toLowerCase()}` : ''}, ${c.temp} °C`;
