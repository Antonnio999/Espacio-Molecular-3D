// Alcalinos en agua: qué pasa en cada vaso en cada instante y qué dice su ficha (sin THREE ni DOM: se prueba en Node).
// Cada vaso se calcula solo con su metal y su propio reloj, así dos o más pueden reaccionar a la vez sin mezclarse.
export const METALES = [
  { s: 'Li', n: 'Litio', capas: [2, 1], dur: 9, fuerza: 1, llama: null, metal: '#C9CED6', tono: '#2F6FE0', ve: 'Burbujea tranquilo, flotando' },
  { s: 'Na', n: 'Sodio', capas: [2, 8, 1], dur: 6, fuerza: 2.2, llama: '#FFB020', metal: '#D9DDE3', tono: '#D97706', funde: true, ve: 'Se funde en una bolita que corre' },
  { s: 'K', n: 'Potasio', capas: [2, 8, 8, 1], dur: 3.6, fuerza: 3.6, llama: '#B46BE8', metal: '#C3C9D4', tono: '#9333EA', funde: true, ve: 'Arde al instante con llama lila' },
  // Rb y Cs se muestran en cámara lenta: `real` es lo que dura la reacción de verdad y `caida`, lo que tarda en llegar al agua
  { s: 'Rb', n: 'Rubidio', capas: [2, 8, 18, 8, 1], dur: 3, caida: 1, real: 1.6, fuerza: 6, llama: '#D14A8A', metal: '#C0B8B0', tono: '#C2357A', ve: 'Se hunde y explota', hunde: true },
  { s: 'Cs', n: 'Cesio', capas: [2, 8, 18, 18, 8, 1], dur: 2.5, caida: 0.9, real: 1.1, fuerza: 9, llama: '#6A7BF0', metal: '#D8C27A', tono: '#4F5FE0', ve: 'Explota con violencia', hunde: true },
];
export const LENTO = 'Tiempo real, en cámara lenta', LENTO_CORTO = 'En cámara lenta';
export const caidaDe = (m) => m.caida || 0.5;

/** t: segundos desde que se echó el metal (menos de 0: todavía espera). k: avance de la reacción, de 0 a 1 */
export function momentoDe(m, t) {
  if (t < 0) return { fase: 'espera', k: 0, reloj: 0 };
  const caida = caidaDe(m), k = Math.max(0, Math.min(1, (t - caida) / (m.dur - caida)));
  const avance = Math.min(1, t / m.dur);
  return { fase: t < caida ? 'cae' : k < 1 ? 'reacciona' : 'listo', k, reloj: avance * (m.real || m.dur) };
}
/** Lo que dice la ficha de un vaso: depende solo de su metal y de su reloj. corta: la de un celular, con el nombre y el reloj en una línea */
export function textoFicha(m, t, corta = false) {
  const { fase, reloj } = momentoDe(m, t);
  const seg = `${(Math.floor(reloj * 10 + 1e-6) / 10).toFixed(1).replace('.', ',')} s`;
  return {
    nombre: corta ? m.n : `${m.n} (${m.s})`, fase, corta,
    reloj: fase === 'espera' ? '' : fase === 'listo' && !corta ? `✓ ${seg}` : seg,
    pasa: fase === 'espera' ? 'Sin probar' : fase === 'cae' ? 'Cae al agua' : m.ve,
    nota: m.real && fase !== 'espera' ? (corta ? LENTO_CORTO : LENTO) : '',
    avance: Math.min(1, Math.max(0, t) / m.dur),
  };
}

