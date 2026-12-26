// OA 19 · Estados de oxidación: la escalera del cloro (de −1 a +7) y la deducción de un estado con una balanza de
// cargas (la suma de todos da 0 en un compuesto y la carga en un ion). Las reglas están en nomenclatura_calc.js.
import * as THREE from 'three';
import { h, seccion, boton, segmentado, panelALaVista, aviso as avisoApp } from '../../ui.js';
import { crearClickeables, texto } from '../comun.js';
import { cierre, conPartes, cajaDe, v3 } from './taller.js';
import { montar, atomo } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { txFormula, leerFormula } from './estequio_calc.js';
import { oxosal, oxoacido, hidracido, binaria, deducirEO } from './nomenclatura_calc.js';
import { anionOxo, molecula as geoDe } from './nom_geometria.js';
import { dibujarMolecula, tablonNombres, lineaMeta } from './nom_comun.js';
import { sonido } from '../../sonido.js';

const eoTx = (v) => (v > 0 ? `+${Number.isInteger(v) ? v : String(Math.round(v * 100) / 100).replace('.', ',')}` : v < 0 ? `−${Math.abs(Number.isInteger(v) ? v : Math.round(v * 100) / 100)}` : '0');

/* ---------- la escalera del cloro ---------- */
const PELDANOS = [
  { eo: -1, sal: () => binaria('Na', 1, 'Cl'), acido: () => hidracido('Cl', 'ac'), geo: () => ({ at: [['Cl', 0, 0, 0]], b: [] }), tx: 'Cl⁻', cuenta: 'El ion cloruro: un Cl solo con carga −1.' },
  { eo: 0, sal: null, acido: null, geo: () => geoDe('Cl2'), tx: 'Cl₂', cuenta: 'Elemento libre: dos átomos iguales comparten por partes iguales, así que el estado es 0.' },
  { eo: 1, sal: () => oxosal('Na', 1, 'Cl', 1), acido: () => oxoacido('Cl', 1), geo: () => anionOxo('Cl', 1, 1), tx: 'ClO⁻', cuenta: 'En ClO⁻: Cl (+1) + O (−2) = −1.' },
  { eo: 3, sal: () => oxosal('Na', 1, 'Cl', 3), acido: () => oxoacido('Cl', 3), geo: () => anionOxo('Cl', 2, 1), tx: 'ClO₂⁻', cuenta: 'En ClO₂⁻: Cl (+3) + 2 O (−4) = −1.' },
  { eo: 5, sal: () => oxosal('Na', 1, 'Cl', 5), acido: () => oxoacido('Cl', 5), geo: () => anionOxo('Cl', 3, 1), tx: 'ClO₃⁻', cuenta: 'En ClO₃⁻: Cl (+5) + 3 O (−6) = −1.' },
  { eo: 7, sal: () => oxosal('Na', 1, 'Cl', 7), acido: () => oxoacido('Cl', 7), geo: () => anionOxo('Cl', 4, 1), tx: 'ClO₄⁻', cuenta: 'En ClO₄⁻: Cl (+7) + 4 O (−8) = −1.' },
];

