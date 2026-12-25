// El tubo de rayos catódicos de Thomson: vidrio soplado con sus electrodos sellados, apoyado en dos soportes sobre el mesón.
// Aquí va solo lo que no cambia; el haz, los rayos canales y el punto de la pantalla los mueve modelos.js.
import * as THREE from 'three';
import { torno, juntar, cajita, mesa, matMetal, matMadera, sinToque } from '../../piezas.js';
import { vidrio, conFondo } from '../../arte3d.js';
import { LIVIANO } from '../../dispositivo.js';

export const MESON_TUBO = -3.75;
const acostar = (geo) => geo.rotateZ(-Math.PI / 2); // lo torneado hacia arriba queda mirando a la derecha
const VIDRIO = [[0, -8.12], [0.24, -8.12], [0.31, -8.05], [0.33, -7.92], [0.44, -7.84], [0.95, -7.76], [1.33, -7.58], [1.57, -7.28], [1.68, -6.88], [1.7, -6.4], [1.7, 5.9],
  [1.71, 6.3], [1.76, 6.65], [1.82, 7.0], [1.83, 7.3], [1.77, 7.55], [1.6, 7.75], [1.25, 7.88], [0.7, 7.95], [0, 7.97]];

/** guardar: recibe todo lo que hay que soltar al salir. Devuelve las dos placas */
export function tuboRayos(g, guardar) {
  const tl = { raiz: g, guardar }, seg = LIVIANO ? 28 : 48;
  const malla = (geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(guardar(geo), mat); o.position.set(x, y, z); g.add(sinToque(o)); return o; };
  const mate = (color, extra = {}) => guardar(new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.35, ...extra }));

  mesa(tl, { ancho: 15.6, fondo: 4, alto: 0.32, x: -0.1, y: MESON_TUBO, apoyos: [[-5.65, 0, 0.75, 1.35], [5.35, 0, 0.75, 1.35]] });
  // soportes: pie, columna y media abrazadera por debajo del vidrio
  malla(juntar([-5.65, 5.35].flatMap((x) => [[cajita(1.0, 0.18, 2.3, 0.06), [x, MESON_TUBO + 0.09, 0]], [cajita(0.36, 1.95, 0.95, 0.07), [x, MESON_TUBO + 1.07, 0]], [new THREE.TorusGeometry(1.8, 0.1, 8, LIVIANO ? 18 : 30, Math.PI), [x, 0, 0], [0, Math.PI / 2, Math.PI]]])), matMadera(tl, '#8F6A48'));

  // cátodo: disco apenas cóncavo, con las perforaciones de Goldstein, y su terminal por fuera del vidrio
  const hoyos = [[0, 0], ...[0.42, 0.78].flatMap((r, k) => Array.from({ length: 6 + k * 4 }, (_, i) => { const a = (i / (6 + k * 4)) * Math.PI * 2 + k * 0.3; return [r * Math.cos(a), r * Math.sin(a)]; }))];
  malla(juntar([[acostar(torno([[0, -0.14], [1.0, -0.14], [1.09, -0.07], [1.1, 0.06], [1.04, 0.13], [0.6, 0.08], [0, 0.05]], seg)), [-7.2, 0, 0]], [new THREE.CylinderGeometry(0.08, 0.08, 1.15, 12).rotateZ(Math.PI / 2), [-7.85, 0, 0]]]), mate('#5A6579', { metalness: 0.55 }));
  malla(juntar(hoyos.map(([y, z]) => [new THREE.CylinderGeometry(0.075, 0.075, 0.02, 10).rotateZ(Math.PI / 2), [-7.2 + 0.055 + 0.075 * Math.hypot(y, z), y, z]])), mate('#1B2230', { metalness: 0, roughness: 1 }));
  // ánodo: anillo de cobre colgado de su terminal
  const barra = (x, y0, y1, r = 0.06) => [new THREE.CylinderGeometry(r, r, Math.abs(y1 - y0), 10), [x, (y0 + y1) / 2, 0]];
  malla(juntar([[acostar(torno([[0.7, -0.1], [0.98, -0.12], [1.05, -0.05], [1.05, 0.05], [0.98, 0.12], [0.7, 0.1], [0.66, 0.04], [0.66, -0.04], [0.7, -0.1]], seg)), [-4.8, 0, 0]], barra(-4.8, 1.0, 1.98)]), mate('#C8803C', { metalness: 0.6, roughness: 0.35 }));
  // las dos placas, cada una con su terminal
  const placa = (color, s) => malla(juntar([[cajita(4, 0.12, 2, 0.05)], barra(0, 0, s * 0.8)]), mate(color, { metalness: 0.15 }), 0, s * 1.2, 0);
  const placas = { mas: placa('#E5484D', 1), menos: placa('#2B6FE0', -1) };
  // sellos y bornes: donde cada terminal atraviesa el vidrio
  const borne = (x, y, s) => [[new THREE.CylinderGeometry(0.2, 0.26, 0.12, 16), [x, y + s * 0.02, 0], [s < 0 ? Math.PI : 0, 0, 0]], [new THREE.CylinderGeometry(0.11, 0.13, 0.24, 14), [x, y + s * 0.18, 0], [s < 0 ? Math.PI : 0, 0, 0]]];
  malla(juntar([...borne(-4.8, 1.7, 1), ...borne(0, 1.7, 1), ...borne(0, -1.7, -1), [new THREE.CylinderGeometry(0.15, 0.18, 0.34, 14).rotateZ(Math.PI / 2), [-8.28, 0, 0]]]), matMetal(tl, 'metal', '#B9A06A'));

  const v = conFondo(new THREE.Mesh(guardar(acostar(torno(VIDRIO, seg))), guardar(Object.assign(vidrio({ opacidad: 0.17 }), { roughness: 0.35, envMapIntensity: 0.7 })))); v.renderOrder = 3; // brillo suave: una franja blanca taparía el haz
  g.add(sinToque(v));
  return placas;
}
