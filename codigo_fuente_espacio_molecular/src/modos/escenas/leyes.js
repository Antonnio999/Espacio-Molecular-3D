// Antes de Dalton: la conservación de la masa (Lavoisier, 1789) y las proporciones definidas (Proust, 1799)
import { h, seccion, segmentado, reproductor, IC } from '../../ui.js';
import { texto } from '../comun.js';
import { suave, texturaSuave, vidrio } from './util.js';
import { PANTALLA } from './cons_comun.js';
import { taller, cierre, conPartes, cajaDe, v3, dec } from './taller.js';
import * as THREE from 'three';

const PREGUNTAS = [
  { id: 'lavoisier', q: 'Con el matraz cerrado, ¿cambió la masa total?', op: ['No, se conservó', 'Sí, aumentó', 'Sí, disminuyó'], ok: 0,
    si: 'Los átomos se reordenaron, pero son los mismos: la masa se conserva.', no: 'Mire la balanza antes y después, con el matraz cerrado.' },
  { id: 'proust', q: 'La muestra grande pesa más. ¿Cambia la proporción Cu : C : O?', op: ['No, es la misma', 'Sí, cambia'], ok: 0,
    si: 'Un compuesto tiene siempre sus elementos en la misma proporción de masa.', no: 'Compare las dos barras de porcentajes.' },
];

const N_O2 = 6;

