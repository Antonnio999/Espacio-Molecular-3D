// C1 · La mesa de equilibrio de cargas (1.7.0, OA 19), para «Fábrica de compuestos». Parte en un salero que se acerca hasta ver su red. Después, cationes y
// aniones van a dos bandejas: la mesa se inclina hacia donde sobra carga y solo se nivela cuando suma 0. Ahí los iones forman la red, el marco de
// los iones de varios átomos pasa a ser el paréntesis y aparece la muestra real. Todo sale de mesa_calc.js. Usa el kit de 1.° medio (kit_*.js).
import * as THREE from 'three';
import { h, boton, panelDerecho, quitarPanelDer, menosMovimiento } from '../../ui.js';
import { flecha, ponerFlecha } from '../../graficos.js';
import { copias, cristales, envase, juntar, sombras } from '../../piezas.js';
import { LIVIANO } from '../../dispositivo.js';
import { liberarGrupo } from '../comun.js';
import { cajaDe, esAlta, esBaja, v3 } from './taller.js';
import { enTramo } from './reac_comun.js';
import { rotulo, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { radioMol, textoCarga, fuerza } from './nom_comun.js';
import { geoIon, NOMBRE_FORMA } from './nom_geometria.js';
import { combinarIones } from './nomenclatura_calc.js';
import { mesa, surcos, posicion, redDe, fraseParentesis, leido, GIRO } from './mesa_calc.js';
import { diorama, fondoDe } from './kit_diorama.js';
import { sonda, escala, tablero } from './kit_medidor.js';
import { lupa } from './kit_lupa.js';
import { lotes } from './kit_red.js';
import { consecuencia, notaDeError } from './kit_errores.js';
import { tableroRetos, RETO } from './kit_retos.js';
import { MESA } from './retos_m1.js';

// Regla 4: cada error se ve en la mesa
export const ERRORES = {
  inclinada: { nombre: 'La carga no suma 0', efecto: (e) => e.montar({ cat: 'Al3', an: 'O', nC: 1, nA: 1 }), seVe: 'La mesa se inclina, los iones resbalan y no se forma la red.', explica: 'Sobra carga de un lado: todavía hay iones que atraer.', corrige: 'Agregue del ion que tiene menos bloques.' },
  'mismo-signo': { nombre: 'Cargas del mismo signo', efecto: (e) => e.montar({ cat: 'Na1', an: 'Cl', nC: 3, nA: 0 }), seVe: 'Los iones se alejan entre ellos.', explica: 'Las cargas de igual signo se repelen: solos no forman una red.', corrige: 'Ponga también iones del signo contrario.' },
  'sin-simplificar': { nombre: 'Se puede simplificar', efecto: (e) => e.montar({ cat: 'Ca2', an: 'O', nC: 2, nA: 2 }), seVe: 'La mesa queda nivelada, pero los iones repetidos se levantan.', explica: 'La fórmula dice la proporción más simple: Ca₂O₂ es dos veces CaO.', corrige: 'Saque los repetidos de los dos lados.' },
  'sin-parentesis': { nombre: 'Falta el paréntesis', efecto: (e) => e.montar({ cat: 'Ca2', an: 'OH', nC: 1, nA: 1, escrita: 'CaOH₂' }), seVe: 'El segundo bloque queda abierto y sin su oxígeno, y la red no se forma.', explica: 'Sin paréntesis, el número de abajo multiplica solo al átomo que tiene al lado.', corrige: 'Encierre el ion completo y deje el número afuera: Ca(OH)₂.' },
  'se-deshace': { nombre: 'Estos dos se deshacen', efecto: (e) => e.montar({ cat: 'NH4', an: 'OH', nC: 1, nA: 1 }), seVe: 'Un H⁺ pasa del NH₄⁺ al OH⁻: quedan NH₃ y H₂O.', explica: 'No existe un «hidróxido de amonio» aislado: es amoníaco disuelto en agua.', corrige: 'Cambie uno de los dos iones.' },
  'no-se-forma': { nombre: 'Esa pareja no se arma', efecto: (e) => e.montar({ cat: 'NH4', an: 'O', nC: 2, nA: 1 }), seVe: 'La mesa se nivela, pero la red no aparece.', explica: 'Que la carga sume 0 es necesario, pero no siempre alcanza para formar un compuesto.', corrige: 'Elija otra pareja.' },
};

const ANCHO = 3.9, CENTRO = 2.3, MAX_A = LIVIANO ? 60 : 100, DUR = 2.6, E0 = 1.55;

// El marco de un ion de varios átomos: dos mitades que, al curvarse (k de 0 a 1), son los dos paréntesis
const M = 12;
const puntoMarco = (s, w, a, k) => {
  const L = 2 * w + 2 * a, d = s * L, [x, y] = d < w ? [-d, a] : d < w + 2 * a ? [-w, a - (d - w)] : [-(L - d), -a], t = Math.PI * s;
  return [x + (-w + 0.3 * a * (1 - Math.sin(t)) - x) * k, y + (a * 1.06 * Math.cos(t) - y) * k];
};

/** mesaDeCargas(app, tl, { alPedir }) → la escena. alPedir(receta): la página cambia los iones cuando lo pide un reto o un error */
export function mesaDeCargas(app, tl, { capas, alPedir, estado }) {
  const g = new THREE.Group(), gm = new THREE.Group(), gs = new THREE.Group(), flechas = new THREE.Group(), [, tinta] = fondoDe(); tl.raiz.add(g); g.add(gm, gs, flechas);

  /* ---------- la mesa: base, apoyo, tabla con surcos y los bloques de carga ---------- */
  const Y_BASE = -1.12;
  diorama(tl, { ancho: 8.9, fondo: 2.9, capas: [[0.14, '#D9C3A0'], [0.2, '#8C97A8']], y: Y_BASE, apoyos: [[0, 0, 1, 0.9]], padre: gm });
  tl.malla(tl.guardar(new THREE.CylinderGeometry(0.1, 0.62, -Y_BASE - 0.1, 4, 1).rotateY(Math.PI / 4)), tl.mat({ color: '#5B667A', roughness: 0.5, flatShading: true }), 0, Y_BASE / 2 - 0.05, -0.1, gm);
  const tabla = new THREE.Group(); gm.add(tabla);
  tl.malla(tl.guardar(new THREE.BoxGeometry(8.7, 0.16, 2.1)), tl.mat({ color: '#CDB08A', roughness: 0.6 }), 0, -0.1, -0.25, tabla);
  const hacer = (n) => Array.from({ length: n }, () => new THREE.Object3D()), caja = new THREE.BoxGeometry(1, 1, 1);
  const casillas = copias(tl.guardar, caja, tl.mat({ color: '#EEF2F8', roughness: 0.7 }), 18, tabla), oC = hacer(18);
  // + y − también por forma: el bloque + tiene un diente y el − un hueco donde calza
  const b = (w, a, x, y) => [new THREE.BoxGeometry(w, a, 1), [x, y, 0]];
  const mas = copias(tl.guardar, juntar([b(0.8, 0.92, -0.1, 0), b(0.2, 0.4, 0.4, 0)]), tl.mat({ color: '#D9363E', roughness: 0.5 }), 56, gm), menos = copias(tl.guardar, juntar([b(0.8, 0.92, 0.1, 0), b(0.2, 0.26, -0.4, 0.33), b(0.2, 0.26, -0.4, -0.33)]), tl.mat({ color: '#2563EB', roughness: 0.5 }), 40, gm), oB = [hacer(56), hacer(40)];
  const carga = [[], []], poderCarga = (l, i) => (carga[l][i] = carga[l][i] || rotulo(tl, '+1', 0, 0, { padre: gm, prio: 1, alto: 0.44, extra: l ? COLOR_FUERTE : COLOR_ROJO }));
  const cuenta = [-1, 1].map((s) => rotulo(tl, ' ', s * CENTRO, -0.62, { z: 1.35, padre: gm, prio: 2, alto: 0.5, extra: s < 0 ? COLOR_ROJO : COLOR_FUERTE }));

  /* ---------- medidores ---------- */
  const signo = (v) => (v ? textoCarga(v) : '0'), oculto = (o) => { const m = escala(tl, { alto: 0.01, padre: gm, min: 0, max: 12, texto: signo, ...o }); m.g.visible = false; return m; };
  const mC = oculto({ nombre: 'Carga de los cationes' }), mA = oculto({ nombre: 'Carga de los aniones', texto: (v) => signo(-v) }), mT = sonda(tl, { nombre: 'Carga total', unidad: '', min: -8, max: 8, d: 0, texto: signo, limite: { sobre: 0, bajo: 0 }, palabras: { bien: 'Nivelada', cuidado: 'Inclinada' }, y: Y_BASE, z: 1.02, escala: 0.62, padre: gm });
  const medidores = [mC, mT, mA], tab = tablero(medidores, 'Cada bloque es una carga. El de + tiene un diente; el de −, un hueco.'), casaM = h('div', { class: 'consigna km-casa' }, tab); app.centro.append(casaM);

  /* ---------- el sólido: salero, muestra y su red ---------- */
  diorama(tl, { ancho: 4.7, fondo: 2.2, capas: [[0.16, '#E9E2D4'], [0.3, '#8C97A8']], padre: gs });
  const sS = new THREE.Group(), sM = new THREE.Group(); gs.add(sS, sM); sombras(tl, 0, [[-1.3, 0, 0.6, 0.5]], sS); sombras(tl, 0, [[0.75, 0.15, 0.9, 0.6]], sM);
  const salero = new THREE.Group(); salero.position.set(-1.45, 0, 0); gs.add(salero);
  envase(tl, { forma: 'frasco', r: 0.5, alto: 1.25, contenido: { color: '#FFFFFF', opacidad: 1, nivel: 0.62, solido: true }, tapa: '#8C97A8', etiqueta: null, padre: salero });
  let tipoM = ''; const montones = {}, monton = (t) => (montones[t] = montones[t] || cristales(tl, { tipo: t, n: LIVIANO ? 26 : 46, color: '#FFFFFF', semilla: 3, padre: gs }));
  const cubo = tl.malla(tl.guardar(new THREE.BoxGeometry(1, 1, 1)), tl.mat({ color: '#CFE4FF', transparent: true, opacity: 0.2, roughness: 0.1, depthWrite: false }), 0, 0, 0, g);
  const tM = rotulo(tl, 'Sal de mesa', 0, -0.72, { z: 1.2, padre: gs, prio: 2 }), tR = rotulo(tl, ' ', 0, 0, { z: 1, padre: g, prio: 1, alto: 0.46 }), tF = rotulo(tl, ' ', 0, 0, { z: 1, padre: g, prio: 3, alto: 0.5 });
  let L = null; const conLupa = () => { if (!L) { L = lupa(tl, { r: 1.95, receta: { antes: [['nh4', 2], ['oh', 2]], despues: [['nh3', 2], ['h2o', 2]], suelta: true }, padre: g }); L.mover(cR[0], cR[1]); L.g.scale.setScalar(rR / 2); L.g.position.z = 0.7; } return L; };

  /* ---------- fórmula dibujada: un ion de cada uno, su marco y sus números ---------- */
  const marcos = copias(tl.guardar, caja, tl.basico({ color: tinta, toneMapped: false }), 3 * 2 * M + 64, g), oM = hacer(3 * 2 * M + 64), cifra = [0, 1].map(() => rotulo(tl, '2', 0, 0, { z: 0.6, padre: g, prio: 3, alto: 0.72 }));
  const atomos = lotes(tl, g);

  let nF = 0, alta = null, baja = false, sala = false, pM = [0, 0], pF = [0, 0], cR = [0, 0], rR = 2, vista = 'sal', conFuerzas = false, soloSolido = false;
  let E = null, escrita = '', F = [[], []], giro = 0, meta = 0, k = 0, tSal = 0, red = null, eRed = 1, slots = [], sucia = true, movio = true, prisa = false; // prisa: el Modo docente pide el final de una vez
  const pos0 = new THREE.Vector3(), cua0 = new THREE.Quaternion();

  // Tres repartos: ancho; de pie, uno sobre otro; y acostado, uno al lado del otro (hay poco alto). La sal sola siempre va al centro y grande
  function colocar() {
    const a = esAlta(app), q = !a && esBaja(app), d = a && app.raiz.classList.contains('docente'); if (a === alta && q === baja && d === sala) return;
    alta = a; baja = q; sala = d; if (E) poner(E, { escrita }); app.cambiarEncuadre(caja3());
  }
  function lugares() {
    const s = esSal();
    pM = alta ? [0, -3.1] : baja ? [-5.2, -1.6] : [-3, -1.75]; pF = alta ? [0, 1.25] : baja ? [1.75, 0.95] : [-3, 2.35];
    cR = alta ? (s ? [0, 5.2] : [2.15, 4.95]) : baja && !s ? [6.3, 0] : [4.75, 1.55]; rR = alta ? (s ? 2.9 : 1.75) : 2;
    const pS = alta ? (s ? [0, 1.5] : [-2.1, 4.5]) : baja && !s ? [1.75, -1.95] : [4.75, -2.1];
    gm.position.set(pM[0], pM[1], 0); gs.position.set(pS[0], pS[1], 0); gs.scale.setScalar(alta && !s ? 0.8 : 1);
    tF.position.set(pF[0], pF[1] + (sala ? 1.35 : alta ? 1.12 : 1.22), 0.8); tR.position.set(alta ? 0 : cR[0] + (baja && !s ? 0.75 : 0), baja && !s ? cR[1] - rR - 0.5 : cR[1] + rR + (alta ? 0.3 : 0.25), 0.9); if (L) { L.mover(cR[0], cR[1]); L.g.scale.setScalar(rR / 2); }
  }
  const conMesa = () => capas.ver().lupa;
  const caja3 = () => {
    if (esSal() && !conMesa()) return alta ? cajaDe(-3.5, 0.4, 3.5, 8.6, 1) : cajaDe(1.5, baja ? -3.7 : -3.35, 7.5, 4, 1);
    if (soloSolido) return alta ? cajaDe(-4.3, 3, 4.3, 7.2, 1) : baja ? cajaDe(-0.7, -3.3, 9, 2.6, 1) : cajaDe(1.5, -3.35, 7.5, 4, 1);
    return alta ? cajaDe(-4.35, -4.75, 4.35, 7.2, 1) : baja ? cajaDe(-9.7, -3.3, 9, 2.7, 1) : cajaDe(-7.45, -3.35, 7.1, 4, 1);
  };
  // lo que de verdad ocupa un ion, para que llene su marco y quede al medio
  const medidas = new Map(), mide = (ion) => {
    if (!medidas.has(ion.tx)) { const g = geoIon(ion), r = (s) => (g.poli ? radioMol(s) : g.r), l = (c, q) => Math[q < 0 ? 'min' : 'max'](...g.at.map((x) => x[c] + q * r(x[0]))), [x0, x1, y0, y1] = [l(1, -1), l(1, 1), l(2, -1), l(2, 1)]; medidas.set(ion.tx, { geo: g, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: (x1 - x0) / 2, a: (y1 - y0) / 2 }); }
    return medidas.get(ion.tx);
  };

  /* ---------- acomodar los iones en sus surcos ---------- */
  function repartir() {
    const J = E.justa; let c = 0;
    [[E.cat, E.nC], [E.an, E.nA]].forEach(([ion, n], l) => {
      const sg = l ? 1 : -1, d = mide(ion), { geo } = d, q = Math.abs(ion.carga), [col, fil] = surcos(n, alta), celda = Math.min(ANCHO / col, 1.95), u = Math.min(0.25, celda * 0.15), e = Math.min((0.42 * celda) / d.w, geo.poli ? 0.9 : E0, (3.3 / fil - u * q - 0.2) / (2 * d.a)), alto = u * q + 2 * d.a * e + 0.2;
      for (let i = 0; i < col * fil; i++) { const o = oC[c++], f = Math.floor(i / col); o.visible = true; o.position.set(sg * CENTRO + ((i % col) - (col - 1) / 2) * celda, (f * alto) / 2, 0.2 - f * 0.62); o.scale.set(celda * 0.94, f * alto + 0.05, f ? 0.6 : 0.95); }
      const V = F[l]; while (V.length > n) V.pop();
      for (let i = 0; i < n; i++) {
        const f = Math.floor(i / col), aparte = E.error === 'mismo-signo' ? ((i % col) - (col - 1) / 2) * celda * 0.16 : 0, x = sg * CENTRO + ((i % col) - (col - 1) / 2) * celda + aparte, y = f * alto + (E.error === 'sin-simplificar' && i >= J[l] ? 0.42 : 0), z = 0.2 - f * 0.62;
        const nuevo = !V[i], p = V[i] = V[i] || { x, y: y + 2.4, z, e }; Object.assign(p, { geo, d, tx: x, ty: y, tz: z, te: e, u, q, w: celda * 0.66, l }); if (nuevo && menosMovimiento()) { p.y = y; }
      }
    });
    for (; c < oC.length; c++) oC[c].visible = false; casillas.seguir(oC);
  }
  /** de la tabla inclinada a la escena */
  const enMesa = (x, y) => { const c = Math.cos(giro), s = Math.sin(giro); return [pM[0] + x * c - y * s, pM[1] + x * s + y * c]; };
  const centroDe = (p, dx = p.d.cx, dy = p.d.cy) => [...enMesa(p.x - dx * p.e, p.y + p.u * p.q + (p.geo.poli ? 0.1 : 0) + (p.d.a - dy) * p.e), p.z];

  /* ---------- la fórmula dibujada ---------- */
  function armarFormula() {
    slots = []; const mal = E.error === null ? '' : escrita, L0 = E.lista || mal ? [[E.cat, E.nC], [E.an, E.nA]] : [];
    let x = 0;
    L0.forEach(([ion, n], l) => {
      const d = mide(ion), { geo } = d, e = geo.poli ? Math.min(0.85 / d.w, 0.72 / d.a, 1) : Math.min(0.62, geo.R * 1.15) / geo.R, w = d.w * e + (geo.poli ? 0.14 : 0), a = geo.poli ? d.a * e + 0.14 : 0, otra = mal && n < E.justa[l] && geo.poli;
      x += w; slots.push({ l, n: otra ? 1 : n, geo, d, e, x, w, a, marco: geo.poli }); x += w;
      if (otra) { x += 0.3 + w; slots.push({ l, n: 1, geo: { ...geo, at: geo.at.slice(1), b: [] }, d, e, x, w, a, marco: true, abierta: true }); x += w * 0.6; } else if (n > 1) x += 0.5;
      x += 0.26;
    });
    slots.forEach((s) => { s.x -= (x - 0.26) / 2; });
    const falta = mal && slots.some((s) => s.abierta) ? (E.an.poli ? E.an : E.cat) : null;
    tl.escribir(tF, falta ? `${mal}: ${leido(mal)}.\nAl 2.º bloque le falta ${geoIon(falta).at[0][0]}` : E.lista ? fraseParentesis(E).replace(': ', sala ? ':\n' : ': ') || ' ' : ' '); tF.userData.minPx = falta || sala ? 46 : 23;
  }

  /* ---------- la muestra y la red ---------- */
  const esSal = () => vista === 'sal';
  const SAL = combinarIones('Na1', 'Cl');
  function armarSolido() {
    const r = esSal() ? SAL : E.lista ? E.r : null, m = esSal() ? { tipo: 'cubo', color: '#FFFFFF' } : E.macro.muestra, sal = r && r.c.formula === 'NaCl';
    red = r && redDe(r, MAX_A); if (red && conFuerzas && !sal) red = red.filter((i) => i.eje); // con las fuerzas, solo el grupo del medio y de cerca
    salero.visible = !!sal;
    if (red) { const lim = (c, s) => Math.max(...red.map((i) => Math.abs(i[c]) + i.geo.R * s)); eRed = Math.min(rR / lim('x', 1), (rR - 0.1) / lim('y', 1), rR * 0.48); }
    tipoM = m ? m.tipo : ''; if (m) monton(m.tipo).mat.color.set(m.color); sS.visible = !!sal; sM.visible = !!m;
    tl.escribir(tM, sal ? 'Sal de mesa' : m ? `${m.dice}${m.rotulo ? `\n${m.rotulo}` : ''}` : r ? 'Sólido' : E.error && E.error !== 'inclinada' ? 'No cristaliza' : 'Todavía no cristaliza'); const dos = !sal && m && m.rotulo; tM.userData.minPx = dos ? 48 : 23; tM.userData.agranda = 2.6; tM.position.y = (dos ? -0.98 : -0.74) - (alta ? 0.36 : 0);
    const poli = r && [r.an, r.cat].find((i) => i.poli), corto = alta || baja, f = !corto && poli && poli.tipo === 'oxo' ? ` (${NOMBRE_FORMA[geoIon(poli).forma]})` : '';
    tl.escribir(tR, sal ? 'Cada Na⁺ toca 6 Cl⁻' : E.error === 'se-deshace' && !esSal() ? 'NH₄⁺ + OH⁻ → NH₃ + H₂O' : r && conFuerzas ? '+ y − se atraen' : poli ? `${poli.tx}: enlaces covalentes${f}` : r ? `La red se repite${corto ? '' : ' en todas direcciones'}` : ' ');
  }
  const sinFlechas = () => { liberarGrupo(app, flechas); flechas.clear(); g.add(flechas); }; // liberarGrupo también lo saca de la escena
  function armarFlechas() {
    sinFlechas(); nF = 0; if (!E) return;
    const pares = [], de = (o, i) => ({ p: v3(...o), q: i.q, R: i.R });
    if ((conFuerzas || E.error === 'mismo-signo') && !esSal() && !E.lista) {
      const [c, a] = F.map((V, l) => V.map((p) => { const t = { ...p, x: p.tx, y: p.ty, e: p.te }; return de(centroDe(t), { q: l ? -p.q : p.q, R: p.geo.R * p.te }); }));
      if (conFuerzas) for (let i = 0; i < Math.min(c.length, a.length, 2); i++) pares.push([c.at(-1 - i), a[i]]);
      for (const V of [c, a]) for (let i = 1; i < Math.min(V.length, 4); i++) if (Math.abs(V[i].p.y - V[i - 1].p.y) < 0.6) pares.push([V[i - 1], V[i]]);
    } else if (conFuerzas && red) { // en la red van a su escala: dos que se atraen se apuntan una a la otra, sin cruzarse
      const G = new THREE.Group(), I = red.filter((i) => i.eje && i.z >= -0.01).map((i) => de([i.x, i.y, i.z], { q: i.esCat ? 1 : -1, R: i.geo.R })), T = []; G.position.set(cR[0], cR[1], 0); G.scale.setScalar(eRed); flechas.add(G);
      I.forEach((x, i) => I.slice(i + 1).forEach((y) => { if (Math.abs(x.p.z - y.p.z) < 0.01) T.push([x, y, x.p.distanceTo(y.p)]); })); T.sort((x, y) => x[2] - y[2]);
      const iguales = T.filter(([x, y]) => x.q * y.q > 0).slice(0, 1), opuestos = T.filter(([x, y]) => x.q * y.q < 0).slice(0, 4); nF = iguales.length + opuestos.length;
      for (const [x, y] of iguales) fuerza(G, x.p, y.p, x.q, y.q, { rA: x.R, rB: y.R });
      for (const [x, y] of opuestos) for (const [a, b] of [[x.p, y.p], [y.p, x.p]]) { const f = flecha('#15803D', 0.07), en = (q) => a.clone().lerp(b, q).setZ(a.z + Math.max(x.R, y.R) + 0.1); G.add(f); ponerFlecha(f, en(0.06), en(0.47)); }
    }
    for (const [x, y] of pares) { fuerza(flechas, x.p, y.p, x.q, y.q, { rA: x.R, rB: y.R }); nF++; }
  }

  /** Lo que hay sobre la mesa. escrita: una fórmula mal escrita, que se dibuja al pie de la letra */
  function poner(e, { escrita: t = '', de = vista } = {}) {
    const otra = !E || e.r !== E.r && (e.simbolos.formula !== E.simbolos.formula || e.error !== E.error) || de !== vista;
    E = e; escrita = t; vista = de;
    if (otra) { k = 0; if (esSal()) tSal = 0; }
    if (!esSal() || capas.todo) meta = posicion(E.medidas.neta, menosMovimiento()) * GIRO;
    lugares(); repartir(); armarFormula(); armarSolido(); sucia = movio = true;
    const { mas: p, menos: q, neta } = E.medidas, s = esSal();
    mC.poner(s ? 1 : p); mA.poner(s ? 1 : q); mT.poner(s ? 0 : neta); mC.decir(s ? 'Un Na⁺' : `${E.nC} ${E.cat.tx}`); mA.decir(s ? 'Un Cl⁻' : `${E.nA} ${E.an.tx}`);
    mT.decir(s ? '✔ Sal neutra' : !E.nC && !E.nA ? 'Mesa vacía' : neta ? `▲ Sobra ${neta > 0 ? '+' : '−'}` : '✔ Nivelada');
    [[E.cat, E.nC], [E.an, E.nA]].forEach(([ion, n], l) => tl.escribir(cuenta[l], n ? `${n} ${ion.tx}` : ' '));
    nota.poner(s ? null : escrita ? 'sin-parentesis' : E.error); ver(); app.despertar();
  }
  function ver() { const m = conMesa(); gm.visible = m; tF.visible = m && !esSal(); sucia = true; }

  /* ---------- errores y retos ---------- */
  const esc = { errores: ERRORES, montar: (r) => alPedir(r), foto: () => ({ giro: +meta.toFixed(3), cationes: E.nC, aniones: E.nA, red: !!red && !esSal(), bloques: slots.length, lupa: E.error === 'se-deshace' }) }, nota = notaDeError(esc);
  // en el celular la hoja se apoyaba sobre el aviso de «Verlo en la escena» y bajaba 58 px al borrarse: el casillero se corría bajo el dedo
  let retos = null;
  const pd = panelDerecho(app, 'Retos', { abierto: false, clase: 'pd-retos', icono: RETO, alCambiar(si) { if (si && app.compacto()) app.anuncio.quitarAviso(); if (si && !retos) abrirRetos(); } });
  pd.cuerpo.append(boton('Hacer un reto', () => { abrirRetos(); }, 'primario'));
  function abrirRetos() {
    retos = tableroRetos(app, { retos: MESA, estado, verEnEscena(r, v, res) {
      if (app.compacto()) app.abrirHoja(false);
      const id = res.bien ? '' : res.id;
      if (id === 'sin-parentesis') alPedir({ ...v.ver, ...(v.e.an.poli && v.nA > 1 ? { nA: 1 } : { nC: 1 }), escrita: v.mal }); else if (id === 'carga-sin-sumar' && v.nC + v.nA > 2) alPedir({ ...v.ver, nC: 1, nA: 1 }); else alPedir(v.ver);
    } });
    pd.cuerpo.replaceChildren(retos.el);
  }

  const iones = [];
  function dibujar() {
    iones.length = 0;
    const kM = esSal() ? 0 : k, sale = enTramo(kM, 0.02, 0.34), m = conMesa();
    // los que están sobre la mesa, con sus bloques
    const B = [0, 0]; let nM = 0;
    F.forEach((V, l) => V.forEach((p, i) => {
      if (m) { const [x, y, z] = centroDe(p); iones.push({ geo: p.geo, x, y, z, e: p.e, a: giro, letra: true });
        // los átomos de un ion de varios átomos van juntos, dentro de su marco
        if (p.geo.poli) { const [X, Y] = centroDe(p, 0, 0), W = p.d.w * p.e + 0.08, A = p.d.a * p.e + 0.08, c = Math.cos(giro), s = Math.sin(giro); for (const [dx, dy, w, a] of [[-W, 0, 0.04, 2 * A], [W, 0, 0.04, 2 * A], [0, -A, 2 * W, 0.04], [0, A, 2 * W, 0.04]]) { const q = oM[nM++]; q.visible = true; q.position.set(X + dx * c - dy * s, Y + dx * s + dy * c, z); q.rotation.z = giro; q.scale.set(w, a, 0.05); } } }
      for (let j = 0; j < p.q && B[l] < oB[l].length; j++) { const o = oB[l][B[l]++], [x, y] = enMesa(p.x, p.y + p.u * (j + 0.5)); o.visible = true; o.position.set(x - pM[0], y - pM[1], p.z); o.rotation.z = giro; o.scale.set(p.w, p.u, 0.5); }
      const t = poderCarga(l, i), [x, y] = enMesa(p.x, p.y + Math.max(0.24, (p.u * p.q) / 2)); tl.escribir(t, textoCarga(l ? -p.q : p.q)); t.visible = true; t.position.set(x - pM[0], y - pM[1], p.z + 0.4);
    }));
    carga.forEach((C, l) => C.forEach((t, i) => { if (i >= F[l].length) t.visible = false; }));
    [mas, menos].forEach((c, l) => { oB[l].forEach((o, i) => { if (i >= B[l]) o.visible = false; }); c.seguir(oB[l]); });
    // la fórmula: un ion de cada bandeja sube y se ordena; el marco se borra o se vuelve paréntesis
    const kF = escrita ? 1 : sale, cierra = enTramo(kM, 0.42, 0.72), baja2 = enTramo(kM, 0.5, 0.8);
    const hay = m && !esSal() && (E.lista || escrita);
    if (hay) for (const s of slots) {
      const p = F[s.l][0]; if (!p) continue; const o = centroDe(p), x = pF[0] + s.x, xi = x - s.d.cx * s.e, yi = pF[1] - s.d.cy * s.e, mezcla = (a, c) => a + (c - a) * kF;
      if (kF > 0.01) iones.push({ geo: s.geo, x: mezcla(o[0], xi), y: mezcla(o[1], yi), z: mezcla(o[2], 0.5), e: mezcla(p.e, s.e), letra: true });
      if (s.marco && kF > 0.97) {
        const dobla = s.n > 1 ? cierra : 0, borra = s.n > 1 || escrita ? 1 : 1 - cierra, grueso = (0.055 + 0.03 * dobla) * borra;
        if (borra > 0.02) for (const lado of s.abierta ? [-1] : [-1, 1]) for (let i = 0; i < M; i++) {
          const a = puntoMarco(i / M, s.w, s.a, dobla), c = puntoMarco((i + 1) / M, s.w, s.a, dobla), q = oM[nM++], dx = (c[0] - a[0]) * -lado, dy = c[1] - a[1];
          q.visible = true; q.position.set(x - lado * (a[0] + c[0]) / 2, pF[1] + (a[1] + c[1]) / 2, 0.5); q.rotation.z = Math.atan2(dy, dx); q.scale.set(Math.hypot(dx, dy) + grueso * 0.6, grueso, 0.06);
        }
      }
    }
    oM.forEach((o, i) => { if (i >= nM) o.visible = false; }); marcos.seguir(oM);
    // el número de surcos llenos baja a la derecha del ion: es el subíndice
    cifra.forEach((t, l) => {
      const s = slots.find((q) => q.l === l), v = hay && !escrita && s && s.n > 1 && baja2 > 0.01; t.visible = !!v; if (!v) return;
      tl.escribir(t, String(s.n)); const x = pF[0] + s.x + s.w + 0.26, y = pF[1] - (s.a || 0.5), x0 = pM[0] + (l ? 1 : -1) * CENTRO - 0.3, y0 = pM[1] - 0.62; t.position.set(x0 + (x - x0) * baja2, y0 + (y - y0) * baja2, 1.35 - 0.6 * baja2);
    });
    // la red: crece desde el centro
    const sal = esSal() || (E.lista && E.simbolos.formula === 'NaCl'), kS = esSal() ? tSal : kM, kR = esSal() ? 1 : enTramo(kM, 0.4, 1), acerca = esSal() ? enTramo(kS, 0.35, 0.95) : 1;
    if (red) {
      const lejos = Math.max(...red.map((i) => Math.hypot(i.x, i.y, i.z))) || 1, desde = [gs.position.x + 0.5 * gs.scale.x, gs.position.y + 0.25];
      for (const i of red) { const n = enTramo(kR, 0.75 * (Math.hypot(i.x, i.y, i.z) / lejos), 0.25 + 0.75 * (Math.hypot(i.x, i.y, i.z) / lejos)) * acerca; if (n > 0.02) iones.push({ geo: i.geo, x: desde[0] + (cR[0] - desde[0]) * acerca + i.x * eRed * acerca, y: desde[1] + (cR[1] - desde[1]) * acerca + i.y * eRed * acerca, z: i.z * eRed * acerca, e: eRed * n, letra: i.eje && acerca > 0.5 }); }
      if (sal) { const t = (Math.max(...red.map((i) => i.x + i.geo.R)) * 2.06 * eRed) * (esSal() ? Math.max(0.05, acerca) : kR); cubo.scale.setScalar(Math.max(0.01, t)); cubo.position.set(desde[0] + (cR[0] - desde[0]) * acerca, desde[1] + (cR[1] - desde[1]) * acerca, 0); }
    }
    cubo.visible = !!(red && sal) && kR > 0.05;
    // la muestra y el salero
    const vierte = esSal() ? enTramo(kS, 0, 0.16) * (1 - enTramo(kS, 0.3, 0.42)) : 0, cae = esSal() ? enTramo(kS, 0.1, 0.34) : enTramo(kM, 0.5, 0.85);
    salero.rotation.z = -1.9 * vierte; salero.position.set(-1.45 + 0.35 * vierte, 0.95 * vierte, 0);
    for (const t in montones) montones[t].poner((i) => { if (t !== tipoM) return null; const n = LIVIANO ? 26 : 46, f = Math.sqrt((i + 0.5) / n), a = i * 2.4, q = enTramo(cae, (0.7 * i) / n, 0.3 + (0.7 * i) / n); return q < 0.01 ? null : [0.75 + 0.95 * f * Math.cos(a), 0.1 + 0.3 * (1 - f) + 0.9 * (1 - q), 0.15 + 0.5 * f * Math.sin(a), (t === 'prisma' ? 0.19 : 0.13) * (0.8 + 0.4 * ((i * 7) % 5) / 5)]; });
    tR.visible = (!!red || E.error === 'se-deshace') && (esSal() ? acerca > 0.9 : kM > 0.8);
    const deshace = !esSal() && E.error === 'se-deshace'; if (deshace) conLupa().poner(enTramo(kM, 0.15, 0.9)); if (L) L.ver(deshace);
    flechas.visible = conMesa() || esSal();
    atomos.poner(iones, app.camera);
  }

  return {
    piezas: [[tab, casaM], [nota.el, null]], nota: nota.el, esc, errar: (id) => consecuencia(esc, id), capas, medidores, poner, ver, caja: () => { if (alta === null) colocar(); return caja3(); },
    fuerzas(v) { conFuerzas = v; armarSolido(); armarFlechas(); sucia = true; app.despertar(); },
    cerca() { soloSolido = !soloSolido; app.encuadrarLibre(caja3(), v3(0, 0.12, 1), 1.04, { suave: true }); },
    encuadrar: () => { if (alta !== null) app.cambiarEncuadre(caja3()); },
    mostrar(si) { g.visible = si; casaM.hidden = !si; }, quieta: () => !movio, corre: () => movio && g.visible, terminar() { prisa = true; app.despertar(); }, retos: () => retos, lupa: () => L, foto: () => ({ giro, k, tSal, flechas: flechas.parent && flechas.children.length ? nF : 0, red: red ? red.length : 0, slots: slots.map((s) => ({ n: s.n, marco: !!s.marco, abierta: !!s.abierta })) }),
    actualizar(dt) {
      colocar(); dt = Math.min(dt, 1 / 20); if (!g.visible) return;
      const calma = prisa || menosMovimiento(), C = app.camera, gira = !C.position.equals(pos0) || !C.quaternion.equals(cua0);
      if (movio) {
        const v = calma ? 1 : 1 - Math.exp(-dt * 7); let falta = 0;
        giro += (meta - giro) * v; falta = Math.abs(meta - giro) * 8;
        for (const V of F) for (const p of V) { const resbala = !calma && E.error === 'inclinada' ? -Math.sign(E.medidas.neta) * 0.16 : E.error === 'inclinada' ? -Math.sign(E.medidas.neta) * 0.12 : 0; for (const [c, t] of [['x', p.tx + resbala], ['y', p.ty], ['z', p.tz], ['e', p.te]]) { p[c] += (t - p[c]) * v; falta = Math.max(falta, Math.abs(t - p[c])); } }
        if (falta < 0.004) giro = meta;
        if (esSal()) { if (tSal < 1) { tSal = calma ? 1 : Math.min(1, tSal + dt / 3.4); falta = 1; } } else if ((E.lista || E.error === 'se-deshace') && k < 1 && (calma || falta < 0.12)) { k = calma ? 1 : Math.min(1, k + dt / DUR); falta = 1; if (k >= 0.34 && E.lista) capas.avanzar(2); }
        if (falta < 0.004) { movio = prisa = false; armarFlechas(); } else if (flechas.children.length) sinFlechas();
        tabla.rotation.z = giro; sucia = true;
      }
      if (L && L.g.visible) L.mirar(C);
      if (sucia || gira) { pos0.copy(C.position); cua0.copy(C.quaternion); dibujar(); sucia = false; }
    },
    quitar() { casaM.remove(); if (retos) retos.quitar(); quitarPanelDer(app); liberarGrupo(app, flechas); },
  };
}
