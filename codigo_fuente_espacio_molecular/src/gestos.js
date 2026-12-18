// Trackpad y Magic Mouse sobre el espacio 3D (Fase 9D, 7.4). La lógica de decisión está en plataforma.js (se prueba en Node);
// aquí solo se conecta con la escena. Todo lo nuevo vale solo en Mac, salvo lo que la persona elige en Ajustes:
//   · pellizco (wheel con ctrlKey) → zoom suave, siempre dentro de los límites de la cámara (los pone OrbitControls)
//   · dos dedos / Magic Mouse (wheel sin ctrlKey, deltas chicos) → orbitar o hacer zoom, según Ajustes (D17)
//   · ⌥ + arrastrar → desplazar la vista, sin clic derecho
//   · gesturestart / gesturechange (Safari y WKWebView) → no hacen zoom a toda la página; sirven de respaldo del pellizco
import * as THREE from 'three';
import { MAC, clasificarRueda, deltaPellizco, deltaGesto, RAD_POR_PX } from './plataforma.js';

// Qué hacen dos dedos en el trackpad: 'orbitar' (por defecto en Mac) o 'zoom' (lo que siempre hizo en los demás equipos)
export function dosDedos(app) {
  const v = app && app.ajustes && app.ajustes.dosDedos;
  return v === 'orbitar' || v === 'zoom' ? v : (MAC ? 'orbitar' : 'zoom');
}

export function iniciarGestos(app) {
  const el = app.renderer.domElement, controls = app.controls, camera = app.camera;
  const EPS = 0.02;
  let ultimoPellizco = -1e9;

  // El zoom lo hace OrbitControls (con sus límites y el zoom hacia el cursor): se le entrega una rueda "sintética" ya escalada
  const rueda = (base, deltaY) => {
    const s = new WheelEvent('wheel', { deltaX: 0, deltaY, deltaMode: 0, clientX: base.clientX, clientY: base.clientY, bubbles: true, cancelable: true });
    s.__em3d = true;
    el.dispatchEvent(s);
  };
  // Orbitar sin tocar nada más: se mueve la cámara sobre una esfera alrededor del punto que mira
  const orbitar = (dx, dy) => {
    const off = camera.position.clone().sub(controls.target);
    const sph = new THREE.Spherical().setFromVector3(off);
    sph.theta += dx * RAD_POR_PX;
    sph.phi += dy * RAD_POR_PX;
    sph.phi = Math.max(controls.minPolarAngle + EPS, Math.min(controls.maxPolarAngle - EPS, sph.phi));
    // el tope horizontal solo existe con limitarGiro(…, { estricto: true }); si no, min y max valen ±Infinity y el giro es libre
    sph.theta = Math.max(controls.minAzimuthAngle, Math.min(controls.maxAzimuthAngle, sph.theta));
    camera.position.copy(controls.target).add(off.setFromSpherical(sph));
    camera.lookAt(controls.target);
    app.despertar();
  };

  window.addEventListener('wheel', (e) => {
    if (e.__em3d || e.target !== el || !controls.enabled) return;
    const clase = clasificarRueda(e);
    if (clase === 'pellizco') {
      if (!MAC) return;                                   // en los demás equipos todo sigue como siempre
      ultimoPellizco = performance.now();
      e.preventDefault(); e.stopPropagation();
      rueda(e, deltaPellizco(e.deltaY));
    } else if (clase === 'trackpad') {
      // en Mac vale por defecto; en otros equipos solo si la persona eligió “Orbitar” en Ajustes
      const quiere = (MAC || (app.ajustes && app.ajustes.dosDedos === 'orbitar')) && dosDedos(app) === 'orbitar';
      if (!quiere) return;
      e.preventDefault(); e.stopPropagation();
      orbitar(e.deltaX, e.deltaY);
    }
  }, { capture: true, passive: false });

  // ⌥ + arrastrar desplaza la vista: durante ese arrastre, el botón izquierdo de OrbitControls pasa de girar a desplazar
  let izquierdo = null;
  const soltar = () => { if (izquierdo !== null) { controls.mouseButtons.LEFT = izquierdo; izquierdo = null; } };
  if (MAC) {
    window.addEventListener('pointerdown', (e) => {
      if (e.target !== el || e.button !== 0 || !e.altKey || e.ctrlKey || e.metaKey || e.pointerType !== 'mouse') return;
      if (izquierdo === null) izquierdo = controls.mouseButtons.LEFT;
      controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    }, true);
    for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, soltar, true);
    window.addEventListener('blur', soltar);
  }

  // Gestos de Safari: la página no debe agrandarse (comoapp.js ya frena el zoom de la página con ctrl + rueda).
  // Si el pellizco no llegó como rueda, el gesto sirve de respaldo (un respaldo, no los dos a la vez).
  let escala = 1;
  const gesto = (e) => { if (e.target === el) e.preventDefault(); };
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) window.addEventListener(t, gesto, { passive: false });
  window.addEventListener('gesturestart', (e) => { if (e.target === el) escala = e.scale || 1; });
  window.addEventListener('gesturechange', (e) => {
    if (e.target !== el || !controls.enabled) return;
    const ahora = e.scale || 1;
    if (performance.now() - ultimoPellizco > 250) {
      const d = deltaGesto(ahora, escala, controls.zoomSpeed);
      if (d) rueda({ clientX: innerWidth / 2, clientY: innerHeight / 2 }, d);
    }
    escala = ahora;
  });
}
