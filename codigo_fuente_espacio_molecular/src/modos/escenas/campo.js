// El dibujo de las líneas de campo eléctrico: tubos delgados que se desvanecen al alejarse, con una flecha que va de + a −.
// Las cuentas están en campo_calc.js. Todas las líneas van en una sola malla y todas las flechas en otra, que se hacen una vez y se sueltan con la
// escena: encender, apagar o mover los globos no crea nada nuevo.
import * as THREE from 'three';
import { tema3D } from '../../graficos.js';
import { copias, sinToque } from '../../piezas.js';
import { repasar } from '../../campo_calc.js';

const PUNTOS = 44, LADOS = 4, GRUESO = 0.02, DE_LA_ORILLA = 1.5; // DE_LA_ORILLA: en cuánto espacio se desvanece antes del límite

export function dibujoCampo(tl, tope = 40, padre = tl.raiz) {
  const V = tope * PUNTOS * LADOS, pos = new Float32Array(V * 3), col = new Float32Array(V * 4), idx = [], tono = new THREE.Color(tema3D().campo);
  for (let l = 0; l < tope; l++) for (let i = 0; i < PUNTOS - 1; i++) for (let j = 0; j < LADOS; j++) {
    const a = (l * PUNTOS + i) * LADOS + j, b = (l * PUNTOS + i) * LADOS + (j + 1) % LADOS; idx.push(a, a + LADOS, b, b, a + LADOS, b + LADOS);
  }
  for (let i = 0; i < V; i++) { col[4 * i] = tono.r; col[4 * i + 1] = tono.g; col[4 * i + 2] = tono.b; }
  const geo = tl.guardar(new THREE.BufferGeometry()), P = new THREE.BufferAttribute(pos, 3), C = new THREE.BufferAttribute(col, 4);
  geo.setAttribute('position', P); geo.setAttribute('color', C); geo.setIndex(idx); geo.setDrawRange(0, 0);
  const malla = new THREE.Mesh(geo, tl.basico({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })); malla.frustumCulled = false; malla.renderOrder = 1; malla.visible = false; padre.add(sinToque(malla));
  const punta = new THREE.ConeGeometry(0.066, 0.21, 12), flechas = copias(tl.guardar, punta, tl.basico({ color: tono, transparent: true, toneMapped: false }), tope, padre);
  const objs = Array.from({ length: tope }, () => { const o = new THREE.Object3D(); o.visible = false; return o; });
  const Q = new Float32Array(PUNTOS * 3), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
  const suave = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
  return {
    malla, cuantas: 0, flechas: 0,
    /** Dibuja esas líneas ([{ p, sale, llega }], de trazar). fuerza: 0 a 1, cuánto se ven */
    poner(lineas, caja, fuerza) {
      const n = Math.min(tope, lineas.length); this.cuantas = fuerza > 0.01 ? n : 0; this.flechas = 0;
      for (let l = 0; l < tope; l++) {
        const o = objs[l]; o.visible = false; if (l >= n || fuerza <= 0.01) continue;
        const L = lineas[l], largo = repasar(L.p, PUNTOS, Q);
        for (let i = 0; i < PUNTOS; i++) {
          const k = 3 * i, x = Q[k], y = Q[k + 1], z = Q[k + 2], u = 3 * Math.max(0, i - 1), v = 3 * Math.min(PUNTOS - 1, i + 1);
          t.set(Q[v] - Q[u], Q[v + 1] - Q[u + 1], Q[v + 2] - Q[u + 2]).normalize(); a.crossVectors(t, Math.abs(t.z) < 0.9 ? Z : X).normalize(); b.crossVectors(t, a);
          const borde = Math.min(x - caja[0], caja[3] - x, y - caja[1], caja[4] - y, z - caja[2], caja[5] - z), ve = fuerza * suave(borde / DE_LA_ORILLA);
          for (let j = 0; j < LADOS; j++) {
            const w = j / LADOS * 2 * Math.PI, c = Math.cos(w) * GRUESO, d = Math.sin(w) * GRUESO, q = (l * PUNTOS + i) * LADOS + j;
            pos[3 * q] = x + a.x * c + b.x * d; pos[3 * q + 1] = y + a.y * c + b.y * d; pos[3 * q + 2] = z + a.z * c + b.z * d; col[4 * q + 3] = ve;
          }
        }
        // la flecha: a la misma distancia del globo en todas las que vienen de lejos o se van; al medio, si une dos cuerpos
        const s = L.sale < 0 ? largo - 1.15 : L.llega < 0 ? 1.15 : largo / 2; if (largo < 0.75 || s <= 0) continue;
        const f = s / largo * (PUNTOS - 1), i = Math.min(PUNTOS - 2, Math.floor(f)), k = f - i, g = 3 * i;
        t.set(Q[g + 3] - Q[g], Q[g + 4] - Q[g + 1], Q[g + 5] - Q[g + 2]); o.position.set(Q[g] + t.x * k, Q[g + 1] + t.y * k, Q[g + 2] + t.z * k); o.quaternion.setFromUnitVectors(Y, t.normalize()); o.scale.setScalar(Math.max(0.01, fuerza)); o.visible = true; this.flechas++;
      }
      geo.setDrawRange(0, this.cuantas * (PUNTOS - 1) * LADOS * 6); P.needsUpdate = C.needsUpdate = true;
      malla.visible = this.cuantas > 0; flechas.seguir(objs);
    },
    apagar() { if (this.cuantas || malla.visible) this.poner([], [0, 0, 0, 0, 0, 0], 0); },
  };
}
