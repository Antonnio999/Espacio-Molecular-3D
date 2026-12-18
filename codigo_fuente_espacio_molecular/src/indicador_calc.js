// Fase 10B · Fenolftaleína: incolora en medio neutro o ácido; rosada solo cuando se forma la base (pH > 8,2).
// k = avance de la reacción 2 M + 2 H2O → 2 MOH + H2 en ese vaso (0 = todavía no cae el metal, 1 = terminada).
export const INCOLORO = [0.93, 0.96, 0.98]; // agua casi transparente (un leve celeste del vidrio)
export const ROSADO = [0.88, 0.28, 0.6];
export function colorVaso(k) {
  const f = Math.min(1, Math.max(0, (k - 0.08) / 0.6)); // el viraje empieza cuando ya hay algo de base
  return INCOLORO.map((c, i) => c + (ROSADO[i] - c) * f);
}
export const opacidadAgua = (k) => 0.28 + 0.4 * Math.min(1, Math.max(0, (k - 0.08) / 0.6));
