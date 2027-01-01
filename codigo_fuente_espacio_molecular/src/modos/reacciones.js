// Reacciones químicas y ecuaciones, en tres momentos:
//   qué pasa · la reacción de verdad dentro de una campana cerrada (1.7.0, escenas/campana.js)
//   1 · armar la ecuación (coeficientes, conteo de átomos, balanza de masas y tres pistas: escenas/pistas_calc.js)
//   2 · ver la animación (reproductor por pasos: se rompen enlaces, se reordenan, se forman otros). Sin balancear reacciona lo que alcanza
import * as THREE from 'three';
import { h, aviso, seccion, boton, num, formulaHTML, sub, segmentado, reproductor, menuCapas, controlesPantalla, limpiarControles, cerrarVentanitas, menosMovimiento, panelDerecho, quitarPanelDer, IC } from '../ui.js';
import { EL, MOL, contar, formulaTexto, masaMolar, radioIon, radioCov, colorDe } from '../quimica.js';
import { GEO, ponerCilindro, spriteTexto, cambiarTexto, cambiarAlto, flecha, ponerFlecha, temaActual } from '../graficos.js';
import { Mundo } from '../mundo.js';
import { mostrarFichaMundo } from '../fichas.js';
import { texto, letrero, liberarGrupo, propia, ecuacionFija } from './comun.js';
import { torno, geoViga, geoPlatillo, geoHilos, envase } from '../piezas.js';
import { sonido } from '../sonido.js';
import { taller } from './escenas/taller.js';
import { especie as especieDe } from './escenas/reac_datos.js';
import { REACCIONES, topeDe, enUno, solucion, filas, falta, contar as contarEn, atomosEn, ELEMENTO, pistas, PARECIDA, reaccionar, frase, sinUsar, cambiarSubindice } from './escenas/pistas_calc.js';
import { campana } from './escenas/campana.js';
import { MEDIR } from './escenas/kit_medidor.js';
import { consecuencia, notaDeError } from './escenas/kit_errores.js';
import { tableroRetos, RETO } from './escenas/kit_retos.js';
import { ECUACIONES } from './escenas/retos_m1.js';

export { REACCIONES };

// Regla 4: el error no se bloquea, se ve
export const ERRORES = {
  'sin-balancear': { nombre: 'Reaccionar sin balancear', efecto: (e) => e.reaccionarAsi(), seVe: 'Se forma solo lo que alcanza. Lo demás queda flotando con un aro, sin usar.', explica: 'Los átomos no aparecen ni desaparecen: si sobran de un elemento, no se usan, y si faltan, el producto no se arma.', corrige: 'Vuelva a «1 · Armar la ecuación» y cuente cada elemento.' },
  subindice: { nombre: 'Cambiar el número de abajo', efecto: (e) => e.cambiarSub(), seVe: 'La molécula se transforma en otra: el agua pasa a ser agua oxigenada y aparece su frasco.', explica: 'El número de abajo dice cuántos átomos tiene cada molécula. Con otro número es otra sustancia, aunque la cuenta calce.', corrige: 'Cambie solo los números de adelante, con + y −.' },
};

const ESTADOS = '(s) sólido · (l) líquido · (g) gaseoso · (ac) disuelto en agua';
// los tres momentos de la animación (segundos a velocidad ×1)
// `t` es el rótulo corto de la barra; `largo` va en «Leer» y la misma idea sale en la ecuación fija durante cada paso
const PASOS = [{ t: 'Se rompen enlaces', largo: 'Se rompen enlaces (absorbe energía)', dur: 2.5 }, { t: 'Los átomos se reordenan', dur: 3 }, { t: 'Se forman enlaces nuevos', largo: 'Se forman enlaces nuevos (libera energía)', dur: 2.5 }];
const T_UNIDOS = PASOS[0].dur + PASOS[1].dur;

export function especie(k) {
  if (MOL[k]) { const m = MOL[k]; return { at: m.at, b: m.b.map(([i, j, o]) => [i, j, o, 'cov']), formula: formulaTexto(contar(m.at.map(a => a[0]))), n: m.n }; }
  if (k === 'fe2o3') { const e = especieDe(k); return { at: e.at, b: e.b, formula: 'Fe2O3', n: 'Óxido de hierro' }; }
  if (k === 'NaCl') { const d = radioIon('Na') + radioIon('Cl'); return { at: [['Na', -d / 2, 0, 0], ['Cl', d / 2, 0, 0]], b: [[0, 1, 1, 'ion']], formula: 'NaCl', n: 'Cloruro de sodio' }; }
  return { at: [[k, 0, 0, 0]], b: [], formula: k, n: EL[k].n };
}
function radioEsp(e) { let r = 0; e.at.forEach(([, x, y, z]) => { r = Math.max(r, Math.hypot(x, y, z)); }); return r + 0.9; }

let mundo = null, est = null, ui = {};

// la reacción como se ve: con un número de abajo cambiado, la balanza y la tabla cuentan la otra sustancia
const alaVista = () => { const o = est.otra; return o ? { ...est.reac, [o.lado]: est.reac[o.lado].map((x, i) => (i === o.i ? [o.k, ...x.slice(1)] : x)) } : est.reac; };
function conteo(lado, reac = est.reac) {
  const c = {};
  reac[lado].forEach(([k], i) => {
    const e = especie(k);
    e.at.forEach(([s]) => { c[s] = (c[s] || 0) + est.coef[lado][i]; });
  });
  return c;
}
function balanceada() {
  const a = conteo('r'), b = conteo('p');
  const els = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...els].every(s => a[s] === b[s]);
}

// Distribuye copias de cada especie en un lado del espacio
// en un celular de pie las moléculas van en menos columnas y más filas, y los dos lados más cerca: el alto sobra y el ancho falta
const HUECO = () => est.estrecha ? 1.55 : 2.8, SEPARA = () => est.estrecha ? 0.5 : 1.2;
function distribuir(lado, coef) {
  const lista = est.reac[lado];
  const signo = lado === 'r' ? -1 : 1;
  const bloques = lista.map(([k0], i) => {
    const o = est.otra, k = o && o.lado === lado && o.i === i ? o.k : k0, e = especie(k), r = radioEsp(e), n = coef[i];
    const cols = Math.max(1, Math.ceil(Math.sqrt(n * (est.estrecha ? 0.34 : 0.8))));
    const filas = Math.ceil(n / cols);
    return { k, e, r, n, cols, filas, ancho: cols * 2 * r, estado: est.reac.estados[lado][i] };
  });
  const sep = SEPARA();
  const total = bloques.reduce((s, b) => s + b.ancho, 0) + sep * (bloques.length - 1);
  let x = signo < 0 ? -HUECO() - total : HUECO();
  const out = [];
  bloques.forEach((b, cual) => {
    for (let c = 0; c < b.n; c++) {
      const i = c % b.cols, j = Math.floor(c / b.cols);
      const cen = new THREE.Vector3(x + (i + 0.5) * 2 * b.r, ((b.filas - 1) / 2 - j) * 2 * b.r, 0);
      out.push({ e: b.e, cen, k: b.k, cual });
    }
    b.x = x + b.ancho / 2;
    x += b.ancho + sep;
  });
  return { out, bloques };
}

