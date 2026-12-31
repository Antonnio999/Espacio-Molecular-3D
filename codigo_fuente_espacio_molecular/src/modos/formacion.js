// Formación de enlaces: el espacio parte vacío; se arrastran elementos desde la tabla, se acercan y se alejan.
// Fuerzas con flechas, electrones de valencia siempre visibles (la capa mira a la cámara) y enlaces que se forman y se rompen.
// En vez de avisos flotantes hay una ficha fija con los datos del par que se está moviendo (precalculados) y un historial corto.
import * as THREE from 'three';
import { h, seccion, segmentado, interruptor, boton, num, cargaTexto, sub as subTxt, instruccion, escribiendo, panelALaVista, aviso, carrusel, controlesPantalla, panelDerecho, quitarPanelDer, IC } from '../ui.js';
import { ICONOS } from '../interaccion.js';
import { EL, esMetal, esNoble, electronesValencia, valencia, tipoEnlace, radioCov, colorDe, tintaSobre, contar, formulaTexto, nombreDe, mcd, infoMol } from '../quimica.js';
import { GEO, matColor, matElemento, spriteTexto, cambiarTexto, flecha, ponerFlecha, colorPar, alFrente, estiloSimbolo } from '../graficos.js';
import { lugarLibre, separar } from '../formacion_calc.js';
import { paletaElementos, SIMBOLOS_PALETA } from '../panel_lab.js';
import { cajaMinima, miniAtomos } from './comun.js';
import { FORMACION, CATEGORIAS } from '../enlace_formacion.js';
import { activarHotbar, desactivarHotbar, marcar } from '../hotbar.js';
import { rotulo, esDeshacer, esRehacer } from '../plataforma.js';
import { sonido } from '../sonido.js';

const MAX_ATOMOS = 24, LADOS_ANILLO = 120; // con 72 lados, al acercarse en un teléfono el anillo se veía quebrado
const T_SEATRAEN = 2.6; // segundos en que se dibuja la atracción entre los iones recién formados
const C_GANADO = '#E0A200', C_COMP = '#18B4D8', C_ATRAE = '#1F9E4D', C_REPELE = '#D64545';
const C_ANILLO = { libre: '#8C97AB', falta: '#D08A00', completo: '#1F9E4D', noble: '#5AA6C8', metal: '#C9A227' };

/* ================= tabla precalculada: todos los pares de elementos de la paleta ================= */
const SIMB = SIMBOLOS_PALETA.filter(s => EL[s]);
// en los metales de transición se cuentan los electrones que ceden en su ion más común (Fe³⁺, Cu²⁺, Zn²⁺, Ag⁺, Au³⁺)
const veDe = (s) => electronesValencia(s) ?? valencia(s) ?? 0;
const tipo = (s) => esNoble(s) ? 'noble' : esMetal(s) ? 'metal' : 'nometal';
const PARES = new Map();
const clavePar = (a, b) => a < b ? a + '|' + b : b + '|' + a;
function datosPar(a, b) {
  const ta = tipo(a), tb = tipo(b), ea = EL[a].en, eb = EL[b].en;
  const dEN = ea != null && eb != null ? Math.abs(ea - eb) : null;
  const rc = (s) => EL[s].rc || 150, ri = (s) => (EL[s].ion ? EL[s].ion[1] : rc(s));
  const va = valencia(a) || 0, vb = valencia(b) || 0;
  let t, nombreT, elec, dist = null, formula = null, nombreC = null, orden = 0;
  if (ta === 'noble' || tb === 'noble') {
    t = 'nada'; nombreT = 'No forman enlace';
    elec = `${EL[ta === 'noble' ? a : b].n}: capa de valencia completa`;
  } else if (ta === 'metal' && tb === 'metal') {
    t = 'met'; nombreT = 'Enlace metálico'; elec = 'liberan sus electrones de valencia (mar de electrones)';
    dist = Math.round(rc(a) + rc(b)); formula = a === b ? a : null; nombreC = a === b ? `${EL[a].n} metálico` : 'aleación';
  } else if (ta === 'metal' || tb === 'metal') {
    const [m, x] = ta === 'metal' ? [a, b] : [b, a];
    const vm = valencia(m), vx = valencia(x), g = mcd(vm, vx);
    t = 'ion'; nombreT = 'Enlace iónico'; orden = Math.min(vm, vx);
    elec = `el ${EL[m].n.toLowerCase()} cede ${vm} e⁻ y el ${EL[x].n.toLowerCase()} recibe ${vx} e⁻`;
    dist = Math.round(ri(m) + ri(x));
    formula = formulaTexto({ [m]: vx / g, [x]: vm / g }); nombreC = nombreDe(formula, 2);
  } else {
    const tp = tipoEnlace(a, b);
    t = 'cov'; nombreT = a === b || tp.tipo === 'apolar' ? 'Covalente apolar' : 'Covalente polar';
    orden = Math.min(va, vb, 3);
    elec = `comparten ${orden === 1 ? '1 par' : orden + ' pares'} de electrones (enlace ${['', 'simple', 'doble', 'triple'][orden]})`;
    dist = Math.round((rc(a) + rc(b)) * (orden === 3 ? 0.78 : orden === 2 ? 0.87 : 1));
    if (a === b) { formula = va <= 3 && orden === va ? a + '2' : null; nombreC = formula ? nombreDe(formula, 2) || `${EL[a].n} (${a}₂)` : 'forma cadenas o redes'; }
    else { const g = mcd(va, vb); formula = formulaTexto({ [a]: vb / g, [b]: va / g }); nombreC = nombreDe(formula, 2); }
  }
  return { t, nombreT, dEN, elec, dist, formula, nombreC, orden };
}
for (let i = 0; i < SIMB.length; i++) for (let j = i; j < SIMB.length; j++) PARES.set(clavePar(SIMB[i], SIMB[j]), datosPar(SIMB[i], SIMB[j]));
const par = (a, b) => PARES.get(clavePar(a, b)) || datosPar(a, b);
const ELEM = new Map(SIMB.map(s => {
  const ve = veDe(s), v = valencia(s) ?? 0, t = tipo(s);
  const tiende = t === 'noble' ? 'no gana, pierde ni comparte electrones' : t === 'metal' ? `ceder ${v} e⁻ (queda ${s}${cargaTexto(v)})` : s === 'H' ? 'compartir 1 e⁻ o ganar 1 e⁻' : `compartir ${v} e⁻ o ganar ${v} e⁻ (queda ${s}${cargaTexto(-v)})`;
  return [s, { ve, v, tiende, en: EL[s].en }];
}));

let ultimoPtr = null, ptrLienzo = null; // último puntero, y el último que estuvo sobre el espacio 3D
let app = null, grupo = null, atomos = [], enlaces = [], vuelosE = [], flechas = [], ui = {}, opc = {}, fantasma = null, colocando = null, arrastre = null, foco = null, hover = null, historial = [], pila = [], futuro = [], refrescoT = 0;
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();

/* ---------- el piso ---------- */
// El estrado queda bien por debajo de donde se arma, y en un celular vertical, donde sobra alto, más abajo todavía. Es también un límite:
// ningún átomo (con toda su nube) baja de ahí, ni al ponerlo, ni al arrastrarlo, ni cuando se mueve solo.
const CAIDA = { ancha: 1, alta: 2.2 }, AIRE_PISO = 0.12;
function pisoY() {
  const c = app && app.libreCfg && app.libreCfg.caja; if (!c) return -Infinity;
  return c.min.y - (app.raiz.clientWidth < app.raiz.clientHeight ? CAIDA.alta : CAIDA.ancha);
}
export const alturaMinima = (s, piso) => piso + (rVal(s) + 0.22) * 1.12 + AIRE_PISO; // 1,12: la nube de un anión crece

