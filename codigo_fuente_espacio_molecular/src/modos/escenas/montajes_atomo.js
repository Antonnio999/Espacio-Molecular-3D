// Los montajes de Rutherford, Bohr y la doble rendija, y la peana del orbital: cada aparato apoyado en su mesón, como los de
// Thomson, Millikan y Chadwick. Aquí va solo lo que no cambia; las partículas, la luz y los puntos los mueve modelos.js.
// g: grupo de la vista · guardar: recibe todo lo que hay que soltar al cambiar de vista o al salir.
import * as THREE from 'three';
import { torno, juntar, cajita, geoPoste, mesa, sombras, matMetal, matMadera, sinToque } from '../../piezas.js';
import { vidrio, conFondo } from '../../arte3d.js';
import { LIVIANO } from '../../dispositivo.js';

const LATON = '#B9A06A', SEG = LIVIANO ? 28 : 48;
const acostar = (geo) => geo.rotateZ(-Math.PI / 2); // lo torneado hacia arriba queda mirando a la derecha
function banco(g, guardar) {
  const tl = { raiz: g, guardar };
  return {
    tl,
    // mesón: los apoyos van con su x de la escena
    meson: (ancho, fondo, x, y, apoyos) => mesa(tl, { ancho, fondo, alto: 0.34, x, y, apoyos: apoyos.map(([ax, ...r]) => [ax - x, ...r]) }),
    fijo: (piezas, mat, orden = 0) => { const o = sinToque(new THREE.Mesh(guardar(juntar(piezas)), mat)); o.renderOrder = orden; g.add(o); return o; }, // lo que no se mueve ni se toca, en una malla
    mate: (color, extra = {}) => guardar(new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2, ...extra })),
    poste: (x, y0, y1, z = 0, r = 0.11, pie = 0.55) => [geoPoste(y1 - y0, { r, pie }), [x, y0, z]],
  };
}
// marco de cuatro barras alrededor de un rectángulo de w × a, de frente
const marco = (x, y, z, w, a, b, d) => [...[-1, 1].map((s) => [cajita(w + 2 * b, b, d, b * 0.3), [x, y + s * (a + b) / 2, z]]), ...[-1, 1].map((s) => [cajita(b, a + b * 0.5, d, b * 0.3), [x + s * (w + b) / 2, y, z]])];
// plancha con ranuras horizontales, cruzada al haz: [alto al centro, cuánto mide] de cada trozo. Queda abierta por delante, para ver pasar
function plancha({ fijo, mate, poste, tl }, x, trozos, mesaY, tono) {
  const arriba = Math.max(...trozos.map(([y, a]) => y + a / 2)), abajo = Math.min(...trozos.map(([y, a]) => y - a / 2));
  fijo(trozos.map(([y, a]) => [cajita(0.2, a, 1.7, 0.03), [x, y, 0]]), mate(tono, { metalness: 0.3 }));
  fijo([[cajita(0.36, 0.2, 2.0, 0.05), [x, arriba + 0.08, -0.06]], [cajita(0.36, 0.2, 2.0, 0.05), [x, abajo - 0.08, -0.06]], [cajita(0.36, arriba - abajo + 0.3, 0.2, 0.05), [x, (arriba + abajo) / 2, -0.96]], poste(x, mesaY, abajo - 0.15)], matMetal(tl));
  return arriba + 0.2;
}
// pantalla oscura en su marco, con dos patas y su pie
function pantalla({ fijo, mate, tl }, x, y, w, a, mesaY) {
  const abajo = y - a / 2 - 0.2, pie = mesaY + 0.1;
  fijo([[cajita(w, a, 0.2, 0.03), [x, y, -0.15]]], mate('#1B2233', { roughness: 0.7, metalness: 0 }));
  fijo([...marco(x, y, -0.13, w, a, 0.2, 0.34), [cajita(w * 0.8, 0.2, 1.7, 0.06), [x, pie, -0.15]], ...[-0.27, 0.27].map((k) => [cajita(0.26, abajo - pie + 0.1, 0.24, 0.05), [x + w * k, (abajo + pie) / 2, -0.15]])], matMetal(tl));
}

