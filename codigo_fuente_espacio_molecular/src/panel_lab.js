// Piezas de panel compartidas por los modos que usan el mundo molecular
import * as THREE from 'three';
import { h, aviso, segmentado, interruptor, seccion, boton, formulaHTML } from './ui.js';
import { rotulo } from './plataforma.js';
import { EL, MOL, MOLECULAS, CATEGORIAS_MOL, colorDe, tintaSobre, esMetal } from './quimica.js';
import { mostrarFichaMundo } from './fichas.js';
import { leer, escribir } from './almacen.js';

// Tabla compacta de elementos representativos (grupos A: 1A a 8A, que son los grupos 1, 2 y 13 a 18)
export const PALETA = [
  ['H', null, null, null, null, null, null, 'He'],
  ['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'],
  ['Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar'],
  ['K', 'Ca', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr'],
  ['Rb', 'Sr', 'In', 'Sn', 'Sb', 'Te', 'I', 'Xe'],
];
// algunos metales de transición comunes (van aparte: en la tabla real están entre los grupos 2A y 3A)
export const TRANSICION = ['Fe', 'Cu', 'Zn', 'Ag', 'Au'];
export const SIMBOLOS_PALETA = [...PALETA.flat().filter(Boolean), ...TRANSICION];
const ENC_A = ['1A', '2A', '3A', '4A', '5A', '6A', '7A', '8A'], ENC_N = ['1', '2', '13', '14', '15', '16', '17', '18'];
let gruposA = (() => { try { return leer('gruposA', true) !== false; } catch (_) { return true; } })();
const CLASE_TXT = { metal: 'metal', metaloide: 'metaloide', nometal: 'no metal', noble: 'gas noble' };
export function paletaElementos(alElegir, opt = {}) {
  const cont = h('div', { class: 'paleta-cont' });
  const grid = h('div', { class: 'paleta', role: 'group', 'aria-label': 'Elementos' });
  const encs = ENC_A.map((g, i) => h('span', { class: 'pal-g', title: `Grupo ${ENC_A[i]} (grupo ${ENC_N[i]})` }, gruposA ? g : ENC_N[i]));
  grid.append(...encs);
  const boton1 = (s) => {
    const e = EL[s];
    const b = h('button', {
      class: 'pal-b' + (opt.sel === s || (opt.multi && opt.lista.includes(s)) ? ' sel' : ''), title: `${e.n} (Z = ${e.z}) · ${CLASE_TXT[e.clase] || e.serie}`,
      style: { '--c': colorDe(s), '--t': tintaSobre(colorDe(s)) },
      onclick: () => {
        if (opt.multi) { // varios elementos a la vez (hasta opt.max)
          const L = opt.lista;
          const i = L.indexOf(s);
          if (i >= 0) L.splice(i, 1);
          else if (L.length >= (opt.max || 4)) { // no cabe otro: se avisa y la ficha tocada se sacude
            aviso(`Puede elegir hasta ${opt.max || 4}. Quite uno para cambiarlo`, 'info', 2600);
            b.classList.remove('sacudir'); void b.offsetWidth; b.classList.add('sacudir');
            return;
          } else L.push(s);
          grid.poner(L); alElegir(L.slice()); return;
        }
        grid.querySelectorAll('.pal-b').forEach(x => x.classList.toggle('sel', x === b)); alElegir(s);
      },
    }, h('b', {}, s), h('small', {}, e.z));
    b.dataset.s = s; b.dataset.clase = e.clase;
    if (opt.desactivar && opt.desactivar.includes(s)) { b.disabled = true; b.classList.add('pal-off'); b.title += ' · no disponible aquí'; }
    return b;
  };
  PALETA.slice(0, opt.filas || PALETA.length).forEach(fila => fila.forEach(s => {
    if (!s) { grid.append(h('span', { class: 'pal-v' })); return; }
    grid.append(boton1(s));
  }));
  if (opt.transicion !== false) {
    grid.append(h('span', { class: 'pal-tr' }, 'Metales de transición'));
    TRANSICION.forEach(s => grid.append(boton1(s)));
  }
  grid.poner = (L) => grid.querySelectorAll('.pal-b').forEach(x => x.classList.toggle('sel', L.includes(x.dataset.s)));
  const cambiar = h('button', { class: 'pal-nota-b', title: 'Cambiar cómo se numeran los grupos' }, gruposA ? 'Ver grupos 1–18' : 'Ver grupos 1A–8A');
  cambiar.addEventListener('click', () => {
    gruposA = !gruposA; try { escribir('gruposA', gruposA); } catch (_) {}
    document.querySelectorAll('.paleta-cont').forEach(pc => pc.dispatchEvent(new Event('grupos')));
  });
  cont.addEventListener('grupos', () => { encs.forEach((x, i) => { x.textContent = gruposA ? ENC_A[i] : ENC_N[i]; }); cambiar.textContent = gruposA ? 'Ver grupos 1–18' : 'Ver grupos 1A–8A'; });
  const ley = h('div', { class: 'pal-ley' },
    h('span', {}, h('i', { class: 'pl-metal' }), 'Metal'), h('span', {}, h('i', { class: 'pl-metaloide' }), 'Metaloide'),
    h('span', {}, h('i', { class: 'pl-nometal' }), 'No metal'), h('span', {}, h('i', { class: 'pl-noble' }), 'Gas noble'), cambiar);
  cont.append(grid, ley);
  cont.poner = grid.poner;
  cont.grid = grid;
  return cont;
}
export const CATEGORIAS = CATEGORIAS_MOL.map(c => [c.k, c.t]);
const sinTilde = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const plano = (f) => f.replace(/[₀-₉]/g, (c) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c))).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/g, '');
// Biblioteca por secciones que se abren al tocarlas (una a la vez), con buscador
export function bibliotecaMoleculas(alElegir, cats = CATEGORIAS.map(c => c[0]), extra = []) {
  const cont = h('div', { class: 'biblio' });
  const buscar = h('input', { type: 'search', class: 'bib-buscar', placeholder: 'Buscar: sal, SO2, ácido, cloro…', 'aria-label': 'Buscar molécula' });
  const secs = [];
  const item = (m) => {
    const b = h('button', { class: 'bib-it', title: m.d, onclick: () => alElegir(m.k) }, h('b', { html: formulaHTML(m.f) }), h('span', {}, m.n));
    b.dataset.q = ' ' + sinTilde(`${m.n} ${plano(m.f)} ${m.v || ''}`).replace(/[^a-z0-9ñ]+/g, ' ');
    return b;
  };
  for (const c of CATEGORIAS_MOL) {
    if (!cats.includes(c.k)) continue;
    const lista = MOLECULAS.filter(m => m.cat === c.k);
    const d = h('details', { class: 'bib-sec' },
      h('summary', {}, h('span', { class: 'bib-st' }, c.t, h('small', {}, c.d)), h('span', { class: 'bib-n' }, String(lista.length))),
      h('div', { class: 'bib-grid' }, ...lista.map(item)));
    secs.push(d);
  }
  if (extra.length) {
    const d = h('details', { class: 'bib-sec' },
      h('summary', {}, h('span', { class: 'bib-st' }, 'Redes cristalinas', h('small', {}, 'Sólidos que se repiten en 3D')), h('span', { class: 'bib-n' }, String(extra.length))),
      h('div', { class: 'bib-grid' }, ...extra.map(([t, f, ds]) => { const b = h('button', { class: 'bib-it', title: ds || '', onclick: f }, h('b', {}, t), h('span', {}, ds || '')); b.dataset.q = ' ' + sinTilde(`${t} ${ds || ''} red cristal`).replace(/[^a-z0-9ñ]+/g, ' '); return b; })));
    secs.push(d);
  }
  // al abrir una sección se cierran las demás: la lista nunca se hace eterna
  secs.forEach(d => d.addEventListener('toggle', () => { if (d.open && !buscar.value) secs.forEach(x => { if (x !== d) x.open = false; }); }));
  const vacio = h('p', { class: 'ptxt suave', hidden: true }, 'No se encontró ninguna molécula con ese nombre.');
  buscar.addEventListener('input', () => {
    const q = sinTilde(buscar.value.trim()).replace(/[^a-z0-9ñ]+/g, ' ').trim();
    let total = 0;
    secs.forEach(d => {
      let n = 0;
      // coincide si alguna palabra empieza con lo escrito (nombre, fórmula o uso cotidiano)
      d.querySelectorAll('.bib-it').forEach(b => { const ok = !q || b.dataset.q.includes(' ' + q); b.hidden = !ok; if (ok) n++; });
      d.hidden = !!q && !n; d.open = !!q && n > 0; total += n;
    });
    vacio.hidden = !q || total > 0;
  });
  cont.append(buscar, ...secs, vacio);
  return cont;
}

