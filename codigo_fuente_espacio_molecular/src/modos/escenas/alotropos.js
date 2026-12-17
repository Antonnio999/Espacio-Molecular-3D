// OA 13 · Alótropos: un mismo elemento unido de distintas maneras. Oxígeno (O₂ y O₃, con la luz ultravioleta) y
// carbono (diamante, grafito, grafeno y fulereno C₆₀) con una prueba: empujar y pasar corriente.
import * as THREE from 'three';
import { h, carrusel, reproductor, ponerTexto, IC } from '../../ui.js';
import { ponerCilindro, GEO } from '../../graficos.js';
import { texto, liberarGrupo, miniAtomos } from '../comun.js';
import { cierre, conPartes, taller, cajaDe, v3 } from './taller.js';
import { atomo, enTramo, nube } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { diamante, grafito, grafeno, fulereno } from './atomos_datos.js';

/* ---------- oxígeno ---------- */
function enlace(tl, mat, punteado = false) {
  const palos = Array.from({ length: punteado ? 4 : 1 }, () => tl.malla(GEO.cil, mat));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3();
  return (p, q, lado = 0, ver = true) => {
    d.subVectors(q, p); n.set(-d.y, d.x, 0).normalize().multiplyScalar(lado);
    palos.forEach((c, i) => {
      c.visible = ver;
      const k0 = punteado ? i / 4 + 0.03 : 0, k1 = punteado ? i / 4 + 0.17 : 1;
      ponerCilindro(c, a.copy(p).addScaledVector(d, k0).add(n), b.copy(p).addScaledVector(d, k1).add(n), punteado ? 0.07 : 0.12);
    });
  };
}

