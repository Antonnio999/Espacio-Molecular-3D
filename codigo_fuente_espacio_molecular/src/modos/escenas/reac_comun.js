// Piezas compartidas por las escenas de “Reacciones en la vida diaria” (OA 17): átomos con su símbolo al frente,
// moléculas, el reordenamiento de una reacción, vasos, llamas y nubes de partículas.
import * as THREE from 'three';
import { GEO, matElemento, matColor, ponerCilindro, spriteSimbolo, spriteTexto, estiloSimbolo, alFrente } from '../../graficos.js';
import { colorDe } from '../../quimica.js';
import { especie, REACC, atomosDe } from './reac_datos.js';
import { taller, v3 } from './taller.js';
import { vidrio, agua, suave } from './util.js';

// cada escena: sus mallas, tope de giro (son vistas con carteles) y encuadre en lo que dejan libre los recuadros
export function montar(app, grupo, caja, dir = [0, 0.14, 1], grados = 65) {
  const tl = taller(grupo), d = v3(...dir);
  app.limitarGiro(d, grados);
  requestAnimationFrame(() => { if (grupo.parent) app.encuadrarLibre(caja, d); });
  return tl;
}
export const enTramo = (k, a, b) => suave((k - a) / (b - a));

/* ---------- átomos y moléculas ---------- */
const RADIO = { H: 0.24, C: 0.36, N: 0.35, O: 0.34, Na: 0.44, Mg: 0.46, S: 0.42, Cl: 0.42, Ca: 0.48, Fe: 0.46, Cu: 0.46 };
export const radioDe = (s) => RADIO[s] || 0.42;

// esfera con el símbolo pegado en la cara que se ve
// nitido: letra dibujada a 128 px (en vez de 72) y con anisotropía alta, para las secciones que acercan mucho la cámara
export function atomo(s, r = radioDe(s), conSimbolo = true, nitido = false) {
  const m = new THREE.Mesh(GEO.esfera, matElemento(s));
  m.scale.setScalar(r);
  if (conSimbolo) {
    const color = colorDe(s);
    const t = alFrente(nitido
      ? spriteTexto(s, s.length > 1 ? 1.05 : 1.25, { ...estiloSimbolo(color), tam: 128, padding: 16 })
      : spriteSimbolo(s, s.length > 1 ? 1.05 : 1.25, color));
    if (nitido) t.material.map.anisotropy = 16; // three la limita a lo que permite la tarjeta de video
    t.userData.minPx = 20; // en pantallas chicas se agranda lo necesario para poder leerlo
    m.add(t);
  }
  return m;
}

const MAT_ENLACE = () => matColor('#B9C0CC');
const _u = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
// enlace simple, doble o triple entre dos átomos (se vuelve a poner cuando los átomos se mueven)
function enlace(padre, orden, escala) {
  const palos = Array.from({ length: orden }, () => { const c = new THREE.Mesh(GEO.cil, MAT_ENLACE()); padre.add(c); return c; });
  return {
    poner(p, q, visible = true) {
      _u.subVectors(q, p).cross(Z);
      if (_u.lengthSq() < 1e-6) _u.set(1, 0, 0);
      _u.normalize().multiplyScalar(0.15 * escala);
      palos.forEach((c, i) => {
        const k = i - (orden - 1) / 2;
        c.visible = visible;
        ponerCilindro(c, _a.copy(p).addScaledVector(_u, k), _b.copy(q).addScaledVector(_u, k), (orden > 1 ? 0.055 : 0.09) * escala);
      });
    },
  };
}

// molécula quieta, centrada en el origen (los enlaces iónicos no llevan palito: los iones se tocan)
export function molecula(k, escala = 1, conSimbolos = true, nitido = false) {
  const e = especie(k), g = new THREE.Group();
  const pos = e.at.map(([, x, y, z]) => v3(x, y, z).multiplyScalar(escala));
  const c = pos.reduce((a, p) => a.add(p), v3()).divideScalar(pos.length);
  pos.forEach((p) => p.sub(c));
  e.at.forEach(([s], i) => { const m = atomo(s, radioDe(s) * escala, conSimbolos, nitido); m.position.copy(pos[i]); g.add(m); });
  e.b.forEach(([i, j, o, t]) => { if (t !== 'ion') enlace(g, o, escala).poner(pos[i], pos[j]); });
  return g;
}

/* ---------- los tres pasos de una reacción y su energía ----------
   El rótulo de la barra es corto; la frase de cada paso sale sobre la barra y en la línea de estado de «Leer». */
