// OA 20 · Proporciones en mol y en gramos: amoníaco, lluvia ácida y agua.
import * as THREE from 'three';
import { h, seccion, segmentado, boton, reproductor, carrusel, aviso, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, conPartes, taller, cajaDe, v3 } from './taller.js';
import { reordenar } from './reac_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { cifra, masaDeMol, molDeMasa, molAMol, masaAMasa, txFormula, txEcuacion, leerFormula } from './estequio_calc.js';
import { ECS, EJERCICIOS } from './estequio_datos.js';
import { rotulo, escribir, estacion, flecha, deslizador, tablaMasas, campoRespuesta, COLOR_FUERTE } from './estequio_comun.js';
import { reactor } from './reactor.js';

// r: columnas en x de cada molécula de reactante, p: de cada molécula de producto · cuenta: x de cada letrero de abajo
export const REACCIONES = [
  { id: 'amoniaco', n: 'Amoníaco', r: [-5.6, -4, -2.8, -1.6], p: [2.4, 4.4], cuenta: [-5.6, -2.8, 3.4], max: 56,
    nota: 'Con el amoníaco se hacen abonos; las plantas usan ese nitrógeno para formar proteínas. En la industria no reacciona todo de una vez; aquí se supone que sí.' },
  { id: 'sulfurico', n: 'Lluvia ácida', r: [-5, -2.4], p: [3.4], cuenta: [-5, -2.4, 3.4], max: 100,
    nota: 'El SO₃ del aire se une con el agua de las nubes y forma ácido sulfúrico: es parte de la lluvia ácida.' },
  { id: 'agua', n: 'Agua', r: [-5, -3.4, -1.8], p: [2.4, 4.4], cuenta: [-4.2, -1.8, 3.4], max: 10,
    nota: 'Al quemar hidrógeno se forma solo agua.' },
];
const FILAS = [2.7, 0.9, -0.9, -2.7];
const lados = (id) => ({ r: ECS[id].r, p: ECS[id].p });

// las cuentas de una reacción partiendo de g gramos del primer reactante
function enGramos(id, g) {
  const ec = ECS[id];
  const [f1] = ec.r[0], [f2] = ec.r[1], [fp] = ec.p[0];
  const n1 = molDeMasa(g, f1);
  return { f1, f2, fp, n1, n2: molAMol(ec, f1, n1, f2), np: molAMol(ec, f1, n1, fp), g2: masaAMasa(ec, f1, g, f2), gp: masaAMasa(ec, f1, g, fp) };
}

function carruselReacciones(app, st, alCambiar) {
  return carrusel(app, {
    etiqueta: 'Reacción', valor: st.id, unidad: 'reacciones', alCambiar: (id) => { st.id = id; alCambiar(); },
    items: REACCIONES.map((x) => ({ id: x.id, t: x.n, sub: txEcuacion(ECS[x.id]), mini: miniAtomos(Object.keys(leerFormula(ECS[x.id].p[0][0]))) })),
  });
}

function notaDe(app, st) {
  const info = REACCIONES.find((x) => x.id === st.id);
  const el = h('div', { class: 'psec', 'data-quedar': '' }, texto(info.nota, 'suave'));
  if (st.id === 'sulfurico') el.append(boton('Ver la atmósfera ›', () => app.irModo('cotidianas', 'atmosfera')));
  return el;
}

