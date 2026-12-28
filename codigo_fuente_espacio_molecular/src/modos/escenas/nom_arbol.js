// OA 19 · Árbol de formación: de un elemento a su óxido o hidruro, después a un hidróxido u oxoácido y al final a una
// sal. Cada flecha es una ecuación balanceada (balancear) y en agua se mira el color del repollo morado.
import * as THREE from 'three';
import { h, IC, carrusel, segmentado, reproductor } from '../../ui.js';
import { flecha as flecha3d, ponerFlecha } from '../../graficos.js';
import { crearClickeables, liberarGrupo, texto } from '../comun.js';
import { cierre, taller, cajaDe, v3 } from './taller.js';
import { montar, vaso, enTramo } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE } from './estequio_comun.js';
import { txFormula, txEcuacion } from './estequio_calc.js';
import { colorRepollo } from './reac_datos.js';
import { oxido, hidroxido, oxoacido, oxosal, hidruro, hidracido, binaria, balancear, combinarIones } from './nomenclatura_calc.js';
import { modelo, molecula as geoDe } from './nom_geometria.js';
import { dibujarModelo, tablonNombres, lineaMeta, leyendaCPK } from './nom_comun.js';
import { sonido } from '../../sonido.js';

// geometrías de los elementos (los metales, un trocito de cristal)
const bloque = (s) => {
  const at = [[s, -0.85, -0.85, 0], [s, 0.85, -0.85, 0], [s, -0.85, 0.85, 0], [s, 0.85, 0.85, 0], [s, 0, 0, 1.1]];
  return () => ({ tipo: 'molecula', at, b: [] });
};
const mol = (f) => () => ({ tipo: 'molecula', ...geoDe(f) });
const carbon = () => ({
  tipo: 'molecula',
  at: Array.from({ length: 6 }, (_, i) => ['C', 1.4 * Math.cos((i * Math.PI) / 3), 1.4 * Math.sin((i * Math.PI) / 3), 0]),
  b: Array.from({ length: 6 }, (_, i) => [i, (i + 1) % 6, 1]),
});
// los compuestos iónicos recuerdan sus iones, para escribirlos: 2 Fe³⁺ + 3 SO₄²⁻
const deIones = (cat, an) => Object.assign(() => modelo(combinarIones(cat, an)), { iones: [cat, an] });
const textoIones = ([cat, an]) => {
  const r = combinarIones(cat, an);
  return `${r.nC > 1 ? `${r.nC} ` : ''}${r.cat.tx} + ${r.nA > 1 ? `${r.nA} ` : ''}${r.an.tx}`;
};
const deMol = (f, familia) => () => ({ tipo: 'molecula', ...geoDe(f, familia) });

const ELEMENTO = (s, f, nombre, geo, radio) => ({ f, tx: txFormula(f), familia: nombre, geo, radio });
const nodo = (c, geo, ph, extra = {}) => ({ c, f: c.formula, tx: `${txFormula(c.formula)}${c.estado === 'ac' ? '(ac)' : ''}`, familia: c.familia, geo, ph, ...extra });
// reac y prod: las fórmulas de cada flecha; el coeficiente lo calcula balancear()
const paso = (mas, reac, prod) => ({ mas, reac, prod });