// Materiales translúcidos para la vista previa de los productos
const matFantasma = new Map();
function matF(color) {
  if (!matFantasma.has(color)) matFantasma.set(color, new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.3, roughness: 0.5, depthWrite: false }));
  return matFantasma.get(color);
}
function radioKit(s, ion) { return ion ? 0.12 + 0.42 * radioIon(s) : 0.16 + 0.42 * radioCov(s); }

// Letreros: uno por grupo de moléculas iguales (no uno por molécula, para que no se encimen)
function anchoEscena() {
  const ancho = (l) => { const { bloques } = distribuir(l, est.coef[l]); return bloques.reduce((a, b) => a + b.ancho, 0) + SEPARA() * (bloques.length - 1) + HUECO(); };
  return ancho('r') + ancho('p');
}
// 'pie': celular vertical. 'baja': acostado, con poco alto y mucho ancho, la balanza va al costado de las moléculas
const formaDe = ({ clientWidth: w, clientHeight: a }) => (w < 500 && w < a ? 'pie' : a < 520 && w > a ? 'baja' : '');
const agrandado = () => Math.max(1, anchoEscena() / (est.estrecha ? 8.5 : 15)); // letreros más grandes si la escena es ancha
const LEGIBLE = { minPx: 22.6, agranda: 2.6 }; // letra de 12 px o más en todos los tamaños
// Con un coeficiente nuevo son los mismos letreros: cambian el número, el tamaño y el lugar, y ninguno se apaga ni se vuelve a crear
function letreros(lado, fantasma) {
  const L = est.rot[lado] || (est.rot[lado] = { esp: [], cab: null }), OPT = fantasma ? { color: '#5B667A' } : {}, R = lado === 'p' && !fantasma && est.plan && !est.plan.R.exacta ? est.plan.R : null; // R: reaccionó sin balancear, se cuenta lo que se formó
  const { bloques } = distribuir(lado, est.coef[lado]);
  const k = agrandado(), ancho = anchoEscena() + 1;
  const nombreDe = (b) => b.e.n.charAt(0).toUpperCase() + b.e.n.slice(1), caben = !est.forma || ['r', 'p'].every((l) => distribuir(l, est.coef[l]).bloques.every((b) => (b.ancho + SEPARA()) / ancho * (est.estrecha ? 380 : 480) >= nombreDe(b).length * 6.6)); // en el celular: se escriben todos los nombres o ninguno
  const yF = (caben ? 1.55 : 0.75) * k; // en el celular la letra ocupa más lugar: nombre, fórmula y título van más separados
  let alto = 0, x0 = Infinity, x1 = -Infinity;
  bloques.forEach((b, i) => {
    const top = b.filas * b.r;
    alto = Math.max(alto, top);
    x0 = Math.min(x0, b.x - b.ancho / 2); x1 = Math.max(x1, b.x + b.ancho / 2);
    const sale = R ? R.sale[i] : b.n, corto = !!est.forma && R && R.faltan[i]; // en el celular, en una sola línea: «0 de 1 H₂O»
    const dice = corto ? `${sale} de ${b.n} ${sub(b.e.formula)}` : sale ? `${sale} ${sub(b.e.formula)} (${b.estado})` : `${sub(b.e.formula)}: no se formó`;
    const nombre = R && R.faltan[i] && !corto ? `${R.faltan[i] === 1 ? 'faltó' : 'faltaron'} ${R.faltan[i]}` : nombreDe(b);
    if (!L.esp[i]) {
      const f = letrero(dice, 0.5 * k, OPT);
      const nm = spriteTexto(nombre, 0.3 * k, { color: '#5B667A', contorno: '#FFFFFF', tam: 44, peso: 800, depthTest: false, orden: 20 });
      if (fantasma) [f, nm].forEach(s => { s.material.opacity = 0.75; });
      Object.assign(f.userData, LEGIBLE); Object.assign(nm.userData, LEGIBLE);
      f.userData.prio = nm.userData.prio = 1; // explican la escena: no se apagan aunque la pantalla sea baja
      est.etq.add(f, nm);
      L.esp[i] = { f, nm };
    }
    const { f, nm } = L.esp[i];
    if (f.userData.dice !== dice) cambiarTexto(f, dice, f.userData.opt);
    if (nm.userData.dice !== nombre) cambiarTexto(nm, nombre, nm.userData.opt);
    nm.visible = caben || !!(R && R.faltan[i] && !corto); cambiarAlto(f, 0.5 * k); cambiarAlto(nm, 0.3 * k);
    f.position.set(b.x, top + (est.forma ? yF : 0.45 + 0.55 * k), 0);
    nm.position.set(b.x, top + (est.forma ? 0.8 * k : 0.2 + 0.25 * k), 0);
  });
  const sera = lado === 'p' && fantasma, dos = sera && est.forma !== 'baja'; // en dos líneas: en el celular vertical no llega a los reactantes
  if (!L.cab) {
    L.cab = spriteTexto(lado === 'r' ? 'REACTANTES' : dos ? 'PRODUCTOS\nSE FORMARÁN' : sera ? 'PRODUCTOS: SE FORMARÁN' : 'PRODUCTOS', (dos ? 0.68 : 0.34) * k, { color: lado === 'r' ? '#1E5AA8' : '#2E8B57', contorno: '#FFFFFF', tam: 44, peso: 900, depthTest: false, orden: 20 });
    Object.assign(L.cab.userData, { prio: 1, minPx: dos ? 45.2 : 22.6, agranda: 2.6 });
    est.etq.add(L.cab);
  }
  cambiarAlto(L.cab, (dos ? 0.68 : 0.34) * k);
  L.cab.position.set((x0 + x1) / 2, alto + (est.forma ? yF + (dos ? 1.15 : 0.78) * k : 0.6 + (dos ? 1.32 : 1.15) * k), 0);
}
/* ---------- las moléculas de cada lado: con un coeficiente nuevo se agregan, se quitan o se corren las que haga falta; las demás son las mismas ---------- */
function moleculaR(e, cen) {
  const A = e.at.map(([s, x, y, z]) => mundo.agregarAtomo(s, new THREE.Vector3(x, y, z).add(cen), { fijo: true }));
  const E = e.b.map(([i, j, o, t]) => [A[i], A[j], o, t]); E.forEach((x) => mundo.crearEnlace(...x));
  const c0 = cen.clone();
  return {
    A, E, cen: c0,
    llevar(c) { c0.copy(c); A.forEach((a, i) => a.p.set(...e.at[i].slice(1, 4)).add(c)); },
    quitar(app) { if (A.includes(mundo.sel)) app.ficha.ocultar(); A.forEach((a) => mundo.quitarAtomo(a)); },
  };
}
function moleculaP(e, cen) { // translúcida: la que se va a formar
  const g = new THREE.Group(), P = e.at.map(([, x, y, z]) => new THREE.Vector3(x, y, z)), ion = e.b.some(x => x[3] === 'ion');
  e.at.forEach(([s], i) => { const m = new THREE.Mesh(GEO.esferaL, matF(colorDe(s))); m.scale.setScalar(radioKit(s, ion)); m.position.copy(P[i]); g.add(m); });
  e.b.forEach(([i, j, o]) => { const c = new THREE.Mesh(GEO.cilL, matF('#B9C3D3')); ponerCilindro(c, P[i], P[j], o > 1 ? 0.1 : 0.075); g.add(c); });
  g.position.copy(cen); est.fant.add(g);
  return { ver(si) { g.visible = si; }, llevar(c) { g.position.copy(c); }, quitar() { est.fant.remove(g); } };
}
function ponerMoleculas(app) {
  for (const [lado, crear] of [['r', moleculaR], ['p', moleculaP]]) {
    const L = est.mol[lado], quedan = est.reac[lado].map(() => 0);
    distribuir(lado, est.coef[lado]).out.forEach(({ e, cen, cual }) => {
      const hay = L[cual] || (L[cual] = []), n = quedan[cual]++;
      if (hay[n]) hay[n].llevar(cen); else hay[n] = crear(e, cen);
    });
    L.forEach((hay, i) => { while (hay.length > quedan[i]) hay.pop().quitar(app); });
  }
}
function fantasmas() {
  liberarGrupo(null, est.fant);
  est.fant = new THREE.Group(); mundo.app.scene.add(est.fant);
}
function rotular() {
  const regimen = est.plan ? est.plan.regimen : 'reac';
  liberarGrupo(null, est.etq);
  est.etq = new THREE.Group(); est.etq.visible = est.nombres; mundo.app.scene.add(est.etq);
  est.rot = {};
  if (regimen === 'prod') { letreros('p', false); if (!est.plan.R.exacta) rotularSobras(); return; }
  if (regimen === 'reac') letreros('r', false);
  letreros('p', true);
  ponerFlechaMedio();
}
// lo que quedó sin usar: un aro por molécula o átomo y un letrero que los nombra
function rotularSobras() {
  const P = est.plan, k = agrandado(), lugares = P.sobras; if (!lugares.length) return;
  const mat = new THREE.MeshBasicMaterial({ color: temaActual() === 'noche' || temaActual() === 'pizarra' ? '#FFC247' : '#A8480A', toneMapped: false }); let x0 = Infinity, x1 = -Infinity, alto = -Infinity;
  lugares.forEach(([c, r], i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05 * k, 6, 30), mat); m.userData.soloGeo = true; if (!i) m.userData.propio = true; m.position.copy(c); est.etq.add(m); x0 = Math.min(x0, c.x - r); x1 = Math.max(x1, c.x + r); alto = Math.max(alto, c.y + r); });
  const pie = !!est.forma, s = letrero(`Sin usar:${pie ? '\n' : ' '}${sinUsar(est.reac, P.R)}`, (pie ? 1 : 0.5) * k); Object.assign(s.userData, LEGIBLE, { prio: 1, minPx: pie ? 45.2 : 22.6 }); s.position.set((x0 + x1) / 2, alto + (pie ? 1.1 : 0.6) * k, 0); est.etq.add(s);
}
function ponerFlechaMedio() {
  const k = agrandado(), hay = est.rot.fl;
  if (hay && hay.k === k) return;
  if (hay) liberarGrupo(null, hay.g);
  const g = flecha('#9AA3B2', 0.13 * k), l = Math.min(1.1 * k, HUECO() - 0.45); // más larga pisaba las moléculas (butano, fotosíntesis)
  ponerFlecha(g, new THREE.Vector3(-l, 0, 0), new THREE.Vector3(l, 0, 0));
  est.etq.add(g); est.rot.fl = { g, k };
}

