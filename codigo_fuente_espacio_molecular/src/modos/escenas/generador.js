// OA 9 · El generador: un imán que gira entre dos bobinas produce corriente alterna. Se elige quién lo hace girar
// (agua, viento, combustible, uranio o calor de la Tierra) y con qué rapidez.
import * as THREE from 'three';
import { h, carrusel, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, cajaDe } from './taller.js';
import { montar } from './reac_comun.js';
import { ampolleta, mesa } from '../../piezas.js';
import { crearPaisaje } from '../../paisaje.js';
import { TX, DE, POLEA, generador } from './centrales.js';
import { rotulo, escribir, deslizador, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { CENTRALES, F_MAX, voltaje, amplitud } from './energia_calc.js';
import { sonido } from '../../sonido.js';

const DUR = 12; // cuánto dura la vuelta de la animación
const MINI = { hidro: ['H', 'O'], eolica: ['N', 'O'], termica: ['C', 'O'], nuclear: ['U'], geotermica: ['Si', 'O'] };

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
  let actual = CENTRALES[0], f = 1, sub = null, obj = null, ultimo = 0, reloj = 0, quietoT = 0, comunT = 0, vPrevio = null;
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

  const quitarCentral = () => { if (sub) { liberarGrupo(app, sub); obj.salir(); } };
  function poner(id) {
    actual = CENTRALES.find((c) => c.id === id);
    vistas.add(id);
    quitarCentral();
    sub = new THREE.Group(); tl.raiz.add(sub);
    obj = DE[id](app, sub);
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
      obj.giro(2 * Math.PI * f * t * POLEA.iman / POLEA.rueda); // lo que da la correa: 0,6 vueltas por cada una del imán
      obj.mover(f > 0 ? reloj * f * 0.7 : 0, andando);
      // con el imán quieto (rapidez 0 o en pausa) no se pide nada: silencio total
      if (andando) {
        const x = f / F_MAX;
        sonido.mantener('turbina', 0.35 + 0.65 * x, x);
        if (actual.id === 'hidro') sonido.mantener('agua', 0.25 + 0.45 * x, x);
        else if (actual.id === 'eolica') sonido.mantener('viento', 0.25 + 0.5 * x, x);
        else if (actual.id === 'termica') sonido.mantener('llama', 0.25 + 0.3 * x, x);
        else sonido.mantener('viento', 0.15 + 0.2 * x, 0.9); // nuclear y geotérmica: el soplo del vapor
      }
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
