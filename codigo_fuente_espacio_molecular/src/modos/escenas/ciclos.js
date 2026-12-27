// OA 15 · Ciclos del carbono y del nitrógeno: un mismo átomo pasa del aire a los seres vivos, al suelo y vuelve.
// En el carbono hay además una segunda parte: cómo ha cambiado el CO₂ del aire desde 1750.
import * as THREE from 'three';
import { h, reproductor, ponerTexto, IC, menosMovimiento } from '../../ui.js';
import { TONO, crearPaisaje, terreno, arbol, vaca, hongos, troncoCaido, fabrica, auto, sol, planta as plantaKit, bloque, tubo, unir, ruido } from '../../paisaje.js';
import { texto, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3, esAlta, esBaja, porForma } from './taller.js';
import { montar, atomo, molecula, enTramo, azar } from './reac_comun.js';
import { enUna, matAtomos, moleculas, bocanadas } from './enjambre.js';
import { suave } from './util.js';
import { especie } from './reac_datos.js';
import { rotulo, escribir, COLOR_FUERTE } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { co2En } from './atomos_datos.js';
import { figura, campo, sembrarCampo, mar, veta, granos, flechas, minis, motas, rayos, asoma, reloj } from './ciclos_piezas.js';

/* ---------- piezas del paisaje (K = crearPaisaje(app) de la escena) ---------- */
const f1 = ruido(17), RGB = (hex) => { const q = new THREE.Color(hex); return [q.r, q.g, q.b]; }, mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const [PASTO, PASTO2, ARENA] = [TONO.pasto, TONO.pastoOscuro, TONO.arena].map(RGB);
// terreno en corte: pasto con lomas suaves al fondo, capas a la vista por delante y, si hay mar, una playa que baja hasta el lecho
function suelo(tl, K, { x0, x1, z0, z1, arriba, capas, playa = Infinity }) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, baja = (x) => suave((x - playa) / 1.5);
  K.malla(terreno({
    ancho: x1 - x0, fondo: z1 - z0, radio: 0.35, bisel: 0.1, capas, semilla: 5, xs: Number.isFinite(playa) ? [0, 0.4, 0.8, 1.15, 1.5].map((d) => playa + d - cx) : [], zs: [-1.2 - cz],
    relieve: (x, z) => { const w = z + cz, q = baja(x + cx), lejos = suave((-1 - w) / 1.4) * (1 - q); return arriba - 0.95 * q + lejos * (0.3 + 0.32 * f1(x * 0.4, 3)) + 0.05 * q * f1(x * 1.4, w * 1.4); },
    tono: (x, z) => { const w = z + cz; return mezcla(mezcla(PASTO, PASTO2, Math.min(1, Math.max(0, 0.35 + 0.5 * f1(x * 0.5, w * 0.9) + 0.4 * suave((-1 - w) / 1.4)))), ARENA, suave((x + cx - playa + 0.35) / 0.4)); },
  }), { en: [cx, 0, cz], material: K.suelo(), padre: tl.raiz }).raycast = () => {};
}
// El yacimiento en el corte: una bóveda de roca dura guarda arriba el gas y debajo el petróleo, dentro de una roca con poros; más
// abajo, una veta de carbón en capas. Arriba, el balancín, con su tubo que baja hasta el petróleo. z: el frente del corte
const CX = 3.43, boveda = (x) => -2.42 - 0.475 * (1 - Math.cos(Math.PI * Math.min(1, Math.abs(x - CX) / 2.4)));
const Y_GAS = -2.93, Y_CRUDO = -3.34, manto = (x) => -4.2 + 0.07 * Math.sin(x * 0.9);
function yacimiento(tl, K, ySuelo, z) {
  const g = new THREE.Group(); tl.raiz.add(g);
  const ACERO = TONO.metalOscuro, zb = 0.05, x = CX - 0.1, pata = (a, b) => ({ geo: tubo([[...a, 0.05], [...b, 0.045]], 6, 1), tono: ACERO }), en = (geo, tono, dz) => ({ geo, tono, en: [0, 0, z + dz] });
  const banda = (alto, grueso, tono) => en(veta(-0.35, 7.5, (q) => manto(q) + alto, (q) => manto(q) + alto - grueso, 0.045, { n: 30, m: 3, cuña: 12 }), tono, 0.004);
  const poros = Array.from({ length: 34 }, (_, i) => [CX - 2.5 + azar(i, 21) * 5, -3.42 - azar(i, 22) * 0.33, 0.028 + azar(i, 23) * 0.03]).filter(([, y]) => y > -3.76);
  const burbujas = Array.from({ length: 16 }, (_, i) => { const px = CX - 1.05 + azar(i, 25) * 2.1; return [px, Y_GAS + 0.06 + azar(i, 26) * Math.max(0, boveda(px) - Y_GAS - 0.12), 0.025 + azar(i, 27) * 0.03]; });
  const tubos = [ySuelo - 0.1, -2.15, -2.72].map((y) => ({ geo: new THREE.CylinderGeometry(0.085, 0.085, 0.09, 10), tono: ACERO, en: [CX, y, z + 0.09] }));
  K.malla(unir([
    en(veta(CX - 2.9, CX + 2.9, (q) => boveda(q) + 0.02, () => -3.8, 0.03, { cuña: 7 }), '#B7A07E', 0), ...granos(poros, z + 0.03, '#8F7A5E'),
    en(veta(CX - 2.85, CX + 2.85, (q) => boveda(q) + 0.2, boveda, 0.05, { cuña: 9 }), '#5B534D', 0.02),
    en(veta(CX - 1.26, CX + 1.26, boveda, () => Y_GAS, 0.045), '#EADFB6', 0.025), ...granos(burbujas, z + 0.07, '#FBF7E6'),
    banda(0.24, 0.13, '#2C2B30'), banda(0.11, 0.05, '#7B6D5E'), banda(0.06, 0.14, '#35343A'), banda(-0.08, 0.045, '#7B6D5E'), banda(-0.125, 0.12, '#29282D'),
    { geo: tubo([[CX, ySuelo + 0.12, z - 0.02, 0.05], [CX, ySuelo - 0.12, z + 0.08, 0.05], [CX, -2.4, z + 0.09, 0.05], [CX, -3.16, z + 0.09, 0.05]], 8, 8), tono: TONO.metal }, ...tubos,
    { geo: bloque(1.3, 0.12, 0.62, 0.03), tono: TONO.hormigon, en: [x - 0.55, ySuelo + 0.06, zb] }, { geo: bloque(0.4, 0.3, 0.4, 0.05), tono: TONO.camion, en: [x - 1, ySuelo + 0.26, zb] }, { geo: bloque(0.24, 0.22, 0.24, 0.03), tono: ACERO, en: [CX, ySuelo + 0.1, z - 0.12] },
    ...[-0.85, -0.35].flatMap((a) => [0.2, -0.2].map((c) => pata([x + a, ySuelo + 0.1, zb + c], [x - 0.6, ySuelo + 0.95, zb]))),
    { geo: tubo([[x - 0.74, ySuelo + 0.42, zb + 0.17, 0.02], [x - 0.47, ySuelo + 0.42, zb + 0.17, 0.02]], 5, 1), tono: TONO.metal }, { geo: new THREE.TorusGeometry(0.13, 0.025, 5, 14), tono: TONO.metal, en: [x - 1, ySuelo + 0.5, zb + 0.2] },
    { geo: tubo([[CX, ySuelo + 0.14, z - 0.12, 0.02], [CX, ySuelo + 0.8, zb, 0.02]], 5, 1), tono: ACERO },
    { geo: tubo([[CX + 0.1, ySuelo + 0.08, z - 0.12, 0.035], [CX + 0.4, ySuelo + 0.07, 0.1, 0.035], [CX + 0.55, ySuelo + 0.07, -0.55, 0.035]], 6, 8), tono: TONO.metal }, // la cañería hacia la industria
  ]), { padre: g });
  const crudo = K.guardar(new THREE.MeshStandardMaterial({ color: '#1A130C', roughness: 0.12, metalness: 0.25, envMapIntensity: 1.6 }));
  K.malla(veta(CX - 2.28, CX + 2.28, (q) => Math.min(boveda(q), Y_GAS), () => Y_CRUDO, 0.06), { en: [0, 0, z + 0.03], padre: g, material: crudo });
  const viga = new THREE.Group(); viga.position.set(x - 0.6, ySuelo + 0.98, zb); g.add(viga);
  K.malla(unir([{ geo: bloque(1.35, 0.11, 0.13, 0.03), tono: TONO.naranjo, en: [0, 0, 0] }, { geo: bloque(0.15, 0.36, 0.15, 0.05), tono: TONO.naranjo, en: [0.69, -0.06, 0] }, { geo: bloque(0.26, 0.28, 0.2, 0.04), tono: ACERO, en: [-0.6, -0.04, 0] }]), { padre: viga });
  K.sombras([[x - 0.5, ySuelo + 0.025, zb, 0.9, 0.42]], g);
  // las líneas que unen cada nombre con su capa (solo cuando hay ancho para los tres nombres)
  const guias = K.malla(unir([[0.72, -2.78, 2.4], [0.72, -3.2, 1.75], [-0.72, manto(0), -0.12]].map(([a, y, b]) => ({ geo: tubo([[a, y, z + 0.12, 0.013], [b, y, z + 0.12, 0.013]], 5, 1), tono: '#F4EFE4' }))), { padre: g }); guias.raycast = () => {};
  // realce: el petróleo brilla un poco más; nada se sale del corte
  return { g, viga, guias, realce: (k) => crudo.emissive.setRGB(0.1 * k, 0.06 * k, 0.02 * k) };
}
// posición sobre una línea quebrada, k de 0 a 1
function enRuta(out, ruta, k) {
  const n = ruta.length - 1, x = Math.max(0, Math.min(0.9999, k)) * n, i = Math.floor(x), f = x - i;
  return out.set(ruta[i][0] + (ruta[i + 1][0] - ruta[i][0]) * f, ruta[i][1] + (ruta[i + 1][1] - ruta[i][1]) * f, 1.3);
}

