// A2 · Hierro en la costa y en la altura (1.7.0, OA 17). Una placa de acero sobre la balanza, al aire de un lugar de Chile, durante un año: se oxida más
// donde hay humedad y sal, y la balanza sube. Todo sale de corrosion_calc.js. Usa el kit de 1.° medio (kit_*.js).
import * as THREE from 'three';
import { h, segmentado, reproductor, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { temaActual } from '../../graficos.js';
import { LIVIANO } from '../../dispositivo.js';
import { torno, juntar, juntarTonos, cajita, manga, copias } from '../../piezas.js';
import { azar, enTramo } from './reac_comun.js';
import { cifra } from './estequio_calc.js';
import { LUGARES, estado, lugarDe, lugaresDe, picaduras } from './corrosion_calc.js';
import { diorama } from './kit_diorama.js';
import { sonda, balanza, perilla, cantidades } from './kit_medidor.js';
import { emisor } from './kit_emisor.js';
import { enSuLugar } from './kit_lupa.js';
import { montaje, prediccion, enLista } from './kit_montaje.js';
import { HIERRO } from './retos_m1.js';

const PASOS = [{ t: 'Mes 3', dur: 1.5 }, { t: 'Mes 6', dur: 1.5 }, { t: 'Mes 12', dur: 3 }], CALOR = [{ t: 'Calentar', dur: 2.5 }, { t: 'Enfriar', dur: 1.5 }]; // medio segundo por mes
const MUESTRA = { placa: 'Placa sin pintar', limpia: 'Limpia y pintada', sucia: 'Pintada sobre el óxido', azufre: 'Hierro con azufre' };
const X = -0.95, CX = 2.85;

// Regla 4: los dos errores se ven en la placa y en la balanza
export const ERRORES = {
  'pintar-sucio': { nombre: 'Pintar sobre el óxido no protege', efecto: (e) => e.montar({ h: 8, s: 8, muestra: 'sucia' }), seVe: 'Se salta.', explica: 'El óxido es poroso: deja pasar agua y aire, crece por debajo y la empuja.', corrige: 'Pruebe con la placa limpia y pintada.' },
  'pesa-menos': { nombre: 'Oxidada pesa más', efecto: (e) => e.montar({ h: 8, s: 8, muestra: 'placa' }), seVe: 'Sube.', explica: 'El hierro se une con oxígeno del aire, y ese oxígeno ahora pesa en la placa.', corrige: 'Si el óxido se cae o se limpia, ahí sí pesa menos.' },
};

/* ---------- el lugar, pintado detrás ---------- */
const W = 1024, llena = (c, tono, ...p) => { c.fillStyle = tono; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); }, barras = (c, tono, ...l) => { c.fillStyle = tono; l.forEach((r) => c.fillRect(...r)); };
const cerros = (c, base, alto, tono, k) => llena(c, tono, 0, 384, ...Array.from({ length: 65 }, (_, i) => [16 * i, base - alto * (0.5 + 0.3 * Math.sin((16 * i) / 97 + k) + 0.2 * Math.sin((16 * i) / 41 + 2 * k))]).flat(), W, 384);
const mar = (c, y, tono) => { barras(c, tono, [0, y, W, 384 - y]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = W * azar(i, 1), z = y + 14 + 120 * azar(i, 2); c.beginPath(); c.moveTo(x, z); c.quadraticCurveTo(x + 24, z - 7, x + 48, z); c.stroke(); } };
const PINTA = {
  putre: [['#8FBCE8', '#DCEBF7'], (c) => { llena(c, '#8D7F86', 430, 300, 600, 62, 660, 62, 860, 300); llena(c, '#FFFFFF', 600, 62, 660, 62, 722, 136, 684, 120, 640, 148, 596, 118, 548, 136); cerros(c, 300, 70, '#B08F6A', 1); cerros(c, 350, 50, '#C9A86C', 4); }],
  huasco: [['#A9CDE6', '#EAF3F8'], (c) => { cerros(c, 226, 60, '#B79A78', 2); mar(c, 216, '#3E86B8'); llena(c, '#F7F4EC', 742, 300, 754, 128, 786, 128, 798, 300); barras(c, '#C8452F', [748, 176, 44, 26], [745, 236, 50, 26], [750, 104, 40, 26]); cerros(c, 360, 50, '#D9C295', 5); }],
  pascua: [['#8CC6EA', '#E6F4FA'], (c) => { mar(c, 206, '#2F84B5'); c.fillStyle = '#6E9F4F'; c.beginPath(); c.moveTo(420, 384); c.lineTo(520, 260); c.quadraticCurveTo(720, 60, W, 210); c.lineTo(W, 384); c.fill(); cerros(c, 360, 60, '#82AE5B', 3); }],
  taller: [['#D5DAE2', '#C3CAD5'], (c) => { barras(c, '#9AA5B5', [90, 120, 300, 12], [90, 220, 300, 12]); ['#C8452F', '#3E86B8', '#E0A93B'].forEach((t, i) => barras(c, t, [120 + 90 * i, 74 + 100 * (i % 2), 48, 46])); barras(c, '#F3F8FC', [690, 70, 210, 150]); barras(c, '#8D99AB', [791, 70, 8, 150], [690, 141, 210, 8]); }],
  otro: [['#C5D3E2', '#EDF2F7'], (c) => cerros(c, 330, 60, '#B4BFCC', 2)],
};
function telon(tl, g) {
  const lienzo = document.createElement('canvas'); lienzo.width = W; lienzo.height = 384;
  const c = lienzo.getContext('2d'), tex = tl.guardar(new THREE.CanvasTexture(lienzo)); tex.colorSpace = THREE.SRGBColorSpace;
  tl.malla(tl.guardar(new THREE.PlaneGeometry(8.4, 3.15)), tl.basico({ map: tex, toneMapped: false }), 0, 1.6, -1.13, g).userData.decorado = true;
  tl.malla(tl.guardar(juntar([[cajita(8.6, 0.12, 0.12, 0.03), [0, 3.2, -1.15]], ...[-4.25, 4.25].map((x) => [cajita(0.12, 3.2, 0.12, 0.03), [x, 1.6, -1.15]])])), tl.mat({ color: '#5B667A', roughness: 0.6 }), 0, 0, 0, g);
  let antes = null;
  return (cual) => { if (cual === antes) return; antes = cual; const [[a, b], f] = PINTA[cual], d = c.createLinearGradient(0, 0, 0, 300); d.addColorStop(0, a); d.addColorStop(1, b); c.fillStyle = d; c.fillRect(0, 0, W, 384); f(c); tex.needsUpdate = true; };
}

