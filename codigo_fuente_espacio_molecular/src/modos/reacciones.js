// Reacciones químicas y ecuaciones, en dos momentos separados:
//   1 · armar la ecuación (coeficientes, conteo de átomos y balanza de masas)
//   2 · ver la animación (reproductor por pasos: se rompen enlaces, se reordenan, se forman otros)
import * as THREE from 'three';
import { h, aviso, seccion, boton, num, formulaHTML, sub, segmentado, reproductor, menuCapas, controlesPantalla, limpiarControles, cerrarVentanitas, menosMovimiento, IC } from '../ui.js';
import { EL, MOL, contar, formulaTexto, masaMolar, radioIon, radioCov, colorDe } from '../quimica.js';
import { GEO, ponerCilindro, spriteTexto, cambiarTexto, cambiarAlto, flecha, ponerFlecha } from '../graficos.js';
import { Mundo } from '../mundo.js';
import { mostrarFichaMundo } from '../fichas.js';
import { texto, letrero, liberarGrupo, propia, ecuacionFija } from './comun.js';
import { torno, geoViga, geoPlatillo, geoHilos } from '../piezas.js';
import { sonido } from '../sonido.js';

export const REACCIONES = [
  { id: 'agua', n: 'Formación de agua', r: [['h2', 2], ['o2', 1]], p: [['h2o', 2]], estados: { r: ['g', 'g'], p: ['l'] }, t: 'El hidrógeno arde en presencia de oxígeno y forma agua. Se usa como combustible limpio en algunos cohetes y buses.' },
  { id: 'metano', n: 'Combustión del metano', r: [['ch4', 1], ['o2', 2]], p: [['co2', 1], ['h2o', 2]], estados: { r: ['g', 'g'], p: ['g', 'g'] }, t: 'Es lo que ocurre en la llama de una cocina a gas natural: el metano reacciona con oxígeno. Se libera energía porque formar los enlaces del CO₂ y del H₂O entrega más de la que cuesta romper los del combustible y del O₂.' },
  { id: 'amoniaco', n: 'Síntesis del amoníaco', r: [['n2', 1], ['h2', 3]], p: [['nh3', 2]], estados: { r: ['g', 'g'], p: ['g'] }, t: 'Con esta reacción (proceso de Haber) se fabrican los fertilizantes nitrogenados.' },
  { id: 'hcl', n: 'Formación de cloruro de hidrógeno', r: [['h2', 1], ['cl2', 1]], p: [['hcl', 2]], estados: { r: ['g', 'g'], p: ['g'] }, t: 'El cloruro de hidrógeno disuelto en agua es el ácido clorhídrico, presente en el jugo gástrico.' },
  { id: 'nacl', n: 'Formación de cloruro de sodio', r: [['Na', 2], ['cl2', 1]], p: [['NaCl', 2]], estados: { r: ['s', 'g'], p: ['s'] }, t: 'El sodio (un metal) reacciona con el cloro (un gas tóxico) y forma la sal común. Aquí se muestra cada par de iones Na⁺ Cl⁻.' },
  { id: 'carbono', n: 'Combustión del carbono', r: [['C', 1], ['o2', 1]], p: [['co2', 1]], estados: { r: ['s', 'g'], p: ['g'] }, t: 'El carbón arde y forma dióxido de carbono. El carbono sólido se representa aquí como un átomo suelto.' },
  { id: 'peroxido', n: 'Descomposición del agua oxigenada', r: [['h2o2', 2]], p: [['h2o', 2], ['o2', 1]], estados: { r: ['ac'], p: ['l', 'g'] }, t: 'El agua oxigenada burbujea en una herida porque se descompone y libera oxígeno.' },
  { id: 'propano', n: 'Combustión del propano', r: [['c3h8', 1], ['o2', 5]], p: [['co2', 3], ['h2o', 4]], estados: { r: ['g', 'g'], p: ['g', 'g'] }, t: 'Es la reacción del gas licuado de los balones en estufas y calefones.' },
  { id: 'fotosintesis', n: 'Fotosíntesis', r: [['co2', 6], ['h2o', 6]], p: [['glucosa', 1], ['o2', 6]], estados: { r: ['g', 'l'], p: ['ac', 'g'] }, t: 'Las plantas usan la energía de la luz para transformar dióxido de carbono y agua en glucosa y oxígeno.' },
];

