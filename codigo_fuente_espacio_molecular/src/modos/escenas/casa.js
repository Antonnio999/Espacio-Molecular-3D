// La casa en corte: cinco zonas con sus cables, el tablero con cinco palancas, tres situaciones guiadas
// (sobrecarga, cortocircuito y fuga a tierra) y la boleta del mes (Física OA 10)
import * as THREE from 'three';
import { h, seccion, boton, segmentado, interruptor, reproductor, panelDerecho, quitarPanelDer, ponerTexto, aviso, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { bloqueCalculo, ponerCalculo, D, cociente, producto } from '../../notacion_vista.js';
import { texturaSuave, vidrio } from './util.js';
import { taller, cierre, cajaDe, v3, dec } from './taller.js';
import { crearPiezas } from '../../piezas.js';
import { persona as figuraPersona } from '../../personas.js';
import * as CD from './casa_datos.js';
import {
  CIRCUITOS_CASA, GENERAL, FUGA_MAX, APARATOS, VOLTAJE_CASA, porCircuito, fuga, cortocircuito, saltan, gastoDelMes, fraseBoleta, costo,
} from './circuito_calc.js';

const pesos = (x) => `$${Math.round(x).toLocaleString('es-CL')}`;
const amp = (x, d = 1) => `${dec(x, d)} A`;
const T_SALTA = 3.6; // segundos que aguanta el cable caliente (va acelerado: en la realidad puede tardar minutos)
const ACELERADO = 'En la realidad una sobrecarga puede tardar minutos; aquí va acelerado.';
// color de cada cable y de cada circuito
const COLOR = { luz: '#E2AC00', enchufes: '#2F6BE0', cocina: '#EE7D1B', tierra: '#2E9E4B', neutro: '#5AAFDD' };
// (los cables, los bornes y los apoyos de la casa están en casa_datos.js: la prueba fase10d.mjs los revisa sin abrir la escena)
// el tubo del cable pasa por sus puntos (spline): cada esquina se cambia por dos puntos cerca de ella, para que doble redondeada sin pasarse
function suavizar(pts, r = 0.14) {
  const limpio = pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]) > 1e-6);
  const out = [limpio[0]];
  for (let i = 1; i < limpio.length - 1; i++) {
    const a = limpio[i - 1], v = limpio[i], b = limpio[i + 1];
    const ua = [a[0] - v[0], a[1] - v[1], a[2] - v[2]], ub = [b[0] - v[0], b[1] - v[1], b[2] - v[2]];
    const la = Math.hypot(...ua), lb = Math.hypot(...ub);
    const cos = (ua[0] * ub[0] + ua[1] * ub[1] + ua[2] * ub[2]) / (la * lb);
    if (cos < -0.98) { out.push(v); continue; } // va derecho
    const ra = Math.min(r, la / 2.2) / la, rb = Math.min(r, lb / 2.2) / lb;
    out.push([v[0] + ua[0] * ra, v[1] + ua[1] * ra, v[2] + ua[2] * ra], [v[0] + ub[0] * rb, v[1] + ub[1] * rb, v[2] + ub[2] * rb]);
  }
  out.push(limpio[limpio.length - 1]);
  return out;
}
const PERSONA_RUTA = [[2.95, -1.52], [3.85, -1.36], [4.1, -1.75], [4.1, -3.35]];

/* ---------- las tres situaciones guiadas ---------- */
const SITUACIONES = {
  sobrecarga: {
    boton: 'Ver la sobrecarga', prende: ['refri'],
    pasos: [{ t: 'Tres aparatos en la cocina', dur: 4 }, { t: 'Se enciende la lavadora', dur: T_SALTA }, { t: 'Salta el automático', dur: 4 }],
  },
  corto: {
    boton: 'Ver el cortocircuito', prende: ['led', 'estufa', 'refri'],
    pasos: [{ t: 'Cada cable va por su lado', dur: 3 }, { t: 'Los dos cables se tocan', dur: 3.5 }, { t: 'Hay que reparar la falla', dur: 4 }],
  },
  fuga: {
    boton: 'Ver la fuga', prende: ['hervidor'],
    pasos: [{ t: 'Normal: lo que va, vuelve', dur: 3.5 }, { t: 'Falla: la carcasa con corriente', dur: 3.5 }, { t: 'Con cable de tierra', dur: 3.5 }, { t: 'Sin tierra, alguien toca', dur: 4 }],
  },
};

const tarjeta = (titulo, que, porque, como, mal = false) => ({ titulo, que, porque, como, mal });
const INTRO = {
  sobrecarga: tarjeta('Sobrecarga', 'Encienda juntos aparatos de la cocina (hervidor, microondas, lavadora) hasta pasarse de 16 A, o pulse “Ver la sobrecarga”.',
    'Todos los aparatos de un circuito comparten los mismos cables: sus corrientes se suman.', 'Cada circuito tiene su automático, que corta antes de que el cable se dañe.'),
  corto: tarjeta('Cortocircuito', 'Pulse “Ver el cortocircuito”: el cable de la estufa está dañado.',
    'Si los dos cables se tocan, la corriente ya no pasa por el aparato.', 'El automático debe cortar al instante.'),
  fuga: tarjeta('Fuga a tierra', 'Pulse “Ver la fuga”: el cable del hervidor se va a dañar.',
    'El diferencial compara la corriente que va con la que vuelve.', 'Si falta corriente, la está sacando otro camino: hay que cortar.'),
};
const deCircuito = (id) => CIRCUITOS_CASA[id] || { n: 'General', I: GENERAL };
const calienta = (A) => tarjeta('El cable se calienta', `Pasan ${amp(A)} por el circuito de la cocina, que aguanta ${CIRCUITOS_CASA.cocina.I} A.`,
  `Más corriente, más calor en el cable. ${ACELERADO}`, 'Apagar un aparato antes de que salte.', true);
const saltoPorSobrecarga = (circ, A) => tarjeta('Saltó el automático', `Se sumaron ${amp(A)} en un circuito de ${deCircuito(circ).I} A (${deCircuito(circ).n.toLowerCase()}). Los otros circuitos siguen con luz.`,
  `El cable se calienta y puede causar un incendio. ${ACELERADO}`, 'Apague un aparato o enchúfelo en otro circuito, y suba la palanca.', true);
const volvio = (circ, A) => tarjeta('Volvió a saltar', `Subió la palanca sin apagar nada: siguen pasando ${amp(A)} en un circuito de ${deCircuito(circ).I} A.`,
  'El problema no era la palanca: sigue habiendo demasiada corriente en esos cables.', 'Primero apague un aparato de ese circuito (o enchúfelo en otro) y después suba la palanca.', true);
const corto = (otraVez) => tarjeta(otraVez ? 'Volvió a saltar: la falla sigue' : 'Cortocircuito',
  otraVez ? 'Subió la palanca sin reparar el cable: los dos cables siguen tocándose.' : `Los dos cables de la estufa se tocaron: la corriente se disparó (cientos de ampere) y el automático de los enchufes cortó al instante.`,
  'Sin el aparato en medio casi no hay resistencia. Tanta corriente puede fundir el cable y encender fuego.', 'Antes de subir la palanca hay que encontrar y reparar la falla (botón “Reparar la falla”).', true);
const fugaVolvio = () => tarjeta('Volvió a cortar: la falla sigue', 'El hervidor sigue con el cable dañado: al encenderlo vuelve a haber fuga.',
  'El diferencial corta cada vez que falta corriente.', 'Desenchufe el hervidor y repárelo (botón “Reparar la falla”) antes de subir la palanca.', true);