/* ---------- dónde va cada vaso: una fila o, en un celular vertical, dos repisas ---------- */
export const ESTRECHO = 0.26, FICHA_Y = -4.05; // aire entre dos fichas; borde de arriba de cada una, desde el origen de su vaso
const FILA = 14.9; // de una repisa a la otra
// paso: separación entre vasos vecinos (la ficha mide casi lo mismo) · alto: el de la ficha · atomo: altura del átomo · z: qué tan adelante va la ficha
// mira: cuánto se mira desde arriba (de pie hay una repisa sobre los ojos: más, para que se vean los trozos)
export const FORMAS = {
  ancha: { filas: [[0, 1, 2, 3, 4]], paso: 4.6, alto: 2.9, atomo: 4.3, z: 1.4, mira: 0.12, corta: false, caja: [-11.4, -7.05, 11.4, 6.3] },
  baja: { filas: [[0, 1, 2, 3, 4]], paso: 7.8, alto: 3.3, atomo: 3.45, z: 1.4, mira: 0.12, corta: true, caja: [-19.6, -7.4, 19.6, 5.4] },
  alta: { filas: [[0, 1, 2], [3, 4]], paso: 6.1, alto: 4.45, atomo: 3.45, z: 2.7, mira: 0.33, corta: true, caja: [-9.02, -8.5 - FILA / 2, 9.02, 4.7 + FILA / 2], hondo: 0.1 },
};
export const anchoFicha = (forma) => FORMAS[forma].paso - ESTRECHO;
/** [x, y] del vaso i en esa forma */
export function lugarDe(forma, i) {
  const { filas, paso } = FORMAS[forma], f = filas.findIndex((x) => x.includes(i)), fila = filas[f];
  return [(fila.indexOf(i) - (fila.length - 1) / 2) * paso, filas.length > 1 ? (f ? -1 : 1) * FILA / 2 : 0];
}

/* ---------- letra de las fichas: la más grande con que caben los cinco textos completos ---------- */
/** Parte un texto en líneas de a lo más `ancho`. medir(texto) → ancho */
export function enLineas(texto, ancho, medir) {
  const out = [];
  for (const p of texto.split(' ')) { const u = out.length ? `${out[out.length - 1]} ${p}` : p; if (out.length && medir(u) <= ancho) out[out.length - 1] = u; else out.push(p); }
  return out;
}
export const RENGLON = 1.26; // alto de cada línea, en letras
export const TAMANOS = { nombre: 1.12, reloj: 1.12, pasa: 1, nota: 0.88 }, BARRA = 0.42; // tamaño de cada parte, en letras; la barra de avance mide 0,42
/** Alto que ocupa una ficha con esa letra; Infinity si alguna palabra no cabe a lo ancho. medir(texto, tamaño, parte) → ancho */
export function altoFicha(f, letra, ancho, medir) {
  let alto = BARRA * letra;
  const mide = (t, parte) => medir(t, letra * TAMANOS[parte], parte);
  // en la ficha corta, el nombre a la izquierda y el reloj a la derecha
  if (f.corta ? mide(f.nombre, 'nombre') + mide('0,0 s', 'reloj') + 0.6 * letra > ancho : mide(f.nombre, 'nombre') > ancho) return Infinity;
  alto += letra * RENGLON * (f.corta ? Math.max(TAMANOS.nombre, TAMANOS.reloj) : TAMANOS.nombre + TAMANOS.reloj);
  for (const parte of ['pasa', 'nota']) {
    const L = f[parte] ? enLineas(f[parte], ancho, (t) => mide(t, parte)) : [];
    if (L.some((l) => mide(l, parte) > ancho)) return Infinity;
    alto += L.length * letra * TAMANOS[parte] * RENGLON;
  }
  return alto;
}
export function letraQueCabe(ancho, alto, medir, corta = false, tope = 0.9) {
  const todas = METALES.flatMap((m) => [textoFicha(m, m.dur / 2 + caidaDe(m) / 2, corta), textoFicha(m, m.dur, corta)]);
  let a = 0.05, b = tope;
  for (let i = 0; i < 18; i++) { const l = (a + b) / 2; if (todas.every((f) => altoFicha(f, l, ancho, medir) <= alto)) a = l; else b = l; }
  return a;
}
