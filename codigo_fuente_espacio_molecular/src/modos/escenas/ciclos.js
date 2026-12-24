// OA 15 · Ciclos del carbono y del nitrógeno: un mismo átomo pasa del aire a los seres vivos, al suelo y vuelve.
// En el carbono hay además una segunda parte: cómo ha cambiado el CO₂ del aire desde 1750.
import * as THREE from 'three';
import { h, reproductor, ponerTexto, IC, menosMovimiento } from '../../ui.js';
import { crearPiezas } from '../../piezas.js';
import { texto, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { montar, atomo, molecula, enTramo, nube, azar } from './reac_comun.js';
import { especie } from './reac_datos.js';
import { rotulo, escribir, flecha, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { co2En } from './atomos_datos.js';

/* ---------- piezas del paisaje (Fase 10B: modelos hechos con piezas.js y microtex.js; P = crearPiezas(app) de la escena) ---------- */
const suelo = (tl, arriba, ancho = 14, x0 = 0) => {
  const alto = arriba + 3.75;
  tl.caja(ancho, alto, 1.4, tl.mat({ color: '#B8946A', roughness: 0.95 }), x0, arriba - alto / 2, -0.9);
  tl.caja(ancho, 0.16, 1.45, tl.mat({ color: '#5FA860', roughness: 0.9 }), x0, arriba, -0.9);
};
// árbol: tronco con vetas de madera, dos ramas y cuatro copas de distinto tamaño y verde
function arbol(tl, P, x, y) {
  const g = new THREE.Group(); g.position.set(x, y, 0); tl.raiz.add(g);
  const madera = P.mat.madera('#8A5A33');
  tl.cil(0.17, 1.55, madera, 0, 0.77, 0, g, { rb: 0.3 });
  tl.varilla(v3(0, 1.0, 0), v3(-0.55, 1.5, 0.05), 0.07, madera, g);
  tl.varilla(v3(0, 1.15, 0), v3(0.5, 1.65, -0.05), 0.065, madera, g);
  const verdes = ['#3E9B4F', '#2F8745', '#4FAE5C'].map((c) => tl.mat({ color: c, roughness: 0.85 }));
  [[0, 2.05, 0, 0.95, 0], [-0.78, 1.7, 0.1, 0.62, 1], [0.8, 1.78, -0.05, 0.68, 2], [0.1, 2.75, 0.05, 0.58, 1]].forEach(([a, b, z, r, k]) => tl.bola(r, verdes[k], a, b, z, g));
  g.add(P.contacto(0.95, 0.6));
  return g;
}
// animal (vaca): cuerpo y cabeza redondeados, hocico, ojos con brillo, orejas, cuernitos y cuatro patas apoyadas
function animal(tl, P, x, y) {
  const g = new THREE.Group(); g.position.set(x, y, 0); tl.raiz.add(g);
  const piel = P.mat.plastico('#F4F1EA'), mancha = P.mat.plastico('#4A3F38'), rosado = P.mat.plastico('#E8A9A0'), negro = P.mat.plastico('#15151A'), blanco = P.mat.plastico('#FFFFFF');
  const poner = (m, px, py, pz) => { m.position.set(px, py, pz); g.add(m); return m; };
  poner(P.caja(1.5, 0.82, 0.74, 0.3, piel), 0, 0.98, 0);
  [-1, 1].forEach((lado) => {
    tl.bola(1, mancha, -0.2, 1.12, lado * 0.33, g).scale.set(0.3, 0.2, 0.1);
    tl.bola(1, mancha, 0.35, 0.86, lado * 0.34, g).scale.set(0.2, 0.15, 0.08);
  });
  poner(P.caja(0.52, 0.5, 0.48, 0.16, piel), 0.98, 1.2, 0);
  poner(P.caja(0.3, 0.26, 0.4, 0.1, rosado), 1.27, 1.04, 0);
  [-1, 1].forEach((lado) => {
    tl.bola(0.035, negro, 1.43, 1.07, lado * 0.1, g);
    tl.bola(0.075, blanco, 1.14, 1.32, lado * 0.19, g); tl.bola(0.042, negro, 1.19, 1.32, lado * 0.2, g);
    tl.bola(1, rosado, 0.9, 1.5, lado * 0.3, g).scale.set(0.2, 0.08, 0.12);
    tl.cil(0.03, 0.2, blanco, 1.0, 1.52, lado * 0.15, g);
  });
  [-0.55, 0.55].forEach((px) => [-0.22, 0.22].forEach((pz) => { tl.cil(0.09, 0.62, piel, px, 0.31, pz, g); tl.cil(0.095, 0.09, negro, px, 0.045, pz, g); }));
  tl.varilla(v3(-0.75, 1.25, 0), v3(-0.88, 0.62, 0), 0.03, mancha, g);
  g.add(P.contacto(1.1, 0.5));
  return g;
}
function hongos(tl, x, y) {
  const g = new THREE.Group(); g.position.set(x, y, 0); tl.raiz.add(g);
  const tallo = tl.mat({ color: '#EFE3D0' }), somb = tl.mat({ color: '#C4623F' });
  [[-0.45, 0.45], [0.05, 0.62], [0.5, 0.36]].forEach(([dx, a]) => {
    tl.cil(0.08, a, tallo, dx, a / 2, 0, g);
    const s = tl.bola(1, somb, dx, a, 0, g); s.scale.set(0.3, 0.17, 0.3);
  });
  return g;
}
// pozo de petróleo: una bolsa de crudo brillante dentro de una capa de roca cortada y, arriba, una bomba con su tubo
function pozo(tl, P, x, ySuelo) {
  const g = new THREE.Group(); g.position.set(x, 0, 0); tl.raiz.add(g);
  const piedra = P.mat.plastico('#7A7064'), metal = P.mat.metal('#5B667A');
  const roca = P.caja(3.2, 1.3, 1.1, 0.14, piedra); roca.position.set(0, -2.75, 0.1); g.add(roca);
  const crudo = P.caja(2.3, 0.5, 0.5, 0.1, P.mat.agua('#1B1408')); crudo.position.set(0, -2.78, 0.42); g.add(crudo);
  tl.cil(0.05, 0.95, metal, -0.6, ySuelo - 0.5, 0.5, g);
  const base = P.caja(1.0, 0.14, 0.5, 0.05, metal); base.position.set(-0.6, ySuelo + 0.1, 0.5); g.add(base);
  tl.varilla(v3(-0.85, ySuelo + 0.16, 0.5), v3(-0.6, ySuelo + 0.95, 0.5), 0.045, metal, g);
  tl.varilla(v3(-0.35, ySuelo + 0.16, 0.5), v3(-0.6, ySuelo + 0.95, 0.5), 0.045, metal, g);
  const viga = new THREE.Group(); viga.position.set(-0.6, ySuelo + 0.95, 0.5); g.add(viga);
  const tablon = P.caja(1.4, 0.1, 0.12, 0.03, P.mat.plastico('#E0571F')); viga.add(tablon);
  tl.bola(0.11, metal, 0.7, -0.02, 0, viga);
  g.add(P.contacto(1.6, 0.6, ySuelo + 0.03));
  g.userData.viga = viga;
  return g;
}
// fábrica: galpón con techo, ventanas, puerta y chimenea; devuelve dónde sale el humo
function fabrica(tl, P, x, y) {
  const g = new THREE.Group(); g.position.set(x, y, 0); tl.raiz.add(g);
  const muro = P.mat.plastico('#8A93A3'), techo = P.mat.plastico('#5B667A');
  const poner = (m, px, py, pz) => { m.position.set(px, py, pz); g.add(m); return m; };
  poner(P.caja(2.0, 1.0, 0.9, 0.05, muro), 0, 0.5, 0);
  poner(P.caja(2.1, 0.14, 1.0, 0.04, techo), 0, 1.07, 0);
  poner(P.caja(0.55, 0.28, 0.9, 0.04, techo), -0.6, 1.28, 0);
  const vidrio = tl.mat({ color: '#CFE3F3', emissive: new THREE.Color('#CFE3F3'), emissiveIntensity: 0.18, roughness: 0.3 });
  [-0.6, 0, 0.6].forEach((px) => tl.caja(0.32, 0.26, 0.04, vidrio, px, 0.62, 0.46, g));
  tl.caja(0.4, 0.5, 0.04, tl.mat({ color: '#3A4458' }), -0.6, 0.25, 0.46, g);
  tl.cil(0.17, 1.5, muro, 0.62, 1.88, 0, g, { rb: 0.23 });
  tl.cil(0.22, 0.12, techo, 0.62, 2.65, 0, g);
  g.add(P.contacto(1.3, 0.7));
  g.userData.boca = v3(x + 0.62, y + 2.75, 0.1);
  return g;
}
// el mar apoyado en su lecho de arena (no flota): agua translúcida sobre un lecho más bajo que la tierra
function mar(tl, P, x, arriba) {
  const g = new THREE.Group(); g.position.set(x, 0, -0.9); tl.raiz.add(g);
  const lecho = P.caja(2.8, 1.15, 1.4, 0.1, P.mat.plastico('#D8C58E')); lecho.position.set(0, -3.175, 0); g.add(lecho);
  const agua = P.caja(2.8, 0.85, 1.4, 0.05, P.mat.agua('#3E8FD9')); agua.position.set(0, arriba - 0.45, 0); agua.renderOrder = 2; g.add(agua);
  [[-0.7, 0.3], [0.5, -0.2], [0.95, 0.35]].forEach(([a, b], i) => { const pe = tl.bola(0.16 + i * 0.03, tl.mat({ color: '#8E8579', roughness: 0.9 }), a, -2.52, b, g); pe.scale.y = 0.6; });
  const alga = tl.mat({ color: '#2E8B57' });
  [[-0.2, 0.15], [0.2, -0.25]].forEach(([a, b]) => tl.cil(0.035, 0.55, alga, a, -2.3, b, g));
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
function companeros(k, escala) {
  const g = molecula(k, escala, false), at = especie(k).at, c = g.children[at.findIndex(([s]) => s === 'C')];
  g.position.copy(c.position).negate(); c.visible = false;
  g.userData.alto = Math.max(0.42, ...at.map((_, i) => g.children[i].position.y + g.children[i].scale.y - c.position.y));
  return g;
}

function paisajeCarbono(app, fin) {
  return (tl, zona) => {
    const P = crearPiezas(app);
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
    suelo(tl, Y, 16, -1);   // la tierra llega de x = -9 a 7; más allá está el mar
    const clics = crearClickeables(app);
    const tocar = (obj, id, punto) => clics.agregar(obj, { nombre: FICHAS_C[id][0], alClic: () => app.ficha.mostrar({ titulo: FICHAS_C[id][0], html: `<p>${FICHAS_C[id][1]}</p>` }), punto, tam: 0.45 });
    tocar(arbol(tl, P, X(-4.6), Y), 'plantas', [0.7, 2.5, 1]);
    tocar(animal(tl, P, X(-2.0), Y), 'animales', [0.3, 1.75, 0.8]);
    tocar(hongos(tl, X(0.9), Y), 'suelo', [0.55, 0.85, 0.5]);
    const fosil = pozo(tl, P, X(2.6), Y);
    tocar(fosil, 'fosil', [0.9, -2.2, 0.9]);
    const fab = fabrica(tl, P, X(3.9), Y);
    tocar(fab, 'industria', [-0.6, 1.25, 0.6]);
    tocar(mar(tl, P, 8.45, Y), 'mar', [0.3, -1.2, 1]);
    const humo = nube(tl, 16, tl.mat({ color: '#9AA3B4', transparent: true, opacity: 0.7 }));
    // CO₂ quieto en el aire
    [[-3.3, 2.7], [-1.3, 2.6], [0.8, 2.68], [2.6, 2.6]].forEach(([x, y], i) => { const m = molecula('co2', 0.55, false); m.position.set(x, y, 0); m.rotation.z = azar(i, 3) * 2 - 1; tl.raiz.add(m); });
    const fl = flecha(tl, [8.2, -1.5, 0], [6.4, 1.9, 0], { doble: true });
    // rótulos de los lugares: bajan al mínimo legible y se apagan mientras el átomo viaja (vuelven al pausar)
    const lugares = [];
    const lugar = (t, x, y) => { const s = rotulo(tl, t, x, y, { alto: 0.42, prio: 2 }); s.userData.minPx = 23; lugares.push(s); return s; };
    lugar('CO₂ en el aire', 5.6, 2.55);
    lugar('Plantas', X(-4.6), -2.15);
    lugar('Animales', X(-2.0), -2.15);
    lugar('Descomponedores', X(0.9), -2.15);
    lugar('Petróleo, carbón y gas', X(2.6), -3.5);
    lugar('Industria y autos', X(3.9), -2.15);
    lugar('Mar', 8.45, -3.9);
    const titulo = rotulo(tl, 'El ciclo del carbono', 0, 3.55, { prio: 3, extra: COLOR_FUERTE });
    const viajero = new THREE.Group(); tl.raiz.add(viajero);
    viajero.add(atomo('C', 0.32));
    const modelos = { co2: companeros('co2', 0.55), glucosa: companeros('glucosa', 0.3), alanina: companeros('alanina', 0.36), ch4: companeros('ch4', 0.5) };
    Object.values(modelos).forEach((m) => viajero.add(m));
    const eViajero = rotulo(tl, 'nuestro átomo: CO₂', 0, 0, { prio: 3, z: 1.6 });
    P.sombrear(tl.raiz);
    tl.bola(0.42, tl.basico({ color: '#FFC21A', side: THREE.BackSide }), 0, 0, 0, viajero); // aro: solo se ve el borde
    fin.decir('Apriete <b>Seguir un átomo</b> y mire por dónde pasa.');
    let listo = false, antes = -1, vis = 1, especieC = 'co2';
    app.extra.vida = { parte: 'ciclo', paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso), t: () => rep.estado().t, andando: () => rep.estado().andando, especie: () => especieC,
      rotulosLugares: () => lugares.map((s) => (s.visible ? +s.material.opacity.toFixed(2) : 0)), pasos: PASOS_C.length };
    return {
      dir: v3(0, 0.08, 1),
      caja: () => cajaDe(-9.5, -4.1, 10, 4),
      actualizar(dt, t) {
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
        const reloj = mover && (e.andando || quema) ? e.t : 0;
        const nHumo = quema ? 16 : 9, boca = fab.userData.boca;
        humo.poner((i) => {
          if (i >= nHumo) return null;
          const q = mover ? (reloj * 0.45 + i / nHumo) % 1 : i / nHumo;
          return [boca.x + Math.sin(i * 2.4 + reloj) * 0.25 * q, boca.y + q * 1.5, boca.z, 0.1 + 0.16 * q * (1 - q) * 2];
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
      salir() { clics.limpiar(); app.ficha.ocultar(); P.dispose(); },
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
    const mols = orden.map((c, i) => {
      const m = molecula('co2', 0.3, false);
      m.position.set(-4.1 + (c % 9) * 1.025, -1.95 + Math.floor(c / 9) * 0.975, 0); m.rotation.z = azar(i, 7) * 6.28; tl.raiz.add(m);
      return m;
    });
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
        escribir(tl, titulo, `Año ${Math.round(anio)} · ${Math.round(c)} ppm`);
        if (e.fin && !listo) { listo = true; fin.preguntar('extra'); }
        if (!e.fin && listo) { listo = false; fin.ocultar(); }
      },
      salir() { graf.quitar(); },
    };
  };
}

export function escenaCarbono(app, grupo) {
  app.limitarGiro(v3(0, 0.08, 1), 40);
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
  const caja = cajaDe(-6.9, -3.75, 6.9, 3.9);
  const tl = montar(app, grupo, caja, [0, 0.08, 1], 40);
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
  suelo(tl, Y);
  const planta = new THREE.Group(); planta.position.set(-4.2, Y, 0); tl.raiz.add(planta);
  const verde = tl.mat({ color: '#3E9B4F' }), raiz = tl.mat({ color: '#EFE3D0' });
  tl.cil(0.09, 1.7, verde, 0, 0.85, 0, planta);
  [[-0.45, 0.8, 0.5], [0.45, 1.15, -0.5], [-0.4, 1.55, 0.4], [0, 1.9, 0]].forEach(([x, y, g]) => { const h_ = tl.bola(1, verde, x, y, 0, planta); h_.scale.set(0.46, 0.2, 0.24); h_.rotation.z = g; });
  const nodo = tl.mat({ color: '#F2A7B5' });
  [[[0, 0], [-0.5, -0.8]], [[0, 0], [0.4, -0.95]], [[0, -0.2], [0, -1.3]]].forEach(([a, b]) => tl.varilla(v3(a[0], a[1], 0.1), v3(b[0], b[1], 0.1), 0.035, raiz, planta));
  [[-0.3, -0.48], [-0.48, -0.78], [0.25, -0.6], [0.4, -0.95], [0, -0.9]].forEach(([x, y]) => tl.bola(0.12, nodo, x, y, 0.15, planta));
  const P = crearPiezas(app);
  animal(tl, P, -0.2, Y);
  hongos(tl, 3.0, Y);
  const bact = tl.mat({ color: '#8E6BBF', transparent: true, opacity: 0.85 });
  const bacterias = [[-0.9, -2.9], [0.2, -2.75], [1.1, -3.0], [4.6, -2.8], [5.3, -2.5], [4.2, -3.15]].map(([x, y], i) => { const b = tl.bola(1, bact, x, y, 0.2, tl.raiz); b.scale.set(0.3, 0.13, 0.13); b.rotation.z = azar(i, 2) * 3; return b; });
  [[-3.3, 2.3], [-0.4, 2.45], [1.4, 2.2], [3.9, 2.4]].forEach(([x, y], i) => { const m = molecula('n2', 0.5, false); m.position.set(x, y, 0); m.rotation.z = azar(i, 4) - 0.5; tl.raiz.add(m); });
  rotulo(tl, 'N₂ del aire', 5.7, 2.4, { prio: 2 });
  rotulo(tl, 'Nódulos con bacterias', -5.4, -3.0, { prio: 2 });
  rotulo(tl, 'Animal', 1.2, 0.95, { prio: 1 });
  rotulo(tl, 'Descomponedores', 4.6, 0.1, { prio: 2 });
  rotulo(tl, 'Bacterias nitrificantes', 0.1, -3.45, { prio: 2 });
  rotulo(tl, 'Bacterias desnitrificantes', 4.9, -3.45, { prio: 2 });
  const titulo = rotulo(tl, 'El ciclo del nitrógeno', 0, 3.55, { prio: 3, extra: COLOR_FUERTE });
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
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      const p = PASOS_N[e.nuevo ? 0 : e.paso], k = e.nuevo ? 0 : enTramo(e.k, 0.06, 0.88);
      enRuta(viajero.position, p.ruta, k);
      const i = p.en.filter((u) => k >= u).length;
      const [mod, nombre] = p.cambia[i];
      especie = mod || 'N';
      Object.entries(modelos).forEach(([id, m]) => { m.visible = id === especie; });
      escribir(tl, eViajero, nombre);
      eViajero.position.set(viajero.position.x, viajero.position.y + 0.78, 1.6);
      bacterias.forEach((b, j) => { b.position.z = 0.2 + Math.sin((e.t || 0) * 3 + j) * 0.05; });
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
    caja: () => caja,
    salir() { tl.salir(); P.dispose(); fin.quitar(); },
  };
}
