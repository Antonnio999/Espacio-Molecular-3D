// Utilidades de interfaz: creación de nodos, avisos, formato y componentes de la v2.0
import { leer, escribir } from './almacen.js';
import { textoReal, atrReal, htmlReal, esDeTapar } from './tapar_dom.js';
import { MAC, accionMac, esBuscar } from './plataforma.js';
import { estado as estadoDe, total as totalDe, irPaso, durDe, saltar } from './reproductor_calc.js';
import { nivelMovimiento } from './accesibilidad.js';
import { limitesTramo } from './momentos_calc.js';
import { oirReproductor } from './sonido_app.js';
import { sonido } from './sonido.js';
import { crearCola } from './avisos_cola.js';
import { iniciarFoco } from './foco.js';
// celular acostado: poco alto. Ahí los recuadros parten plegados y se abre uno a la vez
export const ACOSTADO = typeof matchMedia === 'function' ? matchMedia('(max-height: 520px) and (orientation: landscape)') : { matches: false, addEventListener() {} };
// celular en cualquier posición: no caben dos recuadros abiertos
export const COMPACTO = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px), (max-height: 520px) and (orientation: landscape)') : { matches: false, addEventListener() {} };
export const VERTICAL = typeof matchMedia === 'function' ? matchMedia('(max-width: 760px) and (orientation: portrait), (max-width: 760px) and (min-height: 521px)') : { matches: false, addEventListener() {} };
// proyector o pantalla de sala
export const SALA = typeof matchMedia === 'function' ? matchMedia('(min-width: 1600px)') : { matches: false, addEventListener() {} };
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

