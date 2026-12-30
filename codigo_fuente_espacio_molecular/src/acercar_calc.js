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
// Dónde va ese símbolo y cuánto mide (1.6.0). Es un plano paralelo a la pantalla: lejos del centro de la vista la esfera lo atravesaría y le
// mordería un borde. Avanza por la línea hacia la cámara hasta quedar entero por delante, y se achica lo justo para verse del mismo porte y en
// el mismo lugar. recto: coseno entre esa línea y la dirección en que se mira. Todo depende solo de la distancia: nunca de lo que se dibujó antes
export function frenteSimbolo(lejos, r, va, recto = 1) {
  const base = r * va, avance = Math.min(base / Math.max(0.4, recto), Math.max(base, lejos * 0.8), lejos * 0.98), k = achicaSimbolo(lejos, r, va) * Math.min(1, (lejos - avance) / Math.max(1e-6, lejos - base));
  return { avance, k, aumento: k * lejos / Math.max(1e-6, lejos - avance) }; // aumento: cuánto más grande se ve que puesto en el centro
}

// Hasta dónde se puede llegar a un átomo (1.6.0), en radios desde su centro: al que se apunta, cuando llena la pantalla (más cerca solo se ve
// un color y una letra enorme); a los que quedan al lado, sin rozarlos
export const TOPE_APUNTADO = 2.1, TOPE_VECINO = 1.25;
// Cuánto puede avanzar la cámara en línea recta antes de quedar a menos de `tope` del centro de una esfera. c: del ojo al centro · u: hacia
// dónde avanza (largo 1). Infinity: no se cruza con ella. Si ya está más cerca que eso y sigue hacia ella, 0; si ya está adentro, no la frena
export function avanceHasta(c, u, r, tope) {
  const a = c.x * u.x + c.y * u.y + c.z * u.z, d2 = c.x * c.x + c.y * c.y + c.z * c.z;
  if (a <= 0 || d2 <= r * r) return Infinity;
  const q = tope * tope - (d2 - a * a);
  return q <= 0 ? Infinity : Math.max(0, a - Math.sqrt(q));
}
// Desde dónde dibuja la cámara. Con el plano de adelante siempre a 0,05, en una escena mirada de lejos dos superficies casi juntas se peleaban
// el mismo lugar y titilaban. Va con la distancia a la que se mira: de cerca, lo mismo de siempre
export const cercaDe = (radio) => Math.min(0.5, Math.max(0.05, 0.012 * radio));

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
