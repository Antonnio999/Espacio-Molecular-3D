// Tema 1 · ¿Qué es la materia? Estados de la materia y sustancias puras y mezclas
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { h, aviso, seccion, boton, num, notaEstado, destinoAvisos, segmentado, controlesPantalla, sepDock } from '../ui.js';
import { uDe, muestraEn, graficoCurva, VEL_U } from './escenas/calentamiento.js';
import { crearClasificador } from './escenas/clasificador.js';
import { GEO, matElemento, matColor, spriteTexto, cambiarTexto, ponerCilindro } from '../graficos.js';
import { radioCov } from '../quimica.js';
import { crearLotes, molde } from '../lotes.js';
import { crearMacroMezcla } from '../macro_mezcla.js';
import { ponerAvisoModelo } from '../avisos_modelo.js';
import { termometro } from '../piezas.js';
import { LIVIANO } from '../dispositivo.js';
import { reiniciarUI, liberarGrupo, propia, texto, lista, rnd, encuadrar, letrero } from './comun.js';

let grupo = null, sub = null, est = {}, lotes = null;
const rk = (s) => 0.16 + 0.42 * radioCov(s);
const OPT_ETQ = { color: '#17202E', fondo: 'rgba(255,255,255,0.95)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18 };
const etq = (t, alto = 0.5) => spriteTexto(t, alto, OPT_ETQ);

/* ---------- partículas ---------- */
// en un celular cada átomo mide pocos píxeles: con menos caras se ve igual
const CHICA = LIVIANO ? { atomo: new THREE.SphereGeometry(1, 12, 8), palito: new THREE.CylinderGeometry(1, 1, 1, 8, 1, true) } : null;
const NORMAL = CHICA || { atomo: GEO.esfera, palito: GEO.cil };
// las 48 moléculas de Estados miden cerca de 25 px de radio en la pantalla más grande: con 18 lados el borde difiere menos de medio píxel
const DE_ESTADOS = CHICA || { atomo: new THREE.SphereGeometry(1, 18, 13), palito: new THREE.CylinderGeometry(1, 1, 1, 12, 1, true) };
let FORMA = NORMAL;
function palito(g, a, b, s1, s2) {
  const mid = a.clone().lerp(b, 0.5);
  const m1 = new THREE.Mesh(FORMA.palito, s1 === 'H' ? matColor('#D6D9DF') : matElemento(s1));
  const m2 = new THREE.Mesh(FORMA.palito, s2 === 'H' ? matColor('#D6D9DF') : matElemento(s2));
  ponerCilindro(m1, a, mid, 0.07); ponerCilindro(m2, mid, b, 0.07);
  g.add(molde(m1), molde(m2));
}
function esfera(g, s, p, k = 1) { const m = new THREE.Mesh(FORMA.atomo, matElemento(s)); m.scale.setScalar(rk(s) * k); m.position.copy(p); g.add(molde(m)); return m; }
function particula(tipo, forma = NORMAL) {
  FORMA = forma;
  const g = new THREE.Group();
  if (tipo === 'He' || tipo === 'Ar') esfera(g, tipo, new THREE.Vector3(), 1.3);
  else if (tipo === 'O2' || tipo === 'N2') {
    const s = tipo[0], d = tipo === 'O2' ? 0.6 : 0.55;
    const a = new THREE.Vector3(-d, 0, 0), b = new THREE.Vector3(d, 0, 0);
    esfera(g, s, a); esfera(g, s, b); palito(g, a, b, s, s);
  } else if (tipo === 'H2O') {
    const an = 104.5 / 2 * Math.PI / 180, d = 0.96;
    const o = new THREE.Vector3(), h1 = new THREE.Vector3(Math.sin(an) * d, -Math.cos(an) * d, 0), h2 = new THREE.Vector3(-Math.sin(an) * d, -Math.cos(an) * d, 0);
    esfera(g, 'O', o); esfera(g, 'H', h1); esfera(g, 'H', h2); palito(g, o, h1, 'O', 'H'); palito(g, o, h2, 'O', 'H');
  } else if (tipo === 'aceite') {
    const pts = [];
    for (let i = 0; i < 5; i++) pts.push(new THREE.Vector3((i - 2) * 0.62, (i % 2) * 0.36 - 0.18, 0));
    pts.forEach(p => esfera(g, 'C', p, 0.85));
    for (let i = 0; i < 4; i++) palito(g, pts[i], pts[i + 1], 'C', 'C');
  }
  g.userData = { v: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), w: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)) };
  return g;
}

