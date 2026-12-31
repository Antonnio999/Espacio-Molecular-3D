// Litio, vistas 2 y 3: cómo se ven la planta química y la batería. Los iones, las capas y todo lo que se mueve lo lleva litio.js.
import * as THREE from 'three';
import { LIVIANO } from '../../dispositivo.js';
import { azar } from '../../arte3d.js';
import { TONO, terreno, bloque, tubo, racimo, unir } from '../../paisaje.js';

const GIRO = LIVIANO ? 28 : 44;                                    // lados de lo torneado grande
const torno = (perfil, n = GIRO) => new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), n);
const ACERO = '#A3ABB8', OSCURO = TONO.metalOscuro;

/* ---------- planta química ---------- */
export function aparatoPlanta(K, g) {
  const base = K.malla(terreno({ ancho: 15.2, fondo: 6.8, radio: 0.9, bisel: 0.12, celda: 2.6, xs: [-7.3, 7.3, -7, 7], zs: [-3.1, 3.1, -2.8, 2.8], relieve: () => -2.5, tono: '#B9B5AB', capas: [[-2.95, '#9A958A']] }), { material: K.suelo(), padre: g });
  base.raycast = () => {};
  const P = [], pon = (geo, tono, en, giro) => P.push({ geo, tono, en, giro }), vara = (a, b, r, tono = OSCURO, n = 8) => pon(tubo([[...a, r], [...b, r]], n, 1), tono);
  // reactor: pie, fondo y tapa con pernos. El vaso de vidrio va aparte
  pon(torno([[0, -2.44], [3.5, -2.44], [3.56, -2.38], [3.5, -2.3], [3.36, -2.24], [3.34, -2.09], [3.28, -2.05], [0, -2.05]]), ACERO);
  pon(torno([[3.16, 2.92], [3.5, 2.92], [3.56, 2.98], [3.56, 3.1], [3.5, 3.16], [3.12, 3.18], [2.86, 3.24], [2.2, 3.42], [1.2, 3.56], [0.72, 3.6], [0.68, 3.74], [0, 3.74]]), ACERO);
  const pernos = LIVIANO ? 12 : 20;
  for (let i = 0; i < pernos; i++) { const a = (i + 0.5) / pernos * Math.PI * 2; pon(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 6), OSCURO, [Math.cos(a) * 3.34, 3.22, Math.sin(a) * 3.34]); }
  // motor del agitador, con sus aletas
  pon(torno([[0, 3.72], [0.42, 3.72], [0.42, 3.86], [0.3, 3.9], [0.3, 4], [0.52, 4.04], [0.52, 4.72], [0.44, 4.84], [0, 4.86]], 24), TONO.camion);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; pon(bloque(0.09, 0.56, 0.05, 0), '#4C7192', [Math.cos(a) * 0.54, 4.38, Math.sin(a) * 0.54], [0, -a, 0]); }
  // estanques: patas, anillos, y una regla de nivel con rayas, sin números
  for (const s of [-1, 1]) {
    const x = s * 6;
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { vara([x + a * 0.78, -2.46, b * 0.78], [x + a * 0.66, 2.75, b * 0.66], 0.075); pon(bloque(0.34, 0.08, 0.34, 0.02), OSCURO, [x + a * 0.78, -2.44, b * 0.78]); }
    for (const y of [-0.6, 1.4]) for (const b of [-1, 1]) { const k = 0.78 - 0.12 * (y + 2.46) / 5.2; vara([x - k, y, b * k], [x + k, y, b * k], 0.045); vara([x + b * k, y, -k], [x + b * k, y, k], 0.045); }
    pon(torno([[0.98, 2.62], [1.05, 2.64], [1.05, 2.78], [0.98, 2.8]]), OSCURO, [x, 0, 0]); pon(torno([[0.98, 4.06], [1.05, 4.08], [1.05, 4.18], [0.98, 4.2]]), OSCURO, [x, 0, 0]);
    pon(torno([[0, 4.72], [0.3, 4.7], [0.32, 4.62], [0.24, 4.5]], 16), OSCURO, [x, 0, 0]); // boca de carga
    pon(bloque(0.34, 1.12, 0.05, 0.015), '#FFFFFF', [x, 3.43, 1.02]);
    for (let i = 0; i < 9; i++) pon(bloque(i % 4 ? 0.13 : 0.24, 0.028, 0.02, 0), '#26303E', [x - (i % 4 ? 0.05 : 0), 2.95 + i * 0.12, 1.052]);
    // cañería curva hacia la tapa, con su llave de paso
    pon(tubo([[x - s * 0.95, 3, 0, 0.13], [x - s * 1.5, 3, 0, 0.13], [x - s * 1.85, 3.3, 0, 0.13], [x - s * 2.15, 3.92, 0, 0.13], [x - s * 2.75, 4.12, 0, 0.13], [x - s * 3.3, 3.95, 0, 0.13], [x - s * 3.5, 3.4, 0, 0.13]], 10, LIVIANO ? 16 : 28), ACERO);
    pon(torno([[0.13, 3.28], [0.26, 3.3], [0.26, 3.42], [0.13, 3.46]], 16), OSCURO, [x - s * 3.5, 0.02, 0]);
    pon(bloque(0.34, 0.34, 0.34, 0.05), OSCURO, [x - s * 1.42, 3, 0]); vara([x - s * 1.42, 3.1, 0], [x - s * 1.42, 3.4, 0], 0.04);
    pon(new THREE.TorusGeometry(0.2, 0.045, 6, 18), TONO.naranjo, [x - s * 1.42, 3.42, 0], [Math.PI / 2, 0, 0]);
  }
  K.malla(unir(P), { material: K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35 })), padre: g });
  // cuerpo de los estanques: salmuera amarilla de un lado, carbonato de sodio del otro
  const cuerpo = [[0, 2.32], [0.3, 2.34], [0.86, 2.56], [1, 2.76], [1, 4.1], [0.86, 4.34], [0.4, 4.52], [0, 4.56]];
  K.malla(unir([[-6, '#E3C93F'], [6, '#F2F4F7']].map(([x, tono]) => ({ geo: torno(cuerpo), tono, en: [x, 0, 0] }))), { brillo: true, padre: g });
  // agitador: cuatro paletas inclinadas en un cubo. Gira en su eje
  const paleta = new THREE.Group(); paleta.position.y = -1.2; g.add(paleta);
  K.malla(unir([{ geo: torno([[0, -0.2], [0.2, -0.18], [0.22, 0.18], [0.12, 0.24], [0.08, 0.3], [0.08, 4.9], [0, 4.9]], 14), tono: '#8A93A3' },
    ...[0, 1, 2, 3].map((i) => ({ geo: bloque(1.05, 0.44, 0.07, 0.02).applyMatrix4(new THREE.Matrix4().makeRotationX(0.55).setPosition(0.7, 0, 0)), tono: '#8A93A3', giro: [0, i * Math.PI / 2, 0] }))]),
    { material: K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.55 })), padre: paleta });
  // saco abierto, con el polvo blanco asomado
  const saco = new THREE.Group(); saco.position.set(4.6, -1.6, 2.4); saco.visible = false; g.add(saco);
  const r = azar(31), arruga = Array.from({ length: 12 }, () => r()), tela = torno([[0, -0.88], [0.66, -0.88], [0.82, -0.8], [0.9, -0.5], [0.9, 0.1], [0.78, 0.5], [0.74, 0.7], [0.82, 0.78], [0.84, 0.66], [0.8, 0.56]], 24), T = tela.attributes.position;
  for (let i = 0; i < T.count; i++) { const a = Math.atan2(T.getZ(i), T.getX(i)), y = T.getY(i), k = 1 + 0.045 * Math.sin(a * 6 + y * 2) * Math.min(1, (y + 0.9) * 2) + 0.03 * arruga[Math.floor((a / Math.PI + 1) * 5.99)] * (y > -0.8 ? 1 : 0); T.setXYZ(i, T.getX(i) * k, y, T.getZ(i) * k * 0.82); }
  tela.computeVertexNormals();
  K.malla(unir([{ geo: tela, tono: '#C9B48E', giro: [0, Math.PI, 0] }, { geo: racimo([[0, 0.5, 0, 0.64, 0.62], [0.2, 0.62, 0.1, 0.36, 0.7], [-0.24, 0.58, -0.06, 0.34, 0.7]], { detalle: 2, abolladura: 0.05, semilla: 4 }), tono: '#FCFBF8' }]), { padre: saco });
  K.sombras([[0, -0.88, 0, 1.05, 0.86]], saco);
  K.sombras([[0, -2.49, 0, 3.9, 3], [-6, -2.49, 0, 1.25, 1.2], [6, -2.49, 0, 1.25, 1.2]], g);
  return { paleta, saco };
}

