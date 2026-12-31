// OA 15 · Recursos de Chile: cobre, litio, salitre y yodo. Un mapa de todo Chile (silueta y 16 regiones reales de la BCN) con dónde
// está cada recurso y tres pasos del mineral al uso. Fase 10B: mapa completo, rótulo de la región al pasar o tocar y gráfico del litio.
// 1.4.1: las regiones donde está el recurso van pintadas, con su contorno, y una flecha sale de cada lugar hacia su nombre. Las tres
// estaciones quedan fuera de la maqueta del mapa (en un celular vertical, debajo de él) y el anillo que marca el paso va por delante.
import * as THREE from 'three';
import { h, boton, carrusel, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe, v3, esAlta, esBaja } from './taller.js';
import { montar, enTramo, azar } from './reac_comun.js';
import { rotulo, escribir, flecha, COLOR_FUERTE } from './estequio_comun.js';
import { RECURSOS } from './atomos_datos.js';
import { graficoProduccionLitio } from './litio.js';
import MAPA from '../../data/mapa_chile_datos.js';
import { ubicar, proyector, CAJA } from '../../mapa_chile_calc.js';
import { REGIONES } from '../../data/regiones_contexto.js';
import { crearPaisaje, bloque, racimo, unir } from '../../paisaje.js';

const MX = -3.55, ALTO_MAPA = 7.3, LON0 = -71; // dónde está el mapa y cuánto mide de alto (el proyector lo hace llenar ese alto)
const proy = proyector(ALTO_MAPA, LON0);
const enMapa = (lon, lat) => { const [x, y] = proy(lon, lat); return v3(MX + x, y, 0); };
// el camino de vuelta: punto del plano del mapa → [lon, lat]
const desdeMapa = (x, y) => { const k = ALTO_MAPA / (CAJA.lat1 - CAJA.lat0); return [(x - MX) / (k * Math.cos(30 * Math.PI / 180)) + LON0, y / k + (CAJA.lat0 + CAJA.lat1) / 2]; };
const CORTO = { 15: 'Arica y Parinacota', 1: 'Tarapacá', 2: 'Antofagasta', 3: 'Atacama', 4: 'Coquimbo', 5: 'Valparaíso', 13: 'Metropolitana', 6: 'O’Higgins', 7: 'Maule', 16: 'Ñuble', 8: 'Biobío', 9: 'La Araucanía', 14: 'Los Ríos', 10: 'Los Lagos', 11: 'Aysén', 12: 'Magallanes' };
const TINTAS = ['#E3C89A', '#D9BC86', '#EAD3AB', '#D2B478']; // vecinas con tinta distinta
const PINTA = { cobre: '#B5521F', litio: '#17709E', salitre: '#3F7A4A', yodo: '#6A3D96' }; // con qué se pinta la región de cada recurso
const ELEM = { cobre: ['Cu', 'Cu'], litio: ['Li', 'Li'], salitre: ['N', 'O', 'Na'], yodo: ['I', 'I'] };
// la plancha de mar del mapa: hasta dónde llega
export const PLANCHA = { x0: MX - 1.75, x1: MX + 1.35, y0: -3.85, y1: 3.85, frente: -0.34, alto: 0.26 };
// las tres estaciones: dónde van, de qué porte y dónde quedan sus textos (la prueba arte3d.mjs revisa que el anillo no toque nada)
export const REPARTO = {
  ancha: { x: [-0.45, 2.85, 6.15], y: 0.3, k: 1, pie: -1.45, titulo: [2.85, 2.75], caja: [-7.9, -3.85, 7.5, 3.85] },
  alta: { x: [-7.25, -4.95, -2.65], y: -5.3, k: 0.72, pie: -6.65, titulo: [-4.95, 4.5], caja: [-8.25, -7.3, -1.65, 4.85] },
};
const DIR = [0, 0.08, 1];
export const ANILLO = 1.25, GRUESO = 0.085, FRENTE = 0.6, PORTE = [0.82, 0.87], APOYO = { radio: 1.17, y: -0.83 }; // el anillo va FRENTE delante de la pieza: nunca toca ni el mapa ni la pieza
const [CARA, CANTO] = ['#CDB083', '#A98A5C'].map((q) => { const k = new THREE.Color(q); return [k.r, k.g, k.b]; }); // la silueta: por delante y de canto

