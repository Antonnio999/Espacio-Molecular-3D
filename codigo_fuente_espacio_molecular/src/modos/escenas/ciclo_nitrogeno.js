// OA 15 · Ciclo del nitrógeno: un mismo átomo pasa del aire a las bacterias, a la planta, al animal, al suelo y vuelve al aire.
// Usa la misma maqueta que el ciclo del carbono (ciclos_piezas.js).
import * as THREE from 'three';
import { h, reproductor, ponerTexto, IC, menosMovimiento } from '../../ui.js';
import { crearPaisaje, vaca, hongos, troncoCaido, nube, mata, brote, planta as plantaKit, tubo, unir } from '../../paisaje.js';
import { texto, crearClickeables } from '../comun.js';
import { cierre, cajaDe, v3, esAlta, esBaja, porForma } from './taller.js';
import { montar, atomo, enTramo, azar } from './reac_comun.js';
import { moleculas } from './enjambre.js';
import { suave } from './util.js';
import { rotulo, escribir, COLOR_FUERTE } from './estequio_comun.js';
import { figura, campo, sembrarCampo, veta, granos, flechas, minis, motas, asoma, reloj, enRuta, companeros } from './ciclos_piezas.js';

const Y = -1.2, Z1 = 0.04, PLANTA = -4.2, VACA = 0.45, HONGOS = 3.6;
// cambia: en qué molécula va nuestro átomo durante el paso ([modelo, rótulo]) · en: en qué parte del camino cambia
const PASOS_N = [
  { t: 'Fijación', ruta: [[-1.9, 1.25], [-5.6, 1.4], [-5.8, -0.7], [-4.4, -2.0], [-2.5, -2.6]], cambia: [['n2', 'N₂'], ['nh4', 'NH₄⁺ amonio']], en: [0.75],
    frase: 'Bacterias de las raíces de porotos y lentejas (y los rayos) convierten el N₂ del aire en compuestos útiles.' },
  { t: 'Nitrificación', ruta: [[-2.5, -2.6], [-0.3, -2.75], [2.1, -2.6]], cambia: [['nh4', 'NH₄⁺ amonio'], ['no2m', 'NO₂⁻ nitrito'], ['no3', 'NO₃⁻ nitrato']], en: [0.4, 0.75],
    frase: 'Bacterias del suelo transforman el amonio en nitrito y después en nitrato.' },
  { t: 'Asimilación', ruta: [[2.1, -2.6], [-1.2, -3.2], [-4.2, -2.2], [-4.2, 0.5]], cambia: [['no3', 'NO₃⁻ nitrato'], ['N', 'en proteínas y ADN']], en: [0.75],
    frase: 'La planta absorbe nitratos por las raíces y con ellos fabrica proteínas y ADN.' },
  { t: 'Consumo', ruta: [[-4.2, 0.5], [-2.5, 1.0], [0.35, 0.1]], cambia: [['N', 'en proteínas']], en: [],
    frase: 'El animal come la planta y usa esas moléculas para formar las suyas.' },
  { t: 'Descomposición', ruta: [[0.35, 0.1], [2.5, 0.4], [3.5, -0.9], [2.5, -2.6]], cambia: [['N', 'en los restos'], ['nh4', 'NH₄⁺ amonio']], en: [0.72],
    frase: 'Al morir o con los desechos, los descomponedores devuelven el nitrógeno al suelo como amonio.' },
  { t: 'Desnitrificación', ruta: [[2.5, -2.6], [4.6, -2.9], [6.5, -2.75], [6.8, 0], [5.1, 1.3]], cambia: [['no3', 'NO₃⁻ nitrato'], ['n2', 'N₂']], en: [0.52],
    frase: 'El amonio vuelve a pasar a nitrato; donde falta oxígeno, otras bacterias lo convierten en N₂, que regresa al aire.' },
];
const FICHAS_N = {
  rayo: ['Rayos', 'Su energía también rompe moléculas de N₂. Se forman compuestos que la lluvia lleva al suelo como <b>nitratos</b>. Es una parte pequeña del total.'],
  nodulos: ['Nódulos de la raíz', 'Son bolitas en las raíces de porotos, lentejas y arvejas. Adentro viven bacterias que <b>fijan</b> el N₂ del aire; la planta les da azúcar a cambio.'],
  planta: ['Planta de poroto', 'Es una legumbre. Las plantas toman del suelo <b>nitratos</b> y amonio, y con ellos fabrican proteínas y ADN.'],
  animales: ['Animales', 'Obtienen su nitrógeno de las <b>proteínas</b> que comen. Una parte vuelve al suelo con la orina y el estiércol.'],
  suelo: ['Descomponedores', 'Hongos y bacterias desarman restos y desechos, y dejan el nitrógeno en el suelo como <b>amonio</b>.'],
  nitri: ['Bacterias nitrificantes', 'Viven en la tierra donde hay aire. Pasan el amonio a <b>nitrito</b> y después a <b>nitrato</b>.'],
  desni: ['Bacterias desnitrificantes', 'Viven donde casi no hay oxígeno, como un suelo empapado. Convierten el nitrato en <b>N₂</b>, que vuelve al aire.'],
};

