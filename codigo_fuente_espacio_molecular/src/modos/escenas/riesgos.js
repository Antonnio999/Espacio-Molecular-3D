// OA 8 · Riesgos eléctricos de la vida diaria y qué hacer: la tormenta (con y sin pararrayos), el auto bajo un
// rayo (jaula de Faraday) y la chispa en la bencinera. Todo sale del tiempo del reproductor.
import * as THREE from 'three';
import { h, carrusel, segmentado, reproductor, boton, ponerTexto, IC } from '../../ui.js';
import { spriteTexto } from '../../graficos.js';
import { texto, lista, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe, v3 } from './taller.js';
import { montar, fuego, enTramo, azar } from './reac_comun.js';
import { rotulo, escribir, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { vidrio } from './util.js';
import { RIESGOS, frasesDe } from './cargas_calc.js';
import { crearPiezas } from '../../piezas.js';
import { persona as personaP } from './tierra_vida.js';

const SUELO = -2.9;
const signo = (s, tam = 0.42) => spriteTexto(s, tam, { color: s === '+' ? '#C8323C' : '#1E5BC6', tam: 80, peso: 900, contorno: '#FFFFFF', depthTest: false, orden: 12 });

// la persona de Tierra y vida: dos brazos, apoyada en el suelo y mirando al frente. brazo = el derecho (el que se levanta)
function persona(P, g, x, ropa = '#2F6B9A') {
  const { g: p, brazoD } = personaP(P, { ropa, alto: 2.3 });
  p.position.set(x, SUELO, 0.4); g.add(p);
  return { p, brazo: brazoD };
}

function auto(tl, g, x, color = '#C8323C') {
  const a = new THREE.Group(); a.position.set(x, SUELO, 0); g.add(a);
  const chapa = tl.mat({ color, metalness: 0.55, roughness: 0.3 }), negro = tl.mat({ color: '#23262E', roughness: 0.9 }), llanta = tl.mat({ color: '#C9D1DE', metalness: 0.6 });
  tl.caja(4.4, 0.95, 1.5, chapa, 0, 0.95, 0, a);
  tl.caja(2.5, 0.16, 1.45, chapa, -0.2, 2.45, 0, a);
  [-1.4, -0.2, 1.0].forEach((px) => tl.varilla(v3(px, 1.4, 0.7), v3(px * 0.9 - 0.02, 2.45, 0.7), 0.07, chapa, a));
  const v = tl.caja(2.4, 0.95, 1.3, tl.guardar(vidrio()), -0.2, 1.9, 0, a); v.renderOrder = 4;
  [-1.45, 1.45].forEach((px) => {
    const r = tl.cil(0.52, 0.34, negro, px, 0.52, 0.72, a); r.rotation.x = Math.PI / 2;
    const l = tl.cil(0.24, 0.36, llanta, px, 0.52, 0.74, a); l.rotation.x = Math.PI / 2;
  });
  return a;
}

// un rayo en zigzag entre dos puntos
function rayo(tl, g, desde, hasta) {
  const gr = new THREE.Group(); g.add(gr);
  const m = tl.mat({ color: '#FFD23F', emissive: new THREE.Color('#FFB000'), emissiveIntensity: 1 });
  const borde = tl.mat({ color: '#9A6B00' });
  const n = 5, pts = [v3(...desde)];
  for (let i = 1; i < n; i++) pts.push(v3(...desde).lerp(v3(...hasta), i / n).add(v3((i % 2 ? 0.42 : -0.34), 0, 0)));
  pts.push(v3(...hasta));
  for (let i = 0; i < n; i++) { tl.varilla(pts[i], pts[i + 1], 0.09, m, gr); tl.varilla(pts[i].clone().add(v3(0, 0, -0.08)), pts[i + 1].clone().add(v3(0, 0, -0.08)), 0.13, borde, gr); }
  return gr;
}
// puntos que corren por un camino (la corriente)
function corriente(tl, g, camino, n = 7) {
  const m = tl.mat({ color: '#FFB000', emissive: new THREE.Color('#FF8A00'), emissiveIntensity: 0.9 });
  const pts = camino.map((p) => v3(...p));
  const largos = pts.slice(1).map((p, i) => p.distanceTo(pts[i]));
  const total = largos.reduce((a, b) => a + b, 0);
  const bolas = Array.from({ length: n }, () => tl.bola(0.14, m, 0, 0, 0, g));
  return (fase, visible) => bolas.forEach((b, i) => {
    b.visible = visible;
    let s = ((fase + i / n) % 1) * total, j = 0;
    while (j < largos.length - 1 && s > largos[j]) s -= largos[j++];
    b.position.lerpVectors(pts[j], pts[j + 1], Math.min(1, s / largos[j]));
  });
}

function nube(tl, g, x, y, ancho = 1) {
  const m = tl.mat({ color: '#8C96A8', roughness: 1 });
  [[-2, 0, 0.75], [-1.1, 0.35, 0.95], [0, 0.45, 1.15], [1.15, 0.3, 0.95], [2.1, 0, 0.7], [-0.5, -0.1, 0.9], [0.7, -0.1, 0.9]].forEach(([dx, dy, r]) => { const b = tl.bola(1, m, x + dx * ancho, y + dy, -0.4, g); b.scale.set(r * ancho, r * 0.72, r * 0.7); });
}

/* cada montaje devuelve pintar(paso, k, reloj, opcion, nuevo) */
const MONTAJES = {
  rayo(tl, g, P) {
    tl.caja(13, 0.5, 2.4, tl.mat({ color: '#6E8F4E', roughness: 1 }), 0, SUELO - 0.25, 0, g);
    nube(tl, g, 0.4, 3.7, 1.25);
    // casa: paredes con marcos y vidrios metidos, techo con alero y chimenea, puerta con picaporte y escalón
    const muro = tl.mat({ color: '#E7D3B0', roughness: 0.9 }), blanco = P.mat.plastico('#F4F1EA'), vid = tl.mat({ color: '#9FD4EE', roughness: 0.1, metalness: 0.1 });
    tl.caja(2.6, 1.9, 1.6, muro, 1.9, SUELO + 0.95, 0, g);
    const techo = tl.malla(tl.guardar(new THREE.ConeGeometry(2.3, 1.15, 4)), tl.mat({ color: '#9A4B36', roughness: 0.85 }), 1.9, SUELO + 2.47, 0, g); techo.rotation.y = Math.PI / 4;
    tl.caja(0.34, 0.9, 0.34, tl.mat({ color: '#8A4A3A', roughness: 0.95 }), 2.75, SUELO + 2.85, -0.35, g); // chimenea
    tl.caja(2.9, 0.1, 1.9, tl.mat({ color: '#CDBB98', roughness: 0.9 }), 1.9, SUELO + 0.03, 0, g); // base de la casa
    // ventana con marco: cuatro listones y un vidrio metido en el muro (z = lado del muro; dir = hacia donde mira)
    const ventana = (x, y, z, ancho, alto, giro) => {
      const v = new THREE.Group(); v.position.set(x, y, z); v.rotation.y = giro; g.add(v);
      tl.caja(ancho - 0.1, alto - 0.1, 0.05, vid, 0, 0, -0.02, v);
      tl.caja(ancho, 0.1, 0.14, blanco, 0, alto / 2 - 0.05, 0.02, v); tl.caja(ancho, 0.1, 0.14, blanco, 0, -alto / 2 + 0.05, 0.02, v);
      tl.caja(0.1, alto, 0.14, blanco, -ancho / 2 + 0.05, 0, 0.02, v); tl.caja(0.1, alto, 0.14, blanco, ancho / 2 - 0.05, 0, 0.02, v);
      tl.caja(0.06, alto - 0.1, 0.1, blanco, 0, 0, 0.02, v); tl.caja(ancho - 0.1, 0.06, 0.1, blanco, 0, 0, 0.02, v);
    };
    ventana(2.55, SUELO + 1.15, 0.82, 0.7, 0.65, 0);        // frente
    ventana(1.9, SUELO + 1.2, -0.82, 0.8, 0.65, Math.PI);   // atrás
    ventana(3.22, SUELO + 1.15, 0.1, 0.7, 0.65, Math.PI / 2); // costado derecho
    ventana(0.58, SUELO + 1.15, 0.1, 0.7, 0.65, -Math.PI / 2); // costado izquierdo
    // puerta: marco, hoja con relieve, picaporte y un escalón
    tl.caja(0.72, 1.12, 0.12, blanco, 1.35, SUELO + 0.56, 0.84, g);
    tl.caja(0.56, 1.02, 0.1, P.mat.madera('#8A5A33'), 1.35, SUELO + 0.52, 0.9, g);
    tl.bola(0.045, tl.mat({ color: '#E8B94A', metalness: 0.7, roughness: 0.3 }), 1.5, SUELO + 0.5, 0.97, g);
    tl.caja(0.9, 0.08, 0.34, tl.mat({ color: '#B8B2A6', roughness: 0.9 }), 1.35, SUELO + 0.1, 1.05, g);
    // árbol con una persona debajo: tronco con vetas y la copa hecha de varias masas de hojas
    tl.cil(0.2, 1.9, P.mat.madera('#8A5A33'), -3.6, SUELO + 0.95, -0.2, g, { rb: 0.32 });
    const hoja = P.mat.plastico('#3E7F3B'), hoja2 = P.mat.plastico('#4C9448');
    [[0, 2.45, 1.0, hoja], [-0.7, 2.0, 0.7, hoja2], [0.7, 2.0, 0.7, hoja2], [0.15, 3.05, 0.68, hoja2], [-0.4, 2.8, 0.6, hoja], [0.5, 2.7, 0.6, hoja]].forEach(([dx, dy, r, m]) => tl.bola(r, m, -3.6 + dx, SUELO + dy, -0.3, g));
    persona(P, g, -2.75, '#C87A4A');
    rotulo(tl, 'bajo un árbol: peligro', -3.6, SUELO + 3.85, { padre: g, prio: 2, extra: COLOR_ROJO });
    // pararrayos y su cable
    const acero = tl.mat({ color: '#C9D1DE', metalness: 0.8, roughness: 0.25 }), cobre = tl.mat({ color: '#C87A4A', metalness: 0.6 });
    const para = new THREE.Group(); g.add(para);
    tl.varilla(v3(1.9, SUELO + 2.9, 0), v3(1.9, SUELO + 4.05, 0), 0.07, acero, para);
    tl.bola(0.13, acero, 1.9, SUELO + 4.1, 0, para);
    const camino = [[1.9, SUELO + 4.05, 0.1], [3.45, SUELO + 1.9, 0.85], [3.45, SUELO - 0.2, 0.85]];
    for (let i = 0; i < 2; i++) tl.varilla(v3(...camino[i]), v3(...camino[i + 1]), 0.055, cobre, para);
    const ePara = rotulo(tl, 'pararrayos', 3.9, SUELO + 3.4, { padre: para, prio: 2 });
    const rCon = rayo(tl, g, [1.0, 3.0, 0.1], [1.9, SUELO + 4.15, 0.1]);
    const rSin = rayo(tl, g, [1.0, 3.0, 0.3], [2.5, SUELO + 2.55, 0.7]);
    const corre = corriente(tl, g, camino.map(([x, y, z]) => [x, y, z + 0.08]));
    const llama = fuego(tl, ['#F08A24', '#F4C542', '#E0571F'], 2.55, SUELO + 2.55, 0.8, 0.95, g);
    const eTierra = rotulo(tl, 'a la tierra', 4.6, SUELO - 0.15, { padre: g, prio: 3, extra: COLOR_FUERTE });
    const eQuema = rotulo(tl, 'el techo se quema', 4.6, SUELO + 2.9, { padre: g, prio: 3, extra: COLOR_ROJO });
    const negas = Array.from({ length: 9 }, (_, i) => { const s = signo('−'); s.position.set(-1.9 + i * 0.55, 2.98 + (i % 2) * 0.12, 0.8); g.add(s); return s; });
    const posNube = Array.from({ length: 6 }, (_, i) => { const s = signo('+'); s.position.set(-1.3 + i * 0.68, 4.45, 0.8); g.add(s); return s; });
    const enSuelo = [[-1.6, SUELO + 0.22], [-0.8, SUELO + 0.22], [0, SUELO + 0.22], [-2.3, SUELO + 0.22]].map(([x, y]) => [x, y]);
    const enTecho = [[1.25, SUELO + 2.45], [2.55, SUELO + 2.45], [1.6, SUELO + 2.9], [2.2, SUELO + 2.9]];
    const posSuelo = [...enSuelo, ...enTecho].map(([x, y]) => { const s = signo('+'); s.position.set(x, y, 1.0); g.add(s); return s; });
    return {
      chispa: () => rCon.visible || rSin.visible,
      fuego: () => llama.g.visible,
      pintar(paso, k, reloj, opcion, nuevo) {
        const con = opcion === 'con';
        para.visible = con;
        const carga = nuevo ? 0 : paso === 0 ? enTramo(k, 0, 0.9) : 1;
        const suelo = nuevo ? 0 : paso === 1 ? enTramo(k, 0, 0.9) : paso > 1 ? 1 : 0;
        const despues = paso === 3;
        negas.forEach((s, i) => { s.visible = i < Math.round(carga * negas.length) && !(despues && i % 3); });
        posNube.forEach((s, i) => { s.visible = i < Math.round(carga * posNube.length); });
        posSuelo.forEach((s, i) => { s.visible = !despues && i < Math.round(suelo * posSuelo.length); });
        const flash = paso === 2 && !nuevo && Math.sin(k * 40) > -0.6;
        rCon.visible = con && flash; rSin.visible = !con && flash;
        corre(reloj * 0.9, con && !nuevo && (paso === 2 || (paso === 3 && k < 0.8)));
        llama.vivir(reloj, !con && paso === 3 ? Math.min(1, k * 2) : 0);
        eTierra.visible = con && !nuevo && paso >= 2;
        eQuema.visible = !con && !nuevo && paso === 3;
        ePara.visible = con;
      },
    };
  },
  auto(tl, g, P) {
    tl.caja(13, 0.5, 2.4, tl.mat({ color: '#7A7F8A', roughness: 1 }), 0, SUELO - 0.25, 0, g);
    nube(tl, g, 0, 3.8, 1.2);
    const a = auto(tl, g, 0);
    // quien va dentro
    const piel = tl.mat({ color: '#E9B997' });
    tl.bola(0.3, piel, -0.45, 2.02, 0.2, a); tl.cil(0.3, 0.6, tl.mat({ color: '#2F6B9A' }), -0.45, 1.5, 0.2, a);
    const r = rayo(tl, g, [0.6, 3.1, 0.3], [-0.2, SUELO + 2.55, 0.5]);
    const z = 0.95;
    const izq = [[-0.2, SUELO + 2.55, z], [-1.45, SUELO + 2.5, z], [-1.3, SUELO + 1.45, z], [-2.2, SUELO + 1.3, z], [-2.2, SUELO + 0.55, z], [-2.0, SUELO, z]];
    const der = [[-0.2, SUELO + 2.55, z], [1.05, SUELO + 2.5, z], [0.95, SUELO + 1.45, z], [2.2, SUELO + 1.3, z], [2.2, SUELO + 0.55, z], [2.0, SUELO, z]];
    const c1 = corriente(tl, g, izq, 8), c2 = corriente(tl, g, der, 8);
    const eDentro = rotulo(tl, 'adentro casi no\nllega corriente', -3.9, SUELO + 2.4, { padre: g, prio: 3, extra: COLOR_FUERTE });
    const eJaula = rotulo(tl, 'jaula de Faraday:\nla carrocería de metal', 3.9, SUELO + 2.4, { padre: g, prio: 3 });
    rotulo(tl, 'las ruedas no son la protección', 0, SUELO - 0.85, { padre: g, prio: 1 });
    return {
      chispa: () => r.visible,
      fuego: () => false,
      pintar(paso, k, reloj, _o, nuevo) {
        r.visible = !nuevo && (paso === 0 ? k > 0.35 && Math.sin(k * 40) > -0.6 : paso === 1 && k < 0.5);
        const pasa = !nuevo && paso >= 1;
        c1(reloj * 0.6, pasa); c2(reloj * 0.6, pasa);
        eDentro.visible = !nuevo && paso >= 1;
        eJaula.visible = !nuevo && paso >= 1;
      },
    };
  },
  bencina(tl, g, P) {
    tl.caja(13, 0.5, 2.4, tl.mat({ color: '#8B9099', roughness: 1 }), 0, SUELO - 0.25, 0, g);
    auto(tl, g, -2.6, '#2F6B9A');
    // surtidor
    const cuerpo = tl.mat({ color: '#E8E4DA', roughness: 0.6 }), rojo = tl.mat({ color: '#C8323C' });
    tl.caja(1.2, 2.9, 0.8, cuerpo, 3.9, SUELO + 1.45, 0, g);
    tl.caja(1.25, 0.6, 0.86, rojo, 3.9, SUELO + 2.85, 0, g);
    tl.caja(0.8, 0.5, 0.05, tl.mat({ color: '#23262E' }), 3.9, SUELO + 2.1, 0.43, g);
    // la manguera va del surtidor a la boca del estanque, al costado derecho del auto
    const goma = tl.mat({ color: '#23262E', roughness: 0.8 }), metal = tl.mat({ color: '#C9D1DE', metalness: 0.8, roughness: 0.25 });
    const boca = [-0.45, SUELO + 1.15, 0.85];
    const ruta = [[3.3, SUELO + 1.9, 0.45], [2.4, SUELO + 0.35, 0.9], [0.9, SUELO + 0.35, 1.0], [0.1, SUELO + 1.3, 0.95]];
    for (let i = 0; i < ruta.length - 1; i++) tl.varilla(v3(...ruta[i]), v3(...ruta[i + 1]), 0.09, goma, g);
    tl.varilla(v3(...ruta[ruta.length - 1]), v3(...boca), 0.1, metal, g);
    const vapores = Array.from({ length: 8 }, () => tl.bola(0.16, tl.mat({ color: '#C9C27A', transparent: true, opacity: 0.45, depthWrite: false }), 0, 0, 0, g));
    const { p, brazo } = persona(P, g, -2.4, '#8E6BB8');
    p.position.z = 1.15; // delante del auto, para que no quede metida dentro de la carrocería
    const cargas = [[-0.3, 1.5], [0.25, 1.25], [-0.22, 0.95], [0.18, 1.85], [-0.12, 2.3], [0.1, 0.55]].map(([x, y]) => { const s = signo('−', 0.36); s.position.set(x, y, 0.45); p.add(s); return s; });
    const chispa = tl.bola(0.28, tl.mat({ color: '#FFE08A', emissive: new THREE.Color('#FFB000'), emissiveIntensity: 1 }), 0.12, SUELO + 1.35, 1.3, g);
    const rayitos = Array.from({ length: 6 }, (_, i) => { const m = tl.mat({ color: '#FF8A00', emissive: new THREE.Color('#FF6A00'), emissiveIntensity: 1 }); const d = v3(Math.cos(i), Math.sin(i), 0); return tl.varilla(d.clone().multiplyScalar(0.3).add(v3(0.12, SUELO + 1.35, 1.3)), d.clone().multiplyScalar(0.62).add(v3(0.12, SUELO + 1.35, 1.3)), 0.04, m, g); });
    const llama = fuego(tl, ['#F08A24', '#F4C542', '#E0571F'], -0.1, SUELO + 1.2, 1.35, 0.8, g);
    const eVapor = rotulo(tl, 'vapores de bencina', -0.6, SUELO + 2.95, { padre: g, prio: 2 });
    const eMetal = rotulo(tl, 'toca metal lejos\ndel estanque', -5.3, SUELO + 2.95, { padre: g, prio: 3, extra: COLOR_FUERTE });
    const eFin = rotulo(tl, ' ', 1.7, SUELO + 3.6, { padre: g, prio: 3 });
    const eSurt = rotulo(tl, 'surtidor', 3.9, SUELO - 0.85, { padre: g, prio: 1 });
    eSurt.visible = true;
    return {
      chispa: () => chispa.visible,
      fuego: () => llama.g.visible,
      pintar(paso, k, reloj, opcion, nuevo) {
        const con = opcion === 'con';
        // bajar (-2.4 → -1.5), en “con” ir al frente izquierdo del auto a tocar metal, y luego a la manguera
        let x = -1.9, sube = 0;
        if (nuevo) x = -2.9;
        else if (paso === 0) x = -2.9 + 2.0 * enTramo(k, 0.15, 0.85);
        else if (paso === 1) { x = con ? -0.9 - 4.1 * enTramo(k, 0, 0.6) : -0.9; sube = con ? enTramo(k, 0.55, 0.75) : 0; }
        else { x = con ? -5.0 + 4.15 * enTramo(k, 0, 0.6) : -0.9 + 0.05 * enTramo(k, 0, 0.4); sube = enTramo(k, con ? 0.6 : 0, con ? 0.8 : 0.4); }
        p.position.x = x;
        brazo.rotation.z = sube * 0.9;
        const cargada = nuevo ? 0 : paso === 0 ? enTramo(k, 0.2, 0.9) : con ? (paso === 1 ? 1 - enTramo(k, 0.7, 0.95) : 0) : (paso === 2 ? 1 - enTramo(k, 0.45, 0.6) : 1);
        cargas.forEach((s, i) => { s.visible = i < Math.round(cargada * cargas.length); });
        const salta = !con && !nuevo && paso === 2 && k > 0.42 && k < 0.7;
        chispa.visible = salta; rayitos.forEach((r, i) => { r.visible = salta && (i + Math.floor(reloj * 12)) % 3 > 0; });
        llama.vivir(reloj, !con && !nuevo && paso === 2 ? enTramo(k, 0.6, 0.9) : 0);
        vapores.forEach((v, i) => { const t = (reloj * 0.35 + azar(i, 3)) % 1; v.position.set(boca[0] + (azar(i, 1) - 0.5) * 0.9, boca[1] + 0.1 + t * 1.1, boca[2] + 0.15); v.scale.setScalar(0.1 + 0.14 * t); v.visible = paso < 2 || con || k < 0.6; });
        eMetal.visible = con && !nuevo && paso === 1;
        const fin = !nuevo && paso === 2 && k > 0.65;
        eFin.visible = fin;
        if (fin) { eFin.userData.extra = con ? COLOR_FUERTE : COLOR_ROJO; escribir(tl, eFin, con ? 'sin chispa' : '¡chispa y fuego!'); }
        eVapor.visible = !(fin && !con);
      },
    };
  },
};

export function escenaRiesgos(app, grupo) {
  const caja = cajaDe(-6.6, -4.0, 6.4, 4.9);
  const tl = montar(app, grupo, caja, [0, 0.1, 1], 30);
  const P = crearPiezas(app); // materiales con vetas y la persona de dos brazos (se liberan al salir)
  const fin = cierre(app, 'cargas/riesgos', [
    { id: 'rayo', q: 'Hay tormenta eléctrica y usted está al aire libre. ¿Qué conviene?', op: ['Entrar a una casa o a un auto cerrado', 'Ponerse bajo un árbol alto', 'Quedarse de pie en un lugar despejado'], ok: 0,
      si: 'El rayo suele caer en lo más alto, porque ahí el camino por el aire hasta la tierra es más corto.', no: 'Mire dónde queda la persona del árbol: ¿qué es lo más alto a su lado?' },
    { id: 'auto', q: '¿Qué protege a quienes van dentro del auto?', op: ['La carrocería de metal, que lleva la corriente por fuera', 'Las ruedas de goma', 'Los vidrios'], ok: 0,
      si: 'Es una jaula de Faraday: la corriente pasa por el metal de afuera.', no: 'El rayo ya cruzó kilómetros de aire: unos centímetros de goma no lo detienen.' },
    { id: 'bencina', q: 'Antes de tomar la manguera en una bencinera, ¿qué conviene?', op: ['Tocar una parte metálica del auto, lejos de la boca del estanque', 'Frotarse la ropa', 'Volver a sentarse mientras carga'], ok: 0,
      si: 'La carga acumulada se va sin chispa cerca de los vapores.', no: 'Recuerde cómo se cargó la persona: frotando.' },
  ], { unaVez: true });

  let actual = RIESGOS[0], opcion = 'sin', sub = null, tls = null, obj = null, listo = false, reloj = 0, previo = '';
  const rep = reproductor({ pasos: actual.pasos, accion: { texto: 'Ver qué pasa', icono: IC.play } });
  const car = carrusel(app, { etiqueta: 'Situación', valor: actual.id, unidad: 'situaciones', alCambiar: (id) => poner(id), items: RIESGOS.map((r) => ({ id: r.id, t: r.corto, mini: miniAtomos(['H', 'O']) })) });
  const elige = h('div', { 'data-dock': '' });
  const estadoTxt = h('p', { class: 'nota-estado', role: 'status' });
  const consejos = h('div', {});
  app.panel.append(
    texto('Las cargas acumuladas y las corrientes grandes pueden hacer daño. Mire cómo pasa y <b>qué hacer</b>.'),
    h('div', { 'data-dock': '' }, car), elige, h('div', { 'data-dock': '' }, rep), estadoTxt, consejos,
    texto('En la casa los riesgos son de la corriente: sobrecarga, cortocircuito y fuga a tierra.', 'suave'),
    h('div', { class: 'acciones', 'data-quedar': '' }, boton('Ver los riesgos de la casa ›', () => app.irModo('circuitos', 'casa'))));

  function poner(id) {
    actual = RIESGOS.find((r) => r.id === id);
    opcion = 'sin';
    elige.innerHTML = '';
    if (actual.opciones) elige.append(segmentado(actual.opciones, opcion, (v) => { opcion = v; rearmar(); }));
    elige.hidden = !actual.opciones;
    consejos.innerHTML = '';
    consejos.append(h('h3', { class: 'ptit' }, 'Qué hacer'), lista(actual.consejos));
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    obj = MONTAJES[id](tls, tls.raiz, P);
    rep.configurar(actual.pasos);
    car.poner(id);
    rearmar();
    if (app.despertar) app.despertar(600);
  }
  function rearmar() {
    rep.reiniciar(); listo = false; previo = '';
    fin.decir(`<b>${actual.n}.</b> Antes de mirar: ¿qué cree que pasará? Apriete <b>Ver qué pasa</b>.`);
  }
  poner(actual.id);
  app.extra.vida = {
    riesgo: () => actual.id, opcion: () => opcion, paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso),
    chispa: () => obj.chispa(), fuego: () => obj.fuego(),
  };
  return {
    actualizar(dt) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      reloj += dt;
      const paso = e.nuevo ? 0 : e.paso, k = e.fin ? 1 : e.nuevo ? 0 : e.k;
      obj.pintar(paso, k, reloj, opcion, e.nuevo);
      const t = e.nuevo ? `${actual.pasos.length} pasos.` : `${paso + 1} de ${actual.pasos.length} · ${frasesDe(actual, opcion)[paso]}`;
      if (t !== previo) { previo = t; ponerTexto(estadoTxt, t); estadoTxt.hidden = false; }
      if (e.fin && !listo) { listo = true; fin.preguntar(actual.id); }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
    },
    caja: () => caja,
    salir() { if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); P.dispose(); fin.quitar(); },
  };
}
