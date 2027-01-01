// C2 · La caja de pigmentos (1.7.0, OA 19). Cinco polvos minerales: se muelen, se mezclan con aceite y pintan una parte del cuadro. Después pasan los años,
// con luz y aire húmedo. La lupa muestra la red de cada sólido y, para el cadmio, CdS + 2 O₂ → CdSO₄. El aviso del cadmio está siempre a la vista y,
// cuando el amarillo se aclara, también las dos explicaciones publicadas. Todo sale de pigmentos_calc.js. Usa el kit de 1.° medio (kit_*.js).
import * as THREE from 'three';
import { h, seccion, segmentado, interruptor, reproductor, panelDerecho, quitarPanelDer, menosMovimiento, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { cierre, cajaDe, esAlta, esBaja, v3 } from './taller.js';
import { montar as montarEscena, enTramo } from './reac_comun.js';
import { rotulo } from './estequio_comun.js';
import { txFormula } from './estequio_calc.js';
import { tablonNombres } from './nom_comun.js';
import { cajita, copias, juntar, torno } from '../../piezas.js';
import { LIVIANO } from '../../dispositivo.js';
import { ponerAvisoModelo } from '../../avisos_modelo.js';
import { redDe } from './mesa_calc.js';
import { PIGMENTOS, AVISO, EXPLICACIONES, PREGUNTA, ECUACION, pigmento, pintura, cambio, textoEO } from './pigmentos_calc.js';
import { diorama, crearCapas, botonCapas } from './kit_diorama.js';
import { sonda, escala, tablero, perilla, cantidades, MEDIR } from './kit_medidor.js';
import { emisor } from './kit_emisor.js';
import { lupa } from './kit_lupa.js';
import { lotes } from './kit_red.js';
import { consecuencia, notaDeError } from './kit_errores.js';
import { tableroRetos, RETO } from './kit_retos.js';
import { PIGMENTO } from './retos_m1.js';

// Regla 4: el error se ve en el mortero y en el cuadro
export const ERRORES = {
  'polvo-cadmio': { nombre: 'Polvo de cadmio en el aire', efecto: (e) => e.montar({ pig: 'cds', proteccion: false, t: 1.5 }), seVe: 'El polvo sale del mortero, el sensor se enciende y el trabajo se detiene.', explica: 'Nadie debe respirar ese polvo: daña los pulmones y el cuerpo casi no lo elimina.', corrige: 'Encienda «Protección»: la campana retiene el polvo.' },
  palidece: { nombre: 'El amarillo se aclara', efecto: (e) => e.montar({ pig: 'cds', anios: 100, luz: true, humedad: true }), seVe: 'El sol del cuadro pierde su color y en la lupa aparece CdSO₄.', explica: 'Con luz y aire húmedo, el sulfuro de cadmio pasa a sulfato de cadmio, que no tiene color.', corrige: 'Apague «Luz» o «Humedad» y compare: así se cuidan los cuadros.' },
};
const DUR = [2.6, 1.8, 2.6], FIN = 7, ALTO = 1.5, GRIS = new THREE.Color('#8C7B66'); // ALTO: el segundo en que se detiene si hay polvo de cadmio en el aire

/* ---------- el cuadro: una textura que se pinta a pinceladas y envejece ---------- */
const ZONA = { // [contorno, desde qué altura, hasta cuál]
  fe2o3: ['M0 300C90 240 150 250 230 285C330 225 430 235 512 290V384H0Z', 232, 384], cds: ['M460 92a58 58 0 1 1-116 0a58 58 0 1 1 116 0Z', 34, 150], caco3: ['M92 214H232V322H92Z', 214, 322], cu2o: ['M72 216L162 146L252 216Z', 146, 216],
  mno2: ['M352 330C362 280 360 250 330 205L342 198C358 222 364 232 368 246C372 222 384 204 404 190L412 198C392 220 382 244 384 270C384 300 388 316 396 330Z', 190, 330],
}, ORDEN = ['fe2o3', 'caco3', 'cu2o', 'mno2', 'cds'];
function cuadro(tl) {
  const s = LIVIANO ? 0.75 : 1, c = document.createElement('canvas'); c.width = 512 * s; c.height = 384 * s;
  const x = c.getContext('2d'), tex = tl.guardar(new THREE.CanvasTexture(c)), a = new THREE.Color(), b = new THREE.Color('#F0E9D6'), azar = (i) => (Math.sin(i * 127.1) * 43758.5453) % 1; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const trama = { rayas: (i) => [i * 14, 0, i * 14 - 120, 384], cuadros: (i) => (i % 2 ? [i * 9, 0, i * 9, 384] : [0, i * 9, 512, i * 9]), cruces: (i) => (i % 2 ? [i * 8, 0, i * 8 + 150, 384] : [i * 8, 0, i * 8 - 150, 384]) };
  let antes = '';
  return { tex, pintar(hechos, palidez) {
    const conTrama = ['daltonismo', 'contraste'].includes(document.documentElement.dataset.tema), clave = JSON.stringify([ORDEN.map((k) => Math.round(60 * (hechos[k] || 0))), Math.round(50 * palidez), conTrama]); if (clave === antes) return; antes = clave;
    x.setTransform(s, 0, 0, s, 0, 0); x.fillStyle = '#E9DFC8'; x.fillRect(0, 0, 512, 384); x.strokeStyle = 'rgba(120,100,70,.13)'; x.lineWidth = 1;
    for (let i = 0; i < 128; i++) { x.beginPath(); if (i < 96) { x.moveTo(0, i * 4); x.lineTo(512, i * 4); } x.moveTo(i * 4, 0); x.lineTo(i * 4, 384); x.stroke(); }
    for (const k of ORDEN) {
      const [d, y0, y1] = ZONA[k], p = new Path2D(d), q = hechos[k] || 0, pig = pigmento(k); x.strokeStyle = 'rgba(50,50,60,.5)'; x.lineWidth = 2; x.stroke(p); if (q < 0.01) continue;
      x.save(); x.clip(p); x.lineCap = 'round'; const n = Math.ceil((y1 - y0) / 8) + 1;
      for (let i = 0; i < n * q; i++) for (let j = 0; j < 7; j++) { // pinceladas: cada una un poco distinta, y el amarillo no se aclara parejo
        const r = azar(i * 7 + j + y0), f = k === 'cds' ? Math.min(1, palidez * (0.95 + 0.5 * r)) : 0; a.set(pig.tono).lerp(b, f); a.offsetHSL(0, 0, 0.035 * r);
        x.strokeStyle = a.getStyle(); x.lineWidth = 12; x.beginPath(); x.moveTo(j * 80 - 20 + 20 * r, y0 + i * 8 + 3 * r); x.quadraticCurveTo(j * 80 + 30, y0 + i * 8 - 5 * r, j * 80 + 75, y0 + i * 8 + 4 * r); x.stroke();
      }
      if (conTrama && q > 0.95) { x.strokeStyle = x.fillStyle = ['mno2', 'cu2o'].includes(k) ? 'rgba(255,255,255,.75)' : 'rgba(0,0,0,.55)'; x.lineWidth = 2; if (trama[pig.trama]) for (let i = 0; i < 64; i++) { const [m, o, u, v] = trama[pig.trama](i); x.beginPath(); x.moveTo(m, o); x.lineTo(u, v); x.stroke(); } else if (pig.trama === 'puntos') for (let i = 0; i < 300; i++) { x.beginPath(); x.arc((i % 30) * 18 + (Math.floor(i / 30) % 2) * 9, 232 + Math.floor(i / 30) * 16, 2.4, 0, 7); x.fill(); } }
      x.restore(); x.strokeStyle = 'rgba(40,34,28,.55)'; x.lineWidth = 2; x.stroke(p);
    }
    tex.needsUpdate = true;
  } };
}
/** La muestra de un color: tono y trama, para reconocerlo también sin verlo */
const muestra = (p) => `<i class="pig-m" data-trama="${p.trama}" style="--c:${p.tono}" aria-hidden="true"></i>`;

export function escenaPigmentos(app, grupo) {
  const alta0 = esAlta(app), tl = montarEscena(app, grupo, alta0 ? cajaDe(-4.1, -3.1, 4.1, 7.2, 1) : cajaDe(-7.9, -3.4, 4, 3.1, 1), [0, 0.24, 1], 40); ponerAvisoModelo(app, 'nomenclatura/pigmentos');
  const fin = cierre(app, 'nomenclatura/pigmentos', [
    { id: 'tinte', q: '¿En qué se diferencia un pigmento mineral de un tinte?', op: ['El pigmento no se disuelve: queda sobre la superficie', 'El pigmento siempre es de una planta', 'El tinte no tiene color propio'], ok: 0, si: 'El polvo queda pegado con el aceite. Un tinte se disuelve y entra en la fibra.', no: 'Mire el mortero: ¿el polvo desaparece dentro del aceite?' },
    { id: 'dos', q: 'Un cuadro antiguo tiene sulfato de cadmio. ¿Qué se puede asegurar?', op: ['Que hay que investigar más: hay dos explicaciones', 'Que la luz lo formó', 'Que el pigmento venía malo de fábrica'], ok: 0, si: 'Puede ser por la luz y la humedad o un resto de la fabricación. Hay que comparar zonas tapadas y zonas con luz.', no: 'Lea las dos explicaciones: ¿cuál se puede descartar solo con ese dato?' },
  ], { unaVez: true });
  let centro = [0, 0], kR = 0, pig = 'fe2o3', anios = 0, luz = true, humedad = true, proteccion = true, parado = false, t = 0, E = pintura({}), red = [], soloLupa = false, cerca = false, fL = 0, alta = null, baja = false, movio = true;
  const hechos = {}, tablon = tablonNombres(app), gt = new THREE.Group(), gl = new THREE.Group(); tl.raiz.add(gt, gl);

  /* ---------- la mesa: caja con cinco polvos, mortero, campana y sensor ---------- */
  const XS = PIGMENTOS.map((_, i) => -3.05 + i * 0.86), XM = 1.72, S = LIVIANO ? 12 : 20;
  diorama(tl, { ancho: 7.4, fondo: 2.5, capas: [[0.16, '#D9C3A0'], [0.28, '#8C97A8']], apoyos: [[-1.33, 0, 2.3, 0.75], [XM, 0, 0.7, 0.6]], padre: gt });
  tl.malla(tl.guardar(juntar([[cajita(4.6, 0.34, 1.16, 0.06), [-1.33, 0.17, 0]], [cajita(4.6, 1.1, 0.1, 0.04), [-1.33, 0.66, -0.66]]])), tl.mat({ color: '#8A5A34', roughness: 0.6 }), 0, 0, 0, gt);
  const pozos = copias(tl.guardar, torno([[0.3, 0], [0.37, 0.02], [0.37, 0.1], [0.32, 0.1]], S), tl.mat({ color: '#EDEFF3', roughness: 0.4 }), 5, gt); pozos.poner((i) => [XS[i], 0.33, 0, 1]);
  const bola = new THREE.SphereGeometry(1, S, 6, 0, 7, 0, Math.PI / 2), enLuz = (c) => new THREE.Color(c).multiplyScalar(c === '#F7F4EA' ? 0.8 : 0.5); // la luz de la escena aclara: así el polvo se ve del mismo color que en el cuadro
  PIGMENTOS.forEach((p, i) => { const m = tl.malla(tl.guardar(bola.clone()), tl.mat({ color: enLuz(p.tono), roughness: 0.95 }), XS[i], 0.38, 0, gt); m.scale.set(0.31, 0.2, 0.31); });
  const aro = tl.malla(tl.guardar(new THREE.TorusGeometry(0.42, 0.05, 6, S * 2).rotateX(Math.PI / 2)), tl.mat({ color: '#1E6BFF', roughness: 0.4 }), XS[1], 0.42, 0, gt);
  tl.malla(tl.guardar(torno([[0, 0], [0.42, 0], [0.4, 0.1], [0.3, 0.16], [0.62, 0.62], [0.66, 0.8], [0.58, 0.8], [0.5, 0.6], [0.2, 0.28], [0, 0.26]], S)), tl.mat({ color: '#E8EAEE', roughness: 0.35, side: THREE.DoubleSide }), XM, 0, 0, gt);
  const mM = tl.mat({ color: '#A4452A', roughness: 0.95 }), masa = tl.malla(tl.guardar(bola), mM, XM, 0.5, 0, gt), mano = new THREE.Group(); mano.position.set(XM, 0.42, 0); gt.add(mano);
  tl.malla(tl.guardar(torno([[0, 0], [0.13, 0.03], [0.16, 0.14], [0.08, 0.34], [0.07, 1.1], [0.1, 1.2], [0, 1.26]], S)), tl.mat({ color: '#DADDE3', roughness: 0.35 }), 0, 0, 0, mano);
  const campana = new THREE.Group(); campana.position.set(XM, 0, 0); gt.add(campana); { const b = (w, a, d, x, y, z) => [new THREE.BoxGeometry(w, a, d), [x, y, z]];
    tl.malla(tl.guardar(juntar([...[-1, 1].flatMap((i) => [-1, 1].map((j) => b(0.05, 2, 0.05, i * 0.85, 1, j * 0.7))), b(1.76, 0.1, 1.46, 0, 2.04, 0), b(0.5, 0.5, 0.5, 0, 2.3, 0)])), tl.mat({ color: '#5B667A', roughness: 0.5 }), 0, 0, 0, campana);
    tl.malla(tl.guardar(new THREE.BoxGeometry(1.7, 2, 1.4)), tl.mat({ color: '#BFE0FF', transparent: true, opacity: 0.16, roughness: 0.1, depthWrite: false }), 0, 1, 0, campana).renderOrder = 5; }
  const polvo = emisor(tl, { forma: 'polvo', max: LIVIANO ? 40 : 90, x: XM, y: 0.8, r: 0.15, vida: 3, semilla: 9, padre: gt, camino: (o, f, c) => { const w = proteccion ? 0.5 : 2.2; return [Math.sin(o.va) * w * f * o.f2, (proteccion ? 1 : 2.4) * f * (0.4 + 0.6 * o.f2), Math.cos(o.va) * w * 0.5 * f, c.r * o.t * (0.6 + f), 0.9 * Math.min(1, 6 * f) * (1 - f)]; } });
  const gotas = emisor(tl, { forma: 'gotas', max: 10, x: XM, y: 0.6, alto: 1.1, ancho: 0.1, tono: '#DDA928', r: 0.06, padre: gt });

  /* ---------- el cuadro en su atril, la luz y la humedad ---------- */
  const C = cuadro(tl), W = 5, A = 3.75, pata = (x0, x1, y0, y1) => { const g = new THREE.CylinderGeometry(0.07, 0.07, Math.hypot(x1 - x0, y1 - y0), 6); g.rotateZ(Math.atan2(x0 - x1, y1 - y0)); return [g, [(x0 + x1) / 2, (y0 + y1) / 2, -0.25]]; };
  tl.malla(tl.guardar(juntar([pata(-2.1, -0.3, -3, 2.5), pata(2.1, 0.3, -3, 2.5), [cajita(5.2, 0.16, 0.5, 0.04), [0, -A / 2 - 0.1, 0]]])), tl.mat({ color: '#9A6B3F', roughness: 0.6 }), 0, 0, 0, gl);
  tl.malla(tl.guardar(cajita(W + 0.1, A + 0.1, 0.14, 0.04)), tl.mat({ color: '#D8CDB4', roughness: 0.8 }), 0, 0, -0.09, gl); tl.malla(tl.guardar(new THREE.PlaneGeometry(W, A)), tl.basico({ map: C.tex, toneMapped: false }), 0, 0, 0, gl);
  const lampara = new THREE.Group(); lampara.position.set(-2.95, 2.3, 1.1); gl.add(lampara); tl.malla(tl.guardar(new THREE.SphereGeometry(0.3, 16, 10)), tl.mat({ color: '#FFE08A', emissive: '#FFC73A', emissiveIntensity: 0.9 }), 0, 0, 0, lampara);
  { const g = new THREE.ConeGeometry(1.7, 3.6, S, 1, true).translate(0, -1.8, 0); const m = tl.malla(tl.guardar(g), tl.basico({ color: '#FFD95A', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), 0, 0, 0, lampara); m.rotation.set(-0.35, 0, 0.95); }
  const gotitas = copias(tl.guardar, new THREE.SphereGeometry(1, 8, 6), tl.mat({ color: '#6FB4EE', roughness: 0.1 }), 12, gl);
  const pincel = new THREE.Group(); gl.add(pincel); tl.malla(tl.guardar(torno([[0, 0], [0.09, 0.14], [0.1, 0.34], [0.07, 0.42], [0.06, 1.9], [0, 1.95]], 10)), tl.mat({ color: '#7A4B2A', roughness: 0.5 }), 0, 0, 0, pincel).rotation.set(0.9, 0, -0.5);

  /* ---------- medidores, lupa y letreros ---------- */
  const oculto = (o) => { const m = escala(tl, { alto: 0.01, padre: gt, min: 0, max: 100, ...o }); m.g.visible = false; return m; }, palabra = (v) => (v < 10 ? 'Bajo' : 'Alto');
  const mP = sonda(tl, { nombre: 'Polvo en el aire', unidad: '', min: 0, max: 100, d: 0, texto: palabra, limite: { sobre: 10, peligro: 60 }, palabras: { bien: 'Retenido', peligro: 'Nadie debe respirarlo' }, x: 3.15, y: 0, z: 0.2, escala: 0.56, padre: gt });
  const mQ = oculto({ nombre: 'Amarillo que queda', unidad: '%', limite: { bajo: 100 }, palabras: { bien: 'Sin cambios', cuidado: 'Se aclaró' } }), mA = oculto({ nombre: 'Tiempo', unidad: 'años' }), medidores = [mP, mQ, mA];
  const L = lupa(tl, { r: 2, receta: pintura({ pig: 'cds', anios: 100 }).particulas, caras: LIVIANO ? [9, 6, 8, 6] : [14, 9, 8, 6] }), gr = new THREE.Group(); tl.raiz.add(gr); const atomos = lotes(tl, gr, LIVIANO ? [[10, 7], [8, 5]] : [[16, 11], [10, 7]]);
  const tC = rotulo(tl, ' ', 0, -0.72, { z: 1.35, padre: gt, prio: 2, alto: 0.46 }), tL = rotulo(tl, ' ', 0, 0, { z: 0.6, prio: 2, alto: 0.46 }), tR = rotulo(tl, ' ', 0, 0, { z: 0.9, prio: 2, alto: 0.46 }); tC.userData.agranda = 2.6; // con «Leer» abierto, en un celular de pie, quedaba en 11,8 px
  const capas = crearCapas({ alCambiar() { lugares(); ver(); app.cambiarEncuadre(caja()); } });
  const caja = () => {
    const l = capas.ver().lupa; if ((soloLupa || cerca) && l) return alta ? cajaDe(-4.7, 0.3, 4.3, 7.1, 1) : cajaDe(-2.9, -2.5, 8.1, 3.1, 1);
    return alta ? cajaDe(-4.2, -3.1, 4.2, 7.2, 1) : baja ? cajaDe(l ? -10 : -10.9, -2.7, l ? 7.9 : 3.3, 3, 1) : cajaDe(-7.9, -3.4, l ? 8.2 : 4, 3.1, 1);
  };
  function lugares() {
    const l = capas.ver().lupa; gt.position.set(alta ? 0 : baja ? -6.1 : -4.1, alta ? -2 : baja ? -1.75 : -2.1, 0);
    const e = alta ? (l ? 0.82 : 1.2) : 1, x = alta ? (l ? -2.05 : 0) : baja ? 0.3 : 1.15, y = alta ? 4.7 : 0.6; gl.position.set(x, y, 0); gl.scale.setScalar(e);
    const cx = alta ? 2.25 : baja ? 5.5 : 6, cy = alta ? 4.9 : 0.75, r = alta ? 1.75 : 2; L.mover(cx, cy, r / 2); centro = [cx, cy]; gr.scale.setScalar(r / 2);
    tL.position.set(x, y - (A / 2) * e - 0.55, 0.6); tR.position.set(cx, alta ? y - (A / 2) * e - 0.55 : cy - r - 0.5, 0.9);
  }
  function colocar() { const a = esAlta(app), q = !a && esBaja(app); if (a === alta && q === baja) return; alta = a; baja = q; lugares(); app.cambiarEncuadre(caja()); }
  function ver() { const v = capas.ver(); L.ver(v.lupa); gr.visible = tR.visible = v.lupa; tablon.el.hidden = !v.ecuacion; if (v.ecuacion) { const { c } = E.pig.r; tablon.poner({ titulo: `<b>${txFormula(E.pig.f)}</b>`, nombres: c.nombres, meta: `<b>${c.familia}</b> · ${c.clase} · ${textoEO(E.pig.f)}` }); } ecH.hidden = !v.ecuacion || !E.f; movio = true; app.despertar(); }

  /* ---------- controles ---------- */
  const rep = reproductor({ pasos: [{ t: 'Moler', dur: DUR[0] }, { t: 'Aceite', dur: DUR[1] }, { t: 'Pintar', dur: DUR[2] }], accion: { texto: 'Preparar pintura', icono: IC.play } });
  const segP = segmentado(PIGMENTOS.map((p) => [p.id, `${muestra(p)}<span>${p.corto} <small>${txFormula(p.f)}</small></span>`]), pig, (v) => { elegir(v); capas.avanzar(1); }, 'pig-seg');
  const kA = perilla({ etiqueta: 'Años', nombre: 'Años que pasan', min: 0, max: 100, paso: 50, valor: 0, texto: (v) => (v ? `${v} años` : 'Hoy'), menos: 'Menos años', mas: 'Más años', alCambiar(v) { anios = v; if (v && !hechos[pig] && !E.macro.para) rep.fijar(FIN); capas.avanzar(v && hechos[pig] ? 2 : 1); cambiar(); } });
  const iL = interruptor('Luz', luz, (v) => { luz = v; cambiar(); }), iH = interruptor('Humedad', humedad, (v) => { humedad = v; cambiar(); }), iP = interruptor('Protección', proteccion, (v) => { proteccion = v; parado = false; cambiar(); }, 'Campana que retiene el polvo');
  const K = cantidades([kA], 'Pintura', ['Pigmento', segP]); K.el.append(h('div', { class: 'kp-sel pig-op', role: 'group', 'aria-label': 'Condiciones' }, iL, iH, iP)); K.casa.classList.add('kp-ancha');
  const tab = tablero(medidores), casaM = h('div', { class: 'consigna km-casa' }, tab), ecH = h('p', { class: 'ptxt km-ec' }, ECUACION);
  const aviso = h('div', { class: 'consigna pig-aviso', role: 'note', 'data-tipo': 'alerta' /* «Interrogar» no lo tapa */ }, h('b', {}, `⚠ ${AVISO.titulo} `), h('span', { class: 'cel-no' }, `${AVISO.largo} `), h('b', {}, AVISO.corto));
  const dos = h('div', { class: 'pig-dos', role: 'status', hidden: true }, h('b', {}, 'El sol se aclaró. Hay dos explicaciones publicadas:'), h('ol', {}, ...EXPLICACIONES.map((x) => h('li', {}, x))), h('b', {}, PREGUNTA)); app.centro.append(casaM, aviso, dos);
  const esc = { errores: ERRORES, montar, foto: () => ({ pig, anios, palidez: +cambio('cds', anios, luz, humedad).toFixed(2), polvo: E.medidas.polvo, parado, pintado: Object.keys(hechos) }) }, nota = notaDeError(esc), casaN = h('div', {}, nota.el);
  app.panel.append(
    texto('Estos polvos pintan porque <b>no se disuelven</b>. Muela uno, mézclelo con aceite y pinte su parte del cuadro. Después deje pasar los años.'),
    h('div', { 'data-dock': '' }, rep), h('div', { 'data-dock': '', 'data-guarda': '' }, botonCapas(capas, 'el taller')), casaN, ecH,
    seccion('Los cinco polvos', h('ul', { class: 'pig-lista' }, ...PIGMENTOS.map((p) => h('li', { html: `${muestra(p)}<span><b>${p.nombre}</b> · ${txFormula(p.f)}<br>${textoEO(p.f)}. ${p.uso}</span>` })))),
    seccion('¿Pigmento o tinte?', texto('Un <b>pigmento mineral</b> es un sólido que no se disuelve: queda como granos sobre la superficie, pegado con aceite. Un <b>tinte orgánico</b> sí se disuelve y entra en la fibra, como el jugo de betarraga en un paño.')),
    texto(`<b>${AVISO.titulo}</b> ${AVISO.largo} Aquí se puede mirar sin riesgo porque es una simulación. Los años son un modelo: sirven para comparar, no para fechar un cuadro.`, 'suave nom-seguridad'));

  /* ---------- lo que se hace ---------- */
  function elegir(id) { pig = id; parado = false; segP.poner(id); rep.fijar(hechos[id] ? FIN : 0); app.ficha.ocultar(); cambiar(); }
  /** deja el taller como lo pide un reto, un error o un momento. t: hasta qué segundo de la preparación */
  function montar(r) { ({ anios, luz, humedad, proteccion } = { anios: 0, luz: true, humedad: true, proteccion: true, ...r }); pig = r.pig; parado = false; if (r.todos) PIGMENTOS.forEach((p) => { hechos[p.id] = 1; }); segP.poner(pig); kA.poner(anios); iL.poner(luz); iH.poner(humedad); iP.poner(proteccion); rep.fijar(r.t ?? FIN); capas.avanzar(2); cambiar(); }
  function cambiar() {
    t = rep.estado().t; const moliendo = t > 0.15 && t < DUR[0], x = pintura({ pig, anios, luz, humedad, proteccion, moliendo });
    if (x.macro.para && t >= ALTO && t < DUR[0]) { parado = true; rep.fijar(ALTO); t = ALTO; }
    if (t >= FIN - 0.01) hechos[pig] = 1;
    E = x; const sol = hechos.cds ? cambio('cds', anios, luz, humedad) : 0;
    mP.poner(E.medidas.polvo); mQ.poner(Math.round(100 - 100 * sol)); mQ.decir(!hechos.cds ? 'Sin pintar' : sol ? '▲ Se aclaró' : '✔ Sin cambios'); mA.poner(anios); mA.decir(anios ? 'Modelo' : 'Recién pintado'); if (!moliendo) mP.decir('✔ Limpio');
    dos.hidden = !sol; if (!E.f || !hechos.cds) kR = 0; if (cerca !== (!!sol && app.compacto())) { cerca = !cerca; gt.visible = !cerca; app.cambiarEncuadre(caja()); } // en el celular, el cuadro y la lupa se acercan para leer las dos explicaciones
    nota.poner(parado ? 'polvo-cadmio' : E.f && hechos.cds ? 'palidece' : null); tl.escribir(tC, `${E.pig.nombre[0].toUpperCase()}${E.pig.nombre.slice(1)}`); tl.escribir(tL, hechos[pig] || t > 4.4 ? E.f && hechos.cds ? `${E.pig.zona}: se aclaró` : `${E.pig.zona}: ${E.pig.color}` : 'El cuadro, sin pintar');
    const i = PIGMENTOS.indexOf(E.pig); aro.position.x = XS[i]; tC.position.x = XS[i] < -2.5 ? -2.3 : XS[i]; campana.visible = proteccion; lampara.visible = luz; gotitas.malla.visible = humedad; gotitas.poner((k) => (humedad ? [(k % 2 ? 1 : -1) * (2.75 + 0.14 * ((k * 5) % 3)), -1.5 + 0.55 * Math.floor(k / 2), 0.3, 0.07 + 0.02 * (k % 3)] : null));
    const f = hechos.cds ? E.f : 0; if (f) L.receta(E.particulas); else { const r = E.pig.r, R = redDe(r, LIVIANO ? 30 : 45), m = (q) => Math.max(...R.map((o) => Math.hypot(o.x, o.y) + o.geo.R * q)); red = R; fL = 1.46 / m(1); }
    tl.escribir(tR, f ? ECUACION : `La red de ${txFormula(E.pig.f)}`);
    polvo.mat.uniforms.uTono.value.set(E.pig.tono).lerp(GRIS, 0.35);
    const dice = parado ? `<b>Alto:</b> ${ERRORES['polvo-cadmio'].explica} ${ERRORES['polvo-cadmio'].corrige}` : f ? 'Apague la luz o la humedad y compare el sol del cuadro.' : sol ? `El ${E.pig.nombre} no cambia en este modelo. El sol, sí.` : anios && pig !== 'cds' ? `Pasaron ${anios} años y el ${E.pig.nombre} sigue igual.` : hechos[pig] ? app.compacto() ? 'Toque <b>Pintura</b> y deje pasar los años.' : 'Deje pasar los años o elija otro polvo.' : app.compacto() ? '' : 'Elija un polvo y <b>prepare la pintura</b>.';
    fin.decir(dice); if (!dice) app.anuncio.quitarGuia(); // en el celular la primera repite el botón azul y le quitaba 60 px a la escena
    ver();
  }
  let retos = null;
  const pd = panelDerecho(app, 'Retos', { abierto: false, clase: 'pd-retos', icono: RETO, alCambiar(si) { if (si && app.compacto()) app.anuncio.quitarAviso(); if (si && !retos) abrirRetos(); } });
  function abrirRetos() {
    retos = tableroRetos(app, { retos: PIGMENTO, estado: () => ({ pig, pintado: !!hechos[pig] }), verEnEscena(r, v) { if (app.compacto()) app.abrirHoja(false); montar(v.ver); } });
    pd.cuerpo.replaceChildren(retos.el);
  }
  app.atomos.poner({ titulo: 'Pintura', nombre: 'Pintura', icono: MEDIR, sinBarra: true, piezas: [[K.el, K.casa], [tab, casaM], [nota.el, casaN]], info: { titulo: 'Ver el cuadro y la lupa de cerca', alTocar: () => { app.cerrarHojas(); soloLupa = !soloLupa; capas.avanzar(1); app.encuadrarLibre(caja(), v3(0, 0.1, 1), 1.04, { suave: true }); } } });
  colocar(); elegir(pig); capas.avisar(); ver();
  const corre = () => !!E.f && !!hechos.cds && capas.ver().lupa && kR < 1;
  app.ganchos.pigmentos = montar;
  Object.assign(app.ganchos, { corriendo: corre, asienta: corre, completar() { kR = 1; app.despertar(); } });
  app.extra.vida = { parte: 'pigmentos', estado: () => E, pig: () => pig, anios: () => anios, t: () => t, capas, foto: esc.foto, errar: (id) => consecuencia(esc, id), quieta: () => !rep.estado().andando && (!E.f || !hechos.cds || kR >= 1), retos: () => retos, lupa: L, red: () => red.length, emisores: () => [polvo, gotas], hechos, montar, medidores, donde: (i) => new THREE.Vector3(XS[i], 0.5, 0.2).add(gt.position) };

  const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), _t = new THREE.Vector3(), cual = (ray) => { if (!ray.ray.intersectPlane(plano, _t)) return -1; _t.sub(gt.position); return _t.y > -0.1 && _t.y < 1.3 ? XS.findIndex((x) => Math.abs(x - _t.x) < 0.43) : -1; };
  let uso = 0, previo = -1;
  return {
    caja, dir: v3(0, 0.1, 1), alPasar: (ray) => (cual(ray) >= 0 ? 'pointer' : false), alTocar(ray) { const i = cual(ray); if (i < 0) return false; elegir(PIGMENTOS[i].id); capas.avanzar(1); return true; },
    actualizar(dt) {
      colocar(); const e = rep.actualizar(dt), calma = menosMovimiento();
      if (Math.abs(e.t - previo) > 1e-4) { if (e.andando) capas.avanzar(1); const fase = (x) => (x < 0.15 ? 0 : x < DUR[0] ? 1 : x < 4.4 ? 2 : x < FIN - 0.01 ? 3 : 4), otra = fase(e.t) !== fase(t) || (E.macro.para && e.t >= ALTO && e.t < DUR[0]); t = e.t; if (otra) cambiar(); previo = t; movio = true; if (t >= FIN - 0.01) capas.avanzar(2); }
      const kM = Math.min(1, t / DUR[0]), kA2 = enTramo(t, DUR[0], 4.4), kP = Math.min(1, Math.max(0, (t - 4.4) / DUR[2])), anda = e.andando && !calma;
      if (anda) uso += dt;
      polvo.vivir(anda && kM < 1 ? dt : 0, parado ? 1 : kM > 0.05 && kM < 1 ? (proteccion ? 0.5 : 1) : 0); gotas.vivir(anda ? dt : 0, t > DUR[0] && t < 4.2 ? 1 : 0);
      if (movio) {
        const g = kM < 1 && t > 0 ? uso * 7 : 0, lleno = enTramo(kM, 0, 0.2) * (1 - 0.7 * kP); masa.visible = lleno > 0.02; masa.scale.set(0.5 * lleno, 0.24 * lleno * (1 - 0.5 * kA2), 0.5 * lleno); mM.color.copy(enLuz(E.pig.tono)).multiplyScalar(1 - 0.18 * kA2); mM.roughness = 0.95 - 0.7 * kA2;
        mano.rotation.set(0.28 * Math.sin(g), 0, -0.3 + 0.22 * Math.cos(g)); mano.visible = true;
        const q = hechos[pig] ? 1 : kP, [, y0, y1] = ZONA[pig]; C.pintar({ ...hechos, [pig]: q }, hechos.cds ? cambio('cds', anios, luz, humedad) : 0);
        pincel.visible = kP > 0 && kP < 0.99; if (pincel.visible) { const cx = { cds: 402, fe2o3: 256, caco3: 162, cu2o: 162, mno2: 370 }[pig], an = { fe2o3: 220, cds: 45, caco3: 60, cu2o: 60, mno2: 20 }[pig]; pincel.position.set(((cx + an * Math.sin(kP * 30)) / 512 - 0.5) * W, (0.5 - (y0 + (y1 - y0) * kP) / 384) * A, 0.1); }
      }
      const C2 = app.camera; if (capas.ver().lupa) { L.mirar(C2); { const [x, y] = centro, q = 0.8 / C2.position.z; gr.position.set(x + (C2.position.x - x) * q, y + (C2.position.y - y) * q, 0.8); } // delante del vidrio, pero en la línea de la mirada: así no se corre del aro
        const f = hechos.cds ? E.f : 0; if (f) { if (kR < 1) { kR = calma ? 1 : Math.min(1, kR + dt / 2.6); app.despertar(); } L.poner(kR); } else if (movio) L.vaciar(); atomos.poner(f ? [] : red.map((i) => ({ geo: i.geo, x: i.x * fL, y: i.y * fL, z: i.z * fL, e: fL, letra: i.eje })), C2, gr); }
      movio = false;
    },
    salir() { casaM.remove(); aviso.remove(); dos.remove(); if (retos) retos.quitar(); quitarPanelDer(app); K.quitar(); app.atomos.quitar(); tablon.quitar(); fin.quitar(); tl.salir(); },
  };
}