/* ---------- datos de cada átomo ---------- */
const rCore = (s) => 0.26 + 0.3 * radioCov(s);
const rVal = (s) => rCore(s) + 0.48;
function cuentas(a) {
  let cov = 0, met = 0;
  for (const e of a.enl) { if (e.t === 'cov') cov += e.o; if (e.t === 'met') met++; }
  const ve = veDe(a.s), val = valencia(a.s) ?? 0;
  const anillo = ve - cov - a.dio + a.gano;
  const libres = tipo(a.s) === 'nometal' ? Math.max(0, val - cov - a.gano) : 0;
  const dar = tipo(a.s) === 'metal' ? Math.max(0, val - a.dio) : 0;
  return { ve, val, cov, met, anillo, libres, dar, q: a.dio - a.gano };
}
function estadoAtomo(a) {
  const c = cuentas(a);
  if (tipo(a.s) === 'noble') return 'noble';
  if (c.met) return 'metal';
  if (!a.enl.length) return 'libre';
  return c.libres === 0 && c.dar === 0 ? 'completo' : 'falta';
}
const nombre = (s) => EL[s].n.toLowerCase();

/* ---------- historial (en vez de avisos que tapan la pantalla) ---------- */
function anotar(txt, clase = '') {
  const ult = historial[0];
  if (ult && ult.txt === txt) ult.n++; else historial.unshift({ txt, n: 1, clase });
  historial = historial.slice(0, 5);
  if (ui.log) ui.log.innerHTML = historial.map(x => `<li class="${x.clase}">${x.txt}${x.n > 1 ? ` <span class="veces">×${x.n}</span>` : ''}</li>`).join('');
}

/* ---------- deshacer ---------- */
const sinNada = (t) => { anotar(t); if (!panelALaVista()) aviso(t, 'info', 2600); }; // la bitácora va dentro del panel
function foto(sep) {
  // al deshacer un enlace recién formado, los dos átomos quedan algo separados para que no se vuelvan a unir de inmediato
  const pos = new Map(atomos.map(a => [a, a.p.clone()]));
  if (sep) { const [x, y, d0] = sep; const u = y.p.clone().sub(x.p).normalize(), m = x.p.clone().add(y.p).multiplyScalar(0.5); pos.set(x, m.clone().addScaledVector(u, -d0)); pos.set(y, m.clone().addScaledVector(u, d0)); }
  return { at: atomos.map(a => ({ s: a.s, p: pos.get(a).toArray(), dio: a.dio, gano: a.gano })), en: enlaces.filter(e => e.listo).map(e => ({ i: atomos.indexOf(e.a), j: atomos.indexOf(e.b), t: e.t, o: e.o, n: e.n, d0: e.d0, m: e.m ? atomos.indexOf(e.m) : -1, nm: e.nm ? atomos.indexOf(e.nm) : -1 })) };
}
const PASOS = 50; // deshacer y rehacer: hasta 50 pasos (se vacían al salir de la sección)
function guardar(sep) { pila.push(foto(sep)); if (pila.length > PASOS) pila.shift(); futuro = []; } // un cambio nuevo cierra el camino de “rehacer”
function restaurar(f) {
  limpiarTodo();
  f.at.forEach(x => { const a = crearAtomo(x.s, new THREE.Vector3().fromArray(x.p)); a.dio = x.dio; a.gano = x.gano; });
  f.en.forEach(x => { const a = atomos[x.i], b = atomos[x.j]; const e = { a, b, t: x.t, o: x.o, n: x.n, d0: x.d0, prog: 1, listo: true, m: atomos[x.m], nm: atomos[x.nm], pend: 0 }; enlaces.push(e); a.enl.push(e); b.enl.push(e); });
  foco = null; hover = null;
}
function deshacer() {
  const f = pila.pop();
  if (!f) { sinNada('No hay nada que deshacer.'); return; }
  futuro.push(foto()); if (futuro.length > PASOS) futuro.shift();
  restaurar(f); sinEjemplo();
  anotar('Se deshizo el último cambio.');
  refrescar();
}
function rehacer() {
  const f = futuro.pop();
  if (!f) { sinNada('No hay nada que rehacer.'); return; }
  pila.push(foto()); if (pila.length > PASOS) pila.shift();
  restaurar(f); sinEjemplo();
  anotar('Se rehizo el cambio.');
  refrescar();
}

/* ---------- crear y quitar átomos ---------- */
function crearAtomo(s, p) {
  const g = new THREE.Group(); g.position.copy(p); grupo.add(g);
  const rc = rCore(s), rv = rVal(s);
  const nucleo = new THREE.Mesh(GEO.esfera, matElemento(s)); nucleo.scale.setScalar(rc); g.add(nucleo);
  const nube = new THREE.Mesh(GEO.esfera, new THREE.MeshStandardMaterial({ color: colorDe(s), transparent: true, opacity: 0.09, depthWrite: false }));
  nube.scale.setScalar(rv + 0.22); g.add(nube);
  const capa = new THREE.Group(); g.add(capa);
  const anillo = new THREE.Mesh(new THREE.TorusGeometry(rv, 0.026, 6, LADOS_ANILLO), new THREE.MeshBasicMaterial({ color: C_ANILLO.libre, transparent: true, opacity: 0.85 }));
  capa.add(anillo);
  // el símbolo va pegado a la cara de su bola, como en el resto de la app: si hay otro átomo delante, lo tapa. Antes se dibujaba por encima de
  // todo, y el símbolo del átomo de atrás aparecía escrito sobre el de adelante
  const etq = spriteTexto(s, 0.5, estiloSimbolo(colorDe(s)));
  nucleo.add(alFrente(etq)); rotularAtomo(etq, s, s, rc);
  const a = { s, g, nucleo, nube, capa, anillo, etq, rv, p: g.position, v: new THREE.Vector3(), enl: [], dio: 0, gano: 0, elec: [], fase: Math.random() * 6, qMostrada: 0, est: '' };
  atomos.push(a);
  return a;
}
function rotularAtomo(etq, s, txt, rc) {
  if (etq.userData.dice !== txt) cambiarTexto(etq, txt, estiloSimbolo(colorDe(s)));
  const alto = Math.min(0.5 * etq.userData.cuerpo, 1.75 * rc / etq.material.map.userData.aspecto); // «Ca²⁺» cabe en su bola
  etq.scale.set(alto * etq.material.map.userData.aspecto / rc, alto / rc, 1); // (es hija de la bola, que ya mide rc)
}
function borrarAtomo(a) {
  sinEjemplo();
  [...a.enl].forEach(e => soltarEnlace(e));
  grupo.remove(a.g);
  a.anillo.geometry.dispose(); a.anillo.material.dispose(); a.nube.material.dispose(); a.etq.material.dispose();
  atomos = atomos.filter(x => x !== a);
  if (foco && (foco.a === a || foco.b === a)) foco = null;
  if (hover === a) hover = null;
}
function limpiarTodo() {
  [...atomos].forEach(borrarAtomo);
  vuelosE.forEach(v => { grupo.remove(v.m); v.m.material.dispose(); }); vuelosE = [];
  enlaces.forEach(quitarMalla);
  enlaces = [];
}

