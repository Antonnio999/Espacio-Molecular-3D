// Avance por sección, guardado solo en este computador: qué se visitó y qué hitos se lograron.
// Un hito es algo que el estudiante hace (por ejemplo, responder bien una pregunta de cierre).
import { leer, escribir, borrar } from './almacen.js';

let datos = null;
const cargar = () => (datos || (datos = leer('progreso', {}) || {}));
const guardar = () => escribir('progreso', cargar());
const oyentes = new Set();
const avisar = (k) => oyentes.forEach(f => f(k));

// “Transferencia de calor” junta en una pestaña lo que antes eran dos: sus logros siguen guardados donde ya estaban
const MISMA = { 'experimentos/calor': 'experimentos/conveccion' };
export const claveProgreso = (id, sub) => { const k = sub ? `${id}/${sub}` : id; return MISMA[k] || k; };
function de(k) { const d = cargar(); return d[k] || (d[k] = { v: 0, h: {}, n: 0 }); }

export function visitar(k) { const x = de(k); if (!x.v) { x.v = 1; guardar(); avisar(k); } }
// cuántos hitos tiene la sección (así el menú puede decir “2 de 4” aunque no se haya entrado de nuevo)
export function definirHitos(k, n) { const x = de(k); if (x.n !== n) { x.n = n; guardar(); avisar(k); } }
export function hito(k, id) { const x = de(k); if (!x.h[id]) { x.h[id] = 1; x.v = 1; guardar(); avisar(k); } }
export const tieneHito = (k, id) => !!(cargar()[k] && cargar()[k].h[id]);
export function estadoProgreso(k) {
  const x = cargar()[k];
  if (!x) return { visto: false, hechos: 0, total: 0, completo: false };
  const hechos = Object.keys(x.h).length;
  return { visto: !!x.v, hechos, total: x.n, completo: x.n > 0 && hechos >= x.n };
}
export function alCambiarProgreso(f) { oyentes.add(f); }
export function borrarProgreso() { datos = {}; borrar('progreso'); avisar(null); }
