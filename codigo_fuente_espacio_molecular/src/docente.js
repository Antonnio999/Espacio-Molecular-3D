// Modo docente (F4): letra más grande en los paneles y en el espacio, respuestas ocultas hasta que se pidan y una
// ruta por objetivo de aprendizaje que se avanza con Re Pág y Av Pág (como un puntero para presentaciones).
import { h, aviso, boton } from './ui.js';
import { escribir, leer } from './almacen.js';
import { OAS, rotuloOA } from './curriculo.js';

// ¿las preguntas de cierre deben esperar a “Mostrar respuesta”?
export const respuestaOculta = (app) => !!(app.ajustes && app.ajustes.docente && app.ajustes.ocultarRespuestas !== false);
export const botonMostrar = (alMostrar) => boton('Mostrar respuesta', alMostrar, 'mostrar-resp');

// en los mensajes de “todavía no” se quita la pista
export const sinPista = (app, texto) => (respuestaOculta(app) ? String(texto).replace(/\s*Pista:[\s\S]*$/, '') : texto);

const calza = ([m, s], modo, sub) => m === modo && (s === null || s === sub);
const oasDe = (modo, sub) => OAS.filter((o) => o.secciones.some((x) => calza(x, modo, sub)));
const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c3 2.6 9 2.6 12 0v-4.5M22 9v5"/></svg>';

export function iniciarDocente(app) {
  const $ = (id) => document.getElementById(id);
  let oa = leer('ruta-oa', null), pos = -1;

  const chip = h('button', { id: 'chipDocente', class: 'chip-docente', hidden: true, title: 'Modo docente activado: toque para salir (F4)', 'aria-label': 'Salir del modo docente',
    onclick: () => poner(false), html: `${ICONO}<span>Docente</span>` });
  $('vistaCtl').prepend(chip);

  const sel = h('select', { class: 'go-oa', 'aria-label': 'Objetivo de aprendizaje de la ruta' }, ...OAS.map((o) => h('option', { value: o.id }, `${rotuloOA(o)} · ${o.corto}`)));
  const ant = h('button', { class: 'btn go-ant', title: 'Parada anterior de la ruta (Re Pág)', 'aria-label': 'Parada anterior de la ruta', onclick: () => paso(-1) }, '◀', h('span', {}, ' Anterior'));
  const sig = h('button', { class: 'btn go-sig', title: 'Parada siguiente de la ruta (Av Pág)', 'aria-label': 'Parada siguiente de la ruta', onclick: () => paso(1) }, h('span', {}, 'Siguiente '), '▶');
  const cnt = h('span', { class: 'go-cnt', role: 'status' });
  const tira = h('div', { id: 'guionOA', class: 'guion-oa', hidden: true, role: 'group', 'aria-label': 'Ruta por objetivo de aprendizaje' }, sel, h('div', { class: 'go-fila' }, ant, cnt, sig));
  $('panel').querySelector('.panel-cab').after(tira);
  sel.addEventListener('change', () => { oa = sel.value; escribir('ruta-oa', oa); sel.blur(); ubicar(true); });

  const ruta = () => OAS.find((o) => o.id === oa) || OAS.find((o) => o.id === '8-12') || OAS[0];
  function pintar() {
    const o = ruta(), n = o.secciones.length;
    sel.value = o.id;
    cnt.textContent = pos < 0 ? `${n} paradas` : `${pos + 1} de ${n}`;
    ant.disabled = pos === 0;
    sig.disabled = pos === n - 1;
  }
  // dónde queda la sección actual dentro de la ruta (si no es parte de ella, se cambia a una que sí la tenga)
  function ubicar(elegida = false) {
    const modo = app.modoId, sub = app.subId;
    let i = ruta().secciones.findIndex((x) => calza(x, modo, sub));
    const otras = i < 0 && !elegida ? oasDe(modo, sub) : [];
    if (otras.length) { oa = otras[0].id; i = otras[0].secciones.findIndex((x) => calza(x, modo, sub)); }
    pos = i;
    pintar();
  }
  function paso(d) {
    const o = ruta(), n = o.secciones.length;
    const i = pos < 0 ? (d > 0 ? 0 : n - 1) : pos + d;
    if (i < 0 || i >= n) { aviso(i < 0 ? 'Es la primera parada de la ruta.' : 'Es la última parada de la ruta.', 'info', 2500); return; }
    oa = o.id; escribir('ruta-oa', oa);
    const [m, s] = o.secciones[i];
    app.irModo(m, s);
    // sin el panel a la vista, se anuncia dónde va la clase
    if ($('panel').classList.contains('oculto') || app.raiz.classList.contains('presentar')) aviso(`${rotuloOA(o)} · ${i + 1} de ${n}: ${$('modoTitulo').textContent}`, 'info', 3000);
  }

  function aplicar() {
    const v = !!app.ajustes.docente;
    app.raiz.classList.toggle('docente', v);
    chip.hidden = !v;
    tira.hidden = !v;
    app.letreros.legible(...(v ? [22, 2.4] : []));
    if (v) ubicar();
    app.ajustar(); app.reencuadrar(); app.despertar();
  }
  function poner(v) {
    app.ajustes.docente = !!v;
    escribir('ajustes', app.ajustes);
    aplicar();
    if (app.modoId === 'inicio') app.irModo('inicio', app.subId); // el botón de la portada dice si está activado
    aviso(v ? 'Modo docente: letra grande, respuestas ocultas y ruta por objetivo (Re Pág y Av Pág).' : 'Modo docente desactivado.', 'info', 3500);
  }

  app.ponerDocente = poner;
  app.pasoRuta = paso;
  app.alEntrar.push(() => { if (app.ajustes.docente && app.modoId !== 'inicio') ubicar(); });
  return { aplicar };
}
