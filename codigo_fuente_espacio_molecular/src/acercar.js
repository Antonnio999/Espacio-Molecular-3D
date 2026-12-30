// Acercarse de verdad (1.4.1): antes de cada paso de acercamiento se mira qué hay bajo el puntero (o al centro) y, si hace falta, la mira de
// la cámara se corre a ese objeto. Así se llega hasta él sin frenarse en el aire ni atravesarlo. Las reglas están en acercar_calc.js. La
// cámara no salta: la mira se corre a lo largo de la dirección en que ya se está mirando.
// 1.6.0: a un átomo se llega hasta que llena la pantalla, y la mira queda en su centro (si quedaba en su cara, al girar la cámara se metía
// adentro). Ningún movimiento de la persona deja la cámara dentro de una esfera ni pegada a ella: cuidar().
import * as THREE from 'three';
import { nuevaMira, minimoDe, avanceHasta, TOPE_APUNTADO, TOPE_VECINO } from './acercar_calc.js';
import { CAPA_MOLDE } from './lotes.js';
import { radioDe } from './finas.js';

const VALE = 250; // milisegundos que sirve lo que se vio bajo el puntero
const AIRE = 0.08; // lo que siempre queda entre la cámara y una esfera, por chica que sea (más que el plano de adelante: main.js)
export function iniciarAcercar(app) {
  const { camera, controls, scene, vista } = app, el = app.renderer.domElement;
  const rayo = new THREE.Raycaster(); rayo.layers.enable(CAPA_MOLDE);
  const frente = new THREE.Vector3(), punto = new THREE.Vector3(), ptr = new THREE.Vector2(), piezas = [], toques = [], hacia = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4();
  let hay = false, cuando = -1e9, px = 0, py = 0, bolas = [];
  const juntar = (o) => {
    if (!o.isMesh || o.userData.derivado || o.userData.noTocar) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m && m.visible && (!m.transparent || m.opacity > 0.4)) piezas.push(o); // las nubes, los halos y el vidrio no detienen
  };
  // una esfera maciza de la escena: { x, y, z, r }. null si no lo es (una esfera estirada tampoco cuenta)
  function bola(o, i) {
    if (o.geometry.type !== 'SphereGeometry' || o.material.side === THREE.BackSide) return null;
    _m.copy(o.matrixWorld);
    if (o.isInstancedMesh) { if (i === undefined) return null; o.getMatrixAt(i, _m); _m.premultiply(o.matrixWorld); }
    const e = _m.elements, a = Math.hypot(e[0], e[1], e[2]), b = Math.hypot(e[4], e[5], e[6]), c = Math.hypot(e[8], e[9], e[10]), r = a * (radioDe(o.geometry) || o.geometry.parameters.radius || 0);
    return r > 1e-3 && Math.max(a, b, c) - Math.min(a, b, c) < 0.02 * a ? { o: o.isInstancedMesh ? null : o, uno: r / a, x: e[12], y: e[13], z: e[14], r, apuntada: false } : null;
  }
  const lasBolas = () => piezas.map((o) => bola(o)).filter(Boolean);
  // x, y: dónde se apunta, en píxeles de la ventana; sin ellos, al centro de la vista
  function mirar(x, y) {
    const ahora = performance.now(), centro = x === undefined;
    camera.updateMatrixWorld();
    if (centro) { x = -1; y = -1; rayo.set(camera.position, camera.getWorldDirection(frente)); }
    else {
      const r = vista.rect;
      rayo.setFromCamera(ptr.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera);
    }
    hacia.copy(rayo.ray.direction); // por ahí avanza la cámara
    if (ahora - cuando < VALE && Math.hypot(x - px, y - py) < 4) return;
    cuando = ahora; px = x; py = y;
    piezas.length = 0; toques.length = 0;
    scene.traverseVisible(juntar);
    rayo.intersectObjects(piezas, false, toques);
    hay = toques.length > 0; bolas = lasBolas();
    if (hay) {
      const t = toques[0], b = bola(t.object, t.instanceId); punto.copy(t.point);
      if (b) { // un átomo: se apunta a su centro
        punto.set(b.x, b.y, b.z); b.apuntada = true;
        bolas = bolas.filter((o) => Math.hypot(o.x - b.x, o.y - b.y, o.z - b.z) > 1e-3 * b.r); bolas.push(b);
      }
    }
    piezas.length = 0; toques.length = 0;
  }
  const minimo = () => minimoDe(vista.lejos || 10);
  app.alAcercar = (x, y) => {
    if (!controls.enabled || app.modoId === 'inicio') return;
    mirar(x, y); controls.minDistance = minimo();
    if (hay) {
      camera.getWorldDirection(frente);
      const d = (punto.x - camera.position.x) * frente.x + (punto.y - camera.position.y) * frente.y + (punto.z - camera.position.z) * frente.z;
      const r = nuevaMira(camera.position.distanceTo(controls.target), d, vista.lejos || 10);
      if (r !== null) controls.target.copy(camera.position).addScaledVector(frente, Math.max(r, controls.minDistance));
    }
    // cuánto falta para la primera esfera del camino: este paso no avanza más que eso
    let libre = Infinity;
    for (const b of bolas) libre = Math.min(libre, avanceHasta(_c.set(b.x, b.y, b.z).sub(camera.position), hacia, b.r, b.apuntada ? TOPE_APUNTADO * b.r : Math.max(TOPE_VECINO * b.r, b.r + AIRE)));
    if (libre < Infinity) { const radio = camera.position.distanceTo(controls.target); controls.minDistance = Math.min(radio, Math.max(controls.minDistance, radio - libre)); }
  };
  // En cada cuadro, después de mover la cámara. El tope de recién era solo para ese paso. Y si la cámara iba a entrar en una esfera (al girar, al
  // recorrer con las teclas, o porque el átomo se movió hacia ella), se desliza por fuera
  const miraAntes = new THREE.Vector3(); let vistas = -1e9, recintos = new WeakSet(); // recintos: las esferas que ya rodeaban a la cámara al entrar (un mundo mirado desde adentro)
  app.cuidarCamara = () => {
    const p = camera.position, t = controls.target;
    if (controls.minDistance !== minimo() && vista.lejos) controls.minDistance = minimo();
    if (!vista.movida && vista.quieta > 0.3 && !vista.recintos) { vista.recintos = true; piezas.length = 0; scene.traverseVisible(juntar); for (const b of lasBolas()) if (b.o && p.distanceTo(b) < b.r) recintos.add(b.o); piezas.length = 0; }
    if (vista.movida && !app.viajando && app.modoId !== 'inicio') {
      const ahora = performance.now();
      if (ahora - vistas > VALE) { vistas = ahora; piezas.length = 0; scene.traverseVisible(juntar); const ap = bolas.find((b) => b.apuntada); bolas = lasBolas(); piezas.length = 0; if (ap) for (const b of bolas) b.apuntada = Math.hypot(b.x - ap.x, b.y - ap.y, b.z - ap.z) < 0.5 * b.r; }
      const corre = !miraAntes.equals(t); // recorriendo: la mira va con la cámara; girando, se queda
      for (const b of bolas) {
        if (b.o) { const e = b.o.matrixWorld.elements; b.x = e[12]; b.y = e[13]; b.z = e[14]; b.r = b.uno * Math.hypot(e[0], e[1], e[2]); } // dónde está y cuánto mide ahora
        const min = Math.max(TOPE_VECINO * b.r, b.r + AIRE), d = _c.copy(p).sub(b).length();
        if (d >= min || d < 1e-6 || (b.o && recintos.has(b.o))) continue;
        _c.multiplyScalar(min / d - 1); p.add(_c); if (corre) t.add(_c); else camera.lookAt(t);
      }
    }
    miraAntes.copy(t);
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