/* ---------- enlaces ---------- */
function regla(a, b) {
  const ta = tipo(a.s), tb = tipo(b.s);
  if (ta === 'noble' || tb === 'noble') return { t: 'noble' };
  const ca = cuentas(a), cb = cuentas(b), suma = a.rv + b.rv;
  if (ta === 'metal' && tb === 'metal') return { t: 'met', puede: ca.met < 6 && cb.met < 6, d0: suma * 0.95 };
  if (ta === 'metal' || tb === 'metal') {
    const [m, nm] = ta === 'metal' ? [a, b] : [b, a];
    const cm = ta === 'metal' ? ca : cb, cn = ta === 'metal' ? cb : ca;
    return { t: 'ion', m, nm, puede: cm.dar > 0 && cn.libres > 0, n: Math.min(cm.dar, cn.libres), d0: suma * 0.92 };
  }
  return { t: 'cov', puede: ca.libres > 0 && cb.libres > 0, o: Math.min(ca.libres, cb.libres, 3), d0: suma * 0.76 };
}
const enlaceEntre = (a, b) => a.enl.find(e => e.a === b || e.b === b);
function formar(a, b, r) {
  guardar([a, b, r.d0 * 1.1]);
  const e = { a, b, t: r.t, o: r.o || 0, n: r.n || 0, d0: r.d0, prog: 0, listo: r.t !== 'ion' };
  enlaces.push(e); a.enl.push(e); b.enl.push(e);
  foco = { a, b };
  // un pequeño empujón fuera del plano para que la molécula tome su forma 3D (por ejemplo, el tetraedro del metano)
  [a, b].forEach(x => x.v.add(new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 1.2)));
  const oculto = !opc.tipo;
  if (r.t !== 'ion') sonido.tocar('enlace', { n: r.o || 1 }); // el iónico suena cuando el electrón llega y los iones se atraen
  if (r.t === 'ion') {
    e.m = r.m; e.nm = r.nm; e.pend = r.n;
    const uno = () => {
      if (!enlaces.includes(e)) return;
      if (e.pend <= 0) { e.listo = true; e.atrae = T_SEATRAEN; sonido.tocar('enlace:ion', { n: e.n }); refrescar(); return; } // recién ahora hay iones: se atraen
      volar(e.m, e.nm, () => { e.pend--; e.m.dio++; e.nm.gano++; uno(); });
    };
    uno();
    anotar(`${r.m.s} y ${r.nm.s} se unieron${oculto ? '' : `: el ${nombre(r.m.s)} cede ${r.n} e⁻`}`, 'ok');
  } else if (r.t === 'cov') anotar(`${a.s} y ${b.s} se unieron${oculto ? '' : `: comparten ${r.o === 1 ? '1 par' : r.o + ' pares'}`}`, 'ok');
  else anotar(`${a.s} y ${b.s} se unieron${oculto ? '' : ': mar de electrones'}`, 'ok');
  refrescar();
}
// el dibujo del enlace: los pares compartidos o la nube del mar de electrones (esa trae su propio material)
function quitarMalla(e) { if (!e.malla) return; grupo.remove(e.malla); if (e.malla.isMesh) e.malla.material.dispose(); e.malla = null; }
function soltarEnlace(e) {
  enlaces = enlaces.filter(x => x !== e);
  e.a.enl = e.a.enl.filter(x => x !== e); e.b.enl = e.b.enl.filter(x => x !== e);
  quitarMalla(e);
  if (e.t === 'ion') { const n = e.n - (e.pend || 0); e.m.dio -= n; e.nm.gano -= n; return n; }
  return 0;
}
function romper(e) {
  guardar();
  const n = soltarEnlace(e);
  sonido.tocar('enlace:romper');
  for (let i = 0; i < n; i++) volar(e.nm, e.m);
  foco = { a: e.a, b: e.b };
  anotar(`${e.a.s} y ${e.b.s} se separaron: se rompió el enlace`, 'roto');
  refrescar();
}

/* ---------- electrones que viajan ---------- */
function volar(de, a, fin = null) {
  const m = new THREE.Mesh(GEO.esferaB, new THREE.MeshStandardMaterial({ color: '#FFC83D', emissive: '#FFB000', emissiveIntensity: 1 }));
  m.scale.setScalar(0.13); grupo.add(m);
  sonido.tocar('foton:electron');
  vuelosE.push({ m, de, a, t: 0, dur: 2.5, fin }); // lento, para alcanzar a seguir al electrón
}
function actVuelos(dt) {
  vuelosE = vuelosE.filter(v => {
    v.t += dt;
    if (!atomos.includes(v.de) || !atomos.includes(v.a)) { grupo.remove(v.m); v.m.material.dispose(); return false; }
    const k = Math.min(1, v.t / v.dur), s = k * k * (3 - 2 * k);
    const u = v.a.p.clone().sub(v.de.p); const L = u.length() || 1; u.normalize();
    v.m.position.lerpVectors(v.de.p.clone().addScaledVector(u, v.de.rv), v.a.p.clone().addScaledVector(u, -v.a.rv), s);
    v.m.position.addScaledVector(app.camera.up, Math.sin(Math.PI * s) * Math.min(1, L * 0.25));
    if (k >= 1) { grupo.remove(v.m); v.m.material.dispose(); if (v.fin) v.fin(); return false; }
    return true;
  });
}

/* ---------- física ---------- */
const arrastrando = (a) => arrastre && (arrastre.a === a || (arrastre.todo && arrastre.todo.includes(a)));
function paso(dt) {
  const F = new Map(atomos.map(a => [a, new THREE.Vector3()]));
  const fuerzas = [];
  for (let i = 0; i < atomos.length; i++) for (let j = i + 1; j < atomos.length; j++) {
    const a = atomos[i], b = atomos[j];
    const u = b.p.clone().sub(a.p); const d = u.length() || 1e-3; u.divideScalar(d);
    const e = enlaceEntre(a, b);
    if (e) {
      const f = (d - e.d0) * 9;
      F.get(a).addScaledVector(u, f); F.get(b).addScaledVector(u, -f);
      if (d > e.d0 * 1.8) { romper(e); continue; }
      if (e.atrae > 0) { e.atrae -= dt; fuerzas.push({ a, b, u, k: 0.6 }); }
      else if (d < e.d0 * 0.85) fuerzas.push({ a, b, u, k: -Math.min(1, (e.d0 - d) * 2) });
      continue;
    }
    const r = regla(a, b);
    const contacto = r.puede ? r.d0 * 0.8 : (a.rv + b.rv) * 0.86;
    const captura = Math.max(r.d0 || 0, (a.rv + b.rv) * 0.86) * 2.1;
    if (r.puede && d < r.d0 * 1.15 && !arrastrando(a) && !arrastrando(b)) { formar(a, b, r); continue; }
    if (d < contacto) {
      const f = (contacto - d) * 14;
      F.get(a).addScaledVector(u, -f); F.get(b).addScaledVector(u, f);
      fuerzas.push({ a, b, u, k: -Math.min(1, 0.35 + (contacto - d)) });
    } else if (r.puede && d < captura) {
      const k = 1 - (d - r.d0) / (captura - r.d0);
      const f = 2.2 + 4 * k;
      F.get(a).addScaledVector(u, f); F.get(b).addScaledVector(u, -f);
      // un metal y un no metal todavía son átomos neutros: la atracción se dibuja recién con los iones (como en Enlace iónico)
      if (r.t !== 'ion') fuerzas.push({ a, b, u, k: Math.max(0.25, Math.min(1, k)) });
    }
  }
  for (const a of atomos) { // los vecinos se reparten alrededor (geometría molecular)
    const vec = a.enl.filter(e => e.t !== 'met').map(e => e.a === a ? e.b : e.a);
    if (vec.length < 2) continue;
    const c = cuentas(a);
    const dom = vec.length + (tipo(a.s) === 'nometal' ? Math.max(0, Math.round((c.anillo - c.libres) / 2)) : 0);
    const obj = dom <= 2 ? Math.PI : dom === 3 ? 2.094 : 1.911;
    for (let i = 0; i < vec.length; i++) for (let j = i + 1; j < vec.length; j++) {
      const u1 = vec[i].p.clone().sub(a.p).normalize(), u2 = vec[j].p.clone().sub(a.p).normalize();
      const cos = THREE.MathUtils.clamp(u1.dot(u2), -1, 1), th = Math.acos(cos), sn = Math.max(0.05, Math.sin(th));
      const g1 = u1.clone().multiplyScalar(cos).sub(u2).divideScalar(sn), g2 = u2.clone().multiplyScalar(cos).sub(u1).divideScalar(sn);
      const k = (obj - th) * 5;
      F.get(vec[i]).addScaledVector(g1, k); F.get(vec[j]).addScaledVector(g2, k);
      F.get(a).addScaledVector(g1, -k).addScaledVector(g2, -k);
    }
  }
  const piso = pisoY();
  for (const a of atomos) {
    if (arrastrando(a)) { a.v.set(0, 0, 0); continue; }
    a.v.addScaledVector(F.get(a), dt).multiplyScalar(Math.exp(-dt * 7));
    a.p.addScaledVector(a.v, dt);
    if (a.p.length() > 40) a.p.setLength(40);
    const y0 = alturaMinima(a.s, piso);
    if (a.p.y < y0) { a.p.y = y0; a.v.y = Math.max(0, a.v.y); }
  }
  // las bolas nunca se meten una en otra, tampoco mientras se arrastra: el que lleva la persona corre al otro
  for (let i = 0; i < atomos.length; i++) for (let j = i + 1; j < atomos.length; j++) {
    const a = atomos[i], b = atomos[j], fa = arrastrando(a), fb = arrastrando(b);
    if (fa && fb) continue;
    const s = separar(a.p, b.p, rCore(a.s), rCore(b.s), fa ? 'a' : fb ? 'b' : '');
    if (s) { a.p.add(s.a); b.p.add(s.b); }
  }
  return fuerzas;
}

