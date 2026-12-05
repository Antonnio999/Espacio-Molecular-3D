// Tema 3 · Tabla periódica en 3D
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { h, aviso, seccion, segmentado, interruptor, num } from '../ui.js';
import { ELEMENTOS, EL, colorDe, configuracion, configAbreviada, electronesValencia, valencia } from '../quimica.js';
import { GEO, matElemento, spriteTexto, flecha, ponerFlecha } from '../graficos.js';
import { htmlElemento, filas } from '../fichas.js';
import { reiniciarUI, liberarGrupo, texto, vista, barraSubs, reenviarEscena } from './comun.js';
import { escenaHistoria } from './escenas/historia.js';
import { escenaMetales } from './escenas/metales.js';

const ESCENAS = { historia: escenaHistoria, propiedades: escenaMetales };
const PARTES = [['tabla3d', 'Tabla periódica 3D', 'Familias y tendencias'], ['historia', 'Historia de la tabla', 'De Döbereiner a Moseley'], ['propiedades', 'Metales y no metales', 'Laboratorio de pruebas']];
let esc = null;

const PASO = 1.06;
const COLORES = {
  serie: {
    'Metal alcalino': '#FFC4AE', 'Metal alcalinotérreo': '#FFE09E', 'Metal de transición': '#E6D6F6', 'Metal del bloque p': '#D3DFEE',
    'Metaloide': '#CDEBCB', 'No metal': '#C7E8FA', 'Halógeno': '#BDE7DE', 'Gas noble': '#DED3FB', 'Lantánido': '#F9D3E8', 'Actínido': '#F4CCCC',
  },
  est: { 'sólido': '#E0E5EC', 'líquido': '#B9DCFF', 'gas': '#FFE3A3', 'desconocido': '#F3F3F3' },
  b: { s: '#FFCDBC', p: '#C9E4FA', d: '#FFEFB0', f: '#D7F0CE' },
  clase: { metal: '#D6DCE5', nometal: '#C7E8FA', metaloide: '#CDEBCB', noble: '#DED3FB' },
};
const NOM_COLOR = { serie: 'Familia', est: 'Estado a 25 °C', b: 'Bloque', clase: 'Metal o no metal' };
const NOM_CLASE = { metal: 'Metal', nometal: 'No metal', metaloide: 'Metaloide', noble: 'Gas noble' };
const PROP = {
  ninguna: { n: 'Sin relieve' },
  rc: { n: 'Radio atómico', u: 'pm', tend: 'Aumenta al bajar en un grupo (hay más niveles de energía) y disminuye al avanzar en un período de izquierda a derecha (el núcleo atrae con más fuerza a los electrones).', g: 1, p: -1 },
  en: { n: 'Electronegatividad', u: '', tend: 'Aumenta hacia arriba y hacia la derecha. El flúor es el más electronegativo. Los gases nobles casi no forman enlaces, así que no tienen valor.', g: -1, p: 1 },
  ae: { n: 'Afinidad electrónica', u: 'kJ/mol', tend: 'Es la energía que se libera cuando un átomo gana un electrón. Tiende a aumentar hacia la derecha de cada período: los halógenos son los que más liberan, y los gases nobles no la tienen. En el libro aparece con signo negativo porque es energía liberada.', g: -1, p: 1 },
  ie: { n: 'Energía de ionización', u: 'kJ/mol', tend: 'Es la energía para quitar un electrón. Aumenta hacia arriba y hacia la derecha: los gases nobles retienen con más fuerza sus electrones.', g: -1, p: 1 },
  m: { n: 'Masa atómica', u: 'u', tend: 'Aumenta casi siempre con el número atómico, porque el núcleo tiene más protones y neutrones.', g: 1, p: 1 },
  d: { n: 'Densidad', u: 'g/cm³', tend: 'No sigue una tendencia simple. Los más densos están en el centro del período 6 (osmio e iridio).', g: 0, p: 0 },
};

let grupo = null, piezas = [], est = { color: 'serie', prop: 'ninguna', esferas: false, sel: null }, ui = {}, flechas = null;

function posicion(e) {
  const x = (e.x - 9.5) * PASO;
  const z = (e.y - 4) * PASO + (e.y >= 9 ? 0.55 : 0);
  return new THREE.Vector3(x, 0, z);
}

