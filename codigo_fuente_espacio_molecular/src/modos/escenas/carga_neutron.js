// Dos experimentos que completaron el átomo: la gota de aceite de Millikan (1909, carga del electrón)
// y el bombardeo de berilio de Chadwick (1932, el neutrón)
import * as THREE from 'three';
import { h, seccion, boton, interruptor, reproductor, aviso, IC } from '../../ui.js';
import { flecha, ponerFlecha } from '../../graficos.js';
import { texto, ecuacionFija } from '../comun.js';
import { texturaSuave } from './util.js';
import { cierre, conPartes, cajaDe, v3, dec } from './taller.js';
import { torno, juntar, cajita, copias, codos, geoAlambre, geoPoste, mesa, matMetal, matMadera, sinToque } from '../../piezas.js';
import { vidrio } from '../../arte3d.js';
import { LIVIANO } from '../../dispositivo.js';
import { sonido } from '../../sonido.js';

const acostar = (geo) => geo.rotateZ(-Math.PI / 2); // lo torneado hacia arriba queda mirando a la derecha
const bolita = () => new THREE.SphereGeometry(1, LIVIANO ? 10 : 16, LIVIANO ? 7 : 11);
const fijo = (tl, piezas, mat, padre) => sinToque(tl.malla(tl.guardar(juntar(piezas)), mat, 0, 0, 0, padre)); // lo que no se mueve ni se toca, en una malla

/* ---------- Millikan ---------- */
// gota de 3,3 × 10⁻¹⁵ kg entre placas separadas 5 mm: flota cuando q · V / d = m · g
const MGD = 1617; // m·g·d en unidades de 10⁻¹⁹ J, así q (10⁻¹⁹ C) = MGD / V
const E = 1.6;
const vFlota = (n) => MGD / (E * n);
const VMAX = 1100;