function oxigeno(app, fin) {
  return (tl, zona) => {
    const rep = reproductor({ pasos: [{ t: 'Llega la luz UV', dur: 3 }, { t: 'El ozono se separa', dur: 3 }, { t: 'Se vuelve a formar', dur: 3.5 }], accion: { texto: 'Llega luz UV', icono: IC.play } });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    zona.append(
      texto('El oxígeno puede formar <b>dos sustancias distintas</b>: O₂ y O₃ (ozono). Las dos tienen solo átomos de oxígeno.'),
      h('div', { 'data-dock': '' }, rep), estado,
      h('table', { class: 'tablita compacta', 'data-quedar': '' }, h('tbody', {},
        h('tr', {}, h('td', {}, h('b', {}, 'O₂')), h('td', {}, '2 átomos · lo respiramos · 21 % del aire')),
        h('tr', {}, h('td', {}, h('b', {}, 'O₃')), h('td', {}, '3 átomos en ángulo (117°) · olor fuerte')))),
      texto('Arriba, en la <b>estratósfera</b> (15 a 35 km), el ozono absorbe luz ultravioleta y protege a los seres vivos. Cerca del suelo irrita los pulmones: es un contaminante.', 'suave'));

    const mat = tl.mat({ color: '#B9C0CC' });
    // O2 a la izquierda (enlace doble)
    const A = v3(-5.3, 0.2), B = v3(-3.8, 0.2);
    [A, B].forEach((p) => { const a = atomo('O', 0.7); a.position.copy(p); tl.raiz.add(a); });
    enlace(tl, mat)(A, B, 0.2); enlace(tl, mat)(A, B, -0.2);
    // O3: central, izquierdo y derecho (a 116,8°); el derecho es el que se suelta
    const L = 1.75, medio = (116.8 / 2) * Math.PI / 180;
    const C = v3(1.6, 0.8), I = v3(C.x - L * Math.sin(medio), C.y - L * Math.cos(medio)), D = v3(C.x + L * Math.sin(medio), C.y - L * Math.cos(medio));
    const bolas = [C, I, D].map((p) => { const a = atomo('O', 0.7); a.position.copy(p); tl.raiz.add(a); return a; });
    // en el ozono los dos enlaces son iguales: “uno y medio” (un palo entero y otro punteado)
    const enI = enlace(tl, mat), enD = enlace(tl, mat), dobI = enlace(tl, mat, true), dobD = enlace(tl, mat, true), dobleI = enlace(tl, mat);
    const uv = nube(tl, 14, tl.mat({ color: '#8E44AD', emissive: new THREE.Color('#8E44AD'), emissiveIntensity: 0.6 }));
    const calor = nube(tl, 18, tl.mat({ color: '#F08A24', emissive: new THREE.Color('#E0571F'), emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }));
    rotulo(tl, 'Un solo elemento: oxígeno', -0.4, 3.3, { prio: 2, extra: COLOR_FUERTE });
    rotulo(tl, 'Oxígeno, O₂\nel que respiramos', -4.55, -1.6, { prio: 2 });
    rotulo(tl, 'Ozono, O₃\nfiltra luz ultravioleta', 1.6, -1.6, { prio: 2 });
    const lUV = rotulo(tl, 'Luz ultravioleta (UV)', 5.0, 3.1, { prio: 2, extra: {} });
    const lSuelto = rotulo(tl, 'átomo O suelto', 4.9, 1.9, { prio: 2 });
    const lCalor = rotulo(tl, 'se libera calor', 5.35, -0.2, { prio: 2, extra: COLOR_ROJO });
    fin.decir('Apriete <b>Llega luz UV</b>. ¿Qué le pasa al ozono?');
    let listo = false;
    app.extra.vida = { parte: 'oxigeno', t: () => rep.estado().t, suelto: () => bolas[2].position.distanceTo(C) > L * 1.3 };
    const lejos = v3(4.9, 1.2), p = new THREE.Vector3();
    return {
      dir: v3(0, 0.08, 1),
      caja: () => cajaDe(-6.6, -2.5, 6.8, 3.7),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        const t = e.t;
        const separa = enTramo(t, 3, 4.6), vuelve = enTramo(t, 6, 7.6);
        const s = separa * (1 - vuelve);
        p.copy(D).lerp(lejos, s); p.y += Math.sin(Math.PI * s) * 0.4;
        bolas[2].position.copy(p);
        // sin el tercer átomo, quedan dos unidos por un enlace doble (O₂)
        const solo = s > 0.3;
        enI(C, I, 0.15);
        dobI(C, I, -0.15, !solo);
        dobleI(C, I, -0.15, solo);
        enD(C, p, 0.12, !solo);
        dobD(C, p, -0.14, !solo);
        const k = enTramo(t, 0, 3);
        uv.poner((i) => {
          if (e.nuevo || t > 3.4) return null;
          const q = k * 1.25 - i * 0.03;
          if (q < 0 || q > 1) return null;
          return [6.2 + (D.x + 0.5 - 6.2) * q + Math.sin(q * 22) * 0.2, 2.6 + (D.y + 0.4 - 2.6) * q + Math.cos(q * 22) * 0.2, 0.4, 0.1];
        });
        const h2 = enTramo(t, 7.4, 9.4);
        calor.poner((i) => {
          if (h2 <= 0 || h2 >= 0.999) return null;
          const a = (i / 18) * Math.PI * 2;
          return [C.x + Math.cos(a) * (0.9 + 2.6 * h2), C.y + Math.sin(a) * (0.9 + 1.9 * h2), 0.2, 0.11 * (1 - h2) + 0.03];
        });
        lUV.visible = !e.nuevo && t < 3.4;
        lSuelto.visible = solo;
        lCalor.visible = t > 7.4;
        ponerTexto(estado, e.nuevo ? 'El ozono está en la estratósfera.' : t < 3 ? 'Llega un rayo de luz ultravioleta del Sol.' : t < 6 ? 'La energía UV rompe el O₃: queda O₂ y un átomo O suelto.' : e.fin ? 'El O suelto se une a un O₂: vuelve el ozono. La luz UV terminó convertida en calor.' : 'El átomo suelto se une otra vez y se libera calor.');
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; fin.preguntar('ozono'); }
        if (!e.fin && listo) { listo = false; fin.ocultar(); }
      },
      salir() {},
    };
  };
}

/* ---------- carbono ---------- */
const FORMAS = [
  { id: 'diamante', t: 'Diamante', sub: 'red en 3D', vecinos: '4', conduce: 'No', uso: 'Cortar y pulir; joyas', arma: diamante, escala: 0.82, giro: [0.34, -0.55],
    titulo: 'Diamante: cada C unido a 4 en todas direcciones', empujar: 'No se deforma: es de los materiales más duros', corriente: 'No conduce: sus electrones están fijos en los enlaces' },
  { id: 'grafito', t: 'Grafito', sub: 'láminas', vecinos: '3', conduce: 'Sí', uso: 'Lápices, electrodos', arma: grafito, escala: 0.62, giro: [-Math.PI / 2 + 0.5, 0],
    titulo: 'Grafito: láminas apiladas y unidas débilmente', empujar: 'Las láminas se deslizan: así pinta el lápiz', corriente: 'Conduce: hay electrones que se mueven en cada lámina' },
  { id: 'grafeno', t: 'Grafeno', sub: 'una lámina', vecinos: '3', conduce: 'Sí, muy bien', uso: 'Electrónica (en investigación)', arma: grafeno, escala: 0.56, giro: [-0.55, 0],
    titulo: 'Grafeno: una sola lámina de grafito', empujar: 'Se dobla sin romperse: es muy resistente', corriente: 'Conduce muy bien a lo largo de la lámina' },
  { id: 'fulereno', t: 'Fulereno C₆₀', sub: 'molécula', vecinos: '3', conduce: 'Muy poco', uso: 'Investigación y medicina', arma: fulereno, escala: 0.76, giro: [0.3, 0.2],
    titulo: 'Fulereno C₆₀: una molécula de 60 carbonos', empujar: 'Gira como una pelota: 12 pentágonos y 20 hexágonos', corriente: 'Casi no conduce: la corriente no pasa fácil entre pelotas' },
];

