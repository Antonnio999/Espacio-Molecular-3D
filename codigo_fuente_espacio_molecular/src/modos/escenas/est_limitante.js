// OA 20 · Reactivo limitante: la receta del sándwich, las moléculas del amoníaco y las mismas cuentas en gramos.
// Limita el que alcanza para menos veces la receta, no el que tiene menos gramos.
import * as THREE from 'three';
import { h, seccion, segmentado, boton, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, liberarGrupo } from '../comun.js';
import { cierre, conPartes, taller, cajaDe, v3 } from './taller.js';
import { molecula, reordenar, enTramo } from './reac_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { cifra, masaMolar, molDeMasa, limitante, limitanteEnteros, txFormula } from './estequio_calc.js';
import { ECS } from './estequio_datos.js';
import { macroLimitante } from '../../macro_limitante.js';
import { edicionLibre } from '../../edicion_libre.js';
import { D, cociente } from '../../notacion_vista.js';
import { rotulo, escribir, deslizador, tablaMasas, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';

const AMONIACO = ECS.amoniaco;

/* ---------- A · la receta ---------- */
function receta(app, fin) {
  return (tl, zona) => {
    let panes = 8, laminas = 2, sub = null, tls = null, piezas = [], listo = false, lPan = null, lQueso = null, lRes = null;
    const PANES = panes;
    const rep = reproductor({ pasos: [{ t: 'Armar', dur: 2.5 }], accion: { texto: 'Armar', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('Receta: <b>2 panes + 1 lámina de queso → 1 sándwich</b>.'),
      h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Panes'), segmentado([['2', '2'], ['4', '4'], ['6', '6'], ['8', '8']], String(PANES), (v) => { panes = +v; armar(); })),
      h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Queso'), segmentado([['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], '2', (v) => { laminas = +v; armar(); })),
      h('div', { 'data-dock': '' }, rep), estado,
      texto('En una reacción pasa lo mismo: uno de los reactivos se acaba primero y <b>limita</b> cuánto producto sale.', 'suave'));

    const hechos = () => Math.min(panes / 2, laminas);
    const Y = [1.5, 0.35, -0.8, -1.95];

    function armar() {
      if (sub) { liberarGrupo(app, sub); tls.salir(); }
      sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
      const miga = tls.mat({ color: '#E8C083', roughness: 0.9 }), corteza = tls.mat({ color: '#B9793B', roughness: 0.9 });
      const queso = tls.mat({ color: '#F6C32E', roughness: 0.6 });
      const geo = tls.guardar(new THREE.BoxGeometry(1, 1, 1));
      const caja = (m) => { const o = tls.malla(geo, m); return o; };
      const n = hechos();
      piezas = [];
      // cada rebanada parte en su columna; si le toca, viaja a su sándwich
      for (let i = 0; i < panes; i++) {
        const x = -5.2 + (i % 2) * 1.3, y = Y[Math.floor(i / 2)];
        const g = new THREE.Group(); tls.raiz.add(g);
        const c = caja(corteza); c.scale.set(1.12, 0.92, 0.22); g.add(c);
        const m = caja(miga); m.scale.set(0.94, 0.74, 0.24); g.add(m);
        const k = Math.floor(i / 2), arriba = i % 2;
        piezas.push({ g, c, m, ini: v3(x, y, 0), fin: k < n ? v3(3.1, Y[k] + (arriba ? 0.28 : -0.28), 0) : null, turno: k, escFin: v3(1.7, 0.3, 1.2) });
      }
      for (let i = 0; i < laminas; i++) {
        const g = new THREE.Group(); tls.raiz.add(g);
        const q = caja(queso); q.scale.set(1, 0.8, 0.14); g.add(q);
        piezas.push({ g, c: q, m: null, ini: v3(-1.6, Y[i], 0), fin: i < n ? v3(3.1, Y[i], 0) : null, turno: i, escFin: v3(1.95, 0.16, 1.3), queso: true });
      }
      const limita = panes / 2 < laminas ? 'panes' : panes / 2 > laminas ? 'queso' : 'nada';
      lPan = rotulo(tls, `Alcanza para ${panes / 2}`, -4.55, 2.45, { prio: 2, extra: limita === 'panes' ? COLOR_ROJO : {} });
      lQueso = rotulo(tls, `Alcanza para ${laminas}`, -1.55, 2.45, { prio: 2, extra: limita === 'queso' ? COLOR_ROJO : {} });
      rotulo(tls, '2 panes + 1 queso → 1 sándwich', 0.4, 3.3, { prio: 2, extra: COLOR_FUERTE });
      lRes = rotulo(tls, ' ', 2.2, -3, { prio: 2 });
      rep.configurar([{ t: 'Armar', dur: Math.max(2.5, 1.2 * n) }], { texto: 'Armar', icono: IC.play });
      listo = false;
      fin.decir('Apriete <b>Armar</b>. ¿Qué ingrediente se acaba primero?');
    }
    armar();
    app.extra.vida = {
      parte: 'receta', entrada: () => ({ panes, laminas }), estado: () => (panes / 2 === laminas ? 'exacta' : 'sobra'),
      limita: () => (panes / 2 < laminas ? ['panes'] : panes / 2 > laminas ? ['queso'] : []),
      forma: () => hechos(), sobra: () => ({ panes: panes - 2 * hechos(), laminas: laminas - hechos() }), t: () => rep.estado().t,
    };
    return {
      dir: v3(0, 0.12, 1),
      caja: () => cajaDe(-6, -3.3, 5, 3.4),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const n = hechos();
        const turnoT = e.total / n;
        let listos = 0;
        piezas.forEach((p) => {
          if (!p.fin) return;
          const k = enTramo(e.t, p.turno * turnoT, (p.turno + 0.85) * turnoT);
          p.g.position.lerpVectors(p.ini, p.fin, k);
          p.g.position.z = Math.sin(Math.PI * k) * 0.8;
          if (p.m) { // al llegar, la rebanada se ve de costado
            p.c.scale.set(1.12, 0.92, 0.22).lerp(p.escFin, k);
            p.m.scale.set(0.94, 0.74, 0.24).lerp(v3(p.escFin.x * 0.9, p.escFin.y * 0.7, p.escFin.z * 1.03), k);
          } else p.c.scale.set(1, 0.8, 0.14).lerp(p.escFin, k);
        });
        piezas.forEach((p) => { if (!p.fin) p.g.position.copy(p.ini); });
        for (let i = 0; i < n; i++) if (e.t >= (i + 0.85) * turnoT) listos++;
        const sp = panes - 2 * n, sq = laminas - n;
        const sobra = sp ? `sobran ${sp} panes` : sq ? `sobra ${sq} ${sq === 1 ? 'lámina' : 'láminas'} de queso` : 'no sobra nada';
        escribir(tls, lRes, e.fin ? `${n} ${n === 1 ? 'sándwich' : 'sándwiches'} · ${sobra}` : `Sándwiches: ${listos}`);
        ponerTexto(estado, e.fin ? `Se arman ${n} y ${sobra}.` : e.nuevo ? 'Cuente para cuántos alcanza cada ingrediente.' : 'Armando…');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('receta'); }
        if (!e.fin) listo = false;
      },
      salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); sub = null; } },
    };
  };
}

