// «Secuencia de clase» (1.6.0), la parte sin página: de dónde salen los pasos (una ficha 5E o una plantilla), cuánto suman y el reloj que lleva la
// cuenta de cada uno. El formato que se guarda y sus límites están en preset_calc.js (aula.paradas). Lo prueba tools/pruebas/secuencia.mjs.
import { FICHAS } from './fichas_docente/index.js';
import { ETAPAS, DURACIONES, minutos, seccionDe } from './ficha_calc.js';

/** Las etapas que se pueden elegir para un paso; la 0 es «ninguna» */
export const TIPOS = ['Sin etapa', ...ETAPAS];

/* ---------- de dónde salen los pasos ---------- */
/** La clase 5E de una ficha, con sus momentos y minutos. null si la sección no tiene ficha completa */
export function deFicha(clave, dur) {
  const f = FICHAS[clave];
  if (!f || !DURACIONES.includes(dur)) return null;
  let m = 1; // una etapa que no apunta a un momento se queda con el que ya estaba a la vista
  return f.c5.map(([texto, momento, h], i) => {
    m = momento || m;
    return { s: seccionDe(clave), min: minutos(f, dur)[i], tipo: i + 1, t: ETAPAS[i], m, nota: i === 3 && dur === 90 ? `${texto}\nAdemás: ${f.mas}` : texto, ...(h === 'interrogar' ? { itr: true } : h ? { h } : {}) };
  });
}
export const claveFicha = (clave, dur) => `ficha:${clave}:${dur}`;
export const leerClaveFicha = (k) => { const r = /^ficha:([a-z0-9-]+):(\d+)$/.exec(k || ''); return r && FICHAS[r[1]] && DURACIONES.includes(+r[2]) ? { clave: r[1], dur: +r[2] } : null; };

const PLANTILLAS = {
  experimento: ['45 minutos con experimento', [[1, 5, 'Pregunta inicial', 'Cada estudiante anota qué cree que va a pasar.'], [2, 15, 'Mirar y registrar', 'Muestre la escena, o haga el experimento, y pida anotar solo lo que se ve.'], [3, 12, 'Qué pasó y por qué', 'Compare las predicciones con lo observado y nombre la idea principal.'], [4, 8, 'Otro caso', 'Un ejemplo distinto, para usar la misma idea.'], [5, 5, 'Cierre', 'Dos preguntas para salir de la sala.', { h: 'ticket' }]]],
  guia: ['90 minutos con guía', [[1, 10, 'Pregunta inicial', 'Recoja lo que el curso ya piensa, sin corregir todavía.'], [2, 20, 'Explorar en parejas', 'Cada pareja recorre la escena y completa la primera parte de la guía.', { h: 'compartir' }], [3, 15, 'Poner en común', 'Ordene las respuestas y nombre la idea principal.'], [4, 35, 'Trabajo con la guía', 'Problemas de menor a mayor dificultad. Pase por los puestos.'], [5, 10, 'Cierre', 'Dos preguntas para salir de la sala.', { h: 'ticket' }]]],
  repaso: ['Repaso para la prueba', [[1, 5, '¿Qué recordamos?', 'Tres ideas del tema, dichas por el curso.'], [2, 15, 'Sin los nombres', 'Cada estudiante escribe qué es cada número antes de mostrarlo.', { itr: true }], [3, 10, 'Dudas', 'Vuelva a lo que más costó en el paso anterior.'], [4, 10, 'Ejercicio tipo prueba', 'Primero solos, después en parejas.'], [5, 5, 'Cierre', 'Dos preguntas para salir de la sala.', { h: 'ticket' }]]],
};
export const plantillas = () => Object.entries(PLANTILLAS).map(([id, [t]]) => [id, t]);
/** Una plantilla puesta en una sección: s = ['enlace', 'ionico'] */
export const dePlantilla = (id, s) => PLANTILLAS[id][1].map(([tipo, min, t, nota, extra]) => ({ s, min, tipo, t, nota, ...extra }));

