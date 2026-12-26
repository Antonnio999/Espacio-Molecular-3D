// Litio, vista 1: la maqueta del salar. Aquí va solo cómo se ve (costra de sal, piscinas, pozo, camino, instalaciones, camión y volcanes);
// las figuras del norte están en src/altiplano.js. Qué pasa cada mes
// lo decide litio.js. Nada de este archivo muestra cuánto litio hay: el color de la salmuera sale siempre de colorConc().
import * as THREE from 'three';
import { LIVIANO } from '../../dispositivo.js';
import { azar } from '../../arte3d.js';
import { microtex } from '../../microtex.js';
import { TONO, terreno, sol, rocas, camion, bloque, tubo, unir, ruido } from '../../paisaje.js';
import { volcan, cerros, acopio, caseta, bomba, paneles, manga, senal, pasarela } from '../../altiplano.js';
import { persona } from '../../personas.js';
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

const f1 = ruido(12), CAMINO = 4.75, ANCHO_CAMINO = 0.88; // el camino de ripio pasa por delante de las piscinas
const piscinaEn = (x) => Math.max(0, Math.min(N - 1, Math.round((x + 8.8) / 4.5)));
const alBorde = (x, z, i) => Math.max(Math.abs(x - PX(i)) - PW / 2, Math.abs(z) - PD / 2);
// el suelo baja en terrazas de una piscina a la otra
const terraza = (x) => { const u = (x + 8.8) / 4.5, i = Math.floor(u); return 0.12 - BAJADA * (Math.max(0, Math.min(N - 1, i)) + (u > 0 && u < N - 1 ? suave((u - i - 0.42) / 0.16) : 0)); };
function relieve(x, z) {
  const i = piscinaEn(x), d = alBorde(x, z, i);
  if (d < CORTE[0][0]) return nivelSuelo(i) + enCorte(d);
  const lejos = Math.min(1, Math.max(0, (d - 0.6) / 2)), orilla = Math.min(15 - Math.abs(x - CX), 7.75 - Math.abs(z - CZ));
  const loma = suave((3.4 - orilla) / 3.4) * (0.34 + 0.4 * f1(x * 0.35, z * 0.35)) * (z > CAMINO - 1 && x < 13 ? 0.15 : 1);
  return terraza(x) - 0.2 + (enCamino(z) ? 0.01 : lejos * (0.05 * f1(x * 0.5, z * 0.5) + Math.max(0, loma)));
}
const RGB = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
// costra blanca y luminosa; diques de tierra compactada; paredes forradas con lámina oscura; camino de ripio
const [COSTRA, CANTO, DIQUE, LAMINA, FONDO, RIPIO, HUELLA] = ['#FBF8F0', '#E4D6B8', '#9C876A', '#475766', '#D8CFBD', '#AE9C84', '#94826B'].map(RGB);
const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const enCamino = (z) => Math.abs(z - CAMINO) < ANCHO_CAMINO;
function tono(x, z) {
  const i = piscinaEn(x), d = alBorde(x, z, i);
  if (d < -0.49) return FONDO;
  if (d < -0.02) return LAMINA;
  if (d < 0.32) return DIQUE;
  if (enCamino(z)) return Math.min(...[-0.36, 0.36].map((k) => Math.abs(z - CAMINO - k))) < 0.12 ? HUELLA : RIPIO;
  const orilla = Math.min(15 - Math.abs(x - CX), 7.75 - Math.abs(z - CZ));
  return mezcla(CANTO, COSTRA, suave((orilla - 0.1) / 0.7) * (0.82 + 0.18 * f1(x * 0.4 + 5, z * 0.4)));
}

