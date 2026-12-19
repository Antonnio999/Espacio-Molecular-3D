// Fase 10D · Una sola definición del frente térmico: la usan los puntos que suben y la caída de la lenteja.
// T: temperaturas por tramo (de la punta sumergida hacia arriba); si: fracción sumergida; umbral: °C del frente.
export function frente(T, si, umbral) {
  const NS = T.length;
  let f = si;
  for (let i = Math.round(si * NS); i < NS; i++) { if (T[i] >= umbral) f = i / (NS - 1); else break; }
  return f;
}
// La lenteja cae cuando el frente (definido con la temperatura de fusión de la mantequilla) pasa su altura.
export const caeLenteja = (T, si, sMant, tFunde) => si > 0 && frente(T, si, tFunde) >= sMant - 1e-9;