export function controlesVista(app, mundo, opt = {}) {
  const rep = segmentado([['kit', 'Esferas y varillas'], ['compacto', 'Compacto'], ['varillas', 'Varillas'], ['lewis', 'Lewis 3D']], mundo.rep, (v) => { mundo.setRep(v); app.extra.rep = v; }, 'rep');
  const t = (k, txt, tit) => interruptor(txt, mundo.ver[k], (v) => mundo.setVer(k, v), tit);
  const lista = [
    t('simbolos', 'Símbolos', 'Muestra el símbolo químico sobre cada átomo'),
    t('nombres', 'Nombres de moléculas', 'Muestra el nombre y la fórmula de cada molécula'),
    t('electrones', 'Electrones de valencia', 'Pares libres (azul oscuro) y electrones sin compartir (amarillo)'),
    t('polaridad', 'Polaridad (δ+ y δ−)', 'Cargas parciales y flecha del dipolo'),
    t('rotulos', 'Tipo de cada enlace', 'Escribe junto a cada enlace si es covalente (polar o apolar) o iónico'),
    t('fuerza', 'Fuerza de atracción', 'Muestra la nube de electrones que mantiene unidos a los átomos'),
  ];
  if (opt.auto !== false) lista.push(t('auto', 'Ordenar geometría', 'Los átomos se reacomodan solos según la repulsión de los pares de electrones'));
  return seccion('Representación', rep, h('div', { class: 'interrs' }, ...lista));
}

