// Desafíos para practicar con el simulador
import * as THREE from 'three';
import { h, aviso, seccion, boton } from '../ui.js';
import { EL, tipoEnlace } from '../quimica.js';
import { Mundo } from '../mundo.js';
import { atomo } from './atomo.js';
import { tabla } from './tabla.js';
import { reacciones } from './reacciones.js';
import { texto, vista } from './comun.js';

const CLAVE = 'em3d-desafios';
function leer() { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch (_) { return {}; } }
function marcar(id) { try { const d = leer(); d[id] = 1; localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (_) {} }

function compsLab(app) {
  const m = app.extra.mundoLab;
  if (!m || app.modoId !== 'libre') return null;
  if (m.sucio) m._recomponer();
  // solo cuentan las moléculas armadas después de empezar el desafío
  const base = activo && activo.base;
  return m.comps.filter(c => !base || c.atomos.some(a => !base.has(a))).map(c => ({ c, info: m.infoComp(c), m }));
}
function buscarFormula(app, f, extra) {
  const L = compsLab(app);
  if (!L) return { ok: false, msg: 'Este desafío se resuelve en el Laboratorio libre.' };
  const x = L.length && L.find(({ c, info }) => c.formula === f && !info.incompleta && (!extra || extra(c, info, L[0].m)));
  if (x) return { ok: true };
  const casi = L.find(({ c }) => c.formula === f);
  if (casi) return { ok: false, msg: 'Tiene los átomos correctos, pero revise los enlaces: aún quedan electrones sin compartir o falta un enlace múltiple.' };
  return { ok: false, msg: 'Todavía no encuentro esa molécula en el espacio. Use la pestaña Elementos para armarla.' };
}

export const DESAFIOS = [
  { id: 'agua', t: 'Construye una molécula de agua', d: 'Une dos hidrógenos a un oxígeno. Observe la forma que toma.', modo: 'libre', check: (app) => buscarFormula(app, 'H2O') },
  { id: 'metano', t: 'Construye metano (CH₄)', d: 'Un carbono con cuatro hidrógenos. ¿Qué forma tiene?', modo: 'libre', check: (app) => buscarFormula(app, 'CH4') },
  { id: 'co2', t: 'Dióxido de carbono con dobles enlaces', d: 'El carbono debe formar un enlace doble con cada oxígeno (use Enlazar sobre un enlace para hacerlo doble).', modo: 'libre', check: (app) => buscarFormula(app, 'CO2', (c) => c.enlaces.filter(e => e.o === 2).length === 2) },
  { id: 'amoniaco', t: 'Construye amoníaco (NH₃)', d: 'Un nitrógeno con tres hidrógenos. Active Electrones de valencia para ver su par libre.', modo: 'libre', check: (app) => buscarFormula(app, 'NH3') },
  { id: 'triple', t: 'Un enlace triple', d: 'Construya cualquier molécula que tenga un enlace triple (por ejemplo, N₂ o HCN).', modo: 'libre', check: (app) => { const L = compsLab(app); if (!L) return { ok: false, msg: 'Este desafío se resuelve en el Laboratorio libre.' }; return L.some(({ c }) => c.enlaces.some(e => e.o === 3)) ? { ok: true } : { ok: false, msg: 'Aún no hay ningún enlace triple. Toque dos veces un enlace con la herramienta Enlazar.' }; } },
  { id: 'sal', t: 'Une sodio y cloro', d: 'Acerque un átomo de sodio a uno de cloro y observe qué pasa con sus tamaños y cargas.', modo: 'libre', check: (app) => buscarFormula(app, 'NaCl', (c) => c.ionica) },
  { id: 'etanol', t: 'Construye etanol (C₂H₆O)', d: 'El alcohol tiene dos carbonos y un grupo –OH. Puede usar el botón “Completar con H”.', modo: 'libre', check: (app) => buscarFormula(app, 'C2H6O', (c) => c.atomos.some(a => a.s === 'O' && a.enl.some(e => (e.a === a ? e.b : e.a).s === 'H'))) },
  { id: 'apolar', t: 'Molécula apolar con enlaces polares', d: 'Construya una molécula cuyos enlaces sean polares, pero que en total sea apolar por su simetría.', modo: 'libre', check: (app) => {
    const L = compsLab(app); if (!L) return { ok: false, msg: 'Este desafío se resuelve en el Laboratorio libre.' };
    const x = L.find(({ c, info, m }) => !info.incompleta && !c.ionica && c.atomos.length > 2 && c.enlaces.some(e => tipoEnlace(e.a.s, e.b.s).tipo === 'polar') && m.dipolo(c).length() < 0.12);
    return x ? { ok: true } : { ok: false, msg: 'Pista: el CO₂ y el CCl₄ cumplen la condición. Espere a que la geometría se acomode.' };
  } },
  { id: 'c12', t: 'Arma un átomo de carbono-12', d: 'Carbono neutro con 6 protones, 6 neutrones y 6 electrones.', modo: 'atomo', check: () => { const s = atomo.estado(); return s && s.p === 6 && s.n === 6 && s.e === 6 ? { ok: true } : { ok: false, msg: 'Revise los contadores: deben quedar 6, 6 y 6.' }; } },
  { id: 'nacat', t: 'Arma el ion sodio (Na⁺)', d: 'Un sodio que perdió un electrón. ¿Cuántos protones y electrones tiene?', modo: 'atomo', check: () => { const s = atomo.estado(); return s && s.p === 11 && s.e === 10 ? { ok: true } : { ok: false, msg: 'El sodio tiene 11 protones. Para ser Na⁺ debe tener un electrón menos.' }; } },
  { id: 'cloanion', t: 'Arma el ion cloruro (Cl⁻)', d: 'Un cloro que ganó un electrón y completó su octeto.', modo: 'atomo', check: () => { const s = atomo.estado(); return s && s.p === 17 && s.e === 18 ? { ok: true } : { ok: false, msg: 'El cloro tiene 17 protones; el ion cloruro tiene un electrón más.' }; } },
  { id: 'metanoeq', t: 'Balancea la combustión del metano', d: 'CH₄ + O₂ → CO₂ + H₂O. Ajuste los coeficientes: si quedan balanceados, la reacción ocurre sola.', modo: 'reacciones', prep: (app) => reacciones.elegirPorId(app, 'metano'), check: () => { const s = reacciones.estado(); return s && s.reac.id === 'metano' && s.hecho ? { ok: true } : { ok: false, msg: 'Balancee la ecuación de la combustión del metano: cuando esté balanceada, la reacción ocurre sola.' }; } },
  { id: 'nh3eq', t: 'Balancea la síntesis del amoníaco', d: 'N₂ + H₂ → NH₃. ¿Cuántas moléculas de hidrógeno se necesitan?', modo: 'reacciones', prep: (app) => reacciones.elegirPorId(app, 'amoniaco'), check: () => { const s = reacciones.estado(); return s && s.reac.id === 'amoniaco' && s.hecho ? { ok: true } : { ok: false, msg: 'Balancee la síntesis del amoníaco: cuando esté balanceada, la reacción ocurre sola.' }; } },
  { id: 'fotosint', t: 'Balancea la fotosíntesis', d: 'CO₂ + H₂O → C₆H₁₂O₆ + O₂. Es la más difícil: empiece por el carbono.', modo: 'reacciones', prep: (app) => reacciones.elegirPorId(app, 'fotosintesis'), check: () => { const s = reacciones.estado(); return s && s.reac.id === 'fotosintesis' && s.hecho ? { ok: true } : { ok: false, msg: 'Pista: la glucosa tiene 6 carbonos, así que se necesitan 6 CO₂.' }; } },
  { id: 'en', t: 'El más electronegativo', d: 'En la tabla, use el relieve de electronegatividad y toque el elemento más electronegativo.', modo: 'tabla', check: () => { const e = tabla.seleccionado(); return e && e.s === 'F' ? { ok: true } : { ok: false, msg: 'Busque la casilla más alta con el relieve de electronegatividad (arriba a la derecha, sin contar gases nobles).' }; } },
  { id: 'grande', t: 'El átomo más grande del período 3', d: 'Active “Mostrar átomos a escala” y toque el átomo más grande de la tercera fila.', modo: 'tabla', check: () => { const e = tabla.seleccionado(); return e && e.s === 'Na' ? { ok: true } : { ok: false, msg: 'En un período el radio disminuye de izquierda a derecha.' }; } },
];

let activo = null;
const banner = () => document.getElementById('desafio');
const GRUPOS_DES = [['libre', 'Construir moléculas'], ['atomo', 'Átomos e iones'], ['reacciones', 'Ecuaciones'], ['tabla', 'Tabla periódica']];

// Lista de desafíos arriba a la derecha: para pasar al siguiente sin volver al menú Desafíos
let lista = null;
function cerrarLista() { if (lista) lista.hidden = true; }
function mostrarLista(app, actual) {
  if (!lista) {
    lista = h('aside', { id: 'desLista', 'aria-label': 'Desafíos disponibles', hidden: true });
    (app.raiz || document.getElementById('app')).append(lista);
  }
  const hechos = leer();
  const n = DESAFIOS.filter(d => hechos[d.id]).length;
  // se sugiere el primer desafío pendiente que viene después del actual
  const i0 = Math.max(0, DESAFIOS.indexOf(actual));
  const sig = [...DESAFIOS.slice(i0 + 1), ...DESAFIOS.slice(0, i0)].find(d => !hechos[d.id]);
  lista.innerHTML = '';
  const cuerpo = h('div', { class: 'dl-cuerpo' });
  GRUPOS_DES.forEach(([m, t]) => {
    cuerpo.append(h('p', { class: 'dl-g' }, t));
    DESAFIOS.filter(d => d.modo === m).forEach(d => {
      const hecho = !!hechos[d.id];
      cuerpo.append(h('button', { class: 'dl-i' + (hecho ? ' hecho' : '') + (d === sig ? ' sig' : ''), 'aria-current': d === actual ? 'true' : 'false', title: d.d, onclick: () => { cerrarLista(); iniciarDesafio(app, d); } },
        h('span', { class: 'dl-m', 'aria-hidden': 'true' }, hecho ? '✓' : ''), h('span', { class: 'dl-n' }, d.t), d === sig ? h('small', {}, 'Siguiente') : null));
    });
  });
  lista.append(
    h('div', { class: 'dl-cab' },
      h('div', {}, h('b', {}, 'Desafíos'), h('small', {}, `${n} de ${DESAFIOS.length} logrados · toque uno para empezarlo`)),
      h('button', { class: 'vbtn', title: 'Cerrar la lista', 'aria-label': 'Cerrar la lista', onclick: cerrarLista, html: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>' })),
    cuerpo);
  lista.hidden = false;
  const f = document.getElementById('ficha'); if (f) f.hidden = true; // la ficha usa el mismo rincón
  const el = cuerpo.querySelector('.sig');
  if (el) cuerpo.scrollTop = Math.max(0, el.offsetTop - cuerpo.offsetTop - cuerpo.clientHeight / 2 + el.offsetHeight / 2);
}

export function iniciarDesafio(app, d) {
  activo = d;
  // los desafíos del laboratorio se hacen en un laboratorio limpio; lo construido antes no se pierde
  app.extra.labDesafio = d.modo === 'libre';
  if (d.modo === 'libre') app.extra.labDesafioNuevo = true;
  app.irModo(d.modo, d.sub);
  if (d.prep) setTimeout(() => d.prep(app), 60);
  d.base = null;
  const b = banner();
  const msg = h('p', { class: 'des-msg' });
  const decir = (t, tipo) => { msg.textContent = t; msg.dataset.tipo = tipo; msg.classList.remove('nueva'); void msg.offsetWidth; msg.classList.add('nueva'); };
  if (d.modo === 'libre' && app.extra.mundoLab) d.base = new Set(app.extra.mundoLab.atomos);
  b.innerHTML = '';
  b.classList.remove('logrado');
  cerrarLista();
  b.append(
    h('div', { class: 'des-t' }, h('small', {}, 'Desafío'), h('b', {}, d.t), h('span', {}, d.d), msg),
    h('div', { class: 'des-acc' },
      boton('Comprobar', () => {
        const r = d.check(app);
        if (r.ok) { marcar(d.id); decir('¡Logrado! Elija el siguiente en la lista de la derecha.', 'ok'); b.classList.add('logrado'); mostrarLista(app, d); }
        else decir(r.msg, 'alerta');
      }, 'primario'),
      boton('Otros desafíos', () => { if (lista && !lista.hidden) cerrarLista(); else mostrarLista(app, d); }, '', 'Mostrar u ocultar la lista de desafíos'),
      boton('Salir', () => {
        activo = null; b.hidden = true; cerrarLista();
        // al salir, el laboratorio vuelve a mostrar lo que tenía antes del desafío
        if (app.extra.labDesafio) { app.extra.labDesafio = false; if (app.modoId === 'libre') { app.irModo('libre'); aviso('Volvió lo que tenía construido en el laboratorio.', 'ok', 3500); } }
      }, '', 'Cerrar el desafío')),
  );
  if (d.base && d.base.size) decir('Arme una molécula nueva: las que ya estaban en el espacio no cuentan.', 'info');
  b.hidden = false;
}

let mundo = null;
export const desafios = {
  entrar(app) {
    mundo = new Mundo(app, { editable: false, ver: { simbolos: false, auto: false } });
    ['ch4', 'h2o', 'co2', 'nh3', 'o2'].forEach((k, i) => { const a = (i / 5) * Math.PI * 2; mundo.agregarMolecula(k, new THREE.Vector3(Math.cos(a) * 5, Math.sin(a) * 2.5, Math.sin(a) * 2)); });
    const hechos = leer();
    const n = DESAFIOS.filter(d => hechos[d.id]).length;
    const grupos = GRUPOS_DES;
    cerrarLista();
    app.panel.append(
      texto(`Elija un desafío. Se abrirá el modo correspondiente con el objetivo arriba de la pantalla. Cuando crea que lo logró, presione <b>Comprobar</b>.`),
      h('p', { class: 'progreso' }, h('b', {}, `${n} de ${DESAFIOS.length}`), ' desafíos logrados en este equipo'),
      ...grupos.map(([m, t]) => seccion(t, h('div', { class: 'listades' }, ...DESAFIOS.filter(d => d.modo === m).map(d => h('button', { class: 'des' + (hechos[d.id] ? ' hecho' : ''), onclick: () => iniciarDesafio(app, d) },
        h('b', {}, (hechos[d.id] ? '✓ ' : '') + d.t), h('span', {}, d.d)))))),
      h('div', { class: 'acciones' }, boton('Borrar mi progreso', () => { try { localStorage.removeItem(CLAVE); } catch (_) {} app.irModo('desafios'); aviso('Progreso borrado.', 'info'); })),
    );
    vista(app, new THREE.Vector3(0, 0, 0), 18);
  },
  salir() { if (mundo) { mundo.destruir(); mundo = null; } },
  actualizar(app, dt) { if (mundo) { mundo.grupo.rotation.y += dt * 0.15; mundo.actualizar(dt); } },
  caja() { return mundo ? mundo.caja() : null; },
};
