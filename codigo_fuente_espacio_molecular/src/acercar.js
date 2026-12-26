// Acercarse de verdad (1.4.1): antes de cada paso de acercamiento se mira qué hay bajo el puntero (o al centro) y, si hace falta, la mira de
// la cámara se corre a la superficie de ese objeto. Así se llega hasta él sin frenarse en el aire ni atravesarlo. Las reglas están en
// acercar_calc.js. La cámara no salta: la mira se corre a lo largo de la dirección en que ya se está mirando.
import * as THREE from 'three';
import { nuevaMira } from './acercar_calc.js';
import { CAPA_MOLDE } from './lotes.js';

const VALE = 250; // milisegundos que sirve lo que se vio bajo el puntero
export function iniciarAcercar(app) {
  const { camera, controls, scene, vista } = app, el = app.renderer.domElement;
  const rayo = new THREE.Raycaster(); rayo.layers.enable(CAPA_MOLDE);
  const frente = new THREE.Vector3(), punto = new THREE.Vector3(), ptr = new THREE.Vector2(), piezas = [], toques = [];
  let hay = false, cuando = -1e9, px = 0, py = 0;
  const juntar = (o) => {
    if (!o.isMesh || o.userData.derivado) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.visible && (!m.transparent || m.opacity > 0.4)) piezas.push(o); // las nubes, los halos y el vidrio no detienen
  };
  // x, y: dónde se apunta, en píxeles de la ventana; sin ellos, al centro de la vista
  function mirar(x, y) {
    const ahora = performance.now(), centro = x === undefined;
    if (centro) { x = -1; y = -1; }
    if (ahora - cuando < VALE && Math.hypot(x - px, y - py) < 4) return;
    cuando = ahora; px = x; py = y;
    camera.updateMatrixWorld();
    if (centro) rayo.set(camera.position, camera.getWorldDirection(frente));
    else {
      const r = vista.rect;
      rayo.setFromCamera(ptr.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera);
    }
    piezas.length = 0; toques.length = 0;
    scene.traverseVisible(juntar);
    rayo.intersectObjects(piezas, false, toques);
    hay = toques.length > 0;
    if (hay) punto.copy(toques[0].point);
    piezas.length = 0; toques.length = 0;
  }
  app.alAcercar = (x, y) => {
    if (!controls.enabled || app.modoId === 'inicio') return;
    mirar(x, y);
    if (!hay) return;
    camera.getWorldDirection(frente);
    const d = (punto.x - camera.position.x) * frente.x + (punto.y - camera.position.y) * frente.y + (punto.z - camera.position.z) * frente.z;
    const r = nuevaMira(camera.position.distanceTo(controls.target), d, vista.lejos || 10);
    if (r !== null) controls.target.copy(camera.position).addScaledVector(frente, Math.max(r, controls.minDistance));
  };
  // en captura y en la ventana: pasa antes que OrbitControls
  window.addEventListener('wheel', (e) => { if (e.target === el && e.deltaY < 0) app.alAcercar(e.clientX, e.clientY); }, { capture: true, passive: true });
  // pellizco con dos dedos: apunta al punto medio
  const dedos = new Map(); let antes = 0;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { dedos.set(e.pointerId, [e.clientX, e.clientY]); antes = 0; } }, { capture: true, passive: true });
  window.addEventListener('pointermove', (e) => {
    const p = dedos.get(e.pointerId);
    if (!p) return;
    p[0] = e.clientX; p[1] = e.clientY;
    if (dedos.size !== 2) return;
    const [a, b] = dedos.values(), abre = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (antes && abre > antes) app.alAcercar((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    antes = abre;
  }, { capture: true, passive: true });
  for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, (e) => { dedos.delete(e.pointerId); antes = 0; }, { capture: true, passive: true });
}
