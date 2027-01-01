// D2 · El globo que deja de crecer (1.7.0, OA 20). Cinco botellas con el mismo vinagre y cada vez más bicarbonato: el globo crece hasta que se acaba
// el ácido. Los gramos se eligen, se predice qué va a sobrar, se vuelca, se mide el globo y el gráfico se arma punto a punto. Todas las cuentas
// salen de globo_calc.js. Usa el kit de 1.° medio (kit_*.js).
import * as THREE from 'three';
import { h, seccion, segmentado, boton, reproductor, ponerTexto, panelDerecho, quitarPanelDer, alAncho, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { cajaDe, esAlta, esBaja, v3 } from './taller.js';
import { azar, enTramo } from './reac_comun.js';
import { cifra } from './estequio_calc.js';
import { corto } from './estequio_comun.js';
import { vidrio } from './util.js';
import { torno, juntar, copias, globoDeGoma } from '../../piezas.js';
import { LIVIANO } from '../../dispositivo.js';
import { sonido } from '../../sonido.js';
import { tablaDeGrafico } from '../../cuaderno_calc.js';
import { retratoSvg } from './grafico_vivo.js';
import { ACIDO_G, BOTELLAS, TRAMO, ECUACION, FORMULA, NOMBRE, botella, fraseSobra } from './globo_calc.js';
import { diorama, crearCapas, botonCapas, fondoDe } from './kit_diorama.js';
import { escala, tablero, perilla, cantidades, grande, MEDIR } from './kit_medidor.js';
import { emisor } from './kit_emisor.js';
import { lupa } from './kit_lupa.js';
import { consecuencia, notaDeError } from './kit_errores.js';
import { tableroRetos, RETO } from './kit_retos.js';
import { GLOBOS } from './retos_m1.js';
import { ponerAvisoModelo } from '../../avisos_modelo.js';

const N = BOTELLAS.length, SEP = 1.62, BOCA = 2.08, CM = 0.0585; // CM: medio centímetro de globo, en la escena
const XS = BOTELLAS.map((_, i) => (i - (N - 1) / 2) * SEP), POR_GRAMO = 4, GRANOS = TRAMO[1] * POR_GRAMO;
const DICE = { acido: 'ácido', bicarbonato: 'bicarbonato', justo: 'nada' };
const QUE_ES = { nahco3: 'bicarbonato de sodio', acetico: 'ácido acético, el del vinagre', acetatoNa: 'acetato de sodio', co2: 'dióxido de carbono, el gas que infla el globo', h2o: 'agua' };

// Regla 4: el error se ve en las botellas y en la lupa
export const ERRORES = {
  'mas-es-mas': { nombre: 'Más no siempre da más', efecto: (e) => e.montar({ gramos: BOTELLAS, activa: 4 }), seVe: 'El globo de 5 g queda igual que el de 4 g, y en el fondo se junta polvo blanco.', explica: 'Se acabó el ácido: el bicarbonato de más no tiene con qué reaccionar.', corrige: 'Busque en el gráfico dónde deja de subir.' },
  'se-acabaron': { nombre: 'No se acaban los dos', efecto: (e) => e.montar({ gramos: BOTELLAS, activa: 1, tocar: true }), seVe: 'En la lupa quedan partículas con aro, iguales a como estaban.', explica: 'Uno se acaba primero y el otro queda sin reaccionar, mezclado con los productos.', corrige: 'Toque una partícula con aro para saber cuál es.' },
};

const TITULO = 'Gas que se forma', NS = 'http://www.w3.org/2000/svg';
/** El gráfico: un punto por cada cantidad medida, y el que se está formando se mueve. poner(puntos, activo, vivo) */
function graficoGlobos(app) {
  const svg = document.createElementNS(NS, 'svg'), frase = h('p', { class: 'gv-frase', role: 'status' }), el = h('div', { class: 'kg', role: 'group', 'aria-label': TITULO }, h('p', { class: 'kg-t' }, TITULO), svg, frase);
  svg.setAttribute('class', 'gv-svg'); svg.setAttribute('role', 'img');
  let W = 0, H = 0, P = [], act = null, vivo = null, antes = '';
  const X0 = 34, X1 = 14, Y0 = 38, Y1 = 26, x = (g) => X0 + (g / 5) * (W - X0 - X1), y = (l) => H - Y0 - (l / 1.2) * (H - Y0 - Y1), f = (n) => n.toFixed(1);
  function dibujar() {
    if (!W) return;
    H = Math.round(Math.max(150, Math.min(210, W * 0.62)));
    const L = [[0, 0], ...P.filter(([g]) => !vivo || g !== vivo[0]), ...(vivo ? [vivo] : [])].sort((a, b) => a[0] - b[0]), a = L.find(([g]) => g === act && g > 0);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H);
    svg.setAttribute('aria-label', P.length ? `Litros de gas según los gramos de bicarbonato: ${P.map(([g, l]) => `${cifra(g, 1)} g, ${cifra(l)} L`).join('; ')}` : 'Gráfico todavía sin puntos');
    const T = (c, tx, px, py, an = 'middle') => `<text class="${c}" x="${f(px)}" y="${f(py)}" text-anchor="${an}">${tx}</text>`;
    svg.innerHTML = `<rect class="gv-fondo" rx="8" x="0.5" y="0.5" width="${W - 1}" height="${H - 1}"/>${[0, 0.4, 0.8, 1.2].map((l) => `<line class="gv-raya" x1="${X0}" x2="${W - X1}" y1="${f(y(l))}" y2="${f(y(l))}"/>${T('gv-num', cifra(l, 1), X0 - 5, y(l) + 4, 'end')}`).join('')}${[0, 1, 2, 3, 4, 5].map((g) => T('gv-num', g, x(g), H - Y0 + 15)).join('')}<path class="gv-marco" d="M${X0} ${Y1}V${H - Y0}H${W - X1}"/>${T('gv-eje', 'gramos de bicarbonato', (X0 + W - X1) / 2, H - 6)}${T('gv-eje', 'litros de CO₂', 7, 16, 'start')}`
      + `<path class="gv-curva kg-l" d="${L.map(([g, l], i) => `${i ? 'L' : 'M'}${f(x(g))} ${f(y(l))}`).join('')}"/>${L.slice(1).map(([g, l]) => `<circle class="gv-punto kg-p" cx="${f(x(g))}" cy="${f(y(l))}" r="${g === act ? 7 : 4.5}"/>`).join('')}${a ? T('gv-rot', `${cifra(a[1])} L`, Math.min(W - X1, x(a[0]) + (a[0] > 4 ? 6 : 0)), y(a[1]) - 12, a[0] > 4 ? 'end' : 'middle') : ''}`;
    const v = P.map(([, l]) => l), tope = Math.max(0, ...v), iguales = v.filter((l) => l > tope - 0.01).length > 1, sube = v.some((l) => l < tope - 0.01);
    ponerTexto(frase, !P.length ? 'Vuelque una botella: aquí queda su punto.' : iguales && sube ? 'Sube y después queda parejo: más bicarbonato ya no da más gas. ¿Desde cuántos gramos?' : P.length < 3 ? 'Con más botellas se verá la forma.' : iguales ? 'Aquí ya no sube. Pruebe con menos gramos.' : 'Hasta aquí, más bicarbonato da más gas.');
  }
  alAncho(el, (w) => { W = Math.round(w); antes = ''; dibujar(); });
  const fuente = {
    el, titulo: TITULO, tabla: () => (P.length ? tablaDeGrafico({ titulo: TITULO, ejeX: 'Bicarbonato (g)', unidad: 'L', decimales: 2, series: [{ nombre: 'CO₂' }], hist: [[0, 0], ...P].map(([g, l]) => ({ t: g, v: [l] })) }) : null),
    dibujo: () => (P.length && el.clientWidth ? retratoSvg(svg, TITULO, W, H) : null),
  };
  (app.fuentes || (app.fuentes = new Set())).add(fuente);
  return { el, poner(puntos, activo, enVivo = null) { const c = JSON.stringify([puntos, activo, enVivo]); if (c === antes) return; antes = c; P = puntos; act = activo; vivo = enVivo; dibujar(); }, quitar() { app.fuentes.delete(fuente); el.remove(); } };
}

