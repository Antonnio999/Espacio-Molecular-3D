// OA 15 · Carbono y silicio: por qué la vida está armada con carbono. Las formas de sus cadenas y la comparación
// con las cadenas de silicio, que arden solas en el aire.
import * as THREE from 'three';
import { h, carrusel, reproductor, segmentado, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, conPartes, taller, cajaDe, v3 } from './taller.js';
import { atomo, molecula, fuego, enTramo, azar } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { formulaCadena, ENERGIA_ENLACE } from './atomos_datos.js';
import { sonido } from '../../sonido.js';

/* ---------- una cadena a partir de sus carbonos (o silicios): los hidrógenos completan 4 enlaces ---------- */
function hidrogenos(pos, enl, i) {
  const vec = enl.filter((l) => l[0] === i || l[1] === i).map(([a, b, o]) => ({ d: pos[a === i ? b : a].clone().sub(pos[i]).normalize(), o }));
  const n = 4 - vec.reduce((s, x) => s + x.o, 0);
  const suma = vec.reduce((s, x) => s.add(x.d), v3()).negate();
  const doble = vec.some((x) => x.o === 2), triple = vec.some((x) => x.o === 3);
  if (n <= 0) return [];
  if (triple) return [vec[0].d.clone().negate()];
  if (doble) return [1, -1].map((s) => vec[0].d.clone().negate().applyAxisAngle(v3(0, 0, 1), s * Math.PI / 3));
  if (vec.length === 3) return [suma.normalize()];
  if (vec.length === 2) {
    const b = suma.normalize(), c = vec[0].d.clone().cross(vec[1].d).normalize();
    return [1, -1].map((s) => b.clone().multiplyScalar(0.58).addScaledVector(c, s * 0.81).normalize());
  }
  // un solo vecino (o ninguno): 3 o 4 hidrógenos repartidos como las puntas de un trípode
  const eje = vec.length ? vec[0].d.clone().negate() : v3(0, 1, 0);
  const u = v3(0, 0, 1).cross(eje).normalize(); if (!u.lengthSq()) u.set(1, 0, 0);
  const w = eje.clone().cross(u);
  const res = [0, 1, 2].map((k) => eje.clone().multiplyScalar(0.333).addScaledVector(u, 0.943 * Math.cos(k * 2.1 + 0.5)).addScaledVector(w, 0.943 * Math.sin(k * 2.1 + 0.5)));
  if (!vec.length) res.push(eje.clone().negate());
  return res;
}
function cadena(tl, padre, el, pos, enl, escala) {
  const g = new THREE.Group(); padre.add(g);
  const centro = pos.reduce((s, p) => s.add(p), v3()).divideScalar(pos.length);
  const q = pos.map((p) => p.clone().sub(centro).multiplyScalar(escala));
  const mat = tl.mat({ color: '#B9C0CC' });
  q.forEach((p) => { const a = atomo(el, (el === 'Si' ? 0.5 : 0.38) * Math.min(1, escala), true); a.position.copy(p); g.add(a); });
  enl.forEach(([i, j, o]) => {
    const lado = v3(0, 0, 1).cross(q[j].clone().sub(q[i])).normalize();
    for (let k = 0; k < o; k++) {
      const d = lado.clone().multiplyScalar((k - (o - 1) / 2) * 0.2 * escala);
      tl.varilla(q[i].clone().add(d), q[j].clone().add(d), (o > 1 ? 0.06 : 0.1) * escala, mat, g);
    }
  });
  const largo = (el === 'Si' ? 1.45 : 1.09) * escala;
  pos.forEach((_, i) => hidrogenos(pos, enl, i).forEach((d) => {
    const p = q[i].clone().addScaledVector(d, largo);
    const a = atomo('H', 0.25 * Math.min(1, escala), false); a.position.copy(p); g.add(a);
    tl.varilla(q[i], p, 0.06 * escala, mat, g);
  }));
  return g;
}
const recta = (n, L) => Array.from({ length: n }, (_, i) => v3(i * L * 0.82, (i % 2) * L * 0.57, 0));
const seguidos = (n) => Array.from({ length: n - 1 }, (_, i) => [i, i + 1, 1]);