export const PASOS_ENLACES = [
  { t: 'Se rompen enlaces', dur: 2.5, frase: 'Se rompen enlaces: eso <b>absorbe</b> energía.' },
  { t: 'Los átomos se reordenan', dur: 3.5, frase: 'Los átomos se reordenan: ninguno aparece ni desaparece.' },
  { t: 'Se forman enlaces nuevos', dur: 2.5, frase: 'Se forman enlaces nuevos: eso <b>libera</b> energía.' },
];
export function relatoEnlaces(fin) {
  let inicio = '', antes = -1;
  return {
    partir(html) { inicio = html; antes = -1; fin.decir(html); },
    seguir(e) {
      const paso = e.nuevo ? -1 : e.paso;
      if (paso === antes) return;
      antes = paso;
      fin.decir(paso < 0 ? inicio : PASOS_ENLACES[paso].frase, '', { conservar: true }); // una pregunta sin contestar sigue en la lista
    },
  };
}

/* ---------- una reacción por dentro ----------
   Los mismos átomos parten como reactantes y terminan como productos. poner(k), de 0 a 1:
   0–0,3 se rompen los enlaces · 0,3–0,75 los átomos se reordenan · 0,75–1 se forman los enlaces nuevos.
   lugares: { r: [[x, y], …] una posición por molécula de reactante, p: igual para los productos } */
// Los iones no llevan palito: se dibujan casi tocándose con su pareja, para que se vea que forman un compuesto.
function juntarIones(e, escala) {
  const pos = e.at.map(([, px, py, pz]) => v3(px, py, pz).multiplyScalar(escala));
  const conPalito = new Set(e.b.filter((l) => l[3] !== 'ion').flatMap(([i, j]) => [i, j]));
  const sueltos = e.at.map((_, i) => i).filter((i) => !conPalito.has(i));
  const antes = pos.map((p) => p.clone());
  sueltos.forEach((i) => {
    const parejas = e.b.filter((l) => l[3] === 'ion' && (l[0] === i || l[1] === i)).map(([a, b]) => (a === i ? b : a));
    if (!parejas.length) return;
    const c = parejas.reduce((s, j) => s.add(antes[j]), v3()).divideScalar(parejas.length);
    const d = antes[i].clone().sub(c), largo = d.length();
    const toca = (radioDe(e.at[i][0]) + radioDe(e.at[parejas[0]][0])) * escala;
    // si las dos partes son iones sueltos, cada una se acerca la mitad
    if (parejas.length === 1 && !conPalito.has(parejas[0])) pos[i].copy(c).addScaledVector(d, (largo + toca) / 2 / largo);
    else pos[i].copy(c).addScaledVector(d, Math.min(1, (parejas.length > 1 ? largo * 0.7 : toca) / largo));
  });
  return pos;
}
export function reordenar(padre, id, lugares, escala = 0.55) {
  const g = new THREE.Group(); padre.add(g);
  const R = REACC[id];
  const armarLado = (lado, donde) => {
    const atomos = [], enlaces = [];
    let n = 0;
    lado.forEach(([k, cuantas]) => {
      const e = especie(k);
      for (let q = 0; q < cuantas; q++) {
        const [x, y] = donde[n++], base = atomos.length;
        const pos = juntarIones(e, escala);
        const c = pos.reduce((a, p) => a.add(p), v3()).divideScalar(pos.length);
        e.at.forEach(([s], i) => atomos.push({ s, p: pos[i].sub(c).add(v3(x, y, 0)), centro: v3(x, y, 0) }));
        e.b.forEach(([i, j, o, t]) => { if (t !== 'ion') enlaces.push([base + i, base + j, o]); });
      }
    });
    return { atomos, enlaces };
  };
  const ini = armarLado(R.r, lugares.r), fin = armarLado(R.p, lugares.p);
  const libres = fin.atomos.map((a, i) => ({ a, i }));
  const destino = []; // a qué átomo de los productos va cada átomo de los reactantes
  ini.atomos.forEach((a) => {
    const j = libres.findIndex((l) => l.a.s === a.s);
    destino.push(libres.splice(j, 1)[0].i);
  });
  const mallas = ini.atomos.map((a) => { const m = atomo(a.s, radioDe(a.s) * escala); g.add(m); return m; });
  const quien = []; destino.forEach((d, i) => { quien[d] = i; });
  const enlR = ini.enlaces.map(([i, j, o]) => ({ i, j, e: enlace(g, o, escala) }));
  const enlP = fin.enlaces.map(([i, j, o]) => ({ i: quien[i], j: quien[j], e: enlace(g, o, escala) }));
  const sep = ini.atomos.map((a) => {
    const d = a.p.clone().sub(a.centro);
    if (d.lengthSq() < 1e-4) d.set(0, 1, 0);
    return a.p.clone().addScaledVector(d.normalize(), 0.55 * escala);
  });
  let antes = -1;
  function poner(k) {
    if (Math.abs(k - antes) < 1e-5) return;
    antes = k;
    mallas.forEach((m, i) => {
      const meta = fin.atomos[destino[i]].p;
      if (k <= 0.3) m.position.lerpVectors(ini.atomos[i].p, sep[i], enTramo(k, 0, 0.3));
      else {
        const s = enTramo(k, 0.3, 0.95);
        m.position.lerpVectors(sep[i], meta, s);
        m.position.z += Math.sin(Math.PI * s) * (0.5 + (i % 3) * 0.3); // cada uno por su camino, para no atravesarse
      }
    });
    enlR.forEach(({ i, j, e }) => e.poner(mallas[i].position, mallas[j].position, k < 0.16));
    enlP.forEach(({ i, j, e }) => e.poner(mallas[i].position, mallas[j].position, k > 0.86));
  }
  poner(0);
  return { g, poner };
}
export { atomosDe };

