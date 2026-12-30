// Piezas de los experimentos con globos (Electricidad estática y Fuerzas eléctricas): globos con su nudo, hilo que se afloja, lana
// tejida, soporte, papelitos de colores y las cargas + y −. Todo lo que se repite va en una sola malla por tipo.
import * as THREE from 'three';
import { tema3D } from '../../graficos.js';
import { perfilGlobo, gruesa, enGlobo, lugaresGlobo, repartir, giroLibre, moldeBoton, altoBoton, curvaEn } from '../../cargas_globo_calc.js';
import { juntar, juntarTonos, cajita, torno, copias, geoPoste, geoAlambre, codos, sinToque } from '../../piezas.js';
import { orillar } from '../../arte3d.js';
import { LIVIANO } from '../../dispositivo.js';

export const VIVO = { rojo: '#F5193F', azul: '#0A66FF', lana: '#FFA21A', lana2: '#F2502B', soporte: '#6A45F2', acero: '#B4C2D8', madera: '#E79A4B' };
const PAPEL = ['#FF2E63', '#FFC400', '#12B886', '#1C8DFF', '#A63DFF', '#FF7A00'];
export const NUDO = 1.44; // del centro del globo a su nudo, donde se amarra el hilo

/* ---------- la goma ----------
   Brillante y un poco translúcida: de frente la luz cruza dos paredes delgadas y el color se aclara; hacia la orilla la mirada recorre más goma y se
   vuelve más hondo. El cuello y el nudo, que se estiraron menos, son más oscuros. Va opaca: las cargas de atrás no se confunden con las de adelante. */
const LUZ_GOMA = `#include <emissivemap_fragment>
{ float frente = abs(dot(normal, normalize(vViewPosition))); totalEmissiveRadiance *= vColor * mix(0.15, 1.0, frente * frente * frente); }`;
function programaGoma(sh) { orillar(sh, this); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', LUZ_GOMA); }
const claveGoma = () => 'goma';
const goma = (tl, color) => Object.assign(tl.mat({ color, vertexColors: true, roughness: 0.17, envMapIntensity: 1.25, emissive: new THREE.Color(color), emissiveIntensity: 0.34 }), { onBeforeCompile: programaGoma, customProgramCacheKey: claveGoma });

let formas = null; // la forma del globo es la misma para todos los de la escena
function formaGlobo(tl) {
  if (formas && formas.tl === tl) return formas.geo;
  const geo = tl.guardar(torno(perfilGlobo(), LIVIANO ? 40 : 64)), P = geo.attributes.position, c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) c.fill(gruesa(P.getY(i)), 3 * i, 3 * i + 3);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); formas = { tl, geo }; return geo;
}
export function globo(tl, color, padre = tl.raiz) {
  const g = new THREE.Group(); padre.add(g); g.add(new THREE.Mesh(formaGlobo(tl), goma(tl, color))); return g;
}

/** Hilo: un tubo delgado que pasa por los puntos que se le den en cada cuadro */
export function cuerda(tl, padre = tl.raiz, { n = 14, r = 0.035 } = {}) {
  const L = 6, pos = new Float32Array((n + 1) * L * 3), nor = new Float32Array(pos.length), idx = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < L; j++) { const a = i * L + j, b = i * L + (j + 1) % L; idx.push(a, b, a + L, b, b + L, a + L); }
  const geo = tl.guardar(new THREE.BufferGeometry()), P = new THREE.BufferAttribute(pos, 3), N = new THREE.BufferAttribute(nor, 3);
  geo.setAttribute('position', P); geo.setAttribute('normal', N); geo.setIndex(idx);
  const o = new THREE.Mesh(geo, tl.mat({ color: tema3D().oscuro ? '#E4EBF8' : '#33405A', roughness: 0.8, side: THREE.DoubleSide })); o.frustumCulled = false; padre.add(sinToque(o));
  const t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  return {
    malla: o, n,
    poner(q) {
      for (let i = 0; i <= n; i++) {
        const p = q[Math.max(0, i - 1)], s = q[Math.min(n, i + 1)];
        t.set(s.x - p.x, s.y - p.y, s.z - p.z).normalize(); a.crossVectors(t, Z); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize(); b.crossVectors(t, a);
        for (let j = 0; j < L; j++) {
          const w = j / L * Math.PI * 2, c = Math.cos(w), d = Math.sin(w), k = (i * L + j) * 3;
          nor[k] = a.x * c + b.x * d; nor[k + 1] = a.y * c + b.y * d; nor[k + 2] = a.z * c + b.z * d;
          pos[k] = q[i].x + nor[k] * r; pos[k + 1] = q[i].y + nor[k + 1] * r; pos[k + 2] = q[i].z + nor[k + 2] * r;
        }
      }
      P.needsUpdate = N.needsUpdate = true;
    },
  };
}

