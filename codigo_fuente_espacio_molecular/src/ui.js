// Utilidades de interfaz: creación de nodos, avisos, formato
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

// Panel derecho plegable para la información extensa (configuración electrónica, estructura de Lewis…)
export function panelDerecho(app, titulo, { abierto = true, clase = '' } = {}) {
  quitarPanelDer(app);
  // en un celular el panel derecho taparía el modelo: parte plegado y se abre tocando su título
  try { if (window.matchMedia('(max-width: 760px), (max-height: 520px)').matches) abierto = false; } catch (_) {}
  const cuerpo = h('div', { class: 'pd-cuerpo' });
  const tit = h('h2', { class: 'pd-tit' }, titulo);
  const btn = h('button', { class: 'pd-plegar', 'aria-expanded': String(abierto), 'aria-label': 'Mostrar u ocultar el panel', html: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>' });
  const cab = h('div', { class: 'pd-cab', role: 'button', tabindex: '0' }, tit, btn);
  const el = h('aside', { class: 'panel-der ' + clase + (abierto ? '' : ' plegado') }, cab, cuerpo);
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