const MESON_M = -3.8;
// placa de esquinas redondas, de 7 × 3; con hoyo, por donde entran las gotas
function geoPlacaM(hoyo) {
  const [x, y, r] = [3.5, 1.5, 0.9], s = new THREE.Shape();
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  if (hoyo) { const h = new THREE.Path(); h.absarc(0, 0, 0.17, 0, Math.PI * 2, true); s.holes.push(h); }
  const b = 0.04; // el canto matado queda dentro de la medida
  return new THREE.ExtrudeGeometry(s, { depth: 0.3 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: LIVIANO ? 6 : 10 }).translate(0, 0, -0.15 + b).rotateX(-Math.PI / 2);
}
// el aparato: cámara de placas, rociador, microscopio y fuente de voltaje, todo apoyado en el mesón
function aparatoMillikan(tl, { metal, oscuro, aceite, RY0, RY1 }) {
  const H = MESON_M, laton = matMetal(tl, 'metal', '#B9A06A'), cil = (r, h, x, y, z = 0, giro) => [new THREE.CylinderGeometry(r, r, h, 16), [x, y, z], giro];
  mesa(tl, { ancho: 13.2, fondo: 3.8, alto: 0.3, x: -0.1, y: H, apoyos: [[0, 0, 3.2, 1.3], [-4.05, -0.75, 0.45, 0.35], [5, -0.35, 1.1, 0.7]] });
  tl.malla(tl.guardar(geoPlacaM(true)), metal, 0, 2.75, 0); tl.malla(tl.guardar(geoPlacaM(false)), metal, 0, -2.75, 0);
  // aisladores de loza entre las placas y patas cortas
  fijo(tl, [-3.0, 3.0].flatMap((x) => [cil(0.11, 5.2, x, 0, -1.0), ...[-2.4, -1.2, 0, 1.2, 2.4].map((y) => [torno([[0.1, -0.12], [0.19, -0.05], [0.2, 0], [0.19, 0.05], [0.1, 0.12]], 16), [x, y, -1.0]])]), tl.mat({ color: '#E6DFD0', roughness: 0.35 }));
  fijo(tl, [-2.9, 2.9].flatMap((x) => [-0.9, 0.9].map((z) => [torno([[0, 0], [0.3, 0], [0.3, 0.1], [0.17, 0.2], [0.15, 0.9], [0, 0.9]], 16), [x, H, z]])), oscuro);
  // rociador: boquilla sobre el hoyo, frasco con aceite y pera de goma
  fijo(tl, [[torno([[0.17, 2.9], [0.3, 2.9], [0.31, 2.98], [0.18, 3.06], [0.12, 3.2], [0.12, 3.44], [0.2, 3.5], [0.2, 3.58], [0, 3.58]], 20)], [torno([[0, 4.42], [0.25, 4.42], [0.27, 4.46], [0.27, 4.62], [0.22, 4.68], [0, 4.68]], 20)], cil(0.05, 1.0, -0.6, 4.55, 0, [0, 0, Math.PI / 2])], laton);
  sinToque(tl.malla(tl.guardar(torno([[0, 3.6], [0.26, 3.61], [0.41, 3.76], [0.445, 3.96], [0.44, 4.02], [0, 4.02]])), aceite)).renderOrder = 2;
  sinToque(tl.malla(tl.guardar(torno([[0.15, 3.54], [0.3, 3.56], [0.46, 3.74], [0.5, 3.98], [0.43, 4.22], [0.26, 4.38], [0.22, 4.46]])), tl.guardar(vidrio({ opacidad: 0.3 })))).renderOrder = 3;
  fijo(tl, [[torno([[0, -0.62], [0.12, -0.61], [0.3, -0.5], [0.4, -0.25], [0.41, 0.02], [0.32, 0.3], [0.15, 0.48], [0.1, 0.62], [0, 0.62]]).rotateZ(-Math.PI / 2), [-1.62, 4.55, 0]]], tl.mat({ color: '#8E4B40', roughness: 0.75 }));
  // microscopio acostado, con sus anillos y las perillas de enfoque
  const pie = geoPoste(-0.5 - H, { r: 0.11, pie: 0.42 }); // la columna va junto a la cámara: bajo el microscopio quedan las cargas anotadas
  fijo(tl, [[acostar(torno([[0, -6.4], [0.3, -6.4], [0.35, -6.34], [0.35, -6.08], [0.27, -6.02], [0.27, -5.86], [0.42, -5.8], [0.43, -5.74], [0.43, -4.8], [0.42, -4.74], [0.33, -4.7], [0.33, -4.46], [0.24, -4.4], [0.19, -4.12], [0, -4.12]]))], [pie, [-4.05, H, -0.75]], [cajita(1.75, 0.16, 0.24, 0.05), [-4.75, -0.56, -0.55]], [cajita(0.24, 0.2, 0.75, 0.05), [-4.05, -0.56, -0.7]], [cajita(0.5, 0.34, 0.6, 0.06), [-5.2, -0.45, -0.1]], [new THREE.CylinderGeometry(0.17, 0.17, 1.0, 18).rotateX(Math.PI / 2), [-4.98, -0.5, 0]]], oscuro);
  fijo(tl, [...[-5.82, -4.76].map((s) => [acostar(torno([[0.4, -0.05], [0.46, -0.04], [0.46, 0.04], [0.4, 0.05]])), [s, 0, 0]]), [new THREE.CylinderGeometry(0.2, 0.2, 0.1, 18).rotateX(Math.PI / 2), [-4.98, -0.5, 0.5]]], laton);
  // fuente de voltaje: caja, frente claro con su ranura y rayas cada 100 V
  fijo(tl, [[cajita(1.7, 6.0, 0.5, 0.12), [5, -0.02, -0.45]], [cajita(2.1, 0.82, 1.2, 0.12), [5, H + 0.41, -0.35]], cil(0.09, RY1 - RY0 + 0.1, 5, 0, -0.08)], tl.mat({ color: '#4C586C', roughness: 0.5 }));
  fijo(tl, [[cajita(1.34, 5.3, 0.06, 0.02), [5, 0, -0.18]]], tl.mat({ color: '#E9ECF1', roughness: 0.6 }));
  fijo(tl, Array.from({ length: 12 }, (_, i) => [new THREE.BoxGeometry(i % 5 ? 0.13 : 0.24, 0.035, 0.012), [5 + 0.6 - (i % 5 ? 0.065 : 0.12), RY0 + (RY1 - RY0) * i / 11, -0.144]]), tl.mat({ color: '#33405A', roughness: 0.7 }));
  const cable = (y, tono) => fijo(tl, [[geoAlambre(codos([[4.25, y * 0.8, -0.5], [3.88, y * 0.8, -0.5], [3.88, y, -0.5], [3.4, y, -0.5]], 0.2), 0.055)], cil(0.11, 0.14, 4.13, y * 0.8, -0.5, [0, 0, Math.PI / 2])], tl.mat({ color: tono, roughness: 0.5 }));
  cable(2.75, '#B23A3A'); cable(-2.75, '#3A66B0');
}

