// OA 19 · Compuestos de la casa: una repisa con 12 compuestos cotidianos. Al tocar un frasco se ve su modelo CPK, sus
// nombres, para qué se usa y qué cuidado hay que tener.
import * as THREE from 'three';
import { h, seccion, carrusel } from '../../ui.js';
import { crearClickeables, texto, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe } from './taller.js';
import { montar } from './reac_comun.js';
import { envase, geoTapa, geoEtiqueta, mesa } from '../../piezas.js';
import { unir } from '../../paisaje.js';
import { rotulo, escribir } from './estequio_comun.js';
import { txFormula, leerFormula } from './estequio_calc.js';
import { combinarIones, ionCation } from './nomenclatura_calc.js';
import { modelo, molecula as geoDe, oxoacidoGeo, geoIon, zigzag } from './nom_geometria.js';
import { dibujarModelo, dibujarMolecula, tablonNombres, lineaMeta, leyendaCPK } from './nom_comun.js';

const deIones = (c, a) => ({ geo: () => modelo(combinarIones(c, a)), c: () => combinarIones(c, a).c });
// en las sales ácidas el H va al lado contrario del sodio
const espejo = (atomos) => atomos.map(([s, x, y, z]) => [s, -x, y, z]);
// bicarbonato: ion sodio + ion hidrogenocarbonato (sal ácida: nombre fijo)
const bicarbonato = () => {
  const gc = geoIon(ionCation('Na1')), g = oxoacidoGeo('C', 3, 1), ga = { at: espejo(g.at), b: g.b, R: 1.85, poli: true };
  return { tipo: 'iones', iones: zigzag(gc, ga, 1, 1).map((p) => ({ ...p, q: p.esCat ? 1 : -1, ion: null, geo: p.esCat ? gc : ga })) };
};
// yeso: el calcio, el sulfato y dos aguas metidas en el cristal
const yeso = () => {
  const m = modelo(combinarIones('Ca2', 'SO4'));
  const agua = geoDe('H2O');
  return { ...m, aguas: [{ geo: agua, x: -1.4, y: -2.6 }, { geo: agua, x: 1.6, y: -2.6 }] };
};

