// Tema 4 · Geometría molecular, polaridad e interacciones entre moléculas
import * as THREE from 'three';
import { h, aviso, seccion, segmentado, interruptor, boton, num, carrusel, menuCapas, controlesPantalla, sepDock, instruccion, IC } from '../ui.js';
import { EL, MOL } from '../quimica.js';
import { GEO, MAT, spriteTexto, cambiarTexto, lineaPuntos, ponerLineaPuntos } from '../graficos.js';
import { arcoAngulo, anguloEntre, perpendicular } from '../enlace_geom.js';
import { Mundo } from '../mundo.js';
import { crearLotes, molde } from '../lotes.js';
import { mostrarFichaMundo } from '../fichas.js';
import { agregarMoleculaEnVista } from '../panel_lab.js';
import { reiniciarUI, liberarGrupo, texto, lista, rnd, miniAtomos } from './comun.js';
import { sonido } from '../sonido.js';
import { crearRitmo, pulso } from '../sonido_app.js';

let sub = null, mundo = null, grupo = null, est = {};
const etq = (t, alto = 0.45) => spriteTexto(t, alto, { color: '#17202E', fondo: 'rgba(255,255,255,0.94)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18 });

/* ---------- Geometría ---------- */
export const GEOS = [
  ['co2', 'Lineal', 'CO₂', '2 zonas, 0 pares libres', '180°'],
  ['bf3', 'Trigonal plana', 'BF₃', '3 zonas, 0 pares libres', '120°'],
  ['ch4', 'Tetraédrica', 'CH₄', '4 enlaces, 0 pares libres', '109,5°'],
  ['nh3', 'Piramidal trigonal', 'NH₃', '3 enlaces, 1 par libre', '≈ 107°'],
  ['h2o', 'Angular', 'H₂O', '2 enlaces, 2 pares libres', '≈ 104,5°'],
];
const SEPARACION = 4.3;
// El amoníaco se gira entero (sus coordenadas no cambian): el par libre, que en los datos apunta hacia atrás, queda arriba y
// un poco hacia quien mira. Así se ve la pirámide y no se confunde con el trifluoruro de boro, que es plano.
// El primer hidrógeno queda adelante y los otros dos a los lados: se ven los tres.
const GIRO_NH3 = (() => {
  const base = (a, b) => new THREE.Matrix4().makeBasis(a, b, a.clone().cross(b));
  const par = new THREE.Vector3(0.08, 0.9, 0.42).normalize();
  const frente = new THREE.Vector3(-0.35, 0, 1).addScaledVector(par, -(par.z - 0.35 * par.x)).normalize();
  const [, x, y] = MOL.nh3.at[1];
  return new THREE.Quaternion().setFromRotationMatrix(base(par, frente).multiply(base(new THREE.Vector3(0, 0, -1), new THREE.Vector3(x, y, 0).normalize()).transpose()));
})();
// El agua, girada un poco sobre su eje: sus dos pares libres (uno adelante y otro atrás de los hidrógenos) se ven los dos.
const GIROS = { nh3: GIRO_NH3, h2o: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -0.62) };
// el nombre del amoníaco va sobre la nube de su par libre y el del agua sobre el valor de su ángulo, no encima de ellos
const NOMBRE_SOBRE = { nh3: 1.62, h2o: 2.1 };
function geometria(app) {
  mundo = new Mundo(app, { editable: false, ver: { simbolos: true, nombres: true, electrones: false, auto: false } });
  est = { arcos: [], lobulos: [], lp: true, verArcos: true, items: [], foco: null, firma: [] };
  // los ángulos que se dibujan se pueden comprobar contra los reales (guion-fase10c)
  app.extra.geometria = {
    angulosArcos: () => est.arcos.filter((a) => a.linea.visible).map((a) => ({ dibujado: anguloEntre(a.p0.map((v, i) => v - a.centro[i]), a.p1.map((v, i) => v - a.centro[i])), real: a.real, texto: a.texto, profundidad: a.linea.material.depthTest })),
    reconstrucciones: () => est.reconstr || 0, foco: () => est.foco,
    // cuánto se separó algún rótulo de su lugar junto al arco (0: van juntos) y dónde está cada electrón
    desfase: () => Math.max(0, ...est.arcos.filter((a) => a.linea.visible).map((a) => Math.hypot(a.et.center.x - 0.5, a.et.center.y - 0.5) + a.et.position.distanceTo(a.lugar))),
    electrones: () => mundo.atomos.flatMap((a) => a.dots.children.map((m) => m.position.toArray().map((v) => +v.toFixed(4)))),
  };
  // los letreros de ángulo (y δ+ y δ−) bajan a 0,25 si un átomo más cercano los tapa
  app.letreros.esferas = () => (mundo ? mundo.atomos.map((a) => ({ p: a.p, r: mundo.radio(a) })) : []);

  const filas = GEOS.map(([, forma, f, zonas, ang], i) => h('tr', { class: 'tocable', tabindex: '0', title: `Ver ${f} ampliada`, onclick: () => enfocar(app, i), onkeydown: (e) => { if (e.key === 'Enter') enfocar(app, i); } },
    h('td', {}, f), h('td', {}, zonas), h('td', {}, forma), h('td', {}, ang)));
  est.filas = filas;
  app.panel.append(
    texto('La forma de una molécula depende de cuántas <b>zonas de electrones</b> rodean al átomo central. Los pares de electrones se repelen y se alejan lo más posible entre sí (teoría de repulsión de pares electrónicos, TRPEV).'),
    h('div', { class: 'tabla-env' }, h('table', { class: 'tablita' }, h('thead', { html: '<tr><th>Molécula</th><th>Alrededor del átomo central</th><th>Forma</th><th>Ángulo</th></tr>' }), h('tbody', {}, filas))),
    texto('Los pares libres empujan más que los pares de enlace: por eso el ángulo del agua (104,5°) es menor que el del metano (109,5°).', 'suave'),
  );

  est.carrusel = carrusel(app, {
    items: GEOS.map(([k, forma, f]) => ({ id: k, t: f, sub: forma, mini: miniAtomos(MOL[k].at.map(a => a[0])) })),
    valor: null, etiqueta: 'Molécula en foco', vacio: 'Las 5', unidad: 'moléculas',
    alCambiar: (k) => enfocar(app, GEOS.findIndex(g => g[0] === k)),
  });
  const capas = menuCapas(app, [
    { id: 'lp', t: 'Pares libres como nubes', v: true, alCambiar: (v) => { est.lp = v; } },
    { id: 'electrones', t: 'Electrones de valencia', v: false, alCambiar: (v) => mundo.setVer('electrones', v) },
    { id: 'angulos', t: 'Ángulos', v: true, alCambiar: (v) => { est.verArcos = v; actGeometria(); } },
  ]);
  est.volver = h('button', { class: 'btn btn-centro', hidden: true, 'data-reserva': '', onclick: () => enfocar(app, null), html: `${IC.izq}<span>Ver las 5 moléculas</span>` });
  app.centro.append(est.volver);
  est.ins = instruccion(app, '<b>Toque una molécula</b> para verla ampliada y medir sus ángulos de cerca.');

  app.interaccion.activar(mundo, { herramientas: ['girar', 'mover', 'medir'], alSeleccionar: (a) => { if (est.foco != null) mostrarFichaMundo(app, mundo, a); else app.ficha.ocultar(); } });
  const dock = controlesPantalla(app, est.carrusel, capas, sepDock(), app.interaccion.barraHerramientas());
  dock.classList.add('una-fila');

  // clic o toque sobre una molécula (sin arrastrar): se ve ampliada
  const el = app.renderer.domElement;
  let desde = null;
  const bajar = (e) => { if (app.toque.reenvia) return; desde = !app.pizarra.activa && !(app.interrogar && app.interrogar.toma(e)) && (e.button === 0 || e.pointerType !== 'mouse') ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null; };
  const subir = (e) => {
    const d = desde; desde = null;
    if (!d || d.id !== e.pointerId || (e.pointerType === 'touch' ? !app.toque.corto() : Math.hypot(e.clientX - d.x, e.clientY - d.y) >= 6)) return;
    if (est.foco != null || app.interaccion.herr === 'medir') return;
    const i = moleculaBajo(app, e);
    if (i >= 0) { app.toque.usar(); enfocar(app, i); }
  };
  const pasar = (e) => {
    if (e.pointerType !== 'mouse' || e.buttons || est.foco != null || app.interaccion.herr === 'medir') return;
    el.style.cursor = moleculaBajo(app, e) >= 0 ? 'pointer' : '';
  };
  el.addEventListener('pointerdown', bajar); el.addEventListener('pointerup', subir); el.addEventListener('pointermove', pasar);
  est.quitarOyentes = () => { el.removeEventListener('pointerdown', bajar); el.removeEventListener('pointerup', subir); el.removeEventListener('pointermove', pasar); el.style.cursor = ''; };

  enfocar(app, null);
}
// qué molécula quedó bajo el puntero (se acepta un margen alrededor y su letrero)
function moleculaBajo(app, e) {
  const rayo = app.interaccion.rayo(e).ray;
  let mejor = -1, d = Infinity;
  est.items.forEach((it) => {
    const dm = Math.min(rayo.distanceToPoint(mundo.centro(it.c).p) / 1.9, rayo.distanceToPoint(it.t.position) / 0.8);
    if (dm < 1 && dm < d) { d = dm; mejor = it.i; }
  });
  return mejor;
}
// foco = índice de la molécula ampliada; null = las cinco juntas
function enfocar(app, foco) {
  if (foco != null) sonido.tocar('nota', { x: foco / GEOS.length });
  est.foco = foco;
  app.interaccion.limpiarMedida();
  app.ficha.ocultar();
  mundo.limpiar();
  est.items.forEach(({ t }) => { grupo.remove(t); t.material.dispose(); });
  est.items = [];
  GEOS.forEach(([k, forma, f], i) => {
    if (foco != null && i !== foco) return;
    const x = foco != null ? 0 : (i - 2) * SEPARACION;
    const A = mundo.agregarMolecula(k, new THREE.Vector3(x, 0, 0), { rot: GIROS[k] });
    const t = etq(foco != null ? `${f} · ${forma}` : forma, foco != null ? 0.42 : 0.5);
    t.position.set(x, foco != null ? -2.2 : -2.6, 0); grupo.add(t);
    est.items.push({ i, c: mundo.compDe(A[0]), t });
  });
  est.firma.length = 0; actGeometria();
  est.filas.forEach((tr, i) => tr.classList.toggle('sel', i === foco));
  est.carrusel.poner(foco != null ? GEOS[foco][0] : null);
  est.volver.hidden = foco == null;
  if (foco != null) est.ins.ocultar();
  app.renderer.domElement.style.cursor = '';
  const caja = foco != null
    ? new THREE.Box3(new THREE.Vector3(-2.2, -2.6, -1), new THREE.Vector3(2.2, GEOS[foco][0] === 'nh3' ? 2.2 : 1.9, 1))
    : new THREE.Box3(new THREE.Vector3(-2 * SEPARACION - 1.8, -3, -1), new THREE.Vector3(2 * SEPARACION + 1.8, 2, 1));
  app.encuadrarLibre(caja, new THREE.Vector3(0, 0.15, 1), foco != null ? 1.1 : 1.02);
}
// Se revisa en cada cuadro, justo antes de dibujar: si un átomo se movió, su arco y su rótulo se ponen en su lugar en ese mismo
// cuadro (antes se revisaba 8 veces por segundo y quedaban atrás). Si nada cambió, no se calcula nada.
function cambioGeometria() {
  const F = est.firma; let n = 0, cambio = false;
  const ver = (v) => { if (!(Math.abs(F[n] - v) < 1e-5)) { F[n] = v; cambio = true; } n++; };
  ver(est.foco ?? -1); ver(+est.lp); ver(+est.verArcos);
  for (const { c } of est.items) { const ce = mundo.centro(c); for (const p of [ce, ...ce.enl.map((e) => (e.a === ce ? e.b : e.a))]) { ver(p.p.x); ver(p.p.y); ver(p.p.z); } }
  if (F.length !== n) { F.length = n; cambio = true; }
  return cambio;
}
const ARCO_MAT = { color: '#E0571F', depthTest: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
const ANGULO = { color: '#FFFFFF', fondo: '#E0571F', tam: 40, peso: 800, padding: 12, depthTest: false, orden: 9 };
// el arco y el rótulo número i se reutilizan: moverlos no crea ni borra nada
function arcoNumero(i) {
  if (est.arcos[i]) return est.arcos[i];
  const linea = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial(ARCO_MAT)), et = spriteTexto('0°', 0.34, ANGULO);
  linea.renderOrder = 6; linea.userData.propio = true; linea.frustumCulled = false;
  Object.assign(et.userData, { ocluible: true, clavado: true, prio: 1, letrero: true }); // clavado: nunca se corre de su arco
  grupo.add(linea, et);
  return (est.arcos[i] = { linea, et, lugar: new THREE.Vector3(), texto: '' });
}
function actGeometria() {
  if (!cambioGeometria()) return;
  est.reconstr = (est.reconstr || 0) + 1;
  let li = 0, na = 0;
  for (const { c } of est.items) {
    const ce = mundo.centro(c);
    const vec = ce.enl.map(e => (e.a === ce ? e.b : e.a));
    if (vec.length >= 2 && est.verArcos) {
      // el arco queda justo afuera del átomo central (no dentro de la esfera) y con profundidad: un átomo de adelante lo tapa
      const R = mundo.radio(ce) + 0.24, A = arcoNumero(na++);
      const centro = ce.p.toArray(), p0 = vec[0].p.toArray(), p1 = vec[1].p.toArray();
      const ar = arcoAngulo(centro, p0, p1, R), plano = ar.puntos.flat(), pos = A.linea.geometry.attributes.position;
      if (pos && pos.array.length === plano.length) { pos.array.set(plano); pos.needsUpdate = true; }
      else A.linea.geometry.setAttribute('position', new THREE.Float32BufferAttribute(plano, 3));
      const texto = `${num(ar.angulo, 1)}°`;
      if (A.texto !== texto) cambiarTexto(A.et, texto, ANGULO);
      const medio = new THREE.Vector3(...ar.medio);
      // en una molécula recta (180°) el arco pasa por delante del átomo: el rótulo va debajo, para no quedar sobre el enlace
      const haciaR = ar.angulo > 175 ? new THREE.Vector3(...perpendicular(p0, p1, [0, -1, 0])) : medio.clone().sub(ce.p).normalize();
      A.lugar.copy(ar.angulo > 175 ? ce.p.clone().addScaledVector(haciaR, R) : medio).addScaledVector(haciaR, 0.45);
      A.et.position.copy(A.lugar); A.linea.visible = A.et.visible = true;
      Object.assign(A, { centro, p0: ar.puntos[0], p1: ar.puntos[ar.puntos.length - 1], real: anguloEntre(p0.map((v, i) => v - centro[i]), p1.map((v, i) => v - centro[i])), texto });
    }
    const dom = mundo.paresFijos(ce).filter(d => d.tipo === 'par'); // las nubes, justo donde van los electrones de la otra capa
    dom.forEach(d => {
      let l = est.lobulos[li];
      if (!l) { l = new THREE.Mesh(GEO.esfera, MAT.lp); grupo.add(l); est.lobulos[li] = l; }
      l.visible = est.lp;
      l.position.copy(ce.p).addScaledVector(d.v, 0.78);
      l.scale.set(0.34, 0.6, 0.34);
      l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.v);
      li++;
    });
  }
  for (let i = li; i < est.lobulos.length; i++) est.lobulos[i].visible = false;
  for (let i = na; i < est.arcos.length; i++) est.arcos[i].linea.visible = est.arcos[i].et.visible = false;
}