/* ---------- balanza de masas ---------- */
const masa = (c) => Object.entries(c).reduce((s, [el, n]) => s + EL[el].m * n, 0);
const OPT_BAL = (color) => ({ color, fondo: 'rgba(255,255,255,0.95)', borde: '#D5DBE5', tam: 44, peso: 800, padding: 14, depthTest: false, orden: 19 });
const HILO = 1.62, BARRA = 0.95; // largo de los hilos y alto de la barra más alta
// trama de cada elemento en «Colores seguros»: la barra se reconoce también sin el color
const TRAMAS = new Map();
function trama(s) {
  if (TRAMAS.has(s)) return TRAMAS.get(s);
  const c = document.createElement('canvas'), x = c.getContext('2d'), q = Object.keys(ELEMENTO).indexOf(s); c.width = c.height = 32; x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 32, 32); x.strokeStyle = x.fillStyle = '#17202E'; x.lineWidth = 4;
  const r = (a, b, d, e) => { x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
  if (q === 1) { r(0, 8, 32, 8); r(0, 24, 32, 24); } else if (q === 2) { r(-4, 36, 36, -4); } else if (q === 3) { x.beginPath(); x.arc(16, 16, 6, 0, 7); x.fill(); } else if (q === 4) { r(8, 0, 8, 32); r(24, 0, 24, 32); } else if (q === 5) { r(16, 0, 16, 32); r(0, 16, 32, 16); } else if (q === 6) r(-4, -4, 36, 36);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; TRAMAS.set(s, t); return t;
}
const geoBarra = () => new THREE.BoxGeometry(0.44, 1, 0.44).translate(0, 0.5, 0);
// una barra por elemento en cada plato; lo que falta para igualar se ve translúcido encima
function ponerBarras() {
  const F = filas(alaVista(), est.coef), mayor = Math.max(...F.map((x) => Math.max(x.r, x.p))), u = BARRA / mayor, con = temaActual() === 'daltonismo';
  est.bal.platos.forEach((pl, lado) => {
    for (const [s, b] of pl.barras) if (!F.some((x) => x.s === s)) { liberarGrupo(null, b.g); pl.barras.delete(s); }
    F.forEach((f, i) => {
      let b = pl.barras.get(f.s);
      if (!b) {
        const g = new THREE.Group(), llena = propia(geoBarra(), new THREE.MeshStandardMaterial({ color: con ? '#FFFFFF' : colorDe(f.s), roughness: 0.5, map: con ? trama(f.s) : null })), vacia = propia(geoBarra(), new THREE.MeshBasicMaterial({ color: '#C8323C', transparent: true, opacity: 0.3, depthWrite: false }));
        const t = spriteTexto(f.s, 0.36, { ...OPT_BAL('#17202E'), padding: 8 }); Object.assign(t.userData, LEGIBLE, { prio: 0 }); g.add(llena, vacia, t); pl.p.add(g); b = { g, llena, vacia, t, alto: 0.01, falta: 0 }; pl.barras.set(f.s, b);
      }
      const n = lado ? f.p : f.r, otro = lado ? f.r : f.p; b.meta = Math.max(0.02, n * u); b.metaF = Math.max(0, otro - n) * u;
      b.g.position.set((i - (F.length - 1) / 2) * 0.56, -HILO + 0.05, 0.12);
    });
  });
}
function crecerBarras(k) {
  for (const pl of est.bal.platos) for (const b of pl.barras.values()) {
    b.alto += (b.meta - b.alto) * k; b.falta += (b.metaF - b.falta) * k; if (Math.abs(b.meta - b.alto) < 1e-3) b.alto = b.meta; if (Math.abs(b.metaF - b.falta) < 1e-3) b.falta = b.metaF;
    b.llena.scale.y = b.alto; b.vacia.visible = b.falta > 0.01; b.vacia.scale.y = Math.max(0.01, b.falta); b.vacia.position.y = b.alto; b.t.position.y = b.alto + b.falta + 0.26;
  }
}
function crearBalanza(app) {
  const g = new THREE.Group();
  const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25 });
  const pie = propia(torno([[0, -0.98], [0.62, -0.98], [0.65, -0.93], [0.6, -0.86], [0.2, -0.74], [0.12, -0.6], [0.1, -0.24], [0.17, -0.14], [0.17, 0.1], [0.08, 0.17], [0, 0.18]]), mat('#5B667A'));
  const viga = propia(geoViga(1, 0.24, 0.22), mat('#8A93A3'));
  g.add(pie, viga);
  const platos = ['#1E5AA8', '#2E8B57'].map((color) => {
    const p = new THREE.Group();
    const disco = propia(geoPlatillo(1.15), mat(color)); disco.position.y = -HILO;
    const hilo = propia(geoHilos(1.15, HILO), mat('#8A93A3')); hilo.position.y = -HILO;
    const t = spriteTexto('0 u', 0.5, OPT_BAL(color)); Object.assign(t.userData, LEGIBLE); t.position.y = -HILO - 0.67; // bajo el plato, sin pisarlo
    p.add(disco, hilo, t); g.add(p);
    return { p, t, color, barras: new Map() };
  });
  const veredicto = spriteTexto('Masa', 0.44, OPT_BAL('#17202E')); Object.assign(veredicto.userData, LEGIBLE); veredicto.position.y = 0.6; g.add(veredicto);
  app.scene.add(g);
  return { g, viga, platos, veredicto, L: 3, ang: 0, meta: 0 };
}
// tamaño y lugar de la balanza según lo ancha y alta que sea la escena
function ubicarBalanza() {
  const bal = est.bal;
  const k = est.estrecha ? Math.max(0.9, anchoEscena() / 9.4) : agrandado();
  let alto = 0;
  for (const l of ['r', 'p']) distribuir(l, est.coef[l]).bloques.forEach(b => { alto = Math.max(alto, b.filas * b.r); });
  bal.L = est.estrecha ? 2.7 : THREE.MathUtils.clamp(anchoEscena() * 0.2 / k, 3, 6);
  bal.g.scale.setScalar(k);
  if (est.forma === 'baja') bal.L = 2.6;
  const orilla = Math.max(...distribuir('p', est.coef.p).bloques.map((b) => b.x + b.ancho / 2));
  if (est.forma === 'baja') bal.g.position.set(orilla + (bal.L + (est.otra ? 4.2 : 2.2)) * k, 0.9 + 1.1 * k, 0); else bal.g.position.set(0, -alto - 1.4 * k, 0);
  bal.viga.scale.x = 2 * bal.L;
  const V = alaVista(), mR = masa(conteo('r', V)), mP = masa(conteo('p', V)), igual = Math.abs(mR - mP) < 0.01;
  const escribir = (s, t, color) => { if (s.userData.dice !== t) cambiarTexto(s, t, OPT_BAL(color)); };
  escribir(bal.platos[0].t, `Reactantes: ${num(mR, 2)} u`, bal.platos[0].color);
  escribir(bal.platos[1].t, `Productos: ${num(mP, 2)} u`, bal.platos[1].color);
  escribir(bal.veredicto, est.otra ? igual ? 'Calza, pero es otra sustancia' : 'Es otra sustancia' : igual ? 'La masa se conserva' : 'Ecuación sin balancear', igual && !est.otra ? '#1F7A47' : '#B23A1E');
  ponerBarras();
  bal.meta = igual ? 0 : THREE.MathUtils.clamp((mR - mP) / Math.max(mR, mP) * 0.35, -0.16, 0.16);
}
function moverBalanza(dt) {
  const bal = est.bal;
  bal.ang += (bal.meta - bal.ang) * Math.min(1, dt * 5); crecerBarras(menosMovimiento() ? 1 : Math.min(1, dt * 7));
  bal.viga.rotation.z = bal.ang;
  bal.platos.forEach(({ p }, i) => { const x = i ? bal.L : -bal.L; p.position.set(x * Math.cos(bal.ang), x * Math.sin(bal.ang), 0); });
}