const ESTADOS = '(s) sólido · (l) líquido · (g) gaseoso · (ac) disuelto en agua';
// los tres momentos de la animación (segundos a velocidad ×1)
// `t` es el rótulo corto de la barra; `largo` va en «Leer» y la misma idea sale en la ecuación fija durante cada paso
const PASOS = [{ t: 'Se rompen enlaces', largo: 'Se rompen enlaces (absorbe energía)', dur: 2.5 }, { t: 'Los átomos se reordenan', dur: 3 }, { t: 'Se forman enlaces nuevos', largo: 'Se forman enlaces nuevos (libera energía)', dur: 2.5 }];
const T_UNIDOS = PASOS[0].dur + PASOS[1].dur;

export function especie(k) {
  if (MOL[k]) { const m = MOL[k]; return { at: m.at, b: m.b.map(([i, j, o]) => [i, j, o, 'cov']), formula: formulaTexto(contar(m.at.map(a => a[0]))), n: m.n }; }
  if (k === 'NaCl') { const d = radioIon('Na') + radioIon('Cl'); return { at: [['Na', -d / 2, 0, 0], ['Cl', d / 2, 0, 0]], b: [[0, 1, 1, 'ion']], formula: 'NaCl', n: 'Cloruro de sodio' }; }
  return { at: [[k, 0, 0, 0]], b: [], formula: k, n: EL[k].n };
}
function radioEsp(e) { let r = 0; e.at.forEach(([, x, y, z]) => { r = Math.max(r, Math.hypot(x, y, z)); }); return r + 0.9; }

let mundo = null, est = null, ui = {};

