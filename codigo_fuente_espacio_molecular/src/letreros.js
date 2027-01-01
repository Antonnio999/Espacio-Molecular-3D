// Letreros 3D en tres niveles (Todos / Al pasar / Ninguno), con anticolisión en 2D:
// si dos letreros se pisan en la pantalla, el de menor prioridad se corre hacia arriba, abajo o a un lado
// (sin mover su lugar en el espacio) y, si no hay dónde, se atenúa. Respetan el área libre (lo que no tapan el panel, la barra
// ni la caja «Preguntas»), no pasan de 64 píxeles por línea y no cambian de lado al girar (histéresis de 0,25 s).
// El cálculo puro (tamaño con tope, huecos, oclusión) está en letreros_calc.js y se prueba en Node.
// Además, los que quedan muy lejos del punto que se está mirando se van apagando, y los que en la pantalla
// quedarían demasiado chicos se agrandan (sobre el tamaño que les puso la sección) hasta que se puedan leer.
// Cuando la persona mueve la cámara mandan sus puntos: cada letrero sigue al suyo en cada cuadro, ya no busca lugar en la zona libre
// ni se sujeta a los bordes, y se apaga si su punto sale de la pantalla o queda detrás de la cámara. Un cambio de lugar grande nunca se
// ve como un salto: se apaga en uno y aparece en el otro.
// userData.ancla (Vector3, en el mismo espacio que la posición del letrero): el punto del objeto que se nombra. Si el
// texto queda separado de él, los une una línea de 1 píxel con un punto en la punta, que se ven tanto como el texto.
// userData.clavado: el letrero es parte del dibujo (el valor de un ángulo junto a su arco): nunca se corre de su punto, ni siquiera un
// instante al girar rápido. Los demás le hacen lugar; si otro clavado más cercano lo pisa, se apaga.
// api.solidos: lo macizo de la escena (barras, pedestales, figuras). Un texto que queda detrás de algo de eso, mirado desde la cámara,
// se apaga entero: nunca se lee a través de una barra ni queda una cifra cortada por la mitad.
import * as THREE from 'three';
import { leer, escribir } from './almacen.js';
import { factor, topeAgranda, decidirLugar, fueraDeVista, tapado, tapaCaja, pisa, guiaHasta } from './letreros_calc.js';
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
// con la cámara movida por la persona, un letrero se corre a lo más esto (px) desde su punto, o un poco más de una línea
const DESVIO = 78;
// un cambio de lugar más largo que esto (px) no se desliza: se apaga y aparece en el nuevo
const SALTO = 40;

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
  let n = 0, tema = null, cambio = false;
  // solo lo que cambió: una línea reescrita igual en cada cuadro no dejaba descansar a la escena (reposo.js) y gastaba batería
  const fijar = (at, i, x, y, z, w) => {
    const A = at.array, k = i * at.itemSize, v = [x, y, z, w];
    for (let j = 0; j < at.itemSize; j++) { const f = Math.fround(v[j]); if (A[k + j] !== f) { A[k + j] = f; cambio = true; } }
  };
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
      fijar(pl, n * 2, a.x, a.y, a.z); fijar(pl, n * 2 + 1, b.x, b.y, b.z);
      fijar(cl, n * 2, 1, 1, 1, op * 0.7); fijar(cl, n * 2 + 1, 1, 1, 1, op * 0.7);
      fijar(pp, n, a.x, a.y, a.z); fijar(cp, n, 1, 1, 1, op);
      n++;
    },
    terminar() {
      for (const [o, k] of [[lineas, 2], [puntos, 1]]) {
        o.visible = n > 0; o.geometry.setDrawRange(0, n * k);
        if (cambio) { o.geometry.attributes.position.needsUpdate = true; o.geometry.attributes.color.needsUpdate = true; }
      }
      cambio = false;
    },
    get cuantas() { return n; },
  };
}

