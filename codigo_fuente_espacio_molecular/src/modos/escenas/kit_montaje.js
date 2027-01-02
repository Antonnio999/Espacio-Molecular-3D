// Kit de 1.° medio (1.7.0) · El armazón de un escenario: la maqueta a un lado y la lupa al otro (arriba, con el celular de pie), los letreros de la
// lupa, las capas, los medidores, la nota de los errores, los retos y las hojas «Medir» e «Info» del celular. La escena pone el resto.
import * as THREE from 'three';
import { h, boton, segmentado, ponerTexto, panelDerecho, quitarPanelDer } from '../../ui.js';
import { LIVIANO } from '../../dispositivo.js';
import { ponerAvisoModelo } from '../../avisos_modelo.js';
import { cajaDe, esAlta, esBaja, v3 } from './taller.js';
import { formula, especie } from './reac_datos.js';
import { crearCapas, botonCapas } from './kit_diorama.js';
import { tablero, grande, MEDIR } from './kit_medidor.js';
import { lupa } from './kit_lupa.js';
import { consecuencia, notaDeError } from './kit_errores.js';
import { tableroRetos, RETO } from './kit_retos.js';

/** [[clave, cuántas], …] en palabras: «4 FeO(OH), 9 Fe y 7 O₂» */
export const enLista = (l) => l.map(([k, n]) => `${n} ${formula(k)}`).join(', ').replace(/, ([^,]*)$/, ' y $1');
/** «Predigo que…» de la barra: se elige antes y queda fija cuando parte la prueba. borrar() al cambiar algo; seguir(nuevo) en cada cuadro */
export function prediccion(app, que, nombre, opciones) {
  let v = null, fija = null; const s = segmentado(opciones, null, (x) => { v = x; app.despertar(); }); s.setAttribute('aria-label', nombre);
  return {
    el: h('div', { 'data-dock': '', 'data-junto': '' }, h('span', { class: 'dk-t' }, que), s), get fija() { return fija; },
    borrar() { v = null; s.poner(null); }, seguir(nuevo) { fija = nuevo ? null : fija ?? v; }, dice: (real, usted) => (!fija ? '' : fija === real ? ' ✓ Acertó.' : ` Usted predijo ${usted(fija)}.`),
  };
}
const LUGAR = (q) => (q ? { g: [0, -3.9], lupa: [0, 4.1, 0.95] } : { g: [-5, -1.95, 1.35], lupa: [4.2, 0.15, 1] });

/** montaje(app, tl, op) → lo común, ya armado. En op:
 *  aviso: [clave de la parte, clave de la sección] · que: cómo se llama el fenómeno en «Ver todo junto» · caja: [x0, y0, x1, y1] de la maqueta con sus
 *  letreros · desde: el punto de la maqueta que agranda la lupa · titulo, caras: de la lupa · lugar(pie, baja, conLupa) y cajas(…): si no basta lo de
 *  siempre · alColocar(pie, baja, conLupa) · medidores (lista o función, se piden al final), nota, numero · errores, foto, montar(v): la deja como la pide
 *  un reto · panel: cómo se llama lo que va sobre los retos · retos, estadoReto · piezas: lo que en el celular va a «Medir» · alojar: dónde queda la perilla · arriba: lo que va sobre los retos */
