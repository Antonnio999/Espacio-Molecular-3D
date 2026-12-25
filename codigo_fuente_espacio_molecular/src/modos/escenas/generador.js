// OA 9 · El generador: un imán que gira entre dos bobinas produce corriente alterna. Se elige quién lo hace girar
// (agua, viento, combustible, uranio o calor de la Tierra) y con qué rapidez.
import * as THREE from 'three';
import { h, carrusel, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe } from './taller.js';
import { montar, fuego, azar } from './reac_comun.js';
import { ampolleta, mesa } from '../../piezas.js';
import { crearPaisaje } from '../../paisaje.js';
import { TX, hidro, generador } from './centrales.js';
import { rotulo, escribir, deslizador, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { CENTRALES, F_MAX, voltaje, amplitud } from './energia_calc.js';

const DUR = 12; // cuánto dura la vuelta de la animación
const MINI = { hidro: ['H', 'O'], eolica: ['N', 'O'], termica: ['C', 'O'], nuclear: ['U'], geotermica: ['Si', 'O'] };

// rueda con paletas (la turbina de agua o de vapor)
function rueda(tl, g, x, y) {
  const r = new THREE.Group(); r.position.set(x, y, 0.2); g.add(r);
  const m = tl.mat({ color: '#8A93A3', metalness: 0.65, roughness: 0.35 });
  tl.cil(0.28, 0.5, m, 0, 0, 0, r).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) { const p = new THREE.Group(); p.rotation.z = i * Math.PI / 4; r.add(p); tl.caja(0.22, 0.85, 0.35, m, 0, 0.66, 0, p); }
  return r;
}
// partículas que van de un punto a otro (agua o vapor)
function chorro(tl, g, a, b, n, m, r = 0.12, ancho = 0.3) {
  const bolas = Array.from({ length: n }, () => tl.bola(r, m, 0, 0, 0, g));
  return (fase, visible) => bolas.forEach((o, i) => {
    const t = (fase + i / n) % 1;
    o.visible = visible;
    o.position.set(a[0] + (b[0] - a[0]) * t + (azar(i, 1) - 0.5) * ancho, a[1] + (b[1] - a[1]) * t + (azar(i, 2) - 0.5) * ancho, a[2] ?? 0.45);
  });
}

