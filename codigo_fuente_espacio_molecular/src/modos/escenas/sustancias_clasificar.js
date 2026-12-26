// OA 13 · ¿Elemento, compuesto o mezcla? Diez muestras vistas por dentro. Primero se decide qué es y, si es una
// sustancia pura, de qué partículas está hecha (átomos sueltos, moléculas, red de átomos o red de iones).
import * as THREE from 'three';
import { h, boton, carrusel, seccion, ponerTexto } from '../../ui.js';
import { colorDe } from '../../quimica.js';
import { texto, liberarGrupo } from '../comun.js';
import { definirHitos, hito } from '../../progreso.js';
import { cierre, taller, cajaDe, v3 } from './taller.js';
import { montar, atomo, molecula, azar, radioDe } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { MUESTRAS, CLASES, PARTICULAS, diamante, elementosDe, esSimpleMolecular, ROTULO_SIMPLE } from './atomos_datos.js';
import { sonido } from '../../sonido.js';

const NOMBRE_EL = { He: 'helio', H: 'hidrógeno', O: 'oxígeno', C: 'carbono', Na: 'sodio', Cl: 'cloro', Cu: 'cobre', N: 'nitrógeno', Ar: 'argón' };
const CAJA_X = 3.6, CAJA_Y = 2.3;

// posiciones para n partículas sin que se pisen: casillas de una grilla, un poco desordenadas
function lugares(n, semilla) {
  const cols = Math.ceil(Math.sqrt(n * 1.7)), filas = Math.ceil(n / cols);
  const orden = Array.from({ length: cols * filas }, (_, i) => i).sort((a, b) => azar(a, semilla) - azar(b, semilla)).slice(0, n);
  return orden.map((c, i) => {
    const x = -CAJA_X + ((c % cols) + 0.5) * (2 * CAJA_X / cols) + (azar(i, semilla + 1) - 0.5) * 0.3;
    const y = -CAJA_Y + (Math.floor(c / cols) + 0.5) * (2 * CAJA_Y / filas) + (azar(i, semilla + 2) - 0.5) * 0.25;
    return [x, y, (azar(i, semilla + 3) - 0.5) * 0.7];
  });
}

function dibujar(tls, m, i) {
  const g = tls.raiz;
  if (m.id === 'sal') {
    for (let c = 0; c < 8; c++) for (let f = 0; f < 6; f++) for (let k = 0; k < 2; k++) {
      if (k === 1 && (c > 7 || f > 5)) continue;
      const na = (c + f + k) % 2 === 0;
      const a = atomo(na ? 'Na' : 'Cl', na ? 0.26 : 0.38, false);
      a.position.set((c - 3.5) * 0.7, (f - 2.5) * 0.7, (k - 0.5) * 0.7); g.add(a);
    }
    return;
  }
  if (m.id === 'cobre') {
    for (let f = 0; f < 7; f++) for (let c = 0; c < 10; c++) {
      const a = atomo('Cu', 0.36, false);
      a.position.set((c - 4.5) * 0.7 + (f % 2) * 0.35, (f - 3) * 0.61, 0); g.add(a);
    }
    return;
  }
  if (m.id === 'diamante') {
    const red = new THREE.Group(); red.rotation.set(0.35, -0.55, 0); red.scale.setScalar(0.74); g.add(red);
    const e = diamante(), palo = tls.mat({ color: '#B9C0CC' });
    e.pos.forEach((p) => { const a = atomo('C', 0.36, false); a.position.set(...p); red.add(a); });
    e.enl.forEach(([a, b]) => tls.varilla(v3(...e.pos[a]), v3(...e.pos[b]), 0.08, palo, red));
    return;
  }
  const lista = m.especies.flatMap(([k, n]) => Array(n).fill(k));
  const pos = lugares(lista.length, i + 3);
  lista.forEach((k, j) => {
    let o;
    if (k === 'He' || k === 'Ar') o = atomo(k, k === 'He' ? 0.3 : 0.4, false);
    else if (k === 'Na' || k === 'Cl') o = atomo(k, k === 'Na' ? 0.28 : 0.38, false);
    else { o = molecula(k, 0.6, false); o.rotation.z = azar(j, 40 + i) * 6.28; }
    o.position.set(...pos[j]); g.add(o);
  });
}

