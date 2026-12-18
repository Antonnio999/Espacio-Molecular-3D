// Letreros 3D en tres niveles (Todos / Al pasar / Ninguno), con anticolisión en 2D:
// si dos letreros se pisan en la pantalla, el de menor prioridad se corre hacia arriba, abajo o a un lado
// (sin mover su lugar en el espacio) y, si no hay dónde, se atenúa. Respetan el área libre (lo que no tapan el panel, la barra
// ni la caja «Preguntas»), no pasan de 64 píxeles por línea y no cambian de lado al girar (histéresis de 0,25 s).
// El cálculo puro (tamaño con tope, huecos, oclusión) está en letreros_calc.js y se prueba en Node.
// Además, los que quedan muy lejos del punto que se está mirando se van apagando, y los que en la pantalla
// quedarían demasiado chicos se agrandan (sobre el tamaño que les puso la sección) hasta que se puedan leer.
import * as THREE from 'three';
import { leer, escribir } from './almacen.js';
import { factorAlto, pisa, dentro, elegirHueco, tapado, OPCIONES } from './letreros_calc.js';

export const NIVELES = [['todos', 'Todos'], ['pasar', 'Al pasar'], ['ninguno', 'Ninguno']];
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
// “lejos” se mide contra la distancia al punto que mira la cámara: hasta 1,45 veces se ve entero, desde 2,1 no se ve
const CERCA = 1.45, LEJOS = 2.1;
// cada línea de un letrero se agranda hasta 15 píxeles de alto, como mucho 1,9 veces su tamaño
const ALTO_LEGIBLE = 15, AGRANDA = 1.9;
// y ninguna línea pasa de 64 píxeles (con el Modo docente, de esos 64 por la misma proporción que sube el mínimo)
const MAX_PX = 64;
// un letrero que deja de tener su hueco libre espera esto antes de cambiar de lugar (así no salta de lado a lado al girar)
const ESPERA_HUECO = 0.25;
// (el Modo docente pide letras más grandes: ver legible())
// y si ni así llega a 12 píxeles, ya no se puede leer: se apaga
const ALTO_MIN = 12, ALTO_ENTERO = 13;
const suave = THREE.MathUtils.smoothstep;

