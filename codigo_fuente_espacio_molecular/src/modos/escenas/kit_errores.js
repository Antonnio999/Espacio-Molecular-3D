// Kit de 1.° medio (1.7.0) · Errores productivos: equivocarse muestra algo. Cada error que una escena declara tiene un efecto que se ve en el 3D y
// una explicación. La prueba kit1m.mjs falla si a uno le falta cualquiera de las dos cosas.
//   escena.errores = { id: { nombre, efecto(escena), seVe: 'qué cambia en la escena', explica: 'por qué pasó', corrige: 'qué probar' } }
import { h } from '../../ui.js';

const hay = (t) => typeof t === 'string' && t.trim().length > 0;
/** Lo que les falta a los errores de una escena (vacío si están bien) */
export function fallasDeErrores(errores, minimo = 2) {
  const f = [], ids = Object.keys(errores || {});
  if (ids.length < minimo) f.push(`necesita ${minimo} errores con efecto`);
  for (const id of ids) { const e = errores[id]; if (typeof e.efecto !== 'function') f.push(`${id}: no tiene efecto`); for (const k of ['nombre', 'seVe', 'explica', 'corrige']) if (!hay(e[k])) f.push(`${id}: le falta ${k}`); }
  return f;
}
/** Une el error con su efecto: lo hace visible en la escena y devuelve su explicación. null si esa escena no lo conoce */
export function consecuencia(escena, id) {
  const e = escena.errores && escena.errores[id];
  if (!e) return null;
  const antes = escena.foto ? escena.foto() : null; e.efecto(escena);
  return { id, nombre: e.nombre, seVe: e.seVe, explica: e.explica, corrige: e.corrige, antes, despues: escena.foto ? escena.foto() : null };
}
/** La nota de la página que acompaña al efecto. poner(id | null) */
export function notaDeError(escena) {
  const el = h('div', { class: 'ke', role: 'status', 'aria-live': 'polite', hidden: true });
  let antes = null;
  return { el, poner(id) {
    if (id === antes) return; antes = id;
    const e = id && escena.errores[id]; el.hidden = !e;
    el.replaceChildren(...(e ? [h('b', {}, `▲ ${e.nombre}. `), h('span', {}, `${e.explica} `), h('span', { class: 'ke-c' }, e.corrige)] : []));
  } };
}
