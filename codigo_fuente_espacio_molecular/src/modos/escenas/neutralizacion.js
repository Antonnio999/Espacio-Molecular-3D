// OA 17 · Ácidos, bases y neutralización con jugo de repollo morado: probar sustancias de la casa y después
// neutralizar gota a gota, viendo los H⁺ y OH⁻ que forman agua y la curva de pH.
import * as THREE from 'three';
import { h, seccion, boton, ponerTexto } from '../../ui.js';
import { texto, lista, crearClickeables } from '../comun.js';
import { cierre, conPartes, cajaDe, v3, dec } from './taller.js';
import { vaso, atomo, molecula, nube, azar } from './reac_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { ph, colorRepollo, H_INICIAL } from './reac_datos.js';

export const SUSTANCIAS = [
  { id: 'limon', n: 'Jugo de limón', ph: 2.3 },
  { id: 'vinagre', n: 'Vinagre', ph: 3 },
  { id: 'agua', n: 'Agua', ph: 7 },
  { id: 'bicarbonato', n: 'Agua con\nbicarbonato', ph: 8.4 },
  { id: 'jabon', n: 'Agua con\njabón', ph: 10 },
  { id: 'soda', n: 'Soda cáustica\ndiluida', ph: 12.8 },
];
const quien = (v) => (v < 6.5 ? 'ácido' : v > 7.5 ? 'base' : 'neutro');
const PISO = -2.2;

function indicador(app, fin) {
  return (tl, zona) => {
    const clics = crearClickeables(app);
    const morado = colorRepollo(7).color;
    let elegido = null, t = 0;
    const gota = tl.bola(0.2, tl.mat({ color: morado, roughness: 0.1 }), 0, 0, 0); gota.visible = false;
    const vasos = SUSTANCIAS.map((s, i) => {
      const x = (i - 2.5) * 2.4;
      const v = vaso(tl, x, PISO, 0.92, 2.2);
      v.liquido(0.62, '#D9ECF7', 0.3);
      tl.cartel(s.n, s.n.includes('\n') ? 0.92 : 0.52, x, PISO - 0.78, 0.9);
      const res = tl.cartel(' ', 0.92, x, PISO + 2.85, 0.4); res.visible = false;
      const q = { ...s, x, v, res, caida: 0, puesto: false };
      clics.agregar(v.g, { nombre: `Echar jugo de repollo: ${s.n.replace('\n', ' ')}`, punto: null, alClic: () => echar(q) });
      return q;
    });
    // escala de pH con los colores del repollo
    const Y = -4.3, X = (v) => -7 + v;
    for (let k = 0; k < 14; k++) tl.caja(0.98, 0.42, 0.3, tl.mat({ color: colorRepollo(k + 0.5).color, roughness: 0.7 }), X(k + 0.5), Y, 0);
    [0, 2, 4, 7, 10, 12, 14].forEach((v) => tl.cartel(String(v), 0.42, X(v), Y - 0.55, 0.3));
    tl.cartel('◀ más ácido', 0.46, X(1.6), Y - 1.15, 0.3); tl.cartel('más básico ▶', 0.46, X(12.4), Y - 1.15, 0.3);
    const punta = tl.cil(0, 0.45, tl.mat({ color: '#17202E' }), 0, Y + 0.55, 0.2, undefined, { rb: 0.2 }); punta.rotation.z = Math.PI; punta.visible = false;
    const lectura = h('p', { class: 'nota-estado', role: 'status' });
    let probados = 0;
    function echar(q) {
      elegido = q;
      if (!q.puesto) { q.puesto = true; q.caida = 0.001; probados++; }
      const c = colorRepollo(q.ph);
      ponerTexto(lectura, `${q.n.replace('\n', ' ')}: queda ${c.nombre} · pH ≈ ${dec(q.ph)} · ${quien(q.ph)}.`);
      lectura.hidden = false;
      punta.visible = true;
    }
    lectura.hidden = true;
    zona.append(
      texto('El jugo de <b>repollo morado</b> es un <b>indicador</b>: cambia de color según lo ácida o básica que sea una sustancia. El <b>pH</b> lo mide de 0 a 14.'),
      h('div', { 'data-dock': '' }, boton('Echar en el siguiente vaso', () => echar(vasos.find((q) => !q.puesto) || vasos[0]), 'primario'), boton('↺ Empezar de nuevo', () => {
        vasos.forEach((q) => { q.puesto = false; q.caida = 0; q.res.visible = false; q.v.liquido(0.62, '#D9ECF7', 0.3); });
        probados = 0; elegido = null; punta.visible = false; lectura.hidden = true;
        fin.decir('Toque un vaso (o use el botón) para echarle jugo de repollo.');
      })),
      lectura,
      texto('<b>Cuidado:</b> la soda cáustica quema la piel; en el colegio solo la maneja un adulto. Nunca mezcle productos de limpieza.', 'suave'));
    fin.decir('Toque un vaso (o use el botón) para echarle jugo de repollo.');
    app.extra.vida = { parte: 'indicador', probados: () => probados, colores: () => vasos.map((q) => (q.puesto && q.caida >= 1 ? colorRepollo(q.ph).nombre : null)) };
    return {
      caja: () => cajaDe(-7.3, -5.7, 7.3, 1.5, 1.2),
      alPasar: (ray) => clics.alPasar(ray),
      alTocar: (ray) => clics.alTocar(ray),
      actualizar(dt, ahora) {
        dt = Math.min(dt, 1 / 20); t += dt;
        gota.visible = false;
        vasos.forEach((q) => {
          if (!q.puesto) return;
          if (q.caida < 1) {
            q.caida = Math.min(1, q.caida + dt * 1.6);
            gota.visible = q.caida < 0.6;
            gota.position.set(q.x, PISO + 3.6 - 2.3 * (q.caida / 0.6) ** 2, 0);
          }
          const k = Math.max(0, (q.caida - 0.6) / 0.4), c = colorRepollo(q.ph);
          q.v.liquido(0.62 + 0.04 * k, new THREE.Color('#D9ECF7').lerp(new THREE.Color(c.color), k), 0.3 + 0.45 * k);
          q.res.visible = k > 0.5;
          tl.escribir(q.res, `${c.nombre}\n${quien(q.ph)}`);
        });
        if (elegido) punta.position.x += (X(elegido.ph) - punta.position.x) * Math.min(1, dt * 6);
        if (probados >= 4 && vasos.every((q) => !q.puesto || q.caida >= 1)) fin.preguntar('color');
        clics.actualizar(dt, ahora);
      },
      salir() { clics.limpiar(); },
    };
  };
}

