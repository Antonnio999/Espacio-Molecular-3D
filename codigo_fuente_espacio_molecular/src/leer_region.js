// «Más información» de una región del mapa de Chile (1.6.0): qué pasa hoy ahí, qué hacer con esa información y de dónde sale cada
// dato, en APA 7. Los textos están en data/regiones_contexto.js y viajan dentro de la app: aquí no se carga nada de internet.
// Tres partes que se pliegan (contexto, preguntas y fuentes) y, en la primera, cada tema por separado: se puede leer una cosa a la vez.
import { h, crearDialogo, abrirDialogo, cerrarDialogo, segmentado } from './ui.js';
import { hacerEstirable } from './ventana_estirable.js';
import { REGIONES, FUENTES, COTEJADO, contextoDe, fuentesDe } from './data/regiones_contexto.js';

export function iniciarLeerRegion(app) {
  let d = null, r = null, elige, cont, titulo, bVoz, ventana;
  const abierta = { hoy: true, inv: true, fuentes: false }; // las partes siguen como se dejaron al pasar de una región a otra
  const ir = ([modo, sub, texto]) => h('button', { class: 'btn reg-ir', onclick: () => { cerrarDialogo(); if (modo === 'mol') app.verMolecula(sub); else app.irModo(modo, sub); } }, `${texto} ›`);
  /** Una parte de la página: su etiqueta, su título, cuánto trae y lo que va adentro */
  function parte(id, clase, etiqueta, nombre, cuanto, ...dentro) {
    const p = h('details', { class: 'reg-parte' }, h('summary', {}, h('span', { class: 'reg-ceja' }, etiqueta), h('h3', {}, nombre), h('span', { class: 'reg-cuanto' }, cuanto)), h('div', { class: 'reg-dentro' }, ...dentro));
    p.open = abierta[id]; p.addEventListener('toggle', () => { abierta[id] = p.open; });
    return h('section', { class: clase }, p);
  }
  function temas() {
    const L = r.puntos.map((p) => { const t = h('details', { class: 'reg-p' }, h('summary', {}, h('h4', {}, p.t)), h('p', {}, p.x), h('p', { class: 'reg-de' }, `Basado en: ${p.de.map((id) => FUENTES[id].corta).join('; ')}.`)); t.open = true; return t; });
    // un solo botón: deja a la vista los títulos, para elegir qué leer, o abre todos
    const b = h('button', { class: 'btn reg-todos', onclick: () => { const cerrar = L.some((t) => t.open); L.forEach((t) => { t.open = !cerrar; }); rotulo(); } });
    const rotulo = () => { const t = L.some((x) => x.open) ? 'Ver solo los títulos' : 'Abrir todos los temas'; if (b.textContent !== t) b.textContent = t; };
    L.forEach((t) => t.addEventListener('toggle', rotulo)); rotulo();
    return [b, h('div', { class: 'reg-temas' }, ...L)];
  }
  function pintar() {
    const F = fuentesDe(r);
    titulo.textContent = `${r.n} hoy`; d.el.setAttribute('aria-label', `${r.n} hoy`); elige.poner(r.cod);
    cont.replaceChildren(
      h('p', { class: 'reg-entrada' }, r.entrada),
      parte('hoy', 'reg-hoy', 'Contexto actual', 'Qué pasa en la región', `${r.puntos.length} temas`, ...temas()),
      parte('inv', 'reg-inv', 'Preguntas de investigación', '¿Qué hacer con esta información?', `${r.preguntas.length} preguntas`,
        h('ol', { class: 'reg-qs' }, ...r.preguntas.map((q, i) => h('li', { class: 'reg-q' }, h('span', { class: 'reg-num', 'aria-hidden': 'true' }, String(i + 1)), h('div', {}, h('h4', {}, q.tipo), h('p', {}, q.x), q.ir ? ir(q.ir) : null))))),
      parte('fuentes', 'reg-fuentes', 'Referencias APA 7', 'Fuentes', `${F.length} referencias`,
        h('ul', {}, ...F.map((f) => h('li', { html: f.apa }))), h('p', { class: 'reg-de' }, `Referencias en formato APA, 7.ª edición, revisadas el ${COTEJADO}. Las direcciones son solo texto: la app no necesita internet para mostrar esta página. Las cifras cambian con los años; antes de citarlas, revise la fuente.`)));
    d.cuerpo.scrollTop = 0;
  }
  function armar() {
    d = crearDialogo('regionHoy', 'La región hoy', 'dlg-reg'); titulo = d.el.querySelector('.dlg-cab h2');
    elige = segmentado(REGIONES.map((x) => [x.cod, x.n]), 1, (cod) => { app.voz.detener(); r = contextoDe(cod); pintar(); }, 'reg-elige'); elige.setAttribute('aria-label', 'Región');
    cont = h('div', { class: 'fd-cont reg-cont', tabindex: '0', role: 'document', 'aria-label': 'Texto de la región' });
    bVoz = app.voz.boton((o) => app.voz.region(d.cuerpo, cont, o));
    d.cuerpo.append(elige, cont); d.pie.append(bVoz, h('button', { class: 'btn', onclick: () => cerrarDialogo() }, 'Cerrar'));
    ventana = hacerEstirable(d, 'region-ventana');
  }
  /** cod: código de la región (1, 2 o 6) · origen: adónde vuelve el foco */
  app.leerRegion = (cod, origen) => {
    const x = contextoDe(cod); if (!x) return false;
    if (!d) armar();
    app.antesDeVentana(); app.voz.detener(); r = x;
    abrirDialogo(d.el, { origen: origen || document.activeElement, foco: d.el.querySelector('.dlg-x'), teclas: ventana.teclas, alCerrar: () => { app.voz.detener(); cont.replaceChildren(); app.despertar(); } });
    ventana.acomodar(); pintar(); return true;
  };
}
