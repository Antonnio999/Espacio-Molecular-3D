// La maqueta de los ciclos de la materia (1.4.1): un campo con lomas y vida, una cuenca con agua, el corte del suelo con sus capas
// y las partículas que muestran qué pasa en cada parada. La usan el ciclo del carbono y el del nitrógeno.
// Todo lo que se repite (pasto, flores, piedras, partículas) va en una sola malla por tipo.
import * as THREE from 'three';
import { menosMovimiento } from '../../ui.js';
import { LIVIANO } from '../../dispositivo.js';
import { TONO, terreno, arbol, rocas, bloque, tubo, unir, ruido, mata, flor, arbusto, piedraSuelta } from '../../paisaje.js';
import { azar as semillero } from '../../arte3d.js';
import { molecula, azar } from './reac_comun.js';
import { enUna, matAtomos, copias, ESFERA_MINI } from './enjambre.js';
import { suave } from './util.js';
import { especie } from './reac_datos.js';
import { GEO } from '../../graficos.js';

const f1 = ruido(17), RGB = (hex) => { const q = new THREE.Color(hex); return [q.r, q.g, q.b]; };
export const mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const [PASTO, PASTO2, ARENA, MOJADA, ROCA] = [TONO.pasto, TONO.pastoOscuro, TONO.arena, '#A8946B', '#A0968A'].map(RGB);

/** Una figura del kit en su propio grupo, con su sombra: el grupo es lo que se toca. La malla queda en userData.malla */
export function figura(tl, K, geo, x, y, [rx, rz], { z = 0, ...extra } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); tl.raiz.add(g);
  g.userData.malla = K.malla(geo, { padre: g, ...extra }); K.sombras([[0, 0.04, 0, rx, rz]], g);
  return g;
}

/* ---------- el campo ---------- */
/**
 * Terreno cortado por delante, con lomas al fondo. cuenca: { x, rx, rz, hondo } abre una hoya con su orilla; el corte la muestra por dentro.
 * Devuelve { alto(x, z), orilla(x, z) → 1 en la orilla de la cuenca, menos hacia adentro }.
 */
export function campo(tl, K, { x0, x1, z0, z1, arriba, capas, cuenca = null, llano = -1.9, loma = 0.55, humedo = null }) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const orilla = (x, w) => (cuenca ? Math.hypot((x - cuenca.x) / cuenca.rx, (w - z1) / cuenca.rz) + 0.05 * f1(x * 1.1, w * 1.1 + 7) : 9);
  const alto = (x, w) => {
    const lejos = suave((llano - w) / 2.4), d = orilla(x, w), hoya = cuenca ? suave((1.05 - d) / 0.62) : 0;
    const y = arriba + lejos * (loma + 0.55 * f1(x * 0.3, w * 0.22 + 3)) + 0.05 * f1(x * 1.2, w * 1.2) * suave((-0.6 - w) / 1.2) + 0.13 * Math.exp(-(((d - 1.13) / 0.12) ** 2)); // la orilla queda un poco más alta: contiene el agua
    return hoya ? y * (1 - hoya) + (arriba - cuenca.hondo + 0.07 * f1(x * 2, w * 2)) * hoya : y;
  };
  const xs = cuenca ? Array.from({ length: 22 }, (_, i) => cuenca.x - cuenca.rx * 1.3 + i * cuenca.rx * 0.118 - cx) : [];
  K.malla(terreno({
    ancho: x1 - x0, fondo: z1 - z0, radio: 0.35, bisel: 0.1, capas, semilla: 5, xs, zs: [llano - cz, z1 - 0.35 - cz],
    relieve: (x, z) => alto(x + cx, z + cz),
    tono: (x, z, y) => {
      const X = x + cx, w = z + cz, d = orilla(X, w), seco = mezcla(PASTO, PASTO2, Math.min(1, Math.max(0, 0.32 + 0.6 * f1(X * 0.5, w * 0.8) + 0.35 * suave((llano - w) / 2.4))));
      let c = mezcla(seco, X > (cuenca ? cuenca.x + cuenca.rx * 0.45 : 1e9) ? ROCA : ARENA, suave((1.24 - d) / 0.14));
      c = mezcla(c, MOJADA, suave((0.98 - d) / 0.12));
      if (humedo) c = mezcla(c, RGB('#6F7F5A'), 0.6 * humedo(X, w));
      return y < arriba - 0.4 ? mezcla(c, RGB('#7E8F86'), 0.3) : c;
    },
  }), { en: [cx, 0, cz], material: K.suelo(), padre: tl.raiz }).raycast = () => {};
  return { alto, orilla, x0, x1, z0, z1, arriba, cuenca };
}