/* ---------- Estados de la materia ---------- */
const CAJA = { x: 4.6, y: 4.2, z: 3.2 };
const SEP = 5.9; // centro de cada caja: lo que vemos a la izquierda, las moléculas a la derecha
function recipiente(g) {
  const marco = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(CAJA.x * 2, CAJA.y * 2, CAJA.z * 2)), new THREE.LineBasicMaterial({ color: '#8C9BB8' }));
  marco.userData.propio = true;
  // un velo parejo, sin cuentas de luz: las dos cajas cubren casi toda la pantalla y a este nivel no se nota la diferencia
  const vidrio = propia(new THREE.BoxGeometry(CAJA.x * 2, CAJA.y * 2, CAJA.z * 2), new THREE.MeshBasicMaterial({ color: '#CFE0F5', transparent: true, opacity: 0.08, depthWrite: false, side: THREE.BackSide, toneMapped: false }));
  g.add(marco, vidrio);
}
function estados(app) {
  est = { T: 25, parts: [], estado: null };
  const micro = new THREE.Group(); micro.position.x = SEP; grupo.add(micro);
  recipiente(micro);
  est.macro = crearMacro();
  est.macro.g.position.x = -SEP; grupo.add(est.macro.g);
  const t1 = letrero('Lo que vemos', 0.62, { color: '#1E5AA8' }); t1.position.set(-SEP, CAJA.y + 0.85, 0);
  const t2 = letrero('Lo que no vemos: sus moléculas', 0.62, { color: '#7A3E9D' }); t2.position.set(SEP, CAJA.y + 0.85, 0);
  // lupa: del recipiente real a sus moléculas
  const lupa = new THREE.Group();
  const cuadro = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.1, 1.1)), new THREE.LineBasicMaterial({ color: '#7A3E9D' }));
  cuadro.userData.propio = true; cuadro.position.set(-SEP + 1.6, -CAJA.y + 1.2, CAJA.z + 0.02);
  const lin = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-SEP + 2.15, -CAJA.y + 1.75, CAJA.z), new THREE.Vector3(SEP - CAJA.x, CAJA.y, CAJA.z),
    new THREE.Vector3(-SEP + 2.15, -CAJA.y + 0.65, CAJA.z), new THREE.Vector3(SEP - CAJA.x, -CAJA.y, CAJA.z)]), new THREE.LineDashedMaterial({ color: '#7A3E9D', dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: 0.55 }));
  lin.computeLineDistances(); lin.userData.propio = true;
  lupa.add(cuadro, lin);
  grupo.add(t1, t2, lupa);
  const N = 48;
  const sitios = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) sitios.push(new THREE.Vector3((i - 1.5) * 1.5, -CAJA.y + 0.75 + j * 1.45, (k - 1.5) * 1.42));
  for (let i = 0; i < N; i++) {
    const g = particula('H2O', DE_ESTADOS);
    g.position.copy(sitios[i]).add(new THREE.Vector3(rnd(-0.3, 0.3), rnd(0, 1.5), rnd(-0.3, 0.3)));
    g.userData.sitio = sitios[i];
    g.userData.q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler((i % 2) * Math.PI, (i % 4) * Math.PI / 2, 0));
    micro.add(g); est.parts.push(g);
  }
  // puesto de cada molécula de abajo hacia arriba: abajo queda lo sólido, arriba lo gaseoso
  est.orden = new Array(N);
  sitios.map((s, i) => i).sort((a, b) => sitios[a].y - sitios[b].y || a - b).forEach((i, k) => { est.orden[i] = k; });
  est.term = etq('25 °C', 0.78);
  est.term.position.set(0, CAJA.y + 2.3, 0);
  grupo.add(est.term);
  const valor = h('b', { class: 'temp-v' }, '25 °C');
  const nombre = h('b', { class: 'estado-n' }, '');
  const desc = h('p', { class: 'ptxt' });
  const meta = h('b', { class: 'tb-meta' }, '25 °C');
  const rango = h('input', { type: 'range', id: 'temp', min: '-40', max: '140', step: '1', value: '25', class: 'rango', 'aria-label': 'Llevar el agua a esta temperatura, en grados Celsius' });
  rango.addEventListener('input', () => ponerT(+rango.value));
  const curva = graficoCurva();
  est.ui = { valor, nombre, desc, rango, meta, curva, nota: notaEstado() };
  destinoAvisos(est.ui.nota);
  // Modo docente: el cambio de estado toma su tiempo; otro Av Pág lo completa
  Object.assign(app.ganchos, { corriendo: () => Math.abs(uDe(est.meta) - est.u) > 1e-3, completar: () => { est.u = uDe(est.meta); app.despertar(600); } });
  app.panel.append(
    texto('A la izquierda, el agua como la vemos; a la derecha, 48 de sus moléculas.'),
    seccion('Curva de calentamiento (en vivo)', h('div', { class: 'cv-t' }, h('span', {}, 'Temperatura del agua'), valor), curva.el),
    seccion('Estado', h('div', { class: 'estado-caja' }, nombre, desc), est.ui.nota),
    lista(['<b>Fusión</b> (0 °C): de sólido a líquido. Al revés es <b>solidificación</b>.', '<b>Vaporización</b> (100 °C al nivel del mar): de líquido a gas. Al revés es <b>condensación</b>.', 'En todos los estados las moléculas siguen siendo H₂O: el cambio de estado es un <b>cambio físico</b>.']),
    seccion('Para observar', lista([
      '<b>El hielo flota.</b> En el hielo las moléculas quedan ordenadas y un poco más separadas: ocupa más espacio que el agua líquida, así que es menos denso.',
      '<b>Las burbujas al hervir</b> no son aire: son vapor de agua que se forma en el fondo y sube.',
      '<b>El vapor de agua es invisible.</b> La “nube” blanca que vemos son gotitas de agua que se forman cuando el vapor se enfría.',
      'El cambio no es instantáneo: el hielo necesita tiempo (y calor) para derretirse, y el agua para evaporarse.',
    ])),
  );
  controlesPantalla(app, h('label', { class: 'term-barra', for: 'temp' }, h('span', {}, 'Llevar a ', meta), rango), sepDock(),
    boton('Hielo (−20 °C)', () => ponerT(-20)), boton('Agua (25 °C)', () => ponerT(25)), boton('Vapor (120 °C)', () => ponerT(120)));
  est.u = uDe(25); est.sentido = 0;
  est.macro.fr = { h: 0, l: 1, v: 0 };
  ponerT(25);
  actMacro(0);
  for (let i = 0; i < 180; i++) actEstados(1 / 60); // empieza ya asentado
  encuadrar(app, [-SEP - CAJA.x - 1.6, -CAJA.y - 0.7, -CAJA.z], [SEP + CAJA.x, CAJA.y + 2.7, CAJA.z], [0.18, 0.24, 1], 1.02);
}
/* ---------- el agua como se ve: hielo, agua líquida, burbujas, vapor y termómetro ---------- */
const HL = 3.5; // altura del agua líquida en el recipiente
const LADO_H = 2.25; // cubo de hielo
let texNube = null;
function texturaNube() {
  if (texNube) return texNube;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  texNube = new THREE.CanvasTexture(cv);
  return texNube;
}
const kT = (T) => (T + 40) / 180; // parte de la columna del termómetro para una temperatura: de −40 a 140 °C
function crearMacro() {
  const g = new THREE.Group();
  recipiente(g);
  const W = CAJA.x * 2 - 0.14, P = CAJA.z * 2 - 0.14;
  const des = [];
  // agua líquida y su superficie con olas
  const matAgua = new THREE.MeshStandardMaterial({ color: '#2F86D6', transparent: true, opacity: 0.4, roughness: 0.08, metalness: 0, depthWrite: false });
  const agua = new THREE.Mesh(new THREE.BoxGeometry(W, 1, P), matAgua); agua.renderOrder = 1;
  const geoSup = new THREE.PlaneGeometry(W, P, 30, 20); geoSup.rotateX(-Math.PI / 2);
  const sup = new THREE.Mesh(geoSup, new THREE.MeshStandardMaterial({ color: '#7FC6F5', transparent: true, opacity: 0.68, roughness: 0.04, metalness: 0.15, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }));
  sup.renderOrder = 2; sup.userData.base = Float32Array.from(geoSup.attributes.position.array);
  des.push(agua.geometry, matAgua, geoSup, sup.material);
  // cubos de hielo con el centro blanquecino (aire atrapado), como los de la casa
  const geoH = new RoundedBoxGeometry(LADO_H, LADO_H, LADO_H, LIVIANO ? 2 : 4, 0.34);
  const matH = new THREE.MeshStandardMaterial({ color: '#D8EEFF', transparent: true, opacity: 0.86, roughness: 0.08, metalness: 0.05, emissive: new THREE.Color('#8FC6F5'), emissiveIntensity: 0.18 });
  const matC = new THREE.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.5, roughness: 0.7, depthWrite: false });
  des.push(geoH, matH, matC);
  const cubos = [];
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    const m = new THREE.Mesh(geoH, matH); m.castShadow = false;
    const nuc = new THREE.Mesh(geoH, matC); nuc.scale.setScalar(0.5);
    c.add(m, nuc);
    c.userData = { x: ((i % 3) - 1) * 2.85 + rnd(-0.15, 0.15), z: (Math.floor(i / 3) - 0.5) * 2.75 + rnd(-0.12, 0.12), fase: rnd(0, 6) };
    c.rotation.y = rnd(-0.25, 0.25);
    c.position.set(c.userData.x, -CAJA.y + LADO_H / 2, c.userData.z);
    c.visible = false;
    g.add(c); cubos.push(c);
  }
  // burbujas que suben al hervir
  const geoB = new THREE.SphereGeometry(1, 12, 8), matB = new THREE.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6, roughness: 0.02, metalness: 0.2, depthWrite: false });
  const burb = new THREE.InstancedMesh(geoB, matB, 80); burb.count = 0; burb.renderOrder = 3;
  des.push(geoB, matB);
  // gotitas sobre el agua caliente y al enfriarse el vapor. El vapor mismo no se ve: con todo en gas la niebla es casi nula
  const nubes = [];
  for (let i = 0; i < 40; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaNube(), color: '#AFC0D6', transparent: true, opacity: 0, depthWrite: false }));
    s.userData = { humo: i < 16, vida: rnd(0, 1), x: rnd(-W / 2 + 0.8, W / 2 - 0.8), y: rnd(-CAJA.y + 0.8, CAJA.y - 0.8), z: rnd(-P / 2 + 0.6, P / 2 - 0.6), v: rnd(0.25, 0.6), t: rnd(1.4, 2.6) };
    s.renderOrder = 4; des.push(s.material);
    g.add(s); nubes.push(s);
  }
  const noSeVe = spriteTexto('Vapor de agua (no se ve)', 0.62, OPT_ETQ); noSeVe.visible = false; g.add(noSeVe);
  // termómetro al costado: una raya cada 20 °C y, más largas, las de 0 y 100 °C
  const kit = { raiz: g, guardar: (x) => { des.push(x); return x; } };
  const term = termometro(kit, { x: -CAJA.x - 1.2, y: -CAJA.y - 0.5, r: 0.36, alto: CAJA.y * 2 + 1.3, marcas: Array.from({ length: 10 }, (_, i) => i / 9) });
  const matRaya = kit.guardar(new THREE.MeshBasicMaterial({ color: '#5B667A' })), geoRaya = kit.guardar(new THREE.BoxGeometry(0.3, 0.07, 0.07));
  [[0, '0 °C'], [100, '100 °C']].forEach(([T, t]) => {
    const y = term.base + term.largo * kT(T), raya = new THREE.Mesh(geoRaya, matRaya); raya.position.set(-0.56, y, 0);
    const e = spriteTexto(t, 0.56, { color: '#5B667A', tam: 40, peso: 900, contorno: '#FFFFFF' }); e.center.set(1, 0.5); e.position.set(-0.76, y, 0);
    term.g.add(raya, e);
  });
  g.add(agua, sup, burb);
  return { g, agua, sup, cubos, burb, bb: [], acum: 0, nubes, noSeVe, niebla: 0, term, W, P, fr: { h: 0, l: 1, v: 0 }, t: 0, des };
}
const _m4 = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q0 = new THREE.Quaternion();
function actMacro(dt) {
  const M = est.macro; if (!M) return;
  const fr = M.fr;
  M.t += dt;
  // los cambios de estado toman tiempo: la muestra recorre la curva de calentamiento de a poco
  const meta = uDe(est.meta);
  const falta = meta - est.u;
  const sentido = Math.abs(falta) < 1e-3 ? 0 : Math.sign(falta);
  est.u += sentido * Math.min(Math.abs(falta), VEL_U * dt);
  const m = muestraEn(est.u);
  const T = est.T = m.T;
  fr.h = m.h; fr.l = m.l; fr.v = m.v;
  avisarTramo(m.tramo, sentido);
  est.sentido = sentido;
  est.ui.curva.poner(est.u, sentido);
  const piso = -CAJA.y + 0.07;
  const nivel = fr.l * HL;
  M.agua.visible = M.sup.visible = fr.l > 0.012;
  M.agua.scale.y = Math.max(0.001, nivel); M.agua.position.y = piso + nivel / 2;
  // olas: tranquilas en agua fría, agitadas al hervir
  const amp = 0.02 + (T > 80 ? Math.min(1, (T - 80) / 20) * 0.1 : 0) + (fr.h > 0.05 ? 0.015 : 0);
  const pos = M.sup.geometry.attributes.position, b = M.sup.userData.base, t = M.t;
  for (let i = 0; i < pos.count; i++) {
    const x = b[3 * i], z = b[3 * i + 2];
    pos.array[3 * i + 1] = amp * (Math.sin(x * 1.6 + t * 2.1) * Math.cos(z * 1.8 - t * 1.6) + 0.6 * Math.sin((x + z) * 3.2 + t * (T > 95 ? 6 : 3)));
  }
  pos.needsUpdate = true; M.sup.geometry.computeVertexNormals();
  M.sup.position.y = piso + nivel;
  // hielo: se achica al derretirse y flota cuando hay suficiente agua
  const k = Math.cbrt(fr.h), lado = LADO_H * k;
  M.cubos.forEach(c => {
    c.visible = fr.h > 0.01;
    if (!c.visible) return;
    c.scale.setScalar(Math.max(0.001, k));
    const flota = nivel > lado * 0.7;
    const yApoyo = piso + lado / 2;
    const yFlota = piso + nivel - lado * 0.4 + Math.sin(t * 1.4 + c.userData.fase) * 0.05;
    const meta = flota ? Math.max(yApoyo, yFlota) : yApoyo;
    c.position.y += (meta - c.position.y) * Math.min(1, dt * 3);
    c.rotation.z = flota ? Math.sin(t * 0.9 + c.userData.fase) * 0.05 : 0;
  });
  // burbujas
  const hierve = T >= 100 && sentido > 0;
  const tasa = fr.l > 0.05 ? (hierve ? 55 : T > 86 && T < 100 ? (T - 86) * 3 : T > 60 && T < 100 ? 0.8 : 0) : 0;
  M.acum += tasa * dt;
  while (M.acum >= 1) { M.acum -= 1; if (M.bb.length < 80) M.bb.push({ x: rnd(-M.W / 2 + 0.4, M.W / 2 - 0.4), y: piso + 0.12, z: rnd(-M.P / 2 + 0.4, M.P / 2 - 0.4), r: rnd(0.05, T >= 100 ? 0.17 : 0.09), v: rnd(1.4, 2.8), f: rnd(0, 6) }); }
  M.bb = M.bb.filter(q => { q.y += q.v * dt; q.r = Math.min(0.26, q.r + dt * 0.03); return q.y < piso + nivel - q.r * 0.5 && fr.l > 0.012; });
  M.bb.forEach((q, i) => { _p.set(q.x + Math.sin(t * 5 + q.f) * 0.05, q.y, q.z); _s.setScalar(q.r); _m4.compose(_p, _q0, _s); M.burb.setMatrixAt(i, _m4); });
  M.burb.count = M.bb.length; M.burb.instanceMatrix.needsUpdate = true;
  // la nube blanca son gotitas: hay cerca del agua caliente y cuando el vapor se enfría. Con todo en gas casi no queda nada que ver
  M.niebla += ((sentido < 0 && m.tramo === 'ebullicion' ? 1 : 0) - M.niebla) * Math.min(1, dt * 1.6);
  const nieblaGas = fr.v * (0.03 + 0.97 * M.niebla);
  M.noSeVe.visible = fr.v > 0.98 && M.niebla < 0.3;
  const sobre = piso + nivel;
  const humo = fr.l > 0.05 && T > 55 ? Math.min(1, (T - 55) / 45) : 0;
  M.nubes.forEach(n => {
    const u = n.userData;
    if (u.humo) {
      u.vida += dt / u.t;
      if (u.vida >= 1) { u.vida = 0; u.x = rnd(-M.W / 2 + 0.8, M.W / 2 - 0.8); u.z = rnd(-M.P / 2 + 0.6, M.P / 2 - 0.6); }
      n.position.set(u.x + Math.sin(t + u.t) * 0.3, Math.min(CAJA.y - 0.5, sobre + 0.3 + u.vida * 2.6), u.z);
      n.scale.setScalar(0.9 + u.vida * 1.6);
      n.material.opacity = humo * 0.5 * Math.sin(Math.PI * u.vida) + nieblaGas * 0.12;
    } else {
      u.x += Math.sin(t * 0.3 + u.t * 3) * dt * 0.25; u.y += Math.cos(t * 0.25 + u.t) * dt * 0.2;
      u.x = THREE.MathUtils.clamp(u.x, -M.W / 2 + 0.9, M.W / 2 - 0.9); u.y = THREE.MathUtils.clamp(u.y, Math.max(sobre + 0.6, -CAJA.y + 0.9), CAJA.y - 0.9);
      n.position.set(u.x, u.y, u.z); n.scale.setScalar(2.6);
      n.material.opacity = nieblaGas * 0.38;
    }
    n.visible = n.material.opacity > 0.005;
  });
  // el letrero dice el estado y si está cambiando
  const fase = m.tramo === 'fusion' && sentido ? (sentido > 0 ? 'Derritiéndose…' : 'Congelándose…') : m.tramo === 'ebullicion' && sentido ? (sentido > 0 ? 'Hirviendo…' : 'Condensándose…') : null;
  M.fase = fase;
  ponerEstado();
  // termómetro
  M.term.poner(kT(est.T));
}

