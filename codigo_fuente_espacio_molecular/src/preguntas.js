// «Preguntas para el curso» (1.6.0): elegir, ordenar, editar y agregar las preguntas que se proyectan en el Modo docente.
// Lo que se proyecta (una sola a la vez) está en momentos.js; aquí viven los guiones guardados y la ventana donde se preparan.
// Las reglas, sin página, están en preguntas_calc.js, y el banco de la app, en preguntas/. Todo queda en este equipo («em3d-preguntas»).
// La respuesta esperada no aparece nunca en la lista, y en la sala (o con «Interrogar») se edita solo después de pedirla: la pantalla puede
// estar proyectada.
import { h, boton, crearDialogo, abrirDialogo, cerrarDialogo, notaEstado, IC } from './ui.js';
import { leer, escribir, borrar, guardarComo, fechaArchivo } from './almacen.js';
import { MODOS } from './modos/index.js';
import { MOMENTOS } from './momentos_datos.js';
import { claveSeccion, resolverPregunta } from './momentos_calc.js';
import { BANCO } from './ticket_datos.js';
import { seccion } from './preset_calc.js';
import { VERSION_PAGINA } from './novedad.js';
import { PREGUNTAS } from './preguntas/banco.js';
import * as C from './preguntas_calc.js';

const CLAVE = 'preguntas', PAGINA = 8;
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const OJO = svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'), OJO_NO = svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><path d="M4 20 20 4"/>');
const SECCIONES = MODOS.filter((m) => m.id !== 'inicio').map((m) => [m, (m.subs || [{ id: null, nombre: m.nombre }]).map((s) => [claveSeccion(m.id, s.id), s.nombre]).filter(([k]) => MOMENTOS[k])]).filter(([, l]) => l.length);
const CUALES = [['todas', 'Todas'], ['clase', 'Las que se proyectan'], ['escondidas', 'Escondidas'], ['mias', 'Mías o cambiadas']];

