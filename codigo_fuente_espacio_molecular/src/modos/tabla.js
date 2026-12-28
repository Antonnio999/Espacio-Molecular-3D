// Tema 3 · Tabla periódica en 3D
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { h, aviso, seccion, segmentado, interruptor, num } from '../ui.js';
import { ELEMENTOS, EL, colorDe, configuracion, configAbreviada, electronesValencia, valencia } from '../quimica.js';
import { GEO, matElemento, spriteTexto, flecha, ponerFlecha, temaActual } from '../graficos.js';
import { PALETA, PALETA_SEGURA, TINTA, SIN_DATO, ESCALA, colorEscala } from './paleta_tabla.js';
import { pintarCasilla, detalleDe, crearAtlas, uvDe, tapasJuntas, coloresUI, escribir, letra, recuadro, banda } from './casillas.js';
import { sinOrilla } from '../arte3d.js';
import { esAlta } from './escenas/taller.js';
import { htmlElemento, filas } from '../fichas.js';
import { liberarGrupo, texto, barraSubs, reenviarEscena } from './comun.js';
import { escenaHistoria } from './escenas/historia.js';
import { escenaMetales } from './escenas/metales.js';
import { escenaAlcalinos } from './escenas/alcalinos.js';
import { escenaArmar } from './escenas/armar_tabla.js';
import { sonido } from '../sonido.js';

const ESCENAS = { historia: escenaHistoria, propiedades: escenaMetales, alcalinos: escenaAlcalinos, armar: escenaArmar };
const PARTES = [['tabla3d', 'Tabla periódica 3D', 'Familias y tendencias'], ['historia', 'Historia de la tabla', 'De Döbereiner a Moseley'], ['propiedades', 'Metales y no metales', 'Laboratorio de pruebas'], ['alcalinos', 'Alcalinos en agua', 'Li, Na y K'], ['armar', 'Arma la tabla', 'Configuración y Mendeléiev']];
let esc = null;

const PASO = 1.06;
const ENV = 0.36; // cuánto aporta la luz del entorno a las casillas
let neutro = new THREE.Color(1, 1, 1); // compensa la luz de la paleta (src/luz.js): la cara de arriba queda justo del color de la casilla
// colores en paleta_tabla.js; con la paleta "Colores seguros" de la app se usa la versión para daltonismo
const colores = () => (temaActual() === 'daltonismo' ? PALETA_SEGURA : PALETA);
const NOM_COLOR = { serie: 'Familia', est: 'Estado a 25 °C', b: 'Bloque', clase: 'Metal o no metal', valor: 'Propiedad' };
const NOM_CLASE = { metal: 'Metal', nometal: 'No metal', metaloide: 'Metaloide', noble: 'Gas noble' };
const PROP = {
  ninguna: { n: 'Sin relieve' },
  rc: { n: 'Radio atómico', u: 'pm', dec: 0, tend: 'Aumenta al bajar en un grupo (hay más niveles de energía) y disminuye al avanzar en un período de izquierda a derecha (el núcleo atrae con más fuerza a los electrones).', g: 1, p: -1 },
  en: { n: 'Electronegatividad', u: '', dec: 2, tend: 'Aumenta hacia arriba y hacia la derecha. El flúor es el más electronegativo. Los gases nobles casi no forman enlaces, así que no tienen valor.', g: -1, p: 1 },
  ae: { n: 'Afinidad electrónica', u: 'kJ/mol', dec: 0, tend: 'Es la energía que se libera cuando un átomo gana un electrón. Tiende a aumentar hacia la derecha de cada período: los halógenos son los que más liberan, y los gases nobles no la tienen. En el libro aparece con signo negativo porque es energía liberada.', g: -1, p: 1 },
  ie: { n: 'Energía de ionización', u: 'kJ/mol', dec: 0, tend: 'Es la energía para quitar un electrón. Aumenta hacia arriba y hacia la derecha: los gases nobles retienen con más fuerza sus electrones.', g: -1, p: 1 },
  m: { n: 'Masa atómica', u: 'u', dec: 1, tend: 'Aumenta casi siempre con el número atómico, porque el núcleo tiene más protones y neutrones.', g: 1, p: 1 },
  d: { n: 'Densidad', u: 'g/cm³', dec: 2, tend: 'No sigue una tendencia simple. Los más densos están en el centro del período 6 (osmio e iridio).', g: 0, p: 0 },
};