function escalera(app, tl, zona, fin) {
  let i = 2, forma = 'sal';
  const tablon = tablonNombres(app);
  const clic = crearClickeables(app);
  const caja = cajaDe(-7.2, -3.35, 7.2, 3.5);
  const gris = tl.mat({ color: '#C6CFDB', roughness: 0.85 }), activo = tl.mat({ color: '#1E6BFF', roughness: 0.6 });
  const PASO = 2.32, x = (k) => (k - 2.5) * PASO, alto = (k) => 0.35 + 0.5 * k, BASE = -3.1;
  const peldanos = PELDANOS.map((p, k) => {
    const escalon = tl.caja(PASO - 0.1, alto(k), 1.2, gris, x(k), BASE + alto(k) / 2, -0.2);
    const especie = dibujarMolecula(p.geo(), { escala: 0.55, radio: (s) => (s === 'O' ? 0.44 : 0.6) });
    especie.position.set(x(k), BASE + alto(k) + 1.18, 0.3); tl.raiz.add(especie);
    const num = rotulo(tl, eoTx(p.eo), x(k), BASE + alto(k) / 2, { z: 0.6, alto: 0.46, prio: 1 });
    rotulo(tl, p.tx, x(k), BASE + alto(k) + 0.25, { z: 0.9, alto: 0.44 });
    clic.agregar(especie, { nombre: `Cloro con estado ${eoTx(p.eo)}`, alClic: () => elegir(k), punto: null });
    clic.agregar(escalon, { nombre: `Cloro con estado ${eoTx(p.eo)}`, alClic: () => elegir(k), punto: null });
    return { escalon, especie, num };
  });
  rotulo(tl, 'Estado de oxidación del cloro', -3.6, 2.9, { prio: 3 });
  const cuenta = rotulo(tl, ' ', 0, 2.2, { prio: 2 });
  const seg = segmentado(PELDANOS.map((p, k) => [String(k), eoTx(p.eo)]), String(i), (v) => elegir(+v));
  const segForma = segmentado([['sal', 'Sal de sodio'], ['acido', 'Ácido']], forma, (v) => { forma = v; pintar(); });
  zona.append(
    texto('El mismo elemento puede quedar con <b>distintos estados de oxidación</b>. Toque un peldaño.'),
    h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Cl'), seg),
    h('div', { 'data-dock': '' }, segForma));

  function elegir(k) { i = k; seg.poner(String(k)); pintar(); fin.preguntar('cloro'); }
  function pintar() {
    const p = PELDANOS[i];
    peldanos.forEach((q, k) => { q.escalon.material = k === i ? activo : gris; });
    escribir(tl, cuenta, p.cuenta);
    const c = p.sal ? (forma === 'sal' ? p.sal() : p.acido()) : null;
    if (c) tablon.poner({ titulo: `<b>${txFormula(c.formula)}</b>${c.estado === 'ac' ? ' (ac)' : ''}`, nombres: c.nombres, meta: lineaMeta(c, null, `Cl con estado <b>${eoTx(p.eo)}</b>`) });
    else tablon.poner({ titulo: '<b>Cl₂</b>', nombres: null, meta: 'Cloro libre (gas): su estado de oxidación es 0 y se llama cloro (dicloro).' });
    app.despertar(400);
  }
  app.anuncio.guia('Suba por la escalera: cada peldaño tiene un <b>Cl</b> con otro estado.');
  pintar();
  app.extra.vida = { parte: () => 'escalera', paso: () => PELDANOS[i].eo, forma: () => forma };
  return {
    caja: () => caja, dir: v3(0, 0.12, 1),
    actualizar: (dt, t) => clic.actualizar(dt, t),
    alPasar: (ray) => clic.alPasar(ray), alTocar: (ray) => clic.alTocar(ray),
    salir() { clic.limpiar(); tablon.quitar(); app.anuncio.quitar(); },
  };
}