/* ---------- B · moléculas ---------- */
function moleculas(app, fin) {
  return (tl, zona) => {
    let n2 = 3, h2 = 6, sub = null, tls = null, filas = [], listo = false, lRes = null;
    const rep = reproductor({ pasos: [{ t: 'Reaccionan', dur: 4 }], accion: { texto: 'Reaccionar', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('<b>N₂ + 3 H₂ → 2 NH₃</b>: cada molécula de N₂ necesita 3 de H₂.'),
      h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'N₂'), segmentado([['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], '3', (v) => { n2 = +v; armar(); })),
      h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'H₂'), segmentado([['0', '0'], ['3', '3'], ['6', '6'], ['9', '9'], ['12', '12']], '6', (v) => { h2 = +v; armar(); })),
      h('div', { 'data-dock': '' }, rep), estado,
      texto('Las moléculas que sobran se quedan como estaban: no se gastan ni desaparecen.', 'suave'));

    const cuentas = () => limitanteEnteros(AMONIACO, { N2: n2, H2: h2 });
    const FILAS = [2.7, 0.9, -0.9, -2.7], COL_H = [-4, -2.8, -1.6], COL_P = [2.4, 4.4];

    function armar() {
      if (sub) { liberarGrupo(app, sub); tls.salir(); }
      sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
      const c = cuentas(), v = c.vueltas;
      filas = FILAS.slice(0, v).map((y) => reordenar(tls.raiz, 'amoniaco', { r: [[-5.6, y], ...COL_H.map((x) => [x, y])], p: COL_P.map((x) => [x, y]) }, 0.6));
      // lo que sobra: se queda donde estaba, en las filas siguientes
      const poner = (k, x, y) => { const m = molecula(k, 0.6); m.position.set(x, y, 0); tls.raiz.add(m); };
      const sobraN = c.sobra.N2, sobraH = c.sobra.H2;
      for (let i = 0; i < sobraN; i++) poner('n2', -5.6, FILAS[v + i]);
      for (let i = 0; i < sobraH; i++) poner('h2', COL_H[i % 3], FILAS[v + Math.floor(i / 3)]);
      if (sobraN) rotulo(tls, 'Sobra', -5.6, FILAS[v] + 0.68, { prio: 2, extra: COLOR_ROJO });
      if (sobraH) rotulo(tls, 'Sobra', COL_H[Math.min(1, sobraH - 1)], FILAS[v] + 0.68, { prio: 2, extra: COLOR_ROJO });
      lRes = rotulo(tls, ' ', 0, -3.55, { prio: 2 });
      rep.reiniciar(); listo = false;
      fin.decir('Elija cuántas moléculas hay y apriete <b>Reaccionar</b>.');
    }
    armar();
    app.extra.vida = {
      parte: 'moleculas', entrada: () => ({ N2: n2, H2: h2 }), estado: () => { const c = cuentas(); return c.vueltas === 0 ? 'nada' : c.exacta ? 'exacta' : 'sobra'; },
      limita: () => cuentas().limitante, forma: () => cuentas().forma.NH3, sobra: () => cuentas().sobra, t: () => rep.estado().t,
    };
    return {
      dir: v3(0, 0.12, 1),
      caja: () => cajaDe(-7, -3.9, 7, 3.6),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const c = cuentas();
        const k = e.total ? e.t / e.total : 0;
        filas.forEach((f) => f.poner(k));
        const falta = n2 === 0 ? 'nitrógeno' : h2 === 0 ? 'hidrógeno' : null;
        const sobra = c.sobra.N2 ? `sobra ${c.sobra.N2} N₂` : c.sobra.H2 ? `sobran ${c.sobra.H2} H₂` : 'No sobra nada';
        const res = falta ? `Sin ${falta} no hay reacción` : e.fin ? `${n2} N₂ + ${h2} H₂ → ${c.forma.NH3} NH₃ · ${sobra}` : `Hay ${n2} N₂ y ${h2} H₂`;
        escribir(tls, lRes, res);
        ponerTexto(estado, falta ? `Sin ${falta} no hay reacción: todo queda igual.` : e.fin ? `Se forman ${c.forma.NH3} moléculas de NH₃. ${c.sobra.N2 || c.sobra.H2 ? `Limita el ${c.limitante[0] === 'H2' ? 'hidrógeno' : 'nitrógeno'}.` : 'No sobra nada.'}` : e.nuevo ? 'Todo listo para reaccionar.' : 'Los átomos se reordenan.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; if (!falta && (c.sobra.N2 || c.sobra.H2)) fin.preguntar('sobra'); }
        if (!e.fin) listo = false;
      },
      salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); sub = null; } },
    };
  };
}

