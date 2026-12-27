// OA 17 · Combustión completa e incompleta: el mechero (con la loza fría que atrapa agua y hollín), el motor de un
// auto en cuatro tiempos (con y sin convertidor catalítico) y el calefactor en una pieza cerrada o ventilada.
import * as THREE from 'three';
import { h, seccion, segmentado, interruptor, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, lista } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { enTramo, reordenar, fuego, nube, azar, PASOS_ENLACES, relatoEnlaces } from './reac_comun.js';
import { moleculas } from './enjambre.js';
import { ecuacion } from './reac_datos.js';
import { vidrio } from './util.js';
import { mechero as mecheroKit, humo as humoDe, mesa, torno, juntar, cajita, manga, sombras } from '../../piezas.js';
import { unir } from '../../paisaje.js';
import { personaQuieta } from '../../personas.js';
import { fondo } from '../../sonido_app.js';

const AIRE = {
  mucho: { eq: 'completa', t: 'Combustión completa', color: ['#2458E6', '#4F8CFF', '#A9D4FF'], alto: 1.1, hollin: 0,
    lugares: { r: [[0.4, 0.2], [0.4, 1.7], [0.4, -1.3]], p: [[5.6, 0.2], [5.6, 1.7], [5.6, -1.3]] },
    que: 'Llama azul: hay oxígeno de sobra. Se forman CO₂ y agua.' },
  poco: { eq: 'incompleta', t: 'Combustión incompleta', color: ['#E8641C', '#FFB01F', '#FFE08A'], alto: 1.3, hollin: 0.35,
    lugares: { r: [[0, 1.2], [0, -0.6], [1.9, 1.7], [1.9, 0.2], [1.9, -1.3]], p: [[4.9, 1.2], [4.9, -0.6], [6.8, 2], [6.8, 0.8], [6.8, -0.4], [6.8, -1.6]] },
    que: 'Llama amarilla: falta oxígeno. Se forma monóxido de carbono (CO), que es venenoso, y algo de hollín.' },
  casi: { eq: 'hollin', t: 'Muy incompleta: hollín', color: ['#B83A12', '#E8761C', '#FFB347'], alto: 1.42, hollin: 1,
    lugares: { r: [[0.4, 0.9], [0.4, -0.9]], p: [[5.6, 1.7], [5.6, 0.2], [5.6, -1.3]] },
    que: 'Llama naranja que humea: casi no hay oxígeno. Queda carbono sin quemar (hollín).' },
};

