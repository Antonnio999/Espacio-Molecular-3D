// Los dedos sobre la pantalla (1.7.0): qué fue un toque, qué un arrastre y qué un pellizco. Las reglas están en toque_calc.js.
// Se enciende antes que las escenas: así, cuando a ellas les llega un dedo, aquí ya está anotado.
import { crearGesto } from './toque_calc.js';

export function iniciarToque(app) {
  const g = crearGesto(), lienzo = app.renderer.domElement;
  let conDedo = false, reenvia = false, usado = 0;
  const T = app.toque = {
    /** ¿ese dedo que se levantó fue un toque? Con el mouse, cada escena sigue con su propia cuenta */
    corto: () => g.toque(),
    dedos: () => g.cuantos(),
    /** true mientras se reenvía un dedo a la cámara (ver aPellizco): nadie más lo atiende */
    get reenvia() { return reenvia; },
    /** la escena respondió a este toque: las hojas abiertas se quedan como están */
    usar() { usado = performance.now(); },
    get usado() { return performance.now() - usado < 60; },
    /** Un segundo dedo llegó cuando el primero tenía tomado un átomo: era un pellizco. La cámara no vio bajar al primero, así que
        se le avisa ahora; el segundo le llega solo */
    aPellizco(primero) {
      app.controls.enabled = true;
      reenvia = true;
      try { lienzo.dispatchEvent(new PointerEvent('pointerdown', { ...primero, pointerType: 'touch', button: 0, buttons: 1 })); } catch (_) { /* ese dedo ya no está */ }
      reenvia = false;
    },
  };
  const anota = (e) => !reenvia && e.pointerType === 'touch';
  window.addEventListener('pointerdown', (e) => { if (reenvia) return; conDedo = e.pointerType === 'touch'; if (conDedo) g.baja(e.pointerId, e.clientX, e.clientY, e.timeStamp, e.isPrimary); }, { capture: true, passive: true });
  window.addEventListener('pointermove', (e) => { if (anota(e)) g.mueve(e.pointerId, e.clientX, e.clientY); }, { capture: true, passive: true });
  window.addEventListener('pointerup', (e) => { if (anota(e)) g.sube(e.pointerId, e.clientX, e.clientY, e.timeStamp); }, { capture: true, passive: true });
  window.addEventListener('pointercancel', (e) => { if (anota(e)) g.corta(e.pointerId); }, { capture: true, passive: true });
  window.addEventListener('blur', () => g.vacia());
  document.addEventListener('visibilitychange', () => { if (document.hidden) g.vacia(); });
  // un dedo que rozó un botón mientras se deslizaba no lo aprieta (los deslizadores, los campos y las casillas que se arrastran, sí)
  window.addEventListener('click', (e) => {
    if (!conDedo || !e.detail || !g.arrastre() || !e.target.closest || !app.raiz.contains(e.target) || e.target.closest('input, select, textarea, label')) return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  return T;
}
