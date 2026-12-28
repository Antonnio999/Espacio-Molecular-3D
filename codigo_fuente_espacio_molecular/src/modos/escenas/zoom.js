// OA 13 · Del vaso al átomo: cinco acercamientos (lo que se ve → muchas partículas → una → un átomo → dentro de él)
// para el agua, el oxígeno, la sal y el cobre. Cada sustancia está hecha de partículas distintas.
import * as THREE from 'three';
import { h, carrusel, reproductor, ponerTexto, menosMovimiento, IC } from '../../ui.js';
import { GEO } from '../../graficos.js';
import { crearPiezas } from '../../piezas.js';
import { texto, miniAtomos, liberarGrupo, capasElectrones } from '../comun.js';
import { cierre, taller, cajaDe, v3 } from './taller.js';
import { montar, atomo, molecula, vaso, enTramo, azar } from './reac_comun.js';
import { rotulo, COLOR_FUERTE } from './estequio_comun.js';

const PASOS = ['Lo que vemos', 'Muchas partículas', 'Una partícula', 'Un átomo', 'Dentro del átomo'];

export const SUSTANCIAS = [
  { id: 'agua', t: 'Agua', mini: ['O', 'H', 'H'], at: 'O', nombreAt: 'oxígeno', p: 8, n: 8, niveles: [2, 6],
    pasos: ['Un vaso con agua', 'Moléculas de agua que se mueven', 'Una molécula de agua: H₂O', 'Un átomo de oxígeno', 'Dentro del átomo de oxígeno'],
    tam: ['Tamaño: unos 8 cm', 'Recuadro de unos 2 nanómetros (nm)', 'Tamaño: cerca de 0,3 nm', 'Diámetro: cerca de 0,13 nm', 'El núcleo es unas 100 000 veces más chico que el átomo'],
    nota: ['Se ve un líquido continuo, sin partes.', 'El agua es un montón de moléculas iguales. Entre ellas no hay nada más.', 'Dos átomos de hidrógeno y uno de oxígeno, unidos. Esa es la partícula del agua.', 'La molécula está hecha de átomos; este es el de oxígeno.', 'Un núcleo (protones y neutrones) y una electrósfera donde se mueven los electrones.'],
    q: { q: '¿Qué hay entre una molécula de agua y otra?', op: ['Nada: espacio vacío', 'Aire', 'Más agua, sin partículas'], ok: 0, si: 'Entre las partículas no hay nada; lo que llena el espacio son ellas mismas.', no: 'Mire el segundo paso: ¿hay algo dibujado entre las moléculas?' } },
  { id: 'oxigeno', t: 'Oxígeno', mini: ['O', 'O'], at: 'O', nombreAt: 'oxígeno', p: 8, n: 8, niveles: [2, 6],
    pasos: ['Un globo con oxígeno', 'Moléculas de oxígeno muy separadas', 'Una molécula de oxígeno: O₂', 'Un átomo de oxígeno', 'Dentro del átomo de oxígeno'],
    tam: ['Tamaño: unos 25 cm', 'Recuadro de unos 5 nanómetros (nm)', 'Tamaño: cerca de 0,3 nm', 'Diámetro: cerca de 0,13 nm', 'El núcleo es unas 100 000 veces más chico que el átomo'],
    nota: ['Este gas no se ve: lo que se ve es el globo.', 'En un gas las moléculas están lejos unas de otras y se mueven rápido.', 'Dos átomos del mismo elemento unidos: es una molécula, pero sigue siendo un elemento.', 'La molécula está hecha de átomos; este es uno de los dos.', 'Un núcleo (protones y neutrones) y una electrósfera donde se mueven los electrones.'],
    q: { q: 'El gas del globo es O₂. ¿Es un compuesto?', op: ['No: sus moléculas son de un solo elemento', 'Sí, porque son moléculas', 'Sí, porque tiene dos átomos'], ok: 0, si: 'Molécula no es lo mismo que compuesto: un compuesto une elementos distintos.', no: 'Mire qué elementos hay en la molécula: ¿son distintos?' } },
  { id: 'sal', t: 'Sal', mini: ['Na', 'Cl'], at: 'Na', nombreAt: 'sodio (ion Na⁺)', p: 11, n: 12, niveles: [2, 8],
    pasos: ['Granos de sal', 'Una red ordenada de iones', 'Los iones: Na⁺ y Cl⁻', 'Un ion sodio: Na⁺', 'Dentro del ion Na⁺'],
    tam: ['Tamaño: menos de 1 mm cada grano', 'Recuadro de unos 2 nanómetros (nm)', 'Ion Na⁺ ≈ 0,2 nm · ion Cl⁻ ≈ 0,36 nm', 'Diámetro: cerca de 0,2 nm', 'El núcleo es unas 100 000 veces más chico que el átomo'],
    nota: ['Cada grano es un cristal.', 'No hay moléculas: los iones se ordenan alternados en una red que sigue en las tres direcciones.', 'Cada ion está rodeado por 6 iones de carga contraria. La fórmula NaCl dice la proporción: 1 a 1.', 'El sodio perdió un electrón: quedó con 11 protones y 10 electrones.', 'El núcleo no cambió: siguen 11 protones. La electrósfera tiene un electrón menos.'],
    q: { q: '¿La sal está hecha de moléculas de NaCl?', op: ['No: es una red de iones Na⁺ y Cl⁻', 'Sí, cada grano es una molécula', 'Sí, millones de moléculas NaCl'], ok: 0, si: 'En una red iónica cada ion tiene varios vecinos: no hay parejas separadas.', no: 'Mire el segundo paso: ¿puede señalar una pareja que esté aparte de las demás?' } },
  { id: 'cobre', t: 'Cobre', mini: ['Cu', 'Cu'], at: 'Cu', nombreAt: 'cobre', p: 29, n: 34, niveles: [2, 8, 18, 1],
    pasos: ['Un alambre de cobre', 'Una red de átomos de cobre', 'Los átomos de la red', 'Un átomo de cobre', 'Dentro del átomo de cobre'],
    tam: ['Grosor: unos 2 mm', 'Recuadro de unos 2 nanómetros (nm)', 'Cada átomo tiene 12 vecinos', 'Diámetro: cerca de 0,26 nm', 'El núcleo es unas 100 000 veces más chico que el átomo'],
    nota: ['Un metal brillante y rojizo.', 'No hay moléculas: son átomos ordenados, todos de cobre.', 'En el enlace metálico los átomos comparten algunos electrones que se mueven entre todos.', 'Un átomo solo no se ve: hacen falta muchísimos.', 'Un núcleo (protones y neutrones) y una electrósfera con 29 electrones.'],
    q: { q: 'Un solo átomo de cobre, ¿es rojizo y conduce la corriente?', op: ['No: eso aparece con muchísimos átomos juntos', 'Sí, igual que el alambre', 'Solo tiene el color'], ok: 0, si: 'El color y la conducción son propiedades de muchos átomos juntos. Aquí los colores solo sirven para distinguirlos.', no: 'El color del dibujo es un código. ¿De dónde sale el color del alambre?' } },
];

