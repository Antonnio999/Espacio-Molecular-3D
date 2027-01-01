// A4 · Agua oxigenada y una papa (1.7.0, OA 17). Una probeta con agua oxigenada y detergente: se echa papa u otra cosa, la espuma sube y se mide cada 10
// segundos. La prueba anterior queda al lado para comparar. Todo sale de espuma_calc.js. Usa el kit de 1.° medio (kit_*.js).
import * as THREE from 'three';
import { h, segmentado, reproductor, ponerTexto, alAncho, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { LIVIANO } from '../../dispositivo.js';
import { temaActual } from '../../graficos.js';
import { torno, juntar, cajita, manga, copias } from '../../piezas.js';
import { sonido } from '../../sonido.js';
import { tablaDeGrafico } from '../../cuaderno_calc.js';
import { retratoSvg } from './grafico_vivo.js';
import { vidrio } from './util.js';
import { azar } from './reac_comun.js';
import { QUE, TROZOS, TEMP, DURA, PARTE, LUGARES, altura, medidas, estado, comparar, describir } from './espuma_calc.js';
import { diorama } from './kit_diorama.js';
import { escala, perilla, cantidades } from './kit_medidor.js';
import { emisor } from './kit_emisor.js';
import { enSuLugar } from './kit_lupa.js';
import { montaje, prediccion, enLista } from './kit_montaje.js';
import { ESPUMA } from './retos_m1.js';

const DENTRO = { cruda: 'con catalasa', cocida: 'con catalasa deformada', mn: 'con MnO₂', fe: 'con Fe₂O₃', nada: 'sin catalizador' }, con = (que, temp = 20) => ({ que, temp, trozos: 'trozos' });
// Regla 4: el error se ve al comparar las dos probetas
export const ERRORES = {
  'papa-cocida': { nombre: 'Cocida casi no sirve', efecto: (e) => e.montar({ antes: con('cruda'), ahora: con('cocida') }), seVe: 'Casi no sube.', explica: 'El calor desarmó la catalasa, la enzima de la papa que ayudaba a la reacción.', corrige: 'Compare con papa cruda del mismo tamaño.' },
  'cualquier-oxido': { nombre: 'No sirve cualquier óxido', efecto: (e) => e.montar({ antes: con('mn'), ahora: con('fe') }), seVe: 'Casi no sube.', explica: 'Cada catalizador sirve solo para ciertas reacciones.', corrige: 'Mire en el gráfico los primeros 10 segundos.' },
  'dos-cambios': { nombre: 'Cambiaron dos cosas', efecto: (e) => e.montar({ antes: con('cruda'), ahora: con('mn', 35) }), seVe: 'No se sabe.', explica: 'Si cambian dos cosas a la vez, no se puede saber cuál influyó.', corrige: 'Repita la prueba y cambie una sola.' },
};

/* ---------- el gráfico: una marca cada 10 segundos, y la prueba anterior en línea cortada ---------- */
const TITULO = 'Altura de la espuma', NS = 'http://www.w3.org/2000/svg';
function grafico(app) {
  const svg = document.createElementNS(NS, 'svg'), frase = h('p', { class: 'gv-frase', role: 'status' }), el = h('div', { class: 'kg', role: 'group', 'aria-label': TITULO }, h('p', { class: 'kg-t' }, TITULO), svg, frase);
  svg.setAttribute('class', 'gv-svg'); svg.setAttribute('role', 'img');
  let W = 0, H = 0, D = null, clave = '';
  const x = (t) => 34 + (t / DURA) * (W - 48), y = (v) => H - 38 - (v / 100) * (H - 64), T = (c, t, a, b, an = 'middle') => `<text class="${c}" x="${a.toFixed(1)}" y="${b.toFixed(1)}" text-anchor="${an}">${t}</text>`;
  const linea = (c, hasta, clase) => `<path class="gv-curva ${clase}" d="${Array.from({ length: 31 }, (_, i) => (i * hasta) / 30).map((t, i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(altura(c, t)).toFixed(1)}`).join('')}"/>`;
  function dibujar() {
    if (!W || !D) return; H = Math.round(Math.max(150, Math.min(200, W * 0.6))); const { antes, ahora, t } = D, P = medidas(ahora, t);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H); svg.setAttribute('aria-label', `Ahora, ${describir(ahora)}: ${P.map(([s, v]) => `${v} a los ${s} s`).join('; ')}`);
    svg.innerHTML = `<rect class="gv-fondo" rx="8" x="0.5" y="0.5" width="${W - 1}" height="${H - 1}"/>${[0, 50, 100].map((v) => `<line class="gv-raya" x1="34" x2="${W - 14}" y1="${y(v)}" y2="${y(v)}"/>${T('gv-num', v, 29, y(v) + 4, 'end')}`).join('')}${[0, 20, 40, 60].map((s) => T('gv-num', s, x(s), H - 23)).join('')}<path class="gv-marco" d="M34 26V${H - 38}H${W - 14}"/>${T('gv-eje', 'segundos', W / 2 + 10, H - 6)}${T('gv-eje', 'unidades de espuma', 7, 16, 'start')}`
      + `${antes ? linea(antes, DURA, 'gv-ref" stroke-dasharray="6 5') : ''}${t > 0 ? linea(ahora, t, 'kg-l') : ''}${P.slice(1).map(([s, v]) => `<circle class="gv-punto kg-p" cx="${x(s).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4.5"/>`).join('')}`;
    ponerTexto(frase, antes ? `Línea cortada: la prueba anterior (${describir(antes)}).` : 'Un punto cada 10 segundos.');
  }
  alAncho(el, (w) => { W = Math.round(w); dibujar(); });
  const fuente = { el, titulo: TITULO, tabla: () => (D && D.t >= 10 ? tablaDeGrafico({ titulo: TITULO, ejeX: 'Segundos', unidad: 'unidades', decimales: 0, series: [{ nombre: 'Espuma' }], hist: medidas(D.ahora, D.t).map(([t, v]) => ({ t, v: [v] })) }) : null), dibujo: () => (D && D.t > 0 && el.clientWidth ? retratoSvg(svg, TITULO, W, H) : null) };
  (app.fuentes || (app.fuentes = new Set())).add(fuente);
  return { el, poner(d) { const c = JSON.stringify(d); if (c === clave) return; clave = c; D = d; dibujar(); }, quitar() { app.fuentes.delete(fuente); el.remove(); } };
}