export function montaje(app, tl, op) {
  const g = new THREE.Group(); tl.raiz.add(g); if (op.aviso) ponerAvisoModelo(app, op.aviso[0]);
  const L = lupa(tl, { r: 3, desde: [0, 0, 0], caras: op.caras || (LIVIANO ? [9, 6, 7, 5] : [14, 9, 10, 7]), cerca: op.cerca || 0 }), dir = v3(0, 0.12, 1), pista = { lupa: false, ec: false }, lugar = op.lugar || LUGAR;
  const tLupa = tl.cartel(op.titulo, 0.46, 0, 0, 0), tCuenta = tl.cartel('Hay', 0.46, 0, 0, 0), tEc = tl.cartel(' ', 0.5, 0, 0, 0), ecH = h('p', { class: 'ptxt km-ec' });
  const letras = (...l) => l.forEach((s) => { s.userData.minPx = 22.6 * (s.userData.lineas || 1); s.userData.agranda = 2.6; }); letras(tLupa, tCuenta, tEc); // letra de 13 px o más en todos los tamaños
  let alta = null, baja = false, solo = false, retos = null, num = null;
  const caja = () => {
    const l = pista.lupa, b = baja ? 0.5 : 0, [x, y, e] = lugar(alta, baja, l).lupa; // acostado, la letra ocupa más de la escena
    if (solo) return cajaDe(x - 3.4 * e, y - (alta ? 3.7 : 4.1) * e - b, x + 3.4 * e, y + 3.85 * e, 0.6);
    if (op.cajas) return cajaDe(...op.cajas(alta, baja, l), 1.2);
    const p = g.position, [x0, y0, x1, y1] = op.caja.map((v, i) => v * g.scale.x + (i % 2 ? p.y : p.x));
    return !l ? cajaDe(x0, y0, x1, y1, 1.2) : alta ? cajaDe(x0, y0, x1, y + 3.6, 1.2) : cajaDe(x0, Math.min(y0, -4.2 - b), 7.6, Math.max(y1, 3.95), 1.2);
  };
  function colocar(forzar = false) {
    const q = esAlta(app), p = !q && esBaja(app); if (q === alta && p === baja && !forzar) return;
    const primera = alta === null; alta = q; baja = p; const { g: [gx, gy, ge = 1], lupa: [x, y, e] } = lugar(q, p, pista.lupa), abajo = y - 3.1 * e;
    g.position.set(gx, gy, 0); g.scale.setScalar(ge); L.mover(x, y, e); L.g.position.z = 1.8; L.desde(op.desde.map((v, i) => v * ge + [gx, gy, 0][i]));
    // de pie no hay lugar para todo debajo: el recuento sube y reemplaza al título
    tLupa.position.set(x, y + 3.4 * e, 1.8); tCuenta.position.set(x, q ? y + 3.38 * e : abajo - 0.3, 1.8); tEc.position.set(x, abajo - (q ? 0.3 : p ? 1.3 : 0.85), 1.8);
    if (op.alColocar) op.alColocar(q, p, pista.lupa); ver(); if (!primera) app.cambiarEncuadre(caja());
  }
  function ver() { L.ver(pista.lupa); tLupa.visible = pista.lupa && !alta; tCuenta.visible = pista.lupa; tEc.visible = pista.ec; ecH.hidden = !pista.ec; if (op.alVer) op.alVer(pista, alta, baja); }
  const capas = crearCapas({ alCambiar(v) { const fue = pista.lupa; pista.lupa = v.lupa; pista.ec = v.ecuacion; ver(); if (fue !== v.lupa && alta !== null) colocar(true); } });

  const esc = { errores: op.errores, montar: op.montar, foto: op.foto }, nota = notaDeError(esc), notaCasa = h('div', {}, nota.el), casaM = h('div', { class: 'consigna km-casa' }), casaR = h('div', {});
  let tab = null;
  function abrirRetos() {
    retos = tableroRetos(app, { retos: op.retos, estado: op.estadoReto, verEnEscena(r, v, res) { if (app.compacto()) app.abrirHoja(false); if (!res.bien && op.errores[v.error]) consecuencia(esc, v.error); else op.montar(v.ver); } });
    casaR.replaceChildren(retos.el);
    if (app.raiz.classList.contains('centro-angosto')) requestAnimationFrame(() => app.zonaCambio()); // en una ventana chica el reto tapaba la maqueta: la vista se corre al hueco que queda
  }
  const M = {
    g, L, capas, pista, nota, notaCasa, ecH, dir, caja, colocar, letras, tCuenta, tEc,
    /** el botón «Ver todo junto», listo para la barra */ boton: h('div', { 'data-dock': '', 'data-guarda': '' }, botonCapas(capas, op.que)),
    get alta() { return alta; }, get baja() { return baja; }, get num() { return num; },
    ecuacion(t, largo = t) { tl.escribir(tEc, t); ponerTexto(ecH, largo); },
    /** la primera frase: con el celular de pie repite los botones y le quita 60 px a la escena */ inicio(fin, t) { fin.decir(alta ? '' : t); if (alta) app.anuncio.quitarGuia(); },
    contar(t) { tl.escribir(tCuenta, t); },
    titulo(t) { tl.escribir(tLupa, t); },
    /** tocar una molécula de la lupa dice qué es (op.dice: { clave: frase }) */
    pasar(ray) { const q = L.quien(ray); return q && q.k ? 'pointer' : false; },
    tocar(ray) { const q = L.quien(ray); if (!q || !q.k) { app.ficha.ocultar(); return false; } app.ficha.mostrar({ titulo: formula(q.k), html: `<p>${(op.dice && op.dice[q.k]) || especie(q.k).n}</p>` }); return true; },
    /** Con los controles ya armados: medidores, panel de retos y hojas del celular */
    listo({ medidores, nota: pie, numero, arriba = null, piezas = [], despues = [], alojar = () => {} }) {
      tab = tablero(medidores, pie); if (medidores.length === 2 || (medidores.length > 2 && app.compacto())) tab.classList.add('dos'); casaM.append(tab); app.centro.append(casaM); num = numero ? grande(app, numero) : null;
      const movil = app.compacto(), pd = panelDerecho(app, arriba && !movil ? `${op.panel || 'Gráfico'} y retos` : 'Retos', { corto: 'Retos', clase: 'pd-retos', icono: RETO, alCambiar(si) { if (si && app.compacto()) app.anuncio.quitarAviso(); if (si && app.compacto() && !retos) abrirRetos(); } });
      if (arriba) pd.cuerpo.append(arriba); pd.cuerpo.append(casaR); casaR.append(boton('Hacer un reto', () => { abrirRetos(); const q = casaR.querySelector('.kr-q'); if (q) q.focus(); }, 'primario'));
      const verLupa = (si) => { solo = si; if (si) capas.avanzar(2); if (alta === null) colocar(); app.encuadrarLibre(caja(), dir, 1.04, { suave: true }); };
      app.atomos.poner({ titulo: 'Medir', nombre: 'Medir', icono: MEDIR, sinBarra: true, piezas: [...piezas, [tab, casaM], [nota.el, notaCasa], ...despues], alAcomodar: alojar, info: { titulo: 'Ver la lupa de cerca con la ecuación', alTocar: () => { app.cerrarHojas(); verLupa(!solo); } } });
      alojar(); colocar(); capas.avisar(); ver();
    },
    /** lo que usan las pruebas, igual en todos */
    vida: { capas, montar: op.montar, errar: (id) => consecuencia(esc, id), retos: () => retos, lupa: L, foto: () => ({ ...op.foto(), lupa: L.g.visible, ec: pista.ec }) },
    salir() { if (op.aviso) ponerAvisoModelo(app, op.aviso[1]); app.ficha.ocultar(); app.atomos.quitar(); casaM.remove(); if (num) num.quitar(); if (retos) retos.quitar(); quitarPanelDer(app); },
  };
  return M;
}
