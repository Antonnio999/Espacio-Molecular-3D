// Litio, vista 1: la maqueta del salar. Aquí va solo cómo se ve (terreno, piscinas, pozo, camión y cordillera); qué pasa cada mes
// lo decide litio.js. Nada de este archivo muestra cuánto litio hay: el color de la salmuera sale siempre de colorConc().
import * as THREE from 'three';
import { LIVIANO } from '../../dispositivo.js';
import { azar } from '../../arte3d.js';
import { microtex } from '../../microtex.js';
import { TONO, terreno, cordillera, sol, rocas, camion, bloque, tubo, unir, ruido } from '../../paisaje.js';
import { decorado } from '../comun.js';
import { suave } from './util.js';

export const PX = (i) => -8.8 + i * 4.5, PW = 3.6, PD = 3.4, N = 5;
const CX = -0.5, CZ = -1.25;                          // centro de la maqueta
const BAJADA = 0.11;                                  // cada piscina queda un escalón más abajo que la anterior
export const nivelSuelo = (i) => 0.12 - i * BAJADA;   // borde de la piscina i
export const HONDO = 0.74;                            // del borde al fondo
// corte de una piscina: [distancia al borde (negativa hacia adentro), alto respecto del borde]
const CORTE = [[0.62, -0.2], [0.3, 0], [0, 0], [-0.13, -0.24], [-0.27, -0.27], [-0.5, -HONDO]];
const enCorte = (d) => {
  if (d >= CORTE[0][0]) return CORTE[0][1];
  for (let k = 1; k < CORTE.length; k++) if (d >= CORTE[k][0]) { const [a, ya] = CORTE[k], [b, yb] = CORTE[k - 1]; return ya + (yb - ya) * (d - a) / (b - a); }
  return -HONDO;
};
/** cuánto se mete el talud a cierta altura bajo el borde: el agua ocupa justo ese ancho */
export const talud = (y) => { for (let k = CORTE.length - 1; k > 2; k--) { const [a, ya] = CORTE[k], [b, yb] = CORTE[k - 1]; if (y <= yb) return a + (b - a) * Math.max(0, (y - ya) / (yb - ya)); } return 0; };

const f1 = ruido(12), CAMINO = 4.75;
const piscinaEn = (x) => Math.max(0, Math.min(N - 1, Math.round((x + 8.8) / 4.5)));
const alBorde = (x, z, i) => Math.max(Math.abs(x - PX(i)) - PW / 2, Math.abs(z) - PD / 2);
// el suelo baja en terrazas de una piscina a la otra
const terraza = (x) => { const u = (x + 8.8) / 4.5, i = Math.floor(u); return 0.12 - BAJADA * (Math.max(0, Math.min(N - 1, i)) + (u > 0 && u < N - 1 ? suave((u - i - 0.42) / 0.16) : 0)); };
function relieve(x, z) {
  const i = piscinaEn(x), d = alBorde(x, z, i);
  if (d < CORTE[0][0]) return nivelSuelo(i) + enCorte(d);
  const lejos = Math.min(1, Math.max(0, (d - 0.6) / 2)), orilla = Math.min(15 - Math.abs(x - CX), 7.75 - Math.abs(z - CZ));
  const loma = suave((3.4 - orilla) / 3.4) * (0.34 + 0.4 * f1(x * 0.35, z * 0.35)) * (z > CAMINO - 1 && x < 13 ? 0.15 : 1);
  return terraza(x) - 0.2 + lejos * (0.05 * f1(x * 0.5, z * 0.5) + Math.max(0, loma));
}
const RGB = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const [COSTRA, TIERRA, BERMA, TALUD, FONDO, HUELLA] = ['#EAE3D2', '#C2A878', '#B79F78', '#A9946F', '#C6B898', '#B49A70'].map(RGB);
const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function tono(x, z) {
  const i = piscinaEn(x), d = alBorde(x, z, i);
  if (d < -0.45) return FONDO;
  if (d < -0.02) return TALUD;
  if (d < 0.45) return BERMA;
  const huella = Math.min(...[-0.62, 0.62].map((k) => Math.abs(z - CAMINO - k))) < 0.2 && x > 3 ? 0.75 : 0;
  const centro = suave((Math.min(15 - Math.abs(x - CX), 7.75 - Math.abs(z - CZ)) - 0.8) / 3) * suave(0.62 + 0.75 * f1(x * 0.28 + 5, z * 0.28)) * suave((d - 0.4) / 0.9);
  return mezcla(mezcla(TIERRA, COSTRA, centro), HUELLA, huella);
}

