// Reposo: si nada de lo que se ve cambió desde el último cuadro, no se vuelve a dibujar (la pantalla conserva la imagen).
// Así la tarjeta de video descansa y los notebooks gastan menos batería.
//
// En vez de anotar una por una las cosas que pueden moverse, cada cuadro se resume en un número lo que se vería
// (cámara, posiciones, colores, transparencias, textos, formas, tamaño de la pantalla). Si el número no cambia, no hay
// nada nuevo que dibujar. Además, cualquier gesto de la persona (mouse, dedo, teclado) despierta el dibujo un momento.

const DURACION = 300; // milisegundos dibujando después de cada gesto
const CALMA = 500; // milisegundos sin dibujar para decir “en reposo”

let h = 0;
// finura de 0,00005: lo que se frena de a poco (la balanza) no puede quedar congelado antes de llegar
const n = (v) => { h = (Math.imul(h, 31) + Math.round(v * 20000)) | 0; };
const color = (c) => { n(c.r); n(c.g); n(c.b); };

function material(m) {
  if (!m.visible) { n(-1); return; }
  n(m.opacity);
  if (m.color) color(m.color);
  if (m.emissive) { color(m.emissive); n(m.emissiveIntensity); }
  for (const t of [m.map, m.emissiveMap, m.alphaMap]) if (t) { n(t.id); n(t.version); n(t.offset.x); n(t.offset.y); n(t.repeat.x); n(t.repeat.y); }
  const u = m.uniforms;
  if (u) for (const k in u) {
    const v = u[k].value;
    if (typeof v === 'number') n(v);
    else if (v && v.isColor) color(v);
    else if (v && v.isVector3) { n(v.x); n(v.y); n(v.z); }
  }
}

function forma(g) {
  const p = g.attributes.position;
  if (!p) return;
  n(p.count); n(Number.isFinite(g.drawRange.count) ? g.drawRange.count : -1);
  for (const k in g.attributes) n(g.attributes[k].version); // posiciones, colores, coordenadas de textura…
  const a = p.array, L = a.length;
  // tres puntos de muestra: una línea o un arco rehecho con otra forma se nota aunque tenga los mismos puntos
  if (L >= 9) { const m = (L / 6 | 0) * 3; n(a[0]); n(a[1]); n(a[2]); n(a[m]); n(a[m + 1]); n(a[m + 2]); n(a[L - 3]); n(a[L - 2]); n(a[L - 1]); }
}

function objeto(o) {
  const e = o.matrixWorld.elements;
  n(e[0]); n(e[1]); n(e[2]); n(e[4]); n(e[5]); n(e[6]); n(e[8]); n(e[9]); n(e[10]); n(e[12]); n(e[13]); n(e[14]);
  n(o.renderOrder);
  if (o.isSprite) { n(o.center.x); n(o.center.y); material(o.material); return; }
  if (o.isLight) { color(o.color); n(o.intensity); n(o.castShadow ? 1 : 0); return; }
  if (!o.material) return;
  if (Array.isArray(o.material)) o.material.forEach(material); else material(o.material);
  if (o.geometry) forma(o.geometry);
  if (o.isInstancedMesh) { n(o.count); n(o.instanceMatrix.version); if (o.instanceColor) n(o.instanceColor.version); }
}

const SIN_REVISAR = 5; // cuadros

export function crearReposo(app) {
  const reposo = {
    activo: true, // las pruebas de rendimiento lo apagan para medir cuadros seguidos
    hasta: 0, // hasta cuándo se dibuja sí o sí
    ultimo: null, ultimoDibujo: 0,
    seguidos: -1, // cuadros que se dibujan sin revisar, porque recién se vio que la escena se está moviendo
    despertar(ms = DURACION) { this.hasta = Math.max(this.hasta, performance.now() + ms); this.ultimo = null; },
    // ¿hay algo nuevo que mostrar en este cuadro?
    hayCambios() {
      const { scene, camera, renderer, polvo } = app;
      // en medio de un gesto se dibuja sí o sí: no hace falta recorrer la escena entera para averiguarlo
      if (this.activo && performance.now() < this.hasta) { this.nuevo = null; return true; }
      // ya se vio moverse: por unos cuadros se dibuja sin recorrer todo de nuevo, que en las escenas con muchas piezas cuesta más que moverlas
      if (this.seguidos > 0) { this.seguidos--; this.nuevo = this.ultimo; return true; }
      const venia = this.seguidos === 0; this.seguidos = -1;
      scene.updateMatrixWorld(); camera.updateMatrixWorld();
      h = 17;
      const cv = renderer.domElement;
      n(cv.width); n(cv.height); n(renderer.toneMappingExposure);
      for (const v of camera.matrixWorld.elements) n(v);
      for (const v of camera.projectionMatrix.elements) n(v);
      const ver = (o) => {
        // el polvo del fondo y las copias instanciadas no cuentan: no cambian por sí solos
        if (!o.visible || o === polvo || o.userData.derivado) return;
        if (o !== scene) objeto(o);
        for (const c of o.children) ver(c);
      };
      ver(scene);
      n(polvo.visible ? 1 : 0);
      if (app.ambiente.enUso) n(app.ambiente.t); // lo que se mueve dentro de un material no se nota mirando los objetos
      this.nuevo = h;
      if (this.ultimo !== null && h !== this.ultimo) this.seguidos = SIN_REVISAR;
      // al volver a revisar se dibuja igual, aunque nada haya cambiado: en pantalla quedó un cuadro que no se miró
      return !this.activo || venia || performance.now() < this.hasta || h !== this.ultimo;
    },
    dibujado() { this.ultimo = this.nuevo; this.ultimoDibujo = performance.now(); },
    get quieto() { return performance.now() - this.ultimoDibujo > CALMA; },
  };

  const gesto = () => { reposo.despertar(); app.ambiente.tocar(); };
  const opc = { capture: true, passive: true };
  for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'keydown', 'keyup', 'click', 'input', 'change', 'touchstart', 'touchmove', 'resize', 'focus', 'hashchange']) window.addEventListener(ev, gesto, opc);
  for (const ev of ['visibilitychange', 'fullscreenchange']) document.addEventListener(ev, gesto, opc);
  app.renderer.domElement.addEventListener('webglcontextrestored', gesto);
  return reposo;
}
