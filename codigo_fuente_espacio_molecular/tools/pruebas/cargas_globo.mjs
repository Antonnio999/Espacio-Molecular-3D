// Las cargas + y − van por fuera del globo (1.6.0): ninguna ficha se mete en la goma, no cambian la silueta desde ningún ángulo, no se
// enciman y las de camino rodean el globo. También: el borde del globo es el mismo de siempre.
import * as THREE from 'three';
import { SOBRE, perfilGlobo, enGlobo, lugaresGlobo, lugaresFrente, repartir, giroLibre } from '../../src/cargas_globo_calc.js';
import { RB } from '../../src/globos_datos.js';
let ok = 0, mal = 0;
const comprobar = (v, t) => { if (v) ok++; else { mal++; console.log('MAL ' + t); } };
const V = (p) => new THREE.Vector3(p.x, p.y, p.z), VER = [[0, 0, 1], [1, 0, 0], [0.7, 0.2, 0.7], [0, 0.1, -1], [0.2, 0.95, 0.2], [-0.5, -0.5, 0.7], [-1, 0.3, 0]].map((v) => new THREE.Vector3(...v).normalize());

/* 1. la misma forma que dibujaba SplineCurve */
const CUERPO = [[0.1, -1.34], [0.3, -1.14], [0.62, -0.93], [0.93, -0.6], [1.1, -0.2], [1.15, 0.15], [1.05, 0.55], [0.8, 0.88], [0.46, 1.1], [0, 1.19]];
const antes = new THREE.SplineCurve(CUERPO.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(26), ahora = perfilGlobo().slice(6);
comprobar(ahora.length === antes.length && antes.every((p, i) => Math.hypot(Math.max(0, p.x) - ahora[i][0], p.y - ahora[i][1]) < 1e-9), 'el globo conserva su forma');
comprobar(Math.max(...ahora.map(([r, y]) => Math.hypot(r, y))) <= RB + 0.15, 'el globo cabe en su esfera de choque');

/* 2. dentro y fuera */
comprobar(enGlobo(0, 0, 0).d < -0.9, 'el centro está adentro');
comprobar(Math.abs(enGlobo(2, 0.15, 0).d - 0.85) < 0.01 && enGlobo(2, 0.15, 0).n.x > 0.99, 'un punto de afuera, con su distancia y su dirección');
comprobar(enGlobo(0, 1.5, 0).n.y > 0.99, 'arriba, la goma mira hacia arriba');

/* 3. la ficha entera por fuera, tal como la gira el dibujo para cada punto de vista */
function orilla(l, r, d, ver) {
  const n = V(l.n), falta = Math.acos(Math.max(-1, Math.min(1, n.dot(ver)))), puede = giroLibre(d, r), z = ver.clone();
  if (falta > puede) z.copy(n).applyAxisAngle(new THREE.Vector3().crossVectors(n, ver).normalize(), puede);
  const giro = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), z); let peor = Infinity;
  for (let k = 0; k < 24; k++) { const q = new THREE.Vector3(Math.cos(k / 24 * 6.2832) * r, Math.sin(k / 24 * 6.2832) * r, 0).applyQuaternion(giro).add(V(l.p)); peor = Math.min(peor, enGlobo(q.x, q.y, q.z).d); }
  return peor;
}
for (const [nombre, L, r] of [['globo de Electricidad estática', lugaresGlobo(23), 0.19], ['segundo globo', lugaresGlobo(23, 2.1), 0.19], ['globo de Fuerzas eléctricas', lugaresFrente(26), 0.165]]) {
  let peor = Infinity, sale = 0, cerca = Infinity;
  for (const l of L) for (const v of VER) { peor = Math.min(peor, orilla(l, r, SOBRE, v)); }
  for (const l of L) { const n = V(l.n), a = new THREE.Vector3(0, 1, 0).cross(n).normalize(), b = new THREE.Vector3().crossVectors(n, a); for (let k = 0; k < 24; k++) { const q = V(l.p).addScaledVector(a, Math.cos(k / 24 * 6.2832) * r).addScaledVector(b, Math.sin(k / 24 * 6.2832) * r); sale = Math.max(sale, enGlobo(q.x, q.y, q.z).d); } }
  L.forEach((a, i) => L.slice(0, i).forEach((b) => { cerca = Math.min(cerca, V(a.p).distanceTo(V(b.p))); }));
  comprobar(peor > 0.004, `${nombre}: ninguna ficha se mete en la goma (la más justa, a ${peor.toFixed(4)})`);
  comprobar(sale < 0.055, `${nombre}: la silueta no cambia (lo que más se separa una orilla es ${sale.toFixed(3)})`);
  comprobar(cerca > 2 * r, `${nombre}: ninguna ficha encima de otra (${cerca.toFixed(3)} > ${2 * r})`);
  comprobar(L.every((l) => Math.abs(enGlobo(l.p.x, l.p.y, l.p.z).d - SOBRE) < 0.004), `${nombre}: todas a la misma distancia de la goma`);
}
comprobar(lugaresFrente(26).every((l) => l.n.z > 0.45), 'las del frente se pueden leer de frente: ninguna de canto');
comprobar(new Set(lugaresGlobo(23).map((l) => `${Math.sign(l.n.x)}${Math.sign(l.n.y)}${Math.sign(l.n.z)}`)).size === 8, 'las del globo se reparten por todos los lados');
comprobar(JSON.stringify(lugaresFrente(26)) === JSON.stringify(lugaresFrente(26)), 'siempre quedan en el mismo lugar');

