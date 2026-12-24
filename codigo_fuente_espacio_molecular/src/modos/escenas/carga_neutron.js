// Dos experimentos que completaron el átomo: la gota de aceite de Millikan (1909, carga del electrón)
// y el bombardeo de berilio de Chadwick (1932, el neutrón)
import * as THREE from 'three';
import { h, seccion, boton, interruptor, reproductor, aviso, IC } from '../../ui.js';
import { flecha, ponerFlecha } from '../../graficos.js';
import { texto, ecuacionFija } from '../comun.js';
import { texturaSuave } from './util.js';
import { taller, cierre, conPartes, cajaDe, v3, dec } from './taller.js';

/* ---------- Millikan ---------- */
// gota de 3,3 × 10⁻¹⁵ kg entre placas separadas 5 mm: flota cuando q · V / d = m · g
const MGD = 1617; // m·g·d en unidades de 10⁻¹⁹ J, así q (10⁻¹⁹ C) = MGD / V
const E = 1.6;
const vFlota = (n) => MGD / (E * n);
const VMAX = 1100;

function millikan(app, fin) {
  return (tl, zona) => {
    const st = { V: 0, n: 0, y: 0, medidas: [], arrastra: false, gota: 0 };
    const metal = tl.mat({ color: '#8C96A8', metalness: 0.7, roughness: 0.35 });
    const aceite = tl.mat({ color: '#E8A33B', roughness: 0.15, transparent: true, opacity: 0.95 });
    const oscuro = tl.mat({ color: '#2A3242', roughness: 0.5 });
    tl.caja(7, 0.3, 3, metal, 0, 2.75, 0); tl.caja(7, 0.3, 3, metal, 0, -2.75, 0);
    tl.cartel('Placa positiva (+)', 0.42, -2.6, 3.35, 0, { color: '#C8323C' });
    tl.cartel('Placa negativa (−)', 0.42, -2.6, -3.35, 0, { color: '#2B5FC8' });
    // rociador y microscopio
    tl.bola(0.55, oscuro, 0, 4.2, 0); tl.cil(0.16, 0.8, oscuro, 0, 3.45, 0);
    tl.cartel('Rociador de aceite', 0.38, 2.4, 4.2, 0);
    const tubo = tl.cil(0.42, 2.2, oscuro, -5.2, 0, 0); tubo.rotation.z = Math.PI / 2;
    tl.cil(0.55, 0.3, metal, -4.0, 0, 0).rotation.z = Math.PI / 2;
    tl.cartel('Microscopio', 0.38, -5.2, 0.95, 0);
    // gotas de fondo, cayendo
    const fondo = [];
    const tenue = tl.mat({ color: '#E8A33B', transparent: true, opacity: 0.3 });
    for (let i = 0; i < 9; i++) fondo.push(tl.bola(0.08, tenue, -2.8 + (i * 1.37) % 5.6, 0, -0.9));
    const gota = tl.bola(0.32, aceite, 0, 0, 0);
    const rotGota = tl.cartel('Gota con carga −', 0.4, 1.9, 0, 0.4);
    const fPeso = flecha('#5B667A', 0.06), fElec = flecha('#E0571F', 0.06);
    tl.raiz.add(fPeso, fElec);
    // palanca del voltaje (se arrastra)
    const RY0 = -2.2, RY1 = 2.2;
    tl.cil(0.09, RY1 - RY0, oscuro, 5, 0, 0);
    const perilla = tl.bola(0.42, tl.mat({ color: '#1E6BFF', roughness: 0.3 }), 5, RY0, 0);
    const toque = tl.caja(1.6, RY1 - RY0 + 1, 1.2, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), 5, 0, 0);
    const rotV = tl.cartel('Voltaje: 0 V', 0.48, 5, 3.1, 0);
    const estado = tl.cartel('Suba el voltaje', 0.46, 0, -4.3, 0);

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
      st.gota++; st.y = 0.6;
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
      caja: () => cajaDe(-6.6, -4.8, 6.4, 4.9),
      alPasar: (ray) => enPalanca(ray),
      alPresionar(ray) { if (!enPalanca(ray)) return false; st.arrastra = true; arrastrar(ray); return true; },
      alArrastrar(ray) { if (st.arrastra) arrastrar(ray); },
      alSoltar() { st.arrastra = false; },
      actualizar(dt, t) {
        const quieta = flota();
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
        fondo.forEach((g, i) => { g.position.y = 2.5 - ((t * (0.35 + (i % 3) * 0.12) + i * 0.9) % 5); });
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

function chadwick(app, fin) {
  return (tl, zona) => {
    const st = { dentro: true, placas: false, arrastra: false, meta: v3(X.parafina, 0, 0), conteo: -1, cerrado: false, preguntoNeutro: false };
    const plomo = tl.mat({ color: '#5E6775', metalness: 0.5, roughness: 0.5 });
    const be = tl.mat({ color: '#9FB4A8', metalness: 0.6, roughness: 0.4 });
    const cera = tl.mat({ color: '#F3EBD3', roughness: 0.6 });
    const alfa = tl.mat({ color: '#E0B23A', emissive: '#8A6A10', emissiveIntensity: 0.4 });
    const neutro = tl.mat({ color: '#9AA3B2', transparent: true, opacity: 0.6 });
    const proton = tl.mat({ color: '#E5484D', emissive: '#801C20', emissiveIntensity: 0.35 });
    tl.caja(1.3, 1.5, 1.3, plomo, X.fuente, 0, 0);
    tl.caja(0.55, 2.2, 1.4, be, X.berilio, 0, 0);
    const det = tl.cil(0.65, 1.8, tl.mat({ color: '#3A4558', metalness: 0.4, roughness: 0.4 }), X.detector + 0.7, 0, 0); det.rotation.z = Math.PI / 2;
    tl.cartel('Polonio: lanza alfa', 0.4, X.fuente, 1.35, 0);
    tl.cartel('Berilio', 0.42, X.berilio, 1.65, 0);
    tl.cartel('Detector', 0.42, X.detector + 0.6, 1.4, 0);
    const bloque = tl.caja(1.2, 2.3, 1.5, cera, X.parafina, 0, 0);
    const rotBloque = tl.cartel('Parafina (mucho hidrógeno)', 0.4, X.parafina, 1.65, 0);
    const repisa = tl.caja(2.4, 0.16, 1.8, tl.mat({ color: '#C9A27A', roughness: 0.8 }), REPISA.x, REPISA.y - 1.3, 0);
    repisa.visible = true;
    const contador = tl.cartel('Señales: 0', 0.55, X.detector, -1.7, 0, { color: '#0F5132', fondo: '#E7F7EC', borde: '#9FD3B0' });
    const placas = new THREE.Group(); tl.raiz.add(placas);
    tl.caja(2.4, 0.16, 1.4, tl.mat({ color: '#C8323C', metalness: 0.4, roughness: 0.4 }), -0.4, 1.15, 0, placas);
    tl.caja(2.4, 0.16, 1.4, tl.mat({ color: '#2B6FE0', metalness: 0.4, roughness: 0.4 }), -0.4, -1.15, 0, placas);
    tl.cartel('+', 0.5, -1.9, 1.15, 0, {}, placas); tl.cartel('−', 0.5, -1.9, -1.15, 0, {}, placas);
    // camino que seguiría una partícula positiva
    const curva = new THREE.QuadraticBezierCurve3(v3(-1.6, 0, 0.4), v3(0, 0, 0.4), v3(1.3, -0.95, 0.4));
    const puntos = [];
    for (let i = 0; i <= 12; i++) puntos.push(tl.bola(0.05, proton, ...curva.getPoint(i / 12).toArray(), placas));
    tl.cartel('Una carga + se desviaría así', 0.34, -0.4, -1.75, 0, {}, placas);
    const ecuacion = ecuacionFija(app, REACCION, 'Reacción nuclear del experimento');

    const N = 14;
    const hacer = (m, r) => Array.from({ length: N }, () => tl.bola(r, m, 0, 0, 0));
    const alfas = hacer(alfa, 0.24), neutrones = hacer(neutro, 0.2), protones = hacer(proton, 0.2);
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
        rotBloque.position.set(bloque.position.x, bloque.position.y + 1.65, 0);
        placas.visible = st.placas;
        const t1 = (X.berilio - X.fuente) / V1, t2 = (X.parafina - X.berilio) / V2, t3 = (X.detector - X.parafina) / V3;
        const puesto = st.dentro && !st.arrastra;
        let senales = 0, destello = 0;
        for (let i = 0; i < N; i++) {
          const u = e.t - i * CADA; // tiempo desde que salió esta alfa
          alfas[i].visible = u > 0 && u < t1;
          if (alfas[i].visible) alfas[i].position.set(X.fuente + 0.7 + u * V1 * 0.82, Math.sin(i * 2.1) * 0.12, 0);
          const hasta = puesto ? t1 + t2 : t1 + (X.detector + 0.2 - X.berilio) / V2;
          neutrones[i].visible = u >= t1 && u < hasta;
          if (neutrones[i].visible) neutrones[i].position.set(X.berilio + (u - t1) * V2, Math.sin(i * 1.3) * 0.25, 0);
          protones[i].visible = puesto && u >= t1 + t2 && u < t1 + t2 + t3;
          if (protones[i].visible) protones[i].position.set(X.parafina + (u - t1 - t2) * V3, Math.sin(i * 3.7) * 0.3, 0);
          // sin parafina casi nada marca: los neutrones atraviesan el detector
          const llega = puesto ? t1 + t2 + t3 : hasta;
          if (u >= llega && (puesto || i % 7 === 3)) { senales++; if (u - llega < 0.18) destello = 1 - (u - llega) / 0.18; }
        }
        brillo.visible = destello > 0;
        brillo.position.set(X.detector + 0.1, 0, 0.8); brillo.scale.setScalar(1 + destello * 1.3);
        if (senales !== st.conteo) { st.conteo = senales; tl.escribir(contador, `Señales: ${senales}`); }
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