/* ---------- Polaridad ---------- */
function polaridad(app) {
  mundo = new Mundo(app, { editable: false, ver: { simbolos: true, nombres: true, polaridad: true, auto: false } });
  const filas = [['hcl', 'h2o', 'nh3'], ['co2', 'ch4', 'ccl4']];
  filas.forEach((f, j) => f.forEach((k, i) => mundo.agregarMolecula(k, new THREE.Vector3((i - 1) * 5.2, j === 0 ? 2.4 : -3, 0), k === 'nh3' ? { rot: GIRO_NH3 } : {}))); // el amoníaco, girado: su dipolo se ve de lado y no de punta
  app.extra.polaridad = { aire: () => mundo.aireFlechas() };
  app.panel.append(
    texto('Un enlace es <b>polar</b> cuando un átomo atrae más los electrones compartidos. La flecha naranja (dipolo), al lado de cada molécula, apunta hacia el lado con carga parcial negativa (δ−).'),
    lista(['Arriba: moléculas <b>polares</b>. Sus cargas parciales no se compensan.', 'Abajo: moléculas <b>apolares</b>. El CO₂ y el CCl₄ tienen enlaces polares, pero su forma simétrica hace que se anulen.']),
    seccion('Ver', interruptor('Cargas parciales y dipolo', true, (v) => mundo.setVer('polaridad', v)), interruptor('Compacto', false, (v) => mundo.setRep(v ? 'compacto' : 'kit'))),
    texto('Muchas sustancias de moléculas polares se disuelven bien en agua (“lo semejante disuelve lo semejante”). Las de moléculas apolares, como el aceite, no.', 'suave'),
  );
  app.interaccion.activar(mundo, { herramientas: ['girar', 'mover', 'medir'], alSeleccionar: (a) => mostrarFichaMundo(app, mundo, a) });
  app.barra.append(app.interaccion.barraHerramientas());
  // con sitio para los nombres y las flechas, que van por fuera de los átomos
  app.encuadrarLibre(mundo.caja().expandByVector(new THREE.Vector3(0.6, 1, 0)), new THREE.Vector3(0, 0.1, 1), 1.04);
}

