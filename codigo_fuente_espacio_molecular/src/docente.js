// Modo docente (F4 o F2): entrar, salir, elegir la clase y recorrer sus paradas. La pantalla de sala (título, momentos,
// pregunta y «⋯») está en momentos.js; aquí vive la clase: qué secciones tiene y en cuál se va.
import { h, aviso, boton, crearDialogo, abrirDialogo, cerrarDialogo } from './ui.js';
import { escribir, leer } from './almacen.js';
import { CURSOS, OAS, rotuloOA } from './curriculo.js';
import { paradaDe, paradaVecina } from './momentos_calc.js';
import { iniciarMomentos } from './momentos.js';
import { esFijo, resumen } from './secuencia_calc.js';

// ¿las preguntas de cierre deben esperar a “Mostrar respuesta”?
export const respuestaOculta = (app) => !!(app.ajustes && app.ajustes.docente && app.ajustes.ocultarRespuestas !== false);
export const botonMostrar = (alMostrar) => boton('Mostrar respuesta', alMostrar, 'mostrar-resp');

// en los mensajes de “todavía no” se quita la pista
export const sinPista = (app, texto) => (respuestaOculta(app) ? String(texto).replace(/\s*Pista:[\s\S]*$/, '') : texto);

const oasDe = (modo, sub) => OAS.filter((o) => paradaDe(o.secciones, modo, sub) >= 0);

