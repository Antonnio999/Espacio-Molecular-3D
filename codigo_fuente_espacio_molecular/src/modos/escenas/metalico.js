// Enlace metálico: la red de iones con su mar de electrones, la pila y “golpear el metal” paso a paso.
// El golpe se dibuja según el instante que pide el reproductor: se puede pausar, retroceder y repetir.
import * as THREE from 'three';
import { crearChoques } from '../../choques3d_calc.js';
import { h, seccion, segmentado, interruptor, reproductor, cargaTexto, aviso, notaEstado, destinoAvisos } from '../../ui.js';
import { EL, colorDe } from '../../quimica.js';
import { GEO, matElemento, matColor, spriteSimbolo, spriteTexto, alFrente, flecha, ponerFlecha } from '../../graficos.js';
import { letrero, texto, lista, rnd, propia } from '../comun.js';
import { suave } from './util.js';
import { sonido } from '../../sonido.js';
import { crearCruce } from '../../sonido_app.js';

const METALES = { Na: { tipo: 'bcc', e: 1, r: 1.0 }, Cu: { tipo: 'fcc', e: 1, r: 0.9 }, Al: { tipo: 'fcc', e: 3, r: 0.85 }, Fe: { tipo: 'bcc', e: 2, r: 0.9 } };
const RED_REAL = { bcc: 'cúbica centrada en el cuerpo', fcc: 'cúbica centrada en las caras' };
const PASO = 2.1, NX = 5, NY = 3, NZ = 3;
const CAJA = new THREE.Vector3(NX * PASO / 2, NY * PASO / 2, NZ * PASO / 2);
const TINTES = ['#0F9D8A', '#D6457A', '#F59E0B']; // capa de abajo, del medio y de arriba
// cuánto se corre lo que está a la altura “y” cuando el golpe va en “s” (0 a 1): nada abajo, 1 paso al medio, 2 arriba
export const corrida = (y, s) => s * PASO * Math.max(0, Math.min(2, (y + PASO) / PASO));

const PASOS = [
  { t: 'Antes', dur: 3, txt: 'Los iones están ordenados en capas. Los electrones se mueven entre todos.' },
  { t: 'El golpe', dur: 2.5, txt: 'El golpe empuja una capa.' },
  { t: 'Se desliza', dur: 4, txt: 'Las capas se deslizan y el mar de electrones las acompaña.' },
  { t: 'Sigue unido', dur: 3, txt: 'Cada ion sigue rodeado de electrones: el metal cambia de forma y no se rompe. Es <b>maleable</b>.' },
  { t: 'Comparar con un cristal de sal', dur: 6, txt: 'En un cristal iónico quedan enfrentadas cargas iguales: se repelen y el cristal se quiebra.' },
];

// lo que se debe ver entero en cada momento (no se mide la escena: la pila y el martillo escondidos la agrandarían)
const cajaDe = (x0, y0, x1, y1) => new THREE.Box3(new THREE.Vector3(x0, y0, -3.2), new THREE.Vector3(x1, y1, 3.2));
const VISTAS = {
  base: [cajaDe(-6.2, -4.2, 8.4, 5.6), new THREE.Vector3(0.3, 0.25, 1)],
  golpe: [cajaDe(-8.4, -4.2, 9.4, 6.6), new THREE.Vector3(0.15, 0.22, 1)],
  comparar: [cajaDe(-7.3, -4.2, 19.6, 5.8), new THREE.Vector3(0.04, 0.2, 1)],
  pila: [cajaDe(-7.3, -4.3, 7.3, 10.5), new THREE.Vector3(0.15, 0.15, 1)],
};

export const MAZO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l5 5-3 3-5-5z"/><path d="M12.5 9.5 4 18l2 2 8.5-8.5"/></svg>';
export function crearMartillo() {
  const mango = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4, 12), matColor('#9A6B3F'));
  const cabeza = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 1.3), matColor('#59606E'));
  mango.userData.soloGeo = cabeza.userData.soloGeo = true;
  const mart = new THREE.Group(); mango.position.y = 2.4; mart.add(mango, cabeza);
  mart.visible = false;
  return mart;
}
const pieza = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.userData.soloGeo = true; return m; };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _sv = new THREE.Vector3(), _p = new THREE.Vector3();