let grupo = null, piezas = [], est = { color: 'serie', colorAntes: 'serie', prop: 'ninguna', esferas: false, sel: null }, ui = {}, flechas = null, rango = null;
let malla = null, tapas = null, marco = null, tarjeta = null, rotulos = [], K = 1, detalle = -1;

// En un celular vertical las filas se estiran: la tabla usa el alto que sobra y cada casilla queda más fácil de leer y de tocar
const ESTIRA = 1.7, ALTO = 0.3, RELIEVE = 3.3, SUBE = 0.32;
function posicion(e) {
  return new THREE.Vector3((e.x - 9.5) * PASO, 0, ((e.y - 4) * PASO + (e.y >= 9 ? 0.4 : 0)) * K);
}

// El número, el símbolo y el nombre de las 118 casillas van en una sola textura, que se dibuja una vez por nivel de detalle y se
// guarda: de lejos solo el símbolo, grande; más cerca se suma el número, y al acercarse, el nombre
const FORMA = { normal: { n: 118, cols: 12, w: 168, h: 168 }, alta: { n: 118, cols: 15, w: 136, h: 232 } };
const hojas = {};
// «Interrogar»: velo dice qué casillas ya se mostraron. Cada elemento lleva su número atómico, que es justo la pregunta
let velo = null;
const veEn = (e) => { if (!velo) return null; const v = velo.ve(e.z); return { s: v || velo.que === 'nombres', n: v || velo.que === 'formulas' }; };
const LISTA = ELEMENTOS.map((e) => ({ id: `z${e.z}`, texto: `${e.s}\n${e.n}`, prio: 0, n: e.z }));
const forma = () => (K > 1 ? 'alta' : 'normal');
function hoja(d) {
  const f = forma(), id = f + d;
  return hojas[id] || (hojas[id] = crearAtlas({ ...FORMA[f], escala: d ? 1 : 0.6, dibujar: (g, i, w, h) => { g.fillStyle = TINTA; pintarCasilla(g, ELEMENTOS[i], w, h, d, veEn(ELEMENTOS[i])); } }));
}

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _e = new THREE.Vector3(), _q = new THREE.Quaternion(), _c = new THREE.Color();
const RADIO = 0.96, propio = (o) => { o.userData.propio = true; return o; };
function construir(app) {
  K = esAlta(app) ? ESTIRA : 1;
  grupo = new THREE.Group(); app.scene.add(grupo);
  neutro = app.luz.neutro(ENV);
  const UI = coloresUI();
  // sin el ajuste de tono de la escena (que aclara y apaga los colores): la cara de arriba se ve del color de la
  // paleta y los costados, más oscuros, dan el relieve
  const mate = (color) => sinOrilla(new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, envMapIntensity: ENV, toneMapped: false }));
  // las 118 casillas son una sola malla: cada una con su lugar, su alto y su color
  const geo = new RoundedBoxGeometry(RADIO, 1, RADIO, 2, 0.08); geo.translate(0, 0.5, 0);
  malla = propio(new THREE.InstancedMesh(geo, mate('#FFFFFF'), ELEMENTOS.length));
  malla.castShadow = malla.receiveShadow = true; malla.frustumCulled = false;
  detalle = -1;
  const F = FORMA[forma()];
  tapas = tapasJuntas(ELEMENTOS.length, 0.92, 0.92 * K, (i) => uvDe(i, F), new THREE.MeshBasicMaterial({ map: hoja(1), transparent: true, depthWrite: false, toneMapped: false }));
  propio(tapas.malla);
  piezas = ELEMENTOS.map((e, i) => {
    const base = posicion(e), esfera = new THREE.Mesh(GEO.esfera, matElemento(e.s));
    esfera.visible = false; esfera.position.copy(base); esfera.userData.el = e;
    grupo.add(esfera);
    malla.setColorAt(i, _c.set('#FFFFFF'));
    return { e, i, esfera, base, alto: ALTO, objetivo: ALTO, lev: 0, levM: 0, color: new THREE.Color(), colorM: new THREE.Color(), nuevo: true };
  });
  // bandeja: una base baja y clara que ordena la tabla y recibe la sombra de las casillas
  const bandeja = (x0, x1, z0, z1) => {
    const b = propio(new THREE.Mesh(new RoundedBoxGeometry(x1 - x0, 0.16, z1 - z0, 2, 0.075), mate(new THREE.Color(UI.sup2).multiply(neutro))));
    b.position.set((x0 + x1) / 2, -0.09, (z0 + z1) / 2); b.receiveShadow = true; b.raycast = () => {}; grupo.add(b);
  };
  const lado = 9 * PASO + 0.12, z = (y) => ((y - 4) * PASO + (y >= 9 ? 0.4 : 0)) * K, medio = 0.5 * PASO * K;
  bandeja(-lado, lado, z(1) - medio - 0.1, z(7) + medio + 0.1);
  bandeja(-6.5 * PASO - 0.62, 7.5 * PASO + 0.62, z(9) - medio - 0.1, z(10) + medio + 0.1);
  // el borde de la casilla elegida
  marco = propio(new THREE.Mesh(new RoundedBoxGeometry(1.1, 1, 1 + 0.1 / K, 2, 0.1), sinOrilla(new THREE.MeshBasicMaterial({ color: UI.vivo, toneMapped: false }))));
  marco.geometry.translate(0, 0.5, 0); marco.visible = false; marco.raycast = () => {};
  grupo.add(malla, tapas.malla, marco);
  // números de grupo (justo sobre la primera casilla de su columna) y de período, con 13 píxeles de alto como mínimo en la pantalla
  const rotulo = (t, alto, x, zz, color = '#586378', tam = 44) => {
    const s = spriteTexto(t, alto, { color, tam, peso: color === '#586378' ? 800 : 900 });
    s.userData.minPx = 13; s.position.set(x, 0.15, zz); grupo.add(s);
    return s;
  };
  rotulos = [];
  for (let g = 1; g <= 18; g++) {
    const y = g === 1 || g === 18 ? 1 : g === 2 || g > 12 ? 2 : 4;
    const s = rotulo(String(g), 0.52, (g - 9.5) * PASO, z(y) - medio - 0.3);
    rotulos.push([s, piezas.find((p) => p.e.x === g && p.e.y === y)]);
  }
  for (let p = 1; p <= 7; p++) rotulo(String(p), 0.52, -9.5 * PASO + 0.06, z(p));
  // terminan justo antes de La y Ac: si en un celular la letra crece, crece hacia la izquierda y no tapa las casillas
  rotulo('Lantánidos', 0.46, -7.12 * PASO, z(9), '#586378', 40).center.set(1, 0.5);
  rotulo('Actínidos', 0.46, -7.12 * PASO, z(10), '#586378', 40).center.set(1, 0.5);
  rotulo('Grupo', 0.5, 0, z(1) - medio - 0.34, '#17202E');
  rotulo('Período', 0.5, -9.7 * PASO, z(8) - 0.1, '#17202E').center.set(0.1, 0.5);
  flechas = { g: flecha('#E0571F', 0.07), p: flecha('#E0571F', 0.07), tg: spriteTexto('aumenta', 0.4, { color: '#E0571F', tam: 46, peso: 900, contorno: '#FFFFFF' }), tp: spriteTexto('aumenta', 0.4, { color: '#E0571F', tam: 46, peso: 900, contorno: '#FFFFFF' }) };
  Object.values(flechas).forEach(o => { o.visible = false; grupo.add(o); });
  flechas.g.userData.deLetrero = flechas.tg; flechas.p.userData.deLetrero = flechas.tp; // la flecha sin su «aumenta» no dice nada
  tarjeta = crearTarjeta(UI, z(1) - medio + 0.06, z(4) - medio - 0.5);
  aplicar();
}

