// Tapa en la página las palabras que darían la respuesta (1.5.0, «Interrogar al curso»). El texto de verdad sale del documento: ni un lector de
// pantalla ni la búsqueda del navegador lo encuentran. Se guarda aquí y vuelve intacto al mostrarlo. Lo que la sección escribe mientras tanto se
// tapa antes de que alcance a verse.
// No importa nada: ui.js usa textoReal() y atrReal() para reconocer un botón por su nombre aunque esté tapado.
const LINEA = new Set(['B', 'I', 'EM', 'STRONG', 'U', 'MARK', 'SUB', 'SUP', 'ITR-T']); // lo que no corta una frase
const enLinea = (e) => LINEA.has(e.tagName) || (e.tagName === 'SPAN' && e.classList.contains('fq'));
const SIN_HIJOS = 'svg, option, title'; // ahí no cabe una banda: se escribe
const RAYA = '▬▬▬';
const ATRIBUTOS = ['title', 'aria-label', 'aria-valuetext', 'aria-description', 'alt', 'placeholder'];
const SUBS = '₀₁₂₃₄₅₆₇₈₉', SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const envueltos = new Map(); // <itr-t> → su nodo de texto de verdad
const escritos = new Map();  // nodo de texto → { real, puesto }
const atributos = new Map(); // elemento → { atributo: { real, puesto } }
const devueltos = new WeakSet(); // textos que alguna vez se taparon y volvieron a su lugar

export function textoReal(el) {
  if (!envueltos.size && !escritos.size) return el.textContent;
  let s = '';
  const andar = (n) => {
    if (n.nodeType === 3) { const q = escritos.get(n); s += q && q.puesto === n.data ? q.real : n.data; return; }
    const v = envueltos.get(n);
    if (v) { s += v.data; return; }
    if (n.nodeType === 1) n.childNodes.forEach(andar);
  };
  andar(el);
  return s;
}
export function atrReal(el, a) {
  const q = atributos.size && atributos.get(el), v = el.getAttribute(a);
  return q && q[a] && q[a].puesto === v ? q[a].real : v;
}

/** ¿Ese cambio de la página es solo tapar o destapar? (la sección no escribió nada nuevo) */
export const esDeTapar = (m) => m.type === 'childList' && m.addedNodes.length > 0 && [...m.addedNodes].every((n) => n.nodeName === 'ITR-T' || devueltos.has(n));

/** El HTML de verdad de un trozo, para copiarlo en otro lado (el resumen de «Leer») sin llevarse las bandas */
export function htmlReal(el) {
  const l = envueltos.size ? [...el.querySelectorAll('itr-t')] : [];
  if (!l.length) return el.innerHTML;
  const c = el.cloneNode(true);
  c.querySelectorAll('itr-t').forEach((w, i) => { const n = envueltos.get(l[i]); w.replaceWith(n ? n.data : w.textContent); });
  return c.innerHTML;
}

/**
 * raiz: dónde se busca; fuera: selector de lo que no se mira; control: selector donde las cifras quedan a la vista (una perilla sin su valor no
 * se puede usar). hallar(texto, { numeros }) → [{ i, fin, n }]. Devuelve { empezar, terminar, repasar }
 */
