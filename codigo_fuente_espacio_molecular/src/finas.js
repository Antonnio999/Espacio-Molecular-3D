// Formas con más caras para lo que se ve grande de cerca (1.4.1). Las esferas, cilindros y conos compartidos (GEO) traen sus escalones en
// graficos.js; aquí se hacen, solas y la primera vez que hacen falta, las de las esferas propias de cada escena y las de los modelos
// «en una sola forma» (enUna). Se liberan junto con la forma de la que salieron.
import * as THREE from 'three';
import { formaPara, familiaDe } from './graficos.js';
import { nivelLados, ladosDe } from './acercar_calc.js';
import { LIVIANO } from './dispositivo.js';

const TOPE = LIVIANO ? 48 : 112, CARAS = LIVIANO ? 80000 : 300000; // lados de la más fina; caras de todas las copias juntas
export const CARAS_CERCA = LIVIANO ? 12000 : 24000; // y de las pocas copias que se afinan aparte porque están cerca
const recetas = new WeakMap(); // forma normal → { lados, radio, esferas, hacer(n), hechas } (null: no se puede afinar)
const origen = new WeakMap();  // forma fina → la normal de la que salió
const altoDe = (n) => Math.round(n * 0.7);

/* ---------- casquetes ----------
   De una esfera opaca nunca se ve la mitad de atrás. En un conjunto grande (los 108 átomos del cobre) dibujarla costaba la mitad de las
   caras. Un casquete es solo la mitad que mira a la cámara: lotes.js lo gira en cada cuadro, así que se ve igual que la esfera entera.
   Va tejido como un panal: del polo hacia afuera cada anillo tiene seis puntos más que el anterior. Así todos los triángulos miden casi
   lo mismo: con anillos de igual número de puntos sobran junto al polo y faltan entre un anillo y otro, y donde dos átomos se cruzan la
   línea se veía ondulada. */
export const CARAS_CONJUNTO = 57600; // todas las esferas de un conjunto juntas (presupuesto de la escena: 60.000)
const CASQUETES = [6, 9, 10, 12, 14, 16, 18, 20, 22, 25, 28].map((anillos) => ({ anillos, caras: 6 * anillos ** 2, geo: null })); // en el borde, 6 lados por anillo
function casquete(anillos) {
  const P = [0, 0, 1], I = []; // el polo mira hacia +Z
  for (let j = 1; j <= anillos; j++) {
    const a = Math.PI / 2 * j / anillos, s = Math.sin(a), z = j === anillos ? 0 : Math.cos(a);
    for (let i = 0; i < 6 * j; i++) { const b = i / (6 * j) * 2 * Math.PI; P.push(s * Math.cos(b), s * Math.sin(b), z); }
  }
  const v = (j, i) => (j ? 1 + 3 * j * (j - 1) + i % (6 * j) : 0); // punto i del anillo j
  for (let j = 0; j < anillos; j++) for (let g = 0; g < 6; g++) for (let k = 0; k <= j; k++) {
    I.push(v(j, g * j + k), v(j + 1, g * (j + 1) + k), v(j + 1, g * (j + 1) + k + 1));
    if (k < j) I.push(v(j, g * j + k), v(j + 1, g * (j + 1) + k + 1), v(j, g * j + k + 1));
  }
  const g = new THREE.BufferGeometry(), p = new THREE.Float32BufferAttribute(P, 3);
  g.setAttribute('position', p); g.setAttribute('normal', p.clone()); g.setIndex(I); // en una esfera de radio 1 la normal es el punto mismo
  g.userData.casquete = 6 * anillos;
  return g;
}
const deCasquete = (n) => { const c = CASQUETES[n]; return (c.geo ||= casquete(c.anillos)); }; // compartidos, como los de GEO: no se sueltan
const nivel = (cumple) => { const n = CASQUETES.findIndex(cumple); return n < 0 ? CASQUETES.length - 1 : n; };
const nivelDe = (r, error) => nivel((c) => r * (Math.PI / 4 / c.anillos) ** 2 / 2 <= error); // cuánto se hunde una cara bajo la esfera, en píxeles
const minimoDe = (r) => nivel((c) => 6 * c.anillos >= ladosDe(r));                        // el borde no se ve quebrado (lo mismo que se le pide a todo)
/** Los casquetes para un conjunto de esferas, según el radio de cada una en la pantalla. Todas llevan al menos el mínimo, aunque se pase
    del presupuesto. Lo que queda se reparte con la misma vara para todas: el hundimiento de sus caras empieza en 0,35 px y crece de a
    poco hasta que el conjunto cabe. Así las más cercanas, donde más se nota, llevan más caras. Devuelve radio → forma */