function mechero(app, fin) {
  return (tl, zona) => {
    const PISO = -2.8, X = -4.6;
    mesa(tl, { ancho: 6, fondo: 3.2, alto: 0.28, x: X, y: PISO, apoyos: [[0, 0, 1]] });
    const metal = tl.mat({ color: '#8A93A3', metalness: 0.7, roughness: 0.3 });
    const quemador = mecheroKit(tl, { x: X, y: PISO, escala: 0.82, manguera: [[-0.85, 0.48, 0], [-1.35, 0.42, -0.1], [-1.9, 0.12, -0.35], [-2.6, 0.09, -0.7], [-3.4, 0.09, -1.1]] });
    const llama = fuego(tl, AIRE.mucho.color, X, quemador.boca + 0.06, 0, 1.1);
    // loza blanca y fría sobre la llama: junta gotas de agua y, si falta aire, hollín
    const loza = tl.mat({ color: '#F4F6FA', roughness: 0.35 });
    tl.malla(tl.guardar(torno([[0, 1.67], [0.9, 1.67], [1.4, 1.76], [1.52, 1.84], [1.53, 1.88], [1.48, 1.88], [1.36, 1.82], [0.88, 1.74], [0, 1.74]])), loza, X, 0, 0);
    tl.malla(tl.guardar(juntar([-0.14, 0.14].map((z) => [manga([[-1.35, 1.8, z * 0.5], [-1.9, 1.86, z], [-3, 1.86, z * 0.6]], 0.055, 8)]))), metal, X, 0, 0); // las pinzas que la sujetan
    const gotas = nube(tl, 18, tl.mat({ color: '#8FC4EE', roughness: 0.05, transparent: true, opacity: 0.9 }));
    const negro = tl.mat({ color: '#17181C', roughness: 1, transparent: true, opacity: 0.92 });
    const tizne = tl.cil(1, 0.03, negro, X, 1.655, 0);
    // humo con hollín: se abre por los dos lados de la loza
    const humos = [-1, 1].map((s) => humoDe(tl, { x: X + s * 1.6, y: 1.5, ancho: 0.5, alto: 1.9, r: 0.26, n: 9, semilla: 9 + s }));
    tl.cartel('Loza fría', 0.42, X, 2.3, 0.8);
    const aireT = tl.cartel('Entrada de aire abierta', 0.42, X, PISO - 0.66, 0.9);
    const titulo = tl.cartel(AIRE.mucho.t, 0.54, 3.1, 3.35, 0);
    const ec = tl.cartel(ecuacion('completa'), 0.54, 3.1, -3.05, 0);
    let elegido = 'mucho', reac = null, sub = null, t = 0, listo = false;
    const probadas = new Set();
    const rep = reproductor({ pasos: PASOS_ENLACES, accion: { texto: 'Reaccionar', icono: IC.play } });
    const que = h('p', { class: 'ptxt' }), relato = relatoEnlaces(fin);
    const poner = (id) => {
      elegido = id;
      const a = AIRE[id];
      llama.color(a.color);
      if (sub) tl.raiz.remove(sub);
      sub = new THREE.Group(); tl.raiz.add(sub);
      reac = reordenar(sub, a.eq, a.lugares, 0.72);
      tl.escribir(titulo, a.t); tl.escribir(ec, ecuacion(a.eq));
      tl.escribir(aireT, id === 'mucho' ? 'Entrada de aire abierta' : id === 'poco' ? 'Entrada de aire a medias' : 'Entrada de aire cerrada');
      quemador.aire({ mucho: 1, poco: 0.72, casi: 0 }[id]);
      ponerTexto(que, a.que);
      rep.reiniciar(); listo = false;
      relato.partir(`<b>${a.t}.</b> Apriete <b>Reaccionar</b> y mire qué moléculas se forman.`);
    };
    zona.append(
      texto('Una <b>combustión</b> necesita combustible (aquí metano, el gas natural), <b>oxígeno</b> y calor para partir. Cambie cuánto aire entra.'),
      seccion('Aire que entra', segmentado([['mucho', 'Mucho'], ['poco', 'Poco'], ['casi', 'Muy poco']], 'mucho', poner)),
      h('div', { 'data-dock': '' }, rep), que,
      texto('Se libera energía porque formar los enlaces del CO₂ y del H₂O entrega más de la que cuesta romper los del combustible y del O₂.'),
      texto('El <b>CO</b> no tiene color ni olor: por eso los artefactos a gas necesitan ventilación y mantención.', 'suave'));
    zona.querySelectorAll('.psec').forEach((s) => { s.dataset.rotulo = ''; });
    poner('mucho');
    app.extra.vida = { parte: 'mechero', aire: () => elegido, color: () => '#' + llama.mats[0].color.getHexString(), t: () => rep.estado().t };
    return {
      caja: () => cajaDe(-8, -3.8, 8.1, 3.8, 1.2),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        relato.seguir(e);
        reac.poner(e.total ? e.t / e.total : 0);
        const a = AIRE[elegido];
        llama.vivir(t, a.alto); fondo('llama', 0.4);
        gotas.poner((i) => [X + Math.cos(i * 2.4) * 1.15 * Math.sqrt(azar(i)), 1.65 - 0.04 * azar(i, 2), Math.sin(i * 2.4) * 1.15 * Math.sqrt(azar(i)) + 0.1, 0.06 + 0.06 * azar(i, 3)]);
        tizne.visible = a.hollin > 0; tizne.scale.x = tizne.scale.z = 0.5 + 0.8 * a.hollin;
        negro.opacity = 0.45 + 0.5 * a.hollin;
        humos.forEach((q, i) => q.vivir(t + i, a.hollin));
        if (e.fin && !listo) {
          listo = true; probadas.add(elegido);
          if (probadas.size >= 2) fin.preguntar('completa');
        }
      },
    };
  };
}

const TIEMPOS = [
  { t: 'Admisión', dur: 3, que: 'El pistón baja y entran aire (O₂ y N₂) y gasolina.' },
  { t: 'Compresión', dur: 3, que: 'El pistón sube y aprieta la mezcla.' },
  { t: 'Explosión', dur: 3, que: 'La chispa enciende la mezcla: los gases calientes empujan el pistón hacia abajo.' },
  { t: 'Escape', dur: 3.5, que: 'El pistón sube y saca los gases por el tubo de escape.' },
];

