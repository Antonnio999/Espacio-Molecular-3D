// OA 15 · Ciclos del carbono y del nitrógeno: un mismo átomo pasa del aire a los seres vivos, al suelo y vuelve.
// En el carbono hay además una segunda parte: cómo ha cambiado el CO₂ del aire desde 1750.
import * as THREE from 'three';
import { h, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { montar, atomo, molecula, enTramo, nube, azar } from './reac_comun.js';
import { rotulo, escribir, flecha, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { co2En } from './atomos_datos.js';

/* ---------- piezas del paisaje ---------- */
const suelo = (tl, arriba) => {
  const alto = arriba + 3.75;
  tl.caja(14, alto, 1.4, tl.mat({ color: '#B8946A', roughness: 0.95 }), 0, arriba - alto / 2, -0.9);
  tl.caja(14, 0.16, 1.45, tl.mat({ color: '#5FA860', roughness: 0.9 }), 0, arriba, -0.9);
};
function arbol(tl, x, y) {
  const g = new THREE.Group(); g.position.set(x, y, 0); tl.raiz.add(g);
  tl.cil(0.2, 1.3, tl.mat({ color: '#7A5230' }), 0, 0.65, 0, g, { rb: 0.3 });
  const hoja = tl.mat({ color: '#3E9B4F', roughness: 0.8 });
  [[0, 1.9, 0.85], [-0.62, 1.55, 0.6], [0.65, 1.6, 0.62], [0.1, 2.4, 0.55]].forEach(([a, b, r]) => tl.bola(r, hoja, a, b, 0, g));
  return g;
}
function vaca(tl, x, y) {
  const g = new THREE.Group(); g.position.set(x, y, 0); tl.raiz.add(g);
  const piel = tl.mat({ color: '#F4F1EA' }), mancha = tl.mat({ color: '#4A3F38' });
  const c = tl.bola(1, piel, 0, 0.78, 0, g); c.scale.set(0.85, 0.5, 0.45);
  tl.bola(0.2, mancha, -0.2, 0.95, 0.34, g); tl.bola(0.15, mancha, 0.3, 0.68, 0.38, g);
  tl.bola(0.34, piel, 0.92, 1.15, 0, g);
  tl.bola(0.16, tl.mat({ color: '#E8A9A0' }), 1.18, 1.04, 0.12, g);
  [-0.55, -0.25, 0.3, 0.6].forEach((dx, i) => tl.cil(0.09, 0.62, mancha, dx, 0.3, i % 2 ? 0.2 : -0.2, g));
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
// posición sobre una línea quebrada, k de 0 a 1
function enRuta(out, ruta, k) {
  const n = ruta.length - 1, x = Math.max(0, Math.min(0.9999, k)) * n, i = Math.floor(x), f = x - i;
  return out.set(ruta[i][0] + (ruta[i + 1][0] - ruta[i][0]) * f, ruta[i][1] + (ruta[i + 1][1] - ruta[i][1]) * f, 1.3);
}

/* ---------- ciclo del carbono ---------- */
const PASOS_C = [
  { t: 'Fotosíntesis', ruta: [[-1.6, 2.3], [-3.4, 2.0], [-4.6, 0.2]], frase: 'La planta toma CO₂ del aire y con luz fabrica glucosa. El carbono queda en la planta.' },
  { t: 'Alimentación', ruta: [[-4.6, 0.2], [-3.2, 0.3], [-1.6, -0.7]], frase: 'El animal come la planta: el carbono pasa a su cuerpo.' },
  { t: 'Respiración', ruta: [[-1.6, -0.7], [-1.2, 1.1], [-0.4, 2.3]], frase: 'Al respirar, animales y plantas devuelven CO₂ al aire.' },
  { t: 'Restos y descomposición', ruta: [[-1.6, -0.7], [0.8, -1.35], [1.0, -0.2], [1.6, 2.3]], frase: 'Los restos quedan en el suelo; hongos y bacterias los descomponen y sale CO₂.' },
  { t: 'Millones de años', ruta: [[0.8, -1.35], [2.1, -1.55], [2.6, -2.75]], frase: 'Una parte queda enterrada y, en millones de años, se vuelve petróleo, carbón o gas.' },
  { t: 'Combustión', ruta: [[2.4, -2.8], [4.2, -1.2], [4.1, 0.9], [2.4, 2.3]], frase: 'Al quemar esos combustibles, el carbono enterrado vuelve de golpe al aire como CO₂.' },
];
const FICHAS_C = {
  plantas: ['Plantas y algas', 'Hacen <b>fotosíntesis</b>: 6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂. Son la puerta de entrada del carbono a los seres vivos.'],
  animales: ['Animales', 'Obtienen su carbono comiendo. Al <b>respirar</b> sacan energía de la glucosa y liberan CO₂.'],
  suelo: ['Descomponedores', 'Hongos y bacterias del suelo desarman los restos y devuelven CO₂ y nutrientes.'],
  fosil: ['Combustibles fósiles', 'Petróleo, carbón y gas natural guardan carbono de seres vivos de hace millones de años.'],
  industria: ['Industrias y vehículos', 'Al <b>quemar</b> combustibles fósiles sale CO₂. Es la principal causa de que hoy haya más CO₂ en el aire.'],
  mar: ['Mar', 'El mar disuelve parte del CO₂ del aire. Si disuelve mucho, el agua se vuelve un poco más ácida.'],
};

function paisajeCarbono(app, fin) {
  return (tl, zona) => {
    const rep = reproductor({ pasos: PASOS_C.map((p) => ({ t: p.t, dur: 3.5 })), accion: { texto: 'Seguir un átomo', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('Siga <b>un átomo de carbono</b> por el paisaje. No se crea ni se destruye: cambia de compañeros. Toque cada lugar para saber más.'),
      h('div', { 'data-dock': '' }, rep), estado);

    const Y = -1.7;
    suelo(tl, Y);
    const clics = crearClickeables(app);
    const tocar = (obj, id, punto) => clics.agregar(obj, { nombre: FICHAS_C[id][0], alClic: () => app.ficha.mostrar({ titulo: FICHAS_C[id][0], html: `<p>${FICHAS_C[id][1]}</p>` }), punto, tam: 0.45 });
    tocar(arbol(tl, -4.6, Y), 'plantas', [0.7, 2.5, 1]);
    tocar(vaca(tl, -1.8, Y), 'animales', [0.3, 1.65, 0.8]);
    tocar(hongos(tl, 0.9, Y), 'suelo', [0.55, 0.85, 0.5]);
    const fosil = new THREE.Group(); fosil.position.set(2.6, -2.75, 0.1); tl.raiz.add(fosil);
    const petroleo = tl.bola(1, tl.mat({ color: '#2B2622', roughness: 0.35 }), 0, 0, 0, fosil); petroleo.scale.set(1.3, 0.45, 0.5);
    tocar(fosil, 'fosil', [1.15, 0.35, 0.6]);
    const fab = new THREE.Group(); fab.position.set(4.1, Y, 0); tl.raiz.add(fab);
    const muro = tl.mat({ color: '#8A93A3' });
    tl.caja(1.5, 0.9, 0.8, muro, 0, 0.45, 0, fab); tl.cil(0.18, 1.5, muro, 0.45, 1.3, 0, fab); tl.cil(0.14, 1.1, muro, -0.05, 1.1, 0, fab);
    tocar(fab, 'industria', [-0.6, 1.15, 0.6]);
    const mar = new THREE.Group(); mar.position.set(6.15, Y - 0.45, 0); tl.raiz.add(mar);
    tl.caja(1.7, 0.95, 1.5, tl.mat({ color: '#3E8FD9', transparent: true, opacity: 0.85 }), 0, 0, -0.1, mar);
    tocar(mar, 'mar', [0.3, 0.75, 1]);
    const humo = nube(tl, 10, tl.mat({ color: '#9AA3B4', transparent: true, opacity: 0.7 }));
    // CO₂ quieto en el aire
    [[-2.6, 2.55], [-1.0, 2.15], [0.6, 2.6], [2.0, 2.15]].forEach(([x, y], i) => { const m = molecula('co2', 0.55, false); m.position.set(x, y, 0); m.rotation.z = azar(i, 3) * 2 - 1; tl.raiz.add(m); });
    const fl = flecha(tl, [5.95, -0.75, 0], [4.9, 1.9, 0], { doble: true });
    rotulo(tl, 'CO₂ en el aire', 4.3, 2.55, { prio: 2 });
    rotulo(tl, 'Plantas', -4.6, -2.15, { prio: 2 });
    rotulo(tl, 'Animales', -1.6, -2.15, { prio: 2 });
    rotulo(tl, 'Descomponedores', 0.6, -2.15, { prio: 2 });
    rotulo(tl, 'Petróleo, carbón y gas', 2.6, -3.4, { prio: 2 });
    rotulo(tl, 'Industria y autos', 4.0, -2.15, { prio: 2 });
    rotulo(tl, 'Mar', 6.15, -2.9, { prio: 2 });
    const titulo = rotulo(tl, 'El ciclo del carbono', 0, 3.55, { prio: 3, extra: COLOR_FUERTE });
    const viajero = atomo('C', 0.36); tl.raiz.add(viajero);
    const eViajero = rotulo(tl, 'nuestro átomo', 0, 0, { prio: 3, z: 1.6 });
    fin.decir('Apriete <b>Seguir un átomo</b> y mire por dónde pasa.');
    let listo = false, antes = -1;
    app.extra.vida = { parte: 'ciclo', paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso), t: () => rep.estado().t };
    return {
      dir: v3(0, 0.08, 1),
      caja: () => cajaDe(-6.9, -3.75, 7, 3.9),
      actualizar(dt, t) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const p = PASOS_C[e.nuevo ? 0 : e.paso];
        enRuta(viajero.position, p.ruta, e.nuevo ? 0 : enTramo(e.k, 0.08, 0.85));
        eViajero.position.set(viajero.position.x, viajero.position.y + 0.68, 1.6);
        const quema = !e.nuevo && e.paso === 5;
        humo.poner((i) => {
          if (!quema) return null;
          const q = (e.t * 0.45 + i / 10) % 1;
          return [4.55 + Math.sin(i * 2.4 + e.t) * 0.25 * q, 0.45 + q * 1.5, 0.3, 0.1 + 0.16 * q * (1 - q) * 2];
        });
        fl.encender(false);
        const paso = e.nuevo ? -1 : e.paso;
        if (paso !== antes) { antes = paso; escribir(tl, titulo, paso < 0 ? 'El ciclo del carbono' : `${paso + 1} de 6 · ${p.t}`); }
        ponerTexto(estado, e.nuevo ? 'El átomo parte dentro de una molécula de CO₂ del aire.' : p.frase);
        estado.hidden = false;
        clics.actualizar(dt, t);
        if (e.fin && !listo) { listo = true; fin.preguntar('saca'); }
        if (!e.fin && listo) { listo = false; fin.ocultar(); }
      },
      alTocar: (ray) => clics.alTocar(ray),
      alPasar: (ray) => clics.alPasar(ray),
      salir() { clics.limpiar(); app.ficha.ocultar(); },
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
      si: 'Ese carbono llevaba millones de años enterrado. Más CO₂ retiene más calor.', no: 'Piense en qué cambió desde 1750: las máquinas, las fábricas y los vehículos.' },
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
      si: 'Romper ese enlace cuesta mucha energía; lo logran ciertas bacterias y los rayos.', no: 'Mire la molécula de N₂: ¿cuántos palitos unen a sus átomos?' },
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
  vaca(tl, -0.2, Y);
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
    salir() { tl.salir(); fin.quitar(); },
  };
}
