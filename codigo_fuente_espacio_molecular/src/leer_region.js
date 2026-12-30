// «Más información» de una región del mapa de Chile (1.6.0): qué pasa hoy ahí, qué hacer con esa información y de dónde sale cada
// dato, en APA 7. Los textos están en data/regiones_contexto.js y viajan dentro de la app: aquí no se carga nada de internet.
import { h, crearDialogo, abrirDialogo, cerrarDialogo, segmentado } from './ui.js';
import { REGIONES, FUENTES, COTEJADO, contextoDe, fuentesDe } from './data/regiones_contexto.js';

export function iniciarLeerRegion(app) {
  let d = null, r = null, elige, cont, titulo, bVoz;
  const ir = ([modo, sub, texto]) => h('button', { class: 'btn reg-ir', onclick: () => { cerrarDialogo(); if (modo === 'mol') app.verMolecula(sub); else app.irModo(modo, sub); } }, `${texto} ›`);
  function pintar() {
    titulo.textContent = `${r.n} hoy`; d.el.setAttribute('aria-label', `${r.n} hoy`); elige.poner(r.cod);
    cont.replaceChildren(
      h('p', { class: 'reg-entrada' }, r.entrada),
      h('section', {}, h('h3', {}, 'Qué pasa en la región'), ...r.puntos.map((p) => h('div', { class: 'reg-p' }, h('h4', {}, p.t), h('p', {}, p.x), h('p', { class: 'reg-de' }, `Basado en: ${p.de.map((id) => FUENTES[id].corta).join('; ')}.`)))),
      h('section', {}, h('h3', {}, '¿Qué hacer con esta información?'), ...r.preguntas.map((q) => h('div', { class: 'reg-p reg-q' }, h('h4', {}, q.tipo), h('p', {}, q.x), q.ir ? ir(q.ir) : null))),
      h('section', { class: 'reg-fuentes' }, h('h3', {}, 'Fuentes'), h('ul', {}, ...fuentesDe(r).map((f) => h('li', { html: f.apa }))), h('p', { class: 'reg-de' }, `Referencias en formato APA, 7.ª edición, revisadas el ${COTEJADO}. Las direcciones son solo texto: la app no necesita internet para mostrar esta página. Las cifras cambian con los años; antes de citarlas, revise la fuente.`)));
    d.cuerpo.scrollTop = 0;
  }
  function armar() {
    d = crearDialogo('regionHoy', 'La región hoy', 'dlg-reg'); titulo = d.el.querySelector('.dlg-cab h2');
    elige = segmentado(REGIONES.map((x) => [x.cod, x.n]), 1, (cod) => { app.voz.detener(); r = contextoDe(cod); pintar(); }, 'reg-elige'); elige.setAttribute('aria-label', 'Región');
    cont = h('div', { class: 'fd-cont reg-cont', tabindex: '0', role: 'document', 'aria-label': 'Texto de la región' });
    bVoz = app.voz.boton((o) => app.voz.region(d.cuerpo, cont, o));
    d.cuerpo.append(elige, cont); d.pie.append(bVoz, h('button', { class: 'btn', onclick: () => cerrarDialogo() }, 'Cerrar'));
  }
  /** cod: código de la región (1, 2 o 6) · origen: adónde vuelve el foco */
  app.leerRegion = (cod, origen) => {
    const x = contextoDe(cod); if (!x) return false;
    if (!d) armar();
    app.antesDeVentana(); app.voz.detener(); r = x;
    abrirDialogo(d.el, { origen: origen || document.activeElement, alCerrar: () => { app.voz.detener(); cont.replaceChildren(); app.despertar(); } });
    pintar(); return true;
  };
}