function millikan(app, fin) {
  return (tl, zona) => {
    const st = { V: 0, n: 0, y: 0, medidas: [], arrastra: false, gota: 0 };
    const metal = tl.mat({ color: '#8C96A8', metalness: 0.7, roughness: 0.35 });
    const aceite = tl.mat({ color: '#E8A33B', roughness: 0.15, transparent: true, opacity: 0.95 });
    const oscuro = tl.mat({ color: '#2A3242', roughness: 0.5 });
    const RY0 = -2.2, RY1 = 2.2; // recorrido de la palanca del voltaje
    aparatoMillikan(tl, { metal, oscuro, aceite, RY0, RY1 });
    tl.cartel('Placa positiva (+)', 0.42, -2.6, 3.35, 0, { color: '#C8323C' });
    tl.cartel('Placa negativa (−)', 0.42, 0, -3.42, 1.4, { color: '#2B5FC8' });
        tl.cartel('Rociador de aceite', 0.38, 2.4, 4.2, 0);
        tl.cartel('Microscopio', 0.38, -5.2, 0.95, 0);
    // gotas de fondo, cayendo
    const fondo = copias(tl.guardar, bolita(), tl.mat({ color: '#E8A33B', transparent: true, opacity: 0.4 }), 9, tl.raiz);
    const gota = tl.bola(0.32, aceite, 0, 0, 0);
    const rotGota = tl.cartel('Gota con carga −', 0.4, 1.9, 0, 0.4);
    const fPeso = flecha('#5B667A', 0.06), fElec = flecha('#E0571F', 0.06);
    tl.raiz.add(fPeso, fElec);
    // palanca del voltaje (se arrastra)
    const perilla = tl.malla(tl.guardar(juntar([[torno([[0, -0.1], [0.38, -0.1], [0.42, -0.05], [0.42, 0.1], [0.36, 0.17], [0, 0.19]]).rotateX(Math.PI / 2), [0, 0, 0.1]], [cajita(0.6, 0.11, 0.16, 0.04), [0, 0, 0.32]]])), tl.mat({ color: '#1E6BFF', roughness: 0.35 }), 5, RY0, 0);
    const toque = tl.caja(1.6, RY1 - RY0 + 1, 1.2, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), 5, 0, 0);
    const rotV = tl.cartel('Voltaje: 0 V', 0.48, 5, 3.4, 0);
    const estado = tl.cartel('Suba el voltaje', 0.46, 0, -5.0, 0);

    const desliza = h('input', { type: 'range', min: '0', max: String(VMAX), step: '1', value: '0', 'aria-label': 'Voltaje entre las placas', style: { width: '190px', accentColor: 'var(--vivo)' } });
    const lectura = h('b', { class: 'dk-v' }, '0 V');
    desliza.addEventListener('input', () => ponerV(+desliza.value));
    const menosV = boton('−1', () => ponerV(st.V - 1)), masV = boton('+1', () => ponerV(st.V + 1));
    const topes = () => { menosV.disabled = st.V <= 0; masV.disabled = st.V >= VMAX; }; // en el tope el botón se ve apagado
    const tabla = h('tbody');
    zona.append(
      texto('En 1909 <b>Robert Millikan</b> y Harvey Fletcher rociaron gotitas de aceite cargadas y las equilibraron con un voltaje: la fuerza eléctrica sube y el peso baja.'),
      h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Voltaje'), menosV, desliza, masV, lectura),
      h('div', { class: 'acciones' }, boton('Anotar carga', () => anotar(), 'primario'), boton('Otra gota', () => nueva())),
      seccion('Cargas medidas', h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, h('th', {}, 'Gota'), h('th', {}, 'Voltaje'), h('th', {}, 'Carga (10⁻¹⁹ C)'), h('th', {}, '÷ 1,6'))), tabla)),
      texto('Las gotas se suponen todas iguales para simplificar.', 'suave'));

    function ponerV(v) {
      st.V = Math.max(0, Math.min(VMAX, Math.round(v)));
      desliza.value = String(st.V); lectura.textContent = `${st.V} V`; topes();
      tl.escribir(rotV, `Voltaje: ${st.V} V`);
    }
    const flota = () => Math.abs(st.V - vFlota(st.n)) <= Math.max(0.8, vFlota(st.n) * 0.006);
    function nueva() {
      const usadas = st.medidas.map(m => m.n);
      let libres = [1, 2, 3, 4, 5, 6].filter(n => !usadas.includes(n) && n !== st.n);
      if (!libres.length) libres = [1, 2, 3, 4, 5, 6].filter(n => n !== st.n);
      st.n = libres[Math.floor(Math.random() * libres.length)];
      st.gota++; st.y = 0.6; st.quieta = null; sonido.tocar('gota');
      fin.decir(`Gota ${st.gota}: ajuste el voltaje hasta que <b>quede quieta</b> y apriete <b>Anotar carga</b>.${st.medidas.length < 3 ? ` Medidas para la pregunta: ${st.medidas.length} de 3.` : ''}`);
    }
    // en la sala la tabla del panel no se ve: lo anotado va escrito junto al microscopio
    const anotadas = tl.cartel(' ', 1.5, -5.2, -1.6, 0, { color: '#0F5132', fondo: '#E7F7EC', borde: '#9FD3B0' });
    anotadas.visible = false;
    const pintarAnotadas = () => { if (st.medidas.length) tl.escribir(anotadas, `Anotadas\n${st.medidas.map((m) => dec(m.q)).join('\n')}\n× 10⁻¹⁹ C`); };
    function anotar() {
      if (!flota()) { aviso('La gota todavía se mueve: ajuste el voltaje hasta que flote.', 'info'); return; }
      if (st.medidas.some(m => m.gota === st.gota)) { aviso('Esta gota ya está anotada. Apriete “Otra gota”.', 'info'); return; }
      const q = MGD / st.V;
      st.medidas.push({ gota: st.gota, n: st.n, V: st.V, q });
      sonido.tocar('detector:fuerte');
      tabla.append(h('tr', { class: 'ok' }, h('td', {}, String(st.gota)), h('td', {}, `${st.V} V`), h('td', {}, dec(q)), h('td', {}, dec(q / E))));
      aviso(`Carga de la gota ${st.gota}: ${dec(q)} × 10⁻¹⁹ C.`, 'ok');
      pintarAnotadas();
      if (st.medidas.length >= 3) fin.preguntar('millikan');
      else fin.decir('Anotada. Apriete <b>Otra gota</b> y repita.');
    }
    nueva(); topes();
    // cada momento parte de cero y con las mismas gotas; con tres anotadas ya se puede comparar
    const soltar = (n) => { nueva(); st.n = n; }, flotar = () => ponerV(vFlota(st.n));
    app.ganchos.momento = (k) => {
      st.medidas = []; tabla.innerHTML = ''; st.gota = 0; ponerV(0); soltar(3);
      if (k >= 2) flotar();
      if (k >= 3) { anotar(); for (const n of [2, 5]) { soltar(n); flotar(); anotar(); } }
      if (k >= 4) soltar(4);
      anotadas.visible = k >= 3;
    };

    const P = new THREE.Plane(v3(0, 0, 1), 0), p = v3();
    const enPalanca = (ray) => ray.intersectObject(toque, false).length > 0;
    const arrastrar = (ray) => { if (ray.ray.intersectPlane(P, p)) ponerV((p.y - RY0) / (RY1 - RY0) * VMAX); };
    return {
      caja: () => cajaDe(-6.7, -5.3, 6.5, 4.9),
      alPasar: (ray) => enPalanca(ray),
      alPresionar(ray) { if (!enPalanca(ray)) return false; st.arrastra = true; arrastrar(ray); return true; },
      alArrastrar(ray) { if (st.arrastra) arrastrar(ray); },
      alSoltar() { st.arrastra = false; },
      actualizar(dt, t) {
        const quieta = flota();
        if (quieta && st.quieta === false) sonido.tocar('nota', { x: 0.7 }); // justo cuando queda flotando
        st.quieta = quieta;
        const vy = quieta ? 0 : Math.max(-1.3, Math.min(2.2, 1.3 * (st.V / vFlota(st.n) - 1)));
        st.y = Math.max(-2.25, Math.min(2.25, st.y + vy * dt));
        gota.position.set(quieta ? 0 : Math.sin(t * 3) * 0.03, st.y, 0);
        perilla.position.y = RY0 + (RY1 - RY0) * st.V / VMAX;
        rotGota.position.set(2.1, st.y, 0.4);
        const largo = Math.min(1.9, 0.95 * st.V / vFlota(st.n));
        ponerFlecha(fPeso, v3(-0.22, st.y - 0.34, 0.3), v3(-0.22, st.y - 1.29, 0.3));
        fElec.visible = largo > 0.08;
        if (fElec.visible) ponerFlecha(fElec, v3(0.22, st.y + 0.34, 0.3), v3(0.22, st.y + 0.34 + largo, 0.3));
        tl.escribir(estado, quieta ? '¡Flota! Las dos fuerzas son iguales' : vy < 0 ? (st.y <= -2.25 ? 'Llegó abajo: suba el voltaje' : 'Cae: gana el peso') : st.y >= 2.25 ? 'Llegó arriba: baje el voltaje' : 'Sube: gana la fuerza eléctrica');
        fondo.poner((i) => [-2.8 + (i * 1.37) % 5.6, 2.5 - ((t * (0.35 + (i % 3) * 0.12) + i * 0.9) % 5), -0.6, 0.08]);
      },
    };
  };
}