const ESTADOS = {
  solido: ['Sólido (hielo)', 'Las moléculas están muy juntas y ordenadas. Solo vibran en su lugar. El sólido tiene forma y volumen propios.'],
  liquido: ['Líquido (agua)', 'Las moléculas siguen juntas, pero se deslizan unas sobre otras. El líquido toma la forma del recipiente y mantiene su volumen.'],
  gas: ['Gas (vapor de agua)', 'Las moléculas están muy separadas y se mueven rápido en todas direcciones. El gas ocupa todo el recipiente. El <b>vapor de agua no se ve</b>: la “nube” blanca son gotitas que aparecen cuando se enfría.'],
};
// el termómetro deslizable dice hasta dónde calentar o enfriar; la temperatura del agua cambia de a poco
function ponerT(T) {
  est.meta = T;
  est.ui.rango.value = String(T);
  est.ui.meta.textContent = grados(T);
}
const grados = (T) => (T < 0 ? `−${-T} °C` : `${T} °C`);
const COEXISTEN = {
  fusion: ['Sólido y líquido a la vez', 'En la meseta de fusión conviven moléculas ordenadas (hielo) y moléculas que ya se deslizan (agua). Mientras quede hielo, la temperatura no sube.'],
  ebullicion: ['Líquido y gas a la vez', 'En la meseta de ebullición conviven moléculas juntas (agua) y moléculas libres (vapor). Mientras quede líquido, la temperatura no sube.'],
};
function ponerEstado() {
  const M = est.macro, m = muestraEn(est.u), t = Math.round(m.T);
  const mezcla = (m.tramo === 'fusion' && m.h > 0.01 && m.l > 0.01) || (m.tramo === 'ebullicion' && m.l > 0.01 && m.v > 0.01);
  const e = m.h >= 0.5 ? 'solido' : m.v >= 0.5 ? 'gas' : 'liquido';
  const [nombre, desc] = mezcla ? COEXISTEN[m.tramo] : ESTADOS[e];
  const txt = `${grados(t)} · ${M.fase || nombre}`;
  if (txt + nombre === est.letrero) return;
  est.letrero = txt + nombre; est.estado = e;
  est.ui.valor.textContent = grados(t);
  est.ui.nombre.textContent = nombre; est.ui.desc.innerHTML = desc;
  cambiarTexto(est.term, txt, OPT_ETQ);
}
const CAMBIOS = {
  'fusion1': 'Fusión: el hielo se derrite. La temperatura se queda en 0 °C hasta que no quede hielo.',
  'fusion-1': 'Solidificación: el agua se congela.',
  'ebullicion1': 'Vaporización: el agua hierve y pasa a vapor. La temperatura se queda en 100 °C.',
  'ebullicion-1': 'Condensación: el vapor vuelve a ser líquido.',
};
function avisarTramo(tramo, sentido) {
  const k = sentido ? tramo + sentido : null;
  if (k && CAMBIOS[k] && k !== est.avisado) { est.avisado = k; aviso(CAMBIOS[k], 'ok', 3200, { explica: true }); }
}
const _f = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function actEstados(dt) {
  const P = est.parts, T = est.T, M = est.macro;
  // cada molécula está en un estado, según cuánto de la muestra es hielo, agua o vapor
  const nH = Math.round(M.fr.h * P.length), nV = Math.round(M.fr.v * P.length);
  const faseDe = (i) => (est.orden[i] < nH ? 'solido' : est.orden[i] >= P.length - nV ? 'gas' : 'liquido');
  const ag = Math.max(0.05, (T + 60) / 200);
  const fr = (k) => Math.pow(k, dt * 60);
  for (const p of P) p.userData.f = (p.userData.f || new THREE.Vector3()).set(0, 0, 0);
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    _f.subVectors(P[j].position, P[i].position);
    const d = _f.length();
    const dmin = faseDe(i) === 'gas' && faseDe(j) === 'gas' ? 1.1 : 1.35;
    if (d < dmin && d > 1e-4) { _f.multiplyScalar((dmin - d) * 160 / d); P[i].userData.f.sub(_f); P[j].userData.f.add(_f); }
  }
  P.forEach((p, i) => {
    const u = p.userData, e = faseDe(i);
    if (e === 'solido') {
      _f.subVectors(u.sitio, p.position).multiplyScalar(14);
      u.f.add(_f);
      u.v.add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(ag * 9 * dt));
      u.v.multiplyScalar(fr(0.86));
      p.quaternion.slerp(u.q0, Math.min(1, dt * 5));
      _e.set(rnd(-1, 1) * ag * 0.15, rnd(-1, 1) * ag * 0.15, 0); _q.setFromEuler(_e); p.quaternion.multiply(_q);
    } else if (e === 'liquido') {
      u.f.y -= 6;
      u.v.add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(ag * 14 * dt));
      u.v.multiplyScalar(fr(0.93));
      _e.set(u.w.x * dt * 1.5, u.w.y * dt * 1.5, u.w.z * dt * 1.5); _q.setFromEuler(_e); p.quaternion.multiply(_q);
    } else {
      const vel = 3 + ag * 4;
      u.v.add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(dt * 2));
      if (u.v.length() < 0.1) u.v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1));
      u.v.setLength(u.v.length() + (vel - u.v.length()) * Math.min(1, dt * 2));
      _e.set(u.w.x * dt * 3, u.w.y * dt * 3, u.w.z * dt * 3); _q.setFromEuler(_e); p.quaternion.multiply(_q);
    }
    u.v.addScaledVector(u.f, dt);
    p.position.addScaledVector(u.v, dt);
    for (const k of ['x', 'y', 'z']) {
      const lim = CAJA[k] - 0.6;
      if (p.position[k] > lim) { p.position[k] = lim; u.v[k] = -Math.abs(u.v[k]) * (e === 'gas' ? 1 : 0.3); }
      if (p.position[k] < -lim) { p.position[k] = -lim; u.v[k] = Math.abs(u.v[k]) * (e === 'gas' ? 1 : 0.3); }
    }
  });
}