/* ---------- ciclo del carbono ---------- */
// cambia: en qué molécula va nuestro átomo durante el paso ([modelo, rótulo]) · en: en qué parte del camino cambia (como en el nitrógeno)
const PASOS_C = [
  { t: 'Fotosíntesis', ruta: [[-2.05, 1.15], [-3.84, 1.4], [-5.89, 0.2]], cambia: [['co2', 'CO₂'], ['glucosa', 'glucosa']], en: [0.8], frase: 'La planta toma CO₂ del aire y con luz fabrica glucosa. El carbono queda en la planta.' },
  { t: 'Alimentación', ruta: [[-5.89, 0.2], [-4.1, 0.3], [-2.05, -0.7]], cambia: [['glucosa', 'glucosa']], en: [], frase: 'El animal come la planta: el carbono pasa a su cuerpo.' },
  { t: 'Respiración', ruta: [[-2.05, -0.7], [-1.54, 0.5], [-0.51, 1.15]], cambia: [['glucosa', 'glucosa'], ['co2', 'CO₂']], en: [0.2], frase: 'Al respirar, animales y plantas devuelven CO₂ al aire.' },
  { t: 'Restos y descomposición', ruta: [[-2.05, -0.7], [1.02, -1.35], [1.28, -0.2], [2.05, 1.15]], cambia: [['alanina', 'proteínas'], ['co2', 'CO₂']], en: [0.45], frase: 'Los restos quedan en el suelo; hongos y bacterias los descomponen y sale CO₂.' },
  { t: 'Millones de años', ruta: [[1.02, -1.35], [2.69, -1.75], [CX - 0.4, -2.75]], cambia: [['alanina', 'restos'], ['ch4', 'gas natural']], en: [0.7], frase: 'Una parte queda enterrada y, en millones de años, se vuelve petróleo, carbón o gas.' },
  { t: 'Combustión', ruta: [[CX, -2.75], [CX, -1.5], [5.0, -0.8], [5.93, 1.1], [4.4, 1.75]], cambia: [['ch4', 'gas natural'], ['co2', 'CO₂']], en: [0.55], frase: 'Al quemar esos combustibles, el carbono enterrado vuelve de golpe al aire como CO₂.' },
  { t: 'Intercambio con el mar', ruta: [[4.4, 1.75], [7.4, 1.3], [8.45, -0.6], [8.6, -2.35], [8.6, -2.35], [9.0, -0.6], [8.2, 1.5]], cambia: [['co2', 'CO₂']], en: [], frase: 'El mar disuelve parte del CO₂ del aire y también devuelve una parte. Después, el ciclo sigue.' },
];
const FICHAS_C = {
  plantas: ['Plantas y algas', 'Hacen <b>fotosíntesis</b>: 6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂. Son la puerta de entrada del carbono a los seres vivos.'],
  animales: ['Animales', 'Obtienen su carbono comiendo. Al <b>respirar</b> sacan energía de la glucosa y liberan CO₂.'],
  suelo: ['Descomponedores', 'Hongos y bacterias del suelo desarman los restos y devuelven CO₂ y nutrientes.'],
  fosil: ['Combustibles fósiles', 'Petróleo, carbón y gas natural guardan carbono de seres vivos de hace millones de años.'],
  industria: ['Industrias y vehículos', 'Al <b>quemar</b> combustibles fósiles sale CO₂. Es la principal causa de que hoy haya más CO₂ en el aire.'],
  mar: ['Mar', 'El mar disuelve parte del CO₂ del aire. Si disuelve mucho, el agua se vuelve un poco más ácida.'],
};

