// Instanciado de esferas y varillas repetidas (InstancedMesh).
//
// Cada pieza sigue existiendo como una malla normal (el “molde”): la sección la mueve, la oculta, la borra o la toca
// con el mouse igual que siempre. Pero el molde está en una capa que la cámara no dibuja; justo antes de cada cuadro,
// su lugar, tamaño, giro y color se copian a unas pocas InstancedMesh, que dibujan cientos de piezas de una vez.
import * as THREE from 'three';
import { GEO } from './graficos.js';
import { formaLisa, casquetesPara, CARAS_CONJUNTO } from './finas.js';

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

// La sombra se calcula mirando desde el Sol: ahí un casquete se vería cortado. La da esta esfera entera y sencilla, que solo existe
// para la sombra (un borde de sombra es difuso: 14 lados bastan)
const DE_SOMBRA = new THREE.SphereGeometry(1, 14, 10);
const esEsfera = (geo) => geo === GEO.esfera || geo === GEO.esferaB;
// ¿sigue siendo redonda? (una esfera estirada no se ve igual desde todos lados)
const redonda = (e, a) => Math.abs(Math.hypot(e[4], e[5], e[6]) - a) < 1e-3 * a && Math.abs(Math.hypot(e[8], e[9], e[10]) - a) < 1e-3 * a;

const activos = new Set();
const sinToque = () => {};

export function crearLotes(app, origen) {
  const destino = new THREE.Group();
  destino.userData.derivado = true;
  app.scene.add(destino);
  const lotes = new Map(); // `forma|acabado|sombra` → { malla, capacidad, piezas }
  let factor = 0;
  const esferas = [], radios = []; // las del cuadro que se está armando, y el radio en píxeles de las que se ven
  const arriba = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
  const camara = new THREE.Vector3(), campo = new THREE.Frustum(), bola = new THREE.Sphere(), _m = new THREE.Matrix4();
  function aLaVista(o) {
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    return campo.intersectsSphere(bola.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld));
  }

  function lote(geo, mat, sombra) {
    const k = `${geo.id}|${mat.id}|${sombra ? 1 : 0}`;
    let L = lotes.get(k);
    if (!L) { L = { geo, mat, sombra, deFrente: !!geo.userData.casquete, malla: null, capacidad: 0, piezas: [] }; lotes.set(k, L); crecer(L, 32); }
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
    if (L.geo === DE_SOMBRA) { malla.onBeforeRender = () => { malla.count = 0; }; malla.onAfterRender = () => { malla.count = L.piezas.length; }; } // solo da sombra
    L.malla = malla; L.capacidad = capacidad;
    destino.add(malla);
  }

  function anotar(o) {
    if (!o.userData.molde) return;
    const e = o.matrixWorld.elements;
    const d = Math.hypot(e[12] - camara.x, e[13] - camara.y, e[14] - camara.z);
    let geo = o.geometry;
    const tam = Math.hypot(e[0], e[1], e[2]), radio = tam * factor / d; // en píxeles
    o.userData.dist = d;
    if (esEsfera(geo) && redonda(e, tam)) { o.userData.radio = radio; esferas.push(o); return; } // se reparten todas juntas
    if (geo === GEO.esfera && radio < RADIO_CHICO) geo = GEO.esferaB;
    else {
      const fina = formaLisa(geo, radio); // de cerca, con más caras
      if (fina === geo || aLaVista(o)) geo = fina;
      else if (!o.castShadow) return; // quedó fuera de la pantalla y no da sombra: no se dibuja
    }
    lote(geo, acabado(o.material), o.castShadow).piezas.push(o);
  }
  // Las esferas, con el conjunto a la vista. Si entre todas caben en el presupuesto, cada una lleva las caras que pide su tamaño. Si no
  // caben, van de a medias: solo el casquete que mira a la cámara
  const suya = (o) => (o.geometry === GEO.esfera && o.userData.radio < RADIO_CHICO ? GEO.esferaB : formaLisa(o.geometry, o.userData.radio));
  function repartirEsferas(haySombra) {
    let caras = 0, n = 0; radios.length = 0;
    for (const o of esferas) {
      if (aLaVista(o)) { caras += suya(o).index.count / 3; radios.push(o.userData.radio); esferas[n++] = o; }
      if (haySombra && o.castShadow) lote(DE_SOMBRA, acabado(o.material), true).piezas.push(o);
    }
    esferas.length = n; // lo que quedó fuera de la pantalla no se dibuja: solo da sombra
    const forma = caras > CARAS_CONJUNTO ? casquetesPara(radios) : null;
    for (const o of esferas) lote(forma ? forma(o.userData.radio) : suya(o), acabado(o.material), false).piezas.push(o);
    esferas.length = 0;
  }
  // el lugar y el tamaño de una esfera, girada para que su polo mire a la cámara
  function deFrente(e, m, i) {
    const s = Math.hypot(e[0], e[1], e[2]);
    _z.set(camara.x - e[12], camara.y - e[13], camara.z - e[14]).normalize();
    _x.crossVectors(arriba, _z); if (_x.lengthSq() < 1e-8) _x.set(_z.y, _z.z, _z.x).cross(_z); // justo encima o debajo de la cámara
    _y.crossVectors(_z, _x.normalize());
    m[i] = _x.x * s; m[i + 1] = _x.y * s; m[i + 2] = _x.z * s; m[i + 3] = 0;
    m[i + 4] = _y.x * s; m[i + 5] = _y.y * s; m[i + 6] = _y.z * s; m[i + 7] = 0;
    m[i + 8] = _z.x * s; m[i + 9] = _z.y * s; m[i + 10] = _z.z * s; m[i + 11] = 0;
    m[i + 12] = e[12]; m[i + 13] = e[13]; m[i + 14] = e[14]; m[i + 15] = 1;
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
      if (L.deFrente) deFrente(o.matrixWorld.elements, m, i * 16); else m.set(o.matrixWorld.elements, i * 16);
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
      camara.setFromMatrixPosition(camera.matrixWorld); arriba.setFromMatrixColumn(camera.matrixWorld, 1);
      campo.setFromProjectionMatrix(_m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const L of lotes.values()) L.piezas.length = 0;
      origen.traverseVisible(anotar);
      repartirEsferas(!!app.sol && app.sol.castShadow);
      for (const L of lotes.values()) escribir(L);
    },
    quitar() {
      activos.delete(yo);
      for (const L of lotes.values()) L.malla.dispose();
      lotes.clear();
      app.scene.remove(destino);
    },
  };
  enCadaCuadro(app, yo);
  return yo;
}
// three.js llama a esto con las posiciones ya al día y antes de armar la lista de lo que va a dibujar. Devuelve cómo dejar de hacerlo
export function enCadaCuadro(app, x) {
  activos.add(x);
  app.scene.onBeforeRender = (renderer, scene, camera) => { for (const l of activos) l.sincronizar(renderer, camera); };
  return () => { activos.delete(x); };
}

// antes de preparar los programas de dibujo de una sección: que sus InstancedMesh ya existan
export function prepararLotes(app) {
  if (!activos.size) return;
  app.scene.updateMatrixWorld();
  for (const l of activos) l.sincronizar(app.renderer, app.camera);
}
