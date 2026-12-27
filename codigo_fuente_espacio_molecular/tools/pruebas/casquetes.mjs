// Presupuesto de caras de un conjunto de esferas (finas.js y lotes.js): con muchos átomos a la vista se dibuja solo la mitad que mira a
// la cámara. Comprueba que el cobre quepa en 60.000 triángulos, que el borde no se aparte de la curva más de medio píxel desde ningún
// lado, que con pocos átomos no cambie nada y que la sombra siga saliendo de esferas enteras.
//   node --no-warnings tools/pruebas/casquetes.mjs
import './sin-navegador.mjs';
import * as THREE from 'three';
import { casquetesPara, CARAS_CONJUNTO } from '../../src/finas.js';
import { crearLotes, molde } from '../../src/lotes.js';
import { GEO } from '../../src/graficos.js';

let n = 0, mal = 0;
const ok = (si, que) => { n++; if (!si) mal++; console.log(`${si ? 'bien' : 'MAL '} ${que}`); };
const caras = (g) => g.index.count / 3;

// el borde de un casquete visto desde una distancia, en 720 direcciones y en píxeles: [lo que se aparta de la esfera de verdad, cuánto
// sube y baja al dar la vuelta (eso es lo que se nota: un borde quebrado)]
function errorBorde(g, d, radioPx) {
  const P = g.attributes.position, I = g.index.array, foco = radioPx * d, real = foco / Math.sqrt(d * d - 1), px = [];
  for (let i = 0; i < P.count; i++) px.push([P.getX(i) * foco / (d - P.getZ(i)), P.getY(i) * foco / (d - P.getZ(i))]);
  let peor = 0, max = 0, min = Infinity;
  for (let k = 0; k < 720; k++) {
    const c = Math.cos(k * Math.PI / 360 + 0.001), s = Math.sin(k * Math.PI / 360 + 0.001); let lejos = 0;
    for (let i = 0; i < I.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { // hasta dónde llega el dibujo en esa dirección
      const p = px[I[i + a]], q = px[I[i + b]], ca = p[0] * s - p[1] * c, cb = q[0] * s - q[1] * c;
      if ((ca > 0) === (cb > 0)) continue;
      const t = ca / (ca - cb); lejos = Math.max(lejos, (p[0] + (q[0] - p[0]) * t) * c + (p[1] + (q[1] - p[1]) * t) * s);
    }
    peor = Math.max(peor, Math.abs(real - lejos)); max = Math.max(max, lejos); min = Math.min(min, lejos);
  }
  return [peor, max - min];
}

/* ---------- la forma ---------- */
const muchos = (r, k = 108) => casquetesPara(new Array(k).fill(r))(r);
ok(caras(muchos(120)) === 486 && muchos(120).userData.casquete === 54, `átomo de 120 px entre 108: ${muchos(120).userData.casquete} lados, ${caras(muchos(120))} caras`);
// lo que se hunde cada cara por dentro: si es mucho, la línea donde se cruzan dos átomos sale ondulada
function hundido(g) { const P = g.attributes.position, m = new THREE.Vector3(), q = new THREE.Vector3(); let peor = 0; for (let i = 0; i < g.index.count; i += 3) { m.set(0, 0, 0); for (let j = 0; j < 3; j++) m.add(q.fromBufferAttribute(P, g.index.getX(i + j))); peor = Math.max(peor, 1 - m.length() / 3); } return peor; }
for (const r of [60, 120]) { const h = r * hundido(muchos(r)); ok(h < 0.85, `por dentro, las caras de un átomo de ${r} px se hunden ${h.toFixed(2)} px como mucho`); }
{ const R = Array.from({ length: 108 }, (_, i) => 90 + i / 2), f = casquetesPara(R), t = R.reduce((a, r) => a + caras(f(r)), 0); ok(t <= CARAS_CONJUNTO && caras(f(143)) > caras(f(91)), `lo que sobra del presupuesto es para los más cercanos (${caras(f(143))} caras; los de atrás ${caras(f(91))}; en total ${t})`); }
{ const R = Array.from({ length: 340 }, (_, i) => 40 + 260 * (i / 340) ** 6), f = casquetesPara([...R]); ok(R.every((r) => errorBorde(f(r), 14, r)[1] < 0.55), 'una red de 340 átomos vista de cerca: ni el más grande (300 px) se ve con esquinas'); }
ok(muchos(120) === muchos(120), 'el mismo pedido da la misma forma (no se crea otra en cada cuadro)');
for (const [r, d] of [[60, 30], [90, 14], [120, 14], [120, 8], [120, 5], [170, 12], [230, 9]]) { const [e, ola] = errorBorde(muchos(r), d, r); ok(e < 1 && ola < 0.5, `borde de un átomo de ${r} px a ${d} radios de la cámara: se aparta ${e.toFixed(2)} px y ondula ${ola.toFixed(2)} px`); }
for (const [r, k] of [[1000, 5], [600, 9], [300, 40]]) { const g = casquetesPara(new Array(k).fill(r))(r); ok(k * caras(g) <= CARAS_CONJUNTO && g.userData.casquete >= 64, `de cerca, ${k} átomos de ${r} px: ${g.userData.casquete} lados y ${k * caras(g)} caras`); }
for (const g of [24, 48, 120, 2000].map((r) => casquetesPara([r])(r))) {
  const P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let rotas = 0, alReves = 0;
  for (let i = 0; i < P.count; i++) if (Math.abs(v.fromBufferAttribute(P, i).length() - 1) > 1e-6 || v.z < 0 || v.distanceTo(a.fromBufferAttribute(N, i)) > 1e-6) rotas++;
  for (let i = 0; i < g.index.count; i += 3) { [a, b, c].forEach((q, j) => q.fromBufferAttribute(P, g.index.getX(i + j))); v.copy(a); if (b.sub(a).cross(c.sub(a)).dot(v) <= 0) alReves++; }
  ok(!rotas && !alReves, `casquete de ${g.userData.casquete} lados: puntos sobre la esfera y caras hacia afuera`);
}

/* ---------- en los lotes: el cobre ---------- */
const red = (k) => { const P = []; for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) for (const [a, b, c] of [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]) P.push([(x + a - 1.25) * k, (y + b - 1.25) * k, (z + c - 1.25) * k]); return P; };
const scene = new THREE.Scene(), g = new THREE.Group(), camera = new THREE.PerspectiveCamera(42, 1366 / 768, 0.1, 200), sol = { castShadow: false }, mat = new THREE.MeshStandardMaterial();
scene.add(g); const L = crearLotes({ scene, sol }, g);
const atomos = red(3.6).map((p) => { const o = molde(new THREE.Mesh(GEO.esfera, mat)); o.position.set(...p); o.scale.setScalar(1.27); o.castShadow = true; g.add(o); return o; });
const mirar = (alto = 768) => { scene.updateMatrixWorld(true); camera.updateMatrixWorld(true); L.sincronizar({ domElement: { height: alto } }, camera); const r = []; scene.traverse((o) => { if (o.isInstancedMesh && o.count) r.push(o); }); return r; };
const total = (r) => r.reduce((a, o) => a + o.count * caras(o.geometry), 0), M = new THREE.Matrix4(), C = new THREE.Vector3(), Z = new THREE.Vector3();
let peorTotal = 0, torcidos = 0, faltan = 0;
for (let a = 0; a < 360; a += 5) for (const alza of [-1.2, 0, 0.6, 1.5]) {
  const q = a * Math.PI / 180; camera.position.set(24 * Math.cos(alza) * Math.sin(q), 24 * Math.sin(alza), 24 * Math.cos(alza) * Math.cos(q)); camera.lookAt(0, 0, 0);
  const r = mirar(); peorTotal = Math.max(peorTotal, total(r)); if (r.reduce((s, o) => s + o.count, 0) !== atomos.length) faltan++;
  for (const o of r) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); C.setFromMatrixPosition(M); Z.setFromMatrixColumn(M, 2); if (Math.abs(M.determinant() - 1.27 ** 3) > 1e-3 || Z.normalize().dot(C.negate().add(camera.position).normalize()) < 0.99999) torcidos++; }
}
ok(peorTotal <= 60000 && !faltan, `cobre, 108 átomos: ${peorTotal} caras como mucho en 288 ángulos (tope 60.000)`);
ok(!torcidos, 'desde cualquier lado, cada casquete mira de frente a la cámara y conserva su tamaño');
camera.position.set(0, 0, 24); camera.lookAt(0, 0, 0);
ok(total(mirar(1080)) <= 60000, `en 1080p también: ${total(mirar(1080))}`);
sol.castShadow = true;
{ const r = mirar(), s = r.filter((o) => o.castShadow), luces = r.filter((o) => !o.castShadow);
  ok(s.length === 1 && s[0].count === 108 && !s[0].geometry.userData.casquete && s[0].geometry.parameters.widthSegments === 14, 'con sombras en el piso, la sombra sale de 108 esferas enteras');
  ok(luces.every((o) => o.geometry.userData.casquete), 'y lo que se ve sigue siendo el casquete, que no da sombra');
  s[0].onBeforeRender(); const enCamara = s[0].count; s[0].onAfterRender(); ok(enCamara === 0 && s[0].count === 108, 'la esfera de la sombra no se dibuja en la pantalla'); }
sol.castShadow = false;
atomos.forEach((o, i) => { o.visible = i < 5; });
ok(mirar().every((o) => !o.geometry.userData.casquete), 'con pocos átomos (caben en el presupuesto) se dibujan enteros, como siempre');
atomos.forEach((o) => { o.visible = true; o.scale.set(1.27, 1.6, 1.27); });
ok(mirar().every((o) => !o.geometry.userData.casquete), 'una esfera estirada nunca va de a medias');
L.quitar();

console.log(mal ? `\n${mal} fallas de ${n}` : `\nTodo bien: ${n} comprobaciones de casquetes`);
process.exit(mal ? 1 : 0);
