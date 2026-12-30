// «Movimiento» y «Necesito calma» (1.5.0). Tres niveles: todo, suave (el ambiente a la mitad y lo que enseña a 0,75×) y quieto. Quieto no quita
// contenido: el reproductor avanza por pasos (ui.js) y las escenas responden a cada toque y después se quedan quietas.
// «Necesito calma» hace todo de una vez —quieto, en silencio, fondo parejo y sin avisos— y otro toque lo devuelve como estaba. Va en «Más», en
// las opciones del Modo docente, en Ajustes y en la tecla Pausa, y no cambia lo que la persona eligió en Ajustes.
import { aviso, limpiarAvisos, cerrarVentanitas, escribiendo, interruptor } from './ui.js';
import { sonido } from './sonido.js';
import { acceso, ponerAcceso, alCambiarAcceso, nivelMovimiento } from './accesibilidad.js';

const RESPONDE = 2500, ENTRA = 1200; // ms que se mueve una escena después de un toque, y al llegar a ella
// mover la vista con el teclado no echa a andar la escena
const DE_LA_VISTA = /^(Arrow|Alt|Control|Shift|Meta|AltGraph|CapsLock|Tab|Escape|Pause|[wasd+\-=_ch]$)/i;

export function interruptorCalma(app) {
  const b = interruptor('Necesito calma', !!acceso().calma, (v) => app.calma(v), 'Todo quieto, en silencio y sin avisos. Otro toque lo devuelve como estaba (tecla Pausa)');
  b.setAttribute('data-calma-b', '');
  return b;
}

export function iniciarCalma(app) {
  const lienzo = app.renderer.domElement, btn = document.getElementById('btnCalma');
  let hasta = 0, abajo = null, helado = false;
  const mueve = (ms = RESPONDE) => { helado = false; hasta = Math.max(hasta, performance.now() + ms); app.despertar(); };
  /** Al encender la pizarra todo se detiene donde está, también un ensayo en marcha, hasta que se toque algo de la sección */
  app.aquietar = () => { hasta = 0; helado = true; };
  /** Cuánto tiempo pasa para la escena en este cuadro. Al rayar encima, el modelo se queda quieto: si no, los trazos quedarían en otra parte */
  app.marcha = (dt) => {
    const raya = !!app.pizarra && app.pizarra.activa, n = raya ? 0 : nivelMovimiento();
    if (n) return n === 1 ? dt * 0.75 : dt;
    // un ensayo que la persona echó a andar sigue hasta que termina o lo pausa; lo que se arrastra, también
    // y un péndulo no queda clavado en el aire: la escena que lo pide (`asienta`) sigue hasta que para sola
    return performance.now() < hasta || !app.controls.enabled || (!(raya && helado) && (document.querySelector('.baccion[data-estado="corriendo"]') || (app.ganchos && app.ganchos.asienta && app.ganchos.asienta()))) ? dt : 0;
  };
  window.addEventListener('pointerdown', (e) => { abajo = [e.clientX, e.clientY]; }, true);
  window.addEventListener('click', (e) => { if ((app.pizarra && app.pizarra.raya && e.target.contains && e.target.contains(lienzo)) || (e.target.closest && e.target.closest('#pizBarra, #pizAjuste'))) return; if (e.target !== lienzo || !abajo || Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) < 6) mueve(); }, true); // girar la vista no cuenta
  window.addEventListener('input', () => mueve(), true);
  window.addEventListener('pointerup', () => { if (!app.controls.enabled) mueve(); }, true);
  window.addEventListener('keydown', (e) => { if (app.pizarra && app.pizarra.activa && (e.ctrlKey || e.metaKey || /^(Enter| |Delete|Backspace)$/.test(e.key))) return; if (!DE_LA_VISTA.test(e.key) && !escribiendo(e)) mueve(); }, true);
  app.alEntrar.push(() => mueve(ENTRA));

  function pintar() {
    const si = !!acceso().calma;
    btn.setAttribute('aria-pressed', String(si));
    btn.title = si ? 'Volver a como estaba (tecla Pausa)' : 'Todo quieto, en silencio y sin avisos (tecla Pausa)';
    document.querySelectorAll('[data-calma-b]').forEach((b) => b.poner && b.poner(si));
    app.polvo.visible = !!app.ajustes.polvo && !si;
  }
  app.calma = (si = !acceso().calma) => {
    if (si === !!acceso().calma) return;
    const antes = acceso().calma;
    ponerAcceso({ calma: si ? { sonido: sonido.activo } : null });
    if (si) { sonido.silenciar(); limpiarAvisos(); app.anuncio.cerrarPreguntas(); } else if (antes.sonido) sonido.activar();
    aviso(si ? 'Todo quieto y en silencio. Para volver, toque otra vez <b>Necesito calma</b> en Más.' : 'Todo volvió a como estaba.', 'info', si ? 4000 : 1800);
  };
  btn.addEventListener('click', () => { cerrarVentanitas(); app.calma(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Pause' && !e.repeat && !escribiendo(e)) { e.preventDefault(); app.calma(); } });
  alCambiarAcceso(() => { if (!nivelMovimiento()) app.controls.autoRotate = false; pintar(); app.despertar(); });
  pintar();
}