/**
 * Pasto, flores, piedras, arbustos y pinos repartidos por el campo, siempre en los mismos lugares. ocupado(x, z): donde ya hay algo.
 * Las flores y los arbustos van hacia los extremos; los pinos, al fondo.
 */
export function sembrarCampo(tl, K, C, ocupado, { pastos = 160, flores = 32, piedras = 16, pinos = [], semilla = 9 } = {}) {
  const r = semillero(semilla), k = LIVIANO ? 0.5 : 1, padre = tl.raiz, libre = (x, z) => C.orilla(x, z) > 1.2 && !ocupado(x, z);
  const buscar = (n, donde, hacer) => { const l = []; for (let i = 0; i < n * 14 && l.length < n; i++) { const [x, z] = donde(); if (x > C.x0 + 0.3 && x < C.x1 - 0.3 && z > C.z0 + 0.25 && z < C.z1 - 0.2 && libre(x, z)) l.push(hacer(x, z)); } return l; };
  const alAzar = () => [C.x0 + r() * (C.x1 - C.x0), C.z0 + r() * (C.z1 - C.z0)], extremo = () => { const [x, z] = alAzar(), a = (x - C.x0) / (C.x1 - C.x0); return [r() < 0.75 ? C.x0 + (a < 0.5 ? a * 0.34 : 1 - (1 - a) * 0.34) * (C.x1 - C.x0) : x, z]; };
  const verdes = ['#FFFFFF', '#E6F0D8', '#D2E2C0', '#F3EBCB'], petalos = ['#FFFFFF', '#F2DDA0', '#E6C3CF', '#CFC6E6'];
  K.sembrar(mata(), buscar(Math.round(pastos * k), alAzar, (x, z) => { const s = 0.16 + r() * 0.16; return [x, C.alto(x, z) - 0.01, z, [s, s * (0.85 + r() * 0.5), s], r() * 6.3, verdes[Math.floor(r() * 4)]]; }), padre);
  K.sembrar(flor(), buscar(Math.round(flores * k), extremo, (x, z) => [x, C.alto(x, z) - 0.01, z, 0.24 + r() * 0.12, (r() - 0.5) * 1.4, petalos[Math.floor(r() * 4)]]), padre);
  const sueltas = buscar(Math.round(piedras * k), alAzar, (x, z) => { const s = 0.05 + r() * 0.09; return [x, C.alto(x, z), z, s, r() * 6.3, ['#FFFFFF', '#E8E2D8', '#CFC8BC'][Math.floor(r() * 3)]]; });
  const Q = C.cuenca, borde = []; // la contención: bolones alrededor de la cuenca, más grandes atrás y al costado de afuera
  if (Q) for (let i = 0; i < 28; i++) {
    const a = (i + r() * 0.7) / 28 * Math.PI, q = 1.07 + r() * 0.16, x = Q.x + Math.cos(a) * Q.rx * q, z = C.z1 - Math.sin(a) * Q.rz * q, s = (0.1 + r() * 0.15) * (Math.cos(a) > 0.15 ? 1.35 : Math.cos(a) < -0.5 ? 0.6 : 1);
    if (x < C.x1 - s && z > C.z0 + s && z < C.z1 - s * 1.1) borde.push([x, C.alto(x, z) - s * 0.15, z, [s * 1.15, s, s], r() * 6.3, ['#FFFFFF', '#E2DACD', '#C6BEB2'][i % 3]]);
  }
  K.sembrar(piedraSuelta(), [...sueltas, ...borde], padre);
  K.sembrar(arbusto(), buscar(LIVIANO ? 5 : 8, () => { const [x] = extremo(); return [x, C.z0 + 0.4 + r() * 2.2]; }, (x, z) => [x, C.alto(x, z) - 0.03, z, 0.45 + r() * 0.4, r() * 6.3, ['#FFFFFF', '#E3EAD2'][Math.floor(r() * 2)]]), padre);
  if (pinos.length) K.sembrar(arbol({ tipo: 'pino' }, false), pinos.map(([x, z, s]) => [x, C.alto(x, z) - 0.04, z, s, r() * 6.3, ['#FFFFFF', '#DDE6D2'][Math.floor(r() * 2)]]), padre);
}

