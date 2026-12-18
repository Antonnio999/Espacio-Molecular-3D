// «Límites del modelo» (Fase 9B): un botón discreto al final del panel de cada sección que simplifica algo y una ventana
// con 1 a 4 frases. Los textos están en avisos_modelo_datos.js. El botón vive en el panel (no en la barra de abajo, que ya
// va llena): así no tapa nada en 844×390 ni en Modo docente.
import { h, botonAccion, boton, crearDialogo, abrirDialogo, cerrarDialogo } from './ui.js';
import { AVISOS, TITULO_LIMITES, NOMBRE_PARTE } from './avisos_modelo_datos.js';

const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.2"/></svg>';
let dlg = null;

export const claveAviso = (modoId, subId) => (subId ? `${modoId}/${subId}` : modoId);

function abrir(app, clave, origen) {
  if (!dlg) {
    dlg = crearDialogo('limitesModelo', TITULO_LIMITES, 'dlg-limites');
    dlg.pie.append(boton('Entendido', () => cerrarDialogo(), 'primario'));
  }
  const frases = AVISOS[clave] || [];
  const [base] = clave.split('#');
  const [modo, sub] = base.split('/');
  const nombre = NOMBRE_PARTE[clave] || app.nombreSeccion(modo, sub || null);
  dlg.caja.querySelector('h2').textContent = `${TITULO_LIMITES} · ${nombre}`;
  dlg.el.setAttribute('aria-label', `${TITULO_LIMITES}: ${nombre}`);
  dlg.cuerpo.replaceChildren(
    h('p', { class: 'ptxt suave' }, 'Todo modelo simplifica la realidad para poder mostrarla. En esta escena:'),
    h('ul', { class: 'plista' }, ...frases.map((t) => h('li', {}, t))));
  abrirDialogo(dlg.el, { origen });
}

// Pone (o quita) el botón del panel según la clave de la sección. Se puede llamar muchas veces: reusa el que ya está.
export function ponerAvisoModelo(app, clave) {
  let cont = app.panel.querySelector(':scope > .limites-modelo');
  if (!AVISOS[clave]) { if (cont) cont.remove(); return null; }
  if (!cont) {
    cont = h('div', { class: 'limites-modelo', 'data-quedar': '' });
    const b = botonAccion({ icono: ICONO, texto: TITULO_LIMITES, titulo: 'Qué simplifica este modelo', alPresionar: () => abrir(app, cont.dataset.clave, b) });
    cont.append(b);
  }
  cont.dataset.clave = clave;
  app.panel.append(cont); // siempre al final del panel, aunque la sección haya agregado cosas después
  return cont;
}