/* ---------- dibujo ---------- */
function dibujar(fuerzas, dt) {
  const cam = app.camera;
  const der = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), adelante = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
  for (const a of atomos) {
    const c = cuentas(a);
    a.capa.quaternion.copy(cam.quaternion);
    a.fase += dt * 0.35;
    const total = opc.electrones ? Math.max(0, c.anillo) : 0;
    while (a.elec.length < total) { const m = new THREE.Mesh(GEO.esferaB, matColor(colorPar())); m.scale.setScalar(0.09); a.capa.add(m); a.elec.push(m); }
    while (a.elec.length > total) a.capa.remove(a.elec.pop());
    a.elec.forEach((m, i) => {
      const ang = a.fase + (i / total) * Math.PI * 2;
      m.position.set(Math.cos(ang) * a.rv, Math.sin(ang) * a.rv, 0.02);
      m.material = matColor(i >= total - a.gano ? C_GANADO : colorPar());
    });
    const est = estadoAtomo(a);
    if (est !== a.est) { a.est = est; a.anillo.material.color.set(C_ANILLO[est]); }
    a.anillo.material.opacity = total || est === 'completo' ? 0.85 : 0.25;
    a.anillo.scale.setScalar(hover === a ? 1.07 : 1);
    const q = c.q;
    if (q !== a.qMostrada) { a.qMostrada = q; rotularAtomo(a.etq, a.s, a.s + (q ? cargaTexto(q) : ''), rCore(a.s)); }
    const obj = q > 0 ? 0.82 : q < 0 ? 1.12 : 1;
    a.nube.scale.setScalar(THREE.MathUtils.lerp(a.nube.scale.x, (a.rv + 0.22) * obj, Math.min(1, dt * 4)));
  }
  for (const e of enlaces) {
    if (e.t === 'cov') {
      e.prog = Math.min(1, e.prog + dt * 1.6);
      if (!e.malla) { e.malla = new THREE.Group(); grupo.add(e.malla); e.pares = []; }
      while (e.pares.length < e.o * 2) { const m = new THREE.Mesh(GEO.esferaB, matColor(C_COMP, { emissive: new THREE.Color(C_COMP), emissiveIntensity: 0.4 })); m.scale.setScalar(0.1); e.malla.add(m); e.pares.push(m); }
      const u = e.b.p.clone().sub(e.a.p).normalize();
      const perp = new THREE.Vector3().crossVectors(u, adelante); if (perp.lengthSq() < 1e-4) perp.copy(der); perp.normalize();
      const mid = e.a.p.clone().add(e.b.p).multiplyScalar(0.5);
      const s = e.prog * e.prog * (3 - 2 * e.prog);
      e.pares.forEach((m, i) => {
        const p2 = Math.floor(i / 2), lado = i % 2 ? 1 : -1, off = (p2 - (e.o - 1) / 2) * 0.34;
        const fin = mid.clone().addScaledVector(perp, off).addScaledVector(u, lado * 0.11);
        const ini = (lado < 0 ? e.a.p.clone().addScaledVector(u, e.a.rv) : e.b.p.clone().addScaledVector(u, -e.b.rv)).addScaledVector(perp, off);
        m.position.lerpVectors(ini, fin, s);
      });
      e.malla.visible = opc.electrones;
    } else if (e.t === 'met') {
      if (!e.malla) { e.malla = new THREE.Mesh(GEO.esfera, new THREE.MeshStandardMaterial({ color: '#E8B84A', transparent: true, opacity: 0.18, depthWrite: false })); grupo.add(e.malla); }
      const L = e.a.p.distanceTo(e.b.p);
      e.malla.position.copy(e.a.p).add(e.b.p).multiplyScalar(0.5);
      e.malla.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), e.b.p.clone().sub(e.a.p).normalize());
      e.malla.scale.set(L / 2 + 0.6, 0.75, 0.75);
    }
  }
  let k = 0;
  if (opc.flechas) for (const f of fuerzas) for (const [x, sgn] of [[f.a, 1], [f.b, -1]]) {
    if (!flechas[k]) { const fl = { atr: flecha(C_ATRAE, 0.055), rep: flecha(C_REPELE, 0.055) }; grupo.add(fl.atr, fl.rep); flechas[k] = fl; }
    const fl = flechas[k++];
    const dir = f.u.clone().multiplyScalar(sgn);
    const L = 0.35 + 0.75 * Math.abs(f.k);
    // las flechas van por fuera de cada átomo: hacia el otro (atracción) o alejándose (repulsión)
    const borde = x.p.clone().addScaledVector(dir, -(x.rv + 0.22)).addScaledVector(adelante, -0.3);
    const lejos = borde.clone().addScaledVector(dir, -L);
    if (f.k > 0) { ponerFlecha(fl.atr, lejos, borde); fl.rep.visible = false; }
    else { ponerFlecha(fl.rep, borde, lejos); fl.atr.visible = false; }
  }
  for (; k < flechas.length; k++) { flechas[k].atr.visible = false; flechas[k].rep.visible = false; }
}

