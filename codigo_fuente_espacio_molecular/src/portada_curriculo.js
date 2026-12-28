// Pantalla de inicio: filtro por curso, buscador por OA, avance de cada tarjeta y "Mapa del currículum"
import { h, IC, pestanasTeclado } from './ui.js';
import { rotulo } from './plataforma.js';
import { leer, escribir } from './almacen.js';
import { estadoProgreso, claveProgreso } from './progreso.js';
import { CURSOS, OAS, rotuloOA, oasDeModo, buscarOA } from './curriculo.js';
import { DESAFIOS } from './modos/desafios.js';

// marca corta de una sección: • visitada · “2/4” en curso · ✓ completa (se usa en el menú y en el mapa)
export function marcaAvance(k) {
  const e = estadoProgreso(k);
  if (e.completo) return h('span', { class: 'm-av ok', title: 'Completada', 'aria-label': ' (completada)' }, '✓');
  if (e.total && e.hechos) return h('span', { class: 'm-av medio', title: `${e.hechos} de ${e.total} logros` }, `${e.hechos}/${e.total}`);
  if (e.visto) return h('span', { class: 'm-av', title: 'Visitada', 'aria-label': ' (visitada)' }, '•');
  return null;
}

// Avance de un modo completo: cuántas de sus partes ya se vieron (y, si tienen logros, si están completos)
export function avanceModo(m) {
  if (m.id === 'desafios') {
    let n = 0;
    try { const d = JSON.parse(localStorage.getItem('em3d-desafios') || '{}'); n = DESAFIOS.filter(x => d[x.id]).length; } catch (_) {}
    return { hechas: n, total: DESAFIOS.length, completo: n >= DESAFIOS.length, texto: `${n} de ${DESAFIOS.length} retos` };
  }
  const claves = m.subs ? [...new Set(m.subs.map(s => claveProgreso(m.id, s.id)))] : [claveProgreso(m.id)];
  const e = claves.map(estadoProgreso);
  const vistas = e.filter(x => x.visto).length, total = claves.length;
  const completo = vistas === total && e.every(x => !x.total || x.completo);
  const texto = completo ? 'Completo' : total === 1 ? 'Visitado' : `${vistas} de ${total} partes vistas`;
  return { hechas: vistas, total, completo, texto };
}

export function barraAvance(m) {
  const a = avanceModo(m);
  if (!a.hechas) return null; // lo que no se ha empezado no dice nada
  return h('span', { class: 'tj-av' + (a.completo ? ' ok' : a.hechas ? ' medio' : '') },
    h('span', { class: 'tj-barra', 'aria-hidden': 'true' }, h('i', { style: { width: `${Math.round(100 * a.hechas / a.total)}%` } })),
    // en el celular no cabe «partes»: dice «1 de 11 vistas»
    h('span', { class: 'tj-t' }, a.completo ? '✓ ' : null, ...a.texto.split(/(partes )/).map((t) => (t === 'partes ' ? h('span', { class: 'tj-p' }, t) : t))));
}

export const chipsOA = (id) => {
  const L = oasDeModo(id);
  return L.length ? h('span', { class: 'tj-oas' }, ...L.map(o => h('span', { class: 'tj-oa', title: `${o.corto} (${CURSOS.find(c => c.id === o.curso).nombre})` }, rotuloOA(o)))) : null;
};

const estado = { curso: leer('curso', 'todos'), q: '', vista: 'tarjetas', oa: null };
/** Deja elegido un OA en el mapa: el buscador lo llama y después abre la pantalla de inicio en el mapa */
export function verOA(id) { const o = OAS.find((x) => x.id === id); Object.assign(estado, { oa: id, q: '', vista: 'mapa' }); if (o && estado.curso !== o.curso) estado.curso = 'todos'; }