function conteo(lado) {
  const c = {};
  est.reac[lado].forEach(([k], i) => {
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
function distribuir(lado, coef) {
  const lista = est.reac[lado];
  const signo = lado === 'r' ? -1 : 1;
  const bloques = lista.map(([k], i) => {
    const e = especie(k), r = radioEsp(e), n = coef[i];
    const cols = Math.max(1, Math.ceil(Math.sqrt(n * 0.8)));
    const filas = Math.ceil(n / cols);
    return { k, e, r, n, cols, filas, ancho: cols * 2 * r, estado: est.reac.estados[lado][i] };
  });
  const sep = 1.2;
  const total = bloques.reduce((s, b) => s + b.ancho, 0) + sep * (bloques.length - 1);
  let x = signo < 0 ? -2.8 - total : 2.8;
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
  const ancho = (l) => { const { bloques } = distribuir(l, est.coef[l]); return bloques.reduce((a, b) => a + b.ancho, 0) + 1.2 * (bloques.length - 1) + 2.8; };
  return ancho('r') + ancho('p');
}
// Con un coeficiente nuevo son los mismos letreros: cambian el número, el tamaño y el lugar, y ninguno se apaga ni se vuelve a crear
function letreros(lado, fantasma) {
  const L = est.rot[lado] || (est.rot[lado] = { esp: [], cab: null }), OPT = fantasma ? { color: '#5B667A' } : {};
  const { bloques } = distribuir(lado, est.coef[lado]);
  const k = Math.max(1, anchoEscena() / 15); // letreros más grandes si la escena es ancha
  let alto = 0, x0 = Infinity, x1 = -Infinity;
  bloques.forEach((b, i) => {
    const top = b.filas * b.r;
    alto = Math.max(alto, top);
    x0 = Math.min(x0, b.x - b.ancho / 2); x1 = Math.max(x1, b.x + b.ancho / 2);
    const dice = `${b.n} ${sub(b.e.formula)} (${b.estado})`;
    if (!L.esp[i]) {
      const f = letrero(dice, 0.5 * k, OPT);
      const nombre = b.e.n.charAt(0).toUpperCase() + b.e.n.slice(1);
      const nm = spriteTexto(nombre, 0.3 * k, { color: '#5B667A', contorno: '#FFFFFF', tam: 44, peso: 800, depthTest: false, orden: 20 });
      if (fantasma) [f, nm].forEach(s => { s.material.opacity = 0.75; });
      f.userData.prio = nm.userData.prio = 1; // explican la escena: no se apagan aunque la pantalla sea baja
      est.etq.add(f, nm);
      L.esp[i] = { f, nm };
    }
    const { f, nm } = L.esp[i];
    if (f.userData.dice !== dice) cambiarTexto(f, dice, f.userData.opt);
    cambiarAlto(f, 0.5 * k); cambiarAlto(nm, 0.3 * k);
    f.position.set(b.x, top + 0.45 + 0.55 * k, 0);
    nm.position.set(b.x, top + 0.2 + 0.25 * k, 0);
  });
  const dos = lado === 'p' && fantasma; // en dos líneas: en el celular vertical no llega a los reactantes
  if (!L.cab) {
    L.cab = spriteTexto(lado === 'r' ? 'REACTANTES' : dos ? 'PRODUCTOS\nSE FORMARÁN' : 'PRODUCTOS', (dos ? 0.68 : 0.34) * k, { color: lado === 'r' ? '#1E5AA8' : '#2E8B57', contorno: '#FFFFFF', tam: 44, peso: 900, depthTest: false, orden: 20 });
    L.cab.userData.prio = 1;
    est.etq.add(L.cab);
  }
  cambiarAlto(L.cab, (dos ? 0.68 : 0.34) * k);
  L.cab.position.set((x0 + x1) / 2, alto + 0.6 + (dos ? 1.32 : 1.15) * k, 0);
}
/* ---------- las moléculas de cada lado: con un coeficiente nuevo se agregan, se quitan o se corren las que haga falta; las demás son las mismas ---------- */
function moleculaR(e, cen) {
  const A = e.at.map(([s, x, y, z]) => mundo.agregarAtomo(s, new THREE.Vector3(x, y, z).add(cen), { fijo: true }));
  e.b.forEach(([i, j, o, t]) => mundo.crearEnlace(A[i], A[j], o, t));
  return {
    llevar(c) { A.forEach((a, i) => a.p.set(...e.at[i].slice(1, 4)).add(c)); },
    quitar(app) { if (A.includes(mundo.sel)) app.ficha.ocultar(); A.forEach((a) => mundo.quitarAtomo(a)); },
  };
}
function moleculaP(e, cen) { // translúcida: la que se va a formar
  const g = new THREE.Group(), P = e.at.map(([, x, y, z]) => new THREE.Vector3(x, y, z)), ion = e.b.some(x => x[3] === 'ion');
  e.at.forEach(([s], i) => { const m = new THREE.Mesh(GEO.esfera, matF(colorDe(s))); m.scale.setScalar(radioKit(s, ion)); m.position.copy(P[i]); g.add(m); });
  e.b.forEach(([i, j, o]) => { const c = new THREE.Mesh(GEO.cil, matF('#B9C3D3')); ponerCilindro(c, P[i], P[j], o > 1 ? 0.1 : 0.075); g.add(c); });
  g.position.copy(cen); est.fant.add(g);
  return { llevar(c) { g.position.copy(c); }, quitar() { est.fant.remove(g); } };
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
  if (regimen === 'prod') { letreros('p', false); return; }
  if (regimen === 'reac') letreros('r', false);
  letreros('p', true);
  ponerFlechaMedio();
}
function ponerFlechaMedio() {
  const k = Math.max(1, anchoEscena() / 15), hay = est.rot.fl;
  if (hay && hay.k === k) return;
  if (hay) liberarGrupo(null, hay.g);
  const g = flecha('#9AA3B2', 0.13 * k);
  ponerFlecha(g, new THREE.Vector3(-1.1 * k, 0, 0), new THREE.Vector3(1.1 * k, 0, 0));
  est.etq.add(g); est.rot.fl = { g, k };
}

/* ---------- balanza de masas ---------- */
const masa = (c) => Object.entries(c).reduce((s, [el, n]) => s + EL[el].m * n, 0);
const OPT_BAL = (color) => ({ color, fondo: 'rgba(255,255,255,0.95)', borde: '#D5DBE5', tam: 44, peso: 800, padding: 14, depthTest: false, orden: 19 });
function crearBalanza(app) {
  const g = new THREE.Group();
  const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25 });
  const pie = propia(torno([[0, -0.98], [0.62, -0.98], [0.65, -0.93], [0.6, -0.86], [0.2, -0.74], [0.12, -0.6], [0.1, -0.24], [0.17, -0.14], [0.17, 0.1], [0.08, 0.17], [0, 0.18]]), mat('#5B667A'));
  const viga = propia(geoViga(1, 0.24, 0.22), mat('#8A93A3'));
  g.add(pie, viga);
  const platos = ['#1E5AA8', '#2E8B57'].map((color) => {
    const p = new THREE.Group();
    const disco = propia(geoPlatillo(1.15), mat(color)); disco.position.y = -0.95;
    const hilo = propia(geoHilos(1.15, 0.95), mat('#8A93A3')); hilo.position.y = -0.95;
    const t = spriteTexto('0 u', 0.5, OPT_BAL(color)); t.position.y = -1.62; // bajo el plato, sin pisarlo
    p.add(disco, hilo, t); g.add(p);
    return { p, t, color };
  });
  const veredicto = spriteTexto('Masa', 0.44, OPT_BAL('#17202E')); veredicto.position.y = 0.6; g.add(veredicto);
  app.scene.add(g);
  return { g, viga, platos, veredicto, L: 3, ang: 0, meta: 0 };
}
// tamaño y lugar de la balanza según lo ancha y alta que sea la escena
function ubicarBalanza() {
  const bal = est.bal;
  const k = Math.max(1, anchoEscena() / 15);
  let alto = 0;
  for (const l of ['r', 'p']) distribuir(l, est.coef[l]).bloques.forEach(b => { alto = Math.max(alto, b.filas * b.r); });
  bal.L = THREE.MathUtils.clamp(anchoEscena() * 0.2 / k, 3, 6);
  bal.g.scale.setScalar(k);
  bal.g.position.set(0, -alto - 1.4 * k, 0);
  bal.viga.scale.x = 2 * bal.L;
  const mR = masa(conteo('r')), mP = masa(conteo('p')), igual = Math.abs(mR - mP) < 0.01;
  const escribir = (s, t, color) => { if (s.userData.dice !== t) cambiarTexto(s, t, OPT_BAL(color)); };
  escribir(bal.platos[0].t, `Reactantes: ${num(mR, 2)} u`, bal.platos[0].color);
  escribir(bal.platos[1].t, `Productos: ${num(mP, 2)} u`, bal.platos[1].color);
  escribir(bal.veredicto, igual ? 'La masa se conserva' : 'Ecuación sin balancear', igual ? '#1F7A47' : '#B23A1E');
  bal.meta = igual ? 0 : THREE.MathUtils.clamp((mR - mP) / Math.max(mR, mP) * 0.35, -0.16, 0.16);
}
function moverBalanza(dt) {
  const bal = est.bal;
  bal.ang += (bal.meta - bal.ang) * Math.min(1, dt * 5);
  bal.viga.rotation.z = bal.ang;
  bal.platos.forEach(({ p }, i) => { const x = i ? bal.L : -bal.L; p.position.set(x * Math.cos(bal.ang), x * Math.sin(bal.ang), 0); });
}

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
  const p = distribuir('p', est.coef.p);
  p.out.forEach(({ cen, e }) => b.expandByPoint(cen.clone().addScalar(radioEsp(e))).expandByPoint(cen.clone().subScalar(radioEsp(e))));
  if (est.verBalanza) {
    const { g, L } = est.bal, k = g.scale.x, y = g.position.y;
    b.expandByPoint(new THREE.Vector3(-(L + 2) * k, y - 2.2 * k, 0)).expandByPoint(new THREE.Vector3((L + 2) * k, y + 0.9 * k, 0));
  }
  return b;
}
const encuadrar = (app, como) => app.encuadrarLibre(cajaTotal(), new THREE.Vector3(0, 0.12, 1), 1, como);