/* ---------- ficha fija (abajo a la derecha) y panel ---------- */
function estadoPar(a, b) {
  const d = a.p.distanceTo(b.p), e = enlaceEntre(a, b), r = regla(a, b);
  if (e) return !e.listo ? ['falta', 'Pasa el electrón…'] : e.atrae > 0 ? ['atraen', 'Se atraen'] : ['unidos', 'Unidos'];
  if (r.t === 'noble') return ['nada', d < (a.rv + b.rv) * 0.86 ? 'Se repelen' : 'No se atraen'];
  if (!r.puede) return ['nada', d < (a.rv + b.rv) * 0.86 ? 'Se repelen' : 'Ya no se unen'];
  if (d < r.d0 * 0.8) return ['repelen', 'Se repelen'];
  if (d < Math.max(r.d0, (a.rv + b.rv) * 0.86) * 2.1) return r.t === 'ion' ? ['cerca', 'Cerca, sin iones'] : ['atraen', 'Se atraen'];
  return ['lejos', 'Lejos'];
}
function frasePar(a, b, est) {
  const r = regla(a, b), e = enlaceEntre(a, b);
  if (e && !e.listo) return `El ${nombre(e.m.s)} cede electrones y el ${nombre(e.nm.s)} los recibe: así quedan los iones.`;
  if (e) return e.t === 'ion' ? 'Las cargas opuestas mantienen unidos a los iones. Si los separa, el enlace se rompe.' : e.t === 'met' ? 'El mar de electrones mantiene unidos a los átomos.' : 'Cada par compartido es atraído por los dos núcleos. Si los separa, el enlace se rompe.';
  if (r.t === 'noble') return 'El gas noble ya tiene su capa completa.';
  if (!r.puede) { const x = [a, b].find(z => { const c = cuentas(z); return c.libres === 0 && c.dar === 0; }) || a; return `El ${nombre(x.s)} ya completó su capa: no forma otro enlace.`; }
  if (est === 'cerca') { const [m, nm] = r.m === a ? [a, b] : [b, a]; return `Aún no hay iones que se atraigan. Suéltelo cerca: el ${nombre(m.s)} cederá ${r.n === 1 ? '1 electrón' : r.n + ' electrones'} al ${nombre(nm.s)}.`; }
  if (est === 'atraen') return 'Suéltelo cerca y se unirán.';
  if (est === 'repelen') return 'Las nubes de electrones se repelen.';
  return 'Acérquelos: aquí la fuerza es casi nula.';
}
function tarjeta() {
  const T = ui.card; if (!T) return;
  const fila = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const chip = (s) => `<span class="fe-s" style="--c:${colorDe(s)};color:${tintaSobre(colorDe(s))}">${s}</span>`;
  const solo = hover && !arrastre ? hover : (!foco && atomos.length === 1 ? atomos[0] : null);
  let html;
  if (solo) {
    const E = ELEM.get(solo.s) || { ve: veDe(solo.s), tiende: '', en: EL[solo.s].en };
    const c = cuentas(solo), est = estadoAtomo(solo);
    const estTxt = { libre: 'Sin enlaces', falta: `Le quedan ${c.libres || c.dar} e⁻ para unirse`, completo: 'Capa completa', noble: 'Gas noble', metal: 'En un metal' }[est];
    html = `<div class="fe-cab">${chip(solo.s)}<b>${EL[solo.s].n}</b><span class="fe-est e-${est}">${estTxt}</span></div><dl>${fila('Electrones de valencia', E.ve)}${fila('Electronegatividad', E.en != null ? num(E.en) : '—')}${fila('Tiende a', E.tiende)}${c.q ? fila('Carga', solo.s + cargaTexto(c.q)) : ''}</dl>`;
  } else {
    const f = foco && atomos.includes(foco.a) && atomos.includes(foco.b) ? foco : null;
    if (!f) html = atomos.length ? '<p class="fe-vacio">Acerque dos átomos para ver qué pasa entre ellos.</p>' : ui.info ? '<p class="fe-vacio">Todavía no hay átomos. Toque «Átomos» para poner el primero.</p>' : '';
    else {
      const { a, b } = f, P = par(a.s, b.s), [k, txt] = estadoPar(a, b), oculto = !opc.tipo;
      html = `<div class="fe-cab">${chip(a.s)}<span class="fe-linea"></span>${chip(b.s)}<span class="fe-est e-${k}">${txt}</span></div>
      <dl>${fila('Enlace', oculto ? '🔒 véalo en «Capas»' : P.nombreT)}${fila('Δ electroneg.', P.dEN != null ? num(P.dEN) : '—')}${P.t !== 'nada' && !oculto ? fila('Electrones', P.elec) : ''}${P.dist ? fila('Distancia', `≈ ${P.dist} pm`) : ''}${ejActual && ejActual.nombre ? fila('Compuesto', `${ejActual.f} · ${ejActual.nombre}`) : P.formula ? fila('Compuesto', `${subTxt(P.formula)}${P.nombreC ? ' · ' + P.nombreC : ''}`) : ''}</dl>
      <p class="fe-frase">${frasePar(a, b, k)}</p>`;
    }
  }
  if (html !== T._html) { T._html = html; T.innerHTML = html; }
  T.hidden = !html;
  if (html && !ui.info) {
    // la ficha no va encima de un átomo: si tapa a uno, se cambia de esquina (abajo a la derecha, arriba a la derecha o, con «Leer» cerrado, arriba a la izquierda). Si no hay dónde, o mientras se
    // arrastra, queda tenue
    const L = app.renderer.domElement.getBoundingClientRect(), ppu = L.height / (2 * Math.tan(THREE.MathUtils.degToRad(app.camera.fov) / 2));
    const P = atomos.map((x) => { const r = (rCore(x.s) * ppu) / Math.max(0.5, app.camera.position.distanceTo(x.p)) + 6, v = x.p.clone().project(app.camera); return { r, x: L.left + (v.x + 1) / 2 * L.width, y: L.top + (1 - v.y) / 2 * L.height }; });
    const tapa = () => { const R = T.getBoundingClientRect(); return P.some((q) => q.x + q.r > R.left && q.x - q.r < R.right && q.y + q.r > R.top && q.y - q.r < R.bottom); };
    let si = tapa();
    if (si && !arrastre && !colocando) {
      const poner = (c) => { T.classList.toggle('arriba', c === 'arriba'); T.classList.toggle('izq', c === 'izq'); }, antes = T.classList.contains('izq') ? 'izq' : T.classList.contains('arriba') ? 'arriba' : '';
      const otra = ['', 'arriba', 'izq'].filter((c) => c !== antes && !(c === 'izq' && !document.getElementById('panel').classList.contains('oculto'))).find((c) => { poner(c); return !tapa(); });
      if (otra === undefined) poner(antes); else si = false;
    }
    T.classList.toggle('tenue', si);
  }
}
function moleculas() {
  if (!ui.mol) return;
  const vistos = new Set(), grupos = [];
  for (const a of atomos) {
    if (vistos.has(a)) continue;
    const comp = [], st = [a]; vistos.add(a);
    while (st.length) { const x = st.pop(); comp.push(x); x.enl.forEach(e => { const y = e.a === x ? e.b : e.a; if (!vistos.has(y)) { vistos.add(y); st.push(y); } }); }
    if (comp.length > 1) grupos.push(comp);
  }
  let vidas = 0;
  ui.mol.innerHTML = grupos.length ? grupos.map(c => {
    const f = formulaTexto(contar(c.map(x => x.s)));
    const soloMet = c.every(y => tipo(y.s) === 'metal');
    const ok = c.every(x => soloMet || estadoAtomo(x) === 'completo') && !c.some(x => x.enl.some(e => !e.listo));
    const nm = nombreDe(f, 2);
    const m = ok ? infoMol(f) : null;
    const vida = m && vidas++ < 2 ? `<p class="vida mini"><b>En la vida real:</b> ${m.v}</p>` : '';
    return `<div class="ley"><span class="punto" style="background:${ok ? C_ANILLO.completo : C_ANILLO.falta}"></span>${m ? subTxt(m.f) : subTxt(f)}${nm ? ` <span class="suave">· ${nm}</span>` : ''}<b>${ok ? 'completa' : 'puede unirse a más'}</b></div>${vida}`;
  }).join('') : '<p class="ptxt suave">Aún no hay moléculas.</p>';
  ui.cuenta.textContent = atomos.length ? `${atomos.length} ${atomos.length > 1 ? 'átomos' : 'átomo'} · ${enlaces.length} ${enlaces.length === 1 ? 'enlace' : 'enlaces'}` : 'Espacio vacío';
}
function refrescar() { tarjeta(); moleculas(); app.atomos.marca(); }
// En el celular nada de esto va fijo sobre el 3D (1.7.0): la ficha se abre con «Info» y las herramientas, con «Átomos»
function segunPantalla() {
  const cel = app.compacto();
  if (cel && !ui.info) {
    ui.info = panelDerecho(app, 'Qué pasa aquí', { abierto: false, corto: 'Info', icono: IC.info, clase: 'pd-info' });
    ui.info.cuerpo.append(ui.card);
  } else if (!cel && ui.info) { app.raiz.append(ui.card); ui.info = null; quitarPanelDer(app); }
  tarjeta();
}
const APARTE = { mol: { nombre: 'Mover molécula', html: ICONOS.enlazar }, quitar: { nombre: 'Quitar', html: ICONOS.borrar } };

