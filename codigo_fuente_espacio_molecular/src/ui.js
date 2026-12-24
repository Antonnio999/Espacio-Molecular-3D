// Utilidades de interfaz: creación de nodos, avisos, formato y componentes de la v2.0
import { leer, escribir } from './almacen.js';
import { MAC, accionMac } from './plataforma.js';
import { estado as estadoDe, total as totalDe, irPaso } from './reproductor_calc.js';
import { crearCola } from './avisos_cola.js';
// celular acostado: poco alto. Ahí los recuadros parten plegados y se abre uno a la vez
export const ACOSTADO = typeof matchMedia === 'function' ? matchMedia('(max-height: 520px) and (orientation: landscape)') : { matches: false, addEventListener() {} };
// celular en cualquier posición: no caben dos recuadros abiertos
export const COMPACTO = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px), (max-height: 520px)') : { matches: false, addEventListener() {} };
const VERTICAL = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px) and (min-height: 521px)') : { matches: false };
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

// Mensajes de la app. Con el panel a la vista, van a la línea de estado que eligió la sección (o, si el panel está
// plegado, a la que queda bajo su título). Si el panel está oculto, en modo presentación, en un celular acostado con el
// panel plegado (ahí el título casi no ocupa lugar) o si la sección no eligió un lugar, salen en el cartel de arriba al centro: así ningún botón parece muerto ni el panel salta.
let destino = null;
let anuncios = null; // el cartel de arriba (crearAnuncios)
export function destinoAvisos(el) { destino = el || null; }
// ¿se está viendo el contenido del recuadro izquierdo?
export function panelALaVista() {
  const p = document.getElementById('panel');
  return !!p && !p.classList.contains('oculto') && !p.classList.contains('plegado') && !document.getElementById('app').classList.contains('presentar');
}
export function hayDestino() { return !!(destino && destino.isConnected); }
export function notaEstado(clase = '') { return h('p', { class: 'nota-estado ' + clase, hidden: true, role: 'status', 'aria-live': 'polite' }); }
export function aviso(texto, tipo = 'info', ms) {
  const panel = document.getElementById('panel');
  const sinPanel = !!panel && (panel.classList.contains('oculto') || document.getElementById('app').classList.contains('presentar'));
  const plegado = !!panel && panel.classList.contains('plegado');
  let el = destino && destino.isConnected ? destino : null;
  if (el && (sinPanel || plegado) && el.closest('#panel')) el = null;
  if (!el && plegado && !sinPanel && !ACOSTADO.matches) el = document.getElementById('estadoPanel');
  if (!el) { if (anuncios) anuncios.aviso(texto, tipo, ms); return; }
  if (el._txt === texto && !el.hidden) { el.classList.remove('vieja'); reavivar(el, ms); return; }
  el._txt = texto;
  el.hidden = false;
  el.dataset.tipo = tipo;
  el.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${texto}</span>`;
  reavivar(el, ms);
  // si el panel está desplazado, la línea de estado se trae a la vista sin saltos bruscos
  if (el.closest('#panelCuerpo')) try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (_) {}
}
function reavivar(el, ms) {
  el.classList.remove('nueva', 'vieja'); void el.offsetWidth; el.classList.add('nueva');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('vieja'), ms || 12000);
}
export function limpiarAvisos() {
  // también el reloj que las envejece: si no, al reusar la línea un aviso nuevo se atenuaba antes de tiempo
  for (const e of [document.getElementById('estadoPanel'), destino]) if (e) { clearTimeout(e._t); e.hidden = true; e._txt = ''; }
  destino = null;
  if (anuncios) anuncios.quitar();
}

// Botón angosto para correr un recuadro de la derecha hacia el borde, y la pestaña que lo trae de vuelta achicado
export function botonesOcultar(panel, achicar, app) {
  const flecha = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const poner = (si) => { achicar(); panel().classList.toggle('oculto', si); if (app.reencuadrar) app.reencuadrar(); if (app.ajustar) app.ajustar(); };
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
  const poner = (v) => {
    el.classList.toggle('plegado', !v); btn.setAttribute('aria-expanded', String(v));
    if (v && COMPACTO.matches && app.plegarPanel) app.plegarPanel(); // no caben los dos: quedarían botones de la barra debajo
    // cambia el ancho libre: también se recalcula la distancia, no solo el centro
    if (app.libreCfg && app.zonaCambio) app.zonaCambio(); else if (app.ajustar) app.ajustar();
  };
  cab.addEventListener('click', () => poner(el.classList.contains('plegado')));
  cab.addEventListener('keydown', (e) => { if (e.key === 'Enter') poner(el.classList.contains('plegado')); });
  el.plegarRecuadro = () => poner(false);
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

// cambia un texto solo si es distinto (lo que se actualiza en cada cuadro no debe rehacer el documento)
export function ponerTexto(el, t) { if (el && el.textContent !== t) el.textContent = t; }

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

// Un «−» o un «+» en su tope: se ve apagado y se anuncia como no disponible, pero no pierde el foco del teclado (como pasaría
// con disabled) y al tocarlo puede explicar por qué no se puede.
export function enTope(b, si) { if (b) b.setAttribute('aria-disabled', String(!!si)); }

// Controles de la simulación dentro de la pantalla (barra flotante sobre el espacio 3D, abajo al centro)
export function controlesPantalla(app, ...hijos) {
  let d = app.barra.querySelector(':scope > .dock');
  if (!d) { d = h('div', { class: 'dock', role: 'toolbar', 'aria-label': 'Controles de la simulación' }); app.barra.prepend(d); }
  d.append(...hijos.filter(Boolean));
  app.barra.hidden = false;
  return d;
}
// Celular acostado: los controles van en una fila que se desliza hacia el lado. Avisa con un borde difuminado (clases
// sigue-izq y sigue-der) por dónde hay más.
export function deslizable(barra) {
  let pedido = 0;
  const mirar = () => {
    pedido = 0;
    for (const e of barra.children) {
      if (!e.matches('.dock, .ecuacion')) continue;
      const falta = ACOSTADO.matches ? e.scrollWidth - e.clientWidth : 0;
      e.classList.toggle('sigue-izq', falta > 6 && e.scrollLeft > 4);
      e.classList.toggle('sigue-der', falta > 6 && e.scrollLeft < falta - 4);
    }
  };
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mirar); };
  barra.addEventListener('scroll', (e) => { if (e.target.matches && e.target.matches('.dock, .ecuacion')) { pedir(); cerrarVentanitas(); } }, true); // (deslizar dentro de una ventanita no la cierra)
  // con mouse en una ventana baja, la rueda también la desliza
  barra.addEventListener('wheel', (e) => { const d = e.target.closest && e.target.closest('.dock, .ecuacion'); if (d && ACOSTADO.matches && !e.target.closest('.ventanita')) d.scrollLeft += e.deltaY || e.deltaX; }, { passive: true });
  new ResizeObserver(pedir).observe(barra);
  new MutationObserver(pedir).observe(barra, { childList: true, subtree: true, characterData: true });
}
// Celular acostado con el recuadro plegado: lo que una sección contesta en su línea de estado o de resultado no se vería.
// Si la persona acaba de tocar algo (y no el reproductor, que va contando solo), esa respuesta sale también en el cartel.
export function respuestasALaVista(app) {
  const LINEA = '.nota-estado[role="status"], .resultado, .tb-aviso';
  const seccionDe = () => `${app.modoId}/${app.subId}`;
  let toque = 0, donde = '', x = 0, y = 0;
  const anota = (e) => {
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target.closest ? e.target : null;
    const cuenta = t && !t.closest('#panel, #vistaCtl, .baccion, .rp-paso, .rp-vel, input[type="range"]') && !(e.type === 'click' && e.detail && Math.hypot(e.clientX - x, e.clientY - y) > 8);
    toque = cuenta ? performance.now() : 0; donde = seccionDe();
  };
  document.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; }, true);
  document.addEventListener('click', anota, true);
  document.addEventListener('keydown', anota, true);
  new MutationObserver((cambios) => {
    if (!toque || !ACOSTADO.matches || panelALaVista() || donde !== seccionDe()) return;
    const hace = performance.now() - toque, lineas = new Set();
    for (const m of cambios) {
      const n = m.target.nodeType === 1 ? m.target : m.target.parentElement, l = n && n.closest(LINEA);
      if (l) lineas.add(l);
      for (const a of m.addedNodes) if (a.nodeType === 1 && a.matches('.resultado')) lineas.add(a); // las que se arman de nuevo
    }
    for (const l of lineas) {
      if (!l.isConnected || l.hidden || hace > (l.matches('.resultado') ? 5000 : 1200)) continue; // un resultado puede tardar lo que dura el ensayo
      const t = l.querySelector('.ne-txt, p') || l, html = t.innerHTML.trim();
      if (html) aviso(html, l.dataset.tipo || 'info');
    }
  }).observe(document.getElementById('panel'), { childList: true, subtree: true, characterData: true });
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
  // lo que debe quedar en la barra: controles, separadores ('|') y rótulos ('#…', de las secciones con data-rotulo)
  const meta = [];
  let previa = null;
  for (const [marca, ctrl] of lista) {
    if (marca.dataset.sec !== previa) {
      if (previa !== null) meta.push('|');
      const sec = marca.closest('.psec[data-rotulo]');
      if (sec) meta.push('#' + sec.querySelector('.ptit').textContent);
    }
    meta.push(ctrl); previa = marca.dataset.sec;
  }
  // el documento se toca solo si algo cambió: un botón que se saca y se vuelve a poner en cada cuadro no recibe el clic
  const ahora = [...d.children].filter(n => n.classList.contains('auto') || n.classList.contains('dk-auto'));
  const igual = ahora.length === meta.length && meta.every((m, i) => (typeof m !== 'string' ? ahora[i] === m
    : m === '|' ? ahora[i].classList.contains('dk-sep') : ahora[i].classList.contains('dk-t') && ahora[i].textContent === m.slice(1)));
  if (!igual) {
    d.querySelectorAll('.auto').forEach(s => s.remove());
    for (const m of meta) d.append(typeof m !== 'string' ? m : m === '|' ? h('span', { class: 'dk-sep auto', 'aria-hidden': 'true' }) : h('span', { class: 'dk-t auto' }, m.slice(1)));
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
export function ventanita(boton_, caja) {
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
  // celular acostado: la barra se desliza hacia el lado y cortaría lo que sale de ella; la ventanita se fija a la pantalla
  const fija = ACOSTADO.matches && !!caja.closest('.dock, .ecuacion'), boton_ = VENTANAS.get(caja);
  for (const k of ['position', 'left', 'right', 'bottom', 'transform', 'maxHeight', 'overflow']) caja.style[k] = '';
  if (fija && boton_) {
    const b = boton_.getBoundingClientRect(), z = b.width / boton_.offsetWidth || 1; // z: en Modo docente la barra va ampliada
    Object.assign(caja.style, { position: 'fixed', left: '0px', right: 'auto', transform: 'none', overflow: 'auto', bottom: `${(window.innerHeight - b.top + 6) / z}px`, maxHeight: `${(b.top - 14) / z}px` });
    const w = caja.getBoundingClientRect().width;
    caja.style.left = `${Math.max(8, Math.min(window.innerWidth - 8 - w, b.left + b.width / 2 - w / 2)) / z}px`;
    return;
  }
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

/* ---------- teclado y ventanas de la clase (cuaderno, ticket, glosario) ---------- */
// la persona pidió menos movimiento en su sistema: sin giros solos ni latidos en el 3D
export const menosMovimiento = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// ¿la tecla se está escribiendo en una casilla? Entonces no es un atajo de la app ni de la sección.
// Copia texto al portapapeles. navigator.clipboard falla sin permiso o sin un gesto reciente de la persona (WKWebView en
// macOS): entonces se usa un textarea escondido con document.execCommand('copy'). Devuelve true si se copió.
export async function copiarTexto(texto) {
  const t = String(texto == null ? '' : texto);
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(t); return true; } } catch (_) { /* sigue con el respaldo */ }
  const previo = document.activeElement;
  const caja = document.createElement('textarea');
  caja.value = t; caja.setAttribute('readonly', ''); caja.setAttribute('aria-hidden', 'true');
  caja.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none';
  document.body.append(caja);
  let ok = false;
  try { caja.select(); caja.setSelectionRange(0, t.length); ok = document.execCommand('copy'); } catch (_) { ok = false; }
  caja.remove();
  if (previo && previo.focus) { try { previo.focus({ preventScroll: true }); } catch (_) { /* nada */ } }
  return ok;
}
export function escribiendo(e) {
  const t = e && e.target;
  if (!t || !t.tagName) return false;
  return t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || !!t.isContentEditable;
}
let dialogo = null; // la ventana abierta: { el, origen }
export const hayDialogo = () => !!dialogo;
const ENFOCABLES = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
// lo que queda detrás de una ventana no se puede tocar, enfocar ni leer (inert); los avisos siguen hablando
let inertes = [];
function aislar(el) {
  soltarFondo();
  for (let n = el; n && n.parentElement && n !== document.body; n = n.parentElement) {
    for (const x of n.parentElement.children) {
      if (x === n || x.inert || x.matches('script, style, [aria-live], [role="status"]')) continue;
      x.inert = true; inertes.push(x);
    }
  }
}
function soltarFondo() { for (const x of inertes) x.inert = false; inertes = []; }
export function cerrarDialogo() {
  if (!dialogo) return false;
  const { el, origen, alCerrar } = dialogo;
  dialogo = null;
  el.hidden = true;
  soltarFondo();
  if (alCerrar) alCerrar();
  if (origen && origen.isConnected && origen.getClientRects().length) origen.focus({ preventScroll: true });
  return true;
}
// Ventana que tapa la pantalla: Esc la cierra, Tab no sale de ella y al cerrar el foco vuelve a donde estaba.
export function abrirDialogo(el, { origen = document.activeElement, alCerrar, foco, tecla } = {}) {
  // de una ventana a otra (Cómo se usa → Guía) se conserva el lugar al que hay que volver
  const previo = dialogo ? dialogo.origen : null;
  if (dialogo && dialogo.el !== el) cerrarDialogo();
  dialogo = { el, origen: previo || origen, alCerrar, tecla };
  el.hidden = false;
  aislar(el);
  el.querySelectorAll('.dlg-cuerpo, .ayuda-caja').forEach((c) => { c.scrollTop = 0; });
  const primero = foco || el.querySelector('[data-foco]') || el.querySelector(ENFOCABLES);
  if (primero) primero.focus({ preventScroll: true });
}
export function crearDialogo(id, titulo, clase = '') {
  const cuerpo = h('div', { class: 'dlg-cuerpo' });
  const pie = h('div', { class: 'acciones dlg-pie' });
  const x = h('button', { class: 'dlg-x', title: 'Cerrar (Esc)', 'aria-label': 'Cerrar', html: IC.x, onclick: () => cerrarDialogo() });
  const caja = h('div', { class: `ayuda-caja dlg-caja ${clase}` }, h('div', { class: 'dlg-cab' }, h('h2', {}, titulo), x), cuerpo, pie);
  const el = h('div', { id, class: 'dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo, hidden: true }, caja);
  el.addEventListener('pointerdown', (e) => { if (e.target === el) cerrarDialogo(); });
  document.getElementById('app').append(el);
  return { el, caja, cuerpo, pie };
}
/* ---------- barras de pestañas: ←/→ (o ↑/↓), Inicio y Fin; con Tab se entra a una sola pestaña ---------- */
export function pestanasTeclado(lista, controla) {
  const repartir = () => {
    const l = [...lista.querySelectorAll('[role="tab"]')];
    const sel = l.find((t) => t.getAttribute('aria-selected') === 'true') || l[0];
    for (const t of l) {
      t.tabIndex = t === sel ? 0 : -1;
      if (controla && !t.hasAttribute('aria-controls')) t.setAttribute('aria-controls', controla);
    }
  };
  repartir();
  if (typeof MutationObserver === 'function') new MutationObserver(repartir).observe(lista, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected'] });
  return lista;
}
function teclaPestana(e) {
  const t = e.target;
  if (e.ctrlKey || e.metaKey || e.altKey || !t || !t.getAttribute || t.getAttribute('role') !== 'tab') return;
  const lista = t.closest('[role="tablist"]');
  if (!lista) return;
  const l = [...lista.querySelectorAll('[role="tab"]')];
  const i = l.indexOf(t), n = l.length;
  const a = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
  if (a === undefined) return;
  e.preventDefault(); e.stopImmediatePropagation(); // las flechas no mueven además la vista 3D
  const nueva = l[(a + n) % n];
  if (nueva === t) return;
  const nombre = lista.getAttribute('aria-label');
  nueva.focus(); nueva.click();
  // si al cambiar de pestaña se redibuja toda la barra, el foco sigue en la elegida
  setTimeout(() => {
    if (nueva.isConnected) { if (document.activeElement !== nueva) nueva.focus({ preventScroll: true }); return; }
    const otra = [...document.querySelectorAll('[role="tablist"]')].find((x) => x.getAttribute('aria-label') === nombre);
    const sel = otra && otra.querySelector('[role="tab"][aria-selected="true"]');
    if (sel) sel.focus({ preventScroll: true });
  }, 30);
}

// estos oyentes se registran antes que los de las secciones: con una ventana abierta, las teclas no llegan a la escena
if (typeof window.addEventListener === 'function') {
  window.addEventListener('keydown', teclaPestana, true);
  window.addEventListener('keydown', (e) => {
    if (!dialogo) return;
    // en Ajustes, mientras se elige la tecla de una acción, la tecla es para esa casilla
    if (dialogo.el.querySelector('.esperando')) return;
    e.stopImmediatePropagation();
    // la ayuda se cierra con la misma tecla que la abre: F1 y, en Mac, también ⌘?
    if (e.key === 'Escape' || (dialogo.tecla && e.key === dialogo.tecla) || (dialogo.tecla === 'F1' && MAC && accionMac(e) === 'ayuda')) { e.preventDefault(); cerrarDialogo(); return; }
    if (e.key === 'Tab') {
      const l = [...dialogo.el.querySelectorAll(ENFOCABLES)].filter((b) => b.getClientRects().length);
      if (!l.length) return;
      const i = l.indexOf(document.activeElement);
      if (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === l.length - 1)) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
      return;
    }
    if (['F1', 'F2', 'F3', 'F4', 'F8'].includes(e.key)) e.preventDefault();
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
  const total = () => totalDe(lista);
  const principal = botonAccion({ ...accion, alPresionar: () => (andando ? pausar() : reproducir()) });
  const reset = h('button', { class: 'rp-b', title: 'Volver al principio', 'aria-label': 'Volver al principio', html: IC.reiniciar, onclick: () => reiniciar() });
  const bvel = h('button', { class: 'rp-b rp-vel', title: 'Cambiar la velocidad', onclick: () => { vel = VELOCIDADES[(VELOCIDADES.indexOf(vel) + 1) % VELOCIDADES.length]; pintar(true); } });
  const zona = h('div', { class: 'rp-pasos', role: 'group', 'aria-label': 'Pasos' });
  const el = h('div', { class: 'reproductor' }, principal, reset, zona, bvel);
  function armarPasos() {
    zona.innerHTML = '';
    lista.forEach((p, i) => zona.append(h('button', { class: 'rp-paso', title: `Paso ${i + 1}: ${p.t || ''}`, 'aria-label': `Paso ${i + 1}`, onclick: () => ir(i) }, String(i + 1))));
  }
  const estado = () => estadoDe(lista, t, andando); // la regla del reproductor vive en reproductor_calc.js (se prueba en Node)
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
  // Elegir un paso lo deja en pausa al inicio del paso (Fase 10A); con { seguir: true } sigue reproduciendo, como antes
  function ir(i, { seguir = false } = {}) { const r = irPaso(lista, i, { seguir }); t = r.t; andando = r.andando; pintar(true); }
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
  const btn = h('button', { class: 'btn capas-b', title: 'Elegir qué se muestra', 'aria-label': rotulo }, h('span', { class: 'capas-i', html: IC.capas }), h('span', { class: 'capas-t' }, rotulo), h('span', { class: 'capas-f', html: IC.arriba }));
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

/* ---------- un solo cartel arriba al centro: guía o aviso · y el botón «Preguntas» ----------
   guía      una indicación corta: se va sola a los 10 s
   aviso     explica por qué pasó (o no pasó) algo: 5 s; sale aunque las ayudas estén desactivadas. Si llegan varios
             seguidos esperan su turno (avisos_cola.js)
   Los dos tienen ×, el tiempo espera mientras se está leyendo y el botón del globo de diálogo (#btnGuia)
   esconde o trae de vuelta el último.
   Las preguntas de cierre (Fase 10A) ya no salen solas arriba ni mueven la cámara: viven en un botón «Preguntas» (a la
   derecha, bajo los controles de vista) con la cuenta de las que faltan. Cerrado por defecto; la caja se abre y se cierra
   cuando la persona quiere, con ‹ › y números para saltar de una a otra. No reserva lugar (no usa data-reserva). */
const DURA = { guia: 10000, aviso: 5000 };
const TIC = 200;
export function crearAnuncios(app) {
  const fr = franja();
  fr.id = 'anuncio'; fr.hidden = true;
  const x = h('button', { class: 'an-x', title: 'Cerrar', 'aria-label': 'Cerrar el cartel', html: IC.x });
  fr.append(x);
  const cola = { guia: null }, avisos = crearCola();
  let visible = null, ultimo = null, reloj = 0;
  let ayudas = leer('ayudas', true) !== false;
  const sirve = (c) => !!c && !c.cerrado && (c.tipo === 'aviso' || ayudas || !!c.pedido);

  // celular acostado con el recuadro izquierdo abierto: el cartel va dentro de él, bajo el título, y no le quita alto al 3D
  const recuadro = document.getElementById('panel');
  function colocar() {
    if (!visible) return;
    const dentro = ACOSTADO.matches && recuadro && !recuadro.classList.contains('plegado') && !recuadro.classList.contains('oculto') && !app.raiz.classList.contains('presentar');
    if (dentro) { if (fr.parentNode !== recuadro) recuadro.querySelector('.panel-cab').after(fr); }
    else if (fr.parentNode !== app.centro) app.centro.append(fr); // las secciones vacían esa zona al cambiar
  }
  const mudar = () => { const antes = fr.parentNode; colocar(); if (fr.parentNode !== antes && app.zonaCambio) app.zonaCambio(); };
  if (recuadro) { const ojo = new MutationObserver(mudar); ojo.observe(recuadro, { attributes: true, attributeFilter: ['class'] }); ojo.observe(app.raiz, { attributes: true, attributeFilter: ['class'] }); }
  ACOSTADO.addEventListener('change', mudar);

  function pintar() {
    visible = [avisos.actual(), cola.guia].find(sirve) || null; // en orden de prioridad
    if (visible) {
      colocar();
      fr.dataset.tipo = visible.tipo;
      fr.dataset.nivel = visible.nivel || '';
      fr.poner(visible);
    }
    fr.hidden = !visible;
    const b = document.getElementById('btnGuia');
    if (b) b.classList.toggle('guardado', !!cola.guia && visible !== cola.guia);
    if (visible && visible.queda != null && !reloj) reloj = setInterval(tic, TIC);
  }
  function cerrar(c) {
    if (c === avisos.actual()) avisos.cerrar(); else { c.cerrado = true; c.pedido = false; }
    pintar();
  }
  function tic() {
    if (!visible || visible.queda == null) { clearInterval(reloj); reloj = 0; return; }
    if (fr.matches(':hover') || fr.contains(document.activeElement)) return; // el tiempo espera al que está leyendo
    if (visible === avisos.actual()) { if (avisos.pasar(TIC)) { pintar(); destello(); } return; }
    visible.queda -= TIC;
    if (visible.queda <= 0) cerrar(visible);
  }
  const destello = () => { if (!visible || visible.tipo !== 'aviso') return; fr.classList.remove('nueva'); void fr.offsetWidth; fr.classList.add('nueva'); };
  x.addEventListener('click', () => { x.blur(); if (visible) cerrar(visible); });
  fr.addEventListener('keydown', (e) => { if (e.key === 'Escape' && visible) { e.preventDefault(); e.stopPropagation(); cerrar(visible); } });

  /* ----- botón «Preguntas» y su caja ----- */
  const P = []; // [{ id, nodo, hecha }] en el orden en que la escena las fue pidiendo
  let sel = null, abierta = false, habilitada = false; // habilitada: la sección tiene preguntas (cierre) aunque todavía no haya pedido ninguna
  const nPend = () => P.filter((p) => !p.hecha).length;
  const insignia = h('span', { class: 'preguntas-n', 'aria-hidden': 'true' });
  const btn = h('button', { class: 'preguntas-btn', id: 'preguntasBtn', 'aria-expanded': 'false', 'aria-controls': 'preguntasCaja', hidden: true },
    h('span', { class: 'preguntas-ico', 'aria-hidden': 'true' }, '?'), h('span', { class: 'preguntas-txt' }, 'Preguntas'), insignia);
  const tit = h('h3', { class: 'pq-tit', id: 'preguntasTit', 'aria-live': 'polite' });
  const ant = h('button', { class: 'pq-nav', title: 'Pregunta anterior', 'aria-label': 'Pregunta anterior', html: IC.izq, onclick: () => moverSel(-1) });
  const sig = h('button', { class: 'pq-nav', title: 'Pregunta siguiente', 'aria-label': 'Pregunta siguiente', html: IC.der, onclick: () => moverSel(1) });
  const cierra = h('button', { class: 'an-x pq-x', title: 'Cerrar las preguntas', 'aria-label': 'Cerrar las preguntas', html: IC.x, onclick: () => abrirCaja(false) });
  const nums = h('div', { class: 'pq-nums', role: 'group', 'aria-label': 'Ir a una pregunta' });
  const cuerpo = h('div', { class: 'pq-cuerpo' });
  const caja = h('section', { class: 'preguntas-caja', id: 'preguntasCaja', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'preguntasTit', hidden: true },
    h('div', { class: 'pq-cab' }, ant, tit, sig, cierra), nums, cuerpo);
  app.raiz.append(btn, caja);
  const idx = () => P.findIndex((p) => p.id === sel);

  function pintarCaja() {
    const i = idx();
    if (i < 0) {
      tit.textContent = 'Preguntas'; ant.disabled = sig.disabled = true; nums.replaceChildren();
      cuerpo.replaceChildren(h('p', { class: 'pq-vacia' }, 'Las preguntas aparecen aquí cuando termina la animación o llega al final.'));
      return;
    }
    const n = P.length, p = P[i];
    tit.textContent = `Pregunta ${i + 1} de ${n}`;
    ant.disabled = i === 0; sig.disabled = i === n - 1;
    nums.replaceChildren(...P.map((q, j) => h('button', {
      class: 'pq-num' + (q.hecha ? ' hecha' : ''), 'aria-current': j === i ? 'true' : null,
      'aria-label': `Pregunta ${j + 1}${q.hecha ? ', respondida' : ''}`, onclick: () => { sel = q.id; pintarCaja(); },
    }, String(j + 1), q.hecha ? h('span', { class: 'pq-ok', 'aria-hidden': 'true' }, '✓') : null)));
    // cada respuesta rehace el nodo de la pregunta: el foco vuelve al mismo botón para poder seguir con el teclado
    const aqui = cuerpo.contains(document.activeElement) ? [...cuerpo.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    cuerpo.replaceChildren(p.nodo);
    if (aqui >= 0) { const b = cuerpo.querySelectorAll('button')[aqui]; if (b) b.focus({ preventScroll: true }); }
  }
  function pintarBoton() {
    const hay = P.length > 0 || habilitada, pend = nPend();
    btn.hidden = !hay;
    insignia.hidden = !P.length;
    insignia.textContent = pend ? String(pend) : '✓';
    insignia.classList.toggle('lista', P.length > 0 && !pend);
    btn.setAttribute('aria-label', P.length ? (pend ? `Preguntas: ${pend} sin responder` : 'Preguntas: todas respondidas') : 'Preguntas');
    if (!hay && abierta) abrirCaja(false);
    posicionar();
  }
  function abrirCaja(v, id) {
    if (id !== undefined) sel = id;
    const estaba = abierta;
    abierta = !!v && (P.length > 0 || habilitada);
    // al abrir, la que falta: si la que quedó a la vista ya está contestada y hay otras pendientes, se va a la primera pendiente
    if (abierta && !estaba && id === undefined && P.length && (idx() < 0 || (P[idx()].hecha && P.some((p) => !p.hecha)))) sel = (P.find((p) => !p.hecha) || P[0]).id;
    caja.hidden = !abierta;
    btn.setAttribute('aria-expanded', String(abierta));
    if (abierta) { pintarCaja(); posicionar(); }
    app.despertar && app.despertar();
  }
  function moverSel(d) { const i = idx(); const j = Math.max(0, Math.min(P.length - 1, i + d)); if (j !== i) { sel = P[j].id; pintarCaja(); } }
  // Dónde va el botón (Fase 10A), según lo que haya libre:
  //  · pantalla ancha (más de 1250 px): bajo los controles de vista, a su borde derecho; los recuadros de la derecha bajan
  //    lo que mide el botón (--preg-desp) para no quedar debajo;
  //  · pantalla media, baja o angosta: en la fila de arriba, entre el título y los controles de vista, si cabe (entero o solo el «?»
  //    y la cuenta); entonces nada baja;
  //  · si no cabe (celular vertical): bajo los controles de vista, y también baja el cartel de arriba (--preg-desp-c).
  // La caja, en pantallas bajas o angostas, es una hoja sobre la barra.
  const compacto = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px), (max-height: 520px)') : null;
  const medio = typeof matchMedia === 'function' ? matchMedia('(max-width: 1250px)') : null;
  // La zona de arriba al centro (selectores y cartel) no se mete bajo los recuadros de los lados. En pantalla grande basta
  // la hoja de estilos; en el celular acostado y en Modo docente (todo crece) se mide lo que haya y se corre lo justo.
  function acomodarCentro() {
    const c = app.centro, R = app.raiz, E = c.style;
    E.left = E.right = '';
    c.classList.remove('angosto');
    if (R.classList.contains('presentar') || R.classList.contains('en-portada') || !c.offsetWidth) return;
    if (!ACOSTADO.matches && !(R.classList.contains('docente') && window.innerWidth > 760)) return;
    const A = R.getBoundingClientRect(), z = c.getBoundingClientRect();
    const y0 = z.top, y1 = z.top + Math.max(z.height, ACOSTADO.matches ? 60 : 0);
    let izq = z.left - A.left, der = A.right - z.right;
    const choca = (e) => { if (!e || e.hidden || !e.offsetWidth || getComputedStyle(e).visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return r.bottom > y0 - 2 && r.top < y1 ? r : null; };
    for (const e of [document.getElementById('btnMenu'), recuadro]) { const r = choca(e); if (r) izq = Math.max(izq, r.right - A.left + 8); }
    for (const e of [app.panelDer, ...['graficoVivo', 'ficha', 'desLista'].map((i) => document.getElementById(i)), R.querySelector('.ficha-enlace')]) { const r = choca(e); if (r && r.left > A.left + A.width / 3) der = Math.max(der, A.right - r.left + 8); }
    if (A.width - izq - der < 150) return; // no queda sitio útil: manda la hoja de estilos
    c.classList.toggle('angosto', ACOSTADO.matches && A.width - izq - der < 240); // columna muy angosta: letra más chica
    if (izq > z.left - A.left) E.left = `${Math.round(izq)}px`;
    if (der > A.right - z.right) E.right = `${Math.round(der)}px`;
  }
  function posicionar() {
    // pantalla ancha: se mide sin el corrimiento de la vez anterior; si no, el cartel quedaba a veces debajo del botón ☰
    if (!(medio && medio.matches) && !(compacto && compacto.matches)) app.raiz.style.setProperty('--preg-desp-c', '0px');
    acomodarCentro();
    const vc = document.getElementById('vistaCtl'), A = app.raiz.getBoundingClientRect(), R = app.raiz.style;
    let fila = false, bajaCentro = false;
    btn.classList.remove('corto');
    const bh = btn.offsetHeight || 34, bw = btn.offsetWidth || 112;
    if (vc && vc.offsetWidth) {
      const r = vc.getBoundingClientRect();
      const enMedio = !!(medio && medio.matches) || !!(compacto && compacto.matches);
      if (enMedio) {
        const m = document.getElementById('btnMenu'), li = m && m.offsetWidth ? m.getBoundingClientRect().right : 0;
        const hueco = r.left - li - 16;
        if (r.height <= bh + 24) {
          if (hueco >= bw) fila = true;
          else if (hueco >= 76) { btn.classList.add('corto'); fila = true; }
        }
        bajaCentro = !fila;
      }
      if (fila) { R.setProperty('--preg-y', `${Math.round(r.top - A.top + (r.height - bh) / 2)}px`); R.setProperty('--preg-x', `${Math.round(A.right - r.left + 8)}px`); }
      else { R.setProperty('--preg-y', `${Math.round(r.bottom - A.top + 6)}px`); R.removeProperty('--preg-x'); }
    }
    // pantalla ancha: si el cartel de arriba (que en Modo docente es más ancho y baja bajo los controles) llega hasta el botón, baja un poco
    if (!fila && !bajaCentro && !btn.hidden) {
      const ac = document.getElementById('arribaCentro');
      R.setProperty('--preg-desp-c', '0px'); // se mide sin desplazamiento
      if (ac && ac.offsetWidth) {
        const br = btn.getBoundingClientRect();
        for (const e of ac.children) {
          if (e.hidden || !e.offsetWidth) continue;
          const q = e.getBoundingClientRect();
          if (q.right > br.left - 6 && q.left < br.right + 6 && q.bottom > br.top - 4 && q.top < br.bottom + 4) { bajaCentro = true; break; }
        }
      }
    }
    const aqui = !btn.hidden && !fila;
    // en Modo docente los recuadros de la derecha crecen con zoom (--zd): el corrimiento se divide para que baje lo justo
    const zd = app.raiz.classList.contains('docente') ? (parseFloat(getComputedStyle(app.raiz).getPropertyValue('--zd')) || 1) : 1;
    // pantalla ancha: los recuadros de la derecha parten a 70 px; bajan solo lo que falta para quedar 6 px bajo el botón
    let desp = bh + 8;
    const ancha = !(medio && medio.matches) && !(compacto && compacto.matches);
    if (aqui && ancha && vc && vc.offsetWidth) desp = Math.max(0, vc.getBoundingClientRect().bottom - A.top + 6 + bh + 6 - 70 * zd);
    R.setProperty('--preg-desp', aqui ? `${(desp / zd).toFixed(1)}px` : '0px');
    R.setProperty('--preg-desp-c', aqui && bajaCentro ? `${bh + 8}px` : '0px');
    const b = app.barra && app.barra.getBoundingClientRect();
    // celular vertical: el recuadro nunca llega a la barra de abajo, haya o no botón «Preguntas». Se mide su borde de arriba,
    // que ya incluye el botón ☰, los selectores, el cartel y el corrimiento por el botón
    const rec = document.getElementById('panel');
    if (VERTICAL.matches && b && b.height && rec && rec.offsetHeight) {
      R.setProperty('--preg-panel-max', `${Math.max(100, Math.floor((b.top - 8 - rec.getBoundingClientRect().top) / zd))}px`);
    } else R.removeProperty('--preg-panel-max');
    // la hoja de abajo no pisa el panel de la izquierda ni los recuadros de la derecha: ocupa el ancho de la zona libre
    if (abierta && compacto && compacto.matches && app.areaLibre) {
      const ar = app.areaLibre();
      R.setProperty('--preg-izq', `${Math.max(8, Math.round(ar.x0))}px`);
      R.setProperty('--preg-der', `${Math.max(8, Math.round(A.width - ar.x1))}px`);
      // y no llega hasta el botón ni los controles de arriba: lo que sobra se desplaza dentro de la hoja
      const bb = btn.getBoundingClientRect(), vv = vc ? vc.getBoundingClientRect() : bb;
      const tope = Math.max(bb.bottom, vv.bottom) - A.top + 6, piso = b && b.height ? b.top - A.top - 8 : A.height - 12;
      R.setProperty('--preg-max', `${Math.max(110, Math.round(piso - tope))}px`);
    } else { R.removeProperty('--preg-izq'); R.removeProperty('--preg-der'); R.removeProperty('--preg-max'); }
    R.setProperty('--preg-bajo', `${b && b.height ? Math.round(A.bottom - b.top + 8) : 12}px`);
    if (app.alAcomodar) app.alAcomodar(); // el gráfico en vivo baja con el botón «Preguntas»: vuelve a medir su alto
  }
  btn.addEventListener('click', () => abrirCaja(!abierta));
  caja.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); abrirCaja(false); btn.focus({ preventScroll: true }); } });
  { const ojo = new ResizeObserver(() => { posicionar(); pintarBoton(); }); const vc = document.getElementById('vistaCtl'); if (vc) ojo.observe(vc); if (app.barra) ojo.observe(app.barra); if (app.centro) ojo.observe(app.centro); ojo.observe(fr); ojo.observe(app.raiz); }

  anuncios = {
    guia(html, detalle = '') {
      const g = cola.guia; // la misma indicación no parte de nuevo
      if (!g || g.html !== html || g.detalle !== detalle) cola.guia = { tipo: 'guia', html, detalle, queda: DURA.guia };
      pintar();
    },
    // La escena pide una pregunta (casi siempre al terminar una animación): se agrega a la lista y el botón da un pulso.
    // Nunca se abre sola, salvo que la persona haya tocado algo como «Ver preguntas» (abrir: true).
    pregunta(nodo, { id, hecha = false, abrir = false } = {}) {
      let p = P.find((q) => q.id === id);
      const nueva = !p;
      if (!p) { p = { id }; P.push(p); }
      p.nodo = nodo; p.hecha = hecha;
      if (sel === null || idx() < 0) sel = id;
      else if (nueva && !hecha && P[idx()] && P[idx()].hecha) sel = id; // la que se estaba viendo ya está contestada: pasa a la nueva
      pintarBoton();
      if (abrir) abrirCaja(true, id);
      else if (abierta) pintarCaja(); // la lista creció o cambió una marca ✓: la fila de números se rehace
      if (nueva && !abierta && !menosMovimiento()) { btn.classList.remove('pulso'); void btn.offsetWidth; btn.classList.add('pulso'); }
      app.despertar && app.despertar();
    },
    aviso(html, nivel = 'info', ms) {
      ultimo = { html, nivel };
      if (!avisos.poner({ tipo: 'aviso', nivel, html, detalle: '', dura: ms || DURA.aviso })) return; // espera su turno
      pintar(); destello(); // si el aviso se repite, también se nota
    },
    hayPregunta: () => P.some((p) => !p.hecha), // alguna sin responder
    // una (por su id) o todas; sin ninguna, el botón desaparece
    quitarPregunta(id) {
      if (id === undefined) P.length = 0; else { const i = P.findIndex((q) => q.id === id); if (i >= 0) P.splice(i, 1); }
      if (idx() < 0) sel = P.length ? P[0].id : null;
      pintarBoton();
      if (abierta) pintarCaja();
    },
    // cierre() avisa que la sección tiene preguntas: el botón se ve desde el principio (así nada salta cuando llega la primera)
    habilitarPreguntas() { habilitada = true; pintarBoton(); },
    // al cambiar de pestaña dentro de un módulo: sin lista ni botón hasta que la nueva parte pida los suyos
    reiniciarPreguntas() { habilitada = false; anuncios.quitarPregunta(); },
    abrirPreguntas: (v = true) => abrirCaja(v),
    // Escape: cierra la caja si estaba abierta (devuelve true si lo hizo)
    cerrarPreguntas() { if (!abierta) return false; abrirCaja(false); return true; },
    estadoPreguntas: () => ({ total: P.length, pendientes: nPend(), abierta, sel, hechas: P.filter((p) => p.hecha).map((p) => p.id) }),
    // rectángulo de la caja abierta, en píxeles del lienzo 3D (los letreros se corren para no quedar debajo); null si está cerrada
    rectPreguntas() {
      if (!abierta) return null;
      const r = caja.getBoundingClientRect(), L = app.renderer.domElement.getBoundingClientRect();
      return r.width ? { x: r.left - L.left, y: r.top - L.top, w: r.width, h: r.height } : null;
    },
    acomodar: posicionar,
    cartel: fr,
    // rectángulo del cartel de arriba, en píxeles del lienzo 3D; null si no se ve o si va dentro del recuadro izquierdo.
    // { guia: true }: solo si hay una guía vigente (un aviso que la tapa un momento no cambia la respuesta)
    rectCartel({ guia = false } = {}) {
      if (!visible || fr.parentNode !== app.centro || (guia && !sirve(cola.guia))) return null;
      const r = fr.getBoundingClientRect(), L = app.renderer.domElement.getBoundingClientRect();
      return r.width ? { x: r.left - L.left, y: r.top - L.top, w: r.width, h: r.height } : null;
    },
    quitarAviso() { avisos.vaciar(); pintar(); }, // cuando lo que decía ya no es lo que se ve
    quitarGuia() { cola.guia = null; pintar(); }, // al volver al principio de una animación contada por pasos
    ocultar(html) { if (cola.guia && cola.guia.html === html) cerrar(cola.guia); },
    quitar() { avisos.vaciar(); cola.guia = null; ultimo = null; habilitada = false; anuncios.quitarPregunta(); pintar(); },
    alternar() {
      if (visible) { cerrar(visible); return; }
      const g = cola.guia;
      if (g) Object.assign(g, { cerrado: false, pedido: true, queda: null }); // pedido a mano: se queda
      else avisos.poner({ tipo: 'aviso', detalle: '', dura: DURA.aviso, nivel: 'info', html: 'En esta sección no hay carteles de ayuda.', ...ultimo });
      pintar();
    },
    activas(v) {
      if (v === undefined) return ayudas;
      ayudas = !!v;
      escribir('ayudas', ayudas);
      if (!ayudas && cola.guia) cola.guia.pedido = false;
      pintar();
      return ayudas;
    },
  };
  return anuncios;
}

/* ---------- indicación de una sección: va al cartel de arriba ---------- */
export function instruccion(app, html) {
  app.anuncio.guia(html);
  return { ocultar: () => app.anuncio.ocultar(html), mostrar: () => app.anuncio.guia(html) };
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
  // en Modelos y Experimentos las pestañas son muchas: en pantallas de menos de 1500 px va solo el título
  const env = h('div', { class: 'linea-env' + (['modelos', 'experimentos', 'cotidianas', 'estequiometria', 'nomenclatura'].includes(app.modoId) ? ' compacta' : '') });
  // lo que no cabe se anuncia con un degradado y una flecha en el borde por donde sigue
  const mas = (lado, d, texto) => h('button', { class: `linea-mas ${lado}`, hidden: true, title: texto, 'aria-label': texto, html: d > 0 ? IC.der : IC.izq,
    onclick: () => linea.scrollBy({ left: d * linea.clientWidth * 0.7, behavior: 'smooth' }) });
  const antes = mas('izq', -1, 'Ver las partes anteriores'), despues = mas('der', 1, 'Ver las partes siguientes');
  linea.before(env);
  env.append(ant, h('div', { class: 'linea-caja' }, linea, antes, despues), cnt, sig, plg);
  const loQueSobra = () => {
    const plegada = env.classList.contains('plegada');
    antes.hidden = plegada || linea.scrollLeft < 4;
    despues.hidden = plegada || linea.scrollLeft + linea.clientWidth > linea.scrollWidth - 4;
  };
  linea.addEventListener('scroll', loQueSobra, { passive: true });
  const ojo = new ResizeObserver(loQueSobra);
  ojo.observe(linea);
  hitos().forEach(x => ojo.observe(x));
  const poner = (v, guardar) => {
    env.classList.toggle('plegada', v);
    plg.innerHTML = v ? IC.arriba : IC.abajo;
    plg.title = v ? 'Mostrar todas las partes' : 'Plegar las partes';
    plg.setAttribute('aria-label', plg.title);
    plg.setAttribute('aria-expanded', String(!v));
    cnt.textContent = `${actual() + 1} de ${hitos().length}`;
    if (guardar) { escribir('pestanas-plegadas', v); if (app.ajustar) app.ajustar(); }
    loQueSobra();
    if (!v) requestAnimationFrame(() => { const sel = linea.querySelector('[aria-selected="true"]'); if (sel && linea.scrollWidth > linea.clientWidth) linea.scrollLeft = Math.max(0, sel.offsetLeft - (linea.clientWidth - sel.offsetWidth) / 2); });
  };
  plg.addEventListener('click', () => poner(!env.classList.contains('plegada'), true));
  // en el celular acostado vienen plegadas (si la persona no eligió otra cosa): dejan más alto para el dibujo 3D
  poner(!!leer('pestanas-plegadas', matchMedia('(max-height: 520px) and (orientation: landscape)').matches), false);
  return env;
}
