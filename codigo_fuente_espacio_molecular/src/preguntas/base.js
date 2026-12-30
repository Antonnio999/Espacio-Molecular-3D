// Cómo se escribe una pregunta del banco (1.6.0). Cada sección lleva cuatro, en este orden: explorar, comprender, aplicar y desafiar.
// El orden dentro de cada sección NO se cambia ni se borra nada: las preguntas que un docente editó o escondió se recuerdan por su lugar
// (b1, b2…). Lo nuevo se agrega al final. Lo revisa tools/pruebas/preguntas.mjs.
const hace = (t) => (e, q, extra) => ({ t, e, q, ...extra });
/** Predicción: se responde antes de mirar el modelo */
export const pr = (q, r, p) => hace('prediccion')('explorar', q, { r, p });
/** Abierta: se conversa. e: 'explorar' | 'comprender' | 'aplicar' | 'desafiar' */
export const ab = (e, q, r, p) => hace('abierta')(e, q, { r, p });
/** Alternativas. ok: lugar de la correcta, desde 0. r: por qué */
export const al = (e, q, op, ok, r, p) => hace('alternativas')(e, q, { op, ok, r, p });
/** Verdadero o falso. v: ¿es verdadera? */
export const vf = (e, q, v, r, p) => hace('vf')(e, q, { v, r, p });
export const C = 'comprender', A = 'aplicar', D = 'desafiar';