/* ---------- Puentes de hidrógeno (agua) y dipolo-dipolo (HCl) ---------- */
function racimoAgua() {
  const a = 2.76 * 4 / Math.sqrt(3);
  const base = [[0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0]];
  const sitios = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const b of base) for (const d of [[0, 0, 0], [0.25, 0.25, 0.25]]) {
    const v = new THREE.Vector3(i + b[0] + d[0], j + b[1] + d[1], k + b[2] + d[2]).subScalar(0.375).multiplyScalar(a);
    if (v.length() < 5.6 && !sitios.some(s => s.distanceTo(v) < 0.1)) sitios.push(v);
  }
  const vecinos = sitios.map(() => []);
  const enl = [];
  for (let i = 0; i < sitios.length; i++) for (let j = i + 1; j < sitios.length; j++) if (Math.abs(sitios[i].distanceTo(sitios[j]) - 2.76) < 0.05) { enl.push([i, j]); vecinos[i].push(j); vecinos[j].push(i); }
  const hs = sitios.map(() => []);
  enl.sort(() => Math.random() - 0.5).forEach(([i, j]) => {
    const [d, r] = hs[i].length <= hs[j].length ? [i, j] : [j, i];
    if (hs[d].length < 2) hs[d].push(sitios[r].clone().sub(sitios[d]).normalize());
    else if (hs[r].length < 2) hs[r].push(sitios[d].clone().sub(sitios[r]).normalize());
  });
  sitios.forEach((s, i) => {
    let guard = 0;
    while (hs[i].length < 2 && guard++ < 10) {
      const v = new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
      if (hs[i].every(u => u.angleTo(v) > 1.6) && vecinos[i].every(j => sitios[j].clone().sub(s).normalize().angleTo(v) > 1.2)) hs[i].push(v);
    }
    if (hs[i].length === 1) { const u = hs[i][0]; const w = new THREE.Vector3(1, 0, 0).cross(u).normalize(); hs[i].push(u.clone().applyAxisAngle(w, THREE.MathUtils.degToRad(104.5))); }
  });
  return sitios.map((s, i) => ({ o: s, h: hs[i].slice(0, 2) }));
}