/* ---------- Chadwick ---------- */
const X = { fuente: -6.6, berilio: -3.2, parafina: 2.8, detector: 6.4 };
const CADA = 0.55, V1 = 4.2, V2 = 3.2, V3 = 4; // una partícula alfa cada tanto y su rapidez en cada tramo
const REPISA = v3(2.8, -3.1, 0);

// la reacción, escrita en la pantalla: se resalta lo que está pasando en cada paso del reproductor
const nuclido = (A, Z, S) => `<span class="nuc"><span><b>${A}</b><b>${Z}</b></span>${S}</span>`;
const REACCION = [nuclido(9, 4, 'Be'), '+', nuclido(4, 2, 'He'), '→', nuclido(12, 6, 'C'), '+', nuclido(1, 0, 'n')];
const PASOS_EC = [
  { marcas: [2], nota: 'Sale una partícula alfa (⁴He) hacia el berilio' },
  { marcas: [0, 2, 4, 6], nota: 'El berilio la absorbe: queda carbono y sale un neutrón' },
  { marcas: [6], nota: 'El neutrón sigue su camino hasta el detector' },
];

const MESON_C = -4.3;
// el banco: cada aparato sobre su columna, a la altura del haz
function bancoChadwick(tl, { plomo, be }) {
  const H = MESON_C, hierro = matMetal(tl), poste = (x, arriba, z = 0) => [geoPoste(arriba - H, { r: 0.1, pie: 0.52 }), [x, H, z]], XD = X.detector + 0.7;
  mesa(tl, { ancho: 16.2, fondo: 2.9, alto: 0.3, x: 0.15, y: H, z: -0.1, apoyos: [[X.fuente, 0, 0.55, 0.5], [X.berilio, 0, 0.55, 0.5], [X.parafina - 0.15, -1.0, 0.55, 0.4], [XD - 0.15, 0, 0.55, 0.5], [5.05, -0.1, 1.1, 0.7]] });
  fijo(tl, [poste(X.fuente, -0.75), poste(X.berilio, -1.16), poste(XD, -0.6), poste(X.parafina, -1.3, -1.05),
    [cajita(0.66, 0.24, 1.0, 0.05), [X.berilio, -1.06, 0]], [cajita(1.7, 0.1, 2.0, 0.04), [X.parafina, -1.21, -0.28]], [cajita(0.8, 0.16, 0.9, 0.05), [XD, -0.62, 0]]], hierro);
  // castillo de plomo abierto por delante: adentro se ve el disco de polonio y el canal por donde salen las alfa
  const xf = X.fuente;
  fijo(tl, [[cajita(1.3, 0.54, 1.3, 0.06), [xf, 0.48, 0]], [cajita(1.3, 0.54, 1.3, 0.06), [xf, -0.48, 0]], [cajita(0.4, 0.5, 1.28, 0.03), [xf - 0.45, 0, 0]], [cajita(1.28, 0.5, 0.4, 0.03), [xf, 0, -0.44]]], plomo);
  fijo(tl, [[new THREE.CylinderGeometry(0.17, 0.17, 0.1, 20).rotateZ(Math.PI / 2), [xf - 0.2, 0, 0.1]]], tl.mat({ color: '#E0B23A', emissive: '#8A6A10', emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.4 }));
  sinToque(tl.malla(tl.guardar(cajita(0.36, 2.1, 1.4, 0.06)), be, X.berilio, 0.08, 0));
  // detector: cámara con su ventana hacia el haz; un cable lleva la señal al contador
  fijo(tl, [[acostar(torno([[0, 0], [0.52, 0], [0.54, 0.05], [0.72, 0.06], [0.74, 0.1], [0.74, 0.24], [0.7, 0.29], [0.62, 0.32], [0.62, 1.35], [0.58, 1.46], [0.4, 1.54], [0.36, 1.6], [0.36, 1.78], [0.3, 1.84], [0, 1.84]])), [X.detector - 0.2, 0, 0]], [cajita(1.9, 1.1, 1.1, 0.1), [5.05, H + 0.55, -0.1]]], tl.mat({ color: '#3F4B60', metalness: 0.35, roughness: 0.42 }));
  fijo(tl, [[acostar(torno([[0.6, -0.05], [0.66, -0.04], [0.66, 0.04], [0.6, 0.05]])), [X.detector + 1.05, 0, 0]], ...[-0.5, 0.5].map((d) => [new THREE.CylinderGeometry(0.13, 0.15, 0.12, 18).rotateX(Math.PI / 2), [5.05 + d, H + 0.27, 0.5]])], matMetal(tl, 'metal', '#B9A06A'));
  fijo(tl, [[cajita(1.5, 0.46, 0.05, 0.02), [5.05, H + 0.74, 0.46]]], tl.mat({ color: '#DDEFE3', roughness: 0.5 }));
  fijo(tl, [[geoAlambre(codos([[X.detector + 1.2, -0.5, -0.2], [X.detector + 1.2, H + 0.35, -0.55], [5.9, H + 0.35, -0.45]], 0.5), 0.055)]], tl.mat({ color: '#66789A', roughness: 0.5 }));
  // dónde queda el bloque cuando se saca
  fijo(tl, [[cajita(1.7, 0.05, 1.7, 0.02), [REPISA.x, H + 0.025, 0.05]]], matMadera(tl, '#A9805A'));
}

