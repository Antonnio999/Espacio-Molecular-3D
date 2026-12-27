// Instanciado de esferas y varillas repetidas (InstancedMesh).
//
// Cada pieza sigue existiendo como una malla normal (el “molde”): la sección la mueve, la oculta, la borra o la toca
// con el mouse igual que siempre. Pero el molde está en una capa que la cámara no dibuja; justo antes de cada cuadro,
// su lugar, tamaño, giro y color se copian a unas pocas InstancedMesh, que dibujan cientos de piezas de una vez.
import * as THREE from 'three';
import { GEO } from './graficos.js';
import { formaLisa } from './finas.js';

export const CAPA_MOLDE = 1;
export function molde(m) { m.layers.set(CAPA_MOLDE); m.userData.molde = true; return m; }

// bajo este radio en pantalla (en píxeles) una esfera con menos caras se ve igual: el borde difiere en menos de medio píxel
const RADIO_CHICO = 24;

// un material blanco por cada “acabado”; el color de cada elemento va en cada pieza
const acabados = new Map(), deMaterial = new WeakMap();
function acabado(m) {
  let a = deMaterial.get(m);
  if (a) return a;
  const k = [m.roughness, m.metalness, m.envMapIntensity, m.emissive.getHex(), m.emissiveIntensity, m.userData.orilla].join('|');
  a = acabados.get(k);
  if (!a) {
    a = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: m.roughness, metalness: m.metalness, envMapIntensity: m.envMapIntensity, emissive: m.emissive.clone(), emissiveIntensity: m.emissiveIntensity });
    a.userData.orilla = m.userData.orilla; // la de los átomos, igual que su molde
    acabados.set(k, a);
  }
  deMaterial.set(m, a);
  return a;
}

const activos = new Set();
const sinToque = () => {};

export function crearLotes(app, origen) {
  const destino = new THREE.Group();
  destino.userData.derivado = true;
  app.scene.add(destino);
  const lotes = new Map(); // `forma|acabado|sombra` → { malla, capacidad, piezas }
  let factor = 0;
  const camara = new THREE.Vector3(), campo = new THREE.Frustum(), bola = new THREE.Sphere(), _m = new THREE.Matrix4();
  function aLaVista(o) {
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    return campo.intersectsSphere(bola.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld));
  }

  function lote(geo, mat, sombra) {
    const k = `${geo.id}|${mat.id}|${sombra ? 1 : 0}`;
    let L = lotes.get(k);
    if (!L) { L = { geo, mat, sombra, malla: null, capacidad: 0, piezas: [] }; lotes.set(k, L); crecer(L, 32); }
    return L;
  }
  function crecer(L, capacidad) {
    const malla = new THREE.InstancedMesh(L.geo, L.mat, capacidad);
    malla.setColorAt(0, L.mat.color); // crea el color por pieza antes de preparar el programa de dibujo
    if (L.malla) { destino.remove(L.malla); L.malla.dispose(); }
    malla.frustumCulled = false;
    malla.castShadow = L.sombra;
    malla.raycast = sinToque; // para tocar se usan los moldes
    malla.userData.derivado = true;
    L.malla = malla; L.capacidad = capacidad;
    destino.add(malla);
  }

  function anotar(o) {
    if (!o.userData.molde) return;
    const e = o.matrixWorld.elements;
    const d = Math.hypot(e[12] - camara.x, e[13] - camara.y, e[14] - camara.z);
    let geo = o.geometry;
    const radio = Math.hypot(e[0], e[1], e[2]) * factor / d; // en píxeles
    if (geo === GEO.esfera && radio < RADIO_CHICO) geo = GEO.esferaB;
    else {
      const fina = formaLisa(geo, radio); // de cerca, con más caras
      if (fina === geo || aLaVista(o)) geo = fina;
      else if (!o.castShadow) return; // quedó fuera de la pantalla y no da sombra: no se dibuja
    }
    o.userData.dist = d;
    lote(geo, acabado(o.material), o.castShadow).piezas.push(o);
  }
  const deCerca = (a, b) => a.userData.dist - b.userData.dist;

  // de adelante hacia atrás, como ordena three.js las mallas sueltas: la tarjeta de video no pinta lo que queda tapado
  function escribir(L) {
    const n = L.piezas.length;
    if (n > L.capacidad) crecer(L, Math.max(n, L.capacidad * 2));
    L.piezas.sort(deCerca);
    const m = L.malla.instanceMatrix.array, a = L.malla.instanceColor.array;
    for (let i = 0; i < n; i++) {
      const o = L.piezas[i], c = o.material.color;
      m.set(o.matrixWorld.elements, i * 16);
      a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;
    }
    L.malla.count = n;
    L.malla.visible = n > 0;
    L.malla.instanceMatrix.needsUpdate = true;
    L.malla.instanceColor.needsUpdate = true;
  }

  const yo = {
    sincronizar(renderer, camera) {
      factor = camera.projectionMatrix.elements[5] * renderer.domElement.height / 2; // píxeles por unidad a distancia 1
      camara.setFromMatrixPosition(camera.matrixWorld);
      campo.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const L of lotes.values()) L.piezas.length = 0;
      origen.traverseVisible(anotar);
      for (const L of lotes.values()) escribir(L);
    },
    quitar() {
      activos.delete(yo);
      for (const L of lotes.values()) L.malla.dispose();
      lotes.clear();
      app.scene.remove(destino);
    },
  };
  activos.add(yo);
  // three.js llama a esto con las posiciones ya al día y antes de armar la lista de lo que va a dibujar
  app.scene.onBeforeRender = (renderer, scene, camera) => { for (const l of activos) l.sincronizar(renderer, camera); };
  return yo;
}

// antes de preparar los programas de dibujo de una sección: que sus InstancedMesh ya existan
export function prepararLotes(app) {
  if (!activos.size) return;
  app.scene.updateMatrixWorld();
  for (const l of activos) l.sincronizar(app.renderer, app.camera);
}