function puentes(app) {
  mundo = new Mundo(app, { editable: false, lotes: true, ver: { simbolos: false, auto: false } });
  est = { lineas: [], agitar: false, base: new Map(), modo: 'puentes', lotes: crearLotes(app, grupo) }; // lotes: las líneas punteadas
  racimoAgua().forEach(({ o, h: hh }) => {
    const O = mundo.agregarAtomo('O', o, { fijo: true });
    hh.forEach(d => { const H = mundo.agregarAtomo('H', o.clone().addScaledVector(d, 0.96), { fijo: true }); mundo.crearEnlace(O, H, 1, 'cov'); });
  });
  guardarBase();
  est.cont = h('div', { class: 'contadores' });
  app.panel.append(
    texto('En el agua, el hidrógeno (δ+) de una molécula es atraído por un par libre del oxígeno (δ−) de otra. Esta atracción se llama <b>puente de hidrógeno</b> (líneas punteadas).'),
    seccion('Puentes de hidrógeno', est.cont),
    seccion('Experimentos', interruptor('Agitar (calentar)', false, (v) => { est.agitar = v; if (!v) restaurarBase(); aviso(v ? 'Con más temperatura las moléculas se mueven más y se rompen algunos puentes de hidrógeno. Las moléculas siguen enteras: los enlaces O–H no se rompen.' : 'Las moléculas vuelven a ordenarse, como en el hielo.', 'info', undefined, { explica: true }); }),
      interruptor('Ver como modelo compacto', false, (v) => mundo.setRep(v ? 'compacto' : 'kit'))),
    texto('Gracias a estos puentes el agua hierve a 100 °C. El metano, de tamaño parecido pero sin puentes de hidrógeno, hierve a −162 °C.'),
    texto('Aquí el agua está ordenada como en el hielo: cada molécula forma hasta 4 puentes de hidrógeno. Mueva una molécula para ver cómo se rompen.', 'suave'),
  );
  app.interaccion.activar(mundo, { herramientas: ['mover', 'girar', 'medir'], alSeleccionar: (a) => mostrarFichaMundo(app, mundo, a) });
  app.barra.append(app.interaccion.barraHerramientas());
  app.encuadrarLibre(mundo.caja(), new THREE.Vector3(0.3, 0.3, 1), 1.04);
}