// color del fondo de cada paleta: la lupa tapa la escena con él y por eso se funde con la página
const FONDO_LUPA = { claro: '#EEF2F8', noche: '#131C2D', pizarra: '#22443A', papel: '#F0E6D2', contraste: '#000000', daltonismo: '#EEF2F8' };
const R_LUPA = 14; // radio con el que la lupa llena toda la vista, aunque se aleje la cámara

export function escenaZoom(app, grupo) {
  const tl = montar(app, grupo, cajaDe(-6.6, -3.7, 6.6, 3.7, 1.6), [0, 0.08, 1], 35);
  // la lupa entre un paso y el siguiente: un aro metálico y un vidrio del color del fondo que crecen desde el centro
  const P = crearPiezas(app);
  const lupa = new THREE.Group(); lupa.position.set(0, 0, 2.8); lupa.visible = false; tl.raiz.add(lupa);
  const matVidrio = P.guardar(new THREE.MeshBasicMaterial({ color: FONDO_LUPA.claro, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false }));
  const vidrio = new THREE.Mesh(P.guardar(new THREE.CircleGeometry(1, 64)), matVidrio); vidrio.renderOrder = 30; vidrio.raycast = () => {};
  const aro = P.aro(1, 0.035, P.guardar(new THREE.MeshBasicMaterial({ color: '#C9A227', transparent: true, depthTest: false, depthWrite: false, toneMapped: false }))); aro.renderOrder = 31; aro.raycast = () => {};
  lupa.add(vidrio, aro);
  const L = { paso: -1, venia: false, sale: 0, entra: 0, r: 0 };
  function mostrarLupa(e, paso) {
    // al terminar el paso, la lupa crece sobre él; al empezar el siguiente, se abre y deja ver lo nuevo.
    // Si se elige un paso con los números (pausa al inicio), la lupa ya terminó: no vuelve a tapar.
    const sale = !e.nuevo && !e.fin && paso < PASOS.length - 1 ? enTramo(e.k, 0.7, 1) : 0;
    if (paso !== L.paso) { L.venia = L.sale > 0.9 && paso === L.paso + 1 && e.andando; L.paso = paso; }
    const entra = L.venia && !e.nuevo && !e.fin ? 1 - enTramo(e.k, 0, 0.3) : 0;
    L.sale = sale; L.entra = entra;
    const c = Math.max(sale, entra);
    lupa.visible = c > 0.001;
    if (!lupa.visible) return;
    matVidrio.color.set(FONDO_LUPA[document.documentElement.dataset.tema] || FONDO_LUPA.claro);
    if (menosMovimiento()) { // fundido simple: sin aro ni crecimiento
      aro.visible = false; vidrio.scale.setScalar(R_LUPA * 2); matVidrio.opacity = 0.96 * c * c;
      L.r = 0; return;
    }
    const r = sale > 0 ? 0.4 + (R_LUPA - 0.4) * sale : R_LUPA * (1 + 0.6 * (1 - entra));
    L.r = r; aro.visible = true; aro.scale.set(r, r, 1); vidrio.scale.setScalar(r);
    matVidrio.opacity = 0.96 * Math.min(1, c * 1.25);
    aro.material.opacity = Math.min(1, c * 2);
  }
  // esferas de la molécula (para que el rótulo del H se atenúe si otro átomo lo tapa)
  let esferasUna = [];
  const _ws = new THREE.Vector3();
  app.letreros.esferas = () => (L.paso === 2 ? esferasUna.map((m) => ({ p: m.getWorldPosition(new THREE.Vector3()), r: m.getWorldScale(_ws).x })) : null);
  const fin = cierre(app, 'sustancias/zoom', SUSTANCIAS.map((s) => ({ id: s.id, ...s.q })), { unaVez: true });
  let actual = SUSTANCIAS[0], sub = null, tls = null, etapas = [], listo = false, antes = -1;
  const rep = reproductor({ pasos: PASOS.map((t) => ({ t, dur: 3.2 })), accion: { texto: 'Acercarse', icono: IC.play } });
  const car = carrusel(app, { etiqueta: 'Sustancia', valor: actual.id, unidad: 'sustancias', alCambiar: (id) => poner(id), items: SUSTANCIAS.map((s) => ({ id: s.id, t: s.t, mini: miniAtomos(s.mini) })) });
  const nota = h('p', { class: 'ptxt' });
  const escala = h('ol', { class: 'plista' }, ...PASOS.map((t) => h('li', {}, t)));
  app.panel.append(
    texto('La materia está hecha de <b>átomos</b> que se unen de distintas maneras. Acérquese paso a paso.'),
    h('div', { 'data-dock': '' }, car, rep),
    h('div', { 'data-quedar': '' }, h('h3', {}, 'Acercamientos'), escala),
    nota,
    texto('Los colores son un código para distinguir los elementos: los átomos no tienen color.', 'suave'));

  const orbita = [];
  function poner(id) {
    actual = SUSTANCIAS.find((s) => s.id === id);
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    orbita.length = 0;
    etapas = PASOS.map((_, i) => {
      const g = new THREE.Group(); tls.raiz.add(g);
      const rotulos = [];
      const r = (t, x, y, o = {}) => { const s = rotulo(tls, t, x, y, { padre: g, prio: 2, ...o }); rotulos.push(s); return s; };
      r(`${i + 1} de 5 · ${actual.pasos[i]}`, 0, 3.2, { extra: COLOR_FUERTE });
      r(actual.tam[i], 0, -3.3);
      const extra = DIBUJOS[i](tls, g, actual, r, orbita) || {};
      return { g, rotulos, ...extra };
    });
    esferasUna = (etapas[2] && etapas[2].esferas) || [];
    rep.reiniciar(); listo = false; antes = -1; L.paso = -1; L.venia = false; L.sale = L.entra = 0;
    car.poner(id);
    fin.decir(`<b>${actual.t}.</b> Apriete <b>Acercarse</b> y vea de qué está hecho.`);
  }
  poner(actual.id);
  app.extra.vida = { sustancia: () => actual.id, paso: () => (rep.estado().nuevo ? 0 : rep.estado().paso), t: () => rep.estado().t, lupa: () => ({ visible: lupa.visible, radio: L.r, sale: L.sale, entra: L.entra }), hRotulos: () => etapas[2].rotulos.filter((s) => s.userData.ocluible).map((s) => s.userData.dice) };

  return {
    actualizar(dt) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      const paso = e.nuevo ? 0 : e.paso;
      mostrarLupa(e, paso);
      etapas.forEach((et, i) => {
        et.g.visible = i === paso;
        if (i !== paso) return;
        // entra chico y crece; antes de pasar al siguiente, se agranda como si uno se acercara
        const k = e.nuevo ? 0.5 : e.k; // antes de partir, quieto y a tamaño normal
        let s = i === 0 ? 1 : 0.35 + 0.65 * enTramo(k, 0, 0.22);
        if (i < 4 && !e.fin) s *= 1 + 1.3 * enTramo(k, 0.84, 1);
        et.g.scale.setScalar(s);
        et.rotulos.forEach((l) => { l.visible = Math.abs(s - 1) < 0.04; });
        if (et.mover) et.mover(e.t);
      });
      if (paso !== antes) {
        antes = paso;
        ponerTexto(nota, actual.nota[paso]);
        [...escala.children].forEach((li, i) => { li.style.fontWeight = i === paso ? '900' : ''; li.style.color = i === paso ? 'var(--vivo)' : ''; });
      }
      if (e.fin && !listo) { listo = true; fin.preguntar(actual.id); }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
    },
    caja: () => cajaDe(-6.6, -3.7, 6.6, 3.7, 1.6),
    salir() { app.letreros.esferas = null; if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); P.dispose(); fin.quitar(); },
  };
}