function carbono(app, fin) {
  return (tl, zona) => {
    let actual = FORMAS[0], sub = null, tls = null, obj = null, listo = false;
    const rep = reproductor({ pasos: [{ t: 'Empujar', dur: 4 }, { t: 'Pasar corriente', dur: 4 }], accion: { texto: 'Probar', icono: IC.play } });
    const car = carrusel(app, { etiqueta: 'Forma del carbono', valor: actual.id, unidad: 'formas', alCambiar: (id) => poner(id), items: FORMAS.map((f) => ({ id: f.id, t: f.t, sub: f.sub, mini: miniAtomos(['C', 'C', 'C']) })) });
    const estado = h('p', { class: 'nota-estado', role: 'status' });
    const filas = FORMAS.map((f) => h('tr', {}, h('td', {}, h('b', {}, f.t)), h('td', {}, f.vecinos), h('td', {}, f.conduce)));
    zona.append(
      texto('Son <b>solo átomos de carbono</b>. Cambia la forma en que se unen y por eso cambian sus propiedades.'),
      h('div', { 'data-dock': '' }, car, rep), estado,
      h('table', { class: 'tablita compacta', 'data-quedar': '' }, h('thead', {}, h('tr', {}, h('th', {}, 'Forma'), h('th', {}, 'Vecinos'), h('th', {}, 'Conduce'))), h('tbody', {}, ...filas)),
      texto('Los 4 se llaman <b>alótropos</b> del carbono.', 'suave'));

    function poner(id) {
      actual = FORMAS.find((f) => f.id === id);
      if (sub) { liberarGrupo(app, sub); tls.salir(); }
      sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
      const e = actual.arma();
      const red = new THREE.Group(); red.rotation.set(actual.giro[0], actual.giro[1], 0); red.scale.setScalar(actual.escala); tls.raiz.add(red);
      const base = e.pos.map((p) => new THREE.Vector3(...p));
      const bolas = base.map((p) => { const a = atomo('C', 0.34, false); a.position.copy(p); red.add(a); return a; });
      const pent = new Set();
      if (e.anillos) e.anillos[5].forEach((a) => a.forEach((i, k) => pent.add([i, a[(k + 1) % 5]].sort((x, y) => x - y).join())));
      const matE = tls.mat({ color: '#B9C0CC' }), matP = tls.mat({ color: '#F59E0B', emissive: new THREE.Color('#7A4A00'), emissiveIntensity: 0.5 });
      const palos = e.enl.map(([i, j]) => ({ i, j, m: tls.malla(GEO.cil, pent.has([i, j].sort((x, y) => x - y).join()) ? matP : matE, 0, 0, 0, red) }));
      // lo que empuja desde arriba, la marca del lápiz y los electrones de la corriente
      const prensa = tls.caja(3, 0.35, 1.6, tls.mat({ color: '#5B667A', metalness: 0.4 }), 0, 3.5, 0);
      const marca = tls.caja(1, 0.04, 1.2, tls.basico({ color: '#6B7280' }), 0, -2.75, 0);
      const elec = nube(tls, 16, tls.mat({ color: '#2B5FD9', emissive: new THREE.Color('#2B5FD9'), emissiveIntensity: 0.7 }));
      rotulo(tls, actual.titulo, 0, 3.2, { prio: 3, extra: COLOR_FUERTE });
      const res = rotulo(tls, ' ', 0, -3.45, { prio: 3 });
      obj = { e, red, base, bolas, palos, prensa, marca, elec, res, pent };
      rep.reiniciar(); listo = false;
      filas.forEach((f, i) => f.classList.toggle('sel', FORMAS[i].id === actual.id));
      car.poner(id);
      fin.decir(`<b>${actual.t}.</b> Apriete <b>Probar</b>: se empuja y se le pasa corriente.`);
      estado.hidden = true;
      mover(0);
    }

    const ancho = () => (actual.id === 'grafeno' ? 3.9 : actual.id === 'grafito' ? 3.6 : 3.1);
    const _p = new THREE.Vector3();
    function mover(t) {
      const o = obj;
      const emp = t > 0 && t < 4 ? Math.sin(Math.PI * enTramo(t, 0, 4)) : 0;
      const k = enTramo(t, 0.6, 3.4);
      o.bolas.forEach((b, i) => {
        b.position.copy(o.base[i]);
        if (actual.id === 'grafito' && o.e.capa[i] === 2) b.position.x += 3.4 * k;
        if (actual.id === 'grafeno') b.position.z += Math.sin(o.base[i].x * 0.75) * 1.5 * emp;
      });
      o.palos.forEach(({ i, j, m }) => ponerCilindro(m, o.bolas[i].position, o.bolas[j].position, 0.11));
      o.red.rotation.z = actual.id === 'fulereno' ? enTramo(t, 0, 4) * Math.PI * 1.5 : 0;
      o.prensa.visible = emp > 0.02 && actual.id === 'diamante';
      o.prensa.position.y = 3.9 - emp * 1.25;
      o.marca.visible = actual.id === 'grafito' && t > 0.8;
      o.marca.scale.x = 0.01 + 4 * k; o.marca.position.x = -1 + 2 * k;
      // electrones: cruzan donde hay corriente; en el diamante y el C₆₀ no pasan
      const corre = t >= 4;
      const pasa = actual.id === 'grafito' || actual.id === 'grafeno';
      const W = ancho();
      o.elec.poner((i) => {
        if (!corre) return null;
        const fase = ((i / 16) + (t - 4) * (actual.id === 'grafeno' ? 0.55 : 0.35)) % 1;
        const fila = (i % 4) - 1.5;
        if (pasa) return [-W - 0.6 + fase * (2 * W + 1.2), fila * 0.5 + Math.sin(fase * 12 + i) * 0.08, 1.4, 0.11];
        return [-W - 1.1 + Math.abs(Math.sin(fase * Math.PI * 2)) * 0.5, fila * 0.5, 1.4, 0.11];
      });
      const txt = t <= 0 ? 'Cada esfera es un átomo de carbono' : t < 4 ? actual.empujar : actual.corriente;
      escribir(tl, o.res, txt);
    }
    poner(actual.id);
    app.extra.vida = { parte: 'carbono', forma: () => actual.id, t: () => rep.estado().t, atomos: () => obj.base.length, conduce: () => actual.conduce };
    return {
      dir: v3(0, 0.1, 1),
      caja: () => cajaDe(-6.2, -3.8, 6.2, 3.6),
      actualizar(dt) {
        const e = rep.actualizar(Math.min(dt, 1 / 20));
        mover(e.t);
        ponerTexto(estado, e.nuevo ? 'Primero se empuja y después se le pasa corriente.' : e.t < 4 ? actual.empujar : actual.corriente);
        estado.hidden = false;
        if (e.fin && !listo) { listo = true; if (actual.id === 'diamante') fin.preguntar('solo'); else if (actual.id === 'grafito') fin.preguntar('grafito'); }
        if (!e.fin && listo) { listo = false; fin.ocultar(); }
      },
      salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); sub = null; } },
    };
  };
}