/* ---------- formas del carbono ---------- */
export const FORMAS = [
  { id: 'butano', t: 'Butano', f: 'C₄H₁₀', idea: 'Cadena lineal', uso: 'Gas de encendedores y balones.', pos: () => recta(4, 1.54), enl: seguidos(4) },
  { id: 'isobutano', t: 'Isobutano', f: 'C₄H₁₀', idea: 'Cadena ramificada', uso: 'La misma fórmula que el butano, con otra forma.', pos: () => [v3(0, 0, 0), v3(0, 1.54, 0), v3(1.45, -0.51, 0), v3(-0.73, -0.51, 1.26)], enl: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
  { id: 'ciclohexano', t: 'Ciclohexano', f: 'C₆H₁₂', idea: 'Anillo', uso: 'Los azúcares y muchas vitaminas tienen anillos.', pos: () => Array.from({ length: 6 }, (_, i) => v3(1.45 * Math.cos(i * Math.PI / 3), i % 2 ? 0.25 : -0.25, 1.45 * Math.sin(i * Math.PI / 3))), enl: [...seguidos(6), [5, 0, 1]], giro: 0.55 },
  { id: 'eteno', t: 'Eteno', f: 'C₂H₄', idea: 'Enlace doble', uso: 'Hace madurar la fruta; se usa para fabricar plásticos.', pos: () => [v3(0, 0, 0), v3(1.34, 0, 0)], enl: [[0, 1, 2]] },
  { id: 'etino', t: 'Etino', f: 'C₂H₂', idea: 'Enlace triple', uso: 'Acetileno de los sopletes.', pos: () => [v3(0, 0, 0), v3(1.2, 0, 0)], enl: [[0, 1, 3]] },
];

function formas(app, fin) {
  return (tl, zona) => {
    let actual = FORMAS[0], sub = null, tls = null, red = null, reloj = 0, espera = 0;
    const vistas = new Set();
    const car = carrusel(app, { etiqueta: 'Cadena', valor: actual.id, unidad: 'cadenas', alCambiar: (id) => poner(id), items: FORMAS.map((f) => ({ id: f.id, t: f.t, sub: f.f, mini: miniAtomos(['C', 'C', 'H']) })) });
    const uso = h('p', { class: 'ptxt' });
    zona.append(
      texto('El carbono forma <b>4 enlaces</b> y se une a otros carbonos: cadenas, ramas, anillos y enlaces dobles o triples.'),
      h('div', { 'data-dock': '' }, car), uso,
      texto('Con C, H, O y N se forman <b>aminoácidos</b> (y con ellos proteínas), azúcares, grasas y vitaminas.', 'suave'));
    function poner(id) {
      actual = FORMAS.find((f) => f.id === id);
      vistas.add(id); espera = 0; sonido.tocar('enlace');
      if (sub) { liberarGrupo(app, sub); tls.salir(); }
      sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
      const pos = actual.pos();
      red = cadena(tls, tls.raiz, 'C', pos, actual.enl, 1.45);
      red.rotation.x = actual.giro || 0.12;
      rotulo(tls, `${actual.t}, ${actual.f}`, 0, 3.15, { prio: 3, extra: COLOR_FUERTE });
      rotulo(tls, actual.idea, 0, -3.1, { prio: 3 });
      ponerTexto(uso, actual.uso);
      car.poner(id);
      fin.decir(`<b>${actual.t}.</b> ${actual.idea}. Gire la figura para verla en 3D.`);
    }
    poner(actual.id);
    app.extra.vida = { parte: 'formas', forma: () => actual.id, vistas: () => vistas.size };
    return {
      dir: v3(0, 0.1, 1),
      caja: () => cajaDe(-5.2, -3.4, 5.2, 3.45),
      actualizar(dt) {
        reloj += dt; red.rotation.y = 0.3 * Math.sin(reloj * 0.6);
        if (vistas.size >= 3 && espera >= 0) { espera += dt; if (espera > 1.5) { espera = -1; fin.preguntar('base'); } }
      },
      salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); sub = null; } },
    };
  };
}