/* ---------- la tarjeta del centro: en el hueco de los períodos 1 a 3 ----------
   Sin nada elegido dice qué significa cada color (en el celular, cómo se lee una casilla); al tocar un elemento, lo muestra en grande */
function crearTarjeta(UI, z0, z1) {
  const ancho = 10 * PASO - 0.34, alto = z1 - z0, px = K > 1 ? 96 : 150;
  const cv = document.createElement('canvas'); cv.width = Math.round(ancho * px); cv.height = Math.round(alto * px);
  const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(ancho, alto); geo.rotateX(-Math.PI / 2);
  const m = propio(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })));
  m.position.set(-2 * PASO, 0.06, (z0 + z1) / 2); m.raycast = () => {}; m.renderOrder = 1;
  grupo.add(m);
  let previo = '';
  const casilla = (e, x, y, w, h) => {
    g.fillStyle = colorBase(e); recuadro(g, x, y, w, h, w * 0.09); g.fill();
    g.fillStyle = TINTA; g.save(); g.translate(x, y); pintarCasilla(g, e, w, h, 2, veEn(e)); g.restore();
  };
  const mostrar = (e) => {
    const L = alto - 0.36, w = K > 1 ? L * 0.8 : L, x = w + 0.55, tam = K > 1 ? 0.74 : 0.42;
    casilla(e, 0.18, 0.18, w, L);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    const ve = electronesValencia(e.s), nombre = K > 1 ? 0.95 : 0.62;
    const lineas = [[e.n, 900, nombre, UI.tinta], [e.serie, 800, tam, UI.suave],
      [e.y >= 9 ? `Período ${e.p}` : `Grupo ${e.x}, período ${e.p}`, 700, tam, UI.tinta],
      [ve ? `${ve} ${ve === 1 ? 'electrón' : 'electrones'} de valencia` : `Bloque ${e.b}`, 700, tam, UI.tinta]];
    const v = veEn(e);
    lineas.forEach(([t, peso, px_, color], i) => { g.fillStyle = color; if (v && !v.n && i === 0) banda(g, x, 0.18 + L * 0.14 - px_ * 0.4, 3.2, px_ * 0.8); else escribir(g, t, x, 0.18 + L * [0.14, 0.4, 0.66, 0.9][i], ancho - x - 0.2, peso, px_, 0.1); });
  };
  const comoSeLee = () => {
    const e = EL.O, L = alto - 0.36, w = L * 0.8, x = w + 0.5;
    casilla(e, 0.18, 0.18, w, L);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    [['8', 'número atómico', 0.17], ['O', 'símbolo', 0.52], ['Oxígeno', '', 0.83]].forEach(([a, b, y]) => {
      const yy = 0.18 + L * y; g.fillStyle = UI.tinta; letra(g, 900, 0.76);
      const v = veEn(e); if (v && ((a === 'O' && !v.s) || (!b && !v.n))) { banda(g, x, yy - 0.3, 2, 0.6); if (b) { g.fillStyle = UI.suave; escribir(g, b, x + 2.3, yy, ancho - x - 2.5, 800, 0.72, 0.1); } return; }
      if (!b) { escribir(g, 'Oxígeno, su nombre', x, yy, ancho - x - 0.15, 800, 0.72, 0.1); return; }
      g.fillText(a, x, yy); const dx = g.measureText(a + ' ').width;
      g.fillStyle = UI.suave; escribir(g, b, x + dx, yy, ancho - x - dx - 0.15, 800, 0.72, 0.1);
    });
  };
  const colores_ = () => {
    g.textBaseline = 'middle'; g.textAlign = 'left';
    if (est.color === 'valor' && rango) {
      const pr = PROP[est.prop], f = (v) => `${num(v, pr.dec)}${pr.u ? ' ' + pr.u : ''}`, gr = g.createLinearGradient(0.4, 0, ancho - 0.4, 0);
      ESCALA.forEach((c, i) => gr.addColorStop(i / (ESCALA.length - 1), c));
      g.fillStyle = UI.tinta; escribir(g, pr.n, 0.4, alto * 0.24, ancho - 0.8, 900, K > 1 ? 0.95 : 0.6, 0.1);
      g.fillStyle = gr; recuadro(g, 0.4, alto * 0.45, ancho - 0.8, alto * 0.2, 0.16); g.fill();
      g.fillStyle = UI.tinta; escribir(g, f(rango.min), 0.4, alto * 0.82, 4.4, 800, K > 1 ? 0.74 : 0.42, 0.1);
      g.textAlign = 'right'; escribir(g, f(rango.max), ancho - 0.4, alto * 0.82, 4.4, 800, K > 1 ? 0.74 : 0.42, 0.1);
      return;
    }
    const L = categorias(), pocas = L.length <= 4, cols = pocas ? (K > 1 ? 1 : 2) : 3, filas = Math.ceil(L.length / cols), paso = (ancho - 0.5) / cols, fila = (alto - 0.24) / filas;
    let tam = Math.min(fila * 0.62, pocas ? 0.56 : 0.42); // todos del mismo tamaño: el que quepa en el más largo
    letra(g, 700, tam); tam *= Math.min(1, ...L.map(([t]) => (paso - tam * 0.95 - 0.3) / g.measureText(t).width));
    L.forEach(([t, c], i) => {
      const x = 0.34 + Math.floor(i / filas) * paso, y = 0.12 + fila * (i % filas + 0.5), q = tam * 0.95;
      g.fillStyle = c; recuadro(g, x, y - q / 2, q, q, q * 0.24); g.fill();
      g.fillStyle = UI.tinta; letra(g, 700, tam); if (velo && velo.que !== 'formulas') banda(g, x + q + 0.14, y - tam * 0.4, tam * 5, tam * 0.8); else g.fillText(t, x + q + 0.14, y + 0.01);
    });
  };
  return {
    m,
    pintar() {
      const clave = [est.sel && est.sel.s, est.color, est.prop, temaActual(), velo && velo.que + velo.ve((est.sel || EL.O).z)].join('|');
      if (clave === previo) return; previo = clave;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.scale(px, px);
      g.fillStyle = UI.sup; recuadro(g, 0.02, 0.02, ancho - 0.04, alto - 0.04, 0.18); g.fill();
      g.strokeStyle = est.sel ? UI.vivo : UI.borde; g.lineWidth = 0.035; g.stroke();
      if (est.sel) mostrar(est.sel);
      else if (K > 1 && categorias().length > 4 && !(est.color === 'valor' && rango)) comoSeLee();
      else colores_();
      tex.needsUpdate = true;
    },
  };
}
const catActual = () => (est.color === 'valor' ? 'serie' : est.color); // sin una propiedad elegida, "Propiedad" se ve como "Familia"
const colorBase = (e) => colores()[catActual()][e[catActual()]] || SIN_DATO;
const nombreCat = (k) => (est.color === 'clase' ? NOM_CLASE[k] : est.color === 'b' ? `Bloque ${k}` : k[0].toUpperCase() + k.slice(1));
const categorias = () => Object.entries(colores()[catActual()]).map(([k, c]) => [nombreCat(k), c]);

