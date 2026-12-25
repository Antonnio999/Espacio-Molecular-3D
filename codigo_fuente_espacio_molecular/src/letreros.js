// Letreros 3D en tres niveles (Todos / Al pasar / Ninguno), con anticolisión en 2D:
// si dos letreros se pisan en la pantalla, el de menor prioridad se corre hacia arriba, abajo o a un lado
// (sin mover su lugar en el espacio) y, si no hay dónde, se atenúa. Respetan el área libre (lo que no tapan el panel, la barra
// ni la caja «Preguntas»), no pasan de 64 píxeles por línea y no cambian de lado al girar (histéresis de 0,25 s).
// El cálculo puro (tamaño con tope, huecos, oclusión) está en letreros_calc.js y se prueba en Node.
// Además, los que quedan muy lejos del punto que se está mirando se van apagando, y los que en la pantalla
// quedarían demasiado chicos se agrandan (sobre el tamaño que les puso la sección) hasta que se puedan leer.
// userData.ancla (Vector3, en el mismo espacio que la posición del letrero): el punto del objeto que se nombra. Si el
// texto queda separado de él, los une una línea de 1 píxel con un punto en la punta, que se ven tanto como el texto.
import * as THREE from 'three';
import { leer, escribir } from './almacen.js';
import { factorAlto, topeAgranda, decidirLugar, tapado, pisa, guiaHasta } from './letreros_calc.js';
import { tema3D } from './graficos.js';

export const NIVELES = [['todos', 'Todos'], ['pasar', 'Al pasar'], ['ninguno', 'Ninguno']];
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3();
// “lejos” se mide contra la distancia al punto que mira la cámara: hasta 1,45 veces se ve entero, desde 2,1 no se ve
const CERCA = 1.45, LEJOS = 2.1;
// cada línea de un letrero se agranda hasta 15 píxeles de alto, como mucho 1,9 veces su tamaño
const ALTO_LEGIBLE = 15, AGRANDA = 1.9;
// y ninguna línea pasa de 64 píxeles (con el Modo docente, de esos 64 por la misma proporción que sube el mínimo)
const MAX_PX = 64;
// un letrero que deja de tener su hueco libre espera esto antes de cambiar de lugar (así no salta de lado a lado al girar);
// lo mismo espera para volver a su lugar de siempre cuando se desocupa
const ESPERA_HUECO = 0.25;
// (el Modo docente pide letras más grandes: ver legible())
// y si ni así llega a 12 píxeles, ya no se puede leer: se apaga
const ALTO_MIN = 12, ALTO_ENTERO = 13;
// un lienzo de menos de este ancho (px) es el de un celular vertical
const ANGOSTA = 500;
const suave = THREE.MathUtils.smoothstep;
// a esta distancia del puntero (px) aparece el letrero que no cupo
const CERCA_PUNTERO = 28;
// dos textos sin caja casi no pueden pisarse (con caja se aceptaba un 14 %: lo que se tocaba era el margen)
const ROCE = 0.03;

// Líneas guía de toda la escena en dos dibujos: un LineSegments (1 px) y un Points (la punta, con halo).
// La transparencia va en el color de cada vértice, así cada una sigue a su letrero.
function crearGuias(scene) {
  const MAX = 48;
  const armar = (Clase, material, porGuia) => {
    const geo = new THREE.BufferGeometry();
    for (const [n, k] of [['position', 3], ['color', 4]]) geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array(MAX * porGuia * k), k).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);
    const o = new Clase(geo, material);
    o.frustumCulled = false; o.visible = false; o.raycast = () => {};
    scene.add(o); return o;
  };
  const comun = { vertexColors: true, transparent: true, depthWrite: false, toneMapped: false };
  const lineas = armar(THREE.LineSegments, new THREE.LineBasicMaterial(comun), 2);
  const puntos = armar(THREE.Points, new THREE.PointsMaterial({ ...comun, size: 9, sizeAttenuation: false }), 1);
  lineas.renderOrder = 13; puntos.renderOrder = 14; // después de los modelos y antes de los letreros
  let n = 0, tema = null;
  // la punta se dibuja con la letra y el halo de la paleta
  function pintar() {
    tema = tema3D();
    const cv = document.createElement('canvas'); cv.width = cv.height = 36;
    const g = cv.getContext('2d');
    for (const [r, c] of [[15, tema.halo], [9.5, tema.tinta]]) { g.beginPath(); g.arc(18, 18, r, 0, Math.PI * 2); g.fillStyle = c; g.fill(); }
    if (puntos.material.map) puntos.material.map.dispose();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    puntos.material.map = t; puntos.material.needsUpdate = true;
    lineas.material.color.set(tema.guia);
  }
  return {
    empezar() { n = 0; if (tema !== tema3D()) pintar(); },
    poner(a, b, op) {
      if (n >= MAX) return;
      const { position: pl, color: cl } = lineas.geometry.attributes, { position: pp, color: cp } = puntos.geometry.attributes;
      pl.setXYZ(n * 2, a.x, a.y, a.z); pl.setXYZ(n * 2 + 1, b.x, b.y, b.z);
      cl.setXYZW(n * 2, 1, 1, 1, op * 0.7); cl.setXYZW(n * 2 + 1, 1, 1, 1, op * 0.7);
      pp.setXYZ(n, a.x, a.y, a.z); cp.setXYZW(n, 1, 1, 1, op);
      n++;
    },
    terminar() {
      for (const [o, k] of [[lineas, 2], [puntos, 1]]) {
        o.visible = n > 0; o.geometry.setDrawRange(0, n * k);
        if (n) { o.geometry.attributes.position.needsUpdate = true; o.geometry.attributes.color.needsUpdate = true; }
      }
    },
    get cuantas() { return n; },
  };
}