/* ---------- los cinco dibujos ---------- */
const anillo = (tl, g, r, x = 0, y = 0, z = 0, color = '#F59E0B') => tl.toro(r, 0.06, tl.mat({ color, emissive: new THREE.Color(color), emissiveIntensity: 0.4 }), x, y, z, g);

// 1) lo que se ve a simple vista, con un círculo amarillo donde uno se va a acercar
function macro(tl, g, s, r) {
  if (s.id === 'agua') {
    const v = vaso(tl, 0, -2.4, 1.5, 3.6, g); v.liquido(0.68, '#5FA9E8', 0.55);
    anillo(tl, g, 0.45, 0, -0.8, 1.7);
  } else if (s.id === 'oxigeno') {
    const globo = tl.mat({ color: '#E5484D', transparent: true, opacity: 0.45, roughness: 0.2, depthWrite: false });
    const b = tl.bola(1, globo, 0, 0.35, 0, g); b.scale.set(2.0, 2.3, 2.0);
    const nudo = tl.mat({ color: '#B8343A' });
    tl.cil(0.2, 0.35, nudo, 0, -2.1, 0, g, { rb: 0.34 });
    tl.varilla(v3(0, -2.25, 0), v3(0.5, -3.0, 0), 0.03, tl.mat({ color: '#5B667A' }), g);
    anillo(tl, g, 0.45, 0, 0.35, 2.1);
  } else if (s.id === 'sal') {
    const blanco = tl.mat({ color: '#FFFFFF', roughness: 0.35, metalness: 0.05 });
    const borde = tl.guardar(new THREE.LineBasicMaterial({ color: '#8A93A3' }));
    const geo = tl.guardar(new THREE.BoxGeometry(1, 1, 1)), aristas = tl.guardar(new THREE.EdgesGeometry(geo));
    for (let i = 0; i < 34; i++) {
      const niv = i < 18 ? 0 : i < 28 ? 1 : 2;
      const c = tl.malla(geo, blanco, (azar(i, 1) - 0.5) * (4.4 - niv * 1.3), -2.1 + niv * 0.42, (azar(i, 2) - 0.5) * (2.2 - niv * 0.6), g);
      c.scale.setScalar(0.34 + 0.18 * azar(i, 3)); c.rotation.set(azar(i, 4), azar(i, 5) * 3, 0);
      c.add(new THREE.LineSegments(aristas, borde));
    }
    tl.cil(3.2, 0.18, tl.mat({ color: '#B7C2D4' }), 0, -2.45, 0, g);
    anillo(tl, g, 0.45, 0, -1.5, 1.5);
  } else {
    const cobre = tl.mat({ color: '#C87A4A', metalness: 0.65, roughness: 0.3 });
    for (let i = 0; i < 9; i++) { const t = tl.toro(1.25, 0.17, cobre, -1.8 + i * 0.45, -0.3, 0, g); t.rotation.y = Math.PI / 2 - 0.28; }
    tl.varilla(v3(-1.8, -1.55, 0), v3(-4.3, -1.9, 0), 0.17, cobre, g);
    tl.varilla(v3(1.8, 0.95, 0), v3(4.3, 1.3, 0), 0.17, cobre, g);
    anillo(tl, g, 0.5, 0, -0.3, 1.5);
  }
}