/* ---------- materiales de laboratorio ---------- */
// vaso de vidrio con líquido; el origen está en la base. liquido(nivel 0–1, color, opacidad)
export function vaso(tl, x, y, r, alto, padre = tl.raiz) {
  const g = new THREE.Group(); g.position.set(x, y, 0); padre.add(g);
  const borde = tl.mat({ color: '#9FB6CF', roughness: 0.15, metalness: 0.2 });
  const matL = tl.guardar(agua('#8CC4F0', 0.4));
  const liq = tl.cil(r * 0.95, 1, matL, 0, 0.5, 0, g); liq.renderOrder = 2;
  const pared = tl.cil(r, alto, tl.guardar(vidrio()), 0, alto / 2, 0, g, { abierto: true }); pared.renderOrder = 3;
  const aro = tl.toro(r, 0.045, borde, 0, alto, 0, g); aro.rotation.x = Math.PI / 2;
  const base = tl.toro(r, 0.045, borde, 0, 0.02, 0, g); base.rotation.x = Math.PI / 2;
  return {
    g,
    liquido(nivel, color, op) {
      const h = Math.max(0.001, alto * nivel);
      liq.scale.y = h; liq.position.y = h / 2 + 0.03; liq.visible = nivel > 0.002;
      if (color) matL.color.set(color);
      if (op !== undefined) matL.opacity = op;
    },
    mat: matL,
  };
}

// lenguas de fuego; vivir(reloj, fuerza 0–1) las mueve
export function fuego(tl, colores, x, y, z, escala = 1, padre = tl.raiz) {
  const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g);
  const mats = colores.map((c) => tl.mat({ color: c, emissive: new THREE.Color(c), emissiveIntensity: 0.75, transparent: true, opacity: 0.88, roughness: 0.6, depthWrite: false }));
  const lenguas = [[0, 1, 0, 0], [1, 0.7, 0, 0.18], [2, 0.4, 0, 0.36], [0, 0.5, -0.45, -0.1], [1, 0.45, 0.45, -0.12]].map(([m, e, dx, dz]) => {
    const l = new THREE.Group(); l.position.set(dx, dz > 0 ? 0.05 : dz, dz); g.add(l);
    const b = new THREE.Mesh(GEO.esfera, mats[m % mats.length]); b.scale.setScalar(0.45 * e); l.add(b);
    const p = new THREE.Mesh(GEO.cono, mats[m % mats.length]); p.scale.set(0.42 * e, 1.3 * e, 0.42 * e); p.position.y = 0.62 * e; l.add(p);
    return l;
  });
  return {
    g, mats,
    color(nuevos) { mats.forEach((m, i) => { m.color.set(nuevos[i]); m.emissive.set(nuevos[i]); }); },
    vivir(reloj, fuerza = 1) {
      g.visible = fuerza > 0.02;
      g.scale.setScalar(escala * Math.max(0.001, fuerza));
      lenguas.forEach((l, i) => { l.scale.y = 1 + 0.14 * Math.sin(reloj * 9 + i * 2); l.rotation.z = 0.08 * Math.sin(reloj * 5 + i); });
    },
  };
}

// n bolitas que se colocan con una función (burbujas, humo, vapor, gotas). poner(f): f(i) → [x, y, z, radio] o null
export function nube(tl, n, m, padre = tl.raiz) {
  const bolas = Array.from({ length: n }, () => tl.bola(0.1, m, 0, 0, 0, padre));
  return {
    bolas,
    poner(f) {
      bolas.forEach((b, i) => {
        const v = f(i);
        b.visible = !!v;
        if (v) { b.position.set(v[0], v[1], v[2]); b.scale.setScalar(Math.max(0.001, v[3])); }
      });
    },
  };
}
// números “al azar” que salen siempre iguales (cada montaje se arma igual)
export const azar = (i, k = 1) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