function motor(app, fin) {
  return (tl, zona) => {
    const X = -3.6, ARRIBA = 2.1, EJE = -2.9, RADIO = 1, BIELA = 2.9; // el cigüeñal gira parejo; la biela manda al pistón
    const acero = tl.mat({ color: '#9AA5B6', metalness: 0.6, roughness: 0.35 }), hierro = tl.mat({ color: '#6E7A8E', metalness: 0.45, roughness: 0.5 }), corteM = tl.mat({ color: '#C98A5E', roughness: 0.7 });
    // el motor cortado por la mitad: se ve la camisa por dentro y, en cobrizo, la cara del corte
    const media = (perfil, desde = Math.PI / 2) => new THREE.LatheGeometry(perfil.map(([x, y]) => new THREE.Vector2(x, y)), 28, desde, Math.PI);
    const aletas = []; for (let y = -1.55; y < 1.9; y += 0.36) aletas.push([1.86, y], [2.12, y + 0.04], [2.12, y + 0.14], [1.86, y + 0.18]);
    tl.malla(tl.guardar(juntar([
      [media([[1.62, ARRIBA], [1.62, -1.75], [1.86, -1.75], ...aletas, [1.86, ARRIBA]]), [0, 0, 0]],
      [cajita(3.9, 0.56, 1.9, 0.1), [0, ARRIBA + 0.28, -0.98]],
      [new THREE.CylinderGeometry(1.75, 1.75, 0.14, 36), [0, EJE + 0.1, -1.15], [Math.PI / 2, 0, 0]],
      [cajita(3.2, 0.9, 0.16, 0.05), [0, -1.75, -1.15]]])), hierro, X, 0, 0).material.side = THREE.DoubleSide;
    tl.malla(tl.guardar(juntar([...[-1, 1].map((s) => [new THREE.BoxGeometry(0.24, 3.85, 0.05), [s * 1.74, 0.175, 0]]), ...[[-1.62, 0.66], [0, 1.1], [1.62, 0.66]].map(([x, w]) => [new THREE.BoxGeometry(w, 0.5, 0.05), [x, ARRIBA + 0.28, -0.02]])])), corteM, X, 0, 0);
    // pistón con sus anillos, biela y cigüeñal con contrapesos
    const piston = tl.malla(tl.guardar(torno([[0, 0.42], [1.5, 0.42], [1.56, 0.37], [1.56, 0.28], [1.49, 0.28], [1.49, 0.2], [1.56, 0.2], [1.56, 0.12], [1.49, 0.12], [1.49, 0.04], [1.56, 0.04], [1.56, -0.42], [1.4, -0.42], [1.4, -0.3], [0, -0.3]].reverse())), acero, X, 0, 0);
    const biela = tl.malla(tl.guardar(juntar([[new THREE.CylinderGeometry(0.24, 0.24, 0.3, 20), [0, -0.1, 0], [Math.PI / 2, 0, 0]], [cajita(0.3, BIELA - 0.5, 0.18, 0.05), [0, -BIELA / 2, 0]], [new THREE.CylinderGeometry(0.36, 0.36, 0.3, 24), [0, -BIELA, 0], [Math.PI / 2, 0, 0]]])), tl.mat({ color: '#B4BDCB', metalness: 0.6, roughness: 0.35 }), X, 0, 0);
    const contrapeso = () => { const f = new THREE.Shape(); f.absarc(0, 0, 0.98, Math.PI * 1.02, Math.PI * 1.98, false); f.lineTo(0.3, 0.12); f.lineTo(-0.3, 0.12); return new THREE.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: false, curveSegments: 16 }); };
    const pesas = [-0.34, 0.34].flatMap((z) => [[cajita(0.52, RADIO + 0.3, 0.2, 0.06), [0, RADIO / 2, z]], [contrapeso(), [0, 0.12, z - 0.1]]]);
    const ciguenal = tl.malla(tl.guardar(juntar([...pesas, [new THREE.CylinderGeometry(0.2, 0.2, 0.9, 16), [0, RADIO, 0], [Math.PI / 2, 0, 0]], [new THREE.CylinderGeometry(0.28, 0.28, 0.9, 20), [0, 0, -0.85], [Math.PI / 2, 0, 0]], [new THREE.CylinderGeometry(0.28, 0.28, 0.25, 20), [0, 0, 0.52], [Math.PI / 2, 0, 0]]])), acero, X, EJE, 0);
    // válvulas: la de admisión abre en el tiempo 1 y la de escape, en el 4
    const geoValvula = tl.guardar(torno([[0, 0], [0.4, 0], [0.42, 0.06], [0.2, 0.2], [0.07, 0.36], [0.07, 1.15], [0.16, 1.15], [0.16, 1.24], [0, 1.24]], 20));
    const valvulas = [-0.82, 0.82].map((x) => tl.malla(geoValvula, acero, X + x, ARRIBA - 0.02, 0.1));
    tl.malla(tl.guardar(unir([{ geo: torno([[0, 0.9], [0.09, 0.9], [0.1, 0.6], [0.17, 0.56], [0.18, 0.22], [0.13, 0.16], [0, 0.16]].reverse(), 16), tono: '#F1EEE6' }, { geo: torno([[0, -0.08], [0.05, -0.08], [0.06, 0], [0.17, 0.02], [0.17, 0.2], [0.24, 0.22], [0.24, 0.34], [0, 0.34]], 16), tono: '#8A93A3' }, { geo: torno([[0, 0.88], [0.07, 0.88], [0.07, 1.04], [0, 1.04]], 12), tono: '#8A93A3' }])), tl.mat({ vertexColors: true, roughness: 0.4 }), X, ARRIBA + 0.02, 0.12); // la bujía
    const chispa = fuego(tl, ['#E8401C', '#FF8A1F', '#FFE08A'], X, ARRIBA - 0.75, 0.2, 0.9);
    // tubos y convertidor
    const ENTRA = v3(X - 0.82, ARRIBA - 0.25, 0.1), SALE = v3(X + 0.82, ARRIBA - 0.25, 0.1), TUBO_E = v3(X - 3.4, ARRIBA + 1.05, 0.3), TUBO_S = v3(1, 1.15, 0.3);
    // las moléculas van por dentro de los tubos, no en línea recta
    const rutaE = new THREE.CatmullRomCurve3([TUBO_E, v3(X - 2.5, ARRIBA + 0.82, 0.3), v3(X - 1.4, ARRIBA + 0.38, 0.3), ENTRA]), rutaS = new THREE.CatmullRomCurve3([SALE, v3(X + 1.5, ARRIBA + 0.3, 0.3), v3(X + 2.6, ARRIBA + 0.12, 0.3), v3(X + 3.7, 1.35, 0.3), TUBO_S]);
    tl.malla(tl.guardar(manga([[X - 0.95, ARRIBA + 0.3, 0], [X - 1.7, ARRIBA + 0.42, 0], [X - 2.5, ARRIBA + 0.82, 0], [X - 3.5, ARRIBA + 1.1, 0]], 0.26, 14)), tl.mat({ color: '#7FA7D9', roughness: 0.5, transparent: true, opacity: 0.55, depthWrite: false }), 0, 0, 0).renderOrder = 1;
    tl.malla(tl.guardar(juntar([[manga([[X + 0.95, ARRIBA + 0.3, 0], [X + 2, ARRIBA + 0.34, 0], [X + 3, ARRIBA - 0.1, 0], [X + 3.9, 1.25, 0], [1.1, 1.15, 0], [2.8, 1.15, 0], [5.1, 1.15, 0]], 0.24, 14, 60)]])), tl.mat({ color: '#7A8494', metalness: 0.5, roughness: 0.5 }), 0, 0, 0);
    // el convertidor: una carcasa de acero con el panal a la vista en el corte
    const conv = tl.malla(tl.guardar(unir([{ geo: torno([[0.25, -1.15], [0.62, -0.82], [0.62, 0.82], [0.25, 1.15]], 28), tono: '#A9B3C2', giro: [0, 0, Math.PI / 2] }, ...[-0.6, 0.6].map((x) => ({ geo: torno([[0.62, -0.05], [0.67, -0.05], [0.67, 0.05], [0.62, 0.05]], 28), tono: '#6E7A8E', en: [x, 0, 0], giro: [0, 0, Math.PI / 2] })),
      { geo: cajita(0.96, 0.56, 0.1, 0.04), tono: '#C9B27C', en: [0, 0, 0.59] }, ...Array.from({ length: 7 }, (_, i) => ({ geo: new THREE.BoxGeometry(0.025, 0.5, 0.02), tono: '#8C7747', en: [-0.39 + i * 0.13, 0, 0.65] })), ...[-0.15, 0, 0.15].map((y) => ({ geo: new THREE.BoxGeometry(0.9, 0.025, 0.02), tono: '#8C7747', en: [0, y, 0.65] }))])), tl.mat({ vertexColors: true, metalness: 0.35, roughness: 0.45 }), 1.9, 1.15, 0);
    const convT = tl.cartel('Convertidor catalítico', 0.42, 1.9, 2.15, 0.5);
    const salida = tl.cartel(' ', 0.46, 4.4, -0.1, 0.6);
    const tiempoT = tl.cartel(' ', 0.54, 2.6, 3.45, 0);
    tl.cartel('gasolina ≈ octano\n2 C₈H₁₈ + 25 O₂ → 16 CO₂ + 18 H₂O', 0.9, 3, -2.6, 0);
    // moléculas que viven dentro del cilindro: una malla por especie
    const especies = {}, POR = { o2: 6, n2: 10, c4h10: 2, co2: 6, h2o: 4, co: 2, no: 2 };
    for (const k in POR) especies[k] = { ...moleculas(tl, k, POR[k], 0.42, false, true), usadas: 0 };
    const meter = (k, n) => Array.from({ length: n }, (_, i) => { const m = especies[k].lista[especies[k].usadas++]; m.userData.i = i; return m; });
    const entran = [...meter('o2', 6), ...meter('n2', 4), ...meter('c4h10', 2)];
    const salen = [...meter('co2', 4), ...meter('h2o', 4), ...meter('n2', 4)];
    const sucios = [...meter('co', 2), ...meter('no', 2)];
    const limpios = [...meter('co2', 2), ...meter('n2', 2)];
    let conCat = true, t = 0, listo = false;
    const rep = reproductor({ pasos: TIEMPOS, accion: { texto: 'Arrancar', icono: IC.play } });
    const que = h('p', { class: 'ptxt' });
    zona.append(
      texto('El motor de un auto aprovecha una combustión muy rápida: los gases calientes <b>empujan un pistón</b>.'),
      h('div', { 'data-dock': '' }, rep, interruptor('Convertidor catalítico', true, (v) => { conCat = v; })), que,
      lista(['La combustión real no es perfecta: salen además <b>CO</b>, óxidos de nitrógeno (<b>NO</b>) y restos de gasolina.', 'El <b>convertidor catalítico</b> transforma buena parte de ellos en CO₂ y N₂.']),
      texto('La gasolina es una mezcla; las moléculas dibujadas son un ejemplo.', 'suave'));
    fin.decir('Apriete <b>Arrancar</b> y siga los cuatro tiempos del motor.');
    app.extra.vida = { parte: 'motor', piston: () => +piston.position.y.toFixed(2), cat: () => conCat, t: () => rep.estado().t };
    const dentro = (m, alto, i) => m.position.set(X + Math.cos(i * 2.4) * 1.05 * Math.sqrt(azar(i, 4)), alto, Math.sin(i * 2.4) * 0.9 * Math.sqrt(azar(i, 4)));
    return {
      caja: () => cajaDe(-7.6, -4.1, 7.2, 3.9, 1.2),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        const paso = e.paso, k = e.k;
        // el cigüeñal da media vuelta por tiempo: el pistón baja al admitir y al explotar, y sube al comprimir y al expulsar
        const giro = Math.PI * (paso + k), mx = Math.sin(giro) * RADIO, my = EJE + Math.cos(giro) * RADIO;
        const yP = my + Math.sqrt(BIELA * BIELA - mx * mx);
        piston.position.y = yP; ciguenal.rotation.z = -giro;
        biela.position.y = yP; biela.rotation.z = Math.asin(mx / BIELA);
        valvulas[0].position.y = ARRIBA - 0.02 - (e.nuevo ? 0 : paso === 0 ? 0.3 * Math.sin(Math.PI * k) : 0);
        valvulas[1].position.y = ARRIBA - 0.02 - (paso === 3 ? 0.3 * Math.sin(Math.PI * k) : 0);
        const techo = ARRIBA - 0.35, piso = yP + 0.65, medio = (i) => piso + (techo - piso) * azar(i, 6);
        entran.forEach((m, i) => {
          m.visible = !e.nuevo && (paso < 2 || (paso === 2 && k < 0.15));
          if (!m.visible) return;
          if (paso === 0) {
            const q = enTramo(k, i * 0.04, 0.55 + i * 0.04);
            const lugar = v3(X + (azar(i, 4) - 0.5) * 2, medio(i), (azar(i, 5) - 0.5) * 1.2);
            if (q < 0.55) rutaE.getPoint(q / 0.55, m.position); else m.position.copy(ENTRA).lerp(lugar, (q - 0.55) / 0.45);
          } else dentro(m, medio(i), i);
          m.rotation.z = t * 1.5 + i;
        });
        chispa.vivir(t, paso === 2 && !e.fin ? Math.max(0, 1 - Math.abs(k - 0.15) * 3.4) * 1.3 : 0);
        const hay = (paso === 2 && k >= 0.15) || paso === 3;
        const todo = [...salen, ...sucios];
        todo.forEach((m, i) => {
          m.visible = hay && !e.nuevo;
          if (!m.visible) return;
          if (paso === 2) dentro(m, medio(i), i);
          else {
            const q = enTramo(k, i * 0.035, 0.45 + i * 0.035);
            const boca = SALE;
            if (q < 0.45) { dentro(m, medio(i), i); m.position.lerp(boca, q / 0.45); }
            else rutaS.getPoint((q - 0.45) / 0.55, m.position);
            m.visible = q < 0.999;
          }
          m.rotation.z = t * 2 + i;
        });
        const cola = paso === 3 && !e.nuevo ? enTramo(k, 0.55, 1) : 0;
        const finales = conCat ? limpios : sucios;
        limpios.forEach((m) => { m.visible = false; });
        if (cola > 0) finales.forEach((m, i) => { m.visible = true; m.position.set(3.1 + 2.3 * cola + i * 0.55 - 0.8, 1.15 + (i % 2 ? 0.55 : -0.55) * cola, 0.3); });
        for (const k in especies) especies[k].seguir();
        conv.visible = convT.visible = conCat;
        salida.visible = paso === 3 && k > 0.6;
        tl.escribir(salida, conCat ? 'Salen: CO₂, H₂O y N₂' : 'Salen: CO₂, H₂O, N₂, CO y NO');
        tl.escribir(tiempoT, e.nuevo ? 'Motor detenido' : `Tiempo ${paso + 1}: ${TIEMPOS[paso].t}`);
        ponerTexto(que, e.nuevo ? 'Cuatro tiempos que se repiten miles de veces por minuto.' : TIEMPOS[paso].que);
        if (e.fin && !listo) { listo = true; fin.preguntar('motor'); }
        if (!e.fin) listo = false;
      },
    };
  };
}