// 2) muchas partículas vistas en un recuadro
function muchas(tl, g, s, r) {
  anillo(tl, g, 2.75, 0, -0.05, 0, '#8C9BB8');
  const moviles = [];
  if (s.id === 'agua') {
    let n = 0;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.98 + (j % 2) * 0.35 - 0.17, y = (j - 2) * 0.93;
      if (Math.hypot(x, y) > 2.35) continue;
      const m = molecula('h2o', 0.62, false); m.position.set(x, y, 0); m.rotation.z = azar(n, 7) * 6.28; g.add(m);
      moviles.push({ m, x, y, fase: n++, a: 0.06, giro: m.rotation.z });
    }
    r('rojo: oxígeno · blanco: hidrógeno', 4.4, -1.9);
  } else if (s.id === 'oxigeno') {
    [[-1.4, 1.3], [0.9, 1.5], [1.7, 0], [-0.2, -0.1], [-1.9, -0.6], [0.4, -1.8], [1.4, -1.3]].forEach(([x, y], i) => {
      const m = molecula('o2', 0.55, false); m.position.set(x, y, 0); m.rotation.z = azar(i, 9) * 6.28; g.add(m);
      moviles.push({ m, x, y, fase: i, a: 0.28, giro: m.rotation.z });
    });
    r('cada par rojo es una molécula O₂', 4.5, -1.9);
  } else if (s.id === 'sal') {
    for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) {
      const na = (i + j) % 2 === 0;
      const x = (i - 2.5) * 0.66, y = (j - 2.5) * 0.66;
      const m = atomo(na ? 'Na' : 'Cl', na ? 0.24 : 0.36, false); m.position.set(x, y, 0); g.add(m);
    }
    r('violeta: Na⁺ · verde: Cl⁻', 4.4, -1.9);
  } else {
    let n = 0;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.6 + (j % 2) * 0.3, y = (j - 3.5) * 0.52;
      if (Math.hypot(x, y) > 2.45) continue;
      const m = atomo('Cu', 0.31, false); m.position.set(x, y, 0); g.add(m); n++;
    }
    r('todos son átomos de cobre', 4.4, -1.9);
  }
  return { mover: (t) => moviles.forEach((p) => { p.m.position.set(p.x + Math.sin(t * 2.6 + p.fase * 1.7) * p.a, p.y + Math.cos(t * 2.1 + p.fase * 2.3) * p.a, 0); p.m.rotation.z = p.giro + Math.sin(t * 1.3 + p.fase) * p.a * 2; }) };
}

