// Fondo 3D de la pantalla de inicio: moléculas flotando despacio
import * as THREE from 'three';
import { Mundo } from '../mundo.js';
import { redIonica } from '../redes.js';

let mundo = null, t0 = 0;
const PIEZAS = [
  ['glucosa', [6.5, 1.2, -3]], ['h2o', [-4.5, 3.2, 1]], ['co2', [2.5, -3.4, 2]], ['ch4', [-7.5, -1.5, -2]],
  ['nh3', [8.5, -3, 1]], ['benceno', [-2.5, -4.2, -4]], ['etanol', [3.5, 4.2, -1]], ['o2', [-8, 3.8, -5]],
  ['adenina', [-3.5, 0.6, -7]], ['n2', [10, 3.6, -4]], ['glicina', [0.5, 1, -9]],
];

export const inicio = {
  entrar(app) {
    mundo = new Mundo(app, { editable: false, ver: { simbolos: false, auto: false } });
    PIEZAS.forEach(([k, p]) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3));
      mundo.agregarMolecula(k, new THREE.Vector3(...p), { rot: q });
    });
    redIonica(mundo, new THREE.Vector3(-11, -4.5, -6), 'Na', 'Cl', 1, 2);
    mundo.setRep('kit');
    t0 = 0;
    app.irA(new THREE.Vector3(1.5, 0, -2), 19, new THREE.Vector3(-0.25, 0.08, 1), 1.2);
  },
  salir() { if (mundo) { mundo.destruir(); mundo = null; } },
  actualizar(app, dt) {
    if (!mundo) return;
    t0 += dt;
    mundo.grupo.rotation.y = Math.sin(t0 * 0.05) * 0.35;
    mundo.grupo.position.y = Math.sin(t0 * 0.3) * 0.25;
    mundo.comps.forEach((c, i) => {
      const cen = mundo.centroComp(c);
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.sin(i), 1, Math.cos(i)).normalize(), dt * 0.15);
      mundo.rotarComp(c, q, cen);
    });
    mundo.actualizar(dt);
  },
  caja() { return mundo ? mundo.caja() : null; },
};