/* ---------- Sustancias puras y mezclas ---------- */
const CAJAS = [
  { id: 'he', t: 'Elemento', ej: 'Helio (He)', s: 'Sustancia pura', parts: [['He', 14]], d: 'Un elemento formado por átomos sueltos de un solo tipo. El helio es el gas de los globos que flotan.' },
  { id: 'o2', t: 'Elemento', ej: 'Oxígeno (O₂)', s: 'Sustancia pura', parts: [['O2', 10]], d: 'También es un elemento: todas las partículas son moléculas O₂, formadas por dos átomos del mismo tipo.' },
  { id: 'agua', t: 'Compuesto', ej: 'Vapor de agua (H₂O)', s: 'Sustancia pura', parts: [['H2O', 12]], d: 'Un compuesto: cada molécula une dos elementos distintos (H y O) siempre en la misma proporción, 2 a 1. Solo se separan con una reacción química.' },
  { id: 'aire', t: 'Mezcla homogénea', ej: 'Aire', s: 'Mezcla', parts: [['N2', 9], ['O2', 3], ['Ar', 1]], d: 'Varias sustancias juntas pero sin unirse químicamente. Están repartidas de forma pareja: a simple vista no se distinguen. Se pueden separar por métodos físicos.' },
  { id: 'aceite', t: 'Mezcla heterogénea', ej: 'Agua y aceite', s: 'Mezcla', parts: [['H2O', 10], ['aceite', 5]], d: 'Las sustancias no se reparten de forma pareja y se distinguen sus partes: el aceite queda arriba y el agua abajo. El aceite se representa con cadenas de carbono.' },
];
const LADO = 2.1;
function mezclas(app) {
  est = { cajas: [] };
  CAJAS.forEach((c, i) => {
    // fila de arriba: sustancias puras; fila de abajo: mezclas
    const pura = c.s !== 'Mezcla';
    const x = pura ? (i - 1) * (LADO * 2 + 1.5) : (i - 3.5) * (LADO * 2 + 1.5);
    const g = new THREE.Group(); g.position.set(x, pura ? 3.4 : -5.4, 0); grupo.add(g);
    const marco = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(LADO * 2, LADO * 2, LADO * 2)), new THREE.LineBasicMaterial({ color: '#8C9BB8' }));
    marco.userData.propio = true;
    const vid = propia(new THREE.BoxGeometry(LADO * 2, LADO * 2, LADO * 2), new THREE.MeshStandardMaterial({ color: c.s === 'Mezcla' ? '#FFE9C7' : '#D7E8FF', transparent: true, opacity: 0.12, depthWrite: false }));
    vid.userData.caja = c;
    g.add(marco, vid);
    if (c.id === 'aceite') {
      const capa = propia(new THREE.PlaneGeometry(LADO * 2, LADO * 2), new THREE.MeshBasicMaterial({ color: '#F2C14E', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
      capa.rotation.x = -Math.PI / 2; g.add(capa);
    }
    const t1 = etq(c.t, 0.55); t1.position.set(0, LADO + 0.8, 0);
    const t3 = spriteTexto(c.ej, 0.5, { color: '#17202E', tam: 48, peso: 900, contorno: '#FFFFFF' }); t3.position.set(0, -LADO - 0.55, 0);
    g.add(t1, t3);
    const parts = [];
    c.parts.forEach(([tipo, n]) => { for (let k = 0; k < n; k++) { const p = particula(tipo); p.scale.setScalar(0.72); p.userData.tipo = tipo; p.position.set(rnd(-1, 1) * (LADO - 0.5), rnd(-1, 1) * (LADO - 0.5), rnd(-1, 1) * (LADO - 0.5)); if (c.id === 'aceite') p.position.y = tipo === 'aceite' ? rnd(0.4, LADO - 0.5) : rnd(-LADO + 0.5, -0.4); g.add(p); parts.push(p); } });
    est.cajas.push({ c, g, vid, parts });
  });
  app.panel.append(
    texto('La materia se clasifica según cuántos tipos de partículas tiene y cómo se combinan. Toque cada caja para ver por qué está en su grupo.'),
    seccion('Clasificación', h('div', { class: 'arbol', html: '<b>Materia</b><ul><li><b>Sustancias puras</b>: una sola sustancia, siempre con la misma composición<ul><li><b>Elementos</b>: un solo tipo de átomo (He, O₂)</li><li><b>Compuestos</b>: dos o más elementos unidos en proporción fija (H₂O)</li></ul></li><li><b>Mezclas</b>: dos o más sustancias sin unirse químicamente<ul><li><b>Homogéneas</b>: no se distinguen sus partes (aire, agua con sal)</li><li><b>Heterogéneas</b>: se distinguen sus partes (agua y aceite)</li></ul></li></ul>' })),
    texto('Las mezclas se separan con métodos físicos, como filtrar, decantar o evaporar. Los compuestos solo se separan con reacciones químicas.', 'suave'),
  );
  [['SUSTANCIAS PURAS', 7.35, '#1E5AA8'], ['MEZCLAS', -1.45, '#9A4A12']].forEach(([t, y, col]) => {
    const s = spriteTexto(t, 0.5, { color: col, tam: 50, peso: 900, contorno: '#FFFFFF' });
    s.position.set(0, y, 0); grupo.add(s);
  });
  const originales = [...app.panel.children]; // lo que explica las cajas: se oculta mientras se disuelve el soluto
  controlesPantalla(app, segmentado([['cajas', 'Ver las cajas'], ['clasificar', 'Clasificar (arrastrar)'], ['agua', 'Disolver en agua']], 'cajas', (v) => {
    app.ficha.ocultar();
    if (est.clas) { est.clas.quitar(); est.clas = null; }
    if (est.agua) { est.agua.quitar(); est.agua = null; }
    if (v === 'clasificar') est.clas = crearClasificador(app);
    if (v === 'agua') est.agua = crearMacroMezcla(app);
    grupo.visible = !est.clas && !est.agua;
    originales.forEach((el) => { el.style.display = v === 'agua' ? 'none' : ''; }); // style y no hidden: las secciones fijan su display
    // el vaso mide centímetros y las cajas decenas de unidades: cada vista se encuadra por su cuenta
    if (est.agua) app.encuadrarLibre(est.agua.caja(), est.agua.dir);
    else if (v === 'cajas') encuadrar(app, [-7.8, -8.3, -2.6], [7.8, 7.6, 2.3], [0, 0.12, 1]);
    ponerAvisoModelo(app, est.agua ? 'materia/mezclas#agua' : 'materia/mezclas');
    app.despertar();
  }));
  encuadrar(app, [-7.8, -8.3, -2.6], [7.8, 7.6, 2.3], [0, 0.12, 1]);
}
function actMezclas(dt) {
  for (const { c, parts } of est.cajas) {
    for (const p of parts) {
      const u = p.userData;
      u.v.add(new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(dt * 3)).clampLength(0, 1.4);
      p.position.addScaledVector(u.v, dt);
      _e.set(u.w.x * dt, u.w.y * dt, u.w.z * dt); _q.setFromEuler(_e); p.quaternion.multiply(_q);
      const lim = LADO - (u.tipo === 'aceite' ? 1.0 : 0.45);
      let yMin = -lim, yMax = lim;
      if (c.id === 'aceite') { if (u.tipo === 'aceite') yMin = 0.35; else yMax = -0.35; }
      for (const k of ['x', 'z']) { if (p.position[k] > lim) { p.position[k] = lim; u.v[k] *= -1; } if (p.position[k] < -lim) { p.position[k] = -lim; u.v[k] *= -1; } }
      if (p.position.y > yMax) { p.position.y = yMax; u.v.y *= -1; }
      if (p.position.y < yMin) { p.position.y = yMin; u.v.y *= -1; }
    }
  }
}

function entrarSub(app, s) {
  sub = s; est = {};
  grupo = new THREE.Group(); app.scene.add(grupo);
  lotes = crearLotes(app, grupo); // las moléculas de las cajas
  if (s === 'estados') estados(app); else mezclas(app);
}

export const materia = {
  entrar(app, s) { entrarSub(app, s); },
  cambiarSub(app, s) { this.salir(app); reiniciarUI(app); entrarSub(app, s); app.refrescarBarra(); },
  salir(app) { if (est.macro) est.macro.des.forEach(x => x.dispose()); if (est.clas) est.clas.quitar(); if (est.agua) est.agua.quitar(); if (lotes) { lotes.quitar(); lotes = null; } liberarGrupo(app, grupo); grupo = null; est = {}; },
  actualizar(app, dt) {
    if (!grupo) return;
    if (est.agua) { est.agua.actualizar(dt); return; }
    if (sub !== 'estados') { actMezclas(dt); return; }
    actMacro(dt);
    // pasos cortos: la simulación queda estable aunque el computador sea lento
    let r = dt;
    while (r > 1e-6) { const h = Math.min(r, 1 / 60); actEstados(h); r -= h; }
  },
  caja() { return est.agua ? est.agua.caja() : grupo ? new THREE.Box3().setFromObject(grupo) : null; },
  alPasar(app, ray) { return sub === 'mezclas' && est.agua ? est.agua.alPasar(ray) : false; },
  alTocar(app, ray) {
    if (sub !== 'mezclas' || est.clas) return;
    if (est.agua) { est.agua.alTocar(ray); return; }
    const hit = ray.intersectObjects(est.cajas.map(c => c.vid), false)[0];
    if (!hit) { app.ficha.ocultar(); return; }
    const c = hit.object.userData.caja;
    app.ficha.mostrar({ titulo: `${c.t}: ${c.ej.toLowerCase()}`, html: `<p><b>${c.s}.</b> ${c.d}</p>` });
  },
};
