// Utilidades de interfaz: creación de nodos, avisos, formato y componentes de la v2.0
import { leer, escribir } from './almacen.js';
export function h(tag, attrs = {}, ...hijos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv; } }
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of hijos.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

let zonaAvisos = null;
// Mensajes de la app: ya no aparecen flotando sobre la pantalla.
// Cada sección tiene una línea de estado fija dentro de su panel (cerca de los botones que la producen);
// si el panel está plegado, el mensaje va a la línea que queda bajo el título del panel.
let destino = null;
export function destinoAvisos(el) { destino = el || null; }
export function hayDestino() { return !!(destino && destino.isConnected); }
export function notaEstado(clase = '') { return h('p', { class: 'nota-estado ' + clase, hidden: true, role: 'status', 'aria-live': 'polite' }); }
export function aviso(texto, tipo = 'info') {
  const panel = document.getElementById('panel');
  const plegado = panel && panel.classList.contains('plegado');
  let el = destino && destino.isConnected && !(plegado && destino.closest('#panel')) ? destino : null;
  if (!el && plegado) el = document.getElementById('estadoPanel');
  if (!el) { const pc = document.getElementById('panelCuerpo'); if (!pc) return; el = notaEstado(); pc.prepend(el); destino = el; }
  if (el._txt === texto && !el.hidden) { el.classList.remove('vieja'); reavivar(el); return; }
  el._txt = texto;
  el.hidden = false;
  el.dataset.tipo = tipo;
  el.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${texto}</span>`;
  reavivar(el);
  // si el panel está desplazado, la línea de estado se trae a la vista sin saltos bruscos
  if (el.closest('#panelCuerpo')) try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) {}
}
function reavivar(el) {
  el.classList.remove('nueva', 'vieja'); void el.offsetWidth; el.classList.add('nueva');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('vieja'), 12000);
}
export function limpiarAvisos() {
  const e = document.getElementById('estadoPanel');
  if (e) { e.hidden = true; e._txt = ''; }
  destino = null;
}

// Botón angosto para correr un recuadro de la derecha hacia el borde, y la pestaña que lo trae de vuelta achicado
export function botonesOcultar(panel, achicar, app) {
  const flecha = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const poner = (si) => { achicar(); panel().classList.toggle('oculto', si); if (app.ajustar) app.ajustar(); };
  const boton = (clase, texto, d, si) => h('button', { class: clase, title: texto, 'aria-label': texto, html: flecha(d),
    onclick: (e) => { e.stopPropagation(); poner(si); }, onkeydown: (e) => e.stopPropagation() });
  return { ocultar: boton('btn-ocultar', 'Ocultar el recuadro hacia la derecha', 'M14 6l-6 6 6 6', true),
    volver: boton('pestana-volver', 'Volver a mostrar el recuadro', 'M10 6l6 6-6 6', false) };
}

// Panel derecho plegable para la información extensa (configuración electrónica, estructura de Lewis…)
export function panelDerecho(app, titulo, { abierto = true, clase = '' } = {}) {
  quitarPanelDer(app);
  // en un celular el panel derecho taparía el modelo: parte plegado y se abre tocando su título
  try { if (window.matchMedia('(max-width: 760px), (max-height: 520px)').matches) abierto = false; } catch (_) {}
  const cuerpo = h('div', { class: 'pd-cuerpo' });
  const tit = h('h2', { class: 'pd-tit' }, titulo);
  const btn = h('button', { class: 'pd-plegar', 'aria-expanded': String(abierto), 'aria-label': 'Mostrar u ocultar el panel', html: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>' });
  const lados = botonesOcultar(() => el, () => poner(false), app);
  const cab = h('div', { class: 'pd-cab', role: 'button', tabindex: '0' }, tit, lados.ocultar, btn);
  const el = h('aside', { class: 'panel-der ' + clase + (abierto ? '' : ' plegado') }, cab, cuerpo, lados.volver);
  const poner = (v) => { el.classList.toggle('plegado', !v); btn.setAttribute('aria-expanded', String(v)); if (app.ajustar) app.ajustar(); };
  cab.addEventListener('click', () => poner(el.classList.contains('plegado')));
  cab.addEventListener('keydown', (e) => { if (e.key === 'Enter') poner(el.classList.contains('plegado')); });
  app.raiz.append(el); app.panelDer = el;
  if (app.ajustar) app.ajustar();
  return { el, cuerpo, abrir: poner, titulo: (t) => { tit.textContent = t; } };
}
export function quitarPanelDer(app) {
  if (!app || !app.raiz) return;
  app.raiz.querySelectorAll('.panel-der').forEach(x => x.remove());
  app.panelDer = null;
  if (app.ajustar) app.ajustar();
}

// "H2O" -> "H<sub>2</sub>O"
export function formulaHTML(f) {
  return String(f).replace(/(\d+)/g, '<sub>$1</sub>');
}
export const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };
export const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
export const sup = (t) => String(t).split('').map(c => SUP[c] ?? c).join('');
export const sub = (t) => String(t).split('').map(c => SUB[c] ?? c).join('');
export function cargaTexto(q) {
  if (!q) return '';
  const n = Math.abs(q);
  return sup((n > 1 ? n : '') + (q > 0 ? '+' : '-'));
}
export function num(x, d = 2) {
  if (x === null || x === undefined || Number.isNaN(x)) return '—';
  return Number(x).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: 0 });
}

// Selector con botones (segmentado)
export function segmentado(opciones, valor, alCambiar, clase = '') {
  const cont = h('div', { class: 'seg ' + clase, role: 'group' });
  const botones = opciones.map(([v, t]) => {
    const b = h('button', { class: 'segb', 'aria-pressed': String(v === valor), html: t, onclick: () => {
      botones.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      alCambiar(v);
    } });
    b.dataset.v = v;
    return b;
  });
  cont.append(...botones);
  cont.poner = (v) => botones.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === String(v))));
  return cont;
}

export function interruptor(texto, valor, alCambiar, titulo) {
  const b = h('button', { class: 'interr', 'aria-pressed': String(!!valor), title: titulo || null }, h('span', { class: 'llave' }), texto);
  b.addEventListener('click', () => {
    const v = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(v));
    alCambiar(v);
  });
  b.poner = (v) => b.setAttribute('aria-pressed', String(!!v));
  return b;
}

export function seccion(titulo, ...hijos) {
  return h('section', { class: 'psec' }, titulo ? h('h3', { class: 'ptit' }, titulo) : null, ...hijos);
}

export function parrafo(html, clase = '') {
  return h('p', { class: 'ptxt ' + clase, html });
}

export function boton(texto, accion, clase = '', titulo) {
  return h('button', { class: 'btn ' + clase, onclick: accion, title: titulo || null, html: texto });
}

// Controles de la simulación dentro de la pantalla (barra flotante sobre el espacio 3D, abajo al centro)
export function controlesPantalla(app, ...hijos) {
  let d = app.barra.querySelector(':scope > .dock');
  if (!d) { d = h('div', { class: 'dock', role: 'toolbar', 'aria-label': 'Controles de la simulación' }); app.barra.prepend(d); }
  d.append(...hijos.filter(Boolean));
  app.barra.hidden = false;
  return d;
}
export function limpiarControles(app) { const d = app.barra.querySelector(':scope > .dock'); if (d) d.remove(); app.barra.hidden = !app.barra.children.length; }
export const sepDock = () => h('span', { class: 'dk-sep', 'aria-hidden': 'true' });
export const tituloDock = (t) => h('span', { class: 'dk-t' }, t);

// Lleva a la pantalla los controles que las secciones ponen en el panel (botones de acción, interruptores y selectores cortos).
// Deja una marca en el panel: si la sección vuelve a dibujar esa parte, el control antiguo se quita de la pantalla.
const MOVIDOS = new Map(); // marca → control
function candidatos(panel) {
  const sel = '.acciones, .interr, .seg, [data-dock], .chips';
  return [...panel.querySelectorAll(sel)].filter(el => {
    if (el.closest('[data-quedar]')) return false;
    if (el.classList.contains('seg') && (el.classList.contains('vertical') || el.children.length > 7)) return false;
    if (el.classList.contains('chips') && el.children.length > 9) return false;
    // solo el control más externo (no los que están dentro de otro que también se mueve)
    let p = el.parentElement;
    while (p && p !== panel) { if (p.matches(sel) && !(p.classList.contains('seg') && (p.classList.contains('vertical') || p.children.length > 7))) return false; p = p.parentElement; }
    return true;
  });
}
export function sincronizarControles(app) {
  if (app.modoId === 'libre' || app.modoId === 'desafios') return; // el laboratorio libre y los desafíos tienen su propia organización
  const panel = app.panel;
  let d = app.barra.querySelector(':scope > .dock');
  // quitar los que ya no existen en el panel
  for (const [marca, ctrl] of MOVIDOS) if (!marca.isConnected || !d || !d.contains(ctrl)) { if (!marca.isConnected) ctrl.remove(); MOVIDOS.delete(marca); }
  const nuevos = candidatos(panel);
  if (!nuevos.length && !MOVIDOS.size) return;
  for (const el of nuevos) {
    const marca = document.createElement('span'); marca.className = 'dk-ph'; marca.hidden = true;
    const sec = el.closest('.psec');
    marca.dataset.sec = sec ? (sec.dataset.idsec || (sec.dataset.idsec = String(Math.random()).slice(2, 8))) : '';
    el.before(marca);
    el.classList.add('dk-auto');
    MOVIDOS.set(marca, el);
  }
  if (!d) { d = h('div', { class: 'dock', role: 'toolbar', 'aria-label': 'Controles de la simulación' }); app.barra.prepend(d); }
  // ordenar como en el panel y separar por sección
  const lista = [...MOVIDOS.entries()].filter(([m]) => m.isConnected).sort(([a], [b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  d.querySelectorAll('.dk-sep.auto').forEach(s => s.remove());
  let previa = null;
  for (const [marca, ctrl] of lista) {
    if (previa !== null && marca.dataset.sec !== previa) d.append(h('span', { class: 'dk-sep auto', 'aria-hidden': 'true' }));
    d.append(ctrl); previa = marca.dataset.sec;
  }
  // secciones del panel que quedaron vacías (solo con su título)
  panel.querySelectorAll('.psec').forEach(sec => {
    const util = [...sec.children].filter(c => !c.classList.contains('ptit') && !c.classList.contains('dk-ph') && !(c.hidden));
    sec.hidden = util.length === 0 || util.every(c => c.textContent.trim() === '' && !c.querySelector('svg, canvas, img, table'));
  });
  app.barra.hidden = !app.barra.children.length;
}
export function olvidarControles() { MOVIDOS.clear(); }

/* ===================================================================================================
   Componentes de la v2.0. Son opcionales: cada sección los usa cuando se migra; las que todavía no,
   siguen con sus controles de siempre (que sincronizarControles lleva a la barra de abajo).
   =================================================================================================== */
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const IC = {
  play: svg('<path d="M8 5v14l11-7z"/>'),
  pausa: svg('<path d="M8 5v14M16 5v14"/>'),
  reiniciar: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v5h5"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7"/>'),
  izq: svg('<path d="M15 5l-7 7 7 7"/>'),
  der: svg('<path d="M9 5l7 7-7 7"/>'),
  abajo: svg('<path d="M6 9l6 6 6-6"/>'),
  arriba: svg('<path d="M6 15l6-6 6 6"/>'),
  capas: svg('<path d="M12 3 2.5 8 12 13l9.5-5z"/><path d="M2.5 12.5 12 17.5l9.5-5"/><path d="M2.5 17 12 22l9.5-5"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
};

/* ---------- ventanitas que se abren desde un botón (cuadrícula del carrusel, menú Capas) ---------- */
const VENTANAS = new Map(); // caja → botón
export function cerrarVentanitas(salvo) {
  let habia = false;
  for (const [caja, boton_] of VENTANAS) {
    if (!caja.isConnected) { VENTANAS.delete(caja); continue; }
    if (caja === salvo || caja.hidden) continue;
    caja.hidden = true; boton_.setAttribute('aria-expanded', 'false'); habia = true;
  }
  return habia;
}
function ventanita(boton_, caja) {
  VENTANAS.set(caja, boton_);
  boton_.setAttribute('aria-expanded', 'false');
  boton_.addEventListener('click', () => {
    cerrarVentanitas(caja);
    caja.hidden = !caja.hidden;
    boton_.setAttribute('aria-expanded', String(!caja.hidden));
    if (!caja.hidden) acomodar(caja);
  });
}
// que la ventanita no se salga de la pantalla por los lados
function acomodar(caja) {
  caja.style.marginLeft = '0px';
  const r = caja.getBoundingClientRect();
  const dx = r.left < 8 ? 8 - r.left : r.right > window.innerWidth - 8 ? window.innerWidth - 8 - r.right : 0;
  if (dx) caja.style.marginLeft = `${Math.round(dx)}px`;
}
if (typeof window.addEventListener === 'function') {
  window.addEventListener('pointerdown', (e) => {
    for (const [caja, boton_] of VENTANAS) {
      if (!caja.hidden && !caja.contains(e.target) && !boton_.contains(e.target)) { caja.hidden = true; boton_.setAttribute('aria-expanded', 'false'); }
    }
  }, true);
}

/* ---------- carrusel compacto: ◀ H₂O · 6 de 8 ▶, con cuadrícula de miniaturas y teclas , y . ---------- */
export function carrusel(app, { items, valor = null, alCambiar, etiqueta = 'Opciones', vacio = 'Elija', unidad = 'opciones' }) {
  let actual = valor;
  const idx = () => items.findIndex(i => i.id === actual);
  const mini = h('span', { class: 'cr-mini', 'aria-hidden': 'true' }), nom = h('b', { class: 'cr-nom' }), cnt = h('small', { class: 'cr-cnt' });
  const ant = h('button', { class: 'cr-f', 'aria-label': 'Anterior', title: 'Anterior (tecla ,)', html: IC.izq, onclick: () => paso(-1) });
  const sig = h('button', { class: 'cr-f', 'aria-label': 'Siguiente', title: 'Siguiente (tecla .)', html: IC.der, onclick: () => paso(1) });
  const centro = h('button', { class: 'cr-c', title: 'Ver todas' }, mini, h('span', { class: 'cr-t' }, nom, cnt));
  const rejilla = h('div', { class: 'ventanita cr-rejilla', role: 'listbox', 'aria-label': etiqueta, hidden: true },
    ...items.map(it => h('button', { class: 'cr-op', role: 'option', 'data-id': it.id, onclick: () => { cerrarVentanitas(); elegir(it.id); } },
      h('span', { class: 'cr-op-m', html: it.mini || '' }), h('b', {}, it.t), it.sub ? h('small', {}, it.sub) : null)));
  rejilla.style.setProperty('--n', String(Math.min(4, items.length)));
  ventanita(centro, rejilla);
  const el = h('div', { class: 'carrusel', role: 'group', 'aria-label': etiqueta }, ant, centro, sig, rejilla);
  function pintar() {
    const i = idx(), it = items[i];
    mini.innerHTML = it ? (it.mini || '') : '';
    mini.hidden = !it || !it.mini;
    nom.textContent = it ? it.t : vacio;
    cnt.textContent = it ? `${i + 1} de ${items.length}` : `${items.length} ${unidad}`;
    rejilla.querySelectorAll('.cr-op').forEach(b => b.setAttribute('aria-selected', String(b.dataset.id === String(actual))));
  }
  function elegir(id, avisar = true) {
    if (id === actual) return;
    actual = id; pintar();
    if (avisar && alCambiar) alCambiar(id);
  }
  function paso(d) {
    const i = idx(), n = items.length;
    elegir(items[i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n].id);
  }
  el.poner = (id) => elegir(id, false);
  el.paso = paso;
  el.marcar = (id, hecho) => { const b = rejilla.querySelector(`[data-id="${id}"]`); if (b) b.classList.toggle('hecho', !!hecho); };
  app.carrusel = el;
  pintar();
  return el;
}

/* ---------- botón de acción con ícono y estado: gris → barra de avance → ✓ (⏸ mientras corre) ---------- */
const NOMBRE_ESTADO = { listo: 'sin empezar', corriendo: 'en marcha, toque para pausar', pausado: 'en pausa, toque para seguir', hecho: 'terminado, toque para repetir' };
export function botonAccion({ icono = IC.play, texto = '', alPresionar, titulo } = {}) {
  const rel = h('span', { class: 'ba-rel', 'aria-hidden': 'true' });
  const ico = h('span', { class: 'ba-ico', 'aria-hidden': 'true' });
  const txt = h('span', { class: 'ba-txt' });
  const b = h('button', { class: 'baccion', title: titulo || null, onclick: () => alPresionar && alPresionar() }, rel, ico, txt);
  let estado = 'listo', ic = icono, tx = texto, p = 0;
  const pintar = () => {
    b.dataset.estado = estado;
    ico.innerHTML = estado === 'corriendo' ? IC.pausa : estado === 'pausado' ? IC.play : estado === 'hecho' ? IC.check : ic;
    txt.textContent = tx;
    b.setAttribute('aria-label', `${tx}: ${NOMBRE_ESTADO[estado]}`);
  };
  b.estado = (e) => { if (e !== estado) { estado = e; pintar(); } };
  b.avance = (v) => { v = Math.max(0, Math.min(1, v)); if (Math.abs(v - p) > 0.002) { p = v; rel.style.transform = `scaleX(${v})`; } };
  b.rotular = (t, i) => { tx = t; if (i) ic = i; pintar(); };
  pintar();
  return b;
}

/* ---------- reproductor del tiempo: ▶/⏸ (botón de acción), ↺, pasos 1·2·3 y velocidad ----------
   La sección no acumula animaciones: dibuja el instante que le pide el reproductor (t, paso y avance k),
   así se puede pausar, repetir, saltar de paso y mostrar dos vistas sincronizadas. */
const VELOCIDADES = [0.5, 1, 2];
export function reproductor({ pasos = [], accion = {}, alCambiar } = {}) {
  let lista = pasos, t = 0, vel = 1, andando = false, previo = '';
  const total = () => lista.reduce((a, p) => a + (p.dur || 3), 0);
  const inicio = (i) => lista.slice(0, i).reduce((a, p) => a + (p.dur || 3), 0);
  const principal = botonAccion({ ...accion, alPresionar: () => (andando ? pausar() : reproducir()) });
  const reset = h('button', { class: 'rp-b', title: 'Volver al principio', 'aria-label': 'Volver al principio', html: IC.reiniciar, onclick: () => reiniciar() });
  const bvel = h('button', { class: 'rp-b rp-vel', title: 'Cambiar la velocidad', onclick: () => { vel = VELOCIDADES[(VELOCIDADES.indexOf(vel) + 1) % VELOCIDADES.length]; pintar(true); } });
  const zona = h('div', { class: 'rp-pasos', role: 'group', 'aria-label': 'Pasos' });
  const el = h('div', { class: 'reproductor' }, principal, reset, zona, bvel);
  function armarPasos() {
    zona.innerHTML = '';
    lista.forEach((p, i) => zona.append(h('button', { class: 'rp-paso', title: `Paso ${i + 1}: ${p.t || ''}`, 'aria-label': `Paso ${i + 1}`, onclick: () => ir(i) }, String(i + 1))));
  }
  function estado() {
    const T = total();
    let i = 0, acum = 0;
    while (i < lista.length - 1 && t >= acum + (lista[i].dur || 3)) { acum += lista[i].dur || 3; i++; }
    const d = lista[i] ? lista[i].dur || 3 : 1;
    return { t, total: T, paso: i, k: Math.min(1, Math.max(0, (t - acum) / d)), andando, fin: T > 0 && t >= T - 1e-4, nuevo: t <= 0 && !andando };
  }
  function pintar(forzar) {
    const e = estado();
    principal.estado(e.andando ? 'corriendo' : e.fin ? 'hecho' : e.nuevo ? 'listo' : 'pausado');
    principal.avance(e.total ? e.t / e.total : 0);
    const clave = `${e.paso}|${e.andando}|${e.fin}|${e.nuevo}|${vel}`;
    if (clave === previo && !forzar) return;
    previo = clave;
    bvel.textContent = `×${String(vel).replace('.', ',')}`;
    [...zona.children].forEach((b, i) => {
      const activo = !e.nuevo && i === e.paso && !e.fin;
      b.classList.toggle('ok', e.fin || (!e.nuevo && i < e.paso));
      if (activo) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    if (alCambiar) alCambiar(e);
  }
  function reproducir() { if (t >= total() - 1e-4) t = 0; andando = true; pintar(); }
  function pausar() { andando = false; pintar(); }
  function reiniciar() { t = 0; andando = false; pintar(true); }
  function ir(i) { t = inicio(i) + 0.001; andando = true; pintar(true); }
  el.estado = estado;
  el.reproducir = reproducir;
  el.pausar = pausar;
  el.reiniciar = reiniciar;
  el.ir = ir;
  el.fijar = (seg) => { t = Math.min(total(), Math.max(0, seg)); andando = false; pintar(true); }; // deja la escena en un instante
  el.actualizar = (dt) => {
    if (andando) { t = Math.min(total(), t + dt * vel); if (t >= total() - 1e-4) andando = false; }
    pintar();
    return estado();
  };
  el.configurar = (nuevos, ac) => { lista = nuevos; t = 0; andando = false; armarPasos(); if (ac) principal.rotular(ac.texto, ac.icono); pintar(true); };
  armarPasos(); pintar(true);
  return el;
}

/* ---------- menú “Capas”: qué se dibuja en el espacio ---------- */
export function menuCapas(app, capas, { texto: rotulo = 'Capas' } = {}) {
  const btn = h('button', { class: 'btn capas-b', title: 'Elegir qué se muestra' }, h('span', { class: 'capas-i', html: IC.capas }), rotulo, h('span', { class: 'capas-f', html: IC.arriba }));
  const caja = h('div', { class: 'ventanita capas-caja', role: 'group', 'aria-label': rotulo, hidden: true });
  const interr = {};
  capas.forEach(c => { interr[c.id] = interruptor(c.t, c.v, c.alCambiar); caja.append(interr[c.id]); });
  ventanita(btn, caja);
  const el = h('div', { class: 'capas' }, btn, caja);
  el.poner = (id, v) => interr[id] && interr[id].poner(v);
  return el;
}

/* ---------- franja de subtítulo: una o dos líneas, con “Ver más” ---------- */
export function franja() {
  const txt = h('div', { class: 'fr-txt' });
  const mas = h('button', { class: 'fr-mas', 'aria-expanded': 'false' }, 'Ver más');
  const det = h('div', { class: 'fr-det', hidden: true });
  const fila = h('div', { class: 'fr-fila' }, txt, mas);
  const extra = h('div', { class: 'fr-extra', hidden: true });
  const el = h('div', { class: 'franja', role: 'status', 'aria-live': 'polite' }, det, fila, extra);
  const abrir = (v) => { det.hidden = !v; mas.setAttribute('aria-expanded', String(v)); mas.textContent = v ? 'Ver menos' : 'Ver más'; };
  mas.addEventListener('click', () => abrir(det.hidden));
  let clave = '';
  el.poner = ({ html = '', detalle = '' } = {}) => {
    const k = html + '|' + detalle;
    extra.hidden = true; fila.hidden = false;
    if (k === clave) return;
    clave = k;
    txt.innerHTML = html; det.innerHTML = detalle; mas.hidden = !detalle; abrir(false);
  };
  // en lugar del subtítulo, un contenido propio (por ejemplo, la pregunta de cierre)
  el.contenido = (nodo) => { clave = ''; abrir(false); fila.hidden = true; extra.hidden = false; extra.innerHTML = ''; extra.append(nodo); };
  return el;
}

/* ---------- instrucción que se oculta sola; queda un botón “?” para volver a leerla ---------- */
export function instruccion(app, html, { segundos = 10 } = {}) {
  const zona = app.centro;
  const caja = h('div', { class: 'instruccion' }, h('p', { html }), h('button', { class: 'ins-x', title: 'Ocultar', 'aria-label': 'Ocultar la instrucción', html: IC.x }));
  const q = h('button', { class: 'ins-q', title: 'Instrucciones', 'aria-label': 'Ver las instrucciones', hidden: true }, '?');
  let t = null;
  const poner = (v, dur) => { caja.hidden = !v; q.hidden = v; clearTimeout(t); if (v && dur) t = setTimeout(() => poner(false), dur * 1000); };
  caja.querySelector('.ins-x').addEventListener('click', () => poner(false));
  q.addEventListener('click', () => poner(true));
  if (zona) zona.append(q, caja);
  poner(true, segundos);
  return { el: caja, boton: q, ocultar: () => poner(false), mostrar: () => poner(true) };
}

/* ---------- pestañas de abajo que se pueden plegar: queda “◀ Dalton · 3 de 7 ▶” ---------- */
export function pestanasPlegables(app, linea) {
  const hitos = () => [...linea.querySelectorAll('.hito')];
  const actual = () => hitos().findIndex(x => x.getAttribute('aria-selected') === 'true');
  const ir = (d) => { const l = hitos(), n = l.length; if (n) l[(actual() + d + n) % n].click(); };
  const ant = h('button', { class: 'linea-f', 'aria-label': 'Parte anterior', title: 'Parte anterior', html: IC.izq, onclick: () => ir(-1) });
  const sig = h('button', { class: 'linea-f', 'aria-label': 'Parte siguiente', title: 'Parte siguiente', html: IC.der, onclick: () => ir(1) });
  const cnt = h('span', { class: 'linea-cnt' });
  const plg = h('button', { class: 'linea-plg' });
  const env = h('div', { class: 'linea-env' });
  linea.before(env);
  env.append(ant, linea, cnt, sig, plg);
  const poner = (v, guardar) => {
    env.classList.toggle('plegada', v);
    plg.innerHTML = v ? IC.arriba : IC.abajo;
    plg.title = v ? 'Mostrar todas las partes' : 'Plegar las partes';
    plg.setAttribute('aria-label', plg.title);
    plg.setAttribute('aria-expanded', String(!v));
    cnt.textContent = `${actual() + 1} de ${hitos().length}`;
    if (guardar) { escribir('pestanas-plegadas', v); if (app.ajustar) app.ajustar(); }
    if (!v) requestAnimationFrame(() => { const sel = linea.querySelector('[aria-selected="true"]'); if (sel && linea.scrollWidth > linea.clientWidth) linea.scrollLeft = Math.max(0, sel.offsetLeft - (linea.clientWidth - sel.offsetWidth) / 2); });
  };
  plg.addEventListener('click', () => poner(!env.classList.contains('plegada'), true));
  // en el celular acostado vienen plegadas (si la persona no eligió otra cosa): dejan más alto para el dibujo 3D
  poner(!!leer('pestanas-plegadas', matchMedia('(max-height: 520px) and (orientation: landscape)').matches), false);
  return env;
}
