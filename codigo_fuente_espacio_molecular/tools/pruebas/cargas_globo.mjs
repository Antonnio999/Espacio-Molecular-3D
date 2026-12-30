// Las cargas + y − pegadas al globo (1.6.0): cada una es un botón curvo. Su orilla queda dentro de la goma y su cara, apenas por fuera; no se enciman, se ven
// desde todos los lados y las que van de viaje rodean el globo. También la silueta: lisa, sin quiebres, y del tamaño que usan los choques.
import * as THREE from 'three';
import { perfilGlobo, gruesa, enGlobo, lugaresGlobo, repartir, giroLibre, moldeBoton, altoBoton, curvaEn, RELIEVE } from '../../src/cargas_globo_calc.js';
import { RB } from '../../src/globos_datos.js';
let ok = 0, mal = 0;
const comprobar = (v, t) => { if (v) ok++; else { mal++; console.log('MAL ' + t); } };
const V = (p) => new THREE.Vector3(p.x, p.y, p.z), VER = [[0, 0, 1], [1, 0, 0], [0.7, 0.2, 0.7], [0, 0.1, -1], [0.2, 0.95, 0.2], [-0.5, -0.5, 0.7], [-1, 0.3, 0]].map((v) => new THREE.Vector3(...v).normalize());

/* 1. la silueta */
const P = perfilGlobo(), cuerpo = P.filter(([, y]) => y > -1.2);
comprobar(Math.max(...cuerpo.map(([r, y]) => Math.hypot(r, y))) <= RB + 0.03, 'el globo cabe en su esfera de choque (sin contar el cuello)');
comprobar(Math.abs(Math.min(...P.map((p) => p[1])) + 1.62) < 1e-9 && P.at(-1)[0] === 0, 'el nudo termina donde siempre y arriba se cierra');
{
  // entre un tramo y el siguiente la dirección cambia poco: no hay esquinas. Y la mitad de arriba nunca se hunde
  const giros = []; for (let i = 1; i < cuerpo.length - 1; i++) { const a = Math.atan2(cuerpo[i][1] - cuerpo[i - 1][1], cuerpo[i][0] - cuerpo[i - 1][0]), b = Math.atan2(cuerpo[i + 1][1] - cuerpo[i][1], cuerpo[i + 1][0] - cuerpo[i][0]); giros.push((b - a) * 180 / Math.PI); }
  comprobar(Math.max(...giros.map(Math.abs)) < 6, `0 quiebres: lo que más dobla son ${Math.max(...giros.map(Math.abs)).toFixed(1)}°`);
  comprobar(giros.slice(8).every((g) => g > 0), 'de la cintura hacia arriba, siempre redondo');
  const cambio = giros.slice(9).map((g, i) => Math.abs(g - giros[8 + i])); comprobar(Math.max(...cambio) < 1.6, `la curva cambia de a poco (${Math.max(...cambio).toFixed(2)}° de un tramo a otro)`);
}
comprobar(gruesa(-1.5) < 0.65 && gruesa(0) === 1 && gruesa(-1.05) > gruesa(-1.3), 'la goma es más oscura en el cuello');

/* 2. dentro y fuera */
comprobar(enGlobo(0, 0, 0).d < -0.9, 'el centro está adentro');
comprobar(Math.abs(enGlobo(2, 0.13, 0).d - 0.87) < 0.01 && enGlobo(2, 0.13, 0).n.x > 0.99, 'un punto de afuera, con su distancia y su dirección');
comprobar(enGlobo(0, 1.5, 0).n.y > 0.99, 'arriba, la goma mira hacia arriba');

/* 3. cada botón, pegado: se mide el mismo molde que se dibuja, puesto en cada lugar */
for (const [nombre, L, r] of [['globo de Electricidad estática', lugaresGlobo(23), 0.195], ['segundo globo', lugaresGlobo(23, 2.1), 0.195], ['globos de Fuerzas eléctricas', lugaresGlobo(26), 0.185]]) {
  let separa = -9, hunde = 9, sale = 0, cerca = 9;
  for (const l of L) {
    const n = V(l.n), x = V(l.lado), y = n.clone().cross(x), alto = altoBoton(r, l.curva);
    comprobar(Math.abs(n.dot(x)) < 1e-6 && Math.abs(x.y) < 1e-9, `${nombre}: el palito del − va acostado`);
    for (const [u, z] of moldeBoton()) for (let k = 0; k < 24; k++) {
      const a = k / 24 * 2 * Math.PI, q = V(l.p).addScaledVector(x, Math.cos(a) * u * r).addScaledVector(y, Math.sin(a) * u * r).addScaledVector(n, z * alto), { d } = enGlobo(q.x, q.y, q.z);
      if (u === 1) separa = Math.max(separa, d); else { if (u < 0.9) hunde = Math.min(hunde, d); sale = Math.max(sale, d); }
    }
  }
  L.forEach((a, i) => L.slice(0, i).forEach((b) => { cerca = Math.min(cerca, V(a.p).distanceTo(V(b.p))); }));
  comprobar(separa < -0.002, `${nombre}: 0 separación; la orilla de todas queda dentro de la goma (${separa.toFixed(4)})`);
  comprobar(hunde > 0.006, `${nombre}: la cara entera queda a la vista (${hunde.toFixed(4)})`);
  comprobar(sale < 0.03, `${nombre}: el relieve es fino: la silueta casi no cambia (${sale.toFixed(4)})`);
  comprobar(cerca > 2.4 * r, `${nombre}: ninguna encima de otra (${cerca.toFixed(3)} > ${(2 * r).toFixed(2)})`);
  comprobar(VER.every((v) => L.filter((l) => V(l.n).dot(v) > 0.35).length >= 5), `${nombre}: desde cualquier lado se ven varias`);
}
comprobar(RELIEVE.at(-1)[1] < 0 && RELIEVE.slice(0, -1).every(([, h]) => h > 0), 'solo la orilla se hunde');
comprobar(new Set(lugaresGlobo(23).map((l) => `${Math.sign(l.n.x)}${Math.sign(l.n.y)}${Math.sign(l.n.z)}`)).size === 8, 'se reparten por todos los lados');
comprobar(JSON.stringify(lugaresGlobo(26)) === JSON.stringify(lugaresGlobo(26)), 'siempre quedan en el mismo lugar');