/* ---------- la animación: todo depende del instante t, así se puede pausar, retroceder y repetir ---------- */
// a qué lugar de los productos va cada átomo de los reactantes
function prepararPlan() {
  const { out } = distribuir('p', est.coef.p);
  const destinos = {};
  const productos = [];
  out.forEach(({ e, cen }) => {
    const idx = e.at.map(([s, x, y, z]) => {
      const p = new THREE.Vector3(x, y, z).add(cen);
      (destinos[s] = destinos[s] || []).push(p);
      return p;
    });
    productos.push({ e, idx });
  });
  const porEl = {};
  mundo.atomos.forEach(a => (porEl[a.s] = porEl[a.s] || []).push(a));
  const asignado = new Map(), enLugar = new Map();
  for (const s of Object.keys(destinos)) {
    const A = (porEl[s] || []).slice().sort((p, q) => p.p.y - q.p.y || p.p.x - q.p.x);
    const D = destinos[s].slice().sort((p, q) => p.y - q.y || p.x - q.x);
    D.forEach((d, k) => { if (A[k]) { asignado.set(A[k], d); enLugar.set(d, A[k]); } });
  }
  const centros = new Map();
  mundo.comps.forEach(c => { const cc = mundo.centroComp(c); c.atomos.forEach(a => centros.set(a, cc)); });
  const enlR = mundo.enlaces.map(e => [e.a, e.b, e.o, e.t]);
  const enlP = [];
  productos.forEach(({ e, idx }) => e.b.forEach(([i, j, o, t]) => { const A = enLugar.get(idx[i]), B = enLugar.get(idx[j]); if (A && B) enlP.push([A, B, o, t]); }));
  const orden = (l) => l.reduce((n, [, , o]) => n + o, 0);
  est.plan = {
    regimen: 'reac', t: 0, enlR, enlP, rotos: orden(enlR), formados: orden(enlP),
    datos: mundo.atomos.map(a => {
      const dir = a.p.clone().sub(centros.get(a) || a.p);
      if (dir.lengthSq() < 1e-4) dir.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
      dir.normalize();
      return { a, ini: a.p.clone(), sep: a.p.clone().addScaledVector(dir, 0.9), fin: asignado.get(a) || a.p.clone() };
    }),
  };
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
      d.a.p.y += Math.sin(Math.PI * s) * 1.4;
    }
    d.a.dom = null;
  }
  const regimen = t <= 0 ? 'reac' : t < T_UNIDOS ? 'rotos' : 'prod';
  if (regimen === P.regimen) return;
  P.regimen = regimen;
  [...mundo.enlaces].forEach(e => mundo.quitarEnlace(e));
  (regimen === 'reac' ? P.enlR : regimen === 'prod' ? P.enlP : []).forEach(([a, b, o, tt]) => mundo.crearEnlace(a, b, o, tt));
  if (est.fant) est.fant.visible = regimen !== 'prod';
  rotular();
  if (regimen === 'prod') est.hecho = true;
  ui.cuenta.innerHTML = regimen === 'prod' ? `Se rompieron <b>${P.rotos}</b> enlaces y se formaron <b>${P.formados}</b> nuevos. Los átomos son los mismos: solo cambió cómo están unidos.` : '';
}