/* ---------- lo que se ve bajo tierra ---------- */
// bacterias del suelo: bastones con su cola
const bacterias = (lista, tono, cola, semilla) => unir(lista.flatMap(([x, y], i) => {
  const a = azar(i + semilla, 2) * 3, C = Math.cos(a), S = Math.sin(a), pto = (k) => [x - C * (0.24 + k * 0.15) - S * (k % 2 ? 0.05 : -0.04), y - S * (0.24 + k * 0.15) + C * (k % 2 ? 0.05 : -0.04), 0, 0.02 - k * 0.004];
  return [{ geo: new THREE.CapsuleGeometry(0.115, 0.27, 4, 10), tono, en: [x, y, 0], giro: [0, 0, a - Math.PI / 2] }, { geo: tubo([0, 1, 2, 3].map(pto), 4, 6), tono: cola }];
}));
const NITRI = [[-1.35, -2.98], [-0.5, -2.72], [0.3, -3.02], [1.05, -2.74]], DESNI = [[5.75, -2.62], [6.75, -2.95], [7.55, -2.6], [6.3, -3.2]];
const NODULOS = [[-0.32, -0.52, 0.12], [-0.47, -0.8, 0.13], [0.27, -0.64, 0.12], [0.38, -0.93, 0.12], [0.03, -1.02, 0.13], [-0.22, -1.08, 0.1]];
// el suelo en detalle: poros con aire donde trabajan unas, y a la derecha un bolsón empapado y casi sin oxígeno
function subsuelo(tl, K) {
  const borde = (q) => -2.1 + 0.05 * Math.sin(q * 2.3), en = (geo, tono, dz) => ({ geo, tono, en: [0, 0, Z1 + dz] });
  const repartir = (n, x0, x1, y0, y1, q, s) => Array.from({ length: n }, (_, i) => [x0 + azar(i, s) * (x1 - x0), y0 + azar(i, s + 1) * (y1 - y0), q * (0.6 + 0.8 * azar(i, s + 2))]);
  const m = K.malla(unir([
    en(veta(4.95, 8.4, borde, () => -3.6, 0.035, { cuña: 5 }), '#737E80', 0.004),
    ...granos(repartir(26, 5.3, 8.1, -3.35, -2.3, 0.04, 51), Z1 + 0.035, '#9DBBD0'), // el agua que llena los poros
    ...granos(repartir(30, -8.2, 4.6, -3.6, -2.15, 0.045, 61), Z1, '#D2BC97'), // poros con aire
    ...granos(repartir(16, -8.2, 8.2, -4.55, -3.95, 0.08, 71), Z1, '#7C6E63'), // piedras de la roca
    ...granos(repartir(18, -8.2, 4.4, -1.8, -1.42, 0.035, 81), Z1, '#5E4632'), // humus
    { geo: tubo([[-2.75, -1.62, Z1, 0.02], [-2.5, -1.5, Z1 + 0.03, 0.045], [-2.2, -1.66, Z1 + 0.03, 0.05], [-1.9, -1.52, Z1 + 0.03, 0.045], [-1.65, -1.6, Z1, 0.02]], 7, 14), tono: '#B4877C' }, // una lombriz
  ]), { padre: tl.raiz }); m.raycast = () => {};
}
// el rayo: una cinta en zigzag, de la nube al suelo
function rayoGeo() {
  const L = [[0, 0, 0.09], [-0.24, -0.95, 0.085], [0.1, -1.05, 0.08], [-0.16, -2.05, 0.07], [0.14, -2.16, 0.06], [-0.06, -3.55, 0.004]], s = new THREE.Shape();
  L.forEach(([x, y, q], i) => (i ? s.lineTo(x + q, y) : s.moveTo(x + q, y))); [...L].reverse().forEach(([x, y, q]) => s.lineTo(x - q, y));
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
}

