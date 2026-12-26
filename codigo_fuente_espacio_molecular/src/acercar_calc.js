// Acercarse a lo que se apunta (1.4.1): cálculo puro (sin THREE ni documento), se prueba en Node.
//
// La cámara se acerca a un punto, su «mira», y no puede pasar de él. La mira casi nunca está en la superficie de lo que se quiere
// ver: si el objeto queda más atrás, la cámara se frenaba en el aire; si queda más adelante, lo atravesaba.

// Hasta qué distancia de una superficie se puede llegar, según el tamaño de la escena (lejos: distancia de la vista de entrada)
export const minimoDe = (lejos) => Math.min(1, Math.max(0.25, 0.03 * lejos));

// ¿Hay que correr la mira? radio: distancia de la cámara a la mira · d: distancia a la superficie que se apunta (null: no hay nada)
// Devuelve el radio nuevo, o null si la mira está bien donde está (así el giro sigue siendo alrededor del centro del modelo).
export function nuevaMira(radio, d, lejos) {
  if (!(d > 0) || d > 1.6 * lejos) return null; // nada, o el telón del fondo
  if (d < 0.6 * radio) return d;                 // lo que se apunta está bastante antes de la mira
  if (d > 1.25 * radio && radio < 0.5 * lejos) return d; // ya se acercó bastante y está más atrás
  return null;
}

// Cuánto detalle necesita algo según lo grande que se ve (px: píxeles reales de la pantalla)
// Texto: cuántas veces más densa que lo normal conviene su textura (1, 2, 4 u 8). `ahora`: la que tiene; para bajar se le pide holgura
export function densidad(pxLetra, tam, ahora = 1, tope = 8) {
  const k = pxLetra / tam, d = k > 4.4 ? 8 : k > 2.2 ? 4 : k > 1.12 ? 2 : 1;
  if (d < ahora && k > 0.45 * ahora) return Math.min(ahora, tope);
  return Math.min(d, tope);
}
// Símbolo pegado a su esfera: va un poco por delante de ella, y de muy cerca se vería más grande que la esfera misma. Cuánto hay que
// achicarlo para que conserve la proporción que tiene de lejos. dist: de la cámara al centro · r: radio · va: a cuántos radios va el símbolo
export function achicaSimbolo(dist, r, va) {
  const u = dist / r;
  if (!(u > 1.02) || u >= 8) return u >= 8 ? 1 : 0.1;
  const f = (x) => Math.max(0, x - va) / Math.sqrt(x * x - 1);
  return Math.max(0.1, Math.min(1, f(u) / f(8)));
}
// Curvas: cuántos lados necesita un círculo de este radio para que su borde no se vea quebrado (se aparta menos de 0,4 px)
const NIVELES = [24, 32, 48, 72, 112];
// Con cuántos lados dibujar algo que necesita `nec` y trae `propios` de fábrica. ahora: los que tiene puestos si ya se afinó (para volver a
// menos se le pide holgura: así no va y viene) · tope: los que se pueden pagar
export function nivelLados(nec, propios, ahora = 0, tope = 112) {
  if (nec <= propios * 1.15) return ahora && nec > propios * 0.95 ? ahora : propios;
  const cabe = NIVELES.filter((n) => n > propios && n <= tope);
  if (!cabe.length) return propios;
  const n = cabe.find((x) => x >= nec) || cabe[cabe.length - 1];
  return ahora > n && cabe.includes(ahora) && nec > n * 0.9 ? ahora : n;
}
export const ladosDe = (rpx) => (rpx > 0 ? Math.PI / Math.acos(Math.max(0, 1 - 0.4 / Math.max(rpx, 0.41))) : 3);
