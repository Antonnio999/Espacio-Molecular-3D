// OA 15 · Ciclo del carbono: un mismo átomo pasa del aire a los seres vivos, al suelo, al mar y vuelve.
// Hay además una segunda parte: cómo ha cambiado el CO₂ del aire desde 1750.
import * as THREE from 'three';
import { h, reproductor, ponerTexto, IC, menosMovimiento } from '../../ui.js';
import { TONO, crearPaisaje, arbol, vaca, hongos, troncoCaido, fabrica, auto, sol, bloque, tubo, unir } from '../../paisaje.js';
import { texto, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3, esAlta, esBaja, porForma } from './taller.js';
import { atomo, enTramo, azar } from './reac_comun.js';
import { moleculas, bocanadas } from './enjambre.js';
import { suave } from './util.js';
import { rotulo, escribir, COLOR_FUERTE } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { co2En } from './atomos_datos.js';
import { figura, campo, sembrarCampo, mar, veta, granos, flechas, minis, motas, rayos, asoma, reloj, enRuta, companeros } from './ciclos_piezas.js';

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