export function escenaAlotropos(app, grupo) {
  app.limitarGiro(v3(0, 0.1, 1), 45);
  const fin = cierre(app, 'sustancias/alotropos', [
    { id: 'ozono', q: '¿El ozono (O₃) es un compuesto?', op: ['No: es un elemento, tiene solo átomos de oxígeno', 'Sí, porque tiene 3 átomos', 'Sí, porque es distinto del O₂'], ok: 0,
      si: 'O₂ y O₃ son dos alótropos del mismo elemento.', no: 'Un compuesto une elementos distintos: ¿cuántos elementos hay aquí?' },
    { id: 'solo', q: '¿Qué tienen en común el diamante y el grafito?', op: ['Solo átomos de carbono, unidos de distinta forma', 'La misma dureza', 'Los dos son compuestos'], ok: 0,
      si: 'Cambia cómo se unen los átomos, y con eso las propiedades.', no: 'Mire de qué elemento es cada esfera.' },
    { id: 'grafito', q: '¿Por qué el grafito deja marca en el papel?', op: ['Sus láminas están unidas débilmente y se desprenden', 'Porque el carbono se derrite', 'Porque sus átomos se separan uno a uno'], ok: 0,
      si: 'Las láminas se deslizan y quedan en el papel.', no: 'Mire el empuje: ¿qué se mueve, átomos sueltos o una lámina entera?' },
  ], { unaVez: true });
  const esc = conPartes(app, grupo, [['oxigeno', 'Oxígeno', oxigeno(app, fin)], ['carbono', 'Carbono', carbono(app, fin)]], { titulo: 'Elemento' });
  return { ...esc, salir() { esc.salir(); fin.quitar(); } };
}
