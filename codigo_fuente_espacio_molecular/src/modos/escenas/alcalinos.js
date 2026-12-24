// Metales alcalinos en agua: la reactividad crece al bajar en el grupo (Li, Na, K, Rb y Cs).
// Fase 10B: los cinco vasos se pueden probar desde el inicio; el agua lleva fenolftaleína, incolora al principio, y vira a rosada
// vaso por vaso solo cuando ahí se forma la base. La predicción pasó al botón «Preguntas».
import * as THREE from 'three';
import { h, seccion, boton, menosMovimiento } from '../../ui.js';
import { colorVaso, opacidadAgua, INCOLORO } from '../../indicador_calc.js';
import { texto, capasElectrones } from '../comun.js';
import { suave, texturaSuave, vidrio, agua } from './util.js';
import { taller, cierre, cajaDe, v3 } from './taller.js';

const METALES = [
  { s: 'Li', n: 'Litio', capas: [2, 1], dur: 9, fuerza: 1, llama: null, metal: '#C9CED6', ve: 'Burbujea tranquilo, flotando' },
  { s: 'Na', n: 'Sodio', capas: [2, 8, 1], dur: 6, fuerza: 2.2, llama: '#FFB020', metal: '#D9DDE3', ve: 'Se funde en una bolita que corre' },
  { s: 'K', n: 'Potasio', capas: [2, 8, 8, 1], dur: 3.6, fuerza: 3.6, llama: '#B46BE8', metal: '#C3C9D4', ve: 'Arde al instante con llama lila' },
  // Rb y Cs se muestran en cámara lenta: `real` es lo que dura la reacción de verdad y `caida`, lo que tarda en llegar al agua
  { s: 'Rb', n: 'Rubidio', capas: [2, 8, 18, 8, 1], dur: 3, caida: 1, real: '1,6', fuerza: 6, llama: '#D14A8A', metal: '#C0B8B0', ve: 'Se hunde y explota', hunde: true },
  { s: 'Cs', n: 'Cesio', capas: [2, 8, 18, 18, 8, 1], dur: 2.5, caida: 0.9, real: '1,1', fuerza: 9, llama: '#6A7BF0', metal: '#D8C27A', ve: 'Explota con violencia', hunde: true },
];
const TOCABLE = 0.9; // radio de la esfera invisible que rodea cada trozo para poder tocarlo
const PX = 4.6, BASE = -1.9, SUP = 0.35, R = 1.55; // separación y medidas de cada vaso
const xDe = (i) => (i - 2) * PX;