// Molécula en que viaja nuestro átomo: queda corrida para que su primer carbono esté en el centro. Ese carbono no se
// dibuja aquí, porque es siempre el mismo: el átomo marcado del viajero.
function companeros(guardar, k, escala) {
  const modelo = molecula(k, escala, false), at = especie(k).at, c = modelo.children[at.findIndex(([s]) => s === 'C')];
  modelo.position.copy(c.position).negate(); c.visible = false;
  // todo en una sola pieza: la glucosa son 24 átomos y sus enlaces
  const m = new THREE.Mesh(guardar(enUna(modelo)), matAtomos(guardar));
  m.userData.alto = Math.max(0.42, ...at.map((_, i) => modelo.children[i].position.y + modelo.children[i].scale.y - c.position.y));
  return m;
}

const DIR_C = v3(0, 0.2, 1);
function paisajeCarbono(app, fin) {
  return (tl, zona) => {
    const K = crearPaisaje(app); app.ambiente.usar(); // las olas
    const rep = reproductor({ pasos: PASOS_C.map((p) => ({ t: p.t, dur: 3.5 })), accion: { texto: 'Seguir un átomo', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    // lista de pasos: cada uno lleva al inicio de ese paso (en pausa) y se marca en cuál va
    const lista = h('ol', { class: 'plista' }, ...PASOS_C.map((p, i) => h('li', {}, h('button', { class: 'paso-ir', title: `Ir al paso ${i + 1}`, onclick: () => rep.ir(i) }, p.t))));
    zona.append(
      texto('Siga <b>un átomo de carbono</b> (el del aro amarillo) por el paisaje. No se crea ni se destruye: cambia de compañeros. Toque cada lugar para saber más.'),
      h('div', { 'data-dock': '' }, rep),
      h('div', { 'data-quedar': '' }, h('h3', {}, 'Pasos del ciclo'), lista),
      estado);

    const Y = -1.7, Z1 = 0.55, ARBOL = -5.89, VACA = -2.56, HONGOS = 1.15, FAB = 4.85;
    const C = campo(tl, K, { x0: -9.1, x1: 10.7, z0: -5.2, z1: Z1, arriba: Y, cuenca: { x: 8.45, rx: 1.95, rz: 3.9, hondo: 1.5 }, capas: [[-2.15, '#A98A60'], [-3, TONO.tierraHonda], [-3.92, '#8F7B66'], [-4.9, '#75685E']] });
    const cerca = (x, z, a, b, rx, rz) => Math.abs(x - a) < rx && Math.abs(z - b) < rz;
    sembrarCampo(tl, K, C, (x, z) => cerca(x, z, ARBOL, -0.9, 0.45, 0.4) || cerca(x, z, VACA, -0.35, 1.25, 0.45) || cerca(x, z, HONGOS, -0.35, 1.25, 0.6) || cerca(x, z, 2.9, 0.05, 1.3, 0.55) || cerca(x, z, 5, -0.9, 1.6, 1.15), {
      pinos: [[-8.3, -4.3, 0.62], [-7.3, -4.7, 0.5], [-3.9, -4.5, 0.55], [-3.1, -4.1, 0.42], [0.2, -4.6, 0.6], [1.1, -4.2, 0.45], [2.6, -4.7, 0.52], [6.3, -4.6, 0.5]] });
    const clics = crearClickeables(app);
    const tocar = (obj, id, punto, realce) => clics.agregar(obj, { nombre: FICHAS_C[id][0], alClic: () => app.ficha.mostrar({ titulo: FICHAS_C[id][0], html: `<p>${FICHAS_C[id][1]}</p>` }), punto, tam: 0.45, realce });
    const gArbol = figura(tl, K, arbol({ frondoso: true }), ARBOL, C.alto(ARBOL, -0.9), [1.1, 0.7], { z: -0.9 });
    tocar(gArbol, 'plantas', [0.7, 2.5, 1]);
    const gVaca = figura(tl, K, vaca(undefined, true), VACA, C.alto(VACA, -0.35), [1.25, 0.5], { z: -0.35, material: K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })) });
    tocar(gVaca, 'animales', [0.1, 1.75, 0.8]);
    const pose = gVaca.userData.malla.morphTargetInfluences;
    tocar(figura(tl, K, unir([{ geo: troncoCaido(), en: [-0.1, 0, -0.1], escala: 1.15 }, { geo: hongos(), en: [0.62, 0, 0.36], escala: 0.72 }, { geo: hongos({ lista: [[-0.12, 0.26, 0.14], [0.1, 0.36, 0.17]], sombrero: '#B98E5E', semilla: 5 }, false), en: [-1.1, 0, 0.34] }]), HONGOS, C.alto(HONGOS, -0.35), [1.2, 0.5], { z: -0.35 }), 'suelo', [0.75, 0.85, 0.5]);
    const pozo = yacimiento(tl, K, Y, Z1);
    tocar(pozo.g, 'fosil', [CX + 1.35, -3.12, Z1 + 0.3], pozo.realce);
    // la industria, atrás, con su estanque; por delante, el camino con un auto
    const fabG = fabrica(), boca = fabG.userData.boca.clone().add(v3(FAB, Y, -1.05));
    const fab = figura(tl, K, unir([{ geo: fabG }, { geo: bloque(2.5, 0.05, 0.66, 0.02), tono: '#7D7B79', en: [0.05, 0.02, 0.98] }, ...[-0.8, -0.2, 0.4, 1].map((x) => ({ geo: bloque(0.28, 0.012, 0.04, 0), tono: '#E9E4D6', en: [x - 0.05, 0.05, 1.2] })),
      { geo: auto({ tono: '#B4775F' }, false), en: [0.62, 0.045, 0.96], escala: 0.27 }, { geo: new THREE.CylinderGeometry(0.26, 0.26, 0.66, 16), tono: '#C3C7CC', en: [-1.42, 0.36, 0.1] }, { geo: new THREE.SphereGeometry(0.26, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2), tono: '#D3D6DA', en: [-1.42, 0.69, 0.1], escala: [1, 0.4, 1] }]), FAB, Y, [1.5, 0.8], { z: -1.05 });
    tocar(fab, 'industria', [-0.5, 1.75, 0.6]);
    const agua = mar(tl, K, C, { nivel: Y - 0.24 });
    tocar(agua.g, 'mar', [0.75, 0.28, 0], agua.realce);
    const humo = bocanadas(tl, app, 18);
    // el Sol y el aire: una franja de atmósfera donde circula el CO₂
    const SOL = v3(-8.25, 3.2, -0.6), solecito = K.malla(sol({ r: 0.42 }, false), { padre: tl.raiz, material: K.guardar(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })) }); solecito.raycast = () => {};
    const velo = K.velo({ ancho: 19.4, alto: 1.5, planos: [-0.7], tono: '#8FC1EA', opacidad: 0.34, padre: tl.raiz });
    const aire = moleculas(tl, 'co2', 7, 0.5, false, true); let subir = 0;
    const circular = (t) => { aire.lista.forEach((m, i) => { const q = (i / 7 + t * 0.006) % 1; m.position.set(-6.9 + 16.6 * q, 2.5 + subir + 0.16 * Math.sin(i * 2.3 + t * 0.5), -0.3); m.rotation.z = azar(i, 3) * 0.7 - 0.35 + 0.12 * Math.sin(t * 0.4 + i); m.scale.setScalar(asoma(q, 14, 14)); }); aire.seguir(); };
    // quién saca CO₂ del aire y quién lo devuelve
    const [F_PLANTA, F_ANIMAL, F_SUELO, F_INDUSTRIA, F_MAR] = [0, 1, 2, 3, 4];
    const fl = flechas(tl, [{ puntos: [[-8.0, 2.05, 0], [-7.95, 1.2, 0], [-7.45, 0.45, 0]] }, { puntos: [[-0.75, -0.35, 0], [-0.4, 0.5, 0], [-0.3, 1.95, 0]] }, { puntos: [[1.75, -0.55, 0], [2.0, 0.4, 0], [2.0, 1.95, 0]] }, { puntos: [[6.25, 0.9, 0], [6.55, 1.3, 0], [6.65, 2.0, 0]] }, { puntos: [[8.95, -1.6, 0], [9.1, 0.2, 0], [9.0, 1.95, 0]], doble: true }]);
    // rótulos de los lugares: bajan al mínimo legible y se apagan mientras el átomo viaja (vuelven al pausar)
    const lugares = [];
    const lugar = (t, { solo = '', prio = 2, lado, partida = false } = {}) => { const n = t.split('\n').length, s = rotulo(tl, t, 0, 0, { alto: 0.42 * n, prio, lado }); s.userData.minPx = n > 1 ? 50 : 23; s.userData.solo = solo; s.userData.partida = partida; lugares.push(s); return s; };
    // [letrero, lugar en pantalla ancha, lugar en celular vertical]. solo: 'amplia' (con lugar para todos) o 'chica' (celular, parado o acostado) · partida: solo antes de partir
    const L = [
      [lugar('CO₂ del aire\n(4 de cada 10.000 partículas)', { solo: 'amplia' }), [6.5, 3.45], [0, 0]], [lugar('CO₂ del aire', { solo: 'chica' }), [6.5, 3.4], [5.4, 4.45]], [lugar('Plantas'), [ARBOL, -2.05], [ARBOL, -2.2]], [lugar('Animales'), [VACA - 0.2, -2.05], [VACA, -2.2]],
      [lugar('Descomponedores'), [0.95, -2.05], [-0.9, -3.4]], [lugar('Gas, petróleo y carbón', { solo: 'chica' }), [-2.4, -3.35], [2.6, -5.5]], [lugar('Industria y autos'), [5.5, -2.05], [5.0, -2.2]], [lugar('Mar'), [8.45, -3.6], [9.2, -4.3]],
      ...[['Gas natural', 0.62, -2.78], ['Petróleo', 0.62, -3.2], ['Carbón', -0.82, manto(0)]].map(([t, x, y]) => [lugar(t, { solo: 'amplia', lado: 'der' }), [x, y], [x, y]]),
      ...[['fotosíntesis', -7.65, 1.55], ['respiración', -0.05, 0.15], ['descomposición', 2.2, 0.35], ['combustión', 6.8, 1.15], ['se disuelve y sale', 8.8, 0.3, 'der']].map(([t, x, y, lado = 'izq']) => [lugar(t, { solo: 'amplia', prio: 1, lado, partida: true }), [x, y], [x, y]]),
    ];
    const titulo = rotulo(tl, 'El ciclo del carbono', 0, 3.55, { prio: 3, extra: COLOR_FUERTE });
    L.push([titulo, [0, 3.6], [0, 5.65]]);
    let alta = false; const sobra = (s) => s.userData.solo === (!alta && !esBaja(app) ? 'chica' : 'amplia');
    const airear = (a) => { alta = a; subir = a ? 0.75 : 0; solecito.position.set(SOL.x, SOL.y + subir, SOL.z); velo.position.set(0.8, 1.85 + subir, 0); circular(reloj(app.ambiente.t)); };
    const cajaC = () => (esAlta(app) ? cajaDe(-9.3, -5.9, 10.9, 6) : cajaDe(-9.3, -4.95, 10.9, 4.05));
    const repartir = porForma(app, L, () => app.encuadrarLibre(cajaC(), DIR_C), airear); repartir();
    const viajero = new THREE.Group(); tl.raiz.add(viajero);
    viajero.add(atomo('C', 0.32));
    const modelos = { co2: companeros(tl.guardar, 'co2', 0.55), glucosa: companeros(tl.guardar, 'glucosa', 0.3), alanina: companeros(tl.guardar, 'alanina', 0.36), ch4: companeros(tl.guardar, 'ch4', 0.5) };
    Object.values(modelos).forEach((m) => viajero.add(m));
    const eViajero = rotulo(tl, 'nuestro átomo: CO₂', 0, 0, { prio: 3, z: 1.6 });
    tl.bola(0.42, tl.basico({ color: '#FFC21A', side: THREE.BackSide }), 0, 0, 0, viajero); // aro: solo se ve el borde
    // desde atrás, la tierra tapa los nombres del corte
    app.letreros.solidos = [{ caja: new THREE.Box3(v3(C.x0, -4.9, C.z0), v3(C.x1, Y - 0.12, Z1 - 0.12)), en: tl.raiz }];
    // lo que pasa en cada parada
    const co2 = minis(tl, 'co2', 10, 0.24), mota = motas(tl, 16), COPA = [[-6.6, 0.5, 0], [-5.9, 1.35, 0], [-5.2, 0.5, 0], [-6.1, 0.9, 0.1], [-5.5, 1.0, 0.1]], luz = rayos(tl, [SOL.x + 0.5, SOL.y - 0.35, 0], COPA, 15);
    const BRIZNA = [0.5, -0.7, 1.1, -0.2].map((a) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, a)));
    const MORRO = v3(VACA + 1.62, Y + 1.2, 0.05), enCurva = v3();
    const sigue = (i, q, r = 1) => { fl.curvas[i].getPoint(q, enCurva); return [enCurva.x, enCurva.y, 0.35, r * asoma(q)]; };
    const PARADAS = [
      { flecha: [F_PLANTA], co2: (i, t) => { if (i > 4) return null; const q = (t * 0.35 + i / 5) % 1, d = COPA[i]; return [-7.6 + i * 0.75 + (d[0] + 7.6 - i * 0.75) * q, 2.3 + (d[1] - 2.3) * q * q, 0.5, asoma(q)]; } }, // el CO₂ entra a la copa
      { flecha: [], tono: '#6F9A55', alto: 5, giro: (i) => BRIZNA[i % 4], mota: (i, t) => { if (i > 8) return null; const q = (t * 0.7 + i / 9) % 1; return [VACA + 1.0 + azar(i, 41) * 0.5 - 0.12 * q, Y + 0.05 + 0.38 * q, 0.1 + azar(i, 42) * 0.2, 0.016 * asoma(q)]; } }, // el pasto que se come
      { flecha: [F_PLANTA, F_ANIMAL], co2: (i, t) => { const q = (t * 0.28 + i / 10) % 1; return i < 6 ? [MORRO.x + 0.25 + 0.7 * q + 0.1 * Math.sin(i * 2 + t), MORRO.y + 2.5 * q * q + 0.25 * q, 0.35, asoma(q)] : [COPA[i - 6][0] + 0.25 * Math.sin(i + t), COPA[i - 6][1] + 0.3 + 1.3 * q, 0.5, asoma(q)]; },
        humo: (i, t) => { if (i > 4) return null; const q = (t * 0.55 + i / 5) % 1; return [MORRO.x + 0.05 + 0.5 * q, MORRO.y + 0.12 * q, 0.1, (0.05 + 0.16 * q) * asoma(q, 8, 3)]; } },
      { flecha: [F_SUELO], tono: '#7A5534', mota: (i, t) => { const q = (t * 0.4 + i / 16) % 1; return [HONGOS - 0.95 + azar(i, 43) * 1.9, Y + 0.25 - 1.0 * q * q - 0.1 * q, 0.25 + 0.42 * Math.min(1, q * 2.2), (0.035 + 0.02 * azar(i, 44)) * asoma(q)]; }, // los restos bajan desde los hongos a la tierra
        co2: (i, t) => (i > 4 ? null : sigue(F_SUELO, (t * 0.3 + i / 5) % 1)) },
      { flecha: [], tono: '#5E4630', mota: (i, t) => { const q = (t * 0.32 + i / 16) % 1, x0 = 0.6 + azar(i, 45) * 2.2; return [x0 + (CX - 1.6 + azar(i, 46) * 3 - x0) * q, Y - 0.15 + (Y_CRUDO + 0.12 - Y + 0.15) * q, Z1 + 0.17, (0.055 - 0.025 * q) * asoma(q)]; } }, // capa sobre capa, hasta la roca
      { flecha: [F_INDUSTRIA], tono: '#D9A441', mota: (i, t) => { if (i > 8) return null; const q = (t * 0.5 + i / 9) % 1; return [CX, -3.1 + (Y - 0.05 + 3.1) * q, Z1 + 0.19, 0.055 * asoma(q, 9, 9)]; }, // sube por el tubo
        co2: (i, t) => { if (i > 6) return null; const q = (t * 0.32 + i / 7) % 1; return [boca.x + 0.1 + 0.9 * q + 0.15 * Math.sin(i * 2 + t), boca.y + 0.15 + 1.5 * q, 0.2, asoma(q)]; },
        humo: (i, t) => { const auto_ = i > 13, n = auto_ ? 4 : 14, q = (t * (auto_ ? 0.7 : 0.4) + (auto_ ? i - 14 : i) / n) % 1, r = Math.min(1, q * 8, (1 - q) * 3); return auto_ ? [FAB + 0.02 - 0.55 * q, Y + 0.12 + 0.18 * q, 0.05, (0.05 + 0.13 * q) * r] : [boca.x + Math.sin(i * 2.4 + t) * 0.3 * q + 0.5 * q * q, boca.y + q * 1.7, boca.z, (0.16 + 0.42 * q) * r]; } },
      { flecha: [F_MAR], onda: true, co2: (i, t) => { // unas moléculas entran y quedan disueltas; otras salen (disolverse no hace burbujas)
        const q = (t * 0.26 + i / 10) % 1, baja = i % 2, k = baja ? 1 - q : q; return [(baja ? 7.75 : 9.2) + 0.3 * Math.sin(i * 1.7 + (k < 0.35 ? t * 0.6 : 0)), agua.nivel - 0.95 + 4.4 * k ** 1.25, 0.25, 0.9 * asoma(q)]; } },
    ];
    const animar = (e) => {
      const paso = e.nuevo ? null : PARADAS[e.paso], t = reloj(e.t), at = reloj(app.ambiente.t), viva = (f) => (f ? (i) => f(i, t) : () => null);
      co2.poner(paso ? viva(paso.co2) : (i) => { if (i > 5 || alta) return null; const q = (at * 0.09 + i * 0.17) % 1; return sigue(Math.min(i, 4), i === 5 ? 1 - q : q, 0.85); }); // sin viaje: un CO₂ recorre cada flecha
      if (paso && paso.tono) mota.teñir(paso.tono);
      mota.poner(viva(paso && paso.mota), paso && paso.alto, paso && paso.giro); humo.poner(viva(paso && paso.humo));
      const enLuz = !!paso && e.paso === 0; luz.poner((t * 0.45) % 1, enLuz, subir);
      gArbol.userData.malla.scale.setScalar(1 + (enLuz ? 0.018 * (0.5 - 0.5 * Math.cos(t * 3.2)) : 0));
      // la vaca respira siempre; en su parada baja la cabeza, pasta y la vuelve a subir
      const come = !!paso && e.paso === 1 ? Math.min(suave((e.k - 0.12) / 0.3), suave((1 - e.k) / 0.14)) : 0, a = Math.max(0, come - (come > 0.9 ? 0.07 * (0.5 + 0.5 * Math.sin(t * 9)) : 0));
      pose[0] = a < 0.5 ? a * 2 : 2 - 2 * a; pose[1] = a < 0.5 ? 0 : a * 2 - 1; pose[2] = 0.5 + 0.5 * Math.sin(paso && e.paso === 2 ? t * 3.4 : at * 1.5);
      if (!paso || !menosMovimiento()) pozo.viga.rotation.z = Math.sin(paso ? t * (e.paso === 5 ? 3 : 1.6) : at * 0.9) * 0.14;
      agua.mover(at, paso && paso.onda ? 0.4 + t : 0);
      fl.encender(paso ? paso.flecha : []); circular(at);
    };
    fin.decir('Apriete <b>Seguir un átomo</b> y mire por dónde pasa.');
    let listo = false, antes = -1, vis = 1, especieC = 'co2';
    app.extra.vida = { parte: 'ciclo', paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso), t: () => rep.estado().t, andando: () => rep.estado().andando, especie: () => especieC,
      rotulosLugares: () => lugares.filter((s) => !sobra(s) && !s.userData.partida).map((s) => (s.visible ? +s.material.opacity.toFixed(2) : 0)), pasos: PASOS_C.length,
      mar: () => { const b = new THREE.Box3(); agua.g.children.filter((o) => o.isMesh && !o.isInstancedMesh).forEach((o) => b.expandByObject(o)); return [b.min.toArray(), b.max.toArray()]; }, pose: () => [...pose] };
    return {
      dir: DIR_C,
      caja: cajaC,
      actualizar(dt, t) {
        repartir();
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const p = PASOS_C[e.nuevo ? 0 : e.paso];
        const k = e.nuevo ? 0 : enTramo(e.k, 0.08, 0.85);
        enRuta(viajero.position, p.ruta, k);
        const [especieAhora, nombre] = p.cambia[p.en.filter((u) => k >= u).length];
        especieC = especieAhora;
        Object.entries(modelos).forEach(([id, m]) => { m.visible = id === especieC; });
        escribir(tl, eViajero, `nuestro átomo: ${nombre}`);
        eViajero.position.set(Math.min(alta ? 6 : 8.6, viajero.position.x), viajero.position.y + modelos[especieC].userData.alto + 0.38, 1.6);
        animar(e);
        const paso = e.nuevo ? -1 : e.paso;
        if (paso !== antes) {
          antes = paso; escribir(tl, titulo, paso < 0 ? 'El ciclo del carbono' : `${paso + 1} de ${PASOS_C.length} · ${p.t}`);
          [...lista.children].forEach((li, i) => { if (i === paso) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); li.classList.toggle('ok', i < paso); });
        }
        // rótulos de lugares: se apagan en 0,3 s mientras viaja el átomo y vuelven al pausar
        vis += ((e.andando ? 0 : 1) - vis) * (menosMovimiento() ? 1 : 1 - Math.exp(-dt / 0.1));
        pozo.guias.visible = !alta && !esBaja(app);
        lugares.forEach((s) => { s.visible = vis > 0.03 && !sobra(s) && (e.nuevo || !s.userData.partida); s.material.opacity = vis; });
        ponerTexto(estado, e.nuevo ? 'El átomo parte dentro de una molécula de CO₂ del aire.' : p.frase);
        estado.hidden = false;
        clics.actualizar(dt, t);
        if (e.fin && !listo) { listo = true; fin.preguntar('saca'); }
        if (!e.fin && listo) { listo = false; fin.ocultar(); }
      },
      alTocar: (ray) => clics.alTocar(ray),
      alPasar: (ray) => clics.alPasar(ray),
      salir() { clics.limpiar(); app.ficha.ocultar(); app.ambiente.soltar(); K.dispose(); },
    };
  };
}