/* 4. mezclados: en un globo neutro ningún lado se ve con más + que − */
for (const [nombre, L, m] of [['por todo el globo', lugaresGlobo(23), 8], ['de frente', lugaresFrente(26), 10]]) {
  const { mas, menos } = repartir(L, m), neutro = menos.slice(0, m), centro = (Q, e) => Q.reduce((s, l) => s + l.p[e], 0) / Q.length;
  comprobar(mas.length === m && menos.length === L.length - m && new Set([...mas, ...menos]).size === L.length, `${nombre}: cada lugar se usa una vez`);
  comprobar(['x', 'y'].every((e) => Math.abs(centro(mas, e) - centro(neutro, e)) < 0.35), `${nombre}: + y − mezclados (${['x', 'y'].map((e) => (centro(mas, e) - centro(neutro, e)).toFixed(2))})`);
}

/* 5. lejos de la superficie, la ficha mira de frente a la persona; cerca, gira solo lo que cabe */
comprobar(giroLibre(0.19, 0.19) === Math.PI && giroLibre(1, 0.19) === Math.PI, 'libre en el aire');
comprobar(giroLibre(SOBRE, 0.19) < 0.08 && giroLibre(0.1, 0.19) > 0.4 && giroLibre(0, 0.19) === 0, 'acostada sobre la goma');

/* 6. un electrón que cruza de un lado al otro va por fuera (la misma cuenta que acercarCarga) */
for (const [a, b] of [[[-1.5, -1.3, 0.4], 0], [[1.4, -1.2, -0.6], 5], [[0, -1.7, 0.2], 11], [[-0.2, 1.6, 0], 21]]) {
  const m = lugaresGlobo(23)[b], o = new THREE.Vector3(...a); let hondo = Infinity, cuadros = 0;
  while (o.distanceTo(V(m.p)) > 0.01 && cuadros < 600) { o.lerp(V(m.p), 0.08); const e = enGlobo(o.x, o.y, o.z); if (e.d < SOBRE - 1e-4) o.add(V(e.n).multiplyScalar(SOBRE - e.d)); hondo = Math.min(hondo, enGlobo(o.x, o.y, o.z).d); cuadros++; }
  comprobar(cuadros < 600 && hondo > 0, `el electrón llega a su lugar sin atravesar el globo (${cuadros} cuadros, ${hondo.toFixed(3)})`);
}
console.log(`cargas_globo: ${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
