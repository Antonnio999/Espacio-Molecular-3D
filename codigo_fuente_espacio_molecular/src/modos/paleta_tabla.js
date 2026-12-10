// Colores de la Tabla periódica 3D. Vivos, bien distintos entre sí y siempre con la tinta oscura de las casillas
// legible encima (contraste de al menos 4,5 a 1, como piden las pautas de accesibilidad WCAG).
// Se comprueban con tools/pruebas/colores-tabla.mjs (contraste, diferencia entre categorías y daltonismo).
// Las casillas se dibujan sin el ajuste de tono de la escena (toneMapped: false): en la pantalla se ven de este color.

export const TINTA = '#17202E';
export const SIN_DATO = '#D5DBE3';

export const PALETA = {
  serie: {
    'Metal alcalino': '#FF6B6B', 'Metal alcalinotérreo': '#FF922B', 'Metal de transición': '#FFE066', 'Metal del bloque p': '#91A7FF',
    'Metaloide': '#63E6BE', 'No metal': '#94D82D', 'Halógeno': '#22B8CF', 'Gas noble': '#E599F7', 'Lantánido': '#F06595', 'Actínido': '#FFA8A8',
  },
  est: { 'sólido': '#FF8787', 'líquido': '#339AF0', 'gas': '#FFD43B', 'desconocido': '#DEE2E6' },
  b: { s: '#FF8787', p: '#4DABF7', d: '#FFD43B', f: '#69DB7C' },
  clase: { metal: '#91A7FF', nometal: '#94D82D', metaloide: '#63E6BE', noble: '#E599F7' },
};

// Paleta "Colores seguros" (daltonismo): sin rojos ni verdes, y las categorías vecinas cambian también de claridad.
export const PALETA_SEGURA = {
  serie: {
    'Metal alcalino': '#4DABF7', 'Metal alcalinotérreo': '#F06595', 'Metal de transición': '#FFC078', 'Metal del bloque p': '#DA77F2',
    'Metaloide': '#FCC419', 'No metal': '#FFF3BF', 'Halógeno': '#DEE2E6', 'Gas noble': '#FAA2C1', 'Lantánido': '#22B8CF', 'Actínido': '#91A7FF',
  },
  est: { 'sólido': '#F06595', 'líquido': '#339AF0', 'gas': '#FFD43B', 'desconocido': '#DEE2E6' },
  b: { s: '#FFF3BF', p: '#3BC9DB', d: '#F06595', f: '#748FFC' },
  clase: { metal: '#748FFC', nometal: '#F06595', metaloide: '#FFD8A8', noble: '#66D9E8' },
};

// Escala para colorear según el valor de una propiedad (relieve): de claro (valor bajo) a intenso (valor alto).
// La claridad baja de forma pareja, así que también se lee con daltonismo y en blanco y negro.
export const ESCALA = ['#FFF3BF', '#FFD43B', '#FF922B', '#FF6B6B', '#F06595'];

function rgb(h) { return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); }
/** Color de la escala para t entre 0 y 1. */
export function colorEscala(t) {
  t = Math.min(1, Math.max(0, t)) * (ESCALA.length - 1);
  const i = Math.min(ESCALA.length - 2, Math.floor(t)), k = t - i;
  const a = rgb(ESCALA[i]), b = rgb(ESCALA[i + 1]);
  return '#' + a.map((v, j) => Math.round(v + (b[j] - v) * k).toString(16).padStart(2, '0')).join('').toUpperCase();
}