/* ---------- carbono frente a silicio ---------- */
function silicio(app, fin) {
  return (tl, zona) => {
    let n = 1, sub = null, tls = null, obj = null, listo = false;
    const rep = reproductor({ pasos: [{ t: 'Entra aire', dur: 2.5 }, { t: 'Lo que pasa', dur: 3.5 }], accion: { texto: 'Dejar entrar aire (O₂)', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    const nombres = h('p', { class: 'ptxt' });
    zona.append(
      texto('El <b>silicio</b> está justo debajo del carbono en la tabla y también forma 4 enlaces. ¿Por qué la vida no está hecha de silicio?'),
      h('div', { 'data-dock': '' }, h('span', { class: 'dk-t' }, 'Átomos en la cadena'), segmentado([[1, '1'], [2, '2'], [3, '3'], [4, '4']], n, (v) => poner(v))),
      h('div', { 'data-dock': '' }, rep), nombres, estado,
      h('table', { class: 'tablita compacta', 'data-quedar': '' }, h('thead', {}, h('tr', {}, h('th', {}, 'Enlace'), h('th', {}, 'Energía para romperlo'))),
        h('tbody', {}, ...['C–C', 'Si–Si', 'C–O', 'Si–O'].map((k) => h('tr', {}, h('td', {}, k), h('td', {}, `${ENERGIA_ENLACE[k]} kJ/mol`))))),
      texto('El enlace Si–Si es más débil y el Si–O muy fuerte: donde hay oxígeno, el silicio termina formando SiO₂.', 'suave'));

    function oxido(tls, padre) {
      const g = new THREE.Group(); padre.add(g);
      const palo = tls.mat({ color: '#B9C0CC' }), D = 1.05;
      const si = [[-1, -0.5], [1, -0.5], [-1, 0.9], [1, 0.9], [0, 0.2]];
      const enl = [[0, 4], [1, 4], [2, 4], [3, 4], [0, 1], [2, 3]];
      si.forEach(([x, y]) => { const a = atomo('Si', 0.4, true); a.position.set(x * D * 1.25, y * D, 0); g.add(a); });
      enl.forEach(([i, j]) => {
        const p = v3(si[i][0] * D * 1.25, si[i][1] * D), q = v3(si[j][0] * D * 1.25, si[j][1] * D);
        const o = p.clone().lerp(q, 0.5); o.z = 0.25;
        const a = atomo('O', 0.3, false); a.position.copy(o); g.add(a);
        tls.varilla(p, o, 0.08, palo, g); tls.varilla(o, q, 0.08, palo, g);
      });
      return g;
    }

    function poner(v) {
      n = v; sonido.tocar('enlace', { n: Math.min(3, v) });
      if (sub) { liberarGrupo(app, sub); tls.salir(); }
      sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
      const izq = new THREE.Group(), der = new THREE.Group(); izq.position.set(-3.5, 0, 0); der.position.set(3.5, 0, 0); tls.raiz.add(izq, der);
      const s = n > 2 ? 1 : 1.2;
      cadena(tls, izq, 'C', recta(n, 1.54), seguidos(n), s).rotation.x = 0.12;
      const silano = cadena(tls, der, 'Si', recta(n, 1.9), seguidos(n), s * 0.92); silano.rotation.x = 0.12;
      const sio2 = oxido(tls, der); sio2.visible = false;
      const fuegos = [-1.4, 0, 1.4].map((x) => fuego(tls, ['#F08A24', '#F4C542', '#E0571F'], x, -1.0, 0.8, 1.1, der));
      const aire = Array.from({ length: 6 }, (_, i) => { const m = molecula('o2', 0.45, false); m.rotation.z = azar(i, 8) * 3; tls.raiz.add(m); return m; });
      const agua = Array.from({ length: 4 }, (_, i) => { const m = molecula('h2o', 0.45, false); m.rotation.z = azar(i, 6) * 6; der.add(m); return m; });
      rotulo(tls, `${formulaCadena('C', n)}\ncadena de carbono`, -3.5, 2.75, { prio: 3 });
      const eSi = rotulo(tls, ' ', 3.5, 2.75, { prio: 3 });
      const eC = rotulo(tls, ' ', -3.5, -2.75, { prio: 3, extra: COLOR_FUERTE });
      const eR = rotulo(tls, ' ', 3.5, -2.75, { prio: 3, extra: COLOR_ROJO });
      obj = { silano, sio2, fuegos, aire, agua, eSi, eC, eR, o2: -1 };
      escribir(tl, eSi, `${formulaCadena('Si', n)}\ncadena de silicio`);
      ponerTexto(nombres, `Se comparan ${formulaCadena('C', n)} y ${formulaCadena('Si', n)}.`);
      rep.reiniciar(); listo = false;
      fin.decir('Apriete <b>Dejar entrar aire</b>. ¿Qué cadena aguanta?');
    }
    poner(1);
    app.extra.vida = { parte: 'si', n: () => n, t: () => rep.estado().t, silano: () => obj.silano.visible, sio2: () => obj.sio2.visible };
    let reloj = 0;
    return {
      dir: v3(0, 0.08, 1),
      caja: () => cajaDe(-6.7, -3.3, 6.7, 3.5),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        reloj += dt;
        const o = obj, t = e.t;
        o.aire.forEach((m, i) => {
          const k = enTramo(t, i * 0.12, 1.8 + i * 0.12);
          m.visible = !e.nuevo && t < 3.2;
          m.position.set((i % 2 ? 3.5 : -3.5) + (Math.floor(i / 2) - 1) * 1.3, 5 - 3.2 * k - (i % 3) * 0.2, 0.6);
        });
        const arde = !e.nuevo && t > 2.3;
        const fuerza = arde ? (t < 4.8 ? enTramo(t, 2.3, 2.8) : 1 - enTramo(t, 4.8, 5.6)) : 0;
        o.fuegos.forEach((f, i) => f.vivir(reloj + i, fuerza));
        const hecho = !e.nuevo && t > 3.9;
        o.silano.visible = !hecho; o.sio2.visible = hecho;
        o.agua.forEach((m, i) => {
          m.visible = hecho;
          m.position.set(-1.8 + i * 1.2, 1.35 + 0.3 * Math.sin(reloj * 2 + i), 0.4);
        });
        escribir(tl, o.eC, e.nuevo ? 'sin aire' : t < 2.5 ? 'llega el O₂' : 'sigue igual: necesita una chispa');
        escribir(tl, o.eR, e.nuevo ? 'sin aire' : t < 2.5 ? 'llega el O₂' : hecho ? 'quedó SiO₂ sólido y agua' : '¡arde sola!');
        ponerTexto(estado, e.nuevo ? 'Las dos cadenas están sin aire.' : t < 2.5 ? 'Entra oxígeno a temperatura ambiente.' : 'El silano se enciende solo. El alcano no cambia: para arder hay que encenderlo.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('sio2'); }
        if (!e.fin && listo) { listo = false; fin.ocultar(); }
      },
      salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); sub = null; } },
    };
  };
}

