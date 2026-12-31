// A1 · El quemador de la cocina (1.7.0, OA 17). Reemplaza al mechero de «Combustión»: una cocina con su olla, una perilla que va de 40 % a 130 % de
// aire, la sonda de CO, la olla que se tizna y la lupa. Todo sale de un solo estado (quemador_calc.js): la llama, los números, las partículas y la
// ecuación nunca se contradicen. Usa el kit de 1.° medio (kit_*.js).
import * as THREE from 'three';
import { h, seccion, segmentado, reproductor, ponerTexto, panelDerecho, quitarPanelDer, menosMovimiento, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { cajaDe, esAlta, v3 } from './taller.js';
import { PASOS_ENLACES, relatoEnlaces } from './reac_comun.js';
import { torno, juntar, juntarTonos, cajita, manga, copias } from '../../piezas.js';
import { azar } from '../../arte3d.js';
import { temaActual } from '../../graficos.js';
import { LIVIANO } from '../../dispositivo.js';
import { fondo } from '../../sonido_app.js';
import { AIRE_MIN, AIRE_MAX, PASO, ATAJOS, estado, atajoDe, frase, contar } from './quemador_calc.js';
import { diorama, crearCapas, botonCapas } from './kit_diorama.js';
import { sonda, escala, tablero, perilla } from './kit_medidor.js';
import { emisor } from './kit_emisor.js';
import { lupa } from './kit_lupa.js';
import { consecuencia, notaDeError } from './kit_errores.js';
import { tableroRetos } from './kit_retos.js';
import { QUEMADOR } from './retos_m1.js';

const MEDIR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-6"/><path d="M4 20h16"/></svg>';
const RETO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/></svg>';
const AZUL = ['#2458E6', '#A9D4FF'].map((c) => new THREE.Color(c)), AMARILLA = ['#F08A1C', '#FFE38A'].map((c) => new THREE.Color(c)), NARANJA = ['#C9430F', '#FFB347'].map((c) => new THREE.Color(c));
const N_LLAMAS = 24, BASE_OLLA = 2.5;

// Regla 4: lo que pasa al equivocarse se ve en la cocina, y se explica
export const ERRORES = {
  'poco-aire': { nombre: 'Falta oxígeno', efecto: (e) => e.poner(75), seVe: 'La llama crece y se pone amarilla, y la aguja de la sonda sube.', explica: 'No alcanza para dar dos oxígenos a cada carbono: sale CO, que es venenoso y no se huele.', corrige: 'Suba el aire hasta 100 %.' },
  'muy-poco-aire': { nombre: 'Casi no hay oxígeno', efecto: (e) => e.poner(50), seVe: 'La olla se tizna, sale humo negro y en la lupa quedan carbonos sueltos.', explica: 'Queda carbono sin quemar (hollín) y también CO. El agua demora más: se libera menos energía.', corrige: 'Abra la entrada de aire.' },
};

export function cocina(app, fin) {
  return (tl, zona) => {
    const contraste = temaActual() === 'contraste';
    /* ---------- la maqueta ---------- */
    const D = diorama(tl, { ancho: 8, fondo: 3.5, capas: [[0.2, '#E9E2D4'], [0.5, '#A8896A']], apoyos: [[0.55, 0, 2.5, 1.45], [-2.95, 0.5, 0.75, 0.5]] }), g = D.g, X = 0.55;
    const azulejos = [[[new THREE.BoxGeometry(8, 4.1, 0.14), [0, 2.05, -1.68]], '#B7C3CE']];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) azulejos.push([[new THREE.BoxGeometry(0.82, 0.74, 0.05), [-3.52 + 0.88 * i, 0.44 + 0.8 * j, -1.6]], (i + j) % 7 === 3 ? '#C9DDEB' : '#EEF3F7']);
    tl.malla(tl.guardar(juntarTonos(azulejos)), tl.mat({ vertexColors: true, roughness: 0.35 }), 0, 0, 0, g).userData.decorado = true;
    // cocina cortada por delante: se ve el tubo por donde entra el aire
    const acero = tl.mat({ color: '#D3D9E2', metalness: 0.45, roughness: 0.38 }), hierro = tl.mat({ color: '#3C4452', metalness: 0.3, roughness: 0.6 }), laton = tl.mat({ color: '#C99A4B', metalness: 0.6, roughness: 0.35 });
    tl.malla(tl.guardar(juntar([[cajita(4.6, 0.14, 2.6, 0.05), [0, 1.33, 0]], [new THREE.BoxGeometry(4.5, 1.24, 0.1), [0, 0.64, -1.18]], ...[-2.2, 2.2].map((x) => [cajita(0.14, 1.26, 2.4, 0.04), [x, 0.63, 0]]), [cajita(4.4, 0.14, 0.14, 0.04), [0, 0.09, 1.12]], [cajita(4.5, 0.24, 0.1, 0.04), [0, 1.17, 1.24]]])), acero, X, 0, 0, g);
    tl.malla(tl.guardar(new THREE.BoxGeometry(4.2, 1.1, 0.02)), tl.mat({ color: '#6B7688', roughness: 0.9 }), X, 0.68, -1.11, g);
    tl.malla(tl.guardar(juntar([-1.6, -1.15, 1.15, 1.6].map((x) => [new THREE.CylinderGeometry(0.085, 0.1, 0.12, 14), [x, 1.17, 1.33], [Math.PI / 2, 0, 0]]))), hierro, X, 0, 0, g);
    // quemador en torno, su tapa y el tubo con la boca del aire
    tl.malla(tl.guardar(torno([[0, 1.38], [0.92, 1.38], [1, 1.44], [1.02, 1.56], [0.94, 1.66], [0, 1.68]], LIVIANO ? 28 : 40)), laton, X, 0, 0, g);
    tl.malla(tl.guardar(torno([[0, 1.66], [0.74, 1.66], [0.78, 1.72], [0.7, 1.8], [0, 1.84]], LIVIANO ? 28 : 40)), hierro, X, 0, 0, g);
    tl.malla(tl.guardar(juntar([[manga([[-1.35, 0.7, 0.45], [-0.6, 0.7, 0.45], [-0.12, 0.76, 0.2], [0, 1, 0], [0, 1.4, 0]], 0.2, 10, 5)], [torno([[0.2, 0], [0.34, 0.3], [0.38, 0.32], [0.38, 0.36], [0.3, 0.36], [0.16, 0]], 20), [-1.33, 0.7, 0.45], [0, 0, Math.PI / 2]]])), laton, X, 0, 0, g);
    // la tapa que regula: se acerca a la boca y la cierra
    const tapa = tl.malla(tl.guardar(juntar([[new THREE.CylinderGeometry(0.42, 0.42, 0.07, 22), [0, 0, 0], [0, 0, Math.PI / 2]], [new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8), [-0.25, 0, 0], [0, 0, Math.PI / 2]]])), hierro, X - 1.8, 0.7, 0.45, g);
    // trébedes y olla con agua
    const brazos = [0, 1, 2, 3].flatMap((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a); return [[new THREE.BoxGeometry(1.35, 0.09, 0.11), [c * 1.15, BASE_OLLA - 0.06, s * 1.15], [0, -a, 0]], [new THREE.BoxGeometry(0.1, BASE_OLLA - 1.42, 0.11), [c * 1.78, (BASE_OLLA + 1.36) / 2, s * 1.1], [0, -a, 0]]]; });
    tl.malla(tl.guardar(juntar(brazos)), hierro, X, 0, 0, g);
    const olla = tl.mat({ color: '#B9C2CF', metalness: 0.55, roughness: 0.3 });
    tl.malla(tl.guardar(torno([[0, 0], [1.42, 0], [1.55, 0.1], [1.58, 1.36], [1.68, 1.42], [1.6, 1.47], [1.51, 1.38], [1.47, 0.16], [0, 0.1]], LIVIANO ? 28 : 40)), olla, X, BASE_OLLA, 0, g);
    tl.malla(tl.guardar(juntar([-1, 1].map((s) => [manga([[s * 1.55, 1.05, -0.35], [s * 2, 1.12, -0.2], [s * 2, 1.12, 0.2], [s * 1.55, 1.05, 0.35]], 0.075, 7, 3)]))), hierro, X, BASE_OLLA, 0, g);
    tl.malla(tl.guardar(new THREE.CircleGeometry(1.5, 32).rotateX(-Math.PI / 2)), tl.mat({ color: '#6FB4E8', roughness: 0.08, transparent: true, opacity: 0.88 }), X, BASE_OLLA + 1.12, 0, g);
    // el tizne: negro abajo y se va perdiendo hacia arriba, con el borde disparejo
    const geoT = torno([[0, -0.012], [1.44, -0.012], [1.57, 0.09], [1.585, 0.4], [1.595, 0.75], [1.6, 1.1]], 40), pT = geoT.attributes.position, col = new Float32Array(pT.count * 4);
    for (let i = 0; i < pT.count; i++) { const a = Math.atan2(pT.getZ(i), pT.getX(i)), y = Math.max(0, pT.getY(i)); col.set([0.012, 0.012, 0.016, Math.max(0, Math.min(1, 1.25 - y * (1.15 + 0.35 * Math.sin(a * 5) + 0.2 * Math.sin(a * 11))))], i * 4); }
    geoT.setAttribute('color', new THREE.BufferAttribute(col, 4));
    const negro = tl.mat({ color: '#FFFFFF', vertexColors: true, transparent: true, opacity: 0, roughness: 1, depthWrite: false }), tizne = tl.malla(tl.guardar(geoT), negro, X, BASE_OLLA, 0, g);

    /* ---------- lo que se mueve ---------- */
    const lugares = Array.from({ length: N_LLAMAS }, (_, i) => { const a = (i / N_LLAMAS) * Math.PI * 2; return [Math.cos(a) * 0.99, Math.sin(a) * 0.99, -a]; });
    const llamas = emisor(tl, { forma: 'llama', lugares, x: X, y: 1.56, alto: 0.58, r: 0.11, padre: g });
    const humos = [-1, 1].map((s) => emisor(tl, { forma: 'humo', max: LIVIANO ? 9 : 14, x: X + s * 1.75, y: BASE_OLLA + 0.1, ancho: 0.28, alto: 2.3, r: 0.24, tono: '#2B2D35', semilla: 9 + s, padre: g }));
    const vapor = emisor(tl, { forma: 'humo', max: LIVIANO ? 8 : 14, x: X, y: BASE_OLLA + 1.2, ancho: 0.9, alto: 1.5, r: 0.26, tono: '#B4D6F2', semilla: 21, padre: g });
    const hervor = emisor(tl, { forma: 'burbujas', max: LIVIANO ? 16 : 30, x: X, y: BASE_OLLA + 1.06, ancho: 1.3, alto: 0.12, r: 0.075, semilla: 4, padre: g });
    const aireB = copias(tl.guardar, new THREE.SphereGeometry(1, LIVIANO ? 6 : 8, LIVIANO ? 5 : 6), tl.mat({ color: '#3F8CFF', roughness: 0.3 }), 16, g), q = azar(31), entran = Array.from({ length: 16 }, () => [q(), q() - 0.5, q() - 0.5]);

    /* ---------- medidores ---------- */
    const sCO = sonda(tl, { que: 'co', nombre: 'CO en el aire', limite: { sobre: 0, peligro: 1 }, palabras: { bien: 'Sin CO', peligro: 'Peligro' }, x: -2.95, y: 0, z: 0.55, escala: 0.86, padre: g });
    const eT = escala(tl, { nombre: 'Demora en hervir', unidad: 'veces', min: 0, max: 3, d: 1, limite: { sobre: 1 }, palabras: { bien: 'Lo normal', cuidado: 'Más lento' }, x: 3.55, y: 0.06, z: 0.2, alto: 2.2, padre: g });
    const fH = escala(tl, { nombre: 'Hollín en la olla', unidad: 'de cada 100', min: 0, max: 100, limite: { sobre: 0, peligro: 50 }, palabras: { bien: 'Olla limpia', cuidado: 'Se tizna', peligro: 'Muy tiznada' }, alto: 0.01, padre: g });
    fH.g.visible = false; // el hollín ya se ve en la olla: aquí solo hace falta su número
    const medidores = [sCO, fH, eT];

    /* ---------- lupa, letreros y encuadre ---------- */
    const L = lupa(tl, { r: 3, desde: [0, 0, 0] }), pista = { lupa: false, ec: false };
    const tCO = tl.cartel('Sonda de CO', 0.4, -2.95, 2.08, 0.6, {}, g), tAire = tl.cartel('Entrada de aire', 0.4, X - 2.05, -0.36, 1.75, {}, g), tT = tl.cartel('Demora\nen hervir', 0.74, 3.45, 2.98, 0.3, {}, g);
    const tLupa = tl.cartel('Lo que pasa en la llama', 0.46, 0, 0, 0), tCuenta = tl.cartel('Entran', 0.46, 0, 0, 0), tEc = tl.cartel('CH₄ + 2 O₂ → CO₂ + 2 H₂O', 0.5, 0, 0, 0), tSobra = tl.cartel('Sobra', 0.4, 0, 0, 0);
    for (const s of [tCO, tAire, tT, tLupa, tCuenta, tEc, tSobra]) { const n = s.userData.lineas || 1; s.userData.minPx = 22.6 * n; s.userData.agranda = 2.6; } // letra de 13 px o más en todos los tamaños
    let alta = null, soloLupa = false;
    const caja = () => {
      const l = pista.lupa;
      if (soloLupa) return alta ? cajaDe(-3.4, 0.9, 3.4, 8.3, 0.6) : cajaDe(0.7, -3.95, 7.5, 3.95, 0.6);
      if (alta) return l ? cajaDe(-4.1, -4.9, 4.1, 8.3, 1.2) : cajaDe(-4.1, -4.9, 4.1, 0.9, 1.6);
      return l ? cajaDe(-8.4, -4.45, 7.5, 3.95, 1.2) : cajaDe(-8.4, -3.6, 0.2, 2.5, 1.6);
    };
    function colocar() {
      const a = esAlta(app); if (a === alta) return;
      const primera = alta === null; alta = a;
      g.position.set(a ? 0 : -4.1, a ? -4 : -2.6, 0);
      const lx = a ? 0 : 4.1, ly = a ? 4.55 : 0.15;
      L.desde([g.position.x + X, g.position.y + 1.95, 0.9]); L.mover(lx, ly, a ? 0.95 : 1); L.g.position.z = 1.8; // delante de la cocina: el rayo que las une pasa por detrás del vidrio
      const abajo = ly - (a ? 2.95 : 3.1);
      // de pie no hay lugar para todo debajo: el recuento sube y reemplaza al título
      tLupa.position.set(lx, ly + 3.4, 1.8); tCuenta.position.set(lx, a ? ly + 3.2 : abajo - 0.3, 1.8); tEc.position.set(lx, abajo - (a ? 0.32 : 0.82), 1.8); tSobra.position.set(lx, abajo - 1.26, 1.8); ver();
      if (!primera) app.cambiarEncuadre(caja());
    }

    /* ---------- estado ---------- */
    let e = estado(ATAJOS.mucho), tapaX = null, listo = false, retos = null;
    const probadas = new Set(), color = [new THREE.Color(), new THREE.Color()];
    const rep = reproductor({ pasos: PASOS_ENLACES, accion: { texto: 'Reaccionar', icono: IC.play } }), relato = relatoEnlaces({ decir: (t, ...r) => (t ? fin.decir(t, ...r) : fin.ocultar()) });
    const que = h('p', { class: 'ptxt' }), ecH = h('p', { class: 'ptxt km-ec' });
    const esc = { errores: ERRORES, poner: (a) => poner(a, true), foto: () => ({ aire: e.aire, llama: +e.macro.mezcla.toFixed(2), alto: +e.macro.alto.toFixed(2), hollin: e.macro.hollin, aguja: sCO.valor }) };
    const nota = notaDeError(esc);
    const capas = crearCapas({ alCambiar(v) {
      const antes = pista.lupa; pista.lupa = v.lupa; pista.ec = v.ecuacion; ver();
      if (antes !== v.lupa && alta !== null) app.cambiarEncuadre(caja());
    } }), bTodo = botonCapas(capas);
    function ver() { L.ver(pista.lupa); tLupa.visible = pista.lupa && !alta; tCuenta.visible = pista.lupa; tEc.visible = pista.ec; tSobra.visible = pista.ec && !alta && !!e.simbolos.sobra; /* de pie caía sobre la olla: ya está en el recuento */ ecH.hidden = !pista.ec; }
    const kDe = () => { const s = rep.estado(); return s.total ? s.t / s.total : 0; };
    function contarLupa() { const sale = kDe() > 0.5; tl.escribir(tCuenta, `${sale ? 'Salen' : 'Entran'}: ${contar(sale ? e.particulas.despues : e.particulas.antes)}${L.sobran ? ` (+${L.sobran} más)` : ''}`); }

    /** Lo único que cambia la escena. toca: lo hizo la persona (suma una capa) */
    function poner(aire, toca = false) {
      const fue = rep.estado(); e = estado(aire);
      const { mezcla, alto, puntas } = e.macro, m2 = Math.max(0, (mezcla - 0.7) / 0.3);
      for (const i of [0, 1]) color[i].copy(AZUL[i]).lerp(AMARILLA[i], Math.min(1, mezcla * 1.6)).lerp(NARANJA[i], m2);
      // en Alto contraste la forma también avisa: más alta y con las puntas disparejas
      llamas.llama({ alto: alto * (contraste && mezcla ? 1.12 : 1), puntas: contraste && mezcla ? Math.min(1, puntas + 0.35) : puntas * 0.7, ancho: 1 + 0.35 * mezcla, fuera: color[0], dentro: color[1] });
      negro.opacity = e.macro.hollin ? 0.45 + 0.55 * e.macro.hollin : 0; tizne.visible = e.macro.hollin > 0; tizne.scale.y = 0.45 + 0.6 * e.macro.hollin;
      sCO.poner(e.medidas.co); fH.poner(e.medidas.hollin); eT.poner(e.medidas.tiempo);
      L.receta(e.particulas);
      tl.escribir(tEc, e.simbolos.ecuacion); if (e.simbolos.sobra) tl.escribir(tSobra, e.simbolos.sobra);
      tl.escribir(tAire, e.aire >= 100 ? 'Entrada de aire abierta' : e.aire > 55 ? 'Entrada de aire a medias' : 'Entrada de aire casi cerrada');
      ponerTexto(que, frase(e)); ponerTexto(ecH, `${e.simbolos.ecuacion}${e.simbolos.sobra ? ` · ${e.simbolos.sobra}` : ''}`); nota.poner(e.error);
      kp.poner(e.aire); atajos.poner(atajoDe(e.aire));
      // si ya había reaccionado, queda a la vista el resultado nuevo: así se compara moviendo la perilla
      if (!fue.fin) rep.reiniciar();
      listo = false;
      // en el celular de pie, la frase espera a que la persona haga algo: al entrar, el lugar es para la escena
      relato.partir(toca || !(app.compacto() && esAlta(app)) ? `<b>${e.aire} % de aire.</b> ${frase(e)}` : '');
      if (toca) capas.avanzar(1);
      ver(); contarLupa(); app.despertar();
    }
    const kp = perilla({ etiqueta: 'Aire', nombre: 'Aire que entra', min: AIRE_MIN, max: AIRE_MAX, paso: PASO, valor: e.aire, texto: (v) => `${v} %`, menos: 'Menos aire', mas: 'Más aire', alCambiar: (v) => poner(v, true) });
    const atajos = segmentado([['mucho', 'Mucho'], ['poco', 'Poco'], ['casi', 'Muy poco']], 'mucho', (id) => poner(ATAJOS[id], true));
    const notaCasa = h('div'), casaM = h('div', { class: 'consigna km-casa' }), tab = tablero(medidores, 'Modelo: 100 % es el aire justo. CO y hollín, por cada 100 moléculas de metano que entran.');
    casaM.append(tab); notaCasa.append(nota.el); app.centro.append(casaM);
    zona.append(
      texto('Una <b>combustión</b> necesita combustible (aquí metano, el gas natural), <b>oxígeno</b> y calor para partir. Mueva la perilla y mire la llama, la olla y la sonda.'),
      seccion('Aire que entra', atajos), h('div', { 'data-dock': '' }, rep), bTodo, que, notaCasa, ecH,
      texto('Se libera energía porque formar los enlaces del CO₂ y del H₂O entrega más de la que cuesta romper los del combustible y del O₂. Con poco aire se forman menos de esos enlaces, y el agua demora más en hervir.'),
      texto('El <b>CO</b> no tiene color ni olor. El color de la llama es una pista; para estar seguros hay que <b>medirlo</b>. Por eso los artefactos a gas necesitan ventilación, mantención y un detector.'),
      texto('En una llama real los productos salen más mezclados que en este modelo. Desde 1986 hasta mayo de 2017, en Magallanes hubo 113 accidentes por monóxido de carbono, con 29 personas fallecidas (Ministerio de Salud, 2017).', 'suave'));
    zona.querySelectorAll('.psec').forEach((s) => { s.dataset.rotulo = ''; });

    /* ---------- retos ---------- */
    const pd = panelDerecho(app, 'Retos', { abierto: false, clase: 'pd-retos', icono: RETO, alCambiar(si) { if (si && !retos) abrirRetos(); } });
    function abrirRetos() {
      retos = tableroRetos(app, { retos: QUEMADOR, estado: () => e, verEnEscena(r, v, res) {
        if (app.compacto()) app.abrirHoja(false);
        // si la respuesta salió de un error, se ve lo que ese error provoca; si no, la situación del reto ya resuelta
        const id = !res.bien && r.nivel === 1 && res.id === 'falta-aire' ? estado(v.ver).error || 'poco-aire' : null;
        if (!id || !consecuencia(esc, id)) poner(v.ver, true);
        rep.fijar(1e6); capas.avanzar(2); ver(); contarLupa();
      } });
      pd.cuerpo.replaceChildren(retos.el);
    }

    /* ---------- celular: «Medir» e «Info» ---------- */
    const verLupa = (si) => { soloLupa = si; if (si) capas.avanzar(2); if (alta === null) colocar(); app.encuadrarLibre(caja(), v3(0, 0.14, 1), 1.04, { suave: true }); };
    app.atomos.poner({ titulo: 'Medir', nombre: 'Medir', icono: MEDIR, sinBarra: true, piezas: [[tab, casaM], [nota.el, notaCasa]], alAcomodar: () => kp.alojar(app), info: { titulo: 'Ver la lupa de cerca con la ecuación', alTocar: () => { app.cerrarHojas(); verLupa(!soloLupa); } } });
    kp.alojar(app);
    colocar(); poner(ATAJOS.mucho); capas.avisar(); ver();
    app.extra.vida = { parte: 'mechero', aire: () => atajoDe(e.aire) || e.aire, color: () => `#${color[0].getHexString()}`, t: () => rep.estado().t, estado: () => e, capas, foto: esc.foto, errar: (id) => consecuencia(esc, id), retos: () => retos, lupa: L, llamas, emisores: () => [llamas, ...humos, vapor, hervor] };
    return {
      caja, dir: v3(0, 0.2, 1),
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); colocar();
        const s = rep.actualizar(dt), k = s.total ? s.t / s.total : 0;
        relato.seguir(s);
        if (s.andando) capas.avanzar(1);
        L.poner(k); L.mirar(app.camera); if (pista.lupa) contarLupa();
        llamas.vivir(dt); fondo('llama', 0.4);
        humos.forEach((x) => x.vivir(dt, e.macro.humo)); vapor.vivir(dt, 0.35 + 0.65 * (e.macro.vapor - 0.35)); hervor.vivir(dt, e.macro.vapor);
        // la tapa y el aire que entra
        const c = (e.aire - AIRE_MIN) / (AIRE_MAX - AIRE_MIN), tx = X - 1.76 - 0.85 * c; tapaX = tapaX === null || menosMovimiento() ? tx : tapaX + (tx - tapaX) * Math.min(1, dt * 9); tapa.position.x = tapaX;
        const t = llamas.reloj * 0.5, n = Math.round(4 + 12 * c);
        aireB.poner((i) => { if (i >= n) return null; const f = (t + entran[i][0]) % 1, r = 0.62 * (1 - f) + 0.05; return [X - 2.25 + 0.75 * f, 0.7 + entran[i][1] * r * 2.2, 0.45 + 1.05 * (1 - f) ** 1.6 + entran[i][2] * r, 0.07]; });
        if (s.fin && !listo) {
          listo = true; capas.avanzar(2); probadas.add(e.completa);
          if (probadas.size >= 2) fin.preguntar('completa');
        }
      },
      salir() { kp.quitar(app); app.atomos.quitar(); casaM.remove(); if (retos) retos.quitar(); quitarPanelDer(app); },
    };
  };
}