function dipolo(app) {
  mundo = new Mundo(app, { editable: false, ver: { simbolos: true, polaridad: true, auto: false } });
  est = { lineas: [], agitar: false, base: new Map(), modo: 'dipolo' };
  const L = 1.27;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) {
    const x0 = (i - 1) * 3.9 + (j % 2) * 1.2, y0 = (j - 1) * 3.2, z0 = (k - 0.5) * 3.4;
    const H = mundo.agregarAtomo('H', new THREE.Vector3(x0 - L / 2, y0, z0), { fijo: true });
    const Cl = mundo.agregarAtomo('Cl', new THREE.Vector3(x0 + L / 2, y0, z0), { fijo: true });
    mundo.crearEnlace(H, Cl, 1, 'cov');
  }
  guardarBase();
  est.cont = h('div', { class: 'contadores' });
  app.panel.append(
    texto('Las moléculas polares, como el cloruro de hidrógeno (HCl), se orientan de modo que el extremo δ+ de una queda cerca del extremo δ− de la vecina. Esta atracción es una <b>fuerza dipolo-dipolo</b>.'),
    seccion('Atracciones dipolo-dipolo', est.cont),
    seccion('Experimentos', interruptor('Agitar (calentar)', false, (v) => { est.agitar = v; if (!v) restaurarBase(); })),
    texto('Son más débiles que un enlace químico y que un puente de hidrógeno, pero mantienen unidas a las moléculas en líquidos y sólidos.', 'suave'),
  );
  app.interaccion.activar(mundo, { herramientas: ['mover', 'girar', 'medir'], alSeleccionar: (a) => mostrarFichaMundo(app, mundo, a) });
  app.barra.append(app.interaccion.barraHerramientas());
  app.encuadrarLibre(mundo.caja(), new THREE.Vector3(0.25, 0.25, 1), 1.04);
}