function enMol(app, fin, st) {
  return (tl, zona) => {
    let veces = 1, sub = null, tls = null, filas = [], listo = false, letreros = [];
    const rep = reproductor({ pasos: [{ t: 'Reaccionan', dur: 4 }], accion: { texto: 'Reaccionar', icono: IC.play } });
    const segVeces = segmentado([['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], '1', (v) => { veces = +v; armar(); });
    const car = carruselReacciones(app, st, () => armar());
    const claveTexto = h('p', { class: 'ptxt' });
    const tabla = tablaMasas();
    const nota = h('div', { 'data-quedar': '' });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('Los <b>coeficientes</b> de la ecuación dicen en qué proporción reaccionan las moléculas, y también los <b>mol</b>.'),
      h('div', { 'data-dock': '' }, car), h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Veces la receta'), segVeces), h('div', { 'data-dock': '' }, rep),
      claveTexto, estado, seccion('Las masas', tabla.el), nota);
    rotulo(tl, 'Cada molécula dibujada representa 1 mol', 0, 3.55);

    function armar() {
      if (sub) { liberarGrupo(app, sub); tls.salir(); }
      sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
      const info = REACCIONES.find((x) => x.id === st.id);
      filas = FILAS.slice(0, veces).map((y) => reordenar(tls.raiz, st.id, { r: info.r.map((x) => [x, y]), p: info.p.map((x) => [x, y]) }, 0.6));
      const { r, p } = lados(st.id);
      letreros = [...r, ...p].map(([f, c], i) => ({ f, c, esProducto: i >= r.length, l: rotulo(tls, ' ', info.cuenta[i], -3.65, { prio: 2 }) }));
      rotulo(tls, '+', (info.cuenta[0] + info.cuenta[1]) / 2, -3.65);
      rotulo(tls, '→', 0.45, -3.65, { prio: 2 });
      rotulo(tls, txEcuacion(ECS[st.id]), 0.45, 0, { prio: 1 });
      rep.reiniciar(); listo = false;
      nota.innerHTML = ''; nota.append(notaDe(app, st));
      const sr = r.map(([, c]) => c * veces), sp = p.map(([, c]) => c * veces);
      const antes = sr.reduce((a, x) => a + x, 0), despues = sp.reduce((a, x) => a + x, 0);
      claveTexto.innerHTML = `Los mol no siempre se conservan (${sr.join(' + ')} = ${antes} pasan a ser ${despues}). Los <b>átomos</b> y la <b>masa</b> sí.`;
      tabla.poner([...r, ...p].map(([f, c], i) => ({ lado: i < r.length ? 'r' : 'p', f, mol: c * veces, g: masaDeMol(c * veces, f) })));
      fin.decir(`Elija cuántas veces la receta y apriete <b>Reaccionar</b>.`);
    }
    armar();
    app.extra.vida = { parte: 'mol', reaccion: () => st.id, veces: () => veces, gramos: () => null, producto: () => ECS[st.id].p.reduce((a, [, c]) => a + c * veces, 0), t: () => rep.estado().t };
    return {
      dir: v3(0, 0.12, 1),
      caja: () => cajaDe(-7, -3.9, 7, 3.6),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const k = e.total ? e.t / e.total : 0;
        filas.forEach((f) => f.poner(k));
        letreros.forEach((x) => tls.escribir(x.l, `${x.esProducto && !e.fin ? '?' : x.c * veces} mol ${txFormula(x.f)}`));
        ponerTexto(estado, e.fin ? `Con ${veces} ${veces === 1 ? 'vez' : 'veces'} la receta se forman ${letreros.filter((x) => x.esProducto).map((x) => `${x.c * veces} mol de ${txFormula(x.f)}`).join(' y ')}.` : e.nuevo ? 'Todo listo para reaccionar.' : 'Los mismos átomos se reordenan.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('mol'); }
        if (!e.fin) listo = false;
      },
      salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); sub = null; } },
    };
  };
}