// Parte de la pantalla que no tapan los paneles ni las barras, en coordenadas de la cámara (de -1 a 1)
export function zonaLibre(app) {
  const L = app.renderer.domElement.getBoundingClientRect();
  let x0 = L.left, x1 = L.right, y0 = L.top, y1 = L.bottom;
  const caja = (el) => { if (!el || el.hidden || el.offsetParent === null) return null; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r : null; };
  const izq = caja(document.getElementById('panel'));
  if (izq && izq.right < L.left + L.width * 0.6) x0 = Math.max(x0, izq.right);
  for (const el of [document.getElementById('ficha'), ...document.querySelectorAll('.panel-der:not(.plegado)')]) {
    const r = caja(el); if (r && r.left > L.left + L.width * 0.4) x1 = Math.min(x1, r.left);
  }
  const arriba = caja(document.getElementById('vistaCtl'));
  if (arriba) y0 = Math.max(y0, arriba.bottom);
  for (const el of app.centro.querySelectorAll('[data-reserva]')) { const r = caja(el); if (r) y0 = Math.max(y0, r.bottom); }
  for (const el of [...app.barra.children, document.getElementById('hotbar')]) {
    const r = caja(el); if (r && r.top > L.top + L.height * 0.5) y1 = Math.min(y1, r.top);
  }
  if (x1 - x0 < L.width * 0.25) { x0 = L.left; x1 = L.right; } // pantalla muy angosta: mejor toda la vista que nada
  if (y1 - y0 < L.height * 0.25) { y0 = L.top; y1 = L.bottom; }
  const nx = (x) => ((x - L.left) / L.width) * 2 - 1, ny = (y) => 1 - ((y - L.top) / L.height) * 2;
  const m = 0.04; // un poco de aire junto a los bordes
  return { x0: nx(x0) + m, x1: nx(x1) - m, y0: ny(y1) + m, y1: ny(y0) - m };
}

// ¿Se ve completa en la zona libre una esfera de radio r con centro en p?
export function cabeEnVista(app, p, r = 0, zona = zonaLibre(app)) {
  const cam = app.camera, v = p.clone().project(cam);
  if (v.z > 1) return false;
  const ry = r / (cam.position.distanceTo(p) * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2)), rx = ry / cam.aspect;
  return v.x - rx >= zona.x0 && v.x + rx <= zona.x1 && v.y - ry >= zona.y0 && v.y + ry <= zona.y1;
}

// Mueve la cámara (sin girarla) para que la esfera de radio r en p quede centrada y completa en la zona libre
export function verEnZona(app, p, r) {
  const cam = app.camera, z = zonaLibre(app), tg = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
  const medioAlto = (z.y1 - z.y0) / 2, medioAncho = (z.x1 - z.x0) / 2;
  const actual = cam.position.distanceTo(app.controls.target);
  const dist = Math.min(100, Math.max(actual, r / (tg * Math.min(medioAlto, medioAncho * cam.aspect) * 0.92)));
  const der = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), arr = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  const alto = dist * tg, ancho = alto * cam.aspect;
  const destino = p.clone().addScaledVector(der, -((z.x0 + z.x1) / 2) * ancho).addScaledVector(arr, -((z.y0 + z.y1) / 2) * alto);
  app.irA(destino, dist);
}