export function escenaNitrogeno(app, grupo) {
  const DIR = [0, 0.18, 1], cajaN = () => (esAlta(app) ? cajaDe(-8.9, -6, 8.9, 5.7) : cajaDe(-8.9, -4.8, 8.9, 4.05));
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
    texto('Las proteínas y el ADN llevan <b>nitrógeno</b>. Siga <b>un átomo</b> (el del aro amarillo) del aire a los seres vivos y de vuelta. Toque cada lugar para saber más.'),
    h('div', { 'data-dock': '' }, rep), estado,
    texto('Los fertilizantes agregan nitratos al suelo. Si sobran, la lluvia los lleva a lagos y ríos y crecen demasiadas algas.', 'suave'));

  const K = crearPaisaje(app); app.ambiente.usar();
  const C = campo(tl, K, { x0: -8.7, x1: 8.7, z0: -4.9, z1: Z1, arriba: Y, capas: [[-1.95, '#7F634B'], [-3.75, '#AC8E68'], [-4.7, '#8B7D72']], llano: -2.1, humedo: (x) => suave((x - 4.9) / 0.9) });
  const cerca = (x, z, a, b, rx, rz) => Math.abs(x - a) < rx && Math.abs(z - b) < rz;
  // el cultivo: hileras de porotos detrás de la planta grande y unas matas delante de la vaca
  const hilera = [[-6.9, -1.25], [-6.0, -1.3], [-5.1, -1.2], [-3.3, -1.3], [-6.4, -2.15], [-5.5, -2.2], [-4.6, -2.1], [-3.7, -2.2], [-2.8, -2.15], [-1.75, -0.75], [-2.35, -0.45], [-2.45, -1.15]];
  sembrarCampo(tl, K, C, (x, z) => cerca(x, z, PLANTA, 0, 0.5, 0.5) || cerca(x, z, VACA, -0.75, 1.25, 0.45) || cerca(x, z, HONGOS, -0.6, 1.25, 0.6) || hilera.some(([a, b]) => cerca(x, z, a, b, 0.3, 0.25)), {
    pinos: [[-7.6, -4.3, 0.55], [-1.4, -4.4, 0.6], [-0.6, -4.1, 0.42], [2.3, -4.5, 0.52], [3.2, -4.2, 0.62], [5.2, -4.5, 0.45], [8.0, -4.3, 0.55]], semilla: 21 });
  K.sembrar(brote(), hilera.map(([x, z], i) => [x, C.alto(x, z) - 0.02, z, 0.42 + 0.12 * azar(i, 31), azar(i, 32) * 6.3, i % 3 ? '#C2D3B2' : '#AEC49C']), tl.raiz);
  K.sembrar(mata(7, 4), Array.from({ length: 22 }, (_, i) => { const x = 5.6 + azar(i, 33) * 2.8, z = -0.35 - azar(i, 34) * 2.6, s = 0.5 + 0.4 * azar(i, 35); return [x, C.alto(x, z) - 0.02, z, [s * 0.62, s, s * 0.62], azar(i, 36) * 6.3, i % 2 ? '#DDE6C2' : '#C9D8B8']; }), tl.raiz); // juncos donde el suelo está empapado
  subsuelo(tl, K);

  const clics = crearClickeables(app);
  const tocar = (obj, id, punto, realce) => clics.agregar(obj, { nombre: FICHAS_N[id][0], alClic: () => app.ficha.mostrar({ titulo: FICHAS_N[id][0], html: `<p>${FICHAS_N[id][1]}</p>` }), punto, tam: 0.42, realce });
  const brillan = (tono, r = 0.45) => { const m = K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, emissive: tono, emissiveIntensity: 0 })); return { m, base: 0, realce: 0, poner(k) { m.emissiveIntensity = 0.5 * Math.max(k, this.realce); } }; };
  // la planta crece justo en el borde del corte: se le ven las raíces y sus nódulos
  const vainas = [[0.2, 0.95, 0.2, 0.5], [-0.24, 1.2, 0.16, -0.5], [0.16, 1.5, 0.14, 0.4]].map(([x, y, z, a]) => ({ geo: new THREE.CapsuleGeometry(0.045, 0.3, 3, 8), tono: '#93A968', en: [x, y, z], giro: [0.15, 0, a] }));
  const gPlanta = figura(tl, K, unir([{ geo: plantaKit({ alto: 2.05, hojas: 9, ancho: 1.05, raices: 1.12 }) }, ...vainas]), PLANTA, Y, [0.6, 0.3]);
  tocar(gPlanta, 'planta', [0.55, 1.75, 0.5]);
  const luzNodulo = brillan('#E08A9C'), gNodulos = new THREE.Group(); gNodulos.position.set(PLANTA, Y, 0); tl.raiz.add(gNodulos);
  const nodulos = K.malla(unir(NODULOS.map(([x, y, q]) => ({ geo: new THREE.SphereGeometry(q, 14, 10), tono: '#D99AA8', en: [x, y, 0.17] }))), { padre: gNodulos, material: luzNodulo.m });
  tocar(gNodulos, 'nodulos', [0.62, -0.75, 0.4], (k) => { luzNodulo.realce = k; });
  const gVaca = figura(tl, K, vaca(undefined, true), VACA, C.alto(VACA, -0.75), [1.25, 0.5], { z: -0.75, giro: Math.PI, material: K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 })) });
  tocar(gVaca, 'animales', [0.1, 1.75, 0.8]);
  const pose = gVaca.userData.malla.morphTargetInfluences;
  tocar(figura(tl, K, unir([{ geo: troncoCaido(), escala: 1.1 }, { geo: hongos(), en: [0.55, 0, 0.36], escala: 0.72 }, { geo: hongos({ lista: [[-0.12, 0.26, 0.14], [0.1, 0.36, 0.17]], sombrero: '#B98E5E', semilla: 5 }, false), en: [-0.85, 0, 0.34] }]), HONGOS, C.alto(HONGOS, -0.6), [1.15, 0.5], { z: -0.6 }), 'suelo', [0.65, 0.85, 0.5]);
  const grupos = [[NITRI, '#8E6BBF', '#B29AD3', 0, 'nitri', [1.45, -3.02, 0.5]], [DESNI, '#4C8C86', '#8DBDB6', 4, 'desni', [7.75, -2.95, 0.5]]].map(([lista, tono, cola, sem, id, punto]) => {
    const luz = brillan(tono), g = new THREE.Group(); tl.raiz.add(g);
    const m = K.malla(bacterias(lista, tono, cola, sem), { padre: g, material: luz.m, en: [0, 0, Z1 + 0.17] });
    tocar(g, id, punto, (k) => { luz.realce = k; }); return { m, luz };
  });
  // la tormenta y el aire: una franja de atmósfera donde circula el N₂
  const gNube = new THREE.Group(); tl.raiz.add(gNube);
  K.malla(nube({ claro: '#D3D8E1', oscuro: '#7F8A9C', escala: 0.42 }, false), { padre: gNube, en: [0, 0, -0.4] });
  const rayo = K.malla(rayoGeo(), { padre: gNube, en: [0.05, 0.06, -0.5], material: K.guardar(new THREE.MeshBasicMaterial({ color: '#F5B301', toneMapped: false })) }); rayo.raycast = () => {};
  tocar(gNube, 'rayo', [0.55, 0.05, 0.5]);
  const velo = K.velo({ ancho: 17.2, alto: 1.5, planos: [-0.7], tono: '#8FC1EA', opacidad: 0.34, padre: tl.raiz });
  const aire = moleculas(tl, 'n2', 8, 0.5, false, true); let subir = 0;
  const circular = (t) => { aire.lista.forEach((m, i) => { const q = (i / 8 + t * 0.006) % 1; m.position.set(-5.5 + 13.8 * q, 2.5 + subir + 0.16 * Math.sin(i * 2.3 + t * 0.5), -0.3); m.rotation.z = azar(i, 4) * 1.2 - 0.6 + 0.12 * Math.sin(t * 0.4 + i); m.scale.setScalar(asoma(q, 14, 14)); }); aire.seguir(); };
  const [F_FIJA, F_NITRI, F_RAIZ, F_COME, F_RESTOS, F_DESNI] = [0, 1, 2, 3, 4, 5];
  const fl = flechas(tl, [{ puntos: [[-5.75, 1.95, 0.35], [-5.95, 0, 0.35], [-5.0, -1.95, 0.35]] }, { puntos: [[-2.0, -2.35, 0.3], [-0.2, -2.2, 0.3], [1.65, -2.35, 0.3]] }, { puntos: [[1.6, -3.4, 0.3], [-0.7, -3.6, 0.3], [-2.75, -3.4, 0.3], [-3.75, -2.75, 0.3]] },
    { puntos: [[-3.05, 0.2, 0.2], [-2.45, 0.6, 0.2], [-1.75, 0.2, 0.2]] }, { puntos: [[1.85, 0.2, 0], [2.5, 0.5, 0], [3.0, -0.1, 0]] }, { puntos: [[6.8, -2.15, 0.35], [7.15, 0, 0.35], [6.95, 1.95, 0.35]] }]);

  // rótulos de los lugares: bajan al mínimo legible y se apagan mientras el átomo viaja (vuelven al pausar)
  const lugares = [];
  const lugar = (t, { solo = '', prio = 2, lado, partida = false } = {}) => { const n = t.split('\n').length, s = rotulo(tl, t, 0, 0, { alto: 0.42 * n, prio, lado }); s.userData.minPx = n > 1 ? 50 : 23; s.userData.solo = solo; s.userData.partida = partida; lugares.push(s); return s; };
  // [letrero, lugar en pantalla ancha, lugar en celular vertical]. solo: 'amplia' (con lugar para todos) o 'chica' (celular) · partida: solo antes de partir
  const L = [
    [lugar('N₂ del aire\n(78 de cada 100 partículas)', { solo: 'amplia' }), [5.4, 3.45], [0, 0]], [lugar('N₂ del aire', { solo: 'chica' }), [5.4, 3.4], [4.8, 4.45]],
    [lugar('Nódulos con bacterias'), [-5.6, -2.9], [-4.9, -2.95]], [lugar('Animales'), [VACA, -1.58], [VACA, -1.62]], [lugar('Descomponedores'), [HONGOS + 0.3, -1.58], [HONGOS + 0.9, -1.62]],
    [lugar('Bacterias nitrificantes'), [-0.2, -4.05], [-3.2, -4.25]], [lugar('Bacterias desnitrificantes'), [6.2, -4.05], [3.9, -5.3]],
    ...[['Rayo', -8.1, 0.6], ['fijación', -5.6, 0.1], ['amonio', -2.75, -2.05], ['nitratos', 2.6, -2.05], ['desnitrificación', 6.85, 0.55, 'der'], ['suelo empapado', 6.75, -1.6]].map(([t, x, y, lado = t === 'fijación' ? 'izq' : undefined]) => [lugar(t, { solo: 'amplia', prio: 1, lado, partida: true }), [x, y], [x, y]]),
  ];
  const titulo = rotulo(tl, 'El ciclo del nitrógeno', 0, 3.55, { prio: 3, extra: COLOR_FUERTE });
  L.push([titulo, [-0.6, 3.6], [0, 5.35]]);
  let alta = false; const sobra = (s) => s.userData.solo === (!alta && !esBaja(app) ? 'chica' : 'amplia');
  const airear = (a) => { alta = a; subir = a ? 0.75 : 0; gNube.position.set(-7.35, 2.35 + subir, 0); rayo.scale.y = 1 + subir / 3.55; velo.position.set(0.4, 1.85 + subir, 0); circular(reloj(app.ambiente.t)); };
  const repartir = porForma(app, L, () => app.encuadrarLibre(cajaN(), v3(...DIR)), airear); repartir();
  // desde atrás, la tierra tapa los nombres del corte
  app.letreros.solidos = [{ caja: new THREE.Box3(v3(C.x0, -4.7, C.z0), v3(C.x1, Y - 0.12, Z1 - 0.12)), en: tl.raiz }];

  // el viajero: nuestro átomo es siempre el mismo (con su aro) y cambia de compañeros
  const viajero = new THREE.Group(); tl.raiz.add(viajero);
  viajero.add(atomo('N', 0.32)); tl.bola(0.42, tl.basico({ color: '#FFC21A', side: THREE.BackSide }), 0, 0, 0, viajero);
  const modelos = { n2: companeros(tl.guardar, 'n2', 0.8, 'N', true), nh4: companeros(tl.guardar, 'nh4', 0.72, 'N', true), no2m: companeros(tl.guardar, 'no2m', 0.62, 'N', true), no3: companeros(tl.guardar, 'no3', 0.62, 'N', true), N: companeros(tl.guardar, 'alanina', 0.36, 'N') };
  Object.values(modelos).forEach((m) => viajero.add(m));
  const eViajero = rotulo(tl, 'N₂', 0, 0, { prio: 3, z: 1.6 });

  // lo que pasa en cada parada
  const mN2 = minis(tl, 'n2', 8, 0.3), mNH4 = minis(tl, 'nh4', 6, 0.27), mNO3 = minis(tl, 'no3', 8, 0.27), mota = motas(tl, 16), enCurva = v3(), zq = Z1 + 0.4;
  const sigue = (i, q, r = 1) => { fl.curvas[i].getPoint(q, enCurva); return [enCurva.x, enCurva.y, 0.5, r * asoma(q)]; };
  const PUNTAS = [[-0.5, -0.85], [0.42, -1.0], [0.05, -1.3], [0.68, -0.6]], BRIZNA = [0.5, -0.7, 1.1, -0.2].map((a) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0.3, 0, a)));
  const quietos = { nh4: (i) => (i > 2 ? null : [[-2.95, -2.42], [-2.4, -2.62], [-2.9, -2.95]][i].concat(zq - 0.2, 0.85)), no3: (i) => (i > 3 ? null : [[2.05, -2.62], [2.75, -2.5], [2.4, -3.2], [3.15, -3.05]][i].concat(zq - 0.2, 0.85)) };
  const PARADAS = [
    { flecha: [F_FIJA], rayo: true, nodulos: true, tono: '#4F93CF', alto: 4, // el N₂ baja hasta los nódulos y sale amonio; a la izquierda, el rayo y la lluvia
      mota: (i, t) => { const q = (t * 1.1 + azar(i, 41)) % 1; return [-8.25 + azar(i, 42) * 1.75, 2.35 + subir - (3.4 + subir) * q, -0.2 + 0.3 * azar(i, 43), 0.018 * asoma(q, 9, 9)]; },
      n2: (i, t) => (i > 4 ? null : sigue(F_FIJA, (t * 0.3 + i / 5) % 1)), nh4: (i, t) => { if (i > 3) return null; const q = (t * 0.32 + i / 4) % 1; return [PLANTA + 0.35 + 1.7 * q, -1.95 - 0.5 * q - 0.22 * (i % 2), zq, asoma(q)]; } },
    { flecha: [F_NITRI], activas: 0, // entra amonio, trabajan las bacterias y sale nitrato
      nh4: (i, t) => { if (i > 3) return null; const q = (t * 0.34 + i / 4) % 1, [x, y] = NITRI[(i * 2 + 1) % 4]; return [-2.7 + (x + 2.7) * q, -2.6 - 0.25 * (i % 2) + (y + 2.6 + 0.25 * (i % 2)) * q, zq, asoma(q)]; },
      no3: (i, t) => { if (i > 4) return null; const q = (t * 0.34 + i / 5) % 1, [x, y] = NITRI[i % 4]; return [x + (2.9 - x) * q, y + (-2.55 - 0.25 * (i % 3) - y) * q, zq, asoma(q)]; } },
    { flecha: [F_RAIZ], hojas: true, tono: '#9CCB6E', // las raíces toman nitrato y la savia lo sube
      no3: (i, t) => { const q = (t * 0.3 + i / 8) % 1, [x, y] = PUNTAS[i % 4], x0 = 1.9 - 1.6 * azar(i, 44), y0 = -2.7 - 0.6 * azar(i, 45); return [x0 + (PLANTA + x - x0) * q, y0 + (Y + y - y0) * q - 0.3 * Math.sin(q * Math.PI), zq, asoma(q)]; },
      mota: (i, t) => { const q = (t * 0.42 + i / 16) % 1; return [PLANTA + 0.05 * Math.sin(q * 9 + i), Y - 0.95 + 2.85 * q, 0.2, 0.042 * asoma(q)]; } },
    { flecha: [F_COME], come: true, tono: '#6F9A55', alto: 5, giro: (i) => BRIZNA[i % 4], mota: (i, t) => { if (i > 8) return null; const q = (t * 0.7 + i / 9) % 1; return [VACA - 1.05 - azar(i, 46) * 0.55 + 0.12 * q, Y + 0.05 + 0.42 * q, -0.45 + azar(i, 47) * 0.2, 0.016 * asoma(q)]; } },
    { flecha: [F_RESTOS], tono: '#7A5534', // los restos bajan a la tierra y queda amonio
      mota: (i, t) => { const q = (t * 0.4 + i / 16) % 1; return [HONGOS - 0.95 + azar(i, 48) * 1.9, Y + 0.25 - 1.0 * q * q - 0.1 * q, -0.1 + 0.4 * Math.min(1, q * 2.2), (0.035 + 0.02 * azar(i, 49)) * asoma(q)]; },
      nh4: (i, t) => { const q = (t * 0.3 + i / 6) % 1; return [HONGOS - 0.1 + azar(i, 50) * 1.1 - 0.4 * q, -1.95 - 1.0 * q, zq, asoma(q)]; } },
    { flecha: [F_DESNI], activas: 1, tono: '#E3F0F8', // llega nitrato al suelo empapado y sale N₂ hacia el aire
      no3: (i, t) => { if (i > 5) return null; const q = (t * 0.32 + i / 6) % 1, [x, y] = DESNI[i % 4]; return [3.0 + (x - 3.0) * q, -2.75 + (y + 2.75) * q, zq, asoma(q)]; },
      n2: (i, t) => sigue(F_DESNI, (t * 0.26 + i / 8) % 1),
      mota: (i, t) => { const q = (t * 0.45 + i / 16) % 1, [x, y] = DESNI[i % 4]; return [x + 0.12 * Math.sin(i * 2 + t * 2) + (6.85 - x) * q * 0.6, y + (Y - 0.05 - y) * q, Z1 + 0.3, 0.035 * asoma(q)]; } },
  ];
  const animar = (e) => {
    const paso = e.nuevo ? null : PARADAS[e.paso], t = reloj(e.t), at = reloj(app.ambiente.t), viva = (f, quieta) => (f ? (i) => f(i, t) : quieta || (() => null)), pulso = 0.5 - 0.5 * Math.cos(t * 3.2);
    mN2.poner(paso ? viva(paso.n2) : (i) => (i > 3 || alta ? null : sigue(i % 2 ? F_DESNI : F_FIJA, (at * 0.09 + i * 0.27) % 1, 0.9))); // sin viaje: un poco entra y un poco sale
    mNH4.poner(viva(paso && paso.nh4, quietos.nh4)); mNO3.poner(viva(paso && paso.no3, quietos.no3));
    if (paso && paso.tono) mota.teñir(paso.tono);
    mota.poner(viva(paso && paso.mota), paso && paso.alto, paso && paso.giro);
    luzNodulo.poner(paso && paso.nodulos ? 0.35 + 0.65 * pulso : 0); nodulos.scale.setScalar(1);
    gPlanta.userData.malla.scale.setScalar(1 + (paso && paso.hojas ? 0.014 * pulso : 0));
    rayo.visible = !paso || !!paso.rayo; rayo.scale.x = 1 + (paso ? 0.45 * pulso : 0);
    grupos.forEach(({ m, luz }, j) => { const activa = !!paso && paso.activas === j; luz.poner(activa ? 0.3 + 0.5 * pulso : 0); m.position.set(activa ? 0.05 * Math.sin(t * 5) : 0, (activa ? 0.04 : 0.02) * Math.sin(activa ? t * 7 : at * 1.2 + j), Z1 + 0.17); });
    // la vaca respira siempre; en su parada baja la cabeza, come y la vuelve a subir
    const come = paso && paso.come ? Math.min(suave((e.k - 0.12) / 0.3), suave((1 - e.k) / 0.14)) : 0, a = Math.max(0, come - (come > 0.9 ? 0.07 * (0.5 + 0.5 * Math.sin(t * 9)) : 0));
    pose[0] = a < 0.5 ? a * 2 : 2 - 2 * a; pose[1] = a < 0.5 ? 0 : a * 2 - 1; pose[2] = 0.5 + 0.5 * Math.sin(at * 1.5);
    fl.encender(paso ? paso.flecha : []); circular(at);
  };
  fin.decir('Apriete <b>Seguir el nitrógeno</b>. ¿En qué se va transformando?');
  let listo = false, antes = -1, especieN = 'n2', espera = 0, segunda = false, vis = 1;
  app.extra.vida = { paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso), especie: () => especieN, t: () => rep.estado().t, andando: () => rep.estado().andando, pasos: PASOS_N.length, pose: () => [...pose] };

  return {
    actualizar(dt, t) {
      repartir();
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      const p = PASOS_N[e.nuevo ? 0 : e.paso], k = e.nuevo ? 0 : enTramo(e.k, 0.06, 0.88);
      enRuta(viajero.position, p.ruta, k);
      const [mod, nombre] = p.cambia[p.en.filter((u) => k >= u).length];
      especieN = mod;
      Object.entries(modelos).forEach(([id, m]) => { m.visible = id === especieN; });
      escribir(tl, eViajero, nombre);
      eViajero.position.set(viajero.position.x, viajero.position.y + modelos[especieN].userData.alto + 0.38, 1.6);
      animar(e);
      const paso = e.nuevo ? -1 : e.paso;
      if (paso !== antes) { antes = paso; escribir(tl, titulo, paso < 0 ? 'El ciclo del nitrógeno' : `${paso + 1} de 6 · ${p.t}`); }
      vis += ((e.andando ? 0 : 1) - vis) * (menosMovimiento() ? 1 : 1 - Math.exp(-dt / 0.1));
      lugares.forEach((s) => { s.visible = vis > 0.03 && !sobra(s) && (e.nuevo || !s.userData.partida); s.material.opacity = vis; });
      ponerTexto(estado, e.nuevo ? 'Parte en el aire, como molécula N₂.' : p.frase);
      estado.hidden = false;
      clics.actualizar(dt, t);
      // primero la pregunta del triple enlace; un rato después de acertarla, la otra
      if (e.fin) {
        if (!listo) { listo = true; segunda = false; espera = 0; fin.preguntar('triple'); }
        else if (!segunda && !app.anuncio.hayPregunta()) { espera += dt; if (espera > 0.5) { segunda = true; fin.preguntar('fija'); } }
      } else if (listo) { listo = false; fin.ocultar(); }
    },
    caja: cajaN,
    alTocar: (ray) => clics.alTocar(ray),
    alPasar: (ray) => clics.alPasar(ray),
    salir() { clics.limpiar(); app.ficha.ocultar(); app.ambiente.soltar(); tl.salir(); K.dispose(); fin.quitar(); },
  };
}
