// Presets de clase (Fase 9C): el profesor arma, edita, exporta e importa un archivo .json con la ficha de la actividad,
// preguntas propias para el ticket y el cierre, la ruta del aula y listas acotadas de moléculas y compuestos.
// Es una CAPA: nunca modifica los bancos de preguntas, el progreso ni lo que respondieron los estudiantes, y no viene
// activo al abrir la app. Todo lo que viene del archivo se escribe como texto plano (textContent), jamás como HTML.
// El validador (sin página) está en preset_calc.js y lo revisa tools/pruebas/presets.mjs.
import { h, aviso, crearDialogo, abrirDialogo, cerrarDialogo } from './ui.js';
import { leer, escribir, borrar, guardarComo, fechaArchivo } from './almacen.js';
import { OAS, rotuloOA } from './curriculo.js';
import { MODOS } from './modos/index.js';
import { MOLECULAS } from './data/moleculas.js';
import { todos } from './modos/escenas/nomenclatura_calc.js';
import { VERSION_PAGINA } from './novedad.js';
import * as P from './preset_calc.js';
import { resumen, rutaDe } from './secuencia_calc.js';

const CLAVE = 'preset'; // en almacenamiento local: { v, activo, preset, huella, previo }
const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/></svg>';
const recortar = (t, n) => { const l = [...String(t)]; return l.length > n ? `${l.slice(0, n).join('')}…` : String(t); };

/* ---------- catálogo real (se arma la primera vez que hace falta) ---------- */
let CAT = null;
const catalogo = () => CAT || (CAT = P.catalogoDe({
  modos: MODOS, oas: OAS.map((o) => o.id), moleculas: MOLECULAS.map((m) => m.k), compuestos: todos().map((c) => c.formula),
}));
// todas las secciones: { clave: 'modo/sub' (modo/ si no tiene partes), nombre }
const SECCIONES = MODOS.filter((m) => m.id !== 'inicio').flatMap((m) => (m.subs
  ? m.subs.map((s) => ({ clave: `${m.id}/${s.id}`, nombre: `${m.nombre} › ${s.nombre}` }))
  : [{ clave: `${m.id}/`, nombre: m.nombre }]));
const nombreSec = (clave) => (SECCIONES.find((s) => s.clave === clave) || { nombre: clave }).nombre;
const MOLES = MOLECULAS.map((m) => ({ k: m.k, n: m.n, f: m.f })).sort((a, b) => a.n.localeCompare(b.n, 'es'));