/* ---------- C · en gramos ---------- */
const NOMBRE = { N2: 'nitrógeno', H2: 'hidrógeno' };
function enGramos(app, fin) {
  return (tl, zona) => {
    const g = { N2: 28, H2: 3 };
    let listo = false, avanceAntes = -1;
    const COLOR = { N2: '#2563D9', H2: '#F08A24' };
    const BASE = -1.55, POR_VEZ = 1.6;
    const XS = { N2: -2.6, H2: 2.6 };
    const columnas = {};
    for (const f of ['N2', 'H2']) {
      const gasto = tl.mat({ color: COLOR[f], transparent: true, opacity: 0.22, depthWrite: false });
      const queda = tl.mat({ color: COLOR[f], roughness: 0.4 });
      tl.caja(1.9, 0.14, 1.2, tl.mat({ color: '#5B667A', metalness: 0.4 }), XS[f], BASE - 0.09, 0);
      columnas[f] = {
        queda: tl.caja(1, 1, 1, queda, XS[f], BASE, 0), gasto: tl.caja(1, 1, 1, gasto, XS[f], BASE, 0),
        veces: rotulo(tl, ' ', XS[f], BASE + 0.4, { prio: 2 }),
        abajo: rotulo(tl, ' \n ', XS[f], BASE - 0.75, { prio: 2, alto: 0.96 }),
      };
    }
    rotulo(tl, '¿Para cuántas veces alcanza?', 0, 2.85, { prio: 2, extra: COLOR_FUERTE });
    const lRes = rotulo(tl, ' ', 0, -3.1, { prio: 2 });

    const rep = reproductor({ pasos: [{ t: 'Reaccionan', dur: 6 }], accion: { texto: 'Reaccionar', icono: IC.play } });
    const graf = graficoVivo(app, { titulo: 'Gramos en el reactor', ejeX: 'avance (%)', ejeY: 'gramos', x: [0, 100], y: [0, 70], unidad: 'g', decimales: 1,
      series: [{ nombre: 'N₂', color: COLOR.N2 }, { nombre: 'H₂', color: COLOR.H2 }, { nombre: 'NH₃', color: '#1F8A4C' }], puedeExplorar: () => false });
    const cambiar = () => { rep.reiniciar(); graf.limpiar(); listo = false; avanceAntes = -1; tabular(); };
    const dN = deslizador({ etiqueta: 'N₂', min: 0, max: 56, paso: 1, valor: g.N2, texto: (v) => `${cifra(v, v % 1 ? 2 : 0)} g`, alCambiar: (v) => { g.N2 = v; cambiar(); } });
    const dH = deslizador({ etiqueta: 'H₂', min: 0, max: 12, paso: 0.5, valor: g.H2, texto: (v) => `${cifra(v, v % 1 ? (Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? 1 : 2) : 0)} g`, alCambiar: (v) => { g.H2 = v; cambiar(); } });
    // 1 mol y 3 mol exactos: el estado guarda esos valores, no los del deslizador (que los redondearía a su paso)
    const exacta = boton('Proporción exacta', () => { g.N2 = masaMolar('N2'); g.H2 = 3 * masaMolar('H2'); dN.poner(g.N2); dH.poner(g.H2); cambiar(); });
    const tabla = tablaMasas(null, { rotulos: ['Total antes', 'Total después'] });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('El reactivo que <b>alcanza para menos veces</b> la reacción es el <b>limitante</b>: no basta con comparar los gramos.'),
      dN, dH, h('div', { 'data-dock': '' }, rep, exacta), estado,
      seccion('Las masas', tabla.el));

    const cuentas = () => limitante(AMONIACO, g);
    function tabular() {
      const c = cuentas();
      tabla.poner([
        ...AMONIACO.r.map(([f]) => ({ lado: 'r', f, mol: molDeMasa(g[f], f), g: g[f] })),
        ...c.forma.map((x) => ({ lado: 'p', f: x.f, mol: x.mol, g: x.g })),
        ...c.sobra.map((x) => ({ lado: 'p', f: x.f, mol: x.mol, g: x.g, nombre: `${txFormula(x.f)} que sobra` })),
      ]);
    }
    function frase(c) {
      if (c.estado === 'exacta') return 'Los dos se acaban al mismo tiempo: no hay limitante ni sobrante.';
      if (c.estado === 'casi') { const s = c.sobra.find((x) => x.g > 0); return `Están casi en proporción exacta: sobran ${cifra(s.g)} g de ${txFormula(s.f)}.`; }
      if (c.estado === 'nada') { if (!g.N2 && !g.H2) return 'Ponga algo en la balanza.'; return `Falta ${NOMBRE[c.limitante[0]]}: no hay reacción.`; }
      const s = c.sobra.find((x) => x.g > 0);
      return `Se forman ${cifra(c.forma[0].g)} g de NH₃ · sobran ${cifra(s.g)} g de ${txFormula(s.f)}`;
    }
    tabular();
    // «Editar datos»: los gramos exactos de N₂ y de H₂, con las mismas cuentas de la tabla y la misma frase de la escena
    estado.after(edicionLibre(app, {
      clave: 'estequiometria/limitante', titulo: 'Editar datos: los gramos',
      campos: [{ id: 'N2', etiqueta: 'N₂', unidad: 'g', min: 0, max: 56, decimales: 2 }, { id: 'H2', etiqueta: 'H₂', unidad: 'g', min: 0, max: 12, decimales: 2 }],
      valores: () => ({ N2: g.N2, H2: g.H2 }),
      aplicar: (v) => { g.N2 = v.N2; g.H2 = v.H2; dN.poner(g.N2); dH.poner(g.H2); cambiar(); },
      resultados: (v) => ({
        bloques: ['N2', 'H2'].map((f) => ({ expr: cociente(D(v[f], 'g'), D(masaMolar(f), 'g/mol')), d: 3, titulo: `Mol de ${txFormula(f)}` })),
        texto: frase(limitante(AMONIACO, { N2: v.N2, H2: v.H2 })),
      }),
    }));
    fin.decir('Cambie los gramos y apriete <b>Reaccionar</b>. ¿Cuál alcanza para menos veces?');
    app.extra.vida = {
      parte: 'gramos', entrada: () => ({ ...g }), estado: () => cuentas().estado, limita: () => cuentas().limitante,
      forma: () => cuentas().forma[0].g, sobra: () => Object.fromEntries(cuentas().sobra.map((s) => [s.f, s.g])), t: () => rep.estado().t,
      masa: () => [cuentas().masaInicial, cuentas().masaFinal],
    };
    return {
      dir: v3(0, 0.12, 1),
      caja: () => cajaDe(-5, -3.4, 5, 3.2),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const a = e.total ? e.t / e.total : 0;
        const c = cuentas();
        const masas = {};
        for (const f of ['N2', 'H2']) {
          const col = columnas[f], coef = AMONIACO.r.find((x) => x[0] === f)[1];
          const n0 = molDeMasa(g[f], f), veces = n0 / coef;
          const usado = c.xi * a;
          const alto = veces * POR_VEZ, altoGasto = usado * POR_VEZ, altoQueda = alto - altoGasto;
          col.queda.visible = altoQueda > 0.01; col.gasto.visible = altoGasto > 0.01;
          col.queda.scale.set(1.2, Math.max(0.001, altoQueda), 0.8); col.queda.position.y = BASE + altoQueda / 2;
          col.gasto.scale.set(1.2, Math.max(0.001, altoGasto), 0.8); col.gasto.position.y = BASE + altoQueda + altoGasto / 2;
          const limita = c.limitante.includes(f) && (g.N2 > 0 || g.H2 > 0);
          col.veces.position.y = BASE + alto + 0.42;
          escribir(tl, col.veces, `${limita ? 'Limita · ' : ''}${cifra(veces, 3)} veces`);
          escribir(tl, col.abajo, `${txFormula(f)}\n${cifra(g[f])} g · ${cifra(n0, 3)} mol`);
          col.limita = limita;
          masas[f] = g[f] - usado * coef * masaMolar(f);
        }
        const nh3 = c.xi * 2 * masaMolar('NH3') * a;
        if (!e.nuevo && avanceAntes !== a) { graf.poner(a * 100, [masas.N2, masas.H2, nh3]); avanceAntes = a; }
        graf.frase('La suma de las tres curvas no cambia: la masa se conserva.');
        escribir(tl, lRes, e.fin || c.estado === 'nada' ? frase(c) : 'Apriete Reaccionar');
        ponerTexto(estado, frase(c));
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; if (c.estado === 'sobra' || c.estado === 'casi') fin.preguntar('masa'); }
        if (!e.fin) listo = false;
      },
      salir() { graf.quitar(); },
    };
  };
}

