// Piezas de los experimentos con globos (Electricidad estática y Fuerzas eléctricas): globos con su nudo, hilo que se afloja, lana
// tejida, soporte, papelitos de colores y las cargas + y −. Todo lo que se repite va en una sola malla por tipo.
import * as THREE from 'three';
import { tema3D } from '../../graficos.js';
import { SOBRE, perfilGlobo, enGlobo, lugaresGlobo, lugaresFrente, repartir, giroLibre } from '../../cargas_globo_calc.js';
import { juntar, juntarTonos, cajita, torno, copias, geoPoste, geoAlambre, codos, sinToque } from '../../piezas.js';

export const VIVO = { rojo: '#F5193F', azul: '#0A66FF', lana: '#FFA21A', lana2: '#F2502B', soporte: '#6A45F2', acero: '#B4C2D8', madera: '#E79A4B' };
const PAPEL = ['#FF2E63', '#FFC400', '#12B886', '#1C8DFF', '#A63DFF', '#FF7A00'];
export const NUDO = 1.44; // del centro del globo a su nudo, donde se amarra el hilo

let formas = null; // la forma del globo es la misma para todos los de la escena
export function globo(tl, color, padre = tl.raiz) {
  if (!formas || formas.tl !== tl) formas = { tl, geo: tl.guardar(torno(perfilGlobo(), 36)) };
  const g = new THREE.Group(); padre.add(g);
  const m = tl.mat({ color, roughness: 0.2, emissive: new THREE.Color(color), emissiveIntensity: 0.16 });
  g.add(new THREE.Mesh(formas.geo, m));
  return g;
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

/** Cargas: fichas redondas con su signo. poner(f): f(i, q) pone en `q` el lugar (p), hacia dónde mira la superficie (n) y a qué distancia está
 *  de ella (d), y devuelve si se ve. Sobre la goma, la ficha va acostada; mientras más lejos de la superficie, más se vuelve hacia quien mira:
 *  así nunca se mete en ella. El signo queda siempre derecho en la pantalla. */
export function cargas(tl, app, signo, n, { r = 0.19, padre = tl.raiz } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = signo === '+' ? '#C4002F' : '#0038B8'; x.beginPath(); x.arc(64, 64, 53, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#FFFFFF'; x.fillRect(32, 55, 64, 18); if (signo === '+') x.fillRect(55, 32, 18, 64);
  const mapa = tl.guardar(new THREE.CanvasTexture(c)); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = 8;
  const k = copias(tl.guardar, new THREE.CircleGeometry(1, 28), tl.basico({ map: mapa, toneMapped: false }), n, padre);
  const q = { p: new THREE.Vector3(), n: new THREE.Vector3(), d: Infinity }, ver = new THREE.Vector3(), eje = new THREE.Vector3(), lado = new THREE.Vector3(), alto = new THREE.Vector3(), M = new THREE.Matrix4(), giro = new THREE.Quaternion();
  const gira = () => {
    ver.copy(app.camera.position).sub(q.p).normalize();
    const falta = q.d >= r ? 0 : Math.acos(THREE.MathUtils.clamp(q.n.dot(ver), -1, 1)), puede = giroLibre(q.d, r);
    if (falta > puede) { eje.crossVectors(q.n, ver).normalize(); ver.copy(q.n).applyAxisAngle(eje, puede); }
    alto.set(0, 1, 0).applyQuaternion(app.camera.quaternion).addScaledVector(ver, -alto.dot(ver));
    if (alto.lengthSq() < 1e-6) alto.set(1, 0, 0).applyQuaternion(app.camera.quaternion).addScaledVector(ver, -alto.dot(ver));
    lado.crossVectors(alto.normalize(), ver); return giro.setFromRotationMatrix(M.makeBasis(lado, alto, ver));
  };
  return { malla: k.malla, poner(f) { k.poner((i) => { q.d = Infinity; return f(i, q) ? [q.p.x, q.p.y, q.p.z, r] : null; }, 1, gira); } };
}

/** El lugar i de una lista de lugares sobre el globo, llevado al espacio con el objeto `g`. off: dónde va ahora esa carga, si viene de viaje */
export function enObjeto(q, g, lugar, off = null) {
  if (off && off.distanceToSquared(lugar.p) > 1e-6) { const e = lugar.piso === undefined ? enGlobo(off.x, off.y, off.z) : { d: off.y - lugar.piso, n: lugar.n }; q.p.copy(off); q.n.copy(e.n); q.d = Math.max(0, e.d); }
  else { q.p.copy(lugar.p); q.n.copy(lugar.n); q.d = lugar.piso === undefined ? SOBRE : lugar.p.y - lugar.piso; }
  q.p.applyMatrix4(g.matrix); q.n.transformDirection(g.matrix); return true;
}
/** Una carga que viaja hacia su lugar: rodea el globo por fuera, no lo atraviesa */
export function acercarCarga(off, lugar, k) {
  off.lerp(lugar.p, k);
  if (lugar.piso !== undefined) return;
  const e = enGlobo(off.x, off.y, off.z); if (e.d < SOBRE - 1e-4) off.addScaledVector(e.n, SOBRE - e.d);
}
const vectores = (L) => L.map(({ p, n }) => ({ p: new THREE.Vector3(p.x, p.y, p.z), n: new THREE.Vector3(n.x, n.y, n.z) }));
const mezclar = (L, nMas) => { const { mas, menos } = repartir(L, nMas); return { mas: vectores(mas), menos: vectores(menos) }; };
/** Los lugares de las cargas de un globo, { mas, menos }: por toda la goma, o solo por el frente (para contarlas) */
export const lugaresCargas = (nMas, nMenos, giro) => mezclar(lugaresGlobo(nMas + nMenos, giro), nMas);
export const lugaresDelFrente = (nMas, nMenos) => mezclar(lugaresFrente(nMas + nMenos), nMas);
/** Un lugar sobre la lana: la ficha va de pie, entera por encima de los puntos */
export const lugarLana = (x, z, { h }, r) => ({ p: new THREE.Vector3(x, h * 1.08 + r + 0.02, z), n: new THREE.Vector3(0, 1, 0), piso: h * 1.08 });