function neutralizar(app, fin) {
  return (tl, zona) => {
    const R = 3, ALTO = 5, BASE = -2.8;
    const v = vaso(tl, 0, BASE, R, ALTO);
    // gotero clickeable a cada lado
    const gotero = (x, color, nombre, alClic) => {
      const g = new THREE.Group(); g.position.set(x, 3.1, 0); tl.raiz.add(g);
      tl.cil(0.28, 0.9, tl.guardar(new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.85 })), 0, 0, 0, g);
      tl.bola(0.36, tl.mat({ color: '#3A4558' }), 0, 0.65, 0, g);
      tl.cil(0.06, 0.45, tl.mat({ color: '#AFC4DA' }), 0, -0.65, 0, g);
      tl.cartel(nombre, 0.54, x + (x < 0 ? -2 : 2), 3.2, 0.3);
      clics.agregar(g, { nombre: `Echar una gota: ${nombre}`, alClic, punto: [0.55, 0.4, 0.5], tam: 0.55 });
    };
    const clics = crearClickeables(app);
    const lleva = []; // partículas dentro del vaso: { s, obj, x, y, z, nace }
    let gotas = 0, neto = H_INICIAL, t = 0, cayendo = null, avisado = false;
    const gota = tl.bola(0.16, tl.mat({ color: '#FFFFFF' }), 0, 0, 0); gota.visible = false;
    // puestos ordenados (dos capas), para que los iones no queden amontonados
    const PUESTOS = Array.from({ length: 48 }, (_, i) => {
      const capa = i < 24 ? 0 : 1, c = i % 6, f = Math.floor(i / 6) % 4;
      return { x: -2.25 + c * 0.9 + capa * 0.45 + (azar(i, 1) - 0.5) * 0.16, y: BASE + 0.55 + f * 0.88 + capa * 0.42 + (azar(i, 2) - 0.5) * 0.14, z: capa ? -1.3 : (c + f) % 2 ? 0.9 : 0.2, orden: capa + azar(i, 3) };
    });
    const enOrden = PUESTOS.map((_, i) => i).sort((a, b) => PUESTOS[a].orden - PUESTOS[b].orden);
    const libre = () => enOrden.find((i) => !lleva.some((q) => q.puesto === i)) ?? 0;
    function ion(s, carga, origen, puesto = libre()) {
      const g = new THREE.Group();
      if (s === 'OH') { const o = atomo('O', 0.34), hh = atomo('H', 0.26); hh.position.set(0.42, 0.14, 0); g.add(o, hh); }
      else if (s === 'H2O') g.add(molecula('h2o', 0.95));
      else g.add(atomo(s, s === 'H' ? 0.33 : 0.38));
      if (carga) { const c = tl.cartel(carga, 0.44, 0.34, 0.36, 0.3, {}, g); c.userData.letrero = false; c.userData.minPx = 23; }
      tl.raiz.add(g);
      const { x, y, z } = PUESTOS[puesto];
      const q = { s, g, puesto, x, y, z, nace: origen ? 0 : 1, origen };
      lleva.push(q);
      return q;
    }
    function quitar(q) { tl.raiz.remove(q.g); lleva.splice(lleva.indexOf(q), 1); }
    function llenar() {
      [...lleva].forEach(quitar);
      gotas = 0; neto = H_INICIAL; cayendo = null; avisado = false;
      for (let i = 0; i < H_INICIAL; i++) { ion('H', '+'); ion('Cl', '−'); }
      g_.limpiar();
      fin.decir('El vaso tiene ácido clorhídrico (rojo). Agregue <b>gotas de base</b> hasta que quede morado.');
      contar();
    }
    function echar(deBase) {
      if (gotas >= 24 || cayendo) return;
      gotas++;
      neto += deBase ? -1 : 1;
      cayendo = { k: 0, deBase };
      gota.material.color.set(deBase ? '#2F6BD0' : '#D9304A');
    }
    function llega(deBase) {
      const boca = v3(deBase ? 1.4 : -1.4, BASE + 3.4, 0);
      const nuevo = ion(deBase ? 'OH' : 'H', deBase ? '−' : '+', boca);
      ion(deBase ? 'Na' : 'Cl', deBase ? '+' : '−', boca);
      // si hay un ion del otro tipo, los dos forman una molécula de agua
      const otro = lleva.find((q) => q.s === (deBase ? 'H' : 'OH') && !q.pareja);
      if (otro) { nuevo.pareja = otro; otro.pareja = nuevo; nuevo.destino = v3(otro.x, otro.y, otro.z); }
      contar();
    }
    const g_ = graficoVivo(app, { titulo: 'pH del vaso', ejeX: 'gotas agregadas', ejeY: 'pH', x: [0, 16], y: [0, 14], unidad: '', decimales: 1, series: [{ nombre: 'pH', color: '#7A45B8' }], puedeExplorar: () => false });
    const cuenta = h('div', { class: 'leyenda' }), estado = h('p', { class: 'nota-estado', role: 'status' });
    function contar() {
      const valor = ph(neto), c = colorRepollo(valor);
      cuenta.innerHTML = '';
      [['H⁺ libres', Math.max(0, neto)], ['OH⁻ libres', Math.max(0, -neto)], ['pH', dec(valor)], ['Color', c.nombre]].forEach(([a, b]) => cuenta.append(h('div', { class: 'ley' }, a, h('b', {}, String(b)))));
      ponerTexto(estado, neto === 0 ? '¡Neutralizado! Quedan agua y sal disuelta (Na⁺ y Cl⁻).' : neto > 0 ? `Todavía es ácido: quedan ${neto} H⁺ sin pareja.` : `Ahora sobra base: ${-neto} OH⁻ sin pareja.`);
      estado.hidden = false;
      if (gotas > 16) g_.fijarRango([0, 24]); else g_.fijarRango([0, 16]);
      g_.poner(gotas, [valor]);
      g_.frase('Cerca de la neutralidad, una sola gota cambia mucho el color.');
    }
    gotero(-2.1, '#D9304A', 'Ácido (HCl)', () => echar(false));
    gotero(2.1, '#2F6BD0', 'Base (NaOH)', () => echar(true));
    const ec = tl.cartel('H⁺ + OH⁻ → H₂O', 0.56, 0, -3.75, 0.4);
    ec.userData.prio = 2;
    zona.append(
      texto('Un <b>ácido</b> libera H⁺ y una <b>base</b> libera OH⁻. Cuando se encuentran forman <b>agua</b>: eso es la <b>neutralización</b>.'),
      h('div', { 'data-dock': '' }, boton('+ Gota de base', () => echar(true), 'primario'), boton('+ Gota de ácido', () => echar(false)), boton('↺ Vaciar', () => llenar())),
      seccion('En el vaso', cuenta), estado,
      texto('Reacción completa: <b>HCl + NaOH → NaCl + H₂O</b>.'),
      lista(['Un antiácido neutraliza parte del ácido del estómago.', 'En los suelos ácidos del sur de Chile se agrega cal para neutralizarlos.']));
    llenar();
    app.extra.vida = { parte: 'neutralizar', neto: () => neto, gotas: () => gotas, ph: () => +ph(neto).toFixed(2), aguas: () => lleva.filter((q) => q.s === 'H2O').length };
    return {
      caja: () => cajaDe(-6.3, -4.2, 6.3, 4.1, 2),
      alPasar: (ray) => clics.alPasar(ray),
      alTocar: (ray) => clics.alTocar(ray),
      actualizar(dt, ahora) {
        dt = Math.min(dt, 1 / 20); t += dt;
        v.liquido(0.74 + 0.006 * gotas, colorRepollo(ph(neto)).color, 0.3);
        if (cayendo) {
          cayendo.k += dt * 3;
          const x = cayendo.deBase ? 1.4 : -1.4;
          gota.visible = true;
          gota.position.set((cayendo.deBase ? 2.1 : -2.1) + (x - (cayendo.deBase ? 2.1 : -2.1)) * cayendo.k, 2.2 - 1.6 * cayendo.k * cayendo.k, 0);
          if (cayendo.k >= 1) { const b = cayendo.deBase; cayendo = null; gota.visible = false; llega(b); }
        }
        [...lleva].forEach((q, i) => {
          if (!lleva.includes(q)) return;
          q.nace = Math.min(1, q.nace + dt * 0.9);
          const base = v3(q.x + Math.sin(t * 0.9 + i) * 0.07, q.y + Math.cos(t * 1.2 + i * 2) * 0.06, q.z);
          if (q.destino) base.copy(q.destino);
          if (q.origen) base.lerpVectors(q.origen, base, q.nace);
          q.g.position.copy(base);
          // cuando el que llegó alcanza a su pareja, se convierten en agua
          if (q.destino && q.nace >= 1) {
            const par = q.pareja;
            quitar(par); quitar(q);
            ion('H2O', '', null, par.puesto);
          }
        });
        if (neto === 0 && !cayendo && !avisado && lleva.every((q) => !q.destino)) { avisado = true; fin.preguntar('neutral'); }
        clics.actualizar(dt, ahora);
      },
      salir() { clics.limpiar(); g_.quitar(); },
    };
  };
}

export function escenaNeutralizacion(app, grupo) {
  app.limitarGiro(v3(0, 0.14, 1), 60);
  const fin = cierre(app, 'cotidianas/neutralizacion', [
    { id: 'color', q: 'Con jugo de repollo morado, ¿cómo se reconoce un ácido?', op: ['Queda rojo o rosado', 'Queda verde o amarillo', 'No cambia de color'], ok: 0,
      si: 'Ácidos: rojo y rosado. Neutro: morado. Bases: azul, verde y amarillo.', no: 'Fíjese en el limón y el vinagre.' },
    { id: 'neutral', q: '¿Qué se forma al neutralizar el ácido clorhídrico con soda cáustica?', op: ['Agua y sal común disuelta', 'Solo un gas', 'Un ácido más fuerte'], ok: 0,
      si: 'H⁺ + OH⁻ → H₂O, y quedan Na⁺ y Cl⁻: la sal de mesa.', no: 'Mire qué iones quedan sueltos en el vaso.' },
  ]);
  const esc = conPartes(app, grupo, [['indicador', 'Repollo morado', indicador(app, fin)], ['neutralizar', 'Neutralizar', neutralizar(app, fin)]], { titulo: 'Ácidos y bases' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
