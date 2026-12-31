// El botón «Atrás» del teléfono (1.7.0), o deslizar desde el borde en el iPhone: primero cierra lo que esté abierto encima de la escena.
// Sin nada abierto, avisa una vez antes de salir: un roce en el borde no saca a nadie de lo que estaba haciendo.
// Se logra con una sola parada más en el historial, que se pone con el primer toque y se repone cada vez que se usa.
import { aviso } from './ui.js';

export function iniciarAtras(app, cerrar) {
  let puesta = false;
  const poner = () => { if (puesta || !app.compacto() || window.escritorio) return; try { history.replaceState({ em3d: 0 }, ''); history.pushState({ em3d: 1 }, ''); puesta = true; } catch (_) { /* este navegador no deja: «Atrás» funciona como siempre */ } };
  window.addEventListener('click', poner, { passive: true });
  window.addEventListener('popstate', (e) => {
    // «Atrás» llega a la parada de abajo (0). Un enlace pegado con la app abierta también pasa por aquí, pero sin marca: lo abre compartir.js
    const m = e.state ? e.state.em3d : null;
    if (m !== 0) { puesta = m === 1; return; }
    if (!puesta) return;
    puesta = false;
    try { history.replaceState(null, '', app.direccion || location.href); } catch (_) { /* queda la dirección anterior */ }
    if (cerrar()) { poner(); return; }
    if (app.modoId !== 'inicio') aviso('Para salir, toque «Atrás» otra vez.', 'info', 3500);
  });
}
