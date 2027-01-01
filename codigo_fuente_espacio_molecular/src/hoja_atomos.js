// Botones «Átomos» e «Info» del celular (1.7.0). En un teléfono, la barra rápida de elementos y las herramientas no van fijas sobre
// el 3D: esperan en una hoja baja que se abre con «Átomos» y se cierra con la ×, deslizándola o tocando la escena.
// En el computador cada cosa sigue en su lugar de siempre: al pasar de una pantalla a otra, las piezas van y vuelven.
// Los mini-dioramas de 1.° medio la usan con otro nombre («Medir») y sin la barra de elementos: { nombre, icono, sinBarra, alAcomodar(esCelular) }.
import { h, IC } from './ui.js';

const ATOMOS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="9" r="4.2"/><circle cx="17" cy="7" r="2.6"/><circle cx="15.5" cy="16.5" r="3.6"/></svg>';

export function iniciarHojaAtomos(app, pie) {
  const titulo = h('span', { class: 'hoja-tit' }), cuerpo = h('div', { class: 'ha-cuerpo' });
  const cierra = h('button', { class: 'hoja-x', title: 'Cerrar', 'aria-label': 'Cerrar «Átomos»', html: IC.x, onclick: () => A.abrir(false, true) });
  const el = h('aside', { id: 'hojaAtomos', hidden: true, 'aria-label': 'Átomos y herramientas' }, h('div', { class: 'ha-cab' }, titulo, cierra), cuerpo);
  const senal = h('span', { class: 'pie-senal', 'aria-hidden': 'true', hidden: true });
  const btn = h('button', { class: 'rb', id: 'btnAtomos', hidden: true, 'aria-expanded': 'false', 'aria-controls': 'hojaAtomos', onclick: () => { if (el.hidden) app.anuncio.despejar(); A.abrir(el.hidden, true); } }, h('span', { html: ATOMOS, class: 'pie-ico' }), h('span', { class: 'rb-t' }, 'Átomos'), senal);
  const [bIco, bTxt] = btn.children;
  const info = h('button', { class: 'rb', id: 'btnInfo', hidden: true, onclick: () => cfg && cfg.info && cfg.info.alTocar() }, h('span', { html: IC.info, class: 'pie-ico' }), h('span', { class: 'rb-t' }, 'Info'));
  document.getElementById('inferior').before(el);
  pie.append(btn, info);
  // más elementos que los de la barra rápida: están en la tabla de «Leer»
  const mas = h('button', { class: 'ha-mas', 'aria-label': 'Más elementos: abrir la tabla periódica', title: 'Más elementos', onclick: () => { app.panelEn('completo'); const t = app.panel.querySelector('.pal-b'); if (t) t.scrollIntoView({ block: 'center' }); } }, 'Más');
  let cfg = null, dentro = false;
  const barra = () => document.getElementById('hotbar');
  const A = app.atomos = {
    el, botones: [btn, info],
    /** piezas: [[control, su lugar en el computador]] · herramienta(): null si es la de siempre, o { nombre, html } · info: { titulo, alTocar } */
    poner(c) { cfg = c; A.acomodar(); },
    quitar() { A.abrir(false); sacar(false); cfg = null; btn.hidden = info.hidden = true; },
    abierta: () => !el.hidden,
    abrir(si, foco = false) {
      if (!cfg || !dentro || el.hidden === !si) return;
      const cambiar = () => {
        if (si) app.dejarLugar('atomos');
        el.hidden = !si; app.raiz.classList.toggle('con-atomos', si);
        btn.setAttribute('aria-expanded', String(si));
      };
      // de pie va abajo y es baja: la vista se queda quieta. Acostado va al costado: el modelo se corre para no quedar detrás
      if (app.raiz.clientWidth > app.raiz.clientHeight) { cambiar(); app.medirMarco(); app.zonaCambio(); } else app.retenerVista(cambiar);
      if (foco) (si ? cierra : btn).focus({ preventScroll: true });
      if (app.despertar) app.despertar();
    },
    /** la herramienta que no es la de siempre se avisa en el botón: con la hoja cerrada, «Quitar» quedaría puesta sin que se note */
    marca() {
      const t = cfg && cfg.herramienta && cfg.herramienta();
      senal.hidden = !t; senal.innerHTML = t ? t.html : '';
      const n = `${titulo.textContent}${t ? `. Herramienta puesta: ${t.nombre}` : ''}`;
      if (btn.title !== n) { btn.title = n; btn.setAttribute('aria-label', n); }
    },
    acomodar() {
      if (!cfg) return;
      const cel = app.compacto();
      titulo.textContent = cfg.titulo || 'Átomos y herramientas';
      const n = cfg.nombre || 'Átomos', ico = cfg.icono || ATOMOS;
      if (bTxt.textContent !== n) { bTxt.textContent = n; bIco.innerHTML = ico; cierra.setAttribute('aria-label', `Cerrar «${n}»`); el.setAttribute('aria-label', cfg.nombre ? titulo.textContent : 'Átomos y herramientas'); }
      if (cfg.alAcomodar) cfg.alAcomodar(cel);
      if (cel && !dentro) {
        if (!cfg.sinBarra) { barra().append(mas); cuerpo.append(barra()); }
        cuerpo.append(...cfg.piezas.map(([p]) => p));
        dentro = true;
      } else if (!cel && dentro) { A.abrir(false); sacar(true); }
      btn.hidden = !cel; info.hidden = !cel || !cfg.info;
      if (cfg.info) { info.title = cfg.info.titulo; info.setAttribute('aria-label', cfg.info.titulo); }
      app.refrescarHotbar(); app.refrescarBarra();
      A.marca();
    },
  };
  function sacar(volver) {
    if (!dentro) return;
    dentro = false; mas.remove();
    if (!cfg.sinBarra) document.getElementById('barra').before(barra());
    for (const [p, casa] of cfg.piezas) if (volver && casa.isConnected) casa.append(p); else p.remove();
    cuerpo.replaceChildren();
    app.refrescarHotbar();
  }
  return A;
}