/* ---------- el mar en su cuenca ---------- */
/**
 * El agua llena la hoya del terreno: por arriba, la superficie con ondas; por delante, el corte, que el propio terreno recorta.
 * Nada sobresale de la cuenca: al tocarla solo cambian el brillo y las ondas de su superficie (realce).
 */
export function mar(tl, K, C, { nivel }) {
  const Q = C.cuenca, g = new THREE.Group(), zc = C.z1 - 1.3; g.position.set(Q.x, nivel, zc); tl.raiz.add(g);
  const frente = C.z1 - 0.06 - zc, tope = 0.99;
  const contorno = (a) => { // hasta la orilla del terreno o hasta el corte, lo que esté antes
    const s = Math.sin(a), c = Math.cos(a), corte = s > 1e-3 ? frente / s : 99; let q0 = 0, q1 = 6;
    for (let i = 0; i < 18; i++) { const q = (q0 + q1) / 2; if (C.orilla(Q.x + c * q, zc + s * q) < tope) q0 = q; else q1 = q; }
    return Math.min(corte, q0);
  };
  const agua = K.agua({ opacidad: 0.8, ola: 0.024, forma: { contorno, orilla: 0.3 }, padre: g }); agua.renderOrder = 2;
  // el corte del agua: más claro arriba y más oscuro y denso hacia el fondo
  const an = Q.rx * 1.96, n = 6, pos = [], col = [], idx = [], claro = RGB('#6FB6E2'), hondo = RGB('#1F5F96');
  for (let j = 0; j <= n; j++) for (const s of [-1, 1]) { const v = j / n; pos.push(s * an / 2, -v * Q.hondo, 0); col.push(...mezcla(claro, hondo, v ** 0.8), 0.3 + 0.38 * v); }
  for (let j = 0; j < n; j++) { const a = j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx);
  const mPared = K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.2, depthWrite: false })); mPared.userData.orilla = 'no';
  K.malla(geo, { en: [0, 0, frente], material: mPared, padre: g }).renderOrder = 1;
  // el fondo: piedras, algas y peces
  const y = -Q.hondo + 0.22, alga = (a, d, h, c) => ({ geo: tubo([[a, y, d, 0.05], [a + c, y + h * 0.5, d, 0.04], [a - c * 0.4, y + h, d, 0.012]], 5, 5), tono: TONO.hoja });
  K.malla(unir([{ geo: rocas({ lista: [[0.5, 0.85, 0.2, '#8E8579'], [0.86, 0.6, 0.13, '#A2998C'], [-0.55, 0.8, 0.14, '#8E8579'], [0.1, 0.2, 0.24, '#857A70']], semilla: 3 }), en: [0, y, 0] }, alga(-0.12, 0.9, 0.62, 0.07), alga(0.03, 0.75, 0.46, -0.05), alga(1.02, 0.85, 0.5, 0.05), alga(-0.8, 0.85, 0.36, 0.05)]), { padre: g });
  const pez = unir([{ geo: new THREE.SphereGeometry(1, 10, 7), tono: '#FFFFFF', escala: [0.17, 0.085, 0.05] }, { geo: new THREE.ConeGeometry(0.085, 0.14, 4), tono: '#FFFFFF', en: [-0.2, 0, 0], giro: [0, 0, -Math.PI / 2], escala: [1, 1, 0.4] }, { geo: new THREE.SphereGeometry(0.014, 5, 4), tono: '#26262B', en: [0.1, 0.02, 0.042] }]);
  const peces = copias(K.guardar, pez, K.guardar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })), 4, g), v = new THREE.Vector3(0, 1, 0), giros = [new THREE.Quaternion(), new THREE.Quaternion().setFromAxisAngle(v, Math.PI)];
  [TONO.naranjo, '#9FB0C4', '#C9A65A', '#9FB0C4'].forEach((t, i) => peces.malla.setColorAt(i, new THREE.Color(t)));
  // ondas de quien toca o de lo que entra: anillos que se abren sin llegar a la orilla
  const mAnillo = K.guardar(new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide })), plano = new THREE.RingGeometry(0.9, 1, 40); plano.rotateX(-Math.PI / 2);
  const anillos = copias(K.guardar, plano, mAnillo, 3, g); anillos.malla.renderOrder = 3;
  const base = new THREE.Color('#2E86C8'), luz = new THREE.Color('#63B4EA');
  return {
    g, nivel,
    /** k de 0 a 1: cuánto se nota el toque. El agua se aclara y ondea un poco más, siempre dentro de su cuenca */
    realce(k) { agua.material.color.lerpColors(base, luz, 0.75 * k); agua.material.userData.uOla.value = 0.024 * (1 + 0.6 * k); mPared.emissive.setRGB(0.02 * k, 0.07 * k, 0.12 * k); },
    /** t: reloj del ambiente (peces) · onda: 0 sin anillos, o el momento de la onda */
    mover(t, onda = 0) {
      peces.poner((i) => { const w = 0.16 + 0.05 * i, a = t * w + i * 1.9 + 0.7; return [0.95 * Math.sin(a) * (1 - 0.12 * i), -0.42 - 0.17 * i + 0.03 * Math.sin(t * 1.3 + i), 0.55 + 0.16 * (i % 3), 1]; }, 1, (i) => giros[Math.cos(t * (0.16 + 0.05 * i) + i * 1.9 + 0.7) >= 0 ? 0 : 1]);
      anillos.poner((i) => { if (!onda) return null; const q = (onda * 0.55 + i / 3) % 1; return [0.15, 0.035, 0.1, 0.12 + 0.75 * q]; });
      mAnillo.opacity = 0.42;
    },
  };
}