/* ---------- batería en corte y celular ---------- */
export const CARGADOR = { x: 1.55, y: -0.95 }; // dónde queda, desde el conector del celular: apoyado sobre la batería
// rectángulo de esquinas redondeadas, hueco si se pide, con canto biselado
function redondo(w, h, r, hondo, { hueco = null, bisel = 0.04, n = LIVIANO ? 4 : 8 } = {}) {
  const trazo = (s, a, b, q) => { s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.absarc(a - q, -b + q, q, -Math.PI / 2, 0); s.lineTo(a, b - q); s.absarc(a - q, b - q, q, 0, Math.PI / 2); s.lineTo(-a + q, b); s.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI); s.lineTo(-a, -b + q); s.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5); return s; };
  const s = trazo(new THREE.Shape(), w / 2 - bisel, h / 2 - bisel, Math.max(0.01, r - bisel));
  if (hueco) s.holes.push(trazo(new THREE.Path(), hueco[0] / 2 + bisel, hueco[1] / 2 + bisel, hueco[2] + bisel));
  const g = new THREE.ExtrudeGeometry(s, { depth: hondo - 2 * bisel, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: LIVIANO ? 1 : 2, curveSegments: n });
  g.translate(0, 0, -hondo / 2 + bisel);
  return g;
}

