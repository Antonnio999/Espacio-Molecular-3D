// Kit de 1.° medio (1.7.0) · Los retos en pantalla: 3 niveles, «Qué vas a demostrar», más de una manera de responder, pistas de a una, respuesta
// con símbolo y porqué, «Verlo en la escena» y «Otra parecida». Lo que decide está en src/retos_calc.js; aquí solo se muestra.
// Todo son botones y campos de siempre: se usa con teclado y lo lee la voz de la app. Sin puntaje, sin reloj. Va con data-personal: un enlace o un QR
// no se lleva lo que alguien respondió.
import { h, boton, ponerTexto } from '../../ui.js';
import { leer, escribir } from '../../almacen.js';
import { respuestaOculta, botonMostrar } from '../../docente.js';
import { sonido } from '../../sonido.js';
import { CLAVE_RETOS, MODOS_RESPUESTA, NIVELES, limpiar, nivelDe, recientesDe, anotar, sortear, ordenar, evaluar } from '../../retos_calc.js';

export const RETO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/></svg>';
const da = (x, ...a) => (typeof x === 'function' ? x(...a) : x);
const partir = (s) => { const [k] = s.split('#'), i = k.indexOf('-'); return i < 0 ? [k, null] : [k.slice(0, i), k.slice(i + 1)]; };
let vuelta = 0;

/** tableroRetos(app, { retos, estado, verEnEscena, ir }) → { el, abrir(nivel), quitar }. retos: los tres de la escena, uno por nivel.
 *  estado(): lo que hay ahora en la escena (para «Hacerlo en la escena») · verEnEscena(reto, variante, resultado): la deja mostrando por qué */
