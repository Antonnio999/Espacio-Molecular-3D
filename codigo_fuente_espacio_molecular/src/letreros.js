// Letreros 3D en tres niveles (Todos / Al pasar / Ninguno), con anticolisión en 2D:
// si dos letreros se pisan en la pantalla, el de menor prioridad se corre un poco hacia arriba o abajo
// (sin mover su lugar en el espacio) y, si no hay dónde, se atenúa.
import * as THREE from 'three';
import { leer, escribir } from './almacen.js';

export const NIVELES = [['todos', 'Todos'], ['pasar', 'Al pasar'], ['ninguno', 'Ninguno']];
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
const OPCIONES = [0, 1.08, -1.08]; // cuántas “alturas” se puede correr un letrero

export function crearLetreros(app) {
  let nivel = leer('letreros', 'todos');
  if (!NIVELES.some(([v]) => v === nivel)) nivel = 'todos';
  let lista = [], tBuscar = 0, tCalcular = 0;
  const puntero = { x: -1e4, y: -1e4 };
  const lienzo = app.renderer.domElement;
  const mover = (e) => { const r = lienzo.getBoundingClientRect(); puntero.x = e.clientX - r.left; puntero.y = e.clientY - r.top; };
  lienzo.addEventListener('pointermove', mover);
  lienzo.addEventListener('pointerdown', mover);
  lienzo.addEventListener('pointerleave', () => { puntero.x = puntero.y = -1e4; });

  function buscar() {
    lista = [];
    app.scene.traverseVisible((o) => {
      if (!o.isSprite || !o.userData.letrero || !o.material.sizeAttenuation) return;
      if (!o.userData.lt) o.userData.lt = { centro: o.center.clone(), base: o.material.opacity, puesto: null, f: 1, fMeta: 1, d: 0, dMeta: 0 };
      lista.push(o);
    });
  }

  // rectángulo del letrero en la pantalla (en píxeles), con su centro de anclaje original
  function rect(s, W, H) {
    s.getWorldPosition(_p); s.getWorldScale(_s);
    _v.copy(_p).applyMatrix4(app.camera.matrixWorldInverse);
    const prof = -_v.z;
    if (prof <= app.camera.near) return null;
    _p.project(app.camera);
    const x = (_p.x + 1) / 2 * W, y = (1 - _p.y) / 2 * H;
    const ppu = H / (2 * prof * Math.tan(THREE.MathUtils.degToRad(app.camera.fov) / 2));
    const w = _s.x * ppu, h = _s.y * ppu, c = s.userData.lt.centro;
    return { x0: x - c.x * w, y0: y - (1 - c.y) * h, w, h, prof };
  }
  const pisa = (a, b) => {
    const ix = Math.min(a.x0 + a.w, b.x0 + b.w) - Math.max(a.x0, b.x0);
    const iy = Math.min(a.y0 + a.h, b.y0 + b.h) - Math.max(a.y0, b.y0);
    return ix > 0 && iy > 0 && (ix * iy) > 0.14 * Math.min(a.w * a.h, b.w * b.h);
  };

  function calcular() {
    const W = lienzo.clientWidth, H = lienzo.clientHeight;
    app.camera.updateMatrixWorld();
    const datos = [];
    for (const s of lista) {
      const r = rect(s, W, H);
      if (r) datos.push({ s, r, prio: s.userData.prio || 0 });
    }
    if (nivel === 'todos') {
      datos.sort((a, b) => b.prio - a.prio || b.s.renderOrder - a.s.renderOrder || a.r.prof - b.r.prof || a.s.id - b.s.id);
      const puestos = [];
      for (const { s, r } of datos) {
        const lt = s.userData.lt;
        const orden = lt.dMeta ? [lt.dMeta, ...OPCIONES.filter(o => o !== lt.dMeta)] : OPCIONES;
        let elegido = null;
        for (const n of orden) {
          const c = { x0: r.x0, y0: r.y0 - n * r.h, w: r.w, h: r.h };
          if (!puestos.some(p => pisa(c, p))) { elegido = { n, c }; break; }
        }
        if (elegido) { lt.dMeta = elegido.n; lt.fMeta = 1; puestos.push(elegido.c); }
        else { lt.dMeta = 0; lt.fMeta = 0.22; }
      }
    } else {
      for (const { s, r } of datos) {
        const lt = s.userData.lt;
        lt.dMeta = 0;
        if (nivel === 'ninguno') { lt.fMeta = 0; continue; }
        const dx = Math.max(r.x0 - puntero.x, 0, puntero.x - (r.x0 + r.w));
        const dy = Math.max(r.y0 - puntero.y, 0, puntero.y - (r.y0 + r.h));
        lt.fMeta = Math.hypot(dx, dy) < 75 ? 1 : 0;
      }
    }
  }

  return {
    get nivel() { return nivel; },
    poner(v) { nivel = NIVELES.some(([x]) => x === v) ? v : 'todos'; escribir('letreros', nivel); tCalcular = 0; },
    actualizar(dt) {
      tBuscar -= dt; tCalcular -= dt;
      if (tBuscar <= 0) { tBuscar = 0.2; buscar(); }
      if (tCalcular <= 0) { tCalcular = 0.1; calcular(); }
      const k = Math.min(1, dt * 10);
      for (const s of lista) {
        const lt = s.userData.lt;
        // si la sección anima la transparencia de un letrero, esa pasa a ser su base
        if (lt.puesto !== null && Math.abs(s.material.opacity - lt.puesto) > 1e-3) lt.base = s.material.opacity;
        lt.f += (lt.fMeta - lt.f) * k;
        lt.d += (lt.dMeta - lt.d) * k;
        lt.puesto = lt.base * lt.f;
        s.material.opacity = lt.puesto;
        s.center.y = lt.centro.y - lt.d;
      }
    },
    // al entrar a otra sección los letreros nuevos se ven de inmediato como corresponde
    reiniciar() { lista = []; tBuscar = 0; tCalcular = 0; },
  };
}
