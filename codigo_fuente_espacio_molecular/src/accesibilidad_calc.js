// Preferencias de acceso (1.5.0): cómo se guardan, qué valores valen y qué significa cada una. Puro: no toca la página, así se prueba
// en Node (tools/pruebas/accesibilidad.mjs). Lo que las lleva a la pantalla está en accesibilidad.js.
export const COLORES = ['siempre', 'distinguibles', 'senas'];   // colores de los átomos
export const MOVIMIENTOS = ['equipo', 'todo', 'suave', 'quieto'];
export const TECLAS = ['si', 'no', 'alt'];                       // atajos de una sola letra
export const VELOCIDADES_VOZ = [0.8, 1, 1.25, 1.5];

// Cómo se lee. letra: 'app' (la de siempre) o 'legible'; tam: por cuánto se multiplica; alto: interlineado; sep y pal: aire entre letras
// y entre palabras, en em; ancho: lo más larga que puede ser una línea, en letras
export const PERFILES = {
  normal: { n: 'Normal', d: 'Como siempre', letra: 'app', peso: 600, tam: 1, alto: 1.5, sep: 0, pal: 0, ancho: 75 },
  comoda: { n: 'Lectura cómoda', d: 'Algo más grande y con más aire', letra: 'app', peso: 600, tam: 1.1, alto: 1.7, sep: 0.03, pal: 0.08, ancho: 66 },
  espacio: { n: 'Más espacio', d: 'A muchas personas con dislexia les sirve', letra: 'legible', peso: 400, tam: 1.15, alto: 1.9, sep: 0.12, pal: 0.16, ancho: 58 },
  grande: { n: 'Letra grande', d: 'Para ver mejor de lejos o con baja visión', letra: 'legible', peso: 700, tam: 1.45, alto: 1.6, sep: 0.03, pal: 0.08, ancho: 50 },
};
// lo que se puede ajustar a mano, y hasta dónde
export const LIMITES = { tam: [1, 2, 0.05], alto: [1.5, 2.2, 0.1], sep: [0, 0.16, 0.01], ancho: [40, 80, 2] };

export const DEFECTO = { v: 1, color: 'siempre', lectura: 'normal', fino: {}, regla: false, mov: 'equipo', calma: null, teclas: 'si', voz: { vel: 1, id: '' }, propuesto: false };

const uno = (lista, v, d) => (lista.includes(v) ? v : d);
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const entre = (v, [min, max]) => Math.min(max, Math.max(min, v));

/** Lo guardado puede venir de otra versión o estar dañado: de ahí sale siempre un juego completo de preferencias que valen */
export function sanear(g) {
  g = obj(g);
  const fino = {}, f = obj(g.fino), voz = obj(g.voz);
  for (const k of Object.keys(LIMITES)) if (typeof f[k] === 'number' && Number.isFinite(f[k])) fino[k] = entre(f[k], LIMITES[k]);
  if (f.letra === 'app' || f.letra === 'legible') fino.letra = f.letra;
  return {
    v: 1, color: uno(COLORES, g.color, 'siempre'),
    lectura: Object.hasOwn(PERFILES, g.lectura) ? g.lectura : 'normal', fino, regla: g.regla === true,
    mov: uno(MOVIMIENTOS, g.mov, 'equipo'), calma: g.calma ? { sonido: obj(g.calma).sonido === true } : null,
    teclas: uno(TECLAS, g.teclas, 'si'),
    voz: { vel: uno(VELOCIDADES_VOZ, voz.vel, 1), id: typeof voz.id === 'string' ? voz.id.slice(0, 200) : '' },
    propuesto: g.propuesto === true,
  };
}

/** El perfil elegido con los ajustes hechos a mano encima. Con más aire entre letras, las palabras se separan otro tanto */
export function lecturaDe(p) {
  const b = PERFILES[p.lectura] || PERFILES.normal, r = { ...b, ...p.fino };
  if (p.fino.sep !== undefined) r.pal = r.sep ? Math.round((r.sep + 0.04) * 100) / 100 : 0;
  if (p.fino.letra !== undefined) r.peso = r.letra === 'app' ? 600 : b.letra === 'legible' ? b.peso : 400;
  return r;
}
/** ¿Está exactamente como venía la app? Entonces no se cambia nada del texto */
export const lecturaNormal = (p) => p.lectura === 'normal' && !Object.keys(p.fino).length;

/** Cuánto se mueve la app: 2 = todo, 1 = suave, 0 = quieto. «Necesito calma» manda sobre lo elegido; «equipo» sigue al sistema */
export function nivelDe(p, reducido) {
  if (p.calma) return 0;
  return { todo: 2, suave: 1, quieto: 0 }[p.mov] ?? (reducido ? 0 : 2);
}

/* ---------- atajos de una sola tecla (WCAG 2.1.4) ---------- */
// letra, número, signo de puntuación o símbolo, sin Ctrl ni ⌘. Las flechas, Esc, Enter, Tab, Espacio, F1 a F12 y Av Pág no entran
export const esSuelta = (e) => !!e && typeof e.key === 'string' && [...e.key].length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey;
/** Qué hacer con una tecla: 'pasa', 'calla' (los atajos no la ven) o la tecla sin Alt que hay que entregar en su lugar */
export function filtrarTecla(e, modo, mac = false) {
  if (modo === 'si' || !esSuelta(e)) return 'pasa';
  if (modo === 'no' || !e.altKey) return 'calla';
  // en Mac, ⌥ + letra escribe otro signo: la letra se saca de la posición de la tecla
  const c = /^(?:Key([A-Z])|(?:Digit|Numpad)(\d))$/.exec(e.code || '');
  const key = mac && c ? (c[1] ? c[1].toLowerCase() : c[2]) : mac ? { Comma: ',', Period: '.', Minus: '-', Equal: '+' }[e.code] || e.key : e.key;
  return { key, code: e.code || '' };
}