function lavoisier(app, fin) {
  return (tl, zona) => {
    let abierto = false;
    const metal = tl.mat({ color: '#9BA4B0', metalness: 0.75, roughness: 0.3 });
    const oxido = tl.mat({ color: '#F2F0E8', metalness: 0.05, roughness: 0.85 });
    const rojo = tl.mat({ color: '#E5484D', roughness: 0.35 });

    // balanza
    tl.caja(6, 1.1, 3.4, tl.mat({ color: '#3A4558', roughness: 0.5 }), 0, -3.55, 0);
    tl.cil(2.1, 0.16, tl.mat({ color: '#D5D9DE', metalness: 0.8, roughness: 0.25 }), 0, -2.92, 0);
    const pantalla = tl.cartel('250,0 g', 0.62, 0, -3.55, 2.1, PANTALLA);

    // matraz: bola de vidrio con cuello
    const vid = tl.guardar(vidrio());
    tl.bola(2, vid, 0, -0.85, 0).renderOrder = 4;
    tl.cil(0.55, 1.6, vid, 0, 1.75, 0, undefined, { abierto: true });
    const corcho = tl.cil(0.6, 0.5, tl.mat({ color: '#B98A55', roughness: 0.9 }), 0, 2.65, 0);
    const etCierre = tl.cartel('Matraz cerrado', 0.46, 2.6, 2.6, 0);

    // estaño: un montoncito de átomos
    const sitios = [];
    for (let i = 0; i < 12; i++) {
      const fila = i < 5 ? 0 : i < 9 ? 1 : 2, n = i < 5 ? i : i < 9 ? i - 5 : i - 9;
      sitios.push(v3((n - (fila === 0 ? 2 : fila === 1 ? 1.5 : 1)) * 0.5, -2.45 + fila * 0.4, (i % 2) * 0.25 - 0.1));
    }
    const sn = sitios.map(p => tl.bola(0.26, metal, p.x, p.y, p.z));
    const etMetal = tl.cartel('Estaño (Sn)', 0.4, -3, -2.2, 0);
    tl.cartel('Lupa: luz del Sol', 0.4, -4.2, 2.6, 0);
    tl.cartel('Oxígeno del aire (O₂)', 0.4, -3.2, 0.4, 0);

    // moléculas de O₂ dentro del matraz, más las que entran si está abierto
    const molecula = () => {
      const g = new THREE.Group(); tl.raiz.add(g);
      tl.bola(0.19, rojo, -0.17, 0, 0, g); tl.bola(0.19, rojo, 0.17, 0, 0, g);
      return g;
    };
    const casa = (i) => v3(Math.cos(i * 2.4) * (0.6 + (i % 3) * 0.3), -0.55 + Math.sin(i * 1.7) * 0.75, Math.sin(i * 2.4) * 0.7);
    const dentro = [], nuevas = [];
    for (let i = 0; i < N_O2; i++) { dentro.push(molecula()); nuevas.push(molecula()); }

    // lupa que concentra la luz del Sol (así calentaba Lavoisier)
    const lupa = tl.toro(0.75, 0.09, tl.mat({ color: '#B08A3E', metalness: 0.7, roughness: 0.3 }), -4.2, 1.4, 0);
    lupa.rotation.y = Math.PI / 2.6;
    const haz = tl.varilla(v3(-4.2, 1.4, 0), v3(-0.3, -2.1, 0), 0.09, tl.basico({ color: '#FFD33D', transparent: true, opacity: 0.55 }));
    const brillo = new THREE.Sprite(tl.guardar(new THREE.SpriteMaterial({ map: texturaSuave(), color: '#FFB020', transparent: true, depthWrite: false })));
    brillo.position.set(-0.2, -2.15, 0.3); tl.raiz.add(brillo);

    const rep = reproductor({ pasos: [{ t: 'Pesar antes', dur: 2 }, { t: 'Calentar', dur: 6 }, { t: 'Pesar después', dur: 2 }], accion: { texto: 'Calentar', icono: IC.play } });
    zona.append(
      texto('En 1774 <b>Antoine Lavoisier</b> calentó estaño en un recipiente cerrado y pesó todo antes y después, con mucha precisión. En 1789 lo publicó como ley.'),
      seccion('El recipiente', segmentado([['cerrado', 'Cerrado'], ['abierto', 'Abierto']], 'cerrado', (v) => { abierto = v === 'abierto'; rep.reiniciar(); fin.decir(aviso()); })),
      h('div', { 'data-dock': '' }, rep),
      texto('Sn + O₂ → SnO₂. El estaño y el oxígeno forman un polvo blanco: óxido de estaño.', 'suave'),
      texto('Las masas de la balanza son un ejemplo.', 'suave'));
    const aviso = () => (abierto ? 'El matraz está <b>abierto</b>: puede entrar aire. Apriete <b>Calentar</b> y mire la balanza.' : 'El matraz está <b>cerrado</b>. Apriete <b>Calentar</b> y mire la balanza.');
    fin.decir(aviso());

    return {
      caja: () => cajaDe(-5.2, -4.3, 4.4, 3.2),
      actualizar(dt, t) {
        const e = rep.actualizar(dt);
        const k = e.paso === 0 ? 0 : e.paso === 1 ? e.k : 1;
        corcho.visible = !abierto; tl.escribir(etCierre, abierto ? 'Matraz abierto' : 'Matraz cerrado');
        const calentando = e.paso === 1 && !e.fin;
        haz.visible = calentando;
        brillo.visible = calentando; brillo.scale.setScalar(1.1 + Math.sin(t * 9) * 0.15);
        let unidas = 0;
        for (let i = 0; i < N_O2; i++) {
          const u = suave((k * N_O2 - i) * 1.25);
          if (u >= 1) unidas++;
          const flota = casa(i).add(v3(Math.sin(t * 1.3 + i) * 0.2, Math.cos(t * 1.1 + i * 2) * 0.2, 0));
          const a = sitios[(i * 2) % 12].clone().add(v3(0, 0.3, 0.3));
          dentro[i].position.lerpVectors(flota, a, u);
          dentro[i].rotation.z = (1 - u) * (t + i);
          sn[(i * 2) % 12].material = sn[(i * 2 + 1) % 12].material = u > 0.6 ? oxido : metal;
          // abierto: por cada molécula que se gasta entra otra desde afuera
          const n = nuevas[i];
          n.visible = abierto && u > 0.2;
          if (n.visible) n.position.lerpVectors(v3(0, 3.4, 0), casa(i).add(v3(Math.sin(t + i) * 0.15, 0.1, 0.1)), suave((u - 0.2) * 1.25));
        }
        tl.escribir(etMetal, unidas === N_O2 ? 'Óxido de estaño (SnO₂)' : 'Estaño (Sn)');
        tl.escribir(pantalla, `${dec(250 + (abierto ? unidas * 0.27 : 0))} g`);
        if (e.fin) {
          if (!abierto) fin.preguntar('lavoisier');
          else fin.decir('Abierto, la masa <b>aumentó</b>: entró oxígeno desde afuera y se unió al metal. Para comprobar la ley hay que cerrar el recipiente.');
        }
      },
    };
  };
}