export function escenaCasa(app, grupo) {
  const tl = taller(grupo);
  app.limitarGiro(v3(0, 0, 1)); // la casa en corte se mira de frente: el giro tiene tope
  const ap = APARATOS.map((a) => ({ ...a, on: a.id === 'refri' }));
  const de = (id) => ap.find((a) => a.id === id);
  const todasArriba = () => ({ general: true, dif: true, luz: true, enchufes: true, cocina: true });
  const st = {
    pal: todasArriba(), salto: new Set(), calor: { luz: 0, enchufes: 0, cocina: 0 }, veces: {},
    falla: null, sit: 'sobrecarga', guion: false, sinDif: false, tarjeta: INTRO.sobrecarga,
    precio: 200, t: 0, giro: 0, sel: 'hervidor', ambas: {}, preguntoLed: false, evento: null,
  };
  const fin = cierre(app, 'circuitos/casa', [
    { id: 'automatico', q: '¿Por qué saltó el automático?', op: ['Pasaba demasiada corriente por los cables', 'Faltaba voltaje', 'Había una ampolleta LED'], ok: 0,
      si: 'Con demasiada corriente los cables se calientan y pueden causar un incendio. Por eso cada circuito tiene su automático.', no: 'Mire en el recuadro “Tablero” cuántos ampere pasaban antes de que saltara.' },
    { id: 'diferencial', q: '¿Qué detectó el diferencial?', op: ['Corriente que se escapa (una fuga), por ejemplo a través de una persona', 'Demasiados aparatos encendidos'], ok: 0,
      si: 'Corta en milisegundos cuando parte de la corriente no vuelve por el cable. Protege a las personas; la tierra lleva la fuga fuera de la carcasa.', no: 'La fuga no sumó aparatos: la corriente se fue por otro lado.' },
    { id: 'led', q: 'La LED y la incandescente dan casi la misma luz. ¿Cuál conviene?', op: ['La LED: convierte más energía en luz y menos en calor', 'La incandescente: usa menos potencia'], ok: 0,
      si: 'Misma luz con menos potencia: es más eficiente y gasta menos en la boleta.', no: 'Compare los watts de cada una y el costo mensual en la boleta.' },
  ]);

  /* ---------- materiales ---------- */
  const oscuro = tl.mat({ color: '#2A3242', roughness: 0.5 });
  const blanco = tl.mat({ color: '#EEF1F5', roughness: 0.4 });
  const madera = tl.mat({ color: '#C9A27A', roughness: 0.8 });
  const gris = tl.mat({ color: '#9BA4B0', metalness: 0.6, roughness: 0.4 });
  const pared = tl.mat({ color: '#B9AE9B', roughness: 0.9 });
  const techo = tl.mat({ color: '#B8574A', roughness: 0.7 });
  const invisible = () => tl.basico({ transparent: true, opacity: 0, depthWrite: false });

  /* ---------- la casa: un muro de color por zona, pisos, tabiques y techo ---------- */
  const matsZona = []; // los muros del fondo se ponen translúcidos si se mira la casa desde atrás: así se ven los cables
  const zona = (x0, x1, y0, y1, color) => { const m = tl.mat({ color, roughness: 0.95, side: THREE.DoubleSide }); matsZona.push(m); return tl.caja(x1 - x0, y1 - y0, 0.3, m, (x0 + x1) / 2, (y0 + y1) / 2, -1.25); };
  zona(-9.1, -4.4, -3.4, 3.8, '#E3E9F2'); // entrada
  zona(-4.4, 1.6, -3.4, 0.6, '#FBEBD3');  // living
  zona(1.6, 8.6, -3.4, 0.6, '#E3F2E5');   // cocina
  zona(-4.4, 1.6, 0.6, 3.8, '#ECE6F7');   // dormitorio
  zona(1.6, 8.6, 0.6, 3.8, '#DEEFF8');    // lavadero
  // los pisos llegan hasta adelante: todo lo que va en el centro de la casa (z = 0) se apoya en algo
  tl.caja(18, 0.24, 2.8, madera, -0.25, -3.52, 0);                 // suelo (arriba: y = -3,40)
  tl.caja(13, 0.16, 2.8, pared, 2.1, 0.6, 0);                      // entre los dos pisos (arriba: 0,68 · abajo: 0,52)
  tl.caja(17.9, 0.16, 2.8, pared, -0.25, 3.86, 0);                 // cielo (abajo: 3,78)
  [[-9.12, 7.4, 0.14], [-4.4, 7.2, 0.14], [1.6, 3.2, 0.12], [8.62, 7.4, 0.14]].forEach(([x, alto, ancho], i) => tl.caja(ancho, alto, 0.8, pared, x, i === 2 ? 2.2 : 0.2, -0.95));
  tl.varilla(v3(-9.3, 3.95, -0.9), v3(-0.25, 5.15, -0.9), 0.16, techo); tl.varilla(v3(-0.25, 5.15, -0.9), v3(8.8, 3.95, -0.9), 0.16, techo);
  const gris2 = { color: '#414C61', fondo: 'rgba(255,255,255,0.86)', borde: null };
  [['Dormitorio', -3, 3.15], ['Living', -3.1, 0.02], ['Cocina', 3.05, 0.34], ['Lavadero', 2.95, 3.15]].forEach(([n, x, y]) => tl.cartel(n, 0.46, x, y, 0.3, gris2));
  // muebles de ambientación
  tl.caja(2.3, 0.4, 1, tl.mat({ color: '#8E7BC4', roughness: 0.8 }), -2.9, 0.93, -0.3); tl.caja(0.6, 0.22, 0.9, blanco, -3.7, 1.22, -0.25);
  tl.caja(4.3, 0.18, 1.5, gris, 3.95, -2.25, -0.2); tl.caja(4.3, 0.98, 1.3, blanco, 3.95, -2.85, -0.3); // mesón de la cocina

  const halo = (x, y, z, color) => {
    const s = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color, transparent: true, depthWrite: false })));
    s.position.set(x, y, z); s.visible = false; tl.raiz.add(s); return s;
  };

  /* ---------- cables: tubos reales que van del borne del tablero al borne de cada aparato (casa_datos.js) ---------- */
  const P = crearPiezas(app);
  const cablesIda = {}, cablesVuelta = {}, cablesTierra = {}, mallasCable = [];
  const matCable = (color) => tl.mat({ color, roughness: 0.45, emissive: '#FF2A14', emissiveIntensity: 0 });
  const colorTierra = tl.mat({ color: COLOR.tierra, roughness: 0.45, emissive: COLOR.tierra, emissiveIntensity: 0 });
  const matNeutro = tl.mat({ color: COLOR.neutro, roughness: 0.45 });
  const tierra = new THREE.Group(); tl.raiz.add(tierra);
  const vueltasG = {};
  CD.CABLES.forEach((c) => {
    const pts = c.puntos.map((q) => v3(...q));
    if (c.tipo === 'ida') {
      const mat = matCable(COLOR[c.circ]);
      const malla = P.cable(suavizar(c.puntos), 0.036, mat); tl.raiz.add(malla); malla.userData.cable = c;
      cablesIda[c.aparato] = { c, mat, malla, pts, circ: c.circ }; mallasCable.push(malla);
    } else if (c.tipo === 'tierra') {
      const malla = P.cable(suavizar(c.puntos), 0.03, colorTierra); tierra.add(malla); malla.userData.cable = c;
      cablesTierra[c.id] = { c, malla, pts }; mallasCable.push(malla);
    } else {
      const g = vueltasG[c.aparato] || (vueltasG[c.aparato] = new THREE.Group());
      tl.raiz.add(g);
      const malla = P.cable(suavizar(c.puntos), 0.03, matNeutro); g.add(malla); malla.userData.cable = c;
      cablesVuelta[c.aparato] = { c, g, pts }; mallasCable.push(malla);
    }
  });
  // los bornes: un tornillito oscuro donde cada cable llega (tablero, aparatos y empalmes de la tierra)
  const matBorne = tl.mat({ color: '#3A4558', metalness: 0.6, roughness: 0.4 });
  Object.values(CD.BORNES).forEach((q) => tl.bola(0.055, matBorne, q[0], q[1], q[2]));
  const vueltas = Object.fromEntries(Object.entries(cablesVuelta).map(([id, q]) => [id, { g: q.g, pts: q.pts }]));
  // nombre de cada cable (se ve solo al tocarlo, o con la capa «Nombres de cables»)
  const NOMBRE_CABLE = (c) => (c.tipo === 'tierra' ? 'Cable de tierra (verde)' : `Cable ${c.tipo === 'vuelta' ? 'de vuelta' : 'de ida'}: ${de(c.aparato).n.toLowerCase()}`);
  const rotCable = tl.cartel(' ', 0.5, 0, 0, 0.9, { color: '#17202E', fondo: '#FFFFFF', borde: '#1E6BFF' });
  rotCable.visible = false; rotCable.userData.prio = 3;
  const nombresCables = Object.values(cablesIda).map((q) => {
    const m = q.pts[Math.min(3, q.pts.length - 2)], e = tl.cartel(NOMBRE_CABLE(q.c).replace('Cable de ida: ', ''), 0.34, m.x, m.y, m.z + 0.2);
    e.visible = false; return e;
  });
  const verNombres = (v) => nombresCables.forEach((e) => { e.visible = v; });

  /* ---------- puntos que corren por los cables: más rápidos y más seguidos mientras más ampere ---------- */
  const corre = []; // { pts, largos, total, fase, puntos: [mallas] }
  function corriente3D(pts, color, z = 0, r = 0.06) {
    const largos = pts.slice(1).map((p, i) => p.distanceTo(pts[i]));
    const total = largos.reduce((a, b) => a + b, 0);
    const mat = tl.basico({ color });
    const c = { pts, largos, total, fase: 0, z, puntos: Array.from({ length: Math.ceil(total / 0.62) }, () => tl.bola(r, mat, 0, 0, 0)) };
    corre.push(c);
    return c;
  }
  const OSCURO = { luz: '#7A5200', enchufes: '#0B2F7A', cocina: '#8A3D00' };
  const flujo = {};
  Object.entries(cablesIda).forEach(([id, q]) => { flujo[id] = corriente3D(q.pts, OSCURO[q.circ]); });
  const flujoVuelta = { hervidor: corriente3D([...vueltas.hervidor.pts].reverse(), '#0E4A6E'), estufa: corriente3D([...vueltas.estufa.pts].reverse(), '#0E4A6E') };
  // la tierra del hervidor: del tablero al aparato (el tronco y la bajada), contada al revés para que la fuga vaya del hervidor a la tierra
  const trayectoTierra = ['tierra_1', 'tierra_2', 'tierra_3', 'tierra_hervidor'].flatMap((id, i) => (i ? cablesTierra[id].pts.slice(1) : cablesTierra[id].pts));
  const flujoTierra = corriente3D([...trayectoTierra].reverse(), '#E5262B', 0, 0.07);
  const flujoPersona = corriente3D(PERSONA_RUTA.map(([x, y]) => v3(x, y, 1.5)), '#E5262B', 0.12, 0.11);
  function mover(c, dt, I) {
    c.fase += dt * (0.7 + Math.min(I, 18) * 0.28);
    const paso = I <= 0 ? 0 : I < 0.5 ? 4 : I < 3 ? 3 : I < 8 ? 2 : 1;
    c.puntos.forEach((m, i) => {
      m.visible = paso > 0 && i % paso === 0;
      if (!m.visible) return;
      let d = (i * (c.total / c.puntos.length) + c.fase) % c.total, j = 0;
      while (j < c.largos.length - 1 && d > c.largos[j]) { d -= c.largos[j]; j++; }
      m.position.lerpVectors(c.pts[j], c.pts[j + 1], c.largos[j] ? d / c.largos[j] : 0);
      m.position.z += c.z;
    });
  }

  /* ---------- aparatos: su dibujo, la zona que se toca, su letrero y lo que cambia al encenderlo ---------- */
  const cosas = {};
  const pon = (id, x, y, ancho, alto, ylabel, armar) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); tl.raiz.add(g);
    const efecto = armar(g);
    const toque = tl.caja(ancho, alto, 1.6, invisible(), 0, 0, 0, g);
    toque.userData.id = id;
    const rot = tl.cartel(`○ ${de(id).c || de(id).n}`, 0.56, x, ylabel, 1.1);
    rot.userData.prio = 1; rot.userData.ancla = v3(x, y + Math.sign(ylabel - y) * alto * 0.4, 0.8); // el lado del aparato que mira al nombre
    cosas[id] = { g, toque, rot, efecto };
  };
  // la lámpara cuelga de su soquete: el palo llega hasta el techo de su pieza (techoLocal = altura del techo respecto de la lámpara)
  const lampara = (color, techoLocal) => (g) => {
    tl.cil(0.035, techoLocal - 0.49, oscuro, 0, (techoLocal + 0.49) / 2, 0, g);
    const m = tl.mat({ color: '#FFFFFF', emissive: color, emissiveIntensity: 0, roughness: 0.2 });
    tl.bola(0.36, m, 0, 0, 0, g); tl.cil(0.17, 0.26, gris, 0, 0.36, 0, g);
    const s = halo(g.position.x, g.position.y, 0.4, color);
    return (on) => { m.emissiveIntensity = on ? 1.4 : 0; s.visible = on; s.scale.setScalar(2.2); };
  };
  pon('inc', CD.POS.inc[0], CD.POS.inc[1], 1.3, 1.5, 1.6, lampara('#FFA51F', CD.Y_CIELO - CD.POS.inc[1]));
  pon('led', CD.POS.led[0], CD.POS.led[1], 1.2, 1, -1.1, lampara('#FFF1B0', CD.Y_BAJO_LOSA - CD.POS.led[1]));
  pon('tv', CD.POS.tv[0], CD.POS.tv[1], 2.4, 1.9, -0.95, (g) => {
    tl.caja(2.2, 1.35, 0.18, oscuro, 0, 0.1, 0, g);
    const m = tl.mat({ color: '#10151F', emissive: '#3D8BFF', emissiveIntensity: 0 });
    tl.caja(1.98, 1.14, 0.05, m, 0, 0.1, 0.12, g);
    tl.caja(0.2, 0.3, 0.25, oscuro, 0, -0.72, 0, g); tl.caja(2.4, 0.18, 1.1, madera, 0, -0.93, 0, g);
    tl.caja(0.18, 0.38, 0.8, madera, -1, -1.06, 0, g); tl.caja(0.18, 0.38, 0.8, madera, 1, -1.06, 0, g); // las patas llegan al piso
    return (on, t) => { m.emissiveIntensity = on ? 0.8 + Math.sin(t * 7) * 0.12 : 0; };
  });
  pon('estufa', CD.POS.estufa[0], CD.POS.estufa[1], 1.4, 1.5, -1.75, (g) => {
    tl.caja(1.2, 1.35, 0.6, oscuro, 0, -0.05, 0, g);
    const m = tl.mat({ color: '#5E6775', emissive: '#FF5A1F', emissiveIntensity: 0 });
    for (let i = 0; i < 3; i++) { const b = tl.cil(0.08, 0.95, m, 0, -0.4 + i * 0.36, 0.36, g); b.rotation.z = Math.PI / 2; }
    const s = halo(g.position.x, g.position.y, 0.9, '#FF7A2F');
    return (on) => { m.emissiveIntensity = on ? 1.3 : 0; s.visible = on; s.scale.setScalar(2); s.material.opacity = 0.5; };
  });
  let carcasa = null;
  pon('hervidor', CD.POS.hervidor[0], CD.POS.hervidor[1], 1.5, 1.5, -0.6, (g) => {
    carcasa = tl.mat({ color: '#D8DEE8', metalness: 0.7, roughness: 0.25, emissive: '#FF3B1F', emissiveIntensity: 0 });
    tl.cil(0.38, 0.95, carcasa, 0, -0.1, 0, g, { rb: 0.52 });
    tl.toro(0.32, 0.06, oscuro, 0.46, 0, 0, g);
    const vapor = [0, 1, 2].map(() => halo(0, 0, 0.4, '#AFC0D8'));
    return (on, t) => vapor.forEach((s, i) => {
      s.visible = on;
      const f = (t * 0.6 + i * 0.33) % 1;
      s.position.set(g.position.x - 0.2 + Math.sin(f * 5 + i) * 0.18, g.position.y + 0.45 + f * 0.9, 0.3);
      s.scale.setScalar(0.35 + f * 0.6); s.material.opacity = 0.7 * (1 - f);
    });
  });
  pon('micro', CD.POS.micro[0], CD.POS.micro[1], 2, 1.3, -0.6, (g) => {
    tl.caja(1.8, 1.02, 0.9, blanco, 0, 0, 0, g);
    const m = tl.mat({ color: '#1C2430', emissive: '#FFB938', emissiveIntensity: 0 });
    tl.caja(1.15, 0.74, 0.05, m, -0.22, 0, 0.47, g);
    tl.caja(0.3, 0.74, 0.05, gris, 0.65, 0, 0.47, g);
    return (on, t) => { m.emissiveIntensity = on ? 0.75 + Math.sin(t * 9) * 0.1 : 0; };
  });
  pon('refri', CD.POS.refri[0], CD.POS.refri[1], 1.7, 3.6, 0.2, (g) => {
    tl.caja(1.6, 3.45, 1.2, blanco, 0, -0.1, 0, g);
    tl.caja(1.62, 0.06, 1.22, gris, 0, 0.55, 0, g);
    tl.caja(0.09, 0.7, 0.09, gris, -0.55, 1.05, 0.66, g); tl.caja(0.09, 1.05, 0.09, gris, -0.55, -0.25, 0.66, g);
    const m = tl.mat({ color: '#31C48D', emissive: '#31C48D', emissiveIntensity: 0 });
    tl.bola(0.09, m, 0.5, 1.3, 0.62, g);
    return (on) => { m.emissiveIntensity = on ? 1.5 : 0; };
  });
  pon('lavadora', CD.POS.lavadora[0], CD.POS.lavadora[1], 1.7, 1.7, 2.55, (g) => {
    tl.caja(1.35, 1.25, 1.1, blanco, 0, -0.12, 0, g);
    const tambor = new THREE.Group(); tambor.position.set(0, -0.12, 0.6); g.add(tambor);
    tl.toro(0.4, 0.085, gris, 0, 0, 0, tambor);
    tl.caja(0.66, 0.13, 0.05, tl.mat({ color: '#4C9BE0' }), 0, 0, 0, tambor);
    return (on, t) => { if (on) tambor.rotation.z = -t * 6; };
  });

  /* ---------- entrada: medidor, tablero con cinco palancas y barra de tierra ---------- */
  tl.caja(4.45, 4.75, 0.3, tl.mat({ color: '#C9D2E0', roughness: 0.5 }), -6.75, -0.32, CD.Z_MURO + 0.15);
  tl.cartel('Tablero', 0.6, -6.75, 2.3, 0.2).userData.prio = 1;
  const vid = tl.guardar(vidrio());
  tl.bola(0.55, vid, -8.5, 3.12, CD.Z_MURO + 0.55);
  const disco = tl.cil(0.42, 0.07, gris, -8.5, 3.12, CD.Z_MURO + 0.55); // de frente, para que se vea girar
  disco.rotation.x = Math.PI / 2;
  tl.caja(0.22, 0.1, 0.13, tl.mat({ color: '#E5484D' }), 0.28, 0, 0, disco);
  const rotW = tl.cartel('Medidor: 0 W', 0.52, -6.2, 3.12, 0.2);
  rotW.userData.prio = 1;
  const PALANCAS = [['general', `General ${GENERAL} A`], ['dif', 'Diferencial'], ['luz', `Alumbrado ${CIRCUITOS_CASA.luz.I} A`], ['enchufes', `Enchufes ${CIRCUITOS_CASA.enchufes.I} A`], ['cocina', `Cocina ${CIRCUITOS_CASA.cocina.I} A`]];
  const palancas = {};
  PALANCAS.forEach(([id, nombre], i) => {
    const y = 1.5 - i * 0.9, x = -8.5;
    tl.caja(0.56, 0.78, 0.16, oscuro, x, y, -0.78);
    const color = id === 'general' ? '#3A4A66' : id === 'dif' ? '#E8822E' : COLOR[id];
    const mat = tl.mat({ color, roughness: 0.4 });
    const p = tl.caja(0.34, 0.36, 0.26, mat, x, y + 0.17, -0.6);
    const luz = tl.mat({ color: '#31C48D', emissive: '#31C48D', emissiveIntensity: 1 });
    tl.bola(0.085, luz, x - 0.42, y + 0.2, -0.64);
    const toque = tl.caja(3.9, 0.84, 1.4, invisible(), -7.05, y, -0.3);
    toque.userData.id = id;
    const rot = tl.cartel(nombre, 0.54, -7.9, y, 0.4);
    rot.center.set(0, 0.5); rot.userData.prio = 1; rot.userData.ancla = v3(x + 0.28, y, -0.45);
    palancas[id] = { p, mat, color, luz, toque, rot, nombre, y };
  });
  tl.caja(1.7, 0.16, 0.2, tl.mat({ color: COLOR.tierra }), -6.6, -2.95, CD.Z_MURO + 0.1); // barra de tierra, pegada al muro
  tl.cartel('Tierra', 0.5, -6.6, -3.24, 0.4, { color: '#14632B' });

  /* ---------- lo que solo aparece en las situaciones ---------- */
  // quien toca el hervidor: mira hacia el mesón y su mano llega a la carcasa
  const persona = new THREE.Group(), ALTO = 2.75, GIRO = -0.85, cuerpo = figuraPersona({ quien: 'hombre', alto: ALTO }), tela = tl.mat({ vertexColors: true, roughness: 0.74 });
  persona.position.set(4.12, -3.4, 0.86); persona.rotation.y = GIRO; tl.raiz.add(persona);
  const brazo = (geo, l) => tl.malla(tl.guardar(geo), tela, l * cuerpo.hombro[0], cuerpo.hombro[1], 0, persona);
  tl.malla(tl.guardar(cuerpo.cuerpo), tela, 0, 0, 0, persona); brazo(cuerpo.brazoD, 1).rotation.z = 0.08;
  const estirado = brazo(cuerpo.brazoI, -1), alHervidor = v3(2.92, -1.5, 0.72).sub(persona.position).applyAxisAngle(v3(0, 1, 0), -GIRO).sub(estirado.position).normalize();
  estirado.quaternion.setFromUnitVectors(v3(0, -1, 0), alHervidor);
  const rotPeligro = tl.cartel('⚠ Peligro', 0.62, 5.2, -2.45, 1.5, { color: '#FFFFFF', fondo: '#C8323C', borde: '#FFFFFF' });
  rotPeligro.userData.prio = 2;
  const chispa = halo(0, 0, 0.3, '#FFD21F');
  const rotFalla = tl.cartel('⚠ Falla aquí', 0.55, 0, 0, 0.9, { color: '#A4262E', fondo: '#FDECEC', borde: '#E5989B' });
  rotFalla.userData.prio = 2;
  const rotCalor = tl.cartel('⚠ Cable caliente', 0.55, -0.9, 1.22, 0.9, { color: '#A4262E', fondo: '#FDECEC', borde: '#E5989B' });
  rotCalor.userData.prio = 2;
  const rotLectura = tl.cartel('—', 0.66, -0.25, 4.42, 0.9, { color: '#17202E', fondo: '#FFFFFF', borde: '#1E6BFF' });
  rotLectura.userData.prio = 3;

  /* ---------- controles ---------- */
  const rep = reproductor({ pasos: SITUACIONES.sobrecarga.pasos, accion: { texto: SITUACIONES.sobrecarga.boton, icono: IC.play } });
  const selector = segmentado([['sobrecarga', 'Sobrecarga'], ['corto', 'Cortocircuito'], ['fuga', 'Fuga a tierra']], st.sit, (v) => preparar(v));
  const swDif = interruptor('¿Y sin diferencial?', false, (v) => { st.sinDif = v; if (!st.guion) rep.ir(3, { seguir: true }); });
  swDif.hidden = true;
  const bReparar = boton('Reparar la falla', () => reparar());
  bReparar.hidden = true;

  /* ---------- la boleta (plegable) ---------- */
  const lista = h('div', { class: 'bo-lista' });
  const formula = bloqueCalculo(null, { clase: 'bo-formula' });
  const total = h('div', { class: 'leyenda' });
  const frase = h('p', { class: 'ptxt bo-frase' });
  const compara = h('p', { class: 'ptxt suave' });
  const precio = h('input', { class: 'buscar', type: 'number', min: '1', max: '1000', step: '10', value: String(st.precio), 'aria-label': 'Precio del kWh en pesos' });
  precio.addEventListener('input', () => { const v = +precio.value; if (v > 0) { st.precio = v; boleta(); } });
  const plegable = h('details', { class: 'fe-mas bo', 'data-quedar': '' }, h('summary', {}, 'Boleta del mes'),
    h('p', { class: 'ptxt suave' }, 'De mayor a menor gasto en 30 días. Toque un aparato para ver su cálculo.'), lista, formula, total, frase,
    h('label', { class: 'ptxt' }, 'Precio por kWh ($, aproximado: cambie por el de su boleta)', precio), compara);

  app.panel.append(
    texto(`En la casa los aparatos van en <b>paralelo</b> a ${VOLTAJE_CASA} V, repartidos en tres circuitos. Tóquelos para encenderlos o apagarlos; las palancas del tablero también se tocan.`),
    seccion('Situación guiada', selector, h('div', { 'data-dock': '' }, rep), swDif,
      h('div', { class: 'acciones' }, bReparar, boton('Apagar todo', () => { soltarGuion(); ap.forEach((a) => { a.on = false; }); }))),
    interruptor('Nombres de cables', false, (v) => verNombres(v)),
    texto('● encendido · ○ apagado. Cables: <span class="tb-c" style="--c:#E2AC00">alumbrado</span> <span class="tb-c" style="--c:#2F6BE0">enchufes</span> <span class="tb-c" style="--c:#EE7D1B">cocina y lavado</span> <span class="tb-c" style="--c:#2E9E4B">tierra</span>', 'suave'),
    plegable);

  /* ---------- recuadro “Tablero” a la derecha ---------- */
  const der = panelDerecho(app, 'Tablero', { clase: 'pd-casa', abierto: false, icono: IC.tablero }); // cerrado al entrar: la casa ocupa ese ancho
  const potencia = h('b', {});
  const filas = {};
  const fila = (id, nombre, color) => {
    const valor = h('b', {}), barra = h('i'), estado = h('em', {}, 'abajo');
    const el = h('div', { class: 'tb-fila', style: { '--c': color } }, h('span', { class: 'tb-n' }, nombre, estado), valor, h('span', { class: 'tb-barra' }, barra));
    filas[id] = { el, valor, barra, estado };
    return el;
  };
  const tTit = h('h3', {}), tQue = h('dd', {}), tPor = h('dd', {}), tComo = h('dd', {});
  const tCaja = h('div', { class: 'tb-tarjeta', role: 'status', 'aria-live': 'polite' }, tTit, h('dl', {}, h('dt', {}, 'Qué pasó'), tQue, h('dt', {}, 'Por qué'), tPor, h('dt', {}, 'Cómo se arregla'), tComo));
  der.cuerpo.append(
    h('div', { class: 'ley tb-pot' }, 'Potencia en uso', potencia),
    fila('general', 'General', '#3A4A66'), fila('dif', 'Diferencial (30 mA)', '#E8822E'),
    ...Object.entries(CIRCUITOS_CASA).map(([id, c]) => fila(id, c.n, COLOR[id])),
    tCaja,
    h('p', { class: 'tb-idea', html: '<b>El automático protege los cables.</b><br><b>El diferencial protege a las personas.</b>' }));

  function boleta() {
    // la lista se arma de nuevo (cambia el orden): el foco del teclado vuelve al mismo botón del mismo aparato
    const foco = lista.contains(document.activeElement) ? document.activeElement : null;
    const volver = foco && { id: foco.closest('.bo-fila').dataset.id, n: [...foco.closest('.bo-fila').querySelectorAll('button')].indexOf(foco) };
    const g = gastoDelMes(ap), mayor = g[0].kwh || 1;
    const sel = de(st.sel);
    lista.textContent = '';
    let suma = 0;
    g.forEach((a) => {
      suma += a.kwh;
      const x = de(a.id);
      const cambiar = (d) => {
        if (d < 0 ? x.horas <= 0 : x.horas >= 24) { aviso(d < 0 ? 'Ya está en 0 horas al día: no se puede bajar más.' : 'El día tiene 24 horas: no se puede subir más.', 'info'); return; }
        x.horas = Math.max(0, Math.min(24, x.horas + d)); st.sel = a.id; boleta();
      };
      lista.append(h('div', { class: `bo-fila${a.id === st.sel ? ' sel' : ''}`, 'data-id': a.id },
        h('button', { class: 'bo-nom', 'aria-pressed': String(a.id === st.sel), onclick: () => { st.sel = a.id; boleta(); } }, a.n),
        h('span', { class: 'horas' },
          h('button', { class: 'btn', 'aria-label': `Menos horas: ${a.n}`, 'aria-disabled': String(x.horas <= 0), onclick: () => cambiar(x.horas <= 1 ? -0.5 : -1) }, '−'),
          h('b', {}, `${dec(x.horas, x.horas % 1 ? 1 : 0)} h`),
          h('button', { class: 'btn', 'aria-label': `Más horas: ${a.n}`, 'aria-disabled': String(x.horas >= 24), onclick: () => cambiar(x.horas < 1 ? 0.5 : 1) }, '+')),
        h('span', { class: 'bo-barra' }, h('i', { style: { width: `${Math.max(1, a.kwh / mayor * 100)}%` } })),
        h('b', { class: 'bo-kwh' }, `${dec(a.kwh, a.kwh % 1 ? 1 : 0)} kWh`)));
    });
    if (volver) { const f = lista.querySelector(`[data-id="${volver.id}"]`), b = f && f.querySelectorAll('button')[volver.n]; if (b) b.focus({ preventScroll: true }); }
    const k = sel.w * sel.horas * 30 / 1000;
    ponerCalculo(formula, cociente(producto(D(sel.w, 'W'), D(dec(sel.horas, sel.horas % 1 ? 1 : 0), 'h'), D(30, 'días')), D(1000)),
      { d: k % 1 ? (k * 10 % 1 ? 2 : 1) : 0, titulo: sel.n, unidadFinal: 'kWh' });
    total.textContent = '';
    total.append(h('div', { class: 'ley' }, 'Energía del mes', h('b', {}, `${dec(suma, 1)} kWh`)), h('div', { class: 'ley' }, 'Total aproximado', h('b', {}, pesos(costo(suma, st.precio)))));
    frase.textContent = fraseBoleta(ap);
    const luz = (id) => costo(de(id).w * 5 * 30 / 1000, st.precio);
    compara.textContent = `La misma luz 5 horas al día, en un mes: LED ${pesos(luz('led'))} · incandescente ${pesos(luz('inc'))}.`;
  }

  /* ---------- lo que se ve en este momento: la casa “libre” o el instante que pide la situación ---------- */
  const conLuz = (v, circ) => v.pal.general && (v.sinDif || v.pal.dif) && v.pal[circ];

  function vistaLibre() {
    return {
      pal: st.pal, salto: st.salto, on: new Set(ap.filter((a) => a.on).map((a) => a.id)),
      calor: { luz: st.calor.luz / T_SALTA, enchufes: st.calor.enchufes / T_SALTA, cocina: st.calor.cocina / T_SALTA },
      falla: st.falla, sinDif: false, tarjeta: st.tarjeta, fugaI: 0, corriendoCorto: false, chispa: false,
      vuelta: st.falla === 'corto' ? 'estufa' : null, persona: false, tierraViva: false, sinTierra: false, lectura: '', evento: null,
    };
  }
  function vistaGuion(e) {
    const p = e.paso, k = e.k;
    const v = {
      pal: todasArriba(), salto: new Set(), on: new Set(SITUACIONES[st.sit].prende), calor: {}, falla: null, sinDif: false, tarjeta: null,
      fugaI: 0, corriendoCorto: false, chispa: false, vuelta: null, persona: false, tierraViva: false, sinTierra: false, lectura: '', evento: null,
    };
    const corta = (id) => { v.pal[id] = false; v.salto.add(id); };
    const suma = () => porCircuito(APARATOS.map((a) => ({ ...a, on: v.on.has(a.id) })));
    if (st.sit === 'sobrecarga') {
      ['led', 'hervidor', 'micro'].forEach((id) => v.on.add(id));
      if (p === 0) { const A = suma().cocina; v.tarjeta = tarjeta('Todavía aguanta', `Refrigerador, hervidor y microondas: ${amp(A)} de ${CIRCUITOS_CASA.cocina.I} A.`, 'Las corrientes de los tres se suman en el mismo cable.', 'Si se enciende otro aparato, se pasa del límite.'); }
      else {
        v.on.add('lavadora');
        const A = suma().cocina;
        if (p === 1) { v.calor.cocina = k; v.tarjeta = calienta(A); }
        else { corta('cocina'); v.evento = 'automatico'; v.tarjeta = saltoPorSobrecarga('cocina', A); v.aviso = `Se sumaron ${amp(A)}: saltó el automático de la cocina. La luz sigue encendida.`; }
      }
    } else if (st.sit === 'corto') {
      v.vuelta = 'estufa';
      if (p === 0) v.tarjeta = tarjeta('Cable en buen estado', 'La corriente va por un cable, pasa por la estufa y vuelve por el otro.', 'La estufa frena la corriente: pasan solo unos ampere.', 'Mantenga los cables sin peladuras.');
      else {
        v.falla = 'corto';
        const salto = p > 1 || k >= 0.14;
        v.corriendoCorto = !salto;
        v.chispa = p === 1 && k < 0.45;
        if (salto) { corta('enchufes'); v.evento = 'automatico'; v.aviso = 'Cortocircuito: el automático de los enchufes cortó al instante.'; }
        v.tarjeta = corto(false);
      }
    } else {
      v.vuelta = 'hervidor';
      const I = suma().cocina, If = fuga();
      v.sinDif = st.sinDif;
      if (p === 0) {
        v.lectura = `Van ${amp(I)} · vuelven ${amp(I)}`;
        v.tarjeta = tarjeta('Todo normal', `Van ${amp(I)} hacia el hervidor y vuelven ${amp(I)}.`, 'El diferencial compara los dos: si son iguales, no hay fuga.', 'No hay nada que arreglar.');
      } else if (p === 1) {
        v.falla = 'fuga'; v.sinTierra = true;
        v.tarjeta = tarjeta('La carcasa queda con corriente', 'El cable del hervidor toca la carcasa de metal.', 'Sin cable de tierra, la corriente no tiene por dónde salir: por fuera no se nota nada y nadie lo sabe.', 'El cable de tierra (verde) le da una salida antes de que alguien lo toque.', true);
      } else if (p === 2) {
        v.falla = 'fuga'; v.fugaI = If; v.tierraViva = true;
        const cortado = !st.sinDif && k >= 0.3;
        if (cortado) { corta('dif'); v.evento = 'diferencial'; v.tierraViva = false; v.aviso = 'La fuga se fue por la tierra y el diferencial cortó.'; }
        v.lectura = st.sinDif ? 'La fuga sigue por la tierra' : cortado ? 'El diferencial cortó' : 'La fuga se va por la tierra';
        v.tarjeta = st.sinDif
          ? tarjeta('Con tierra, sin diferencial', 'La fuga se va por el cable verde y nada corta.', `El automático no la nota: la suma sigue bajo ${CIRCUITOS_CASA.cocina.I} A.`, 'El tablero necesita un diferencial además de la tierra.', true)
          : tarjeta('Con cable de tierra', 'La fuga se va por el cable verde y el diferencial corta de inmediato.', 'Vuelve menos corriente de la que fue: el diferencial nota la diferencia.', 'Desenchufar el hervidor y repararlo antes de subir la palanca.', true);
      } else {
        v.falla = 'fuga'; v.fugaI = If; v.sinTierra = true; v.persona = true;
        const cortado = !st.sinDif && k >= 0.45;
        if (cortado) { corta('dif'); v.evento = 'diferencial'; v.aviso = `Faltaban ${amp(If, 2)}: el diferencial cortó.`; }
        v.lectura = cortado ? 'El diferencial cortó' : `Van ${amp(I + If, 2)} · vuelven ${amp(I, 2)}`;
        v.tarjeta = st.sinDif
          ? tarjeta('Sin diferencial: peligro', `Van ${amp(I + If, 2)} y vuelven ${amp(I, 2)}. Faltan ${amp(If, 2)}: pasan por la persona, y sigue pasando.`, `El automático NO salta: ${amp(If, 2)} es poquísimo para él (corta sobre ${CIRCUITOS_CASA.cocina.I} A).`, 'Instalar un diferencial: corta al pasar 0,03 A.', true)
          : tarjeta(cortado ? 'El diferencial cortó' : 'Alguien toca el hervidor', `Van ${amp(I + If, 2)} y vuelven ${amp(I, 2)}. Faltan ${amp(If, 2)}: pasan por la persona.`, `Más de ${amp(FUGA_MAX, 2)} es peligroso. El automático no lo notaría; el diferencial sí.`, 'Enchufes con tierra, diferencial en el tablero y no usar aparatos dañados.', true);
      }
    }
    return v;
  }

  // ampere de cada circuito en una vista (lo que no tiene luz no pide corriente)
  function amperes(v) {
    const I = porCircuito(APARATOS.map((a) => ({ ...a, on: v.on.has(a.id) && conLuz(v, a.circ) })));
    if (v.falla === 'fuga' && v.on.has('hervidor') && conLuz(v, 'cocina')) I.cocina += v.fugaI;
    if (v.corriendoCorto) I.enchufes = cortocircuito();
    return I;
  }

  /* ---------- dibujar la vista ---------- */
  let ultima = null;
  function dibujar(v, dt) {
    ultima = v;
    const I = amperes(v);
    const prendido = (id) => v.on.has(id) && conLuz(v, de(id).circ);
    const W = ap.reduce((s, a) => s + (prendido(a.id) ? a.w : 0), 0);
    ap.forEach((a) => {
      const enc = prendido(a.id);
      cosas[a.id].efecto(enc, st.t);
      tl.escribir(cosas[a.id].rot, `${enc ? '●' : '○'} ${a.c || a.n}`);
      mover(flujo[a.id], dt, enc ? (a.id === 'estufa' && v.corriendoCorto ? 18 : a.w / VOLTAJE_CASA) : 0);
    });
    // cables: con corriente en color vivo; sin corriente, pálidos; el que se pasa, rojo
    Object.entries(cablesIda).forEach(([id, tr]) => {
      const vivo = prendido(id);
      const rojo = v.calor[tr.circ] || (v.corriendoCorto && id === 'estufa' ? 1 : 0);
      tr.mat.color.set(COLOR[tr.circ]);
      if (!vivo) tr.mat.color.lerp(_palido, 0.68);
      if (rojo > 0) tr.mat.color.lerp(_rojo, Math.min(1, rojo * 1.6));
      tr.mat.emissiveIntensity = rojo > 0 ? 0.2 + 0.8 * rojo : 0;
    });
    // ida y vuelta, tierra, persona, chispa y letreros de la falla
    Object.entries(vueltas).forEach(([id, q]) => {
      q.g.visible = v.vuelta === id;
      mover(flujoVuelta[id], dt, v.vuelta === id && prendido(id) ? de(id).w / VOLTAJE_CASA : 0);
    });
    // “sin tierra”: se quita la bajada de tierra del hervidor (el último tramo del primer recorrido)
    cablesTierra.tierra_hervidor.malla.visible = !v.sinTierra;
    colorTierra.emissiveIntensity = v.tierraViva ? 0.9 : 0;
    mover(flujoTierra, dt, v.tierraViva ? 3 : 0);
    const viva = v.falla === 'fuga' && v.on.has('hervidor') && conLuz(v, 'cocina');
    carcasa.emissiveIntensity = viva ? 0.55 + 0.35 * Math.sin(st.t * 8) : 0;
    persona.visible = v.persona;
    rotPeligro.visible = v.persona && viva;
    mover(flujoPersona, dt, v.persona && viva ? 3 : 0);
    const donde = v.falla === 'corto' ? [-1.25, -3.14] : v.falla === 'fuga' ? [2.45, -1.75] : null;
    rotFalla.visible = !!donde && !v.persona;
    chispa.visible = !!donde && (v.chispa || (v.falla === 'fuga' && viva));
    if (donde) {
      chispa.position.set(donde[0], donde[1], v.falla === 'fuga' ? 0.75 : -0.6);
      chispa.scale.setScalar(v.falla === 'corto' ? 1.5 + Math.sin(st.t * 45) * 0.5 : 0.7 + Math.sin(st.t * 30) * 0.15);
      rotFalla.position.set(v.falla === 'corto' ? -1.1 : 2.55, v.falla === 'corto' ? -2.68 : -2.35, 1.3);
    }
    const caliente = Object.keys(CIRCUITOS_CASA).find((c) => v.calor[c] > 0);
    rotCalor.visible = !!caliente;
    if (caliente) tl.escribir(rotCalor, `⚠ Cable caliente: ${amp(I[caliente])}`);
    rotLectura.visible = !!v.lectura;
    if (v.lectura) tl.escribir(rotLectura, v.lectura);

    // tablero 3D
    PALANCAS.forEach(([id]) => {
      const q = palancas[id], arriba = v.pal[id], salto = v.salto.has(id), sin = id === 'dif' && v.sinDif;
      q.p.position.y += (q.y + (arriba ? 0.17 : -0.17) - q.p.position.y) * Math.min(1, dt * 16);
      q.p.visible = !sin;
      q.mat.color.set(salto ? '#E5262B' : q.color);
      q.luz.color.set(sin ? '#9BA4B0' : arriba ? '#31C48D' : '#E5262B'); q.luz.emissive.copy(q.luz.color);
      const t = sin ? 'Sin diferencial' : salto ? `⚠ ${q.nombre}` : q.nombre;
      if (q.rot.userData.texto !== t) {
        q.rot.userData.extra = salto || sin ? { color: '#B4232B', borde: '#E5484D' } : {};
        tl.escribir(q.rot, t);
      }
    });
    tl.escribir(rotW, `Medidor: ${W.toLocaleString('es-CL')} W`);
    st.giro += dt * Math.min(9, W / 350);
    disco.rotation.y = st.giro;

    // recuadro “Tablero”
    ponerTexto(potencia, `${W.toLocaleString('es-CL')} W`);
    const suma = I.luz + I.enchufes + I.cocina;
    const poner = (id, t, parte, mal, arriba) => {
      const f = filas[id];
      ponerTexto(f.valor, t);
      const ancho = `${Math.round(Math.min(1, parte) * 100)}%`;
      if (f.barra.style.width !== ancho) f.barra.style.width = ancho;
      f.el.classList.toggle('mal', mal);
      f.estado.hidden = arriba;
    };
    Object.entries(CIRCUITOS_CASA).forEach(([id, c]) => poner(id, I[id] >= 100 ? `${Math.round(I[id])} A (máx. ${c.I})` : `${dec(I[id])} de ${c.I} A`, I[id] / c.I, I[id] > c.I || v.salto.has(id), v.pal[id]));
    poner('general', suma >= 100 ? `${Math.round(suma)} A (máx. ${GENERAL})` : `${dec(suma)} de ${GENERAL} A`, suma / GENERAL, suma > GENERAL, v.pal.general);
    const If = v.falla === 'fuga' && conLuz(v, 'cocina') ? v.fugaI : 0;
    poner('dif', v.sinDif ? 'no hay' : `fuga ${amp(v.salto.has('dif') && st.guion ? v.fugaI : If, 2)}`, v.sinDif ? 0 : (v.salto.has('dif') ? v.fugaI : If) / (FUGA_MAX * 4), !v.sinDif && (v.salto.has('dif') || If > FUGA_MAX), v.pal.dif || v.sinDif);

    const c = v.tarjeta;
    ponerTexto(tTit, c.titulo); ponerTexto(tQue, c.que); ponerTexto(tPor, c.porque); ponerTexto(tComo, c.como);
    tCaja.classList.toggle('mal', c.mal);
    bReparar.hidden = !v.falla;
  }

  /* ---------- la situación y la casa libre ---------- */
  function preparar(sit) {
    st.sit = sit; st.guion = false; st.evento = null; st.falla = null; st.sinDif = false; swDif.poner(false); swDif.hidden = sit !== 'fuga';
    st.pal = todasArriba(); st.salto.clear(); st.veces = {}; st.calor = { luz: 0, enchufes: 0, cocina: 0 };
    ap.forEach((a) => { a.on = SITUACIONES[sit].prende.includes(a.id); });
    st.tarjeta = INTRO[sit];
    selector.poner(sit);
    app.anuncio.quitarAviso();
    rep.configurar(SITUACIONES[sit].pasos, { texto: SITUACIONES[sit].boton, icono: IC.play });
  }
  // al tocar algo durante una situación, la casa queda como se está viendo y sigue libre desde ahí
  function soltarGuion() {
    if (!st.guion) return;
    const v = ultima || vistaGuion(rep.estado());
    st.guion = false;
    st.pal = { ...v.pal }; st.salto = new Set(v.salto); st.falla = v.falla; st.sinDif = false; swDif.poner(false);
    st.calor = { luz: 0, enchufes: 0, cocina: 0 }; st.veces = {};
    v.salto.forEach((id) => { st.veces[id] = 1; });
    ap.forEach((a) => { a.on = v.on.has(a.id); });
    st.tarjeta = v.tarjeta;
    rep.reiniciar();
  }
  function reparar() {
    soltarGuion();
    const era = st.falla;
    st.falla = null; st.veces = {};
    const arriba = era === 'corto' ? st.pal.enchufes : st.pal.dif;
    st.tarjeta = tarjeta('Falla reparada', era === 'corto' ? 'Se cambió el cable dañado de la estufa.' : 'Se reparó el cable del hervidor: ya no toca la carcasa.',
      'La causa del corte ya no está.', arriba ? 'Todo listo.' : 'Ahora sí: suba la palanca.');
    aviso(arriba ? 'Falla reparada.' : 'Falla reparada: ahora puede subir la palanca.', 'ok');
  }
  function disparar(id, I) {
    st.pal[id] = false; st.salto.add(id);
    if (id !== 'dif') st.calor[id] = 0;
    const otra = !!st.veces[id];
    st.veces[id] = (st.veces[id] || 0) + 1;
    if (id === 'dif') {
      st.tarjeta = otra ? fugaVolvio() : tarjeta('El diferencial cortó', 'Parte de la corriente del hervidor se escapa.', 'Vuelve menos corriente de la que fue.', 'Repare el hervidor antes de subir la palanca.', true);
      aviso(otra ? 'Volvió a cortar: el hervidor sigue con la falla.' : 'El diferencial cortó: hay una fuga en el hervidor.', 'alerta', 7000);
      fin.preguntar('diferencial');
      return;
    }
    if (st.falla === 'corto' && id === 'enchufes') {
      st.tarjeta = corto(otra);
      aviso(otra ? 'Volvió a saltar: la falla sigue ahí. Repare el cable antes de subir la palanca.' : 'Cortocircuito: el automático de los enchufes cortó al instante.', 'alerta', 7000);
    } else {
      st.tarjeta = otra ? volvio(id, I) : saltoPorSobrecarga(id, I);
      aviso(otra ? `Volvió a saltar: siguen encendidos los mismos aparatos (${amp(I)} de ${deCircuito(id).I} A). Apague uno antes de subir la palanca.`
        : `Se sumaron ${amp(I)}: saltó el automático de ${deCircuito(id).n.toLowerCase()}. Apague algo y suba la palanca.`, 'alerta', 7000);
    }
    fin.preguntar('automatico');
  }
  // las protecciones de la casa libre
  function proteger(dt) {
    const v = vistaLibre();
    v.fugaI = st.falla === 'fuga' && v.on.has('hervidor') ? fuga() : 0;
    const If = conLuz(v, 'cocina') ? v.fugaI : 0;
    const I = amperes(v);
    if (st.falla === 'corto' && conLuz(v, 'enchufes')) I.enchufes = cortocircuito();
    const actuan = saltan({ amp: I, fuga: If });
    if (actuan.includes('dif')) disparar('dif');
    ['luz', 'enchufes', 'cocina'].forEach((c) => {
      if (actuan.includes(c)) {
        if (st.falla === 'corto' && c === 'enchufes') { disparar(c, I[c]); return; } // un cortocircuito corta al instante
        if (st.calor[c] === 0) {
          st.tarjeta = calienta(I[c]);
          aviso(`El cable de ${CIRCUITOS_CASA[c].n.toLowerCase()} se está calentando: ${amp(I[c])} en un circuito de ${CIRCUITOS_CASA[c].I} A.`, 'alerta', T_SALTA * 1000);
        }
        st.calor[c] += dt;
        if (st.calor[c] >= T_SALTA) disparar(c, I[c]);
      } else if (st.calor[c] > 0) {
        st.calor[c] = Math.max(0, st.calor[c] - dt * 2);
        if (st.calor[c] === 0 && st.pal[c]) st.tarjeta = tarjeta('Alcanzó a apagar a tiempo', 'La corriente volvió a estar bajo el límite.', 'El cable se enfría y el automático no necesita cortar.', 'Reparta los aparatos grandes en circuitos distintos.');
      }
      if (st.pal[c] && !actuan.includes(c) && st.falla === null && conLuz(v, c)) st.veces[c] = 0; // problema resuelto
    });
    if (actuan.includes('general')) disparar('general', I.luz + I.enchufes + I.cocina);
  }
  function tocar(id) {
    soltarGuion();
    if (id in st.pal) {
      st.pal[id] = !st.pal[id];
      st.salto.delete(id);
      if (!st.pal[id] && id in st.calor) st.calor[id] = 0;
      return;
    }
    const a = de(id);
    a.on = !a.on;
    if (a.on && !conLuz(st, a.circ)) aviso('Ese circuito está sin luz: suba la palanca en el tablero.', 'info');
    if (a.on && (id === 'led' || id === 'inc')) st.ambas[id] = true;
    if (st.ambas.led && st.ambas.inc && !st.preguntoLed && conLuz(st, 'luz')) { st.preguntoLed = true; fin.preguntar('led'); }
  }

  boleta();
  dibujar(vistaLibre(), 0);
  fin.decir('Toque los aparatos para encenderlos. Junte el <b>hervidor</b>, el <b>microondas</b> y la <b>lavadora</b>, o elija una situación guiada.');
  const todo = () => cajaDe(-9.3, -3.65, 8.85, 5.25, 0.8);
  requestAnimationFrame(() => { if (tl.raiz.parent) app.encuadrarLibre(todo(), v3(0, 0.1, 1), 1.02); });

  const blancos = () => [...Object.values(palancas).map((q) => q.toque), ...Object.values(cosas).map((c) => c.toque)];
  const tocado = (ray) => { const hit = ray.intersectObjects(blancos(), false)[0]; return hit ? hit.object.userData.id : null; };
  const cableTocado = (ray) => { const hit = ray.intersectObjects(mallasCable.filter((m) => m.visible), false)[0]; return hit ? hit : null; };
  let nombreHasta = 0, detras = false;
  // lo medido en la escena de verdad (no solo en los datos): el punto más bajo de cada aparato y el más alto de cada lámpara colgada
  const _caja = new THREE.Box3(), _b = new THREE.Box3();
  const medirAparato = (g) => {
    _caja.makeEmpty();
    g.traverse((o) => { if (o.isMesh && !o.userData.id && o.visible) { _b.setFromObject(o); _caja.union(_b); } });
    return _caja.clone();
  };
  app.extra.casa = {
    // cables que no llegan a su borne, aparatos que flotan o cables que se encimarían: [] si todo está bien
    revisar() {
      const err = CD.revisarDatos();
      tl.raiz.updateMatrixWorld(true);
      CD.OBJETOS.filter((o) => cosas[o.id] && o.abajo !== undefined).forEach((o) => { const b = medirAparato(cosas[o.id].g); if (Math.abs(b.min.y - o.abajo) > 0.03) err.push(`${o.id}: dibujado a ${b.min.y.toFixed(3)}, declarado ${o.abajo.toFixed(3)}`); });
      CD.OBJETOS.filter((o) => cosas[o.id] && o.anclaje === 'techo').forEach((o) => { const b = medirAparato(cosas[o.id].g); if (Math.abs(b.max.y - o.arriba) > 0.03) err.push(`${o.id}: su palo llega a ${b.max.y.toFixed(3)}, el techo está en ${o.arriba.toFixed(3)}`); });
      return err;
    },
    cables: () => CD.CABLES.length, aparatoY: (id) => cosas[id] ? medirAparato(cosas[id].g).min.y : null,
  };
  return {
    caja: todo,
    alPasar: (ray) => tocado(ray) !== null || !!cableTocado(ray),
    alTocar(ray) {
      const id = tocado(ray);
      if (id) { tocar(id); return; }
      const hit = cableTocado(ray);
      if (hit) { tl.escribir(rotCable, NOMBRE_CABLE(hit.object.userData.cable)); rotCable.position.copy(hit.point).add(v3(0, 0.45, 0.4)); rotCable.visible = true; nombreHasta = st.t + 3.5; app.despertar(3800); }
    },
    actualizar(dt) {
      st.t += dt;
      const e = rep.actualizar(dt);
      if (!e.nuevo) st.guion = true;
      else if (st.guion) preparar(st.sit); // volvió al principio
      if (!st.guion) proteger(dt);
      const v = st.guion ? vistaGuion(e) : vistaLibre();
      // en una situación, el corte se anuncia y abre su pregunta una sola vez
      if (st.guion && v.evento !== st.evento) {
        st.evento = v.evento;
        if (v.evento) { aviso(v.aviso, 'alerta', 7000, { explica: true }); fin.preguntar(v.evento); }
        else app.anuncio.quitarAviso(); // el paso siguiente ya no muestra ese corte
      }
      if (!st.guion) st.evento = null;
      dibujar(v, dt);
      if (rotCable.visible && st.t > nombreHasta) rotCable.visible = false;
      // visto desde atrás, el muro del fondo se hace translúcido para ver cómo llegan los cables
      const ahora = app.camera.position.z < CD.Z_MURO - 0.3;
      if (ahora !== detras) { detras = ahora; matsZona.forEach((m) => { m.transparent = ahora; m.opacity = ahora ? 0.28 : 1; m.depthWrite = !ahora; m.needsUpdate = true; }); }
    },
    salir() { tl.salir(); fin.quitar(); quitarPanelDer(app); P.dispose(); app.extra.casa = null; },
  };
}

const _palido = new THREE.Color('#D9DDE4'), _rojo = new THREE.Color('#FF2A14');