/* cada fuente devuelve { giro(angulo), mover(reloj, andando), salir() }: detenida, nada corre ni cae */
const FUENTES = {
  hidro: (tl, g, app) => hidro(app, g),
  eolica(tl, g) {
    tl.cil(0.14, 3.0, tl.mat({ color: '#E9ECF1' }), TX, -1.5, -0.1, g, { rb: 0.28 });
    const r = new THREE.Group(); r.position.set(TX, 0, 0.3); g.add(r);
    const m = tl.mat({ color: '#F4F6FA', roughness: 0.4 }), borde = tl.mat({ color: '#8A93A3' });
    tl.bola(0.24, borde, 0, 0, 0.1, r);
    for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.rotation.z = i * 2 * Math.PI / 3; r.add(p); tl.caja(0.34, 2.0, 0.08, m, 0.05, 1.15, 0, p); tl.caja(0.06, 2.0, 0.1, borde, 0.24, 1.15, 0, p); }
    const viento = chorro(tl, g, [TX - 2.6, 1.6], [TX - 1.1, 1.6], 4, tl.mat({ color: '#8FC4E8' }), 0.1, 0.2);
    const viento2 = chorro(tl, g, [TX - 2.6, -0.8], [TX - 1.1, -0.8], 4, tl.mat({ color: '#8FC4E8' }), 0.1, 0.2);
    return { giro: (q) => { r.rotation.z = -q; }, mover: (t, v) => { viento(t * 0.9, v); viento2(t * 0.9 + 0.4, v); } };
  },
  termica(tl, g) {
    tl.caja(1.7, 1.5, 1.1, tl.mat({ color: '#7A4A3A', roughness: 0.9 }), TX - 1.9, -1.5, -0.2, g);
    tl.cil(0.22, 1.9, tl.mat({ color: '#9A6B5B' }), TX - 2.4, 0.2, -0.4, g);
    const llama = fuego(tl, ['#F08A24', '#F4C542', '#E0571F'], TX - 1.75, -2.1, 0.5, 0.7, g);
    const humo = chorro(tl, g, [TX - 2.4, 1.3, -0.4], [TX - 2.0, 2.7, -0.4], 8, tl.mat({ color: '#6A7080', transparent: true, opacity: 0.75, depthWrite: false }), 0.24);
    const r = rueda(tl, g, TX, -0.3);
    const vapor = chorro(tl, g, [TX - 1.5, -0.6], [TX - 0.7, 0.3], 9, tl.mat({ color: '#DDE6F0', transparent: true, opacity: 0.9 }));
    return { giro: (q) => { r.rotation.z = -q; }, mover: (t, v) => { llama.vivir(t * 2, v ? 1 : 0); humo(t * 0.4, v); vapor(t * 1.1, v); } };
  },
  nuclear(tl, g) {
    const hormigon = tl.mat({ color: '#D9D5CB', roughness: 0.9 });
    tl.cil(1.05, 1.5, hormigon, TX - 1.9, -1.5, -0.3, g);
    tl.bola(1.05, hormigon, TX - 1.9, -0.75, -0.3, g);
    const nucleo = tl.bola(0.33, tl.mat({ color: '#6FE06F', emissive: new THREE.Color('#1E9E3A'), emissiveIntensity: 1 }), TX - 1.9, -1.45, 0.8, g);
    const r = rueda(tl, g, TX, -0.3);
    const vapor = chorro(tl, g, [TX - 1.3, -0.4, 0.8], [TX - 0.7, 0.3], 9, tl.mat({ color: '#DDE6F0', transparent: true, opacity: 0.9 }));
    return { giro: (q) => { r.rotation.z = -q; }, mover: (t, v) => { nucleo.scale.setScalar(0.33 * (v ? 1 + 0.12 * Math.sin(t * 7) : 1)); vapor(t * 1.1, v); } };
  },
  geotermica(tl, g) {
    tl.caja(3.6, 0.55, 1.2, tl.mat({ color: '#8A6A4A', roughness: 1 }), TX - 0.9, -2.0, -0.3, g);
    tl.caja(3.6, 0.45, 1.2, tl.mat({ color: '#E0571F', emissive: new THREE.Color('#9A2A00'), emissiveIntensity: 0.8 }), TX - 0.9, -2.55, -0.3, g);
    tl.cil(0.16, 1.9, tl.mat({ color: '#C9D1DE', metalness: 0.7 }), TX - 1.3, -1.15, 0.45, g);
    const r = rueda(tl, g, TX, -0.3);
    const vapor = chorro(tl, g, [TX - 1.3, -0.2, 0.75], [TX - 0.65, 0.3], 9, tl.mat({ color: '#DDE6F0', transparent: true, opacity: 0.9 }));
    return { giro: (q) => { r.rotation.z = -q; }, mover: (t, v) => vapor(t * 1.0, v) };
  },
};