/* tarjetas: [{ el, modo }] · cont: .pt-tarjetas. Devuelve { barra, mapa, res } para ponerlos en la portada */
export function armarCurriculo(app, MODOS, { tarjetas, caja, cont, acciones, alEncajar, vista }) {
  if (vista === 'mapa') estado.vista = 'mapa'; else if (vista === 'tarjetas') estado.vista = 'tarjetas';
  const res = h('div', { class: 'pt-res', 'aria-live': 'polite' });
  const mapa = h('div', { class: 'pt-mapa', hidden: true });
  const cursos = [['todos', 'Todos'], ...CURSOS.map(c => [c.id, c.nombre])];
  const seg = h('div', { class: 'seg pt-cursos', role: 'group', 'aria-label': 'Filtrar por curso' },
    ...cursos.map(([v, t]) => h('button', { class: 'segb', 'aria-pressed': String(estado.curso === v), onclick: () => { estado.curso = v; escribir('curso', v); pintar(); } }, t)));
  const buscar = h('input', {
    type: 'search', class: 'pt-buscar', placeholder: 'Buscar por OA o tema: OA 12, tabla, calor…', spellcheck: false, autocomplete: 'off', 'aria-label': 'Buscar por objetivo de aprendizaje o tema', value: estado.q,
    oninput: () => { estado.q = buscar.value; estado.oa = null; pintar(); },
    onkeydown: (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); buscar.value = estado.q = ''; pintar(); }
      if (e.key === 'Enter') { const L = buscarOA(estado.q, estado.curso); if (L.length) { estado.oa = L[0].id; estado.vista = 'mapa'; pintar(); } }
    },
  });
  const bMapa = h('button', { class: 'btn pt-bmapa', title: 'Ver cada objetivo de aprendizaje con las secciones que lo trabajan', onclick: () => { estado.vista = estado.vista === 'mapa' ? 'tarjetas' : 'mapa'; pintar(); } });
  // este buscador filtra las tarjetas por OA; para todo lo demás (moléculas, ejemplos, conceptos) está el de la app, con lo ya escrito
  const enTodo = h('button', { class: 'btn pt-todo', title: `Buscar en toda la app: secciones, ejemplos, elementos y más (${rotulo('buscar')})`, onclick: () => app.abrirBuscador(enTodo, estado.q.trim()) }, h('span', { class: 'pt-lupa', html: IC.lupa }), 'Buscar en todo');
  const barra = h('div', { class: 'pt-filtro' }, seg, buscar, bMapa, enTodo);

  const nombreSeccion = ([id, sub]) => {
    const m = MODOS.find(x => x.id === id);
    const s = m && m.subs ? m.subs.find(x => x.id === sub) : null;
    return m ? { m, sub: s ? s.id : null, nombre: s ? s.nombre : m.nombre, modo: s ? m.nombre : '' } : null;
  };

  function pintarMapa(L) {
    mapa.innerHTML = '';
    if (!L.length) { mapa.append(h('p', { class: 'pt-vacio' }, 'Ningún objetivo coincide. Pruebe con un número (OA 8 a OA 20) o con un tema, por ejemplo “tabla”.')); return; }
    if (!L.some(o => o.id === estado.oa)) estado.oa = L[0].id;
    const izq = h('div', { class: 'mp-oas', role: 'tablist', 'aria-label': 'Objetivos de aprendizaje', 'aria-orientation': 'vertical' });
    pestanasTeclado(izq, 'mp-secs');
    for (const c of CURSOS) {
      const deCurso = L.filter(o => o.curso === c.id);
      if (!deCurso.length) continue;
      izq.append(h('div', { class: 'mp-curso' }, c.nombre));
      for (const o of deCurso) {
        izq.append(h('button', { class: 'mp-oa', role: 'tab', 'aria-selected': String(o.id === estado.oa), onclick: () => { estado.oa = o.id; pintarMapa(L); } },
          h('b', {}, rotuloOA(o)), h('span', {}, o.corto), leer(`ticket:${o.id}`) ? h('small', { class: 'mp-ticket', title: 'Ya guardó un ticket de salida de este objetivo' }, '✓ ticket') : null));
      }
    }
    const o = OAS.find(x => x.id === estado.oa);
    const secs = o.secciones.map(nombreSeccion).filter(Boolean);
    const der = h('div', { class: 'mp-secs', id: 'mp-secs', role: 'tabpanel' },
      h('div', { class: 'mp-cab' },
        h('small', {}, o.num == null ? '8.° básico · Para empezar la unidad' : `${CURSOS.find(c => c.id === o.curso).nombre} · ${o.eje} · ${rotuloOA(o)}`),
        h('b', {}, o.corto), h('p', {}, o.texto),
        h('button', { class: 'btn mp-dar', title: 'Modo docente con las secciones de este objetivo', onclick: () => app.darClase(o.id) }, 'Dar esta clase')),
      h('div', { class: 'mp-lista' }, ...secs.map(x => h('button', { class: 'mp-sec', onclick: () => app.irModo(x.m.id, x.sub) },
        h('span', { class: 'tj-ico', html: x.m.icono }),
        h('span', { class: 'mp-t' }, h('b', {}, x.nombre), x.modo ? h('small', {}, x.modo) : null),
        marcaAvance(claveProgreso(x.m.id, x.sub))))),
    );
    mapa.append(izq, der);
    const sel = izq.querySelector('[aria-selected="true"]');
    requestAnimationFrame(() => { if (sel) izq.scrollTop = Math.max(0, sel.offsetTop - izq.offsetTop - izq.clientHeight / 2); });
  }

  function pintar() {
    const enMapa = estado.vista === 'mapa';
    [...seg.children].forEach((b, i) => b.setAttribute('aria-pressed', String(cursos[i][0] === estado.curso)));
    bMapa.innerHTML = enMapa ? '◀ Volver a las tarjetas' : 'Mapa del currículum';
    bMapa.setAttribute('aria-pressed', String(enMapa));
    const L = buscarOA(estado.q, estado.curso);
    const ids = new Set(L.flatMap(o => o.secciones.map(s => s[0])));
    const q = estado.q.trim();
    let n = 0;
    for (const t of tarjetas) {
      const sinOA = !oasDeModo(t.modo).length; // Desafíos sirve para todo: se muestra salvo que se busque un OA
      const ver = sinOA ? !q : ids.has(t.modo);
      t.el.hidden = !ver; if (ver) n++;
    }
    res.innerHTML = '';
    if (!enMapa && q) {
      if (!L.length) res.append(h('span', { class: 'pt-vacio' }, 'Ningún objetivo coincide. Pruebe con “OA 12” o con un tema.'));
      else res.append(...L.slice(0, 4).map(o => h('button', { class: 'chip', title: 'Ver sus secciones en el mapa', onclick: () => { estado.oa = o.id; estado.vista = 'mapa'; pintar(); } }, h('b', {}, rotuloOA(o)), ` ${o.corto} ›`)));
    }
    res.hidden = !res.children.length;
    cont.hidden = enMapa; mapa.hidden = !enMapa; acciones.hidden = enMapa;
    caja.classList.toggle('en-mapa', enMapa);
    if (enMapa) pintarMapa(L);
    const p = document.getElementById('portada');
    if (p.dataset.vista !== estado.vista) { p.dataset.vista = estado.vista; p.scrollTop = 0; } // cada vista parte desde arriba
    alEncajar();
  }
  return { barra, res, mapa, pintar };
}