export function iniciarPresets(app) {
  const $ = (id) => document.getElementById(id);
  let reg = null; // el preset guardado: { preset (validado y congelado), huella, activo, previo }
  const activo = () => !!(reg && reg.activo);

  /* ---------- guardar y leer (con aviso si no se puede) ---------- */
  const guardarReg = () => {
    if (!reg) { borrar(CLAVE); return true; }
    const ok = escribir(CLAVE, { v: 1, activo: reg.activo, preset: reg.preset, huella: reg.huella, previo: reg.previo });
    if (!ok) aviso('La clase guardada funciona en esta sesión, pero este equipo no permite guardarla: al recargar la página se perderá. Exporte el archivo para conservarlo.', 'alerta', 7000);
    return ok;
  };
  function cargarReg() {
    const g = leer(CLAVE, null);
    if (!g) return;
    let r = null;
    try { r = P.validarPreset(JSON.parse(JSON.stringify(g.preset)), catalogo()); } catch (_) { r = null; }
    if (!r || !r.ok || P.huella(r.preset) !== g.huella) { borrar(CLAVE); aviso('La clase guardada en este equipo ya no era válida y se quitó.', 'info', 5000); return; }
    reg = { preset: r.preset, huella: g.huella, activo: g.activo === true, previo: g.previo && typeof g.previo === 'object' ? g.previo : null };
  }

  /* ---------- ganchos que usan el ticket, el cierre, la ruta y las secciones ---------- */
  const act = () => (activo() ? reg.preset : null);
  app.presetActivo = act;
  app.presetNotas = () => { const p = act(); return p ? p.aula.notas || null : null; }; // las lee solo la ficha «Para docentes»
  app.huellaPreset = () => (activo() ? reg.huella : null);
  app.presetTicket = (oa) => {
    const p = act(), l = p && p.preguntas.ticket[oa];
    return l && l.length ? { preguntas: l.map((q) => P.aPreguntaTicket(q, oa)), modo: p.preguntas.modoTicket } : null;
  };
  app.presetCierre = (clave) => {
    const p = act();
    if (!p) return null;
    const k = Object.keys(p.preguntas.cierre).find((x) => P.claveCierre(x) === P.claveCierre(clave));
    const l = k && p.preguntas.cierre[k];
    return l && l.length ? { preguntas: l.map(P.aPreguntaCierre), modo: p.preguntas.modoCierre } : null;
  };
  app.presetGuion = () => { const p = act(); return (p && p.preguntas.guion) || null; }; // las preguntas que trae la clase para el Modo docente
  app.rutaAula = () => { const p = act(); return p && p.aula.ruta.length ? { id: 'preset', corto: recortar(p.ficha.titulo, 40), secciones: (p.aula.paradas || p.aula.ruta.map((s) => ({ s }))).map(({ s }) => [s[0], s[1]]), paradas: p.aula.paradas || null } : null; };
  app.hayPresetGuardado = () => !!reg && !!reg.preset.aula.ruta.length; // para «Elegir la clase»: guardada, aunque esté desactivada
  app.presetContenido = (lista) => { const p = act(); return p ? p.aula.contenido[lista] || [] : []; };

  /* ---------- chip al comienzo de los botones de vista ---------- */
  const chip = h('button', { id: 'chipPreset', class: 'chip-preset', hidden: true, 'aria-haspopup': 'dialog', onclick: () => abrir('ficha', chip), html: ICONO }, h('span', {}));
  $('vistaCtl').prepend(chip);
  function pintarChip() {
    const p = act();
    chip.hidden = !p;
    if (!p) return;
    chip.querySelector('span').textContent = recortar(p.ficha.titulo, 24);
    chip.title = `Clase guardada: ${p.ficha.titulo}. Toque para ver la consigna.`;
    chip.setAttribute('aria-label', `Clase guardada activa: ${p.ficha.titulo}. Ver la ficha y la consigna`);
  }

  /* ---------- activar y quitar (capa no destructiva) ---------- */
  const docenteActual = () => ({ docente: !!app.ajustes.docente, ocultar: app.ajustes.ocultarRespuestas !== false });
  function restaurarDocente() {
    const pv = reg && reg.previo;
    if (!pv) return;
    app.ajustes.ocultarRespuestas = pv.ocultar !== false;
    escribir('ajustes', app.ajustes);
    if (!!app.ajustes.docente !== !!pv.docente) app.ponerDocente(!!pv.docente);
    reg.previo = null;
  }
  function activar(p, { navegar = true } = {}) {
    if (activo()) restaurarDocente(); // un preset reemplaza al anterior: primero se deja todo como estaba
    const previo = (reg && reg.previo) || docenteActual();
    reg = { preset: p, huella: P.huella(p), activo: true, previo: null };
    const d = p.aula.docente;
    if (d) {
      reg.previo = previo;
      app.ajustes.ocultarRespuestas = d.respuestasOcultas;
      escribir('ajustes', app.ajustes);
      if (d.activo !== !!app.ajustes.docente) app.ponerDocente(d.activo);
    }
    guardarReg();
    efectos(true);
    if (navegar && p.ficha.inicio) app.irModo(p.ficha.inicio[0], p.ficha.inicio[1]);
  }
  function desactivar({ olvidar = false } = {}) {
    if (!reg) return;
    if (reg.activo) restaurarDocente();
    reg.activo = false;
    if (olvidar) reg = null;
    guardarReg();
    efectos(false);
  }
  function efectos(activando) {
    pintarChip();
    if (app.preguntas) app.preguntas.deLaClase(activando);
    if (app.reiniciarTicket) app.reiniciarTicket();
    if (app.refrescarRutaAula) app.refrescarRutaAula(activando);
  }

  /* =====================================================================================================
     El diálogo: inicio · ficha · editor · confirmar
     ===================================================================================================== */
  const d = crearDialogo('preset', 'Clase guardada', 'dlg-preset');
  const estado = h('p', { class: 'dlg-estado', role: 'status', 'aria-live': 'polite' });
  const lista = h('ul', { class: 'pr-msgs', 'aria-label': 'Mensajes de la clase guardada', hidden: true });
  const entrada = h('input', { type: 'file', id: 'presetArchivo', accept: '.json,application/json', hidden: true, 'aria-label': 'Archivo de la clase guardada' });
  d.caja.append(entrada);
  let origenDlg = null, borrador = null;

  const decir = (t = '', tipo = 'ok') => { estado.textContent = t; estado.dataset.tipo = tipo; };
  // errores y avisos del validador: { campo, codigo, mensaje } → texto plano, con el nombre que usa la app («clase guardada»)
  const LEIDO = {
    json: 'El archivo no es una clase guardada válida (JSON con errores).', raiz: 'La clase guardada debe ser un objeto JSON.',
    formato: 'Este archivo no es una clase guardada de Espacio Molecular 3D.', version_nueva: 'La clase es de una versión más nueva de la app. Actualice la app.',
  };
  const leido = (e) => LEIDO[e.codigo] || e.mensaje;
  function mensajes(errores = [], avisos = []) {
    lista.replaceChildren(
      ...errores.map((e) => h('li', { class: 'pr-error', 'data-codigo': e.codigo }, e.campo ? `${e.campo}: ${leido(e)}` : leido(e))),
      ...avisos.map((e) => h('li', { class: 'pr-aviso', 'data-codigo': e.codigo }, leido(e))));
    lista.hidden = !lista.children.length;
  }
  // replaceChildren(null) escribiría la palabra «null»: aquí lo que no hay se descarta
  const llenar = (el, ...x) => el.replaceChildren(...x.flat().filter(Boolean));
  const btn = (texto, accion, clase = '') => h('button', { class: `btn ${clase}`.trim(), onclick: accion }, texto);
  const fila = (...x) => h('div', { class: 'pr-fila' }, ...x);

  function abrir(vista = 'inicio', origen) {
    app.antesDeVentana();
    origenDlg = origen || document.activeElement;
    decir(''); mensajes();
    mostrar(vista);
    abrirDialogo(d.el, { origen: origenDlg });
  }
  app.abrirPreset = (origen) => abrir('inicio', origen);
  function mostrar(vista, dato) {
    d.caja.dataset.vista = vista;
    ({ inicio: vistaInicio, ficha: vistaFicha, editor: vistaEditor, confirmar: vistaConfirmar })[vista](dato);
  }
  const cerrar = btn('Cerrar', () => cerrarDialogo());

  /* ----- ficha de solo lectura (la del chip) ----- */
  function datosFicha(p) {
    const f = p.ficha;
    return h('div', { class: 'pr-ficha' },
      h('h3', {}, f.titulo),
      f.curso || f.autor ? h('p', { class: 'ptxt suave' }, [f.curso, f.autor ? `Autor: ${f.autor}` : ''].filter(Boolean).join(' · ')) : null,
      f.consigna ? h('p', { class: 'pr-consigna' }, f.consigna) : h('p', { class: 'ptxt suave' }, 'Esta clase no trae consigna.'),
      h('p', { class: 'ptxt suave' }, `Empieza en: ${f.inicio ? nombreSec(f.inicio.join('/')) : 'la portada'}.`));
  }
  function vistaFicha() {
    const p = act();
    if (!p) { mostrar('inicio'); return; }
    llenar(d.cuerpo, datosFicha(p), estado, lista);
    llenar(d.pie, 
      p.ficha.inicio ? btn('Ir a la sección de inicio', () => { cerrarDialogo(); app.irModo(p.ficha.inicio[0], p.ficha.inicio[1]); }, 'primario') : null,
      btn('Administrar la clase guardada', () => mostrar('inicio')), cerrar);
  }

  /* ----- inicio ----- */
  function vistaInicio() {
    const p = reg && reg.preset;
    const partes = [];
    if (p) {
      partes.push(h('p', { class: 'pr-estado-p', 'data-activo': String(activo()) }, activo() ? 'Clase guardada activa' : 'Clase desactivada (guardada en este equipo)'));
      partes.push(datosFicha(p));
      const q = (o) => Object.values(o).reduce((s, l) => s + l.length, 0);
      partes.push(h('p', { class: 'ptxt suave' },
        `Preguntas: ${q(p.preguntas.ticket)} para el ticket (${p.preguntas.modoTicket}) y ${q(p.preguntas.cierre)} de cierre (${p.preguntas.modoCierre}) · ${p.aula.paradas ? `secuencia de ${resumen(p.aula.paradas)}` : `ruta de ${p.aula.ruta.length} secciones`}.`));
    } else {
      partes.push(h('p', { class: 'ptxt' }, 'No hay ninguna clase guardada activa: la app se ve y funciona como siempre.'));
      partes.push(h('p', { class: 'ptxt suave' }, 'Una clase guardada es un archivo con la ficha de una actividad, preguntas propias para el ticket y el cierre, una ruta de secciones y listas de moléculas y compuestos. Cargarla no borra nada: puede volver a los valores por defecto cuando quiera.'));
    }
    llenar(d.cuerpo, ...partes, estado, lista);
    llenar(d.pie, 
      btn('Crear una nueva', () => { borrador = nuevoBorrador(); mostrar('editor'); }),
      btn('Importar…', () => entrada.click()),
      p ? btn('Editar', () => { borrador = aBorrador(p); mostrar('editor'); }) : null,
      p ? btn('Exportar…', () => exportar()) : null,
      p ? (activo() ? btn('Desactivar', () => { desactivar(); decir('Clase desactivada. Sigue guardada: puede activarla de nuevo.'); mostrar('inicio'); })
        : btn('Activar', () => { activar(p); decir(`Se activó «${p.ficha.titulo}».`); mostrar('inicio'); }, 'primario')) : null,
      p || hayEdicion() ? btn('Volver a los valores por defecto', () => mostrar('confirmar'), 'pr-peligro') : null,
      cerrar);
  }
  const hayEdicion = () => !!(app.hayEdicionLibre && app.hayEdicionLibre());

  /* ----- “Volver a los valores por defecto”: pide confirmación y no borra respuestas de estudiantes ----- */
  function vistaConfirmar() {
    const p = reg && reg.preset;
    const msg = p ? `Se quitará la clase guardada «${p.ficha.titulo}». Las respuestas de sus estudiantes no se borran.` : 'Se deshará lo que editó en esta sesión. Las respuestas de sus estudiantes no se borran.';
    llenar(d.cuerpo, h('p', { class: 'pr-confirma', role: 'alert' }, msg),
      h('p', { class: 'ptxt suave' }, 'La edición de datos de las secciones también vuelve a lo de siempre. Si quiere conservar la clase, exporte antes el archivo.'), estado, lista);
    llenar(d.pie, 
      btn('Sí, volver a los valores por defecto', () => {
        desactivar({ olvidar: true });
        if (app.revertirEdicionLibre) app.revertirEdicionLibre();
        mostrar('inicio'); decir('Todo quedó con los valores por defecto.');
      }, 'primario pr-peligro'),
      btn('Cancelar', () => mostrar('inicio')));
  }

  /* ----- importar ----- */
  function procesar(texto, nombre) {
    const r = P.leerArchivo(texto, catalogo());
    if (!r.ok) {
      mostrar('inicio');
      decir(`No se cargó «${recortar(nombre, 40)}»: el archivo no es válido.`, 'alerta');
      mensajes(r.errores, r.avisos);
      return;
    }
    const habia = activo();
    activar(r.preset);
    mostrar('inicio');
    decir(`${habia ? 'Se reemplazó la clase anterior. ' : ''}Se cargó y activó «${r.preset.ficha.titulo}».`);
    mensajes([], r.avisos);
  }
  entrada.addEventListener('change', () => {
    const f = entrada.files && entrada.files[0];
    entrada.value = '';
    if (!f) return;
    // un archivo demasiado grande ni se lee
    if (f.size > P.LIMITES.bytes) {
      mostrar('inicio');
      decir(`No se cargó «${recortar(f.name, 40)}»: el archivo no es válido.`, 'alerta');
      mensajes([{ campo: '', codigo: 'tamano', mensaje: `El archivo pesa ${Math.ceil(f.size / 1024)} KB; el máximo es ${P.LIMITES.bytes / 1024} KB.` }]);
      return;
    }
    const lector = new FileReader();
    lector.onload = () => procesar(String(lector.result), f.name);
    lector.onerror = () => { mostrar('inicio'); decir('No se pudo leer el archivo.', 'alerta'); };
    lector.readAsText(f);
  });

  /* ----- exportar ----- */
  async function exportar({ sinNotas = false } = {}) {
    let p = reg && reg.preset;
    if (!p) return null;
    if (sinNotas && p.aula.paradas) p = { ...p, aula: { ...p.aula, paradas: p.aula.paradas.map(({ nota, ...q }) => q) } };
    const texto = P.serializarPreset(p, { app: VERSION_PAGINA, ahora: new Date().toISOString().slice(0, 19) });
    const r = await guardarComo(`${P.nombreBase(p).replace(/^Preset · /, 'Clase · ')} ${fechaArchivo()}.json`, texto, 'application/json', '.json', 'Clase guardada');
    const conNotas = p.aula.paradas && p.aula.paradas.some((q) => q.nota) ? ' El archivo lleva sus notas de cada paso: téngalo en cuenta si lo va a entregar.' : '';
    const dice = r === 'dialogo' ? 'Clase guardada.' : r === 'descarga' ? 'Clase guardada en la carpeta Descargas.' : '';
    if (dice) decir(dice + conNotas);
    return dice ? dice + conNotas : null;
  }

  /* ----- la secuencia con tiempos (secuencia.js) vive dentro de la clase guardada: es el mismo archivo, con sus pasos ----- */
  app.claseMia = {
    leer: () => (reg ? { titulo: reg.preset.ficha.titulo, guion: !!reg.preset.preguntas.guion, paradas: (reg.preset.aula.paradas || []).map((p) => ({ ...p, s: p.s.slice() })), activa: reg.activo } : null),
    /** Guarda los pasos sin tocar lo demás de la clase. Devuelve null o el motivo por el que no se pudo */
    poner({ titulo, paradas }) {
      const c = aCrudo(reg ? aBorrador(reg.preset) : nuevoBorrador());
      c.ficha.titulo = String(titulo || '').trim() || 'Mi clase';
      if (paradas.length || (reg && reg.preset.aula.paradas)) c.aula.ruta = rutaDe(paradas); // si solo tenía una ruta, no se pierde por abrir el armador
      c.aula.paradas = paradas;
      const r = P.validarPreset(c, catalogo());
      if (!r.ok) return r.errores[0].mensaje;
      reg = { activo: false, previo: null, ...reg, preset: r.preset, huella: P.huella(r.preset) };
      guardarReg(); pintarChip();
      if (reg.activo && app.refrescarRutaAula) app.refrescarRutaAula();
      return null;
    },
    activar: () => { if (reg && !reg.activo) activar(reg.preset, { navegar: false }); },
    /** Pone o quita (null) el guion de preguntas dentro de la clase. Devuelve null o el motivo por el que no se pudo */
    ponerGuion(guion) {
      if (!reg) return 'No hay una clase guardada.';
      const r = P.validarPreset(aCrudo({ ...aBorrador(reg.preset), guion }), catalogo());
      if (!r.ok) return r.errores[0].mensaje;
      if (new TextEncoder().encode(P.serializarPreset(r.preset)).length > P.LIMITES.bytes) return 'Son demasiadas preguntas para el archivo de la clase. Guárdelas en un archivo aparte.';
      reg = { ...reg, preset: r.preset, huella: P.huella(r.preset) };
      guardarReg(); pintarChip();
      return null;
    },
    exportar,
  };

  /* =====================================================================================================
     El editor
     ===================================================================================================== */
  const nuevoBorrador = () => ({ titulo: '', curso: '', consigna: '', autor: '', inicio: '', modoTicket: 'agregar', modoCierre: 'agregar', ticket: {}, cierre: {}, ruta: [],
    docente: { usar: false, activo: true, ocultas: true }, libre: [], nomen: [], notas: null });
  const copiaP = (l) => l.map((q) => ({ q: q.q, op: q.op.slice(), ok: q.ok, por: q.por || '' }));
  const mapaP = (o) => Object.fromEntries(Object.entries(o).map(([k, l]) => [k, copiaP(l)]));
  function aBorrador(p) {
    const dc = p.aula.docente;
    return { titulo: p.ficha.titulo, curso: p.ficha.curso, consigna: p.ficha.consigna, autor: p.ficha.autor, inicio: p.ficha.inicio ? p.ficha.inicio.join('/') : '',
      modoTicket: p.preguntas.modoTicket, modoCierre: p.preguntas.modoCierre, ticket: mapaP(p.preguntas.ticket), cierre: mapaP(p.preguntas.cierre),
      paradas: p.aula.paradas || null, guion: p.preguntas.guion || null, ruta: p.aula.ruta.map((s) => s.join('/')), docente: { usar: !!dc, activo: dc ? dc.activo : true, ocultas: dc ? dc.respuestasOcultas : true },
      libre: p.aula.contenido.libre.slice(), nomen: p.aula.contenido.nomenclatura.slice(), notas: p.aula.notas ? { ...p.aula.notas } : null };
  }
  // del borrador al objeto que lee el validador (el mismo que tiene el archivo .json)
  function aCrudo(b) {
    const lleno = (o) => Object.fromEntries(Object.entries(o).filter(([, l]) => l.length));
    return JSON.parse(JSON.stringify({
      formato: P.FORMATO, version: P.VERSION_ESQUEMA,
      ficha: { titulo: b.titulo, curso: b.curso, consigna: b.consigna, autor: b.autor, inicio: b.inicio || undefined },
      preguntas: { modoTicket: b.modoTicket, ticket: lleno(b.ticket), modoCierre: b.modoCierre, cierre: lleno(b.cierre), guion: b.guion || undefined },
      aula: { ruta: b.ruta, paradas: b.paradas || undefined, docente: b.docente.usar ? { activo: b.docente.activo, respuestasOcultas: b.docente.ocultas } : undefined, contenido: { libre: b.libre, nomenclatura: b.nomen }, notas: b.notas || undefined },
    }));
  }

  let uid = 0;
  const campo = (rotulo, el, ayuda) => h('label', { class: 'pr-campo' }, h('span', {}, rotulo), el, ayuda ? h('small', {}, ayuda) : null);
  const texto = (b, k, max, extra = {}) => { const i = h('input', { type: 'text', maxlength: String(max), autocomplete: 'off', spellcheck: 'false', ...extra }); i.value = b[k]; i.addEventListener('input', () => { b[k] = i.value; }); return i; };
  const opciones = (items, valor, alCambiar, vacio) => {
    const s = h('select', {}, vacio ? h('option', { value: '' }, vacio) : null, ...items.map(([v, t]) => h('option', { value: v }, t)));
    s.value = valor; s.addEventListener('change', () => alCambiar(s.value)); return s;
  };
  const seg2 = (b, k, v1, v2) => {
    const grupo = h('div', { class: 'pr-modo', role: 'group' });
    const bs = [[v1[0], v1[1]], [v2[0], v2[1]]].map(([v, t]) => h('button', { class: 'segb', 'aria-pressed': String(b[k] === v), onclick: () => { b[k] = v; bs.forEach((x, i) => x.setAttribute('aria-pressed', String(b[k] === [v1, v2][i][0]))); } }, t));
    grupo.append(...bs); return grupo;
  };
  const bloque = (titulo, ...hijos) => h('details', { class: 'pr-sec', open: true }, h('summary', {}, titulo), h('div', { class: 'pr-sec-c' }, ...hijos));

  // preguntas de una lista (se modifica la lista tal cual): enunciado, 2 a 5 alternativas, la correcta y el “por qué”
  function editorPreguntas(l, max) {
    const cont = h('div', { class: 'pr-preguntas' });
    const grupoId = ++uid;
    function pintar() {
      cont.replaceChildren(...l.map((q, i) => {
        const nombre = `pr-ok-${grupoId}-${i}`;
        const enun = h('textarea', { rows: '2', maxlength: String(P.LIMITES.pregunta), 'aria-label': `Pregunta ${i + 1}` }); enun.value = q.q;
        enun.addEventListener('input', () => { q.q = enun.value; });
        const alts = q.op.map((o, k) => {
          const r = h('input', { type: 'radio', name: nombre, 'aria-label': `La alternativa ${k + 1} es la correcta` }); r.checked = q.ok === k;
          r.addEventListener('change', () => { q.ok = k; });
          const t = h('input', { type: 'text', maxlength: String(P.LIMITES.opcion), autocomplete: 'off', 'aria-label': `Alternativa ${k + 1} de la pregunta ${i + 1}` }); t.value = o;
          t.addEventListener('input', () => { q.op[k] = t.value; });
          return h('div', { class: 'pr-alt' }, r, t, q.op.length > P.LIMITES.opcionesMin ? h('button', { class: 'btn pr-mini', 'aria-label': `Quitar la alternativa ${k + 1}`, onclick: () => { q.op.splice(k, 1); q.ok = q.ok === k ? 0 : q.ok > k ? q.ok - 1 : q.ok; pintar(); } }, '✕') : null);
        });
        const por = h('input', { type: 'text', maxlength: String(P.LIMITES.por), autocomplete: 'off', 'aria-label': `Por qué, pregunta ${i + 1}` }); por.value = q.por || '';
        por.addEventListener('input', () => { q.por = por.value; });
        return h('fieldset', { class: 'pr-preg' }, h('legend', {}, `Pregunta ${i + 1}`), enun,
          h('p', { class: 'ptxt suave' }, 'Alternativas (marque la correcta):'), ...alts,
          q.op.length < P.LIMITES.opcionesMax ? h('button', { class: 'btn pr-mini', onclick: () => { q.op.push(''); pintar(); } }, 'Agregar alternativa') : null,
          campo('Por qué (se muestra al responder)', por),
          h('button', { class: 'btn pr-mini', onclick: () => { l.splice(i, 1); pintar(); } }, 'Quitar esta pregunta'));
      }),
      l.length < max ? h('button', { class: 'btn', onclick: () => { l.push({ q: '', op: ['', ''], ok: 0, por: '' }); pintar(); } }, 'Agregar pregunta') : h('p', { class: 'ptxt suave' }, `Máximo ${max} preguntas.`));
    }
    pintar();
    return cont;
  }
  // un conjunto de listas elegidas por una clave (OA o sección)
  function porClave(b, k, claves, max, etiqueta) {
    const zona = h('div', {});
    let sel = claves[0][0];
    const cuenta = h('small', { class: 'pr-cuenta' });
    function pintar() {
      const l = (b[k][sel] = b[k][sel] || []);
      zona.replaceChildren(editorPreguntas(l, max));
      cuenta.textContent = `${Object.values(b[k]).reduce((s, x) => s + x.length, 0)} pregunta(s) en total`;
    }
    const s = opciones(claves, sel, (v) => { sel = v; pintar(); });
    s.setAttribute('aria-label', etiqueta);
    pintar();
    return h('div', {}, s, cuenta, zona);
  }
  function editorRuta(b) {
    const cont = h('div', { class: 'pr-ruta' });
    const sel = opciones(SECCIONES.map((s) => [s.clave, s.nombre]), SECCIONES[0].clave, () => {}); sel.setAttribute('aria-label', 'Sección para agregar a la ruta');
    function pintar() {
      cont.replaceChildren(...b.ruta.map((c, i) => h('div', { class: 'pr-ruta-i' }, h('span', {}, `${i + 1}. ${nombreSec(c)}`),
        h('button', { class: 'btn pr-mini', 'aria-label': `Subir ${nombreSec(c)}`, disabled: i === 0, onclick: () => { [b.ruta[i - 1], b.ruta[i]] = [b.ruta[i], b.ruta[i - 1]]; pintar(); } }, '↑'),
        h('button', { class: 'btn pr-mini', 'aria-label': `Bajar ${nombreSec(c)}`, disabled: i === b.ruta.length - 1, onclick: () => { [b.ruta[i + 1], b.ruta[i]] = [b.ruta[i], b.ruta[i + 1]]; pintar(); } }, '↓'),
        h('button', { class: 'btn pr-mini', 'aria-label': `Quitar ${nombreSec(c)}`, onclick: () => { b.ruta.splice(i, 1); pintar(); } }, '✕'))));
    }
    pintar();
    const agregar = btn('Agregar a la ruta', () => {
      if (b.ruta.length >= P.LIMITES.ruta) { decir(`La ruta puede tener hasta ${P.LIMITES.ruta} secciones.`, 'alerta'); return; }
      if (b.ruta.includes(sel.value)) { decir('Esa sección ya está en la ruta.', 'alerta'); return; }
      decir(''); b.ruta.push(sel.value); pintar();
    });
    return h('div', {}, h('p', { class: 'ptxt suave' }, 'Con el Modo docente, Re Pág y Av Pág recorren estas secciones en este orden. No cambia la ruta que usted ya tenía guardada.'), cont, fila(sel, agregar));
  }
  // lista de ids con fichas que se quitan (moléculas o compuestos)
  function editorLista(b, k, { entrada: crearEntrada, max, vacio }) {
    const cont = h('div', { class: 'pr-fichas' });
    const pintar = () => cont.replaceChildren(...(b[k].length ? b[k].map((x, i) => h('span', { class: 'pr-ficha-i' }, crearEntrada.nombre(x), h('button', { class: 'pr-x', 'aria-label': `Quitar ${x}`, onclick: () => { b[k].splice(i, 1); pintar(); } }, '✕'))) : [h('small', { class: 'ptxt suave' }, vacio)]));
    pintar();
    const poner = (x) => {
      if (!x) return;
      if (b[k].includes(x)) { decir('Ya está en la lista.', 'alerta'); return; }
      if (b[k].length >= max) { decir(`La lista puede tener hasta ${max} elementos.`, 'alerta'); return; }
      decir(''); b[k].push(x); pintar();
    };
    return h('div', {}, cont, crearEntrada.control(poner));
  }

  function vistaEditor() {
    const b = borrador;
    const ficha = bloque('Ficha de la actividad',
      campo('Título (obligatorio)', texto(b, 'titulo', P.LIMITES.titulo, { 'data-foco': '', id: 'prTitulo' })),
      campo('Curso', texto(b, 'curso', P.LIMITES.curso)),
      campo('Consigna para los estudiantes', (() => { const t = h('textarea', { rows: '4', maxlength: String(P.LIMITES.consigna), id: 'prConsigna' }); t.value = b.consigna; t.addEventListener('input', () => { b.consigna = t.value; }); return t; })()),
      campo('Autor', texto(b, 'autor', P.LIMITES.autor)),
      campo('Sección de inicio', opciones(SECCIONES.map((s) => [s.clave, s.nombre]), b.inicio, (v) => { b.inicio = v; }, 'La portada (sin sección de inicio)')));
    const ticket = bloque('Preguntas para el ticket de salida',
      h('p', { class: 'ptxt suave' }, 'Elija el objetivo de aprendizaje y escriba sus preguntas. Se suman a las de la app o las reemplazan.'),
      seg2(b, 'modoTicket', ['agregar', 'Agregar a las de la app'], ['reemplazar', 'Reemplazar las de la app (mínimo 2 por objetivo)']),
      porClave(b, 'ticket', OAS.map((o) => [o.id, `${rotuloOA(o)} · ${o.corto}`]), P.LIMITES.preguntasPorOA, 'Objetivo de aprendizaje del ticket'));
    const cierre = bloque('Preguntas de cierre de una sección',
      h('p', { class: 'ptxt suave' }, 'Salen en la sección que elija, después de su pregunta. Sus respuestas no cuentan en el avance.'),
      seg2(b, 'modoCierre', ['agregar', 'Agregar a las de la sección'], ['reemplazar', 'Reemplazar las de la sección']),
      porClave(b, 'cierre', P.CIERRES.map((c) => [c, nombreSec(c)]), P.LIMITES.preguntasPorSeccion, 'Sección de la pregunta de cierre'));
    // con una secuencia, la ruta sale de sus pasos: se edita allá, para no tener dos listas distintas de lo mismo
    const ruta = b.paradas ? bloque('Secuencia de clase', h('p', { class: 'ptxt' }, resumen(b.paradas)), h('p', { class: 'ptxt suave' }, 'Los pasos y sus minutos se cambian en «Secuencia de clase». Lo que edite aquí y no haya guardado se pierde al ir.'), fila(btn('Editar la secuencia', () => app.secuencia.abrir()))) : bloque('Ruta del aula', editorRuta(b));
    const doc = bloque('Modo docente', (() => {
      const uso = h('input', { type: 'checkbox', id: 'prDocUsar' }); uso.checked = b.docente.usar;
      const sub = h('div', { class: 'pr-docente', hidden: !b.docente.usar });
      const a = h('input', { type: 'checkbox' }); a.checked = b.docente.activo; a.addEventListener('change', () => { b.docente.activo = a.checked; });
      const o = h('input', { type: 'checkbox' }); o.checked = b.docente.ocultas; o.addEventListener('change', () => { b.docente.ocultas = o.checked; });
      sub.append(h('label', {}, a, ' Activar el Modo docente al cargar esta clase'), h('label', {}, o, ' Ocultar las respuestas hasta que se pidan'));
      uso.addEventListener('change', () => { b.docente.usar = uso.checked; sub.hidden = !uso.checked; });
      return h('div', {}, h('label', {}, uso, ' Esta clase configura el Modo docente'), sub);
    })());
    const libre = bloque('Moléculas del Laboratorio libre',
      h('p', { class: 'ptxt suave' }, 'Quedan a mano en «Moléculas de la clase», arriba de la biblioteca.'),
      editorLista(b, 'libre', { max: P.LIMITES.contenidoPorLista, vacio: 'Ninguna: se usa solo la biblioteca de siempre.', entrada: {
        nombre: (k) => { const m = MOLES.find((x) => x.k === k); return m ? `${m.n} (${m.f})` : k; },
        control: (poner) => { const s = opciones(MOLES.map((m) => [m.k, `${m.n} (${m.f})`]), MOLES[0].k, () => {}); s.setAttribute('aria-label', 'Molécula para agregar'); return fila(s, btn('Agregar molécula', () => poner(s.value))); } } }));
    const nomen = bloque('Compuestos de Nomenclatura',
      h('p', { class: 'ptxt suave' }, 'Escriba la fórmula (por ejemplo NaCl o Ca(OH)2). Se practican en «Practicar nombres», en el nivel «De la clase».'),
      editorLista(b, 'nomen', { max: P.LIMITES.contenidoPorLista, vacio: 'Ninguno.', entrada: {
        nombre: (f) => f,
        control: (poner) => {
          const i = h('input', { type: 'text', maxlength: String(P.LIMITES.idTexto), autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Fórmula del compuesto', placeholder: 'NaCl' });
          const ok = () => { const f = i.value.trim(); if (!f) return; if (!catalogo().compuesto(f)) { decir(`«${recortar(f, 20)}» no está en Nomenclatura. Use el formato Ca(OH)2, con mayúsculas como en la fórmula.`, 'alerta'); return; } poner(f); i.value = ''; };
          i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); ok(); } });
          return fila(i, btn('Agregar compuesto', ok));
        } } }));
    // las notas propias van solo si se marcan: el mismo archivo puede llegar a los estudiantes
    const traia = b.notas || {}, mias = app.paraDocentes.notas(), todas = { ...traia, ...mias }, cuantas = Object.keys(todas).length;
    const llevar = h('input', { type: 'checkbox', id: 'prNotas', disabled: cuantas ? null : '' }); llevar.checked = !!b.notas;
    llevar.addEventListener('change', () => { b.notas = llevar.checked ? todas : null; });
    if (b.notas) b.notas = todas;
    const notas = bloque('Mis notas de «Para docentes»',
      h('label', {}, llevar, ` Llevar en este archivo lo que escribí en «Lo vi en mi curso» (${cuantas === 1 ? '1 nota' : `${cuantas} notas`})`),
      h('p', { class: 'ptxt suave' }, cuantas ? 'Quien reciba el archivo podrá leerlas. No las marque si lo va a entregar a los estudiantes, y no escriba nombres.' : 'Todavía no hay notas. Se escriben en la ficha «Para docentes» de cada sección.'));
    llenar(d.cuerpo, ficha, ticket, cierre, ruta, doc, libre, nomen, notas, estado, lista);
    llenar(d.pie, 
      btn('Guardar y activar', () => {
        const r = P.validarPreset(aCrudo(borrador), catalogo());
        if (!r.ok) { decir('Revise los datos: la clase todavía no se puede guardar.', 'alerta'); mensajes(r.errores, r.avisos); d.cuerpo.scrollTop = d.cuerpo.scrollHeight; return; }
        const habia = activo();
        activar(r.preset);
        mostrar('inicio');
        decir(`${habia ? 'Se actualizó' : 'Se activó'} «${r.preset.ficha.titulo}».`);
        mensajes([], r.avisos);
      }, 'primario'),
      btn('Cancelar', () => { decir(''); mensajes(); mostrar('inicio'); }));
    decir(''); mensajes();
  }

  /* ---------- arranque: nada activo, salvo lo que ya estaba guardado en este equipo ---------- */
  cargarReg();
  if (activo()) { pintarChip(); if (app.refrescarRutaAula) app.refrescarRutaAula(true); }
  return {
    activo,
    detalle: () => (activo() ? `Activo: ${recortar(reg.preset.ficha.titulo, 30)}` : reg ? 'Desactivado: se puede volver a activar' : 'Ficha, preguntas y ruta de la clase'),
  };
}