export function iniciarDocente(app) {
  const $ = (id) => document.getElementById(id);
  let oa = leer('ruta-oa', null), pos = -1;
  let dada = null; // la secuencia de una ficha 5E: { corto, secciones, paradas }. No toca la clase guardada del docente
  // ruta de una clase guardada (app.rutaAula): se elige como una más de la lista y nunca pisa la ruta que ya tenía el profesor (H14)
  const aula = () => (app.rutaAula ? app.rutaAula() : null);
  const rotulo = (o) => (o.id === 'preset' ? 'Clase guardada' : o.id === 'ficha' ? 'Clase de la ficha' : rotuloOA(o));
  const ruta = () => (oa === 'preset' && aula()) || (oa === 'ficha' && dada) || OAS.find((o) => o.id === oa) || OAS.find((o) => o.id === '8-12') || OAS[0];
  const recordar = () => { if (oa !== 'preset' && oa !== 'ficha') escribir('ruta-oa', oa); };
  const conPasos = () => ruta().paradas || null; // secuencia con tiempos: sus pasos pueden repetir la sección, así que manda el número del paso

  // dónde queda la sección actual dentro de la clase (si no es parte de ella, se cambia a un objetivo que sí la tenga)
  function ubicar(elegida = false) {
    const p = conPasos();
    if (p) { if (pos < 0 || pos >= p.length) pos = Math.max(0, paradaDe(ruta().secciones, app.modoId, app.subId)); return; } // si se va a mirar otra sección, el paso no se pierde
    let i = paradaDe(ruta().secciones, app.modoId, app.subId);
    const otras = i < 0 && !elegida && oa !== 'preset' && oa !== 'ficha' ? oasDe(app.modoId, app.subId) : [];
    if (otras.length) { oa = otras[0].id; i = paradaDe(otras[0].secciones, app.modoId, app.subId); }
    pos = i;
  }
  function irParada(i) {
    const [m, s] = ruta().secciones[i];
    recordar();
    pos = i;
    if (conPasos()) llegarAPaso(conPasos()[i], i); else app.irModo(m, s);
  }
  const aqui = ([m, s]) => app.modoId === m && (!s || app.subId === s);
  // un paso deja la escena como dice: su vista exacta, su momento o solo la sección. Si ya está así, no se toca
  function llegarAPaso(p, i) {
    app.secuencia.enPaso(i);
    if (app.interrogar.activo && !p.itr) app.interrogar.poner(false);
    if (p.e) app.estado.abrir(p.e);
    else {
      // al partir, la sección se abre limpia. Donde el primer momento es una acción (echar litio al agua) la escena espera, igual que siempre
      const llega = !aqui(p.s) || (p.m && app.momentos.estado().i < 0);
      if (llega) app.irModo(p.s[0], p.s[1]);
      if (p.m && app.momentos.estado().i !== p.m - 1 && !(llega && p.m === 1)) app.momentos.ir(p.m - 1);
    }
    if (p.itr) app.interrogar.poner(true);
    pantalla.pintar();
  }
  // una parada más o una menos, de inmediato (Av Pág pide una segunda pulsación: eso lo cuida momentos.js)
  function paso(d) {
    const i = paradaVecina(ruta().secciones, pos, d);
    if (i < 0) { aviso(app.clase.tope(d), 'info', 2500); return; }
    irParada(i);
  }
  app.clase = {
    actual: () => { const r = ruta(); return { id: r.id, corto: r.corto, rotulo: rotulo(r), secciones: r.secciones, paradas: r.paradas || null, pos }; },
    irParada,
    vecina: (d) => { const i = paradaVecina(ruta().secciones, pos, d), p = conPasos(); return i < 0 ? null : { i, nombre: p ? `${app.clase.titulo(p[i])}, ${p[i].min} min` : app.nombreSeccion(...ruta().secciones[i]) }; },
    titulo: (p) => p.t || app.nombreSeccion(...p.s),
    tope: (d) => (conPasos() ? (d < 0 ? 'Es el primer paso de la clase.' : 'Es el último paso de la clase.') : d < 0 ? 'Es la primera parada de la clase.' : 'Es la última parada de la clase.'),
    /** Mientras se ve la sección del paso y el paso dice qué mostrar, Av Pág pasa al paso siguiente */
    fija: () => { const p = conPasos(), q = p && p[pos]; return esFijo(q) && aqui(q.s) && !(q.m && app.momentos.estado().i < 0); },
    /** Da una secuencia: la de una ficha ({ corto, paradas }) o la guardada (null). Parte en el paso i */
    dar(sec, i = 0) {
      dada = sec ? { id: 'ficha', corto: sec.corto, paradas: sec.paradas, secciones: sec.paradas.map((p) => p.s) } : null;
      oa = sec ? 'ficha' : 'preset'; pos = i;
      if (!app.ajustes.docente) { app.ajustes.docente = true; escribir('ajustes', app.ajustes); pantalla.aplicar(true); }
      irParada(i);
    },
    /** Al abrir la app en plena clase: queda en su paso, sin mover la escena */
    retomar(sec, i) { dada = sec ? { id: 'ficha', corto: sec.corto, paradas: sec.paradas, secciones: sec.paradas.map((p) => p.s) } : dada; oa = sec ? 'ficha' : 'preset'; pos = i; pantalla.pintar(); },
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
    const seguir = app.secuencia ? app.secuencia.porSeguir() : null;
    partes.push(h('div', { class: 'ec-rapidas' },
      seguir ? fila(`Seguir la clase «${seguir.corto}»`, seguir.detalle, () => { cerrarDialogo(); seguir.ir(); }, { class: 'ec-op ec-seguir', 'data-foco': enSeccion ? null : true }) : null,
      enSeccion ? fila(`Seguir en «${app.nombreSeccion(app.modoId, app.subId)}»`, 'La clase parte en esta sección', () => cerrarDialogo(), { 'data-foco': true }) : null,
      deAntes ? fila('Seguir con la última clase', `${rotuloOA(deAntes)} · ${app.nombreSeccion(g.id, g.sub)}`, () => irA(deAntes.id, paradaDe(deAntes.secciones, g.id, g.sub)), { 'data-foco': true }) : null,
      a ? fila('Clase guardada', a.paradas ? `${a.corto} · ${resumen(a.paradas)}` : a.corto, () => { if (a.paradas) { cerrarDialogo(); app.secuencia.dar('mia'); } else irA('preset', 0); }, { class: 'ec-op ec-guardada' }) : app.hayPresetGuardado && app.hayPresetGuardado() ? fila('Clase guardada', 'Está desactivada: ábrala para activarla', () => { cerrarDialogo(); app.abrirPreset(); }, { class: 'ec-op ec-guardada' }) : null,
      fila('Armar una secuencia de clase', 'Pasos con minutos: los suyos o los de una ficha 5E', () => { cerrarDialogo(); app.secuencia.abrir(); }, { class: 'ec-op ec-armar' })));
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
    if (app.secuencia) app.secuencia.alModo(v);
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
    if (r && activando) { if (oa !== 'preset') pos = -1; oa = 'preset'; }
    else if (!r && oa === 'preset') oa = leer('ruta-oa', null);
    if (app.modoId) ubicar(true);
    pantalla.pintar();
  };
  app.alEntrar.push(() => { if (app.ajustes.docente && app.modoId !== 'inicio') ubicar(); pantalla.entrar(); });
  return { aplicar };
}