/* ---------- el corte del suelo ---------- */
/** Una capa o un bolsón en el corte: una lámina algo abombada entre dos líneas, abajo(x) y arriba(x). Con cuña, adelgaza hacia sus puntas */
export function veta(x0, x1, arriba, abajo, panza, { n = LIVIANO ? 20 : 34, m = 4, cuña = 0 } = {}) {
  const pos = [], idx = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m, x = x0 + (x1 - x0) * u, b0 = arriba(x), a0 = Math.min(abajo(x), b0), h = (b0 - a0) * (cuña ? Math.max(0.001, 1 - Math.abs(2 * u - 1) ** cuña) : 1), a = (a0 + b0 - h) / 2; pos.push(x, a + h * v, panza * (1 - (2 * v - 1) ** 4) * (1 - (2 * u - 1) ** 8)); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (!(N.getX(i) || N.getY(i) || N.getZ(i))) N.setZ(i, 1);
  return g;
}
/** Piedritas y puntos dentro de una capa: [[x, y, radio], …] en el plano del corte */
export const granos = (lista, z, tono) => lista.map(([x, y, q]) => ({ geo: new THREE.SphereGeometry(1, 6, 4), tono, en: [x, y, z], escala: [q, q * 0.8, q * 0.45] }));

/* ---------- flechas del intercambio ---------- */
/** Flechas curvas que comparten dos materiales (apagada y encendida). lista: [{ puntos: [[x, y, z], …], doble }] */
export function flechas(tl, lista) {
  const gris = tl.guardar(new THREE.MeshStandardMaterial({ color: '#8A93A3', roughness: 0.5 })), viva = tl.guardar(new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#7A4A00', roughness: 0.5 })), eje = new THREE.Vector3(0, 1, 0);
  const mallas = lista.map(({ puntos, doble }) => {
    const P = puntos.map((p) => new THREE.Vector3(...p)), n = P.length, partes = [], punta = (fin, antes) => { const d = fin.clone().sub(antes).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(eje, d)), c = fin.clone().addScaledVector(d, -0.16); partes.push({ geo: new THREE.ConeGeometry(0.17, 0.34, 16), tono: '#FFFFFF', en: c.toArray(), giro: [e.x, e.y, e.z] }); return fin.clone().addScaledVector(d, -0.3); };
    const fin = punta(P[n - 1], P[n - 2]), ini = doble ? punta(P[0], P[1]) : P[0];
    partes.push({ geo: tubo([ini, ...P.slice(1, -1), fin].map((p) => [p.x, p.y, p.z, 0.05]), 8, 12), tono: '#FFFFFF' });
    const m = new THREE.Mesh(tl.guardar(unir(partes)), gris); m.raycast = () => {}; tl.raiz.add(m); return m;
  });
  const curvas = lista.map(({ puntos }) => new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p))));
  return { mallas, curvas, encender(cuales) { mallas.forEach((m, i) => { m.material = cuales.includes(i) ? viva : gris; }); } };
}

