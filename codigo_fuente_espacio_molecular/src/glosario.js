// Glosario (G): conceptos y habilidades científicas, con búsqueda, filtros y un botón para ver cada cosa en la app.
import { h, boton, segmentado, crearDialogo, abrirDialogo, cerrarDialogo } from './ui.js';
import { OAS, rotuloOA } from './curriculo.js';
import { TERMINOS, ETAPAS, porId, buscarTerminos, inicial } from './glosario_datos.js';

export function iniciarGlosario(app) {
  const d = crearDialogo('glosario', 'Glosario', 'dlg-glosario');
  const f = { curso: 'todos', eje: 'todos', letra: '' };
  const caja = h('input', { type: 'search', class: 'gl-buscar', 'data-foco': '', 'aria-label': 'Buscar en el glosario', placeholder: 'Buscar: enlace iónico, mol, predecir…', autocomplete: 'off', spellcheck: 'false' });
  const curso = segmentado([['todos', 'Todos'], ['8', '8.° básico'], ['1m', '1.° medio']], 'todos', (v) => { f.curso = v; pintar(); }, 'gl-curso');
  const eje = segmentado([['todos', 'Todo'], ['Química', 'Química'], ['Física', 'Física'], ['Habilidad', 'Habilidades']], 'todos', (v) => { f.eje = v; pintar(); }, 'gl-eje');
  const LETRAS = [...new Set(TERMINOS.map((x) => inicial(x.t)))].sort((a, b) => a.localeCompare(b, 'es'));
  const letras = h('div', { class: 'gl-letras', role: 'group', 'aria-label': 'Índice por letra' },
    ...['', ...LETRAS].map((l) => h('button', { class: 'gl-letra', 'data-l': l, 'aria-pressed': String(l === ''), onclick: () => { f.letra = l; pintar(); } }, l || 'A–Z')));
  const cuenta = h('p', { class: 'gl-cuenta', role: 'status', 'aria-live': 'polite' });
  const etapas = h('p', { class: 'gl-etapas', hidden: true }, `Etapas de una investigación: ${ETAPAS.join(' · ')}.`);
  const lista = h('div', { class: 'gl-lista' });

  const nombreOA = (id) => rotuloOA(OAS.find((o) => o.id === id));
  function verTermino(id) {
    const x = porId.get(id);
    f.curso = 'todos'; f.eje = 'todos'; f.letra = '';
    curso.poner('todos'); eje.poner('todos');
    caja.value = x.t;
    pintar();
    d.cuerpo.scrollTop = 0; lista.scrollTop = 0;
    caja.focus();
  }
  function ficha(x) {
    return h('article', { class: 'gl-item', 'data-id': x.id },
      h('header', {}, h('h3', {}, x.t),
        h('span', { class: 'gl-chip', 'data-eje': x.eje }, x.eje === 'Habilidad' ? 'Habilidad científica' : x.eje),
        x.oa ? h('span', { class: 'gl-chip' }, nombreOA(x.oa)) : null),
      h('p', {}, x.def),
      x.ver.length ? h('p', { class: 'gl-ver' }, 'Ver también: ', ...x.ver.map((id) => h('button', { class: 'gl-enlace', onclick: () => verTermino(id) }, porId.get(id).t))) : null,
      h('div', { class: 'acciones' }, app.voz.boton((b) => app.voz.termino(b.closest('.gl-item'), b), 'mini'), ...x.ir.slice(0, 2).map(([m, s]) => boton(`Ver en la app: ${m === 'cuaderno' ? 'Mi cuaderno' : app.nombreSeccion(m, s)}`, () => {
        cerrarDialogo();
        if (m === 'cuaderno') app.abrirCuaderno(); else app.irModo(m, s);
      }, 'mini gl-ir'))));
  }
  function pintar() {
    const l = buscarTerminos(caja.value, f);
    letras.querySelectorAll('.gl-letra').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.l === f.letra)));
    cuenta.textContent = l.length === 1 ? '1 término' : `${l.length} términos`;
    etapas.hidden = f.eje !== 'Habilidad';
    lista.replaceChildren(...(l.length ? l.map(ficha) : [h('p', { class: 'cu-vacio' }, 'No se encontró nada. Pruebe con otra palabra o quite los filtros.')]));
  }
  // al escribir se busca en todo: si había una letra elegida, se quita
  caja.addEventListener('input', () => { f.letra = ''; pintar(); lista.scrollTop = 0; });
  d.cuerpo.append(caja, h('div', { class: 'gl-filtros' }, curso, eje), letras, cuenta, etapas, lista);
  d.pie.append(boton('Cerrar', () => cerrarDialogo(), 'primario'));

  // id: abre con esa palabra a la vista (la pide el buscador)
  app.abrirGlosario = (origen, id) => {
    app.antesDeVentana();
    pintar();
    abrirDialogo(d.el, { origen: origen || document.activeElement });
    if (id) verTermino(id);
  };
}