function ponerForma(app) { const f = formaDe(app.raiz), cambio = f !== est.forma; est.aspecto = app.camera.aspect; est.forma = f; est.estrecha = f === 'pie'; return cambio; }
function construirReactantes(app) {
  mundo.limpiar();
  est.plan = null; est.mol = { r: [], p: [] };
  fantasmas(); ponerMoleculas(app);
  mundo.setVer('nombres', false);
  rotular(); ubicarBalanza();
  encuadrar(app);
}
function cajaTotal() {
  const b = mundo.caja();
  if (est.etq) b.union(new THREE.Box3().setFromObject(est.etq));
  if (est.otra && est.otra.g) b.expandByObject(est.otra.g);
  const p = distribuir('p', est.coef.p);
  p.out.forEach(({ cen, e }) => b.expandByPoint(cen.clone().addScalar(radioEsp(e))).expandByPoint(cen.clone().subScalar(radioEsp(e))));
  if (est.verBalanza) {
    const { g, L } = est.bal, k = g.scale.x, { x, y } = g.position;
    b.expandByPoint(new THREE.Vector3(x - (L + 2) * k, y - (HILO + 0.95 + 0.16 * L) * k, 0)).expandByPoint(new THREE.Vector3(x + (L + 2) * k, y + 0.9 * k, 0));
  }
  return b;
}
const encuadrar = (app, como) => app.encuadrarLibre(cajaTotal(), new THREE.Vector3(0, 0.12, 1), 1, como);

