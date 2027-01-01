// Nitidez al acercar (1.4.1): lo que se ve grande en la pantalla se dibuja con más detalle y, al alejarse, vuelve a lo normal.
//   · textos y símbolos (graficos.js): su textura se rehace 2, 4 u 8 veces más densa
//   · esferas, cilindros y conos: se cambian por los mismos con más caras (finas.js)
// Solo toca lo que está a la vista y de a poco, para que acercarse no dé tirones. Los moldes eligen su forma en lotes.js.
import * as THREE from 'three';
import { densificar } from './graficos.js';
import { formaLisa, radioDe, deFabrica, ladosPropios, CARAS_CERCA } from './finas.js';
import { densidad, ladosDe } from './acercar_calc.js';
import { LIVIANO } from './dispositivo.js';

const CADA = 0.12, POR_VEZ = 3, TOPE = LIVIANO ? 4 : 8, ANCHO = LIVIANO ? 1024 : 2048; // segundos entre repasos; textos que se rehacen en cada uno; tope de la textura
const _p = new THREE.Vector3();

export function crearNitidez(app) {
  const { scene, camera, renderer } = app;
  let falta = 0, factor = 1, cupo = 0, pendiente = false, soloFormas = false;
  const cam = new THREE.Vector3(), campo = new THREE.Frustum(), bola = new THREE.Sphere(), _m = new THREE.Matrix4();
  // radio en píxeles; 0 si la cámara está dentro (un cielo, un domo)
  const enPantalla = (p, r) => { const d = p.distanceTo(cam); return d > r ? r * factor / d : 0; };
  function revisar(o) {
    if (o.isSprite) {
      const u = o.userData;
      if (!u.opt || soloFormas) return;
      const e = o.matrixWorld.elements;
      _p.set(e[12], e[13], e[14]).applyMatrix4(camera.matrixWorldInverse);
      const prof = -_p.z;
      if (prof <= camera.near) return;
      const letra = Math.hypot(e[4], e[5], e[6]) * factor / prof * (u.letra || 1) * (u.aumento || 1); // píxeles reales que mide el alto de la letra
      _p.applyMatrix4(camera.projectionMatrix);
      const seVe = Math.abs(_p.x) < 1.25 && Math.abs(_p.y) < 1.25 && o.material.opacity > 0.05;
      const ahora = u.dens || 1;
      let d = seVe ? densidad(letra, u.tam, ahora, TOPE) : 1;
      while (d > 1 && o.material.map.image.width / ahora * d > ANCHO) d /= 2;
      if (d === ahora) return;
      if (cupo <= 0) { pendiente = true; return; }
      cupo--; densificar(o, d);
      return;
    }
    if (!o.isMesh || o.userData.molde || o.userData.derivado || o.userData.cercana) return;
    const radio = radioDe(o.geometry);
    if (!radio || o.material.flatShading) return; // sin forma redonda, o de caras planas a propósito
    const e = o.matrixWorld.elements, propia = Math.hypot(e[0], e[1], e[2]) * radio;
    let px = 0;
    if (o.isInstancedMesh) {
      if (o.count > 1000) return;
      const A = o.instanceMatrix.array; // la copia que se ve más grande
      const C = o.instanceColor || o.material.transparent ? null : o.userData.cerca, lados = C ? ladosPropios(o.geometry) : 0, grandes = [];
      for (let i = 0; i < o.count; i++) {
        const j = i * 16, k = Math.hypot(A[j], A[j + 1], A[j + 2]);
        if (!(k > 1e-3)) continue;
        bola.center.set(A[j + 12], A[j + 13], A[j + 14]).applyMatrix4(o.matrixWorld); bola.radius = 4 * propia * k; // con holgura: la molécula entera
        if (!soloFormas && !campo.intersectsSphere(bola)) continue; // la que está fuera de la pantalla no necesita detalle, por cerca que esté
        const mide = enPantalla(bola.center, propia * k);
        px = Math.max(px, mide);
        if (lados && ladosDe(mide) > lados * 1.15) grandes.push(i);
      }
      if (lados) {
        const base = deFabrica(o.geometry), g = grandes.length && grandes.length <= C.tope ? formaLisa(C.forma || base, px, grandes.length, CARAS_CERCA) : base;
        C.poner(g === base ? [] : grandes, g);
        // solo esas llevan más caras; las demás, las de siempre. Se parte cada vez de la normal: así ninguna queda fina «por si acaso» al alejarse
        if (o.geometry !== base) o.geometry = base;
        if (g !== base) return;
      }
    } else px = enPantalla(_p.set(e[12], e[13], e[14]), propia);
    const g = formaLisa(o.geometry, px, o.isInstancedMesh ? o.count : 1, o.userData.cerca && o.userData.cerca.caras); // caras: el presupuesto propio de una malla con copias
    if (g !== o.geometry) o.geometry = g;
  }
  return {
    /** Las formas, con las caras que piden en una lámina k veces más grande que la pantalla (los textos los escribe lamina.js). 0: como siempre */
    para(k) {
      factor = k ? camera.projectionMatrix.elements[5] * app.vista.h / 2 * k : camera.projectionMatrix.elements[5] * renderer.domElement.height / 2;
      cam.setFromMatrixPosition(camera.matrixWorld); soloFormas = true;
      scene.traverseVisible(revisar); soloFormas = false; falta = 0;
    },
    actualizar(dt) {
      falta -= dt;
      if (falta > 0) return;
      falta = CADA;
      factor = camera.projectionMatrix.elements[5] * renderer.domElement.height / 2; // píxeles por unidad a distancia 1
      cam.setFromMatrixPosition(camera.matrixWorld);
      campo.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      cupo = POR_VEZ; pendiente = false;
      scene.traverseVisible(revisar);
      if (pendiente) app.despertar(); // quedaron textos por afinar: sigue en el próximo repaso aunque nada se mueva
    },
  };
}