function valorProp(e, k) { const v = e[k]; return v === null || v === undefined ? null : v; }

function aplicar() {
  const k = est.prop;
  let min = Infinity, max = -Infinity;
  if (k !== 'ninguna') piezas.forEach(({ e }) => { const v = valorProp(e, k); if (v !== null) { min = Math.min(min, v); max = Math.max(max, v); } });
  rango = k !== 'ninguna' ? { min, max } : null;
  const porValor = est.color === 'valor' && k !== 'ninguna';
  piezas.forEach(p => {
    const e = p.e;
    let c = colorBase(e);
    if (k === 'ninguna') p.objetivo = ALTO;
    else {
      const v = valorProp(e, k);
      if (v === null) { p.objetivo = 0.12; c = SIN_DATO; }
      else {
        const t = (v - min) / ((max - min) || 1);
        p.objetivo = 0.3 + RELIEVE * t;
        if (porValor) c = colorEscala(t);
      }
    }
    if (est.esferas) p.objetivo = 0.12;
    p.colorM.set(c).multiply(neutro);
    p.esfera.visible = est.esferas && !!e.rc;
    if (p.esfera.visible) p.esfera.scale.setScalar((e.rc / 100) * 0.42);
  });
  const pr = PROP[k];
  const mostrar = k !== 'ninguna' && !est.esferas && pr.g !== 0;
  const mostrarE = est.esferas;
  Object.values(flechas).forEach(o => { o.visible = false; });
  if ((mostrar || mostrarE)) {
    const t = mostrarE ? PROP.rc : pr;
    const y = mostrarE ? 2.2 : RELIEVE + 0.8;
    const x0 = 10.1 * PASO, z0 = -3 * PASO * K;
    // grupo (bajar = +z)
    const a1 = new THREE.Vector3(x0, y, z0), b1 = new THREE.Vector3(x0, y, 3 * PASO * K);
    if (t.g < 0) ponerFlecha(flechas.g, b1, a1); else ponerFlecha(flechas.g, a1, b1);
    const zp = -4.1 * PASO * K, a2 = new THREE.Vector3(-9 * PASO, y, zp), b2 = new THREE.Vector3(8 * PASO, y, zp);
    if (t.p < 0) ponerFlecha(flechas.p, b2, a2); else ponerFlecha(flechas.p, a2, b2);
    flechas.tg.position.set(x0 + 0.9, y + 0.5, 0); flechas.tp.position.set(0, y + 0.5, zp);
    Object.values(flechas).forEach(o => { o.visible = true; });
  }
  if (tarjeta) tarjeta.pintar();
  if (ui.leyenda) leyenda();
  if (ui.tend) ui.tend.innerHTML = est.esferas ? PROP.rc.tend : (pr.tend || 'Elija una propiedad para levantar cada casilla según su valor.');
}