/** Paño de lana tejida, con sus puntos en V por arriba y por el frente. w, h, d: medios lados (los mismos del choque) */
export function lana(tl, { w, h, d }, padre = tl.raiz) {
  const punto = () => new THREE.SphereGeometry(1, 6, 4), lista = [[[cajita(w * 2, h * 1.7, d * 2, h * 0.5)], VIVO.lana]], X = 12, Z = 7;
  const px = w * 2 / X, pz = d * 2 / Z, V = (x, y, z, giro, tono) => [-1, 1].forEach((s) => lista.push([[punto(), [x + s * px * 0.22, y, z], giro(s), [px * 0.24, h * 0.26, pz * 0.56]], tono]));
  for (let j = 0; j < Z; j++) for (let i = 0; i < X; i++) V(-w + px * (i + 0.5), h * 0.8, -d + pz * (j + 0.5), (s) => [0, s * 0.5, 0], j % 3 === 1 ? VIVO.lana2 : VIVO.lana);
  for (let j = 0; j < 2; j++) for (let i = 0; i < X; i++) V(-w + px * (i + 0.5), h * (0.35 - 0.75 * j), d * 0.98, (s) => [Math.PI / 2, 0, -s * 0.5], j ? VIVO.lana2 : VIVO.lana);
  const g = new THREE.Group(); padre.add(g);
  g.add(new THREE.Mesh(tl.guardar(juntarTonos(lista)), tl.mat({ vertexColors: true, roughness: 0.95 })));
  return g;
}

const matTonos = (tl) => tl.mat({ vertexColors: true, roughness: 0.34, metalness: 0.25, envMapIntensity: 1.1 });
/** Soporte de pie con un brazo: el gancho queda en el clavo */
export function soporteDePie(tl, { x, suelo, alto, clavo }, padre = tl.raiz) {
  const y = alto - 0.1, m = new THREE.Mesh(tl.guardar(juntarTonos([
    [[geoPoste(alto - suelo, { r: 0.1, pie: 0.95 }), [x, suelo, 0]], VIVO.acero],
    [[torno([[0.98, 0], [1.02, 0.04], [1.02, 0.1], [0.94, 0.15], [0.4, 0.2]], 30), [x, suelo, 0]], VIVO.soporte],
    [[geoAlambre(codos([[x, y, 0], [clavo.x, y, 0]]), 0.09, 12, 0.6)], VIVO.acero],
    [[cajita(0.42, 0.42, 0.42, 0.1), [x, y, 0]], VIVO.soporte],
    [[new THREE.SphereGeometry(0.15, 14, 10), [clavo.x, y, 0]], VIVO.soporte],
    [[new THREE.TorusGeometry(0.075, 0.024, 6, 16), [clavo.x, clavo.y, 0]], VIVO.acero],
  ])), matTonos(tl));
  padre.add(sinToque(m)); return m;
}
/** Barra de donde cuelgan los globos: de x0 a x1, con un gancho en cada lugar de `ganchos` */
export function barraColgar(tl, { x0, x1, y, ganchos }, padre = tl.raiz) {
  const m = new THREE.Mesh(tl.guardar(juntarTonos([
    [[geoAlambre(codos([[x0, y + 0.2, 0], [x1, y + 0.2, 0]]), 0.09, 12, 0.6)], VIVO.acero],
    ...[x0, x1].map((x) => [[new THREE.SphereGeometry(0.17, 14, 10), [x, y + 0.2, 0]], VIVO.soporte]),
    ...ganchos.map((x) => [[new THREE.TorusGeometry(0.075, 0.024, 6, 16), [x, y, 0]], VIVO.acero]),
  ])), matTonos(tl));
  padre.add(sinToque(m)); return m;
}