function aireCambia(app, fin) {
  return (tl, zona) => {
    const rep = reproductor({ pasos: [{ t: 'De 1750 a 2024', dur: 10 }], accion: { texto: 'Avanzar en el tiempo', icono: IC.play } });
    const graf = graficoVivo(app, { titulo: 'CO₂ en el aire', ejeX: 'año', ejeY: 'ppm', x: [1750, 2025], y: [250, 450], series: [{ nombre: 'CO₂', color: '#C8323C' }], unidad: 'ppm', decimales: 0, puedeExplorar: () => !rep.estado().andando });
    zona.append(
      texto('<b>ppm</b> = partes por millón: de cada millón de partículas de aire, cuántas son CO₂.'),
      h('div', { 'data-dock': '' }, rep),
      texto('Antes de 1958 el dato sale del aire atrapado en hielos antiguos; después, de mediciones directas (observatorio Mauna Loa, NOAA). Cifras redondeadas.', 'suave'));

    const borde = new THREE.LineSegments(tl.guardar(new THREE.EdgesGeometry(tl.guardar(new THREE.BoxGeometry(9.4, 5.2, 1)))), tl.guardar(new THREE.LineBasicMaterial({ color: '#8C9BB8' })));
    borde.raycast = () => {}; tl.raiz.add(borde);
    const orden = Array.from({ length: 45 }, (_, i) => i).sort((a, b) => azar(a, 5) - azar(b, 5));
    const aire = moleculas(tl, 'co2', 45, 0.3, false, true), mols = aire.lista;
    orden.forEach((c, i) => { mols[i].position.set(-4.1 + (c % 9) * 1.025, -1.95 + Math.floor(c / 9) * 0.975, 0); mols[i].rotation.z = azar(i, 7) * 6.28; });
    const titulo = rotulo(tl, ' ', 0, 3.2, { prio: 3, extra: COLOR_FUERTE });
    rotulo(tl, 'cada molécula dibujada = 10 ppm de CO₂', 0, -3.2, { prio: 3 });
    fin.decir('Apriete <b>Avanzar en el tiempo</b> y mire la caja de aire y el gráfico.');
    let listo = false;
    app.extra.vida = { parte: 'aire', anio: () => 1750 + 274 * rep.estado().t / rep.estado().total, moleculas: () => mols.filter((m) => m.visible).length };
    return {
      dir: v3(0, 0.05, 1),
      caja: () => cajaDe(-4.9, -3.6, 4.9, 3.6),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const anio = 1750 + 274 * (e.total ? e.t / e.total : 0), c = co2En(anio);
        graf.poner(anio, [c]);
        const n = Math.round(c / 10);
        mols.forEach((m, i) => { m.visible = i < n; });
        aire.seguir();
        escribir(tl, titulo, `Año ${Math.round(anio)} · ${Math.round(c)} ppm`);
        if (e.fin && !listo) { listo = true; fin.preguntar('extra'); }
        if (!e.fin && listo) { listo = false; fin.ocultar(); }
      },
      salir() { graf.quitar(); },
    };
  };
}