// en la ecuación fija se enciende lo que está pasando: reactantes, flecha o productos
function marcarEcuacion(i) {
  const E = ui.fija; if (!E) return;
  const P = est.plan, n = (x) => `${x} ${x === 1 ? 'enlace' : 'enlaces'}`;
  if (i === 0 && P) E.marcar(E.reactantes, `Se ${P.rotos === 1 ? 'rompe' : 'rompen'} ${n(P.rotos)}: eso absorbe energía`);
  else if (i === 1) E.marcar([E.flecha], 'Los átomos se reordenan: no aparece ni desaparece ninguno');
  else if (i === 2 && P) E.marcar(E.productos, `Se ${P.formados === 1 ? 'forma' : 'forman'} ${n(P.formados)}: eso libera energía`);
  else if (i === 3) E.marcar([], 'Hay los mismos átomos antes y después: la masa se conserva');
  else E.marcar([], 'Antes de reaccionar');
}
function marcarEtapa(i) {
  marcarEcuacion(i);
  if (!ui.etapas) return;
  [...ui.etapas.children].forEach((x, k) => { x.classList.toggle('on', k === i); x.classList.toggle('ok', k < i); });
}
const problema = () => {
  const a = conteo('r'), b = conteo('p');
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(s => a[s] !== b[s]).map(s => `${EL[s].n.toLowerCase()} (${a[s] || 0} en reactantes y ${b[s] || 0} en productos)`).join(' y ');
};
// cambia entre “armar la ecuación” y “ver la animación”
function irFase(app, fase) {
  if (fase === 'ver' && !balanceada()) {
    est.selector.poner('armar');
    aviso(`Así escrita, la ecuación describe algo que no puede ocurrir: no coinciden los átomos de ${problema()}. Cambie los coeficientes.`, 'alerta', 6500);
    if (ui.ec) { ui.ec.classList.remove('sacudir'); void ui.ec.offsetWidth; ui.ec.classList.add('sacudir'); }
    return;
  }
  est.fase = fase;
  est.selector.poner(fase);
  marcarEtapa(-1); ui.cuenta.innerHTML = '';
  app.ficha.ocultar();
  pintarBarra(app);
  construirReactantes(app);
  if (fase === 'ver') { prepararPlan(); ui.rep.reproducir(); }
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
  ui.fija = ecuacionFija(app, partes, 'Ecuación balanceada');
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
  quitarEcuacionFija();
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
function ecuacion(app) {
  const cont = h('div', { class: 'ecuacion', 'aria-label': 'Ecuación química' });
  const fila = h('div', { class: 'ec-fila' });
  const sel = h('select', { class: 'sel', 'aria-label': 'Reacción', onchange: (e) => elegir(app, REACCIONES.find(r => r.id === e.target.value)) },
    ...REACCIONES.map(r => h('option', { value: r.id }, r.n)));
  sel.value = est.reac.id; sel.style.width = 'auto';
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
      ui.cuadros[lado][i] = { val, mas, menos };
      fila.append(h('span', { class: 'esp' },
        h('span', { class: 'coef-ctrl' }, mas, val, menos),
        h('span', { class: 'form', html: `${formulaHTML(e.formula)}<small class="est" title="${ESTADOS}">(${est.reac.estados[lado][i]})</small>` })));
    });
  });
  fila.append((ui.estadoEc = h('span', { class: 'estado-ec' })));
  const acc = h('div', { class: 'ec-acc' },
    // con la ecuación balanceada el botón se destaca: el paso a la animación lo decide quien mira
    (ui.verEc = boton('Ver la animación', () => irFase(app, 'ver'), 'primario', 'Si la ecuación está balanceada, muestra cómo se reordenan los átomos')),
    boton('Solución', () => { ponerCoef(app, { r: est.reac.r.map(x => x[1]), p: est.reac.p.map(x => x[1]) }); aviso('Estos coeficientes balancean la ecuación. Toque <b>Ver la animación</b>.', 'info', undefined, { explica: true }); }, '', 'Muestra los coeficientes correctos'),
    boton('↺ Reiniciar', () => { app.ficha.ocultar(); ponerCoef(app, enUno(est.reac)); aviso('Todo volvió al comienzo: cada coeficiente está en 1.', 'info', 2600); }, '', 'Vuelve al comienzo: todos los coeficientes en 1, como al abrir la reacción'),
    capas(app));
  cont.append(sel, h('span', { class: 'dk-sep', 'aria-hidden': 'true' }), fila, acc);
  app.barra.append(cont);
  ui.ec = cont;
  escribirEcuacion();
  app.refrescarBarra();
}
function escribirEcuacion() {
  const ok = balanceada(), tope = (b, si) => { if (si) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };
  for (const l of ['r', 'p']) ui.cuadros[l].forEach(({ val, mas, menos }, i) => { const n = est.coef[l][i]; val.textContent = String(n); tope(mas, n >= 9); tope(menos, n <= 1); });
  ui.estadoEc.className = 'estado-ec ' + (ok ? 'ok' : 'no'); ui.estadoEc.textContent = ok ? 'Balanceada' : 'Sin balancear';
  ui.verEc.classList.toggle('destacado', ok);
}
const enUno = (r) => ({ r: r.r.map(() => 1), p: r.p.map(() => 1) });
// coeficientes nuevos para la misma reacción: todo se corrige en su lugar (moléculas, letreros, balanza, barra y conteo)
function ponerCoef(app, coef) {
  est.coef = coef; est.hecho = false;
  app.anuncio.quitarAviso(); // «¡Balanceada!» deja de ser cierto con el próximo clic
  ponerMoleculas(app); letreros('r', false); letreros('p', true); ponerFlechaMedio(); ubicarBalanza();
  escribirEcuacion(); pintarPanel(app);
  encuadrar(app, menosMovimiento() ? { dur: 0.1 } : { suave: 'vivo' }); // con clics seguidos la cámara persigue a la escena: no parte de nuevo con cada uno, ni la imagen pestañea
}
function cambiarCoef(app, lado, i, d) {
  const v = est.coef[lado][i] + d;
  if (v < 1 || v > 9) return;
  const coef = { r: [...est.coef.r], p: [...est.coef.p] };
  coef[lado][i] = v;
  ponerCoef(app, coef);
  if (balanceada()) sonido.tocar('acierto'); else sonido.tocar('nota', { x: v / 9 }); // el tono sube y baja con el coeficiente
  if (balanceada()) aviso('¡Balanceada! Hay los mismos átomos de cada elemento a ambos lados. Toque <b>Ver la animación</b>.', 'ok', 4500, { explica: true });
}