export function escenaMetalico(app, grupo) {
  const st = { s: 'Na', pila: false, clave: -1, vista: '' };
  let red = null; // lo que se arma de nuevo al cambiar de metal

  /* ---------- el metal ---------- */
  function armar(s) {
    quitarRed();
    const g = new THREE.Group(); grupo.add(g);
    const dato = METALES[s], radio = dato.r * 0.62;
    const mats = TINTES.map(() => matElemento(s).clone());
    const iones = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
      const m = new THREE.Mesh(GEO.esfera, mats[j]);
      m.scale.setScalar(radio);
      m.userData.base = new THREE.Vector3((i - (NX - 1) / 2) * PASO, (j - (NY - 1) / 2) * PASO, (k - (NZ - 1) / 2) * PASO);
      m.userData.capa = j; m.position.copy(m.userData.base);
      g.add(m); iones.push(m);
      // todos los iones llevan su símbolo, siempre en la cara que mira a la cámara
      const t = spriteSimbolo(`${s}${cargaTexto(dato.e)}`, 0.42, colorDe(s)); m.add(t); t.scale.multiplyScalar(1 / radio); alFrente(t);
    }
    // el mar: cada electrón se mueve a sus anchas, repartido parejo a la altura de las tres capas
    const n = Math.min(160, iones.length * dato.e);
    const inst = new THREE.InstancedMesh(GEO.esferaB, matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.7 }), n);
    inst.userData.mar = true; inst.frustumCulled = false; g.add(inst);
    const el = Array.from({ length: n }, (_, i) => {
      const y0 = (i % NY - (NY - 1) / 2) * PASO;
      return { y0, m: 1, bolas: [[0, 0, 0, 0.12]], min: { y: y0 - 1.07 }, max: { y: y0 + 1.07 }, x: new THREE.Vector3(), p: new THREE.Vector3(rnd(-1, 1) * CAJA.x, y0 + rnd(-0.95, 0.95), rnd(-1, 1) * CAJA.z), v: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(2.5) };
    });
    // líneas suaves entre cada ion y los dos electrones que tiene más cerca
    const geoL = new THREE.BufferGeometry(); geoL.setAttribute('position', new THREE.BufferAttribute(new Float32Array(iones.length * 4 * 3), 3));
    const matL = new THREE.LineBasicMaterial({ color: '#2B6FE0', transparent: true, opacity: 0, depthWrite: false });
    const lineas = new THREE.LineSegments(geoL, matL); lineas.frustumCulled = false; lineas.visible = false; g.add(lineas);
    // los electrones pasan entre los iones, sin atravesarlos (los iones vibran un poco: por eso el margen)
    const fijos = iones.map((m) => ({ p: m.userData.base, v: new THREE.Vector3(), fijo: true, bolas: [[0, 0, 0, radio + 0.05]] }));
    const choques = crearChoques({ cuerpos: [...el, ...fijos] }); choques.acomodar();
    red = { choques, g, mats, iones, inst, el, lineas, geoL, matL, base: matElemento(s).color };
  }
  function quitarRed() {
    if (!red) return;
    red.g.traverse((o) => { if (o.isSprite) o.material.dispose(); });
    grupo.remove(red.g);
    red.mats.forEach((m) => m.dispose()); red.inst.dispose(); red.geoL.dispose(); red.matL.dispose();
    red = null;
  }

  /* ---------- la pila: dos placas, el cable y una ampolleta que se enciende con la corriente ---------- */
  const pila = new THREE.Group(); grupo.add(pila); pila.visible = false;
  const placaA = pieza(new THREE.BoxGeometry(0.25, 7, 7), matColor('#2A2F3A')); placaA.position.x = -CAJA.x - 1.1;
  const placaB = pieza(new THREE.BoxGeometry(0.25, 7, 7), matColor('#E5484D')); placaB.position.x = CAJA.x + 1.1;
  const polo = (t, x) => { const s = spriteTexto(t, 0.45, { color: '#17202E', fondo: '#FFFFFF', borde: '#D5DBE5', tam: 46, peso: 800, padding: 16, depthTest: false }); s.position.set(x, 4.3, 0); return s; };
  const cable = pieza(new THREE.TorusGeometry(CAJA.x + 1.1, 0.06, 6, 60, Math.PI), matColor('#5B667A')); cable.position.y = 3.5;
  const matAmp = new THREE.MeshStandardMaterial({ color: '#FFF3C4', emissive: '#FFC83D', emissiveIntensity: 0 });
  const amp = new THREE.Mesh(GEO.esfera, matAmp); amp.scale.setScalar(0.55); amp.position.set(0, 3.5 + CAJA.x + 1.1, 0);
  const corriente = spriteTexto('e⁻  →  →  →', 0.6, { color: '#FFFFFF', fondo: '#2B6FE0', borde: '#2B6FE0', tam: 56, peso: 900, padding: 16, depthTest: false }); corriente.position.set(0, -CAJA.y - 0.9, 0);
  corriente.userData.prio = 1;
  pila.add(placaA, placaB, polo('Polo −', placaA.position.x), polo('Polo +', placaB.position.x), cable, amp, corriente);

  const martillo = crearMartillo(); grupo.add(martillo);

  /* ---------- la comparación: un cristal de sal que recibe el mismo golpe ---------- */
  const SAL = 1.7, SX = 10.8, CORRE = -PASO; // en el paso 5 el metal se hace a un lado
  const sal = new THREE.Group(); grupo.add(sal); sal.visible = false;
  const ionesSal = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
    const e = (i + j + k) % 2 === 0 ? 'Na' : 'Cl', r = e === 'Na' ? 0.55 : 0.8;
    const m = new THREE.Mesh(GEO.esfera, matElemento(e)); m.scale.setScalar(r);
    m.userData.ion = { i, j, k, base: new THREE.Vector3(SX + i * SAL, (j - 1) * SAL, (k - 1) * SAL), suelta: new THREE.Vector3(rnd(-0.35, 0.35), rnd(0, 0.5), rnd(-0.35, 0.35)) };
    sal.add(m); ionesSal.push(m);
    const t = spriteSimbolo(e === 'Na' ? 'Na⁺' : 'Cl⁻', 0.46, colorDe(e)); m.add(t); t.scale.multiplyScalar(1 / r); alFrente(t);
  }
  // flechas rojas entre las cargas iguales que quedan enfrentadas
  const repulsion = new THREE.Group(); sal.add(repulsion);
  for (let i = 1; i < 4; i++) {
    const x = SX + i * SAL, z = SAL + 1.15;
    const arriba = flecha('#D62F3A', 0.1), abajo = flecha('#D62F3A', 0.1);
    ponerFlecha(arriba, new THREE.Vector3(x, SAL / 2, z), new THREE.Vector3(x, SAL / 2 + 0.85, z));
    ponerFlecha(abajo, new THREE.Vector3(x, SAL / 2, z), new THREE.Vector3(x, SAL / 2 - 0.85, z));
    repulsion.add(arriba, abajo);
  }
  const martilloSal = crearMartillo(); sal.add(martilloSal);
  const rotMetal = letrero('Metal: se deforma y sigue unido', 0.82); rotMetal.position.set(2.1 + CORRE, 4.7, 0);
  const rotSal = letrero('Cristal de NaCl: se quiebra', 0.82); rotSal.position.set(SX + 3.2, 4.7, 0);
  const rotRep = letrero('+ frente a +,  − frente a −', 0.74); rotRep.position.set(SX + 3.6, -3.3, SAL + 1.2);
  rotMetal.userData.prio = rotSal.userData.prio = rotRep.userData.prio = 2;
  sal.add(rotSal, rotRep); grupo.add(rotMetal); rotMetal.visible = false;

  /* ---------- controles ---------- */
  const estado = notaEstado();
  destinoAvisos(estado);
  const rep = reproductor({ pasos: PASOS, accion: { texto: 'Golpear el metal', icono: MAZO } });
  const sw = interruptor('Conectar a una pila', false, (v) => {
    st.pila = v; pila.visible = v;
    if (v) rep.reiniciar(); // con la pila puesta, el metal está ordenado
    aviso(v ? 'Los electrones móviles avanzan desde el polo − hacia el polo +: eso es la corriente eléctrica. La ampolleta se enciende.' : 'Sin pila, los electrones se mueven al azar y la ampolleta se apaga.', 'info', undefined, { explica: true });
  });
  const relato = h('div', { class: 'resultado t-metalico', hidden: true, 'aria-live': 'polite' });
  const notaRed = h('p', { class: 'ptxt suave' });
  const decirRed = () => { notaRed.textContent = `Esquema: aquí los iones forman una red cúbica simple. La red real del ${EL[st.s].n.toLowerCase()} es ${RED_REAL[METALES[st.s].tipo]}.`; };
  app.panel.append(
    texto('En los metales, cada átomo cede sus electrones de valencia. Quedan iones positivos ordenados en una red, rodeados por un <b>mar de electrones</b> que se mueven con libertad.'),
    seccion('Metal', segmentado(Object.keys(METALES).map((s) => [s, EL[s].n]), st.s, (v) => {
      st.s = v; rep.reiniciar(); armar(v); decirRed();
      aviso(`${EL[v].n}: cada átomo aporta ${METALES[v].e} ${METALES[v].e > 1 ? 'electrones' : 'electrón'} al mar de electrones.`, 'info', undefined, { explica: true });
    }), notaRed),
    seccion('Experimentos', sw, h('div', { 'data-dock': '' }, rep), relato, estado),
    lista(['<b>Conducen</b> la electricidad y el calor gracias a los electrones móviles (el “mar” de electrones).', '<b>Brillan</b> porque esos electrones reflejan la luz.', 'Son <b>maleables</b> (se hacen láminas) y <b>dúctiles</b> (se hacen hilos): las capas se deslizan sin romperse.']),
  );

  armar(st.s);
  decirRed();

  function encuadrar(nombre) {
    if (st.vista === nombre) return;
    st.vista = nombre;
    const [caja, dir] = VISTAS[nombre];
    app.encuadrarLibre(caja, dir);
  }
  encuadrar('base');

  // el texto del paso va en el cartel de arriba y en el panel
  function contar(e) {
    const clave = e.nuevo ? -1 : e.paso;
    if (clave === st.clave) return;
    st.clave = clave;
    relato.hidden = clave < 0;
    if (clave < 0) { app.anuncio.quitarGuia(); return; }
    const p = PASOS[clave];
    relato.innerHTML = `<b>Paso ${clave + 1} de ${PASOS.length} · ${p.t}</b><p>${p.txt}</p>`;
    app.anuncio.guia(p.txt);
  }

  const cruza = crearCruce();
  function actualizar(dt, t) {
    let e = rep.actualizar(dt);
    if (!e.nuevo && st.pila) { // no se golpea un metal conectado: la placa estaría en el camino
      st.pila = false; pila.visible = false; sw.poner(false);
      aviso('Se desconectó la pila para golpear el metal.', 'info');
    }
    contar(e);
    const paso = e.nuevo ? -1 : e.paso, k = e.k;
    // el martillo toca el metal, después el cristal de sal, y el cristal se parte
    if (cruza('metal', paso + k, 1.7) || cruza('sal', paso + k, 4.2)) sonido.tocar('metal');
    if (cruza('parte', paso + k, 4.62)) sonido.tocar('quiebre');
    encuadrar(st.pila ? 'pila' : paso < 0 ? 'base' : paso === 4 ? 'comparar' : 'golpe');

    // cuánto se ha corrido la capa de arriba (0 a 1)
    const s = paso < 1 ? 0 : paso === 1 ? 0.08 * suave((k - 0.7) / 0.3) : paso === 2 ? 0.08 + 0.92 * suave(k / 0.8) : 1;

    // el martillo llega desde la izquierda, empuja la capa de arriba y se retira
    const yTop = (NY - 1) / 2 * PASO, contacto = -(NX - 1) / 2 * PASO - METALES[st.s].r * 0.62 - 1.3;
    martillo.visible = paso === 1 || paso === 2;
    let mx = contacto + 2 * PASO * s;
    if (paso === 1) mx -= 2.2 * (1 - Math.min(1, k / 0.7) ** 2);
    if (paso === 2) mx -= 4 * suave((k - 0.8) / 0.2);
    martillo.position.set(mx, yTop, 0);

    // tinte de cada capa: solo mientras se cuenta el golpe
    const tinte = paso < 0 ? 0 : paso === 0 ? suave(k / 0.3) : 1;
    red.mats.forEach((m, j) => m.color.copy(red.base).lerp(_color.set(TINTES[j]), 0.6 * tinte));

    red.iones.forEach((m) => {
      const b = m.userData.base;
      m.position.set(b.x + corrida(b.y, s) + Math.sin(t * 7 + m.id) * 0.03, b.y + Math.cos(t * 6 + m.id * 2) * 0.03, b.z + Math.sin(t * 5 + m.id * 3) * 0.03);
    });

    // el mar de electrones: se mueve al azar (o hacia el polo +) y se corre junto con las capas
    red.choques.avanzar(dt, (h) => { for (const q of red.el) q.v.add(_p.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(h * 6)).clampLength(0, 3); });
    red.el.forEach((q, i) => {
      q.p.x += (st.pila ? 2.2 : 0) * dt;
      if (q.p.x > CAJA.x) { if (st.pila) q.p.x = -CAJA.x; else { q.p.x = CAJA.x; q.v.x *= -1; } }
      if (q.p.x < -CAJA.x) { q.p.x = -CAJA.x; q.v.x = Math.abs(q.v.x); }
      if (Math.abs(q.p.z) > CAJA.z) { q.p.z = Math.sign(q.p.z) * CAJA.z; q.v.z *= -1; }
      q.x.copy(q.p); q.x.x += corrida(q.p.y, s);
      red.inst.setMatrixAt(i, _m.compose(q.x, _q, _sv.setScalar(0.12)));
    });
    red.inst.instanceMatrix.needsUpdate = true;

    const union = paso < 3 ? 0 : paso === 3 ? suave(k / 0.3) : 1;
    red.lineas.visible = union > 0;
    if (union > 0) {
      red.matL.opacity = 0.55 * union;
      const pos = red.geoL.attributes.position;
      let n = 0;
      red.iones.forEach((m) => {
        let a = null, b = null, da = Infinity, db = Infinity;
        for (const q of red.el) {
          const d = q.x.distanceToSquared(m.position);
          if (d < da) { b = a; db = da; a = q; da = d; } else if (d < db) { b = q; db = d; }
        }
        for (const q of [a, b]) { pos.setXYZ(n++, m.position.x, m.position.y, m.position.z); pos.setXYZ(n++, q.x.x, q.x.y, q.x.z); }
      });
      pos.needsUpdate = true;
    }

    matAmp.emissiveIntensity += ((st.pila ? 1.6 + Math.sin(t * 9) * 0.15 : 0) - matAmp.emissiveIntensity) * Math.min(1, dt * 5);
    red.g.position.x = paso === 4 ? CORRE * suave(k / 0.15) : 0;
    if (paso === 4) golpearSal(k);
    sal.visible = rotMetal.visible = paso === 4;
  }

  // paso 5: el golpe corre una capa del cristal, quedan cargas iguales enfrentadas y se parte
  function golpearSal(k) {
    const corre = suave((k - 0.2) / 0.2), parte = suave((k - 0.62) / 0.3);
    ionesSal.forEach((m) => {
      const d = m.userData.ion;
      m.position.copy(d.base);
      if (d.j !== 2) return;
      m.position.x += SAL * corre;
      m.position.x += (0.9 + d.suelta.x) * parte;
      m.position.y += (1.1 + d.suelta.y) * parte;
      m.position.z += d.suelta.z * parte;
    });
    const contacto = SX - 0.8 - 1.3;
    martilloSal.visible = k < 0.6;
    martilloSal.position.set(contacto - 0.5 * (1 - Math.min(1, k / 0.2) ** 2) + SAL * corre - 1.6 * suave((k - 0.45) / 0.15), SAL, 0);
    repulsion.visible = rotRep.visible = k > 0.42;
    rotSal.visible = k > 0.62;
  }

  return {
    actualizar,
    salir() { quitarRed(); matAmp.dispose(); },
    caja() { return VISTAS[st.vista || 'base'][0].clone(); },
  };
}
const _color = new THREE.Color();
