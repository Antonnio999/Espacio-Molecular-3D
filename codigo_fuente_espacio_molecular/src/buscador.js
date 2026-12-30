// Buscador de toda la app (1.5.0): Ctrl + K (⌘K en Mac), la lupa o la tecla «/». Se escribe, la primera opción ya está elegida y con Enter se
// llega al lugar exacto: «Enlace covalente» con el agua puesta, la ficha del oro o la palabra en el glosario. Qué se encuentra está en
// indice.js y cómo se compara, en buscador_calc.js. No guarda lo que se busca: lo último se recuerda solo mientras la app está abierta.
import { h, IC, aviso, crearDialogo, abrirDialogo, cerrarDialogo, alBuscar } from './ui.js';
import { rotulo } from './plataforma.js';
import { leer } from './almacen.js';
import { sonido } from './sonido.js';
import { ponerAcceso, acceso } from './accesibilidad.js';
import { abrirAjustes, aplicarTema, guardarAjustes } from './extras.js';
import { prepararCurso } from './sin_internet.js';
import { agregarMoleculaEnVista } from './panel_lab.js';
import { verOA } from './portada_curriculo.js';
import { MODOS } from './modos/index.js';
import { buscador, buscarTodo, entrada, TIPO } from './indice.js';
import { cuantos, mover, recordar } from './buscador_calc.js';

const MAX = 24;
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONO = {
  ejemplo: IC.play, escena: IC.capas, oa: IC.check,
  molecula: svg('<circle cx="8" cy="14" r="4.5"/><circle cx="17.5" cy="7" r="3"/><path d="M11.5 11l3.6-2.3"/>'),
  elemento: svg('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 16V9l4 4 4-4v7"/>'),
  compuesto: svg('<circle cx="8" cy="12" r="4.5"/><circle cx="16" cy="12" r="4.5"/>'),
  concepto: svg('<path d="M6 4h11a1 1 0 0 1 1 1v15H7a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1z"/><path d="M9 8h6M9 11.5h4M5 18a2 2 0 0 1 2-2h11"/>'),
  ajuste: svg('<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>'),
};
const icono = (e) => (e.tipo === 'seccion' && (MODOS.find((m) => m.id === e.va.modo) || {}).icono) || ICONO[e.tipo] || IC.lupa;
// para partir, y cuando no hay nada con lo escrito: tres temas del curso que se eligió en la pantalla de inicio
const TEMAS_DE = {
  8: ['seccion:enlace-covalente', 'seccion:circuitos-circuito', 'seccion:modelos-bohr'],
  '1m': ['seccion:reacciones', 'seccion:nomenclatura-fabrica', 'seccion:estequiometria-mol'],
  todos: ['seccion:enlace-covalente', 'seccion:tabla-tabla3d', 'seccion:reacciones'],
};