// Todas las casillas (número, símbolo y nombre) van en una sola textura que se dibuja una vez y se guarda:
// antes eran 118 texturas que se volvían a crear y a subir a la tarjeta de video cada vez que se abría la tabla
const AT = 2048, CEL = 170, COLS = 12;
let atlas = null, matTapa = null;
function texturaAtlas() {
  if (atlas) return atlas;
  const cv = document.createElement('canvas'); cv.width = cv.height = AT;
  const g = cv.getContext('2d');
  ELEMENTOS.forEach((e, i) => {
    g.save();
    g.translate((i % COLS) * CEL + 5, Math.floor(i / COLS) * CEL + 5);
    g.fillStyle = '#17202E';
    g.font = '800 26px Nunito, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(String(e.z), 12, 32);
    g.textAlign = 'center';
    g.font = `900 ${e.s.length > 2 ? 56 : 70}px Nunito, system-ui, sans-serif`; g.fillText(e.s, 80, 104);
    g.font = '700 20px Nunito, system-ui, sans-serif';
    const n = e.n.length > 11 ? e.n.slice(0, 10) + '.' : e.n;
    g.fillText(n, 80, 142);
    g.restore();
  });
  atlas = new THREE.CanvasTexture(cv); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 4;
  matTapa = new THREE.MeshBasicMaterial({ map: atlas, transparent: true });
  return atlas;
}
// la tapa de cada casilla toma su pedacito de la textura común
function geoTapaDe(i) {
  const geo = new THREE.PlaneGeometry(0.9, 0.9); geo.rotateX(-Math.PI / 2);
  const u0 = ((i % COLS) * CEL + 5) / AT, v0 = 1 - (Math.floor(i / COLS) * CEL + 5 + 160) / AT, k = 160 / AT;
  const uv = geo.attributes.uv;
  for (let q = 0; q < uv.count; q++) uv.setXY(q, u0 + uv.getX(q) * k, v0 + uv.getY(q) * k);
  uv.needsUpdate = true;
  return geo;
}

function construir(app) {
  grupo = new THREE.Group(); app.scene.add(grupo);
  const geo = new RoundedBoxGeometry(0.96, 1, 0.96, 2, 0.08);
  geo.translate(0, 0.5, 0);
  texturaAtlas();
  const geosTapa = [];
  piezas = ELEMENTOS.map((e, i) => {
    const base = posicion(e);
    const mat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55, metalness: 0 });
    const cuerpo = new THREE.Mesh(geo, mat);
    cuerpo.position.copy(base);
    cuerpo.userData.el = e;
    cuerpo.castShadow = true;
    const gt = geoTapaDe(i); geosTapa.push(gt);
    const tapa = new THREE.Mesh(gt, matTapa);
    tapa.position.copy(base);
    tapa.userData.el = e;
    const esfera = new THREE.Mesh(GEO.esfera, matElemento(e.s));
    esfera.visible = false; esfera.position.copy(base);
    grupo.add(cuerpo, tapa, esfera);
    return { e, cuerpo, tapa, esfera, base, alto: 0.25, objetivo: 0.25, lev: 0 };
  });
  grupo.userData.propios = [geo, ...geosTapa];
  for (let g = 1; g <= 18; g++) { const s = spriteTexto(String(g), 0.34, { color: '#586378', tam: 44, peso: 800 }); s.position.set((g - 9.5) * PASO, 0.15, -3 * PASO - 0.2); grupo.add(s); }
  for (let p = 1; p <= 7; p++) { const s = spriteTexto(String(p), 0.34, { color: '#586378', tam: 44, peso: 800 }); s.position.set(-9.5 * PASO - 0.2, 0.15, (p - 4) * PASO); grupo.add(s); }
  const nl = spriteTexto('Lantánidos', 0.3, { color: '#586378', tam: 40, peso: 800 }); nl.position.set(-7.6 * PASO, 0.15, 5 * PASO + 0.55); grupo.add(nl);
  const na = spriteTexto('Actínidos', 0.3, { color: '#586378', tam: 40, peso: 800 }); na.position.set(-7.6 * PASO, 0.15, 6 * PASO + 0.55); grupo.add(na);
  const tg = spriteTexto('Grupo', 0.34, { color: '#17202E', tam: 44, peso: 900 }); tg.position.set(0, 0.15, -3.7 * PASO); grupo.add(tg);
  const tp = spriteTexto('Período', 0.34, { color: '#17202E', tam: 44, peso: 900 }); tp.position.set(-10.6 * PASO, 0.15, 0); grupo.add(tp);
  flechas = { g: flecha('#E0571F', 0.07), p: flecha('#E0571F', 0.07), tg: spriteTexto('aumenta', 0.4, { color: '#E0571F', tam: 46, peso: 900, contorno: '#FFFFFF' }), tp: spriteTexto('aumenta', 0.4, { color: '#E0571F', tam: 46, peso: 900, contorno: '#FFFFFF' }) };
  Object.values(flechas).forEach(o => { o.visible = false; grupo.add(o); });
  aplicar();
}