/** Papelitos de colores. Devuelve los objetos que se mueven (position, rotation, visible) y `pintar()`, que los pone en la malla */
export function papelitos(tl, n, padre = tl.raiz) {
  const objs = Array.from({ length: n }, () => new THREE.Object3D());
  const c = copias(tl.guardar, juntar([[new THREE.BoxGeometry(0.22, 0.03, 0.32), [-0.1, 0.012, 0], [0, 0, 0.16]], [new THREE.BoxGeometry(0.22, 0.03, 0.32), [0.1, 0.012, 0], [0, 0, -0.16]]]), tl.mat({ color: '#FFFFFF', roughness: 0.8 }), n, padre);
  const t = new THREE.Color(); for (let i = 0; i < n; i++) c.malla.setColorAt(i, t.set(PAPEL[i % PAPEL.length]));
  return { objs, pintar: () => c.seguir(objs) };
}

/** Pegar un papelito: el lugar de la goma más cercano a `desde` (en el mundo) y cómo queda acostado en ella, los dos en el sistema del globo */
export function pegarPapel(g, desde, giro = 0) {
  g.updateMatrixWorld(true); const p = g.worldToLocal(desde.clone()); let e = enGlobo(p.x, p.y, p.z);
  for (let i = 0; i < 4; i++) { p.addScaledVector(e.n, 0.025 - e.d); e = enGlobo(p.x, p.y, p.z); }
  return { p, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(e.n.x, e.n.y, e.n.z)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giro)) };
}

/* ---------- las cargas ----------
   Botones curvos con su signo, pegados a la superficie (la forma y las cuentas están en cargas_globo_calc.js). No giran hacia quien mira: siguen la
   curva y el movimiento de su cuerpo, como una pegatina con relieve. Solo el electrón que va de viaje se vuelve de frente mientras está en el aire. */