export function aparatoBateria(K, g, camino) {
  const metal = K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.4 }));
  // mesón corto donde descansa, para que no flote
  K.malla(terreno({ ancho: 12.4, fondo: 4.6, radio: 0.7, bisel: 0.12, celda: 2.6, xs: [-5.95, 5.95, -5.7, 5.7], zs: [-2.05, 2.05, -1.8, 1.8], relieve: () => -2.74, tono: '#B9B5AB', capas: [[-3.3, '#9A958A']] }), { material: K.suelo(), padre: g }).raycast = () => {};
  K.sombras([[0, -2.73, 0.1, 4.7, 1.5]], g);
  // la caja va abierta por delante: es un corte
  const P = [{ geo: redondo(10.5, 5.5, 0.5, 2.7, { hueco: [9.9, 4.9, 0.3], bisel: 0.07 }), tono: '#93A1B5' }, { geo: bloque(10, 5, 0.1, 0), tono: '#D3DCE8', en: [0, 0, -1.28] }];
  // bornes torneados, con su aislante, y la lengüeta que baja hasta las láminas
  for (const x of [-3.3, 3.3]) {
    P.push({ geo: torno([[0, 2.68], [0.62, 2.68], [0.64, 2.74], [0.6, 2.86], [0.46, 2.88], [0, 2.88]], 28), tono: '#3A4252', en: [x, 0, 0] });
    P.push({ geo: torno([[0.44, 2.86], [0.44, 2.94], [0.3, 2.98], [0.27, 3.04], [0.27, 3.24], [0.32, 3.28], [0.32, 3.38], [0.26, 3.44], [0, 3.44]], 28), tono: '#C6CCD6', en: [x, 0, 0] });
    P.push({ geo: bloque(0.5, 0.5, 0.9, 0.04), tono: '#C6CCD6', en: [x, 2.26, 0] });
  }
  K.malla(unir(P), { material: metal, padre: g });
  // láminas: grafito a la izquierda y óxido metálico a la derecha, con los átomos de oxígeno a la vista
  const laminas = (x, alto, tono, propio) => K.malla(unir(Array.from({ length: 6 }, (_, i) => ({ geo: bloque(2.2, alto, 2, 0.03), tono, en: [x, -2 + i * 0.8, 0] }))), { material: K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, ...propio })), padre: g });
  laminas(-3.3, 0.1, '#3E4146', { roughness: 0.6 });
  laminas(3.3, 0.12, '#5A6FA8', { roughness: 0.5, metalness: 0.2 });
  // cable: baja a cada borne con las esquinas redondeadas; lo que corre adentro usa el mismo camino
  const cable = (ps) => ({ geo: tubo(ps.map((p) => [p.x, p.y, p.z, 0.06]), 8, LIVIANO ? 16 : 26), tono: '#C8323C' });
  K.malla(unir([cable(camino.filter((p) => p.x < 0)), cable(camino.filter((p) => p.x > 0)),
    ...[-1, 1].map((s) => ({ geo: bloque(0.44, 0.17, 0.12, 0.03), tono: '#EDF0F4', en: [s * 0.94, 4.6, 0] }))]), { brillo: true, padre: g }); // enchufes del celular y del cargador
  // celular con marco, botones y cámara; la pantalla es una lámina con las esquinas redondeadas
  const cel = new THREE.Group(); cel.position.set(0, 5.6, 0); g.add(cel);
  K.malla(unir([{ geo: redondo(1.66, 3.06, 0.24, 0.24, { bisel: 0.05 }), tono: '#8893A5' }, { geo: redondo(1.56, 2.96, 0.2, 0.05, { bisel: 0.015 }), tono: '#17202E', en: [0, 0, 0.105] },
    { geo: bloque(0.05, 0.34, 0.09, 0.015), tono: '#667085', en: [0.84, 0.62, 0] }, { geo: bloque(0.05, 0.2, 0.09, 0.015), tono: '#667085', en: [-0.84, 0.8, 0] },
    { geo: bloque(0.34, 0.045, 0.012, 0), tono: '#4A5568', en: [0, 1.4, 0.133] },
    { geo: redondo(0.5, 0.86, 0.14, 0.07, { bisel: 0.02 }), tono: '#667085', en: [0.46, 0.92, -0.13] }, ...[0.72, 1.1].map((y) => ({ geo: new THREE.CylinderGeometry(0.13, 0.13, 0.05, 18), tono: '#17202E', en: [0.46, y, -0.17], giro: [Math.PI / 2, 0, 0] }))]), { brillo: true, padre: cel });
  const cristal = redondo(1.42, 2.66, 0.13, 0.01, { bisel: 0 }), p = cristal.attributes.position, uv = cristal.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.42 + 0.5, p.getY(i) / 2.66 + 0.5);
  // cargador de pared, al lado del celular, con su cable en el conector de abajo. El origen del grupo es ese conector: crece desde ahí al enchufarlo
  const cargador = new THREE.Group(), { x: cx, y: cy } = CARGADOR; cargador.position.set(0, 4.07, 0); cargador.visible = false; g.add(cargador);
  K.malla(unir([{ geo: bloque(1.3, 0.7, 0.74, 0.1), tono: '#F4F6F9', en: [cx, cy, 0] }, { geo: bloque(0.95, 0.38, 0.03, 0.01), tono: '#DDE3EC', en: [cx, cy, 0.375] },
    ...[-0.3, 0, 0.3].map((x) => ({ geo: new THREE.CylinderGeometry(0.05, 0.05, 0.4, 10), tono: '#8A93A3', en: [cx + x, cy, -0.55], giro: [Math.PI / 2, 0, 0] })),
    { geo: bloque(0.34, 0.22, 0.14, 0.03), tono: '#EDF0F4', en: [0, -0.1, 0] },
    { geo: tubo([[0, -0.18, 0, 0.055], [0, -0.42, 0, 0.055], [0.12, cy + 0.16, 0, 0.055], [0.4, cy, 0, 0.055], [cx - 0.62, cy, 0, 0.055]], 8, LIVIANO ? 14 : 24), tono: '#4A5568' }]), { brillo: true, padre: cargador });
  cel.name = 'celular'; cargador.name = 'cargador';
  return { cel, cristal, cargador };
}

/** El recorrido del cable, con las esquinas redondeadas: del borne izquierdo al derecho */
export function caminoCable(x, y0, y1, corte, r = 0.3) {
  const V = (a, b) => new THREE.Vector3(a, b, 0), lado = [V(-x, y0), V(-x, y1 - r - 0.4)];
  for (let i = 0; i <= 4; i++) { const a = Math.PI - i / 4 * Math.PI / 2; lado.push(V(-x + r + Math.cos(a) * r, y1 - r + Math.sin(a) * r)); }
  lado.push(V(-x + r + 0.5, y1), V(-corte, y1));
  return [...lado, ...lado.map((p) => V(-p.x, p.y)).reverse()];
}