function pintarPanel(app) {
  const a = conteo('r'), b = conteo('p');
  const els = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  const mR = masa(a), mP = masa(b);
  ui.tabla.innerHTML = `<table class="tablita"><thead><tr><th>Elemento</th><th>Reactantes</th><th>Productos</th><th></th></tr></thead><tbody>${els.map(s => `<tr class="${a[s] === b[s] ? 'ok' : 'no'}"><td>${EL[s].n} (${s})</td><td>${a[s] || 0}</td><td>${b[s] || 0}</td><td>${a[s] === b[s] ? '✓' : '✗'}</td></tr>`).join('')}</tbody></table>`;
  ui.masa.innerHTML = `Masa de los reactantes: <b>${num(mR, 2)} u</b> · masa de los productos: <b>${num(mP, 2)} u</b>${Math.abs(mR - mP) < 0.01 ? ' · se conserva la masa (ley de Lavoisier)' : ' · mientras no esté balanceada, la ecuación no respeta la conservación de la masa'}`;
}

function elegir(app, r) {
  est.reac = r;
  est.coef = enUno(r);
  est.hecho = false; est.fase = 'armar';
  est.selector.poner('armar');
  marcarEtapa(-1); ui.cuenta.innerHTML = '';
  ui.desc.innerHTML = `<b>${r.n}.</b> ${r.t}`;
  app.ficha.ocultar();
  construirReactantes(app); pintarBarra(app); pintarPanel(app);
}

