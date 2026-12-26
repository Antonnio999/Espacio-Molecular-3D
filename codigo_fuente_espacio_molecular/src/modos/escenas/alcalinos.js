// Metales alcalinos en agua: la reactividad crece al bajar en el grupo (Li, Na, K, Rb y Cs).
// Fase 10B: los cinco vasos se pueden probar desde el inicio; el agua lleva fenolftaleína, incolora al principio, y vira a rosada
// vaso por vaso solo cuando ahí se forma la base. La predicción pasó al botón «Preguntas».
// 1.4.1: cada vaso es un montaje aparte (su grupo, su reloj, su fuego y su ficha fija con cronómetro). Se pueden echar varios
// metales a la vez: cada ficha cuenta lo suyo y mide siempre lo mismo. En un celular vertical van en dos repisas.
import * as THREE from 'three';
import { LIVIANO } from '../../dispositivo.js';
import { h, seccion, boton, menosMovimiento } from '../../ui.js';
import { colorVaso, opacidadAgua, INCOLORO } from '../../indicador_calc.js';
import { METALES, FORMAS, FICHA_Y, lugarDe, momentoDe, caidaDe, textoFicha } from '../../alcalinos_calc.js';
import { texto, COLOR_CAPA } from '../comun.js';
import { suave, texturaSuave } from './util.js';
import { acabado } from '../../arte3d.js';
import { unir } from '../../paisaje.js';
import { vasoPrecipitado, mesa, fuegoEnCapas, copias, juntar, torno, cajita, CRISTAL, ORDEN_DENTRO } from '../../piezas.js';
import { taller, cierre, cajaDe, v3, altaLibre, esBaja } from './taller.js';
import { fichaVaso } from './ficha_vaso.js';
import { sonido } from '../../sonido.js';

const TOCABLE = 0.9; // radio de la esfera invisible que rodea cada trozo para poder tocarlo
const BASE = -1.9, SUP = 0.35, R = 1.55, FZ = -0.6; // medidas de cada vaso; están un poco más atrás que los trozos
const REPISA = BASE - 0.1, MESON = -3.2, ESPERA = v3(0, -2.8, 1.4); // donde espera cada trozo, sobre su platito
const NB = 26, NO = 3; // burbujas y ondas de cada vaso
const opacidad = (k) => Math.min(0.4, opacidadAgua(k)); // con burbujas adentro, el agua no pasa de 0,40: se ven enteras

