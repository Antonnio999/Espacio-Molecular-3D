// Conexión del sonido con la app (1.4.1). El motor (sonido.js) no sabe nada de la app; aquí se decide cuándo suena la interfaz:
//   - un solo oyente para todos los botones, pestañas, deslizadores y paneles, sin tocar cada control uno por uno;
//   - si el botón ya hizo sonar algo propio de la escena (la chispa, el acierto), su clic se calla: nunca suenan dos cosas por un toque;
//   - los pasos del reproductor, el cambio de sección y el silencio al ocultar la pestaña, pausar o descansar.
// Las escenas piden sus sonidos directamente: sonido.tocar('gota').
import { sonido } from './sonido.js';
import { MAPA, sonidosDelPaso } from './sonido_mapa.js';
import { durDe } from './reproductor_calc.js';

let app = null, anterior = null, entrando = false, dentro = 0, gesto = 0;
const ahora = () => performance.now();

/** La sección donde se está, con el nombre de la lista oficial: 'enlace-octeto' */
export const seccionActual = () => (!app || !app.modoId ? '' : app.modoId === 'inicio' ? `inicio-${app.subId || 'tarjetas'}` : app.subId ? `${app.modoId}-${app.subId}` : app.modoId);

/* ---------- lo que se mueve solo ---------- */
// Un mechero, un gas o un haz de partículas no terminan nunca. Suenan mientras la persona está ahí y se van apagando si nadie toca
// nada: 1 = recién tocó, 0 = hace rato que solo se mira (o que el docente está hablando encima)
export function atencion(seg = 7) { return Math.max(0, Math.min(1, (seg * 1000 - (ahora() - gesto)) / 2500)); }

/** Un golpecito de algo que nunca termina (partículas, moléculas): baja con la atención y se calla solo */
export function pulso(id, op = {}, seg = 7) { const a = atencion(seg); return a > 0.05 && sonido.tocar(id, { ...op, nivel: (op.nivel === undefined ? 1 : op.nivel) * a }); }
/** Lo mismo para una capa continua (la llama del mechero, la brisa) */
export function fondo(id, nivel, x, seg = 10) { const a = atencion(seg); return a > 0.05 && sonido.mantener(id, nivel * a, x); }
/** Reloj irregular, como suena lo que ocurre al azar: ritmo(dt, 0.8) da true cada 0,8 s más o menos */
export function crearRitmo() { let falta = 0.4; return (dt, seg) => { falta -= dt; if (falta > 0) return false; falta = seg * (0.55 + 0.9 * Math.random()); return true; }; }
/** Avisa una sola vez cuando un avance pasa por un punto. Si se salta de paso o se retrocede, no avisa */
export function crearCruce() { const ya = new Map(); return (clave, v, punto) => { const a = ya.get(clave); ya.set(clave, v); return a !== undefined && a < punto && v >= punto && v - a < 0.5; }; }

/* ---------- silencio mientras se arma algo ---------- */
const mudar = () => sonido.mudo(entrando || dentro > 0);
export function enSilencio(f) { dentro++; mudar(); try { return f(); } finally { dentro--; mudar(); } }
/** Al empezar a cambiar de sección: todo se apaga en 80 ms y nada suena mientras la nueva se arma */
export function saleSeccion() { entrando = true; sonido.callar(); mudar(); }
export function llegaSeccion() {
  entrando = false; mudar();
  const [modo] = seccionActual().split('-'), i = app && app.subId ? [...app.subId].reduce((a, c) => a + c.charCodeAt(0), 0) % 4 : 0;
  if (anterior !== null) { if (modo === anterior && modo !== 'inicio') sonido.tocar('pestana', { i }); else sonido.tocar('seccion'); }
  anterior = modo;
}

/* ---------- reproductor de pasos ---------- */
const marchas = new WeakMap();
export function oirReproductor(el, e, paso) {
  if (entrando || dentro > 0) return; // lo que se deja puesto en silencio empieza a sonar cuando de verdad corre
  let a = marchas.get(el);
  if (!a) marchas.set(el, a = { paso: -1, andando: false });
  if (!e.andando) { if (a.andando) { a.andando = false; sonido.callarCapas(); } return; }
  const s = sonidosDelPaso(seccionActual(), (paso && paso.t) || '');
  if (e.paso !== a.paso || (!a.andando && e.k * durDe(paso) < 0.15)) s.golpes.forEach((g) => sonido.tocar(g, { x: (e.paso + 1) / 6, n: 2 }));
  a.paso = e.paso; a.andando = true;
  for (const [c, n] of s.capas) sonido.mantener(c, n);
}

