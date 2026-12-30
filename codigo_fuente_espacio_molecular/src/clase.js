// El botón “Clase” (en Más) reúne las herramientas que sirven en cualquier sección: cuaderno de
// laboratorio, ticket de salida, glosario, ficha para docentes, secuencia, clase guardada y modo docente. Ninguna necesita cambiar las secciones una por una.
import { h, ventanita, cerrarVentanitas, cerrarDialogo, interruptor } from './ui.js';
import { escribir } from './almacen.js';
import { rotulo } from './plataforma.js';
import { iniciarDocente } from './docente.js';
import { iniciarCuaderno } from './cuaderno.js';
import { iniciarTicket } from './ticket.js';
import { iniciarGlosario } from './glosario.js';
import { iniciarPresets } from './presets.js';
import { iniciarPreguntas } from './preguntas.js';
import { conectarEdicionLibre } from './edicion_libre.js';

export function iniciarClase(app) {
  const $ = (id) => document.getElementById(id);
  app.alEntrar = app.alEntrar || [];
  // antes de abrir una ventana se cierra lo que hubiera encima
  app.antesDeVentana = () => {
    cerrarVentanitas();
    cerrarDialogo();
    $('menu').hidden = true;
    $('btnMenu').setAttribute('aria-expanded', 'false');
  };
  conectarEdicionLibre(app); // «Editar datos» de algunas secciones y su vuelta a los valores por defecto
  iniciarPreguntas(app); // antes que el Modo docente, que las proyecta
  const docente = iniciarDocente(app);
  iniciarCuaderno(app);
  iniciarTicket(app);
  iniciarGlosario(app);
  const presets = iniciarPresets(app); // define app.abrirPreset y los ganchos que usan el ticket, el cierre y la ruta

  const btn = $('btnClase');
  const fila = (texto, detalle, tecla, accion) => h('button', { class: 'cl-op', onclick: () => { cerrarVentanitas(); accion(); } },
    h('span', {}, h('b', {}, texto), h('small', {}, detalle)), tecla ? h('kbd', {}, tecla) : null);
  const preset = fila('Clase guardada', presets.detalle(), '', () => app.abrirPreset(btn)); // sin tecla propia (D25)
  const modo = fila('Modo docente', 'Para proyectar: momentos y preguntas', rotulo('docente'), () => app.alternarDocente(btn));
  modo.classList.add('cl-docente');
  const ocultar = interruptor('Ocultar las respuestas', app.ajustes.ocultarRespuestas !== false, (v) => { app.ajustes.ocultarRespuestas = v; escribir('ajustes', app.ajustes); });
  const caja = h('div', { id: 'claseCaja', class: 'ventanita clase-caja', role: 'group', 'aria-label': 'Herramientas de la clase', hidden: true },
    fila('Cuaderno de laboratorio', 'Notas, imágenes y datos', 'N', () => app.abrirCuaderno(btn)),
    fila('Ticket de salida', 'Dos preguntas para cerrar', 'T', () => app.abrirTicket(btn)),
    fila('Glosario', 'Conceptos y habilidades', 'G', () => app.abrirGlosario(btn)),
    fila('Para docentes', 'OA, errores frecuentes y clase 5E', 'O', () => app.paraDocentes.abrir(btn)),
    fila('Preguntas para el curso', 'Elegir, editar o agregar', '', () => app.preguntas.abrir(btn)),
    fila('Secuencia de clase', 'Pasos con minutos para proyectar', '', () => app.secuencia.abrir(btn)),
    preset, modo, ocultar);
  $('vistaCtl').append(caja);
  ventanita(btn, caja);
  btn.addEventListener('click', () => {
    preset.querySelector('small').textContent = presets.detalle();
    preset.setAttribute('aria-pressed', String(presets.activo()));
    modo.setAttribute('aria-pressed', String(!!app.ajustes.docente));
    modo.querySelector('small').textContent = app.ajustes.docente ? 'Activado: toque para salir' : 'Para proyectar: momentos y preguntas';
    ocultar.hidden = !app.ajustes.docente;
    ocultar.poner(app.ajustes.ocultarRespuestas !== false);
  });
  return { aplicar: () => docente.aplicar() };
}

// F4, N, T, G, O, I, Q y, en modo docente, Re Pág / Av Pág. Devuelve true si la tecla era de la clase.
export function atajoClase(app, e) {
  if (!app.ponerDocente) return false;
  if (e.key === 'F4') { if (!e.repeat) app.alternarDocente(); return true; }
  if ((e.key === 'PageDown' || e.key === 'PageUp') && app.ajustes.docente) { if (!e.repeat) app.pasoDocente(e.key === 'PageDown' ? 1 : -1); return true; }
  if (e.repeat) return false;
  const k = e.key.toLowerCase();
  if (k === 'n') { app.abrirCuaderno(); return true; }
  if (k === 't') { app.abrirTicket(); return true; }
  if (k === 'g') { app.abrirGlosario(); return true; }
  if (k === 'o') { app.paraDocentes.abrir(); return true; }
  if (k === 'i' && app.modoId !== 'inicio') { app.interrogar.alternar(); return true; }
  if (k === 'y') { app.pizarra.alternar(); return true; }
  if (k === 'q' && app.modoId !== 'inicio') { app.compartir.abrir(); return true; }
  return false;
}