function valorProp(e, k) { const v = e[k]; return v === null || v === undefined ? null : v; }

function aplicar() {
  const k = est.prop;
  let min = Infinity, max = -Infinity;
  if (k !== 'ninguna') piezas.forEach(({ e }) => { const v = valorProp(e, k); if (v !== null) { min = Math.min(min, v); max = Math.max(max, v); } });
  piezas.forEach(p => {
    const e = p.e;
    let c = COLORES[est.color][e[est.color]] || '#EEE';
    if (k === 'ninguna') p.objetivo = 0.25;
    else {
      const v = valorProp(e, k);
      if (v === null) { p.objetivo = 0.12; c = '#F1F1F1'; }
      else p.objetivo = 0.3 + 4.3 * (v - min) / ((max - min) || 1);
    }
    if (est.esferas) p.objetivo = 0.12;
    p.cuerpo.material.color.set(c);
    p.esfera.visible = est.esferas && !!e.rc;
    if (p.esfera.visible) p.esfera.scale.setScalar((e.rc / 100) * 0.42);
  });
  const pr = PROP[k];
  const mostrar = k !== 'ninguna' && !est.esferas && pr.g !== 0;
  const mostrarE = est.esferas;
  Object.values(flechas).forEach(o => { o.visible = false; });
  if ((mostrar || mostrarE)) {
    const t = mostrarE ? PROP.rc : pr;
    const y = mostrarE ? 2.2 : 5.4;
    const x0 = 10.6 * PASO, z0 = -3 * PASO;
    // grupo (bajar = +z)
    const a1 = new THREE.Vector3(x0, y, z0), b1 = new THREE.Vector3(x0, y, 3 * PASO);
    if (t.g < 0) ponerFlecha(flechas.g, b1, a1); else ponerFlecha(flechas.g, a1, b1);
    const a2 = new THREE.Vector3(-9 * PASO, y, -4.2 * PASO), b2 = new THREE.Vector3(8 * PASO, y, -4.2 * PASO);
    if (t.p < 0) ponerFlecha(flechas.p, b2, a2); else ponerFlecha(flechas.p, a2, b2);
    flechas.tg.position.set(x0 + 0.9, y + 0.5, 0); flechas.tp.position.set(0, y + 0.5, -4.2 * PASO);
    Object.values(flechas).forEach(o => { o.visible = true; });
  }
  if (ui.leyenda) leyenda();
  if (ui.tend) ui.tend.innerHTML = est.esferas ? PROP.rc.tend : (pr.tend || 'Elija una propiedad para levantar cada casilla según su valor.');
}

function leyenda() {
  const mapa = COLORES[est.color];
  ui.leyenda.innerHTML = '';
  ui.leyenda.append(...Object.entries(mapa).map(([k, c]) => h('div', { class: 'ley' }, h('span', { class: 'punto cuad', style: { background: c } }), h('span', { class: 'ley-n' }, est.color === 'clase' ? NOM_CLASE[k] : est.color === 'b' ? `Bloque ${k}` : k[0].toUpperCase() + k.slice(1)))));
}

function seleccionar(app, e) {
  est.sel = e;
  piezas.forEach(p => { p.lev = p.e === e ? 0.6 : 0; p.cuerpo.material.emissive.set(p.e === e ? '#3A6FD8' : '#000000'); p.cuerpo.material.emissiveIntensity = p.e === e ? 0.25 : 0; });
  if (!e) { app.ficha.ocultar(); return; }
  const cond = e.clase === 'metal' ? 'Buena conductora del calor y la electricidad' : e.clase === 'metaloide' ? 'Semiconductora (conduce a medias)' : 'Mala conductora';
  const brillo = e.clase === 'metal' ? 'Brillo metálico' : e.clase === 'metaloide' ? 'Algo de brillo' : 'Sin brillo metálico';
  app.ficha.mostrar({
    titulo: `${e.n} <span class="sim">${e.s}</span>`,
    html: htmlElemento(e.s) + filas([
      ['Radio atómico', e.rc ? `${e.rc} pm` : '—'],
      ['Energía de ionización', e.ie ? `${num(e.ie, 0)} kJ/mol` : '—'],
      ['Afinidad electrónica', e.ae != null ? (e.ae ? `−${num(e.ae, 0)} kJ/mol (libera energía)` : '0 (no la tiene)') : '—'],
      ['Densidad', e.d ? `${num(e.d, e.d < 0.1 ? 5 : 2)} g/cm³` : '—'],
      ['Conductividad', cond],
      ['Brillo', brillo],
    ]),
    acciones: [['Llevar al laboratorio', () => {
      app.extra.irA = (mundo, alSel) => { const a = mundo.agregarAtomo(e.s, app.controls.target.clone().add(new THREE.Vector3(0, 0, 0.5))); mundo.seleccionar(a); alSel(a); };
      app.irModo('libre');
    }]],
  });
}