/* ---------- puntero ---------- */
function rayoDesde(e) {
  const r = app.renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, app.camera);
}
function puntoEnPlano(e, ref) {
  rayoDesde(e);
  const n = new THREE.Vector3(); app.camera.getWorldDirection(n);
  const plano = new THREE.Plane().setFromNormalAndCoplanarPoint(n, ref || app.controls.target);
  const p = new THREE.Vector3();
  return ray.ray.intersectPlane(plano, p) ? p : null;
}
// Con la cámara girada, dos átomos pueden verse juntos y estar lejos hacia el fondo: al acercar uno a otro en la pantalla queda a su
// misma profundidad (sin moverse de donde se ve) y así alcanzan a unirse. Después, nunca más abajo que el piso
const _cam = new THREE.Vector3(), _n = new THREE.Vector3();
function acomodar(p, s, fuera = []) {
  const cam = app.camera; cam.getWorldDirection(_n); _cam.copy(cam.position);
  const hondo = (v) => (v.x - _cam.x) * _n.x + (v.y - _cam.y) * _n.y + (v.z - _cam.z) * _n.z, d = hondo(p);
  let mejor = null;
  if (d > 0.5) for (const x of atomos) {
    if (fuera.includes(x)) continue;
    const dx = hondo(x.p); if (dx < 0.5) continue;
    const lejos = _cam.clone().addScaledVector(p.clone().sub(_cam), dx / d).distanceTo(x.p); // qué tan lejos se ven, medido a la altura del otro
    if (!mejor || lejos < mejor.lejos) mejor = { lejos, k: dx / d, alcance: (rVal(s) + x.rv) * 1.8 };
  }
  if (mejor) { const cerca = 1 - THREE.MathUtils.smoothstep(mejor.lejos, 0.55 * mejor.alcance, mejor.alcance); p.sub(_cam).multiplyScalar(1 + (mejor.k - 1) * cerca).add(_cam); }
  p.y = Math.max(p.y, alturaMinima(s, pisoY()));
  return p;
}
// donde va a quedar un átomo nuevo: bajo el puntero o, si ahí ya hay otro, justo al lado
const _der = new THREE.Vector3(), _arr = new THREE.Vector3();
function alLado(p, s) {
  _der.set(1, 0, 0).applyQuaternion(app.camera.quaternion); _arr.set(0, 1, 0).applyQuaternion(app.camera.quaternion);
  const q = lugarLibre(p, rCore(s), atomos.map((x) => ({ p: x.p, r: rCore(x.s) })), _der, _arr);
  return p.set(q.x, Math.max(q.y, alturaMinima(s, pisoY())), q.z);
}
const dondePoner = (e, s) => { const p = puntoEnPlano(e); return p && alLado(acomodar(p, s), s); };
const sobreLienzo = (e) => document.elementFromPoint(e.clientX, e.clientY) === app.renderer.domElement;
function atomoBajo(e) { rayoDesde(e); const hit = ray.intersectObjects(atomos.map(a => a.nube), false)[0]; return hit ? atomos.find(a => a.nube === hit.object) : null; }
function ponerFantasma(s) {
  quitarFantasma();
  const g = new THREE.Group();
  const m = new THREE.Mesh(GEO.esfera, new THREE.MeshStandardMaterial({ color: colorDe(s), transparent: true, opacity: 0.35, depthWrite: false })); m.scale.setScalar(rCore(s));
  const an = new THREE.Mesh(new THREE.TorusGeometry(rVal(s), 0.03, 6, LADOS_ANILLO), new THREE.MeshBasicMaterial({ color: '#2B6FE0', transparent: true, opacity: 0.6 }));
  const t = spriteTexto(`${s} · suelte aquí`, 0.34, { color: '#1E5AA8', fondo: 'rgba(255,255,255,0.9)', borde: '#9DB8E8', tam: 44, peso: 900, padding: 14, depthTest: false, orden: 20 });
  t.position.y = rVal(s) + 0.5;
  g.add(m, an, t); g.visible = false; g.userData.an = an;
  grupo.add(g); fantasma = g;
}
function quitarFantasma() { if (fantasma) { grupo.remove(fantasma); fantasma.traverse(o => { if (o.geometry && o.geometry.type === 'TorusGeometry') o.geometry.dispose(); if (o.material) o.material.dispose(); }); fantasma = null; } }
function empezarColocar(s, modo) {
  if (atomos.length >= MAX_ATOMOS) { ui.estado.textContent = `Hay ${MAX_ATOMOS} átomos, el máximo. Quite alguno para agregar otro.`; return; }
  colocando = { s, modo, movio: false };
  ponerFantasma(s);
  ui.paleta.querySelectorAll('.pal-b').forEach(x => x.classList.toggle('sel', x.dataset.s === s));
  ui.estado.textContent = modo === 'clic' ? `Toque el espacio para dejar el ${nombre(s)}. Esc cancela.` : '';
  // la vista previa aparece bajo el cursor; si el cursor está fuera del espacio (en el panel o la barra), aparece al centro y lo sigue apenas entre
  // si no, aparece donde estuvo el cursor por última vez dentro del espacio (o al centro)
  let p = ultimoPtr && sobreLienzo(ultimoPtr) ? dondePoner(ultimoPtr, s) : null;
  if (!p && modo === 'clic') p = (ptrLienzo && dondePoner(ptrLienzo, s)) || alLado(acomodar(app.controls.target.clone(), s), s);
  if (p && fantasma) { fantasma.visible = true; fantasma.position.copy(p); fantasma.userData.an.quaternion.copy(app.camera.quaternion); }
}
function terminarColocar() { colocando = null; marcar(-1); quitarFantasma(); if (ui.estado) ui.estado.textContent = ''; if (ui.paleta) ui.paleta.querySelectorAll('.pal-b.sel').forEach(x => x.classList.remove('sel')); }
function dejar(p) {
  guardar();
  const a = crearAtomo(colocando.s, p);
  sonido.tocar('agarrar:soltar');
  sinEjemplo();
  const cerca = atomos.filter(x => x !== a).sort((x, y) => x.p.distanceTo(a.p) - y.p.distanceTo(a.p))[0];
  foco = cerca ? { a: cerca, b: a } : null;
  terminarColocar();
  refrescar();
}
function molDe(a) { const vis = new Set([a]), st = [a]; while (st.length) { const x = st.pop(); x.enl.forEach(e => { const y = e.a === x ? e.b : e.a; if (!vis.has(y)) { vis.add(y); st.push(y); } }); } return [...vis]; }

