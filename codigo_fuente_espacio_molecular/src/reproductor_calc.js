// Fase 10A · Estado puro del reproductor de pasos (ui.js reproductor). Elegir un paso lo deja en pausa al inicio del paso.
export const durDe = (p) => (p && p.dur) || 3;
export const total = (pasos) => pasos.reduce((a, p) => a + durDe(p), 0);
export const inicio = (pasos, i) => pasos.slice(0, i).reduce((a, p) => a + durDe(p), 0);
export function estado(pasos, t, andando) {
  const T = total(pasos);
  let i = 0, acum = 0;
  while (i < pasos.length - 1 && t >= acum + durDe(pasos[i])) { acum += durDe(pasos[i]); i++; }
  const d = pasos[i] ? durDe(pasos[i]) : 1;
  return { t, total: T, paso: i, k: Math.min(1, Math.max(0, (t - acum) / d)), andando, fin: T > 0 && t >= T - 1e-4, nuevo: t <= 0 && !andando };
}
// ir(i): antes ponía andando = true (seguía solo). Ahora pausa; con { seguir: true } se conserva lo de antes.
// enMedio: el instante que se muestra dentro del paso (0 = inicio). Se usa 0,001 s para caer dentro del paso i.
export function irPaso(pasos, i, { seguir = false } = {}) {
  const j = Math.max(0, Math.min(pasos.length - 1, i | 0));
  return { t: inicio(pasos, j) + 0.001, andando: !!seguir };
}
// Con la app quieta (Accesibilidad) nada corre: cada toque muestra el final del paso que sigue. Si hay un solo paso, se ve en cuatro partes
export function saltar(pasos, t) {
  const T = total(pasos);
  const cortes = pasos.length > 1 ? pasos.map((_, i) => (i === pasos.length - 1 ? T : inicio(pasos, i + 1) - 0.001)) : [T / 4, T / 2, (3 * T) / 4, T];
  return cortes.find((c) => c > t + 1e-4) ?? T;
}
export function avanzar(pasos, t, andando, dt, vel = 1) {
  if (!andando) return { t, andando };
  const T = total(pasos), n = Math.min(T, t + dt * vel);
  return { t: n, andando: n < T - 1e-4 };
}
