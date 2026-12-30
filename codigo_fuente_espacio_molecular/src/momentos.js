// Modo docente 2.0 · pantalla de sala: el modelo, el título con la parada, la franja de momentos y, si se pide, una pregunta.
// Los momentos usan los mismos controles de cada sección (aunque estén guardados siguen en la página): los datos están en
// momentos_datos.js y las reglas, sin página, en momentos_calc.js. La clase (qué paradas tiene) la lleva docente.js.
import { interruptorCalma } from './calma.js';
import { h, aviso, interruptor, interruptorSonido, ventanita, cerrarVentanitas, abrirDialogo, buscarControl, disponible, encendido, IC } from './ui.js';
import { ICONO } from './interrogar.js';
import { ICONO_RAYAR } from './pizarra.js';
import { escribir } from './almacen.js';
import { rotulo } from './plataforma.js';
import { MOMENTOS } from './momentos_datos.js';
import { claveSeccion, avanzarMomento, retrocederMomento, momentoDeTecla, pasoEsc, resolverPregunta, preguntaDeClase, pasosDeEntrada, momentoDeEjemplo, tamLetra, ESCALAS, otraEscala, dosLineas } from './momentos_calc.js';
import { BANCO } from './ticket_datos.js';
import { respuestaOculta } from './docente.js';
import { ROTULO_ENLACE } from './mundo.js';
import { sonido } from './sonido.js';
import { enSilencio } from './sonido_app.js';
import { IC_VOZ } from './voz.js';
import { rotuloTipo, sinEtiquetas, normal } from './preguntas_calc.js';

const QUIETA = 4000;   // ms sin moverse: la franja se atenúa
const ESPERA = 6000;   // ms que dura «Sigue: …» esperando la segunda pulsación
const sinHTML = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); // el nombre de un paso lo escribe el docente o viene en un archivo
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const PUNTOS = svg('<path class="ic-p" d="M5.5 12h.01M12 12h.01M18.5 12h.01"/>');