/* 4. mezclados: en un globo neutro ningún lado se ve con más + que − */
for (const [nombre, L, m] of [['Electricidad estática', lugaresGlobo(23), 8], ['Fuerzas eléctricas', lugaresGlobo(26), 10]]) {
  const { mas, menos } = repartir(L, m), neutro = menos.slice(0, m), centro = (Q, e) => Q.reduce((s, l) => s + l.p[e], 0) / Q.length;
  comprobar(mas.length === m && menos.length === L.length - m && new Set([...mas, ...menos]).size === L.length, `${nombre}: cada lugar se usa una vez`);
  comprobar(['x', 'y', 'z'].every((e) => Math.abs(centro(mas, e) - centro(neutro, e)) < 0.35), `${nombre}: + y − mezclados (${['x', 'y', 'z'].map((e) => (centro(mas, e) - centro(neutro, e)).toFixed(2))})`);
}

/* 5. el que va por el aire mira a la persona; al llegar se acuesta de a poco, sin que su orilla se meta */
comprobar(giroLibre(0.19, 0.19) === Math.PI && giroLibre(1, 0.19) === Math.PI, 'libre en el aire');
comprobar(giroLibre(0, 0.19) === 0 && giroLibre(0.02, 0.19) < 0.12 && giroLibre(0.1, 0.19) > 0.4, 'acostado sobre la goma');

/* 6. un electrón que cruza de un lado al otro va por fuera (la misma cuenta que acercarCarga) */
for (const [a, b] of [[[-1.5, -1.3, 0.4], 0], [[1.4, -1.2, -0.6], 5], [[0, -1.7, 0.2], 11], [[-0.2, 1.6, 0], 21]]) {
  const m = lugaresGlobo(23)[b], o = new THREE.Vector3(...a); let hondo = Infinity, cuadros = 0;
  while (o.distanceTo(V(m.p)) > 0.01 && cuadros < 600) { o.lerp(V(m.p), 0.08); const e = enGlobo(o.x, o.y, o.z); if (e.d < -1e-4) o.addScaledVector(V(e.n), -e.d); hondo = Math.min(hondo, enGlobo(o.x, o.y, o.z).d); cuadros++; }
  comprobar(cuadros < 600 && hondo > -0.01, `el electrón llega a su lugar sin atravesar el globo (${cuadros} cuadros, ${hondo.toFixed(3)})`);
}
/* 7. y si se desliza por la goma camino a su lugar, toma la curva de cada parte por donde pasa: tampoco ahí se despega */
{
  let separa = -9; const o = new THREE.Vector3(), r = 0.195;
  for (let k = 0; k <= 60; k++) for (const giro of [0.3, 2.2]) {
    const v = -0.95 + k / 60 * 1.9, h = Math.sqrt(1 - v * v); let e = enGlobo(1.3 * h * Math.cos(giro), 1.3 * v, 1.3 * h * Math.sin(giro)); o.set(1.3 * h * Math.cos(giro), 1.3 * v, 1.3 * h * Math.sin(giro)).addScaledVector(V(e.n), -e.d); e = enGlobo(o.x, o.y, o.z); if (o.y < -0.95) continue;
    const n = V(e.n), x = new THREE.Vector3(-Math.sin(giro), 0, Math.cos(giro)), y = n.clone().cross(x), z = moldeBoton().at(-1)[1] * altoBoton(r, curvaEn(e.j));
    for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI, q = o.clone().addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r).addScaledVector(n, z); separa = Math.max(separa, enGlobo(q.x, q.y, q.z).d); }
  }
  comprobar(separa < 0, `en cualquier parte del globo la orilla queda dentro (${separa.toFixed(4)})`);
}
console.log(`cargas_globo: ${ok} bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