// proporciones en masa del carbonato de cobre, CuCO₃
const PARTE = [['Cobre', 0.5143, '#C8754A'], ['Carbono', 0.0972, '#3A3F4A'], ['Oxígeno', 0.3885, '#E5484D']];
const MUESTRAS = [{ x: -3.4, m: 10, n: 'De una mina' }, { x: 3.4, m: 25, n: 'Hecho en el laboratorio' }];

function proust(app, fin) {
  return (tl, zona) => {
    const verde = tl.mat({ color: '#2E9E7A', roughness: 0.75, flatShading: true });
    const mats = PARTE.map(p => tl.mat({ color: p[2], roughness: 0.5 }));
    const piezas = MUESTRAS.map((s) => {
      tl.cil(2.2, 0.2, tl.mat({ color: '#D9C2A0', roughness: 0.7 }), s.x, -3.1, 0);
      const polvo = new THREE.Group(); tl.raiz.add(polvo); polvo.position.set(s.x, -3, 0);
      const n = s.m === 10 ? 22 : 55;
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996, r = Math.sqrt(i / n) * (s.m === 10 ? 0.85 : 1.35);
        tl.bola(0.25, verde, Math.cos(a) * r, 0.22 + (1 - i / n) * (s.m === 10 ? 0.5 : 0.85), Math.sin(a) * r * 0.7, polvo);
      }
      tl.cartel(`${s.n}: ${s.m},0 g`, 0.44, s.x, -3.9, 0);
      // barra de porcentajes: los tres elementos apilados
      const barra = PARTE.map((p, i) => {
        const base = -2.9 + PARTE.slice(0, i).reduce((a, q) => a + q[1], 0) * 5.2;
        const b = tl.caja(1.3, 1, 0.9, mats[i], s.x, base, 0);
        const rot = tl.cartel(`${p[0]}: ${dec(s.m * p[1])} g · ${Math.round(p[1] * 100)} %`, 0.38, s.x + (s.x < 0 ? -2.5 : 2.5), base + p[1] * 2.6, 0.5, { borde: p[2] });
        return { b, rot, base, alto: p[1] * 5.2 };
      });
      return { polvo, barra };
    });
    tl.cartel('Carbonato de cobre (CuCO₃)', 0.5, 0, 3.3, 0);
    const razon = tl.cartel('Cobre : carbono : oxígeno = 5,3 : 1 : 4', 0.48, 0, -4.8, 0, { color: '#0F5132', fondo: '#E7F7EC', borde: '#9FD3B0' });

    const rep = reproductor({ pasos: [{ t: 'Pesar las muestras', dur: 1.5 }, { t: 'Descomponer', dur: 4 }, { t: 'Comparar', dur: 2 }], accion: { texto: 'Descomponer', icono: IC.play } });
    zona.append(
      texto('<b>Joseph Proust</b> analizó el mismo compuesto obtenido de lugares distintos. Encontró siempre los mismos elementos <b>en la misma proporción</b>.'),
      h('div', { 'data-dock': '' }, rep),
      texto('Se usan masas atómicas actuales.', 'suave'));
    fin.decir('Dos muestras de la misma sustancia, de distinto origen y tamaño. Apriete <b>Descomponer</b>.');

    return {
      caja: () => cajaDe(-7.6, -5.3, 7.6, 3.8),
      actualizar(dt) {
        const e = rep.actualizar(dt);
        const k = e.paso === 0 ? 0 : e.paso === 1 ? suave(e.k) : 1;
        piezas.forEach(({ polvo, barra }) => {
          polvo.visible = k < 0.98; polvo.scale.setScalar(Math.max(0.001, 1 - k));
          barra.forEach(({ b, rot, base, alto }) => {
            const a = Math.max(0.001, alto * k);
            b.scale.y = a; b.position.y = base * k + -2.9 * (1 - k) + a / 2;
            b.visible = k > 0.02; rot.visible = k > 0.9;
          });
        });
        razon.visible = e.paso === 2 || e.fin;
        if (e.fin) fin.preguntar('proust');
      },
    };
  };
}

export function escenaLeyes(app, grupo) {
  const fin = cierre(app, 'modelos/leyes', PREGUNTAS);
  const esc = conPartes(app, grupo, [['lavoisier', 'Lavoisier', lavoisier(app, fin)], ['proust', 'Proust', proust(app, fin)]], { titulo: 'Ley' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