export function iniciarMomentos(app) {
  const $ = (id) => document.getElementById(id), raiz = app.raiz;
  let activo = false, x = null, clave = '', i = -1, reabriendo = false;
  let anunciado = 0, tAnuncio = 0;              // cambio de sección ya avisado: 1, −1 o 0
  let preg = null, abierta = false, revelada = false, conOp = false, elegida = null;
  let preguntas = [], pid = null, eligiendo = false, conPista = false, vista = false; // las que se pueden proyectar aquí, la elegida, su selector y su pista; vista: si ya se mostró la respuesta de la de siempre
  let elegido = null, puesto = null;            // ejemplo que eligió el docente y último que puso un momento
  let muestra = null, negro = false, tQuieta = 0; // muestra: 'controles' | 'leer' | 'hoja' | null (lo pedido desde «⋯»)
  const fallas = [];
  const enSala = () => activo && app.modoId !== 'inicio';
  const n = () => (x ? x.m.length : 0);
  const ocultas = () => respuestaOculta(app) && !!preg && !(abierta && revelada);
  // un letrero de la escena que dice la respuesta espera a «Mostrar respuesta» o al momento siguiente (la pregunta es opcional)
  const deSiempre = () => preguntas.find((p) => p.id === 'app' && !p.plana) || null;
  app.guardaRespuesta = () => { const p = deSiempre(); return enSala() && respuestaOculta(app) && !!p && !vista && i < p.en; };

  /* ---------- lo que hace un momento ---------- */
  const rep = () => [...raiz.querySelectorAll('.reproductor')].find(disponible) || null;
  const falta = (que) => { fallas.push(`${clave} · ${que}`); return false; };
  const tocar = (t, en, sirve = () => true) => { const b = buscarControl(app, t, { en }); if (!b) return falta(`no está «${t}»`); if (sirve(b)) b.click(); return true; };
  const conRep = (f) => { const r = rep(); return r ? (f(r), true) : falta('no hay reproductor'); };
  const poner = (que, et, v, evento) => { const e = buscarControl(app, et, { que }); if (!e) return falta(`no está «${et}»`); e.value = String(v); for (const k of evento) e.dispatchEvent(new Event(k, { bubbles: true })); return true; };
  const HACE = {
    toca: (t, en) => tocar(t, en),
    elige: (t, en) => tocar(t, en, (b) => !encendido(b)),
    pon: (t, v, en) => tocar(t, en, (b) => encendido(b) !== !!v),
    siHay: (t, en) => { const b = buscarControl(app, t, { en }); if (b && !encendido(b)) b.click(); return true; }, // no todos los ejemplos lo tienen
    ejemplo: (id) => ponerEjemplo(id),
    suyo: () => elegido === null || ponerEjemplo(elegido), // vuelve al que eligió el docente
    tramo: (a, b, corte) => conRep((r) => r.tramo(a, b, corte)),
    paso: (a) => conRep((r) => r.ir(a)),
    fijar: (s) => conRep((r) => r.fijar(s)),
    inicio: () => conRep((r) => r.reiniciar()),
    fin: () => conRep((r) => r.fijar(1e6)),
    valor: (et, v) => poner('input[type="range"]', et, v, ['input', 'change']),
    selecciona: (et, v) => poner('select', et, v, ['change']),
    gancho: (nombre, ...a) => (app.ganchos && app.ganchos[nombre] ? (app.ganchos[nombre](...a), true) : falta(`no hay gancho «${nombre}»`)),
    clic: (nombre) => (app.clics || []).some((c) => c.tocar(nombre)) || falta(`no se puede tocar «${nombre}»`),
  };
  const selector = () => (app.carrusel && app.carrusel.isConnected ? app.carrusel : null);
  function ponerEjemplo(id) {
    const c = selector();
    if (!c) return falta('no hay selector de ejemplo');
    if (!c.items.some((it) => String(it.id) === String(id))) return falta(`no está el ejemplo «${id}»`);
    c.elegir(id); puesto = c.valor();
    return true;
  }
  // el docente pudo cambiar el ejemplo en el selector de la sección: ese es el suyo
  function mirarEjemplo() { const c = selector(); if (c && c.valor() !== puesto) { elegido = c.valor(); puesto = elegido; } }
  function correr(pasos) {
    app.anuncio.callar(true);
    try { for (const [f, ...a] of pasos) if (HACE[f]) HACE[f](...a); else falta(`no existe el paso «${f}»`); } finally { app.anuncio.callar(false); }
    app.despertar();
  }
  const animando = () => { const r = rep(); return !!(r && r.estado().andando) || !!(app.ganchos && app.ganchos.corriendo && app.ganchos.corriendo()); };
  function completar() {
    const r = rep();
    enSilencio(() => { if (!(r && r.completar()) && app.ganchos && app.ganchos.completar) app.ganchos.completar(); }); // saltar al final no suena todo junto
  }
  // Donde los efectos se suman (golpear dos veces, anotar otra carga) la sección parte de nuevo y conserva el ejemplo elegido:
  // así ir directo al 4 deja lo mismo que pasar por 1, 2 y 3
  function deNuevo() {
    const ej = selector() ? selector().valor() : null;
    reabriendo = true;
    try { enSilencio(() => app.irModo(app.modoId, app.subId)); } finally { reabriendo = false; } // la sección se rearma callada
    if (ej !== null && selector()) ponerEjemplo(ej);
    if (muestra === 'leer' || (muestra === 'controles' && trabajo())) app.panelEn('completo'); // lo que se estaba leyendo sigue abierto
  }
  function ir(j) {
    if (!x || !x.m[j]) return;
    soltarAnuncio(); mirarEjemplo();
    sonido.tocar('paso', { i: j });
    if (x.reabrir || x.m[j].reabrir) deNuevo();
    correr(x.m[j].haz);
    i = j;
    pintar(); otraPregunta();
  }
  // desde el buscador: la sección recién abierta queda en el estado pedido, y ese ejemplo pasa a ser el de la persona
  function llegar(pasos) {
    correr(pasos);
    const c = selector(); if (c) elegido = puesto = c.valor();
    if (activo) { pintar(); otraPregunta(); }
  }
  // al llegar a una sección: el primer momento, quieto. Si es una acción (echar litio al agua), la escena espera
  function entrada() {
    if (x.parte && elegido === null && ponerEjemplo(x.parte)) elegido = puesto; // solo al llegar: después manda lo que elija el docente
    mirarEjemplo();
    if (x.espera) { i = -1; return; }
    correr(pasosDeEntrada(x.m[0].haz));
    i = 0;
  }
  const sigue = (d) => app.clase.vecina(d);
  function soltarAnuncio() { anunciado = 0; clearTimeout(tAnuncio); }
  function paso(d) {
    const fijo = app.clase.fija(); // un paso de la secuencia que dice qué mostrar: sus momentos quedan a mano en la franja, y Av Pág sigue con la clase
    const v = d > 0 ? avanzarMomento({ i: fijo ? n() - 1 : i, n: n(), corriendo: animando(), aviso: anunciado }) : retrocederMomento({ i: fijo ? 0 : i, n: n(), aviso: anunciado });
    if (v.hacer === 'completar') { sonido.tocar('paso', { i }); completar(); return; }
    if (v.hacer === 'ir') { ir(v.i); return; }
    if (v.hacer === 'seccion') { soltarAnuncio(); app.pasoRuta(d); return; }
    const s = sigue(d);
    soltarAnuncio();
    sonido.tocar('clic');
    if (!s) { aviso(app.clase.tope(d), 'info', 3000); return; }
    anunciado = d; tAnuncio = setTimeout(soltarAnuncio, ESPERA);
    aviso(`${d > 0 ? 'Sigue' : 'Antes'}: <b>${sinHTML(s.nombre)}</b>. Apriete otra vez para cambiar.`, 'info', ESPERA);
  }

  /* ---------- título con la parada, y salir ---------- */
  const tNombre = h('b', { class: 'doc-nombre' }), tCuenta = h('span', { class: 'doc-cuenta' });
  const bParada = h('button', { id: 'docParada', class: 'doc-b' }, h('span', { class: 'doc-t' }, tNombre, tCuenta), h('span', { class: 'doc-i', html: IC.abajo }));
  const cParadas = h('div', { id: 'docParadas', class: 'ventanita doc-baja', role: 'group', 'aria-label': 'Paradas de la clase', hidden: true });
  const bSigue = h('button', { id: 'docSigue', class: 'doc-b doc-ico', html: IC.der, onclick: () => app.pasoRuta(1) });
  const titulo = h('div', { id: 'docTitulo', class: 'doc-ui' }, bParada, cParadas, bSigue);
  const salir = h('button', { id: 'docSalir', class: 'doc-ui doc-b doc-ico', title: 'Salir del Modo docente (Esc)', 'aria-label': 'Salir del Modo docente', html: IC.x, onclick: () => app.ponerDocente(false) });

  /* ---------- pregunta: arriba, sin alternativas ni respuesta hasta pedirlas ---------- */
  const caja = h('section', { id: 'docPregunta', class: 'doc-ui', 'aria-label': 'Pregunta para el curso', hidden: true });

  /* ---------- franja de momentos ---------- */
  const bEj = h('button', { id: 'docEjemplo', class: 'doc-b' }, h('span', { class: 'doc-t' }), h('span', { class: 'doc-i', html: IC.arriba }));
  const cEj = h('div', { id: 'docEjemplos', class: 'ventanita', role: 'group', 'aria-label': 'Elegir el ejemplo', hidden: true });
  const zEj = h('div', { class: 'doc-z' }, bEj, cEj);
  const bAnt = h('button', { id: 'docAnt', class: 'doc-b doc-ico', html: IC.izq, onclick: () => paso(-1) });
  const bSig = h('button', { id: 'docSig', class: 'doc-b doc-ico', html: IC.der, onclick: () => paso(1) });
  const grupo = h('div', { id: 'docMomentos', role: 'group', 'aria-label': 'Momentos' });
  const bAct = h('button', { id: 'docActual', class: 'doc-b' }); // en el celular, un momento a la vez: al tocarlo se abre la lista
  const cAct = h('div', { id: 'docLista', class: 'ventanita', role: 'group', 'aria-label': 'Momentos', hidden: true });
  const zAct = h('div', { class: 'doc-z doc-solo-cel' }, bAct, cAct);
  const bPreg = h('button', { id: 'docPreg', class: 'doc-b', title: 'Pregunta para el curso (P)', 'aria-expanded': 'false', 'aria-controls': 'docPregunta', onclick: () => ponerPregunta(!abierta) }, h('span', { class: 'preguntas-ico', 'aria-hidden': 'true' }, '?'), h('span', { class: 'doc-t' }, 'Pregunta'));
  const bItr = h('button', { id: 'docItr', class: 'doc-b', title: 'Interrogar al curso: números en vez de nombres (I)', 'aria-pressed': 'false', onclick: () => app.interrogar.alternar() }, h('span', { class: 'doc-i', html: ICONO }), h('span', { class: 'doc-t' }, 'Interrogar'));
  const bRay = h('button', { id: 'docRay', class: 'doc-b doc-ico', title: 'Rayar sobre el modelo (Y)', 'aria-label': 'Rayar sobre el modelo', 'aria-pressed': 'false', html: ICONO_RAYAR, onclick: () => app.pizarra.alternar() });
  const bMas = h('button', { id: 'docMas', class: 'doc-b doc-ico', title: 'Más: controles, explicación y herramientas', 'aria-label': 'Más: controles, explicación y herramientas', html: PUNTOS });
  const cMas = h('div', { id: 'docMasCaja', class: 'ventanita', role: 'group', 'aria-label': 'Más', hidden: true });
  const zMas = h('div', { class: 'doc-z' }, bMas, cMas);
  const franja = h('div', { id: 'docFranja', class: 'doc-ui', role: 'toolbar', 'aria-label': 'Momentos de la sección' }, zEj, bAnt, grupo, zAct, bSig, bPreg, bItr, bRay, zMas);

  const cortina = h('button', { id: 'docNegro', class: 'doc-ui', 'aria-label': 'Pantalla en pausa: toque para volver', hidden: true, onclick: () => ponerNegro(false) }, h('span', {}, 'Toque o apriete B para volver'));
  raiz.append(titulo, salir, caja, cortina);
  $('inferior').append(franja);
  bParada.addEventListener('click', pintarParadas); ventanita(bParada, cParadas);
  bEj.addEventListener('click', pintarEjemplos); ventanita(bEj, cEj);
  bAct.addEventListener('click', pintarLista); ventanita(bAct, cAct);
  bMas.addEventListener('click', pintarMas); ventanita(bMas, cMas);

  const op = (t, accion, { detalle = '', tecla = '', on = null, foco = false } = {}) => h('button', { class: 'cl-op', 'aria-pressed': on === null ? null : String(on), onclick: () => { cerrarVentanitas(); if (foco) bMas.focus({ preventScroll: true }); accion(); } },
    h('span', {}, h('b', {}, t), detalle ? h('small', {}, detalle) : null), tecla ? h('kbd', {}, tecla) : null);

  function pintarParadas() {
    const c = app.clase.actual();
    cParadas.replaceChildren(
      h('div', { class: 'doc-cab' }, h('b', {}, c.rotulo), h('span', {}, c.corto)),
      ...(c.paradas || []).map((p, k) => h('button', { class: 'cl-op doc-parada', 'aria-current': k === c.pos ? 'step' : null, onclick: () => { cerrarVentanitas(); app.clase.irParada(k); } }, h('span', { class: 'ec-n' }, String(k + 1)), h('span', {}, h('b', {}, app.clase.titulo(p)), h('small', {}, [`${p.min} min`, p.t ? app.nombreSeccion(...p.s) : ''].filter(Boolean).join(' · '))))),
      ...(c.paradas ? [] : c.secciones).map(([m, s], k) => h('button', { class: 'cl-op doc-parada', 'aria-current': k === c.pos ? 'true' : null, onclick: () => { cerrarVentanitas(); app.clase.irParada(k); } }, h('span', { class: 'ec-n' }, String(k + 1)), h('b', {}, app.nombreSeccion(m, s)))),
      h('button', { class: 'cl-op doc-otra', onclick: () => { cerrarVentanitas(); app.elegirClase(bParada); } }, h('b', {}, 'Elegir otra clase…')));
    requestAnimationFrame(() => { const a = cParadas.querySelector('[aria-current]'); if (a) a.scrollIntoView({ block: 'center' }); });
  }

  /* ---------- ejemplo: el mismo selector de la sección ---------- */
  function ejemplos() {
    if (!x) return null;
    if (!x.ejemplo) return null;
    if (app.ganchos && app.ganchos.ejemplos) return app.ganchos.ejemplos(); // donde se eligen tocándolos en 3D
    const c = selector();
    return c && { ahora: c.valor(), l: c.items.map((it) => ({ id: it.id, t: it.t, sub: it.sub, poner: () => { ponerEjemplo(it.id); elegido = puesto; } })) };
  }
  const botonesEjemplo = (e) => (e ? e.l.map((it) => h('button', { class: 'cl-op', 'aria-current': String(it.id) === String(e.ahora) ? 'true' : null, onclick: () => {
      cerrarVentanitas(); soltarAnuncio();
      const k = x.sonEjemplos ? momentoDeEjemplo(x.m, it.id) : -1;
      if (k >= 0) { ir(k); return; }
      it.poner();
      if (x.sonEjemplos) i = -1; else if (!x.sigue) { if (x.reabrir) ir(0); else entrada(); } // los momentos parten de nuevo con el ejemplo elegido
      pintar(); otraPregunta();
    } }, h('span', {}, h('b', {}, it.t), it.sub ? h('small', {}, it.sub) : null))) : []);
  function pintarEjemplos() { cEj.replaceChildren(...botonesEjemplo(ejemplos())); }
  // en el celular no cabe un botón más: los ejemplos siguen a los momentos en la misma lista
  function pintarLista() {
    pintarBotones(cAct, 'cl-op');
    const e = getComputedStyle(zEj).display === 'none' ? ejemplos() : null;
    if (e) cAct.append(h('div', { class: 'doc-cab doc-otra' }, h('b', {}, 'Ejemplo')), ...botonesEjemplo(e));
  }

  /* ---------- momentos ---------- */
  // en unas pocas secciones el nombre del paso cambia con el ejemplo (madera, clavo, sal): se lee del reproductor
  const nombreDe = (m) => { const r = m.rep === undefined ? null : rep(); return (r && r.nombre(m.rep)) || m.n; };
  const aplica = (m) => { if (m.si && !buscarControl(app, m.si)) return false; if (m.rep === undefined) return true; const r = rep(); return !r || m.rep < r.cuantos(); };
  function pintarBotones(donde, clase) {
    donde.replaceChildren(...(x ? x.m.map((m, k) => h('button', { class: clase, 'data-m': String(k + 1), 'aria-current': k === i ? 'step' : null, disabled: !aplica(m), title: `${k + 1}. ${nombreDe(m)} (tecla ${k + 1})`, onclick: () => { cerrarVentanitas(); ir(k); } },
      h('span', { class: 'doc-num' }, String(k + 1)), enLineas(nombreDe(m)))) : []));
  }
  // en una línea si la franja alcanza y, si no, en dos parejas (doc-dos)
  const enLineas = (t) => { const [a, b] = dosLineas(t); return h('span', { class: 'doc-t' }, h('span', { class: 'doc-l' }, a), b ? ' ' : null, b ? h('span', { class: 'doc-l' }, b) : null); };

  /* ---------- «⋯»: lo que está guardado, con su nombre ---------- */
  function pintarMas() {
    const hoja = $('btnHoja'), k = app.ajustes.letraClase || 1, l = [];
    l.push(op('Controles de la sección', () => ver('controles'), { on: muestra === 'controles', foco: true }));
    l.push(op('Explicación', () => ver('leer'), { on: muestra === 'leer', foco: true }), op('Escuchar la explicación', () => { if (muestra !== 'leer') ver('leer'); app.voz.panel(bMas); }));
    if (!hoja.hidden && !hoja.disabled) l.push(op(hoja.querySelector('.rb-t').textContent, () => ver('hoja'), { on: muestra === 'hoja' || conVer('hoja'), foco: true }));
    l.push(op('Interrogar al curso', () => app.interrogar.alternar(), { detalle: 'Números en vez de nombres', tecla: 'I', on: app.interrogar.activo }));
    l.push(op('Rayar sobre el modelo', () => app.pizarra.alternar(), { detalle: 'Lápiz, flechas y círculos que no se guardan', tecla: 'Y', on: app.pizarra.activa }));
    l.push(op('Crear lámina', () => app.lamina.abrir(), { detalle: 'Una imagen para la guía o la prueba', foco: true }));
    if (x) l.push(op('Preguntas para el curso', () => app.preguntas.abrir(bMas), { detalle: 'Elegir, ordenar, editar o agregar', foco: true }));
    l.push(op('Agregar esta vista a mi clase', () => app.secuencia.agregar(), { detalle: 'Queda como un paso, con sus minutos', foco: true }));
    l.push(op('Código QR de esta vista', () => app.compartir.abrir({ sala: true }), { detalle: 'Para que la abran en sus celulares', tecla: 'Q', foco: true }));
    l.push(op('Cuaderno', () => app.abrirCuaderno(bMas), { tecla: 'N' }), op('Ticket de salida', () => app.abrirTicket(bMas), { tecla: 'T' }), op('Glosario', () => app.abrirGlosario(bMas), { tecla: 'G' }), op('Ficha para docentes', () => app.paraDocentes.abrir(bMas), { detalle: 'Con respuestas: pregunta antes de mostrarla', tecla: 'O' }));
    const cambia = (d) => { app.ajustes.letraClase = otraEscala(app.ajustes.letraClase || 1, d); escribir('ajustes', app.ajustes); letra(); acomodar(); pintarMas(); };
    const letraB = (t, d, nom, tope) => h('button', { class: 'doc-b', 'aria-label': nom, 'aria-disabled': String(k === tope), onclick: () => { cambia(d); cMas.querySelector(`[aria-label="${nom}"]`).focus({ preventScroll: true }); } }, t);
    l.push(h('div', { class: 'doc-letra', role: 'group', 'aria-label': 'Tamaño de la letra' }, h('b', {}, 'Letra'), letraB('A−', -1, 'Letra más chica', ESCALAS[0]), letraB('A+', 1, 'Letra más grande', ESCALAS[ESCALAS.length - 1])));
    l.push(interruptorSonido(), interruptorCalma(app));
    l.push(interruptor('Mostrar las respuestas de inmediato', app.ajustes.ocultarRespuestas === false, (v) => { app.ajustes.ocultarRespuestas = !v; escribir('ajustes', app.ajustes); if (v && abierta) revelar(); retener(ocultas()); }));
    l.push(op('Buscar en toda la app', () => app.abrirBuscador(bMas), { tecla: rotulo('buscar') }), op('Oscurecer la pantalla', () => ponerNegro(true), { tecla: 'B' }), op('Ayuda', () => abrirDialogo($('ayuda'), { origen: bMas, tecla: 'F1' }), { tecla: rotulo('ayuda') }), op('Salir del Modo docente', () => app.ponerDocente(false), { tecla: rotulo('docente') }));
    cMas.replaceChildren(...l);
  }
  // una sección puede necesitar algo más a la vista: { ver: ['ecuacion', 'hoja', 'centro'] }, para toda la sección o un momento
  const conVer = (que) => !!x && [...(x.ver || []), ...((x.m[i] && x.m[i].ver) || [])].includes(que);
  const trabajo = () => !!$('panel').querySelector('.pal-b, .nom-rejilla, [data-trabajo]'); // sus controles están en el panel
  function ver(que) {
    muestra = que === muestra ? null : que;
    if (muestra === 'leer' || (muestra === 'controles' && trabajo())) app.panelEn('completo');
    if (muestra === 'hoja') app.abrirHoja(true);
    if (abierta && (muestra === 'leer' || muestra === 'hoja') && app.compacto()) ponerPregunta(false); // en el celular, una a la vez
    clases(); acomodar();
  }
  function clases() {
    const v = enSala() && !x; // Desafíos: es una actividad y conserva su pantalla
    raiz.classList.toggle('doc-controles', enSala() && (muestra === 'controles' || v));
    raiz.classList.toggle('doc-leer', enSala() && (muestra === 'leer' || (muestra === 'controles' && trabajo()) || v));
    raiz.classList.toggle('doc-hoja', enSala() && (muestra === 'hoja' || conVer('hoja')));
    for (const k of ['ecuacion', 'centro', 'relato']) raiz.classList.toggle(`doc-${k}`, enSala() && conVer(k));
    if (enSala() && conVer('hoja') && !app.hojaAbierta()) app.abrirHoja(true);
  }
  $('btnOcultar').addEventListener('click', () => { if (enSala() && muestra) { muestra = null; clases(); acomodar(); } });
  raiz.addEventListener('click', (e) => { if (enSala() && muestra === 'hoja' && e.target.closest('.hoja-x') && !e.target.closest('#panel')) { muestra = null; clases(); acomodar(); } });

  /* ---------- pregunta ---------- */
  // los avisos que explican esperan a «Mostrar respuesta»; los que ya estaban guardados no se pierden al volver a preguntar
  let guardando = false;
  function retener(v) { if (v && guardando) return; app.anuncio.retener(v); guardando = !!v; }
  let respuestaVista = '';
  const original = () => (x ? resolverPregunta(x.p, { ticket: BANCO, cierre: app.cierresAqui || [], ejemplo: selector() ? selector().valor() : null }) : null);
  // primero las que trae la clase guardada y después las del guion en uso (si la clase no pidió usar solo las suyas)
  function buscarPregunta() {
    const c = app.presetCierre && app.modoId ? app.presetCierre(`${app.modoId}/${app.subId || ''}`) : null, o = original();
    preguntas = c ? c.preguntas.map((y, k) => ({ ...preguntaDeClase(c.preguntas, x && x.p, k), id: `c${k}`, ok: y.ok })) : [];
    if (x && !(c && c.modo === 'reemplazar')) preguntas.push(...app.preguntas.activas(clave, o));
    preg = preguntas.find((p) => p.id === pid) || preguntas[0] || null;
    if (x && x.p && !o) falta('no se encontró su pregunta');
  }
  // la escena cambió: si la pregunta de siempre depende del ejemplo a la vista, se busca la que corresponde
  function otraPregunta() {
    const o = deSiempre(); if (!o || !(o.segun || (x && x.p && x.p.de === 'cierre:*'))) return;
    if (preg !== o) { const q = o.q; buscarPregunta(); const p = deSiempre(); if (o.segun || !p || p.q !== q) vista = false; retener(ocultas()); return; }
    const antes = preg.q + respuestaVista; buscarPregunta(); respuestaVista = preg ? String(respuesta()) : '';
    if (preg && preg.q + respuestaVista !== antes) { vista = false; deVuelta(); }
    if (abierta) pintarPregunta();
  }
  const respuesta = () => (preg.segun && app.ganchos && app.ganchos.respuesta ? app.ganchos.respuesta() : preg.r);
  // otra pregunta, o la misma con otra respuesta: parte sin alternativas ni respuesta (verdadero o falso siempre se ve)
  function deVuelta() { revelada = eligiendo = conPista = false; conOp = !!(preg && preg.conOp); elegida = null; if (abierta && !respuestaOculta(app)) revelar(); retener(ocultas()); }
  function revelar() { revelada = true; if (preg && !preg.plana) vista = true; app.anuncio.soltarGuardados(); guardando = false; app.despertar(); }
  function ponerPregunta(v) {
    if (v && !preg) return;
    abierta = !!v; respuestaVista = preg ? String(respuesta()) : ''; app.voz && app.voz.detener();
    deVuelta(); pintarPregunta(); pintar();
  }
  /** Pasar a otra pregunta de la escena: parte siempre con la respuesta guardada */
  function elegirPregunta(id, foco = '.doc-otra-p') {
    pid = id; buscarPregunta(); respuestaVista = preg ? String(respuesta()) : ''; app.voz.detener(); deVuelta(); pintarPregunta(); pintar();
    const b = caja.querySelector(foco); if (b) b.focus({ preventScroll: true });
  }
  // el guion cambió (se editó, se eligió otro, se activó una clase guardada)
  function preguntasAlDia() {
    if (!activo) return;
    const antes = preg && JSON.stringify(preg); buscarPregunta();
    if (!preg) abierta = false; if (!preg || JSON.stringify(preg) !== antes) deVuelta(); else retener(ocultas());
    pintarPregunta(); pintar();
  }
  // lo que viene de una clase guardada se escribe siempre como texto, nunca como HTML
  const escribe = (tag, clase, t) => (preg.plana ? h(tag, { class: clase }, t) : h(tag, { class: clase, html: t }));
  function pintarPregunta() {
    if (!preg) abierta = false; // se quitó la clase guardada que la traía, o se escondieron todas
    if (caja.querySelector('.voz')) app.voz.detener();
    caja.hidden = !(abierta && enSala());
    bPreg.setAttribute('aria-expanded', String(!caja.hidden));
    if (caja.hidden) { acomodar(); return; }
    const ico = (clase, rot, html, hace, extra = {}) => h('button', { class: `doc-b doc-ico ${clase}`, title: rot, 'aria-label': rot, html, onclick: hace, ...extra });
    const lugar = preguntas.indexOf(preg), de = preguntas.length, al = (d) => preguntas[(lugar + d + de) % de].id, foco = (q) => { const b = caja.querySelector(q); if (b) b.focus({ preventScroll: true }); };
    const varias = de < 2 ? null : h('div', { class: 'doc-varias', role: 'group', 'aria-label': 'Preguntas de esta escena' },
      ico('doc-otra-a', 'Pregunta anterior', IC.izq, () => elegirPregunta(al(-1), '.doc-otra-a')),
      h('button', { class: 'doc-b doc-cual', title: 'Elegir la pregunta', 'aria-label': `Elegir la pregunta: ${lugar + 1} de ${de}`, 'aria-expanded': String(eligiendo), 'aria-controls': 'docElige', onclick: () => { eligiendo = !eligiendo; pintarPregunta(); foco(eligiendo ? '#docElige input, #docElige [aria-current]' : '.doc-cual'); } }, `${lugar + 1} de ${de}`),
      ico('doc-otra-p', 'Pregunta siguiente', IC.der, () => elegirPregunta(al(1))));
    const alternativa = (t, k) => {
      const b = escribe('button', 'doc-b doc-op', t), bien = revelada && k === preg.ok; b.setAttribute('aria-pressed', String(elegida === k));
      if (bien) { b.classList.add('doc-bien'); b.append(h('span', { class: 'doc-bien-i', role: 'img', 'aria-label': 'Correcta', html: IC.check })); }
      b.addEventListener('click', () => { elegida = k; pintarPregunta(); caja.querySelectorAll('.doc-op')[k].focus({ preventScroll: true }); }); return b;
    };
    const rot = preg.t ? rotuloTipo(preg.t) : '';
    caja.replaceChildren(h('div', { class: 'doc-qs' }, rot ? h('small', { class: 'doc-tipo' }, rot) : '', escribe('p', 'doc-q', preg.q)),
      h('div', { class: 'doc-acc' },
        preg.pista && !conPista ? h('button', { class: 'doc-b doc-alt doc-pista-b', onclick: () => { conPista = true; pintarPregunta(); foco('.mostrar-resp, .doc-x'); } }, 'Pista') : null,
        preg.op && !conOp && !revelada ? h('button', { class: 'doc-b doc-alt', onclick: () => { conOp = true; pintarPregunta(); foco('.doc-op'); } }, 'Ver alternativas') : null,
        revelada ? null : h('button', { class: 'doc-b mostrar-resp', onclick: () => { revelar(); pintarPregunta(); foco('.doc-x'); } }, 'Mostrar respuesta'),
        varias, h('div', { class: 'doc-varias' }, ico('doc-oir', 'Escuchar la pregunta', IC_VOZ, (e) => app.voz.pregunta(caja, e.currentTarget)),
          preg.tipo === 'clase' ? null : ico('doc-edita', 'Editar las preguntas', IC.lapiz, () => app.preguntas.abrir(bPreg, { id: preg.id })),
          ico('doc-x', 'Cerrar la pregunta (Esc)', IC.x, () => { ponerPregunta(false); bPreg.focus({ preventScroll: true }); }))),
      eligiendo && de > 1 ? selectorDePreguntas() : '',
      conPista && preg.pista ? h('p', { class: 'doc-pista', role: 'status' }, h('b', {}, 'Pista: '), preg.pista) : '',
      conOp && preg.op ? h('div', { class: 'doc-ops', role: 'group', 'aria-label': 'Alternativas' }, ...preg.op.map(alternativa)) : '',
      revelada ? h('div', { class: 'doc-r', role: 'status' }, escribe('p', '', respuesta())) : '');
    acomodar();
  }

  // la lista para saltar a otra pregunta: solo enunciados, nunca respuestas
  function selectorDePreguntas() {
    const l = h('ul', { class: 'doc-lista' }), filas = preguntas.map((p, k) => {
      const t = p.plana ? p.q : sinEtiquetas(p.q), b = h('button', { class: 'doc-b doc-el', onclick: () => elegirPregunta(p.id, '.doc-cual') }, h('b', {}, `${k + 1}`), h('span', {}, t, p.t ? h('small', {}, rotuloTipo(p.t)) : null)); if (p === preg) b.setAttribute('aria-current', 'true');
      return [normal(`${t} ${p.t ? rotuloTipo(p.t) : ''}`), h('li', {}, b)];
    });
    l.append(...filas.map(([, li]) => li));
    const nada = h('p', { class: 'doc-nada', role: 'status', hidden: true }, 'Ninguna pregunta dice eso.'), busca = filas.length < 9 ? null : h('input', { type: 'search', placeholder: 'Buscar una pregunta', 'aria-label': 'Buscar una pregunta', autocomplete: 'off', maxlength: '60' });
    if (busca) busca.addEventListener('input', () => { const pal = normal(busca.value).split(' ').filter(Boolean); let hay = 0; for (const [t, li] of filas) { li.hidden = !pal.every((y) => t.includes(y)); hay += li.hidden ? 0 : 1; } nada.hidden = hay > 0; });
    return h('div', { id: 'docElige', class: 'doc-elige', role: 'group', 'aria-label': 'Elegir la pregunta' }, busca, l, nada);
  }

  /* ---------- dibujo y medidas ---------- */
  function pintar() {
    clases();
    if (!enSala()) return;
    const c = app.clase.actual(), v = sigue(1), a = sigue(-1);
    tNombre.textContent = app.nombreSeccion(app.modoId, app.subId);
    const pp = c.paradas ? 'Paso' : 'Parada', fijo = app.clase.fija();
    tCuenta.textContent = c.pos < 0 ? 'Elegir la clase' : `${c.pos + 1} de ${c.secciones.length}${c.paradas ? ` · ${app.clase.titulo(c.paradas[c.pos])}` : ''}`;
    bParada.title = `${c.rotulo} · ${c.corto}: ver ${c.paradas ? 'los pasos' : 'las paradas'}`;
    bSigue.disabled = !v;
    bSigue.title = v ? `${pp} siguiente: ${v.nombre}` : app.clase.tope(1); bSigue.setAttribute('aria-label', bSigue.title);
    const antes = !fijo && i > 0, despues = !fijo && i < n() - 1;
    bAnt.title = antes ? `Momento anterior (${rotulo('anterior')})` : a ? `${pp} anterior: ${a.nombre}` : app.clase.tope(-1);
    bSig.title = despues ? `Momento siguiente (${rotulo('siguiente')})` : v ? `Sigue: ${v.nombre}` : app.clase.tope(1);
    bAnt.setAttribute('aria-label', bAnt.title); bSig.setAttribute('aria-label', bSig.title);
    const foco = grupo.contains(document.activeElement) ? document.activeElement.dataset.m : null;
    pintarBotones(grupo, 'doc-b doc-m');
    if (foco) { const b = grupo.querySelector(`[data-m="${foco}"]`); if (b) b.focus({ preventScroll: true }); }
    if (!x) grupo.replaceChildren(h('span', { class: 'doc-act' }, 'Actividad del curso'));
    zAct.hidden = !x;
    bAct.replaceChildren(h('span', { class: 'doc-num' }, i < 0 ? '–' : String(i + 1), `/${n()}`), h('span', { class: 'doc-t' }, i < 0 ? 'Momentos' : nombreDe(x.m[i])));
    bPreg.hidden = !preg;
    bItr.setAttribute('aria-pressed', String(!!app.interrogar && app.interrogar.activo)); bRay.setAttribute('aria-pressed', String(!!app.pizarra && app.pizarra.activa));
    bPreg.classList.toggle('doc-ahora', !!preg && preg.en === i + 1 && !abierta);
    const e = ejemplos(), it = e && e.l.find((y) => String(y.id) === String(e.ahora));
    zEj.hidden = !e;
    if (e) { bEj.querySelector('.doc-t').replaceWith(enLineas(it ? it.t : 'Ejemplo')); bEj.title = 'Elegir el ejemplo'; }
    if (app.secuencia) app.secuencia.pintar();
    ajustarFranja();
  }
  // de a poco, hasta que todo cabe en una fila: nombres en dos líneas, la pregunta queda en «?», márgenes chicos y, con la letra
  // más grande, solo el momento a la vista conserva su nombre
  const PASOS = ['doc-dos', 'doc-junta', 'doc-apretada', 'doc-numeros'];
  function ajustarFranja() {
    franja.classList.remove(...PASOS);
    for (const c of PASOS) { if (franja.scrollWidth <= franja.clientWidth + 1) return; franja.classList.add(c); }
  }
  function letra() {
    const k = app.ajustes.letraClase || 1;
    document.documentElement.style.setProperty('--k-doc', String(k));
    const alto = tamLetra(raiz.clientWidth, k).letreros;
    app.letreros.legible(...(activo ? [Math.ceil(alto), app.compacto() ? 2.8 : 2.4, app.compacto()] : [])); // en un celular todo parte más chico: los letreros se agrandan más, y solo ellos
    // los rótulos de los enlaces («iónico», «polar») miden lo mismo a cualquier distancia: se agrandan aparte
    const hoy = 0.6 * ROTULO_ENLACE * app.renderer.domElement.clientHeight / (2 * Math.tan(app.camera.fov * Math.PI / 360));
    app.letraSala = activo && hoy > 0 ? Math.max(1, Math.min(2.4, alto / hoy)) : 1;
  }
  // un nombre largo ocupa dos líneas en el celular: la pregunta y las hojas parten debajo de él
  function bajoTitulo() {
    if (enSala() && titulo.offsetHeight) raiz.style.setProperty('--doc-tit', `${Math.round(titulo.getBoundingClientRect().bottom - raiz.getBoundingClientRect().top + 6)}px`);
  }
  new ResizeObserver(bajoTitulo).observe(titulo);
  function acomodar() {
    bajoTitulo();
    // con la pregunta a la vista, la explicación y las hojas parten debajo de ella
    const bajo = enSala() && !caja.hidden ? caja.getBoundingClientRect().bottom - raiz.getBoundingClientRect().top + 8 : 0;
    if (bajo) raiz.style.setProperty('--hoja-top', `${Math.round(bajo)}px`); else raiz.style.removeProperty('--hoja-top');
    if (app.medirMarco) app.medirMarco();
    if (app.libreCfg) app.reencuadrar(); else app.zonaCambio();
    app.despertar();
  }
  new ResizeObserver(() => { if (enSala()) { letra(); ajustarFranja(); } }).observe(raiz);

  /* ---------- pantalla en pausa y franja quieta ---------- */
  function ponerNegro(v) { negro = !!v && enSala(); if (negro) app.voz.detener(); cortina.hidden = !negro; if (negro) cortina.focus({ preventScroll: true }); else if (document.activeElement === cortina) cortina.blur(); }
  function mover() {
    raiz.classList.remove('doc-quieta'); clearTimeout(tQuieta);
    if (enSala()) tQuieta = setTimeout(() => raiz.classList.add('doc-quieta'), QUIETA);
  }
  for (const ev of ['pointermove', 'pointerdown', 'keydown']) window.addEventListener(ev, () => { if (activo) mover(); }, { capture: true, passive: true });

  /* ---------- teclas: Av Pág, Re Pág, 1 a 5, P, B y «.» (las llama main.js) ---------- */
  function tecla(e) {
    if (!enSala()) return false;
    const k = e.key, d = k === 'PageDown' ? 1 : k === 'PageUp' ? -1 : 0, b = k === '.' || k.toLowerCase() === 'b';
    if (negro) { if (!d && !b && k !== 'Escape' && k !== ' ' && k !== 'Enter') return false; if (!e.repeat) ponerNegro(false); return true; }
    const j = momentoDeTecla(k, 5);
    if (!d && !b && j === null && k.toLowerCase() !== 'p') return false;
    if (e.repeat) return true; // mantenerla apretada no cuenta como una segunda pulsación
    if (d) paso(d); else if (b) ponerNegro(true); else if (j !== null) { if (x && x.m[j] && aplica(x.m[j])) ir(j); }
    else if (!abierta) ponerPregunta(true); else if (!revelada) { revelar(); pintarPregunta(); } else ponerPregunta(false);
    return true;
  }
  // Esc, de a uno: pantalla en pausa → lo abierto desde «⋯» → pregunta → el modo. (Los diálogos y las ventanitas se cierran antes)
  function escape() {
    if (!enSala()) return false;
    if (eligiendo && abierta && !negro && !muestra) { eligiendo = false; pintarPregunta(); caja.querySelector('.doc-cual').focus({ preventScroll: true }); return true; }
    const que = pasoEsc({ negro, hoja: !!muestra, pregunta: abierta });
    if (que === 'negro') ponerNegro(false); else if (que === 'hoja') ver(muestra); else if (que === 'pregunta') ponerPregunta(false); else app.ponerDocente(false);
    return true;
  }

  /* ---------- entrar a una sección y al modo ---------- */
  function limpio() { soltarAnuncio(); abierta = false; revelada = vista = eligiendo = conPista = conOp = false; preguntas = []; preg = pid = elegida = null; muestra = null; i = -1; ponerNegro(false); }
  function leerSeccion() { clave = claveSeccion(app.modoId, app.subId); x = MOMENTOS[clave] || null; elegido = puesto = null; }
  function entrar() {
    if (reabriendo) return;
    limpio(); leerSeccion();
    if (!activo) return;
    buscarPregunta(); guardando = false; retener(enSala() && ocultas()); // antes del primer momento: lo que explique también espera
    if (enSala() && x) { entrada(); buscarPregunta(); }
    pintarPregunta(); pintar(); mover();
  }
  function aplicar(v) {
    const cambia = v !== activo;
    activo = v;
    raiz.classList.toggle('docente', v);
    letra();
    if (cambia) {
      if (app.interrogar) app.interrogar.poner(false);
      if (app.pizarra) app.pizarra.encender(false);
      if (!v && app.ganchos && app.ganchos.dejar) app.ganchos.dejar(); // el Laboratorio libre devuelve lo que se tenía construido
      limpio();
      // en medio de una sección, el modo no toca lo que se tenía armado: el primer Av Pág muestra el momento 1
      if (app.modoId) { leerSeccion(); buscarPregunta(); }
      retener(v && enSala() && ocultas());
      if (!v) { raiz.classList.remove('doc-quieta'); clearTimeout(tQuieta); }
      if (app.modoId && app.modoId !== 'inicio') app.entradaMarco(); // los recuadros vuelven a como estaban
    }
    pintarPregunta(); pintar(); if (v) mover();
    app.ajustar();
    // el Laboratorio libre no guarda un encuadre: se acerca a lo construido, desde donde se está mirando
    if (app.libreCfg) app.reencuadrar();
    else if (cambia && app.modoId === 'libre') { const c = app.modoActivo.caja(); if (c && !c.isEmpty()) app.encuadrar(c, undefined, v ? 1 : undefined); }
    app.despertar();
  }

  app.momentos = {
    /** Cambió la letra de la sala o el ajuste de las respuestas (Ajustes, Clase) */
    alDia: () => { letra(); if (!activo) return; acomodar(); if (app.ajustes.ocultarRespuestas === false && abierta) revelar(); retener(enSala() && ocultas()); pintar(); },
    ir, llegar, paso, tecla, escape, pregunta: ponerPregunta, elegirPregunta, preguntasAlDia, original, fallas, completar, animando, ver, negro: ponerNegro, repintar: () => { if (activo) pintar(); },
    estado: () => ({ clave, i, n: n(), abierta, revelada, anunciado, muestra, negro, animando: animando(), preg: preg ? { ...preg, r: respuesta() } : null, preguntas: preguntas.map((p) => p.id), eligiendo, conOp, conPista }),
  };
  return { aplicar, entrar, pintar: () => { if (activo) { buscarPregunta(); pintarPregunta(); pintar(); } } };
}