export function escenaAlcalinos(app, grupo) {
  const tl = taller(grupo);
  const st = { arrastra: null, t: 0 };
  const fin = cierre(app, 'tabla/alcalinos', [
    { id: 'prediccion', q: 'Prediga: ¿qué hará el rubidio, que está debajo del potasio?', op: ['Reaccionará todavía más violento', 'Igual que el litio', 'No reaccionará'], ok: 0,
      si: 'Pruébelo: el rubidio y el cesio están en el cuarto y el quinto vaso.', no: 'Compare el litio, el sodio y el potasio, en ese orden: ¿qué pasa al bajar en el grupo?' },
    { id: 'porque', q: '¿Por qué reaccionan cada vez más fuerte al bajar en el grupo?', op: ['El electrón externo está más lejos del núcleo y se suelta más fácil', 'Tienen más electrones de valencia', 'Los átomos son más chicos'], ok: 0,
      si: 'Cada metal entrega su único electrón externo. Mientras más lejos está, menos lo retiene el núcleo.', no: 'Mire los átomos dibujados sobre cada vaso: ¿qué cambia de uno a otro?' },
  ]);

  const vid = tl.guardar(vidrio());
  const vasos = METALES.map((m, i) => {
    const x = xDe(i);
    tl.cil(R, 3, vid, x, BASE + 1.5, 0, undefined, { abierto: true }).renderOrder = 4;
    tl.cil(R + 0.02, 0.12, tl.mat({ color: '#AFC4D8', roughness: 0.3 }), x, BASE - 0.06, 0);
    const matAgua = tl.guardar(agua()); // incolora al principio: la fenolftaleína solo vira cuando hay base
    matAgua.color.setRGB(...INCOLORO); matAgua.opacity = opacidadAgua(0);
    const liq = tl.cil(R - 0.06, SUP - BASE, matAgua, x, (SUP + BASE) / 2, 0); liq.renderOrder = 3;
    // átomo con sus capas: se ve cómo crece
    const atomo = new THREE.Group(); atomo.position.set(x, 4.3, 0); tl.raiz.add(atomo);
    tl.bola(0.16, tl.mat({ color: '#E5484D' }), 0, 0, 0, atomo);
    const elec = capasElectrones(atomo, m.capas, (k) => 0.12 + k * 0.29, { conEtiquetas: false, rElectron: 0.085 });
    tl.cil(1.05, 0.12, tl.mat({ color: '#C9A27A', roughness: 0.8 }), x, -3.15, 1.4);
    const trozo = tl.bola(0.36, tl.mat({ color: m.metal, metalness: 0.7, roughness: 0.35, flatShading: true }), x, -2.8, 1.4);
    const rot = tl.cartel(`${m.n} (${m.s})`, 0.62, x, -4.05, 1.4); // los cinco nombres a la misma altura y sin moverse
    rot.userData.prio = 5; rot.userData.letrero = false; rot.userData.minPx = 24;
    const obs = tl.cartel(' ', 0.4, x, 1.9, 1.7); obs.visible = false;
    const lento = m.real ? tl.cartel(`En cámara lenta\nTiempo real: ${m.real} s`, 0.82, x, 0.95, 1.9) : null; // insignia sobre el vaso, no un letrero que se corra
    if (lento) { lento.visible = false; lento.userData.letrero = false; lento.userData.minPx = 40; }
    const llama = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color: m.llama || '#FFFFFF', transparent: true, depthWrite: false })));
    llama.visible = false; llama.renderOrder = 6; tl.raiz.add(llama);
    const burbujas = Array.from({ length: 26 }, () => tl.bola(0.075, tl.basico({ color: '#FFFFFF', transparent: true, opacity: 0.85 }), x, 0, 0));
    const chispas = m.hunde ? Array.from({ length: 30 }, (_, k) => {
      const c = tl.bola(0.11, tl.basico({ color: m.llama }), x, 0, 0); c.visible = false;
      const a = k * 2.39996, up = 1 + (k % 5) * 0.55;
      c.userData.v = v3(Math.cos(a) * (0.8 + (k % 3) * 0.6), up * 1.6, Math.sin(a) * 0.8);
      return c;
    }) : [];
    return { m, i, x, matAgua, atomo, elec, trozo, rot, obs, lento, llama, burbujas, chispas, t: -1, k: 0, meta: null };
  });

  const filas = h('tbody');
  const bReiniciar = boton('Volver a empezar', () => reiniciar()); bReiniciar.disabled = true; // hasta que se eche algún metal
  app.panel.append(
    texto('Los <b>metales alcalinos</b> (grupo 1) tienen un solo electrón en su último nivel y lo entregan con facilidad. Con agua forman una base e hidrógeno gaseoso.'),
    texto('2 M + 2 H₂O → 2 MOH + H₂ &nbsp;(M = Li, Na, K…)', 'suave'),
    seccion('Qué hacer', texto('Arrastre un trozo de metal al agua, o tóquelo. El agua tiene fenolftaleína: es <b>incolora</b> y se pone <b>rosada</b> solo cuando se forma la base. Cada vaso cambia por separado.')),
    h('div', { class: 'acciones' }, bReiniciar),
    seccion('Lo observado', h('table', { class: 'tablita compacta' }, filas)),
    texto('<b>Cuidado:</b> estas reacciones son peligrosas. Solo se hacen en laboratorio, con trozos muy pequeños y pantalla protectora; por eso estos metales se guardan en aceite.', 'suave'));

  const decir = () => fin.decir('Pruebe los cinco metales y compare: ¿cuál reacciona más fuerte?');
  // la pregunta de predicción queda en el botón «Preguntas»; no se abre sola
  function echar(v) {
    if (v.t >= 0) return;
    v.t = 0; v.k = 0; v.meta = null; bReiniciar.disabled = false;
    if (v.lento) v.lento.visible = true;
  }
  function reiniciar() {
    bReiniciar.disabled = true;
    vasos.forEach(v => { v.t = -1; v.k = 0; v.matAgua.color.setRGB(...INCOLORO); v.matAgua.opacity = opacidadAgua(0); v.meta = null; v.obs.visible = false; if (v.lento) v.lento.visible = false; v.trozo.visible = true; v.trozo.scale.setScalar(0.36); v.trozo.position.set(v.x, -2.8, 1.4); });
    filas.innerHTML = ''; decir(); fin.preguntar('prediccion');
  }
  function terminar(v) {
    v.obs.visible = true; tl.escribir(v.obs, v.m.ve);
    filas.append(h('tr', {}, h('td', {}, v.m.n), h('td', {}, v.m.ve)));
    const hechos = vasos.filter(x => x.t >= x.m.dur).map(x => x.i);
    if (hechos.length >= 3) fin.preguntar('porque');
  }
  decir(); fin.preguntar('prediccion');
  const todo = () => cajaDe(-11.2, -4.5, 11.2, 6.4, 1.6);
  requestAnimationFrame(() => { if (tl.raiz.parent) app.encuadrarLibre(todo(), v3(0, 0.12, 1)); });

  // para las pruebas: color de cada vaso, qué vasos corren y a qué altura están los cinco nombres
  app.extra.alcalinos = {
    colores: () => vasos.map(v => v.matAgua.color.toArray().map(c => Math.round(c * 1000) / 1000)),
    corriendo: () => vasos.map(v => v.t >= 0),
    nombresY: () => vasos.map(v => v.rot.position.y),
    echar: (i) => echar(vasos[i]),
    cuantos: () => vasos.length,
    reiniciar,
  };
  const P = new THREE.Plane(v3(0, 0, 1), -1.4), p = v3();
  // se toca una esfera más grande que el trozo: así un dedo que falla por poco no gira la cámara
  const esfera = new THREE.Sphere(new THREE.Vector3(), TOCABLE);
  const tocar = (ray) => vasos.find(v => v.t < 0 && ray.ray.intersectsSphere(esfera.set(v.trozo.position, TOCABLE)));
  // cada momento parte con los vasos limpios: los metales anteriores ya reaccionaron, en orden, y cae el que toca
  const corre = (v) => v.t >= 0 && v.t < v.m.dur;
  const terminarTodos = () => { for (let g = 0; g < 900 && vasos.some(corre); g++) escena.actualizar(1 / 60, st.t); };
  Object.assign(app.ganchos, {
    momento: (k) => {
      reiniciar();
      vasos.slice(0, k - 1).forEach((v) => { echar(v); terminarTodos(); });
      echar(vasos[k - 1]);
    },
    corriendo: () => vasos.some(corre),
    completar: terminarTodos,
  });
  const escena = {
    caja: todo,
    alPasar: (ray) => !!tocar(ray),
    alPresionar(ray) {
      const v = tocar(ray);
      if (!v || !ray.ray.intersectPlane(P, p)) return false;
      st.arrastra = { v, ini: p.clone() }; v.meta = v.trozo.position.clone();
      return true;
    },
    alArrastrar(ray) { if (st.arrastra && ray.ray.intersectPlane(P, p)) st.arrastra.v.meta.set(p.x, p.y, 1.4); },
    alSoltar() {
      const a = st.arrastra; st.arrastra = null;
      if (!a) return;
      const v = a.v, q = v.meta;
      // un toque sin mover, o soltarlo sobre su vaso, lo echa al agua
      if (q.distanceTo(v3(v.x, -2.8, 1.4)) < 0.5 || (Math.abs(q.x - v.x) < R + 0.4 && q.y > -2)) echar(v); else v.meta = null;
    },
    actualizar(dt, t) {
      st.t += dt;
      vasos.forEach(v => {
        const m = v.m, q = v.trozo.position;
        v.elec.forEach(e => { const a = e.f + st.t * e.w; e.m.position.set(Math.cos(a) * e.r, Math.sin(a) * e.r, 0); });
        v.rot.visible = true;
        if (v.t < 0) {
          if (st.arrastra && st.arrastra.v === v) q.lerp(v.meta, Math.min(1, dt * 18));
          else q.lerp(v3(v.x, -2.8, 1.4), Math.min(1, dt * 8));
          v.burbujas.forEach(b => { b.visible = false; }); v.llama.visible = false; v.chispas.forEach(c => { c.visible = false; });
          return;
        }
        const antes = v.t;
        v.t += dt;
        const caida = m.caida || 0.5, k = Math.max(0, Math.min(1, (v.t - caida) / (m.dur - caida)));
        if (v.t < caida) q.set(v.x, THREE.MathUtils.lerp(3.2, SUP, suave(v.t / caida)), 0);
        else if (m.hunde) q.set(v.x, THREE.MathUtils.lerp(SUP, BASE + 0.4, suave(k * 1.6)), 0);
        else {
          // corre sobre la superficie, más rápido mientras más reactivo
          const a = v.t * m.fuerza * 1.7;
          const rr = Math.min(1.05, 0.25 + m.fuerza * 0.25);
          q.set(v.x + Math.cos(a) * rr, SUP + 0.05 + Math.abs(Math.sin(v.t * m.fuerza * 3)) * 0.06 * m.fuerza, Math.sin(a * 1.3) * rr * 0.8);
        }
        const queda = 1 - k;
        v.trozo.visible = queda > 0.02 && !(m.hunde && k > 0.35);
        v.trozo.scale.setScalar(Math.max(0.05, 0.36 * queda));
        const activo = v.t >= caida && k < 1;
        v.burbujas.forEach((b, i) => {
          b.visible = activo && i < 6 + m.fuerza * 7;
          if (!b.visible) return;
          const f = (st.t * (0.9 + m.fuerza * 0.2) + i * 0.137) % 1;
          b.position.set(q.x + Math.sin(i * 7.1) * 0.4 * (0.3 + f), Math.min(SUP + 0.5, q.y + f * 0.9), q.z + Math.cos(i * 4.3) * 0.4);
        });
        v.llama.visible = !!m.llama && activo && (!m.hunde || k > 0.25);
        if (v.llama.visible) {
          v.llama.position.set(m.hunde ? v.x : q.x, m.hunde ? SUP + 0.9 : q.y + 0.45, 0.4);
          v.llama.scale.setScalar((0.7 + m.fuerza * 0.42) * (0.85 + Math.sin(st.t * 23 + v.i) * 0.15) * (m.hunde ? Math.sin(Math.min(1, (k - 0.25) / 0.75) * Math.PI) + 0.3 : 1));
        }
        v.chispas.forEach(c => {
          const u = v.t - caida - (m.dur - caida) * 0.3;
          c.visible = u > 0 && u < 1.9;
          const e = u * 0.68; // las chispas también vuelan en cámara lenta
          if (c.visible) c.position.set(v.x + c.userData.v.x * e * m.fuerza / 5, SUP + c.userData.v.y * e - 4 * e * e, c.userData.v.z * e);
        });
        // fenolftaleína: incolora hasta que cae el metal y se forma la base; con Movimiento reducido vira de inmediato
        v.k = menosMovimiento() ? (v.t >= caida ? 1 : 0) : k;
        v.matAgua.color.setRGB(...colorVaso(v.k)); v.matAgua.opacity = opacidadAgua(v.k);
        if (antes < m.dur && v.t >= m.dur) terminar(v);
      });
    },
    salir() { tl.salir(); fin.quitar(); },
  };
  return escena;
}