// Plana, la tabla se mira casi de frente (se lee mejor); con relieve o con átomos, más de lado, para que se note la altura
function encuadre(app) {
  const plana = est.prop === 'ninguna' && !est.esferas;
  const b = new THREE.Box3(new THREE.Vector3(-10.35, 0, -4.35 * PASO * K), new THREE.Vector3(plana ? 9.72 : 12, plana ? 0.4 : RELIEVE, 6.62 * PASO * K + 0.1));
  return [b, plana ? new THREE.Vector3(0, 1, K > 1 ? 0.3 : 0.4) : new THREE.Vector3(0, 1, 0.52)];
}
function reencuadrar(app) { if (!app.vista.movida || app.viajando) app.encuadrarLibre(...encuadre(app), 1.02, { suave: true }); }

function leyenda() {
  ui.leyenda.innerHTML = '';
  if (est.color === 'valor' && rango) { // escala de colores de la propiedad, con sus valores extremos
    const pr = PROP[est.prop], f = (v) => `${num(v, pr.dec)}${pr.u ? ' ' + pr.u : ''}`;
    ui.leyenda.append(
      h('div', { class: 'ley-escala', style: { background: `linear-gradient(90deg, ${ESCALA.join(', ')})` }, role: 'img', 'aria-label': `${pr.n}: de ${f(rango.min)} a ${f(rango.max)}` }),
      h('div', { class: 'ley-ext' }, h('span', {}, f(rango.min)), h('span', {}, pr.n), h('span', {}, f(rango.max))),
      h('div', { class: 'ley' }, h('span', { class: 'punto cuad', style: { background: SIN_DATO } }), h('span', { class: 'ley-n' }, 'Sin dato')));
    return;
  }
  ui.leyenda.append(...categorias().map(([t, c]) => h('div', { class: 'ley' }, h('span', { class: 'punto cuad', style: { background: c } }), h('span', { class: 'ley-n' }, t))));
}