export function escenaClasificar(app, grupo) {
  const tl = montar(app, grupo, cajaDe(-6.5, -3.7, 6.5, 3.7), [0, 0.1, 1], 40);
  const fin = cierre(app, 'sustancias/clasificar', [
    { id: 'o2', q: 'El O₂ tiene dos átomos unidos. ¿Es un compuesto?', op: ['No: los dos átomos son de oxígeno, así que es un elemento en forma molecular', 'Sí, porque tiene dos átomos unidos', 'Sí, porque es una molécula'], ok: 0,
      si: 'No: los dos átomos son de oxígeno, así que es un elemento en forma molecular (una sustancia pura simple).', no: 'Mire los colores de la molécula: ¿son de un solo elemento o de varios?', alAcertar: () => fin.preguntar('molecula') },
    { id: 'molecula', q: '¿Toda molécula es un compuesto?', op: ['No: una molécula puede ser de un solo elemento, como O₂', 'Sí, toda molécula es un compuesto', 'Sí, porque tiene más de un átomo'], ok: 0,
      si: 'O₂, N₂ y H₂ son moléculas y son elementos.', no: 'Mire la muestra de oxígeno: ¿cuántos elementos tiene cada molécula?' },
    { id: 'red', q: '¿Cuántas moléculas de NaCl hay en un grano de sal?', op: ['Ninguna: es una red de iones', 'Millones de moléculas NaCl', 'Una sola molécula gigante'], ok: 0,
      si: 'La fórmula NaCl solo dice la proporción: 1 ion Na⁺ por cada ion Cl⁻.', no: 'Mire la red: ¿hay parejas separadas?' },
  ], { unaVez: true });
  definirHitos('sustancias/clasificar', 4);

  let i = 0, sub = null, tls = null, titulo = null, dato = null, simple = null;
  const hechas = new Map(); // id → { clase: bool, part: bool }
  const estadoDe = (m) => hechas.get(m.id) || { clase: false, part: false };
  const completa = (m) => { const e = estadoDe(m); return e.clase && (!m.part || e.part); };

  const car = carrusel(app, { etiqueta: 'Muestra', valor: MUESTRAS[0].id, unidad: 'muestras', alCambiar: (id) => poner(MUESTRAS.findIndex((m) => m.id === id)),
    items: MUESTRAS.map((m, k) => ({ id: m.id, t: `Muestra ${k + 1}` })) });
  const preg = h('span', { class: 'dk-t' });
  const botones = h('div', { class: 'acciones', style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' } });
  const estado = h('p', { class: 'nota-estado', role: 'status' });
  const leyenda = h('div', { class: 'leyenda' });
  const tabla = h('div', { 'data-quedar': '' });
  app.panel.append(
    texto('Mire las partículas. ¿Es un <b>elemento</b>, un <b>compuesto</b> o una <b>mezcla</b>?'),
    h('div', { 'data-dock': '' }, car),
    h('div', { 'data-dock': '', 'data-junto': '' }, preg, botones),
    estado,
    seccion('Colores', leyenda),
    seccion('Muestras clasificadas', tabla));

  function marcarTodas() {
    if (MUESTRAS.every(completa)) hito('sustancias/clasificar', 'todas');
    tabla.innerHTML = '';
    tabla.append(h('table', { class: 'tablita compacta' }, h('tbody', {}, ...Object.entries(CLASES).map(([k, n]) =>
      h('tr', {}, h('td', {}, h('b', {}, n)), h('td', {}, MUESTRAS.filter((m) => m.clase === k && completa(m)).map((m) => m.n).join(', ') || '—'))))));
  }

  function responder(tipo, valor) {
    const m = MUESTRAS[i], e = { ...estadoDe(m) };
    if (valor !== (tipo === 'clase' ? m.clase : m.part)) {
      sonido.tocar('aviso');
      mostrar('alerta', tipo === 'clase' ? PISTA[valor] : 'Mire cómo están unidas las partículas: ¿sueltas, en grupitos o en una red que no termina?');
      return;
    }
    sonido.tocar('acierto');
    e[tipo] = true; hechas.set(m.id, e);
    pintar(true);
    marcarTodas();
    if (completa(m)) {
      if (m.id === 'oxigeno') fin.preguntar('o2');
      if (m.id === 'sal') fin.preguntar('red');
    }
  }
  const PISTA = {
    elemento: 'Un elemento tiene átomos de un solo tipo. ¿Ve un solo color?',
    compuesto: 'Un compuesto une elementos distintos, siempre en la misma proporción. ¿Están unidos entre sí?',
    mezcla: 'En una mezcla hay varias sustancias sin unirse. ¿Hay distintas clases de partículas?',
  };
  function mostrar(tipo, html) {
    estado.dataset.tipo = tipo;
    estado.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${html}</span>`;
    estado.hidden = false;
  }

  function pintar(recien = false) {
    const m = MUESTRAS[i], e = estadoDe(m);
    const lista = completa(m);
    escribir(tl, titulo, lista ? `Muestra ${i + 1}: ${m.n}` : e.clase ? `Muestra ${i + 1}: es un ${CLASES[m.clase].toLowerCase()}` : `Muestra ${i + 1}: ¿qué es?`);
    escribir(tl, dato, lista ? `${CLASES[m.clase]}${m.part ? ` · ${PARTICULAS[m.part]}` : ''}` : ' ');
    dato.visible = lista;
    simple.visible = lista && esSimpleMolecular(m); // junto al nombre, solo cuando ya se clasificó (antes daría la respuesta)
    botones.innerHTML = '';
    preg.hidden = lista; // ya clasificada: no queda nada que preguntar
    if (!e.clase) {
      ponerTexto(preg, '¿Qué es?');
      botones.append(...Object.entries(CLASES).map(([k, n]) => boton(n, () => responder('clase', k))));
    } else if (m.part && !e.part) {
      ponerTexto(preg, '¿Qué partículas tiene?');
      botones.append(...Object.entries(PARTICULAS).map(([k, n]) => boton(n, () => responder('part', k))));
    } else {
      if (i < MUESTRAS.length - 1) botones.append(boton('Siguiente muestra ›', () => poner(i + 1), 'primario'));
    }
    if (lista) mostrar('ok', `✓ ${CLASES[m.clase]}. ${m.por}`);
    else if (e.clase) mostrar('ok', `✓ Es un ${CLASES[m.clase].toLowerCase()}. Ahora, ¿qué partículas tiene?`);
    else estado.hidden = true;
    if (recien && app.despertar) app.despertar(600);
  }

  function poner(k) {
    i = k;
    const m = MUESTRAS[i];
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    // caja de vidrio que encierra la muestra
    const aristas = new THREE.LineSegments(tls.guardar(new THREE.EdgesGeometry(tls.guardar(new THREE.BoxGeometry(8.2, 5.4, 1.8)))), tls.guardar(new THREE.LineBasicMaterial({ color: '#8C9BB8' })));
    aristas.raycast = () => {}; tls.raiz.add(aristas);
    dibujar(tls, m, i);
    titulo = rotulo(tls, ' ', 0, 3.3, { prio: 3, extra: COLOR_FUERTE });
    dato = rotulo(tls, ' ', 0, -3.3, { prio: 3 });
    simple = rotulo(tls, ROTULO_SIMPLE, 0, 2.55, { prio: 2, alto: 0.4 });
    simple.visible = false;
    leyenda.innerHTML = '';
    elementosDe(m).forEach((s) => leyenda.append(h('div', { class: 'ley' }, h('i', { style: { display: 'inline-block', width: '11px', height: '11px', borderRadius: '50%', background: colorDe(s), border: '1px solid rgba(20,28,42,.35)', marginRight: '6px' } }), `${s} · ${NOMBRE_EL[s]}`)));
    car.poner(m.id);
    pintar();
    fin.decir(`<b>Muestra ${i + 1} de ${MUESTRAS.length}.</b> Mire los colores y cómo están unidas las partículas.`);
  }
  poner(0);
  marcarTodas();
  app.extra.vida = {
    muestra: () => MUESTRAS[i].id, clase: () => MUESTRAS[i].clase, part: () => MUESTRAS[i].part,
    hechas: () => MUESTRAS.filter(completa).length,
  };

  return {
    actualizar() {},
    caja: () => cajaDe(-6.5, -3.7, 6.5, 3.7),
    salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); fin.quitar(); },
  };
}