// Punto libre cerca del centro de la parte visible (la que no tapan los paneles). rVer = radio de lo que se agrega:
// se busca un lugar donde se vea completo.
export function lugarLibre(app, mundo, radio = 1.5, rVer = 0) {
  const t = app.controls.target.clone();
  const cam = app.camera;
  const der = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  const arr = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  const zona = zonaLibre(app);
  const alto = cam.position.distanceTo(t) * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2), ancho = alto * cam.aspect;
  const centro = t.clone().addScaledVector(der, ((zona.x0 + zona.x1) / 2) * ancho).addScaledVector(arr, ((zona.y0 + zona.y1) / 2) * alto);
  let cerca = null;
  for (let k = 0; k < 400; k++) {
    const d = 1.6 * Math.sqrt(k), a = k * 2.39996;
    const p = centro.clone().addScaledVector(der, d * Math.cos(a)).addScaledVector(arr, d * Math.sin(a) * 0.7);
    if (!mundo.atomos.every(x => x.p.distanceTo(p) > radio + 1.4)) continue;
    // que se vea completo: no detrás de un panel o de una barra, ni fuera de la pantalla
    if (cabeEnVista(app, p, rVer, zona)) return p;
    // si no cabe en la vista de ahora, el lugar libre más cercano al centro (y la cámara se aleja para mostrarlo:
    // ver mostrarAgregados)
    if (!cerca) cerca = p;
  }
  return cerca || centro.add(new THREE.Vector3(Math.random() * 6 - 3, Math.random() * 4 - 2, 0));
}

// Después de agregar átomos (desde el índice i0): si no se ven completos, la cámara se aleja lo justo y los centra
export function mostrarAgregados(app, mundo, i0) {
  const nuevos = mundo.atomos.slice(i0);
  if (!nuevos.length) return;
  const c = nuevos.reduce((s, a) => s.add(a.p), new THREE.Vector3()).multiplyScalar(1 / nuevos.length);
  let r = 0;
  for (const a of nuevos) r = Math.max(r, a.p.distanceTo(c) + mundo.radio(a));
  if (!cabeEnVista(app, c, r)) verEnZona(app, c, r);
}

export function completarH(mundo, comp) {
  let n = 0;
  for (const a of [...comp.atomos]) {
    if (a.s === 'H' || esMetal(a.s)) continue;
    let guard = 0;
    while (mundo.electrones(a).libres > 0 && guard++ < 6) {
      const dir = mundo.dirLibre(a, new THREE.Vector3(0, 1, 0));
      const hh = mundo.agregarAtomo('H', a.p.clone().addScaledVector(dir, 1.05));
      mundo.crearEnlace(a, hh, 1, 'cov');
      a.dom = null;
      n++;
    }
  }
  mundo.sucio = true;
  if (comp.atomos[0]) mundo._despertar(comp.atomos[0]);
  return n;
}

// Agrega un elemento: si hay un átomo seleccionado con electrones libres, lo une a él
export function agregarElemento(app, mundo, s, alSel) {
  const sel = mundo.sel;
  if (sel && mundo.atomos.includes(sel) && mundo.electrones(sel).libres < 1) {
    aviso(`El ${EL[sel.s].n.toLowerCase()} seleccionado ya no tiene electrones libres: el nuevo átomo queda suelto.`, 'info', 3200);
  }
  if (sel && mundo.atomos.includes(sel)) {
    const r = mundo.puedeEnlazar(sel, { s, enl: [], qx: 0 });
    const sinLibres = mundo.electrones(sel).libres < 1;
    if (!sinLibres && r.ok !== false) {
      mundo.guardar();
      const nuevo = mundo.agregarAtomo(s, sel.p.clone().add(new THREE.Vector3(1.4, 0, 0)));
      const res = mundo.enlazar(sel, nuevo, { guardar: false });
      if (res.ok) { aviso(res.msg, 'ok'); alSel && alSel(sel); return nuevo; }
      mundo.quitarAtomo(nuevo);
      mundo.historial.pop();
    }
  }
  mundo.guardar();
  const i0 = mundo.atomos.length;
  const a = mundo.agregarAtomo(s, lugarLibre(app, mundo, 1.5, 0.7));
  mostrarAgregados(app, mundo, i0);
  mundo.seleccionar(a);
  alSel && alSel(a);
  return a;
}