/* ---------- tocar la escena ---------- */
export function oirToque() { const s = MAPA[seccionActual()]; if (s && s.toque) sonido.tocar(s.toque, { x: 0.25 + 0.5 * Math.random() }); }
/** Hace algo y, si eso no pidió ningún sonido propio, pone el que corresponde */
export function conSonido(hacer, otro) { const n = sonido.pedidos, r = hacer(); if (sonido.pedidos === n) otro(r); return r; }

/* ---------- la interfaz, con un solo oyente ---------- */
const hermano = (b) => (b.parentElement ? [...b.parentElement.children].indexOf(b) : 0);
/** Qué suena al apretar un control, mirando cómo está justo antes: ['clic:si', { … }] o null */
export function sonidoDeControl(t) {
  const b = t && t.closest ? t.closest('button, summary, select, [role="button"], input[type="checkbox"], input[type="radio"], .tocable') : null;
  if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true' || b.id === 'btnSonido' || b.hasAttribute('data-sonido')) return null;
  const es = (s) => b.matches(s), si = (k) => b.getAttribute(k) === 'true';
  if (es('.baccion')) return [b.dataset.estado === 'corriendo' ? 'marcha:pausa' : 'marcha:inicio'];
  if (es('.rp-b:not(.rp-vel)')) return ['marcha:reinicio'];
  if (es('.doc-m, #docAnt, #docSig')) return null; // suena el paso del Modo docente (momentos.js)
  if (es('.hoja-x, .dlg-x, .an-x, .doc-x, #btnOcultar')) return ['panel:cerrar'];
  if (es('.segb, .cr-f, .cr-c, .cr-op, .pq-num, .pq-nav, [role="tab"]')) return ['pestana', { i: Math.max(0, hermano(b)) }];
  if (es('[aria-expanded]')) return [si('aria-expanded') ? 'panel:cerrar' : 'panel:abrir'];
  if (es('.jg-carta, .tb-ficha')) return ['agarrar'];
  if (b.hasAttribute('aria-pressed')) return [si('aria-pressed') ? 'clic:no' : 'clic:si'];
  return ['clic'];
}
function alClic(e) {
  if (!e.isTrusted || !sonido.activo) return; // lo que la app aprieta sola (el Modo docente, las pruebas) no suena
  const s = sonidoDeControl(e.target);
  if (!s) return;
  const n = sonido.pedidos;
  if (s[0] === 'marcha:pausa') sonido.callarCapas(); // en pausa, nada queda sonando
  setTimeout(() => { if (sonido.pedidos === n) sonido.tocar(...s); }, 0);
}
function alDeslizar(e) {
  const r = e.target;
  if (!r || r.type !== 'range' || !e.isTrusted) return;
  const min = +r.min || 0, max = r.max === '' ? 100 : +r.max;
  if (max > min) sonido.deslizador((+r.value - min) / (max - min)); // de 0 a 1: el tono sube y baja con el valor
}

export function iniciarSonido(laApp) {
  app = laApp;
  const opc = { capture: true, passive: true };
  const conGesto = (e) => { gesto = ahora(); if (e.isTrusted && sonido.activo && (!navigator.userActivation || navigator.userActivation.isActive)) sonido.desbloquear(); };
  // en window: hay escenas que detienen el toque antes de que llegue al documento
  for (const ev of ['pointerdown', 'pointerup', 'keydown', 'wheel']) window.addEventListener(ev, ev === 'wheel' ? () => { gesto = ahora(); } : conGesto, opc);
  window.addEventListener('click', (e) => { conGesto(e); alClic(e); }, opc);
  window.addEventListener('input', (e) => { gesto = ahora(); alDeslizar(e); }, opc);
  document.addEventListener('visibilitychange', () => sonido.ocultar(document.hidden));
  window.addEventListener('pagehide', () => sonido.callar());
  app.sonido = sonido;
}