function geoBoton(n = LIVIANO ? 18 : 30) {
  const M = moldeBoton(), P = [0, 0, M[0][1]], U = [0.5, 0.5], I = [], v = (j, i) => 1 + (j - 1) * n + i % n;
  for (const [u, z] of M.slice(1)) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, x = Math.cos(a) * u, y = Math.sin(a) * u; P.push(x, y, z); U.push(0.5 + x / 2, 0.5 + y / 2); }
  for (let i = 0; i < n; i++) { I.push(0, v(1, i), v(1, i + 1)); for (let j = 1; j < M.length - 1; j++) I.push(v(j, i), v(j + 1, i), v(j + 1, i + 1), v(j, i), v(j + 1, i + 1), v(j, i + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** poner(f): f(i, q) deja en `q` el lugar (p), hacia dónde mira la superficie (n), hacia dónde va el palito del − (lado), la curva, el radio (r) y a qué
 *  distancia va de la superficie (d, 0 si está puesta), y devuelve si se ve */
export function cargas(tl, app, signo, n, { padre = tl.raiz } = {}) {
  const c = document.createElement('canvas'), T = 256; c.width = c.height = T;
  const x = c.getContext('2d');
  // el canto lleva el color del signo y el anillo blanco va un poco hacia adentro: de perfil no se ve una raya blanca en la orilla del globo
  x.fillStyle = signo === '+' ? '#C4002F' : '#0038B8'; x.fillRect(0, 0, T, T);
  x.strokeStyle = '#FFFFFF'; x.lineWidth = T * 0.05; x.beginPath(); x.arc(T / 2, T / 2, T * 0.425, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#FFFFFF'; x.fillRect(T * 0.24, T * 0.43, T * 0.52, T * 0.14); if (signo === '+') x.fillRect(T * 0.43, T * 0.24, T * 0.14, T * 0.52);
  const mapa = tl.guardar(new THREE.CanvasTexture(c)); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 8;
  // mitad luz propia y mitad luz de la escena: el signo se lee en las 6 paletas y el relieve se nota
  const m = tl.mat({ map: mapa, color: '#8C8C8C', emissive: new THREE.Color('#FFFFFF'), emissiveMap: mapa, emissiveIntensity: 0.62, roughness: 0.38, envMapIntensity: 0.5, toneMapped: false }); m.userData.orilla = 'no';
  const k = copias(tl.guardar, geoBoton(), m, n, padre), objs = Array.from({ length: n }, () => new THREE.Object3D());
  const q = { p: new THREE.Vector3(), n: new THREE.Vector3(), lado: new THREE.Vector3(), curva: 0.8, r: 0.17, d: 0 }, ver = new THREE.Vector3(), eje = new THREE.Vector3(), alto = new THREE.Vector3(), M = new THREE.Matrix4(), giro = new THREE.Quaternion();
  function ubicar(o) {
    if (q.d > 1e-3) {
      ver.copy(app.camera.position).sub(q.p).normalize(); eje.crossVectors(q.n, ver);
      if (eje.lengthSq() > 1e-8) { giro.setFromAxisAngle(eje.normalize(), Math.min(Math.acos(THREE.MathUtils.clamp(q.n.dot(ver), -1, 1)), giroLibre(q.d, q.r))); q.n.applyQuaternion(giro); q.lado.applyQuaternion(giro); }
    }
    q.lado.addScaledVector(q.n, -q.lado.dot(q.n)).normalize(); alto.crossVectors(q.n, q.lado);
    o.quaternion.setFromRotationMatrix(M.makeBasis(q.lado, alto, q.n)); o.position.copy(q.p); o.scale.set(q.r, q.r, altoBoton(q.r, q.curva));
  }
  return { malla: k.malla, poner(f) { objs.forEach((o, i) => { q.d = 0; o.visible = !!f(i, q) && q.r > 0.004; if (o.visible) ubicar(o); }); k.seguir(objs); } };
}

/** Pone en `q` el lugar de una carga, llevado al espacio con el objeto `g`. e: { off, r } si es un electrón, que puede venir de viaje.
 *  atras: mirando la lana por detrás, sus cargas se ven en esa cara */
export function enObjeto(q, g, lugar, e = null, atras = false) {
  q.curva = lugar.curva; q.r = e ? e.r : lugar.r; q.d = 0;
  if (e && e.off.distanceToSquared(lugar.p) > 1e-6) {
    q.p.copy(e.off);
    if (lugar.lana) { q.n.copy(lugar.n); q.d = Math.max(0, e.off.z - lugar.p.z); }
    else { const s = enGlobo(e.off.x, e.off.y, e.off.z), l = Math.hypot(e.off.x, e.off.z); q.n.copy(s.n); q.d = Math.max(0, s.d); q.curva = curvaEn(s.j); /* la del lugar por donde pasa */ if (l > 1e-4) q.lado.set(e.off.z / l, 0, -e.off.x / l); else q.lado.copy(lugar.lado); }
  } else { q.p.copy(lugar.p); q.n.copy(lugar.n); if (!lugar.lana) q.lado.copy(lugar.lado); }
  if (lugar.lana && atras) { q.p.z *= -1; q.n.z *= -1; }
  q.p.applyMatrix4(g.matrix); q.n.transformDirection(g.matrix);
  if (lugar.lana) q.lado.set(atras ? -1 : 1, 0, 0); else q.lado.transformDirection(g.matrix); // en la lana, el − siempre acostado, aunque cuelgue
  return true;
}
/** Un electrón que viaja hacia su lugar: rodea el globo por fuera, no lo atraviesa. Si su cuerpo no está a la vista, se va achicando */
export function acercarCarga(e, lugar, k, seVe = true) {
  e.off.lerp(lugar.p, k); e.r += ((seVe ? lugar.r : 0) - e.r) * Math.min(1, k * 1.5);
  if (lugar.lana) return;
  const s = enGlobo(e.off.x, e.off.y, e.off.z); if (s.d < -1e-4) e.off.addScaledVector(s.n, -s.d);
}
const V = (v) => new THREE.Vector3(v.x, v.y, v.z);
/** Los lugares de las cargas de un globo, { mas, menos }, por toda la goma. r: radio de cada botón */
export function lugaresCargas(nMas, nMenos, giro, r) {
  const { mas, menos } = repartir(lugaresGlobo(nMas + nMenos, giro), nMas), pasar = (L) => L.map((l) => ({ p: V(l.p), n: V(l.n), lado: V(l.lado), curva: l.curva, r }));
  return { mas: pasar(mas), menos: pasar(menos) };
}
/** Un lugar en el costado largo de la lana, pegado al tejido */
export const lugarLana = (x, y, { d }, r) => ({ p: new THREE.Vector3(x, y, d + 0.095), n: new THREE.Vector3(0, 0, 1), lado: new THREE.Vector3(1, 0, 0), curva: 0.8, r, lana: true });
/** Las cargas de la lana: n pares en dos filas, cada + junto a un − */
export function lugaresLana(n, medidas, r) {
  const L = Array.from({ length: 2 * n }, (_, i) => { const c = i % n, f = i < n ? 0 : 1; return { l: lugarLana((c + 0.5 - n / 2) * 2 * medidas.w / n, (f ? -1 : 1) * medidas.h * 0.42, medidas, r), mas: (c + f) % 2 === 0 }; });
  return { mas: L.filter((q) => q.mas).map((q) => q.l), menos: L.filter((q) => !q.mas).map((q) => q.l) };
}