export function iniciarPreguntas(app) {
  const existe = (k) => !!MOMENTOS[k], nombreDe = (k) => app.nombreSeccion(...seccion(k));
  const aqui = () => { const k = app.modoId && app.modoId !== 'inicio' ? claveSeccion(app.modoId, app.subId) : ''; return existe(k) ? k : ''; };
  let libro = C.libroLimpio(leer(CLAVE, null), existe);

  /* ---------- el guion en uso ---------- */
  const suyo = () => libro.l.find((g) => g.id === libro.activo) || null;
  const enUso = () => (libro.activo === 'clase' ? app.presetGuion() : suyo()); // null: las de la app, tal como vienen
  const banco = new Map(), delBanco = (k) => { if (!banco.has(k)) banco.set(k, C.deBanco(k, PREGUNTAS[k])); return banco.get(k); };
  // la pregunta de siempre de algunas secciones vive en su escena: solo se puede leer con la sección abierta
  const original = (k) => (k === aqui() ? app.momentos.original() : resolverPregunta(MOMENTOS[k].p, { ticket: BANCO }));
  const base = (k, o = original(k)) => [C.deApp(o) || { id: 'app', t: 'abierta', e: 'explorar', q: '' }, ...delBanco(k)];
  const lista = (k, o) => C.listaDe(base(k, o), (enUso() || { s: {} }).s[k]);
  /** Las que se proyectan en una sección, en su orden. o: la de siempre, tal como la entrega la escena */
  function activas(k, o) {
    return lista(k, o).filter((x) => x.on && (x.q || (x.id === 'app' && o))).map((x) => (x.id === 'app' && !x.editada ? { ...o, id: 'app', t: x.t, ok: x.ok } : C.aProyectar(x, o ? o.en : 1)));
  }
  /** Para la hoja impresa de la secuencia: la que parte en esa sección. undefined: la de siempre */
  const primera = (k) => { const x = existe(k) ? lista(k).find((y) => y.on) : null; return existe(k) && (!x || x.id !== 'app' || x.editada) ? (x && x.q) || null : undefined; };
  function guardar() {
    let ok = true;
    if (!libro.l.length && !libro.activo) borrar(CLAVE); else ok = escribir(CLAVE, libro);
    if (!ok) decir('Este equipo no permite guardar más. Guarde su guion en un archivo para no perderlo.', 'alerta');
    return ok;
  }
  /** La clase guardada se activó o se soltó: si trae preguntas, mandan mientras esté activa */
  function deLaClase(activando = false) {
    if (app.presetGuion()) { if (activando && libro.activo !== 'clase') { if (suyo()) libro.previo = libro.activo; else delete libro.previo; libro.activo = 'clase'; guardar(); } } else if (libro.activo === 'clase') { libro.activo = libro.previo || null; delete libro.previo; guardar(); }
    app.momentos.preguntasAlDia();
  }
  // las de la app y las de la clase no se tocan: el primer cambio hace una copia propia
  let antes = null; // lo que había, para «Deshacer»
  function cambiar(k, f) {
    let g = suyo(), copia = '';
    if (!g) {
      const c = enUso(); g = C.guionNuevo(libro, c ? `${c.nombre} (copia)` : 'Mis preguntas', c ? c.s : {});
      if (!g) { decir(`Puede tener hasta ${C.LIMITES.guiones} guiones. Borre uno para seguir.`, 'alerta'); return null; }
      libro.l.push(g); libro.activo = g.id; copia = ` Se creó el guion «${g.nombre}»; las de la app siguen igual.`;
    }
    antes = { g: g.id, k, s: g.s[k] ? JSON.parse(JSON.stringify(g.s[k])) : null };
    const b = base(k), r = C.guardable(b, f(C.entradasDe(b, g.s[k])));
    if (r) g.s[k] = r; else delete g.s[k];
    guardar(); app.momentos.preguntasAlDia();
    return { copia };
  }

  /* =====================================================================================================
     La ventana
     ===================================================================================================== */
  let d = null, nota, bUndo, bVer, zLista, zEditar, sGuion, zMas, sSec, iTexto, sTipo, sCuales, total, ol, bMas, bNueva, archivo;
  let k = '', hasta = PAGINA, e = null; // k: sección que se mira ('' es toda la app); e: la que se edita
  const f = { texto: '', tipo: '', cuales: 'todas' };
  function decir(t = '', tipo = 'ok', undo = false) { if (!nota) return; nota.textContent = t; nota.dataset.tipo = tipo; nota.hidden = !t; bUndo.hidden = !undo; }
  const filtrando = () => !!(f.texto.trim() || f.tipo || f.cuales !== 'todas');
  const vistas = () => (k ? [k] : Object.keys(MOMENTOS)).flatMap((s) => C.filtrar(lista(s), f).map((x) => ({ s, x })));
  const ico = (que, dib, rot, hace, extra = {}) => h('button', { class: 'btn sec-ico', 'data-que': que, title: rot, 'aria-label': rot, html: dib, onclick: hace, ...extra });
  const corto = (t) => ([...t].length > 40 ? `${[...t].slice(0, 38).join('')}…` : t);
  const enfocar = (s, id, que) => { const li = [...ol.children].find((x) => x.dataset.s === s && x.dataset.id === id), b = li && [li.querySelector(`[data-que="${que}"]`), li.querySelector('[data-que="edita"]')].find((x) => x && !x.disabled); (b || bNueva).focus({ preventScroll: true }); if (li) li.scrollIntoView({ block: 'nearest' }); };

  function fila({ s, x }, n, i, l) {
    const q = corto(x.q), ids = l.map((y) => y.x.id), haz = (g, dice, que) => () => { const r = cambiar(s, g); if (!r) return; pintar(); enfocar(s, x.id, que); decir(dice + r.copia, 'ok', true); };
    return h('li', { class: `pg-p${x.on ? '' : ' pg-no'}`, 'data-id': x.id, 'data-s': s },
      h('span', { class: 'pg-n', 'aria-hidden': 'true' }, k && x.on ? String(n) : '–'),
      h('div', { class: 'pg-c' }, h('p', {}, x.q), h('small', {}, [k ? '' : nombreDe(s), C.nombreTipo(x.t), C.nombreEtapa(x.e), x.propia ? 'Mía' : x.editada ? 'Cambiada' : '', x.on ? '' : 'Escondida'].filter(Boolean).join(' · '))),
      h('div', { class: 'pg-b' },
        ico('ojo', x.on ? OJO : OJO_NO, x.on ? `Esconder «${q}»` : `Proyectar «${q}»`, haz((t) => C.mostrar(t, x.id, !x.on), x.on ? 'Escondida: no se proyecta.' : 'Vuelve a proyectarse.', 'ojo'), { 'aria-pressed': String(x.on) }),
        k ? ico('sube', IC.arriba, `Subir «${q}»`, haz((t) => C.mover(t, x.id, -1, ids), 'Subió un lugar.', 'sube'), { disabled: i === 0 }) : null,
        k ? ico('baja', IC.abajo, `Bajar «${q}»`, haz((t) => C.mover(t, x.id, 1, ids), 'Bajó un lugar.', 'baja'), { disabled: i === l.length - 1 }) : null,
        ico('edita', IC.lapiz, `Editar «${q}»`, () => editar(s, x.id))));
  }
  function pintar() {
    if (!d || d.el.hidden) return;
    pintarGuion();
    zLista.hidden = !!e; zEditar.hidden = !e; bVer.hidden = !!e || !aqui();
    if (e) return;
    const l = vistas(), van = k ? lista(k).filter((x) => x.on && x.q) : null, lugar = new Map(van ? van.map((x, i) => [x.id, i + 1]) : []);
    total.textContent = k ? `${van.length === 1 ? 'Se proyecta 1 pregunta' : `Se proyectan ${van.length} preguntas`}, de a una y en este orden${filtrando() ? ` · ${l.length} con este filtro` : ''}.` : `${l.length} ${l.length === 1 ? 'pregunta' : 'preguntas'}${filtrando() ? ' con este filtro' : ' en toda la app'}.`;
    ol.replaceChildren(...l.slice(0, hasta).map((y, i) => fila(y, lugar.get(y.x.id), i, l)));
    if (!l.length) ol.append(h('li', { class: 'pg-nada' }, filtrando() ? 'No hay preguntas con ese filtro.' : 'Todavía no hay preguntas aquí.'));
    const quedan = l.length - hasta; bMas.hidden = quedan <= 0; bMas.textContent = `Ver ${Math.min(PAGINA, quedan)} más (quedan ${quedan})`;
    bNueva.hidden = !k;
  }

  /* ---------- el guion: elegir, guardar, abrir ---------- */
  function pintarGuion() {
    const c = app.presetGuion(), g = suyo(), clase = app.claseMia.leer(), uso = enUso();
    sGuion.replaceChildren(h('option', { value: '' }, 'Preguntas de la app'), ...(c ? [h('option', { value: 'clase' }, `De la clase guardada: ${c.nombre}`)] : []), ...libro.l.map((y) => h('option', { value: y.id }, y.nombre)));
    sGuion.value = uso ? libro.activo : '';
    const dos = (t, seguro, hace, id) => h('button', { class: 'btn', id, onclick: (ev) => { const b = ev.currentTarget; if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = seguro; return; } hace(); } }, t);
    const nom = g ? h('input', { type: 'text', id: 'pgNombre', maxlength: String(C.LIMITES.nombre), autocomplete: 'off' }) : null;
    if (nom) { nom.value = g.nombre; nom.addEventListener('change', () => { const t = nom.value.replace(/\s+/g, ' ').trim(); if (t) g.nombre = t; nom.value = g.nombre; guardar(); const o = [...sGuion.options].find((y) => y.value === g.id); if (o) o.textContent = g.nombre; decir('Nombre cambiado.'); }); }
    zMas.replaceChildren(
      nom ? h('label', { class: 'pg-campo' }, h('span', {}, 'Nombre del guion'), nom) : h('p', { class: 'ptxt suave' }, 'Las preguntas de la app no se borran ni se pisan. Al cambiar algo se crea un guion suyo.'),
      h('div', { class: 'sec-fila' },
        h('button', { class: 'btn', id: 'pgNuevo', onclick: () => crear('Mis preguntas', {}, 'Guion nuevo') }, 'Nuevo guion'),
        uso ? h('button', { class: 'btn', id: 'pgCopia', onclick: () => crear(`${uso.nombre} (copia)`, uso.s, 'Copia lista') }, 'Hacer una copia') : null,
        uso ? h('button', { class: 'btn', id: 'pgGuardar', onclick: exportar }, 'Guardar en un archivo') : null,
        h('button', { class: 'btn', id: 'pgAbrir', onclick: () => archivo.click() }, 'Abrir un archivo'),
        g && clase ? h('button', { class: 'btn', id: 'pgClase', onclick: () => { const m = app.claseMia.ponerGuion({ nombre: g.nombre, s: g.s }); pintarGuion(); decir(m || `La clase guardada «${clase.titulo}» ahora lleva estas preguntas, también en su archivo.${clase.activa ? '' : ' Se proyectan cuando la clase está activada.'}`, m ? 'alerta' : 'ok'); } }, 'Ponerlas en mi clase guardada') : null,
        clase && clase.guion ? h('button', { class: 'btn', id: 'pgClaseNo', onclick: () => { const m = app.claseMia.ponerGuion(null); deLaClase(); pintar(); decir(m || 'La clase guardada ya no lleva preguntas para proyectar.', m ? 'alerta' : 'ok'); } }, 'Quitarlas de mi clase guardada') : null,
        g && k && g.s[k] ? h('button', { class: 'btn', id: 'pgOriginales', onclick: () => { const r = cambiar(k, () => C.entradasDe(base(k))); if (r) { pintar(); decir('Esta escena volvió a las preguntas de la app.', 'ok', true); } } }, 'Volver esta escena a las originales') : null,
        g ? dos('Borrar el guion', `¿Borrar «${corto(g.nombre)}»? Toque otra vez`, () => { libro.l = libro.l.filter((y) => y !== g); libro.activo = null; antes = null; guardar(); app.momentos.preguntasAlDia(); pintar(); sGuion.focus({ preventScroll: true }); decir('Guion borrado. Están las preguntas de la app.'); }, 'pgBorrar') : null));
  }
  function usar(id) { libro.activo = id || null; antes = null; guardar(); app.momentos.preguntasAlDia(); hasta = PAGINA; pintar(); decir(id ? `En uso: «${enUso().nombre}».` : 'En uso: las preguntas de la app.'); }
  function crear(nombre, s, dice) {
    const g = C.guionNuevo(libro, nombre, s); if (!g) { decir(`Puede tener hasta ${C.LIMITES.guiones} guiones. Borre uno para seguir.`, 'alerta'); return false; }
    libro.l.push(g); usar(g.id); decir(`${dice}: «${g.nombre}».`); return true;
  }
  async function exportar() {
    const g = enUso(), r = await guardarComo(`Preguntas · ${g.nombre} ${fechaArchivo()}.json`, C.serializarGuion(g, { app: VERSION_PAGINA, ahora: new Date().toISOString().slice(0, 19) }), 'application/json', '.json', 'Guion de preguntas');
    if (r) decir(`${r === 'dialogo' ? 'Archivo guardado' : 'Archivo guardado en la carpeta Descargas'}. Lleva también las respuestas esperadas.`);
  }
  function abrirTexto(t, nombre) {
    const r = C.leerGuion(t, existe);
    if (!r.ok) { decir(`No se abrió «${corto(nombre)}». ${r.error}`, 'alerta'); return; }
    if (!crear(r.guion.nombre, r.guion.s, 'Guion abierto')) return;
    const n = C.contar(r.guion.s); decir(`Guion abierto: «${suyo().nombre}», con ${n.propias} ${n.propias === 1 ? 'pregunta propia' : 'preguntas propias'} y ${n.cambiadas} ${n.cambiadas === 1 ? 'cambiada' : 'cambiadas'}. ${r.avisos.slice(0, 2).join(' ')}`.trim(), r.avisos.length ? 'alerta' : 'ok');
  }
  function leerArchivo() {
    const a = archivo.files && archivo.files[0]; archivo.value = ''; if (!a) return;
    if (a.size > C.LIMITES.bytes) { decir(`No se abrió «${corto(a.name)}». Pesa ${Math.ceil(a.size / 1024)} KB y el máximo es ${C.LIMITES.bytes / 1024} KB.`, 'alerta'); return; }
    const l = new FileReader(); l.onload = () => abrirTexto(String(l.result), a.name); l.onerror = () => decir('No se pudo leer el archivo.', 'alerta'); l.readAsText(a);
  }

  /* ---------- escribir una pregunta ---------- */
  const enPublico = () => !!app.ajustes.docente || !!(app.interrogar && app.interrogar.activo);
  function editar(s, id = null) {
    const x = id ? lista(s).find((y) => y.id === id) : null; if (id && !x) return;
    e = { s, id, propia: !x || x.propia, editada: !!x && x.editada, ver: !x || !enPublico(), t: x ? x.t : 'abierta', e: x ? x.e : 'comprender', q: x ? x.q : '', op: x && x.op ? x.op.slice() : ['', '', ''], ok: x && x.op ? x.ok : 0, v: x ? !!x.v : true, r: (x && x.r) || '', p: (x && x.p) || '' };
    pintar(); formulario(); decir(); zEditar.querySelector('#pgQ').focus({ preventScroll: true }); d.cuerpo.scrollTop = 0;
  }
  function formulario() {
    const campo = (rot, el, ayuda) => h('label', { class: 'pg-campo' }, h('span', {}, rot), el, ayuda ? h('small', {}, ayuda) : null);
    const elige = (id, l, v, hace) => { const s = h('select', { id }, ...l.map(([x, t]) => h('option', { value: String(x) }, t))); s.value = String(v); s.addEventListener('change', () => hace(s.value)); return s; };
    const area = (id, que, max, filas, ayuda) => { const a = h('textarea', { id, rows: String(filas), maxlength: String(max), placeholder: ayuda || '' }); a.value = e[que]; a.addEventListener('input', () => { e[que] = a.value; }); return a; };
    const pista = h('input', { type: 'text', id: 'pgP', maxlength: String(C.LIMITES.pista), autocomplete: 'off' }); pista.value = e.p; pista.addEventListener('input', () => { e.p = pista.value; });
    const letras = () => e.op.map((t, i) => [i, `${C.LETRAS[i]}. ${corto(t.trim() || '(vacía)')}`]);
    const alternativas = e.t !== 'alternativas' ? null : h('fieldset', { class: 'pg-ops' }, h('legend', {}, 'Alternativas'),
      ...e.op.map((t, i) => { const a = h('input', { type: 'text', maxlength: String(C.LIMITES.opcion), autocomplete: 'off', 'aria-label': `Alternativa ${C.LETRAS[i]}`, 'data-op': String(i) }); a.value = t; a.addEventListener('input', () => { e.op[i] = a.value; const o = zEditar.querySelector(`#pgOk option[value="${i}"]`); if (o) o.textContent = letras()[i][1]; }); return h('div', { class: 'pg-op' }, h('b', { 'aria-hidden': 'true' }, C.LETRAS[i]), a); }),
      e.op.length < C.LIMITES.opcionesMax ? h('button', { class: 'btn mini', id: 'pgOtraOp', onclick: () => { e.op.push(''); formulario(); zEditar.querySelector(`[data-op="${e.op.length - 1}"]`).focus({ preventScroll: true }); } }, 'Agregar alternativa') : null, h('small', {}, 'Las que queden vacías no se guardan.'));
    // la respuesta esperada: en la sala, tapada hasta pedirla
    const respuesta = e.ver ? h('div', { class: 'pg-resp', id: 'pgResp' },
      e.t === 'alternativas' ? campo('Alternativa correcta', elige('pgOk', letras(), e.ok, (v) => { e.ok = +v; })) : e.t === 'vf' ? campo('La afirmación es', elige('pgV', [[true, 'Verdadera'], [false, 'Falsa']], e.v, (v) => { e.v = v === 'true'; })) : null,
      campo(e.t === 'alternativas' || e.t === 'vf' ? 'Por qué' : 'Respuesta esperada', area('pgR', 'r', C.LIMITES.respuesta, 3), 'En la sala no aparece hasta tocar «Mostrar respuesta».'))
      : h('div', { class: 'pg-resp pg-tapada' }, h('p', { class: 'ptxt' }, 'La respuesta está escondida por si la pantalla se ve en la sala.'), h('button', { class: 'btn', id: 'pgVerR', onclick: () => { e.ver = true; formulario(); zEditar.querySelector('#pgResp :is(select, textarea)').focus({ preventScroll: true }); } }, 'Ver y editar la respuesta'));
    const originalDe = !e.propia && base(e.s).find((x) => x.id === e.id);
    zEditar.replaceChildren(h('h3', {}, e.id ? (e.propia ? 'Editar mi pregunta' : 'Editar la pregunta') : 'Nueva pregunta', h('small', {}, nombreDe(e.s))),
      h('div', { class: 'pg-dos' }, campo('Tipo de respuesta', elige('pgT', C.TIPOS.map(([t, n]) => [t, n]), e.t, (v) => { e.t = v; formulario(); zEditar.querySelector('#pgT').focus({ preventScroll: true }); })), campo('Para', elige('pgE', C.ETAPAS, e.e, (v) => { e.e = v; }))),
      campo(e.t === 'vf' ? 'Afirmación' : 'Pregunta', area('pgQ', 'q', C.LIMITES.pregunta, 3, e.t === 'vf' ? 'Escriba una frase que sea verdadera o falsa' : 'Escríbala como se la haría al curso')),
      alternativas || '', campo('Pista (opcional)', pista), respuesta,
      h('div', { class: 'sec-fila pg-acc' }, h('button', { class: 'btn primario', id: 'pgListo', onclick: () => terminar(false) }, 'Guardar'), e.id ? null : h('button', { class: 'btn', id: 'pgOtra', onclick: () => terminar(true) }, 'Guardar y agregar otra'), h('button', { class: 'btn', id: 'pgCancelar', onclick: () => volver() }, 'Cancelar'),
        e.editada && originalDe ? h('button', { class: 'btn', id: 'pgOriginal', onclick: () => { const { s, id } = e, r = cambiar(s, (t) => C.restaurar(t, id)); if (r) { volver(); decir('Volvió a la pregunta original.', 'ok', true); } } }, 'Volver a la original') : null,
        e.id && e.propia ? h('button', { class: 'btn', id: 'pgEliminar', onclick: () => { const { s, id } = e, r = cambiar(s, (t) => C.quitar(t, id)); if (r) { volver(); decir('Pregunta eliminada.', 'ok', true); bUndo.focus({ preventScroll: true }); } } }, 'Eliminar') : null));
  }
  function volver() { const a = e; e = null; zEditar.replaceChildren(); pintar(); if (a) { if (a.id) enfocar(a.s, a.id, 'edita'); else bNueva.focus({ preventScroll: true }); } }
  const CAMPO = { q: '#pgQ', op: '[data-op="0"]', ok: '#pgOk' };
  function terminar(otra) {
    const v = C.validarPregunta(e);
    if (!v.ok) { if (v.campo === 'ok' && !e.ver) { e.ver = true; formulario(); } decir(v.error, 'alerta'); const c = zEditar.querySelector(CAMPO[v.campo]); if (c) c.focus({ preventScroll: true }); return; }
    const { s, id } = e; let nuevo = id, r;
    if (id) { const o = C.esPropia(id) ? null : C.validarPregunta(base(s).find((x) => x.id === id)); r = cambiar(s, (t) => (o && o.ok && JSON.stringify(o.x) === JSON.stringify(v.x) ? C.restaurar(t, id) : C.editar(t, id, v.x))); } else {
      r = cambiar(s, (t) => { const y = C.agregar(t, v.x); nuevo = y.id; return y.entradas; });
      if (r && !nuevo) { decir(`Una escena puede tener hasta ${C.LIMITES.porSeccion} preguntas.`, 'alerta'); return; }
    }
    if (!r) return;
    if (otra) { const { t, e: etapa } = e; editar(s); Object.assign(e, { t, e: etapa }); formulario(); zEditar.querySelector('#pgQ').focus({ preventScroll: true }); decir(`Guardada al final de la lista. Escriba la siguiente.${r.copia}`); return; }
    e = { s, id: nuevo }; if (!id && filtrando()) { Object.assign(f, { texto: '', tipo: '', cuales: 'todas' }); iTexto.value = sTipo.value = ''; sCuales.value = 'todas'; }
    if (!id) hasta = Math.max(hasta, Math.ceil(lista(s).length / PAGINA) * PAGINA);
    volver(); decir(`${id ? 'Pregunta guardada.' : 'Pregunta agregada al final de la lista.'}${r.copia}`, 'ok', true);
  }

  /* ---------- abrir ---------- */
  function armar() {
    d = crearDialogo('pregDocente', 'Preguntas para el curso', 'dlg-sec dlg-pg');
    nota = notaEstado('sec-estado'); total = h('p', { class: 'pg-total', role: 'status' }); ol = h('ol', { class: 'pg-lista', 'aria-label': 'Preguntas' });
    bUndo = h('button', { class: 'btn mini', id: 'pgDeshacer', hidden: true, onclick: () => { const g = antes && libro.l.find((y) => y.id === antes.g); if (g) { if (antes.s) g.s[antes.k] = antes.s; else delete g.s[antes.k]; guardar(); app.momentos.preguntasAlDia(); } antes = null; pintar(); decir('Deshecho.'); bNueva.focus({ preventScroll: true }); } }, 'Deshacer');
    const cambia = (el, que, ev = 'change') => { el.addEventListener(ev, () => { f[que] = el.value; hasta = PAGINA; pintar(); }); return el; };
    sGuion = h('select', { id: 'pgGuion' }); sGuion.addEventListener('change', () => usar(sGuion.value));
    sSec = h('select', { id: 'pgSec', 'aria-label': 'Escena' }, h('option', { value: '' }, 'Toda la app'), ...SECCIONES.map(([m, l]) => h('optgroup', { label: m.nombre }, ...l.map(([v, n]) => h('option', { value: v }, n))))); sSec.addEventListener('change', () => { k = sSec.value; hasta = PAGINA; decir(); pintar(); });
    iTexto = cambia(h('input', { type: 'search', id: 'pgTexto', placeholder: 'Buscar una pregunta', 'aria-label': 'Buscar una pregunta', autocomplete: 'off', maxlength: '60' }), 'texto', 'input');
    sTipo = cambia(h('select', { id: 'pgTipo', 'aria-label': 'Tipo de respuesta' }, h('option', { value: '' }, 'Todos los tipos'), ...C.TIPOS.map(([t, n]) => h('option', { value: t }, n))), 'tipo');
    sCuales = cambia(h('select', { id: 'pgCuales', 'aria-label': 'Cuáles se muestran' }, ...CUALES.map(([v, n]) => h('option', { value: v }, n))), 'cuales');
    zMas = h('div', { class: 'pg-mas-c' }); archivo = h('input', { type: 'file', id: 'pgArchivo', accept: '.json,application/json', hidden: true, 'aria-label': 'Archivo con un guion de preguntas' }); archivo.addEventListener('change', leerArchivo);
    bMas = boton('', () => { const n = hasta; hasta += PAGINA; pintar(); const li = ol.children[n]; if (li) li.querySelector('button').focus({ preventScroll: true }); }); bNueva = h('button', { class: 'btn primario', id: 'pgNueva', onclick: () => editar(k) }, '+ Agregar una pregunta');
    zLista = h('div', { class: 'pg-z' }, h('div', { class: 'pg-guion' }, h('label', { class: 'pg-campo' }, h('span', {}, 'Guion en uso'), sGuion), h('details', { class: 'pg-mas' }, h('summary', {}, 'Guardar, abrir y más'), zMas), archivo),
      h('div', { class: 'pg-busca', role: 'search' }, sSec, iTexto, sTipo, sCuales), total, ol, h('div', { class: 'sec-fila' }, bNueva, bMas));
    zEditar = h('div', { class: 'pg-z pg-editar', hidden: true });
    bVer = h('button', { class: 'btn', id: 'pgProyectar', onclick: () => { cerrarDialogo(); if (!app.ajustes.docente) app.ponerDocente(true); app.momentos.pregunta(true); } }, 'Proyectar');
    d.cuerpo.append(zLista, zEditar); d.pie.append(nota, bUndo, bVer, boton('Cerrar', () => cerrarDialogo()));
  }
  /** id: abre directo esa pregunta de la escena, para editarla */
  function abrir(origen, { id = null } = {}) {
    if (!d) armar();
    app.antesDeVentana(); if (app.voz) app.voz.detener();
    e = null; antes = null; hasta = PAGINA; Object.assign(f, { texto: '', tipo: '', cuales: 'todas' }); iTexto.value = sTipo.value = ''; sCuales.value = 'todas'; k = sSec.value = aqui();
    abrirDialogo(d.el, { origen: origen || document.activeElement, foco: sGuion, alCerrar: () => { e = null; ol.replaceChildren(); zEditar.replaceChildren(); zMas.replaceChildren(); decir(); app.despertar(); } });
    decir(); pintar(); if (id && k) editar(k, id);
  }
  app.preguntas = { abrir, activas, primera, deLaClase, abrirTexto, secciones: () => Object.keys(MOMENTOS), estado: () => ({ activo: libro.activo, guiones: libro.l.map((g) => ({ id: g.id, nombre: g.nombre, ...C.contar(g.s) })), lista: aqui() ? lista(aqui()).map(({ r, ...x }) => x) : [] }) };
}