/* ---------- piezas ---------- */
const FONDO = 0.62, LIQ = 0.55, ALTO = 2.6, RADIO = 0.56, TONO = { cruda: '#E8CB6E', cocida: '#C8923A', mn: '#26232A', fe: '#A33B1E', nada: '#FFFFFF' };
// la espuma: burbujas dibujadas en un lienzo que envuelve la columna; arriba, unas pocas de verdad
function lienzoEspuma() {
  const l = document.createElement('canvas'); l.width = l.height = 256; const c = l.getContext('2d'), fuerte = temaActual() === 'contraste'; c.fillStyle = '#F6F2E6'; c.fillRect(0, 0, 256, 256); c.lineWidth = fuerte ? 4 : 2; c.strokeStyle = fuerte ? '#000000' : '#B9B09A';
  for (let i = 0; i < 150; i++) { const r = 6 + 16 * azar(i, 3) ** 2; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { c.beginPath(); c.arc(256 * azar(i, 1) + dx, 256 * azar(i, 2) + dy, r, 0, 6.3); c.fillStyle = '#FFFEFA'; c.fill(); c.stroke(); } }
  return l;
}
function probeta(tl, x, padre, comunes) {
  const g = new THREE.Group(); g.position.x = x; padre.add(g); const { geo, mat, lienzo } = comunes;
  tl.malla(geo.placa, mat.placa, 0, 0, 0, g); const visor = tl.cartel(' ', 0.41, 0, 0.27, 0.86, { color: '#F1FFF7', contorno: '#1B2433', fijo: true }, g);
  tl.malla(geo.liq, mat.liq, 0, FONDO, 0, g); const v = tl.malla(geo.tubo, mat.vidrio, 0, FONDO, 0, g); v.renderOrder = 6;
  const tex = tl.guardar(new THREE.CanvasTexture(lienzo)); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const col = tl.malla(geo.espuma, tl.mat({ map: tex, roughness: 0.9 }), 0, FONDO + LIQ, 0, g), N = LIVIANO ? 12 : 22, cima = copias(tl.guardar, geo.bola, mat.espuma, N, g), cosa = new THREE.Group(); g.add(cosa);
  const m = tl.mat({ color: '#FFFFFF', roughness: 0.8, flatShading: true }), trozos = copias(tl.guardar, geo.cubo, m, 64, cosa); let sube = -1, va = '';
  return { g, visor, cosa,
    espuma(a) { if (Math.abs(a - sube) < 1e-4) return; sube = a; const al = (ALTO * a) / 100; col.visible = al > 0.02; col.scale.y = Math.max(0.01, al); tex.repeat.set(2, al * 0.62); tex.offset.y = -al * 0.62; const k = Math.min(1, al / 0.3);
      cima.poner((i) => { const r = RADIO * 0.86 * Math.sqrt((i + 0.5) / N), b = i * 2.4; return k < 0.1 ? null : [Math.cos(b) * r, FONDO + LIQ + al + 0.1 * (1 - (r / RADIO) ** 2) * k, Math.sin(b) * r, (0.1 + 0.05 * azar(i, 4)) * k]; }); },
    // lo que se echa: un cubo, 8 o 64 de la misma papa, o un polvo
    poner(c) { const q = `${c.que}|${c.trozos}`; if (q === va) return; va = q; const p = QUE[c.que].papa, n = c.que === 'nada' ? 0 : p ? TROZOS[c.trozos].cubos : 64, r = p ? 0.25 / TROZOS[c.trozos].cara : 0.045; m.color.set(TONO[c.que]);
      trozos.poner((i) => { if (i >= n) return null; const por = n === 1 ? 1 : n === 8 ? 4 : 16, nivel = Math.floor(i / por), b = i * 2.4 + nivel, R = n === 1 ? 0 : 0.36 * Math.sqrt(((i % por) + 0.5) / por); return [Math.cos(b) * R, r + nivel * r * 2.05, Math.sin(b) * R, r]; }); } };
}
/** El catalizador al centro de la lupa: nunca cambia durante la reacción. El MnO₂ es negro: en los temas oscuros va más claro para que se vea */
function catalizador(tl, padre) {
  const g = new THREE.Group(); g.position.z = -0.35; padre.add(g); const bola = new THREE.SphereGeometry(1, LIVIANO ? 10 : 16, LIVIANO ? 7 : 11), morada = tl.mat({ color: '#8B6BD9', roughness: 0.6 }), caja = new THREE.BoxGeometry(0.3, 0.3, 0.3);
  const cristal = tl.guardar(juntar([-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => ((a + b) % 2 ? [] : [[caja, [a * 0.3, b * 0.3, 0.1 * a * b]]])))));
  const piezas = { cruda: [tl.guardar(juntar([[-0.3, 0.22, 0.42], [0.3, 0.24, 0.4], [-0.26, -0.26, 0.4], [0.3, -0.24, 0.43], [0, 0, 0.36]].map(([x, y, r]) => [bola, [x, y, 0], [0, 0, 0], r]))), morada], cocida: [tl.guardar(manga([[-0.8, 0.3, 0], [-0.4, -0.35, 0.1], [-0.1, 0.35, 0], [0.25, -0.3, 0.1], [0.5, 0.3, 0], [0.85, -0.2, 0]], 0.08, 6, 40)), morada], mn: [cristal, tl.mat({ color: /^(n|pi|co)/.test(temaActual()) ? '#A9A4B5' : TONO.mn, roughness: 0.5 })], fe: [cristal, tl.mat({ color: TONO.fe, roughness: 0.6 })] };
  const M = Object.entries(piezas).map(([k, [a, b]]) => [k, tl.malla(a, b, 0, 0, 0, g)]);
  return { poner(que) { for (const [k, o] of M) o.visible = k === que; } };
}