function enGramosParte(app, fin, st) {
  return (tl, zona) => {
    const Y1 = 1.4, Y2 = -1.5;
    let gramos = { amoniaco: 14, sulfurico: 40, agua: 4 }[st.id], listo = false, ultima = null, reacAntes = st.id;
    const rep = reproductor({ pasos: [{ t: 'Reaccionan', dur: 6 }], accion: { texto: 'Reaccionar', icono: IC.play } });
    const a = estacion(tl, -3, Y1, 'A', { bajo: false }), b = estacion(tl, 3, Y1, 'B'), c = estacion(tl, 3, Y2, 'C'), d = estacion(tl, -3, Y2, 'D');
    const f1 = flecha(tl, [-1.55, Y1, 0], [1.55, Y1, 0]);
    const f2 = flecha(tl, [3, 0.45, 0], [3, -0.6, 0]);
    const f3 = flecha(tl, [1.55, Y2, 0], [-1.55, Y2, 0]);
    rotulo(tl, '÷ masa molar', 0, Y1 + 0.55);
    const lCoef = rotulo(tl, ' ', 1.35, -0.1);
    rotulo(tl, '× masa molar', 0, Y2 - 0.6);
    const tit = rotulo(tl, ' ', 0, 2.85, { prio: 2, extra: COLOR_FUERTE });
    const otro = rotulo(tl, ' ', -2.55, -0.1, { prio: 2 });
    const suma = rotulo(tl, ' ', 0, -3, { prio: 2 });

    let hayRef = false;
    const graf = graficoVivo(app, { titulo: 'Producto que se forma', ejeX: 'gramos que reaccionan', ejeY: 'g de producto', x: [0, 56], y: [0, 70], unidad: 'g', decimales: 1, series: [{ nombre: 'Producto', color: '#1F8A4C' }], puedeExplorar: () => false });

    const car = carruselReacciones(app, st, () => { gramos = { amoniaco: 14, sulfurico: 40, agua: 4 }[st.id]; poner(); });
    let desl = null;
    const barraDesl = h('div', { 'data-dock': '' });
    const tabla = tablaMasas();
    const nota = h('div', { 'data-quedar': '' });
    const resp = campoRespuesta(EJERCICIOS.proporciones);
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('El camino para calcular: <b>gramos → mol → mol → gramos</b>. La proporción entre mol sale de los coeficientes.'),
      h('div', { 'data-dock': '' }, car), barraDesl, h('div', { 'data-dock': '' }, rep), estado,
      seccion('Las masas', tabla.el), seccion('Calcule usted', resp.el), nota);

    function armarDeslizador() {
      const info = REACCIONES.find((x) => x.id === st.id), { f1: f } = enGramos(st.id, 0);
      desl = deslizador({ etiqueta: `Gramos de ${txFormula(f)}`, min: 0, max: info.max, paso: 1, valor: gramos, texto: (v) => `${cifra(v, 0)} g`, alCambiar: (v) => { guardarAnterior(); gramos = v; rep.reiniciar(); preparar(); } });
      barraDesl.innerHTML = ''; barraDesl.append(...desl.childNodes);
    }
    // la prueba anterior queda punteada en el gráfico
    function guardarAnterior() {
      if (!ultima || ultima.g <= 0 || !ultima.hecha) return;
      graf.referencia([[0, 0], [ultima.g, ultima.p]]);
      ultima = null; hayRef = true;
    }
    function preparar() {
      const x = enGramos(st.id, gramos);
      graf.limpiar();
      listo = false;
      tabla.poner([{ lado: 'r', f: x.f1, mol: x.n1, g: gramos }, { lado: 'r', f: x.f2, mol: x.n2, g: x.g2 }, { lado: 'p', f: x.fp, mol: x.np, g: x.gp }]);
    }
    function poner() {
      const info = REACCIONES.find((x) => x.id === st.id), tope = enGramos(st.id, info.max);
      if (reacAntes !== st.id) { graf.referencia(null); ultima = null; hayRef = false; reacAntes = st.id; }
      graf.fijarRango([0, info.max], [0, Math.ceil(tope.gp / 10) * 10]);
      armarDeslizador();
      rep.reiniciar();
      preparar();
      escribir(tl, tit, txEcuacion(ECS[st.id]));
      const ec = ECS[st.id], c1 = ec.r[0][1], cp = ec.p[0][1];
      escribir(tl, lCoef, `× ${cp} ÷ ${c1}\nmol a mol`);
      nota.innerHTML = ''; nota.append(notaDe(app, st));
      fin.decir('Elija los gramos con el deslizador y apriete <b>Reaccionar</b>: siga el camino.');
    }
    poner();
    app.extra.vida = { parte: 'gramos', reaccion: () => st.id, veces: () => null, gramos: () => gramos, producto: () => enGramos(st.id, gramos).gp, t: () => rep.estado().t };
    return {
      dir: v3(0, 0.12, 1),
      caja: () => cajaDe(-5, -3.4, 5, 3.2),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        if (gramos <= 0 && (e.andando || e.t > 0)) { rep.reiniciar(); aviso('Ponga algo de reactivo.', 'alerta'); return; }
        const k = e.total ? e.t / e.total : 0;
        const x = enGramos(st.id, gramos);
        const n1 = txFormula(x.f1), np = txFormula(x.fp);
        a.poner(`${cifra(gramos)} g`, n1);
        b.poner(k >= 0.33 ? `${cifra(x.n1, 3)} mol` : '? mol', n1);
        c.poner(k >= 0.66 ? `${cifra(x.np, 3)} mol` : '? mol', np);
        d.poner(e.fin ? `${cifra(x.gp)} g` : '? g', np);
        f1.encender(e.andando && k < 0.33);
        f2.encender(e.andando && k >= 0.33 && k < 0.66);
        f3.encender(e.andando && k >= 0.66);
        a.encender(e.andando && k < 0.33); b.encender(e.andando && k >= 0.33 && k < 0.66); c.encender(e.andando && k >= 0.66);
        d.encender(e.fin);
        escribir(tl, otro, `Entran ${cifra(x.g2)} g de ${txFormula(x.f2)}`);
        escribir(tl, suma, `${cifra(gramos)} + ${cifra(x.g2)} → ${e.fin ? `${cifra(x.gp)} g` : '? g'}`);
        if (!e.nuevo) graf.poner(gramos * k, [x.gp * k]);
        graf.frase(hayRef ? 'Punteada: la prueba anterior. La proporción es la misma.' : 'Sale una recta desde el 0: el doble de reactante da el doble de producto.');
        ponerTexto(estado, gramos <= 0 ? 'Ponga algo de reactivo con el deslizador.' : e.fin ? `Con ${cifra(gramos, 0)} g de ${n1} se forman ${cifra(x.gp)} g de ${np}.` : e.nuevo ? 'Todo listo para reaccionar.' : 'Siga las flechas.');
        estado.hidden = false;
        if (e.fin) ultima = { g: gramos, p: x.gp, hecha: true };
        if (e.fin && !listo) { listo = true; fin.preguntar('recta'); }
        if (!e.fin) listo = false;
      },
      salir() { graf.quitar(); },
    };
  };
}