function calefactor(app, fin) {
  return (tl, zona) => {
    const PISO = -2.8;
    // la pieza: piso, muro con guardapolvo, marco de la ventana y la estufa sin encender, todo en una malla
    const caja = (w, a, d, tono, x, y, z) => ({ geo: cajita(w, a, d, 0.04), tono, en: [x, y, z] }), MADERA = '#8A6547', LATA = '#5F6B7E';
    tl.malla(tl.guardar(unir([caja(10.4, 0.2, 2.8, '#C39C6B', -1.6, PISO - 0.1, 0), caja(10.4, 5.6, 0.16, '#E4DDCD', -1.6, 0, -1.4), caja(10.4, 0.28, 0.08, '#C9BFA9', -1.6, PISO + 0.14, -1.3),
      ...[[-4.6, 1.75, 2.94, 0.14], [-4.6, -0.35, 2.94, 0.14], [-6, 0.7, 0.14, 2.2], [-3.2, 0.7, 0.14, 2.2]].map(([x, y, w, al]) => caja(w, al, 0.16, MADERA, x, y, -1.2)),
      caja(1.7, 1.75, 0.8, LATA, -0.4, PISO + 1.0, -0.45), caja(1.84, 0.12, 0.92, '#4A5568', -0.4, PISO + 1.92, -0.42), caja(1.44, 0.94, 0.05, '#39424F', -0.4, PISO + 0.95, -0.04),
      ...[-1.1, 0.3].flatMap((x) => [-0.75, -0.15].map((z) => caja(0.14, 0.14, 0.14, '#39424F', x, PISO + 0.07, z))), { geo: new THREE.CylinderGeometry(0.09, 0.09, 0.08, 14), tono: '#D5DBE5', en: [0.27, PISO + 1.6, -0.02], giro: [Math.PI / 2, 0, 0] },
      ...[-0.42, -0.21, 0, 0.21, 0.42].map((dx) => ({ geo: new THREE.CylinderGeometry(0.022, 0.022, 0.92, 6), tono: '#C3CAD4', en: [-0.4 + dx * 1.45, PISO + 0.95, 0.12] }))])), tl.mat({ vertexColors: true, roughness: 0.75 }));
    sombras(tl, PISO, [[-0.4, -0.4, 1, 0.55], [2.95, -0.2, 0.45, 0.32], [1.75, 0.14, 0.45, 0.32]]);
    // ventana: una hoja se desliza al abrirla
    const marco = tl.mat({ color: MADERA, roughness: 0.8 }), cielo = tl.mat({ color: '#9FD3F5', emissive: new THREE.Color('#5FA8D8'), emissiveIntensity: 0.25 });
    tl.caja(2.6, 2, 0.1, cielo, -4.6, 0.7, -1.28);
    const hojaM = tl.guardar(vidrio()); hojaM.opacity = 0.55;
    const hoja = new THREE.Group(); tl.raiz.add(hoja); hoja.position.set(-5.3, 0.7, -1.14);
    tl.caja(1.35, 1.9, 0.05, hojaM, 0, 0, 0, hoja); tl.caja(0.12, 1.9, 0.1, marco, 0.68, 0, 0, hoja);
    const ventT = tl.cartel('Ventana cerrada', 0.42, -4.6, 2.3, -1);
    // estufa
    // los paneles de cerámica: blancos apagados, naranjos solo cuando está encendida
    const FRIA = new THREE.Color('#D9D3C6'), VIVA = new THREE.Color('#FF7A2F');
    const rejilla = tl.mat({ color: '#D9D3C6', emissive: new THREE.Color('#FF5A1F'), emissiveIntensity: 0, roughness: 0.8 });
    tl.malla(tl.guardar(juntar([-0.44, 0, 0.44].map((x) => [cajita(0.4, 0.78, 0.05, 0.02), [x, 0, 0]]))), rejilla, -0.4, PISO + 0.95, 0.0);
    const llama = fuego(tl, ['#2458E6', '#4F8CFF', '#A9D4FF'], -0.4, PISO + 0.62, 0.06, 0.5);
    tl.cartel('Calefactor a gas', 0.4, -0.4, PISO - 0.6, 0.9);
    // quienes están en la pieza: una sola malla para los dos
    tl.malla(tl.guardar(unir([{ geo: personaQuieta({ quien: 'hombre', prenda: 'chaqueta', ropa: '#4C82AE', alto: 3 }), en: [2.95, PISO, -0.25], giro: [0, -0.55, 0] }, { geo: personaQuieta({ quien: 'mujer', alto: 2.8 }), en: [1.75, PISO, 0.1], giro: [0, -0.35, 0] }])), tl.mat({ vertexColors: true, roughness: 0.78 }));
    // detector y barras
    const det = tl.malla(tl.guardar(torno([[0, 0], [0.36, 0], [0.36, 0.08], [0.3, 0.16], [0.12, 0.2], [0, 0.2]], 28)), tl.mat({ color: '#E9EDF3', roughness: 0.6 }), 1.9, 2.1, -1.32); det.rotation.x = Math.PI / 2;
    const luz = tl.mat({ color: '#2E8B57', emissive: new THREE.Color('#2E8B57'), emissiveIntensity: 0.8 });
    tl.bola(0.11, luz, 1.9, 2.1, -1.02);
    const detT = tl.cartel('Detector de CO', 0.44, 1.9, 2.75, -0.8);
    const macizas = []; app.letreros.solidos = macizas; // de lado, una barra tapa la cifra de la otra
    const barra = (x, color, rot) => {
      tl.malla(tl.guardar(cajita(0.66, 4.08, 0.2, 0.08)), tl.mat({ color: '#C3CBD8' }), x, -0.6, -0.1);
      const lleno = tl.caja(0.54, 1, 0.3, tl.mat({ color }), x, -0.6, 0); macizas.push(lleno);
      tl.cartel(rot, 0.42, x, -3.3, 0.4);
      return { poner: (v) => { lleno.scale.y = Math.max(0.02, 4 * v); lleno.position.y = -2.6 + 2 * v; }, valor: tl.cartel(' ', 0.4, x, 1.85, 0.4) };
    };
    const o2 = barra(4.6, '#E5484D', 'Oxígeno'), co = barra(6.5, '#5B667A', 'CO');
    const deCO = moleculas(tl, 'co', 8, 0.34, false, true), deCO2 = moleculas(tl, 'co2', 8, 0.34, false, true), sueltas = Array.from({ length: 16 }, (_, i) => (i % 2 ? deCO : deCO2).lista[i >> 1]);
    const aire = nube(tl, 18, tl.mat({ color: '#6FB4EC', transparent: true, opacity: 0.75 }));
    let abierta = false, t = 0, listo = false;
    const rep = reproductor({ pasos: [{ t: 'Primera hora', dur: 3 }, { t: 'Segunda hora', dur: 3 }, { t: 'Tercera hora', dur: 3 }], accion: { texto: 'Encender', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('Un calefactor <b>sin salida al exterior</b> usa el oxígeno de la pieza y deja sus gases adentro.'),
      h('div', { 'data-dock': '' }, rep, interruptor('Abrir la ventana', false, (v) => { abierta = v; rep.reiniciar(); })), estado,
      lista(['El <b>monóxido de carbono</b> no se ve ni se huele. Da dolor de cabeza, mareo y sueño, y puede matar.', 'Ventilar, hacer mantención, no dormir con la estufa encendida y usar un detector de CO.', 'Los calefactores con tiro al exterior sacan los gases de la casa.']),
      texto('Los niveles de las barras son ilustrativos.', 'suave'));
    fin.decir('Deje la ventana cerrada y apriete <b>Encender</b>. Después pruebe con la ventana abierta.');
    app.extra.vida = { parte: 'calefactor', abierta: () => abierta, co: () => nivelCO, t: () => rep.estado().t };
    let nivelCO = 0, calor = 0;
    return {
      caja: () => cajaDe(-7, -3.7, 7.3, 3.2, 1.4),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); t += dt;
        const e = rep.actualizar(dt);
        const horas = e.total ? e.t / e.total : 0;
        const falta = abierta ? 0.04 * horas : horas;
        nivelCO = +(abierta ? 0.06 * horas : enTramo(horas, 0.25, 1) * 0.85).toFixed(3);
        o2.poner(0.9 - 0.38 * falta); co.poner(0.03 + nivelCO);
        tl.escribir(o2.valor, falta > 0.6 ? 'poco' : falta > 0.25 ? 'bajando' : 'normal');
        tl.escribir(co.valor, nivelCO > 0.45 ? 'peligro' : nivelCO > 0.15 ? 'subiendo' : 'bajo');
        const prendida = !e.nuevo;
        llama.vivir(t, prendida ? 1 : 0);
        llama.color(falta > 0.45 ? ['#E8641C', '#FFB01F', '#FFE08A'] : ['#2458E6', '#4F8CFF', '#A9D4FF']);
        calor += ((prendida ? 1 : 0) - calor) * Math.min(1, dt * 3); rejilla.emissiveIntensity = 0.6 * calor; rejilla.color.copy(FRIA).lerp(VIVA, calor);
        hoja.position.x += ((abierta ? -3.95 : -5.3) - hoja.position.x) * Math.min(1, dt * 5);
        tl.escribir(ventT, abierta ? 'Ventana abierta' : 'Ventana cerrada');
        const alarma = nivelCO > 0.45;
        luz.color.set(alarma ? '#E5484D' : '#2E8B57'); luz.emissive.copy(luz.color);
        luz.emissiveIntensity = alarma ? 0.5 + 0.7 * Math.abs(Math.sin(t * 6)) : 0.8;
        tl.escribir(detT, alarma ? '¡Alarma de CO!' : 'Detector de CO');
        sueltas.forEach((m, i) => {
          const esCO = i % 2 === 1;
          m.visible = prendida && i / 16 < (abierta ? 0.25 : horas) && (!esCO || (!abierta && falta > 0.3));
          if (!m.visible) return;
          const f = (t * 0.09 + azar(i)) % 1;
          m.position.set(-0.4 + (azar(i, 2) - 0.5) * 9 * Math.min(1, f * 2), PISO + 2.1 + 2.6 * Math.min(1, f * 1.6) * azar(i, 3) + 0.3 * Math.sin(t + i), (azar(i, 4) - 0.5) * 1.6);
          if (abierta) m.position.lerp(v3(-4.6, 0.7, -0.9), f);
          m.rotation.z = t + i;
        });
        deCO.seguir(); deCO2.seguir();
        aire.poner((i) => {
          if (!abierta) return null;
          const f = (t * 0.3 + azar(i)) % 1;
          return [-4.6 + 4.6 * f, 0.9 - 2.4 * f + (azar(i, 2) - 0.5), -0.9 + 1.3 * f, 0.09];
        });
        ponerTexto(estado, e.nuevo ? 'La pieza parte con aire limpio.' : alarma ? 'Peligro: se acumuló monóxido de carbono. Hay que apagar, salir y ventilar.'
          : abierta ? 'Entra aire nuevo y los gases salen: hay oxígeno suficiente.' : e.fin ? 'El oxígeno bajó.' : 'El oxígeno se va gastando y los gases se acumulan.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; if (!abierta) fin.preguntar('co'); }
        if (!e.fin) listo = false;
      },
    };
  };
}

export function escenaCombustion(app, grupo) {
  app.limitarGiro(v3(0, 0.14, 1), 60);
  const fin = cierre(app, 'cotidianas/combustion', [
    { id: 'completa', q: '¿Cuándo se forman monóxido de carbono y hollín?', op: ['Cuando falta oxígeno', 'Cuando sobra oxígeno', 'Siempre, en cualquier llama'], ok: 0,
      si: 'Con oxígeno suficiente la combustión es completa: solo CO₂ y agua.', no: 'Compare la llama azul con la amarilla.' },
    { id: 'motor', q: '¿Qué empuja el pistón del motor?', op: ['Los gases calientes que forma la combustión', 'La chispa de la bujía', 'La gasolina líquida'], ok: 0,
      si: 'La combustión forma muchas moléculas de gas muy calientes, que empujan hacia abajo.', no: 'La chispa solo enciende. Mire el tercer tiempo.' },
    { id: 'co', q: '¿Por qué es tan peligroso el monóxido de carbono?', op: ['No se ve ni se huele: uno no se da cuenta', 'Tiene un olor muy fuerte', 'Solo afecta a las plantas'], ok: 0,
      si: 'Se pega a la sangre en lugar del oxígeno. Por eso hay que ventilar y usar detector.', no: 'Piense en cómo sabría que está en la pieza.' },
  ]);
  const esc = conPartes(app, grupo, [['mechero', 'El mechero', mechero(app, fin)], ['motor', 'El motor', motor(app, fin)], ['calefactor', 'El calefactor', calefactor(app, fin)]], { titulo: 'Combustión' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