/* ---------- Rutherford ---------- */
export const PANTALLA_R = 8; // radio de la pantalla curva, la que usa la cuenta de modelos.js
const MESON_R = -4.6, PLATO = -3.62, ENTRADA = 0.17; // ENTRADA: medio ángulo de la abertura por donde entra el haz
export function montajeRutherford(g, guardar) {
  const b = banco(g, guardar), { tl, fijo, mate, poste, meson } = b, R = PANTALLA_R;
  meson(21.8, 7.4, -2.1, MESON_R, [[0, 0, 4.2, 2.8], [-11.3, 0, 1.0, 1.0]]);
  // plataforma redonda, con una raya cada 10° para medir hacia dónde salen
  fijo([[torno([[0, MESON_R], [3.5, MESON_R], [3.5, MESON_R + 0.3], [2.7, PLATO - 0.34], [8.3, PLATO - 0.34], [8.42, PLATO - 0.25], [8.42, PLATO - 0.08], [8.34, PLATO], [0, PLATO]], SEG)]], mate('#BCC7D6', { roughness: 0.62 }));
  fijo(Array.from({ length: 36 }, (_, i) => { const a = (i * Math.PI) / 18, l = i % 3 ? 0.32 : 0.62; return [new THREE.BoxGeometry(l, 0.012, 0.045), [Math.cos(a) * (7.55 - l / 2), PLATO + 0.008, -Math.sin(a) * (7.55 - l / 2)], [0, a, 0]]; }), mate('#66758E', { roughness: 0.8, metalness: 0 }));
  // emisor: bloque de plomo con un canal; en el fondo, la muestra que lanza partículas alfa
  fijo([[acostar(torno([[0, -12.55], [1.72, -12.55], [1.86, -12.41], [1.86, -10.12], [1.72, -9.98], [1.36, -9.98], [1.3, -10.04], [1.3, -11.7], [0, -11.7]], SEG))]], mate('#5E6775', { metalness: 0.45 }));
  fijo([[acostar(torno([[1.3, -10.0], [1.36, -9.86], [1.56, -9.86], [1.62, -9.98]], SEG))], [acostar(torno([[1.86, -11.9], [1.93, -11.86], [1.93, -11.62], [1.86, -11.58]], SEG))]], matMetal(tl, 'metal', LATON));
  fijo([[new THREE.CylinderGeometry(0.75, 0.75, 0.12, 24).rotateZ(Math.PI / 2), [-11.64, 0, 0]]], mate('#E0B23A', { emissive: '#8A6A10', emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.4 }));
  // lámina de oro en su marco (la lámina la pone la escena) y las piezas de metal de la pantalla
  const m = 2.62, borde = [-1, 1].map((s) => [-R * Math.cos(ENTRADA), s * R * Math.sin(ENTRADA)]);
  fijo([poste(-11.3, MESON_R, -1.92, 0, 0.24, 0.95), [cajita(1.7, 0.26, 1.9, 0.08), [-11.3, -1.9, 0]],
    ...[-1, 1].flatMap((s) => [[cajita(0.26, 0.24, 2 * m + 0.24, 0.05), [0, s * m, 0]], [cajita(0.2, 2 * m, 0.18, 0.05), [0, 0, s * m]]]), poste(0, PLATO, -m - 0.05, 0, 0.16, 0.8),
    [torno([[R - 0.14, PLATO], [R - 0.14, PLATO + 0.2], [R - 0.08, PLATO + 0.25], [R + 0.08, PLATO + 0.25], [R + 0.14, PLATO + 0.2], [R + 0.14, PLATO]], SEG * 2)],
    ...borde.map(([x, z]) => [cajita(0.24, 7.3, 0.24, 0.06), [x, 0.05, z]])], matMetal(tl));
  // pantalla curva: se ve entera la mitad del fondo, mire uno desde donde mire; la de adelante apenas, para no tapar el oro
  const arco = (r, alto) => guardar(new THREE.CylinderGeometry(r, r, alto, SEG * 2, 1, true, -Math.PI / 2 + ENTRADA, 2 * Math.PI - 2 * ENTRADA));
  const cara = (geo, y, side, orden, op) => { const o = sinToque(new THREE.Mesh(geo, guardar(new THREE.MeshStandardMaterial({ roughness: 0.75, side, transparent: op.opacity < 1, depthWrite: op.opacity >= 1, ...op })))); o.position.y = y; o.renderOrder = orden; g.add(o); };
  const vidriada = arco(R, 6.9), aro = arco(R + 0.05, 0.2);
  cara(vidriada, 0, THREE.BackSide, -1, { color: '#8FB9A4', opacity: 0.55 }); cara(vidriada, 0, THREE.FrontSide, 3, { color: '#A9CDBA', opacity: 0.09 });
  cara(aro, 3.52, THREE.BackSide, 0, { color: '#7E8BA0', opacity: 1, metalness: 0.4 }); cara(aro, 3.52, THREE.FrontSide, 3, { color: '#7E8BA0', opacity: 0.16 });
}