/* ---------- la animación: todo depende del instante t, así se puede pausar, retroceder y repetir ---------- */
// a qué lugar de los productos va cada átomo de los reactantes
function prepararPlan() {
  const { out } = distribuir('p', est.coef.p), R = reaccionar(est.reac, est.coef);
  const destinos = {};
  const productos = [], van = est.reac.p.map(() => 0);
  // las moléculas que quedan enteras, sin reaccionar: las últimas de cada sustancia
  const quietas = est.mol.r.flatMap((l, i) => l.slice(l.length - R.enteras[i])), sinTocar = new Set(quietas.flatMap((m) => m.A)), enlQ = quietas.flatMap((m) => m.E);
  out.forEach(({ e, cen, cual }) => {
    if (van[cual]++ >= R.sale[cual]) return; // para este no alcanzó
    const idx = e.at.map(([s, x, y, z]) => {
      const p = new THREE.Vector3(x, y, z).add(cen);
      (destinos[s] = destinos[s] || []).push(p);
      return p;
    });
    productos.push({ e, idx });
  });
  const porEl = {};
  mundo.atomos.forEach(a => { if (!sinTocar.has(a)) (porEl[a.s] = porEl[a.s] || []).push(a); });
  const asignado = new Map(), enLugar = new Map();
  for (const s of Object.keys(destinos)) {
    const A = (porEl[s] || []).slice().sort((p, q) => p.p.y - q.p.y || p.p.x - q.p.x);
    const D = destinos[s].slice().sort((p, q) => p.y - q.y || p.x - q.x);
    D.forEach((d, k) => { if (A[k]) { asignado.set(A[k], d); enLugar.set(d, A[k]); } });
  }
  const centros = new Map();
  mundo.comps.forEach(c => { const cc = mundo.centroComp(c); c.atomos.forEach(a => centros.set(a, cc)); });
  const enlR = mundo.enlaces.map(e => [e.a, e.b, e.o, e.t]), rotos = enlR.filter(([a]) => !sinTocar.has(a));
  const enlP = [];
  productos.forEach(({ e, idx }) => e.b.forEach(([i, j, o, t]) => { const A = enLugar.get(idx[i]), B = enLugar.get(idx[j]); if (A && B) enlP.push([A, B, o, t]); }));
  const orden = (l) => l.reduce((n, [, , o]) => n + o, 0);
  est.plan = {
    R, enlQ, regimen: 'reac', t: 0, enlR, enlP: [...enlP, ...enlQ], rotos: orden(rotos), formados: orden(enlP), sobras: quietas.map((m) => [m.cen, radioEsp({ at: m.A.map((a) => [a.s, a.p.x - m.cen.x, a.p.y - m.cen.y, a.p.z]) }) - 0.25]),
    datos: mundo.atomos.map(a => {
      if (sinTocar.has(a)) return { a, ini: a.p.clone(), sep: a.p.clone(), fin: a.p.clone(), quieto: true };
      const dir = a.p.clone().sub(centros.get(a) || a.p);
      if (dir.lengthSq() < 1e-4) dir.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
      dir.normalize();
      const sep = a.p.clone().addScaledVector(dir, 0.9);
      return { a, ini: a.p.clone(), sep, fin: asignado.get(a) || sep.clone(), quieto: !asignado.has(a), suelto: !asignado.has(a) }; // el que sobra queda flotando donde se soltó
    }),
  };
  est.plan.datos.forEach((d) => { if (d.suelto) est.plan.sobras.push([d.fin, radioKit(d.a.s) + 0.24]); });
}
function ponerInstante(app, t) {
  const P = est.plan;
  if (!P || t === P.t) return;
  P.t = t;
  const t1 = PASOS[0].dur;
  for (const d of P.datos) {
    if (t <= 0) d.a.p.copy(d.ini);
    else if (t < t1) { const k = t / t1, s = k * k * (3 - 2 * k); d.a.p.lerpVectors(d.ini, d.sep, s); }
    else {
      const k = Math.min(1, (t - t1) / (T_UNIDOS - t1 - 0.05)), s = k * k * (3 - 2 * k);
      d.a.p.lerpVectors(d.sep, d.fin, s);
      if (!d.quieto) d.a.p.y += Math.sin(Math.PI * s) * 1.4;
    }
    d.a.dom = null;
  }
  const regimen = t <= 0 ? 'reac' : t < T_UNIDOS ? 'rotos' : 'prod';
  if (regimen === P.regimen) return;
  P.regimen = regimen;
  [...mundo.enlaces].forEach(e => mundo.quitarEnlace(e));
  (regimen === 'reac' ? P.enlR : regimen === 'prod' ? P.enlP : P.enlQ).forEach(([a, b, o, tt]) => mundo.crearEnlace(a, b, o, tt));
  est.mol.p.forEach((l, i) => l.forEach((m, n) => m.ver(regimen !== 'prod' || n >= P.R.sale[i]))); // los que no se formaron siguen translúcidos
  rotular();
  if (regimen === 'prod' && P.R.exacta) est.hecho = true;
  ui.nota.poner(regimen === 'prod' && !P.R.exacta ? 'sin-balancear' : null);
  ui.cuenta.innerHTML = regimen === 'prod' ? `Se rompieron <b>${P.rotos}</b> enlaces y se formaron <b>${P.formados}</b> nuevos. Los átomos son los mismos: solo cambió cómo están unidos.${P.R.exacta ? '' : ` ${frase(est.reac, P.R)}`}` : '';
}