function chadwick(app, fin) {
  return (tl, zona) => {
    const st = { dentro: true, placas: false, arrastra: false, meta: v3(X.parafina, 0, 0), conteo: -1, cerrado: false, preguntoNeutro: false };
    const plomo = tl.mat({ color: '#5E6775', metalness: 0.5, roughness: 0.5 });
    const be = tl.mat({ color: '#9FB4A8', metalness: 0.6, roughness: 0.4 });
    const cera = tl.mat({ color: '#F3EBD3', roughness: 0.6 });
    const alfa = tl.mat({ color: '#E0B23A', emissive: '#8A6A10', emissiveIntensity: 0.4 });
    const neutro = tl.mat({ color: '#9AA3B2', transparent: true, opacity: 0.6 });
    const proton = tl.mat({ color: '#E5484D', emissive: '#801C20', emissiveIntensity: 0.35 });
    bancoChadwick(tl, { plomo, be });
    tl.cartel('Polonio: lanza alfa', 0.4, X.fuente, 1.35, 0);
    tl.cartel('Berilio', 0.42, X.berilio, 1.65, 0);
    tl.cartel('Detector', 0.42, X.detector + 0.6, 1.4, 0);
    const bloque = tl.malla(tl.guardar(cajita(1.2, 2.3, 1.5, 0.1)), cera, X.parafina, 0, 0);
    const rotBloque = tl.cartel('Parafina (mucho hidrógeno)', 0.4, X.parafina, 1.65, 0);
    const contador = tl.cartel('Señales: 0', 0.55, 5.05, -2.65, 0, { color: '#0F5132', fondo: '#E7F7EC', borde: '#9FD3B0' });
    const placas = new THREE.Group(); tl.raiz.add(placas);
    for (const [s, color] of [[1, '#C8323C'], [-1, '#2B6FE0']]) fijo(tl, [[cajita(2.4, 0.16, 1.4, 0.05), [-0.4, s * 1.15, 0]], [new THREE.CylinderGeometry(0.06, 0.06, 0.5, 10).rotateZ(Math.PI / 2), [-1.65, s * 1.15, -0.6]]], tl.mat({ color, metalness: 0.25, roughness: 0.4 }), placas);
    fijo(tl, [[geoPoste(1.35 - MESON_C, { r: 0.1, pie: 0.45 }), [-1.62, MESON_C, -0.6]]], matMetal(tl), placas);
    tl.cartel('+', 0.5, -2.1, 1.15, 0, {}, placas); tl.cartel('−', 0.5, -2.1, -1.15, 0, {}, placas);
    // camino que seguiría una partícula positiva
    const curva = new THREE.QuadraticBezierCurve3(v3(-1.6, 0, 0.4), v3(0, 0, 0.4), v3(1.3, -0.95, 0.4));
    fijo(tl, Array.from({ length: 13 }, (_, i) => [new THREE.SphereGeometry(0.05, 10, 7), curva.getPoint(i / 12).toArray()]), proton, placas);
    tl.cartel('Una carga + se desviaría así', 0.34, 0.05, -1.75, 0, {}, placas);
    const ecuacion = ecuacionFija(app, REACCION, 'Reacción nuclear del experimento');

    const N = 14;
    const [alfas, neutrones, protones] = [alfa, neutro, proton].map((m) => copias(tl.guardar, bolita(), m, N, tl.raiz));
    const brillo = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFD33D', transparent: true, depthWrite: false })));
    tl.raiz.add(brillo);

    const rep = reproductor({ pasos: [{ t: 'Lanzar alfa', dur: 2.5 }, { t: 'Sale algo del berilio', dur: 2.5 }, { t: 'Detectar', dur: 5 }], accion: { texto: 'Lanzar', icono: IC.play } });
    const bloqueSw = interruptor('Bloque de parafina', true, (v) => mover(v));
    const placasSw = interruptor('Placas cargadas', false, (v) => { st.placas = v; rep.reiniciar(); decir(); });
    zona.append(
      texto('En 1932 <b>James Chadwick</b> lanzó partículas alfa contra berilio. Salía algo que no se veía, atravesaba el plomo y sacaba protones de la parafina.'),
      h('div', { 'data-dock': '' }, rep),
      seccion('Montaje', bloqueSw, placasSw),
      texto('Arrastre el bloque de parafina para sacarlo o ponerlo en el camino.', 'suave'));

    const decir = () => fin.decir(st.dentro ? 'La parafina está en el camino. Apriete <b>Lanzar</b> y cuente las señales del detector.' : 'Sin parafina. Apriete <b>Lanzar</b> y compare las señales.');
    function mover(dentro) {
      st.dentro = dentro; st.meta.copy(dentro ? v3(X.parafina, 0, 0) : REPISA); bloqueSw.poner(dentro); rep.reiniciar(); decir();
    }
    decir();

    const P = new THREE.Plane(v3(0, 0, 1), 0), p = v3();
    const tocar = (ray) => ray.intersectObject(bloque, false).length > 0;
    return {
      caja: () => cajaDe(-7.6, -4.9, 8, 2.5),
      alPasar: tocar,
      alPresionar(ray) { if (!tocar(ray) || !ray.ray.intersectPlane(P, p)) return false; st.arrastra = true; rep.reiniciar(); return true; },
      alArrastrar(ray) { if (st.arrastra && ray.ray.intersectPlane(P, p)) st.meta.set(p.x, p.y, 0); },
      alSoltar() {
        if (!st.arrastra) return;
        st.arrastra = false;
        mover(Math.abs(st.meta.y) < 1.3 && Math.abs(st.meta.x - X.parafina) < 1.8);
      },
      salir() { ecuacion.quitar(); },
      actualizar(dt) {
        const e = rep.actualizar(dt);
        const paso = e.nuevo ? -1 : e.fin ? 2 : e.paso;
        if (paso !== st.paso) { st.paso = paso; const p = PASOS_EC[paso]; ecuacion.marcar(p ? p.marcas : [], p ? p.nota : 'La reacción que descubre el neutrón'); }
        bloque.position.lerp(st.meta, Math.min(1, dt * 12));
        // al bajar o subir pasa por delante de su plataforma, sin atravesarla
        const baja = Math.min(1, Math.max(0, -bloque.position.y / 3.1)); bloque.position.z = Math.abs(bloque.position.x - X.parafina) < 1.6 ? 1.5 * Math.sin(Math.PI * baja) : 0;
        rotBloque.position.set(bloque.position.x, bloque.position.y + 1.65 - 0.2 * baja, 0);
        placas.visible = st.placas;
        const t1 = (X.berilio - X.fuente) / V1, t2 = (X.parafina - X.berilio) / V2, t3 = (X.detector - X.parafina) / V3;
        const puesto = st.dentro && !st.arrastra;
        let senales = 0, destello = 0;
        const desde = (i) => e.t - i * CADA, hasta = puesto ? t1 + t2 : t1 + (X.detector + 0.2 - X.berilio) / V2; // desde: tiempo desde que salió esa alfa
        alfas.poner((i) => { const u = desde(i); return u > 0 && u < t1 ? [X.fuente + 0.7 + u * V1 * 0.82, Math.sin(i * 2.1) * 0.12, 0, 0.24] : null; });
        neutrones.poner((i) => { const u = desde(i); return u >= t1 && u < hasta ? [X.berilio + (u - t1) * V2, Math.sin(i * 1.3) * 0.25, 0, 0.2] : null; });
        protones.poner((i) => { const u = desde(i); return puesto && u >= t1 + t2 && u < t1 + t2 + t3 ? [X.parafina + (u - t1 - t2) * V3, Math.sin(i * 3.7) * 0.3, 0, 0.2] : null; });
        for (let i = 0; i < N; i++) {
          const u = desde(i);
          // sin parafina casi nada marca: los neutrones atraviesan el detector
          const llega = puesto ? t1 + t2 + t3 : hasta;
          if (u >= llega && (puesto || i % 7 === 3)) { senales++; if (u - llega < 0.18) destello = 1 - (u - llega) / 0.18; }
        }
        brillo.visible = destello > 0;
        brillo.position.set(X.detector + 0.1, 0, 0.8); brillo.scale.setScalar(1 + destello * 1.3);
        if (senales !== st.conteo) { if (st.conteo >= 0 && senales === st.conteo + 1) sonido.tocar('detector'); st.conteo = senales; tl.escribir(contador, `Señales: ${senales}`); }
        if (!e.fin) st.cerrado = false;
        else if (!st.cerrado) { // una sola vez por lanzamiento, para no tapar la respuesta
          st.cerrado = true;
          if (st.placas && !st.preguntoNeutro) { st.preguntoNeutro = true; fin.preguntar('neutro'); }
          else if (puesto) fin.preguntar('masa');
          else if (st.placas) fin.preguntar('neutro');
          else fin.decir('Sin parafina casi no hay señales: lo que sale del berilio atraviesa el detector sin marcarlo. Ponga el bloque y repita.');
        }
      },
    };
  };
}