// Con el dedo (1.7.0): mover un átomo parte de inmediato, pero ponerlo, quitarlo o ver su ficha espera a que el dedo se levante y solo
// ocurre si fue un toque. Si llega un segundo dedo era un pellizco: se suelta el átomo y los dos dedos mueven la vista
let espera = null;
function alBajar(e) {
  if (!app || app.pizarra.activa || app.toque.reenvia || e.button > 0 || !sobreLienzo(e)) return;
  if (e.pointerType === 'touch') {
    espera = null;
    if (app.toque.dedos() > 1) { if (arrastre) { const p = arrastre.dedo; arrastre = null; refrescar(); app.toque.aPellizco(p); } return; }
    const a = colocando ? null : atomoBajo(e);
    if (colocando || !a || opc.herr === 'quitar') { espera = { a }; return; } // la cámara también lo recibe: se puede girar
    espera = { a };
  }
  if (colocando) { const p = dondePoner(e, colocando.s); if (p) dejar(p); e.stopPropagation(); e.preventDefault(); return; }
  const a = atomoBajo(e);
  if (!a) return;
  e.stopPropagation(); e.preventDefault();
  sonido.tocar(opc.herr === 'quitar' ? 'enlace:romper' : 'agarrar');
  if (opc.herr === 'quitar') { guardar(); borrarAtomo(a); anotar(`Se quitó un átomo de ${nombre(a.s)}`); refrescar(); return; }
  app.controls.enabled = false;
  const todo = opc.herr === 'mol' ? molDe(a) : null;
  arrastre = { a, todo, dedo: { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY }, desde: puntoEnPlano(e, a.p), offs: (todo || [a]).map(x => x.p.clone()), ref: a.p.clone() };
  hover = null;
  ui.lienzo.style.cursor = 'grabbing';
}
function alMover(e) {
  if (!app || (e.pointerType === 'touch' && !e.isPrimary)) return;
  ultimoPtr = { clientX: e.clientX, clientY: e.clientY };
  const enEsp = sobreLienzo(e);
  if (enEsp) ptrLienzo = ultimoPtr;
  if (colocando) {
    if (colocando.modo === 'arrastre') colocando.movio = true;
    const p = enEsp ? dondePoner(e, colocando.s) : null;
    // al arrastrar, fuera del espacio se ve la fichita; con la tecla o el clic, la vista previa se queda esperando donde estaba
    if (fantasma) { if (p) { fantasma.visible = true; fantasma.position.copy(p); fantasma.userData.an.quaternion.copy(app.camera.quaternion); } else if (colocando.modo === 'arrastre') fantasma.visible = false; }
    return;
  }
  if (arrastre) {
    arrastre.dedo.clientX = e.clientX; arrastre.dedo.clientY = e.clientY;
    const p = puntoEnPlano(e, arrastre.ref); if (!p || !arrastre.desde) return;
    const van = arrastre.todo || [arrastre.a], i0 = van.indexOf(arrastre.a), unidos = arrastre.a.enl.map((x) => (x.a === arrastre.a ? x.b : x.a));
    const d = acomodar(p.sub(arrastre.desde).add(arrastre.offs[i0]), arrastre.a.s, [...van, ...unidos]).sub(arrastre.offs[i0]);
    const piso = pisoY(); van.forEach((x, i) => { d.y = Math.max(d.y, alturaMinima(x.s, piso) - arrastre.offs[i].y); }); // una molécula entera se detiene cuando su átomo más bajo llega al piso
    van.forEach((x, i) => { x.p.copy(arrastre.offs[i]).add(d); if (x.p.length() > 40) x.p.setLength(40); });
    const cerca = atomos.filter(x => !arrastrando(x)).sort((x, y) => x.p.distanceTo(arrastre.a.p) - y.p.distanceTo(arrastre.a.p))[0];
    if (cerca) foco = { a: cerca, b: arrastre.a };
    return;
  }
  if (e.pointerType === 'touch') return; // girando la vista, el dedo pasa por encima de los átomos: no elige ninguno
  const a = enEsp ? atomoBajo(e) : null;
  if (a !== hover) { hover = a; tarjeta(); }
  ui.lienzo.style.cursor = a ? (opc.herr === 'quitar' ? 'not-allowed' : 'grab') : '';
}
// un toque corto: pone el átomo que se eligió, quita el que se tocó o abre su ficha
function alTocar(e, a) {
  if (colocando) { const p = dondePoner(e, colocando.s); if (p) { app.toque.usar(); dejar(p); } return; }
  if (!a || !atomos.includes(a)) { if (hover) { hover = null; tarjeta(); } return; }
  app.toque.usar();
  if (opc.herr === 'quitar') { sonido.tocar('enlace:romper'); guardar(); if (hover === a) hover = null; borrarAtomo(a); anotar(`Se quitó un átomo de ${nombre(a.s)}`); refrescar(); return; }
  hover = a; tarjeta();
  if (ui.info) ui.info.abrir(true);
}
function alSoltar(e) {
  if (!app) return;
  if (e.pointerType === 'touch') {
    const s = espera; espera = null;
    if (arrastre && e.pointerId !== arrastre.dedo.pointerId) return;
    if (s && app.toque.corto()) { if (arrastre) { arrastre = null; app.controls.enabled = true; ui.lienzo.style.cursor = ''; } alTocar(e, s.a); return; }
  }
  // soltar sobre la barra rápida guarda el elemento en esa casilla (no lo coloca)
  const sobre = document.elementFromPoint(e.clientX, e.clientY);
  if (colocando && sobre && sobre.closest && sobre.closest('#hotbar')) { terminarColocar(); return; }
  if (colocando) {
    if (colocando.modo === 'arrastre') {
      if (sobreLienzo(e)) { const p = dondePoner(e, colocando.s); if (p) { dejar(p); return; } }
      colocando.modo = 'clic'; ui.estado.textContent = `Toque el espacio para dejar el ${nombre(colocando.s)}. Esc cancela.`;
    }
    return;
  }
  if (arrastre) { sonido.tocar('agarrar:soltar'); arrastre = null; app.controls.enabled = true; ui.lienzo.style.cursor = ''; refrescar(); }
}
// el sistema se quedó con el gesto: el átomo queda donde estaba el dedo
function alCortar(e) { espera = null; if (app && arrastre && arrastre.dedo.pointerId === e.pointerId) { arrastre = null; app.controls.enabled = true; refrescar(); } }
function alTecla(e) {
  if (!app || app.pizarra.activa) return; // al rayar, Ctrl+Z y Supr son de los trazos: aquí se deshacía el modelo
  if (escribiendo(e)) return;
  if (e.key === 'Escape' && colocando) { terminarColocar(); e.stopPropagation(); return; }
  if (esDeshacer(e)) { deshacer(); e.preventDefault(); e.stopPropagation(); return; }
  if (esRehacer(e)) { rehacer(); e.preventDefault(); e.stopPropagation(); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && hover) { guardar(); const s = hover.s; borrarAtomo(hover); anotar(`Se quitó un átomo de ${nombre(s)}`); refrescar(); e.preventDefault(); e.stopPropagation(); }
}

// los átomos que hay, con espacio alrededor para arrastrarlos y agregar otros
const AIRE = 1.15, FRENTE = new THREE.Vector3(0, 0.12, 1);
function cajaTrabajo() {
  const b = new THREE.Box3();
  atomos.forEach((x) => { b.expandByPoint(x.p.clone().addScalar(1.5)); b.expandByPoint(x.p.clone().addScalar(-1.5)); });
  return cajaMinima(b, app.compacto() && app.raiz.clientWidth < app.raiz.clientHeight ? 4.8 : 7.4, 3); // en un teléfono derecho no sobra ancho
}
const verTodo = (dir) => app.encuadrarLibre(cajaTrabajo(), dir, AIRE);

/* ---------- panel ---------- */
// los mismos de Enlace covalente e iónico, por categoría, y tres casos para comparar
const COMPARAR = { t: 'Para comparar', corto: 'Comparar' };
export const EJEMPLOS = [
  ...['homo', 'bin', 'ter'].flatMap((k) => FORMACION.filter((m) => m.cat === k && !['KBr', 'CaCl₂', 'Na₂O', 'Al₂O₃'].includes(m.f)).map((m) => ({ ...m, grupo: CATEGORIAS[k] }))),
  { f: 'Cl + 2 H', sub: 'un H queda solo', at: ['Cl', 'H', 'H'], grupo: COMPARAR, pista: 'Vea cuántos H se unen al Cl.' },
  { f: 'Metal', sub: 'mar de electrones', at: ['Na', 'Na', 'Na'], grupo: COMPARAR, pista: 'Tres átomos de sodio: vea qué pasa con sus electrones.' },
  { f: 'Gas noble', sub: 'neón y cloro', at: ['Ne', 'Cl'], grupo: COMPARAR, pista: 'Acérquelos y vea si se unen.' },
];
// de a dos, frente a frente; con más, el primero va al centro y los demás alrededor: así ninguno se une con el que no debe
function lugares({ at, pos, f }) {
  if (pos) return pos;
  // dentro del alcance de la atracción (en paso(): 2,1 veces la distancia de contacto), para que se unan solos
  const lejos = (s) => (rVal(at[0]) + rVal(s)) * 0.86 * 2.1 * 0.88;
  if (at.length === 2) { const x = f === 'HCl' ? 2.3 : lejos(at[1]) / 2; return [[-x, 0], [x, 0]]; } // el HCl parte lejos: lo une la persona
  const n = at.length - 1;
  // en línea recta el agua se quedaba recta: sus dos H llegan desde abajo y quedan en ángulo
  return at.map((_, i) => { const g = f === 'H₂O' ? Math.PI * (i === 1 ? 1.2 : 1.8) : Math.PI * (n === 3 ? 0.5 : 1) + (i - 1) / n * Math.PI * 2; const d = lejos(at[i]); return i ? [d * Math.cos(g), d * Math.sin(g)] : [0, 0]; });
}
let acercar = false; // en el teléfono, un ejemplo ya unido se ve chico con el encuadre de sus átomos sueltos: la vista se acerca una sola vez
let ejActual = null; // el ejemplo puesto, mientras la persona no agregue ni quite átomos
function sinEjemplo() { ejActual = null; if (ui.car) ui.car.poner(null); }
function ejemplo(id) {
  const x = EJEMPLOS.find((e) => e.f === id);
  guardar(); limpiarTodo(); terminarColocar();
  ejActual = x; ui.car.poner(id);
  // en las ternarias se acerca un grupo entero (el O con su H): átomo por átomo se rompería lo que ya está unido
  opc.herr = x.cat === 'ter' ? 'mol' : 'uno'; ui.herr.poner(opc.herr);
  const P = lugares(x);
  x.at.forEach((s, i) => crearAtomo(s, new THREE.Vector3(...P[i], 0)));
  foco = { a: atomos[0], b: atomos[1] };
  verTodo(new THREE.Vector3(0, 0.1, 1));
  acercar = app.compacto() && x.f !== 'HCl';
  anotar(`Ejemplo ${x.f}`);
  const pasa = x.sec === 'ionico';
  instruccion(app, `<b>${x.f}${x.nombre ? ` · ${x.nombre}` : ''}.</b> ${x.pista || (x.f === 'HCl' ? 'Acerque un átomo al otro: comparten 1 par de electrones.' : pasa ? 'Se unen solos: mire los electrones que pasan de un átomo al otro.' : 'Se unen solos: mire los electrones que comparten.')}`);
  refrescar();
}