// en la ecuación fija se enciende lo que está pasando: reactantes, flecha o productos
function marcarEcuacion(i) {
  const E = ui.fija; if (!E) return;
  const P = est.plan, n = (x) => `${x} ${x === 1 ? 'enlace' : 'enlaces'}`;
  if (i === 0 && P) E.marcar(E.reactantes, `Se ${P.rotos === 1 ? 'rompe' : 'rompen'} ${n(P.rotos)}: eso absorbe energía`);
  else if (i === 1) E.marcar([E.flecha], 'Los átomos se reordenan: no aparece ni desaparece ninguno');
  else if (i === 2 && P) E.marcar(E.productos, `Se ${P.formados === 1 ? 'forma' : 'forman'} ${n(P.formados)}: eso libera energía`);
  else if (i === 3) E.marcar([], !P || P.R.exacta ? 'Hay los mismos átomos antes y después: la masa se conserva' : frase(est.reac, P.R));
  else E.marcar([], 'Antes de reaccionar');
}
function marcarEtapa(i) {
  marcarEcuacion(i);
  if (!ui.etapas) return;
  [...ui.etapas.children].forEach((x, k) => { x.classList.toggle('on', k === i); x.classList.toggle('ok', k < i); });
}
/* ---------- los tres momentos ---------- */
function soltarCampana() { if (est.cam) { est.cam.escena.salir(); est.cam.tl.salir(); liberarGrupo(null, est.cam.g); est.cam = null; } }
function ponerCampana(app) {
  const g = new THREE.Group(), tl = taller(g); app.scene.add(g);
  const m = masa(contarEn(est.reac.r, solucion(est.reac).r));
  est.cam = { g, tl, escena: campana(app, tl, { reac: est.reac, masa: Math.round(m * 10) / 100, selector: listaReacciones(app) }) };
  app.encuadrarLibre(est.cam.escena.caja(), est.cam.escena.dir, 1.04);
}
// la escena con moléculas y balanza se guarda mientras se mira la campana
function verMoleculas(si) { est.bal.g.visible = si && est.verBalanza; if (!si) { mundo.limpiar(); est.plan = null; est.mol = { r: [], p: [] }; fantasmas(); liberarGrupo(null, est.etq); est.etq = new THREE.Group(); mundo.app.scene.add(est.etq); est.rot = {}; } }
// cambia entre mirar, armar la ecuación y ver la animación
function irFase(app, fase) {
  soltarCampana(); desmutar(app);
  if (fase === 'ver' && est.deEnlace && !balanceada()) est.coef = solucion(est.reac); // un enlace no lleva los coeficientes: se abre con los que balancean
  est.fase = fase;
  est.selector.poner(fase); est.selector.lastChild.classList.remove('destacado');
  marcarEtapa(-1); ui.cuenta.innerHTML = ''; ui.nota.poner(null);
  app.ficha.ocultar();
  if (fase === 'mirar') { app.anuncio.quitarAviso(); verMoleculas(false); pintarBarra(app); ponerCampana(app); pintarPanel(app); return; }
  app.anuncio.quitarGuia();
  pintarBarra(app);
  ponerForma(app);
  construirReactantes(app); est.bal.g.visible = est.verBalanza; pintarPanel(app);
  if (fase === 'ver') {
    prepararPlan(); ui.rep.reproducir();
    if (!est.plan.R.exacta) aviso('Está sin balancear: mire qué se alcanza a formar y qué queda sin usar.', 'alerta', 6500, { explica: true });
  }
}
/* ---------- tocar un número de abajo: otra sustancia ---------- */
function desmutar(app) {
  const o = est.otra; if (!o) return;
  est.otra = null; if (o.g) { liberarGrupo(null, o.g); o.tl.salir(); }
  rehacer(app, o); ui.nota.poner(null); if (ui.ec) escribirEcuacion();
}
function rehacer(app, { lado, i }) { const L = est.mol[lado]; if (!L || !L[i]) return; L[i].splice(0).forEach((m) => m.quitar(app)); ponerMoleculas(app); letreros('r', false); letreros('p', true); ubicarBalanza(); pintarPanel(app); }
function mutar(app, lado, i) {
  if (est.fase !== 'armar') return;
  const ya = est.otra && est.otra.lado === lado && est.otra.i === i; desmutar(app); app.anuncio.quitarAviso();
  if (ya) return;
  const c = cambiarSubindice(est.reac[lado][i][0]);
  if (!c.existe) { aviso(c.dice, 'alerta', 6000); return; }
  const o = est.otra = { lado, i, k: c.k };
  rehacer(app, o);
  if (c.k === 'h2o2') { // el frasco de agua oxigenada, junto a las moléculas
    const g = new THREE.Group(), tl = taller(g), b = distribuir(lado, est.coef[lado]).bloques[i], k = agrandado(); mundo.app.scene.add(g);
    envase(tl, { forma: 'botella', r: 0.62 * k, alto: 2.1 * k, padre: tl.raiz, opaco: '#7A4A22', tapa: '#F4F1E8' }); tl.raiz.position.set(b.x + b.ancho / 2 + 0.75 * k, -1.05 * k, 0.4);
    const s = tl.cartel('H₂O₂', 0.34 * k, -0.16 * k, 0.94 * k, 0.72 * k); Object.assign(s.userData, LEGIBLE, { prio: 1 }); Object.assign(o, { g, tl });
  }
  ui.estadoEc.className = 'estado-ec no'; ui.estadoEc.textContent = 'Otra sustancia';
  ui.nota.poner('subindice'); aviso(`${c.dice} Para balancear se cambian solo los números de adelante.`, 'alerta', 9000); encuadrar(app, { suave: true });
}
function capas(app) {
  return menuCapas(app, [
    { id: 'nombres', t: 'Nombres de las moléculas', v: est.nombres, alCambiar: (v) => { est.nombres = v; if (est.etq) est.etq.visible = v; } },
    { id: 'simbolos', t: 'Símbolos', v: est.simbolos, alCambiar: (v) => { est.simbolos = v; mundo.setVer('simbolos', v); } },
    { id: 'balanza', t: 'Balanza de masas', v: est.verBalanza, alCambiar: (v) => { est.verBalanza = v; est.bal.g.visible = v; encuadrar(app); } },
  ]);
}
// la ecuación escrita en una línea, con los estados, fija sobre la barra mientras se mira la animación
function ponerEcuacionFija(app) {
  const partes = [], lados = { r: [], p: [] };
  ['r', 'p'].forEach((l) => {
    est.reac[l].forEach(([k], i) => {
      if (i) partes.push('+');
      lados[l].push(partes.length);
      partes.push(`${est.coef[l][i] > 1 ? `<b>${est.coef[l][i]}</b> ` : ''}${formulaHTML(especie(k).formula)}<small class="est">(${est.reac.estados[l][i]})</small>`);
    });
    if (l === 'r') partes.push('<span class="flecha-ec">→</span>');
  });
  ui.fija = ecuacionFija(app, partes, balanceada() ? 'Ecuación balanceada' : 'Ecuación sin balancear');
  ui.fija.reactantes = lados.r; ui.fija.productos = lados.p; ui.fija.flecha = lados.r[lados.r.length - 1] + 1;
  marcarEcuacion(-1);
}
function quitarEcuacionFija() { if (ui.fija) { ui.fija.quitar(); ui.fija = null; } }
function pintarBarra(app) {
  const enLista = !!ui.ec && ui.ec.contains(document.activeElement) && document.activeElement.matches('.sel'); // eligió otra reacción con el teclado
  cerrarVentanitas();
  limpiarControles(app);
  if (ui.ec) { ui.ec.remove(); ui.ec = null; }
  ui.rep = null;
  quitarEcuacionFija(); app.atomos.quitar(); ui.casaTabla.append(ui.tabla);
  if (est.fase === 'mirar') return;
  if (est.fase === 'armar') { ecuacion(app); if (enLista) ui.ec.querySelector('.sel').focus({ preventScroll: true }); return; }
  ui.rep = reproductor({
    pasos: PASOS, accion: { texto: 'Reaccionar', icono: IC.play },
    alCambiar: (e) => marcarEtapa(e.fin ? 3 : e.nuevo ? -1 : e.paso),
  });
  const dock = controlesPantalla(app, ui.rep, capas(app));
  dock.classList.add('una-fila');
  ponerEcuacionFija(app);
  app.refrescarBarra();
}

