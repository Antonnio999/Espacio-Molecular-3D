// Kit de 1.° medio (1.7.0) · Iones y redes cristalinas: muchos átomos en pocas mallas. La red sale de redDe() (mesa_calc.js).
import * as THREE from 'three';
import { texTexto, estiloSimbolo, matElemento, matColor } from '../../graficos.js';
import { colorDe } from '../../quimica.js';
import { copias } from '../../piezas.js';
import { LIVIANO } from '../../dispositivo.js';
import { v3 } from './taller.js';
import { radioMol } from './nom_comun.js';

/** Todos los átomos en pocas mallas: una por elemento, una por letra y una para los enlaces. poner(iones, cámara): { geo, x, y, z, e, a: giro, letra } */
export function lotes(tl, padre, caras = LIVIANO ? [[12, 8], [8, 6]] : [[20, 14], [12, 8]]) {
  const geos = caras.map((c) => tl.guardar(new THREE.SphereGeometry(1, ...c))), L = new Map(), n = 190, v = new THREE.Vector3(), w = new THREE.Vector3(), Y = v3(0, 1, 0);
  const palos = copias(tl.guardar, new THREE.CylinderGeometry(1, 1, 1, LIVIANO ? 5 : 7, 1, true), matColor('#B9C0CC'), n, padre), P = Array.from({ length: n }, () => new THREE.Object3D());
  const lote = (s, f) => {
    const k = s + f; if (L.has(k)) return L.get(k);
    const tex = tl.guardar(texTexto(s, { ...estiloSimbolo(colorDe(s)), tam: 96, padding: 10, suelta: true })); tex.anisotropy = 8;
    const q = { chica: s.length > 1 ? 0.62 : 0.78, b: [], l: [], c: copias(tl.guardar, geos[f], matElemento(s), n, padre), t: copias(tl.guardar, new THREE.PlaneGeometry(2 * tex.userData.aspecto, 2), tl.guardar(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })), 90, padre) };
    q.t.malla.renderOrder = 3; q.c.malla.userData.conSimbolo = true; Object.assign(q.c.malla.userData.cerca, { tope: 6, caras: LIVIANO ? 6500 : 14000 }); L.set(k, q); return q; // tope y caras: una red de iones grandes se afina entera y con medida
  };
  const ojo = new THREE.Vector3(); // desde dónde se mira, en las medidas del grupo que las contiene
  return { poner(iones, cam, grupo = null) {
    ojo.copy(cam.position); if (grupo) grupo.worldToLocal(ojo);
    let u = 0; L.forEach((q) => { q.b.length = q.l.length = 0; });
    for (const i of iones) {
      const c = Math.cos(i.a || 0), s = Math.sin(i.a || 0), A = i.geo.at.map(([el, x, y, z]) => {
        const p = [i.x + (x * c - y * s) * i.e, i.y + (x * s + y * c) * i.e, i.z + z * i.e, (i.geo.poli ? radioMol(el) : i.geo.r) * i.e], q = lote(el, i.geo.poli ? 1 : 0);
        if (q.b.length < n) q.b.push(p); if (i.letra && q.l.length < 90) q.l.push(p); return p;
      });
      for (const [a, b, orden] of i.geo.b) for (let k = 0; k < orden && u < n; k++) {
        const o = P[u++]; v.set(A[b][0] - A[a][0], A[b][1] - A[a][1], A[b][2] - A[a][2]); const largo = v.length() || 1e-3, lado = (k - (orden - 1) / 2) * 0.28 * i.e, r = (orden > 1 ? 0.06 : 0.1) * i.e;
        o.quaternion.setFromUnitVectors(Y, w.copy(v).multiplyScalar(1 / largo)); w.set(w.y, -w.x, 0); if (w.lengthSq() < 1e-6) w.set(1, 0, 0); w.normalize();
        o.position.set((A[a][0] + A[b][0]) / 2 + w.x * lado, (A[a][1] + A[b][1]) / 2 + w.y * lado, (A[a][2] + A[b][2]) / 2); o.scale.set(r, largo, r);
      }
    }
    P.forEach((o, k) => { o.visible = k < u; }); palos.seguir(P);
    L.forEach((q) => {
      q.c.poner((k) => q.b[k] || null);
      q.t.poner((k) => { const p = q.l[k]; if (!p) return null; v.copy(ojo).sub(w.set(p[0], p[1], p[2])).normalize(); return [p[0] + v.x * p[3] * 1.2, p[1] + v.y * p[3] * 1.2, p[2] + v.z * p[3] * 1.2, p[3] * q.chica]; }, 1, () => cam.quaternion);
    });
  } };
}