const METAL = ({ s, eo, nombre, ion, hidro = false, phSal, phBase, seco }) => () => {
  const ox = oxido(s, eo), hx = hidroxido(s, eo), sal = oxosal(s, eo, 'S', 6);
  return {
    ruta: 'metal',
    nodos: [
      ELEMENTO(s, s, `${nombre} (metal)`, bloque(s)),
      nodo(ox, deIones(ion, 'O'), null),
      nodo(hx, deIones(ion, 'OH'), phBase, { seco }),
      nodo(sal, deIones(ion, 'SO4'), phSal),
    ],
    pasos: [
      paso('+ O₂', [s, 'O2'], [ox.formula]),
      paso('+ agua', [ox.formula, 'H2O'], [hx.formula]),
      paso('+ H₂SO₄', [hx.formula, 'H2SO4'], [sal.formula, 'H2O']),
    ],
    nota: seco,
  };
};
const HIDRURO = ({ s, eo, nombre, ion }) => () => {
  const hy = hidruro(s, eo), hx = hidroxido(s, eo);
  return {
    ruta: 'hidruro',
    nodos: [ELEMENTO(s, s, `${nombre} (metal)`, bloque(s)), nodo(hy, deIones(ion, 'H'), null), nodo(hx, deIones(ion, 'OH'), 13)],
    pasos: [paso('+ H₂', [s, 'H2'], [hy.formula]), paso('+ agua', [hy.formula, 'H2O'], [hx.formula, 'H2'])],
    nota: 'Al mojar un hidruro metálico se libera hidrógeno.',
  };
};
const NOMETAL = ({ X, f, nombre, eo, sal, phAc, phSal, nota }) => () => {
  const ox = oxido(X, eo), ac = oxoacido(X, eo), s = oxosal('Na', 1, X, eo);
  return {
    ruta: 'nometal',
    nodos: [
      ELEMENTO(X, f, `${nombre} (no metal)`, f === 'C' ? carbon : mol(f)),
      nodo(ox, deMol(ox.formula), null),
      nodo(ac, deMol(ac.formula, 'oxoácido'), phAc),
      nodo(s, deIones('Na1', sal), phSal),
    ],
    pasos: [paso('+ O₂', [f, 'O2'], [ox.formula]), paso('+ agua', [ox.formula, 'H2O'], [ac.formula]), paso('+ NaOH', [ac.formula, 'NaOH'], [s.formula, 'H2O'])],
    nota,
  };
};
const HIDRACIDO = ({ X, f, nombre, phAc, phSal }) => () => {
  const gas = hidracido(X, 'g'), ac = hidracido(X, 'ac'), s = binaria('Na', 1, X);
  return {
    ruta: 'hidracido',
    nodos: [
      ELEMENTO(X, f, `${nombre} (no metal)`, mol(f)),
      nodo(gas, deMol(gas.formula), null),
      nodo(ac, deMol(ac.formula), phAc),
      nodo(s, deIones('Na1', X), phSal),
    ],
    pasos: [paso('+ H₂', [f, 'H2'], [gas.formula]), paso('en agua', [gas.formula], [ac.formula]), paso('+ NaOH', [ac.formula, 'NaOH'], [s.formula, 'H2O'])],
  };
};