/* ---------- la placa: 40 × 40 celdas que se cubren de óxido, con relieve ---------- */
const ACERO = new THREE.Color('#808D9E'), OXIDO = ['#9C4716', '#6A2C10', '#B8672C'].map((t) => new THREE.Color(t)), PINTURA = new THREE.Color('#2F6FC0'), CLARA = new THREE.Color('#9DC0EA'), NEGRO = new THREE.Color('#2A0F04'), _c = new THREE.Color();
function placa(tl, padre) {
  const g = new THREE.Group(); g.position.set(0, 1.83, 0); g.rotation.x = -0.2; padre.add(g);
  const marco = tl.mat({ color: '#808D9E', metalness: 0.55, roughness: 0.38 }); tl.malla(tl.guardar(cajita(2.5, 2.5, 0.12, 0.02)), marco, 0, 0, -0.07, g);
  tl.malla(tl.guardar(juntar([-0.8, 0.8].map((x) => [cajita(0.16, 0.3, 0.72, 0.04), [x, -1.2, -0.04]]))), tl.mat({ color: '#3A4558', roughness: 0.6 }), 0, 0, 0, g);
  const geo = tl.guardar(new THREE.PlaneGeometry(2.5, 2.5, 40, 40)), P = geo.attributes.position, orden = picaduras(), trama = temaActual() === 'contraste';
  const C = new THREE.BufferAttribute(new Float32Array(P.count * 3), 3); geo.setAttribute('color', C);
  const mat = tl.mat({ vertexColors: true, metalness: 0.3, roughness: 0.55 }); tl.malla(geo, mat, 0, 0, 0, g);
  return { g, pintar({ muestra, macro, um0 }) {
    const pintada = muestra === 'limpia' || muestra === 'sucia', base = 1 - Math.exp(-um0 / 28);
    marco.color.copy(pintada ? PINTURA : ACERO); mat.metalness = pintada ? 0.05 : 0.3;
    for (let i = 0; i < P.count; i++) {
      const r = orden[i], n = azar((i % 41) * 9.7 + Math.floor(i / 41) * 24.3), q = Math.min(1, Math.max(0, ((muestra === 'sucia' ? base : macro.cubre) - r) * 9)); let z = q * (0.03 + 0.07 * n);
      const rojo = () => { _c.copy(OXIDO[i % 7 === 0 ? 2 : n > 0.55 ? 1 : 0]); if (trama && (i % 41 + Math.floor(i / 41)) % 4 < 2) _c.copy(NEGRO); return _c; }; // Alto contraste: el óxido lleva trama, no solo color
      if (muestra === 'limpia') { _c.copy(PINTURA); z = 0.015; } else if (muestra === 'sucia') {
        const s = Math.min(1, Math.max(0, (macro.levanta * 0.72 - r) * 7)); // la pintura se hincha y después se salta
        if (s > 0.5) { rojo(); z += 0.03; } else { _c.copy(PINTURA).lerp(CLARA, 1.6 * s); z = 0.02 + 0.5 * z + 0.34 * s; }
      } else { const m = _c.copy(ACERO).clone(); rojo(); _c.copy(m.lerp(_c, q)); }
      P.setZ(i, z); C.setXYZ(i, _c.r, _c.g, _c.b);
    }
    P.needsUpdate = C.needsUpdate = true; geo.computeVertexNormals();
  } };
}