export const formacion = {
  entrar(a) {
    app = a;
    grupo = new THREE.Group(); app.scene.add(grupo);
    atomos = []; enlaces = []; vuelosE = []; flechas = []; historial = []; pila = []; futuro = []; foco = null; hover = null; colocando = null; arrastre = null;
    opc = { tipo: false, flechas: true, electrones: true, herr: 'uno' };
    app.extra.formacion = { atomos: () => atomos, enlaces: () => enlaces, cuentas, pares: PARES, piso: pisoY, minimo: (a) => alturaMinima(a.s, pisoY()) };
    ui.lienzo = app.renderer.domElement;
    ui.card = h('aside', { class: 'ficha-enlace', hidden: true, 'aria-live': 'polite' });
    app.raiz.append(ui.card);
    ui.mol = h('div', { class: 'leyenda' });
    ui.cuenta = h('p', { class: 'fe-cuenta' });
    ui.log = h('ul', { class: 'fe-log' });
    ui.estado = h('p', { class: 'fe-estado' });
    ui.paleta = paletaElementos((s) => { if (!colocando || colocando.s !== s) empezarColocar(s, 'clic'); });
    ui.paleta.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('.pal-b'); if (b) empezarColocar(b.dataset.s, 'arrastre'); });
    const herr = ui.herr = segmentado([['uno', 'Mover átomo'], ['mol', 'Mover molécula'], ['quitar', 'Quitar']], 'uno', (v) => { opc.herr = v; app.atomos.marca(); if (v === 'quitar' && app.compacto()) aviso('Toque un átomo para quitarlo. Para volver a moverlos, elija «Mover átomo».', 'info', 4000); });
    herr.dataset.vistas = ''; // en el celular vertical ocupa su propia fila, bajo los ejemplos
    ui.car = carrusel(app, { items: EJEMPLOS.map((x) => ({ id: x.f, t: x.f, sub: x.sub, mini: miniAtomos(x.at), grupo: x.grupo })), valor: 'HCl', alCambiar: ejemplo, etiqueta: 'Ejemplos', vacio: 'Su armado', unidad: 'ejemplos', repite: true });
    controlesPantalla(app, ui.car);
    const ayuda = h('details', { class: 'fe-mas' }, h('summary', {}, '¿Qué significa cada color?'),
      h('div', { class: 'fe-ley', html: `<p><span class="dot" style="background:${colorPar()}"></span>electrón propio <span class="dot" style="background:${C_GANADO}"></span>recibido <span class="dot" style="background:${C_COMP}"></span>compartido</p><p><span class="aro" style="border-color:${C_ANILLO.completo}"></span>capa completa <span class="aro" style="border-color:${C_ANILLO.falta}"></span>puede unirse a más <span class="aro" style="border-color:${C_ANILLO.libre}"></span>sin enlaces</p><p><b style="color:${C_ATRAE}">→ ←</b> se atraen · <b style="color:${C_REPELE}">← →</b> se repelen</p><p class="suave">Lo que atrae o repele son cargas eléctricas: núcleos positivos y electrones negativos. Solo se dibuja la capa de valencia; gira para verse siempre de frente.</p>` }));
    app.panel.append(
      h('p', { class: 'ptxt', html: 'Acerque dos átomos: según cuántos electrones de valencia tengan, los <b>ceden</b>, los <b>comparten</b> o no se unen. La ficha de la escena explica cada caso.' }),
      h('p', { class: 'ptxt suave' }, 'Empiece con un ejemplo de la barra o ponga sus propios átomos: arrástrelos desde la lista de elementos o desde la barra rápida (teclas 1 a 0).'),
      seccion('Elementos', ui.paleta, ui.estado),
      (ui.secHerr = seccion('Herramienta', herr, ui.acc = h('div', { class: 'acciones' }, boton('Deshacer', deshacer, '', rotulo('deshacer')), boton('Rehacer', rehacer, '', rotulo('rehacer')), boton('Vaciar', () => { if (!atomos.length) return; guardar(); limpiarTodo(); foco = null; sinEjemplo(); anotar('Se vació el espacio'); refrescar(); }), boton('Centrar', () => verTodo(atomos.length ? app.camera.position.clone().sub(app.controls.target) : FRENTE.clone()), '', 'Muestra todos los átomos; sin átomos, vuelve a la vista inicial')))),
      seccion('Ver', h('div', { class: 'fe-ver' }, interruptor('Tipo de enlace', false, (v) => { opc.tipo = v; tarjeta(); }), interruptor('Flechas de fuerza', true, (v) => { opc.flechas = v; }), interruptor('Electrones', true, (v) => { opc.electrones = v; }))),
      seccion('Moléculas formadas', ui.cuenta, ui.mol),
      seccion('Últimos cambios', ui.log),
      ayuda,
    );
    window.addEventListener('pointerdown', alBajar, true);
    window.addEventListener('pointermove', alMover, true);
    window.addEventListener('pointerup', alSoltar, true);
    window.addEventListener('pointercancel', alCortar, true);
    window.addEventListener('keydown', alTecla, true);
    app.inmersiva = true;
    activarHotbar({
      alElegir: (s) => empezarColocar(s, 'clic'),
      alArrastrar: (s) => { if (!colocando || colocando.s !== s || colocando.modo !== 'arrastre') empezarColocar(s, 'arrastre'); },
      alCancelar: () => { if (colocando && colocando.modo === 'arrastre') { colocando.modo = 'clic'; ui.estado.textContent = `Toque el espacio para dejar el ${nombre(colocando.s)}.`; } },
    });
    app.atomos.poner({ titulo: 'Átomos y herramientas', piezas: [[herr, ui.secHerr], [ui.acc, ui.secHerr]], herramienta: () => APARTE[opc.herr] || null });
    segunPantalla(); app.alCambiarPantalla = segunPantalla;
    // dos átomos de ejemplo ya puestos, lejos para que no se unan solos (no cuentan para “Deshacer”)
    ejActual = EJEMPLOS.find((x) => x.f === 'HCl');
    crearAtomo('H', new THREE.Vector3(-2.3, 0, 0));
    crearAtomo('Cl', new THREE.Vector3(2.3, 0, 0));
    verTodo(FRENTE.clone());
    anotar('Hay un H y un Cl de ejemplo: arrastre uno hacia el otro.');
    instruccion(app, '<b>Elija dos átomos y acérquelos.</b> Puede empezar con el H y el Cl que ya están puestos.');
    refrescar();
  },
  salir() {
    window.removeEventListener('pointerdown', alBajar, true);
    window.removeEventListener('pointermove', alMover, true);
    window.removeEventListener('pointerup', alSoltar, true);
    window.removeEventListener('pointercancel', alCortar, true);
    window.removeEventListener('keydown', alTecla, true);
    if (app) { app.controls.enabled = true; app.inmersiva = false; app.alCambiarPantalla = null; app.atomos.quitar(); }
    espera = null; desactivarHotbar();
    quitarFantasma();
    if (grupo) { limpiarTodo(); app.scene.remove(grupo); }
    if (ui.card) ui.card.remove();
    atomos = []; enlaces = []; vuelosE = []; flechas = []; grupo = null; app = null; ui = {};
  },
  actualizar(a, dt) {
    if (!grupo) return;
    actVuelos(dt);
    const f = paso(dt);
    dibujar(f, dt);
    refrescoT += dt;
    if (refrescoT > 0.25) {
      refrescoT = 0; tarjeta();
      // solo si se unió solo: después de que la persona toma un átomo, la vista no se mueve
      if (acercar && (arrastre || colocando || !ejActual)) acercar = false;
      else if (acercar && !vuelosE.length && atomos.every((x) => x.enl.length)) { acercar = false; app.cambiarEncuadre(cajaTrabajo()); }
    }
  },
  piso: pisoY,
  cajaViva() { return grupo && atomos.length ? cajaTrabajo() : null; },
  caja() { return grupo && atomos.length ? new THREE.Box3().setFromObject(grupo) : null; },
};