// varias piezas de un mismo color en una sola malla
const junta = (tl, g, piezas, m) => tl.malla(tl.guardar(unir(piezas.map((p) => ({ tono: '#FFFFFF', ...p })))), m, 0, 0, 0, g);
function piedra(tl, g, color, vetas, vetaColor) {
  // una colpa de mineral: varias caras planas, con sus vetas asomadas en la superficie
  const roca = racimo([[0, 0, 0, 0.8, 0.86], [0.42, -0.2, 0.12, 0.5, 0.85], [-0.45, -0.18, 0.05, 0.48, 0.9]], { detalle: 2, abolladura: 0.16, semilla: 11 });
  const m = tl.malla(tl.guardar(roca), tl.mat({ color, roughness: 0.9, flatShading: true }), 0, 0, 0, g); m.updateMatrixWorld(true);
  const p = roca.attributes.position, frente = []; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.42) frente.push(i);
  junta(tl, g, Array.from({ length: vetas }, (_, i) => { const k = frente[Math.floor(azar(i, 1) * frente.length)]; return { geo: new THREE.IcosahedronGeometry(0.09 + 0.07 * azar(i, 3), 1), en: [p.getX(k), p.getY(k), p.getZ(k) - 0.02], escala: [1.5, 0.75, 0.6], giro: [0, 0, azar(i, 5) * 3] }; }), tl.mat({ color: vetaColor, roughness: 0.4, metalness: 0.3 }));
}
function monton(tl, g, color) {
  // un montón de polvo: falda suave, punta redonda y granos sueltos al pie
  const falda = [[1.12, -0.68], [1.08, -0.64], [0.82, -0.42], [0.5, -0.06], [0.26, 0.2], [0.1, 0.32], [0, 0.345]].map(([x, y]) => new THREE.Vector2(x, y));
  junta(tl, g, [{ geo: new THREE.LatheGeometry(falda, 36), escala: [1, 1, 0.8] }, ...Array.from({ length: 18 }, (_, i) => ({ geo: new THREE.IcosahedronGeometry(0.045 + 0.035 * azar(i, 6), 1), en: [(azar(i, 4) - 0.5) * 2.3, -0.64, 0.45 + azar(i, 5) * 0.55] }))], tl.mat({ color, roughness: 0.95 }));
}
function cristales(tl, g, color, metal = 0.1) {
  junta(tl, g, [[0, 0, 0.55], [-0.6, -0.3, 0.38], [0.6, -0.25, 0.42], [0.15, -0.42, 0.3], [-0.25, 0.45, 0.28]].map(([x, y, r], i) => ({ geo: new THREE.OctahedronGeometry(r, 0), en: [x, y, 0.2], giro: [i, i * 0.7, i * 0.4] })), tl.mat({ color, roughness: 0.25, metalness: metal, flatShading: true }));
}
const torno = (puntos, n = 40) => new THREE.LatheGeometry(puntos.map(([x, y]) => new THREE.Vector2(x, y)), n);
const DIBUJOS = {
  cobre: [
    (tl, g) => piedra(tl, g, '#6E6259', 12, '#3E9B7A'),
    (tl, g) => monton(tl, g, '#4C4A44'),
    (tl, g) => {
      const cu = tl.mat({ color: '#C87A4A', metalness: 0.65, roughness: 0.3 });
      junta(tl, g, [0, 1, 2].map((i) => ({ geo: bloque(1.5, 0.15, 0.9, 0.04), en: [i * 0.1 - 0.1, -0.62 + i * 0.17, 0] })), cu); // tres cátodos
      const t = tl.toro(0.45, 0.09, cu, 0, 0.32, 0, g); t.rotation.y = 0.5;
    },
  ],
  litio: [
    (tl, g) => {
      // una piscina: borde de sal con talud y, adentro, la salmuera
      tl.malla(tl.guardar(torno([[0, -0.5], [1.16, -0.5], [1.16, -0.34], [1.1, -0.26], [1, -0.25], [0.86, -0.4], [0, -0.42]], 48)), tl.mat({ color: '#E9E4D8', roughness: 0.95 }), 0, 0, 0, g);
      tl.malla(tl.guardar(torno([[0.93, -0.315], [0.86, -0.31], [0, -0.31]], 48)), tl.mat({ color: '#4FC3C9', roughness: 0.12 }), 0, 0, 0, g);
      g.position.y = -0.16; g.rotation.x = 0.2;
    },
    (tl, g) => monton(tl, g, '#F4F2EC'),
    (tl, g) => {
      tl.malla(tl.guardar(torno([[0, -0.72], [0.46, -0.72], [0.5, -0.68], [0.5, 0.62], [0.46, 0.69], [0.4, 0.71], [0, 0.71]])), tl.mat({ color: '#3A4252', metalness: 0.4, roughness: 0.45 }), 0, 0, 0, g);
      tl.malla(tl.guardar(torno([[0.5, -0.36], [0.515, -0.35], [0.515, 0.15], [0.5, 0.16]])), tl.mat({ color: '#4FA9C9' }), 0, 0, 0, g);
      tl.malla(tl.guardar(torno([[0.2, 0.7], [0.2, 0.84], [0.16, 0.88], [0, 0.88]])), tl.mat({ color: '#C9D1DE', metalness: 0.7, roughness: 0.3 }), 0, 0, 0, g);
    },
  ],
  salitre: [
    (tl, g) => piedra(tl, g, '#A8855F', 10, '#F4F2EC'),
    (tl, g) => cristales(tl, g, '#F4F2EC'),
    (tl, g) => {
      // un saco de fertilizante y una planta en su maceta
      tl.malla(tl.guardar(torno(new THREE.SplineCurve([[0.02, -0.7], [0.36, -0.7], [0.47, -0.6], [0.51, -0.32], [0.49, 0.02], [0.4, 0.28], [0.2, 0.41], [0.12, 0.47], [0.2, 0.6], [0.17, 0.64], [0.02, 0.57]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40).map((p) => [p.x, p.y]), 32)), tl.mat({ color: '#C9A06A', roughness: 0.95 }), -0.5, 0, 0, g).scale.set(1, 1, 0.72);
      const v = tl.mat({ color: '#4E9B57', roughness: 0.8 }), hoja = (x, y, l, k) => ({ geo: new THREE.SphereGeometry(1, 14, 10), en: [0.65 + x, y, 0], escala: [k, k * 0.32, k * 0.5], giro: [0, 0, l * 0.6] });
      junta(tl, g, [{ geo: new THREE.CylinderGeometry(0.035, 0.05, 1, 10), en: [0.65, 0, 0] }, hoja(0.22, 0.08, 1, 0.27), hoja(-0.22, 0.2, -1, 0.27), hoja(0.17, 0.42, 1, 0.21), hoja(-0.15, 0.52, -1, 0.19)], v);
      tl.malla(tl.guardar(torno([[0, -0.74], [0.22, -0.74], [0.3, -0.42], [0.33, -0.42], [0.33, -0.34], [0.27, -0.34], [0.26, -0.4], [0, -0.4]], 28)), tl.mat({ color: '#A8693F', roughness: 0.95 }), 0.65, 0, 0, g);
    },
  ],
  yodo: [
    (tl, g) => piedra(tl, g, '#A8855F', 8, '#7A4FA0'),
    (tl, g) => cristales(tl, g, '#3A2352', 0.6),
    (tl, g) => {
      // un salero con sal yodada y un frasco de desinfectante
      const vidrio = tl.mat({ color: '#FFFFFF', transparent: true, opacity: 0.5, depthWrite: false, roughness: 0.08 });
      tl.malla(tl.guardar(torno([[0, -0.6], [0.3, -0.6], [0.32, -0.56], [0.27, 0.2], [0.24, 0.26], [0, 0.26]])), tl.mat({ color: '#F4F2EC', roughness: 0.95 }), -0.5, -0.05, 0, g).scale.set(1, 0.68, 1);
      tl.malla(tl.guardar(torno([[0, -0.66], [0.36, -0.66], [0.39, -0.62], [0.31, 0.3], [0.28, 0.34]])), vidrio, -0.5, 0, 0, g);
      tl.malla(tl.guardar(torno([[0.33, 0.3], [0.33, 0.44], [0.24, 0.54], [0, 0.57]])), tl.mat({ color: '#B9C2CF', metalness: 0.7, roughness: 0.3 }), -0.5, 0, 0, g);
      tl.malla(tl.guardar(torno([[0, -0.66], [0.3, -0.66], [0.33, -0.62], [0.33, 0.02], [0.27, 0.14], [0.14, 0.2], [0.14, 0.28]])), tl.mat({ color: '#7A3D14', roughness: 0.25 }), 0.55, 0, 0, g);
      tl.malla(tl.guardar(torno([[0.17, 0.24], [0.17, 0.46], [0.14, 0.49], [0, 0.49]], 24)), tl.mat({ color: '#2B2B2B', roughness: 0.5 }), 0.55, 0, 0, g);
      tl.malla(tl.guardar(torno([[0.332, -0.45], [0.336, -0.44], [0.336, -0.1], [0.332, -0.09]])), tl.mat({ color: '#EFE7D6', roughness: 0.9 }), 0.55, 0, 0, g);
    },
  ],
};

export function escenaRecursos(app, grupo) {
  // en una pantalla muy baja (celular acostado) la letra ocupa más del mapa: ahí los nombres van sin su región, para quedar junto a su flecha
  const forma = () => `${esAlta(app)}|${esBaja(app)}`;
  let alta = esAlta(app), cual = forma(); const sitio = () => REPARTO[alta ? 'alta' : 'ancha'], caja = () => cajaDe(...sitio().caja);
  const tl = montar(app, grupo, caja(), DIR, 35);
  const fin = cierre(app, 'vida/recursos', [
    { id: 'salitre', q: 'El salitre del norte de Chile, ¿es un elemento?', op: ['No: es un compuesto (nitrato de sodio y de potasio)', 'Sí, es el elemento nitrógeno', 'Sí, es un metal'], ok: 0,
      si: 'Lleva nitrógeno, oxígeno y sodio o potasio unidos. Por eso sirve de fertilizante.', no: 'Mire su fórmula en el panel: ¿cuántos elementos tiene?' },
    { id: 'yodo', q: '¿De dónde se obtiene el yodo chileno?', op: ['Del caliche del Norte Grande', 'De las algas de las playas del sur', 'De las minas de carbón'], ok: 0,
      si: 'El mismo mineral del que salía el salitre.', no: 'Mire el primer paso y el mapa.' },
  ], { unaVez: true });
  const rep = reproductor({ pasos: [{ t: 'Mineral', dur: 2.6 }, { t: 'Producto', dur: 2.6 }, { t: 'Uso', dur: 2.6 }], accion: { texto: 'Del mineral al uso', icono: IC.play } });

  // el mapa es una maqueta: el mar con su canto, la orilla clara, la silueta de Chile con canto y las 16 regiones encima, cada una
  // con su borde biselado y una línea fina. El bisel va hacia adentro: el contorno oficial no cambia
  const K = crearPaisaje(app);
  K.malla(bloque(PLANCHA.x1 - PLANCHA.x0, PLANCHA.y1 - PLANCHA.y0, PLANCHA.alto, 0.09), { en: [(PLANCHA.x0 + PLANCHA.x1) / 2, 0, PLANCHA.frente - PLANCHA.alto / 2], material: K.guardar(new THREE.MeshStandardMaterial({ color: '#BBD8F0', roughness: 0.35 })), padre: tl.raiz }).raycast = () => {};
  const aShape = (anillo) => new THREE.Shape(anillo.map(([lon, lat]) => { const p = enMapa(lon, lat); return new THREE.Vector2(p.x, p.y); }));
  const siluetas = MAPA.silueta.map(aShape);
  tl.malla(tl.guardar(new THREE.ExtrudeGeometry(siluetas, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.075, bevelSegments: 1 })), tl.mat({ color: '#E3F0FA', roughness: 0.6 }), 0, 0, -0.338);
  tl.malla(tl.guardar(unir([{ geo: new THREE.ExtrudeGeometry(siluetas, { depth: 0.33, bevelEnabled: false }), tono: (x, y, z, nx, ny, nz) => (Math.abs(nz) > 0.5 ? CARA : CANTO) }])), tl.mat({ vertexColors: true, roughness: 0.92 }), 0, 0, -0.335);
  const lineas = []; // los contornos de todas las regiones, en una sola pieza
  const regiones = MAPA.regiones.map((r, i) => {
    const mat = tl.mat({ color: TINTAS[i % TINTAS.length], roughness: 0.9, emissive: new THREE.Color('#F59E0B'), emissiveIntensity: 0 });
    const malla = tl.malla(tl.guardar(new THREE.ExtrudeGeometry(r.anillos.map(aShape), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.014, bevelOffset: -0.014, bevelSegments: 1 })), mat, 0, 0, 0);
    malla.userData.region = r.codigo;
    r.anillos.forEach((an) => {
      const pts = an.map(([lon, lat]) => { const p = enMapa(lon, lat); return new THREE.Vector3(p.x, p.y, 0.058); });
      pts.forEach((p, j) => lineas.push(p, pts[(j + 1) % pts.length]));
    });
    return { codigo: r.codigo, mat, malla };
  });
  const contornos = new THREE.LineSegments(tl.guardar(new THREE.BufferGeometry().setFromPoints(lineas)), tl.guardar(new THREE.LineBasicMaterial({ color: '#7A6745' })));
  contornos.raycast = () => {}; tl.raiz.add(contornos);
  // el mapa no lleva ciudades fijas: señala y nombra solo las regiones y los lugares de donde sale el recurso elegido (dibujar())
  // rótulo de la región: uno solo, que aparece al pasar o tocar (no todos a la vez); queda arriba del punto para no tapar la marca
  const rotRegion = rotulo(tl, ' ', MX, 0, { prio: 4, z: 0.7, extra: { color: '#FFFFFF', fondo: '#8A5A2E', borde: '#8A5A2E' } });
  rotRegion.visible = false;
  let fijo = null, tocada = null;
  const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.05), _p = new THREE.Vector3();
  const regionBajo = (ray) => {
    if (!ray.ray.intersectPlane(plano, _p)) return null;
    const [lon, lat] = desdeMapa(_p.x, _p.y), cod = ubicar(MAPA, lon, lat, 0.04);
    return cod == null ? null : { cod, x: _p.x, y: _p.y };
  };
  function marcar(hit) {
    const cod = hit ? hit.cod : null;
    regiones.forEach((r) => { r.mat.emissiveIntensity = r.codigo === cod ? 0.45 : 0; });
    tocada = cod;
    rotRegion.visible = !!hit;
    if (hit) { escribir(tl, rotRegion, CORTO[cod] || ''); rotRegion.userData.minPx = 20; rotRegion.position.set(hit.x - 0.1, hit.y + 0.62, 0.7); }
    if (app.despertar) app.despertar(400);
  }

  let actual = RECURSOS[0], sub = null, tls = null, obj = null, listo = false;
  const car = carrusel(app, { etiqueta: 'Recurso', valor: actual.id, unidad: 'recursos', alCambiar: (id) => poner(id), items: RECURSOS.map((r) => ({ id: r.id, t: r.n, mini: miniAtomos(ELEM[r.id]) })) });
  const datos = h('p', { class: 'ptxt' });
  const estado = h('p', { class: 'nota-estado', role: 'status' });
  const masRegion = h('div', { class: 'acciones reg-mas', 'data-quedar': '' }); // al final del texto: qué pasa hoy en cada región pintada
  const verLitio = h('div', { class: 'acciones', 'data-quedar': '' }, boton('Ver litio: del salar a la batería ›', () => app.irModo('entorno', 'litio')));
  const grafLitio = h('div', { class: 'psec' }, h('h3', { class: 'ptit' }, 'Producción de litio 2022'), graficoProduccionLitio());
  app.panel.append(
    texto('Chile es un gran productor mundial de varios elementos y compuestos. ¿Dónde están y para qué sirven?'),
    h('div', { 'data-dock': '' }, car, rep), estado, datos, masRegion, grafLitio, verLitio,
    texto('Participación mundial según el Servicio Geológico de EE. UU. (USGS), datos de 2024. Mapa simplificado de la capa oficial de regiones de la BCN. Toque una región para ver su nombre.', 'suave'));

  // una región pintada: una lámina oscura que sobresale (el contorno) y encima la región, con su color, más alta que las demás
  function pintar(cod, color) {
    const formas = MAPA.regiones.find((r) => r.codigo === cod).anillos.map(aShape), mat = tls.mat({ color, roughness: 0.7, emissive: new THREE.Color(color), emissiveIntensity: 0 });
    tls.malla(tls.guardar(new THREE.ExtrudeGeometry(formas, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.036, bevelSegments: 1 })), tls.mat({ color: '#17202E', roughness: 0.9 }), 0, 0, 0.03);
    tls.malla(tls.guardar(new THREE.ExtrudeGeometry(formas, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelOffset: -0.012, bevelSegments: 1 })), mat, 0, 0, 0.11);
    return { cod, mat };
  }
  // de un lugar del mapa hacia afuera, hasta su nombre
  function flechaFuera(p, hasta, mat) {
    const a = v3(p.x, p.y, 0.24), b = v3(hasta[0], hasta[1], 0.24), d = b.clone().sub(a).normalize(), largo = 0.26, q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d), giro = new THREE.Euler().setFromQuaternion(q);
    const cuerpo = a.distanceTo(b) - largo, medio = a.clone().addScaledVector(d, cuerpo / 2), punta = a.clone().addScaledVector(d, cuerpo + largo / 2), en = (v) => [v.x, v.y, v.z], g = [giro.x, giro.y, giro.z];
    const m = tls.malla(tls.guardar(unir([{ geo: new THREE.CylinderGeometry(0.028, 0.028, cuerpo, 10), tono: '#FFFFFF', en: en(medio), giro: g }, { geo: new THREE.ConeGeometry(0.1, largo, 16), tono: '#FFFFFF', en: en(punta), giro: g }])), mat);
    m.userData.deLetrero = true; // con los letreros en «Ninguno» el mapa queda limpio, solo con sus regiones pintadas
    tls.bola(0.045, tls.mat({ color: '#FFFFFF', roughness: 0.5 }), a.x, a.y, a.z).userData.deLetrero = true;
  }

  function dibujar() {
    const id = actual.id, S = sitio(), [xNombre, xPunta] = [MX - 1.86, MX - 1.68];
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    const lugares = [...actual.lugares].sort((a, b) => b[2] - a[2]).map(([n, lon, lat]) => ({ n, lat, p: enMapa(lon, lat), cod: ubicar(MAPA, lon, lat, 0.04) }));
    const pintadas = [...new Set(lugares.map((l) => l.cod))].map((cod) => pintar(cod, PINTA[id])), tinta = tls.mat({ color: PINTA[id], roughness: 0.7 });
    let techo = 9; // cada nombre queda más abajo que el anterior
    lugares.forEach(({ n, lat, p, cod }) => {
      // el nombre largo va en dos renglones y debajo, entre paréntesis, su región (si el nombre no es ya el de la región)
      const dice = (n.length > 13 ? n.replace(/ (?=\S+$)/, '\n') : n) + (n === CORTO[cod] || esBaja(app) ? '' : `\n(${CORTO[cod]})`), medio = dice.split('\n').length * (esBaja(app) ? 0.36 : 0.22);
      const y = Math.min(p.y - (lat < -30 ? 0.35 : 0), techo - medio); techo = y - medio - 0.2;
      flechaFuera(p, [xPunta, y], tinta);
      rotulo(tls, dice, xNombre, y, { prio: 3, lado: 'der' }).userData.ancla = v3(xPunta, y, 0.24);
    });
    // las tres estaciones, cada una sobre su apoyo, y su anillo: amarillo con borde oscuro, por delante de todo
    const peana = tls.guardar(torno([[1.14, -0.13], [APOYO.radio, -0.1], [APOYO.radio, -0.03], [1.14, 0], [0, 0]], 48)), matPeana = tls.mat({ color: '#C3C8D1', roughness: 0.9 });
    const R = ANILLO * S.k, geoAro = tls.guardar(unir([{ geo: new THREE.TorusGeometry(R, 0.05 * S.k, 12, 72), tono: '#FFFFFF' }])), geoBorde = tls.guardar(new THREE.TorusGeometry(R, GRUESO * S.k, 10, 72));
    const matAro = tls.mat({ color: '#FFB81C', emissive: new THREE.Color('#F59E0B'), emissiveIntensity: 0.55, roughness: 0.4 }), matBorde = tls.mat({ color: '#3A2A08', roughness: 0.9 });
    const est = S.x.map((x, i) => {
      const g = new THREE.Group(); g.position.set(x, S.y, 0); tls.raiz.add(g);
      const m = new THREE.Group(); g.add(m);
      DIBUJOS[id][i](tls, m);
      tls.malla(peana, matPeana, 0, -0.7, 0, g);
      const dice = alta ? actual.pasos[i].replace(/ (?=de |puro)/, '\n') : actual.pasos[i];
      rotulo(tls, dice, x, S.pie - (dice.includes('\n') ? 0.24 : 0), { prio: 2 }); // con dos renglones baja, para no tocar el anillo
      const aro = new THREE.Group(); aro.position.set(x, S.y, FRENTE * S.k); tls.raiz.add(aro);
      tls.malla(geoAro, matAro, 0, 0, 0.05 * S.k, aro); tls.malla(geoBorde, matBorde, 0, 0, 0, aro);
      return { g, m, aro };
    });
    const flechas = alta ? [] : [0, 1].map((i) => flecha(tls, [S.x[i] + 1.5, S.y, 0], [S.x[i + 1] - 1.35, S.y, 0], { deLetrero: true }));
    rotulo(tls, `${actual.n} · ${actual.tipo}`, ...S.titulo, { prio: 3, extra: COLOR_FUERTE });
    obj = { lugares, pintadas, est, flechas, k: S.k };
  }
  function poner(id) {
    actual = RECURSOS.find((r) => r.id === id);
    dibujar();
    datos.innerHTML = `<b>${actual.n}.</b> Chile: ${actual.parte}.<br><b>Dónde:</b> ${actual.donde}<br><b>Para qué:</b> ${actual.uso}<br><b>Cuidado:</b> ${actual.cuidado}`;
    masRegion.replaceChildren(...REGIONES.filter((r) => r.recursos.includes(id)).map((r) => h('button', { class: 'btn', 'data-region': r.cod, 'aria-haspopup': 'dialog', onclick: (e) => app.leerRegion(r.cod, e.currentTarget) }, `Más información: ${r.n}`)));
    verLitio.hidden = id !== 'litio'; grafLitio.style.display = id === 'litio' ? '' : 'none';
    rep.reiniciar(); listo = false;
    car.poner(id);
    fin.decir(`<b>${actual.n}.</b> Mire ${obj.pintadas.length > 1 ? 'las regiones pintadas' : 'la región pintada'} en el mapa y apriete <b>Del mineral al uso</b>.`);
    if (app.despertar) app.despertar(600);
  }
  poner(actual.id);
  app.extra.vida = { recurso: () => actual.id, paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso), pines: () => obj.lugares.length, pintadas: () => obj.pintadas.map((p) => p.cod) };
  // para las pruebas: regiones dibujadas, qué región hay bajo un punto y dónde cae un punto en el espacio
  app.extra.recursos = { regiones: () => regiones.length, ubicar: (lon, lat) => ubicar(MAPA, lon, lat, 0.04), punto: (lon, lat) => enMapa(lon, lat).toArray(), fijo: () => fijo, rotulo: () => (rotRegion.visible ? rotRegion.userData.dice : ''), fuente: () => MAPA.fuente };
  let reloj = 0;
  return {
    actualizar(dt) {
      if (forma() !== cual) { cual = forma(); alta = esAlta(app); dibujar(); app.encuadrarLibre(caja(), v3(...DIR)); } // se giró el celular
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      reloj += dt;
      const paso = e.nuevo ? -1 : e.paso;
      obj.est.forEach((s, i) => {
        s.aro.visible = paso === i;
        s.m.rotation.y = paso === i ? Math.sin(reloj * 1.6) * 0.45 : 0;
        s.g.scale.setScalar(obj.k * (paso === i ? PORTE[0] + (PORTE[1] - PORTE[0]) * enTramo(e.k, 0, 0.3) : PORTE[0]));
      });
      obj.flechas.forEach((f, i) => f.encender(paso > i));
      obj.pintadas.forEach((p) => { p.mat.emissiveIntensity = p.cod === tocada ? 0.7 : 0.12 + 0.12 * Math.sin(reloj * 2.6); }); // laten apenas
      ponerTexto(estado, e.nuevo ? 'Tres pasos: del mineral al uso.' : `${e.paso + 1} de 3 · ${actual.pasos[e.paso]}`);
      estado.hidden = false;
      if (e.fin && !listo) { listo = true; if (actual.id === 'salitre' || actual.id === 'yodo') fin.preguntar(actual.id); }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
    },
    // al pasar el mouse: la región se ilumina y muestra su nombre; al tocar, se queda hasta tocar otra cosa
    alPasar(ray) { const hit = regionBajo(ray); marcar(hit || (fijo && fijo.cod != null ? fijo : null)); return hit ? 'pointer' : false; },
    alTocar(ray) { const hit = regionBajo(ray); fijo = hit; marcar(hit); return !!hit; },
    caja,
    salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); K.dispose(); fin.quitar(); },
  };
}