// La barra se arma una sola vez por reacción. Con + y − cambian el número, el estado y el aviso del botón, siempre en los mismos
// controles: así no parpadea, los clics seguidos caen todos y el foco del teclado no se pierde (1.6.0)
const listaReacciones = (app) => { const sel = h('select', { class: 'sel', 'aria-label': 'Reacción', onchange: (e) => elegir(app, REACCIONES.find(r => r.id === e.target.value)) }, ...REACCIONES.map(r => h('option', { value: r.id }, r.n))); sel.value = est.reac.id; sel.style.width = 'auto'; return sel; };
function ecuacion(app) {
  const cont = h('div', { class: 'ecuacion', 'aria-label': 'Ecuación química' });
  const fila = h('div', { class: 'ec-fila' });
  const sel = listaReacciones(app), casaSel = h('span', { class: 'ec-sel' }, sel);
  ui.cuadros = { r: [], p: [] };
  ['r', 'p'].forEach((lado, li) => {
    if (li === 1) fila.append(h('span', { class: 'flecha-ec' }, '→'));
    est.reac[lado].forEach(([k], i) => {
      if (i > 0) fila.append(h('span', { class: 'mas' }, '+'));
      const e = especie(k);
      const val = h('b', { class: 'coef' });
      // en el tope el botón se ve apagado, pero sigue siendo alcanzable: si se desactivara, el teclado perdería su lugar
      const mas = h('button', { class: 'cb', 'aria-label': 'Subir coeficiente', onclick: () => cambiarCoef(app, lado, i, 1) }, '+');
      const menos = h('button', { class: 'cb', 'aria-label': 'Bajar coeficiente', onclick: () => cambiarCoef(app, lado, i, -1) }, '−');
      const esp = h('span', { class: 'esp' },
        h('span', { class: 'coef-ctrl' }, mas, val, menos),
        h('button', { class: 'form', title: 'Tocar la fórmula: qué pasa si cambia un número de abajo', onclick: () => mutar(app, lado, i), html: `${formulaHTML(e.formula)}<small class="est" title="${ESTADOS}">(${est.reac.estados[lado][i]})</small>` }));
      ui.cuadros[lado][i] = { val, mas, menos, esp, k };
      fila.append(esp);
    });
  });
  fila.append((ui.estadoEc = h('span', { class: 'estado-ec' })));
  const acc = h('div', { class: 'ec-acc' },
    // con la ecuación balanceada el botón se destaca: el paso a la animación lo decide quien mira
    (ui.verEc = boton('Ver la animación', () => irFase(app, 'ver'), 'primario ec-ver', 'Muestra cómo se reordenan los átomos, con los números que estén puestos')),
    (ui.pista = boton(textoPista(), () => darPista(app), 'ec-pista', 'Tres pistas, una por una. Después de la tercera se puede ver una solución')),
    boton('↺ Reiniciar', () => { app.ficha.ocultar(); ponerCoef(app, enUno(est.reac)); aviso('Todo volvió al comienzo: cada coeficiente está en 1.', 'info', 2600); }, '', 'Vuelve al comienzo: todos los coeficientes en 1, como al abrir la reacción'),
    capas(app));
  cont.append(casaSel, h('span', { class: 'dk-sep', 'aria-hidden': 'true' }), fila, acc);
  app.barra.append(cont);
  ui.ec = cont;
  // en el celular, la lista de reacciones y la cuenta de átomos esperan en «Medir»: así la escena gana una fila
  app.atomos.poner({ titulo: 'Reacción y cuenta de átomos', nombre: 'Medir', icono: MEDIR, sinBarra: true, piezas: [[sel, casaSel], [ui.tabla, ui.casaTabla]] });
  escribirEcuacion();
  app.refrescarBarra();
}
function escribirEcuacion() {
  const ok = balanceada(), max = topeDe(est.reac), tope = (b, si) => { if (si) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };
  for (const l of ['r', 'p']) ui.cuadros[l].forEach(({ val, mas, menos }, i) => { const n = est.coef[l][i]; val.textContent = String(n); tope(mas, n >= max); tope(menos, n <= 1); });
  ui.estadoEc.className = 'estado-ec ' + (ok ? 'ok' : 'no'); ui.estadoEc.textContent = ok ? 'Balanceada' : 'Sin balancear';
  ui.verEc.classList.toggle('destacado', ok); est.selector.lastChild.classList.toggle('destacado', ok && !ui.verEc.checkVisibility()); // si el botón no cupo en la barra, se destaca el de arriba
  ui.pista.textContent = textoPista(); for (const l of ['r', 'p']) ui.cuadros[l].forEach(({ esp, k }) => esp.classList.toggle('foco', !!est.foco && !!atomosEn(k)[est.foco]));
}
/* ---------- las pistas: mirar, empezar por uno y un coeficiente. «Ver una solución» no aparece antes de la tercera ---------- */
const textoPista = () => (est.pista < 3 ? `Pista ${est.pista + 1} de 3` : est.pista === 3 ? 'Ver una solución' : 'Uno parecido');
function darPista(app) {
  const n = est.pista; desmutar(app); app.anuncio.quitarAviso();
  if (n > 3) { elegir(app, REACCIONES.find((r) => r.id === PARECIDA[est.reac.id])); app.anuncio.guia(`<b>${est.reac.n}.</b> Se resuelve parecido. Esta vez, sin ayuda.`); return; }
  if (n === 3) { est.foco = null; ponerCoef(app, solucion(est.reac)); est.pista = 4; escribirEcuacion(); app.anuncio.guia('Estos números balancean la ecuación. Mírela en la animación y después haga <b>uno parecido</b> sin ayuda.'); return; }
  const p = pistas(est.reac, est.coef)[n];
  if (p.pone) { const c = { r: [...est.coef.r], p: [...est.coef.p] }; c[p.pone.lado][p.pone.i] = p.pone.n; ponerCoef(app, c); }
  est.pista = n + 1; est.foco = p.s || null; escribirEcuacion(); pintarPanel(app);
  app.anuncio.guia(`<b>Pista ${n + 1}.</b> ${p.t}`);
}
// coeficientes nuevos para la misma reacción: todo se corrige en su lugar (moléculas, letreros, balanza, barra y conteo)
function ponerCoef(app, coef) {
  desmutar(app); est.coef = coef; est.hecho = false; est.deEnlace = false;
  app.anuncio.quitarAviso(); // «¡Balanceada!» deja de ser cierto con el próximo clic
  ponerMoleculas(app); letreros('r', false); letreros('p', true); ponerFlechaMedio(); ubicarBalanza();
  escribirEcuacion(); pintarPanel(app);
  encuadrar(app, menosMovimiento() ? { dur: 0.1 } : { suave: 'vivo' }); // con clics seguidos la cámara persigue a la escena: no parte de nuevo con cada uno, ni la imagen pestañea
}
function cambiarCoef(app, lado, i, d) {
  const v = est.coef[lado][i] + d;
  if (v < 1 || v > topeDe(est.reac)) return;
  const coef = { r: [...est.coef.r], p: [...est.coef.p] };
  coef[lado][i] = v;
  ponerCoef(app, coef);
  if (balanceada()) sonido.tocar('acierto'); else sonido.tocar('nota', { x: Math.min(1, v / 9) }); // el tono sube y baja con el coeficiente
  if (balanceada()) aviso('¡Balanceada! Hay los mismos átomos de cada elemento a ambos lados. Toque <b>Ver la animación</b>.', 'ok', 4500, { explica: true });
}

function pintarPanel(app) {
  const V = alaVista(), a = conteo('r', V), b = conteo('p', V), F = filas(V, est.coef), mayor = Math.max(...F.map((x) => Math.max(x.r, x.p)));
  const mR = masa(a), mP = masa(b), barra = (s, n) => `<i class="eb" data-t="${Object.keys(ELEMENTO).indexOf(s)}" style="--c:${colorDe(s)};--n:${Math.round(100 * n / mayor)}px" aria-hidden="true"></i>${n}`;
  ui.tabla.innerHTML = `<table class="tablita"><thead><tr><th>Elemento</th><th>Reactantes</th><th>Productos</th><th></th></tr></thead><tbody>${F.map((x) => `<tr class="${x.r === x.p ? 'ok' : 'no'}${x.s === est.foco ? ' foco' : ''}"><td>${EL[x.s].n} (${x.s})${x.r === x.p ? '' : `<small>${falta(x)}</small>`}</td><td>${barra(x.s, x.r)}</td><td>${barra(x.s, x.p)}</td><td>${x.r === x.p ? '✓' : '✗'}</td></tr>`).join('')}</tbody></table>`;
  ui.masa.innerHTML = `Masa de los reactantes: <b>${num(mR, 2)} u</b> · masa de los productos: <b>${num(mP, 2)} u</b>${est.otra ? ' · con otro número de abajo ya es otra sustancia' : Math.abs(mR - mP) < 0.01 ? ' · se conserva la masa (ley de Lavoisier)' : ' · mientras no esté balanceada, la ecuación no respeta la conservación de la masa'}`;
}

