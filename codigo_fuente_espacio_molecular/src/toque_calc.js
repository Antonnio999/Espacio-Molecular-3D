// Qué es un toque y qué no (1.7.0). Con el dedo, girar o acercar la escena empieza igual que tocar un átomo: solo al levantar el
// dedo se sabe. Un toque es de un solo dedo, corto y casi sin moverse. Todo en puntos de pantalla y milisegundos; se prueba en Node.
export const TOQUE = {
  px: 8,     // cuánto se puede correr el dedo (lo más lejos que llegó, no dónde terminó)
  ms: 500,   // cuánto puede durar apretado
  roce: 14,  // desde aquí, lo que pasó sobre un botón fue un arrastre: no lo aprieta
};
/** Sigue los dedos desde que baja el primero hasta que se levantan todos */
export function crearGesto() {
  const dedos = new Map();
  let g = null;
  const lejos = (id, x, y) => { const p = dedos.get(id); if (p && g) g.lejos = Math.max(g.lejos, Math.hypot(x - p[0], y - p[1])); };
  return {
    /** primero: el navegador dice que es el primer dedo (si quedó uno anotado de antes, ya no está) */
    baja(id, x, y, t, primero = false) {
      if (primero) dedos.clear();
      if (!dedos.size) g = { t0: t, t1: null, lejos: 0, dedos: 0, roto: false };
      dedos.set(id, [x, y]);
      g.dedos = Math.max(g.dedos, dedos.size);
    },
    mueve: lejos,
    sube(id, x, y, t) { if (!dedos.has(id)) return; lejos(id, x, y); dedos.delete(id); if (!dedos.size) g.t1 = t; },
    /** el sistema se quedó con el gesto (una llamada, el borde de la pantalla): no cuenta */
    corta(id) { if (g) g.roto = true; dedos.delete(id); },
    vacia() { dedos.clear(); if (g) g.roto = true; },
    cuantos: () => dedos.size,
    /** ¿fue un toque? (se pregunta al levantar el dedo) */
    toque: (t = g && g.t1) => !!g && !g.roto && g.dedos === 1 && !dedos.size && g.lejos < TOQUE.px && t - g.t0 <= TOQUE.ms,
    /** ¿se movió tanto, o con tantos dedos, que no fue para apretar un botón? */
    arrastre: () => !!g && (g.roto || g.dedos > 1 || g.lejos >= TOQUE.roce),
  };
}

/* ---------- las hojas que suben desde abajo en el celular ---------- */
export const HOJA = { baja: 0.42, alta: 0.74, tiro: 44 }; // cuánto alto de la pantalla ocupan, y desde cuántos puntos se nota la intención
/** Qué hacer al soltar la cabecera de una hoja. d: cuánto bajó el dedo (negativo, si subió) */
export const alSoltarHoja = (d, alta) => (d > HOJA.tiro ? (alta && d < 3 * HOJA.tiro ? 'baja' : 'cierra') : d < -HOJA.tiro / 2 ? 'alta' : 'igual');