export const COSAS = [
  { id: 'NaHCO3', f: 'NaHCO3', lugar: 0, comun: 'bicarbonato', geo: bicarbonato, color: '#F4F4F0', uso: 'Polvos de hornear y para neutralizar la acidez.',
    fijo: { familia: 'oxosal ácida', clase: 'cuaternario', nombres: { tradicional: 'bicarbonato de sodio', stock: 'hidrogenocarbonato de sodio', sistematica: 'hidrogenotrioxocarbonato(IV) de sodio' } } },
  { id: 'Na2CO3', f: 'Na2CO3', lugar: 0, comun: 'soda para lavar', ...deIones('Na1', 'CO3'), color: '#EDEFF2', uso: 'Lavado de ropa, fabricación de vidrio y para ablandar el agua.', cuidado: 'Irrita los ojos y la piel.' },
  { id: 'CaCO3', f: 'CaCO3', lugar: 0, comun: 'tiza y mármol', ...deIones('Ca2', 'CO3'), color: '#E9E4D8', uso: 'Cubiertas de mármol, tiza, conchas y piedra caliza.' },
  { id: 'NaF', f: 'NaF', lugar: 1, comun: 'flúor dental', ...deIones('Na1', 'F'), color: '#BEE3F8', uso: 'En la pasta dental, protege el esmalte.', cuidado: 'La pasta no se traga.' },
  { id: 'H2O2', f: 'H2O2', lugar: 1, comun: 'agua oxigenada', ...deIones('H1', 'O2'), color: '#D6EEF9', uso: 'Desinfectante y decolorante.', cuidado: 'En heridas, solo la diluida al 3 %; la concentrada quema.' },
  { id: 'NaClO', f: 'NaClO', lugar: 1, comun: 'cloro doméstico', ...deIones('Na1', 'ClO'), color: '#E6F0B8', uso: 'Desinfecta y blanquea (disuelto en agua).', cuidado: 'Nunca mezcle cloro con ácido muriático: se libera cloro gaseoso (tóxico). Tampoco con amoníaco.' },
  { id: 'CaO', f: 'CaO', lugar: 2, comun: 'cal viva', ...deIones('Ca2', 'O'), color: '#F2F2EC', uso: 'En la construcción: con agua forma cal apagada.', cuidado: 'Con agua se calienta mucho y quema.' },
  { id: 'CaSO4', f: 'CaSO4·2H2O', lugar: 2, comun: 'yeso', geo: yeso, color: '#F7F5EF', uso: 'Yeso para muros y para inmovilizar.',
    fijo: { familia: 'oxosal hidratada', clase: 'ternario con agua', nombres: { tradicional: 'sulfato de calcio dihidratado', stock: 'sulfato de calcio dihidratado', sistematica: 'tetraoxosulfato(VI) de calcio dihidratado' } } },
  { id: 'Fe2O3', f: 'Fe2O3', lugar: 2, comun: 'herrumbre', ...deIones('Fe3', 'O'), color: '#A8462E', uso: 'El óxido de las herramientas; también es pigmento rojo.' },
  { id: 'CuSO4', f: 'CuSO4', lugar: 3, comun: 'sulfato de cobre', ...deIones('Cu2', 'SO4'), color: '#2B7FD4', uso: 'Contra las algas de las piscinas y en la agricultura. El azul es la forma con agua, CuSO₄·5H₂O.', cuidado: 'Es tóxico si se traga y daña a los peces.' },
  { id: 'NaNO3', f: 'NaNO3', lugar: 3, comun: 'salitre (Chile)', ...deIones('Na1', 'NO3'), color: '#E7E2D2', uso: 'Fertilizante; Chile fue su gran productor mundial.', cuidado: 'Aviva el fuego: guardar lejos de llamas.' },
  { id: 'SiO2', f: 'SiO2', lugar: 3, comun: 'arena', ...deIones('Si4', 'O'), color: '#D9C08A', uso: 'La arena y el cuarzo; materia prima del vidrio.' },
];
const LUGARES = ['Despensa', 'Baño', 'Bodega', 'Patio'];
// en qué se guarda cada uno: forma, color de la tapa y, si se vende en plástico que no deja ver lo de adentro, color del envase
const ENVASE = {
  NaHCO3: ['frasco', '#C8794A'], Na2CO3: ['bidon', '#2F7F8C', '#EDF1F5'], CaCO3: ['frasco', '#5B667A'],
  NaF: ['botica', '#2F6BD0'], H2O2: ['botella', '#F4F4F0', '#8A5A3A'], NaClO: ['bidon', '#1F5FBF', '#F1F3F5'],
  CaO: ['frasco', '#8A93A3'], CaSO4: ['frasco', '#8A93A3'], Fe2O3: ['botica', '#3E4A5E'],
  CuSO4: ['botica', '#3E4A5E'], NaNO3: ['frasco', '#7C8F4E'], SiO2: ['botica', '#B98A55'],
};
const R_ENV = { frasco: 0.48, botica: 0.45, botella: 0.4, bidon: 0.46 }, ALTO_ENV = 0.96;
// el compuesto con sus nombres: el del motor, o el nombre fijo de las que quedan fuera
const datosDe = (x) => (x.fijo ? { ...x.fijo, formula: x.f, comun: x.comun } : { ...x.c(), comun: x.comun });

