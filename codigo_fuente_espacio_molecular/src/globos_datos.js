// Medidas y fuerzas de los globos con carga: las usan la escena y su prueba de Node, para probar lo mismo que se ve.
export const RB = 1.2; // radio de un globo: su dibujo cabe entero en esta esfera (sin contar el nudo)
export const MESA = -3;

/* ---------- Electricidad estática: el globo azul cuelga del soporte y el rojo se lleva con la mano ---------- */
export const PIVOTE = { x: 3, y: 5.3, z: 0 }, LARGO = 4, POSTE_X = 6.6, ALTO_POSTE = 5.6;
export const LANA = { w: 1.6, h: 0.4, d: 1.0 };
export const Z_MAX = 1.4;
export const LUGAR = { rojo: { x: -1.4, y: 1, z: 0 }, azul: { x: PIVOTE.x, y: PIVOTE.y - LARGO, z: 0 }, lana: { x: -7.2, y: MESA + LANA.h, z: 0 } };
export const BARRAS = [
  { a: { x: POSTE_X, y: MESA, z: 0 }, b: { x: POSTE_X, y: ALTO_POSTE, z: 0 }, r: 0.1 },
  { a: { x: PIVOTE.x, y: ALTO_POSTE - 0.1, z: 0 }, b: { x: POSTE_X, y: ALTO_POSTE - 0.1, z: 0 }, r: 0.1 },
];
// hasta dónde llega cada uno. El azul no sube más que su clavo: el hilo no se enreda en el brazo
export const LIMITES = {
  rojo: { min: { x: -9.4, y: MESA + RB + 0.32, z: -Z_MAX }, max: { x: 9.4, y: 8, z: Z_MAX } },
  azul: { min: { x: -9.4, y: MESA + RB, z: 0 }, max: { x: 9.4, y: PIVOTE.y, z: 0 } },
  lana: { min: { x: -8.6, y: MESA + LANA.h, z: -Z_MAX }, max: { x: 8.6, y: 8, z: Z_MAX } },
};
export const FRENO = 0.7; // roce con el aire

/* ---------- Fuerzas eléctricas: los globos cuelgan del mismo clavo ---------- */
// Con poco roce se balancean varias veces, cada vez menos, hasta quedar quietos. Con «Todo quieto» el roce es mayor y paran en un vaivén.
export const CLAVO = { x: 0, y: 4.8, z: 0 }, LARGO_2 = 5.2, FRENO_2 = 0.55, FRENO_QUIETO = 3.4, REBOTE = 0.5;
export const K_CARGAS = 6.4, F_MAX = 12;
/** Fuerza entre dos cargas a la distancia d (positiva: se separan) */
export const fuerzaCargas = (q1, q2, d) => Math.sign(q1 * q2) * Math.min(F_MAX, K_CARGAS * Math.abs(q1 * q2) / (d * d));