/* ---------- Bohr: el espectro del hidrógeno ---------- */
export const MESON_B = -4.8;
const TUBO_H = [[0, -2.6], [0.2, -2.57], [0.46, -2.4], [0.57, -2.05], [0.5, -1.65], [0.3, -1.35], [0.24, -1.1], [0.24, 1.1], [0.3, 1.35], [0.5, 1.65], [0.57, 2.05], [0.46, 2.4], [0.2, 2.57], [0, 2.6]];
/** gas: material del gas que brilla (lo enciende la escena). Devuelve cuánto sube la plancha de la rendija */
export function montajeEspectro(g, guardar, gas) {
  const b = banco(g, guardar), { tl, fijo, mate, poste, meson } = b, H = MESON_B, xt = -9, xp = -1.6;
  meson(18.9, 3.4, -1.6, H, [[xt, 0, 1.2, 0.95], [-5.6, 0, 0.6, 0.55], [xp, 0, 0.7, 0.65], [5.6, -0.15, 1.3, 0.9]]);
  // tubo de descarga: ancho en las puntas y angosto al medio, donde el gas brilla más
  const lleno = fijo([[torno(TUBO_H.map(([r, y]) => [r * 0.74, y * 0.97]), SEG), [xt, 0, 0]]], gas); lleno.renderOrder = 1;
  const v = conFondo(new THREE.Mesh(guardar(torno(TUBO_H, SEG).translate(xt, 0, 0)), guardar(vidrio({ opacidad: 0.26 })))); v.renderOrder = 3; g.add(sinToque(v));
  const casquillo = (s) => [torno([[0, 0], [0.44, 0], [0.5, 0.06], [0.5, 0.42], [0.4, 0.52], [0.16, 0.56], [0.12, 0.72], [0, 0.72]], 24), [xt, s * 2.42, 0], [s < 0 ? Math.PI : 0, 0, 0]];
  fijo([casquillo(1), casquillo(-1), [cajita(2.5, 1.0, 1.9, 0.12), [xt, H + 0.5, -0.1]], [cajita(0.32, 6.9, 0.3, 0.06), [xt, -0.55, -0.92]], ...[-2.65, 2.65].map((y) => [cajita(0.3, 0.26, 0.9, 0.05), [xt, y, -0.5]]), [new THREE.CylinderGeometry(0.26, 0.3, 0.75, 18), [xt, -3.45, 0]]], mate('#3F4B60', { metalness: 0.3 }));
  fijo([[new THREE.CylinderGeometry(0.17, 0.2, 0.14, 20).rotateX(Math.PI / 2), [xt - 0.65, H + 0.5, 0.9]], ...[-1, 1].map((s) => [torno([[0.5, -0.05], [0.55, -0.04], [0.55, 0.04], [0.5, 0.05]], 24), [xt, s * 2.62, 0]])], matMetal(tl, 'metal', LATON));
  const alto = plancha(b, -5.6, [[1.3, 2.2], [-1.3, 2.2]], H, '#4C586C');
  // prisma de vidrio sobre su platina
  const tri = (r) => new THREE.Shape([0, 1, 2].map((i) => { const a = Math.PI / 2 + (i * Math.PI * 2) / 3; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
  const cuerpo = new THREE.ExtrudeGeometry(tri(1.62), { depth: 1.6, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }); cuerpo.translate(xp, 0, -0.8);
  const p = conFondo(new THREE.Mesh(guardar(cuerpo), guardar(vidrio({ tono: '#B4CFF0', opacidad: 0.34 })))); p.renderOrder = 3; g.add(sinToque(p));
  const canto = new THREE.ExtrudeGeometry(tri(1.68), { depth: 1.68, bevelEnabled: false }); canto.translate(xp, 0, -0.84);
  const l = sinToque(new THREE.LineSegments(guardar(new THREE.EdgesGeometry(canto)), guardar(new THREE.LineBasicMaterial({ color: '#6F93C4', transparent: true, opacity: 0.75 })))); canto.dispose(); l.renderOrder = 4; g.add(l);
  fijo([poste(xp, H, -1.0, 0, 0.13, 0.65), [torno([[0, -1.08], [1.35, -1.08], [1.62, -1.02], [1.66, -0.96], [1.62, -0.9], [0, -0.9]], SEG), [xp, 0, 0]]], matMetal(tl));
  pantalla(b, 5.6, -0.4, 2.8, 7.6, H);
  return alto;
}

/* ---------- Mecanocuántico ---------- */
export const MESON_Q = -4.6;
/** El cañón, las dos rendijas y la pantalla. Devuelve cuánto sube la plancha de las rendijas */
export function montajeRendijas(g, guardar) {
  const b = banco(g, guardar), { tl, fijo, mate, poste, meson } = b, H = MESON_Q;
  meson(19.8, 3.2, -1.1, H, [[-9.65, 0, 0.75, 0.7], [-3, 0, 0.6, 0.55], [5.2, -0.15, 2.7, 0.9]]);
  // cañón: cuerpo torneado con su cátodo atrás, un anillo que acelera y la boquilla por donde salen
  fijo([[acostar(torno([[0, -10.5], [0.5, -10.5], [0.66, -10.38], [0.7, -10.2], [0.7, -9.15], [0.62, -9.02], [0.4, -8.95], [0.4, -8.6], [0.34, -8.5], [0.34, -8.3], [0.2, -8.1], [0.2, -7.92], [0.1, -7.9], [0, -7.98]], SEG))]], mate('#3F4B60', { metalness: 0.4, roughness: 0.42 }));
  fijo([[acostar(torno([[0.4, -8.9], [0.8, -8.88], [0.84, -8.82], [0.84, -8.7], [0.8, -8.64], [0.4, -8.62]], SEG))], ...[-10.05, -9.3].map((s) => [acostar(torno([[0.7, -0.05], [0.75, -0.04], [0.75, 0.04], [0.7, 0.05]], SEG)), [s, 0, 0]])], matMetal(tl, 'metal', LATON));
  fijo([poste(-9.65, H, -0.72, 0, 0.13, 0.7), [cajita(0.95, 0.18, 0.9, 0.06), [-9.65, -0.74, 0]]], matMetal(tl));
  const alto = plancha(b, -3, [[2.5, 2.4], [0, 1.4], [-2.5, 2.4]], H, '#4C586C');
  pantalla(b, 5.2, 0, 6.4, 7.4, H);
  return alto;
}
// peana torneada del orbital: el eje vertical entra en ella. Es redonda: gira con el orbital sin que se note
export const PIE_ORBITAL = -7;
export function peanaOrbital(g, guardar) {
  const { tl, fijo } = banco(g, guardar), y = PIE_ORBITAL;
  sombras(tl, y - 0.03, [[0, 0, 2.0]]);
  fijo([[torno([[0, y], [1.78, y], [1.9, y + 0.07], [1.9, y + 0.2], [1.76, y + 0.3], [0.95, y + 0.4], [0.42, y + 0.52], [0, y + 0.52]], SEG)]], matMadera(tl, '#A9805A'));
  fijo([[torno([[0.42, y + 0.48], [0.34, y + 0.62], [0.14, y + 0.72], [0.1, y + 0.95], [0, y + 0.95]], 20)]], matMetal(tl));
}

/* ---------- Demócrito ---------- */
// Pedestal de mármol, como la base de una columna griega. Mide 1 de radio y su cubierta está en y = 0: la escena lo agranda y lo baja
// junto con los trozos.
export function pedestal(padre, guardar) {
  const g = new THREE.Group(), tl = { raiz: g, guardar }, estrias = LIVIANO ? 30 : 44; padre.add(g);
  const marmol = guardar(new THREE.MeshStandardMaterial({ color: '#D3CABB', roughness: 0.6, metalness: 0 }));
  const disco = (r, y0, y1) => torno([[0, y0], [r - 0.012, y0], [r, y0 + 0.012], [r, y1 - 0.012], [r - 0.012, y1], [0, y1]], SEG);
  g.add(sinToque(new THREE.Mesh(guardar(juntar([[disco(0.985, -0.05, 0)], [disco(1, -0.17, -0.125)],
    ...Array.from({ length: estrias }, (_, i) => { const a = (i / estrias) * Math.PI * 2; return [new THREE.CylinderGeometry(0.05, 0.05, 0.08, 6, 1, true), [Math.sin(a) * 0.9, -0.088, Math.cos(a) * 0.9]]; })])), marmol)));
  sombras(tl, 0, [[0, 0, 0.74]]); sombras(tl, -0.18, [[0, 0, 0.98]]);
  return g;
}
// El trozo de materia: una caja de lado 1 con los cantos rebajados (44 caras: caben los 512 trozos). Sigue siendo una BoxGeometry
export function trozo(bisel = 0.035) {
  const g = new THREE.BoxGeometry(1, 1, 1), h = 0.5, b = h - bisel, pos = [], nor = [], uv = [], n = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  const tri = (p, q, r, afuera) => {
    A.set(...p); B.set(...q); C.set(...r); n.subVectors(B, A).cross(C.clone().sub(A)).normalize();
    const v = n.dot(afuera) < 0 ? [p, r, q] : [p, q, r]; if (n.dot(afuera) < 0) n.negate();
    // las vetas corren acostadas por los costados y a lo largo por el techo
    for (const [x, y, z] of v) { pos.push(x, y, z); nor.push(n.x, n.y, n.z); uv.push(...(Math.abs(n.y) > 0.8 ? [x + h, z + h] : Math.abs(n.x) > Math.abs(n.z) ? [z + h, y + h] : [x + h, y + h])); }
  };
  const cuadro = (p, q, r, s, afuera) => { tri(p, q, r, afuera); tri(p, r, s, afuera); };
  const en = (eje, v, u, w) => { const o = [0, 0, 0]; o[eje] = v; o[(eje + 1) % 3] = u; o[(eje + 2) % 3] = w; return o; };
  for (let eje = 0; eje < 3; eje++) for (const s of [-1, 1]) {
    cuadro(en(eje, s * h, -b, -b), en(eje, s * h, b, -b), en(eje, s * h, b, b), en(eje, s * h, -b, b), new THREE.Vector3(...en(eje, s, 0, 0)));
    // canto entre esta cara y la del eje siguiente
    for (const t of [-1, 1]) cuadro(en(eje, s * h, t * b, -b), en(eje, s * h, t * b, b), en(eje, s * b, t * h, b), en(eje, s * b, t * h, -b), new THREE.Vector3(...en(eje, s, t, 0)));
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri([x * h, y * b, z * b], [x * b, y * h, z * b], [x * b, y * b, z * h], new THREE.Vector3(x, y, z));
  g.setIndex(null);
  for (const [k, v, m] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, m));
  return g;
}
export const materia = (guardar) => matMadera({ guardar }, '#D8B086');
// Bajo las familias de átomos, gradas de mármol: dos losas largas, la de abajo más salida. alturas: una grada por cada una
export function losa(g, guardar, alturas, ancho, fondo) {
  const a = ancho > 12 ? 0.3 : 0.2; // alto de cada losa
  for (const y of alturas) sombras({ raiz: g, guardar }, y - 2 * a - 0.02, [[0, 0, ancho * 0.54, fondo * 0.9]]);
  g.add(sinToque(new THREE.Mesh(guardar(juntar(alturas.flatMap((y) => [[cajita(ancho, a, fondo, 0.06), [0, y - a / 2, 0]], [cajita(ancho * 1.05, a, fondo + 3 * a, 0.06), [0, y - a * 1.5, 0]]]))), guardar(new THREE.MeshStandardMaterial({ color: '#D3CABB', roughness: 0.6, metalness: 0 })))));
}