// Mensajes de la app. Con «Leer» completo a la vista van a la línea de estado que eligió la sección; si no, a la frase que
// va sobre la barra: así ningún botón parece muerto.
let destino = null;
let anuncios = null; // la frase sobre la barra (crearAnuncios)
export function destinoAvisos(el) { destino = el || null; }
// ¿se está viendo el contenido del recuadro izquierdo?
export function panelALaVista() {
  const p = document.getElementById('panel');
  return !!p && !p.classList.contains('oculto') && !p.classList.contains('plegado') && p.getClientRects().length > 0; // (en el Modo docente está guardado)
}
export function hayDestino() { return !!(destino && destino.isConnected); }
export function notaEstado(clase = '') { return h('p', { class: 'nota-estado ' + clase, hidden: true, role: 'status', 'aria-live': 'polite' }); }
// explica: true es para los que cuentan por qué pasó lo que se ve: en el Modo docente esperan a «Mostrar respuesta»
export function aviso(texto, tipo = 'info', ms, { explica = false } = {}) {
  let el = destino && destino.isConnected ? destino : null;
  if (el && el.closest('#panel') && !panelALaVista()) el = null;
  if (!el) { if (anuncios) anuncios.aviso(texto, tipo, ms, explica); return; }
  if (el._txt === texto && !el.hidden) { el.classList.remove('vieja'); reavivar(el, ms); return; }
  el._txt = texto;
  el.hidden = false;
  el.dataset.tipo = tipo;
  el.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${texto}</span>`;
  reavivar(el, ms);
  // si el panel está desplazado, la línea de estado se trae a la vista sin saltos bruscos
  if (el.closest('#panelCuerpo')) try { el.scrollIntoView({ block: 'nearest', behavior: menosMovimiento() ? 'auto' : 'smooth' }); } catch (_) {}
}
function reavivar(el, ms) {
  el.classList.remove('nueva', 'vieja'); void el.offsetWidth; el.classList.add('nueva');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('vieja'), ms || 12000);
}
export function limpiarAvisos() {
  // también el reloj que las envejece: si no, al reusar la línea un aviso nuevo se atenuaba antes de tiempo
  if (destino) { clearTimeout(destino._t); destino.hidden = true; destino._txt = ''; }
  destino = null;
  if (anuncios) anuncios.quitar();
}

// La × de las hojas de la derecha (Lewis, ficha, tablero, gráfico): es su único botón para cerrarlas y vuelven con su
// botón del riel. El estado vive en la clase oculto; hidden quiere decir que todavía no tienen contenido.
export function cerrarHojaCon(app, clase, nombre) {
  return h('button', { class: `hoja-x ${clase}`, title: `Cerrar ${nombre}`, 'aria-label': `Cerrar ${nombre}`, html: IC.x, onclick: () => app.abrirHoja(false, { foco: true }) });
}

// Hoja derecha para la información extensa (estructura de Lewis, tablero de la casa…)
export function panelDerecho(app, titulo, { abierto = true, clase = '', corto = titulo, icono = IC.ficha, alCambiar } = {}) {
  quitarPanelDer(app);
  if (COMPACTO.matches) abierto = false; // en un celular taparía el modelo: parte cerrada
  const cuerpo = h('div', { class: 'pd-cuerpo' });
  const tit = h('h2', { class: 'pd-tit' }, titulo);
  const el = h('aside', { class: 'panel-der ' + clase + (abierto ? '' : ' oculto'), 'aria-label': titulo },
    h('div', { class: 'pd-cab' }, tit, cerrarHojaCon(app, 'pd-plegar', titulo)), cuerpo);
  app.raiz.append(el); app.panelDer = el;
  app.ponerHoja({ el, nombre: titulo, corto, icono, alCambiar });
  if (app.ajustar) app.ajustar();
  return { el, cuerpo, abrir: (v) => app.abrirHoja(v), titulo: (t) => { tit.textContent = t; } };
}
export function quitarPanelDer(app) {
  if (!app || !app.raiz) return;
  app.raiz.querySelectorAll('.panel-der').forEach(x => { if (app.quitarHoja) app.quitarHoja(x); x.remove(); });
  app.panelDer = null;
  if (app.ajustar) app.ajustar();
}

// Dibujo (SVG) que se rehace a la medida del lugar que tiene: el panel se puede ensanchar. pintar(ancho, letra), en píxeles:
// la letra no se estira con el dibujo, solo crece un poco
export function alAncho(el, pintar, defecto = 266) {
  let W = 0;
  const ver = () => {
    const a = el.clientWidth || W || defecto;
    if (a === W) return;
    W = a;
    const base = parseFloat(getComputedStyle(document.getElementById('app')).getPropertyValue('--t-1')) || 13;
    pintar(W, Math.round(10 * Math.min(Math.max(W / 20, 12), base * 1.15)) / 10);
  };
  new ResizeObserver(ver).observe(el);
  ver();
  return el;
}

// cambia un texto solo si es distinto (lo que se actualiza en cada cuadro no debe rehacer el documento)
export function ponerTexto(el, t) { if (el && textoReal(el) !== t) el.textContent = t; }

// "H2O" -> "H<sub>2</sub>O"
export function formulaHTML(f) {
  return String(f).replace(/(\d+)/g, '<sub>$1</sub>');
}
export const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };
export const SUB = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
export const sup = (t) => String(t).split('').map(c => SUP[c] ?? c).join('');
export const junto = (t) => String(t).replace(/(\d) e⁻/g, '$1\u00a0e⁻'); // «2 e⁻» no se corta entre dos líneas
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

// el mismo interruptor en Ajustes y en el Modo docente: main.js los mantiene iguales al botón
export function interruptorSonido() {
  const b = interruptor('Sonido', sonido.activo, (v) => { if (v) { sonido.activar(); sonido.tocar('acierto'); } else sonido.silenciar(); }, 'Sonidos de la app (tecla U)');
  b.setAttribute('data-sonido', '');
  return b;
}

// Hombre o mujer: un botón chico al pie de la escena, a la derecha. Va fuera de la barra, que es de los controles del modelo.
// Muestra el símbolo de la figura que se ve y al tocarlo pasa a la otra. irModo() lo saca al cambiar de sección
const FIGURA = {
  mujer: ['La figura es una mujer. Cambiar a hombre', '<circle cx="12" cy="8.5" r="5"/><path d="M12 13.5V21M8.5 17.5h7"/>'],
  hombre: ['La figura es un hombre. Cambiar a mujer', '<circle cx="10" cy="14" r="5"/><path d="M13.6 10.4 20 4M14.8 4H20v5.2"/>'],
};
export function botonFigura(app, valor, alCambiar) {
  const b = h('button', { type: 'button', id: 'btnFigura', class: 'vbtn', html: Object.entries(FIGURA).map(([k, [, d]]) => `<svg viewBox="0 0 24 24" aria-hidden="true" data-de="${k}">${d}</svg>`).join('') });
  const pintar = (v) => { b.dataset.figura = v; b.title = FIGURA[v][0]; b.setAttribute('aria-label', FIGURA[v][0]); };
  b.addEventListener('click', () => { const v = b.dataset.figura === 'mujer' ? 'hombre' : 'mujer'; pintar(v); alCambiar(v); });
  pintar(valor); quitarFigura(); app.raiz.append(b);
  return b;
}
export function quitarFigura() { const b = document.getElementById('btnFigura'); if (b) b.remove(); }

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
    for (let e of barra.children) {
      if (!e.matches('.dock, .ecuacion')) continue;
      if (e.matches('.ecuacion')) e = e.querySelector('.ec-fila'); // de la ecuación se desliza solo la fila de coeficientes
      const falta = ACOSTADO.matches ? e.scrollWidth - e.clientWidth : 0;
      e.classList.toggle('sigue-izq', falta > 6 && e.scrollLeft > 4);
      e.classList.toggle('sigue-der', falta > 6 && e.scrollLeft < falta - 4);
    }
  };
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mirar); };
  barra.addEventListener('scroll', (e) => { if (e.target.matches && e.target.matches('.dock, .ec-fila')) { pedir(); cerrarVentanitas(); } }, true); // (deslizar dentro de una ventanita no la cierra)
  // con mouse en una ventana baja, la rueda también la desliza
  barra.addEventListener('wheel', (e) => { const d = e.target.closest && e.target.closest('.dock, .ec-fila'); if (d && ACOSTADO.matches && !e.target.closest('.ventanita')) d.scrollLeft += e.deltaY || e.deltaX; }, { passive: true });
  new ResizeObserver(pedir).observe(barra);
  new MutationObserver(pedir).observe(barra, { childList: true, subtree: true, characterData: true });
}
// Con «Leer» en resumen o cerrado, lo que una sección contesta en su línea de estado o de resultado no se vería.
// Si la persona acaba de tocar algo (y no el reproductor, que va contando solo), esa respuesta sale también sobre la barra.
export function respuestasALaVista(app) {
  const LINEA = '.nota-estado[role="status"], .resultado:not([data-escena]), .tb-aviso'; // data-escena: la frase de la escena ya lo cuenta
  const seccionDe = () => `${app.modoId}/${app.subId}`;
  let toque = 0, donde = '', x = 0, y = 0;
  const anota = (e) => {
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target.closest ? e.target : null;
    const cuenta = t && !t.closest('#panel, #arribaIzq, #secciones, .baccion, .rp-paso, .rp-vel, input[type="range"]') && !(e.type === 'click' && e.detail && Math.hypot(e.clientX - x, e.clientY - y) > 8);
    toque = cuenta ? performance.now() : 0; donde = seccionDe();
  };
  document.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; }, true);
  document.addEventListener('click', anota, true);
  document.addEventListener('keydown', anota, true);
  new MutationObserver((cambios) => {
    if (!toque || panelALaVista() || donde !== seccionDe()) return;
    // la escena ya está contestando en ese lugar (una pregunta o su respuesta): un aviso la taparía
    if (document.querySelector('#fraseCaja > .relato:not([hidden]) > .fr-extra:not([hidden])')) return;
    const hace = performance.now() - toque, lineas = new Set();
    for (const m of cambios) {
      if (esDeTapar(m)) continue; // «Interrogar» tapó o destapó la línea: la sección no contestó nada
      const n = m.target.nodeType === 1 ? m.target : m.target.parentElement, l = n && n.closest(LINEA);
      if (l) lineas.add(l);
      for (const a of m.addedNodes) if (a.nodeType === 1 && a.matches('.resultado')) lineas.add(a); // las que se arman de nuevo
    }
    for (const l of lineas) {
      if (!l.isConnected || l.hidden || hace > (l.matches('.resultado') ? 5000 : 1200)) continue; // un resultado puede tardar lo que dura el ensayo
      const t = l.querySelector('.ne-txt, p') || l, html = htmlReal(t).trim(); // el texto de verdad: si está tapado, la frase también se tapa y después vuelve
      if (html) aviso(html, l.dataset.tipo || 'info', undefined, { explica: l.dataset.tipo !== 'alerta' });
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
  // (con lo suyo que estaba guardado en «Capas»: ver barra.js)
  for (const [marca, ctrl] of MOVIDOS) if (!marca.isConnected || !d || !d.contains(ctrl)) {
    if (!marca.isConnected) { ctrl.querySelectorAll('.dk-hueco').forEach(m => m._de.remove()); ctrl.remove(); }
    MOVIDOS.delete(marca);
  }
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
  // (lo que está guardado en «Capas» deja en su lugar una marca que apunta al control: ver barra.js)
  const ahora = [...d.children].map(n => n._de || n).filter(n => n.classList.contains('auto') || n.classList.contains('dk-auto'));
  const igual = ahora.length === meta.length && meta.every((m, i) => (typeof m !== 'string' ? ahora[i] === m
    : m === '|' ? ahora[i].classList.contains('dk-sep') : ahora[i].classList.contains('dk-t') && textoReal(ahora[i]) === m.slice(1)));
  if (!igual) {
    d.querySelectorAll('.auto').forEach(s => s.remove());
    // vuelven de «Capas» solo los que siguen ahí: uno de la vista anterior, ya quitado, no se vuelve a poner
    d.querySelectorAll('.dk-hueco').forEach(m => (m._de.closest('.dk-guardado') ? m.replaceWith(m._de) : m.remove()));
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
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path class="ic-p" d="M12 7.5h.01"/>'),
  lupa: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4 21 21"/>'),
  ficha: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 12.5h8M8 16h5"/>'),
  grafico: svg('<path d="M4 4v16h16"/><path d="M7.5 15l3.5-4.5 3 2.5L19 7"/>'),
  // una letra con sus electrones alrededor
  lewis: svg('<path d="M9 8v8h6"/><path class="ic-p" d="M12 3.5h.01M12 20.5h.01M4.5 10.5h.01M4.5 13.5h.01M19.5 10.5h.01M19.5 13.5h.01"/>'),
  lapiz: svg('<path d="M4 20l1-4.2L16.2 4.6a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8.2 19z"/><path d="M14.2 6.6l3.2 3.2"/>'),
  tablero: svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 8v3M15 8v3M9 15h6"/>'),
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
// que la ventanita no se salga de la pantalla: ni por los lados ni por arriba (una lista larga se desliza y parte en lo elegido)
function acomodar(caja) {
  const aLoElegido = () => { const s = caja.querySelector('[aria-selected="true"]'); if (s && caja.scrollHeight > caja.clientHeight + 1) caja.scrollTop = s.offsetTop - (caja.clientHeight - s.offsetHeight) / 2; };
  caja.style.marginLeft = '0px';
  // celular acostado: la barra se desliza hacia el lado y cortaría lo que sale de ella; la ventanita se fija a la pantalla
  const fija = ACOSTADO.matches && !!caja.closest('.dock, .ecuacion'), boton_ = VENTANAS.get(caja);
  for (const k of ['position', 'left', 'right', 'bottom', 'transform', 'maxHeight', 'overflow', 'overscrollBehavior']) caja.style[k] = '';
  if (fija && boton_) {
    const b = boton_.getBoundingClientRect();
    Object.assign(caja.style, { position: 'fixed', left: '0px', right: 'auto', transform: 'none', overflow: 'auto', bottom: `${window.innerHeight - b.top + 6}px`, maxHeight: `${b.top - 14}px` });
    const w = caja.getBoundingClientRect().width;
    caja.style.left = `${Math.max(8, Math.min(window.innerWidth - 8 - w, b.left + b.width / 2 - w / 2))}px`;
    aLoElegido(); return;
  }
  let r = caja.getBoundingClientRect();
  if (r.top < 8 && r.bottom > 160) { Object.assign(caja.style, { maxHeight: `${Math.floor(r.bottom - 8)}px`, overflow: 'hidden auto', overscrollBehavior: 'contain' }); aLoElegido(); r = caja.getBoundingClientRect(); }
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
// la persona pidió la app quieta (en Ajustes, con «Necesito calma» o en su sistema): sin giros solos ni latidos en el 3D
export const menosMovimiento = () => nivelMovimiento() === 0;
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
let buscar = null; // Ctrl + K sirve también con una ventana abierta: el buscador se anota aquí
export const alBuscar = (f) => { buscar = f; };
const ENFOCABLES = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';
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
  // si se abrió desde el menú o desde «Más», que ya se cerraron, el foco vuelve al botón que los abre
  const vuelta = [origen, document.getElementById('btnMas')].find((b) => b && b.isConnected && b !== document.body && b.getClientRects().length);
  if (vuelta) vuelta.focus({ preventScroll: true });
  return true;
}
// Ventana que tapa la pantalla: Esc la cierra, Tab no sale de ella y al cerrar el foco vuelve a donde estaba.
// teclas: función que recibe antes las que use la ventana (las flechas del buscador) y dice si la usó
export function abrirDialogo(el, { origen = document.activeElement, alCerrar, foco, tecla, teclas } = {}) {
  // de una ventana a otra (Cómo se usa → Guía) se conserva el lugar al que hay que volver
  const previo = dialogo ? dialogo.origen : null;
  if (dialogo && dialogo.el !== el) cerrarDialogo();
  dialogo = { el, origen: previo || origen, alCerrar, tecla, teclas };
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
  if (t.closest('#secciones')) { nueva.focus(); return; } // la lista de secciones se recorre; se elige con Enter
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
  iniciarFoco(); // el primero: una ventana abierta no deja pasar sus teclas, y el recuadro del foco tiene que enterarse de Tab
  window.addEventListener('keydown', teclaPestana, true);
  window.addEventListener('keydown', (e) => {
    if (!dialogo) return;
    // en Ajustes, mientras se elige la tecla de una acción, la tecla es para esa casilla
    if (dialogo.el.querySelector('.esperando')) return;
    e.stopImmediatePropagation();
    if (buscar && esBuscar(e)) { e.preventDefault(); if (!e.repeat) buscar(); return; }
    if (dialogo.teclas && dialogo.teclas(e)) { e.preventDefault(); return; }
    // la ayuda se cierra con la misma tecla que la abre: F1 y, en Mac, también ⌘?
    if (e.key === 'Escape' || (dialogo.tecla && e.key === dialogo.tecla) || (dialogo.tecla === 'F1' && MAC && accionMac(e) === 'ayuda')) { e.preventDefault(); cerrarDialogo(); return; }
    if (e.key === 'Tab') {
      const l = [...dialogo.el.querySelectorAll(ENFOCABLES)].filter((b) => b.getClientRects().length && (!b.checkVisibility || b.checkVisibility())); // lo que está dentro de un título plegado no cuenta
      if (!l.length) return;
      const i = l.indexOf(document.activeElement);
      if (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === l.length - 1)) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
      return;
    }
    if (['F1', 'F2', 'F3', 'F4', 'F8'].includes(e.key)) e.preventDefault();
  }, true);
}

/* ---------- carrusel compacto: ◀ H₂O · 6 de 8 ▶, con cuadrícula de miniaturas y teclas , y . ---------- */
export function carrusel(app, { items, valor = null, alCambiar, etiqueta = 'Opciones', vacio = 'Elija', unidad = 'opciones', compacta = false, repite = false }) {
  let actual = valor;
  const idx = () => items.findIndex(i => i.id === actual);
  const mini = h('span', { class: 'cr-mini', 'aria-hidden': 'true' }), nom = h('b', { class: 'cr-nom' }), cnt = h('small', { class: 'cr-cnt' });
  const ant = h('button', { class: 'cr-f', 'aria-label': 'Anterior', title: 'Anterior (tecla ,)', html: IC.izq, onclick: () => paso(-1) });
  const sig = h('button', { class: 'cr-f', 'aria-label': 'Siguiente', title: 'Siguiente (tecla .)', html: IC.der, onclick: () => paso(1) });
  const centro = h('button', { class: 'cr-c', title: 'Ver todas' }, mini, h('span', { class: 'cr-t' }, nom, cnt));
  const rejilla = h('div', { class: 'ventanita cr-rejilla' + (compacta ? ' compacta' : ''), role: 'listbox', 'aria-label': etiqueta, hidden: true },
    ...items.flatMap((it, i) => [it.grupo && it.grupo !== (items[i - 1] || {}).grupo ? h('div', { class: 'cr-g', role: 'presentation' }, it.grupo.t) : null, h('button', { class: 'cr-op', role: 'option', 'data-id': it.id, title: it.corto ? it.t : null, 'aria-label': it.corto ? it.t : null, onclick: () => { cerrarVentanitas(); elegir(it.id); } },
      compacta ? null : h('span', { class: 'cr-op-m', html: it.mini || '' }), h('b', {}, it.corto || it.t), it.sub ? h('small', {}, it.sub) : null)]));
  rejilla.style.setProperty('--n', String(Math.min(4, items.length)));
  ventanita(centro, rejilla);
  const el = h('div', { class: 'carrusel', role: 'group', 'aria-label': etiqueta }, ant, centro, sig, rejilla);
  function pintar() {
    const i = idx(), it = items[i];
    mini.innerHTML = it ? (it.mini || '') : '';
    mini.hidden = !it || !it.mini;
    nom.textContent = it ? it.t : vacio;
    centro.classList.toggle('vacio', !it);
    const g = it && it.grupo ? items.filter((x) => x.grupo === it.grupo) : items; // con grupos: «Binaria · 2 de 5»
    cnt.textContent = it ? `${g.indexOf(it) + 1} de ${g.length}` : `${items.length} ${unidad}`;
    if (it && it.grupo) cnt.prepend(h('span', { class: 'cr-cat' }, `${it.grupo.corto} · `)); // acostado no cabe y se omite
    rejilla.querySelectorAll('.cr-op').forEach(b => b.setAttribute('aria-selected', String(b.dataset.id === String(actual))));
  }
  function elegir(id, avisar = true) {
    if (id === actual && !(repite && avisar)) return; // repite: tocar el mismo lo arma de nuevo
    actual = id; pintar();
    if (avisar && alCambiar) alCambiar(id);
  }
  function paso(d) {
    const i = idx(), n = items.length;
    elegir(items[i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n].id);
  }
  el.poner = (id) => elegir(id, false);
  el.paso = paso;
  el.elegir = (id) => elegir(id);
  el.valor = () => actual;
  el.items = items;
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
  let estado = 'listo', ic = icono, tx = texto, p = 0, sigue = false; // sigue: con la app quieta, el botón pasa al paso siguiente
  const pintar = () => {
    b.dataset.estado = estado;
    ico.innerHTML = estado === 'corriendo' ? IC.pausa : estado === 'pausado' ? IC.play : estado === 'hecho' ? IC.check : ic;
    txt.textContent = sigue ? 'Siguiente' : tx;
    b.setAttribute('aria-label', sigue ? `${tx}: ver el paso siguiente` : `${tx}: ${NOMBRE_ESTADO[estado]}`);
  };
  b.estado = (e) => { if (e !== estado) { estado = e; pintar(); } };
  b.avance = (v) => { v = Math.max(0, Math.min(1, v)); if (Math.abs(v - p) > 0.002) { p = v; rel.style.transform = `scaleX(${v})`; } };
  b.rotular = (t, i) => { tx = t; if (i) ic = i; pintar(); };
  b.porPasos = (v) => { if (v !== sigue) { sigue = v; pintar(); } };
  pintar();
  return b;
}

/* ---------- reproductor del tiempo: ▶/⏸ (botón de acción), ↺, pasos 1·2·3 y velocidad ----------
   La sección no acumula animaciones: dibuja el instante que le pide el reproductor (t, paso y avance k),
   así se puede pausar, repetir, saltar de paso y mostrar dos vistas sincronizadas. */
const VELOCIDADES = [0.5, 1, 2];
export function reproductor({ pasos = [], accion = {}, alCambiar } = {}) {
  let lista = pasos, t = 0, vel = 1, andando = false, previo = '', alto = null; // alto: dónde se detiene solo (tramo)
  const total = () => totalDe(lista);
  const principal = botonAccion({ ...accion, alPresionar: () => (andando ? pausar() : reproducir()) });
  const reset = h('button', { class: 'rp-b', title: 'Volver al principio', 'aria-label': 'Volver al principio', html: IC.reiniciar, onclick: () => reiniciar() });
  const bvel = h('button', { class: 'rp-b rp-vel', title: 'Cambiar la velocidad', onclick: () => { vel = VELOCIDADES[(VELOCIDADES.indexOf(vel) + 1) % VELOCIDADES.length]; pintar(true); } });
  const zona = h('div', { class: 'rp-pasos', role: 'group', 'aria-label': 'Pasos' });
  const el = h('div', { class: 'reproductor' }, principal, reset, zona, bvel);
  function armarPasos() {
    zona.innerHTML = '';
    zona.hidden = lista.length < 2; // con un solo paso no hay nada que elegir
    lista.forEach((p, i) => zona.append(h('button', { class: 'rp-paso', 'data-paso': String(i + 1), title: `Paso ${i + 1}: ${p.t || ''}`, 'aria-label': `Paso ${i + 1}: ${p.t || ''}`, onclick: () => ir(i) },
      h('span', { class: 'rp-n' }, String(i + 1)), h('span', { class: 'rp-t' }, p.t || ''))));
  }
  const estado = () => estadoDe(lista, t, andando); // la regla del reproductor vive en reproductor_calc.js (se prueba en Node)
  function pintar(forzar) {
    const e = estado();
    oirReproductor(el, e, lista[e.paso]); // qué suena en cada paso: sonido_mapa.js
    principal.estado(e.andando ? 'corriendo' : e.fin ? 'hecho' : e.nuevo ? 'listo' : 'pausado');
    principal.avance(e.total ? e.t / e.total : 0);
    principal.porPasos(menosMovimiento() && !e.nuevo && !e.fin);
    const clave = `${e.paso}|${e.andando}|${e.fin}|${e.nuevo}|${vel}`;
    if (clave === previo && !forzar) return;
    previo = clave;
    bvel.textContent = `×${String(vel).replace('.', ',')}`;
    zona.classList.toggle('fin', e.fin); // en la barra corta, terminado deja el nombre del último paso y no el del primero
    [...zona.children].forEach((b, i) => {
      const activo = !e.nuevo && i === e.paso && !e.fin;
      const hecho = e.fin || (!e.nuevo && i < e.paso);
      b.classList.toggle('ok', hecho); b.firstChild.textContent = hecho ? '✓' : String(i + 1);
      if (activo) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    if (alCambiar) alCambiar(e);
  }
  // quieto: en vez de correr, queda a la vista el final del paso
  const quieto = (hasta) => { if (!menosMovimiento()) return false; t = hasta === undefined ? saltar(lista, t) : hasta; alto = null; andando = false; pintar(true); return true; };
  function reproducir() { alto = null; if (t >= total() - 1e-4) t = 0; if (quieto()) return; andando = true; pintar(); }
  function pausar() { alto = null; andando = false; pintar(); }
  function reiniciar() { alto = null; t = 0; andando = false; pintar(true); }
  // Elegir un paso lo deja en pausa al inicio del paso (Fase 10A); con { seguir: true } sigue reproduciendo, como antes
  function ir(i, { seguir = false } = {}) { alto = null; const r = irPaso(lista, i, { seguir }); t = r.t; if (r.andando && quieto()) return; andando = r.andando; pintar(true); }
  // Un paso (o de uno a otro), de principio a fin, y se detiene ahí (Modo docente)
  function tramo(i, hasta = i, corte = 1) { const r = limitesTramo(lista.map(durDe), i, hasta, corte); if (quieto(r.alto)) return; t = r.desde; alto = r.alto; andando = true; pintar(true); }
  function completar() { if (!andando) return false; t = alto === null ? total() : alto; alto = null; andando = false; pintar(true); return true; }
  el.estado = estado;
  el.reproducir = reproducir;
  // se detiene un momento (la pizarra): devuelve cómo seguir igual, hasta el mismo punto, si nadie lo movió entre medio
  el.esperar = () => { if (!andando) return null; const a = alto, t0 = t, l = lista; pausar(); return () => { if (!andando && t === t0 && lista === l && el.isConnected) { alto = a; andando = true; pintar(); } }; };
  el.pausar = pausar;
  el.reiniciar = reiniciar;
  el.ir = ir;
  el.tramo = tramo;
  el.completar = completar;
  el.cuantos = () => lista.length;
  el.nombre = (i) => (lista[i] ? lista[i].t || '' : '');
  el.fijar = (seg) => { alto = null; t = Math.min(total(), Math.max(0, seg)); andando = false; pintar(true); }; // deja la escena en un instante
  el.actualizar = (dt) => {
    if (andando && !quieto(alto === null ? undefined : alto)) { const tope = alto === null ? total() : alto; t = Math.min(tope, t + dt * vel); if (t >= tope - 1e-4) { andando = false; alto = null; } }
    pintar();
    return estado();
  };
  el.configurar = (nuevos, ac) => { lista = nuevos; alto = null; t = 0; andando = false; armarPasos(); if (ac) principal.rotular(ac.texto, ac.icono); pintar(true); };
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

/* ---------- registro de los controles de la sección: encontrarlos por su texto (momentos del Modo docente) ----------
   Son los mismos de siempre, estén en la barra, en «Capas», en el panel o en un recuadro: aunque no se vean siguen en la página. */
const DEL_MARCO = '#arribaIzq, #menu, #secciones, #portada, #pie, .doc-ui, .dlg, .ayuda, .preguntas-caja, .hoja-x, .an-x';
const llano = (t) => String(t || '').normalize('NFC').replace(/[\s\u00A0]+/g, ' ').trim();
const sinIcono = (t) => llano(t).replace(/^[^\p{L}\p{N}+−¿¡(«“]+/u, ''); // «↺ Vaciar» y «Vaciar» son el mismo botón
// (textoReal y atrReal: con «Interrogar» el nombre a la vista puede estar tapado)
export function textoControl(el) {
  const p = el.querySelector('.ba-txt, .rp-t');
  if (p) return llano(textoReal(p));
  if (!el.querySelector('kbd')) return llano(textoReal(el)) || llano(atrReal(el, 'aria-label'));
  const c = el.cloneNode(false); c.innerHTML = htmlReal(el); c.querySelectorAll('kbd').forEach((k) => k.remove());
  return llano(c.textContent);
}
// ¿la sección lo tiene a mano ahora? (guardado en una ventanita cerrada cuenta; escondido por la escena, no)
export const disponible = (el) => {
  if (el.disabled) return false;
  for (let n = el; n && n.id !== 'app'; n = n.parentElement) if ((n.hidden && !n.matches('.ventanita, #barra, .psec, #hojaAtomos')) || n.style.display === 'none') return false;
  return true;
};
/** El control con ese texto. en: solo dentro de lo que calce con ese selector o ese aria-label */
export function buscarControl(app, texto, { en = '', que = 'button' } = {}) {
  const T = llano(texto), S = sinIcono(texto);
  const dentro = (el) => !en || (/^[.#[]/.test(en) ? [...app.raiz.querySelectorAll(en)] : [...app.raiz.querySelectorAll('[aria-label]')].filter((c) => atrReal(c, 'aria-label') === en)).some((c) => c.contains(el));
  const l = [...app.raiz.querySelectorAll(que)].filter((el) => !el.closest(DEL_MARCO) && disponible(el) && dentro(el));
  const nombre = (el) => (que === 'button' ? textoControl(el) : llano(atrReal(el, 'aria-label')));
  return l.find((el) => nombre(el) === T || llano(atrReal(el, 'aria-label')) === T) || l.find((el) => sinIcono(nombre(el)) === S) || null;
}
export const encendido = (el) => ['aria-pressed', 'aria-selected', 'aria-checked'].some((k) => el.getAttribute(k) === 'true') || (el.type === 'checkbox' && el.checked);

/* ---------- franja de subtítulo: una o dos líneas, con “Ver más” ---------- */
export function franja() {
  const txt = h('div', { class: 'fr-txt' });
  const mas = h('button', { class: 'fr-mas', 'aria-expanded': 'false' }, 'Ver más');
  const det = h('div', { class: 'fr-det', hidden: true });
  const fila = h('div', { class: 'fr-fila' }, txt, mas);
  const extra = h('div', { class: 'fr-extra', hidden: true });
  const el = h('div', { class: 'franja', role: 'status', 'aria-live': 'polite' }, det, fila, extra);
  let clave = '', abierta = false;
  // en el celular acostado la frase va en una línea: si no cabe, «Ver más» la muestra entera
  // (y en el vertical, en dos)
  const cortada = () => txt.scrollWidth > txt.clientWidth + 2 || txt.scrollHeight > txt.clientHeight + 4;
  const verMas = () => { mas.hidden = !det.innerHTML && !abierta && !cortada(); };
  const abrir = (v) => {
    abierta = v; det.hidden = !v || !det.innerHTML; el.classList.toggle('entera', v);
    mas.setAttribute('aria-expanded', String(v)); mas.textContent = v ? 'Ver menos' : 'Ver más';
  };
  mas.addEventListener('click', () => { abrir(!abierta); verMas(); });
  new ResizeObserver(verMas).observe(fila);
  el.poner = ({ html = '', detalle = '' } = {}) => {
    const k = html + '|' + detalle;
    extra.hidden = true; fila.hidden = false;
    if (k === clave) return;
    clave = k;
    txt.innerHTML = html; det.innerHTML = detalle; abrir(false); verMas();
  };
  // en lugar del subtítulo, un contenido propio (por ejemplo, la pregunta de cierre)
  el.contenido = (nodo) => { clave = ''; abrir(false); fila.hidden = true; extra.hidden = false; extra.innerHTML = ''; extra.append(nodo); };
  return el;
}

// pone un relato propio de la escena en el lugar de la frase: mientras hay una guía o un aviso, se ve solo ese
// (si el relato tiene una pregunta por responder, manda la pregunta sobre la guía)
export function ponerRelato(el) { el.classList.add('relato'); document.getElementById('fraseCaja').prepend(el); }
export function quitarRelatos() { document.querySelectorAll('#fraseCaja > .relato').forEach((e) => e.remove()); }

/* ---------- una sola frase sobre la barra: guía o aviso · y el botón «Preguntas» ----------
   guía      la frase de la escena: se queda mientras dura el paso, hasta que llega otra o la persona la cierra
   aviso     explica por qué pasó (o no pasó) algo: 5 s, en el lugar de la guía; sale aunque las ayudas estén desactivadas.
             Si llegan varios seguidos esperan su turno (avisos_cola.js)
   Los dos tienen ×, el tiempo espera mientras se está leyendo y «Frase de ayuda» (#btnGuia, en Más) esconde o trae la última.
   Las preguntas de cierre (Fase 10A) no salen solas ni mueven la cámara: viven en su botón del riel, con la cuenta de las
   que faltan. La caja se abre al lado y se cierra cuando la persona quiere, con ‹ › y números para saltar de una a otra.
   No reserva lugar (no usa data-reserva). */
const DURA = { aviso: 5000 };
const TIC = 200;
export function crearAnuncios(app) {
  const fr = franja();
  fr.id = 'anuncio'; fr.hidden = true;
  const x = h('button', { class: 'an-x', title: 'Cerrar', 'aria-label': 'Cerrar la frase', html: IC.x });
  fr.append(x);
  const cola = { guia: null }, avisos = crearCola();
  let visible = null, ultimo = null, reloj = 0;
  let ayudas = leer('ayudas', true) !== false;
  const sirve = (c) => !!c && !c.cerrado && (c.tipo === 'aviso' || ayudas || !!c.pedido);

  document.getElementById('fraseCaja').append(fr);

  function pintar() {
    visible = [avisos.actual(), cola.guia].find(sirve) || null; // en orden de prioridad
    if (visible) {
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
  // una frase puede llevar un botón hacia otra sección: <button class="fr-ir" data-ir="modo/sección">
  fr.addEventListener('click', (e) => { const b = e.target.closest('[data-ir]'); if (b) app.irModo(...b.dataset.ir.split('/')); });
  fr.addEventListener('keydown', (e) => { if (e.key === 'Escape' && visible) { e.preventDefault(); e.stopPropagation(); cerrar(visible); } });

  /* ----- botón «Preguntas» y su caja ----- */
  const P = []; // [{ id, nodo, hecha }] en el orden en que la escena las fue pidiendo
  let sel = null, abierta = false, habilitada = false; // habilitada: la sección tiene preguntas (cierre) aunque todavía no haya pedido ninguna
  const nPend = () => P.filter((p) => !p.hecha).length;
  const insignia = h('span', { class: 'preguntas-n', 'aria-hidden': 'true' });
  const btn = h('button', { class: 'rb preguntas-btn', id: 'preguntasBtn', title: 'Preguntas para cerrar la sección', 'aria-expanded': 'false', 'aria-controls': 'preguntasCaja', hidden: true },
    h('span', { class: 'preguntas-ico', 'aria-hidden': 'true' }, '?'), h('span', { class: 'rb-t preguntas-txt' }, 'Preg.'), insignia); // solo se ve en el celular de pie: con seis botones «Preguntas» no cabe entero. El nombre completo va en aria-label
  const tit = h('h3', { class: 'pq-tit', id: 'preguntasTit', 'aria-live': 'polite' });
  const ant = h('button', { class: 'pq-nav', title: 'Pregunta anterior', 'aria-label': 'Pregunta anterior', html: IC.izq, onclick: () => moverSel(-1) });
  const sig = h('button', { class: 'pq-nav', title: 'Pregunta siguiente', 'aria-label': 'Pregunta siguiente', html: IC.der, onclick: () => moverSel(1) });
  const cierra = h('button', { class: 'hoja-x pq-x', title: 'Cerrar las preguntas', 'aria-label': 'Cerrar las preguntas', html: IC.x, onclick: () => abrirCaja(false) });
  const nums = h('div', { class: 'pq-nums', role: 'group', 'aria-label': 'Ir a una pregunta' });
  const cuerpo = h('div', { class: 'pq-cuerpo' });
  const caja = h('section', { class: 'preguntas-caja', id: 'preguntasCaja', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'preguntasTit', hidden: true },
    h('div', { class: 'pq-cab' }, ant, tit, sig, cierra), nums, cuerpo);
  document.getElementById('btnHoja').after(btn);
  document.getElementById('inferior').before(caja);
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
  }
  function abrirCaja(v, id) {
    if (id !== undefined) sel = id;
    const estaba = abierta;
    abierta = !!v && (P.length > 0 || habilitada);
    // al abrir, la que falta: si la que quedó a la vista ya está contestada y hay otras pendientes, se va a la primera pendiente
    if (abierta && !estaba && id === undefined && P.length && (idx() < 0 || (P[idx()].hecha && P.some((p) => !p.hecha)))) sel = (P.find((p) => !p.hecha) || P[0]).id;
    caja.hidden = !abierta;
    btn.setAttribute('aria-expanded', String(abierta));
    if (abierta) {
      pintarCaja();
      if (app.dejarLugar) app.dejarLugar('preguntas'); // «Leer» completo se achica; en el celular, una hoja a la vez
    }
    if (app.medirMarco) app.medirMarco();
    app.despertar && app.despertar();
  }
  function moverSel(d) { const i = idx(); const j = Math.max(0, Math.min(P.length - 1, i + d)); if (j !== i) { sel = P[j].id; pintarCaja(); } }
  btn.addEventListener('click', () => { abrirCaja(!abierta); if (abierta) cierra.focus({ preventScroll: true }); });
  caja.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); abrirCaja(false); btn.focus({ preventScroll: true }); } });

  anuncios = {
    // sigue: es el paso siguiente de una misma explicación (si la persona la cerró, no vuelve a salir sola)
    guia(html, detalle = '', sigue = false) {
      const g = cola.guia; // la misma indicación no parte de nuevo
      if (!g || g.html !== html || g.detalle !== detalle) cola.guia = { tipo: 'guia', html, detalle, sigue, ...(sigue && g && g.sigue ? { cerrado: g.cerrado, pedido: g.pedido } : null) };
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
    aviso(html, nivel = 'info', ms, explica = false) {
      ultimo = { html, nivel };
      if (!avisos.poner({ tipo: 'aviso', nivel, html, detalle: '', dura: ms || DURA.aviso, explica })) return; // espera su turno
      pintar(); destello(); // si el aviso se repite, también se nota
    },
    // Modo docente: guardar los avisos que explican hasta «Mostrar respuesta» (reglas en avisos_cola.js)
    retener(si) { avisos.retener(si); },
    callar(si) { avisos.callar(si); },
    soltarGuardados() { if (avisos.soltar()) { pintar(); destello(); } },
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
    acomodar() { if (app.medirMarco) app.medirMarco(); },
    cartel: fr,
    // rectángulo de la frase, en píxeles del lienzo 3D; null si no se ve.
    // { guia: true }: solo si hay una guía vigente (un aviso que la tapa un momento no cambia la respuesta)
    rectCartel({ guia = false } = {}) {
      if (!visible || (guia && !sirve(cola.guia))) return null;
      const r = fr.getBoundingClientRect(), L = app.renderer.domElement.getBoundingClientRect();
      return r.width ? { x: r.left - L.left, y: r.top - L.top, w: r.width, h: r.height } : null;
    },
    quitarAviso() { avisos.vaciar(); pintar(); }, // cuando lo que decía ya no es lo que se ve
    despejar() { avisos.despejar(); pintar(); }, // en el celular, al abrir una hoja: si el aviso se borra después, la hoja baja justo cuando se está leyendo o tocando
    quitarGuia() { cola.guia = null; pintar(); }, // al volver al principio de una animación contada por pasos
    ocultar(html) { if (cola.guia && cola.guia.html === html) cerrar(cola.guia); },
    quitar() { avisos.vaciar(); cola.guia = null; ultimo = null; habilitada = false; anuncios.quitarPregunta(); pintar(); },
    alternar() {
      if (visible) { cerrar(visible); return; }
      const g = cola.guia;
      if (g) Object.assign(g, { cerrado: false, pedido: true });
      else avisos.poner({ tipo: 'aviso', detalle: '', dura: DURA.aviso, nivel: 'info', html: 'En esta sección no hay una frase de ayuda.', ...ultimo });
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

/* ---------- indicación de una sección: es la frase que va sobre la barra ---------- */
export function instruccion(app, html) {
  app.anuncio.guia(html);
  return { ocultar: () => app.anuncio.ocultar(html), mostrar: () => app.anuncio.guia(html) };
}