/* ---------- partículas ---------- */
const v3 = new THREE.Vector3();
/** Molécula chica repetida (el CO₂ que entra y sale, el N₂…). poner(f): f(i) → [x, y, z, tamaño] o null */
export function minis(tl, clave, n, escala) {
  const c = copias(tl.guardar, enUna(molecula(clave, escala, false), true, ESFERA_MINI), matAtomos(tl.guardar), n, tl.raiz);
  const giros = Array.from({ length: n }, (_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, azar(i, 9) * 1.6 - 0.8)));
  return { malla: c.malla, poner: (f) => c.poner(f, 1, (i) => giros[i]) };
}
/** Granitos de un color que se puede cambiar: restos, hojas, burbujas. */
export function motas(tl, n, { tono = '#8A6A45', brillo = 0 } = {}) {
  const m = tl.guardar(new THREE.MeshStandardMaterial({ color: tono, roughness: 0.6, emissive: tono, emissiveIntensity: brillo })), c = copias(tl.guardar, new THREE.SphereGeometry(1, LIVIANO ? 6 : 8, LIVIANO ? 5 : 6), m, n, tl.raiz);
  return { poner: (f, alto, giro) => c.poner(f, alto || 1, giro || undefined), teñir(t) { m.color.set(t); m.emissive.set(t); } };
}
/** Rayitas de luz que van de un punto a otros. poner(k, visible): k corre de 0 a 1 y vuelve a empezar */
export function rayos(tl, desde, hasta, n = 14) {
  const c = copias(tl.guardar, new THREE.CapsuleGeometry(0.032, 0.2, 2, 6), tl.guardar(new THREE.MeshBasicMaterial({ color: '#FFB915' })), n, tl.raiz), a = new THREE.Vector3(...desde), H = hasta.map((p) => new THREE.Vector3(...p));
  const eje = new THREE.Vector3(0, 1, 0), giros = Array.from({ length: n }, (_, i) => new THREE.Quaternion().setFromUnitVectors(eje, H[i % H.length].clone().sub(a).normalize()));
  return { desde: a, poner: (k, visible, corre = 0) => c.poner((i) => { if (!visible) return null; const q = (k + i / n + azar(i, 5) * 0.05) % 1, p = v3.copy(a).lerp(H[i % H.length], 0.14 + 0.86 * q); return [p.x, p.y + corre * (1 - q), p.z, Math.min(1, q * 6, (1 - q) * 5) || 0.001]; }, 1, (i) => giros[i]) };
}
/** Aparece y se va suave dentro de su recorrido */
export const asoma = (q, a = 6, b = 5) => Math.max(0.001, Math.min(1, q * a, (1 - q) * b));
/** El reloj de lo que se mueve: con «Movimiento reducido» queda en una pose fija */
export const reloj = (t) => (menosMovimiento() ? 0 : t);

/* ---------- el átomo que viaja ---------- */
/** Posición sobre una línea quebrada, k de 0 a 1 (por delante de todo) */
export function enRuta(out, ruta, k) {
  const n = ruta.length - 1, x = Math.max(0, Math.min(0.9999, k)) * n, i = Math.floor(x), f = x - i;
  return out.set(ruta[i][0] + (ruta[i + 1][0] - ruta[i][0]) * f, ruta[i][1] + (ruta[i + 1][1] - ruta[i][1]) * f, 1.3);
}
/**
 * Molécula en que viaja nuestro átomo: queda corrida para que su primer átomo s esté en el centro. Ese átomo no se dibuja aquí,
 * porque es siempre el mismo: el marcado del viajero. letras: los compañeros llevan su símbolo.
 */
export function companeros(guardar, k, escala, s = 'C', letras = false) {
  const modelo = molecula(k, escala, letras), at = especie(k).at, c = modelo.children[at.findIndex(([x]) => x === s)];
  modelo.position.copy(c.position).negate(); c.visible = false;
  // todo en una sola pieza: la glucosa son 24 átomos y sus enlaces
  const m = new THREE.Mesh(guardar(enUna(modelo, at.length > 8)), matAtomos(guardar)); // las grandes llevan átomos chicos: con menos caras se ven igual, y de cerca se afinan solas
  m.userData.alto = Math.max(0.42, ...at.map((_, i) => modelo.children[i].position.y + modelo.children[i].scale.y - c.position.y));
  m.userData.conSimbolo = letras;
  if (letras) modelo.children.filter((o) => o !== c && o.geometry === GEO.esfera).forEach((e) => { const a = new THREE.Object3D(); a.position.copy(e.position).sub(c.position); a.scale.copy(e.scale); a.add(...e.children); m.add(a); });
  return m;
}