export function tableroRetos(app, { retos, estado, verEnEscena, alCambiar = () => {} }) {
  const seccion = retos[0].seccion, nombreDe = (s) => app.nombreSeccion(...partir(s));
  let datos = limpiar(leer(CLAVE_RETOS, {})), nivel = nivelDe(datos, seccion), reto = null, v = null, modo = '', pistas = 0, dada = null, res = null, orden = [], cierre = false;
  const el = h('section', { class: 'kr', 'data-personal': '', 'data-quedar': '', 'aria-label': 'Retos' });
  const vivo = h('div', { class: 'kr-res', role: 'status', 'aria-live': 'polite' });

  function sacar(n, { otra = false } = {}) {
    nivel = n; reto = retos.find((r) => r.nivel === n); v = null; dada = null; res = null; pistas = 0; cierre = false;
    const i = sortear(reto.variantes.length, recientesDe(datos, seccion, n));
    datos = anotar(limpiar(leer(CLAVE_RETOS, {})), seccion, n, i); escribir(CLAVE_RETOS, datos);
    v = reto.variantes[i];
    if (!otra || !reto.modosRespuesta.includes(modo)) modo = reto.modosRespuesta[0];
    orden = reto.opciones ? ordenar(reto.opciones(v), i + 1 + 7 * ++vuelta) : [];
    pintar(); alCambiar(reto, v);
  }
  const foco = (sel) => { const b = el.querySelector(sel); if (b) b.focus({ preventScroll: false }); };

  function revisar(resp) {
    dada = resp; res = evaluar(reto, v, modo, modo === 'hacer' ? estado() : resp);
    if (!respuestaOculta(app)) { sonido.tocar(res.bien ? 'acierto' : 'aviso'); mostrar(); } else pintarRespuesta(true);
    vivo.scrollIntoView({ block: 'nearest' }); // en el celular quedaba más abajo, fuera de la vista
  }
  function mostrar() { pintarRespuesta(false); }
  // la respuesta: color, símbolo, porqué y «Verlo en la escena»
  function pintarRespuesta(oculta) {
    if (!res) { vivo.replaceChildren(); return; }
    if (oculta) { vivo.replaceChildren(h('p', { class: 'kr-m' }, 'Respuesta anotada.'), botonMostrar(mostrar)); return; }
    vivo.dataset.estado = res.bien ? 'bien' : 'mal';
    vivo.replaceChildren(h('p', { class: 'kr-m' }, h('b', {}, h('span', { 'aria-hidden': 'true' }, `${res.simbolo} `), `${res.titulo}. `), res.mensaje, !res.bien && res.pista ? h('span', { class: 'kr-pi' }, ` ${res.pista}`) : null),
      h('div', { class: 'kr-fila' }, boton('Verlo en la escena', () => verEnEscena(reto, v, res)), !res.bien && res.lleva && res.lleva.split('#')[0] !== seccion ? boton(`Repasar en «${nombreDe(res.lleva)}»`, () => app.irModo(...partir(res.lleva))) : null, res.bien ? boton('Otra parecida', () => { sacar(nivel, { otra: true }); foco('.kr-q'); }) : null, res.bien && nivel < 3 ? boton(`Pasar al nivel ${nivel + 1}`, () => { sacar(nivel + 1); foco('.kr-q'); }) : null));
    if (res.bien && !cierre) {
      cierre = true;
      const ok = h('span', { class: 'kr-ok', role: 'status' });
      // para pensarlo, no se guarda ni se envía
      vivo.append(h('div', { class: 'kr-auto', role: 'group', 'aria-label': '¿Qué le sirvió?' }, h('span', {}, '¿Qué le sirvió?'), ...['Mirar', 'Medir', 'La pista'].map((t) => { const b = boton(t, () => { b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); ponerTexto(ok, 'Buena idea fijarse en eso.'); }); b.setAttribute('aria-pressed', 'false'); return b; }), ok));
    }
  }

  // las cuatro maneras de responder
  const ENTRADA = {
    hacer: () => [h('p', { class: 'kr-t' }, da(reto.tarea, v)), h('div', { class: 'kr-fila' }, boton('Comprobar', () => revisar(null), 'primario'))],
    elegir: () => [h('div', { class: 'kr-ops', role: 'group', 'aria-label': 'Alternativas' }, ...orden.map((o) => { const b = boton(o.t, () => { b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); revisar(o.id); }); b.setAttribute('aria-pressed', 'false'); return b; }))],
    escribir: () => {
      const c = h('input', { type: 'text', inputmode: reto.letras ? 'text' : 'decimal', class: 'kr-num', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: reto.letras ? '40' : '14', 'aria-label': `Su respuesta${reto.unidad ? `, en ${reto.unidad}` : ''}`, value: modo === 'escribir' && dada ? dada : '' }), ir = () => { if (c.value.trim()) revisar(c.value); else c.focus(); };
      c.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ir(); } });
      return [h('div', { class: 'kr-fila' }, c, reto.unidad ? h('span', {}, reto.unidad) : null, boton('Comprobar', ir, 'primario'))];
    },
    // nadie corrige un texto libre con un programa: la persona lo compara con una pauta de tres puntos
    explicar: () => {
      const t = h('textarea', { class: 'kr-txt', rows: '3', maxlength: '600', 'aria-label': 'Su explicación' }), pauta = h('div', { class: 'kr-pauta', hidden: true });
      const ver = boton('Comparar con la pauta', () => {
        if (t.value.trim().length < 15) { ponerTexto(vivo, 'Escriba primero su explicación, con sus palabras.'); t.focus(); return; }
        pauta.hidden = false; vivo.replaceChildren();
        const L = reto.pauta(v).map((p, i) => { const c = h('input', { type: 'checkbox', id: `kr-p${i}` }); c.addEventListener('change', () => { const n = L.filter((x) => x.firstChild.checked).length; if (n === 3) { dada = null; revisar('pauta'); } else { res = null; vivo.replaceChildren(h('p', { class: 'kr-m' }, `${n} de 3. ${n ? 'Agregue lo que falta y marque de nuevo.' : ''}`)); } }); return h('div', { class: 'kr-punto' }, c, h('label', { for: `kr-p${i}` }, p)); });
        pauta.replaceChildren(h('b', {}, 'Marque lo que su texto sí dice:'), ...L); L[0].firstChild.focus();
      }, 'primario');
      return [h('p', { class: 'kr-t' }, da(reto.explica, v) || 'Explíquelo con lo que se vio, lo que se midió y lo que pasó con las partículas.'), t, h('div', { class: 'kr-fila' }, ver), pauta];
    },
  };

  function pintar() {
    const P = da(reto.pistas, v), caja = h('div', { class: 'kr-pistas', role: 'status', 'aria-live': 'polite' });
    const bp = boton('Pista', () => { pistas++; caja.append(h('p', {}, h('b', {}, `Pista ${pistas}. `), P[pistas - 1])); if (pistas >= P.length) bp.disabled = true; else ponerTexto(bp, 'Otra pista'); });
    const cuerpo = h('div', { class: 'kr-cuerpo' }, ...ENTRADA[modo]());
    vivo.replaceChildren(); delete vivo.dataset.estado;
    el.replaceChildren(
      h('div', { class: 'kr-niv', role: 'group', 'aria-label': 'Nivel' }, ...retos.map((r) => h('button', { class: 'segb', 'aria-pressed': String(r.nivel === nivel), onclick: () => { sacar(r.nivel); foco('.kr-niv [aria-pressed="true"]'); } }, h('b', {}, String(r.nivel)), ` ${NIVELES[r.nivel]}`))),
      h('p', { class: 'kr-dem' }, h('b', {}, 'Qué vas a demostrar: '), reto.demuestra),
      h('p', { class: 'kr-q', tabindex: '-1' }, reto.enunciado(v, modo)),
      reto.modosRespuesta.length > 1 ? h('div', { class: 'kr-modos', role: 'group', 'aria-label': 'Cómo responder' }, ...reto.modosRespuesta.map((m) => h('button', { class: 'segb', 'aria-pressed': String(m === modo), onclick: () => { modo = m; dada = res = null; pintar(); foco('.kr-modos [aria-pressed="true"]'); } }, MODOS_RESPUESTA[m]))) : null,
      cuerpo, vivo, nivel === 1 ? h('p', { class: 'kr-ayuda' }, da(reto.senal, v) || P[1]) : null, caja, h('div', { class: 'kr-fila' }, bp, res && res.bien ? null : boton('Cambiar por otra', () => { sacar(nivel, { otra: true }); foco('.kr-q'); })));
  }
  sacar(nivel);
  return { el, abrir: (n) => sacar(n), actual: () => ({ nivel, modo, reto, v, res }), quitar: () => el.remove() };
}
