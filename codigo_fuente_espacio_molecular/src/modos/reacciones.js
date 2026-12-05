// Reacciones químicas y ecuaciones: balancear y ver cómo se reordenan los átomos
import * as THREE from 'three';
import { h, aviso, seccion, boton, interruptor, num, formulaHTML, sub, segmentado } from '../ui.js';
import { EL, MOL, contar, formulaTexto, masaMolar, radioIon, radioCov, colorDe } from '../quimica.js';
import { GEO, ponerCilindro, spriteTexto } from '../graficos.js';
import { Mundo } from '../mundo.js';
import { mostrarFichaMundo } from '../fichas.js';
import { reiniciarUI, texto, vista, letrero, liberarGrupo } from './comun.js';

export const REACCIONES = [
  { id: 'agua', n: 'Formación de agua', r: [['h2', 2], ['o2', 1]], p: [['h2o', 2]], t: 'El hidrógeno arde en presencia de oxígeno y forma agua. Se usa como combustible limpio en algunos cohetes y buses.' },
  { id: 'metano', n: 'Combustión del metano', r: [['ch4', 1], ['o2', 2]], p: [['co2', 1], ['h2o', 2]], t: 'Es lo que ocurre en la llama de una cocina a gas natural: el metano reacciona con oxígeno y libera energía.' },
  { id: 'amoniaco', n: 'Síntesis del amoníaco', r: [['n2', 1], ['h2', 3]], p: [['nh3', 2]], t: 'Con esta reacción (proceso de Haber) se fabrican los fertilizantes nitrogenados.' },
  { id: 'hcl', n: 'Formación de cloruro de hidrógeno', r: [['h2', 1], ['cl2', 1]], p: [['hcl', 2]], t: 'El cloruro de hidrógeno disuelto en agua es el ácido clorhídrico, presente en el jugo gástrico.' },
  { id: 'nacl', n: 'Formación de cloruro de sodio', r: [['Na', 2], ['cl2', 1]], p: [['NaCl', 2]], t: 'El sodio (un metal) reacciona con el cloro (un gas tóxico) y forma la sal común. Aquí se muestra cada par de iones Na⁺ Cl⁻.' },
  { id: 'carbono', n: 'Combustión del carbono', r: [['C', 1], ['o2', 1]], p: [['co2', 1]], t: 'El carbón arde y forma dióxido de carbono. El carbono sólido se representa aquí como un átomo suelto.' },
  { id: 'peroxido', n: 'Descomposición del agua oxigenada', r: [['h2o2', 2]], p: [['h2o', 2], ['o2', 1]], t: 'El agua oxigenada burbujea en una herida porque se descompone y libera oxígeno.' },
  { id: 'propano', n: 'Combustión del propano', r: [['c3h8', 1], ['o2', 5]], p: [['co2', 3], ['h2o', 4]], t: 'Es la reacción del gas licuado de los balones en estufas y calefones.' },
  { id: 'fotosintesis', n: 'Fotosíntesis', r: [['co2', 6], ['h2o', 6]], p: [['glucosa', 1], ['o2', 6]], t: 'Las plantas usan la energía de la luz para transformar dióxido de carbono y agua en glucosa y oxígeno.' },
];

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
    return { k, e, r, n, cols, filas, ancho: cols * 2 * r };
  });
  const sep = 1.2;
  const total = bloques.reduce((s, b) => s + b.ancho, 0) + sep * (bloques.length - 1);
  let x = signo < 0 ? -2.8 - total : 2.8;
  const out = [];
  bloques.forEach(b => {
    for (let c = 0; c < b.n; c++) {
      const i = c % b.cols, j = Math.floor(c / b.cols);
      const cen = new THREE.Vector3(x + (i + 0.5) * 2 * b.r, ((b.filas - 1) / 2 - j) * 2 * b.r, 0);
      out.push({ e: b.e, cen, k: b.k });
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
function letreros(lado, fantasma) {
  const { bloques } = distribuir(lado, est.coef[lado]);
  const k = Math.max(1, anchoEscena() / 15); // letreros más grandes si la escena es ancha
  let alto = 0, x0 = Infinity, x1 = -Infinity;
  bloques.forEach(b => {
    const top = b.filas * b.r;
    alto = Math.max(alto, top);
    x0 = Math.min(x0, b.x - b.ancho / 2); x1 = Math.max(x1, b.x + b.ancho / 2);
    const f = letrero(`${b.n} ${sub(b.e.formula)}`, 0.5 * k, fantasma ? { color: '#5B667A' } : {});
    f.position.set(b.x, top + 0.45 + 0.55 * k, 0);
    const nombre = b.e.n.charAt(0).toUpperCase() + b.e.n.slice(1);
    const nm = spriteTexto(nombre, 0.3 * k, { color: '#5B667A', contorno: '#FFFFFF', tam: 44, peso: 800, depthTest: false, orden: 20 });
    nm.position.set(b.x, top + 0.2 + 0.25 * k, 0);
    est.etq.add(f, nm);
  });
  const cab = spriteTexto(lado === 'r' ? 'REACTANTES' : fantasma ? 'PRODUCTOS · LO QUE SE FORMARÁ' : 'PRODUCTOS', 0.34 * k, { color: lado === 'r' ? '#1E5AA8' : '#2E8B57', contorno: '#FFFFFF', tam: 44, peso: 900, depthTest: false, orden: 20 });
  cab.position.set((x0 + x1) / 2, alto + 0.6 + 1.15 * k, 0);
  est.etq.add(cab);
}
function fantasmas() {
  liberarGrupo(null, est.fant);
  est.fant = new THREE.Group(); mundo.app.scene.add(est.fant);
  const { out } = distribuir('p', est.coef.p);
  out.forEach(({ e, cen }) => {
    const P = e.at.map(([s, x, y, z]) => new THREE.Vector3(x, y, z).add(cen));
    e.at.forEach(([s], i) => {
      const m = new THREE.Mesh(GEO.esfera, matF(colorDe(s))); m.scale.setScalar(radioKit(s, e.b.some(x => x[3] === 'ion'))); m.position.copy(P[i]); est.fant.add(m);
    });
    e.b.forEach(([i, j, o]) => { const c = new THREE.Mesh(GEO.cil, matF('#B9C3D3')); ponerCilindro(c, P[i], P[j], o > 1 ? 0.1 : 0.075); est.fant.add(c); });
  });
}
function rotular() {
  liberarGrupo(null, est.etq);
  est.etq = new THREE.Group(); est.etq.visible = est.nombres; mundo.app.scene.add(est.etq);
  if (est.hecho) { letreros('p', false); return; }
  if (!est.anim) letreros('r', false);
  letreros('p', true);
  const fl = spriteTexto('→', 1.3 * Math.max(1, anchoEscena() / 15), { color: '#9AA3B2', tam: 80, peso: 900, depthTest: false, orden: 20 });
  est.etq.add(fl);
}

function construirReactantes(app) {
  mundo.limpiar();
  est.hecho = false;
  const { out } = distribuir('r', est.coef.r);
  out.forEach(({ e, cen }) => {
    const A = e.at.map(([s, x, y, z]) => mundo.agregarAtomo(s, new THREE.Vector3(x, y, z).add(cen), { fijo: true }));
    e.b.forEach(([i, j, o, t]) => mundo.crearEnlace(A[i], A[j], o, t));
  });
  mundo.setVer('nombres', false);
  fantasmas(); rotular();
  app.encuadrar(cajaTotal(), new THREE.Vector3(0, 0.12, 1), 0.85);
}
function cajaTotal() {
  const b = mundo.caja();
  if (est.etq) b.union(new THREE.Box3().setFromObject(est.etq));
  const p = distribuir('p', est.coef.p);
  p.out.forEach(({ cen, e }) => b.expandByPoint(cen.clone().addScalar(radioEsp(e))).expandByPoint(cen.clone().subScalar(radioEsp(e))));
  return b;
}

function reaccionar(app) {
  est.auto = null;
  if (est.anim) return;
  if (est.hecho) { aviso('La reacción ya ocurrió. Toque “Repetir” para verla de nuevo.', 'info'); return; }
  if (!balanceada()) {
    const a = conteo('r'), b = conteo('p');
    const malos = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(s => a[s] !== b[s]).map(s => `${EL[s].n.toLowerCase()} (${a[s] || 0} en reactantes y ${b[s] || 0} en productos)`);
    aviso(`Así la reacción no puede ocurrir: no coinciden los átomos de ${malos.join(' y ')}. Los átomos no se crean ni se destruyen, solo se reordenan.`, 'alerta', 6500);
    if (ui.ec) { ui.ec.classList.remove('sacudir'); void ui.ec.offsetWidth; ui.ec.classList.add('sacudir'); }
    return;
  }
  const { out } = distribuir('p', est.coef.p);
  const destinos = {};
  const productos = [];
  out.forEach(({ e, cen }) => {
    const idx = e.at.map(([s, x, y, z]) => {
      const p = new THREE.Vector3(x, y, z).add(cen);
      (destinos[s] = destinos[s] || []).push(p);
      return { s, p, n: destinos[s].length - 1 };
    });
    productos.push({ e, idx });
  });
  const porEl = {};
  mundo.atomos.forEach(a => (porEl[a.s] = porEl[a.s] || []).push(a));
  const asignado = new Map();
  for (const s of Object.keys(destinos)) {
    const A = (porEl[s] || []).slice().sort((p, q) => p.p.y - q.p.y || p.p.x - q.p.x);
    const D = destinos[s].map((p, i) => ({ p, i })).sort((p, q) => p.p.y - q.p.y || p.p.x - q.p.x);
    D.forEach((d, k) => { if (A[k]) asignado.set(A[k], d.p); });
  }
  const centros = new Map();
  mundo.comps.forEach(c => { const cc = mundo.centroComp(c); c.atomos.forEach(a => centros.set(a, cc)); });
  est.rotos = mundo.enlaces.reduce((n, e) => n + e.o, 0);
  [...mundo.enlaces].forEach(e => mundo.quitarEnlace(e));
  est.anim = {
    t: 0,
    datos: mundo.atomos.map(a => {
      const dir = a.p.clone().sub(centros.get(a) || a.p);
      if (dir.lengthSq() < 1e-4) dir.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
      dir.normalize();
      return { a, ini: a.p.clone(), sep: a.p.clone().addScaledVector(dir, 0.9), fin: asignado.get(a) || a.p.clone() };
    }),
    productos,
  };
  rotular();
}
function marcarEtapa(i) {
  if (!ui.etapas) return;
  [...ui.etapas.children].forEach((x, k) => { x.classList.toggle('on', k === i); x.classList.toggle('ok', k < i); });
}
function actAnim(app, dt) {
  const an = est.anim;
  if (!an) return;
  an.t += dt * (est.vel || 1);
  marcarEtapa(an.t < 0.6 ? 0 : an.t < 2.25 ? 1 : 2);
  const t = an.t;
  for (const d of an.datos) {
    if (t < 0.6) { const k = t / 0.6, s = k * k * (3 - 2 * k); d.a.p.lerpVectors(d.ini, d.sep, s); }
    else {
      const k = Math.min(1, (t - 0.6) / 1.6), s = k * k * (3 - 2 * k);
      d.a.p.lerpVectors(d.sep, d.fin, s);
      d.a.p.y += Math.sin(Math.PI * s) * 1.4;
    }
    d.a.dom = null;
  }
  if (t >= 2.25) {
    // formar los enlaces de los productos
    const pos = new Map();
    an.datos.forEach(d => pos.set(d.fin, d.a));
    for (const { e, idx } of an.productos) {
      const A = idx.map(x => pos.get(x.p) || [...pos.entries()].find(([p]) => p.distanceTo(x.p) < 1e-3)?.[1]);
      e.b.forEach(([i, j, o, tt]) => { if (A[i] && A[j]) mundo.crearEnlace(A[i], A[j], o, tt); });
    }
    est.anim = null; est.hecho = true;
    marcarEtapa(3);
    const formados = mundo.enlaces.reduce((n, e) => n + e.o, 0);
    if (ui.cuenta) ui.cuenta.innerHTML = `Se rompieron <b>${est.rotos}</b> enlaces y se formaron <b>${formados}</b> nuevos. Los átomos son los mismos: solo cambió cómo están unidos.`;
    liberarGrupo(null, est.fant); est.fant = null;
    rotular();
    app.encuadrar(mundo.caja(), new THREE.Vector3(0, 0.12, 1), 1.1);

    pintarPanel(app);
  }
}

function ecuacion(app) {
  const cont = h('div', { class: 'ecuacion', 'aria-label': 'Ecuación química' });
  const fila = h('div', { class: 'ec-fila' });
  const sel = h('select', { class: 'sel', 'aria-label': 'Reacción', onchange: (e) => elegir(app, REACCIONES.find(r => r.id === e.target.value)) },
    ...REACCIONES.map(r => h('option', { value: r.id }, r.n)));
  sel.value = est.reac.id; sel.style.width = 'auto';
  fila.append(sel, h('span', { class: 'dk-sep', 'aria-hidden': 'true' }));
  ['r', 'p'].forEach((lado, li) => {
    if (li === 1) fila.append(h('span', { class: 'flecha-ec' }, '→'));
    est.reac[lado].forEach(([k], i) => {
      if (i > 0) fila.append(h('span', { class: 'mas' }, '+'));
      const e = especie(k);
      const val = h('b', { class: 'coef' }, String(est.coef[lado][i]));
      fila.append(h('span', { class: 'esp' },
        h('span', { class: 'coef-ctrl' },
          h('button', { class: 'cb', 'aria-label': 'Subir coeficiente', onclick: () => cambiarCoef(app, lado, i, 1) }, '+'),
          val,
          h('button', { class: 'cb', 'aria-label': 'Bajar coeficiente', onclick: () => cambiarCoef(app, lado, i, -1) }, '−')),
        h('span', { class: 'form', html: formulaHTML(e.formula) })));
    });
  });
  const ok = balanceada();
  fila.append(h('span', { class: 'estado-ec ' + (ok ? 'ok' : 'no') }, ok ? 'Balanceada' : 'Sin balancear'));
  const acc = h('div', { class: 'ec-acc' },
    boton('Comprobar', () => reaccionar(app), 'primario', 'Revisa si la ecuación está balanceada y, si lo está, muestra la reacción'),
    boton('Repetir', () => { if (!est.anim) { est.auto = null; construirReactantes(app); ecuacion(app); marcarEtapa(-1); if (ui.cuenta) ui.cuenta.innerHTML = ''; if (balanceada()) est.auto = 1.0; } }, '', 'Vuelve a mostrar la reacción con estos mismos coeficientes'),
    boton('Solución', () => { if (est.anim) return; est.coef = { r: est.reac.r.map(x => x[1]), p: est.reac.p.map(x => x[1]) }; construirReactantes(app); ecuacion(app); pintarPanel(app); aviso('Estos coeficientes balancean la ecuación. Mire cómo se reordenan los átomos.', 'info'); est.auto = 1.2; }, '', 'Muestra los coeficientes correctos'),
    boton('↺ Reiniciar', () => { elegir(app, est.reac); aviso('Todo volvió al comienzo: cada coeficiente está en 1.', 'info', 2600); }, '', 'Vuelve al comienzo: todos los coeficientes en 1, como al abrir la reacción'));
  cont.append(fila, acc);
  if (ui.ec && ui.ec.isConnected) ui.ec.replaceWith(cont); else app.barra.append(cont);
  ui.ec = cont;
  app.refrescarBarra();
}
function cambiarCoef(app, lado, i, d) {
  if (est.anim) return;
  const v = est.coef[lado][i] + d;
  if (v < 1 || v > 9) return;
  est.coef[lado][i] = v;
  if (est.hecho || lado === 'r') construirReactantes(app);
  else { fantasmas(); rotular(); app.encuadrar(cajaTotal(), new THREE.Vector3(0, 0.12, 1), 0.85); }
  ecuacion(app); pintarPanel(app);
  if (balanceada()) { aviso('¡Balanceada! Hay los mismos átomos de cada elemento a ambos lados: la reacción puede ocurrir.', 'ok', 3200); est.auto = 1.0; }
  else est.auto = null;
}

function pintarPanel(app) {
  const a = conteo('r'), b = conteo('p');
  const els = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  const masaR = Object.entries(a).reduce((s, [el, n]) => s + EL[el].m * n, 0);
  const masaP = Object.entries(b).reduce((s, [el, n]) => s + EL[el].m * n, 0);
  ui.tabla.innerHTML = `<table class="tablita"><thead><tr><th>Elemento</th><th>Reactantes</th><th>Productos</th><th></th></tr></thead><tbody>${els.map(s => `<tr class="${a[s] === b[s] ? 'ok' : 'no'}"><td>${EL[s].n} (${s})</td><td>${a[s] || 0}</td><td>${b[s] || 0}</td><td>${a[s] === b[s] ? '✓' : '✗'}</td></tr>`).join('')}</tbody></table>`;
  ui.masa.innerHTML = `Masa de los reactantes: <b>${num(masaR, 2)} u</b> · masa de los productos: <b>${num(masaP, 2)} u</b>${Math.abs(masaR - masaP) < 0.01 ? ' · se conserva la masa (ley de Lavoisier)' : ''}`;
}

function elegir(app, r) {
  est.reac = r;
  est.coef = { r: r.r.map(() => 1), p: r.p.map(() => 1) };
  est.hecho = false; est.anim = null;
  est.auto = null;
  marcarEtapa(-1); if (ui.cuenta) ui.cuenta.innerHTML = '';
  ui.desc.innerHTML = `<b>${r.n}.</b> ${r.t}`;
  construirReactantes(app); ecuacion(app); pintarPanel(app);
}

export const reacciones = {
  entrar(app) {
    mundo = new Mundo(app, { editable: false, ver: { simbolos: true, nombres: false, auto: false } });
    est = { nombres: true };
    ui.desc = h('p', { class: 'ptxt' });
    ui.tabla = h('div', { class: 'tabla-env' });
    ui.masa = h('p', { class: 'ptxt suave' });
    app.panel.append(
      ui.desc,
      texto('Ajuste los <b>coeficientes</b> con + y − (abajo, en la ecuación). Cuando haya los mismos átomos de cada elemento a ambos lados, <b>la reacción ocurre sola</b>. “Comprobar” le dice qué falta.'),
      seccion('Conteo de átomos', ui.tabla, ui.masa),
      (ui.etapas = h('div', { class: 'etapas', 'aria-label': 'Etapas de la reacción' }, h('span', { class: 'etapa' }, '1 · Se rompen enlaces'), h('span', { class: 'etapa' }, '2 · Se reordenan'), h('span', { class: 'etapa' }, '3 · Enlaces nuevos'))),
      seccion('Velocidad', segmentado([['0.4', 'Lenta'], ['1', 'Normal'], ['1.8', 'Rápida']], String(est.vel || 1), (v) => { est.vel = +v; })),
      (ui.cuenta = h('p', { class: 'ptxt' })),
      seccion('Ver', interruptor('Nombres de las moléculas', true, (v) => { est.nombres = v; if (est.etq) est.etq.visible = v; }), interruptor('Símbolos', true, (v) => mundo.setVer('simbolos', v))),
      texto('El <b>coeficiente</b> dice cuántas moléculas hay; el <b>subíndice</b>, cuántos átomos tiene cada una. Para balancear solo se cambian los coeficientes: si cambiara un subíndice, sería otra sustancia.', 'suave'),
    );
    app.interaccion.activar(mundo, { herramientas: ['girar', 'medir'], alSeleccionar: (a) => mostrarFichaMundo(app, mundo, a) });
    elegir(app, REACCIONES[0]);
  },
  salir(app) { if (est) { liberarGrupo(app, est.fant); liberarGrupo(app, est.etq); } if (mundo) { mundo.destruir(); mundo = null; } est = null; ui = {}; },
  actualizar(app, dt) {
    if (!mundo) return;
    if (est.auto != null && !est.anim && !est.hecho) { est.auto -= dt; if (est.auto <= 0) reaccionar(app); }
    actAnim(app, dt); mundo.actualizar(dt);
  },
  caja() { return mundo ? cajaTotal() : null; },
  estado() { return est; },
  balanceada() { return est ? balanceada() : false; },
  elegirPorId(app, id) { const r = REACCIONES.find(x => x.id === id); if (r) elegir(app, r); },
};