export const reacciones = {
  entrar(app) {
    mundo = new Mundo(app, { editable: false, ver: { simbolos: true, nombres: false, auto: false } });
    est = { nombres: true, simbolos: true, verBalanza: true, fase: 'armar' };
    est.bal = crearBalanza(app);
    ui.desc = h('p', { class: 'ptxt' });
    ui.tabla = h('div', { class: 'tabla-env' });
    ui.masa = h('p', { class: 'ptxt suave' });
    app.panel.append(
      ui.desc,
      texto('<b>Primero arme la ecuación:</b> ajuste los coeficientes con + y − hasta que haya los mismos átomos de cada elemento a ambos lados. <b>Después mire la animación</b> y compare.'),
      seccion('Conteo de átomos y masa', ui.tabla, ui.masa),
      (ui.etapas = h('div', { class: 'etapas', 'aria-label': 'Etapas de la reacción' }, ...PASOS.map((p, i) => h('span', { class: 'etapa' }, `${i + 1} · ${p.largo || p.t}`)))),
      (ui.cuenta = h('p', { class: 'ptxt' })),
      texto('Separar todos los átomos es una forma de contarlos: en la reacción real no quedan todos sueltos a la vez.', 'suave'),
      texto(`<b>Estados:</b> ${ESTADOS}.`, 'suave'),
      texto('El <b>coeficiente</b> dice cuántas moléculas hay; el <b>subíndice</b>, cuántos átomos tiene cada una. Para balancear solo se cambian los coeficientes: si cambiara un subíndice, sería otra sustancia.', 'suave'),
    );
    est.selector = segmentado([['armar', '1 · Armar la ecuación'], ['ver', '2 · Ver la animación']], 'armar', (v) => irFase(app, v), 'selector-grande');
    est.selector.dataset.reserva = '';
    app.centro.append(est.selector);
    app.interaccion.activar(mundo, { herramientas: ['girar', 'medir'], alSeleccionar: (a) => mostrarFichaMundo(app, mundo, a) });
    elegir(app, REACCIONES[0]);
  },
  salir(app) { quitarEcuacionFija(); if (est) { liberarGrupo(app, est.fant); liberarGrupo(app, est.etq); liberarGrupo(app, est.bal.g); } if (mundo) { mundo.destruir(); mundo = null; } est = null; ui = {}; },
  actualizar(app, dt) {
    if (!mundo) return;
    if (ui.rep) ponerInstante(app, ui.rep.actualizar(dt).t);
    moverBalanza(dt);
    mundo.actualizar(dt);
  },
  caja() { return mundo ? cajaTotal() : null; },
  estado() { return est; },
  balanceada() { return est ? balanceada() : false; },
  elegirPorId(app, id) { const r = REACCIONES.find(x => x.id === id); if (r) elegir(app, r); },
};
