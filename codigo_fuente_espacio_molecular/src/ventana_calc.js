// Ventana que se estira (1.6.0): cuánto puede medir y qué pasa al arrastrar un borde. Solo cuentas, sin página: la usa ventana_estirable.js.
// La ventana está siempre centrada, así que al llevar un borde N píxeles crece N por cada lado y el borde sigue justo bajo el puntero.
export const MINIMO = { w: 420, h: 340 }, PASO = 48;
const entre = (x, a, b) => Math.min(Math.max(x, a), b);

/** Entre qué medidas se puede dejar en un lugar de `ancho` × `alto` (lo que queda libre en la pantalla) */
export function limites(ancho, alto) {
  const maxW = Math.max(1, Math.floor(ancho)), maxH = Math.max(1, Math.floor(alto));
  return { minW: Math.min(MINIMO.w, maxW), maxW, minH: Math.min(MINIMO.h, maxH), maxH };
}
/** Una medida pedida, dentro de los límites */
export const ajustar = ({ w, h }, L) => ({ w: Math.round(entre(w, L.minW, L.maxW)), h: Math.round(entre(h, L.minH, L.maxH)) });
/** Arrastrar: de = medida al tomarla · dx, dy = cuánto se movió el puntero · lado = { x: −1, 0 o 1, y: 0 o 1 }, el borde que se tomó */
export const estirar = (de, dx, dy, lado, L) => ajustar({ w: de.w + 2 * dx * lado.x, h: de.h + 2 * dy * lado.y }, L);
/** Con las flechas del teclado, desde la esquina; null si la tecla no es una flecha */
export function conTecla(de, tecla, L) {
  const m = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[tecla];
  return m ? ajustar({ w: de.w + m[0] * PASO, h: de.h + m[1] * PASO }, L) : null;
}
/** Lo guardado: { amplia: true }, { w, h } o null (la medida de siempre). Cualquier otra cosa se descarta */
export function sanear(g) {
  if (!g || typeof g !== 'object') return null;
  if (g.amplia === true) return { amplia: true };
  return [g.w, g.h].every((x) => Number.isFinite(x) && x >= 100 && x <= 10000) ? { w: Math.round(g.w), h: Math.round(g.h) } : null;
}