/* ---------- deducir un estado con la balanza de cargas ---------- */
const EJERCICIOS = [
  { f: 'H2SO4', X: 'S', regla: 'H +1 y O −2.' },
  { f: 'CaCO3', X: 'C', regla: 'Ca +2 y O −2.' },
  { f: 'KMnO4', X: 'Mn', regla: 'K +1 y O −2.' },
  { f: 'Fe2O3', X: 'Fe', regla: 'O −2.' },
  { f: 'NaClO3', X: 'Cl', regla: 'Na +1 y O −2.' },
  { f: 'HNO3', X: 'N', regla: 'H +1 y O −2.' },
  { f: 'H2O2', X: 'O', regla: 'H +1. Es un peróxido: aquí el O no queda con −2.' },
  { f: 'OF2', X: 'O', regla: 'F −1 siempre (es el más electronegativo).' },
  { f: 'NaH', X: 'H', regla: 'Na +1. Es un hidruro: aquí el H no queda con +1.' },
  { f: 'K2Cr2O7', X: 'Cr', regla: 'K +1 y O −2.' },
  { f: 'Al2(SO4)3', X: 'S', regla: 'Al +3 y O −2. Hay 3 sulfatos: 3 S y 12 O.' },
  { f: 'NH4Cl', X: 'N', regla: 'H +1 y Cl −1.' },
  { f: 'Fe3O4', X: 'Fe', regla: 'O −2. Da un número con decimales: es una mezcla de FeO y Fe₂O₃.' },
];
export function leerEstado(t) {
  const s = String(t).trim().replace(/−/g, '-').replace(',', '.').replace(/\s+/g, '');
  const m = /^([+-]?)(\d+(?:\.\d+)?)(?:\/(\d+))?$/.exec(s) || /^(\d+(?:\.\d+)?)(?:\/(\d+))?([+-])$/.exec(s);
  if (!m) return null;
  if (/^[+-]?\d/.test(s) && !/[+-]$/.test(s)) return (m[1] === '-' ? -1 : 1) * (+m[2] / (+m[3] || 1));
  return (m[3] === '-' ? -1 : 1) * (+m[1] / (+m[2] || 1));
}