export const tabla = {
  ...reenviarEscena(() => esc),
  entrar(app, sub = 'tabla3d') {
    barraSubs(app, 'tabla', PARTES, ESCENAS[sub] ? sub : 'tabla3d');
    if (ESCENAS[sub]) { grupo = new THREE.Group(); app.scene.add(grupo); grupo.userData.propios = []; esc = ESCENAS[sub](app, grupo); return; }
    construir(app);
    ui.leyenda = h('div', { class: 'leyenda' });
    ui.tend = h('p', { class: 'ptxt' });
    const buscar = h('input', { class: 'buscar', type: 'search', id: 'buscarEl', placeholder: 'Buscar por nombre o símbolo', 'aria-label': 'Buscar elemento' });
    buscar.addEventListener('input', () => {
      const q = buscar.value.trim().toLowerCase();
      if (!q) return;
      const e = ELEMENTOS.find(x => x.s.toLowerCase() === q) || ELEMENTOS.find(x => x.n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').startsWith(q.normalize('NFD').replace(/[̀-ͯ]/g, '')));
      if (e) { seleccionar(app, e); const p = posicion(e); app.irA(p, 9); }
    });
    app.panel.append(
      texto('Los elementos se ordenan por número atómico. Los de una misma <b>columna (grupo)</b> tienen los mismos electrones de valencia y se parecen. Cada <b>fila (período)</b> corresponde a un nivel de energía. Toque una casilla para ver su ficha.'),
      buscar,
      seccion('Colorear por', segmentado(Object.entries(NOM_COLOR).map(([k, t]) => [k, t]), est.color, (v) => { est.color = v; aplicar(); }), ui.leyenda),
      seccion('Relieve: propiedades periódicas', segmentado(Object.entries(PROP).map(([k, p]) => [k, p.n]), est.prop, (v) => { est.prop = v; if (v !== 'ninguna') { est.esferas = false; ui.esf.poner(false); } aplicar(); }, 'vertical'), ui.tend),
      seccion('Tamaño de los átomos', (ui.esf = interruptor('Mostrar átomos a escala', est.esferas, (v) => { est.esferas = v; aplicar(); }, 'Esferas con el radio atómico de cada elemento'))),
    );
    leyenda(); aplicar();
    vista(app, new THREE.Vector3(0, 0, 1.7), 21.5, new THREE.Vector3(0, 0.95, 0.75));
  },
  salir(app) {
    if (esc) { esc.salir(); esc = null; liberarGrupo(app, grupo); grupo = null; return; }
    if (grupo) { grupo.userData.propios.forEach(g => g.dispose()); piezas.forEach(p => { p.cuerpo.material.dispose(); }); } // la textura de las casillas se guarda para la próxima vez
    liberarGrupo(app, grupo); grupo = null; piezas = []; ui = {}; est.sel = null;
  },
  actualizar(app, dt, t) {
    if (esc) { esc.actualizar(dt, t); return; }
    for (const p of piezas) {
      p.alto += (p.objetivo - p.alto) * Math.min(1, dt * 5);
      const y = p.lev;
      p.cuerpo.scale.set(1, p.alto, 1);
      p.cuerpo.position.y = y;
      p.tapa.position.y = y + p.alto + 0.004;
      if (p.esfera.visible) p.esfera.position.y = y + p.alto + p.esfera.scale.x + 0.02;
    }
  },
  caja() { return esc ? esc.caja() : grupo ? new THREE.Box3().setFromObject(grupo) : null; },
  alTocar(app, ray) {
    if (esc) { if (esc.alTocar) esc.alTocar(ray); return; }
    const objs = [];
    piezas.forEach(p => { objs.push(p.cuerpo, p.tapa); if (p.esfera.visible) objs.push(p.esfera); });
    const hit = ray.intersectObjects(objs, false)[0];
    if (hit) { const e = hit.object.userData.el || piezas.find(p => p.esfera === hit.object)?.e; seleccionar(app, e); }
    else seleccionar(app, null);
  },
  seleccionado() { return est.sel; },
};
