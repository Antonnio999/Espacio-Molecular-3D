// OA 9 · La matriz eléctrica de Chile: de dónde salió la electricidad y cómo evaluar cada fuente.
// Las barras se pueden tocar. Cifras y fuente en energia_calc.js.
import * as THREE from 'three';
import { h, carrusel, segmentado } from '../../ui.js';
import { texto, miniAtomos, crearClickeables } from '../comun.js';
import { cierre, cajaDe, v3 } from './taller.js';
import { montar } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE } from './estequio_comun.js';
import { MATRIZ, ANIO_MATRIZ, sumaDe, txPct } from './energia_calc.js';

const PASO = 1.6, BASE = -2.3, ALTO = 4.4, TOPE = 25;
const MINI = { hidro: ['H', 'O'], solar: ['Si'], carbon: ['C'], gas: ['C', 'H'], eolica: ['N', 'O'], baterias: ['Li'], biomasa: ['C', 'O'], otros: ['C', 'S'], geotermica: ['Si', 'O'] };
const FILTROS = { todas: () => true, renovables: (m) => m.renovable === true, fosiles: (m) => m.renovable === false };

export function escenaMatriz(app, grupo) {
  const x = (i) => (i - (MATRIZ.length - 1) / 2) * PASO;
  const caja = cajaDe(x(0) - 1.1, -4.55, x(MATRIZ.length - 1) + 1.1, 3.6);
  const tl = montar(app, grupo, caja, [0, 0.08, 1], 30);
  const fin = cierre(app, 'generacion/matriz', [
    { id: 'renovable', q: `En ${ANIO_MATRIZ}, ¿cuánta de esta electricidad vino de fuentes renovables?`, op: ['Cerca de dos de cada tres partes', 'Menos de la cuarta parte', 'Toda'], ok: 0,
      si: `Sumando hidro, solar, eólica, biomasa y geotermia: ${txPct(sumaDe(true))}.`, no: 'Elija “Renovables” y mire el total de arriba.' },
    { id: 'carbon', q: '¿Por qué interesa reemplazar las centrales a carbón?', op: ['Al quemarlo emite mucho CO₂ y contamina el aire', 'Porque no generan electricidad', 'Porque el carbón es renovable'], ok: 0,
      si: 'Chile las está cerrando o convirtiendo. Reemplazarlas pide otras fuentes y almacenamiento.', no: 'Toque la barra del carbón y lea su ficha.' },
  ], { unaVez: true });

  tl.caja(MATRIZ.length * PASO + 0.6, 0.18, 1.6, tl.mat({ color: '#B9C0CC', roughness: 0.9 }), 0, BASE - 0.09, 0);
  const clics = crearClickeables(app);
  const barras = MATRIZ.map((m, i) => {
    const alto = Math.max(0.08, m.pct / TOPE * ALTO);
    const mat = tl.mat({ color: m.color, roughness: 0.45, transparent: true });
    const g = new THREE.Group(); g.position.set(x(i), BASE, 0); tl.raiz.add(g);
    const b = tl.caja(1.05, alto, 1.0, mat, 0, alto / 2, 0, g);
    const valor = rotulo(tl, txPct(m.pct), x(i), BASE + alto + 0.45, { z: 0.6, prio: 2 });
    const nombre = rotulo(tl, m.corto, x(i), BASE - (i % 2 ? 1.5 : 0.72), { z: 0.6, prio: 2 });
    clics.agregar(g, { nombre: m.n, punto: null, alClic: () => elegir(m.id) });
    return { m, mat, b, valor, nombre, alto };
  });
  // los nombres de la segunda fila llevan una rayita hasta su barra
  const raya = tl.mat({ color: '#9AA6B8' });
  barras.forEach((o, i) => { if (i % 2) tl.varilla(v3(x(i), BASE - 0.2, 0.55), v3(x(i), BASE - 1.15, 0.55), 0.025, raya); });
  const marco = tl.toro(0.82, 0.07, tl.mat({ color: '#F59E0B', emissive: new THREE.Color('#7A4A00') }), 0, BASE + 0.05, 0.1);
  marco.rotation.x = Math.PI / 2;
  const titulo = rotulo(tl, ' ', 0, 3.15, { prio: 3, extra: COLOR_FUERTE });

  let actual = MATRIZ[0], filtro = 'todas';
  const car = carrusel(app, { etiqueta: 'Fuente', valor: actual.id, unidad: 'fuentes', alCambiar: (id) => elegir(id), items: MATRIZ.map((m) => ({ id: m.id, t: m.corto, sub: txPct(m.pct), mini: miniAtomos(MINI[m.id]) })) });
  const ficha = h('table', { class: 'tablita compacta', 'data-quedar': '' }, h('tbody'));
  app.panel.append(
    texto(`¿De dónde salió la electricidad del <b>Sistema Eléctrico Nacional</b> (de Arica a Chiloé) en <b>${ANIO_MATRIZ}</b>? Toque una barra para evaluar la fuente.`),
    h('div', { 'data-dock': '' }, segmentado([['todas', 'Todas'], ['renovables', 'Renovables'], ['fosiles', 'Fósiles']], filtro, (v) => { filtro = v; pintar(); if (v === 'renovables') fin.preguntar('renovable'); })),
    h('div', { 'data-dock': '' }, car), ficha,
    texto('<b>Para evaluar</b> una fuente: ¿se agota?, ¿qué emite al generar?, ¿depende del clima?, ¿qué daño local deja? Ninguna gana en todo.', 'suave'),
    texto(`Fuente: ACERA con datos del Coordinador Eléctrico Nacional, ${ANIO_MATRIZ} completo (cifras redondeadas). Las baterías devuelven energía que guardaron antes.`, 'suave'));

  function pintar() {
    barras.forEach((o) => {
      const si = FILTROS[filtro](o.m);
      o.mat.opacity = si ? 1 : 0.18;
      o.mat.emissive.set(o.m.id === actual.id && si ? '#2A2A2A' : '#000000');
      o.valor.visible = si;
    });
    const i = MATRIZ.indexOf(actual);
    marco.position.x = x(i);
    marco.visible = FILTROS[filtro](actual);
    escribir(tl, titulo, filtro === 'todas' ? `${actual.n}: ${txPct(actual.pct)}` : filtro === 'renovables' ? `renovables: ${txPct(sumaDe(true))}` : `fósiles: ${txPct(sumaDe(false))}`);
    if (app.despertar) app.despertar(800);
  }
  function elegir(id) {
    actual = MATRIZ.find((m) => m.id === id);
    car.poner(id);
    const filas = [['Fuente', `${actual.n}: ${txPct(actual.pct)}`], ['¿Renovable?', actual.renovable === null ? 'No es una fuente: almacena' : actual.renovable ? 'Sí' : 'No, se agota'], ['Al generar', actual.co2], ['¿Depende del clima?', actual.clima], ['Impacto', actual.impacto]];
    const cuerpo = ficha.querySelector('tbody');
    cuerpo.innerHTML = '';
    filas.forEach(([k, v]) => cuerpo.append(h('tr', {}, h('td', {}, h('b', {}, k)), h('td', {}, v))));
    pintar();
    fin.decir(`<b>${actual.n}.</b> ${actual.impacto}.`);
    if (id === 'carbon') fin.preguntar('carbon');
  }
  elegir(actual.id);
  app.extra.vida = { fuente: () => actual.id, filtro: () => filtro, barras: () => barras.length, visibles: () => barras.filter((o) => o.valor.visible).length };
  return {
    actualizar(dt, t) { clics.actualizar(dt, t); },
    alPasar: (ray) => clics.alPasar(ray), alTocar: (ray) => clics.alTocar(ray),
    caja: () => caja,
    salir() { clics.limpiar(); tl.salir(); fin.quitar(); },
  };
}