export function casquetesPara(radios, caras = CARAS_CONJUNTO) {
  const pisos = radios.map(minimoDe); let error = 0.35;
  const suma = () => { let s = 0; for (let i = 0; i < radios.length; i++) s += CASQUETES[Math.max(pisos[i], nivelDe(radios[i], error))].caras; return s; };
  while (error < 8 && suma() > caras) error *= 1.04;
  return (r) => deCasquete(Math.max(minimoDe(r), nivelDe(r, error)));
}

/** Cómo rehacer una forma con más lados. radio: el de su esfera más grande · esferas: cuántas trae */
export function conReceta(geo, r) { recetas.set(geo, { esferas: 1, hechas: new Map(), ...r }); return geo; }

const _v = new THREE.Vector3();
// ¿Es una esfera tal como la hace three.js? Las que una escena deformó, movió o pintó se dejan como están
function lisa(g) {
  const q = g.parameters, p = g.attributes.position;
  if (g.type !== 'SphereGeometry' || g.attributes.color || !(q.widthSegments >= 6) || p.count !== (q.widthSegments + 1) * (q.heightSegments + 1)) return false;
  for (const k of [0.13, 0.37, 0.52, 0.81]) {
    const i = Math.floor(k * p.count), u = (i % (q.widthSegments + 1)) / q.widthSegments, v = Math.floor(i / (q.widthSegments + 1)) / q.heightSegments;
    const a = q.phiStart + u * q.phiLength, b = q.thetaStart + v * q.thetaLength;
    if (_v.set(-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)).multiplyScalar(q.radius).distanceTo(_w.fromBufferAttribute(p, i)) > 1e-3 * q.radius) return false;
  }
  return true;
}
const _w = new THREE.Vector3();
function recetaDe(g) {
  if (recetas.has(g)) return recetas.get(g);
  const q = g.parameters;
  if (!lisa(g)) { recetas.set(g, null); return null; }
  conReceta(g, { lados: q.widthSegments, radio: q.radius, hacer: (n) => new THREE.SphereGeometry(q.radius, n, altoDe(n), q.phiStart, q.phiLength, q.thetaStart, q.thetaLength) });
  return recetas.get(g);
}
// al soltar una, se sueltan todas las de su grupo (la escena suelta la que conoce; la malla puede tener puesta otra)
function atar(base, r) {
  if (r.atada) return;
  r.atada = true; let soltando = false;
  r.soltar = () => { if (soltando) return; soltando = true; base.dispose(); for (const g of r.hechas.values()) g.dispose(); r.hechas.clear(); soltando = false; };
  base.addEventListener('dispose', r.soltar);
}

/** Radio, en unidades de la forma, de lo que hay que ver redondo; 0 si la forma no se afina */
export function radioDe(geo) {
  if (familiaDe(geo)) return 1;
  const r = recetaDe(origen.get(geo) || geo);
  return r ? r.radio : 0;
}
/** La forma tal como la hizo la escena, sin afinar */
export const deFabrica = (geo) => origen.get(geo) || geo;
/** Con cuántos lados viene de fábrica; 0 si es una de las compartidas (GEO) o no se afina */
export function ladosPropios(geo) { const r = familiaDe(geo) ? null : recetaDe(deFabrica(geo)); return r ? r.lados : 0; }
/** La forma que corresponde a este radio en la pantalla (en píxeles). n: cuántas copias se dibujan · caras: cuántas pueden sumar */
export function formaLisa(geo, radioPx, n = 1, caras = CARAS) {
  if (familiaDe(geo)) return formaPara(geo, radioPx, n > 1 ? CARAS / n : Infinity);
  const base = origen.get(geo) || geo, r = recetaDe(base);
  if (!r) return geo;
  const tope = Math.min(TOPE, Math.sqrt(caras / (1.4 * n * r.esferas)));
  const lados = nivelLados(ladosDe(radioPx), r.lados, geo === base ? 0 : r.puesta || 0, tope);
  if (lados === r.lados) return base;
  let g = r.hechas.get(lados);
  if (!g) { atar(base, r); g = r.hacer(lados); Object.assign(g.userData, base.userData); r.hechas.set(lados, g); origen.set(g, base); g.addEventListener('dispose', r.soltar); }
  r.puesta = lados;
  return g;
}