export function globos(app, fin) {
  return (tl, zona) => {
    const g = new THREE.Group(); tl.raiz.add(g); ponerAvisoModelo(app, 'estequiometria/limitante#globos');
    const [, tinta] = fondoDe(), S = LIVIANO ? 12 : 16;
    const B = BOTELLAS.map((gr) => ({ g: gr, e: botella(gr), k: 0, hecha: false, predijo: null, partio: false }));
    let activa = 0, corre = new Set([0]), pred = null, listo = false;
    const puntos = new Map(), pista = { lupa: false, ec: false };

    /* ---------- la mesa y las cinco botellas ---------- */
    diorama(tl, { ancho: N * SEP + 0.3, fondo: 2.3, capas: [[0.16, '#D9C3A0'], [0.3, '#8C97A8']], apoyos: XS.map((x) => [x, 0, 0.6, 0.6]), padre: g });
    const perfil = [[0, 0], [0.42, 0], [0.47, 0.06], [0.47, 1.15], [0.42, 1.42], [0.24, 1.72], [0.19, 1.8], [0.19, 2.02], [0.23, BOCA], [0.15, BOCA], ...(LIVIANO ? [] : [[0.15, 1.78], [0.37, 1.4], [0.42, 1.12], [0.42, 0.1], [0, 0.07]])]; // en el celular, sin la pared de adentro: a ese tamaño no se distingue
    const vid = tl.guardar(vidrio()); vid.opacity = 0.26;
    tl.malla(tl.guardar(juntar(XS.map((x) => [torno(perfil, S), [x, 0, 0]]))), vid, 0, 0, 0, g).renderOrder = 4;
    tl.malla(tl.guardar(juntar(XS.map((x) => [new THREE.CylinderGeometry(0.415, 0.415, 0.42, S), [x, 0.29, 0]]))), tl.mat({ color: '#E6C85A', transparent: true, opacity: 0.42, roughness: 0.06, depthWrite: false }), 0, 0, 0, g).renderOrder = 2;
    const globo = XS.map((x) => { const q = globoDeGoma(tl, 0.19, g, { detalle: LIVIANO ? [11, 16] : [16, 30] }); q.g.position.set(x, BOCA, 0); q.goma.side = THREE.FrontSide; return q; });
    const blanco = tl.mat({ color: '#FFFFFF', roughness: 0.7, transparent: true }); // va después del vinagre: así no se tiñe y se nota el polvo que sobra
    const granos = copias(tl.guardar, LIVIANO ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 0), blanco, N * GRANOS, g);
    const monton = copias(tl.guardar, juntar([[new THREE.SphereGeometry(1, LIVIANO ? 14 : 24, LIVIANO ? 5 : 7, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0, 0]]]), blanco, N, g), montones = XS.map((x) => { const o = new THREE.Object3D(); o.position.set(x, 0.085, 0); return o; });
    granos.malla.renderOrder = monton.malla.renderOrder = 3;
    const espuma = XS.map(() => 0);
    const burbujas = emisor(tl, { forma: 'burbujas', max: LIVIANO ? 40 : 75, ancho: 0.34, r: 0.055, semilla: 8, padre: g, camino: (o, f, c) => { const i = Math.min(N - 1, Math.floor(o.f2 * N)); return espuma[i] > 0.05 ? [XS[i] + o.x, 0.1 + 0.42 * f, o.z, c.r * o.t * (0.4 + 0.7 * f) * espuma[i]] : [XS[i], 0.1, 0, 0.001]; } });
    // la elegida: un anillo en la mesa y el pie de metro que abraza su globo
    const anillo = tl.malla(tl.guardar(new THREE.TorusGeometry(0.64, 0.05, LIVIANO ? 4 : 6, LIVIANO ? 24 : 36).rotateX(Math.PI / 2)), tl.mat({ color: '#1E6BFF', roughness: 0.4 }), 0, 0.04, 0, g);
    const regla = copias(tl.guardar, new THREE.BoxGeometry(1, 1, 1), tl.basico({ color: tinta }), 3, g), piezas = [0, 1, 2].map(() => new THREE.Object3D());

    const lG = XS.map((x, i) => tl.cartel(`${corto(B[i].g)} g`, 0.42, x, -0.62, 1.2, {}, g)), lC = XS.map((x) => tl.cartel(' ', 0.42, x, 3, 0.2, {}, g));
    const tVin = tl.cartel('Cada una: 50 mL de vinagre', 0.42, 0, -1.2, 1.2, {}, g);

    /* ---------- medidores ---------- */
    const oculto = (o) => { const m = escala(tl, { alto: 0.01, padre: g, ...o }); m.g.visible = false; return m; }; // el pie de metro ya está dibujado: aquí van los números
    const mD = oculto({ nombre: 'Diámetro del globo', unidad: 'cm', min: 0, max: 15, d: 1 }), mV = oculto({ nombre: 'Volumen del globo', unidad: 'L', min: 0, max: 1.2, d: 2 }), mC = oculto({ nombre: 'CO₂ que se formó', unidad: 'g', min: 0, max: 2.2, d: 2 });
    const medidores = [mD, mV, mC];

    /* ---------- lupa, letreros y encuadre ---------- */
    const L = lupa(tl, { r: 3, desde: [0, 0, 0], caras: LIVIANO ? [8, 5, 7, 5] : [11, 7, 8, 6] });
    const tLupa = tl.cartel('Lo que pasa en la botella', 0.46, 0, 0, 0), tCuenta = tl.cartel('Hay', 0.46, 0, 0, 0), tEc = tl.cartel(ECUACION, 0.5, 0, 0, 0);
    for (const s of [...lG, ...lC, tVin, tLupa, tCuenta, tEc]) { s.userData.minPx = 22.6; s.userData.agranda = 2.6; }
    let alta = null, baja = false, soloLupa = false;
    const caja = () => {
      const l = pista.lupa, bajo = baja ? 0.5 : 0; // acostado, la letra ocupa más de la escena
      if (soloLupa) return alta ? cajaDe(-3.4, 0.6, 3.4, 7.75, 0.6) : cajaDe(0.8, -3.95 - bajo, 7.6, 3.95, 0.6);
      if (alta) return l ? cajaDe(-4.15, -4.95, 4.15, 7.7, 1.2) : cajaDe(-4.15, -5.6, 4.15, 0.4, 1.2);
      return l ? cajaDe(-8.8, -4.3 - bajo, 7.6, 3.95, 1.2) : cajaDe(-8.8, -4.1, -0.2, 0.2, 1.4);
    };
    const apuntar = () => L.desde([g.position.x + XS[activa], g.position.y + 0.3, 0.45]);
    function colocar() {
      const a = esAlta(app), b = !a && esBaja(app); if (a === alta && b === baja) return;
      const primera = alta === null; alta = a; baja = b;
      g.position.set(a ? 0 : -4.5, a ? -4.1 : -2.8, 0);
      const lx = a ? 0 : 4.2, ly = a ? 4.1 : 0.15, abajo = ly - (a ? 2.95 : 3.1);
      L.mover(lx, ly, a ? 0.95 : 1); L.g.position.z = 1.8; apuntar();
      tLupa.position.set(lx, ly + 3.4, 1.8); tCuenta.position.set(lx, a ? ly + 3.2 : abajo - 0.3, 1.8); tEc.position.set(lx, abajo - (a ? 0.3 : b ? 1.3 : 0.85), 1.8); ver();
      if (!primera) app.cambiarEncuadre(caja());
    }
    const capas = crearCapas({ alCambiar(v) { const fue = pista.lupa; pista.lupa = v.lupa; pista.ec = v.ecuacion; ver(); if (fue !== v.lupa && alta !== null) app.cambiarEncuadre(caja()); } });
    function ver() { L.ver(pista.lupa); tLupa.visible = pista.lupa && !alta; tCuenta.visible = pista.lupa; tVin.visible = !pista.lupa || !(alta || baja); tEc.visible = pista.ec; ecH.hidden = !pista.ec; }

    /* ---------- controles ---------- */
    const rep = reproductor({ pasos: [{ t: 'Volcar y medir', dur: 4.5 }], accion: { texto: 'Volcar', icono: IC.play } });
    const segB = segmentado(BOTELLAS.map((_, i) => [String(i), String(i + 1)]), '0', (v) => { elegir(+v); capas.avanzar(1); });
    const segP = segmentado([['acido', 'Ácido'], ['bicarbonato', 'Bicarbonato'], ['justo', 'Nada']], null, (v) => { pred = v; app.despertar(); });
    const kp = perilla({ etiqueta: 'Bicarbonato', nombre: 'Bicarbonato de la botella elegida', min: TRAMO[0], max: TRAMO[1], paso: TRAMO[2], valor: B[0].g, texto: (v) => `${cifra(v, 1)} g`, menos: 'Menos bicarbonato', mas: 'Más bicarbonato', alCambiar: (v) => { cargar(activa, v); capas.avanzar(1); } });
    const C = cantidades([kp], 'Bicarbonato', ['Botella', segB, true]);
    const bTodas = boton('Volcar las cinco', () => { cerrar(); const faltan = B.map((_, i) => i).filter((i) => !B[i].hecha); corre = new Set(faltan.length ? faltan : B.keys()); corre.forEach((i) => vaciar(B[i])); listo = false; rep.fijar(0); rep.reproducir(); capas.avanzar(1); app.despertar(); });
    const estado = h('p', { class: 'ptxt' }), ecH = h('p', { class: 'ptxt km-ec' }, ECUACION), tabla = h('tbody'), bSobra = boton('¿Por qué sobró?', () => contar(B[activa].e.sobran && { k: B[activa].e.sobran.k, marca: 'sobra' }));
    const esc = { errores: ERRORES, montar, foto: () => ({ activa, gramos: B.map((b) => b.g), globos: B.map((_, i) => +anchoDe(i).toFixed(3)), polvo: B.map(polvoDe), marcadas: B[activa].k >= 1 && B[activa].e.sobran ? B[activa].e.sobran.n : 0 }) }, nota = notaDeError(esc);
    const graf = graficoGlobos(app), casaG = h('div', {}, graf.el), notaCasa = h('div', {}, nota.el), casaM = h('div', { class: 'consigna km-casa' }), tab = tablero(medidores, 'Cuentas a 25 °C y 1 atm. En la realidad, parte del CO₂ queda disuelto en el líquido.'), num = grande(app, 'Globo elegido');
    casaM.append(tab); app.centro.append(casaM);
    zona.append(
      texto(`Cinco botellas con <b>50 mL de vinagre</b> (${cifra(ACIDO_G, 1)} g de ácido acético) y un globo con bicarbonato. ¿Más bicarbonato siempre infla más el globo?`),
      h('div', { 'data-dock': '', 'data-junto': '' }, h('span', { class: 'dk-t' }, 'Predigo que sobra'), segP),
      h('div', { 'data-dock': '' }, rep, bTodas), h('div', { 'data-dock': '', 'data-guarda': '' }, botonCapas(capas, 'las botellas')), estado, bSobra, notaCasa, ecH,
      seccion('Lo medido', h('div', { 'data-quedar': '' }, h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, ...['Bicarb.', 'Globo', 'CO₂', 'Sobra'].map((t) => h('th', {}, t)))), tabla))),
      texto('Cada partícula de bicarbonato reacciona con una de ácido. Cuando se acaba una de las dos, la reacción se detiene: esa es el <b>reactivo limitante</b>.'),
      texto('Cada partícula de bicarbonato dibujada vale 0,5 g y las 7 de ácido, los 2,5 g. El globo real saldrá algo más chico: la goma aprieta y parte del CO₂ queda disuelto.', 'suave'));

    /* ---------- lo que se hace ---------- */
    const vaciar = (b) => { b.k = 0; b.hecha = false; b.partio = false; };
    const terminar = (b) => { b.k = 1; b.hecha = true; b.partio = true; puntos.set(b.g, b.e.litros); };
    // lo que quedó a medias termina: así una botella nunca se congela a mitad de camino
    function cerrar() { corre.forEach((i) => { if (B[i].k > 0 && !B[i].hecha) terminar(B[i]); }); }
    function mostrar() {
      const b = B[activa]; segB.poner(activa); kp.poner(b.g); pred = b.predijo; segP.poner(pred); anillo.position.x = XS[activa]; apuntar();
      L.receta({ ...b.e.particulas, marcas: { despues: b.e.sobran ? [[b.e.sobran.k, b.e.sobran.n, 'sobra']] : [] }, velo: !!b.e.sobran }); app.despertar();
    }
    function elegir(i) { cerrar(); activa = i; corre = new Set([i]); listo = false; rep.fijar(B[i].hecha ? 1e6 : 0); app.ficha.ocultar(); mostrar(); if (!B[i].hecha) fin.decir(`<b>Botella ${i + 1}: ${cifra(B[i].g, 1)} g.</b> Prediga qué va a sobrar y vuelque.`); }
    function cargar(i, gramos) { cerrar(); const b = B[i]; b.g = gramos; b.e = botella(gramos); b.predijo = null; vaciar(b); tl.escribir(lG[i], `${corto(gramos)} g`); elegir(i); }
    /** deja las botellas como las pide un reto o un error, ya medidas */
    function montar({ gramos, activa: a = gramos.length - 1, tocar = false }) {
      gramos.forEach((x, i) => { cargar(i, x); terminar(B[i]); }); elegir(a); capas.avanzar(2); L.poner(1);
      if (tocar && B[a].e.sobran) contar({ k: B[a].e.sobran.k, marca: 'sobra' });
    }
    /** qué partícula es y por qué está así */
    function contar(q) {
      if (!q || !q.k) { app.ficha.ocultar(); return; }
      const { e } = B[activa], [nB, nA] = e.particulas.antes.map(([, n]) => n), otro = q.k === 'nahco3' ? `las ${nA} de ácido acético` : nB === 1 ? 'la de bicarbonato' : `las ${nB} de bicarbonato`;
      app.ficha.mostrar({ titulo: `${FORMULA[q.k]}${q.marca ? ' · sobra' : ''}`, html: `<p>Es <b>${QUE_ES[q.k]}</b>.</p><p>${q.marca ? `Está igual que al empezar: ya se gastaron ${otro} y no le quedó con quién reaccionar.` : L.k > 0.6 ? (q.k === 'nahco3' || q.k === 'acetico' ? 'Es una de las que quedaron.' : 'Se formó con los átomos de las partículas que reaccionaron.') : 'Todavía no reacciona.'}</p>` });
    }
    const litrosDe = (i) => B[i].e.litros * enTramo(B[i].k, 0.2, 0.86), diamDe = (l) => 2 * Math.cbrt((3000 * l) / (4 * Math.PI)), anchoDe = (i) => Math.max(0.17, CM * diamDe(litrosDe(i)));
    const polvoDe = (b) => (b.k >= 1 && b.e.estado === 'bicarbonato' ? +b.e.sobra.g.toFixed(1) : 0);

    /* ---------- retos ---------- */
    let retos = null;
    const movil = app.compacto(), casaR = h('div', {}), pd = panelDerecho(app, movil ? 'Retos' : 'Gráfico y retos', { corto: 'Retos', clase: 'pd-retos', icono: RETO, alCambiar(si) { if (si && app.compacto()) app.anuncio.quitarAviso(); if (si && app.compacto() && !retos) abrirRetos(); } });
    pd.cuerpo.append(casaG, casaR); casaR.append(boton('Hacer un reto', () => { abrirRetos(); const q = casaR.querySelector('.kr-q'); if (q) q.focus(); }, 'primario'));
    function abrirRetos() {
      retos = tableroRetos(app, { retos: GLOBOS, estado: () => ({ activa, botellas: B.map((b) => ({ g: b.g, hecha: b.hecha, predijo: b.predijo })) }), verEnEscena(r, v, res) {
        if (app.compacto()) app.abrirHoja(false);
        if (!res.bien && ERRORES[v.error]) consecuencia(esc, v.error); else montar(v.ver);
      } });
      casaR.replaceChildren(retos.el);
    }

    /* ---------- celular: «Medir» e «Info» ---------- */
    const verLupa = (si) => { soloLupa = si; if (si) capas.avanzar(2); if (alta === null) colocar(); app.encuadrarLibre(caja(), v3(0, 0.12, 1), 1.04, { suave: true }); };
    app.atomos.poner({ titulo: 'Medir', nombre: 'Medir', icono: MEDIR, sinBarra: true, piezas: [[C.el, C.casa], [graf.el, casaG], [tab, casaM], [nota.el, notaCasa]], info: { titulo: 'Ver la lupa de cerca con la ecuación', alTocar: () => { app.cerrarHojas(); verLupa(!soloLupa); } } });
    colocar(); mostrar(); capas.avisar(); ver();
    fin.decir('<span class="cel-no">Elija una botella. </span><b>Prediga</b> qué va a sobrar y vuelque.<span class="cel-no"> Después mida el globo.</span>');
    let filas = '';

    app.extra.vida = {
      parte: 'globos', t: () => rep.estado().t, entrada: () => ({ NaHCO3: B[activa].g, CH3COOH: ACIDO_G }), estado: () => (B[activa].e.estado === 'justo' ? 'exacta' : 'sobra'), limita: () => (B[activa].e.limita ? [B[activa].e.limita] : []), forma: () => B[activa].e.co2, sobra: () => ({ [B[activa].e.sobra.f]: B[activa].e.sobra.g }),
      botellas: () => B.map((b) => ({ g: b.g, hecha: b.hecha, k: b.k, litros: b.e.litros, predijo: b.predijo })), activa: () => activa, puntos: () => [...puntos], elegir, capas, foto: esc.foto, errar: (id) => consecuencia(esc, id), retos: () => retos, lupa: L, emisores: () => [burbujas],
      donde: (i) => new THREE.Vector3(XS[i], 1, 0.4).add(g.position),
    };
    const plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), _t = new THREE.Vector3();
    const cual = (ray) => { if (!ray.ray.intersectPlane(plano, _t)) return -1; _t.sub(g.position); const i = XS.findIndex((x) => Math.abs(x - _t.x) < SEP / 2); return i >= 0 && _t.y > -0.6 && _t.y < BOCA + 2 * anchoDe(i) + 0.6 ? i : -1; };

    return {
      caja, dir: v3(0, 0.12, 1),
      alPasar(ray) { const q = L.quien(ray); return (q ? q.k : cual(ray) >= 0) ? 'pointer' : false; },
      alTocar(ray) {
        const q = L.quien(ray); if (q) { contar(q); return !!q.k; }
        const i = cual(ray); if (i < 0) { app.ficha.ocultar(); return false; }
        elegir(i); capas.avanzar(1); return true;
      },
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); colocar();
        const s = rep.actualizar(dt), k = s.total ? s.t / s.total : 0;
        if (s.andando) capas.avanzar(1);
        corre.forEach((i) => {
          const b = B[i]; if (s.nuevo) { if (b.k) vaciar(b); return; }
          if (!b.partio) { b.partio = true; b.predijo = i === activa ? pred : null; }
          b.k = k; if (s.fin && !b.hecha) terminar(b);
        });
        const b = B[activa], cae = [];
        B.forEach((q, i) => {
          const sube = enTramo(q.k, 0, 0.16), w = anchoDe(i), lleno = 1 - enTramo(q.k, 0.08, 0.24);
          globo[i].g.rotation.z = -2.25 * (1 - sube); // cuelga con el bicarbonato dentro y al volcar se endereza
          const a = Math.max(w, lleno * (0.15 + 0.018 * q.g)); globo[i].medir(a, Math.max(a, 0.24));
          espuma[i] = enTramo(q.k, 0.2, 0.3) * (1 - enTramo(q.k, 0.78, 0.92));
          const queda = q.e.estado === 'bicarbonato' ? Math.round(q.e.sobra.g * POR_GRAMO) : 0, m = queda ? Math.cbrt(q.e.sobra.g / 1.5) * enTramo(q.k, 0.45, 0.85) : 0;
          montones[i].visible = m > 0.05; montones[i].scale.set(0.4 * Math.min(1, m), 0.34 * m, 0.4 * Math.min(1, m)); cae[i] = queda;
          tl.escribir(lC[i], q.k > 0.88 ? `${cifra(diamDe(q.e.litros), 1)} cm` : ' '); lC[i].visible = q.k > 0.88 && (i === activa || !(alta || baja)); /* en el celular no caben las cinco medidas: va la de la elegida */ lC[i].position.y = BOCA + 2 * w + (alta ? 0.85 : 0.5);
        });
        granos.poner((n) => {
          const i = Math.floor(n / GRANOS), j = n % GRANOS, q = B[i]; if (j >= q.g * POR_GRAMO || q.k <= 0.1) return null;
          const c = enTramo(q.k, 0.1 + 0.1 * (j / GRANOS), 0.24 + 0.1 * (j / GRANOS)), r = 0.34 * Math.sqrt(azar(n, 1)), a = 6.283 * azar(n, 2), t = j < cae[i] ? 1 : 1 - enTramo(q.k, 0.34 + 0.4 * azar(n, 3), 0.5 + 0.4 * azar(n, 3));
          return t < 0.02 ? null : [XS[i] + Math.cos(a) * r * c, 1.95 + (0.1 + 0.07 * azar(n, 4) - 1.95) * c * c, Math.sin(a) * r * c, 0.05 * t];
        });
        monton.seguir(montones); burbujas.vivir(dt, Math.max(...espuma) > 0.05 ? 1 : 0);
        if (s.andando) sonido.mantener('burbujas', 0.7 * espuma[activa]);
        // el pie de metro
        const w = anchoDe(activa), y = BOCA + 2 * w + 0.12, mide = b.k > 0.5;
        piezas.forEach((o) => { o.visible = mide; }); piezas[0].position.set(XS[activa], y, 0); piezas[0].scale.set(2 * w + 0.1, 0.05, 0.08);
        [-1, 1].forEach((l, i) => { piezas[i + 1].position.set(XS[activa] + l * (w + 0.025), y - (w + 0.1) / 2, 0); piezas[i + 1].scale.set(0.05, w + 0.1, 0.08); }); regla.seguir(piezas);

        // la lupa y sus números
        const kl = enTramo(b.k, 0.2, 0.9); L.poner(kl); L.mirar(app.camera);
        const [nB, nA] = b.e.particulas.antes.map(([, n]) => n);
        tl.escribir(tCuenta, kl < 0.86 ? `Hay ${nB} NaHCO₃ y ${nA} CH₃COOH` : b.e.sobran ? `${b.e.sobran.n === 1 ? 'Sobra' : 'Sobran'} ${b.e.sobran.n} ${FORMULA[b.e.sobran.k]}` : 'No sobra ninguna');
        const l = litrosDe(activa), d = diamDe(l); mD.poner(d); mV.poner(l); mC.poner(b.k >= 1 ? b.e.co2 : b.e.co2 * enTramo(b.k, 0.2, 0.86));
        const tope = Math.max(0, ...puntos.values()); mD.decir(`Botella ${activa + 1}`); mV.decir(b.k < 1 ? (b.k ? 'Se infla' : 'Sin volcar') : l > tope - 0.005 && puntos.size > 1 ? 'El mayor' : 'Medido'); mC.decir(b.k < 1 ? '—' : b.e.estado === 'justo' ? 'No sobra' : `Sobra ${b.e.estado === 'acido' ? 'ácido' : 'polvo'}`);
        num.poner(b.k ? `${cifra(l)} L` : `${cifra(b.g, 1)} g`, b.k ? `botella ${activa + 1} · ${cifra(b.g, 1)} g` : `de bicarbonato · botella ${activa + 1}`);
        graf.poner([...puntos].sort((x, z) => x[0] - z[0]), b.g, b.k > 0 && b.k < 1 ? [b.g, l] : null);
        nota.poner(!b.hecha ? null : b.predijo === 'justo' && b.e.sobran ? 'se-acabaron' : b.e.estado === 'bicarbonato' ? 'mas-es-mas' : null);
        bSobra.hidden = !(b.hecha && b.e.sobran);
        ponerTexto(estado, b.hecha ? `El globo mide ${cifra(d, 1)} cm: ${cifra(l)} L de CO₂ (${cifra(b.e.co2)} g). ${fraseSobra(b.e)}.${b.predijo ? ` Usted predijo que sobraba ${DICE[b.predijo]}: ${b.predijo === b.e.estado ? '✓ acertó' : 'no fue así'}.` : ''}`
          : b.k ? 'El bicarbonato cae, se forma CO₂ y el globo se infla…' : `Botella ${activa + 1}: ${cifra(b.g, 1)} g de bicarbonato. ¿Qué va a sobrar?`);
        const F = JSON.stringify(B.map((q) => [q.g, q.hecha]));
        if (F !== filas) { filas = F; const H = B.filter((q) => q.hecha); tabla.replaceChildren(...(H.length ? H.map((q) => h('tr', {}, h('td', {}, `${cifra(q.g, 1)} g`), h('td', {}, `${cifra(diamDe(q.e.litros), 1)} cm`), h('td', {}, `${cifra(q.e.litros)} L`), h('td', {}, q.e.estado === 'justo' ? 'casi nada' : `${cifra(q.e.sobra.g, 1)} g de ${NOMBRE[q.e.sobra.f].split(' ')[0]}`))) : [h('tr', {}, h('td', { colspan: '4' }, 'Todavía no hay medidas.'))])); }
        if (s.fin && b.hecha && !listo) { listo = true; capas.avanzar(2); fin.decir(`<b>${cifra(b.g, 1)} g: globo de ${cifra(d, 1)} cm.</b> ${b.e.sobran ? `${fraseSobra(b.e)}.` : 'Se acaban casi al mismo tiempo: es la cantidad justa.'}${b.predijo ? (b.predijo === b.e.estado ? ' ✓ Acertó.' : ` Usted predijo ${DICE[b.predijo]}.`) : ''}`); if (b.e.sobran) fin.preguntar('sobra'); }
        if (!s.fin && listo) { listo = false; fin.ocultar(); }
      },
      salir() { ponerAvisoModelo(app, 'estequiometria/limitante'); app.ficha.ocultar(); C.quitar(); app.atomos.quitar(); casaM.remove(); num.quitar(); graf.quitar(); if (retos) retos.quitar(); quitarPanelDer(app); },
    };
  };
}
