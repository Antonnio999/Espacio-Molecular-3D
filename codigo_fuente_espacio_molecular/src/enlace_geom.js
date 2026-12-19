// Fase 10C · Geometría pura de enlaces, flechas y arcos de ángulo. Sin three.js ni DOM: trabaja con vectores [x, y, z]
// y se prueba en Node (tools/pruebas/fase10c.mjs). Las escenas (alótropos, octeto, enlace, geometría) piden aquí dónde
// empieza y termina cada cilindro para que nunca arranque dentro de una esfera ni deje una rendija.

const sumar = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const restar = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const largo = (a) => Math.hypot(a[0], a[1], a[2]);
const unitario = (a) => { const L = largo(a); return L < 1e-12 ? [0, 0, 0] : por(a, 1 / L); };

// Cuánto se mete cada extremo dentro de la esfera para que no se vea el corte (fracción de su radio).
export const SOLAPE = 0.04;

// Dónde empieza y termina un cilindro entre dos esferas.
//   a, b: centros; ra, rb: radios; solape: fracción del radio que se mete en cada esfera (4 %).
//   desfase: vector que corre el cilindro en paralelo al enlace (dobles, triples, resonancia). Un cilindro corrido
//   toca la esfera más adentro del eje: el punto de la superficie está a sqrt(r² − desfase²) a lo largo del enlace.
// Devuelve [inicio, fin]. Si las esferas se tocan o se pisan no hay tramo visible: ambos puntos quedan en el medio.
export function tramo(a, b, ra, rb, solape = SOLAPE, desfase = [0, 0, 0]) {
  const d = restar(b, a), L = largo(d);
  if (L < 1e-9) return [sumar(a, desfase), sumar(b, desfase)];
  const u = por(d, 1 / L);
  const lat = largo(desfase);
  // distancia, medida sobre el eje, desde el centro hasta donde la recta corrida corta la esfera
  const corte = (r) => Math.sqrt(Math.max(0, r * r - lat * lat));
  const sa = corte(ra) * (1 - solape), sb = corte(rb) * (1 - solape);
  if (sa + sb >= L) { const m = sumar(sumar(a, por(u, L / 2)), desfase); return [m, m.slice()]; }
  return [sumar(sumar(a, por(u, sa)), desfase), sumar(sumar(b, por(u, -sb)), desfase)];
}

// ¿El punto p está metido en la esfera (centro c, radio r) más de lo que permite el solape? (tol: fracción del radio)
export function dentroDeEsfera(p, c, r, tol = 2 * SOLAPE) { return largo(restar(p, c)) < r * (1 - tol) - 1e-9; }

// Vector unitario perpendicular a (b − a) y lo más cercano posible a `hacia` (la cámara o el plano de la molécula).
// Si `hacia` es paralelo al enlace, se elige cualquier perpendicular estable.
export function perpendicular(a, b, hacia = [0, 0, 1]) {
  const u = unitario(restar(b, a));
  let n = restar(hacia, por(u, punto(hacia, u)));
  if (largo(n) < 1e-6) {
    n = cruz(u, Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
  }
  return unitario(n);
}

// Ángulo en grados entre dos vectores (0 a 180).
export function anguloEntre(u, v) {
  const lu = largo(u), lv = largo(v);
  if (lu < 1e-12 || lv < 1e-12) return 0;
  return Math.acos(Math.max(-1, Math.min(1, punto(u, v) / (lu * lv)))) * 180 / Math.PI;
}

// Puntos de un arco de ángulo entre los enlaces centro→pa y centro→pb, a `radio` del centro y en el plano de los dos.
// segmentos: por defecto max(24, ángulo/3). Con 180° (línea recta) no hay plano propio: se usa una perpendicular estable.
// Devuelve { puntos: [[x,y,z]…], angulo (grados), medio (punto de la mitad), segmentos }.
export function arcoAngulo(centro, pa, pb, radio, segmentos) {
  const u = unitario(restar(pa, centro)), w = unitario(restar(pb, centro));
  const ang = Math.acos(Math.max(-1, Math.min(1, punto(u, w))));
  const grados = ang * 180 / Math.PI;
  const n = segmentos ?? Math.max(24, Math.ceil(grados / 3));
  // base ortonormal del plano: u y e (perpendicular a u hacia w)
  let e = restar(w, por(u, punto(w, u)));
  if (largo(e) < 1e-6) e = cruz(u, Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
  e = unitario(e);
  const puntos = [];
  for (let i = 0; i <= n; i++) {
    const t = ang * i / n;
    puntos.push(sumar(centro, por(sumar(por(u, Math.cos(t)), por(e, Math.sin(t))), radio)));
  }
  const m = ang / 2;
  const medio = sumar(centro, por(sumar(por(u, Math.cos(m)), por(e, Math.sin(m))), radio));
  return { puntos, angulo: grados, medio, segmentos: n };
}

// Mayor giro entre cuadros seguidos de un eje que se va muestreando (para comprobar que no hay saltos de orientación).
export function seguidorDeGiro() {
  let ultimo = null, mayor = 0;
  return {
    muestrear(eje) {
      if (!eje || largo(eje) < 1e-9) { ultimo = null; return; }
      if (ultimo) mayor = Math.max(mayor, anguloEntre(ultimo, eje));
      ultimo = eje.slice();
    },
    cortar() { ultimo = null; }, // un cambio de ejemplo no cuenta como salto
    reiniciar() { ultimo = null; mayor = 0; },
    mayor: () => mayor,
  };
}