export function crearLetreros(app) {
  const guias = crearGuias(app.scene);
  let nivel = leer('letreros', 'todos');
  if (!NIVELES.some(([v]) => v === nivel)) nivel = 'todos';
  let lista = [], acompanan = [], enViaje = false, tBuscar = 0, tCalcular = 0, reloj = 0;
  let altoLegible = ALTO_LEGIBLE, agranda = AGRANDA, soloNombres = false, forzado = null; // forzado: el nivel que pide «Interrogar» mientras dura
  const elNivel = () => forzado || nivel;
  const puntero = { x: -1e4, y: -1e4 };
  const lienzo = app.renderer.domElement;
  const mover = (e) => { const r = app.vista.rect; puntero.x = e.clientX - r.left; puntero.y = e.clientY - r.top; };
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
      if (!o.userData.lt) tCalcular = 0; // uno nuevo: se le busca su lugar en este mismo cuadro
      if (!o.userData.lt) o.userData.lt = { centro: o.center.clone(), base: o.material.opacity, puesto: null, f: 1, fMeta: 1, dx: 0, dy: 0, dxM: 0, dyM: 0, ya: false, ocupadoDesde: null, casaDesde: null, k: 1, kMeta: 1, esc: null, escP: null,
        nuevo: true, fuera: false, r: {}, w: 0, h: 0, padre: 0, min: 0, max: Infinity, agr: 1 };
      lista.push(o);
    });
  }

  // rectángulo del letrero en la pantalla (en píxeles), con su centro de anclaje original. (px, py): su punto de la escena
  function rect(s, W, H, r = {}) {
    s.getWorldPosition(_p); s.getWorldScale(_s);
    _v.copy(_p).applyMatrix4(app.camera.matrixWorldInverse);
    const prof = -_v.z;
    if (prof <= app.camera.near) return null;
    _p.project(app.camera);
    const x = (_p.x + 1) / 2 * W, y = (1 - _p.y) / 2 * H;
    const ppu = H / (2 * prof * Math.tan(THREE.MathUtils.degToRad(app.camera.fov) / 2));
    const w = _s.x * ppu, h = _s.y * ppu, c = s.userData.lt.centro;
    r.x0 = x - c.x * w; r.y0 = y - (1 - c.y) * h; r.w = w; r.h = h; r.prof = prof; r.x = r.px = x; r.y = r.py = y; r.ppu = ppu;
    return r;
  }
  // el mismo rectángulo, m veces más grande y con el mismo punto de anclaje
  function agrandar(r, c, m) {
    if (m === 1) return;
    r.x0 += c.x * r.w * (1 - m); r.y0 += (1 - c.y) * r.h * (1 - m); r.w *= m; r.h *= m;
  }
  // dónde se ve en la pantalla lo que el letrero nombra: su ancla o, si no tiene, su propio lugar. null: detrás de la cámara
  const _punto = { x: 0, y: 0 };
  function puntoDe(s, r, W, H) {
    const a = s.userData.ancla;
    if (!a) { _punto.x = r.px; _punto.y = r.py; return _punto; }
    _p.copy(a).applyMatrix4(s.parent.matrixWorld);
    _v.copy(_p).applyMatrix4(app.camera.matrixWorldInverse);
    if (-_v.z <= app.camera.near) return null;
    _p.project(app.camera);
    _punto.x = (_p.x + 1) / 2 * W; _punto.y = (1 - _p.y) / 2 * H;
    return _punto;
  }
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

  // Lo macizo que tapa textos: un rayo desde la cámara a cinco puntos del texto (el centro y cerca de cada esquina). Las cajas se calculan
  // directo; las figuras, con sus caras (y solo si el rayo pasa por la caja que las encierra). Con la cámara quieta casi no se repite.
  const _o = new THREE.Vector3(), _t = new THREE.Vector3(), _lo = new THREE.Vector3(), _lp = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _u = new THREE.Vector3();
  const _camAntes = new THREE.Matrix4(), rayo = new THREE.Raycaster(), golpes = [], macizos = [];
  let tTapa = -1, cuantosTapa = 0;
  function juntarMacizos() {
    macizos.length = 0;
    const dados = typeof api.solidos === 'function' ? api.solidos() : api.solidos;
    const pon = (caja, en) => macizos.push({ caja, inv: new THREE.Matrix4().copy(en.matrixWorld).invert() });
    for (const s of dados || []) {
      const o = s.en || s;
      if (!seVe(o)) continue;
      o.updateWorldMatrix(true, true);
      if (s.caja) { pon(s.caja, o); continue; }
      o.traverseVisible((m) => {
        if (!m.isMesh || m.isInstancedMesh) return;
        if (m.geometry.type !== 'BoxGeometry') { macizos.push({ malla: m }); return; }
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        pon(m.geometry.boundingBox, m);
      });
    }
  }
  function tapaAlgo(p) {
    for (const m of macizos) {
      if (m.caja) { if (tapaCaja(_lo.copy(_o).applyMatrix4(m.inv), _lp.copy(p).applyMatrix4(m.inv), m.caja.min, m.caja.max)) return true; continue; }
      const largo = _u.copy(p).sub(_o).length();
      rayo.set(_o, _u.divideScalar(largo)); rayo.far = largo - 0.03; golpes.length = 0;
      THREE.Mesh.prototype.raycast.call(m.malla, rayo, golpes); // aunque la pieza no se pueda tocar, igual tapa
      if (golpes.length) return true;
    }
    return false;
  }
  function verTapados() {
    if (!api.solidos) { if (cuantosTapa) { cuantosTapa = 0; for (const s of lista) s.userData.lt.tapa = false; } return; }
    const cam = app.camera, quieta = _camAntes.equals(cam.matrixWorld);
    if (quieta && reloj - tTapa < 0.4 && cuantosTapa === lista.length) return;
    _camAntes.copy(cam.matrixWorld); tTapa = reloj; cuantosTapa = lista.length;
    juntarMacizos();
    _o.setFromMatrixPosition(cam.matrixWorld); _x.setFromMatrixColumn(cam.matrixWorld, 0); _y.setFromMatrixColumn(cam.matrixWorld, 1);
    for (const s of lista) {
      const lt = s.userData.lt;
      s.getWorldPosition(_t); s.getWorldScale(_s);
      _t.addScaledVector(_x, (0.5 - s.center.x) * _s.x).addScaledVector(_y, (0.5 - s.center.y) * _s.y);
      lt.tapa = tapaAlgo(_t);
      for (let i = 0; i < 4 && !lt.tapa; i++) lt.tapa = tapaAlgo(_p.copy(_t).addScaledVector(_x, (i & 1 ? 0.36 : -0.36) * _s.x).addScaledVector(_y, (i & 2 ? 0.26 : -0.26) * _s.y));
    }
  }

  // Las piezas que siguen a un letrero se ven tanto como él. Se sacan de la capa que dibuja la cámara, sin tocar
  // `visible` (que lo maneja la sección); si su material es transparente, es solo suyo y también se atenúa.
  let fSigue = 1;
  const seguirUna = (m) => {
    if (!m.isMesh && !m.isLine) return;
    const capa = fSigue > 0.1 ? 1 : 0;
    if (m.layers.mask !== capa) { m.layers.mask = capa; if (app.despertar) app.despertar(); }
    if (m.material.transparent) m.material.opacity = fSigue;
  };
  function seguirLetreros() {
    for (const o of acompanan) {
      const s = o.userData.deLetrero, lt = s.isSprite && s.userData.lt;
      fSigue = !s.isSprite ? (elNivel() === 'ninguno' ? 0 : 1) : !s.visible ? 0 : lt ? lt.f : 1;
      o.traverse(seguirUna);
    }
  }

  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _e = new THREE.Vector3(), _r = { x: 0, y: 0, w: 0, h: 0 }, _fin = { x: 0, y: 0 };
  const seVe = (o) => { for (; o; o = o.parent) { if (o === app.scene) return true; if (!o.visible) return false; } return false; };
  // línea fina desde el objeto hasta el borde del texto, solo si quedaron separados
  function ponerGuias() {
    guias.empezar();
    const cam = app.camera;
    for (const s of lista) {
      const ancla = s.userData.ancla;
      if (!ancla || s.material.opacity < 0.05 || !seVe(s)) continue;
      s.getWorldScale(_s); // (deja al día las matrices del letrero y de sus padres)
      _a.copy(ancla).applyMatrix4(s.parent.matrixWorld); // el objeto
      _b.setFromMatrixPosition(s.matrixWorld);           // el texto
      _e.copy(_a).applyMatrix4(cam.matrixWorldInverse); _v.copy(_b).applyMatrix4(cam.matrixWorldInverse);
      if (_e.z > -cam.near || _v.z > -cam.near) continue;
      _e.multiplyScalar(_v.z / _e.z); // el objeto, visto en el plano del texto
      _r.x = _v.x - s.center.x * _s.x; _r.y = _v.y - s.center.y * _s.y; _r.w = _s.x; _r.h = _s.y;
      const fin = guiaHasta(_r, _e, _s.y / (s.userData.lineas || 1), _fin);
      if (!fin) continue;
      _b.set(fin.x, fin.y, _v.z).applyMatrix4(cam.matrixWorld);
      guias.poner(_a, _b, s.material.opacity);
    }
    guias.terminar();
  }

  // La zona libre, la caja «Preguntas» y el cartel de arriba se preguntan al navegador, y eso cuesta: se guardan. Se vuelven a medir
  // cuando algo de la interfaz cambió (app.vista.n) y de vez en cuando por si acaso; en medio de un arrastre de la cámara, no.
  const zona = { area: null, tapas: [], n: -1, cuando: 0 };
  const rectFigura = () => { // el botón ♂/♀, al pie de la escena
    const b = document.getElementById('btnFigura'), r = b && b.getBoundingClientRect(), A = r && r.width ? app.raiz.getBoundingClientRect() : null;
    return A && { x: r.left - A.left, y: r.top - A.top, w: r.width, h: r.height };
  };
  function medirZona() {
    const v = app.vista, dura = v.movida ? (v.quieta < 0.3 ? Infinity : 1) : 0.25;
    if (zona.area && zona.n === v.n && reloj - zona.cuando < dura) return;
    zona.n = v.n; zona.cuando = reloj;
    // el cartel de arriba no recorta el área: es un recuadro que los letreros esquivan por el lado
    zona.area = app.areaLibre({ cartel: false });
    const an = app.anuncio;
    zona.tapas.length = 0;
    if (an) for (const r of [an.rectPreguntas(), an.rectCartel()]) if (r) zona.tapas.push({ ...r, umbral: 0.02 });
    const f = rectFigura(); if (f) zona.tapas.push({ ...f, umbral: 0.1 }); // es redondo: rozar una esquina no es pisarlo
  }

  const pantalla = { x0: 0, y0: 0, x1: 1, y1: 1 }, _punto1 = { x: 1, y: 1, w: 0, h: 0 };
  const datos = [], cifras = [], puestos = [], porOrden = (a, b) => b.prio - a.prio || (b.lejos === 1) - (a.lejos === 1) || b.s.renderOrder - a.s.renderOrder || a.r.prof - b.r.prof || a.s.id - b.s.id;
  function calcular() {
    const { w: W, h: H, movida } = app.vista;
    // mientras la cámara viaja los letreros chocan un instante: al llegar se reparten de nuevo, partiendo de su lugar
    if (enViaje && !app.viajando) for (const s of lista) s.userData.lt.ya = false;
    enViaje = !!app.viajando;
    medirZona(); verTapados();
    const area = zona.area, altoLibre = area.y1 - area.y0;
    pantalla.x1 = W; pantalla.y1 = H;
    // “lejos” se mide contra la distancia a lo que se mira. Al acercarse, contra la de la vista de entrada (un poco menos): lo que
    // está apenas más atrás no se queda sin nombre
    const foco = Math.max(1, app.camera.position.distanceTo(app.controls.target), movida ? 0.6 * app.vista.lejos : 0);
    datos.length = 0; cifras.length = 0;
    for (const s of lista) {
      const lt = s.userData.lt, r = rect(s, W, H, lt.r);
      if (!r) { lt.fMeta = 0; lt.ya = false; lt.fuera = true; continue; } // detrás de la cámara
      const lineas = s.userData.lineas || 1;
      // cuerpo: alto del texto suelto respecto del que tenía con caja. Los textos chicos ocupan el mismo alto que antes en la
      // pantalla (la letra queda más grande); los que piden su propio mínimo (minPx) conservan el tamaño de letra
      const cuerpo = s.userData.cuerpo || 1;
      // ¿la escala que tiene ahora es la agrandada, o la sección acaba de ponerle la suya (cambió el texto)?
      const agrandada = lt.escP && Math.abs(s.scale.x - lt.escP.x) < 1e-4 && Math.abs(s.scale.y - lt.escP.y) < 1e-4;
      const k = agrandada ? lt.k : 1;
      const natural = r.h / k; // alto que tendría sin agrandarlo
      const sube = s.userData.letrero || !soloNombres, legible = sube ? altoLegible : ALTO_LEGIBLE;
      const minimo = s.userData.minPx ? s.userData.minPx * cuerpo * legible / ALTO_LEGIBLE : legible * lineas;
      // entre el mínimo legible y los 64 px por línea (antes solo se agrandaba: con la cámara cerca llegaban a medir cientos de px)
      // un celular vertical es alto pero angosto: sus letreros se pueden agrandar lo mismo que en uno acostado (los símbolos de los
      // átomos y los números de la tabla no: se saldrían de su esfera o de su casilla)
      const altoTope = s.userData.letrero && W < ANGOSTA ? 0 : altoLibre;
      lt.min = minimo; lt.max = s.userData.pegado ? Infinity : MAX_PX * cuerpo * legible / ALTO_LEGIBLE * lineas; // el pegado a una esfera crece con ella
      // agranda: tope propio de una pieza (las cifras de un gráfico, que con «Leer» abierto quedan lejos). El de los demás no cambia
      lt.agr = Math.max(topeAgranda(natural / cuerpo / lineas, altoTope, sube ? agranda : AGRANDA), s.userData.agranda || 0) / cuerpo;
      lt.kMeta = factor(natural, lt.min, lt.max, lt.agr);
      lt.padre = natural / r.ppu / (s.scale.y / k); // con esto el tamaño se sigue ajustando en cada cuadro (ver aTamano)
      if (!s.userData.letrero) { // solo se agranda: no se corre, y se apaga nada más si algo macizo (o una cifra más cercana) lo tapa
        lt.fMeta = lt.tapa ? 0 : 1; lt.pisado = false;
        if (api.solidos && !lt.tapa && s.visible) { agrandar(r, lt.centro, lt.kMeta / k); r.x = r.x0; r.y = r.y0; cifras.push(s); }
        continue;
      }
      agrandar(r, lt.centro, lt.kMeta / k); // así queda: con eso se calculan los choques
      lt.w = r.w; lt.h = r.h;
      r.x = r.x0; r.y = r.y0;
      // (en la vista que deja la app, lo que cae bajo la interfaz busca lugar en la zona libre: ahí solo cuenta la pantalla)
      lt.fuera = fueraDeVista(puntoDe(s, r, W, H), movida ? r : _punto1, movida ? area.ventana : pantalla, lt.fuera);
      const prio = s.userData.prio || 0;
      // los principales (prio) nunca se apagan por distancia
      const lejos = prio > 0 ? 1 : (1 - suave(r.prof / foco, CERCA, LEJOS)) * suave(r.h / lineas / (s.userData.minPx ? cuerpo : 1), ALTO_MIN, ALTO_ENTERO);
      lt.lejos = lejos;
      const d = lt.dato || (lt.dato = { s, r });
      d.prio = prio; d.lejos = lejos;
      datos.push(d);
    }
    // al mirar un gráfico de lado sus cifras se amontonan: se lee la más cercana
    cifras.sort((a, b) => a.userData.lt.r.prof - b.userData.lt.r.prof);
    cifras.forEach((s, i) => { const lt = s.userData.lt; for (let j = 0; j < i; j++) { const o = cifras[j].userData.lt; if (!o.pisado && pisa(lt.r, o.r, 0.12)) { lt.pisado = true; lt.fMeta = 0; break; } } });
    if (elNivel() === 'todos') {
      // los lejanos van al final: así nunca desplazan a los que están en foco
      datos.sort(porOrden);
      // la caja «Preguntas» abierta y el cartel de arriba también ocupan lugar
      puestos.length = 0; puestos.push(...zona.tapas);
      const itr = app.interrogar && app.interrogar.rect(); if (itr) puestos.push({ ...itr, umbral: 0.02 });
      const piz = app.pizarra && app.pizarra.rect(); if (piz) puestos.push({ ...piz, umbral: 0.02 });
      let escondido = null; // el que no cupo y está bajo el puntero
      const esf = datos.some(({ s }) => s.userData.ocluible) ? esferasEnPantalla(W, H) : null;
      for (const { s, r, lejos, prio } of datos) {
        const lt = s.userData.lt; lt.rec = null;
        if (lejos < 0.05 || lt.fuera || lt.tapa) { lt.dxM = lt.dyM = 0; lt.fMeta = 0; lt.ya = false; continue; } // apagado: no ocupa lugar
        if (s.userData.clavado) {
          const c = aCalc(r, s.userData.orilla), libre = !puestos.some((p) => p.clavado && pisa(c, p, ROCE));
          lt.dxM = lt.dyM = lt.dx = lt.dy = 0; lt.ya = true; lt.ocupadoDesde = lt.casaDesde = null;
          lt.fMeta = !libre ? 0 : esf && s.userData.ocluible && tapado({ x: c.x + c.w / 2, y: c.y + c.h / 2 }, r.prof, esf) ? lejos * 0.25 : lejos;
          if (libre) { lt.rec = c; puestos.push({ ...c, umbral: ROCE, clavado: true }); }
          continue;
        }
        const base = aCalc(r, s.userData.orilla), ex = base.w / r.w, ey = base.h / r.h; // los corrimientos van en múltiplos de cada rectángulo
        const antes = { lugar: lt.ya ? { kx: lt.dxM / ex, ky: -lt.dyM / ey } : null, ocupadoDesde: lt.ocupadoDesde, casaDesde: lt.casaDesde }; // ky en píxeles: hacia abajo es positivo
        const ahora = (movida ? decidirLugar(base, antes, puestos, null, reloj, ESPERA_HUECO, Math.max(DESVIO, 1.1 * base.h)) : decidirLugar(base, antes, puestos, area, reloj, ESPERA_HUECO)), elegido = ahora.lugar;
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
        if (elNivel() === 'ninguno') { lt.fMeta = 0; continue; }
        lt.fMeta = alPuntero(r) < 75 && !lt.fuera && !lt.tapa ? 1 : 0;
      }
    }
  }

  // el tamaño se ajusta en cada cuadro (y no cada décima, con los choques): al acercar o alejar la letra no va a tirones
  function aTamano(s, lt) {
    if (!lt.padre) return lt.kMeta;
    const e = app.camera.matrixWorldInverse.elements, m = s.matrixWorld.elements, prof = -(e[2] * m[12] + e[6] * m[13] + e[10] * m[14] + e[14]);
    if (prof <= app.camera.near) return lt.k;
    return factor(lt.padre * lt.esc.y * ppu1 / prof, lt.min, lt.max, lt.agr);
  }
  let ppu1 = 1; // píxeles por unidad a distancia 1

  const api = {
    // la sección puede dar los átomos que tapan rótulos: () => [{ p: Vector3 (mundo), r: radio en unidades }] (con userData.ocluible)
    esferas: null,
    // lo macizo que tapa los textos que le quedan detrás: [malla o grupo | { caja: Box3, en: objeto en cuyos ejes está }], o una función
    // que lo devuelve. Se olvida solo al cambiar de sección
    solidos: null,
    get nivel() { return nivel; },
    /** «Interrogar al curso»: todos los letreros reparten su lugar aunque estén en «Ninguno», sin cambiar lo que la persona eligió */
    forzar(v) { forzado = v; tCalcular = 0; },
    zona: () => { if (!zona.area) medirZona(); return zona; },
    poner(v, { guardar = true } = {}) { nivel = NIVELES.some(([x]) => x === v) ? v : 'todos'; if (guardar) escribir('letreros', nivel); tCalcular = 0; },
    actualizar(dt) {
      tBuscar -= dt; tCalcular -= dt; reloj += dt;
      app.camera.updateMatrixWorld();
      ppu1 = app.vista.h / (2 * Math.tan(THREE.MathUtils.degToRad(app.camera.fov) / 2));
      if (tBuscar <= 0) { tBuscar = 0.2; buscar(); }
      if (tCalcular <= 0) { tCalcular = 0.1; calcular(); }
      const k = Math.min(1, dt * 10);
      for (const s of lista) {
        const lt = s.userData.lt;
        // tamaño: se agranda sobre la escala que le puso la sección, sin perderla (si la sección la cambia, esa manda)
        if (!lt.esc) { lt.esc = s.scale.clone(); lt.escP = s.scale.clone(); }
        else if (Math.abs(s.scale.x - lt.escP.x) > 1e-4 || Math.abs(s.scale.y - lt.escP.y) > 1e-4) lt.esc.copy(s.scale);
        lt.k = aTamano(s, lt);
        s.scale.set(lt.esc.x * lt.k, lt.esc.y * lt.k, 1); lt.escP.copy(s.scale);
        if (!s.userData.letrero) {
          if (!api.solidos && lt.f === 1) continue;
          if (lt.puesto !== null && Math.abs(s.material.opacity - lt.puesto) > 1e-3) lt.base = s.material.opacity;
          lt.f += (lt.fMeta - lt.f) * k; if (Math.abs(lt.fMeta - lt.f) < 0.004) lt.f = lt.fMeta;
          s.material.opacity = lt.puesto = lt.base * lt.f;
          continue;
        }
        // si la sección anima la transparencia de un letrero, esa pasa a ser su base
        if (lt.puesto !== null && Math.abs(s.material.opacity - lt.puesto) > 1e-3) lt.base = s.material.opacity;
        if (lt.nuevo) { if (!lt.padre) continue; lt.nuevo = false; lt.f = lt.fMeta; lt.dx = lt.dxM; lt.dy = lt.dyM; } // recién llegado: directo a su lugar
        const largo = Math.hypot((lt.dxM - lt.dx) * lt.w, (lt.dyM - lt.dy) * lt.h) > SALTO;
        if (!largo) { lt.dx += (lt.dxM - lt.dx) * k; lt.dy += (lt.dyM - lt.dy) * k; }
        else if (lt.f < 0.06) { lt.dx = lt.dxM; lt.dy = lt.dyM; }
        lt.f += ((largo ? 0 : lt.fMeta) - lt.f) * (largo ? Math.min(1, k * 1.8) : k);
        lt.puesto = lt.base * lt.f;
        s.material.opacity = lt.puesto;
        s.center.set(lt.centro.x - lt.dx, lt.centro.y - lt.dy);
      }
      seguirLetreros();
      ponerGuias();
    },
    /** Las líneas guía, otra vez: cambió el tamaño de un letrero y nada más (lamina.js) */
    guiar: () => ponerGuias(),
    // para las pruebas: líneas guía a la vista
    get guias() { return guias.cuantas; },
    // para las pruebas: cuántos letreros están apagados (del todo o en parte) por estar lejos
    get tapados() { return lista.filter((s) => s.userData.lt.tapa || s.userData.lt.pisado).map((s) => s.userData.dice || ''); }, // para las pruebas
    get lejanos() { return lista.filter(s => s.userData.lt.lejos < 0.99).length; },
    // para las pruebas: cuánto mide en la pantalla cada texto vigilado (alto de una línea) y qué tan visible está
    medir() {
      const { w: W, h: H } = app.vista;
      app.camera.updateMatrixWorld();
      return lista.map((s) => { const r = rect(s, W, H); return r && { t: s.userData.dice, h: r.h / (s.userData.cuerpo || 1) / (s.userData.lineas || 1), op: s.material.opacity, x: r.x0 + r.w / 2, y: r.y0 + r.h / 2 }; }).filter(Boolean);
    },
    // al entrar a otra sección los letreros nuevos se ven de inmediato como corresponde
    reiniciar() { lista = []; acompanan = []; tBuscar = 0; tCalcular = 0; zona.area = null; },
    // cuánto debe medir como mínimo cada línea y cuánto se puede agrandar (sin argumentos: lo normal). nombres: solo suben los
    // letreros; los símbolos de los átomos y las cifras quedan como siempre (en un celular se saldrían de su esfera o de la pantalla)
    legible(alto = ALTO_LEGIBLE, tope = AGRANDA, nombres = false) { altoLegible = alto; agranda = tope; soloNombres = nombres; tCalcular = 0; },
  };
  return api;
}