export function maquetaSalar(app, K, g) {
  const poner = (o) => { g.add(o); return o; };
  const lx = [], lz = [], cortes = LIVIANO ? [0.42, 0.3, 0, -0.42, -0.5] : [0.62, 0.42, 0.3, 0, -0.13, -0.27, -0.42, -0.5];
  for (const d of cortes) { for (let i = 0; i < N; i++) for (const s of [-1, 1]) lx.push(PX(i) + s * (PW / 2 + d) - CX); for (const s of [-1, 1]) lz.push(s * (PD / 2 + d) - CZ); }
  for (const k of LIVIANO ? [0.82, 0.94] : [0.24, 0.48, 0.82, 0.94]) lz.push(CAMINO - k - CZ, CAMINO + k - CZ); // el camino: orillas y huellas nítidas. Una franja más angosta que esto se vería, de lejos, con un color que no es
  const salina = (x, z) => alBorde(x, z, piscinaEn(x)) > (LIVIANO ? 0.42 : 0.62) && Math.abs(z - CAMINO) > 0.84;
  // las grietas finas de la costra las dibuja una textura; la misma textura les da relieve ante la luz
  const suelo = poner(K.malla(terreno({
    ancho: 30, fondo: 15.5, radio: 1.2, bisel: 0.2, celda: LIVIANO ? 1.9 : 0.7, xs: lx, zs: lz, escalaTrama: 3,
    relieve: (x, z) => relieve(x + CX, z + CZ), tono: (x, z) => tono(x + CX, z + CZ), trama: (x, z) => salina(x + CX, z + CZ),
    capas: [[-0.42, '#EFE6D3'], [-0.72, '#CDB188'], [-1.08, '#B08F6E'], [-1.5, '#86705F']],
  }), { en: [CX, 0, CZ], material: K.trama(microtex.salar(), 2.2) }));
  suelo.raycast = () => {};

  /* piscinas: el agua es un plano que se angosta con el talud a medida que baja */
  const piscinas = Array.from({ length: N }, (_, i) => {
    const agua = K.agua({ tono: '#2FC3D8', opacidad: 0.94, ola: 0.014, forma: { ancho: PW, fondo: PD, orilla: 0.22 }, padre: g });
    agua.material.envMapIntensity = 0.6; agua.visible = false; // menos reflejo del cielo: el color de la salmuera se ve entero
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
  const P = [], ACERO = TONO.metalOscuro, CLARO = '#C3BDB1', b = (w, h, d, x, y, z, c = CLARO, chaflan = 0.03) => P.push({ geo: bloque(w, h, d, chaflan), tono: c, en: [x, y, z] });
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
  // cañería de carga: sale de la última piscina, pasa por la bomba y llega a la garza, al borde del camino. Al lado, la caseta y sus paneles
  const FIN = PX(N - 1) + PW / 2, SD = relieve(12.6, 0.4), pon = (geo, x, y, z, giro = 0, escala = 1) => P.push({ geo, en: [x, y, z], giro: [0, giro, 0], escala }), cano = (puntos, r = 0.075) => P.push({ geo: tubo(puntos.map((q) => [...q, r]), 8, LIVIANO ? 12 : 24), tono: TONO.metal });
  pon(caseta(), 12.75, relieve(12.75, -1.5) - 0.03, -1.55, -0.12); pon(paneles(), 12.95, relieve(12.95, 2.2) - 0.02, 2.3, -0.1, 0.8); pon(bomba(), 12.5, SD, 0.35);
  cano([[FIN - 0.12, nivelSuelo(N - 1) - 0.1, 0.35], [FIN + 0.1, nivelSuelo(N - 1) + 0.14, 0.35], [FIN + 0.6, SD + 0.3, 0.35], [12.1, SD + 0.27, 0.35]]);
  cano([[12.34, SD + 0.4, 0.35], [12.34, SD + 0.5, 0.6], [12.1, SD + 0.14, 0.95], [11.45, SD + 0.12, 1.2], [11.35, SD + 0.12, 1.6], [11.35, SD + 0.12, 3.35], [11.35, SD + 0.4, 3.53], [11.35, SD + 2.35, 3.53], [11.2, SD + 2.5, 3.54], [10.2, SD + 2.5, 3.6], [10.05, SD + 2.25, 3.6]]);
  b(0.34, 0.1, 0.34, 11.35, SD + 0.03, 3.53); b(0.18, 0.16, 0.18, 11.35, SD + 1.05, 3.53, TONO.naranjo, 0.03);
  // toma de muestras en la tercera piscina, señal a la entrada y mástil de la manga de viento
  pon(pasarela(), PX(2) - 1.2, nivelSuelo(2) - 0.02, PD / 2 + 0.12); const SM = relieve(-13.5, 2.9);
  pon(senal(), -11.5, relieve(-11.5, 3.2) - 0.02, 3.25, 0.12); P.push({ geo: tubo([[-13.5, SM - 0.05, 2.9, 0.045], [-13.5, SM + 2.5, 2.9, 0.03]], 7, 0), tono: LIVIANO ? ACERO : '#E8EAED' });
  for (let i = 0; i < 9; i++) for (const l of [-1, 1]) { const x = -13.6 + i * 3.2, z = CAMINO + l * 0.98, y = relieve(x, z); if (l < 0 && x > 5 && x < 12) continue; b(0.07, 0.4, 0.07, x, y + 0.17, z, '#F4F6F8', 0); b(0.075, 0.09, 0.075, x, y + 0.3, z, '#C08A66', 0); } // hitos del camino
  K.malla(unir(P), { padre: g, brillo: true }).raycast = () => {};
  const tela = K.malla(manga(), { en: [-13.5, SM + 2.42, 2.9], padre: g }); tela.raycast = () => {};

  /* costra: cubos de halita en los diques, acopios de sal cosechada, ripio suelto y quien toma la muestra */
  const Q = [], al = azar(31);
  for (const [x, z, q, h] of [[-3.1, -3.55, 0.95, 0.72], [-1.55, -3.75, 0.7, 0.5], [5.6, -3.6, 0.85, 0.62]]) Q.push({ geo: acopio({ r: q, alto: h, semilla: 3 + x }), en: [x, relieve(x, z), z] });
  for (let k = 0; k < (LIVIANO ? 26 : 70); k++) { // cristales: cubos chicos en racimos, por fuera de los diques
    const i = k % N, lado = al() < 0.5 ? -1 : 1, x = PX(i) + (al() - 0.5) * 3.4, z = lado * (PD / 2 + 0.42 + al() * 0.3), t = 0.07 + al() * 0.12; Q.push({ geo: new THREE.BoxGeometry(t, t, t), tono: k % 3 ? '#FFFFFF' : '#EDE6D8', en: [x, relieve(x, z) + t * 0.3, z], giro: [al() * 0.6, al() * 3, al() * 0.6] });
  }
  for (let k = 0; k < (LIVIANO ? 24 : 64); k++) { const x = -14 + al() * 27.4, z = CAMINO + (al() < 0.5 ? -1 : 1) * (0.72 + al() * 0.24), t = 0.04 + al() * 0.06; Q.push({ geo: new THREE.OctahedronGeometry(t), tono: k % 2 ? '#8F7E69' : '#B9A78E', en: [x, relieve(x, z) + t * 0.4, z], giro: [al() * 3, al() * 3, 0], escala: [1.3, 0.8, 1] }); }
  const op = persona({ quien: 'mujer', prenda: 'chaqueta', falda: false, alto: 1.45, ropa: '#BF935A', abajo: '#4F6076', zapato: '#4A4440' }, false), casco = new THREE.SphereGeometry(0.105, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), OX = PX(2) - 2.05, OZ = PD / 2 + 0.2, OY = relieve(OX, OZ), GO = 2.5;
  const yGiro = new THREE.Matrix4().makeRotationY(GO), sobre = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(yGiro).add(new THREE.Vector3(OX, OY, OZ)).toArray();
  Q.push({ geo: op.cuerpo, en: sobre(0, 0, 0), giro: [0, GO, 0] }, { geo: casco, tono: '#F4F6F8', en: sobre(0, 1.375, -0.01), giro: [0, GO, 0], escala: [1.03, 1, 1.14] });
  for (const [geo, l, x, z] of [[op.brazoI, -1, -0.9, -0.08], [op.brazoD, 1, -0.55, 0.1]]) { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, GO, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z)))); Q.push({ geo, en: sobre(l * op.hombro[0], op.hombro[1], 0), giro: [e.x, e.y, e.z] }); }
  K.malla(unir(Q), { padre: g }).raycast = () => {};

  /* balancín con su contrapeso: gira en la punta de la torre */
  const balancin = K.malla(unir([
    { geo: bloque(2.7, 0.2, 0.2, 0.04), tono: TONO.naranjo, en: [-0.1, 0, 0] }, { geo: bloque(0.26, 0.68, 0.24, 0.07), tono: TONO.naranjo, en: [-1.42, -0.12, 0] },
    { geo: bloque(0.5, 0.52, 0.36, 0.07), tono: ACERO, en: [1.12, -0.1, 0] }, { geo: new THREE.CylinderGeometry(0.12, 0.12, 0.44, 12), tono: TONO.metal, giro: [Math.PI / 2, 0, 0] },
  ]), { en: [X0 + 0.02, S + 2.24, 0], brillo: true, padre: g });

  /* camión aljibe */
  const cam = new THREE.Group(); cam.position.set(0, relieve(8, CAMINO) + 0.01, CAMINO); g.add(cam);
  K.malla(camion(), { brillo: true, escala: 1.24, padre: cam });
  K.sombras([[0, 0.02, 0, 1.95, 0.75]], cam);

  /* al fondo: los volcanes del altiplano (al centro-derecha el Licancabur, de cono perfecto, y a su lado el Juriques, más bajo y de boca
     ancha), cerros de capas al pie, rocas y el Sol. Decorado: no aleja la cámara ni recibe toques */
  const fondo = new THREE.Group(); g.add(fondo);
  const V = (x, z, o) => ({ geo: volcan({ ancho: 0.62, ...o }), en: [x, -0.1, z] });
  K.malla(unir([
    V(6.1, -6.9, { r: 4.9, alto: 4.7, ancho: 0.41, crater: 0.085, cono: 1.28, barrancos: 17, nieve: 0.74, semilla: 4 }), V(10.6, -7.3, { r: 3.3, alto: 2.7, ancho: 0.5, crater: 0.3, cono: 1.15, barrancos: 11, nieve: 0.93, semilla: 9 }),
    V(-7.4, -7, { r: 4.3, alto: 3.4, ancho: 0.46, crater: 0.15, cono: 1.4, barrancos: 13, nieve: 0.78, semilla: 17 }), V(-11.4, -7.3, { r: 3, alto: 2.1, ancho: 0.55, crater: 0.22, cono: 1.2, barrancos: 9, nieve: 2, semilla: 23 }), V(-1.4, -7.4, { r: 4.2, alto: 1.75, ancho: 0.38, crater: 0.2, cono: 1.25, barrancos: 12, nieve: 2, semilla: 31 }),
    { geo: cerros({ ancho: 28.6, fondo: 2.9, alto: 1.05, perfil: (u) => 0.7 + 0.3 * Math.sin(u * 17 + 1) }), en: [CX, -0.1, -6.1] },
  ]), { padre: fondo });
  K.malla(rocas({ lista: [[-14.3, 1.6, 0.36, '#A38F7E'], [-13.9, 2, 0.2, '#B5A08D'], [13.6, -3.6, 0.38, '#A38F7E'], [13.9, -2.9, 0.2, '#B5A08D'], [-14.2, -3.9, 0.4, '#A38F7E'], [-13.5, -4.3, 0.24, '#B5A08D']] }), { padre: fondo });
  const elSol = K.malla(sol({ r: 0.72 }), { en: [11.2, 5.1, -7.6], padre: fondo });
  decorado(fondo);
  K.sombras([[X0, S + 0.03, 0, 1.4, 0.95], [12.75, relieve(12.75, -1.5) + 0.03, -1.55, 1.25, 0.95], [12.95, relieve(12.95, 2.2) + 0.03, 2.3, 1.4, 0.6], [OX, OY + 0.02, OZ, 0.3, 0.24], [-11.5, relieve(-11.5, 3.2) + 0.03, 3.25, 0.7, 0.22], [-3.1, relieve(-3.1, -3.55) + 0.05, -3.55, 1.15, 0.9], [-1.55, relieve(-1.55, -3.75) + 0.05, -3.75, 0.85, 0.7], [5.6, relieve(5.6, -3.6) + 0.05, -3.6, 1.05, 0.8]], g);

  // brisa: la manga se mece apenas, con el reloj del ambiente
  const brisa = (t) => { tela.rotation.set(0, 0.35 + 0.16 * Math.sin(t * 0.7), -0.1 + 0.05 * Math.sin(t * 1.9)); };
  brisa(0);

  return { piscinas, ponerSal, balancin, camion: cam, elSol, brisa, liberar() { capa.dispose(); cubos.dispose(); } };
}
