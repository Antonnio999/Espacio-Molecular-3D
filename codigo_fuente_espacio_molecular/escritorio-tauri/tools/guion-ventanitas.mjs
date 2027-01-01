// Las listas que se abren desde un botón (ejemplos, «Capas», secciones, «Más»): enteras dentro de la pantalla o, si son largas, con
// deslizamiento, y con su primera y su última opción al alcance. Recorre las 93 secciones, sin mover el mouse. Con probar-clics.mjs:
//   node tools/probar-clics.mjs --guion=ventanitas --salida=ventanitas --tamanos=1366x768,390x844,844x390
//   VENTANITAS=enlace-formacion,vida-traza node tools/probar-clics.mjs --guion=ventanitas
import { SECCIONES } from './edge.mjs';

const MEDIR = `(async()=>{
  const ver = (e) => !!e && e.getClientRects().length > 0, dentro = (r) => r.top >= -1 && r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, malas = []; let vistas = 0;
  const pausa = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
  for (const b of [...document.querySelectorAll('.cr-c, .capas-b, #btnMas, #btnSecciones')].filter((x) => ver(x) && !x.disabled)) {
    const que = b.id || b.className.split(' ')[0]; b.click(); await pausa();
    const v = [...document.querySelectorAll('.ventanita')].find(ver); if (!v) continue;
    vistas++; const r = v.getBoundingClientRect();
    if (!dentro(r)) malas.push(que + ': se sale de la pantalla (' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(', ') + ')');
    if (v.scrollWidth > v.clientWidth + 1) malas.push(que + ': se corta por el lado (' + v.scrollWidth + ' > ' + v.clientWidth + ')');
    const L = [...v.querySelectorAll('button, input, a')].filter(ver);
    for (const e of L.length ? [L[0], L[L.length - 1]] : []) { e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const q = e.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      if (!t || !(e.contains(t) || t.contains(e) || t.closest('label')?.contains(e))) malas.push(que + ': no se alcanza «' + (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30) + '»'); }
    b.click(); await pausa(); if (ver(v)) { document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await pausa(); }
  }
  return { vistas, malas };
})()`;

export async function correr(h) {
  const { js, ir, comprobar, log, tam } = h, malas = []; let total = 0;
  for (const s of process.env.VENTANITAS ? process.env.VENTANITAS.split(',') : SECCIONES) {
    await ir(s, 250); if (tam[0] <= 900) await h.panel('oculto');
    const r = await js(MEDIR); total += r.vistas; r.malas.forEach((m) => { malas.push(`${s} · ${m}`); });
  }
  malas.forEach((m) => log(`    ${m}`));
  comprobar(!malas.length, `${total} listas abiertas: todas dentro de la pantalla y con todas sus opciones al alcance${malas.length ? ` (${malas.length} con problemas)` : ''}`);
}