export function escenaAlcalinos(app, grupo) {
  const tl = taller(grupo);
  const st = { arrastra: null, t: 0, forma: null };
  const fin = cierre(app, 'tabla/alcalinos', [
    { id: 'prediccion', q: 'Prediga: ¿qué hará el rubidio, que está debajo del potasio?', op: ['Reaccionará todavía más violento', 'Igual que el litio', 'No reaccionará'], ok: 0,
      si: 'Pruébelo: el rubidio y el cesio son los dos últimos vasos.', no: 'Compare el litio, el sodio y el potasio, en ese orden: ¿qué pasa al bajar en el grupo?' },
    { id: 'porque', q: '¿Por qué reaccionan cada vez más fuerte al bajar en el grupo?', op: ['El electrón externo está más lejos del núcleo y se suelta más fácil', 'Tienen más electrones de valencia', 'Los átomos son más chicos'], ok: 0,
      si: 'Cada metal entrega su único electrón externo. Mientras más lejos está, menos lo retiene el núcleo.', no: 'Mire los átomos dibujados sobre cada vaso: ¿qué cambia de uno a otro?' },
  ]);

  // repisa de los vasos y, delante, el mesón con los trozos de metal: un juego por fila. Se arma el de cada forma la primera vez
  const muebles = {};
  function mueble(forma) {
    const g = new THREE.Group(); tl.raiz.add(g);
    for (const fila of FORMAS[forma].filas) {
      const sitios = fila.map((i) => lugarDe(forma, i)), y = sitios[0][1], xs = sitios.map(([x]) => x), ancho = fila.length * FORMAS[forma].paso;
      mesa(tl, { ancho, fondo: 5, alto: 0.3, y: y + MESON, z: 0.2, apoyos: xs.map((x) => [x, 1.2, 0.85]), padre: g });
      mesa(tl, { ancho: ancho - 0.6, fondo: 3.2, alto: 0.22, y: y + REPISA, z: -0.65, tono: '#B98F5E', apoyos: xs.map((x) => [x, FZ + 0.65, R * 0.95]), padre: g });
      const lado = ancho / 2 - 0.5;
      tl.malla(tl.guardar(juntar([-lado, lado].map((x) => [cajita(0.24, REPISA - 0.22 - MESON, 3, 0.05), [x, (REPISA - 0.22 + MESON) / 2, -0.65]]))), tl.mat({ color: '#A67C4C', roughness: 0.8 }), 0, y, 0, g);
    }
    return g;
  }
  const loza = tl.mat({ color: '#F1F0EC', roughness: 0.4 }), geoPlatito = tl.guardar(torno([[0, 0], [0.55, 0], [0.62, 0.04], [0.9, 0.17], [1, 0.24], [0.97, 0.26], [0.86, 0.21], [0.58, 0.09], [0, 0.07]]));
  // el átomo de cada metal: las órbitas en una malla por vaso y todos los electrones en otra
  const radioCapa = (k) => 0.12 + k * 0.29, matAtomo = tl.mat({ vertexColors: true, roughness: 0.5 });
  const elec = METALES.flatMap((m, i) => m.capas.flatMap((n, k) => Array.from({ length: n }, (_, j) => ({ i, r: radioCapa(k + 1), f: (j / n) * Math.PI * 2 + k * 0.4, w: 1.3 / Math.pow(k + 1, 1.1), c: COLOR_CAPA[k] }))));
  const electrones = copias(tl.guardar, new THREE.SphereGeometry(1, LIVIANO ? 6 : 8, LIVIANO ? 4 : 6), tl.mat({ color: '#FFFFFF', roughness: 0.45 }), elec.length, tl.raiz);
  elec.forEach((e, i) => electrones.malla.setColorAt(i, new THREE.Color(e.c)));
  // H₂ que sale y ondas del agua: una malla para todos los vasos. Solo se ven mientras el metal reacciona
  const burbujas = copias(tl.guardar, new THREE.SphereGeometry(1, LIVIANO ? 6 : 8, LIVIANO ? 5 : 6), tl.mat({ color: '#FFFFFF', roughness: 0.08, transparent: true, opacity: 0.62, depthWrite: false }), NB * METALES.length, tl.raiz);
  burbujas.malla.renderOrder = ORDEN_DENTRO;
  const aroOnda = new THREE.RingGeometry(0.955, 1, 48); aroOnda.rotateX(-Math.PI / 2);
  const ondas = copias(tl.guardar, aroOnda, tl.basico({ color: '#FFFFFF', transparent: true, opacity: 0.6, depthWrite: false }), NO * METALES.length, tl.raiz);
  ondas.malla.renderOrder = ORDEN_DENTRO;
  const geoTrozo = tl.guardar(CRISTAL.trozo()), geoBola = tl.guardar(new THREE.SphereGeometry(0.92, 24, 16));

  // cada vaso es un grupo con todo lo suyo adentro: sus medidas parten siempre del mismo origen, esté en la repisa que esté
  const vasos = METALES.map((m, i) => {
    const g = new THREE.Group(); tl.raiz.add(g);
    const vaso = vasoPrecipitado(tl, { r: R, alto: 3.1, y: REPISA, z: FZ, padre: g }), matAgua = vaso.liq.mat;
    vaso.liq.nivel(SUP - REPISA); vaso.liq.malla.visible = true;
    matAgua.color.setRGB(...INCOLORO); matAgua.opacity = opacidad(0); // incolora al principio: la fenolftaleína solo vira cuando hay base
    tl.malla(geoPlatito, loza, 0, MESON, 1.4, g);
    const atomo = tl.malla(tl.guardar(unir([{ geo: new THREE.SphereGeometry(0.16, 20, 14), tono: '#E0522F', en: [0, 0, 0] },
      ...m.capas.map((_, k) => ({ geo: new THREE.TorusGeometry(radioCapa(k + 1), 0.036, LIVIANO ? 4 : 6, (LIVIANO ? 24 : 32) + k * 8), tono: COLOR_CAPA[k], en: [0, 0, 0] }))])), matAtomo, 0, 0, 0, g);
    // trozo recién cortado, irregular; el sodio y el potasio se funden con el calor de la reacción y corren hechos bolita
    const cortado = tl.guardar(new THREE.MeshStandardMaterial({ ...acabado('metal', m.metal), flatShading: true })), fundido = tl.guardar(new THREE.MeshStandardMaterial({ ...acabado('metal', m.metal), roughness: 0.18 }));
    const trozo = tl.malla(geoTrozo, cortado, ...ESPERA, g); trozo.scale.setScalar(0.36);
    const forma = (liso) => { trozo.geometry = liso ? geoBola : geoTrozo; trozo.material = liso ? fundido : cortado; };
    const ficha = fichaVaso(tl.guardar, g, m.tono); ficha.s.position.y = FICHA_Y;
    const llama = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color: m.llama || '#FFFFFF', transparent: true, depthWrite: false })));
    llama.visible = false; llama.renderOrder = 6; g.add(llama);
    const fuego = m.funde ? fuegoEnCapas(tl, [m.llama, new THREE.Color(m.llama).lerp(new THREE.Color('#FFFFFF'), 0.35).getStyle(), '#FFF4E4'], { escala: 0.5 + m.fuerza * 0.06, padre: g }) : null;
    if (fuego) fuego.g.visible = false;
    const chispas = m.hunde ? copias(tl.guardar, new THREE.SphereGeometry(1, 7, 5), tl.basico({ color: m.llama }), 30, g) : null;
    const vuelo = Array.from({ length: 30 }, (_, k) => { const a = k * 2.39996, up = 1 + (k % 5) * 0.55; return v3(Math.cos(a) * (0.8 + (k % 3) * 0.6), up * 1.6, Math.sin(a) * 0.8); });
    return { m, i, g, atomo, matAgua, trozo, forma, ficha, llama, fuego, chispas, vuelo, activo: false, t: -1, k: 0, meta: null, fila: null };
  });
  const decirFicha = (v) => v.ficha.pintar(textoFicha(v.m, v.t, FORMAS[st.forma].corta));
  const todo = () => cajaDe(...FORMAS[st.forma].caja, FORMAS[st.forma].hondo || 1.6);
  const encuadrar = () => app.encuadrarLibre(todo(), v3(0, FORMAS[st.forma].mira, 1));
  const formaDe = () => (altaLibre(app) ? 'alta' : esBaja(app) ? 'baja' : 'ancha');
  function ponerForma() {
    const f = formaDe();
    if (f === st.forma) return;
    const primera = !st.forma; st.forma = f;
    muebles[f] = muebles[f] || mueble(f);
    for (const k of Object.keys(muebles)) muebles[k].visible = k === f;
    vasos.forEach((v) => { v.g.position.set(...lugarDe(f, v.i), 0); v.atomo.position.y = FORMAS[f].atomo; v.ficha.medida(f); v.ficha.s.position.z = FORMAS[f].z; decirFicha(v); });
    if (!primera) encuadrar();
  }
  ponerForma();

  const filas = h('tbody');
  const bReiniciar = boton('Volver a empezar', () => reiniciar()); bReiniciar.disabled = true; // hasta que se eche algún metal
  app.panel.append(
    texto('Los <b>metales alcalinos</b> (grupo 1) tienen un solo electrón en su último nivel y lo entregan con facilidad. Con agua forman una base e hidrógeno gaseoso.'),
    texto('2 M + 2 H₂O → 2 MOH + H₂ &nbsp;(M = Li, Na, K…)', 'suave'),
    seccion('Qué hacer', texto('Arrastre un trozo de metal al agua, o tóquelo. Puede echar varios a la vez: cada vaso lleva su propio tiempo y su ficha dice lo que pasa ahí. El rubidio y el cesio se muestran en cámara lenta, pero su reloj marca el tiempo real. El agua tiene fenolftaleína: es <b>incolora</b> y se pone <b>rosada</b> solo cuando se forma la base.')),
    h('div', { class: 'acciones' }, bReiniciar),
    seccion('Lo observado', h('table', { class: 'tablita compacta' }, filas)),
    texto('<b>Cuidado:</b> estas reacciones son peligrosas. Solo se hacen en laboratorio, con trozos muy pequeños y pantalla protectora; por eso estos metales se guardan en aceite.', 'suave'));

  const decir = () => fin.decir('Pruebe los cinco metales y compare: ¿cuál reacciona más fuerte?');
  // la pregunta de predicción queda en el botón «Preguntas»; no se abre sola
  function echar(v) {
    if (v.t >= 0) return;
    v.t = 0; v.k = 0; v.meta = null; bReiniciar.disabled = false;
  }
  function vaciar(v) {
    v.t = -1; v.k = 0; v.meta = null; v.activo = false; v.fila = null;
    v.forma(false); v.trozo.rotation.set(0, 0, 0); v.trozo.visible = true; v.trozo.scale.setScalar(0.36); v.trozo.position.copy(ESPERA);
    v.matAgua.color.setRGB(...INCOLORO); v.matAgua.opacity = opacidad(0);
    decirFicha(v);
  }
  function reiniciar() {
    bReiniciar.disabled = true;
    vasos.forEach(vaciar);
    filas.innerHTML = ''; decir(); fin.preguntar('prediccion');
  }
  // cada metal terminado tiene su fila, siempre en el orden del grupo aunque el cesio termine antes que el litio
  function terminar(v) {
    v.fila = h('tr', {}, h('td', {}, v.m.n), h('td', {}, v.m.ve));
    const sigue = vasos.slice(v.i + 1).find((x) => x.fila);
    filas.insertBefore(v.fila, sigue ? sigue.fila : null);
    if (vasos.filter((x) => x.fila).length >= 3) fin.preguntar('porque');
  }
  decir(); fin.preguntar('prediccion');
  requestAnimationFrame(() => { if (tl.raiz.parent) encuadrar(); });

  // para las pruebas: color de cada vaso, qué vasos corren, a qué altura está cada nombre en su repisa y dónde se ve cada ficha
  const _a = v3(), _b = v3();
  app.extra.alcalinos = {
    colores: () => vasos.map(v => v.matAgua.color.toArray().map(c => Math.round(c * 1000) / 1000)),
    corriendo: () => vasos.map(v => v.t >= 0),
    nombresY: () => vasos.map(v => v.ficha.s.position.y),
    echar: (i) => echar(vasos[i]),
    cuantos: () => vasos.length,
    forma: () => st.forma,
    fichas: () => vasos.map((v) => {
      const s = v.ficha.s, { w, h: H } = app.vista, e = app.camera.matrixWorld.elements;
      s.getWorldPosition(_a); _b.copy(_a).addScaledVector(v3(e[0], e[1], e[2]), s.scale.x).project(app.camera);
      const x = (_a.project(app.camera).x + 1) / 2 * w, y = (1 - _a.y) / 2 * H, ancho = ((_b.x + 1) / 2 * w - x);
      return { x0: x - ancho / 2, x1: x + ancho / 2, y0: y, y1: y + ancho * s.scale.y / s.scale.x, letra: ancho * v.ficha.letra / s.scale.x, dice: s.userData.dice };
    }),
    reiniciar,
  };
  const P = new THREE.Plane(v3(0, 0, 1), -ESPERA.z), p = v3();
  // se toca una esfera más grande que el trozo: así un dedo que falla por poco no gira la cámara
  const esfera = new THREE.Sphere(new THREE.Vector3(), TOCABLE);
  const tocar = (ray) => vasos.find(v => v.t < 0 && ray.ray.intersectsSphere(esfera.set(_a.copy(v.trozo.position).add(v.g.position), TOCABLE)));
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
  // un instante de un vaso: solo mira su metal y su propio reloj
  function vivir(v, dt) {
    const m = v.m, q = v.trozo.position;
    v.activo = false;
    if (v.t < 0) {
      if (st.arrastra && st.arrastra.v === v) q.lerp(v.meta, Math.min(1, dt * 18));
      else q.lerp(ESPERA, Math.min(1, dt * 8));
      v.llama.visible = false; if (v.fuego) v.fuego.g.visible = false; if (v.chispas) v.chispas.poner(() => null);
      return;
    }
    const antes = v.t;
    v.t += dt;
    const caida = caidaDe(m), { k, fase } = momentoDe(m, v.t);
    if (antes < caida && v.t >= caida) sonido.tocar('gota');
    if (fase === 'cae') q.set(0, THREE.MathUtils.lerp(3.2, SUP, suave(v.t / caida)), FZ);
    else if (m.hunde) q.set(0, THREE.MathUtils.lerp(SUP, BASE + 0.4, suave(k * 1.6)), FZ);
    else {
      // corre sobre la superficie, más rápido mientras más reactivo
      const a = v.t * m.fuerza * 1.7;
      const rr = Math.min(1.05, 0.25 + m.fuerza * 0.25);
      q.set(Math.cos(a) * rr, SUP + 0.05 + Math.abs(Math.sin(v.t * m.fuerza * 3)) * 0.06 * m.fuerza, FZ + Math.sin(a * 1.3) * rr * 0.8);
      v.trozo.rotation.y = a * 0.8;
    }
    if (m.funde && v.t > caida + 0.35) v.forma(true);
    const queda = 1 - k;
    v.trozo.visible = queda > 0.02 && !(m.hunde && k > 0.35);
    v.trozo.scale.setScalar(Math.max(0.05, 0.36 * queda));
    const activo = fase === 'reacciona'; v.activo = activo;
    if (v.fuego) {
      v.fuego.vivir(v.t + v.i * 1.7, activo ? 0.55 + 0.45 * Math.sin(Math.min(1, k) * Math.PI) : 0);
      v.fuego.g.position.set(q.x, q.y + 0.3 * queda, q.z);
    }
    v.llama.visible = !!m.hunde && activo && k > 0.25;
    if (v.llama.visible) {
      v.llama.position.set(0, SUP + 0.9, FZ + 0.4);
      v.llama.scale.setScalar((0.7 + m.fuerza * 0.42) * (0.85 + Math.sin(v.t * 23 + v.i) * 0.15) * (Math.sin(Math.min(1, (k - 0.25) / 0.75) * Math.PI) + 0.3));
    }
    if (v.chispas) {
      const salta = caida + (m.dur - caida) * 0.3; if (antes < salta && v.t >= salta) sonido.tocar('chispa', { nivel: 0.75 });
      const u = v.t - caida - (m.dur - caida) * 0.3, e = u * 0.68; // las chispas también vuelan en cámara lenta
      v.chispas.poner((j) => { const w = v.vuelo[j]; return u > 0 && u < 1.9 ? [w.x * e * m.fuerza / 5, SUP + w.y * e - 4 * e * e, FZ + w.z * e, 0.11 * (1 - 0.35 * (u / 1.9))] : null; });
    }
    // fenolftaleína: incolora hasta que cae el metal y se forma la base; con Movimiento reducido vira de inmediato
    v.k = menosMovimiento() ? (v.t >= caida ? 1 : 0) : k;
    v.matAgua.color.setRGB(...colorVaso(v.k)); v.matAgua.opacity = opacidad(v.k);
    if (antes < m.dur) decirFicha(v);
    if (antes < m.dur && v.t >= m.dur) terminar(v);
  }
  const SUAVE = Math.min(...vasos.map((v) => v.m.fuerza)), INTENSO = Math.max(...vasos.map((v) => v.m.fuerza));
  const escena = {
    caja: todo,
    alPasar: (ray) => !!tocar(ray),
    alPresionar(ray) {
      const v = tocar(ray);
      if (!v || !ray.ray.intersectPlane(P, p)) return false;
      st.arrastra = { v }; v.meta = v.trozo.position.clone();
      return true;
    },
    alArrastrar(ray) { if (st.arrastra && ray.ray.intersectPlane(P, p)) { const { v } = st.arrastra; v.meta.set(p.x, p.y, ESPERA.z).sub(v.g.position); } },
    alSoltar() {
      const a = st.arrastra; st.arrastra = null;
      if (!a) return;
      const v = a.v, q = v.meta;
      // un toque sin mover, o soltarlo sobre su vaso, lo echa al agua
      if (q.distanceTo(ESPERA) < 0.5 || (Math.abs(q.x) < R + 0.4 && q.y > -2)) echar(v); else v.meta = null;
    },
    actualizar(dt) {
      ponerForma();
      st.t += dt;
      const yAtomo = FORMAS[st.forma].atomo;
      electrones.poner((i) => { const e = elec[i], a = e.f + st.t * e.w, o = vasos[e.i].g.position; return [o.x + Math.cos(a) * e.r, o.y + yAtomo + Math.sin(a) * e.r, 0, 0.085]; });
      vasos.forEach((v) => vivir(v, dt));
      // chisporroteo: manda el más intenso de los que reaccionan, de suave (Li) a fuerte (Cs)
      const viva = vasos.reduce((f, v) => (v.activo ? Math.max(f, v.m.fuerza) : f), 0);
      if (viva) { const x = (viva - SUAVE) / (INTENSO - SUAVE); sonido.mantener('chisporroteo', 0.4 + 0.6 * x, x); }
      burbujas.poner((n) => {
        const v = vasos[Math.floor(n / NB)], i = n % NB, q = v.trozo.position, o = v.g.position;
        if (!v.activo || i >= 6 + v.m.fuerza * 7) return null;
        const f = (v.t * (0.9 + v.m.fuerza * 0.2) + i * 0.137) % 1;
        return [o.x + q.x + Math.sin(i * 7.1) * 0.4 * (0.3 + f), o.y + Math.min(SUP + 0.12, q.y - 0.28 + f * 0.9), q.z + Math.cos(i * 4.3) * 0.4, 0.05 + 0.035 * f];
      });
      // ondas en la superficie, desde donde está el metal hasta el vidrio
      ondas.poner((n) => {
        const v = vasos[Math.floor(n / NO)], q = v.trozo.position, o = v.g.position;
        if (!v.activo || (v.m.hunde && v.k > 0.6)) return null;
        const f = (v.t * (0.5 + v.m.fuerza * 0.12) + (n % NO) / NO) % 1, hasta = R - 0.16 - Math.hypot(q.x, q.z - FZ);
        return hasta > 0.2 ? [o.x + q.x, o.y + SUP + 0.035, q.z, 0.18 + f * (hasta - 0.18)] : null;
      });
    },
    salir() { tl.salir(); fin.quitar(); },
  };
  return escena;
}