export function crearLetreros(app) {
  const guias = crearGuias(app.scene);
  let nivel = leer('letreros', 'todos');
  if (!NIVELES.some(([v]) => v === nivel)) nivel = 'todos';
  let lista = [], acompanan = [], enViaje = false, tBuscar = 0, tCalcular = 0, reloj = 0;
  let altoLegible = ALTO_LEGIBLE, agranda = AGRANDA;
  const puntero = { x: -1e4, y: -1e4 };
  const lienzo = app.renderer.domElement;
  const mover = (e) => { const r = lienzo.getBoundingClientRect(); puntero.x = e.clientX - r.left; puntero.y = e.clientY - r.top; };
  lienzo.addEventListener('pointermove', mover);
  lienzo.addEventListener('pointerdown', mover);
  lienzo.addEventListener('pointerleave', () => { puntero.x = puntero.y = -1e4; });

  function buscar() {
    lista = []; acompanan = [];
    app.scene.traverseVisible((o) => {
      // userData.deLetrero: líneas guía y flechas que solo acompañan un texto. Es el letrero al que siguen, o true si
      // solo se ocultan con el nivel «Ninguno». (Las flechas que son contenido —fuerzas, reacciones— no se marcan.)
      if (o.userData.deLetrero) acompanan.push(o);
      // userData.minPx: textos cortos que no son letreros (δ, números de la tabla) pero igual deben poder leerse
      if (!o.isSprite || !(o.userData.letrero || o.userData.minPx) || !o.material.sizeAttenuation) return;
      if (!o.userData.lt) o.userData.lt = { centro: o.center.clone(), base: o.material.opacity, puesto: null, f: 1, fMeta: 1, dx: 0, dy: 0, dxM: 0, dyM: 0, ya: false, ocupadoDesde: null, casaDesde: null, k: 1, kMeta: 1, esc: null, escP: null };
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
  // distancia del puntero al rectángulo (0 si está encima)
  const alPuntero = (r) => Math.hypot(Math.max(r.x0 - puntero.x, 0, puntero.x - (r.x0 + r.w)), Math.max(r.y0 - puntero.y, 0, puntero.y - (r.y0 + r.h)));
  // el rectángulo del cálculo puro: (x, y) = esquina superior izquierda. Sin el halo: que se toquen dos halos no molesta
  const aCalc = (r, orilla = 0) => { const m = orilla * r.h; return { x: r.x0 + m, y: r.y0 + m, w: r.w - 2 * m, h: r.h - 2 * m }; };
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

  // Las piezas que siguen a un letrero se ven tanto como él. Se sacan de la capa que dibuja la cámara, sin tocar
  // `visible` (que lo maneja la sección); si su material es transparente, es solo suyo y también se atenúa.
  function seguirLetreros() {
    for (const o of acompanan) {
      const s = o.userData.deLetrero, lt = s.isSprite && s.userData.lt;
      const f = !s.isSprite ? (nivel === 'ninguno' ? 0 : 1) : !s.visible ? 0 : lt ? lt.f : 1;
      const capa = f > 0.1 ? 1 : 0;
      o.traverse((m) => { if (m.isMesh || m.isLine) { if (m.layers.mask !== capa) { m.layers.mask = capa; if (app.despertar) app.despertar(); } if (m.material.transparent) m.material.opacity = f; } });
    }
  }

  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _e = new THREE.Vector3();
  const seVe = (o) => { for (; o; o = o.parent) { if (o === app.scene) return true; if (!o.visible) return false; } return false; };
  // línea fina desde el objeto hasta el borde del texto, solo si quedaron separados
  function ponerGuias() {
    guias.empezar();
    const cam = app.camera;
    cam.updateMatrixWorld();
    for (const s of lista) {
      const ancla = s.userData.ancla;
      if (!ancla || s.material.opacity < 0.05 || !seVe(s)) continue;
      s.getWorldScale(_s); // (deja al día las matrices del letrero y de sus padres)
      _a.copy(ancla).applyMatrix4(s.parent.matrixWorld); // el objeto
      _b.setFromMatrixPosition(s.matrixWorld);           // el texto
      _e.copy(_a).applyMatrix4(cam.matrixWorldInverse); _v.copy(_b).applyMatrix4(cam.matrixWorldInverse);
      if (_e.z > -cam.near || _v.z > -cam.near) continue;
      _e.multiplyScalar(_v.z / _e.z); // el objeto, visto en el plano del texto
      const r = { x: _v.x - s.center.x * _s.x, y: _v.y - s.center.y * _s.y, w: _s.x, h: _s.y };
      const fin = guiaHasta(r, _e, _s.y / (s.userData.lineas || 1));
      if (!fin) continue;
      _b.set(fin.x, fin.y, _v.z).applyMatrix4(cam.matrixWorld);
      guias.poner(_a, _b, s.material.opacity);
    }
    guias.terminar();
  }

  function calcular() {
    const W = lienzo.clientWidth, H = lienzo.clientHeight;
    // mientras la cámara viaja los letreros chocan un instante: al llegar se reparten de nuevo, partiendo de su lugar
    if (enViaje && !app.viajando) for (const s of lista) s.userData.lt.ya = false;
    enViaje = !!app.viajando;
    // el cartel de arriba no recorta el área: es un recuadro que los letreros esquivan por el lado
    const area = app.areaLibre({ cartel: false }), altoLibre = area.y1 - area.y0;
    app.camera.updateMatrixWorld();
    const foco = Math.max(1, app.camera.position.distanceTo(app.controls.target));
    const datos = [];
    for (const s of lista) {
      let r = rect(s, W, H);
      if (!r) continue;
      const lt = s.userData.lt, lineas = s.userData.lineas || 1;
      // cuerpo: alto del texto suelto respecto del que tenía con caja. Los textos chicos ocupan el mismo alto que antes en la
      // pantalla (la letra queda más grande); los que piden su propio mínimo (minPx) conservan el tamaño de letra
      const cuerpo = s.userData.cuerpo || 1;
      // ¿la escala que tiene ahora es la agrandada, o la sección acaba de ponerle la suya (cambió el texto)?
      const agrandada = lt.escP && Math.abs(s.scale.x - lt.escP.x) < 1e-4 && Math.abs(s.scale.y - lt.escP.y) < 1e-4;
      const k = agrandada ? lt.k : 1;
      const natural = r.h / k; // alto que tendría sin agrandarlo
      const minimo = s.userData.minPx ? s.userData.minPx * cuerpo * altoLegible / ALTO_LEGIBLE : altoLegible * lineas;
      // entre el mínimo legible y los 64 px por línea (antes solo se agrandaba: con la cámara cerca llegaban a medir cientos de px)
      // un celular vertical es alto pero angosto: sus letreros se pueden agrandar lo mismo que en uno acostado (los símbolos de los
      // átomos y los números de la tabla no: se saldrían de su esfera o de su casilla)
      const altoTope = s.userData.letrero && W < ANGOSTA ? 0 : altoLibre;
      lt.kMeta = factorAlto(natural, { minPx: minimo, maxPx: MAX_PX * cuerpo * altoLegible / ALTO_LEGIBLE * lineas, agranda: topeAgranda(natural / cuerpo / lineas, altoTope, agranda) / cuerpo });
      if (!s.userData.letrero) continue; // solo se agranda: no se apaga ni se corre
      r = agrandado(r, lt.centro, lt.kMeta / k); // así queda: con eso se calculan los choques
      const prio = s.userData.prio || 0;
      // los principales (prio) nunca se apagan por distancia
      const lejos = prio > 0 ? 1 : (1 - suave(r.prof / foco, CERCA, LEJOS)) * suave(r.h / lineas / (s.userData.minPx ? cuerpo : 1), ALTO_MIN, ALTO_ENTERO);
      lt.lejos = lejos;
      datos.push({ s, r, prio, lejos });
    }
    if (nivel === 'todos') {
      // los lejanos van al final: así nunca desplazan a los que están en foco
      datos.sort((a, b) => b.prio - a.prio || (b.lejos === 1) - (a.lejos === 1) || b.s.renderOrder - a.s.renderOrder || a.r.prof - b.r.prof || a.s.id - b.s.id);
      // la caja «Preguntas» abierta y el cartel de arriba también ocupan lugar
      const an = app.anuncio, puestos = an ? [an.rectPreguntas(), an.rectCartel()].filter(Boolean).map((r) => ({ ...r, umbral: 0.02 })) : [];
      let escondido = null; // el que no cupo y está bajo el puntero
      const esf = datos.some(({ s }) => s.userData.ocluible) ? esferasEnPantalla(W, H) : null;
      for (const { s, r, lejos, prio } of datos) {
        const lt = s.userData.lt; lt.rec = null;
        if (lejos < 0.05) { lt.dxM = lt.dyM = 0; lt.fMeta = 0; lt.ya = false; continue; } // apagado: no ocupa lugar
        const base = aCalc(r, s.userData.orilla), ex = base.w / r.w, ey = base.h / r.h; // los corrimientos van en múltiplos de cada rectángulo
        const antes = { lugar: lt.ya ? { kx: lt.dxM / ex, ky: -lt.dyM / ey } : null, ocupadoDesde: lt.ocupadoDesde, casaDesde: lt.casaDesde }; // ky en píxeles: hacia abajo es positivo
        const ahora = decidirLugar(base, antes, puestos, area, reloj, ESPERA_HUECO), elegido = ahora.lugar;
        lt.ocupadoDesde = ahora.ocupadoDesde; lt.casaDesde = ahora.casaDesde;
        if (elegido) {
          const c = { x: base.x + elegido.kx * base.w, y: base.y + elegido.ky * base.h, w: base.w, h: base.h };
          lt.dxM = elegido.kx * ex; lt.dyM = -elegido.ky * ey; lt.ya = true; puestos.push({ ...c, umbral: ROCE }); lt.rec = c;
          lt.fMeta = lejos;
          // un átomo más cercano que tapa el centro del rótulo lo atenúa (solo los que la sección marcó como ocluibles)
          if (esf && s.userData.ocluible && tapado({ x: c.x + c.w / 2, y: c.y + c.h / 2 }, r.prof, esf)) lt.fMeta = lejos * 0.25;
        } else {
          // no cabe: sin caja, un texto a medio apagar sobre otro solo ensucia. Se apaga (los principales quedan tenues)
          // y aparece al acercar el puntero o el dedo
          lt.dxM = lt.dyM = 0; lt.ya = false; lt.fMeta = prio > 0 ? 0.22 : 0;
          const d = alPuntero(r);
          if (d < CERCA_PUNTERO && (!escondido || d < escondido.d)) escondido = { s, d, base, lejos };
        }
      }
      if (escondido) {
        escondido.s.userData.lt.fMeta = escondido.lejos;
        for (const { s } of datos) { const lt = s.userData.lt; if (lt.rec && pisa(escondido.base, lt.rec, 0.02)) lt.fMeta *= 0.15; }
      }
    } else {
      for (const { s, r } of datos) {
        const lt = s.userData.lt;
        lt.dxM = lt.dyM = 0; lt.ya = false;
        if (nivel === 'ninguno') { lt.fMeta = 0; continue; }
        lt.fMeta = alPuntero(r) < 75 ? 1 : 0;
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
      seguirLetreros();
      ponerGuias();
    },
    // para las pruebas: líneas guía a la vista
    get guias() { return guias.cuantas; },
    // para las pruebas: cuántos letreros están apagados (del todo o en parte) por estar lejos
    get lejanos() { return lista.filter(s => s.userData.lt.lejos < 0.99).length; },
    // para las pruebas: cuánto mide en la pantalla cada texto vigilado (alto de una línea) y qué tan visible está
    medir() {
      const W = lienzo.clientWidth, H = lienzo.clientHeight;
      app.camera.updateMatrixWorld();
      return lista.map((s) => { const r = rect(s, W, H); return r && { t: s.userData.dice, h: r.h / (s.userData.cuerpo || 1) / (s.userData.lineas || 1), op: s.material.opacity, x: r.x0 + r.w / 2, y: r.y0 + r.h / 2 }; }).filter(Boolean);
    },
    // al entrar a otra sección los letreros nuevos se ven de inmediato como corresponde
    reiniciar() { lista = []; acompanan = []; tBuscar = 0; tCalcular = 0; },
    // cuánto debe medir como mínimo cada línea y cuánto se puede agrandar (sin argumentos: lo normal)
    legible(alto = ALTO_LEGIBLE, tope = AGRANDA) { altoLegible = alto; agranda = tope; tCalcular = 0; },
  };
  return api;
}
