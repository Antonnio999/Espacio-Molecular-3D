// Modo docente (F4 o F2): entrar, salir, elegir la clase y recorrer sus paradas. La pantalla de sala (título, momentos,
// pregunta y «⋯») está en momentos.js; aquí vive la clase: qué secciones tiene y en cuál se va.
import { h, aviso, boton, crearDialogo, abrirDialogo, cerrarDialogo } from './ui.js';
import { escribir, leer } from './almacen.js';
import { CURSOS, OAS, rotuloOA } from './curriculo.js';
import { paradaDe, paradaVecina } from './momentos_calc.js';
import { iniciarMomentos } from './momentos.js';

// ¿las preguntas de cierre deben esperar a “Mostrar respuesta”?
export const respuestaOculta = (app) => !!(app.ajustes && app.ajustes.docente && app.ajustes.ocultarRespuestas !== false);
export const botonMostrar = (alMostrar) => boton('Mostrar respuesta', alMostrar, 'mostrar-resp');

// en los mensajes de “todavía no” se quita la pista
export const sinPista = (app, texto) => (respuestaOculta(app) ? String(texto).replace(/\s*Pista:[\s\S]*$/, '') : texto);

const oasDe = (modo, sub) => OAS.filter((o) => paradaDe(o.secciones, modo, sub) >= 0);