function guardarBase() {
  mundo.actualizar(0);
  est.base = new Map();
  mundo.comps.forEach(c => { est.base.set(c, c.atomos.map(a => a.p.clone())); c.ang = new THREE.Vector3(); c.des = new THREE.Vector3(); });
}
function restaurarBase() { mundo.comps.forEach(c => { const b = est.base.get(c); if (b) c.atomos.forEach((a, i) => a.p.copy(b[i])); c.ang && c.ang.set(0, 0, 0); c.des && c.des.set(0, 0, 0); }); }

const ritmo = crearRitmo();
function actInteracciones(app, dt) {
  const arrastrando = app.interaccion.estado && app.interaccion.estado.comp;
  if (est.agitar) {
    if (ritmo(dt, 0.35)) pulso('choque', { x: Math.random(), nivel: 0.8 }, 10);
    for (const c of mundo.comps) {
      if (c === arrastrando) { est.base.set(c, c.atomos.map(a => a.p.clone())); continue; }
      const b = est.base.get(c); if (!b) continue;
      c.ang.add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(dt * 2.2)).multiplyScalar(0.985).clampLength(0, 0.9);
      c.des.add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(dt * 1.2)).multiplyScalar(0.98).clampLength(0, 0.7);
      const cen = b.reduce((s, v) => s.add(v), new THREE.Vector3()).multiplyScalar(1 / b.length);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(c.ang.x, c.ang.y, c.ang.z));
      c.atomos.forEach((a, i) => { a.p.copy(b[i]).sub(cen).applyQuaternion(q).add(cen).add(c.des); });
    }
  } else if (arrastrando && est.base.has(arrastrando)) est.base.set(arrastrando, arrastrando.atomos.map(a => a.p.clone()));
  // detectar interacciones
  const pares = [];
  const H = mundo.atomos.filter(a => a.s === 'H');
  const acept = mundo.atomos.filter(a => (est.modo === 'puentes' ? a.s === 'O' : a.s === 'Cl'));
  for (const hh of H) {
    const don = hh.enl[0] && (hh.enl[0].a === hh ? hh.enl[0].b : hh.enl[0].a);
    if (!don) continue;
    for (const o of acept) {
      if (o.comp === hh.comp) continue;
      const d = hh.p.distanceTo(o.p);
      const [dmin, dmax, angMin] = est.modo === 'puentes' ? [1.45, 2.3, 140] : [1.9, 3.3, 120];
      if (d < dmin || d > dmax) continue;
      const ang = THREE.MathUtils.radToDeg(don.p.clone().sub(hh.p).angleTo(o.p.clone().sub(hh.p)));
      if (ang >= angMin) pares.push([hh, o]);
    }
  }
  while (est.lineas.length < pares.length) { const l = lineaPuntos(6, est.modo === 'puentes' ? '#1E6BFF' : '#E0571F', 0.05); if (est.lotes) l.children.forEach(molde); grupo.add(l); est.lineas.push(l); }
  est.lineas.forEach((l, i) => {
    l.visible = i < pares.length;
    if (l.visible) ponerLineaPuntos(l, pares[i][0].p, pares[i][1].p, mundo.radio(pares[i][0]) + 0.05, mundo.radio(pares[i][1]) + 0.05);
  });
  if (est.cont && est.n !== pares.length) {
    est.n = pares.length;
    est.cont.innerHTML = `<div><b>${pares.length}</b><span>${est.modo === 'puentes' ? 'puentes de hidrógeno' : 'atracciones δ+ · δ−'}</span></div><div><b>${mundo.comps.length}</b><span>moléculas</span></div>`;
  }
}