/* ---------- cuentas ---------- */
export const suma = (l) => l.reduce((a, b) => a + b, 0);
export const totalMin = (paradas) => suma(paradas.map((p) => p.min));
const pasos = (n) => (n === 1 ? '1 paso' : `${n} pasos`);
/** «5 pasos · 52 min (7 más que una clase de 45)» */
export function resumen(paradas) {
  const t = totalMin(paradas);
  if (!paradas.length) return 'Todavía no hay pasos';
  const c = DURACIONES.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a)), d = t - c;
  return `${pasos(paradas.length)} · ${t} min${d ? ` (${Math.abs(d)} ${d > 0 ? 'más' : 'menos'} que una clase de ${c})` : ''}`;
}
/** Las secciones por las que pasa, una vez cada una: es la ruta que leen las versiones anteriores de la app */
export const rutaDe = (paradas) => { const v = new Set(); return paradas.map((p) => p.s).filter((s) => { const k = s.join('/'); return !v.has(k) && v.add(k); }); };
/** ¿El paso dice exactamente qué mostrar? Entonces Av Pág pasa al siguiente; si solo nombra una sección, primero recorre sus momentos */
export const esFijo = (p) => !!(p && (p.m || p.e));
export const mover = (l, i, d) => { const j = i + d; if (i < 0 || j < 0 || i >= l.length || j >= l.length) return l; const r = l.slice(); [r[i], r[j]] = [r[j], r[i]]; return r; };

/* ---------- el reloj ----------
   gasto: segundos que lleva cada paso. Nunca avanza solo ni suena: solo cuenta. Entre dos miradas suma a lo más SALTO segundos: si el computador
   se durmió con la tapa cerrada, esas horas no son de la clase. */
export const SALTO = 90;
export const relojNuevo = (n, i = 0) => ({ i, gasto: Array(n).fill(0), anda: false, ult: 0 });
export function mirar(r, ahora) {
  if (r.anda) { const d = (ahora - r.ult) / 1000; if (d > 0) r.gasto[r.i] += Math.min(d, SALTO); r.ult = ahora; }
  return r;
}
export function andar(r, si, ahora) { mirar(r, ahora); r.anda = !!si; r.ult = ahora; return r; }
export function irAPaso(r, i, ahora) { mirar(r, ahora); r.i = Math.max(0, Math.min(r.gasto.length - 1, i)); return r; }
/** La secuencia se editó mientras se daba: el reloj queda con tantos pasos como ella */
export function ajustar(r, n) { r.gasto = Array.from({ length: n }, (_, k) => r.gasto[k] || 0); r.i = Math.max(0, Math.min(n - 1, r.i)); return r; }
const enMin = (s) => Math.floor(s / 60 + 1e-6);
export const llevaPaso = (r) => enMin(r.gasto[r.i] || 0);
export const llevaTodo = (r) => enMin(suma(r.gasto));
export const parte = (r, min) => (min > 0 ? Math.min(1, (r.gasto[r.i] || 0) / (min * 60)) : 0);

/* ---------- «seguir otro día» ---------- */
const MAX_CLASES = 12;
export function anotar(libro, clave, r, activa = true) {
  const b = leerLibro(libro), { [clave]: _, ...resto } = b.m, l = Object.entries(resto).slice(-(MAX_CLASES - 1));
  return { v: 1, activa: activa ? clave : null, m: { ...Object.fromEntries(l), [clave]: { i: r.i, gasto: r.gasto.map((x) => Math.round(x)) } } }; // la última usada queda al final
}
/** Lo guardado, revisado: si algo no calza, se descarta */
export function leerLibro(x) {
  const m = {};
  if (x && typeof x === 'object' && x.m && typeof x.m === 'object') for (const [k, r] of Object.entries(x.m)) {
    if (!(k === 'mia' || leerClaveFicha(k)) || !r || !Number.isInteger(r.i) || r.i < 0 || !Array.isArray(r.gasto) || r.gasto.length > 60 || r.i >= r.gasto.length || !r.gasto.every((g) => Number.isFinite(g) && g >= 0)) continue;
    m[k] = { i: r.i, gasto: r.gasto.slice() };
  }
  return { v: 1, activa: x && m[x.activa] ? x.activa : null, m };
}