export function escenaCadenas(app, grupo) {
  app.limitarGiro(v3(0, 0.1, 1), 55);
  const fin = cierre(app, 'vida/cadenas', [
    { id: 'base', q: '¿Por qué el carbono es la base de las moléculas de la vida?', op: ['Forma 4 enlaces y cadenas estables de muchas formas', 'Es el elemento más abundante de la Tierra', 'Es un metal muy resistente'], ok: 0,
      si: 'Cadenas, ramas, anillos, enlaces dobles: millones de moléculas distintas.', no: 'Mire las formas: ¿cuántas cosas distintas puede armar con carbono?' },
    { id: 'sio2', q: '¿Qué forma el silicio cuando se une con el oxígeno?', op: ['SiO₂, un sólido en red (arena, cuarzo)', 'Un gas como el CO₂ que las plantas usan en la fotosíntesis', 'Nada: el silicio no reacciona'], ok: 0,
      si: 'El CO₂ es un gas que entra y sale de los seres vivos; el SiO₂ se queda como roca.', no: 'Mire lo que queda a la derecha después de arder.' },
  ], { unaVez: true });
  const esc = conPartes(app, grupo, [['formas', 'Formas', formas(app, fin)], ['si', 'Carbono o silicio', silicio(app, fin)]], { titulo: 'Ver' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
