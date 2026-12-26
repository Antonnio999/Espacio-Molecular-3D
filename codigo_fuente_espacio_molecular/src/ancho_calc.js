// Ancho del panel «Leer» cuando la persona lo arrastra: límites, cierre y tamaño de letra. Cálculo puro (se prueba en Node).
export const MINIMO = 300;      // con menos, las palabras largas ya no caben enteras
export const CIERRA = 170;      // si el borde se lleva más a la izquierda que esto, el panel se cierra
export const PARTE = 0.5;       // y nunca pasa de la mitad de la ventana

const entre = (x, a, b) => Math.min(Math.max(x, a), b);

/* ventana: ancho total · trabajo: ancho mínimo de las secciones que trabajan dentro del panel (0: ninguno)
   hasta: lo más ancho que puede ser sin meterse bajo la hoja de la derecha */
export function limitesPanel({ ventana, trabajo = 0, hasta = Infinity }) {
  const min = Math.max(MINIMO, trabajo);
  return { min, max: Math.max(min, Math.floor(Math.min(ventana * PARTE, hasta))) };
}

// lo que corresponde cuando el puntero pide ese ancho: entre CIERRA y el mínimo el borde resiste; más a la izquierda, se cierra
export function alArrastrar(pedido, { min, max }) {
  return { cerrado: pedido < CIERRA, ancho: Math.round(entre(pedido, min, max)) };
}

// La letra de los párrafos crece un poco con el ancho (hasta 18 %), en pasos chicos para que el texto no tirite al arrastrar
export function escalaLetra(ancho) {
  return Math.round((1 + 0.18 * entre((ancho - 340) / 320, 0, 1)) * 50) / 50;
}
