// OA 19 · Practicar nombres: rondas de 10, en 3 niveles y en los dos sentidos (de la fórmula al nombre y del nombre
// a la fórmula). El diagnóstico de cada respuesta lo da revisarNombre().
import * as THREE from 'three';
import { h, boton, segmentado, panelALaVista, aviso as avisoApp } from '../../ui.js';
import { definirHitos, hito } from '../../progreso.js';
import { texto, liberarGrupo } from '../comun.js';
import { taller, cajaDe } from './taller.js';
import { montar } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE } from './estequio_comun.js';
import { txFormula, leerFormula } from './estequio_calc.js';
import { combinarIones, revisarNombre, paresDe } from './nomenclatura_calc.js';
import { modelo } from './nom_geometria.js';
import { dibujarModelo, tablonNombres, lineaMeta, nombreElemento, SISTEMAS } from './nom_comun.js';
import { sonido } from '../../sonido.js';

// cada ejercicio es una pareja catión + anión: la fórmula y los nombres salen del motor
export const NIVELES = [
  { t: '1 · Un estado', pares: ['Na1 O', 'K1 O', 'Mg2 O', 'Ca2 O', 'Al3 O', 'Zn2 O', 'Na1 Cl', 'K1 Br', 'Ca2 Cl', 'Al3 Cl', 'Ag1 Cl', 'Ba2 F', 'Mg2 Br', 'K1 S', 'Li1 N', 'Ag1 S', 'Na1 H', 'Ca2 H', 'Li1 H', 'Mg2 I'] },
  { t: '2 · Romanos', pares: ['Fe2 O', 'Fe3 O', 'Cu1 O', 'Cu2 O', 'Fe2 Cl', 'Fe3 Cl', 'Cu1 Cl', 'Pb4 O', 'Sn2 Cl', 'Sn4 Cl', 'Au3 O', 'Ni2 S', 'Co2 Cl', 'Hg2 O', 'S4 O', 'S6 O', 'C2 O', 'C4 O', 'N5 O', 'P3 Cl'] },
  { t: '3 · Ternarios', pares: ['Na1 OH', 'Ca2 OH', 'Al3 OH', 'Fe3 OH', 'Cu2 OH', 'H1 SO4', 'H1 NO3', 'H1 CO3', 'H1 ClO', 'H1 PO4', 'Na1 NO3', 'Ca2 CO3', 'Na1 SO4', 'K1 MnO4', 'Al3 SO4', 'Fe3 NO3', 'Cu2 SO4', 'Na1 ClO', 'Ca2 PO4', 'K1 ClO3'] },
];
const NOMBRE_SIS = { tradicional: 'tradicional', stock: 'de Stock', sistematica: 'sistemático (IUPAC, con prefijos)' };
const ejercicio = (par) => { const [c, a] = par.split(' '); return combinarIones(c, a); };
function barajar(l) {
  const x = [...l];
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// el mensaje según lo que pasó con un nombre escrito
export function mensajeNombre(diag, r, sistema) {
  const el = r.cat.s === 'NH4' ? 'amonio' : nombreElemento(r.cat.s);
  return {
    otroSistema: `Ese nombre está bien, pero es de otro sistema. Aquí se pide el ${NOMBRE_SIS[sistema]}.`,
    faltaNumero: `Falta el número romano: el ${el} tiene más de un estado.`,
    numeroSobra: `El ${el} tiene un solo estado: su nombre no lleva número romano.`,
    numeroMal: 'Revise la carga: cuente cuántos aniones hay por cada catión.',
    otroCompuesto: `Ese es el nombre de otro compuesto. ¿Cuál es el estado del ${el} aquí?`,
    prefijoMal: 'Los prefijos deben contar los átomos: mono-, di-, tri-…',
    lejos: 'Todavía no. Mire la anatomía del nombre en la Fábrica.',
  }[diag];
}
export function revisarFormula(dada, formula) {
  let d;
  try { d = leerFormula(dada); } catch (e) { return { ok: false, t: /^[a-z]/.test(dada.trim()) ? 'Los símbolos parten con mayúscula: Na, Fe, Cl.' : e.message }; }
  const c = leerFormula(formula), a = Object.keys(c), b = Object.keys(d);
  if (a.length === b.length && a.every((s) => c[s] === d[s])) return { ok: true, t: '✓ Correcto.' };
  if (a.length !== b.length || a.some((s) => !d[s])) return { ok: false, t: 'Revise qué elementos lleva el compuesto.' };
  const k = d[a[0]] / c[a[0]];
  if (a.every((s) => d[s] === c[s] * k)) return { ok: false, t: 'Use la proporción más simple entre los átomos.' };
  return { ok: false, t: 'Los elementos están bien, pero no las cantidades: la carga neta debe ser 0.' };
}

export function escenaNombres(app, grupo) {
  const caja = cajaDe(-7, -3.35, 7, 3.4);
  const tl = montar(app, grupo, caja, [0, 0.1, 1], 35);
  definirHitos('nomenclatura/nombres', 3);
  const tablon = tablonNombres(app);
  // un preset de clase puede sumar un nivel con los compuestos que eligió el profesor (los que se arman con los iones de la Fábrica)
  const deClase = paresDe(app.presetContenido ? app.presetContenido('nomenclatura') : []);
  const niveles = deClase.length ? [...NIVELES, { t: '4 · De la clase', pares: deClase }] : NIVELES;
  let nivel = 0, sentido = 'nombre', ronda = [], i = 0, intentos = 0, resuelto = false, aciertos = 0, marcas = [], sis = 'stock', terminada = false;
  let sub = null, tls = null;

  const titulo = rotulo(tl, ' ', 0, 2.95, { prio: 3, alto: 0.55 });
  const puntos = Array.from({ length: 10 }, (_, k) => tl.bola(0.17, tl.mat({ color: '#C6CFDB' }), (k - 4.5) * 0.55, 2.25, 0));

  const entrada = h('input', { type: 'text', class: 'nom-resp largo', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Su respuesta' });
  const comprobar = boton('Comprobar', () => revisar(), 'primario');
  const ver = boton('Ver respuesta', () => mostrar());
  const sigue = boton('Siguiente ›', () => avanzar());
  const aviso = h('p', { class: 'nota-estado', role: 'status' });
  const segNivel = segmentado(niveles.map((n, k) => [String(k), n.t]), '0', (v) => { nivel = +v; empezar(); });
  const segSentido = segmentado([['nombre', 'Fórmula → nombre'], ['formula', 'Nombre → fórmula']], sentido, (v) => { sentido = v; empezar(); });
  entrada.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { if (resuelto) avanzar(); else revisar(); } });
  app.panel.append(
    h('div', { 'data-quedar': '' }, h('p', { class: 'nom-rot' }, 'Nivel'), segNivel, h('p', { class: 'nom-rot' }, 'Sentido'), segSentido),
    h('div', { 'data-dock': '' }, entrada, comprobar, ver, sigue),
    aviso,
    texto(`Nivel 1: metales de un solo estado. Nivel 2: con números romanos o prefijos. Nivel 3: hidróxidos, oxoácidos y sales.${deClase.length ? ' Nivel 4: los compuestos que eligió su profesor.' : ''}`, 'suave'),
    texto('En los compuestos iónicos se dibuja la proporción de iones; el sólido es una red.', 'suave'),
    texto('Los tildes y las mayúsculas de los nombres no cuentan; en las fórmulas, sí: <b>Co</b> no es <b>CO</b>.', 'suave'),
    h('div', { 'data-quedar': '' }, boton('Ver la anatomía en la Fábrica ›', () => app.irModo('nomenclatura', 'fabrica'))));

  // lo que contesta «Comprobar» debe verse también con el recuadro plegado u oculto
  const nota = (tipo, t, contesta = false) => { if (contesta && !panelALaVista()) avisoApp(t, tipo); aviso.dataset.tipo = tipo; aviso.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${t}</span>`; };
  const actual = () => ronda[i];
  // el sistema que se pide: se van turnando entre los que tienen nombre
  function sistemaPara(r, k) {
    const hay = SISTEMAS.map(([s]) => s).filter((s) => r.c.nombres[s]);
    return hay[(k + nivel) % hay.length];
  }
  function empezar() {
    const base = barajar(niveles[nivel].pares); // un nivel de la clase con menos de 10 compuestos repite algunos
    ronda = Array.from({ length: 10 }, (_, k) => base[k % base.length]).map(ejercicio);
    i = 0; aciertos = 0; marcas = []; terminada = false;
    poner();
  }
  function dibujar(verModelo) {
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    const r = actual(), c = r.c;
    const dado = sentido === 'nombre' ? txFormula(c.formula) : c.nombres[sis];
    rotulo(tls, dado, 0, 1.3, { prio: 3, alto: sentido === 'nombre' ? 1.1 : 0.75, extra: COLOR_FUERTE });
    if (verModelo) {
      const g = new THREE.Group(); g.position.set(0, -1.6, 0); sub.add(g);
      const m = modelo(r);
      const pts = m.tipo === 'molecula' ? m.at.map((a) => [a[1], a[2], 0.45]) : m.iones.flatMap((x) => [[x.x, x.y, x.geo.R]]);
      const lado = (k) => Math.max(...pts.map((p) => p[k] + p[2])) - Math.min(...pts.map((p) => p[k] - p[2]));
      dibujarModelo(tls, g, m, { escala: Math.min(0.9, 9 / lado(0), 2.9 / lado(1)) });
    } else rotulo(tls, '?', 0, -1.6, { alto: 1.6, prio: 1 });
  }
  function pintar() {
    escribir(tl, titulo, terminada ? `Ronda terminada: ${aciertos} de 10 a la primera` : `Nivel ${nivel + 1} · ejercicio ${i + 1} de 10`);
    puntos.forEach((p, k) => {
      p.material.color.set(marcas[k] === 'bien' ? '#16A34A' : marcas[k] === 'ayuda' ? '#F59E0B' : k === i && !terminada ? '#1E6BFF' : '#C6CFDB');
      p.scale.setScalar(k === i && !terminada ? 0.22 : 0.17);
    });
    comprobar.disabled = entrada.disabled = resuelto;
    ver.disabled = resuelto;
    sigue.disabled = !resuelto;
    sigue.textContent = terminada ? 'Otra ronda ›' : i === 9 ? 'Ver resultado ›' : 'Siguiente ›';
  }
  function poner() {
    intentos = 0; resuelto = false; entrada.value = '';
    const r = actual();
    sis = sistemaPara(r, i);
    dibujar(sentido === 'nombre');
    tablon.poner(null);
    tablon.el.hidden = true;
    entrada.placeholder = sentido === 'nombre' ? 'Escriba el nombre' : 'Escriba la fórmula';
    app.anuncio.guia(sentido === 'nombre' ? `Escriba el nombre <b>${NOMBRE_SIS[sis]}</b> de <b>${txFormula(r.c.formula)}</b>.` : `Escriba la fórmula de <b>${r.c.nombres[sis]}</b>.`);
    nota('info', sentido === 'nombre' ? `Se pide el nombre ${NOMBRE_SIS[sis]}.` : 'Escriba los números como cifras normales: Fe2O3, Ca(OH)2.');
    pintar();
    app.reencuadrar();
    app.despertar(600);
  }
  function solucion() {
    const r = actual();
    resuelto = true;
    dibujar(true);
    tablon.el.hidden = false;
    tablon.poner({ titulo: `<b>${txFormula(r.c.formula)}</b>`, nombres: r.c.nombres, meta: lineaMeta(r.c, r) });
    app.reencuadrar();
  }
  function revisar() {
    if (resuelto) return;
    if (!entrada.value.trim()) { nota('alerta', 'Escriba su respuesta antes de comprobar.', true); entrada.focus(); app.despertar(400); return; }
    const r = actual(), dado = entrada.value;
    let ok, t;
    if (sentido === 'nombre') {
      const diag = revisarNombre(dado, r.c, sis);
      ok = diag === 'bien'; t = ok ? '✓ Correcto.' : mensajeNombre(diag, r, sis);
    } else ({ ok, t } = revisarFormula(dado, r.c.formula));
    intentos++;
    if (ok) {
      if (intentos === 1) { aciertos++; marcas[i] = 'bien'; } else marcas[i] = 'ayuda';
      sonido.tocar('acierto'); nota('ok', t, true); solucion();
    } else { sonido.tocar('aviso'); nota('alerta', t, true); }
    pintar(); app.despertar(400);
  }
  function mostrar() {
    if (resuelto) return;
    const r = actual();
    marcas[i] = 'ayuda';
    nota('info', `Respuesta: <b>${sentido === 'nombre' ? r.c.nombres[sis] : txFormula(r.c.formula)}</b>.`, true);
    solucion(); pintar(); app.despertar(400);
  }
  function avanzar() {
    if (terminada) return empezar();
    if (!resuelto) return;
    if (i < 9) { i++; poner(); return; }
    terminada = true;
    if (aciertos >= 7) { sonido.tocar('acierto:logro'); hito('nomenclatura/nombres', `n${nivel + 1}`); }
    nota(aciertos >= 7 ? 'ok' : 'info', aciertos >= 7 ? `✓ ${aciertos} de 10 a la primera: nivel ${nivel + 1} logrado.` : `${aciertos} de 10 a la primera. Con 7 o más se logra el nivel.`);
    app.anuncio.guia(`${mayus(aciertos >= 7 ? 'muy bien' : 'buen intento')}: pulse <b>Otra ronda</b>${nivel < 2 && aciertos >= 7 ? ' o pase al nivel siguiente' : ''}.`);
    pintar(); app.despertar(400);
  }

  empezar();
  app.ganchos.verRespuesta = () => mostrar();
  app.extra.vida = {
    nivel: () => nivel, sentido: () => sentido, i: () => i, aciertos: () => aciertos, resuelto: () => resuelto, terminada: () => terminada, sistema: () => sis,
    respuesta: () => (sentido === 'nombre' ? actual().c.nombres[sis] : actual().c.formula),
  };
  return {
    caja: () => caja,
    actualizar() {},
    salir() { tablon.quitar(); app.anuncio.quitar(); if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); },
  };
}