export function agregarMoleculaEnVista(app, mundo, clave, alSel) {
  mundo.guardar();
  const m = MOL[clave];
  let r = 0;
  m.at.forEach(([, x, y, z]) => { r = Math.max(r, Math.hypot(x, y, z)); });
  const i0 = mundo.atomos.length;
  const p = lugarLibre(app, mundo, r + 0.6, r + 0.7);
  const A = mundo.agregarMolecula(clave, p);
  // si con el acercamiento de ahora no cabe en la parte visible (una molécula grande, como la glucosa), la cámara
  // se aleja lo justo y la deja centrada, nunca detrás del panel
  mostrarAgregados(app, mundo, i0);
  mundo.seleccionar(A[0]);
  alSel && alSel(A[0]);
  return A;
}

export function accionesMundo(app, mundo, alSel) {
  return seccion('Acciones', h('div', { class: 'acciones' },
    boton(`Deshacer<kbd class="tecla-esq">${rotulo('deshacer')}</kbd>`, () => { if (mundo.deshacer()) { aviso('Se deshizo el último cambio.', 'info', 1800); app.ficha.ocultar(); } else aviso('No hay cambios para deshacer.', 'info', 1800); }, '', rotulo('deshacer')),
    boton(`Rehacer<kbd class="tecla-esq">${rotulo('rehacer')}</kbd>`, () => { if (mundo.rehacer()) { aviso('Se rehizo el cambio.', 'info', 1800); app.ficha.ocultar(); } else aviso('No hay cambios para rehacer.', 'info', 1800); }, '', `${rotulo('rehacer')}${rotulo('rehacer') === 'Ctrl+Mayús+Z' ? ' o Ctrl+Y' : ''}`),
    boton('Completar con H', () => {
      const a = mundo.sel;
      if (!a) { aviso('Primero toque un átomo de la molécula que quiere completar.', 'alerta'); return; }
      mundo.guardar();
      const n = completarH(mundo, mundo.compDe(a));
      aviso(n ? `Se agregaron ${n} hidrógeno${n > 1 ? 's' : ''}.` : 'Esta molécula no tiene electrones libres para unir hidrógenos.', n ? 'ok' : 'info');
      alSel && alSel(a);
    }, '', 'Une hidrógenos a todos los electrones libres de la molécula seleccionada'),
    boton('Duplicar', () => {
      const a = mundo.sel; if (!a) { aviso('Toque una molécula para duplicarla.', 'alerta'); return; }
      mundo.guardar();
      const c = mundo.compDe(a);
      const d = mundo.serializar();
      const idx = c.atomos.map(x => mundo.atomos.indexOf(x));
      const desp = new THREE.Vector3(1, 0, 0).applyQuaternion(app.camera.quaternion).multiplyScalar(3.2);
      const nuevos = idx.map(i => mundo.agregarAtomo(d.atomos[i].s, new THREE.Vector3(...d.atomos[i].p).add(desp), { qx: d.atomos[i].qx }));
      d.enlaces.forEach(([i, j, o, t, r]) => { const a1 = idx.indexOf(i), b1 = idx.indexOf(j); if (a1 >= 0 && b1 >= 0) mundo.crearEnlace(nuevos[a1], nuevos[b1], o, t, { red: !!r }); });
      mundo.seleccionar(nuevos[0]); alSel && alSel(nuevos[0]);
    }),
    boton('Quitar molécula', () => {
      const a = mundo.sel; if (!a) { aviso('Toque una molécula para quitarla.', 'alerta'); return; }
      mundo.guardar();
      [...mundo.compDe(a).atomos].forEach(x => mundo.quitarAtomo(x));
      app.ficha.ocultar();
    }),
    boton('Limpiar todo', () => { if (!mundo.atomos.length) return; mundo.guardar(); mundo.limpiar(); app.ficha.ocultar(); aviso(`Espacio vacío. Puede deshacer con ${rotulo('deshacer')}.`, 'info'); }, 'peligro'),
  ));
}

export function fichaSel(app, mundo) {
  return (a) => mostrarFichaMundo(app, mundo, a);
}
