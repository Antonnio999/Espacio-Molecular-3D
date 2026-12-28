// Muchas piezas iguales en una sola malla: iones, moléculas, fotones, gotas, polvo. Se ven y se mueven como si fueran sueltas,
// pero la tarjeta de video las dibuja de una vez.
import * as THREE from 'three';
import { GEO } from '../../graficos.js';
import { LIVIANO } from '../../dispositivo.js';
import { deAtomo } from '../../arte3d.js';
import { unir } from '../../paisaje.js';
import { conReceta } from '../../finas.js';
import { molecula } from './reac_comun.js';
import { texturaSuave } from './util.js';
import { copias } from '../../piezas.js'; // n copias de una forma en una sola malla

// para cuando son muchas y se ven chiquitas: las mismas formas con menos caras. Las varillas van sin tapas: sus puntas quedan dentro de los átomos
const CHICA = { esfera: new THREE.SphereGeometry(1, LIVIANO ? 10 : 14, LIVIANO ? 7 : 10), cil: new THREE.CylinderGeometry(1, 1, 1, LIVIANO ? 6 : 10, 1, true) };
// la más liviana, para moléculas de muchos átomos
export const ESFERA_MINI = new THREE.SphereGeometry(1, 10, 7);
/** Junta en una sola forma las piezas de un modelo chico (una molécula), con el color de cada material. sencilla: con menos caras */
export function enUna(modelo, sencilla = false, esfera = CHICA.esfera) {
  const bola = sencilla ? esfera : GEO.esferaB, piezas = []; modelo.updateMatrixWorld(true);
  modelo.traverse((o) => { if (o.isMesh && o.visible) piezas.push({ g: o.geometry, M: o.matrixWorld.clone(), tono: `#${o.material.color.getHexString()}`, s: o.material.userData.elemento || null }); });
  const armar = (esf, cil) => unir(piezas.map(({ g, M, tono }) => ({ geo: (g === GEO.esfera ? esf : cil && g === GEO.cil ? cil : g).clone().applyMatrix4(M), tono })));
  const una = armar(bola, sencilla && CHICA.cil), esferas = piezas.filter((p) => p.g === GEO.esfera);
  if (!esferas.length) return una;
  // dónde queda cada átomo y su radio: para que no se atraviesen (choques3d.js) y para las pruebas
  una.userData.bolas = esferas.map((p) => { const e = p.M.elements; return [e[12], e[13], e[14], p.M.getMaxScaleOnAxis()]; });
  una.userData.simbolos = esferas.map((p) => p.s); // de qué elemento es cada una: para las señas (senas_atomos.js)
  // de cerca se rehace con más caras (finas.js)
  return conReceta(una, { lados: bola.parameters.widthSegments, radio: Math.max(...esferas.map((p) => p.M.getMaxScaleOnAxis())), esferas: esferas.length, hacer(n) {
    const e = new THREE.SphereGeometry(1, n, Math.round(n * 0.7)), c = new THREE.CylinderGeometry(1, 1, 1, Math.max(12, Math.round(n * 0.6)), 1, true), g = armar(e, c);
    e.dispose(); c.dispose(); Object.assign(g.userData, una.userData); return g;
  } });
}
// el acabado de los átomos, para una forma que ya trae sus colores
export const matAtomos = (guardar) => guardar(deAtomo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.02, envMapIntensity: 0.9 })));

export { copias };
/** Bolitas que se colocan con una función, como nube() de reac_comun, en una sola malla */
export const bolitas = (tl, n, material, padre = tl.raiz) => copias(tl.guardar, new THREE.SphereGeometry(1, LIVIANO ? 8 : 12, LIVIANO ? 6 : 8), material, n, padre);
/** Bocanadas de humo o de vapor, difusas y de frente a la cámara. poner(f) como en bolitas */
export function bocanadas(tl, app, n, { tono = '#6A7080', opacidad = 0.5 } = {}, padre = tl.raiz) {
  const m = tl.guardar(new THREE.MeshBasicMaterial({ color: tono, map: texturaSuave(), transparent: true, opacity: opacidad, depthWrite: false }));
  const c = copias(tl.guardar, new THREE.PlaneGeometry(2, 2), m, n, padre); c.malla.renderOrder = 2;
  return { poner: (f) => c.poner(f, 1, app.camera.quaternion) };
}

/** n moléculas iguales: lista de objetos que se mueven, giran y se esconden como siempre, cada uno con sus símbolos. seguir() al final.
    sencilla: con menos caras, para cuando son muchas y chicas */
export function moleculas(tl, clave, n, escala, conSimbolos = true, sencilla = false) {
  const modelo = molecula(clave, escala, false);
  const lista = Array.from({ length: n }, () => {
    const g = new THREE.Group();
    if (conSimbolos) molecula(clave, escala, true).children.filter((o) => o.geometry === GEO.esfera).forEach((e) => { const a = new THREE.Object3D(); a.position.copy(e.position); a.scale.copy(e.scale); a.add(...e.children); g.add(a); });
    tl.raiz.add(g); return g;
  });
  const cuerpo = copias(tl.guardar, enUna(modelo, sencilla), matAtomos(tl.guardar), n, tl.raiz);
  cuerpo.malla.userData.conSimbolo = conSimbolos;
  return { lista, seguir: () => cuerpo.seguir(lista) };
}