export function escenaMillikan(app, grupo) {
  const fin = cierre(app, 'modelos/millikan', [
    { id: 'millikan', q: 'Mire las cargas que anotó. ¿Qué tienen en común?', op: ['Todas son múltiplos de 1,6 × 10⁻¹⁹ C', 'Pueden tener cualquier valor', 'Todas son iguales'], ok: 0,
      si: 'La carga viene en “paquetes”: 1,6 × 10⁻¹⁹ C es la carga de un electrón.', no: 'Mire la última columna de la tabla.' },
  ]);
  const esc = conPartes(app, grupo, [['m', 'Millikan', millikan(app, fin)]]);
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}

export function escenaChadwick(app, grupo) {
  const fin = cierre(app, 'modelos/chadwick', [
    { id: 'masa', q: 'La parafina suelta protones. ¿Qué los golpea?', op: ['Algo sin carga y de masa parecida a la del protón', 'Un electrón', 'Luz visible'], ok: 0,
      si: 'Chadwick lo llamó neutrón. Explica por qué los núcleos pesan más que sus protones.', no: 'Para sacar un protón hace falta golpearlo con algo que tenga una masa parecida.' },
    { id: 'neutro', q: '¿Por qué las placas cargadas no desvían lo que sale del berilio?', op: ['Porque no tiene carga', 'Porque va muy lento', 'Porque es un protón'], ok: 0,
      si: 'El neutrón es neutro: ni la placa + ni la − lo atraen.', no: 'Las placas solo pueden empujar o atraer cargas.' },
  ]);
  const esc = conPartes(app, grupo, [['c', 'Chadwick', chadwick(app, fin)]]);
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