export function escenaGenerador(app, grupo) {
  const caja = cajaDe(-8.0, -3.9, 6.6, 3.7);
  const tl = montar(app, grupo, caja, [0, 0.08, 1], 30);
  const fin = cierre(app, 'generacion/generador', [
    { id: 'comun', q: '¿Qué tienen en común estas centrales?', op: ['Algo hace girar un imán o una bobina dentro de un generador', 'Todas queman combustible', 'Todas usan la luz del Sol'], ok: 0,
      si: 'Cambia quién empuja; el generador es el mismo.', no: 'Cambie de central y mire qué parte no cambia.' },
    { id: 'quieto', q: 'Si el imán deja de girar, ¿qué pasa con el voltaje?', op: ['Es cero: solo aparece mientras el imán se mueve', 'Se mantiene igual', 'Aumenta'], ok: 0,
      si: 'Hay corriente porque el campo magnético en las bobinas está cambiando.', no: 'Ponga la rapidez en 0 y mire la aguja y el gráfico.' },
  ], { unaVez: true });

  /* ---------- generador: eje, imán, bobinas, aguja y ampolleta ---------- */
  const K = crearPaisaje(app), { iman, aguja, apoyos, mesa: suelo } = generador(K, tl.raiz);
  mesa(tl, { ancho: 8.1, fondo: 2.5, alto: 0.32, x: 1.98, y: suelo, z: -0.15, apoyos: apoyos.map(([x, z, a, b]) => [x - 1.98, z + 0.15, a, b]) });
  const foco = ampolleta(tl, { x: 4.4, y: -2.05, z: 0.15, escala: 0.78 });
  rotulo(tl, 'imán que gira', -0.04, -2.0, { prio: 3 });
  rotulo(tl, 'bobinas de cobre', -0.04, 2.1, { prio: 2 });
  const eV = rotulo(tl, ' ', 4.4, 2.75, { prio: 3, extra: COLOR_FUERTE });
  const eTit = rotulo(tl, ' ', TX - 0.4, 3.2, { prio: 3, extra: COLOR_FUERTE });
  const eEne = rotulo(tl, ' ', TX - 0.4, -3.4, { prio: 2 });
  const eQuieto = rotulo(tl, 'quieto: sin corriente', 2.6, -3.0, { prio: 3, extra: COLOR_ROJO });

  /* ---------- controles ---------- */
  let actual = CENTRALES[0], f = 1, sub = null, tls = null, obj = null, ultimo = 0, reloj = 0, quietoT = 0, comunT = 0, vPrevio = null;
  const vistas = new Set();
  const rep = reproductor({ pasos: [{ t: 'Girando', dur: DUR }], accion: { texto: 'Hacer girar', icono: IC.play } });
  const graf = graficoVivo(app, { titulo: 'Voltaje del generador', ejeX: 'segundos', ejeY: 'voltaje (%)', x: [0, DUR], y: [-120, 120], series: [{ nombre: 'voltaje', color: '#1E6BFF' }], unidad: '%', decimales: 0, puedeExplorar: () => !rep.estado().andando });
  const car = carrusel(app, { etiqueta: 'Central', valor: actual.id, unidad: 'centrales', alCambiar: (id) => poner(id), items: CENTRALES.map((c) => ({ id: c.id, t: c.corto, mini: miniAtomos(MINI[c.id]) })) });
  const des = deslizador({ etiqueta: 'Vueltas por segundo', min: 0, max: F_MAX, paso: 0.5, valor: f, texto: (v) => String(v).replace('.', ','), alCambiar: (v) => { f = v; graf.limpiar(); ultimo = 0; } });
  const datos = h('p', { class: 'ptxt' });
  app.panel.append(
    texto('Si un <b>imán se mueve</b> cerca de una bobina de cobre, aparece un voltaje en el cable. Así se produce la mayor parte de la electricidad que usamos; los paneles solares funcionan de otra manera.'),
    h('div', { 'data-dock': '' }, car), des, h('div', { 'data-dock': '' }, rep), datos,
    texto('La corriente cambia de sentido en cada media vuelta: es <b>corriente alterna</b>. El voltaje se muestra como porcentaje del máximo de este modelo.', 'suave'));

  const quitarCentral = () => { if (sub) { liberarGrupo(app, sub); tls.salir(); if (obj.salir) obj.salir(); } };
  function poner(id) {
    actual = CENTRALES.find((c) => c.id === id);
    vistas.add(id);
    quitarCentral();
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    obj = FUENTES[id](tls, tls.raiz, app);
    car.poner(id);
    escribir(tl, eTit, actual.n);
    escribir(tl, eEne, actual.energia);
    datos.innerHTML = `<b>${actual.n}.</b> ${actual.mueve}<br><b>Energía que usa:</b> ${actual.energia}.<br><b>CO₂:</b> ${actual.co2}<br><b>Ojo:</b> ${actual.ojo}`;
    fin.decir(`<b>${actual.n}.</b> Apriete <b>Hacer girar</b> y mire la aguja y el gráfico.`);
    comunT = 0;
    if (app.despertar) app.despertar(600);
  }
  poner(actual.id);
  app.extra.vida = { central: () => actual.id, rapidez: () => f, voltaje: () => Math.round(voltaje(f, rep.estado().t)), maximo: () => amplitud(f), vistas: () => vistas.size };
  return {
    actualizar(dt) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      reloj += dt;
      const t = e.t, V = Math.round(voltaje(f, t)) || 0, andando = e.andando && f > 0;
      iman.rotation.z = -2 * Math.PI * f * t;
      obj.giro(2 * Math.PI * f * t * 0.6);
      obj.mover(f > 0 ? reloj * f * 0.7 : 0, andando);
      aguja.rotation.z = -V / 100 * 0.9;
      const b = Math.abs(V) / 100;
      foco.encender(b);
      const r = Math.round(V / 5) * 5 || 0;
      if (r !== vPrevio) { vPrevio = r; escribir(tl, eV, `voltaje: ${r} %`); }
      eQuieto.visible = f === 0;
      if (t < ultimo - 1e-6 || t - ultimo > 0.25) { graf.limpiar(); for (let s = 0; s < t; s += 0.03) graf.poner(s, [Math.round(voltaje(f, s)) || 0]); }
      graf.poner(t, [V]); ultimo = t;
      // preguntas: después de ver 3 centrales girando, y al dejar el imán quieto
      comunT = andando && vistas.size >= 3 ? comunT + dt : comunT;
      if (comunT > 1.5) { comunT = -1e9; fin.preguntar('comun'); }
      quietoT = f === 0 && (e.andando || e.fin) ? quietoT + dt : 0;
      if (quietoT > 1.2) { quietoT = -1e9; fin.preguntar('quieto'); }
    },
    caja: () => caja,
    salir() { graf.quitar(); quitarCentral(); K.dispose(); tl.salir(); fin.quitar(); },
  };
}