export function escenaCarbono(app, grupo) {
  app.limitarGiro(DIR_C, 40);
  const fin = cierre(app, 'vida/carbono', [
    { id: 'saca', q: '¿Qué proceso saca CO₂ del aire y lo guarda en la planta?', op: ['La fotosíntesis', 'La respiración', 'La combustión'], ok: 0,
      si: 'La fotosíntesis es la entrada del carbono a las cadenas alimentarias.', no: 'Mire el primer paso: ¿hacia dónde va el carbono?' },
    { id: 'extra', q: '¿De dónde viene sobre todo el carbono “extra” que hay hoy en el aire?', op: ['De quemar petróleo, carbón y gas (y de talar bosques)', 'De que ahora respiramos más', 'Del agujero de la capa de ozono'], ok: 0,
      si: 'Ese carbono llevaba millones de años enterrado. Con más CO₂ en el aire, vuelve más calor al suelo.', no: 'Piense en qué cambió desde 1750: las máquinas, las fábricas y los vehículos.' },
  ], { unaVez: true });
  const esc = conPartes(app, grupo, [['ciclo', 'El ciclo', paisajeCarbono(app, fin)], ['aire', 'El aire cambia', aireCambia(app, fin)]], { titulo: 'Ver' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}

/* ---------- ciclo del nitrógeno ---------- */
const PASOS_N = [
  { t: 'Fijación', ruta: [[-1.6, 2.4], [-3.0, 0.9], [-4.3, -1.5], [-2.6, -2.2]], cambia: [['n2', 'N₂'], ['nh4', 'NH₄⁺ amonio']], en: [0.7],
    frase: 'Bacterias de las raíces de porotos y lentejas (y los rayos) convierten el N₂ del aire en compuestos útiles.' },
  { t: 'Nitrificación', ruta: [[-2.6, -2.2], [-0.4, -2.3], [2.0, -2.2]], cambia: [['nh4', 'NH₄⁺ amonio'], ['no2m', 'NO₂⁻ nitrito'], ['no3', 'NO₃⁻ nitrato']], en: [0.4, 0.75],
    frase: 'Bacterias del suelo transforman el amonio en nitrito y después en nitrato.' },
  { t: 'Asimilación', ruta: [[2.0, -2.2], [-1.6, -2.4], [-4.1, -1.7], [-4.1, 0.7]], cambia: [['no3', 'NO₃⁻ nitrato'], [null, 'en proteínas y ADN']], en: [0.75],
    frase: 'La planta absorbe nitratos por las raíces y con ellos fabrica proteínas y ADN.' },
  { t: 'Consumo', ruta: [[-4.1, 0.7], [-2.2, 1.0], [0.2, 0.2]], cambia: [[null, 'en proteínas']], en: [],
    frase: 'El animal come la planta y usa esas moléculas para formar las suyas.' },
  { t: 'Descomposición', ruta: [[0.2, 0.2], [2.9, -0.2], [2.4, -1.9]], cambia: [[null, 'en los restos'], ['nh4', 'NH₄⁺ amonio']], en: [0.6],
    frase: 'Al morir o con los desechos, los descomponedores devuelven el nitrógeno al suelo como amonio.' },
  { t: 'Desnitrificación', ruta: [[2.4, -1.9], [3.9, -2.2], [4.4, -0.4], [2.6, 2.4]], cambia: [['no3', 'NO₃⁻ nitrato'], ['n2', 'N₂']], en: [0.45],
    frase: 'El amonio vuelve a pasar a nitrato; donde falta oxígeno, otras bacterias lo convierten en N₂, que regresa al aire.' },
];

export function escenaNitrogeno(app, grupo) {
  const DIR = [0, 0.13, 1], cajaN = () => (esAlta(app) ? cajaDe(-6.9, -5.1, 6.9, 4.7) : cajaDe(-6.9, -3.75, 6.9, 4.15));
  const tl = montar(app, grupo, cajaN(), DIR, 40);
  const fin = cierre(app, 'vida/nitrogeno', [
    { id: 'triple', q: 'El aire es 78 % N₂. ¿Por qué las plantas no lo usan directamente?', op: ['Sus dos átomos están unidos por un triple enlace muy difícil de romper', 'Porque en el aire hay muy poco', 'Porque es un veneno'], ok: 0,
      si: 'Romper ese enlace cuesta mucha energía; lo logran ciertas bacterias y los rayos.', no: 'Mire la molécula de N₂: cada varilla es un enlace, un par de electrones compartido. ¿Cuántas hay?' },
    { id: 'fija', q: '¿Quién convierte en la naturaleza casi todo el N₂ en compuestos útiles?', op: ['Bacterias, como las de las raíces de las legumbres', 'Las plantas solas', 'Los animales al respirar'], ok: 0,
      si: 'Por eso se rotan cultivos con porotos o lentejas: dejan nitrógeno en el suelo.', no: 'Mire el primer paso del ciclo.' },
  ], { unaVez: true });
  const rep = reproductor({ pasos: PASOS_N.map((p) => ({ t: p.t, dur: 4 })), accion: { texto: 'Seguir el nitrógeno', icono: IC.play } });
  const estado = h('p', { class: 'nota-estado', role: 'status' });
  app.panel.append(
    texto('Las proteínas y el ADN llevan <b>nitrógeno</b>. Siga su camino del aire a los seres vivos y de vuelta.'),
    h('div', { 'data-dock': '' }, rep), estado,
    texto('Los fertilizantes agregan nitratos al suelo. Si sobran, la lluvia los lleva a lagos y ríos y crecen demasiadas algas.', 'suave'));

  const Y = -0.8;
  const K = crearPaisaje(app);
  suelo(tl, K, { x0: -7, x1: 7, z0: -2.8, z1: 0.04, arriba: Y, capas: [[-1.3, TONO.tierraHonda], [-3, '#A98A60'], [-3.75, TONO.roca]] });
  // la planta crece justo en el borde del corte: se le ven las raíces y sus nódulos
  figura(tl, K, plantaKit({ alto: 1.95, hojas: 8, ancho: 1, raices: 1, nodulos: { tono: '#D99AA8', lugares: [[-0.3, -0.48, 0.16, 0.12], [-0.45, -0.74, 0.16, 0.13], [0.25, -0.6, 0.16, 0.12], [0.36, -0.86, 0.16, 0.12], [0.02, -0.92, 0.2, 0.13]] } }), -4.2, Y, [0.6, 0.3]);
  figura(tl, K, vaca(), -0.2, Y, [1.2, 0.5], { brillo: true, z: -0.75 });
  figura(tl, K, hongos(), 3.0, Y, [0.8, 0.4], { z: -0.5 });
  // bacterias del suelo: bastones con su cola, en dos grupos
  const baston = ([x, y], i) => { const a = azar(i, 2) * 3, C = Math.cos(a), S = Math.sin(a), cola = (k) => [x - C * (0.26 + k * 0.17) - S * (k % 2 ? 0.05 : -0.04), y - S * (0.26 + k * 0.17) + C * (k % 2 ? 0.05 : -0.04), 0.2, 0.02 - k * 0.004];
    return [{ geo: new THREE.CapsuleGeometry(0.12, 0.3, 4, 10), tono: '#8E6BBF', en: [x, y, 0.2], giro: [0, 0, a - Math.PI / 2] }, { geo: tubo([0, 1, 2, 3].map(cola), 4, 6), tono: '#B29AD3' }]; };
  const bacterias = [[[-0.9, -2.9], [0.2, -2.75], [1.1, -3.0]], [[4.6, -2.8], [5.3, -2.5], [4.2, -3.15]]].map((grupo_, j) => K.malla(unir(grupo_.flatMap((p, i) => baston(p, i + 3 * j))), { brillo: true, padre: tl.raiz }));
  const aire = moleculas(tl, 'n2', 4, 0.5, false);
  [[-3.6, 2.45], [-0.4, 2.3], [1.4, 2.2], [3.9, 2.45]].forEach(([x, y], i) => { aire.lista[i].position.set(x, y, 0); aire.lista[i].rotation.z = azar(i, 4) - 0.5; });
  aire.seguir();
  const L = [['N₂ del aire', 5.7, 2.4, 2, 5.4, 3.2], ['Nódulos con bacterias', -4.6, -2.3, 2, -4.2, -4.15], ['Animal', -0.45, 1.25, 1, -0.45, 1.35], ['Descomponedores', 3.3, 0.55, 2, 3.9, 0.65], ['Bacterias nitrificantes', 0.1, -3.45, 2, -0.2, -4.85], ['Bacterias desnitrificantes', 4.9, -3.45, 2, 3.5, -4.15]]
    .map(([t, x, y, prio, vx, vy]) => [rotulo(tl, t, x, y, { prio }), [x, y], [vx, vy]]);
  const titulo = rotulo(tl, 'El ciclo del nitrógeno', 0, 3.55, { prio: 3, extra: COLOR_FUERTE });
  L.push([titulo, [0, 3.8], [0, 4.3]]);
  const repartir = porForma(app, L, () => app.encuadrarLibre(cajaN(), v3(...DIR))); repartir();
  // el viajero cambia de compañeros: un modelo por cada especie
  const viajero = new THREE.Group(); tl.raiz.add(viajero);
  const modelos = {};
  for (const k of ['n2', 'nh4', 'no2m', 'no3']) { modelos[k] = molecula(k, 0.55, true); viajero.add(modelos[k]); }
  modelos.N = atomo('N', 0.36); viajero.add(modelos.N);
  const eViajero = rotulo(tl, 'N₂', 0, 0, { prio: 3, z: 1.6 });
  fin.decir('Apriete <b>Seguir el nitrógeno</b>. ¿En qué se va transformando?');
  let listo = false, antes = -1, especie = 'n2', espera = 0, segunda = false;
  app.extra.vida = { paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso), especie: () => especie };

  return {
    actualizar(dt) {
      repartir();
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      const p = PASOS_N[e.nuevo ? 0 : e.paso], k = e.nuevo ? 0 : enTramo(e.k, 0.06, 0.88);
      enRuta(viajero.position, p.ruta, k);
      const i = p.en.filter((u) => k >= u).length;
      const [mod, nombre] = p.cambia[i];
      especie = mod || 'N';
      Object.entries(modelos).forEach(([id, m]) => { m.visible = id === especie; });
      escribir(tl, eViajero, nombre);
      eViajero.position.set(viajero.position.x, viajero.position.y + 0.78, 1.6);
      bacterias.forEach((b, j) => { b.position.z = Math.sin((e.t || 0) * 3 + j) * 0.05; });
      const paso = e.nuevo ? -1 : e.paso;
      if (paso !== antes) { antes = paso; escribir(tl, titulo, paso < 0 ? 'El ciclo del nitrógeno' : `${paso + 1} de 6 · ${p.t}`); }
      ponerTexto(estado, e.nuevo ? 'Parte en el aire, como molécula N₂.' : p.frase);
      estado.hidden = false;
      // primero la pregunta del triple enlace; un rato después de acertarla, la otra
      if (e.fin) {
        if (!listo) { listo = true; segunda = false; espera = 0; fin.preguntar('triple'); }
        else if (!segunda && !app.anuncio.hayPregunta()) { espera += dt; if (espera > 0.5) { segunda = true; fin.preguntar('fija'); } }
      } else if (listo) { listo = false; fin.ocultar(); }
    },
    caja: cajaN,
    salir() { tl.salir(); K.dispose(); fin.quitar(); },
  };
}
