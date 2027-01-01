// D4 · Fábrica de agua y amoníaco (1.7.0, OA 20). Un reactor transparente con dos entradas: se elige cuánto entra de cada gas y se hace avanzar la
// reacción hacia adelante y hacia atrás. Frena sola cuando se acaba el primero; el otro queda con aro. Las moléculas, las barras y la ecuación salen
// del mismo instante (reactor_calc.js). Usa el kit de 1.° medio (kit_*.js).
import * as THREE from 'three';
import { h, seccion, segmentado, boton, reproductor, ponerTexto, panelDerecho, quitarPanelDer, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { cajaDe, esAlta, esBaja, v3 } from './taller.js';
import { enTramo } from './reac_comun.js';
import { especie } from './reac_datos.js';
import { txFormula } from './estequio_calc.js';
import { vidrio } from './util.js';
import { torno, juntar, juntarTonos, cajita, manga, matMetal } from '../../piezas.js';
import { LIVIANO } from '../../dispositivo.js';
import { nivelMovimiento } from '../../accesibilidad.js';
import { sonido } from '../../sonido.js';
import { FABRICA, VECES_MAX, UNIDADES, ecuacionDe, fabricar, medir, gramosDe, dice, lugaresDe, repartir } from './reactor_calc.js';
import { diorama, crearCapas, botonCapas } from './kit_diorama.js';
import { escala, tablero, perilla, cantidades, grande, MEDIR } from './kit_medidor.js';
import { emisor } from './kit_emisor.js';
import { lupa, anchoDe } from './kit_lupa.js';
import { consecuencia, notaDeError } from './kit_errores.js';
import { tableroRetos, RETO } from './kit_retos.js';
import { REACTOR } from './retos_m1.js';
import { ponerAvisoModelo } from '../../avisos_modelo.js';

const DUR = 1.3, X = -1.95, BARRAS = [1.35, 2.45, 3.55], ALTO = 2.35; // DUR: segundos de cada vez que ocurre la reacción
const GAS = { N2: ['nitrógeno', '#3E63C9'], H2: ['hidrógeno', '#8593A8'], O2: ['oxígeno', '#D0402F'], NH3: ['amoníaco', '#1F8F86'], H2O: ['agua', '#4C9BE0'] };

// Regla 4: el error se ve en el reactor, en las barras y en la lupa
export const ERRORES = {
  'mitad-y-mitad': { nombre: 'Mitad y mitad no es la receta', efecto: (e) => e.montar({ id: 'amoniaco', a: 6, b: 6 }), seVe: 'Entraron igual de cada uno y quedan moléculas con aro.', explica: 'Los números de la ecuación dicen cuántas de cada una se necesitan: uno de los dos se acaba antes.', corrige: 'Cambie una cantidad hasta que no sobre nada.' },
  'se-suman': { nombre: 'Las moléculas no se suman', efecto: (e) => e.montar({ id: 'amoniaco', a: 1, b: 3 }), seVe: 'Entran 4 moléculas y salen 2, pero la masa total no cambia.', explica: 'Los átomos se reagrupan en otras moléculas. Hay menos moléculas, con los mismos átomos.', corrige: 'Cuente los átomos de cada lado en la lupa.' },
};

/** Los lugares de la lupa para toda la reacción: cada molécula sabe en qué turno reacciona. La forma es la que pide kit_lupa.js (receta.plan) */
export function plano(id, a, b, r) {
  const { lugares, espacio, ancho } = lugaresDe(a + b), R = repartir(id, a, b, lugares), { k, c } = FABRICA[id], { max } = fabricar(id, a, b);
  const esc = Math.min((espacio * r) / 2.1, ...k.map((q) => ((ancho - 0.02) * r) / (anchoDe(q)[0] + anchoDe(q)[1])));
  const grupo = (lista) => {
    const at = [], en = [], mol = [];
    for (const { k: q, lugar, turno } of lista) {
      const e = especie(q), base = at.length, [iz, de] = anchoDe(q), m = [1, 2, 3].map((d) => e.at.reduce((s, x) => s + x[d], 0) / e.at.length), cx = lugares[lugar][0] * r + ((iz - de) / 2) * esc, cy = lugares[lugar][1] * r;
      mol.push({ k: q, base, n: e.at.length, cx, cy, w: ((iz + de) / 2) * esc, turno });
      for (const [s, x, y, z] of e.at) at.push({ s, x: cx + (x - m[0]) * esc, y: cy + (y - m[1]) * esc, z: (z - m[2]) * esc, cx, cy, turno });
      for (const [i, j, orden] of e.b) en.push([base + i, base + j, orden]);
    }
    return { at, en, mol };
  };
  const entran = R.entran.map((q) => ({ k: k[q.i], lugar: q.lugar, turno: q.turno }));
  return { esc, fila: espacio * r, turnos: max, grupos: [grupo(entran), grupo([...R.salen.map((q) => ({ ...q, k: k[2] })), ...entran.filter((q) => q.turno === null)])] };
}

export function reactor(app, fin, st) {
  return (tl, zona) => {
    ponerAvisoModelo(app, 'estequiometria/proporciones#reactor');
    const g = new THREE.Group(); tl.raiz.add(g);
    let id = st.id === 'agua' ? 'agua' : 'amoniaco', [a, b] = FABRICA[id].parte, e, unidad = 'moleculas', pred = null, predijo = null, listo = false, freno = false, suena = -1;
    const F = (i) => FABRICA[id].f[i], f = (i) => txFormula(F(i)), sobra = (i) => `sobra${e.sobra[i] === 1 ? '' : 'n'} ${e.sobra[i]} ${f(i)}`, pista = { lupa: false, ec: false };

    /* ---------- el reactor, sus dos cilindros de gas y las barras ---------- */
    const S = LIVIANO ? 18 : 28;
    diorama(tl, { ancho: 8.6, fondo: 2.5, capas: [[0.16, '#DDE2E8'], [0.3, '#8C97A8']], apoyos: [[X, 0, 1.1, 1.1], [X - 1.75, 0, 0.5, 0.5], [X + 1.75, 0, 0.5, 0.5]], padre: g });
    const tubo = (s) => manga([[s * 1.75, 2, 0], [s * 1.75, 2.62, 0], [s * 1.35, 3, 0], [s * 0.72, 3, 0], [s * 0.45, 2.78, 0], [s * 0.45, 2.5, 0]], 0.075, LIVIANO ? 6 : 8, LIVIANO ? 14 : 22);
    tl.malla(tl.guardar(juntar([[torno([[0, 0], [1.08, 0], [1.08, 0.14], [1, 0.2], [0, 0.2]], S)], [torno([[0, 2.42], [1, 2.42], [1.08, 2.48], [1.08, 2.6], [0.6, 2.74], [0, 2.78]], S)], [tubo(-1)], [tubo(1)],
      ...[-1.75, 1.75].flatMap((x) => [[torno([[0.13, 1.74], [0.13, 2.02], [0, 2.02]], 10), [x, 0, 0]], [torno([[0, 0], [0.19, 0], [0.19, 0.07], [0, 0.07]], 10), [x, 1.9, 0.12], [Math.PI / 2, 0, 0]]]),
      ...[0, 1, 2, 3].map((i) => [new THREE.CylinderGeometry(0.045, 0.045, 2.3, 6), [Math.cos(0.8 + i * 1.571) * 1.01, 1.3, Math.sin(0.8 + i * 1.571) * 1.01]])])), matMetal(tl), X, 0, 0, g);
    const geoC = tl.guardar(torno([[0, 0.02], [0.4, 0.02], [0.45, 0.08], [0.45, 1.34], [0.39, 1.58], [0.15, 1.76], [0, 1.78]], LIVIANO ? 14 : 22)), tono = [0, 1, 2].map(() => tl.mat({ roughness: 0.42 }));
    [-1.75, 1.75].forEach((x, i) => tl.malla(geoC, tono[i], X + x, 0, 0, g));
    const vid = tl.guardar(vidrio()); vid.opacity = 0.2; tl.malla(tl.guardar(new THREE.CylinderGeometry(0.95, 0.95, 2.24, S, 1, true)), vid, X, 1.31, 0, g).renderOrder = 4;
    const liq = tl.mat({ transparent: true, opacity: 0.5, roughness: 0.06, depthWrite: false }), charco = tl.malla(tl.guardar(new THREE.CylinderGeometry(0.9, 0.9, 1, S).translate(0, 0.5, 0)), liq, X, 0.2, 0, g); charco.renderOrder = 2;
    const gas = emisor(tl, { forma: 'burbujas', max: LIVIANO ? 44 : 90, x: X, y: 0.35, ancho: 0.76, r: 0.045, tono: '#8FA3C4', semilla: 4, padre: g, camino: (o, q, c) => [o.x + 0.06 * Math.sin(6.283 * q + o.va), 0.08 + 1.85 * ((o.f2 + o.f) % 1) + 0.08 * Math.sin(6.283 * q + 2 * o.va), o.z, c.r * (0.8 + 0.4 * o.f2)] });
    // el destello del agua: uno corto por vez, suave, y nunca con «Necesito calma» ni «Movimiento suave»
    const luz = tl.basico({ color: '#FFD88A', transparent: true, opacity: 0, depthWrite: false }), destello = tl.malla(tl.guardar(new THREE.SphereGeometry(0.72, 16, 10)), luz, X, 1.35, 0, g); destello.renderOrder = 3; destello.visible = false;
    tl.malla(tl.guardar(juntarTonos(BARRAS.flatMap((x) => [[[cajita(0.66, ALTO + 0.2, 0.1, 0.04), [x, ALTO / 2 + 0.1, 0]], '#F6F4EE'], [[cajita(0.86, 0.1, 0.5, 0.04), [x, 0.05, 0.02]], '#3A4558'], ...[1, 2, 3, 4].map((q) => [[new THREE.BoxGeometry(0.6, 0.02, 0.02), [x, 0.12 + (ALTO * q) / 4, 0.052]], '#A9B3C2'])]))), tl.mat({ vertexColors: true, roughness: 0.6 }), 0, 0, 0, g);
    const geoB = tl.guardar(new THREE.BoxGeometry(0.42, 1, 0.12).translate(0, 0.5, 0)), barras = BARRAS.map((x, i) => tl.malla(geoB, tono[i], x, 0.12, 0.07, g));
    const anillo = tl.malla(tl.guardar(new THREE.TorusGeometry(0.5, 0.05, LIVIANO ? 4 : 6, LIVIANO ? 24 : 36).rotateX(Math.PI / 2)), tl.mat({ color: '#A8480A', roughness: 0.4 }), 0, 0.14, 0.1, g); // el que sobra

    const lC = [-1.75, 1.75].map((x) => tl.cartel(' ', 0.44, X + x, -0.62, 1.2, {}, g)), lB = BARRAS.map((x) => tl.cartel(' ', 0.44, x, -0.62, 1.2, {}, g)), lN = BARRAS.map((x) => tl.cartel(' ', 0.46, x, 3, 0.2, { color: '#17202E', contorno: '#F7F9FC', fijo: true }, g)) /* van sobre la barra clara: letra oscura en todos los temas */, tId = tl.cartel('Modelo ideal', 0.42, X, -1.25, 1.2, {}, g), tUn = tl.cartel(' ', 0.42, BARRAS[1], -1.25, 1.2, {}, g);

    /* ---------- medidores ---------- */
    const medidores = [0, 1, 2].map(() => escala(tl, { nombre: 'mol', unidad: 'mol', min: 0, max: 18, alto: 0.01, padre: g })).concat(escala(tl, { nombre: 'Masa total', unidad: 'g', min: 0, max: 216, alto: 0.01, padre: g }));
    medidores.forEach((m) => { m.g.visible = false; }); // las barras ya están dibujadas: aquí van los números

    /* ---------- lupa, letreros y encuadre ---------- */
    const L = lupa(tl, { r: 3, desde: [0, 0, 0], caras: LIVIANO ? [9, 6, 7, 5] : [14, 9, 10, 7] });
    const tLupa = tl.cartel('Dentro del reactor', 0.46, 0, 0, 0), tCuenta = tl.cartel('Hay', 0.46, 0, 0, 0), tEc = tl.cartel(' ', 0.5, 0, 0, 0);
    for (const s of [...lC, ...lB, ...lN, tId, tUn, tLupa, tCuenta, tEc]) { s.userData.minPx = 22.6; s.userData.agranda = 2.6; }
    let alta = null, baja = false, soloLupa = false;
    const caja = () => {
      const l = pista.lupa, bajo = baja ? 0.5 : 0; // acostado, la letra ocupa más de la escena
      if (soloLupa) return alta ? cajaDe(-3.4, 0.6, 3.4, 7.75, 0.6) : cajaDe(0.8, -3.95 - bajo, 7.6, 3.95, 0.6);
      if (alta) return l ? cajaDe(-4.35, -5.6, 4.35, 7.7, 1.2) : cajaDe(-4.35, -5.7, 4.35, 0.1, 1.2);
      return l ? cajaDe(-9, -4.2 - bajo, 7.6, 3.95, 1.2) : cajaDe(-9, -4.2, 0, 0.7, 1.3);
    };
    function colocar() {
      const q = esAlta(app), p = !q && esBaja(app); if (q === alta && p === baja) return;
      const primera = alta === null; alta = q; baja = p; g.position.set(q ? 0 : -4.5, q ? -3.9 : -2.7, 0);
      const lx = q ? 0 : 4.2, ly = q ? 4.1 : 0.15, abajo = ly - (q ? 2.95 : 3.1);
      L.mover(lx, ly, q ? 0.95 : 1); L.g.position.z = 1.8; L.desde([g.position.x + X, g.position.y + 1.3, 0.6]);
      tLupa.position.set(lx, ly + 3.4, 1.8); tCuenta.position.set(lx, q ? ly + 3.2 : abajo - 0.3, 1.8); tEc.position.set(lx, abajo - (q ? 0.3 : p ? 1.3 : 0.85), 1.8); ver();
      if (!primera) app.cambiarEncuadre(caja());
    }
    const capas = crearCapas({ alCambiar(v) { const fue = pista.lupa; pista.lupa = v.lupa; pista.ec = v.ecuacion; ver(); if (fue !== v.lupa && alta !== null) app.cambiarEncuadre(caja()); } });
    function ver() { L.ver(pista.lupa); tLupa.visible = pista.lupa && !alta; tCuenta.visible = pista.lupa; tEc.visible = pista.ec; ecH.hidden = !pista.ec; tUn.visible = !(pista.lupa && (alta || baja)); }

    /* ---------- controles ---------- */
    const rep = reproductor({ accion: { texto: 'Reaccionar', icono: IC.play } });
    const pinta = (v, i) => `${medir(id, i, v * FABRICA[id].c[i], unidad)} ${unidad === 'moleculas' ? f(i) : UNIDADES[unidad]}`;
    const kp = [0, 1].map((i) => perilla({ etiqueta: ' ', nombre: `Gas ${i + 1}`, min: 1, max: VECES_MAX, paso: 1, valor: 1, texto: (v) => pinta(v, i), menos: 'Menos', mas: 'Más', alCambiar: (v) => { if (i) b = v * FABRICA[id].c[1]; else a = v * FABRICA[id].c[0]; cargar(); capas.avanzar(1); } }));
    const avance = perilla({ etiqueta: 'Avance', nombre: 'Avance de la reacción', min: 0, max: VECES_MAX, paso: 0.05, salto: 1, valor: 0, texto: (v) => { const n = Math.floor(v + 1e-9); return `${n} ${n === 1 ? 'vez' : 'veces'}`; }, menos: 'Volver una vez atrás', mas: 'Avanzar una vez', alCambiar: (v) => { freno = v > e.max + 1e-9; rep.fijar(Math.min(v, e.max) * DUR); capas.avanzar(v >= e.max ? 2 : 1); app.despertar(); } });
    const segR = segmentado(Object.entries(FABRICA).map(([k, v]) => [k, v.n]), id, (v) => { [a, b] = FABRICA[v].parte; elegir(v); capas.avanzar(1); });
    const segU = segmentado([['moleculas', 'Moléculas'], ['mol', 'Mol'], ['gramos', 'Gramos']], unidad, (v) => { unidad = v; kp.forEach((p) => p.poner(p.valor())); app.despertar(); });
    const casaP = h('span', { class: 'rx-p' }), C = cantidades(kp, 'Lo que entra', ['Fabricar', segR, true]);
    C.el.classList.add('rx-par');
    const alojar = () => { if (app.compacto()) avance.alojar(app); else C.el.append(avance.el); };
    const estado = h('p', { class: 'ptxt' }), ecH = h('p', { class: 'ptxt km-ec' }), porque = boton('¿Por qué sobró?', () => contar({ k: FABRICA[id].k[1 - e.limita], marca: 'sobra' }));
    const esc = { errores: ERRORES, montar, foto: () => ({ id, a, b, x: +e.van.toFixed(3), hay: e.hay, barras: barras.map((m) => +m.scale.y.toFixed(3)), liquido: +charco.scale.y.toFixed(3), marcadas: e.fin ? e.sobra[0] + e.sobra[1] : 0 }) }, nota = notaDeError(esc);
    const notaCasa = h('div', {}, nota.el), casaM = h('div', { class: 'consigna km-casa' }), tab = tablero(medidores, 'Modelo ideal: reacciona todo lo que puede. Cada molécula dibujada vale 1 mol.'), num = grande(app, 'En el reactor');
    tab.classList.add('dos'); casaM.append(tab); app.centro.append(casaM);
    zona.append(
      texto('Dos gases entran a un <b>reactor</b> y se forma otra sustancia, que se enfría y se junta abajo. ¿Cuánto de cada uno hay que poner para que no sobre nada?'),
      h('div', { 'data-dock': '', 'data-junto': '' }, h('span', { class: 'dk-t' }, 'Predigo que sobra'), casaP), h('div', { 'data-dock': '' }, rep), h('div', { 'data-dock': '', 'data-guarda': '' }, h('span', { class: 'dk-t' }, 'Medir en'), segU), h('div', { 'data-dock': '', 'data-guarda': '' }, botonCapas(capas, 'el reactor')),
      estado, porque, notaCasa, ecH,
      texto('Mueva <b>Avance</b> hacia los dos lados: los átomos son siempre los mismos. Cuando un gas se acaba, la reacción se detiene: ese es el <b>reactivo limitante</b>.'),
      seccion('En una fábrica de verdad', texto('La mezcla no se convierte toda. El amoníaco necesita mucha presión, calor y un <b>catalizador</b> de hierro, y los gases que sobran se vuelven a usar.', 'suave'), h('p', { class: 'ptxt', 'data-tipo': 'alerta' /* «Interrogar» no la tapa */ }, 'El hidrógeno con oxígeno arde de golpe: nunca se prueba en clases.')));

    /* ---------- lo que se hace ---------- */
    const rotula = (el, t) => { ponerTexto(el.firstChild, t); el.setAttribute('aria-label', t); };
    function elegir(nueva) {
      id = nueva; st.id = nueva; segR.poner(id);
      [0, 1, 2].forEach((i) => { tono[i].color.set(GAS[F(i)][1]); rotula(medidores[i].el, f(i)); tl.escribir(lB[i], f(i)); if (i < 2) { tl.escribir(lC[i], f(i)); rotula(kp[i].el, f(i)); kp[i].el.querySelector('input').setAttribute('aria-label', `Cuánto ${GAS[F(i)][0]} entra`); } });
      liq.color.set(GAS[F(2)][1]); tl.escribir(tEc, ecuacionDe(id)); cargar();
    }
    function cargar() {
      const { c, k } = FABRICA[id]; e = fabricar(id, a, b, 0); pred = null; freno = false; listo = false; suena = -1;
      const s = segmentado([['0', f(0)], ['1', f(1)], ['nada', 'Nada']], null, (v) => { pred = v; app.despertar(); }); s.setAttribute('aria-label', 'Predigo que sobra'); casaP.replaceChildren(s);
      rep.configurar(Array.from({ length: e.max }, (_, i) => ({ t: `Vez ${i + 1}`, dur: DUR }))); rep.querySelector('.rp-pasos').hidden = true; // el avance ya se ve en su perilla
      kp[0].poner(a / c[0]); kp[1].poner(b / c[1]); avance.tope(e.tope);
      const sobran = [0, 1].map((i) => [k[i], e.sobra[i]]).filter((q) => q[1]);
      L.receta({ antes: [[k[0], a], [k[1], b]], despues: [[k[2], e.final[2]], ...sobran], marcas: { despues: sobran.map((q) => [...q, 'sobra']) }, velo: sobran.length > 0, plan: plano(id, a, b, 3) });
      app.ficha.ocultar(); app.despertar();
      const pie = esAlta(app); fin.decir(pie ? '' : `<b>Entran ${dice(id, [a, b, 0])}.</b> Prediga qué va a sobrar y apriete <b>Reaccionar</b>.`); if (pie) app.anuncio.quitarGuia(); // de pie, el número grande ya dice qué entra: sin la frase, la escena gana 60 px
    }
    /** deja el reactor como lo pide un reto o un error, ya terminado */
    function montar({ id: q = id, a: m, b: n }) { a = m; b = n; elegir(q); capas.avanzar(2); rep.fijar(e.max * DUR); L.poner(1); }
    /** qué molécula es y por qué está así */
    function contar(q) {
      if (!q || !q.k) { app.ficha.ocultar(); return; }
      const i = FABRICA[id].k.indexOf(q.k), c = FABRICA[id].c;
      app.ficha.mostrar({ titulo: `${f(i)}${q.marca ? ' · sobra' : ''}`, html: `<p>Es <b>${GAS[F(i)][0]}</b>.</p><p>${i === 2 ? 'Se formó con los átomos de las moléculas que reaccionaron.' : q.marca ? `Está igual que al empezar: se acabó el ${GAS[F(1 - i)][0]} y no le quedó con quién reaccionar.` : `Cada vez reaccionan ${c[0]} ${f(0)} con ${c[1]} ${f(1)}.`}</p>` });
    }

    /* ---------- retos ---------- */
    let retos = null;
    const casaR = h('div', {}), pd = panelDerecho(app, 'Retos', { corto: 'Retos', clase: 'pd-retos', icono: RETO, alCambiar(si) { if (si && app.compacto()) app.anuncio.quitarAviso(); if (si && !retos) abrirRetos(); } });
    pd.cuerpo.append(casaR); casaR.append(boton('Hacer un reto', () => { abrirRetos(); const q = casaR.querySelector('.kr-q'); if (q) q.focus(); }, 'primario'));
    function abrirRetos() {
      retos = tableroRetos(app, { retos: REACTOR, estado: () => ({ id, a, b, fin: e.fin }), verEnEscena(r, v, res) {
        if (app.compacto()) app.abrirHoja(false);
        if (!res.bien && ERRORES[v.error]) consecuencia(esc, v.error); else montar(v.ver);
      } });
      casaR.replaceChildren(retos.el);
    }

    /* ---------- celular: «Medir» e «Info» ---------- */
    const verLupa = (si) => { soloLupa = si; if (si) capas.avanzar(2); if (alta === null) colocar(); app.encuadrarLibre(caja(), v3(0, 0.12, 1), 1.04, { suave: true }); };
    app.atomos.poner({ titulo: 'Medir', nombre: 'Medir', icono: MEDIR, sinBarra: true, piezas: [[C.el, C.casa], [tab, casaM], [nota.el, notaCasa]], alAcomodar: alojar, info: { titulo: 'Ver la lupa de cerca con la ecuación', alTocar: () => { app.cerrarHojas(); verLupa(!soloLupa); } } });
    alojar(); elegir(id); colocar(); capas.avisar(); ver();

    app.extra.vida = {
      parte: 'reactor', reaccion: () => id, veces: () => e.van, gramos: () => null, producto: () => e.hay[2], t: () => rep.estado().t, estado: () => e, unidad: () => unidad, predijo: () => predijo,
      capas, foto: esc.foto, montar, errar: (q) => consecuencia(esc, q), retos: () => retos, lupa: L, emisores: () => [gas], destello: () => (destello.visible ? luz.opacity : 0),
    };

    return {
      caja, dir: v3(0, 0.12, 1),
      alPasar(ray) { const q = L.quien(ray); return q && q.k ? 'pointer' : false; },
      alTocar(ray) { const q = L.quien(ray); contar(q); return !!(q && q.k); },
      actualizar(dt) {
        dt = Math.min(dt, 1 / 20); colocar();
        const s = rep.actualizar(dt), x = s.t / DUR, { c } = FABRICA[id];
        if (s.andando) { capas.avanzar(1); freno = false; }
        if (s.nuevo) predijo = null; else if (predijo === null) predijo = pred;
        e = fabricar(id, a, b, x); if (Math.abs(avance.valor() - e.van) > 0.02) avance.poner(e.van);
        const parte = e.van - e.hechas, sig = fabricar(id, a, b, e.hechas + 1).hay, va = enTramo(parte, 0.3, 1), hay = e.hay.map((n, i) => n + (sig[i] - n) * va); // entre una vez y la otra, las barras se deslizan
        L.poner(e.van / e.max); L.mirar(app.camera);
        const W = [a, b, e.final[2]].map((n, i) => medir(id, i, n, unidad)), tope = Math.max(...W), quien = e.fin && e.limita !== null ? 1 - e.limita : -1;
        barras.forEach((m, i) => { const y = Math.max(0.01, (ALTO * medir(id, i, 1, unidad) * hay[i]) / tope); m.scale.y = y; lN[i].position.y = y + 0.5; tl.escribir(lN[i], `${medir(id, i, e.hay[i], unidad)}${unidad === 'gramos' ? ' g' : ''}${i !== quien || app.compacto() ? '' /* en el celular lo dicen el aro, la lupa y el título */ : e.sobra[i] === 1 ? ' sobra' : ' sobran'}`); });
        anillo.visible = quien >= 0; if (quien >= 0) anillo.position.x = BARRAS[quien];
        charco.scale.y = Math.max(0.01, (1.5 * hay[2]) / (2 * VECES_MAX)); charco.visible = hay[2] > 0.05;
        gas.vivir(s.andando ? dt : 0, (hay[0] + hay[1]) / (VECES_MAX * (c[0] + c[1])));
        const brillo = s.andando && id === 'agua' && nivelMovimiento() === 2 ? 0.42 * enTramo(parte, 0.3, 0.42) * (1 - enTramo(parte, 0.42, 0.72)) : 0; luz.opacity = brillo; destello.visible = brillo > 0.01;
        if (s.andando && e.hechas !== suena) { if (e.hechas > 0) sonido.tocar('choque'); suena = e.hechas; }
        tl.escribir(tUn, `En ${unidad === 'moleculas' ? 'moléculas' : unidad}`); tl.escribir(tCuenta, quien >= 0 ? `S${sobra(quien).slice(1)}` : `Hay ${dice(id, e.hay)}`);

        [0, 1, 2].forEach((i) => { medidores[i].poner(e.hay[i]); medidores[i].decir(`${medir(id, i, e.hay[i], 'gramos')} g${i === quien ? ' · sobra' : e.fin && i < 2 ? ' · se acabó' : ''}`); });
        medidores[3].poner(Math.round(gramosDe(id, [a, b, 0]))); medidores[3].decir('No cambia');
        num.poner(e.hechas ? `${e.hay[2]} ${f(2)}` : dice(id, [a, b, 0]), !e.hechas ? 'entran al reactor' : quien >= 0 ? `y ${sobra(quien)}` : e.fin ? 'y no sobra nada' : `quedan ${dice(id, [e.hay[0], e.hay[1], 0])}`);
        ponerTexto(ecH, `${ecuacionDe(id)}${e.hechas ? ` · ${e.hechas} ${e.hechas === 1 ? 'vez' : 'veces'}: ${e.hechas * c[0]} ${f(0)} + ${e.hechas * c[1]} ${f(1)} → ${e.hechas * c[2]} ${f(2)}` : ''}`);
        nota.poner(!e.fin ? null : a === b && quien >= 0 ? 'mitad-y-mitad' : quien < 0 ? 'se-suman' : null); porque.hidden = quien < 0;
        ponerTexto(estado, e.fin ? `Se formaron ${e.hay[2]} ${f(2)} y ${quien < 0 ? 'no sobró nada' : sobra(quien).replace(/^sobra(n?)/, (q, n) => (n ? 'sobraron' : 'sobró'))}.` : s.nuevo ? `Entran ${dice(id, [a, b, 0])}.` : `Hay ${dice(id, e.hay)}.`);
        if (e.fin && (!listo || freno)) {
          const acabo = quien < 0 ? '' : `Se acabó el ${GAS[F(e.limita)][0]}`, real = quien < 0 ? 'nada' : String(quien);
          fin.decir(freno ? `<b>${acabo}: no avanza más.</b> S${sobra(quien).slice(1)}.` : `<b>${quien < 0 ? 'Se acabaron los dos: no sobró nada.' : `${acabo} y ${sobra(quien)}.`}</b> Entraron ${a + b} moléculas y hay ${e.hay[0] + e.hay[1] + e.hay[2]}.${predijo ? (predijo === real ? ' ✓ Acertó.' : ` Usted predijo ${predijo === 'nada' ? 'nada' : f(+predijo)}.`) : ''}`);
          listo = true; freno = false; capas.avanzar(2);
        }
        if (!e.fin && listo) { listo = false; fin.ocultar(); fin.decir('Al volver atrás, los mismos átomos forman otra vez los gases.'); }
      },
      salir() { ponerAvisoModelo(app, 'estequiometria/proporciones'); app.ficha.ocultar(); avance.quitar(app); C.quitar(); app.atomos.quitar(); casaM.remove(); num.quitar(); if (retos) retos.quitar(); quitarPanelDer(app); },
    };
  };
}