export function iniciarDocente(app) {
  const $ = (id) => document.getElementById(id);
  let oa = leer('ruta-oa', null), pos = -1;
  // ruta de una clase guardada (app.rutaAula): se elige como una más de la lista y nunca pisa la ruta que ya tenía el profesor (H14)
  const aula = () => (app.rutaAula ? app.rutaAula() : null);
  const rotulo = (o) => (o.id === 'preset' ? 'Clase guardada' : rotuloOA(o));
  const ruta = () => (oa === 'preset' && aula()) || OAS.find((o) => o.id === oa) || OAS.find((o) => o.id === '8-12') || OAS[0];
  const recordar = () => { if (oa !== 'preset') escribir('ruta-oa', oa); };

  // dónde queda la sección actual dentro de la clase (si no es parte de ella, se cambia a un objetivo que sí la tenga)
  function ubicar(elegida = false) {
    let i = paradaDe(ruta().secciones, app.modoId, app.subId);
    const otras = i < 0 && !elegida && oa !== 'preset' ? oasDe(app.modoId, app.subId) : [];
    if (otras.length) { oa = otras[0].id; i = paradaDe(otras[0].secciones, app.modoId, app.subId); }
    pos = i;
  }
  function irParada(i) {
    const [m, s] = ruta().secciones[i];
    recordar();
    pos = i;
    app.irModo(m, s);
  }
  // una parada más o una menos, de inmediato (Av Pág pide una segunda pulsación: eso lo cuida momentos.js)
  function paso(d) {
    const i = paradaVecina(ruta().secciones, pos, d);
    if (i < 0) { aviso(d < 0 ? 'Es la primera parada de la clase.' : 'Es la última parada de la clase.', 'info', 2500); return; }
    irParada(i);
  }
  app.clase = {
    actual: () => { const r = ruta(); return { id: r.id, corto: r.corto, rotulo: rotulo(r), secciones: r.secciones, pos }; },
    irParada,
    vecina: (d) => { const i = paradaVecina(ruta().secciones, pos, d); return i < 0 ? null : { i, nombre: app.nombreSeccion(...ruta().secciones[i]) }; },
    elegir(id) { oa = id; recordar(); ubicar(true); pantalla.pintar(); },
  };
  const pantalla = iniciarMomentos(app);

  /* ---------- «Elegir la clase»: al entrar al modo y desde la lista de paradas ---------- */
  const d = crearDialogo('elegirClase', 'Elegir la clase', 'dlg-clase');
  let curso = leer('curso', 'todos'), abierta = null; // abierta: el objetivo cuyas secciones se están viendo
  const fila = (t, detalle, accion, extra = {}) => h('button', { class: 'ec-op', onclick: accion, ...extra }, h('b', {}, t), detalle ? h('small', {}, detalle) : null);
  const irA = (id, i) => { cerrarDialogo(); oa = id; irParada(i); };
  function pintarDialogo() {
    const enSeccion = app.modoId !== 'inicio', partes = [];
    const g = leer('ultimo', null), r = leer('ruta-oa', null), ult = !enSeccion && g && oasDe(g.id, g.sub);
    const deAntes = ult && ult.length ? ult.find((o) => o.id === r) || ult[0] : null;
    const a = aula();
    partes.push(h('div', { class: 'ec-rapidas' },
      enSeccion ? fila(`Seguir en «${app.nombreSeccion(app.modoId, app.subId)}»`, 'La clase parte en esta sección', () => cerrarDialogo(), { 'data-foco': true }) : null,
      deAntes ? fila('Seguir con la última clase', `${rotuloOA(deAntes)} · ${app.nombreSeccion(g.id, g.sub)}`, () => irA(deAntes.id, paradaDe(deAntes.secciones, g.id, g.sub)), { 'data-foco': true }) : null,
      a ? fila('Clase guardada', a.corto, () => irA('preset', 0), { class: 'ec-op ec-guardada' }) : app.hayPresetGuardado && app.hayPresetGuardado() ? fila('Clase guardada', 'Está desactivada: ábrala para activarla', () => { cerrarDialogo(); app.abrirPreset(); }, { class: 'ec-op ec-guardada' }) : null));
    partes.push(h('h3', {}, 'Por objetivo de aprendizaje'), h('div', { class: 'seg', role: 'group', 'aria-label': 'Curso' },
      ...[['todos', 'Todos'], ...CURSOS.map((c) => [c.id, c.nombre])].map(([v, t]) => h('button', { class: 'segb', 'aria-pressed': String(curso === v), onclick: () => { curso = v; abierta = null; pintarDialogo(); } }, t))));
    partes.push(h('div', { class: 'ec-lista' }, ...OAS.filter((o) => curso === 'todos' || o.curso === curso).flatMap((o) => [
      fila(`${rotuloOA(o)} · ${o.corto}`, `${CURSOS.find((c) => c.id === o.curso).nombre} · ${o.secciones.length} paradas`, () => { abierta = abierta === o.id ? null : o.id; pintarDialogo(); }, { 'aria-expanded': String(abierta === o.id), 'data-oa': o.id }),
      abierta === o.id ? h('div', { class: 'ec-paradas', role: 'group', 'aria-label': `Paradas de ${rotuloOA(o)}` }, ...o.secciones.map(([m, s], i) => h('button', { class: 'btn ec-parada', onclick: () => irA(o.id, i) }, h('span', { class: 'ec-n' }, String(i + 1)), app.nombreSeccion(m, s)))) : null,
    ])));
    d.cuerpo.replaceChildren(...partes);
    if (abierta) { const b = d.cuerpo.querySelector(`[data-oa="${abierta}"]`); b.focus({ preventScroll: true }); d.cuerpo.scrollTop = Math.max(0, b.offsetTop - d.cuerpo.offsetTop - 8); }
  }
  d.pie.append(boton('Salir del Modo docente', () => { cerrarDialogo(); poner(false); }), boton('Cerrar', () => cerrarDialogo()));
  app.elegirClase = (origen, id = null) => { app.antesDeVentana(); abierta = id; pintarDialogo(); abrirDialogo(d.el, { origen: origen || document.activeElement }); };

  /* ---------- entrar y salir ---------- */
  function aplicar() {
    const v = !!app.ajustes.docente;
    if (v) ubicar();
    pantalla.aplicar(v);
  }
  function poner(v) {
    if (!!v !== !!app.ajustes.docente) { app.ajustes.docente = !!v; escribir('ajustes', app.ajustes); }
    aplicar();
    if (app.modoId === 'inicio') app.irModo('inicio', app.subId); // el botón de la portada dice si está activado
  }
  app.ponerDocente = poner;
  // F2, F4 y los botones: entra y ofrece la clase; si ya se está adentro, sale
  app.alternarDocente = (origen) => {
    if (app.ajustes.docente && app.modoId !== 'inicio') { poner(false); return; }
    poner(true);
    app.elegirClase(origen);
  };
  // «Dar esta clase», en el mapa del currículum: entra al modo en la primera parada
  app.darClase = (id) => { oa = id; if (!app.ajustes.docente) { app.ajustes.docente = true; escribir('ajustes', app.ajustes); pantalla.aplicar(true); } irParada(0); };
  app.pasoRuta = paso;
  // la clase guardada puede traer su propia ruta: al activarla queda elegida
  app.refrescarRutaAula = (activando = false) => {
    const r = aula();
    if (r && activando) oa = 'preset';
    else if (!r && oa === 'preset') oa = leer('ruta-oa', null);
    if (app.modoId) ubicar(true);
    pantalla.pintar();
  };
  app.alEntrar.push(() => { if (app.ajustes.docente && app.modoId !== 'inicio') ubicar(); pantalla.entrar(); });
  return { aplicar };
}