function elegir(app, r, fase = est.fase === 'mirar' ? 'mirar' : 'armar') {
  const enLista = fase === 'mirar' && document.activeElement && document.activeElement.matches('.sel[aria-label="Reacción"]');
  desmutar(app); app.anuncio.quitarAviso(); est.reac = r; est.coef = enUno(r); est.hecho = false; est.pista = 0; est.foco = null;
  ui.desc.innerHTML = `<b>${r.n}.</b> ${r.t}`;
  irFase(app, fase);
  if (enLista) { const s = document.querySelector('.sel[aria-label="Reacción"]'); if (s) s.focus({ preventScroll: true }); } // con el teclado se pueden mirar varias seguidas
}

export const reacciones = {
  entrar(app) {
    mundo = new Mundo(app, { editable: false, ligero: true, ver: { simbolos: true, nombres: false, auto: false } });
    est = { nombres: true, simbolos: true, verBalanza: true, fase: 'mirar', pista: 0, foco: null, otra: null, cam: null, mol: { r: [], p: [] } };
    est.bal = crearBalanza(app);
    ui.desc = h('p', { class: 'ptxt' });
    ui.tabla = h('div', { class: 'tabla-env' });
    ui.masa = h('p', { class: 'ptxt suave' }); ui.casaTabla = h('div', {}, ui.tabla);
    const esc = {
      errores: ERRORES, foto: () => ({ fase: est.fase, coef: JSON.stringify(est.coef), otra: est.otra && est.otra.k, sale: est.plan && JSON.stringify(est.plan.R.sale) }),
      reaccionarAsi() { if (balanceada()) ponerCoef(app, enUno(est.reac)); irFase(app, 'ver'); if (ui.rep) ui.rep.fijar(1e6); },
      cambiarSub() { if (est.fase !== 'armar') irFase(app, 'armar'); const d = [...est.reac.p.map(([k], i) => [k, 'p', i]), ...est.reac.r.map(([k], i) => [k, 'r', i])].find(([k]) => cambiarSubindice(k).existe) || (elegir(app, REACCIONES[0], 'armar'), ['h2o', 'p', 0]); desmutar(app); mutar(app, d[1], d[2]); },
    };
    ui.nota = notaDeError(esc);
    app.panel.append(
      ui.desc,
      texto('<b>Mire qué pasa</b> dentro de la campana cerrada. Después <b>arme la ecuación:</b> cambie los números con + y − hasta que haya los mismos átomos de cada elemento a los dos lados, y compare con la animación.'),
      ui.nota.el,
      seccion('Conteo de átomos y masa', ui.casaTabla, ui.masa),
      (ui.etapas = h('div', { class: 'etapas', 'aria-label': 'Etapas de la reacción' }, ...PASOS.map((p, i) => h('span', { class: 'etapa' }, `${i + 1} · ${p.largo || p.t}`)))),
      (ui.cuenta = h('p', { class: 'ptxt' })),
      texto('Separar todos los átomos es una forma de contarlos: en la reacción real no quedan todos sueltos a la vez.', 'suave'),
      texto(`<b>Estados:</b> ${ESTADOS}.`, 'suave'),
      texto('El <b>coeficiente</b> dice cuántas moléculas hay; el <b>subíndice</b>, cuántos átomos tiene cada una. Para balancear solo se cambian los coeficientes: si cambiara un subíndice, sería otra sustancia.', 'suave'),
    );
    est.selector = segmentado([['mirar', 'Qué pasa'], ['armar', '1 · Armar<i> la ecuación</i>'], ['ver', '2 · Ver<i> la animación</i>']], 'mirar', (v) => irFase(app, v), 'selector-grande sg-tres');
    est.selector.dataset.reserva = ''; est.selector.firstChild.dataset.viaja = ''; // los enlaces dicen siempre si se estaba mirando la campana
    app.centro.append(est.selector);
    app.interaccion.activar(mundo, { herramientas: ['girar', 'medir'], alSeleccionar: (a) => mostrarFichaMundo(app, mundo, a) });
    const pd = panelDerecho(app, 'Retos', { abierto: false, clase: 'pd-retos', icono: RETO, alCambiar(si) { if (!si) return; if (app.compacto()) app.anuncio.quitarAviso(); if (!ui.retos) { ui.retos = tableroRetos(app, { retos: ECUACIONES, estado: () => ({ fase: est.fase, id: est.reac.id, coef: [...est.coef.r, ...est.coef.p] }), verEnEscena(r, v, res) {
      if (app.compacto()) app.abrirHoja(false);
      elegir(app, REACCIONES.find((x) => x.id === v.ver.id), 'armar');
      if (!res.bien && ERRORES[v.error]) consecuencia(esc, v.error); else ponerCoef(app, solucion(est.reac));
    } }); pd.cuerpo.append(ui.retos.el); } } });
    app.ganchos.resolver = () => ponerCoef(app, solucion(est.reac)); // los momentos del Modo docente la piden así: «Ver una solución» sale recién después de las pistas
    Object.assign(app.ganchos, { alAbrirEnlace: (trae) => { est.deEnlace = true; if (!trae) irFase(app, 'armar'); } });
    app.extra.vida = { parte: 'reacciones', campana: () => est.cam && est.cam.escena, errar: (id) => consecuencia(esc, id), foto: esc.foto, retos: () => ui.retos, pista: () => est.pista };
    elegir(app, REACCIONES[0]);
  },
  salir(app) { quitarEcuacionFija(); if (est) { soltarCampana(); if (est.otra && est.otra.g) { liberarGrupo(null, est.otra.g); est.otra.tl.salir(); } if (ui.retos) ui.retos.quitar(); app.atomos.quitar(); quitarPanelDer(app); liberarGrupo(app, est.fant); liberarGrupo(app, est.etq); liberarGrupo(app, est.bal.g); } if (mundo) { mundo.destruir(); mundo = null; } est = null; ui = {}; },
  actualizar(app, dt) {
    if (!mundo) return;
    if (est.cam) { est.cam.escena.actualizar(dt); return; }
    if (est.fase === 'armar' && app.camera.aspect !== est.aspecto && ponerForma(app)) { desmutar(app); construirReactantes(app); } // se giró el teléfono
    if (ui.rep) ponerInstante(app, ui.rep.actualizar(dt).t);
    moverBalanza(dt);
    mundo.actualizar(dt);
  },
  caja() { return !mundo ? null : est.cam ? est.cam.escena.caja() : cajaTotal(); },
  estado() { return est; },
  balanceada() { return est ? balanceada() : false; },
  elegirPorId(app, id) { const r = REACCIONES.find(x => x.id === id); if (r) elegir(app, r, 'armar'); },
};
