// Muchas piezas iguales en una sola malla: iones, moléculas, fotones, gotas, polvo. Se ven y se mueven como si fueran sueltas,
// pero la tarjeta de video las dibuja de una vez.
import * as THREE from 'three';
import { GEO } from '../../graficos.js';
import { LIVIANO } from '../../dispositivo.js';
import { deAtomo } from '../../arte3d.js';
import { unir } from '../../paisaje.js';
import { molecula } from './reac_comun.js';
import { texturaSuave } from './util.js';

// para cuando son muchas y se ven chiquitas: las mismas formas con menos caras
const CHICA = { esfera: new THREE.SphereGeometry(1, LIVIANO ? 10 : 14, LIVIANO ? 7 : 10), cil: new THREE.CylinderGeometry(1, 1, 1, LIVIANO ? 6 : 10, 1) };
/** Junta en una sola forma las piezas de un modelo chico (una molécula), con el color de cada material. sencilla: con menos caras */
export function enUna(modelo, sencilla = false) {
  const forma = (g) => (g === GEO.esfera ? (sencilla ? CHICA.esfera : GEO.esferaB) : sencilla && g === GEO.cil ? CHICA.cil : g);
  const piezas = []; modelo.updateMatrixWorld(true);
  modelo.traverse((o) => { if (o.isMesh && o.visible) piezas.push({ geo: forma(o.geometry).clone().applyMatrix4(o.matrixWorld), tono: `#${o.material.color.getHexString()}` }); });
  return unir(piezas);
}
// el acabado de los átomos, para una forma que ya trae sus colores
export const matAtomos = (guardar) => guardar(deAtomo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.02, envMapIntensity: 0.9 })));

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
/** n copias de una forma. guardar: lo que se suelta al salir. Las que no se ven miden cero */
export function copias(guardar, geo, material, n, padre) {
  const m = new THREE.InstancedMesh(guardar(geo), material, n), A = m.instanceMatrix.array, nada = new THREE.Matrix4().makeScale(0, 0, 0);
  guardar(m); m.frustumCulled = false; m.raycast = () => {}; for (let i = 0; i < n; i++) m.setMatrixAt(i, nada); padre.add(m);
  let cambio = false;
  const lugar = (i, M) => { const j = i * 16; for (let k = 0; k < 16; k++) { const v = Math.fround(M.elements[k]); if (A[j + k] !== v) { A[j + k] = v; cambio = true; } } };
  // solo se avisa a la tarjeta de video si algo se movió: así la app puede descansar. usadas: cuántas hay que dibujar
  const listo = (usadas) => { if (m.count !== usadas) { m.count = usadas; cambio = true; } m.visible = usadas > 0; if (cambio) m.instanceMatrix.needsUpdate = true; cambio = false; };
  return {
    malla: m,
    /** Cada copia sigue a un objeto (su lugar, su giro y si se ve) */
    seguir(objetos) {
      let u = 0;
      objetos.forEach((o, i) => { if (o.visible) { u = i + 1; lugar(i, _m.compose(o.position, o.quaternion, o.scale)); } else lugar(i, nada); });
      listo(u);
    },
    /** poner(f): f(i) → [x, y, z, tamaño] o null. alto: cuánto se estira (una gota) */
    poner(f, alto = 1, giro = _q) {
      let u = 0;
      for (let i = 0; i < n; i++) { const v = f(i); if (v) { u = i + 1; const r = Math.max(0.001, v[3]); lugar(i, _m.compose(_p.set(v[0], v[1], v[2]), giro, _s.set(r, r * alto, r))); } else lugar(i, nada); }
      listo(u);
    },
  };
}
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
  return { lista, seguir: () => cuerpo.seguir(lista) };
}