export function papa(app, fin) {
  return (tl, zona) => {
    let st = { ...PARTE }, antes = null, e = estado(st, 0), listo = false, clave = '';
    const M = montaje(app, tl, {
      aviso: ['cotidianas/rapidez#espuma', 'cotidianas/rapidez'], que: 'la probeta', caja: [-3.3, -1.1, 3.1, 4.45], desde: [0.7, 1, 0.6], titulo: 'Dentro del líquido', errores: ERRORES, montar,
      lugar: (q) => (q ? { g: [0, -3.95], lupa: [0, 4.1, 0.95] } : { g: [-3.9, -2.55, 1.3], lupa: [4.2, 0.15, 1] }),
      foto: () => ({ antes: antes && { ...antes }, ahora: { ...st }, t: +e.t.toFixed(1), altura: +e.altura.toFixed(1), van: +e.van.toFixed(2) }), retos: ESPUMA, estadoReto: () => ({ antes, ahora: { ...st }, fin: rep.estado().fin }),
      dice: { h2o2: '<b>Agua oxigenada</b> (peróxido de hidrógeno). Sola se descompone muy lento.', o2: '<b>Oxígeno</b>: el gas que llena la espuma.' },
    }), { g } = M, XA = -1.75, XB = 0.7, S = LIVIANO ? 24 : 36;

    /* ---------- la mesa, las dos probetas y la regla ---------- */
    diorama(tl, { ancho: 6.9, fondo: 2.5, capas: [[0.16, '#D9C3A0'], [0.3, '#8C97A8']], apoyos: [[XB, 0, 0.9, 0.7], [2.3, 0, 0.5, 0.4]], padre: g });
    const comunes = {
      lienzo: lienzoEspuma(), geo: { placa: tl.guardar(juntar([[cajita(1.7, 0.5, 1.5, 0.06), [0, 0.27, 0]], [cajita(1.36, 0.08, 1.3, 0.03), [0, 0.56, 0]]])), liq: tl.guardar(new THREE.CylinderGeometry(RADIO - 0.02, RADIO - 0.02, LIQ, S).translate(0, LIQ / 2, 0)), espuma: tl.guardar(new THREE.CylinderGeometry(RADIO - 0.03, RADIO - 0.03, 1, S).translate(0, 0.5, 0)),
        tubo: tl.guardar(torno([[0, 0], [RADIO + 0.03, 0], [RADIO + 0.03, 3.5], [RADIO + 0.12, 3.6], [RADIO + 0.06, 3.6], [RADIO - 0.01, 3.5], [RADIO - 0.01, 0.03], [0, 0.03]], S)), bola: new THREE.SphereGeometry(1, LIVIANO ? 8 : 12, LIVIANO ? 6 : 8), cubo: new THREE.BoxGeometry(1.9, 1.9, 1.9) },
      mat: { placa: tl.mat({ color: '#3A4558', roughness: 0.5 }), liq: tl.mat({ color: '#BFE0F2', transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false }), vidrio: vidrio(tl), espuma: tl.mat({ color: '#FFFDF6', roughness: 0.6 }) },
    };
    const A = probeta(tl, XA, g, comunes), B = probeta(tl, XB, g, comunes), regla = escala(tl, { nombre: 'Espuma', unidad: 'unidades', min: 0, max: 100, x: 2.3, y: FONDO + LIQ - 0.12, z: 0.1, alto: ALTO, padre: g });
    tl.malla(tl.guardar(cajita(0.5, FONDO + LIQ - 0.15, 0.4, 0.04).translate(0, (FONDO + LIQ - 0.15) / 2, 0)), comunes.mat.placa, 2.3, 0, 0.1, g);
    const burbujas = emisor(tl, { forma: 'burbujas', max: LIVIANO ? 14 : 30, x: XB, y: FONDO + 0.1, ancho: 0.4, alto: LIQ - 0.12, r: 0.045, padre: g }), C = catalizador(tl, M.L.g);
    const tA = tl.cartel('Antes', 0.44, XA, -0.72, 1.2, {}, g), tB = tl.cartel('Ahora', 0.44, XB, -0.72, 1.2, {}, g), tR = tl.cartel(' ', 0.42, 2.3, 4.05, 0.3, {}, g); M.letras(A.visor, B.visor, tA, tB, tR);

    /* ---------- controles ---------- */
    const rep = reproductor({ pasos: [{ t: '0 a 30 segundos', dur: 3 }, { t: '30 a 60 segundos', dur: 3 }], accion: { texto: 'Echar', icono: IC.play } }), graf = grafico(app), casaG = h('div', {}, graf.el);
    const kT = perilla({ etiqueta: 'Temperatura', nombre: 'Temperatura del agua oxigenada', min: TEMP[0], max: TEMP[1], paso: TEMP[2], valor: st.temp, texto: (v) => `${v} °C`, menos: 'Más fría', mas: 'Más caliente', alCambiar: (v) => poner({ temp: v }) });
    const segQ = segmentado(Object.entries(QUE).map(([k, q]) => [k, q.n]), st.que, (k) => poner({ que: k })), segT = segmentado(Object.entries(TROZOS).map(([k, q]) => [k, q.n]), st.trozos, (k) => poner({ trozos: k }));
    const Q = cantidades([], 'La prueba', ['Echar', segQ]), casaT = h('div', { class: 'kp-sel', role: 'group', 'aria-label': 'Trozos de papa' }, segT); Q.el.append(casaT); Q.el.classList.add('es-par');
    const pre = prediccion(app, 'Predigo que sube', 'Predigo que la espuma subirá', [['rapido', 'Rápido'], ['lento', 'Lento'], ['nada', 'Casi nada']]);
    zona.append(
      texto('El agua oxigenada se descompone sola, muy lento. Algunas cosas la apuran, y el oxígeno que sale hace espuma con el detergente.'),
      pre.el, h('div', { 'data-dock': '' }, rep), M.boton, M.notaCasa, M.ecH,
      texto('Un <b>catalizador</b> apura una reacción sin gastarse. Rápido o lento, la espuma va hacia la <b>misma altura</b>: depende de cuánta agua oxigenada había.'),
      texto('La papa cruda tiene <b>catalasa</b>, una enzima. También la tiene la sangre: por eso el agua oxigenada hace espuma en una herida.'),
      texto('En 1794, la química <b>Elizabeth Fulhame</b> describió reacciones que necesitaban un poco de agua, y esa agua se volvía a formar. Hoy se llama <b>catálisis</b> (Fulhame, 1794; Jarvis, 2020).'),
      h('p', { class: 'ptxt', 'data-tipo': 'alerta' }, 'En la sala, solo agua oxigenada de farmacia (3 %) y lentes de seguridad. La concentrada quema la piel. El MnO₂ lo maneja el docente.'));

    /* ---------- lo que se hace ---------- */
    const decirInicio = () => (antes ? fin.decir('<b>Cambie una sola cosa</b>, prediga y apriete <b>Echar</b>.') : M.inicio(fin, 'Elija qué echar, prediga cómo subirá la espuma y apriete <b>Echar</b>.'));
    function poner(c, toca = true) {
      if (rep.estado().fin) antes = { ...st }; // la prueba terminada queda al lado
      st = { ...st, ...c }; pre.borrar(); listo = false; clave = ''; rep.reiniciar();
      kT.poner(st.temp); segQ.poner(st.que); segT.poner(st.trozos); casaT.querySelectorAll('button').forEach((b) => { b.disabled = !QUE[st.que].papa; });
      if (toca) M.capas.avanzar(1); app.ficha.ocultar(); ver(); decirInicio(); app.despertar();
    }
    /** deja las dos pruebas como las pide un reto o un error, ya terminadas */
    function montar({ antes: a = null, ahora = st }) { rep.reiniciar(); poner(ahora); antes = a && { ...a }; clave = ''; M.capas.avanzar(2); rep.fijar(1e6); ver(); }
    // todo lo que se ve sale del mismo estado; solo se dibuja si algo cambió
    function ver() {
      const s = rep.estado(), t = (DURA * s.t) / s.total, k = `${JSON.stringify([st, antes])}|${t.toFixed(3)}`; if (k === clave) return; clave = k;
      e = estado(st, t); A.g.visible = tA.visible = !!antes; if (antes) { A.poner(antes); A.espuma(altura(antes, DURA)); A.cosa.position.y = FONDO + 0.03; tl.escribir(A.visor, `${antes.temp} °C`); }
      B.poner(st); B.espuma(e.altura); B.cosa.position.y = s.nuevo ? FONDO + 2.2 : FONDO + 0.03; tl.escribir(B.visor, `${st.temp} °C`); regla.poner(Math.round(e.altura)); tl.escribir(tR, `${Math.round(e.altura)}`); tl.escribir(tB, s.nuevo ? 'Ahora' : `Ahora · ${Math.round(t)} s`);
      graf.poner({ antes, ahora: st, t }); C.poner(st.que); M.titulo(`En el líquido, ${DENTRO[st.que]}`); M.L.receta({ ...e.particulas, plan: enSuLugar(LUGARES, 3, 0.37, 5) }); const van = e.van > 4.9 ? 5 : e.van, v = Math.floor(van + 0.02); M.L.poner((s.andando ? Math.floor(van) + Math.max(0, 4 * (van % 1) - 3) : v) / 5); // en reposo, ninguna molécula a medio romper
       const L = [['h2o2', 10 - 2 * v], ['h2o', 2 * v], ['o2', v]].filter((x) => x[1]);
      M.ecuacion(e.simbolos.ecuacion); M.contar(`Hay ${enLista(L)}${M.alta ? `, ${DENTRO[st.que]}` : ''}`); // de pie no cabe el título
    }
    M.listo({ medidores: [regla], nota: 'Unidades de un modelo: no son centímetros.', numero: 'La espuma', arriba: casaG, piezas: [[Q.el, Q.casa], [graf.el, casaG]], alojar: () => kT.alojar(app, Q.el) });
    poner({}, false);

    const COMO = { rapido: 'rápido', lento: 'lento', nada: 'casi nada' }, subio = (k) => (k === 'nada' ? '' : 'subió ') + COMO[k];
    app.extra.vida = { parte: 'espuma', t: () => rep.estado().t, estado: () => e, prediccion: () => pre.fija, emisores: () => [burbujas], poner, ...M.vida };
    return {
      caja: M.caja, dir: M.dir, alPasar: M.pasar, alTocar: M.tocar,
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); M.colocar(); const s = rep.actualizar(dt); if (s.andando) M.capas.avanzar(1); pre.seguir(s.nuevo);
        ver(); M.L.mirar(app.camera); const va = altura(st, e.t + 2) - e.altura; burbujas.vivir(s.andando ? dt : 0, s.nuevo || s.fin ? 0 : Math.min(1, 0.06 + va / 18)); if (s.andando) sonido.mantener('burbujas', Math.min(0.7, va / 18));
        const sube = altura(st, 10) >= 50 ? 'rapido' : e.casi ? 'nada' : 'lento', par = antes && comparar(antes, st); regla.decir(s.nuevo ? 'Al empezar' : `A los ${Math.round(e.t)} s`);
        M.num.poner(`${Math.round(e.altura)}`, s.nuevo ? 'unidades de espuma' : `unidades a los ${Math.round(e.t)} s`); M.nota.poner(s.fin ? (par && par.cambian.length > 1 ? 'dos-cambios' : e.error) : null);
        if (s.fin && !listo) { listo = true; M.capas.avanzar(2); fin.decir(`<b>${Math.round(e.altura)} unidades en 60 segundos: ${subio(sube)}.</b>${pre.dice(sube, (k) => COMO[k])} ${par ? par.dice : 'Ahora cambie una sola cosa y compare.'}`); }
        if (!s.fin && listo) { listo = false; fin.ocultar(); }
      },
      salir() { kT.quitar(app); Q.quitar(); graf.quitar(); M.salir(); },
    };
  };
}