export function crearTapado(raiz, { fuera, control }) {
  let hallar = null, activo = false;
  const nombre = (n) => (n ? `elemento ${n}, sin nombre` : 'tapado');
  const vuelve = (w) => { const n = envueltos.get(w); envueltos.delete(w); if (n && w.parentNode) { devueltos.add(n); w.replaceWith(n); } };

  function banda(n) {
    const b = document.createElement('itr-b');
    if (n) b.dataset.n = String(n);
    b.setAttribute('role', 'img'); b.setAttribute('aria-label', nombre(n));
    b.textContent = '…'; // no se ve: es la pausa que hace la voz
    return b;
  }
  function taparGrupo(nodos) {
    let texto = ''; const de = [];
    for (const n of nodos) {
      const p = n.parentElement, s = p && p.closest('sub, sup'), cual = s && raiz.contains(s) ? (s.tagName === 'SUB' ? SUBS : SUPS) : '';
      if (!cual && /\p{L}$/u.test(texto) && /^\d/.test(n.data)) { texto += ' '; de.push(null); } // «Mg<b>2 = 2</b>» no es Mg₂
      for (let k = 0; k < n.data.length; k++) { const c = n.data[k]; texto += cual && /\d/.test(c) ? cual[+c] : cual === SUPS && c === '+' ? '⁺' : cual === SUPS && /[−-]/.test(c) ? '⁻' : c; de.push([n, k]); }
    }
    if (!texto.trim()) return;
    const padre = nodos[0].parentElement, l = hallar(texto, { numeros: !padre.closest(control) });
    if (!l.length) return;
    const cortes = new Map(); // nodo → [[desde, hasta, n o undefined]]
    for (const { i, fin, n } of l) for (let k = i, primero = true; k < fin; ) {
      if (!de[k]) { k++; continue; }
      const nodo = de[k][0]; let z = k; while (z < fin && de[z] && de[z][0] === nodo) z++;
      if (!cortes.has(nodo)) cortes.set(nodo, []);
      cortes.get(nodo).push([de[k][1], de[z - 1][1] + 1, primero ? n : undefined]); primero = false; k = z;
    }
    for (const [nodo, c] of cortes) {
      const t = nodo.data, seco = !!nodo.parentElement.closest(SIN_HIJOS);
      if (seco) {
        let s = '', k = 0; for (const [a, z, n] of c) { s += t.slice(k, a) + (n === undefined ? '' : n ? `(${n})` : RAYA); k = z; }
        escritos.set(nodo, { real: t, puesto: s + t.slice(k) }); nodo.data = s + t.slice(k);
        continue;
      }
      const w = document.createElement('itr-t'); let k = 0;
      for (const [a, z, n] of c) { if (a > k) w.append(t.slice(k, a)); if (n !== undefined) w.append(banda(n)); k = z; }
      if (k < t.length) w.append(t.slice(k));
      nodo.replaceWith(w); envueltos.set(w, nodo);
    }
  }
  const corta = (e) => { let p = e; while (p !== raiz && p.parentElement && enLinea(p)) p = p.parentElement; return p; };
  function mirar(el) {
    if (!el.isConnected && !el.parentNode && el !== raiz) return;
    if (el.closest(fuera)) return;
    // cada frase vuelve a su texto de verdad y se mira de nuevo
    if (el.tagName !== 'ITR-T') el.querySelectorAll('itr-t').forEach(vuelve);
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: (n) => (n.nodeType === 1 && n.matches(fuera) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    let clave = null, grupo = []; const grupos = [], elems = [el];
    const cierra = () => { if (grupo.length) grupos.push(grupo); grupo = []; clave = null; };
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 1) { elems.push(n); if (!enLinea(n)) cierra(); continue; }
      const q = escritos.get(n); if (q) { escritos.delete(n); if (n.data === q.puesto) n.data = q.real; }
      const k = corta(n.parentElement);
      if (k !== clave) { cierra(); clave = k; }
      grupo.push(n);
    }
    cierra();
    grupos.forEach(taparGrupo);
    elems.forEach(taparAtributos);
  }
  function taparAtributos(el) {
    for (const a of ATRIBUTOS) {
      let v = el.getAttribute(a); const q = atributos.get(el);
      if (v === null) { if (q) delete q[a]; continue; }
      if (q && q[a] && q[a].puesto === v) v = q[a].real;
      const l = hallar(v, { numeros: !el.closest(control) && a !== 'aria-valuetext' });
      if (!l.length) { if (q && q[a]) { delete q[a]; el.setAttribute(a, v); } continue; }
      let s = '', k = 0; for (const { i, fin, n } of l) { s += v.slice(k, i) + (n ? `(${n})` : '…'); k = fin; }
      s += v.slice(k);
      if (!q) atributos.set(el, { [a]: { real: v, puesto: s } }); else q[a] = { real: v, puesto: s };
      if (el.getAttribute(a) !== s) el.setAttribute(a, s);
    }
  }

  const obs = new MutationObserver((L) => {
    const donde = new Set();
    for (const m of L) {
      if (m.type === 'attributes') { const q = atributos.get(m.target); if (q && q[m.attributeName] && q[m.attributeName].puesto === m.target.getAttribute(m.attributeName)) continue; if (m.target.isConnected && !m.target.closest(fuera)) taparAtributos(m.target); continue; }
      if (m.type === 'characterData') { const q = escritos.get(m.target); if (q && q.puesto === m.target.data) continue; }
      const e = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (e && e.isConnected) donde.add(corta(e.closest('itr-t') || e));
    }
    const l = [...donde].filter((e) => { for (let p = e.parentElement; p; p = p.parentElement) if (donde.has(p)) return false; return true; });
    l.forEach(mirar);
    obs.takeRecords(); // lo que se cambió aquí no se vuelve a mirar
    if (envueltos.size > 400) for (const w of envueltos.keys()) if (!w.parentNode) envueltos.delete(w); // lo que la sección ya botó
  });
  const oir = () => obs.observe(raiz, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
  return {
    get activo() { return activo; },
    empezar(f) { hallar = f; activo = true; obs.disconnect(); mirar(raiz); obs.takeRecords(); oir(); },
    terminar() {
      if (!activo) return;
      activo = false; obs.disconnect();
      [...envueltos.keys()].forEach(vuelve); envueltos.clear();
      for (const [n, q] of escritos) if (n.data === q.puesto) n.data = q.real;
      escritos.clear();
      for (const [el, q] of atributos) for (const a in q) if (el.getAttribute(a) === q[a].puesto) el.setAttribute(a, q[a].real);
      atributos.clear();
    },
    cuantos: () => envueltos.size + escritos.size,
  };
}