export function crearLetreros(app) {
  let nivel = leer('letreros', 'todos');
  if (!NIVELES.some(([v]) => v === nivel)) nivel = 'todos';
  let lista = [], tBuscar = 0, tCalcular = 0, reloj = 0;
  let altoLegible = ALTO_LEGIBLE, agranda = AGRANDA;
  const puntero = { x: -1e4, y: -1e4 };
  const lienzo = app.renderer.domElement;
  const mover = (e) => { const r = lienzo.getBoundingClientRect(); puntero.x = e.clientX - r.left; puntero.y = e.clientY - r.top; };
  lienzo.addEventListener('pointermove', mover);
  lienzo.addEventListener('pointerdown', mover);
  lienzo.addEventListener('pointerleave', () => { puntero.x = puntero.y = -1e4; });

  function buscar() {
    lista = [];
    app.scene.traverseVisible((o) => {
      // userData.minPx: textos cortos que no son letreros (δ, números de la tabla) pero igual deben poder leerse
      if (!o.isSprite || !(o.userData.letrero || o.userData.minPx) || !o.material.sizeAttenuation) return;
      if (!o.userData.lt) o.userData.lt = { centro: o.center.clone(), base: o.material.opacity, puesto: null, f: 1, fMeta: 1, dx: 0, dy: 0, dxM: 0, dyM: 0, ya: false, ocupadoDesde: null, k: 1, kMeta: 1, esc: null, escP: null };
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
  // el mismo rectángulo, m veces más grande y con el mismo punto de anclaje
  const agrandado = (r, c, m) => (m === 1 ? r : { x0: r.x0 + c.x * r.w * (1 - m), y0: r.y0 + (1 - c.y) * r.h * (1 - m), w: r.w * m, h: r.h * m, prof: r.prof });
  // el rectángulo del cálculo puro: (x, y) = esquina superior izquierda
  const aCalc = (r) => ({ x: r.x0, y: r.y0, w: r.w, h: r.h });
  // esferas (átomos) en píxeles, para los letreros que no deben dibujarse encima de un átomo más cercano (userData.ocluible)
  const _q = new THREE.Vector3();
  function esferasEnPantalla(W, H) {
    const lista_ = typeof api.esferas === 'function' ? api.esferas() : null;
    if (!lista_ || !lista_.length) return null;
    const tan = Math.tan(THREE.MathUtils.degToRad(app.camera.fov) / 2);
    const out = [];
    for (const e of lista_) {
      _q.copy(e.p).applyMatrix4(app.camera.matrixWorldInverse);
      const prof = -_q.z; if (prof <= app.camera.near) continue;
      _q.copy(e.p).project(app.camera);
      out.push({ x: (_q.x + 1) / 2 * W, y: (1 - _q.y) / 2 * H, r: e.r * H / (2 * prof * tan), prof });
    }
    return out;
  }

  function calcular() {
    const W = lienzo.clientWidth, H = lienzo.clientHeight;
    app.camera.updateMatrixWorld();
    const foco = Math.max(1, app.camera.position.distanceTo(app.controls.target));
    const datos = [];
    for (const s of lista) {
      let r = rect(s, W, H);
      if (!r) continue;
      const lt = s.userData.lt, lineas = s.userData.lineas || 1;
      // ¿la escala que tiene ahora es la agrandada, o la sección acaba de ponerle la suya (cambió el texto)?
      const agrandada = lt.escP && Math.abs(s.scale.x - lt.escP.x) < 1e-4 && Math.abs(s.scale.y - lt.escP.y) < 1e-4;
      const k = agrandada ? lt.k : 1;
      const natural = r.h / k; // alto que tendría sin agrandarlo
      const minimo = s.userData.minPx ? s.userData.minPx * altoLegible / ALTO_LEGIBLE : altoLegible * lineas;
      // entre el mínimo legible y los 64 px por línea (antes solo se agrandaba: con la cámara cerca llegaban a medir cientos de px)
      lt.kMeta = factorAlto(natural, { minPx: minimo, maxPx: MAX_PX * altoLegible / ALTO_LEGIBLE * lineas, agranda });
      if (!s.userData.letrero) continue; // solo se agranda: no se apaga ni se corre
      r = agrandado(r, lt.centro, lt.kMeta / k); // así queda: con eso se calculan los choques
      const prio = s.userData.prio || 0;
      // los principales (prio) nunca se apagan por distancia
      const lejos = prio > 0 ? 1 : (1 - suave(r.prof / foco, CERCA, LEJOS)) * suave(r.h / lineas, ALTO_MIN, ALTO_ENTERO);
      lt.lejos = lejos;
      datos.push({ s, r, prio, lejos });
    }
    if (nivel === 'todos') {
      // los lejanos van al final: así nunca desplazan a los que están en foco
      datos.sort((a, b) => b.prio - a.prio || (b.lejos === 1) - (a.lejos === 1) || b.s.renderOrder - a.s.renderOrder || a.r.prof - b.r.prof || a.s.id - b.s.id);
      const area = app.areaLibre();
      const pq = app.anuncio && app.anuncio.rectPreguntas ? app.anuncio.rectPreguntas() : null; // la caja abierta también ocupa lugar
      const puestos = pq ? [pq] : [];
      const esf = datos.some(({ s }) => s.userData.ocluible) ? esferasEnPantalla(W, H) : null;
      for (const { s, r, lejos } of datos) {
        const lt = s.userData.lt;
        if (lejos < 0.05) { lt.dxM = lt.dyM = 0; lt.fMeta = 0; lt.ya = false; continue; } // apagado: no ocupa lugar
        const base = aCalc(r);
        const en = (kx, ky) => ({ x: base.x + kx * base.w, y: base.y + ky * base.h, w: base.w, h: base.h });
        const libre = (c) => dentro(c, area) && !puestos.some((p) => pisa(c, p));
        const kx = lt.dxM, ky = -lt.dyM; // el hueco que tiene ahora (ky en píxeles: hacia abajo es positivo)
        let elegido = null;
        if (lt.ya && libre(en(kx, ky))) { elegido = { kx, ky }; lt.ocupadoDesde = null; } // sigue libre: se queda
        else if (lt.ya && reloj - (lt.ocupadoDesde ?? (lt.ocupadoDesde = reloj)) < ESPERA_HUECO) elegido = { kx, ky }; // todavía no: espera
        else {
          const ops = lt.ya ? [[kx, ky], ...OPCIONES.filter((o) => o[0] !== kx || o[1] !== ky)] : OPCIONES;
          const h = elegirHueco(base, puestos, area, ops);
          if (h) elegido = { kx: h.dx / base.w, ky: h.dy / base.h };
          else {
            // ningún hueco cabe en el área: se lleva al borde del área, lo justo para quedar dentro, si ahí no pisa a otro
            const cx = Math.min(Math.max(base.x, area.x0), Math.max(area.x0, area.x1 - base.w)), cy = Math.min(Math.max(base.y, area.y0), Math.max(area.y0, area.y1 - base.h));
            const c = { x: cx, y: cy, w: base.w, h: base.h };
            if (!puestos.some((p) => pisa(c, p))) elegido = { kx: (cx - base.x) / base.w, ky: (cy - base.y) / base.h };
          }
          lt.ocupadoDesde = null;
        }
        if (elegido) {
          const c = en(elegido.kx, elegido.ky);
          lt.dxM = elegido.kx; lt.dyM = -elegido.ky; lt.ya = true; puestos.push(c);
          lt.fMeta = lejos;
          // un átomo más cercano que tapa el centro del rótulo lo atenúa (solo los que la sección marcó como ocluibles)
          if (esf && s.userData.ocluible && tapado({ x: c.x + c.w / 2, y: c.y + c.h / 2 }, r.prof, esf)) lt.fMeta = lejos * 0.25;
        } else { lt.dxM = lt.dyM = 0; lt.ya = false; lt.fMeta = 0.22 * lejos; }
      }
    } else {
      for (const { s, r } of datos) {
        const lt = s.userData.lt;
        lt.dxM = lt.dyM = 0; lt.ya = false;
        if (nivel === 'ninguno') { lt.fMeta = 0; continue; }
        const dx = Math.max(r.x0 - puntero.x, 0, puntero.x - (r.x0 + r.w));
        const dy = Math.max(r.y0 - puntero.y, 0, puntero.y - (r.y0 + r.h));
        lt.fMeta = Math.hypot(dx, dy) < 75 ? 1 : 0;
      }
    }
  }

  const api = {
    // la sección puede dar los átomos que tapan rótulos: () => [{ p: Vector3 (mundo), r: radio en unidades }] (con userData.ocluible)
    esferas: null,
    get nivel() { return nivel; },
    poner(v) { nivel = NIVELES.some(([x]) => x === v) ? v : 'todos'; escribir('letreros', nivel); tCalcular = 0; },
    actualizar(dt) {
      tBuscar -= dt; tCalcular -= dt; reloj += dt;
      if (tBuscar <= 0) { tBuscar = 0.2; buscar(); }
      if (tCalcular <= 0) { tCalcular = 0.1; calcular(); }
      const k = Math.min(1, dt * 10);
      for (const s of lista) {
        const lt = s.userData.lt;
        // tamaño: se agranda sobre la escala que le puso la sección, sin perderla (si la sección la cambia, esa manda)
        if (!lt.esc) { lt.esc = s.scale.clone(); lt.escP = s.scale.clone(); }
        else if (Math.abs(s.scale.x - lt.escP.x) > 1e-4 || Math.abs(s.scale.y - lt.escP.y) > 1e-4) lt.esc.copy(s.scale);
        lt.k = lt.kMeta;
        s.scale.set(lt.esc.x * lt.k, lt.esc.y * lt.k, 1); lt.escP.copy(s.scale);
        if (!s.userData.letrero) continue;
        // si la sección anima la transparencia de un letrero, esa pasa a ser su base
        if (lt.puesto !== null && Math.abs(s.material.opacity - lt.puesto) > 1e-3) lt.base = s.material.opacity;
        lt.f += (lt.fMeta - lt.f) * k;
        lt.dx += (lt.dxM - lt.dx) * k;
        lt.dy += (lt.dyM - lt.dy) * k;
        lt.puesto = lt.base * lt.f;
        s.material.opacity = lt.puesto;
        s.center.set(lt.centro.x - lt.dx, lt.centro.y - lt.dy);
      }
    },
    // para las pruebas: cuántos letreros están apagados (del todo o en parte) por estar lejos
    get lejanos() { return lista.filter(s => s.userData.lt.lejos < 0.99).length; },
    // para las pruebas: cuánto mide en la pantalla cada texto vigilado (alto de una línea) y qué tan visible está
    medir() {
      const W = lienzo.clientWidth, H = lienzo.clientHeight;
      app.camera.updateMatrixWorld();
      return lista.map((s) => { const r = rect(s, W, H); return r && { t: s.userData.dice, h: r.h / (s.userData.lineas || 1), op: s.material.opacity, x: r.x0 + r.w / 2, y: r.y0 + r.h / 2 }; }).filter(Boolean);
    },
    // al entrar a otra sección los letreros nuevos se ven de inmediato como corresponde
    reiniciar() { lista = []; tBuscar = 0; tCalcular = 0; },
    // cuánto debe medir como mínimo cada línea y cuánto se puede agrandar (sin argumentos: lo normal)
    legible(alto = ALTO_LEGIBLE, tope = AGRANDA) { altoLegible = alto; agranda = tope; tCalcular = 0; },
  };
  return api;
}
