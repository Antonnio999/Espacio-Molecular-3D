// Circuitos en serie y en paralelo, con multímetro (Física OA 10)
import * as THREE from 'three';
import { h, seccion, segmentado, interruptor, boton, aviso, menosMovimiento, enTope } from '../../ui.js';
import { bloqueCalculo, ponerCalculo, ponerAviso, D, cociente } from '../../notacion_vista.js';
import { texto } from '../comun.js';
import { texturaSuave } from './util.js';
import { taller, cierre, cajaDe, v3, dec } from './taller.js';
import { resolver, R_AMPOLLETA } from './circuito_calc.js';
import { ampolleta, torno } from '../../piezas.js';
import { sonido } from '../../sonido.js';

const MAX = 4, Y = 2.6; // ampolletas como máximo · alto del cable de arriba (y bajo, −Y)
const num = (x, d = 2) => (Number.isFinite(x) ? dec(x, d) : '∞');

export function escenaCircuito(app, grupo) {
  const tl = taller(grupo);
  const st = { tipo: 'serie', V: 6, cerrado: true, puestas: [true, true], medir: 'quitar', medido: null, arrastra: false, t: 0, previa: null };
  const fin = cierre(app, 'circuitos/circuito', [
    { id: 'serie', q: 'En serie, desatornilló una ampolleta. ¿Qué pasó con las otras?', op: ['Se apagaron todas', 'Siguen encendidas'], ok: 0,
      si: 'Hay un solo camino: si se corta en un punto, no pasa corriente por ninguna parte.', no: 'Mire cuántos caminos tiene la corriente.' },
    { id: 'paralelo', q: 'En paralelo, desatornilló una. ¿Qué pasó con las otras?', op: ['Se apagaron todas', 'Siguen encendidas'], ok: 1,
      si: 'Cada ampolleta tiene su propio camino. Así se conectan las lámparas y enchufes de una casa.', no: 'Siga con la vista los puntos azules: ¿por dónde siguen pasando?' },
    { id: 'brillo', q: 'Con más ampolletas en serie, ¿cómo brilla cada una?', op: ['Menos', 'Igual', 'Más'], ok: 0,
      si: 'La resistencia total sube, pasa menos corriente y cada ampolleta recibe menos voltaje.', no: 'Compare el brillo con dos y con tres ampolletas.' },
  ]);

  const cobre = tl.mat({ color: '#C8754A', metalness: 0.6, roughness: 0.35 });
  const metal = tl.mat({ color: '#9BA4B0', metalness: 0.75, roughness: 0.3 });
  // pila
  const pila = new THREE.Group(); pila.position.set(-6.4, 0, 0); tl.raiz.add(pila);
  tl.cil(0.75, 2.4, tl.mat({ color: '#2A3242', roughness: 0.4 }), 0, -0.1, 0, pila);
  tl.cil(0.76, 0.8, tl.mat({ color: '#E0B23A', roughness: 0.4 }), 0, 0.5, 0, pila);
  tl.cil(0.25, 0.3, metal, 0, 1.25, 0, pila);
  tl.cartel('+', 0.5, -1.15, 1.1, 0, { color: '#C8323C' }, pila); tl.cartel('−', 0.5, -1.15, -1.1, 0, { color: '#2B5FC8' }, pila);
  const rotPila = tl.cartel('Pila de 6 V', 0.62, 0, -1.95, 0.4, {}, pila);
  rotPila.userData.prio = 1;
  // interruptor, en el cable de abajo
  const sw = new THREE.Group(); sw.position.set(-4.6, -Y, 0); tl.raiz.add(sw);
  tl.bola(0.17, metal, -0.6, 0, 0, sw); tl.bola(0.17, metal, 0.6, 0, 0, sw);
  const hoja = new THREE.Group(); hoja.position.set(-0.6, 0, 0); sw.add(hoja);
  tl.caja(1.25, 0.14, 0.28, tl.mat({ color: '#E5484D', roughness: 0.4 }), 0.62, 0, 0, hoja);
  const toqueSw = tl.caja(1.8, 1.4, 1, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), 0, 0.2, 0, sw);
  const rotSw = tl.cartel('Cerrado', 0.62, -4.6, -Y - 0.72, 0);
  rotSw.userData.prio = 1;
  // caja de repuestos: desde aquí se arrastra una ampolleta nueva
  const caja = new THREE.Group(); caja.position.set(6.9, -2.9, 0.4); tl.raiz.add(caja);
  tl.caja(1.6, 0.7, 1.2, tl.mat({ color: '#C9A27A', roughness: 0.8 }), 0, -0.4, 0, caja);
  const repuesto = ampolleta(tl, { y: -0.16, escala: 0.72, padre: caja }).vidrio;
  tl.cartel('Repuesto', 0.62, 0, -1.2, 0.7, {}, caja).userData.prio = 1;
  // multímetro
  const medidor = tl.cartel('Multímetro: —', 0.62, 0, 5.55, 0, { color: '#0F5132', fondo: '#E7F7EC', borde: '#9FD3B0' });
  medidor.userData.prio = 1;
  // la frase del brillo y el aviso en el lugar donde se corta el camino
  const rotBrillo = tl.cartel('—', 0.62, 0.6, -4.25, 0.4, { color: '#6B4A00', fondo: '#FFF5D6', borde: '#F2D58A' });
  rotBrillo.userData.prio = 1;
  const rotCorte = tl.cartel('Aquí se corta el camino', 0.55, 0, 0, 0.6, { color: '#A4262E', fondo: '#FDECEC', borde: '#E5989B' });
  rotCorte.userData.prio = 2;
  const cruz = tl.cartel('✕', 0.62, 0, 0, 0.7, { color: '#C8323C', fondo: null, borde: null, contorno: '#FFFFFF' });

  // ampolletas (se crean las 4 y se muestran las que haga falta)
  const portalamparas = tl.guardar(torno([[0.32, 0.14], [0.36, 0.14], [0.42, 0.08], [0.46, -0.06], [0.46, -0.12], [0, -0.12]])), matPorta = tl.mat({ color: '#3A4558', roughness: 0.5 });
  const pieza3 = (geo, m, padre) => tl.malla(geo, m, 0, 0, 0, padre);
  const amps = Array.from({ length: MAX }, (_, i) => {
    const g = new THREE.Group(); tl.raiz.add(g);
    const cuerpo = new THREE.Group(); g.add(cuerpo);
    const { encender } = ampolleta(tl, { padre: cuerpo });
    pieza3(portalamparas, matPorta, g);
    const halo = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFC93C', transparent: true, depthWrite: false })));
    halo.position.y = 1.05; cuerpo.add(halo);
    const toque = tl.caja(1.5, 2, 1.3, tl.basico({ transparent: true, opacity: 0, depthWrite: false }), 0, 0.8, 0, g);
    toque.userData.i = i;
    tl.cartel(`A${i + 1}`, 0.34, 0, -0.45, 0.6, {}, g);
    return { g, cuerpo, encender, halo, toque };
  });

  // vista previa de 0,6 s al tocar un componente: se ilumina y un pulso recorre el camino que va a cambiar; después se aplica lo mismo que haría su botón
  const resalte = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFD76A', transparent: true, depthWrite: false, depthTest: false })));
  const pulso = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#1E6BFF', transparent: true, depthWrite: false, depthTest: false })));
  [resalte, pulso].forEach((q) => { q.visible = false; q.renderOrder = 9; tl.raiz.add(q); });

  // cables y electrones: se rehacen al cambiar el montaje
  const cables = new THREE.Group(); tl.raiz.add(cables);
  const matElec = tl.basico({ color: '#2B6FE0' });
  const matQuieto = tl.basico({ color: '#8FA8CF', transparent: true, opacity: 0.4, depthWrite: false }); // sin corriente
  let tramos = [], puntos = [];
  const posX = () => {
    const n = st.puestas.length;
    if (st.tipo === 'serie') return { 1: [0], 2: [-2, 2], 3: [-3, 0, 3], 4: [-3.6, -1.2, 1.2, 3.6] }[n];
    return [-2.7, -0.4, 1.9, 4.2].slice(0, n);
  };
  function cable(a, b) { if (a.distanceTo(b) > 0.01) tl.varilla(a, b, 0.07, cobre, cables); }
  function armar() {
    cables.clear(); tramos = [];
    const xs = posX(), L = -6.4;
    const I = resolver(st);
    const tramo = (pts, corr) => tramos.push({ pts, I: corr });
    if (st.tipo === 'serie') {
      const R = 6.2;
      cable(v3(L, 1.4), v3(L, Y)); cable(v3(L, Y), v3(R, Y)); cable(v3(R, Y), v3(R, -Y));
      cable(v3(R, -Y), v3(-4, -Y)); cable(v3(-5.2, -Y), v3(L, -Y)); cable(v3(L, -Y), v3(L, -1.3));
      tramo([v3(L, 1.4), v3(L, Y), v3(R, Y), v3(R, -Y), v3(L, -Y), v3(L, -1.3)], I.I);
    } else {
      const ult = xs[xs.length - 1];
      cable(v3(L, 1.4), v3(L, Y)); cable(v3(L, Y), v3(ult, Y));
      cable(v3(ult, -Y), v3(-4, -Y)); cable(v3(-5.2, -Y), v3(L, -Y)); cable(v3(L, -Y), v3(L, -1.3));
      xs.forEach(x => cable(v3(x, Y), v3(x, -Y)));
      let resto = I.I, antes = L;
      xs.forEach((x, i) => {
        tramo([v3(antes, Y), v3(x, Y)], resto);
        tramo([v3(x, Y), v3(x, -Y)], I.amp[i].I);
        tramo([v3(x, -Y), v3(antes, -Y)], resto);
        resto -= I.amp[i].I; antes = x;
      });
      tramo([v3(L, 1.4), v3(L, Y)], I.I); tramo([v3(L, -Y), v3(L, -1.3)], I.I);
    }
    // un punto cada 0,75 unidades de cada tramo
    puntos.forEach(p => tl.raiz.remove(p.m));
    puntos = [];
    tramos.forEach(tr => {
      tr.largos = tr.pts.slice(1).map((p, i) => p.distanceTo(tr.pts[i]));
      tr.total = tr.largos.reduce((a, b) => a + b, 0);
      tr.fase = 0;
      const n = Math.max(1, Math.round(tr.total / 0.75));
      for (let i = 0; i < n; i++) puntos.push({ tr, k: i / n, m: tl.bola(0.1, tr.I > 0 ? matElec : matQuieto, 0, 0, 0.14) });
    });
    amps.forEach((a, i) => {
      a.g.visible = i < st.puestas.length;
      if (!a.g.visible) return;
      a.g.position.set(xs[i], st.tipo === 'serie' ? Y : -0.7, 0.15);
    });
    marcarCorte(xs, I.I);
  }
  // dónde está cortado el camino: en el interruptor abierto o en el portalámparas vacío
  function marcarCorte(xs, I) {
    const suelta = st.puestas.indexOf(false);
    let p = null;
    if (!st.cerrado) p = { x: -4.6, y: -Y, rx: -1.5, ry: -1.6 };
    else if (I <= 0 && suelta >= 0) p = st.tipo === 'serie' ? { x: xs[suelta], y: Y, rx: xs[suelta], ry: 1.3 } : { x: xs[suelta], y: -0.7, rx: xs[suelta], ry: -1.75 };
    rotCorte.visible = cruz.visible = !!p;
    if (!p) return;
    rotCorte.position.set(p.rx, p.ry, 0.6);
    cruz.position.set(p.x, p.y + (st.cerrado ? 0.3 : 0), 0.7);
  }
  function fraseBrillo(r) {
    if (r.I <= 0) return 'Sin corriente: las ampolletas no reciben voltaje';
    if (st.tipo === 'paralelo') return `Cada ampolleta recibe los ${st.V} V`;
    return `Cada ampolleta recibe ${dec(st.V / st.puestas.length, st.V % st.puestas.length ? 1 : 0)} V de ${st.V} V`;
  }
  function enTramo(tr, d, out) {
    let i = 0;
    while (i < tr.largos.length - 1 && d > tr.largos[i]) { d -= tr.largos[i]; i++; }
    return out.lerpVectors(tr.pts[i], tr.pts[i + 1], tr.largos[i] ? d / tr.largos[i] : 0);
  }

  const resumen = h('div', { class: 'leyenda' });
  const bCorriente = bloqueCalculo(null); // I = V ÷ R, con la notación elegida en Ajustes
  const lectura = h('p', { class: 'ptxt' });
  const swInt = interruptor('Interruptor', true, (v) => { st.cerrado = v; cambio(); });
  const segV = segmentado([['6', '6 V'], ['12', '12 V']], '6', (v) => { st.V = +v; cambio(); });
  const segTipo = segmentado([['serie', 'Serie'], ['paralelo', 'Paralelo']], st.tipo, (v) => { st.tipo = v; st.puestas.fill(true); st.medido = null; cambio(); });
  const segMedir = segmentado([['quitar', 'Desatornillar'], ['V', 'V'], ['A', 'A'], ['O', 'Ω'], ['W', 'W']], st.medir, (v) => { st.medir = v; st.medido = null; pintar(); });
  const bMas = boton('+ Ampolleta', () => agregar()), bMenos = boton('− Ampolleta', () => sacar());
  app.panel.append(
    texto('La <b>corriente</b> (A) es la carga que pasa cada segundo; el <b>voltaje</b> (V) la empuja; la <b>resistencia</b> (Ω) la frena. La <b>potencia</b> (W = V · A) es la energía que se usa cada segundo.'),
    texto('En serie, mida la corriente (<b>A</b>) en la pila y en cada ampolleta: es la misma. La corriente no se gasta; lo que sale como luz y calor es <b>energía</b>.'),
    seccion('Conexión', segTipo),
    seccion('Montaje', segV,
      h('div', { class: 'acciones' }, bMas, bMenos), swInt),
    seccion('Al tocar una ampolleta', segMedir),
    seccion('Todo el circuito', resumen, bCorriente),
    lectura,
    texto(`Cada ampolleta tiene ${R_AMPOLLETA} Ω (se supone constante). Los puntos azules son electrones: van desde el polo − al +.`, 'suave'));

  function pintar() {
    const r = resolver(st);
    enTope(bMas, st.puestas.length >= MAX); enTope(bMenos, st.puestas.length <= 1);
    resumen.innerHTML = '';
    tl.escribir(rotBrillo, fraseBrillo(r));
    [['Resistencia total', `${num(r.Req, 1)} Ω`], ['Corriente total', `${num(r.I)} A`], ['Potencia total', `${num(r.P)} W`], ['Energía en 1 hora', `${num(r.P)} Wh`]]
      .forEach(([a, b]) => resumen.append(h('div', { class: 'ley' }, a, h('b', {}, b))));
    resumen.append(h('p', { class: 'ptxt' }, fraseBrillo(r)));
    if (r.I > 0 && Number.isFinite(r.Req)) ponerCalculo(bCorriente, cociente(D(st.V, 'V'), D(r.Req, 'Ω')), { d: 2, titulo: 'Corriente total: voltaje ÷ resistencia', unidadFinal: 'A' });
    else ponerAviso(bCorriente, 'Sin corriente: el camino está cortado.');
    const m = st.medido;
    let t = 'Multímetro: —';
    if (m !== null && st.medir !== 'quitar') {
      const x = m === 'pila' ? { V: st.V, I: r.I, R: r.Req, P: r.P } : { V: r.amp[m].V, I: r.amp[m].I, R: st.puestas[m] ? R_AMPOLLETA : Infinity, P: r.amp[m].P };
      const de = m === 'pila' ? 'Circuito' : `A${m + 1}`;
      t = { V: `${de}: ${num(x.V)} V`, A: `${de}: ${num(x.I)} A`, O: `${de}: ${num(x.R, 1)} Ω`, W: `${de}: ${num(x.P)} W` }[st.medir];
    }
    tl.escribir(medidor, t);
    lectura.textContent = t !== 'Multímetro: —' ? t : st.medir === 'quitar' ? 'Toque una ampolleta para desatornillarla o volver a ponerla.' : 'Toque una ampolleta o la pila para medir.';
  }
  // el mismo sonido, se toque el botón o la pieza: el interruptor, la pila o una ampolleta que se atornilla
  let previo = null;
  function oir() {
    const ya = [st.cerrado, st.V, st.puestas.filter(Boolean).length, st.puestas.length];
    if (previo) {
      if (previo[0] !== ya[0]) sonido.tocar(st.cerrado ? 'interruptor' : 'interruptor:no');
      else if (previo[1] !== ya[1]) sonido.tocar('metal:suave');
      else if (previo[2] !== ya[2] || previo[3] !== ya[3]) sonido.tocar('vidrio', { x: 0.6 });
    }
    previo = ya;
  }
  function cambio() {
    oir();
    tl.escribir(rotPila, `Pila de ${st.V} V`);
    tl.escribir(rotSw, st.cerrado ? 'Cerrado' : 'Abierto');
    swInt.poner(st.cerrado);
    armar(); pintar(); decir();
  }
  function decir() {
    const sueltas = st.puestas.filter(p => !p).length;
    if (sueltas && st.puestas.length > 1) { fin.preguntar(st.tipo); return; }
    if (st.tipo === 'serie' && st.puestas.length >= 3) { fin.preguntar('brillo'); return; }
    fin.decir(!st.cerrado ? 'El interruptor está <b>abierto</b>: el camino está cortado y no hay corriente.'
      : st.tipo === 'serie' ? '<b>Serie:</b> un solo camino. Toque una ampolleta para desatornillarla, o agregue otra.'
        : '<b>Paralelo:</b> cada ampolleta tiene su camino. Toque una para desatornillarla.');
  }
  function agregar() {
    if (st.puestas.length >= MAX) { aviso(`Caben ${MAX} ampolletas.`, 'info'); return; }
    st.puestas.push(true); cambio();
  }
  function sacar() {
    if (st.puestas.length <= 1) { aviso('El circuito necesita al menos una ampolleta.', 'info'); return; }
    st.puestas.pop(); if (st.medido !== 'pila' && st.medido >= st.puestas.length) st.medido = null; cambio();
  }
  // puntos por donde correrá el pulso de la vista previa
  const L0 = -6.4;
  const caminoDe = (cual) => {
    if (st.tipo === 'serie') return tramos[0].pts;
    if (typeof cual === 'number') return tramos[3 * cual + 1].pts;
    const xs = posX(), u = xs[xs.length - 1];
    return [v3(L0, 1.4), v3(L0, Y), v3(u, Y), v3(u, -Y), v3(L0, -Y), v3(L0, -1.3)];
  };
  const puntoEn = (pts, k) => {
    const largos = pts.slice(1).map((q, i) => q.distanceTo(pts[i])), total = largos.reduce((a, b) => a + b, 0);
    let d = Math.min(0.999, k) * total, i = 0;
    while (i < largos.length - 1 && d > largos[i]) { d -= largos[i]; i++; }
    return pts[i].clone().lerp(pts[i + 1], largos[i] ? d / largos[i] : 0);
  };
  function terminarPrevia() {
    const q = st.previa; if (!q) return;
    st.previa = null; resalte.visible = pulso.visible = false;
    q.accion();
  }
  function previsualizar(pos, camino, accion) {
    terminarPrevia();
    if (menosMovimiento()) { accion(); return; } // con movimiento reducido, sin pulso: se aplica de inmediato
    st.previa = { t: 0, dur: 0.6, camino, accion };
    resalte.position.copy(pos); resalte.visible = pulso.visible = true;
    if (app.despertar) app.despertar(900);
  }
  cambio();
  // el montaje de siempre (6 V, dos ampolletas) con la conexión pedida y, si se indica, una ampolleta suelta
  app.ganchos.fijar = (tipo, falta) => {
    st.previa = null; resalte.visible = pulso.visible = false;
    Object.assign(st, { tipo, V: 6, cerrado: true, puestas: [0, 1].map((i) => i !== falta), medir: 'quitar', medido: null });
    segTipo.poner(tipo); segV.poner('6'); segMedir.poner('quitar');
    cambio();
  };
  const todo = () => cajaDe(-8, -4.8, 8.2, 6.15, 1.2);
  requestAnimationFrame(() => { if (tl.raiz.parent) app.encuadrarLibre(todo(), v3(0, 0.12, 1)); });

  const P = new THREE.Plane(v3(0, 0, 1), -0.4), p = v3();
  const tocado = (ray) => {
    const hit = ray.intersectObjects([toqueSw, pila, repuesto, ...amps.filter(a => a.g.visible).map(a => a.toque)], true)[0];
    if (!hit) return null;
    const o = hit.object;
    if (o === toqueSw) return 'sw';
    if (o === repuesto) return 'repuesto';
    if (o.userData.i !== undefined) return o.userData.i;
    return 'pila';
  };
  return {
    caja: todo,
    // la manito sobre lo que se puede tocar; el repuesto además se arrastra
    alPasar: (ray) => { const o = tocado(ray); return o === null ? false : o === 'repuesto' ? true : 'pointer'; },
    alPresionar(ray) { if (tocado(ray) !== 'repuesto') return false; st.arrastra = true; return true; },
    alArrastrar(ray) { if (st.arrastra && ray.ray.intersectPlane(P, p)) repuesto.position.copy(p).sub(caja.position); },
    alSoltar() {
      if (!st.arrastra) return;
      st.arrastra = false;
      const q = repuesto.position.clone().add(caja.position);
      // soltada dentro del circuito (o solo tocada) se conecta
      if ((Math.abs(q.x) < 6.6 && Math.abs(q.y) < 3.6) || repuesto.position.distanceTo(v3(0, 0.35, 0)) < 0.3) agregar();
      repuesto.position.set(0, 0.35, 0);
    },
    alTocar(ray) {
      const o = tocado(ray);
      if (o === null || o === 'repuesto') return;
      if (o === 'sw') { previsualizar(v3(-4.6, -Y, 0.5), caminoDe('sw'), () => { st.cerrado = !st.cerrado; cambio(); }); return; }
      if (st.medir === 'quitar') {
        // desatornillar o volver a poner la ampolleta; la pila cambia de 6 V a 12 V (como su botón)
        if (o === 'pila') previsualizar(v3(-6.4, 0.2, 0.9), caminoDe('pila'), () => { st.V = st.V === 6 ? 12 : 6; segV.poner(String(st.V)); cambio(); });
        else previsualizar(amps[o].g.position.clone().add(v3(0, 0.95, 0.5)), caminoDe(o), () => { if (o < st.puestas.length) { st.puestas[o] = !st.puestas[o]; cambio(); } });
        return;
      }
      st.medido = o; pintar();
    },
    actualizar(dt) {
      st.t += dt;
      const r = resolver(st);
      hoja.rotation.z += ((st.cerrado ? 0 : 0.6) - hoja.rotation.z) * Math.min(1, dt * 12);
      amps.forEach((a, i) => {
        if (!a.g.visible) return;
        const b = Math.sqrt(Math.min(1, r.amp[i].P / 12)); // 12 W = brillo máximo
        a.encender(b);
        a.halo.visible = b > 0.02; a.halo.scale.setScalar(1 + b * 2.6); a.halo.material.opacity = Math.min(1, b * 1.1);
        a.cuerpo.position.y += ((st.puestas[i] ? 0 : 0.75) - a.cuerpo.position.y) * Math.min(1, dt * 10);
        a.cuerpo.rotation.y = a.cuerpo.position.y * 6;
      });
      if (st.previa) {
        const q = st.previa; q.t += dt;
        const k = Math.min(1, q.t / q.dur);
        resalte.scale.setScalar(1.1 + 0.9 * Math.sin(k * Math.PI)); resalte.material.opacity = 0.35 + 0.55 * Math.sin(k * Math.PI);
        pulso.position.copy(puntoEn(q.camino, k)); pulso.position.z = 0.4; pulso.scale.setScalar(0.55);
        if (k >= 1) terminarPrevia();
      }
      tramos.forEach(tr => { tr.fase += dt * tr.I * 3.2; });
      puntos.forEach(q => {
        // los electrones recorren cada tramo al revés de la corriente convencional
        const d = (((q.k * q.tr.total - q.tr.fase) % q.tr.total) + q.tr.total) % q.tr.total;
        enTramo(q.tr, d, q.m.position); q.m.position.z = 0.14;
      });
    },
    salir() { st.previa = null; tl.salir(); fin.quitar(); },
  };
}
