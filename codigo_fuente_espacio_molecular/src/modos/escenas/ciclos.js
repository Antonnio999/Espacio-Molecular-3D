// OA 15 · Ciclos del carbono y del nitrógeno: un mismo átomo pasa del aire a los seres vivos, al suelo y vuelve.
// En el carbono hay además una segunda parte: cómo ha cambiado el CO₂ del aire desde 1750.
import * as THREE from 'three';
import { h, reproductor, ponerTexto, IC, menosMovimiento } from '../../ui.js';
import { TONO, crearPaisaje, terreno, arbol, vaca, hongos, fabrica, planta as plantaKit, rocas, bloque, tubo, unir, ruido } from '../../paisaje.js';
import { texto, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3, esAlta, porForma } from './taller.js';
import { montar, atomo, molecula, enTramo, azar } from './reac_comun.js';
import { enUna, matAtomos, moleculas, bocanadas } from './enjambre.js';
import { suave } from './util.js';
import { especie } from './reac_datos.js';
import { rotulo, escribir, flecha, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { co2En } from './atomos_datos.js';

/* ---------- piezas del paisaje (K = crearPaisaje(app) de la escena) ---------- */
// una figura del kit en su propio grupo, con su sombra: el grupo es lo que se toca
function figura(tl, K, geo, x, y, [rx, rz], extra = {}) {
  const g = new THREE.Group(); g.position.set(x, y, extra.z || 0); tl.raiz.add(g);
  K.malla(geo, { padre: g, ...extra }); K.sombras([[0, 0.02, 0, rx, rz]], g);
  return g;
}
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
// mancha irregular en el corte del terreno: el petróleo o el gas dentro de su roca
function mancha(rx, ry, hondo, semilla) {
  const f = ruido(semilla), s = new THREE.Shape(), n = 26;
  for (let i = 0; i <= n; i++) { const a = (i % n) / n * Math.PI * 2, k = 1 + 0.16 * f(Math.cos(a) * 1.6, Math.sin(a) * 1.6 + 4); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * k, Math.sin(a) * ry * k); }
  return new THREE.ExtrudeGeometry(s, { depth: hondo, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1, steps: 1 });
}
// pozo de petróleo: la bomba arriba y, en el corte, su tubo, la roca porosa con gas y crudo y una veta de carbón. z: el frente del corte
function pozo(tl, K, x, ySuelo, z) {
  const g = new THREE.Group(); g.position.set(x, 0, 0); tl.raiz.add(g);
  const ACERO = TONO.metalOscuro, zb = 0.05, pata = (a, b) => ({ geo: tubo([[...a, 0.05], [...b, 0.045]], 6, 1), tono: ACERO });
  K.malla(unir([
    { geo: mancha(1.55, 0.6, 0.05, 3), tono: '#7D7163', en: [0, -2.78, z] }, { geo: mancha(0.95, 0.17, 0.05, 8), tono: '#D6CFBE', en: [0.1, -2.5, z + 0.05] },
    { geo: bloque(1.7, 0.13, 0.1, 0.04), tono: TONO.carbon, en: [-0.5, -3.52, z + 0.02], giro: [0, 0, 0.03] }, { geo: bloque(1.1, 0.11, 0.1, 0.04), tono: TONO.carbon, en: [1, -3.44, z + 0.02], giro: [0, 0, -0.04] },
    { geo: tubo([[0.1, ySuelo + 0.12, z + 0.02, 0.055], [0.1, -2.8, z + 0.07, 0.055]], 8, 1), tono: TONO.metal },
    { geo: bloque(1.3, 0.12, 0.62, 0.03), tono: TONO.hormigon, en: [-0.55, ySuelo + 0.06, zb] }, { geo: bloque(0.4, 0.3, 0.4, 0.05), tono: TONO.camion, en: [-1, ySuelo + 0.26, zb] }, { geo: bloque(0.24, 0.22, 0.24, 0.03), tono: ACERO, en: [0.1, ySuelo + 0.1, z - 0.12] },
    pata([-0.85, ySuelo + 0.1, zb + 0.2], [-0.6, ySuelo + 0.95, zb]), pata([-0.35, ySuelo + 0.1, zb + 0.2], [-0.6, ySuelo + 0.95, zb]), pata([-0.85, ySuelo + 0.1, zb - 0.2], [-0.6, ySuelo + 0.95, zb]), pata([-0.35, ySuelo + 0.1, zb - 0.2], [-0.6, ySuelo + 0.95, zb]),
    { geo: tubo([[0.1, ySuelo + 0.14, z - 0.12, 0.02], [0.1, ySuelo + 0.8, zb, 0.02]], 5, 1), tono: ACERO },
  ]), { padre: g });
  K.malla(mancha(1.15, 0.24, 0.07, 5), { en: [0, -2.86, z + 0.04], padre: g, material: K.guardar(new THREE.MeshStandardMaterial({ color: '#1B1408', roughness: 0.18 })) });
  const viga = new THREE.Group(); viga.position.set(-0.6, ySuelo + 0.98, zb); g.add(viga);
  K.malla(unir([{ geo: bloque(1.35, 0.11, 0.13, 0.03), tono: TONO.naranjo, en: [0, 0, 0] }, { geo: bloque(0.15, 0.36, 0.15, 0.05), tono: TONO.naranjo, en: [0.69, -0.06, 0] }, { geo: bloque(0.26, 0.28, 0.2, 0.04), tono: ACERO, en: [-0.6, -0.04, 0] }]), { padre: viga });
  K.sombras([[-0.5, ySuelo + 0.02, zb, 0.9, 0.42]], g);
  g.userData.viga = viga;
  return g;
}
// el mar sobre su lecho: el agua en corte, con olas arriba, y adentro piedras, algas y un par de peces
function mar(tl, K, x, arriba) {
  const g = new THREE.Group(); g.position.set(x, 0, -0.9); tl.raiz.add(g);
  const y = arriba - 0.2, AN = 3.1, FO = 2.7, cx = -0.15, cz = -0.02;
  const pez = (a, b, d, giro, tono) => [{ geo: new THREE.SphereGeometry(1, 10, 7), tono, en: [a, b, d], escala: [0.17, 0.085, 0.05] }, { geo: new THREE.ConeGeometry(0.085, 0.14, 4), tono, en: [a - 0.2 * giro, b, d], giro: [0, 0, giro > 0 ? -Math.PI / 2 : Math.PI / 2], escala: [1, 1, 0.4] }];
  const alga = (a, d, alto, c) => ({ geo: tubo([[a, arriba - 1, d, 0.05], [a + c, arriba - 1 + alto * 0.5, d, 0.04], [a - c * 0.4, arriba - 1 + alto, d, 0.012]], 5, 5), tono: TONO.hoja });
  K.malla(unir([{ geo: rocas({ lista: [[0.55, 1.05, 0.17, '#8E8579'], [0.85, 0.75, 0.11, '#A2998C'], [-0.35, 0.95, 0.12, '#8E8579']], semilla: 3 }), en: [0, arriba - 0.98, 0] }, alga(0.05, 1, 0.52, 0.06), alga(0.2, 0.85, 0.4, -0.05), alga(1.15, 1, 0.46, 0.05), ...pez(0.62, y - 0.28, 1.1, 1, TONO.naranjo), ...pez(1.05, y - 0.5, 0.8, -1, '#8FA0B5')]), { padre: g });
  const cuerpo = K.malla(bloque(AN, 1, FO, 0.03), { en: [cx, y - 0.5, cz], padre: g, material: K.guardar(new THREE.MeshStandardMaterial({ color: '#2E86C8', transparent: true, opacity: 0.42, roughness: 0.15, depthWrite: false })) }); cuerpo.renderOrder = 1;
  K.agua({ en: [cx, y + 0.01, cz], opacidad: 0.8, ola: 0.03, forma: { ancho: AN, fondo: FO, orilla: 0.3 }, padre: g }).renderOrder = 2;
  return g;
}
// posición sobre una línea quebrada, k de 0 a 1
function enRuta(out, ruta, k) {
  const n = ruta.length - 1, x = Math.max(0, Math.min(0.9999, k)) * n, i = Math.floor(x), f = x - i;
  return out.set(ruta[i][0] + (ruta[i + 1][0] - ruta[i][0]) * f, ruta[i][1] + (ruta[i + 1][1] - ruta[i][1]) * f, 1.3);
}