export function iniciarBuscador(app) {
  const $ = (id) => document.getElementById(id);
  const d = crearDialogo('buscador', 'Buscar en toda la app', 'dlg-buscador');
  const lista = h('div', { id: 'busLista', class: 'bus-lista', role: 'listbox', 'aria-label': 'Resultados' });
  const caja = h('input', { type: 'search', id: 'busCaja', 'data-foco': '', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'busLista', 'aria-autocomplete': 'list', 'aria-label': 'Buscar en toda la app',
    placeholder: 'Buscar: agua, H₂O, oro, enlace…', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go', oninput: () => pintar() });
  const cuenta = h('p', { class: 'bus-cuenta', role: 'status', 'aria-live': 'polite' }), nada = h('p', { class: 'bus-nada', hidden: true });
  const bPrivado = h('button', { class: 'btn mini bus-privado', 'aria-pressed': 'false', hidden: true, title: 'La sala no ve lo que escribe ni los resultados', onclick: () => { ponerPrivado(!privado); caja.focus(); } }, 'Ocultar lo que escribo');
  const cab = d.caja.querySelector('.dlg-cab');
  cab.replaceChildren(h('span', { class: 'bus-lupa', html: IC.lupa }), caja, cab.querySelector('.dlg-x'));
  d.cuerpo.append(h('div', { class: 'bus-linea' }, cuenta, bPrivado), nada, lista);
  d.pie.append(h('p', { class: 'bus-teclas' }, h('kbd', {}, '↑'), ' ', h('kbd', {}, '↓'), ' elegir  ', h('kbd', {}, 'Enter'), ' abrir  ', h('kbd', {}, 'Esc'), ' cerrar'));

  let visibles = [], i = -1, recientes = [], privado = false;
  const abierto = () => !d.el.hidden, sirve = (e) => !e.si || e.si(app);
  app.conSonido = () => sonido.activo;

  /* ---------- la lista ---------- */
  const fila = (e, k) => h('div', { class: 'bus-op', role: 'option', id: `bus-${k}`, 'aria-selected': 'false', 'data-id': e.id, onclick: () => abrir(e) },
    h('span', { class: 'bus-ico', html: icono(e) }),
    h('span', { class: 'bus-t' }, h('b', {}, e.t, e.f ? h('span', { class: 'fq' }, ` ${e.f}`) : null), h('small', {}, e.d)),
    h('span', { class: 'bus-tipo' }, TIPO[e.tipo]));
  function poner(grupos) {
    visibles = [];
    lista.replaceChildren(...grupos.filter(([, l]) => l.length).map(([t, l]) => h('div', { class: 'bus-g', role: 'group', 'aria-label': t || 'Resultados' },
      t ? h('div', { class: 'bus-gt', 'aria-hidden': 'true' }, t) : null, ...l.map((e) => { visibles.push(e); return fila(e, visibles.length - 1); }))));
    lista.scrollTop = 0;
    caja.setAttribute('aria-expanded', String(visibles.length > 0));
  }
  function elegir(k) {
    const antes = $(`bus-${i}`), ahora = $(`bus-${k}`);
    if (antes) antes.setAttribute('aria-selected', 'false');
    i = ahora ? k : -1;
    if (ahora) { ahora.setAttribute('aria-selected', 'true'); caja.setAttribute('aria-activedescendant', ahora.id); ahora.scrollIntoView({ block: 'nearest' }); } else caja.removeAttribute('aria-activedescendant');
  }
  const sugeridas = () => (TEMAS_DE[leer('curso', 'todos')] || TEMAS_DE.todos).map(entrada).filter(Boolean);
  function pintar() {
    const q = caja.value.trim();
    nada.hidden = true;
    if (!q) {
      cuenta.textContent = '';
      poner([['Lo último que abrió', recientes.filter(sirve)], ['Puede probar con', sugeridas()]]);
      elegir(-1);
      return;
    }
    const r = buscarTodo(q, { max: MAX, filtro: sirve });
    cuenta.textContent = cuantos(r) + (privado && r.total ? '. Enter abre el primero' : '');
    if (!r.total) { nada.hidden = false; nada.textContent = `No hay nada con “${privado ? '•••' : q}”. Revise cómo está escrito o pruebe con otra palabra, una fórmula como H₂O o un OA.`; }
    poner(r.total ? [['', r.l.map((x) => x.e)]] : [['Puede probar con', sugeridas()]]);
    elegir(r.total ? 0 : -1);
  }
  // en la sala: se busca sin que el curso vea lo que se escribe
  function ponerPrivado(v) { privado = v; bPrivado.setAttribute('aria-pressed', String(v)); d.el.classList.toggle('privado', v); if (abierto()) pintar(); }

  /* ---------- llegar ---------- */
  const lectura = (id) => () => ponerAcceso({ lectura: id, fino: {} });
  const HACE = {
    'letra-grande': lectura('grande'), 'letra-espacio': lectura('espacio'), 'letra-comoda': lectura('comoda'), 'letra-normal': lectura('normal'),
    'atomos-senas': () => ponerAcceso({ color: 'senas' }),
    'letreros-todos': () => app.ponerLetreros('todos'), 'letreros-ninguno': () => app.ponerLetreros('ninguno'),
  };
  const ABRE = {
    'sonido-no': () => app.alternarSonido(), 'sonido-si': () => app.alternarSonido(), calma: () => app.calma(!acceso().calma), lamina: () => app.lamina.abrir(), interrogar: () => app.interrogar.alternar(), rayar: () => app.pizarra.alternar(), compartir: () => app.compartir.abrir(), 'pegar-enlace': () => app.compartir.abrir({ pegar: true }), 'preparar-curso': (o) => prepararCurso(o), docente: () => app.alternarDocente(), completa: () => app.pantallaCompleta(), piso: () => $('btnPiso').click(),
    ajustes: () => abrirAjustes(app), ayuda: () => $('btnAyuda').click(), glosario: (o) => app.abrirGlosario(o), cuaderno: (o) => app.abrirCuaderno(o), ticket: (o) => app.abrirTicket(o), guia: (o) => abrirDialogo($('guia'), { origen: o }), 'para-docentes': (o) => app.paraDocentes.abrir(o), preguntas: (o) => app.preguntas.abrir(o), secuencia: (o) => app.secuencia.abrir(o),
    voz: () => { if (app.ajustes.docente) app.momentos.ver('leer'); else app.panelEn('completo'); $('btnEscuchar').click(); },
  };
  const IR = {
    seccion({ modo, sub, haz, momento }) {
      app.irModo(modo, sub);
      if (haz && momento !== undefined && app.ajustes.docente) app.momentos.ir(momento); else if (haz) app.momentos.llegar(haz);
    },
    molecula({ k }) {
      const mundo = app.modoId === 'libre' && app.interaccion.mundo;
      if (mundo) { agregarMoleculaEnVista(app, mundo, k); return; }
      app.extra.irA = (m, alSel) => agregarMoleculaEnVista(app, m, k, alSel); app.irModo('libre');
    },
    elemento({ s }) { app.irModo('tabla', 'tabla3d'); app.ganchos.elemento(s); },
    compuesto({ par }) { app.irModo('nomenclatura', 'fabrica'); app.ganchos.compuesto(...par); },
    concepto({ id }, origen) { app.abrirGlosario(origen, id); },
    oa({ id }) { verOA(id); app.irModo('inicio', 'mapa'); },
    accion({ id }, origen, e) {
      if (id.startsWith('tema-')) { app.ajustes.tema = id.slice(5); guardarAjustes(app); aplicarTema(app, app.ajustes.tema, true); } else if (HACE[id]) HACE[id](); else if (id.startsWith('region:')) { app.leerRegion(+id.slice(7), origen); return; } else if (id.startsWith('aj:')) { abrirAjustes(app, origen, { ir: id.slice(3) }); return; } else { ABRE[id](origen); return; }
      aviso(`Listo: ${e.t}.`, 'ok', 2500);
    },
  };
  app.verMolecula = (k) => IR.molecula({ k });
  function abrir(e) {
    recientes = recordar(recientes, e);
    cerrarDialogo();
    IR[e.va.a](e.va, document.activeElement, e);
  }

  /* ---------- teclado y pantalla ---------- */
  // con la ventana abierta las teclas no llegan al resto de la app; esta es la que las recibe
  function teclas(e) {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.target !== caja) return false;
    if (e.key === 'Enter') { const x = visibles[i]; if (x) abrir(x); return true; }
    if (!/^(ArrowUp|ArrowDown|PageUp|PageDown)$/.test(e.key)) return false;
    elegir(i < 0 && e.key === 'ArrowUp' ? visibles.length - 1 : i < 0 ? 0 : mover(i, visibles.length, e.key));
    return true;
  }
  // el teclado del celular tapa la mitad de la pantalla sin avisarle a la página: se usa solo lo que queda a la vista
  const vv = window.visualViewport;
  const alto = () => { if (!vv) return; d.el.style.setProperty('--bus-alto', `${Math.round(vv.height)}px`); d.el.style.setProperty('--bus-arriba', `${Math.round(vv.offsetTop)}px`); };
  app.abrirBuscador = (origen, texto = '') => {
    if (abierto()) { cerrarDialogo(); return; }
    app.antesDeVentana();
    const a = document.activeElement, desde = [origen, a === document.body ? null : a, $('btnBuscar'), $('btnMenu')].find((b) => b && b.getClientRects && b.getClientRects().length);
    bPrivado.hidden = !app.ajustes.docente;
    if (bPrivado.hidden) privado = false;
    ponerPrivado(privado);
    caja.value = texto;
    if (vv) { alto(); vv.addEventListener('resize', alto); vv.addEventListener('scroll', alto); }
    abrirDialogo(d.el, { origen: desde || a, foco: caja, teclas, alCerrar: () => { if (vv) { vv.removeEventListener('resize', alto); vv.removeEventListener('scroll', alto); } caja.value = ''; lista.replaceChildren(); } });
    cuenta.textContent = ''; nada.hidden = true;
    // la ventana aparece primero; el índice se arma una sola vez, justo después
    setTimeout(() => { if (!abierto()) return; buscador(); if (!visibles.length || !lista.children.length) pintar(); }, 0);
  };
  app.buscador = { entradas: () => buscador().entradas, abrir }; // para las pruebas: recorrer todo lo que se puede abrir
  alBuscar(() => app.abrirBuscador());
  const b = $('btnBuscar');
  b.title = `Buscar en toda la app (${rotulo('buscar')})`;
  // en el celular la lupa vive dentro de «Más», que se cierra al usarla: el foco vuelve a «Más»
  b.addEventListener('click', () => app.abrirBuscador(b.closest('#masCaja') ? $('btnMas') : b));
}