export function escenaProporciones(app, grupo) {
  app.limitarGiro(v3(0, 0.12, 1), 45);
  const fin = cierre(app, 'estequiometria/proporciones', [
    { id: 'mol', q: 'Para formar 8 mol de NH₃, ¿cuántos mol de H₂ se necesitan?', op: ['12 mol', '8 mol', '3 mol'], ok: 0,
      si: 'N₂ + 3 H₂ → 2 NH₃: por cada 2 mol de NH₃ se necesitan 3 mol de H₂.', no: 'Mire los coeficientes: 3 de H₂ por cada 2 de NH₃.' },
    { id: 'recta', q: 'Si pone el doble de gramos de reactante, ¿cuánto producto se forma?', op: ['El doble', 'Lo mismo', 'Dos gramos más'], ok: 0,
      si: 'La proporción no cambia: por eso el gráfico es una recta que parte en 0.', no: 'Cambie el deslizador y compare las dos líneas del gráfico.' },
  ]);
  const st = { id: 'amoniaco' };
  const esc = conPartes(app, grupo, [['mol', 'En mol', enMol(app, fin, st)], ['gramos', 'En gramos', enGramosParte(app, fin, st)], ['reactor', 'Reactor', reactor(app, fin, st)]], { titulo: 'Proporciones' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