function entrarSub(app, s) {
  sub = s; est = {};
  grupo = new THREE.Group(); app.scene.add(grupo);
  if (s === 'geometria') geometria(app);
  else if (s === 'polaridad') polaridad(app);
  else if (s === 'puentes') puentes(app);
  else if (s === 'dipolo') dipolo(app);
}

export const fuerzas = {
  entrar(app, s) { entrarSub(app, s); },
  cambiarSub(app, s) { this.salir(app); reiniciarUI(app); entrarSub(app, s); app.refrescarBarra(); },
  salir(app) {
    est.quitarOyentes?.();
    est.lotes?.quitar();
    if (mundo) { mundo.destruir(); mundo = null; }
    liberarGrupo(app, grupo); grupo = null; est = {};
  },
  actualizar(app, dt) {
    if (!mundo) return;
    if (sub === 'puentes' || sub === 'dipolo') actInteracciones(app, dt);
    mundo.actualizar(dt);
    if (sub === 'geometria') est.items.forEach(({ i, c }) => {
      const k = GEOS[i][0], alto = (k === 'nh3' && est.lp) || (k === 'h2o' && est.verArcos) ? NOMBRE_SOBRE[k] : 0;
      if (alto && c.eti) c.eti.position.y = Math.max(c.eti.position.y, mundo.centro(c).p.y + alto);
    });
    if (sub === 'geometria') actGeometria();
  },
  caja() { return mundo ? mundo.caja() : null; },
};