export function escenaCasa(app, grupo) {
  const caja = cajaDe(-7.3, -3.35, 7.3, 3.4);
  const tl = montar(app, grupo, caja, [0, 0.1, 1], 35);
  const fin = cierre(app, 'nomenclatura/casa', [
    { id: 'cloro', q: '¿Qué pasa si se mezcla cloro doméstico con ácido muriático?', op: ['Se libera cloro gaseoso, que es tóxico', 'Limpia el doble sin riesgo', 'Se forma sal de mesa y nada más'], ok: 0, si: 'Por eso nunca se mezclan productos de limpieza.', no: 'Lea la tarjeta de seguridad del cloro.' },
    { id: 'salitre', q: 'El salitre chileno es principalmente…', op: ['nitrato de sodio, NaNO₃', 'nitrito de calcio', 'nitruro de sodio, Na₃N'], ok: 0, si: 'Un ion sodio y un ion nitrato: es una oxosal ternaria.', no: 'Toque el frasco del salitre en el patio.' },
  ], { unaVez: true });
  const tablon = tablonNombres(app);
  const clic = crearClickeables(app);
  let actual = null, sub = null, tls = null;
  const vistos = new Set();

  const X = [-6.45, -4.45, -2.45, -0.45], Y = [1.0, -0.8, -2.6];
  LUGARES.forEach((t, k) => rotulo(tl, t, X[k], 2.9, { prio: 2, alto: 0.46 }));
  for (const y of Y) mesa(tl, { ancho: 8.1, fondo: 1.4, alto: 0.15, x: -3.45, y, tono: '#B98F5E', apoyos: X.map((x) => [x + 3.45, 0, 0.5]) });
  const aro = tl.toro(0.62, 0.05, tl.mat({ color: '#1E6BFF' }), 0, 0.05, 0); aro.rotation.x = Math.PI / 2; aro.visible = false; // marca el envase elegido
  const pintado = tl.mat({ vertexColors: true, roughness: 0.6 });
  const cuantos = [0, 0, 0, 0];
  const frascos = COSAS.map((x) => {
    const fila = cuantos[x.lugar]++;
    const g = new THREE.Group(); g.position.set(X[x.lugar], Y[fila], 0); tl.raiz.add(g);
    const [forma, tapa, opaco = null] = ENVASE[x.id], r = R_ENV[forma];
    const e = envase(tl, { forma, r, alto: ALTO_ENV, padre: g, opaco, contenido: { color: x.color, nivel: 0.62, solido: true }, tapa: null, etiqueta: null });
    const piezas = [{ geo: geoTapa(forma, r, ALTO_ENV), tono: tapa }, { geo: geoEtiqueta(forma, r, ALTO_ENV), tono: opaco ? '#CFE0F2' : '#F4F1E8' }];
    if (e.contenido) { // el polvo va en la misma malla que la tapa y la etiqueta, y el vidrio en una sola pasada: son 12 envases chicos
      piezas.push({ geo: e.contenido.malla.geometry.clone(), tono: x.color });
      e.contenido.malla.removeFromParent(); e.cuerpo.clear();
    }
    tl.malla(tl.guardar(unir(piezas)), pintado, 0, 0, 0, g);
    rotulo(tl, txFormula(x.f), 0, 1.32, { padre: g, z: 0.7, alto: 0.38, prio: 1 });
    clic.agregar(g, { nombre: x.comun, alClic: () => elegir(x.id), punto: null });
    return { x, g };
  });
  const titulo = rotulo(tl, 'Toque un frasco', 4.3, 2.9, { prio: 3, alto: 0.55 });

  const car = carrusel(app, {
    etiqueta: 'Compuesto', valor: null, unidad: 'compuestos', vacio: 'Elija un frasco', alCambiar: (id) => elegir(id),
    items: COSAS.map((x) => ({ id: x.id, t: x.comun, sub: txFormula(x.f), mini: '' })),
  });
  const ficha = h('p', { class: 'ptxt' }, 'Toque un frasco de la repisa.');
  const cuidado = h('p', { class: 'nota-estado', role: 'status', hidden: true });
  const colores = h('div', {});
  app.panel.append(
    texto('Muchas cosas de la casa son compuestos inorgánicos. <b>Toque un frasco</b>.'),
    h('div', { 'data-dock': '' }, car),
    seccion('Para qué se usa', ficha, cuidado),
    seccion('Colores (CPK)', colores),
    h('div', { class: 'nota-estado nom-seguridad', 'data-tipo': 'alerta' }, h('span', { class: 'ne-ico', 'aria-hidden': 'true' }),
      h('span', { class: 'ne-txt', html: '<b>Seguridad:</b> nunca mezcle cloro con ácido muriático: se libera cloro gaseoso (tóxico).' })));

  function elegir(id) {
    const q = frascos.find((f) => f.x.id === id), x = q.x;
    actual = id; vistos.add(id); car.poner(id);
    aro.visible = true; aro.position.set(q.g.position.x, q.g.position.y + 0.05, 0);
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    const d = datosDe(x);
    let m = x.geo();
    // los iones un poco separados, para que se vea cuál es cada uno
    if (m.tipo === 'iones' && !m.red) m = { ...m, iones: m.iones.map((i) => ({ ...i, x: i.x * 1.3, y: i.y * 1.3 })) };
    const g = new THREE.Group(); g.position.set(4.3, 0.1, 0); sub.add(g);
    const pts = m.tipo === 'molecula' ? m.at.map((a) => [a[1], a[2], 0.45]) : m.iones.flatMap((i) => [[i.x, i.y, i.geo.R]]);
    if (m.aguas) for (const w of m.aguas) pts.push([w.x, w.y, 1]);
    const lado = (k) => Math.max(...pts.map((p) => p[k] + p[2])) - Math.min(...pts.map((p) => p[k] - p[2]));
    const escala = Math.min(1, 5 / lado(0), 3.5 / lado(1));
    // en el yeso las cargas se confundirían con las aguas: quedan en el tablero
    const dib = dibujarModelo(tls, g, m, { escala, cargas: !m.aguas });
    if (m.aguas) for (const w of m.aguas) { const a = dibujarMolecula(w.geo, { escala }); a.position.set(w.x * escala, w.y * escala, 0); dib.g.add(a); }
    if (m.aguas) g.position.y = 0.6;
    escribir(tl, titulo, x.comun.charAt(0).toUpperCase() + x.comun.slice(1));
    if (d.formula === 'SiO2' || m.red) rotulo(tls, 'Trozo de una red', 4.3, -2.9, { alto: 0.46 });
    tablon.poner({ titulo: `<b>${txFormula(x.f)}</b>`, nombres: d.nombres, meta: lineaMeta(d, null) });
    ficha.textContent = x.uso;
    cuidado.hidden = !x.cuidado;
    cuidado.dataset.tipo = 'alerta';
    cuidado.innerHTML = x.cuidado ? `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${x.cuidado}</span>` : '';
    colores.replaceChildren(leyendaCPK(Object.keys(leerFormula(x.f))));
    fin.decir(`<b>${txFormula(x.f)}</b>: ${x.uso}${x.cuidado ? ` <b>Cuidado:</b> ${x.cuidado}` : ''}`);
    if (id === 'NaClO') fin.preguntar('cloro');
    else if (id === 'NaNO3') fin.preguntar('salitre');
    app.despertar(600);
  }
  fin.decir('Toque un <b>frasco</b> de la repisa para ver qué compuesto es.');
  tablon.poner({ titulo: 'Compuestos de la casa', nombres: null, meta: 'Toque un frasco: aparecen sus nombres, su modelo y sus cuidados.', repite: true });
  app.extra.vida = { actual: () => actual, vistos: () => vistos.size, total: () => COSAS.length, lugar: (id) => { const f = frascos.find((q) => q.x.id === id); return { x: f.g.position.x, y: f.g.position.y + 0.45 }; } };
  return {
    caja: () => caja,
    actualizar(dt, t) { clic.actualizar(dt, t); },
    alPasar: (ray) => clic.alPasar(ray), alTocar: (ray) => clic.alTocar(ray),
    salir() { fin.quitar(); tablon.quitar(); clic.limpiar(); if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); },
  };
}