export function escenaLimitante(app, grupo) {
  app.limitarGiro(v3(0, 0.12, 1), 45);
  const fin = cierre(app, 'estequiometria/limitante', [
    { id: 'receta', q: 'Con 8 panes y 2 láminas de queso, ¿qué limita?', op: ['El queso: alcanza para menos sándwiches', 'Los panes, porque hay más', 'Ninguno'], ok: 0,
      si: 'Con 2 láminas solo salen 2 sándwiches; los panes alcanzaban para 4.', no: 'Cuente para cuántos sándwiches alcanza cada ingrediente.' },
    { id: 'sobra', q: '¿Qué pasa con el reactivo que sobra?', op: ['Queda sin reaccionar, mezclado con el producto', 'Desaparece', 'Se transforma en más producto'], ok: 0,
      si: 'Se queda como estaba: la masa total no cambia.', no: 'Mire las moléculas que dicen “Sobra”: ¿cambiaron?' },
    { id: 'masa', q: 'Con 10 g de N₂ y 10 g de H₂, ¿cuál limita?', op: ['El N₂: alcanza para menos veces la reacción', 'Ninguno, hay la misma masa', 'El H₂, porque es más liviano'], ok: 0,
      si: '10 g de N₂ son 0,357 mol (0,357 veces); 10 g de H₂ son 4,96 mol (1,65 veces).', no: 'Pase los gramos a mol y divida por el coeficiente.' },
  ]);
  const esc = conPartes(app, grupo, [['receta', 'Receta', receta(app, fin)], ['moleculas', 'Moléculas', moleculas(app, fin)], ['gramos', 'En gramos', enGramos(app, fin)], ['valla', 'Valla de hierro', macroLimitante(app, fin)]], { titulo: 'Reactivo limitante' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
