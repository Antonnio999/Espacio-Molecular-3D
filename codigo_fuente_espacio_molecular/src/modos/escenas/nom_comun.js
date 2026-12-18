// Piezas compartidas por las escenas de “Compuestos y nomenclatura” (OA 19): iones y moléculas en 3D, medidor de
// carga neta, el tablero con los tres nombres (con su anatomía en colores), tarjetas de iones y la leyenda CPK.
import * as THREE from 'three';
import { h, pestanasTeclado, IC } from '../../ui.js';
import { GEO, matColor, ponerCilindro, flecha as flecha3d, ponerFlecha } from '../../graficos.js';
import { colorDe, EL } from '../../quimica.js';
import { molde } from '../../lotes.js';
import { atomo } from './reac_comun.js';
import { v3 } from './taller.js';
import { rotulo, escribir, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { anatomia } from './nomenclatura_calc.js';

export const nombreElemento = (s) => (EL[s]?.n || s).toLowerCase();
const RADIO_COV = { H: 0.24, B: 0.36, C: 0.36, N: 0.35, O: 0.34, F: 0.34, Si: 0.46, P: 0.44, S: 0.42, Cl: 0.42, Se: 0.46, Br: 0.48, I: 0.54 };
export const radioMol = (s) => RADIO_COV[s] || 0.46;
const VERDE = { color: '#FFFFFF', fondo: '#15803D', borde: '#15803D' };

/* ---------- moléculas e iones ---------- */
const _u = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
function palos(padre, a, b, orden, escala) {
  _u.subVectors(b, a).cross(Z);
  if (_u.lengthSq() < 1e-6) _u.set(1, 0, 0);
  _u.normalize().multiplyScalar(0.14 * escala);
  for (let i = 0; i < orden; i++) {
    const m = new THREE.Mesh(GEO.cil, matColor('#B9C0CC'));
    const k = i - (orden - 1) / 2;
    ponerCilindro(m, _a.copy(a).addScaledVector(_u, k), _b.copy(b).addScaledVector(_u, k), (orden > 1 ? 0.05 : 0.085) * escala);
    padre.add(m);
  }
}
// geo: { at: [[s, x, y, z]], b: [[i, j, orden]] } centrado en su promedio. instanciar: las esferas van por lotes
export function dibujarMolecula(geo, { escala = 1, simbolos = true, instanciar = false, radio = radioMol, centrar = true } = {}) {
  const g = new THREE.Group();
  const pos = geo.at.map(([, x, y, z]) => v3(x, y, z).multiplyScalar(escala));
  if (centrar) {
    const caja = new THREE.Box3().setFromPoints(pos), c = caja.getCenter(v3());
    pos.forEach((p) => p.sub(c));
  }
  geo.at.forEach(([s], i) => {
    const m = atomo(s, radio(s) * escala, simbolos);
    m.position.copy(pos[i]); g.add(instanciar ? molde(m) : m);
  });
  geo.b.forEach(([i, j, o]) => palos(g, pos[i], pos[j], o, escala));
  g.userData.pos = pos;
  g.userData.medio = geo.at.reduce((t, [s], i) => Math.max(t, Math.hypot(pos[i].x, pos[i].y) + radio(s) * escala), 0.3);
  return g;
}
// un ion del modelo: esfera grande con su símbolo, o el grupo poliatómico
export function dibujarIon(geo, { escala = 1, simbolos = true, instanciar = false } = {}) {
  const radio = geo.poli ? (s) => radioMol(s) : () => geo.r;
  return dibujarMolecula(geo, { escala, simbolos, instanciar, radio, centrar: !geo.poli || geo.at.length === 2 });
}
export const textoCarga = (q) => (q > 0 ? `+${q}` : `−${-q}`);
export function rotuloCarga(tl, q, x, y, padre, z = 0.9) {
  return rotulo(tl, textoCarga(q), x, y, { z, padre, prio: 1, extra: q > 0 ? COLOR_ROJO : COLOR_FUERTE, alto: 0.5 });
}

// dibuja el modelo de nom_geometria: una molécula o un grupo de iones. Devuelve { g, iones, medio: [x, y] }
export function dibujarModelo(tl, padre, modelo, { escala = 1, simbolos = true, instanciar = false, cargas = false } = {}) {
  const g = new THREE.Group(); padre.add(g);
  const iones = [];
  let mx = 0.3, my = 0.3;
  if (modelo.tipo === 'molecula') {
    const m = dibujarMolecula(modelo, { escala, simbolos, instanciar }); g.add(m);
    for (const [i, p] of m.userData.pos.entries()) { const r = radioMol(modelo.at[i][0]) * escala; mx = Math.max(mx, Math.abs(p.x) + r); my = Math.max(my, Math.abs(p.y) + r); }
    g.userData.mol = m;
  } else {
    for (const x of modelo.iones) {
      const o = dibujarIon(x.geo, { escala, simbolos, instanciar });
      o.position.set(x.x * escala, x.y * escala, x.z * escala); g.add(o);
      const R = x.geo.R * escala;
      mx = Math.max(mx, Math.abs(x.x * escala) + R); my = Math.max(my, Math.abs(x.y * escala) + R);
      iones.push({ g: o, q: x.q, R, ion: x.ion, z: x.z });
      if (cargas && !modelo.red) rotuloCarga(tl, x.q, 0, (x.y > 0 ? 1 : -1) * (R + 0.34), o, R);
    }
  }
  return { g, iones, medio: [mx, my] };
}

/* ---------- medidor de carga neta: barra roja hacia la derecha (+) o azul hacia la izquierda (−) ---------- */
export function medidorCarga(tl, x, y, medioAncho = 3.6) {
  const fondo = tl.mat({ color: '#D5DBE5', roughness: 0.8 });
  const rojo = tl.mat({ color: '#D9363E', roughness: 0.5 }), azul = tl.mat({ color: '#2563EB', roughness: 0.5 });
  tl.caja(medioAncho * 2, 0.16, 0.12, fondo, x, y, 0);
  tl.caja(0.09, 0.52, 0.16, tl.mat({ color: '#5B667A' }), x, y, 0.02);
  const barra = tl.caja(1, 0.34, 0.18, rojo, x, y, 0.03);
  const txt = rotulo(tl, 'Carga neta 0', x, y + 0.66, { prio: 3, alto: 0.62 });
  const mas = rotulo(tl, '+', x + medioAncho + 0.4, y, { alto: 0.5, extra: COLOR_ROJO });
  const menos = rotulo(tl, '−', x - medioAncho - 0.4, y, { alto: 0.5, extra: COLOR_FUERTE });
  mas.userData.prio = menos.userData.prio = 1;
  const neutro = rotulo(tl, '✓ Neutro: carga neta 0', x, y + 0.66, { prio: 3, alto: 0.62, extra: VERDE });
  return {
    poner(q, completo, tope = 8) {
      const k = Math.min(1, Math.abs(q) / tope);
      barra.visible = q !== 0;
      barra.material = q > 0 ? rojo : azul;
      barra.scale.x = Math.max(0.001, k * medioAncho);
      barra.position.x = x + (q > 0 ? 1 : -1) * (k * medioAncho) / 2;
      txt.visible = !completo; neutro.visible = completo;
      escribir(tl, txt, `Carga neta ${q === 0 ? '0' : textoCarga(q)}`);
    },
  };
}

/* ---------- fuerzas eléctricas: flechas de atracción (verde) y de repulsión (naranja) ---------- */
// entre dos puntos con cargas q1 y q2: largo ∝ q1·q2/r² (solo cualitativo)
export function fuerza(padre, a, b, q1, q2, { rA = 0.5, rB = 0.5 } = {}) {
  const atrae = q1 * q2 < 0, d = b.clone().sub(a), r = d.length();
  if (r < 0.1) return null;
  d.multiplyScalar(1 / r);
  const largo = Math.min(1.1, Math.max(0.35, (1.6 * Math.abs(q1 * q2)) / (r * r)));
  const g = new THREE.Group(); padre.add(g);
  const color = atrae ? '#15803D' : '#EA580C';
  for (const [p, dir, radio] of [[a, d, rA], [b, d.clone().negate(), rB]]) {
    const f = flecha3d(color, 0.065); g.add(f);
    const lado = v3(-dir.y, dir.x, 0).multiplyScalar(0.001);
    const ini = p.clone().add(lado).addScaledVector(dir, atrae ? radio * 0.95 : -radio * 0.95);
    ini.z += Math.max(radio, 0.45) + 0.08;
    // las de atracción no pasan de la mitad del hueco, para no tapar al otro ion
    const l = atrae ? Math.min(largo, Math.max(0.3, (r - rA - rB) * 0.55 + 0.2)) : largo;
    ponerFlecha(f, ini, ini.clone().addScaledVector(dir, atrae ? l : -l));
  }
  return g;
}

/* ---------- el tablero de los tres nombres, fijo sobre la barra de abajo ---------- */
export function anatomiaHTML(nombre) {
  return anatomia(nombre).map((x) => `<span class="nm-${x.tipo}">${x.t}</span>`).join('');
}
export const SISTEMAS = [['tradicional', 'Tradicional'], ['stock', 'Stock'], ['sistematica', 'IUPAC sistemática']];
export function tablonNombres(app) {
  let oculto = false, datos = null, visto = 'tradicional';
  const titulo = h('div', { class: 'nom-tit' });
  const pestanas = h('div', { class: 'nom-pest', role: 'tablist', 'aria-label': 'Sistema de nombres' });
  const cols = {};
  const fila = h('div', { class: 'nom-cols' });
  for (const [k, t] of SISTEMAS) {
    const nombre = h('div', { class: 'nom-nombre' });
    const col = h('div', { class: 'nom-col' }, h('small', {}, t), nombre);
    col.dataset.sis = k;
    cols[k] = { col, nombre };
    fila.append(col);
    const b = h('button', { class: 'nom-pb', role: 'tab', 'aria-selected': String(k === visto), onclick: () => ver(k) }, t.replace(' sistemática', ''));
    b.dataset.sis = k;
    pestanas.append(b);
  }
  const meta = h('div', { class: 'nom-meta' });
  fila.id = 'nom-cols';
  pestanasTeclado(pestanas, 'nom-cols');
  // celular acostado: plegada queda en una fila (la fórmula y el nombre que se está mirando)
  const plg = h('button', { class: 'nom-plg', 'aria-expanded': 'true' });
  const caja = h('div', { class: 'nom-tablon', role: 'group', 'aria-label': 'Nombres del compuesto', 'aria-live': 'polite' }, titulo, pestanas, fila, meta, plg);
  const plegar = (v) => {
    caja.classList.toggle('plegada', v);
    plg.setAttribute('aria-expanded', String(!v));
    plg.setAttribute('aria-label', v ? 'Ver todos los nombres' : 'Plegar los nombres');
    plg.title = plg.getAttribute('aria-label');
    plg.innerHTML = v ? IC.arriba : IC.abajo;
  };
  plg.addEventListener('click', () => plegar(!caja.classList.contains('plegada')));
  plegar(false);
  const el = h('div', { class: 'nom-base', 'data-reserva-abajo': '' }, caja);
  function ver(k) {
    visto = k;
    pestanas.querySelectorAll('.nom-pb').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.sis === k)));
    for (const [s] of SISTEMAS) cols[s].col.classList.toggle('visto', s === k);
  }
  ver(visto);
  function pintar() {
    if (!datos) return;
    titulo.innerHTML = datos.titulo || '';
    const hay = !!datos.nombres;
    fila.hidden = pestanas.hidden = !hay;
    if (hay) for (const [k] of SISTEMAS) {
      const t = datos.nombres[k];
      cols[k].nombre.innerHTML = !t ? '<span class="nom-nada">no tiene</span>' : oculto ? '<span class="nom-nada">¿cómo se llama?</span>' : anatomiaHTML(t);
    }
    meta.innerHTML = datos.meta || '';
  }
  let antes = '';
  function ajustar() {
    const A = app.raiz.getBoundingClientRect(), b = app.barra.getBoundingClientRect(), a = app.areaLibre();
    el.style.left = `${a.x0}px`; el.style.width = `${a.x1 - a.x0}px`;
    el.style.bottom = b.height ? `${Math.max(8, A.bottom - b.top + 8)}px` : '12px';
    const ahora = `${a.x0}|${a.x1}|${el.style.bottom}|${caja.offsetHeight}`;
    if (ahora !== antes) { antes = ahora; app.reencuadrar(); }
  }
  const ro = new ResizeObserver(ajustar);
  app.raiz.append(el);
  for (const o of [app.barra, app.raiz, app.panel, caja]) ro.observe(o);
  requestAnimationFrame(ajustar);
  return {
    el,
    // { titulo (HTML), nombres: { tradicional, stock, sistematica } | null, meta (HTML) }
    poner(d) { datos = d; pintar(); },
    ocultar(v) { oculto = v; pintar(); },
    quitar() { ro.disconnect(); el.remove(); },
  };
}
// “2 × (+3) + 3 × (−2) = 0”
export const cuentaCargas = (r) => `${r.nC} × (${textoCarga(r.cat.carga)}) + ${r.nA} × (${textoCarga(r.an.carga)}) = 0`;
// lo que va debajo de los nombres: familia, clase, nombre común y la cuenta de cargas
export function lineaMeta(c, r, extra = '') {
  const trozos = [`<b>${c.familia}</b>`, c.clase];
  if (c.comun) trozos.push(`en la casa: <b>${c.comun}</b>`);
  if (r) trozos.push(`<span class="nom-cta">${cuentaCargas(r)}</span>`);
  if (extra) trozos.push(extra);
  return trozos.join(' · ');
}

/* ---------- tarjetas de iones y leyenda de colores ---------- */
export function tarjetaIon(ion, alClic) {
  const s = ion.poli ? (ion.X || (ion.s === 'NH4' ? 'N' : 'O')) : ion.s;
  const b = h('button', { class: 'nom-ion', 'aria-pressed': 'false', 'aria-label': `${ion.nombre} ${ion.tx}`, title: ion.nombre, onclick: alClic },
    h('i', { style: { background: colorDe(s) } }), ion.tx);
  b.dataset.ion = ion.id;
  return b;
}
export function leyendaCPK(simbolos) {
  return h('div', { class: 'nom-cpk' }, ...simbolos.map((s) => h('span', {}, h('i', { style: { background: colorDe(s) } }), `${s} ${nombreElemento(s)}`)));
}