// 3) una partícula (o el grupo de iones o átomos que se repite en la red)
function una(tl, g, s, r) {
  if (s.id === 'agua') {
    const m = molecula('h2o', 2.1, true, true); g.add(m);
    r('2 átomos de H\n+ 1 átomo de O', 4.3, 0.3);
    // el rótulo de cada H va al costado exterior de su esfera (no encima) y se atenúa si otra esfera lo tapa
    const esferas = m.children.filter((c) => c.isMesh && c.geometry === GEO.esfera);
    esferas.filter((c) => c.scale.x < 0.6).forEach((c) => {
      const der = c.position.x >= 0;
      const t = r('H · hidrógeno', c.position.x + (der ? 1 : -1) * (c.scale.x + 0.15), c.position.y, { lado: der ? 'izq' : 'der' });
      t.userData.ocluible = true;
    });
    return { esferas };
  } else if (s.id === 'oxigeno') {
    const m = molecula('o2', 2.1, true, true); g.add(m);
    r('2 átomos de O\nunidos', 4.2, 0.3);
  } else if (s.id === 'sal') {
    const red = new THREE.Group(); red.rotation.set(0.42, -0.6, 0); g.add(red);
    const D = 1.35, palo = tl.mat({ color: '#B9C0CC' });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
      const na = (i + j + k) % 2 === 1;
      const m = atomo(na ? 'Na' : 'Cl', na ? 0.34 : 0.52, i !== 1 && k === 2 || (i === 1 && j === 1 && k === 2), true); m.position.set((i - 1) * D, (j - 1) * D, (k - 1) * D); red.add(m);
      if (i < 2) tl.varilla(v3((i - 1) * D, (j - 1) * D, (k - 1) * D), v3(i * D, (j - 1) * D, (k - 1) * D), 0.04, palo, red);
      if (j < 2) tl.varilla(v3((i - 1) * D, (j - 1) * D, (k - 1) * D), v3((i - 1) * D, j * D, (k - 1) * D), 0.04, palo, red);
      if (k < 2) tl.varilla(v3((i - 1) * D, (j - 1) * D, (k - 1) * D), v3((i - 1) * D, (j - 1) * D, k * D), 0.04, palo, red);
    }
    r('Na⁺ (violeta)\nCl⁻ (verde)', 4.6, 0.6);
    r('no hay parejas\nsueltas', -4.6, -0.6);
  } else {
    const red = new THREE.Group(); red.rotation.set(0.38, -0.55, 0); g.add(red);
    const a = 2.7;
    const pts = [];
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) pts.push([x, y, z]);
    for (const v of [0, 1]) pts.push([v, 0.5, 0.5], [0.5, v, 0.5], [0.5, 0.5, v]);
    pts.forEach((p) => { const m = atomo('Cu', 0.55, p[2] === 1, true); m.position.set((p[0] - 0.5) * a, (p[1] - 0.5) * a, (p[2] - 0.5) * a); red.add(m); });
    // las aristas del cubo que se repite, para que se vea el orden
    const lineas = new THREE.LineSegments(tl.guardar(new THREE.EdgesGeometry(tl.guardar(new THREE.BoxGeometry(a, a, a)))), tl.guardar(new THREE.LineBasicMaterial({ color: '#6B7280' })));
    lineas.raycast = () => {}; red.add(lineas);
    r('un trocito\nde la red', 4.4, 0.6);
  }
}

