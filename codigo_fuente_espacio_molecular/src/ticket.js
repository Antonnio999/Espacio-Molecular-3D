// Ticket de salida (T): dos preguntas del objetivo de la sección, cuánto se entendió y una reflexión corta.
// Se guarda aparte del avance de las secciones.
import { h, boton, crearDialogo, abrirDialogo, cerrarDialogo, copiarTexto } from './ui.js';
import { atajo } from './plataforma.js';
import { escribir, borrar } from './almacen.js';
import { OAS, rotuloOA } from './curriculo.js';
import { respuestaOculta, botonMostrar } from './docente.js';
import { oasDeSeccion, elegirPreguntas, claveTicket, claveTicketPreset, textoTicket, SEMAFORO, REFLEXIONES, MAX_REFLEXION } from './ticket_datos.js';
import { fechaCorta } from './cuaderno_calc.js';
import { sonido } from './sonido.js';
import { textoReal } from './tapar_dom.js';

export function iniciarTicket(app) {
  const $ = (id) => document.getElementById(id);
  const d = crearDialogo('ticket', 'Ticket de salida', 'dlg-ticket');
  const estado = h('p', { class: 'dlg-estado', role: 'status', 'aria-live': 'polite' });
  const cabeza = h('div', { class: 'tk-cabeza' });
  const zona = h('div', { class: 'tk-preguntas' });
  const semaforo = h('div', { class: 'tk-semaforo', role: 'group', 'aria-label': '¿Cuánto entendí?' });
  const tipo = h('select', { class: 'tk-tipo', 'aria-label': 'Tipo de reflexión' }, ...REFLEXIONES.map(([v, t]) => h('option', { value: v }, t)));
  const texto = h('textarea', { class: 'tk-texto', rows: '3', maxlength: String(MAX_REFLEXION), 'aria-label': 'Reflexión', placeholder: 'Escriba en una o dos líneas…' });
  const cuenta = h('small', { class: 'tk-cuenta' });
  const copia = h('textarea', { class: 'tk-copia', rows: '6', readonly: true, hidden: true, 'aria-label': 'Texto del ticket para copiar' });
  const final = h('div', { class: 'tk-final' }, h('h3', {}, '¿Cuánto entendí?'), semaforo, h('h3', {}, 'Mi reflexión'), tipo, texto, cuenta);
  let st = null; // { lugar, oa, preguntas, respuestas, vistas, semaforo }

  const decir = (t, tipo_ = 'ok') => { estado.textContent = t; estado.dataset.tipo = tipo_; };
  const contar = () => { cuenta.textContent = `${texto.value.length} de ${MAX_REFLEXION}`; };
  texto.addEventListener('input', contar);

  function nuevo(lugar, oas, oa) {
    st = { lugar, oas, oa, preguntas: oa ? elegirPreguntas(oa, 2, Date.now(), app.presetTicket ? app.presetTicket(oa) : null) : [], respuestas: [null, null], vistas: [false, false], semaforo: null };
  }
  // ¿se puede mostrar si la respuesta está bien?
  const visible = (i) => !respuestaOculta(app) || st.vistas[i];

  function pintarPreguntas() {
    zona.replaceChildren(...st.preguntas.map((p, i) => {
      const r = st.respuestas[i], ver = visible(i);
      const cerrada = ver && r !== null; // ya se vio la corrección: no se cambia
      const opciones = p.op.map((t, k) => {
        const b = h('button', { class: 'btn tk-op', 'aria-pressed': String(r === k), onclick: () => { st.respuestas[i] = k; if (ver) sonido.tocar(k === p.ok ? 'acierto' : 'aviso'); pintarPreguntas(); } }, t);
        if (ver && (r !== null || st.vistas[i])) { if (k === p.ok) b.classList.add('buena'); else if (k === r) b.classList.add('mala'); }
        if (cerrada || st.vistas[i]) b.disabled = true;
        return b;
      });
      let pie = null;
      if (!ver) pie = botonMostrar(() => { st.vistas[i] = true; if (r === p.ok) sonido.tocar('acierto'); pintarPreguntas(); });
      else if (r !== null || st.vistas[i]) pie = h('p', { class: `preg-res ${r === p.ok || r === null ? 'ok' : 'no'}` }, `${r === p.ok ? '✓ Correcto. ' : r === null ? 'Respuesta marcada en verde. ' : '✗ No. '}${p.por}`);
      return h('fieldset', { class: 'tk-preg' }, h('legend', {}, `${i + 1}. ${p.q}`), ...opciones, pie);
    }));
  }
  function pintarSemaforo() {
    semaforo.replaceChildren(...SEMAFORO.map(([v, cara, t]) => h('button', { class: 'btn', 'data-v': v, 'aria-pressed': String(st.semaforo === v), onclick: () => { st.semaforo = v; pintarSemaforo(); } }, h('span', { 'aria-hidden': 'true' }, cara), ` ${t}`)));
  }
  function pintar() {
    const o = OAS.find((x) => x.id === st.oa);
    cabeza.replaceChildren(...(o ? [
      st.oas.length > 1
        ? h('select', { class: 'tk-oa', 'aria-label': 'Objetivo del ticket', onchange: (e) => { nuevo(st.lugar, st.oas, e.target.value); pintar(); } }, ...st.oas.map((id) => { const x = OAS.find((y) => y.id === id); return h('option', { value: id, selected: id === st.oa }, `${rotuloOA(x)} · ${x.corto}`); }))
        : h('p', { class: 'tk-oa-t' }, h('b', {}, rotuloOA(o)), ` · ${o.corto}`),
    ] : [h('p', { class: 'ptxt suave' }, 'Esta parte no tiene un objetivo asociado: quedan el semáforo y la reflexión.')]));
    otras.hidden = !o;
    proyectar.hidden = !(o && app.ajustes.docente);
    copia.hidden = true;
    pintarPreguntas(); pintarSemaforo(); contar();
  }

  function armarTexto() {
    const o = OAS.find((x) => x.id === st.oa);
    return textoTicket({ fecha: fechaCorta(Date.now()), seccion: st.lugar, oa: o ? `${rotuloOA(o)} · ${o.corto}` : '', preguntas: st.preguntas, respuestas: st.respuestas, semaforo: st.semaforo, tipo: tipo.value, reflexion: texto.value, conResultado: st.preguntas.every((_, i) => visible(i)) });
  }
  function anotar() {
    if (!st.oa) return;
    // lo que se respondió del banco de la app y lo que viene de un preset de clase se guardan por separado (D18)
    const grupo = (delPreset) => { const l = st.preguntas.map((p, i) => [p, st.respuestas[i]]).filter(([p]) => !!p.preset === delPreset); return { buenas: l.filter(([p, r]) => r === p.ok).length, total: l.length }; };
    const propias = grupo(false), delPreset = grupo(true);
    if (propias.total) escribir(claveTicket(st.oa), { fecha: Date.now(), ...propias, semaforo: st.semaforo });
    if (delPreset.total) escribir(claveTicketPreset(st.oa), { fecha: Date.now(), ...delPreset, semaforo: st.semaforo, preset: app.huellaPreset ? app.huellaPreset() : null });
  }
  async function copiar() {
    const t = armarTexto();
    anotar();
    // copiarTexto prueba el portapapeles y, si no hay permiso, un textarea escondido; si tampoco, queda el texto seleccionado
    if (await copiarTexto(t)) { copia.hidden = true; decir('Ticket copiado.'); return; }
    copia.value = t; copia.hidden = false; copia.focus(); copia.select();
    decir(`El texto quedó seleccionado: cópielo con ${atajo(['mod', 'C'])}.`, 'alerta');
  }

  const guardar = boton('Guardar en el cuaderno', () => {
    const o = OAS.find((x) => x.id === st.oa);
    anotar();
    if (app.agregarAlCuaderno({ tipo: 'ticket', titulo: 'Ticket de salida', texto: armarTexto(), seccion: st.lugar, oa: o ? rotuloOA(o) : '' })) decir('Guardado en el cuaderno (N).');
    else decir('No se pudo agregar: el cuaderno está lleno.', 'alerta');
  }, 'primario tk-guardar');
  const otras = boton('Otras preguntas', () => { const s = st.semaforo; nuevo(st.lugar, st.oas, st.oa); st.semaforo = s; decir(''); pintar(); }, 'tk-otras');
  const ponerProyectado = (v) => { d.caja.classList.toggle('proyectado', v); proyectar.textContent = v ? 'Volver al ticket' : 'Proyectar el ticket'; };
  const proyectar = boton('Proyectar el ticket', () => ponerProyectado(!d.caja.classList.contains('proyectado')), 'tk-proyectar');
  d.cuerpo.append(cabeza, zona, final, copia, estado);
  d.pie.append(boton('Copiar', copiar, 'tk-copiar'), guardar, otras, proyectar, boton('Cerrar', () => cerrarDialogo()));

  app.abrirTicket = (origen) => {
    app.antesDeVentana();
    const lugar = app.modoId === 'inicio' ? 'Pantalla de inicio' : textoReal($('modoTitulo'));
    // mientras se siga en la misma sección, el ticket conserva lo que ya se marcó
    if (!st || st.lugar !== lugar) {
      const oas = app.modoId === 'inicio' ? [] : oasDeSeccion(app.modoId, app.subId);
      nuevo(lugar, oas, oas[0] || null);
      texto.value = ''; tipo.value = REFLEXIONES[0][0];
    }
    ponerProyectado(!!app.ajustes.docente); // en el Modo docente se abre listo para proyectar
    decir(''); pintar();
    abrirDialogo(d.el, { origen: origen || document.activeElement });
  };
  app.borrarTickets = () => { OAS.forEach((o) => { borrar(claveTicket(o.id)); borrar(claveTicketPreset(o.id)); }); st = null; };
  // al activar o quitar una clase guardada, el siguiente ticket se arma de nuevo con el banco que corresponda
  app.reiniciarTicket = () => { st = null; };
}
