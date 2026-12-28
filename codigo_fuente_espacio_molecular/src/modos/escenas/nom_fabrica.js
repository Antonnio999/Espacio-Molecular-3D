// OA 19 · Fábrica: se juntan cationes y aniones hasta que la carga neta es 0. Los iones se acomodan (trocito de red,
// racimo o molécula), aparecen las fuerzas eléctricas y los tres nombres. Las reglas están en nomenclatura_calc.js.
import * as THREE from 'three';
import { h, seccion, boton, segmentado, interruptor, ponerTexto } from '../../ui.js';
import { EL } from '../../quimica.js';
import { crearLotes } from '../../lotes.js';
import { texto, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe, v3 } from './taller.js';
import { montar, molecula } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { txFormula } from './estequio_calc.js';
import {
  combinarIones, ionCation, ionAnion, CATIONES_FIJOS, CATIONES_VARIABLES, CATIONES_AVANZADOS, NO_METALES_POSITIVOS,
  ANIONES_SIMPLES, ANIONES_OXO, ErrorNomenclatura,
} from './nomenclatura_calc.js';
import { modelo, geoIon, esIonico, NOMBRE_FORMA } from './nom_geometria.js';
import { sonido } from '../../sonido.js';
import {
  dibujarIon, dibujarModelo, dibujarMolecula, rotuloCarga, medidorCarga, fuerza, tablonNombres, lineaMeta, tarjetaIon,
  leyendaCPK, textoCarga,
} from './nom_comun.js';

const TOPE = 8, Y_MODELO = -0.75;
const HALOGENOS = ['F', 'Cl', 'Br', 'I'];
const EXCEPCIONES = [
  ['H₂O', 'agua; IUPAC: oxidano'], ['NH₃', 'amoníaco; IUPAC: azano'], ['CH₄', 'metano'], ['PH₃', 'fosfina; IUPAC: fosfano'],
  ['SiH₄', 'silano (aquí el H queda con −1)'], ['H₂O₂', 'peróxido de hidrógeno: el O queda con −1 y no se simplifica'],
  ['OF₂', 'difluoruro de oxígeno: el O queda con +2, no es un óxido'], ['Hg₂Cl₂', 'el mercurio(I) va de a dos: Hg₂²⁺'],
];