/* ---------- ciclo del carbono ---------- */
// Los lugares se reparten a lo ancho (SX estira las x del diseño original) para llenar el área libre.
const SX = 1.28;
// cambia: en qué molécula va nuestro átomo durante el paso ([modelo, rótulo]) · en: en qué parte del camino cambia (como en el nitrógeno)
const PASOS_C0 = [
  { t: 'Fotosíntesis', ruta: [[-1.6, 1.15], [-3.0, 1.4], [-4.6, 0.2]], cambia: [['co2', 'CO₂'], ['glucosa', 'glucosa']], en: [0.8], frase: 'La planta toma CO₂ del aire y con luz fabrica glucosa. El carbono queda en la planta.' },
  { t: 'Alimentación', ruta: [[-4.6, 0.2], [-3.2, 0.3], [-1.6, -0.7]], cambia: [['glucosa', 'glucosa']], en: [], frase: 'El animal come la planta: el carbono pasa a su cuerpo.' },
  { t: 'Respiración', ruta: [[-1.6, -0.7], [-1.2, 0.5], [-0.4, 1.15]], cambia: [['glucosa', 'glucosa'], ['co2', 'CO₂']], en: [0.2], frase: 'Al respirar, animales y plantas devuelven CO₂ al aire.' },
  { t: 'Restos y descomposición', ruta: [[-1.6, -0.7], [0.8, -1.35], [1.0, -0.2], [1.6, 1.15]], cambia: [['alanina', 'proteínas'], ['co2', 'CO₂']], en: [0.45], frase: 'Los restos quedan en el suelo; hongos y bacterias los descomponen y sale CO₂.' },
  { t: 'Millones de años', ruta: [[0.8, -1.35], [2.1, -1.55], [2.6, -2.75]], cambia: [['alanina', 'restos'], ['ch4', 'gas natural']], en: [0.7], frase: 'Una parte queda enterrada y, en millones de años, se vuelve petróleo, carbón o gas.' },
  { t: 'Combustión', ruta: [[2.4, -2.8], [4.2, -1.2], [4.1, 0.9], [2.4, 1.15]], cambia: [['ch4', 'gas natural'], ['co2', 'CO₂']], en: [0.5], frase: 'Al quemar esos combustibles, el carbono enterrado vuelve de golpe al aire como CO₂.' },
];
const PASOS_C = PASOS_C0.map((p) => ({ ...p, ruta: p.ruta.map(([x, y]) => [x * SX, y]) }));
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

    const Y = -1.7, X = (x) => x * SX;
    suelo(tl, K, { x0: -9.2, x1: 9.95, z0: -2.4, z1: 0.55, arriba: Y, playa: 6.2, capas: [[-2.2, '#A98A60'], [-3.2, TONO.tierraHonda], [-3.8, TONO.roca]] }); // la playa parte en 6,2: más allá está el mar
    const clics = crearClickeables(app);
    const tocar = (obj, id, punto) => clics.agregar(obj, { nombre: FICHAS_C[id][0], alClic: () => app.ficha.mostrar({ titulo: FICHAS_C[id][0], html: `<p>${FICHAS_C[id][1]}</p>` }), punto, tam: 0.45 });
    tocar(figura(tl, K, arbol(), X(-4.6), Y, [1, 0.6]), 'plantas', [0.7, 2.5, 1]);
    tocar(figura(tl, K, vaca(), X(-2.0), Y, [1.2, 0.5], { brillo: true }), 'animales', [0.3, 1.75, 0.8]);
    tocar(figura(tl, K, hongos(), X(0.9), Y, [0.8, 0.4]), 'suelo', [0.55, 0.85, 0.5]);
    const fosil = pozo(tl, K, X(2.6), Y, 0.55);
    tocar(fosil, 'fosil', [0.9, -2.2, 0.9]);
    const fabG = fabrica(), boca = fabG.userData.boca.clone().add(v3(X(3.9), Y, 0));
    const fab = figura(tl, K, fabG, X(3.9), Y, [1.5, 0.8]);
    tocar(fab, 'industria', [-0.6, 1.25, 0.6]);
    tocar(mar(tl, K, 8.45, Y), 'mar', [0.3, -1.2, 1]);
    const humo = bocanadas(tl, app, 14);
    // CO₂ quieto en el aire
    const aire = moleculas(tl, 'co2', 4, 0.55, false);
    const airear = (alta) => { // bajo el título, sin tocarlo
      [[-6.9, 2.75], [-4.3, 2.45], [0.9, 2.4], [3.2, 2.75]].forEach(([x, y], i) => { aire.lista[i].position.set(x, y + (alta ? 0.75 : 0), 0); aire.lista[i].rotation.z = azar(i, 3) * 0.7 - 0.35; });
      aire.seguir();
    };
    const fl = flecha(tl, [8.2, -1.5, 0], [6.4, 1.9, 0], { doble: true });
    // rótulos de los lugares: bajan al mínimo legible y se apagan mientras el átomo viaja (vuelven al pausar)
    const lugares = [];
    const lugar = (t, x, y) => { const s = rotulo(tl, t, x, y, { alto: 0.42, prio: 2 }); s.userData.minPx = 23; lugares.push(s); return s; };
    const L = [
      [lugar('CO₂ en el aire', 5.95, 2.6), [5.95, 2.6], [7.2, 3.5]], [lugar('Plantas', X(-4.6), -2.15), [X(-4.6), -2.15], [X(-4.6), -2.25]], [lugar('Animales', X(-2.0), -2.15), [X(-2.0), -2.15], [X(-2.0), -2.25]],
      [lugar('Descomponedores', 0.95, -2.15), [0.95, -2.15], [X(0.9), -3.05]], [lugar('Petróleo, carbón y gas', X(2.6), -3.9), [X(2.6), -3.9], [X(2.6), -4.5]], [lugar('Industria y autos', 5.4, -2.15), [5.4, -2.15], [5.4, -2.25]], [lugar('Mar', 8.45, -3.9), [8.45, -3.9], [8.6, -4.45]],
    ];
    const titulo = rotulo(tl, 'El ciclo del carbono', 0, 3.55, { prio: 3, extra: COLOR_FUERTE });
    L.push([titulo, [0, 3.55], [0, 4.6]]);
    const cajaC = () => (esAlta(app) ? cajaDe(-9.3, -4.9, 10, 5) : cajaDe(-9.5, -4.1, 10, 4)), DIR = v3(0, 0.13, 1);
    const repartir = porForma(app, L, () => app.encuadrarLibre(cajaC(), DIR), airear); repartir();
    const viajero = new THREE.Group(); tl.raiz.add(viajero);
    viajero.add(atomo('C', 0.32));
    const modelos = { co2: companeros(tl.guardar, 'co2', 0.55), glucosa: companeros(tl.guardar, 'glucosa', 0.3), alanina: companeros(tl.guardar, 'alanina', 0.36), ch4: companeros(tl.guardar, 'ch4', 0.5) };
    Object.values(modelos).forEach((m) => viajero.add(m));
    const eViajero = rotulo(tl, 'nuestro átomo: CO₂', 0, 0, { prio: 3, z: 1.6 });
    tl.bola(0.42, tl.basico({ color: '#FFC21A', side: THREE.BackSide }), 0, 0, 0, viajero); // aro: solo se ve el borde
    fin.decir('Apriete <b>Seguir un átomo</b> y mire por dónde pasa.');
    let listo = false, antes = -1, vis = 1, especieC = 'co2';
    app.extra.vida = { parte: 'ciclo', paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso), t: () => rep.estado().t, andando: () => rep.estado().andando, especie: () => especieC,
      rotulosLugares: () => lugares.map((s) => (s.visible ? +s.material.opacity.toFixed(2) : 0)), pasos: PASOS_C.length };
    return {
      dir: DIR,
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
        eViajero.position.set(viajero.position.x, viajero.position.y + modelos[especieC].userData.alto + 0.38, 1.6);
        const quema = !e.nuevo && e.paso === 5, mover = !menosMovimiento();
        // el humo corre solo mientras algo se mueve; en pausa y con «Movimiento reducido» queda quieto
        const reloj = mover ? e.t : 0;
        humo.poner((i) => {
          if (!quema) return null; // el humo sale solo mientras se quema
          const q = mover ? (reloj * 0.4 + i / 14) % 1 : i / 14;
          return [boca.x + Math.sin(i * 2.4 + reloj) * 0.3 * q + 0.5 * q * q, boca.y + q * 1.7, boca.z, (0.16 + 0.42 * q) * Math.min(1, q * 8, (1 - q) * 3)];
        });
        if (mover && e.andando) fosil.userData.viga.rotation.z = Math.sin(e.t * 2.2) * 0.14;
        fl.encender(false);
        const paso = e.nuevo ? -1 : e.paso;
        if (paso !== antes) {
          antes = paso; escribir(tl, titulo, paso < 0 ? 'El ciclo del carbono' : `${paso + 1} de 6 · ${p.t}`);
          [...lista.children].forEach((li, i) => { if (i === paso) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); li.classList.toggle('ok', i < paso); });
        }
        // rótulos de lugares: se apagan en 0,3 s mientras viaja el átomo y vuelven al pausar
        vis += ((e.andando ? 0 : 1) - vis) * (mover ? 1 - Math.exp(-dt / 0.1) : 1);
        lugares.forEach((s) => { s.visible = vis > 0.03; s.material.opacity = vis; });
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
  app.limitarGiro(v3(0, 0.13, 1), 40);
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