export function maquetaSalar(app, K, g) {
  const poner = (o) => { g.add(o); return o; };
  const lx = [], lz = [], cortes = LIVIANO ? [0.3, 0, -0.27, -0.5] : [0.62, 0.3, 0, -0.13, -0.27, -0.5];
  for (const d of cortes) { for (let i = 0; i < N; i++) for (const s of [-1, 1]) lx.push(PX(i) + s * (PW / 2 + d) - CX); for (const s of [-1, 1]) lz.push(s * (PD / 2 + d) - CZ); }
  // la costra se agrieta en polígonos: los dibuja una textura, solo fuera de las piscinas
  const suelo = poner(K.malla(terreno({
    ancho: 30, fondo: 15.5, radio: 1.2, bisel: 0.2, celda: LIVIANO ? 1.9 : 0.7, xs: lx, zs: lz, escalaTrama: 5.2,
    relieve: (x, z) => relieve(x + CX, z + CZ), tono: (x, z) => tono(x + CX, z + CZ), trama: (x, z) => alBorde(x + CX, z + CZ, piscinaEn(x + CX)) > (LIVIANO ? 0.3 : 0.62),
    capas: [[-0.42, '#E2D9C6'], [-0.95, '#C9B48E'], [-1.5, TONO.roca]],
  }), { en: [CX, 0, CZ], material: K.trama(microtex.salar()) }));
  suelo.raycast = () => {};

  /* piscinas: el agua es un plano que se angosta con el talud a medida que baja */
  const piscinas = Array.from({ length: N }, (_, i) => {
    const agua = K.agua({ tono: '#3F9BE0', opacidad: 0.9, ola: 0.014, forma: { ancho: PW, fondo: PD, orilla: 0.22 }, padre: g });
    agua.visible = false;
    return { x: PX(i), agua };
  });
  // costra de cada piscina y sus cubitos de halita (NaCl cristaliza en cubos): dos mallas para las cinco
  const matSal = K.guardar(new THREE.MeshStandardMaterial({ color: '#FBFAF6', roughness: 0.55, emissive: '#FFFFFF', emissiveIntensity: 0.06 }));
  const capa = new THREE.InstancedMesh(K.guardar(bloque(1, 1, 1, 0.02)), matSal, N), CUBOS = 16;
  const cubos = new THREE.InstancedMesh(K.guardar(bloque(1, 1, 1, 0.09)), matSal, N * CUBOS), r = azar(77);
  const lugar = Array.from({ length: N * CUBOS }, () => ({ x: (r() - 0.5) * 2.3, z: (r() - 0.5) * 2.1, t: 0.16 + r() * 0.17, giro: r() * 3, inclina: (r() - 0.5) * 0.5 }));
  for (const m of [capa, cubos]) { m.frustumCulled = false; m.raycast = () => {}; g.add(m); }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  let antes = '';
  // cuanto: costra de cada piscina, de 0 a 1; grosor: alto que alcanza
  function ponerSal(cuanto, grosor) {
    const clave = cuanto.map((c) => c.toFixed(3)).join(); if (clave === antes) return; antes = clave;
    cuanto.forEach((c, i) => {
      const y0 = nivelSuelo(i) - HONDO, alto = c * grosor(i), hay = c > 0.001 ? 1 : 0;
      _m.compose(_p.set(PX(i), y0 + alto / 2, 0), _q.identity(), _s.set((PW - 0.72) * hay, Math.max(1e-4, alto) * hay, (PD - 0.72) * hay)); capa.setMatrixAt(i, _m);
      for (let j = 0; j < CUBOS; j++) {
        const l = lugar[i * CUBOS + j], k = c > j / CUBOS ? Math.min(1, (c - j / CUBOS) * CUBOS) : 0;
        _m.compose(_p.set(PX(i) + l.x, y0 + alto + l.t * 0.3 * k, l.z), _q.setFromEuler(_e.set(l.inclina, l.giro, l.inclina * 0.6)), _s.setScalar(l.t * k)); cubos.setMatrixAt(i * CUBOS + j, _m);
      }
    });
    capa.instanceMatrix.needsUpdate = cubos.instanceMatrix.needsUpdate = true;
  }

  /* lo que está quieto: canaletas, cañería con soportes, base y torre del pozo, y rocas en los bordes. Una sola malla */
  const P = [], ACERO = TONO.metalOscuro, CLARO = '#B4AEA2', b = (w, h, d, x, y, z, c = CLARO, chaflan = 0.03) => P.push({ geo: bloque(w, h, d, chaflan), tono: c, en: [x, y, z] });
  for (let i = 0; i < N - 1; i++) { // canaleta inclinada entre dos piscinas, con su compuerta
    const x = PX(i) + 2.25, y = nivelSuelo(i) - BAJADA / 2, largo = 1.5;
    b(largo, 0.07, 0.56, x, y + 0.03, 0); b(largo, 0.2, 0.09, x, y + 0.1, 0.28); b(largo, 0.2, 0.09, x, y + 0.1, -0.28);
    b(0.07, 0.62, 0.07, x - 0.5, y + 0.36, 0.33, ACERO, 0); b(0.07, 0.62, 0.07, x - 0.5, y + 0.36, -0.33, ACERO, 0); b(0.09, 0.08, 0.76, x - 0.5, y + 0.68, 0, ACERO, 0); b(0.05, 0.24, 0.5, x - 0.5, y + 0.52, 0, TONO.metal, 0);
  }
  const X0 = -13.2, S = relieve(X0, 0);
  b(1.7, 0.2, 1.3, X0, S + 0.08, 0); b(0.62, 0.5, 0.6, X0 + 0.62, S + 0.42, 0, TONO.camion, 0.06);
  for (const [dx, dz] of [[-0.35, 0.36], [0.35, 0.36], [-0.35, -0.36], [0.35, -0.36]]) P.push({ geo: tubo([[X0 + dx, S + 0.15, dz, 0.07], [X0 + dx * 0.6, S + 1.1, dz * 0.6, 0.06], [X0 + dx * 0.15, S + 2.1, dz * 0.2, 0.055]], 6, 3), tono: ACERO });
  b(0.46, 0.05, 0.5, X0, S + 1.05, 0, ACERO, 0); b(0.34, 0.16, 0.42, X0, S + 2.12, 0, ACERO, 0.03);
  P.push({ geo: new THREE.CylinderGeometry(0.13, 0.17, 0.5, 12), tono: TONO.metal, en: [X0 - 1.12, S + 0.25, 0] });
  const pieY = nivelSuelo(0) + 0.2, fin = PX(0) - PW / 2 + 0.1;
  P.push({ geo: tubo([[X0 - 1.12, S + 0.36, 0, 0.1], [X0 - 0.9, S + 0.42, 0.62, 0.1], [X0 - 0.1, pieY + 0.12, 0.86, 0.1], [X0 + 1.1, pieY + 0.12, 0.6, 0.1], [fin - 0.35, pieY + 0.1, 0, 0.1], [fin, pieY - 0.06, 0, 0.1]], 9, LIVIANO ? 14 : 26), tono: TONO.metal });
  for (const [x, z] of [[X0 + 0.1, 0.84], [X0 + 1.3, 0.54]]) { b(0.1, 0.42, 0.1, x, pieY - 0.14, z, ACERO, 0); b(0.3, 0.06, 0.3, x, pieY - 0.32, z, CLARO, 0); }
  K.malla(unir(P), { padre: g, brillo: true }).raycast = () => {};

  /* balancín con su contrapeso: gira en la punta de la torre */
  const balancin = K.malla(unir([
    { geo: bloque(2.7, 0.2, 0.2, 0.04), tono: TONO.naranjo, en: [-0.1, 0, 0] }, { geo: bloque(0.26, 0.68, 0.24, 0.07), tono: TONO.naranjo, en: [-1.42, -0.12, 0] },
    { geo: bloque(0.5, 0.52, 0.36, 0.07), tono: ACERO, en: [1.12, -0.1, 0] }, { geo: new THREE.CylinderGeometry(0.12, 0.12, 0.44, 12), tono: TONO.metal, giro: [Math.PI / 2, 0, 0] },
  ]), { en: [X0 + 0.02, S + 2.24, 0], brillo: true, padre: g });

  /* camión aljibe */
  const cam = new THREE.Group(); cam.position.set(0, relieve(8, CAMINO) + 0.01, CAMINO); g.add(cam);
  K.malla(camion(), { brillo: true, escala: 1.24, padre: cam });
  K.sombras([[0, 0.02, 0, 1.95, 0.75]], cam);

  /* al fondo: cordillera continua con dos volcanes nevados, rocas y el Sol. Decorado: no aleja la cámara ni recibe toques */
  const fondo = new THREE.Group(); g.add(fondo);
  K.malla(cordillera({ ancho: 28.4, fondo: 4.4, nieve: 2.5, tono: '#B08F78', sombra: '#8A6E5C', semilla: 19, picos: [[-12.4, 2, 6], [-9.2, 2.8, 7], [-5.8, 3.9, 8], [-2.4, 1.9, 6], [0.4, 1.5, 6], [3, 2, 6], [6.6, 4.5, 9.4], [10, 2.7, 7], [12.6, 1.8, 5]] }), { en: [CX, -0.12, -6.7], padre: fondo });
  K.malla(rocas({ lista: [[-14.3, 3.9, 0.42, '#A38F7E'], [-13.6, 4.4, 0.26, '#B5A08D'], [13.2, -3.4, 0.4, '#A38F7E'], [13.4, -2.5, 0.22, '#B5A08D'], [-14.4, -3.6, 0.36, '#A38F7E'], [-6.2, 5.6, 0.2, '#B5A08D'], [12.9, 2.6, 0.26, '#A38F7E']] }), { padre: fondo });
  const elSol = K.malla(sol({ r: 0.72 }), { en: [11.2, 5.1, -7.6], padre: fondo });
  decorado(fondo);
  K.sombras([[X0, S + 0.03, 0, 1.4, 0.95]], g);

  return { piscinas, ponerSal, balancin, camion: cam, elSol, liberar() { capa.dispose(); cubos.dispose(); } };
}
