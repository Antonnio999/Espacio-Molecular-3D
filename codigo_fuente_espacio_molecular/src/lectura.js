// Lectura cómoda de la explicación (1.5.0): los bloques de texto del panel «Leer» y de las fichas, el párrafo activo (lo comparten la regla de
// lectura y la voz) y las fórmulas, que nunca se separan ni se parten. Los tamaños y el aire los ponen los estilos (plantilla.html) con las
// variables --lec-… que escribe accesibilidad.js.
import { aviso, escribiendo } from './ui.js';
import { acceso, alCambiarAcceso } from './accesibilidad.js';
import { lecturaDe } from './accesibilidad_calc.js';
import { hallarFormulas, SUBS, SUPS } from './formulas_texto.js';

const FUERA = 'button:not(.paso-ir), select, input, textarea, svg, canvas, script, style, [aria-hidden="true"], [hidden], .acciones, .seg, .tabs, .chips, .paleta, .pal-b, .voz, .ficha-acc, .kbd';
const seVe = (e) => e.getClientRects().length > 0;
const esLinea = (e) => /^(inline|contents|ruby)/.test(getComputedStyle(e).display) && !e.matches('.nm-bloque');

/** Los párrafos, títulos, renglones de lista y casillas de tabla que se ven, en orden. Un bloque no contiene a otro */
export function bloquesDe(zona) {
  const r = [];
  const andar = (e) => {
    if (e.matches(FUERA) || !seVe(e)) return;
    const hijos = [...e.children].filter((x) => !x.matches('br, wbr') && x.textContent.trim() && seVe(x) && !esLinea(x));
    if (e.matches('tr, .nm-bloque') || !hijos.length) { if (e.textContent.trim()) r.push(e); return; }
    hijos.forEach(andar);
  };
  if (zona) [...zona.children].forEach(andar);
  return r;
}

/** El texto de un elemento con los subíndices y exponentes escritos en Unicode, y de qué nodo salió cada letra */
export function textoDe(el) {
  let texto = ''; const de = [], pega = (t) => { texto += t; for (let i = 0; i < t.length; i++) de.push(null); };
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: (n) => (n.nodeType === 1 && (n.matches('svg, [aria-hidden="true"], [hidden]')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 1) { if (n.matches('td, th, dd')) { if (/[^\s,.:;]\s*$/.test(texto)) pega(', '); } else if (n.matches('br, .nm-den') && texto && !/\s$/.test(texto)) pega(n.matches('br') ? ' ' : '/'); continue; } // entre casilla y casilla, una pausa
    const p = n.parentElement.closest('sub, sup, .nm-exp'), s = p && el.contains(p) ? (p.tagName === 'SUB' ? SUBS : SUPS) : '';
    [...n.data].reduce((k, c) => { texto += s && /\d/.test(c) ? s[+c] : s === SUPS && c === '+' ? '⁺' : s === SUPS && /[−-]/.test(c) ? '⁻' : c; for (let i = 0; i < c.length; i++) de.push([n, k + i]); return k + c.length; }, 0);
  }
  return { texto, de };
}
/** El rango de la página que ocupan las letras i a fin de textoDe(el), o null */
export function rangoDe({ de }, i, fin) {
  let a = i, b = fin - 1;
  while (a <= b && !de[a]) a++;
  while (b >= a && !de[b]) b--;
  if (a > b || !de[a][0].isConnected || !de[b][0].isConnected) return null;
  const r = document.createRange();
  try { r.setStart(de[a][0], Math.min(de[a][1], de[a][0].length)); r.setEnd(de[b][0], Math.min(de[b][1] + 1, de[b][0].length)); } catch (_) { return null; }
  return r;
}

/* ---------- fórmulas: sin aire entre letras y en un solo renglón ---------- */
function juntarFormulas(zona) {
  for (const b of bloquesDe(zona)) {
    if (b.closest('.nm-bloque')) continue;
    const t = textoDe(b);
    for (const f of hallarFormulas(t.texto).reverse()) { // de atrás hacia adelante: así las posiciones siguen valiendo
      const r = rangoDe(t, f.i, f.fin);
      if (!r || (r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement).closest('.fq')) continue;
      const orilla = (n) => { const s = n.parentElement.closest('sub, sup'); return s && b.contains(s) ? s : null; };
      const a = orilla(r.startContainer), z = orilla(r.endContainer);
      if (a) r.setStartBefore(a);
      if (z) r.setEndAfter(z);
      const s = document.createElement('span'); s.className = 'fq';
      try { r.surroundContents(s); } catch (_) { /* cruza dos elementos: se deja como está */ }
    }
  }
}

/* ---------- párrafo activo ---------- */
let zona = null, activo = null;
export const parrafoActivo = () => activo;
export function activar(el, { mover = true } = {}) {
  if (activo) activo.classList.remove('lec-on');
  if (zona) { zona.classList.remove('lec-zona'); zona = null; }
  activo = el && el.isConnected ? el : null;
  if (!activo) return;
  zona = activo.closest('#panelCuerpo, .ficha-cuerpo, .gl-item');
  activo.classList.add('lec-on');
  if (zona) { zona.classList.add('lec-zona'); for (const b of bloquesDe(zona)) b.classList.add('lec-b'); }
  if (mover) activo.scrollIntoView({ block: 'nearest' });
}

export function iniciarLectura(app) {
  const panel = document.getElementById('panelCuerpo'), ficha = document.getElementById('ficha');
  let pedido = 0, avisado = false;
  const juntar = () => { pedido = 0; if (lecturaDe(acceso()).sep > 0) { juntarFormulas(panel); juntarFormulas(ficha); ojo.takeRecords(); } };
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(juntar); };
  const ojo = new MutationObserver(pedir), seguir = () => { ojo.disconnect(); if (lecturaDe(acceso()).sep > 0) { for (const e of [panel, ficha]) ojo.observe(e, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); ojo.observe(document.getElementById('panel'), { attributes: true, attributeFilter: ['class'] }); pedir(); } }; // la clase del panel: al abrirlo
  seguir();
  alCambiarAcceso((p, antes) => {
    if (!p.regla && antes.regla) activar(null);
    if (p.lectura === antes.lectura && JSON.stringify(p.fino) === JSON.stringify(antes.fino)) return;
    seguir();
    app.medirMarco(); if (app.modoId !== 'inicio') app.encuadrarVivo(); // el panel cambió de ancho
  });
  // regla de lectura: se toca un párrafo y los demás se atenúan; con ↑ y ↓ se pasa al que sigue
  for (const z of [panel, ficha]) z.addEventListener('click', (e) => {
    if (!acceso().regla || e.target.closest('button, a, select, input, summary, label')) return;
    const b = bloquesDe(z.matches('#ficha') ? z.querySelector('.ficha-cuerpo') : z).find((x) => x.contains(e.target));
    if (!b) return;
    activar(b === activo ? null : b);
    if (activo && !avisado) { avisado = true; aviso('Con <b>↑</b> y <b>↓</b> pasa al párrafo anterior o al siguiente. Con <b>Esc</b> termina.', 'info', 5000); }
  });
  window.addEventListener('keydown', (e) => {
    if (!acceso().regla || !activo || !activo.isConnected || !seVe(activo) || escribiendo(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!d && e.key !== 'Escape') return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!d) { activar(null); return; }
    const l = bloquesDe(zona), i = l.indexOf(activo);
    activar(l[Math.min(l.length - 1, Math.max(0, i + d))] || activo);
  }, true);
  (app.alEntrar = app.alEntrar || []).push(() => activar(null));
}