function deducir(app, tl, zona, fin) {
  let n = 0, resuelto = false, sumas = 0;
  const hechos = new Set();
  const caja = cajaDe(-7, -3.3, 7, 3.4);
  const mas = tl.mat({ color: '#D9363E', roughness: 0.5 }), menos = tl.mat({ color: '#2563EB', roughness: 0.5 });
  const duda = tl.mat({ color: '#F59E0B', roughness: 0.5 }), madera = tl.mat({ color: '#8A93A3', roughness: 0.7 });
  // la balanza: un pie, un brazo y dos platos (cargas positivas a la izquierda, negativas a la derecha)
  tl.caja(2.4, 0.22, 1, madera, 0, -2.95, 0);
  tl.caja(0.22, 1.9, 0.22, madera, 0, -1.95, 0);
  const brazo = new THREE.Group(); brazo.position.set(0, -1.0, 0); tl.raiz.add(brazo);
  tl.caja(9.6, 0.16, 0.3, madera, 0, 0, 0, brazo);
  const platos = [-4.4, 4.4].map((px) => { const g = new THREE.Group(); g.position.set(px, 0.16, 0); brazo.add(g); tl.caja(3.8, 0.14, 1.1, madera, 0, 0, 0, g); return g; });
  rotulo(tl, 'Cargas +', -4.4, -2.0, { alto: 0.5, extra: COLOR_ROJO });
  rotulo(tl, 'Cargas −', 4.4, -2.0, { alto: 0.5, extra: COLOR_FUERTE });
  const tituloF = rotulo(tl, ' ', 0, 2.9, { prio: 3, alto: 0.7 });
  const resumen = rotulo(tl, ' ', 0, 2.05, { prio: 2 });
  let fichas = new THREE.Group(); tl.raiz.add(fichas);
  let inclinacion = 0, meta = 0;

  const entrada = h('input', { type: 'text', class: 'nom-resp', inputmode: 'text', autocomplete: 'off', 'aria-label': 'Estado de oxidación', placeholder: '+6' });
  const comprobar = boton('Comprobar', () => revisar(), 'primario');
  const siguiente = boton('Otro ›', () => poner((n + 1) % EJERCICIOS.length));
  const rotuloE = h('span', { class: 'dk-t' });
  const aviso = h('p', { class: 'nota-estado', role: 'status' });
  entrada.addEventListener('keydown', (e) => { if (e.key === 'Enter') revisar(); e.stopPropagation(); });
  zona.append(
    texto('Primero se anotan los estados que se saben por regla; el que falta es el que <b>equilibra la balanza</b>.'),
    h('div', { 'data-dock': '', 'data-junto': '' }, rotuloE, entrada, comprobar, siguiente),
    aviso);

  const datos = () => {
    const e = EJERCICIOS[n], c = leerFormula(e.f), r = deducirEO(e.f);
    return { e, c, eo: r.eo, v: r.eo[e.X] };
  };
  // una ficha por átomo: de color según el signo, con su número; el que se busca, con “?”
  function dibujar(valor) {
    const { e, c, eo } = datos();
    tl.raiz.remove(fichas); fichas.traverse((o) => { if (o.isSprite) o.material.dispose(); }); fichas = new THREE.Group();
    brazo.add(fichas);
    const lados = [[], []];
    for (const [s, k] of Object.entries(c)) {
      const q = s === e.X ? valor ?? null : eo[s];
      const lado = s === e.X ? (datos().v >= 0 ? 0 : 1) : q >= 0 ? 0 : 1;
      for (let i = 0; i < k; i++) lados[lado].push({ s, q, buscado: s === e.X });
    }
    lados.forEach((l, lado) => {
      const porFila = 6, paso = 0.62;
      l.forEach((f, i) => {
        const fila = Math.floor(i / porFila), enFila = Math.min(porFila, l.length - fila * porFila);
        const px = (lado ? 4.4 : -4.4) + (i % porFila - (enFila - 1) / 2) * paso, py = 0.55 + fila * 0.62;
        const a = atomo(f.s, 0.29, true); a.position.set(px, py, 0.1); fichas.add(a);
        const aro = new THREE.Mesh(a.geometry, f.buscado ? duda : f.q >= 0 ? mas : menos);
        aro.position.set(px, py, -0.15); aro.scale.set(0.34, 0.34, 0.05); fichas.add(aro);
      });
    });
    return lados;
  }
  function textoLado(signo, valor) {
    const { e, c, eo } = datos();
    const partes = [];
    for (const [s, k] of Object.entries(c)) {
      const q = s === e.X ? valor : eo[s];
      const esDe = s === e.X ? (datos().v >= 0 ? 1 : -1) : q >= 0 ? 1 : -1;
      if (esDe !== signo) continue;
      partes.push(`${k} ${s} × (${s === e.X && valor == null ? '?' : eoTx(q)})`);
    }
    return partes.join(' + ') || '0';
  }
  function pintar(valor) {
    const { e, c, eo } = datos();
    dibujar(valor);
    escribir(tl, tituloF, `${txFormula(e.f)}: ¿estado de ${e.X}?`);
    escribir(tl, resumen, `${textoLado(1, valor)}   |   ${textoLado(-1, valor)}`);
    const total = valor == null ? null : Object.entries(c).reduce((t, [s, k]) => t + k * (s === e.X ? valor : eo[s]), 0);
    meta = total == null ? (datos().v >= 0 ? -0.09 : 0.09) : Math.max(-0.14, Math.min(0.14, -total * 0.025));
    rotuloE.textContent = `${e.X} =`;
    return total;
  }
  function poner(k) {
    n = k; resuelto = false; entrada.value = '';
    pintar(null);
    aviso.dataset.tipo = 'info';
    aviso.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">Reglas: ${EJERCICIOS[n].regla} En un compuesto neutro la suma es <b>0</b>.</span>`;
    app.despertar(900);
  }
  function revisar() {
    const v = leerEstado(entrada.value);
    const { e, v: bueno } = datos();
    const nota = (tipo, t) => { aviso.dataset.tipo = tipo; aviso.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${t}</span>`; if (!panelALaVista()) avisoApp(t, tipo); };
    if (v == null) return nota('alerta', 'Escriba un número con su signo: por ejemplo +6, −1 o 8/3.');
    const total = pintar(v);
    sonido.tocar('metal:suave'); // la balanza de cargas se mueve
    if (Math.abs(v - bueno) < 0.02) {
      resuelto = true; hechos.add(n); sumas++; sonido.tocar('acierto');
      nota('ok', `✓ La balanza queda pareja: ${e.X} tiene estado <b>${eoTx(bueno)}</b>${Number.isInteger(bueno) ? '' : ' (8/3: en el Fe₃O₄ hay un hierro +2 y dos +3; es un óxido mixto)'}.`);
      fin.preguntar('balanza');
    } else sonido.tocar('aviso'), nota('alerta', `Todavía no: la suma da ${eoTx(Math.round(total * 100) / 100)} y debe dar 0. ${total > 0 ? 'Sobra carga positiva.' : 'Sobra carga negativa.'}`);
    app.despertar(900);
  }
  app.anuncio.guia('Escriba el estado que falta y compruebe con la <b>balanza de cargas</b>.');
  poner(0);
  app.extra.vida = { parte: () => 'deducir', n: () => n, formula: () => EJERCICIOS[n].f, bueno: () => datos().v, resuelto: () => resuelto, hechos: () => hechos.size };
  return {
    caja: () => caja, dir: v3(0, 0.12, 1),
    actualizar(dt) { if (Math.abs(meta - inclinacion) > 1e-4) { inclinacion += (meta - inclinacion) * Math.min(1, dt * 6); brazo.rotation.z = inclinacion; platos.forEach((p) => { p.rotation.z = -inclinacion; }); app.despertar(100); } },
    salir() { app.anuncio.quitar(); },
  };
}

// tabla fija a la vista en el panel
const TABLA = [
  ['Grupo 1 · H', '+1 (H: −1 en hidruros)'], ['Grupo 2 · Zn', '+2'], ['Al', '+3'], ['Ag', '+1'], ['Fe · Co · Ni', '+2, +3'], ['Cu · Hg', '+1, +2'], ['Au', '+1, +3'],
  ['Sn · Pb', '+2, +4'], ['O', '−2 (peróxidos −1; en OF₂ +2)'], ['F', '−1 siempre'], ['Cl · Br · I', '−1, +1, +3, +5, +7'], ['S', '−2, +4, +6'], ['N', '−3, +1 a +5'], ['P', '−3, +3, +5'], ['C', '−4, +2, +4'],
];

export function escenaEstados(app, grupo) {
  const fin = cierre(app, 'nomenclatura/estados', [
    { id: 'cloro', q: 'En el NaClO₄, ¿qué estado de oxidación tiene el cloro?', op: ['+7', '+1', '−1'], ok: 0, si: 'Na (+1) + Cl (+7) + 4 O (−8) = 0.', no: 'Sume: el Na aporta +1 y los cuatro O aportan −8.' },
    { id: 'balanza', q: 'En un compuesto neutro, ¿cuánto suman todos los estados de oxidación?', op: ['0', 'La cantidad de átomos', 'Siempre +1'], ok: 0, si: 'Lo positivo y lo negativo se compensan. En un ion, la suma es su carga.', no: 'Piense en la balanza: un compuesto neutro no tiene carga neta.' },
  ], { unaVez: true });
  montar(app, grupo, cajaDe(-7, -3.3, 7, 3.4), [0, 0.12, 1], 40);
  const tabla = h('div', { 'data-quedar': '' }, h('table', { class: 'tablita compacta' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Elemento'), h('th', {}, 'Estados comunes'))),
    h('tbody', {}, ...TABLA.map(([a, b]) => h('tr', {}, h('td', {}, a), h('td', {}, b))))));
  const partes = conPartes(app, grupo, [
    ['escalera', 'Escalera del cloro', (tl, zona) => escalera(app, tl, zona, fin)],
    ['deducir', 'Deducir', (tl, zona) => deducir(app, tl, zona, fin)],
  ], {
    titulo: 'Actividad',
    despues: [seccion('Estados de oxidación', tabla), texto('El estado de oxidación es una forma de repartir electrones para llevar la cuenta: solo en los iones es una carga real.', 'suave')],
  });
  return { ...partes, salir() { partes.salir(); fin.quitar(); } };
}