export function escenaFabrica(app, grupo) {
  const caja = cajaDe(-7, -3.35, 7, 3.45);
  const tl = montar(app, grupo, caja, [0, 0.12, 1], 40);
  const fin = cierre(app, 'nomenclatura/fabrica', [
    { id: 'alumina', q: '¿Por qué el óxido de aluminio es Al₂O₃ y no AlO?', op: ['Para que la carga neta sea 0: 2 × (+3) + 3 × (−2)', 'Porque el aluminio pesa más que el oxígeno', 'Porque el oxígeno siempre va de a tres'], ok: 0,
      si: 'Se necesitan 2 Al³⁺ (+6) por cada 3 O²⁻ (−6).', no: 'Mire el medidor: ¿cuánto suma un Al³⁺ con un O²⁻?' },
    { id: 'ternario', q: 'Este compuesto tiene un ion de varios átomos. ¿Qué enlaces hay?', op: ['Iónico entre los iones y covalente dentro del ion', 'Solo enlaces iónicos', 'Solo enlaces covalentes'], ok: 0,
      si: 'Los átomos del ion comparten electrones y el ion completo se atrae con el de carga opuesta.', no: 'Mire las varillas, que son los enlaces covalentes: ¿dónde hay y dónde no?' },
  ], { unaVez: true });

  let idCat = 'Al3', idAn = 'O', nC = 1, nA = 1, estado = 'g', verFuerzas = false;
  let res = null, porque = '', sub = null, tls = null, reloj = 0, caen = [], crece = null;
  const lotes = crearLotes(app, tl.raiz);
  const tablon = tablonNombres(app);
  const medidor = medidorCarga(tl, 0, 2.35);

  /* ---------- panel: las dos bandejas de tarjetas ---------- */
  const tarjetas = [];
  const tarjeta = (lado, id) => {
    const ion = lado === 'cat' ? ionCation(id) : ionAnion(id);
    const b = tarjetaIon(ion, () => elegir(lado, id));
    tarjetas.push({ lado, id, b });
    return b;
  };
  const rejilla = (lado, ids) => h('div', { class: 'nom-rejilla' }, ...ids.map((id) => tarjeta(lado, id)));
  const variables = (o) => Object.entries(o).flatMap(([s, eos]) => eos.map((e) => `${s}${e}`));
  const bandejaCat = h('div', { 'data-quedar': '' },
    h('p', { class: 'nom-rot' }, 'Metales de carga fija'), rejilla('cat', CATIONES_FIJOS),
    h('p', { class: 'nom-rot' }, 'Metales de carga variable'), rejilla('cat', variables(CATIONES_VARIABLES)),
    h('p', { class: 'nom-rot' }, 'Hidrógeno y amonio'), rejilla('cat', ['H1', 'NH4']),
    h('details', { class: 'fe-mas' }, h('summary', {}, 'No metales (estado positivo)'), rejilla('cat', variables(NO_METALES_POSITIVOS))),
    h('details', { class: 'fe-mas' }, h('summary', {}, 'Avanzado: cromo y manganeso'), rejilla('cat', variables(CATIONES_AVANZADOS))));
  const bandejaAn = h('div', { 'data-quedar': '' },
    rejilla('an', ANIONES_SIMPLES),
    h('details', { class: 'fe-mas' }, h('summary', {}, 'Aniones con oxígeno'), rejilla('an', ANIONES_OXO)));

  const bCat = boton('', () => sumar('cat', 1)), bAn = boton('', () => sumar('an', 1));
  const bCompletar = boton('Completar solo', () => { if (res) { nC = res.nC; nA = res.nA; armar('todo'); } }, 'primario');
  const bMenos = boton('−1', () => quitarUno(), '', 'Quitar el último ion');
  const bVaciar = boton('Vaciar', () => { nC = 0; nA = 0; armar(); });
  const iFuerzas = interruptor('Fuerzas eléctricas', false, (v) => { verFuerzas = v; armar('quieto'); });
  const iOcultar = interruptor('Ocultar nombres', false, (v) => tablon.ocultar(v));
  const segEstado = segmentado([['g', 'Gas puro'], ['ac', 'Disuelto en agua']], 'g', (v) => { estado = v; armar('todo'); });
  const dockEstado = h('div', { 'data-dock': '' }, segEstado);
  const aviso = h('p', { class: 'nota-estado', role: 'status' });
  const masTexto = h('p', { class: 'ptxt suave' });
  const colores = h('div', { 'data-quedar': '' });
  let ultimoCat = 'cat';

  app.panel.append(
    texto('Elija un <b>catión</b> y un <b>anión</b> y sume hasta que la <b>carga neta sea 0</b>.'),
    h('div', { 'data-dock': '' }, bCat, bAn, bMenos, bCompletar, bVaciar),
    h('div', { 'data-dock': '' }, iFuerzas, iOcultar),
    dockEstado,
    aviso,
    seccion('Catión (+)', bandejaCat),
    seccion('Anión (−)', bandejaAn),
    seccion('Colores (CPK)', colores),
    h('details', { class: 'fe-mas', 'data-quedar': '' }, h('summary', {}, 'Excepciones'),
      h('ul', { class: 'plista' }, ...EXCEPCIONES.map(([f, t]) => h('li', {}, h('b', {}, f), `: ${t}`)))),
    h('details', { class: 'fe-mas', 'data-quedar': '' }, h('summary', {}, 'Ver más: IUPAC 2005'), masTexto),
    h('div', { 'data-quedar': '', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
      boton('Fuerzas eléctricas (8.°) ›', () => app.irModo('experimentos', 'electrica')), boton('Disolver y conducir ›', () => app.irModo('enlace', 'propiedades'))),
    texto('Modelo: los tamaños de los iones son aproximados. En las moléculas no hay iones: el número es el estado de oxidación, una forma de contar electrones.', 'suave'));

  /* ---------- acciones ---------- */
  function elegir(lado, id) {
    if (lado === 'cat') { if (idCat === id) return sumar('cat', 1); idCat = id; nC = 1; if (!nA) nA = 1; ultimoCat = 'cat'; }
    else { if (idAn === id) return sumar('an', 1); idAn = id; nA = 1; if (!nC) nC = 1; ultimoCat = 'an'; }
    estado = 'g'; segEstado.poner('g');
    armar('todo');
  }
  function sumar(lado, d) {
    if (lado === 'cat') { if (nC >= TOPE) return; nC += d; } else { if (nA >= TOPE) return; nA += d; }
    ultimoCat = lado; sonido.tocar('agarrar:soltar');
    armar(lado);
  }
  function quitarUno() {
    if (nC || nA) sonido.tocar('agarrar');
    if (ultimoCat === 'cat' && nC) nC--; else if (nA) nA--; else if (nC) nC--;
    armar();
  }

  const neta = () => nC * ionCation(idCat).carga + nA * ionAnion(idAn).carga;
  const completo = () => !!res && nC > 0 && nA > 0 && neta() === 0;

  /* ---------- dibujo ---------- */
  function atomosCargados(x) { // δ+ y δ− según la electronegatividad, sumando cada enlace
    const q = x.at.map(() => 0);
    for (const [i, j] of x.b) {
      const d = (EL[x.at[j][0]].en ?? 0) - (EL[x.at[i][0]].en ?? 0);
      if (Math.abs(d) < 0.4) continue;
      q[i] += d; q[j] -= d;
    }
    return q;
  }
  function deltas(mol, m, escala) {
    atomosCargados(m).forEach((q, i) => {
      if (Math.abs(q) < 0.39) return;
      const p = mol.userData.pos[i];
      const fuera = v3(p.x, p.y, 0); if (fuera.lengthSq() < 0.04) fuera.set(0, -1, 0); fuera.setLength(0.62 * escala);
      rotulo(tls, q > 0 ? 'δ+' : 'δ−', p.x + fuera.x, p.y + fuera.y, { z: p.z + 0.6 * escala, padre: mol, prio: 1, alto: 0.46, extra: q > 0 ? COLOR_ROJO : COLOR_FUERTE });
    });
  }
  // los iones sueltos mientras la carga no es 0: cationes arriba, aniones abajo
  function bandejas(cat, an) {
    const gc = geoIon(cat), ga = geoIon(an);
    const ancho = (g, n) => n * (g.R * 2 + 0.35);
    const escala = Math.min(1, 12.5 / Math.max(1, ancho(gc, nC), ancho(ga, nA)), 0.95 / Math.max(gc.R, ga.R));
    const fila = (g, ion, n, y, lado) => Array.from({ length: n }, (_, i) => {
      const o = dibujarIon(g, { escala, instanciar: true });
      const x = (i - (n - 1) / 2) * (g.R * 2 + 0.35) * escala;
      o.position.set(x, y, 0); tls.raiz.add(o);
      rotuloCarga(tls, ion.carga, 0, -(g.R * escala + 0.34), o, g.R * escala);
      return { o, x, y, R: g.R * escala, q: ion.carga, lado };
    });
    const c = fila(gc, cat, nC, 0.65, 'cat'), a = fila(ga, an, nA, -1.55, 'an');
    if (verFuerzas) {
      const de = (p) => v3(p.x, p.y, 0);
      for (let i = 0; i < Math.min(c.length, a.length, 4); i++) fuerza(tls.raiz, de(c[i]), de(a[i]), c[i].q, a[i].q, { rA: c[i].R, rB: a[i].R });
      for (const l of [c, a]) if (l.length > 1) fuerza(tls.raiz, de(l[0]), de(l[1]), l[0].q, l[1].q, { rA: l[0].R, rB: l[1].R });
    }
    return [...c, ...a];
  }
  // hidrácido en agua: HCl, HBr y HI se separan en H₃O⁺ y el anión; HF y H₂S quedan casi enteros
  function disuelto(an) {
    const g = new THREE.Group(); g.position.set(0, Y_MODELO, 0); tls.raiz.add(g);
    const aguas = [[-4.6, 1.2], [-4.2, -1.3], [4.6, 1.1], [4.3, -1.4], [0, 1.8], [0.2, -1.9]];
    aguas.forEach(([x, y], i) => { const w = molecula('h2o', 0.75, false); w.position.set(x, y, -0.4); w.rotation.z = i * 1.3; g.add(w); });
    if (['Cl', 'Br', 'I'].includes(an.s)) {
      const hidronio = dibujarMolecula({ at: [['O', 0, 0, 0], ['H', 0, 0.96, 0.2], ['H', -0.86, -0.45, 0.2], ['H', 0.86, -0.45, 0.2]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] }, { instanciar: true });
      hidronio.position.set(-1.7, 0, 0); g.add(hidronio);
      rotuloCarga(tls, 1, 0, -1.25, hidronio);
      const x = dibujarIon(geoIon(an), { instanciar: true }); x.position.set(1.7, 0, 0); g.add(x);
      rotuloCarga(tls, -1, 0, -(geoIon(an).R + 0.4), x);
      rotulo(tls, `H₃O⁺ y ${an.tx}: se separan en el agua`, 0, -2.3, { padre: g, prio: 2 });
    } else {
      const m = dibujarMolecula(modelo(res), { instanciar: true, escala: 1.15 }); g.add(m);
      rotulo(tls, `Casi todo el ${txFormula(res.c.formula)} queda entero en el agua`, 0, -2.3, { padre: g, prio: 2 });
    }
  }
  function compuesto() {
    let m = modelo(res);
    // con las fuerzas a la vista los iones se separan un poco: así se ven las flechas
    if (verFuerzas && m.tipo === 'iones') m = { ...m, iones: m.iones.map((i) => ({ ...i, x: i.x * 1.35, y: i.y * 1.35, z: i.z * 1.35 })) };
    const g = new THREE.Group(); g.position.set(0, Y_MODELO, 0); tls.raiz.add(g);
    // primero se mide a escala 1 y después se ajusta para que quepa
    const medir = () => {
      if (m.tipo === 'molecula') {
        const xs = m.at.map((a) => a[1]), ys = m.at.map((a) => a[2]);
        return [Math.max(...xs) - Math.min(...xs) + 1.2, Math.max(...ys) - Math.min(...ys) + 1.2];
      }
      const xs = m.iones.flatMap((i) => [i.x - i.geo.R, i.x + i.geo.R]), ys = m.iones.flatMap((i) => [i.y - i.geo.R, i.y + i.geo.R]);
      return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    };
    const [w, alto] = medir();
    const escala = Math.min(1.25, 12.5 / w, (m.tipo === 'molecula' ? 4 : 2.9) / alto); // los iones llevan su carga por fuera
    const d = dibujarModelo(tls, g, m, { escala, instanciar: true, cargas: true });
    if (m.tipo === 'molecula') {
      if (verFuerzas) deltas(d.g.userData.mol, m, escala);
      if (m.red) rotulo(tls, 'Trozo de una red: no son moléculas sueltas', 0, -2.3, { padre: g, prio: 2 });
      else if (verFuerzas) rotulo(tls, 'Comparten electrones: no hay iones', 0, -2.3, { padre: g, prio: 2 });
    } else {
      if (m.red) rotulo(tls, 'Trozo de la red: se repite en todas direcciones', 0, -2.3, { padre: g, prio: 2 });
      const poli = d.iones.find((i) => i.ion.poli);
      if (poli) rotulo(tls, `${poli.ion.tx}: unido por enlaces covalentes${poli.ion.tipo === 'oxo' ? ` (${NOMBRE_FORMA[geoIon(poli.ion).forma]})` : ''}`, 0, -2.3, { padre: g, prio: 2 });
      if (verFuerzas) {
        const pares = [];
        for (let i = 0; i < d.iones.length; i++) for (let j = i + 1; j < d.iones.length; j++) {
          const a = d.iones[i], b = d.iones[j], r = a.g.position.distanceTo(b.g.position);
          if (Math.abs(a.g.position.z - b.g.position.z) > 0.01 || (m.red && a.g.position.z < 0)) continue;
          pares.push({ a, b, r, atrae: a.q * b.q < 0 });
        }
        pares.sort((x, y) => x.r - y.r);
        const cerca = pares.filter((p) => p.atrae).slice(0, 5), iguales = pares.filter((p) => !p.atrae).slice(0, 2);
        for (const p of [...cerca, ...iguales]) fuerza(g, p.a.g.position, p.b.g.position, p.a.q, p.b.q, { rA: p.a.R, rB: p.b.R });
      }
    }
    return d.g;
  }

  // cambio: 'cat' o 'an' (cae ese ion), 'todo' (aparece el compuesto) o nada
  function armar(cambio) {
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    caen = []; crece = null;
    const cat = ionCation(idCat), an = ionAnion(idAn);
    res = null; porque = '';
    try { res = combinarIones(idCat, idAn, estado); } catch (e) { if (!(e instanceof ErrorNomenclatura)) throw e; porque = e.message; }
    const listo = completo();
    const hidracido = cat.s === 'H' && an.tipo === 'simple' && an.s !== 'N';
    if (!hidracido) estado = 'g';
    dockEstado.style.display = hidracido && listo ? '' : 'none';

    if (listo && hidracido && estado === 'ac') disuelto(an);
    else if (listo) { const g = compuesto(); if (cambio && cambio !== 'quieto') crece = g; }
    else {
      const todos = bandejas(cat, an);
      if (cambio === 'cat' || cambio === 'an') { const del = todos.filter((x) => x.lado === cambio).at(-1); if (del) caen = [del]; }
    }
    reloj = 0;

    const q = neta();
    medidor.poner(q, listo);
    // con el compuesto armado, la fórmula va en el tablero de abajo
    if (!listo) {
      const titulo = rotulo(tls, ' ', 0, -3.05, { prio: 3 });
      escribir(tls, titulo, porque ? 'Este compuesto no se forma' : !nC && !nA ? 'Bandeja vacía' : `${cat.tx} y ${an.tx}`);
    }
    pintarPanel(cat, an, q, listo);
    if (listo && res.c.formula === 'Al2O3') fin.preguntar('alumina');
    else if (listo && esIonico(res) && (cat.poli || an.poli)) fin.preguntar('ternario');
    else if (listo) fin.decir(`Se formó <b>${txFormula(res.c.formula)}</b>. Pruebe otra pareja de iones.`);
    else if (porque) fin.decir('Esa pareja no forma un compuesto estable. Elija otra.');
    else fin.decir('Sume iones hasta que la <b>carga neta sea 0</b>.');
    app.despertar(900);
  }

  function pintarPanel(cat, an, q, listo) {
    ponerTexto(bCat, `＋ ${cat.tx}`); ponerTexto(bAn, `＋ ${an.tx}`);
    bCompletar.disabled = !res || listo && nC === res.nC && nA === res.nA;
    bCat.disabled = nC >= TOPE; bAn.disabled = nA >= TOPE; bMenos.disabled = bVaciar.disabled = !nC && !nA;
    for (const t of tarjetas) t.b.setAttribute('aria-pressed', String(t.id === (t.lado === 'cat' ? idCat : idAn)));

    const simbolos = [...new Set([...Object.keys(cat.conteo), ...Object.keys(an.conteo)])];
    colores.replaceChildren(leyendaCPK(simbolos));

    let tipo = 'info', t;
    if (porque) { tipo = 'alerta'; t = porque; }
    else if (!nC && !nA) t = 'La bandeja está vacía: agregue iones.';
    else if (!listo) t = q === 0 ? 'Falta poner los dos tipos de ion.' : q > 0 ? `Sobra carga positiva (${textoCarga(q)}): agregue ${an.tx}.` : `Sobra carga negativa (${textoCarga(q)}): agregue ${cat.tx}.`;
    else {
      tipo = 'ok'; sonido.tocar('enlace:completa');
      t = nC === res.nC ? `✓ Carga neta 0: se forma ${txFormula(res.c.formula)}.` : `✓ Neutro. La fórmula usa la proporción más simple: ${txFormula(res.c.formula)} (${res.nC} : ${res.nA}).`;
    }
    aviso.dataset.tipo = tipo;
    aviso.innerHTML = `<span class="ne-ico" aria-hidden="true"></span><span class="ne-txt">${t}</span>`;

    const c = listo ? res.c : null;
    if (c) {
      tablon.poner({ titulo: `<b>${txFormula(c.formula)}</b>${estado === 'ac' ? ' (ac)' : ''}`, nombres: c.nombres, meta: lineaMeta(c, res, c.nota || notaDe(cat, an)) });
    } else tablon.poner({ titulo: porque ? 'No se forma' : `Carga neta <b>${q === 0 ? '0' : textoCarga(q)}</b>`, nombres: null, meta: porque || 'Los nombres aparecen cuando el compuesto queda neutro.', repite: !porque });

    masTexto.innerHTML = !c ? 'Forme primero un compuesto.' : c.nombres.iupac2005 ? `IUPAC 2005: <b>${c.nombres.iupac2005}</b>. Las columnas de arriba usan la forma escolar, que es la más común en los textos.`
      : c.nombres.iupac ? `Nombre IUPAC propio: <b>${c.nombres.iupac}</b>.`
        : c.familia.startsWith('oxosal') ? 'La IUPAC 2005 nombra el anión como <b>tetraoxidosulfato</b>, con “oxido” en vez de “oxo”.'
          : 'En este compuesto el nombre sistemático ya es el recomendado por la IUPAC. La IUPAC también acepta el de Stock.';
  }
  const notaDe = (cat, an) => (an.tipo === 'oxido' && !cat.metal && HALOGENOS.includes(cat.s) ? 'Muchos óxidos de halógenos son inestables o no se han aislado: sirven para nombrar.'
    : res && res.c.formula === 'NO2' ? 'En la realidad también se une de a dos (N₂O₄).' : res && res.c.formula === 'P2O5' ? 'La molécula real es P₄O₁₀.'
      : res && res.c.formula === 'SiO2' ? 'Es la arena: una red, no moléculas.' : '');

  armar();
  // un ion de aluminio y uno de óxido, todavía sin completar el compuesto
  app.ganchos.sueltos = () => { idCat = 'Al3'; idAn = 'O'; nC = nA = 1; estado = 'g'; segEstado.poner('g'); ultimoCat = 'cat'; armar(); };
  // desde el buscador: un compuesto ya completo
  app.ganchos.compuesto = (cat, an) => {
    idCat = cat; idAn = an; nC = nA = 1; estado = 'g'; segEstado.poner('g'); ultimoCat = 'cat'; armar();
    if (res) { nC = res.nC; nA = res.nA; armar('todo'); }
  };
  app.extra.vida = {
    cat: () => idCat, an: () => idAn, nC: () => nC, nA: () => nA, neta: () => neta(), listo: () => completo(),
    formula: () => (completo() ? res.c.formula : ''), porque: () => porque, estado: () => estado, fuerzas: () => verFuerzas,
    nombres: () => (completo() ? res.c.nombres : null),
  };

  return {
    caja: () => caja,
    actualizar(dt) {
      if (reloj > 1) return;
      reloj += Math.min(dt, 1 / 20);
      const k = Math.min(1, reloj / 0.55), s = k * k * (3 - 2 * k);
      for (const x of caen) x.o.position.y = x.y + 2.6 * (1 - s);
      if (crece) crece.scale.setScalar(0.7 + 0.3 * s);
    },
    salir() { fin.quitar(); tablon.quitar(); if (sub) { liberarGrupo(app, sub); tls.salir(); } lotes.quitar(); tl.salir(); },
  };
}