function seleccionar(app, e) {
  est.sel = e;
  piezas.forEach(p => { p.levM = p.e === e ? SUBE : 0; });
  if (tarjeta) tarjeta.pintar();
  if (!e) { app.ficha.ocultar(); return; }
  // el tono sube hacia la derecha y hacia arriba; los gases nobles, con campana
  sonido.tocar(e.clase === 'noble' ? 'nota:campana' : 'nota', { x: ((e.x - 1) / 17) * 0.75 + ((7 - Math.min(7, e.y)) / 6) * 0.25 });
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

function ponerColor(v) { est.color = v; if (v !== 'valor') est.colorAntes = v; if (ui.col) ui.col.poner(v); }

export const tabla = {
  ...reenviarEscena(() => esc),
  entrar(app, sub = 'tabla3d') {
    barraSubs(app, 'tabla', PARTES, ESCENAS[sub] ? sub : 'tabla3d');
    if (ESCENAS[sub]) { grupo = new THREE.Group(); app.scene.add(grupo); grupo.userData.propios = []; esc = ESCENAS[sub](app, grupo); return; }
    construir(app);
    app.ganchos.taparLista = (que) => (que === 'numeros' ? [] : LISTA);
    app.ganchos.tapar = (v) => { velo = v.activo && v.que !== 'numeros' ? v : null; for (const k in hojas) hojas[k].userData.repintar(); if (tarjeta) tarjeta.pintar(); app.despertar(); };
    app.ganchos.elemento = (s) => { if (EL[s]) seleccionar(app, EL[s]); }; // desde el buscador: la ficha de ese elemento
    ui.leyenda = h('div', { class: 'leyenda' });
    ui.tend = h('p', { class: 'ptxt' });
    const buscar = h('input', { class: 'buscar', type: 'search', id: 'buscarEl', placeholder: 'Buscar por nombre o símbolo', 'aria-label': 'Buscar elemento' });
    buscar.addEventListener('input', () => {
      const q = buscar.value.trim().toLowerCase();
      if (!q) return;
      const e = ELEMENTOS.find(x => x.s.toLowerCase() === q) || ELEMENTOS.find(x => x.n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').startsWith(q.normalize('NFD').replace(/[̀-ͯ]/g, '')));
      if (e) seleccionar(app, e);
    });
    app.panel.append(
      texto('Los elementos se ordenan por número atómico. Los de una misma <b>columna (grupo)</b> tienen la misma cantidad de electrones de valencia (en los grupos principales) y por eso se parecen. Cada <b>fila (período)</b> corresponde a un nivel de energía. Al tocar una casilla, sus datos aparecen en el centro de la tabla.'),
      buscar,
      seccion('Colorear por', (ui.col = segmentado(Object.entries(NOM_COLOR).map(([k, t]) => [k, t]), est.color, (v) => {
        est.color = v;
        if (v !== 'valor') est.colorAntes = v;
        else if (est.prop === 'ninguna') { est.prop = 'en'; ui.rel.poner('en'); est.esferas = false; ui.esf.poner(false); reencuadrar(app); } // el color por valor necesita una propiedad
        aplicar();
      })), ui.leyenda),
      seccion('Relieve: propiedades periódicas', (ui.rel = segmentado(Object.entries(PROP).map(([k, p]) => [k, p.n]), est.prop, (v) => {
        est.prop = v;
        if (v !== 'ninguna') { est.esferas = false; ui.esf.poner(false); ponerColor('valor'); } // la altura y el color muestran la misma escala
        else if (est.color === 'valor') ponerColor(est.colorAntes);
        aplicar(); reencuadrar(app);
      }, 'vertical')), ui.tend),
      seccion('Tamaño de los átomos', (ui.esf = interruptor('Mostrar átomos a escala', est.esferas, (v) => {
        est.esferas = v;
        if (v && est.prop !== 'ninguna') { est.prop = 'ninguna'; ui.rel.poner('ninguna'); if (est.color === 'valor') ponerColor(est.colorAntes); }
        aplicar(); reencuadrar(app);
      }, 'Esferas con el radio atómico de cada elemento'))),
    );
    leyenda(); aplicar();
    app.limitarGiro(new THREE.Vector3(0, 0, 1)); // los símbolos de las casillas se leen de frente: el giro tiene tope
    app.encuadrarLibre(...encuadre(app), 1.02);
  },
  salir(app) {
    if (esc) { esc.salir(); esc = null; liberarGrupo(app, grupo); grupo = null; return; }
    if (tarjeta) tarjeta.m.material.map.dispose();
    if (velo) { velo = null; for (const k in hojas) hojas[k].userData.repintar(); }
    liberarGrupo(app, grupo); // las texturas de las casillas (hojas) se guardan para la próxima vez
    grupo = malla = tapas = marco = tarjeta = null; piezas = []; rotulos = []; ui = {}; est.sel = null;
  },
  actualizar(app, dt, t) {
    if (esc) { esc.actualizar(dt, t); return; }
    if (!grupo) return;
    if ((esAlta(app) ? ESTIRA : 1) !== K) { // el celular se giró: la tabla se arma con la otra forma
      const sel = est.sel; if (tarjeta) tarjeta.m.material.map.dispose(); liberarGrupo(app, grupo); construir(app);
      if (sel) { est.sel = sel; piezas.forEach((p) => { p.levM = p.e === sel ? SUBE : 0; }); tarjeta.pintar(); }
      app.encuadrarLibre(...encuadre(app), 1.02);
    }
    // el detalle de las casillas depende de cuánto miden en la pantalla
    const cerca = app.camera.position.distanceTo(app.controls.target), d = detalleDe(0.92 * app.vista.h / (2 * cerca * Math.tan(THREE.MathUtils.degToRad(app.camera.fov) / 2)), detalle);
    if (d !== detalle) { detalle = d; tapas.malla.material.map = hoja(d); }
    const k = Math.min(1, dt * 6);
    let mueve = false, pinta = false, techo = 0;
    for (const p of piezas) {
      if (p.e.y === 4 && p.e.x > 2 && p.e.x < 13) techo = Math.max(techo, p.alto);
      const quieta = !p.nuevo && Math.abs(p.objetivo - p.alto) < 1e-3 && Math.abs(p.levM - p.lev) < 1e-3;
      if (!quieta) {
        if (p.nuevo) { p.alto = p.objetivo; p.lev = p.levM; } else { p.alto += (p.objetivo - p.alto) * k; p.lev += (p.levM - p.lev) * k; }
        malla.setMatrixAt(p.i, _m.compose(_p.set(p.base.x, p.lev, p.base.z), _q, _e.set(1, p.alto, K)));
        tapas.poner(p.i, p.base.x, p.lev + p.alto + 0.006, p.base.z);
        mueve = true;
      }
      if (p.nuevo || !p.color.equals(p.colorM)) {
        if (p.nuevo || Math.abs(p.color.r - p.colorM.r) + Math.abs(p.color.g - p.colorM.g) + Math.abs(p.color.b - p.colorM.b) < 0.01) p.color.copy(p.colorM); else p.color.lerp(p.colorM, k);
        malla.setColorAt(p.i, p.color); pinta = true;
      }
      p.nuevo = false;
      if (p.esfera.visible) p.esfera.position.y = p.lev + p.alto + p.esfera.scale.x + 0.02;
      if (p.e === est.sel) { marco.position.set(p.base.x, p.lev - 0.03, p.base.z); marco.scale.set(1, p.alto, K); }
    }
    marco.visible = !!est.sel;
    if (mueve) { malla.instanceMatrix.needsUpdate = true; malla.boundingSphere = null; }
    if (pinta) malla.instanceColor.needsUpdate = true;
    for (const [s, p] of rotulos) s.position.y = 0.15 + 1.6 * p.lev + (est.prop === 'ninguna' ? 0 : p.alto);
    tarjeta.m.position.y = 0.06 + Math.max(0, techo - ALTO);
  },
  caja() { return esc ? esc.caja() : grupo ? new THREE.Box3().setFromObject(grupo) : null; },
  alTocar(app, ray) {
    if (esc) return !!esc.alTocar && esc.alTocar(ray);
    const toque = ray.intersectObjects([malla, ...piezas.filter((p) => p.esfera.visible).map((p) => p.esfera)], false)[0];
    const e = toque ? (toque.object === malla ? piezas[toque.instanceId].e : toque.object.userData.el) : null;
    if (e && velo) { app.interrogar.alternarFicha(e.z); seleccionar(app, !velo || velo.ve(e.z) ? e : null); return; } // un toque la muestra, otro la vuelve a tapar
    seleccionar(app, e);
  },
  seleccionado() { return est.sel; },
};