// 4) un solo átomo
function unAtomo(tl, g, s, r) {
  const m = atomo(s.at, s.at === 'Na' ? 1.55 : s.at === 'Cu' ? 2.0 : 1.7, true, true); g.add(m);
  r(s.id === 'sal' ? 'Ion sodio, Na⁺' : `Átomo de ${s.nombreAt}`, 4.4, 0.8);
  r(s.id === 'sal' ? '11 protones\n10 electrones' : `${s.p} protones\n${s.p} electrones`, 4.4, -0.6);
}

// 5) dentro: núcleo (dibujado enorme) y electrósfera en niveles
function dentro(tl, g, s, r, orbita) {
  const prot = tl.mat({ color: '#E5484D', roughness: 0.4 }), neu = tl.mat({ color: '#9AA3B4', roughness: 0.4 });
  const total = s.p + s.n, R = 0.13 * Math.cbrt(total);
  let p = 0;
  for (let i = 0; i < total; i++) {
    const y = 1 - 2 * (i + 0.5) / total, a = i * 2.39996, rad = R * Math.cbrt((i + 0.5) / total);
    const rr = Math.sqrt(1 - y * y);
    const esP = p < s.p && (Math.floor((i + 1) * s.p / total) > p);
    if (esP) p++;
    tl.bola(0.14, esP ? prot : neu, rr * Math.cos(a) * rad * 1.4, y * rad * 1.4, rr * Math.sin(a) * rad * 1.4, g);
  }
  const capas = new THREE.Group(); g.add(capas);
  const n = s.niveles.length;
  const radios = n === 4 ? [1.05, 1.5, 2.0, 2.6] : [1.45, 2.4];
  const elec = capasElectrones(capas, s.niveles, (k) => radios[k - 1], { conEtiquetas: false, rElectron: n === 4 ? 0.1 : 0.14 });
  const e = s.niveles.reduce((a, b) => a + b, 0);
  r(`Núcleo (+)\n${s.p} protones\n${s.n} neutrones`, -4.6, 0.6);
  r(`Electrósfera (−)\n${e} electrones\nniveles: ${s.niveles.join(' · ')}`, 4.7, 0.6);
  return { mover: (t) => elec.forEach((x) => { const a = x.f + t * x.w; x.m.position.set(Math.cos(a) * x.r, Math.sin(a) * x.r, 0); }) };
}

const DIBUJOS = [macro, muchas, una, unAtomo, dentro];