const NO_SE_DISUELVE = 'Casi no reacciona ni se disuelve en agua: este paso es un esquema.';
export const ELEMENTOS = {
  Na: { t: 'Sodio', rutas: { o: METAL({ s: 'Na', eo: 1, nombre: 'sodio', ion: 'Na1', phBase: 13, phSal: 7 }), h: HIDRURO({ s: 'Na', eo: 1, nombre: 'sodio', ion: 'Na1' }) } },
  Ca: { t: 'Calcio', rutas: { o: METAL({ s: 'Ca', eo: 2, nombre: 'calcio', ion: 'Ca2', phBase: 12.4, phSal: 7 }), h: HIDRURO({ s: 'Ca', eo: 2, nombre: 'calcio', ion: 'Ca2' }) } },
  Fe: { t: 'Hierro', rutas: { o: METAL({ s: 'Fe', eo: 3, nombre: 'hierro', ion: 'Fe3', phBase: 7, phSal: 2, seco: NO_SE_DISUELVE }) } },
  Cu: { t: 'Cobre', rutas: { o: METAL({ s: 'Cu', eo: 2, nombre: 'cobre', ion: 'Cu2', phBase: 7, phSal: 4, seco: NO_SE_DISUELVE }) } },
  C: { t: 'Carbono', rutas: { o: NOMETAL({ X: 'C', f: 'C', nombre: 'carbono', eo: 4, sal: 'CO3', phAc: 4.2, phSal: 11.6 }) } },
  S: { t: 'Azufre', rutas: { o: NOMETAL({ X: 'S', f: 'S8', nombre: 'azufre', eo: 6, sal: 'SO4', phAc: 1, phSal: 7, nota: 'En la realidad el azufre pasa primero por SO₂.' }), h: HIDRACIDO({ X: 'S', f: 'S8', nombre: 'azufre', phAc: 4.2, phSal: 12.5 }) } },
  N: { t: 'Nitrógeno', rutas: { o: NOMETAL({ X: 'N', f: 'N2', nombre: 'nitrógeno', eo: 5, sal: 'NO3', phAc: 1, phSal: 7, nota: 'El nitrógeno casi no reacciona con O₂: se necesita mucha energía. Es un esquema.' }) } },
  P: { t: 'Fósforo', rutas: { o: NOMETAL({ X: 'P', f: 'P4', nombre: 'fósforo', eo: 5, sal: 'PO4', phAc: 1.5, phSal: 12 }) } },
  Cl: { t: 'Cloro', rutas: { o: NOMETAL({ X: 'Cl', f: 'Cl2', nombre: 'cloro', eo: 1, sal: 'ClO', phAc: 4.5, phSal: 10.5, nota: 'El HClO y el NaClO además destiñen el repollo (blanquean).' }), h: HIDRACIDO({ X: 'Cl', f: 'Cl2', nombre: 'cloro', phAc: 1, phSal: 7 }) } },
};
export function escenaArbol(app, grupo) {
  // caja justa: con el botón del cuaderno la pregunta quedó más angosta (y más alta), y los letreros se achicaban
  const caja = cajaDe(-7.3, -3.35, 7.3, 2.9);
  const tl = montar(app, grupo, caja, [0, 0.1, 1], 35);
  const fin = cierre(app, 'nomenclatura/formacion', [
    { id: 'metal', q: 'Un óxido básico (de un metal) más agua forma…', op: ['un hidróxido', 'un oxoácido', 'un hidrácido'], ok: 0, si: 'Metal + oxígeno → óxido básico; con agua, hidróxido.', no: 'Mire la flecha «+ agua» del árbol.' },
    { id: 'nometal', q: 'Un óxido ácido o anhídrido (de un no metal) más agua forma…', op: ['un oxoácido', 'un hidróxido', 'una sal'], ok: 0, si: 'No metal + oxígeno → anhídrido; con agua, oxoácido.', no: 'Mire el color del repollo morado: ¿ácido o base?' },
    { id: 'hidrogeno', q: '¿Qué diferencia a un hidrácido de un oxoácido?', op: ['El hidrácido no tiene oxígeno', 'El hidrácido no tiene hidrógeno', 'El hidrácido es una base'], ok: 0, si: 'El HCl(ac) y el H₂S(ac) son ácidos sin oxígeno.', no: 'Compare HCl con HClO.' },
  ], { unaVez: true });
  const tablon = tablonNombres(app);
  const clic = crearClickeables(app);
  let el = 'Na', via = 'o', arbol = null, sel = -1, capa = null, tls = null, ecuacion = null, nodos = [], ecuaciones = [], flechas = [], vistos = -1;

  const rep = reproductor({ pasos: [{ t: 'Formar', dur: 2 }], accion: { texto: 'Formar', icono: IC.play } });
  const car = carrusel(app, {
    etiqueta: 'Elemento', valor: el, unidad: 'elementos', alCambiar: (id) => { el = id; poner(); },
    items: Object.entries(ELEMENTOS).map(([id, e]) => ({ id, t: e.t, sub: id, mini: '' })),
  });
  const seg = segmentado([['o', 'Con oxígeno'], ['h', 'Con hidrógeno']], via, (v) => { via = v; poner(); });
  const cajaSeg = h('div', { 'data-dock': '' }, seg);
  const nota = h('p', { class: 'ptxt suave', 'data-quedar': '' });
  // al tocar un compuesto, su modelo pasa grande al centro; se vuelve al árbol tocándolo otra vez
  let grande = null, tg = null, figura = null;
  const volver = h('div', { 'data-dock': '', hidden: true }, h('button', { class: 'btn', onclick: () => soltar() }, '‹ Volver al árbol'));
  app.panel.append(
    texto('Elija un elemento y forme sus compuestos, flecha por flecha. <b>Toque un compuesto</b> para verlo en grande con sus nombres.'),
    h('div', { 'data-dock': '' }, car), cajaSeg, h('div', { 'data-dock': '' }, rep), volver,
    nota,
    h('div', { 'data-quedar': '' }, leyendaCPK(['H', 'O', 'C', 'N', 'S', 'P', 'Cl', 'Na', 'Ca', 'Fe', 'Cu'])),
    h('div', { class: 'ptxt', 'data-quedar': '' },
      h('b', {}, 'El mapa: '),
      h('ul', { class: 'plista' },
        h('li', {}, 'metal + O₂ → óxido básico → + agua → hidróxido'),
        h('li', {}, 'no metal + O₂ → óxido ácido → + agua → oxoácido'),
        h('li', {}, 'metal + H₂ → hidruro metálico'),
        h('li', {}, 'no metal + H₂ → hidruro; en agua, hidrácido'),
        h('li', {}, 'ácido + base → sal + agua'))),
    texto('Es un esquema escolar: en el laboratorio varias de estas reacciones necesitan condiciones especiales.', 'suave'));

  const xDe = (i, n) => (i - (n - 1) / 2) * 3.8;
  const mini = (m, x, y) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); capa.add(g);
    const puntos = m.tipo === 'molecula' ? m.at.map((a) => [a[1], a[2], 0.5]) : m.iones.flatMap((i) => [[i.x, i.y, i.geo.R]]);
    const w = Math.max(...puntos.map((p) => p[0] + p[2])) - Math.min(...puntos.map((p) => p[0] - p[2]));
    const alto = Math.max(...puntos.map((p) => p[1] + p[2])) - Math.min(...puntos.map((p) => p[1] - p[2]));
    // en los modelos chicos el símbolo no se alcanzaría a leer: quedan los colores CPK (leyenda en el recuadro)
    const escala = Math.min(0.7, 2.3 / w, 1.9 / alto);
    dibujarModelo(tls, g, m, { escala, simbolos: false });
    // placa invisible: se puede tocar el compuesto aunque el dedo caiga entre sus átomos
    tls.caja(2.3, 1.9, 0.1, tls.basico({ visible: false }), 0, 0, 0, g);
    return g;
  };

  function enfocar(i) {
    const q = nodos[i];
    if (!q || !q.g.visible) return;
    soltar();
    ver(i);
    grande = new THREE.Group(); tl.raiz.add(grande);
    tg = taller(grande);
    figura = new THREE.Group(); figura.position.set(0, -0.15, 0); grande.add(figura);
    const m = q.d.geo();
    const puntos = m.tipo === 'molecula' ? m.at.map((a) => [a[1], a[2], 0.5]) : m.iones.flatMap((x) => [[x.x, x.y, x.geo.R]]);
    const medida = (k) => Math.max(...puntos.map((p) => p[k] + p[2])) - Math.min(...puntos.map((p) => p[k] - p[2]));
    dibujarModelo(tg, figura, m, { escala: Math.min(1.5, 8 / medida(0), 3.6 / medida(1)), simbolos: true, cargas: true });
    rotulo(tg, q.d.tx, 0, 2.6, { prio: 3, alto: 1.05, extra: COLOR_FUERTE });
    rotulo(tg, q.d.geo.iones ? textoIones(q.d.geo.iones) : q.d.familia, 0, -2.85, { prio: 2, alto: 0.66 });
    capa.visible = false;
    tg.caja(9, 4.2, 0.1, tg.basico({ visible: false }), 0, 0, 0, figura);
    clic.agregar(figura, { nombre: 'Volver al árbol', alClic: () => soltar(), punto: null });
    volver.hidden = false;
    app.despertar(600);
  }
  function soltar() {
    if (!grande) return;
    clic.quitar(figura);
    liberarGrupo(app, grande); tg.salir();
    grande = tg = figura = null;
    volver.hidden = true;
    if (capa) capa.visible = true;
    app.despertar(600);
  }

  function quitarCapa() {
    soltar();
    if (!capa) return;
    for (const n of nodos) clic.quitar(n.g);
    liberarGrupo(app, capa); tls.salir();
    capa = null;
  }
  function poner() {
    const e = ELEMENTOS[el];
    if (!e.rutas[via]) { via = 'o'; seg.poner('o'); }
    cajaSeg.style.display = e.rutas.h ? '' : 'none';
    quitarCapa();
    capa = new THREE.Group(); tl.raiz.add(capa);
    tls = taller(capa);
    arbol = e.rutas[via]();
    const n = arbol.nodos.length;
    ecuaciones = arbol.pasos.map((p) => {
      if (p.mas === 'en agua') return `${txFormula(p.reac[0])}(g) → ${txFormula(p.prod[0])}(ac)`;
      return txEcuacion(balancear(p.reac, p.prod));
    });
    nodos = arbol.nodos.map((d, i) => {
      const x = xDe(i, n);
      const g = mini(d.geo(), x, 0.55);
      const incognita = rotulo(tls, '?', x, 0.55, { alto: 0.9, prio: 1 });
      const nombre = rotulo(tls, d.tx, x, -0.85, { prio: 2, extra: COLOR_FUERTE });
      const familia = rotulo(tls, d.familia.replace(' (', '\n('), x, -1.6, { prio: 1, alto: 0.46 });
      let v = null;
      if (d.ph != null) {
        v = vaso(tls, x, -3.3, 0.45, 1.25);
        v.liquido(0.7, colorRepollo(d.ph).color, 0.9);
      }
      clic.agregar(g, { nombre: d.tx, alClic: () => enfocar(i), punto: null });
      return { g, incognita, nombre, familia, vaso: v, d };
    });
    flechas = arbol.pasos.map((p, i) => {
      const x = (xDe(i, n) + xDe(i + 1, n)) / 2;
      const f = flecha3d('#5B667A', 0.07); capa.add(f);
      ponerFlecha(f, v3(x - 0.55, 0.55, 0), v3(x + 0.55, 0.55, 0));
      const t = rotulo(tls, p.mas, x, 1.65, { prio: 2, alto: 0.48 });
      return { f, t };
    });
    ecuacion = rotulo(tls, ' ', 0, 2.5, { prio: 3, alto: 0.62 });
    rep.configurar(arbol.pasos.map((p, i) => ({ t: p.mas, dur: 1.8 })), { texto: 'Formar', icono: IC.play });
    nota.textContent = arbol.nota || '';
    nota.hidden = !arbol.nota;
    sel = -1; vistos = -1;
    fin.decir('Pulse <b>Formar</b>: cada flecha es una reacción.');
    mostrar(0, 0);
    app.despertar(600);
  }
  // k: cuántos nodos hay formados (0 = solo el elemento); avance del que se está formando
  function mostrar(formados, avance) {
    nodos.forEach((q, i) => {
      const visible = i <= formados || (i === formados + 1 && avance > 0.55);
      q.g.visible = q.nombre.visible = q.familia.visible = visible;
      q.incognita.visible = !visible;
      if (q.vaso) q.vaso.g.visible = visible;
      q.g.scale.setScalar(i === formados + 1 && visible ? 0.6 + 0.4 * enTramo(avance, 0.55, 1) : 1);
    });
    flechas.forEach((q, i) => { const v = i < formados || (i === formados && avance > 0); q.f.visible = v; q.t.visible = v; });
    const n = formados + (avance > 0.55 ? 1 : 0);
    if (n !== vistos) { vistos = n; ver(Math.min(n, nodos.length - 1)); }
    const paso = Math.min(ecuaciones.length - 1, avance > 0 ? formados : formados - 1);
    escribir(tls, ecuacion, paso < 0 ? `Parte del elemento: ${nodos[0].d.tx}` : ecuaciones[paso]);
  }
  function ver(i) {
    const q = nodos[i];
    if (!q || !q.g.visible && i > vistos) return;
    sel = i;
    const d = q.d;
    if (!d.c) tablon.poner({ titulo: `<b>${d.tx}</b>`, nombres: null, meta: `${d.familia}: un elemento, todavía no es un compuesto.` });
    else {
      const enAgua = d.ph == null ? '' : d.seco ? 'no se disuelve: el repollo sigue morado' : `repollo morado: <b>${colorRepollo(d.ph).nombre}</b> (${d.ph < 6.5 ? 'ácido' : d.ph > 7.5 ? 'básico' : 'neutro'})`;
      // los iones van junto a la fórmula: en la línea de abajo la pizarra crecería y taparía el árbol
      const iones = d.geo.iones ? ` <span class="nom-cta">= ${textoIones(d.geo.iones)}</span>` : '';
      tablon.poner({ titulo: `<b>${d.tx}</b>${iones}`, nombres: d.c.nombres, meta: lineaMeta(d.c, null, enAgua) });
    }
  }
  poner();
  let pasoOido = -1;
  app.extra.vida = {
    elemento: () => el, via: () => via, ruta: () => arbol.ruta, pasos: () => arbol.pasos.length, sel: () => sel,
    formulas: () => arbol.nodos.map((x) => x.f), ecuaciones: () => ecuaciones,
    grande: () => !!grande, enfocar: (i) => enfocar(i), soltar: () => soltar(),
    t: () => rep.estado().t, fin: () => rep.estado().fin,
  };
  return {
    caja: () => caja,
    actualizar(dt, t) {
      clic.actualizar(dt, t);
      const e = rep.actualizar(dt);
      if (e.andando && e.paso !== pasoOido) sonido.tocar('enlace', { n: 1 + (e.paso % 3) });
      pasoOido = e.andando ? e.paso : -1;
      if (e.andando) soltar(); // al formar, se vuelve a ver el árbol
      mostrar(e.fin ? arbol.pasos.length : e.paso, e.fin || e.nuevo ? 0 : e.k);
      if (e.fin) fin.preguntar(arbol.ruta === 'metal' ? 'metal' : arbol.ruta === 'nometal' ? 'nometal' : 'hidrogeno');
      if (e.andando) app.despertar(200);
    },
    alPasar: (ray) => clic.alPasar(ray), alTocar: (ray) => clic.alTocar(ray),
    salir() { fin.quitar(); tablon.quitar(); quitarCapa(); clic.limpiar(); tl.salir(); },
  };
}