export function costa(app, fin) {
  return (tl, zona) => {
    let st = { h: LUGARES.putre.h, s: LUGARES.putre.s, muestra: 'placa' }, e = estado(st), listo = false, clave = '';
    const M = montaje(app, tl, {
      aviso: ['cotidianas/oxidacion#costa', 'cotidianas/oxidacion'], que: 'la placa', caja: [-4.4, -1.1, 4.4, 3.35], desde: [X, 1.9, 0.5], titulo: 'En la superficie del metal', errores: ERRORES, montar,
      foto: () => ({ ...st, mes: +e.mes.toFixed(2), um: +e.um.toFixed(1), masa: +e.medidas.masa.toFixed(2), levanta: +e.macro.levanta.toFixed(2), origen: e.origen }), retos: HIERRO, estadoReto: () => ({ ...e, fin: rep.estado().fin }),
      dice: { Fe: 'Un átomo de <b>hierro</b> de la placa.', o2: '<b>Oxígeno</b> del aire: al oxidarse el hierro, pasa a la placa.', h2o: '<b>Agua</b> de la humedad del aire.', feooh: '<b>Herrumbre</b>: hierro unido con oxígeno y agua del aire.', S: 'Un átomo de <b>azufre</b>.', fes: '<b>Sulfuro de hierro</b>, formado sin oxígeno.' },
    }), { g } = M;

    /* ---------- la maqueta ---------- */
    diorama(tl, { ancho: 8.8, fondo: 2.6, capas: [[0.16, '#DDE2E8'], [0.3, '#8C97A8']], apoyos: [[X, 0.1, 1.9, 1.1], [CX, 0.3, 0.8, 0.5]], padre: g });
    const fondo = telon(tl, g);
    const mB = balanza(tl, { nombre: 'Balanza', unidad: 'g', min: 310, max: 325, x: X, y: 0, z: 0.1, ancho: 3, alto: 0.56, hondo: 1.9, cuadrado: [2.7, 0.08, 1.3], padre: g }), B = mB.pieza;
    const P = placa(tl, B.g), visor = tl.cartel(' ', 0.34, 0, 0.32, 1.02, { color: '#F1FFF7', contorno: '#1B2433', fijo: true }, B.g);
    // hierro con azufre: limaduras grises y polvo amarillo que terminan en una sola masa negra
    const capsula = new THREE.Group(); capsula.position.set(0, B.arriba, 0.05); B.g.add(capsula);
    tl.malla(tl.guardar(torno([[0, 0.05], [0.5, 0.05], [0.95, 0.3], [1.1, 0.5], [1.17, 0.5], [1, 0.24], [0.55, -0.01], [0, -0.01]], LIVIANO ? 20 : 32)), tl.mat({ color: '#F4F1EA', roughness: 0.35 }), 0, 0, 0, capsula);
    const granos = ['#8D97A6', '#E9C62E'].map((t, k) => { const m = tl.mat({ color: t, roughness: 0.8, flatShading: true }); copias(tl.guardar, new THREE.IcosahedronGeometry(1, 0), m, 70, capsula).poner((i) => { const a = 2.4 * (2 * i + k), r = 0.78 * Math.sqrt(azar(i, 3 + k)); return [Math.cos(a) * r, 0.15 + 0.34 * (1 - r) * azar(i, 5 + k) + 0.3 * r * r, Math.sin(a) * r, 0.1]; }); return { m, de: new THREE.Color(t) }; }), FES = new THREE.Color('#26232A');
    const S = sonda(tl, { que: 'humedad', nombre: 'Metal perdido', unidad: 'µm', max: 80, limite: { sobre: 25, peligro: 50 }, palabras: { bien: 'Poco', cuidado: 'Bastante', peligro: 'Mucho' }, x: CX, z: 0.35, escala: 0.95, padre: g });
    tl.malla(tl.guardar(juntar([[manga([[CX - 0.5, 0.2, 0.6], [1.65, 0.1, 0.95], [0.95, 0.7, 0.75], [X + 1.22, 1.35, 0.3]], 0.035, 5, 18)], [cajita(0.3, 0.2, 0.34, 0.05), [X + 1.2, 1.4, 0.2], [-0.2, 0, 0]]])), tl.mat({ color: '#2B3446', roughness: 0.5 }), 0, 0, 0, g);
    const aire = ['#DDF0FF', '#FFFFFF'].map((tono, i) => emisor(tl, { forma: 'polvo', max: LIVIANO ? 26 : 50, x: X, y: 0.75, z: 0.95, ancho: 3, hondo: 0.35, alto: 2.3, r: i ? 0.06 : 0.17, tono, semilla: 3 + i, borde: !!i, padre: g })); // bruma y sal
    const tLugar = tl.cartel(' ', 0.44, 0, -0.72, 1.3, {}, g), tS = tl.cartel('Metal perdido', 0.42, CX, 2.35, 0.6, {}, g); M.letras(visor, tLugar, tS);

    /* ---------- controles ---------- */
    const rep = reproductor({ pasos: PASOS, accion: { texto: 'Pasa un año', icono: IC.play } });
    const de10 = (k, q, etiqueta, nombre) => perilla({ etiqueta, nombre, min: 0, max: 10, paso: 1, valor: st[k], texto: (v) => `${v} de 10`, menos: `Menos ${q}`, mas: `Más ${q}`, alCambiar: (v) => poner({ [k]: v }) }), kH = de10('h', 'humedad', 'Humedad', 'Humedad del aire'), kS = de10('s', 'sal', 'Sal', 'Sal en el aire');
    const segL = segmentado(Object.keys(LUGARES).map((k) => [k, LUGARES[k].n]), 'putre', (k) => poner({ h: LUGARES[k].h, s: LUGARES[k].s, muestra: st.muestra === 'azufre' ? 'placa' : st.muestra }));
    const sel = h('select', { class: 'sel', 'aria-label': 'Muestra', onchange: (ev) => poner({ muestra: ev.target.value }) }, ...Object.entries(MUESTRA).map(([k, t]) => h('option', { value: k }, t)));
    const C = cantidades([kS], 'El aire y la muestra', ['Lugar', segL]); C.el.classList.add('rx-par'); C.el.append(h('div', { class: 'kp-sel' }, sel)); kH.el.style.minWidth = 'max-content';
    const pre = prediccion(app, 'Predigo que pesará', 'Predigo que la placa pesará', [['sube', 'Más'], ['igual', 'Igual'], ['baja', 'Menos']]);
    zona.append(
      texto('La misma placa de acero, un año al aire libre. ¿Dónde se oxida más? ¿Y cuánto pesará al final?'),
      pre.el, h('div', { 'data-dock': '' }, rep), M.boton, M.notaCasa, M.ecH,
      texto('El hierro se oxida cuando tiene <b>agua y oxígeno</b> a la vez. La <b>sal</b> lo apura: la humedad con sal conduce mejor las cargas.'),
      texto('La herrumbre es una mezcla de óxidos con agua, como FeO(OH) o Fe₂O₃·nH₂O. Para las cuentas se usa Fe₂O₃: 1 g de hierro da 1,43 g de óxido.'),
      texto('También hay oxidación <b>sin oxígeno</b>: elija «Hierro con azufre» (Ministerio de Educación, 2016, p. 348).'),
      h('p', { class: 'ptxt', 'data-tipo': 'alerta' }, 'Esa mezcla se pone al rojo y suelta gases que irritan: solo el docente, bajo campana.'));

    /* ---------- lo que se hace ---------- */
    const nombre = () => (st.muestra === 'azufre' ? 'Hierro con azufre' : e.lugar ? LUGARES[e.lugar].n : 'Otro aire');
    function poner(c, toca = true) {
      const antes = st.muestra; st = { ...st, ...c }; pre.borrar(); listo = false; clave = '';
      if (antes !== st.muestra && (antes === 'azufre' || st.muestra === 'azufre')) { const z = st.muestra === 'azufre'; rep.configurar(z ? CALOR : PASOS, { texto: z ? 'Calentar' : 'Pasa un año', icono: IC.play }); }
      kH.poner(st.h); kS.poner(st.s); segL.poner(st.muestra === 'azufre' ? null : lugarDe(st.h, st.s)); sel.value = st.muestra; [kH, kS].forEach((k) => { k.el.querySelectorAll('button, input').forEach((x) => { x.disabled = st.muestra === 'azufre'; }); if (st.muestra !== 'azufre') k.poner(k.valor()); });
      if (toca) M.capas.avanzar(1); app.ficha.ocultar(); ver(); if (!rep.estado().fin) decirInicio(); app.despertar();
    }
    const decirInicio = () => M.inicio(fin, st.muestra === 'azufre' ? '<b>Hierro con azufre, sin oxígeno.</b> Prediga cuánto pesará y apriete <b>Calentar</b>.' : `<b>${nombre()}.</b> Prediga cuánto pesará la placa y apriete <b>Pasa un año</b>.`);
    /** deja la placa como la pide un reto o un error, ya con su año */
    function montar({ h: a = st.h, s: b = st.s, muestra = 'placa' }) { poner({ h: a, s: b, muestra }); M.capas.avanzar(2); rep.fijar(1e6); }
    const DICE = { sube: 'más', igual: 'igual', baja: 'menos' }, masC = (v) => `${v > 0.04 ? '+' : ''}${cifra(v, 1)} g`;
    // todo lo que se ve sale del mismo estado; solo se dibuja si algo cambió
    function ver() {
      const s = rep.estado(), mes = s.fin ? 12 : (12 * s.t) / s.total, k = `${st.h}|${st.s}|${st.muestra}|${mes.toFixed(3)}`; if (k === clave) return; clave = k;
      e = estado({ ...st, mes }); const z = st.muestra === 'azufre', { masa, cambio, hierro } = e.medidas;
      P.g.visible = !z; capsula.visible = z; if (z) granos.forEach((q) => q.m.color.copy(q.de).lerp(FES, enTramo(mes, 2, 8))); else P.pintar(e);
      fondo(z ? 'taller' : e.lugar || 'otro'); tl.escribir(visor, `${cifra(masa, 1)} g`); mB.poner(masa); S.poner(Math.round(e.um));
      M.titulo(z ? 'Dentro de la mezcla' : 'En la superficie del metal'); tl.escribir(tLugar, z ? 'Hierro con azufre, sin oxígeno' : `${nombre()} · mes ${Math.floor(mes + 0.01)} · ${e.origen === 'medido' ? 'dato medido' : 'modelo'}`);
      M.L.receta({ antes: e.particulas.antes, despues: e.particulas.despues, plan: enSuLugar(lugaresDe(e), 3, z ? 0.6 : 0.38) }); M.ecuacion(e.simbolos.ecuacion, `${e.simbolos.ecuacion}${hierro > 0.05 && e.simbolos.calculo ? ` · Para las cuentas, ${e.simbolos.calculo}: ${cifra(hierro, 1)} g de hierro con ${cifra(hierro * 0.43, 1)} g de oxígeno.` : ''}`);
      const kl = Math.min(1, mes / 11.5); M.L.poner(kl); M.contar(kl > 0.86 ? `Quedan ${enLista(e.particulas.despues)}` : `Hay ${enLista(e.particulas.antes)}`);
    }
    M.listo({ medidores: [S, mB], nota: 'Medido: Huasco, Isla de Pascua y Putre, sin pintar, al mes 12. Lo demás es un modelo.', numero: 'La placa', piezas: [[C.el, C.casa]], alojar: () => kH.alojar(app, C.el, kS.el) });
    ver(); decirInicio();

    app.extra.vida = { parte: 'costa', t: () => rep.estado().t, estado: () => e, oxido: () => [+e.macro.cubre.toFixed(3)], prediccion: () => pre.fija, emisores: () => aire, poner, ...M.vida };
    return {
      caja: M.caja, dir: M.dir, alPasar: M.pasar, alTocar: M.tocar,
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); M.colocar();
        const s = rep.actualizar(dt); if (s.andando) M.capas.avanzar(1);
        pre.seguir(s.nuevo); ver(); M.L.mirar(app.camera); const z = st.muestra === 'azufre', { masa, cambio } = e.medidas, sube = cambio > 0.04;
        aire.forEach((a, i) => a.vivir(s.andando ? dt : 0, z ? 0 : (i ? st.s : st.h) / 10));
        mB.decir(s.nuevo ? 'Al empezar' : sube ? `${masC(cambio)}: oxígeno` : 'No cambió'); S.decir(z ? 'No se mide' : e.um < 0.5 ? 'Nada todavía' : e.origen === 'medido' ? 'Medido' : 'Modelo');
        M.num.poner(s.nuevo ? `${cifra(masa, 1)} g` : sube ? masC(cambio) : 'Pesa igual', s.nuevo ? 'pesa al empezar' : z ? 'sin oxígeno' : `${Math.round(e.um)} µm de metal perdido`);
        M.nota.poner(e.error && !s.nuevo ? e.error : s.fin && pre.fija === 'baja' && sube ? 'pesa-menos' : null);
        if (s.fin && !listo) {
          listo = true; M.capas.avanzar(2);
          fin.decir(`<b>${z ? 'Se formó FeS: la balanza no cambió.' : st.muestra === 'limpia' ? 'Limpia y pintada: no se oxidó.' : e.um < 0.5 ? `${nombre()}: sin humedad, casi no se oxida.` : `${nombre()}: ${Math.round(e.um)} µm de metal perdido${e.origen === 'medido' ? '' : ' (modelo)'}.`}</b>${sube ? ` Pesa ${cifra(cambio, 1)} g más: es oxígeno del aire.` : ''}${pre.dice(sube ? 'sube' : 'igual', (k) => `que pesaría ${DICE[k]}`)}`); if (!z) fin.preguntar(st.muestra === 'placa' ? 'oxido' : 'proteger');
        }
        if (!s.fin && listo) { listo = false; fin.ocultar(); }
      },
      salir() { kH.quitar(app); C.quitar(); M.salir(); },
    };
  };
}
