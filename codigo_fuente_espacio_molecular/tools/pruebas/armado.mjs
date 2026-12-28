// Lo armado a mano en el Laboratorio, dentro del enlace y del QR (1.6.0): ida y vuelta, enlaces de la 1.5.0, datos dañados y cuánto cabe en un código.
import fs from 'node:fs';
import { escribirArmado, leerArmado, VISTA, VER, REPS, MAX_ATOMOS, ATOMOS_QR, POR_PASO, POR_LUGAR } from '../../src/armado_calc.js';
import { escribirEnlace, leerEnlace, aLetras, TOPE } from '../../src/estado_calc.js';
import { codigoQR, VERSION_MAXIMA } from '../../src/qr_calc.js';
import { MOLECULAS } from '../../src/data/moleculas.js';
import { ELEMENTOS } from '../../src/data/elementos.js';
import { SITIO } from '../../src/versiones.js';
import { leer as leerQR } from '../lector_qr.mjs';

let fallas = 0, van = 0;
const ok = (que, si, mas = '') => { van++; if (!si) { fallas++; console.log(`✗ ${que}${mas ? `: ${mas}` : ''}`); } };
const igual = (que, a, b) => ok(que, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
let s = 23; const azar = () => (s = (s * 48271) % 2147483647) / 2147483647, hasta = (n) => Math.floor(azar() * n);

/* ---------- las moléculas de prueba, como las entrega el Laboratorio ---------- */
const de = (k, [dx, dy, dz] = [0, 0, 0]) => { const m = MOLECULAS.find((x) => x.k === k); return { atomos: m.at.map(([e, x, y, z, q]) => ({ s: e, p: [x + dx, y + dy, z + dz], qx: q || 0, f: 0, m: 0 })), enlaces: m.b.map(([i, j, o, t, r]) => [i, j, o, t || 'cov', r || 0]), rep: 'kit', ver: { ...VISTA.ver } }; };
const junta = (...l) => l.reduce((a, b) => ({ ...a, atomos: [...a.atomos, ...b.atomos], enlaces: [...a.enlaces, ...b.enlaces.map(([i, j, ...r]) => [i + a.atomos.length, j + a.atomos.length, ...r])] }));
const revuelve = (d) => { const o = d.atomos.map((_, i) => i).sort(() => azar() - 0.5); return { ...d, atomos: o.map((i) => d.atomos[i]), enlaces: d.enlaces.map(([i, j, ...r]) => (azar() < 0.5 ? [o.indexOf(i), o.indexOf(j), ...r] : [o.indexOf(j), o.indexOf(i), ...r])).sort(() => azar() - 0.5) }; };
const suelto = (e, p) => ({ atomos: [{ s: e, p, qx: 0, f: 0, m: 0 }], enlaces: [], rep: 'kit', ver: { ...VISTA.ver } });
const cadena = (n) => { // una cadena de carbonos en zigzag con sus hidrógenos: n átomos o un poco más
  const d = { ...suelto('C', [0, 0, 0]), atomos: [] }, c = Math.ceil((n - 2) / 3), pon = (e, p, a) => { d.atomos.push({ s: e, p, qx: 0, f: 0, m: 0 }); if (a >= 0) d.enlaces.push([a, d.atomos.length - 1, 1, 'cov', 0]); return d.atomos.length - 1; };
  d.enlaces = []; let antes = -1; for (let i = 0; i < c; i++) { const p = [i * 1.26 - c * 0.63, i % 2 ? 0.44 : -0.44, 0], y = i % 2 ? 0.62 : -0.62, yo = pon('C', p, antes); antes = yo; pon('H', [p[0], p[1] + y, 0.88], yo); pon('H', [p[0], p[1] + y, -0.88], yo); if (i === 0) pon('H', [p[0] - 0.88, p[1] - y, 0], yo); if (i === c - 1) pon('H', [p[0] + 0.88, p[1] - y, 0], yo); }
  return d;
};
const CAMARA = { mira: [0.4, -0.2, 0.1], giro: 0.7, alto: 1.2, lejos: 9, razon: 0.8, forma: 1366 / 768 };
const enlaceDe = (d) => escribirEnlace('libre', { camara: CAMARA, armado: d }), url = (t) => `${SITIO}#${t}`, version = (d) => { const q = codigoQR(url(enlaceDe(d))); return q ? q.version : null; };

// ¿es lo mismo? Los átomos vuelven en otro orden: se emparejan por elemento y cercanía, y luego se comparan los enlaces uno por uno
function mismo(a, b) {
  if (!b || a.atomos.length !== b.atomos.length || a.enlaces.length !== b.enlaces.length) return 'cantidades';
  const par = [], libres = new Set(b.atomos.keys()); let corre = 0;
  for (const x of a.atomos) { let m = -1, dm = 9; for (const j of libres) { const y = b.atomos[j], d = Math.hypot(...x.p.map((v, c) => v - y.p[c])); if (y.s === x.s && d < dm) { dm = d; m = j; } } if (m < 0 || dm > 0.02) return `el ${x.s} quedó a ${dm.toFixed(3)} Å`; libres.delete(m); par.push(m); corre = Math.max(corre, dm); const y = b.atomos[m]; if ((x.qx || 0) !== y.qx || (x.f || 0) !== y.f || (x.m || 0) !== y.m) return `carga o estado del ${x.s}`; }
  const clave = ([i, j, o, t, r]) => `${Math.min(i, j)}-${Math.max(i, j)}:${o}${t}${r ? 1 : 0}`, B = new Set(b.enlaces.map(clave));
  for (const [i, j, ...r] of a.enlaces) if (!B.has(clave([par[i], par[j], ...r]))) return `falta un enlace ${a.atomos[i].s}–${a.atomos[j].s}`;
  if (a.rep !== b.rep || VER.some((k) => !!a.ver[k] !== b.ver[k])) return 'la vista';
  // la forma: cada distancia entre átomos de una misma molécula, y cada ángulo
  let largo = 0, angulo = 0; const vec = a.atomos.map(() => []); for (const [i, j] of a.enlaces) { vec[i].push(j); vec[j].push(i); const D = (q, x, y) => Math.hypot(...q[x].p.map((v, c) => v - q[y].p[c])); largo = Math.max(largo, Math.abs(D(a.atomos, i, j) - D(b.atomos, par[i], par[j]))); }
  const ang = (q, o, x, y) => { const u = q[x].p.map((v, c) => v - q[o].p[c]), w = q[y].p.map((v, c) => v - q[o].p[c]); return Math.acos(Math.max(-1, Math.min(1, u.reduce((t, v, c) => t + v * w[c], 0) / Math.hypot(...u) / Math.hypot(...w)))) * 180 / Math.PI; };
  vec.forEach((v, o) => v.forEach((x, i) => v.slice(i + 1).forEach((y) => { angulo = Math.max(angulo, Math.abs(ang(a.atomos, o, x, y) - ang(b.atomos, par[o], par[x], par[y]))); })));
  return { corre, largo, angulo };
}
const vuelve = (que, d, { grados = 0.5 } = {}) => { const by = escribirArmado(d), x = by && leerArmado(by), r = mismo(d, x); ok(`${que}: ida y vuelta`, typeof r === 'object' && r.largo < 0.006 && r.angulo < grados, typeof r === 'object' ? JSON.stringify(r) : r); if (x) igual(`${que}: escrito otra vez da los mismos bytes`, escribirArmado(x), by); return { ...r, bytes: by ? by.length : 0 }; };

/* ---------- ida y vuelta ---------- */
let peor = 0;
for (const k of ['h2o', 'co2', 'n2', 'o2', 'nh3', 'ch4', 'etanol', 'glucosa']) peor = Math.max(peor, vuelve(k, de(k)).angulo);
for (const m of MOLECULAS) peor = Math.max(peor, vuelve(m.k, revuelve(de(m.k, [azar() * 30 - 15, azar() * 20 - 10, azar() * 20 - 10]))).angulo);
ok(`ningún ángulo de la biblioteca cambia más de medio grado (${peor.toFixed(2)}°)`, peor < 0.5);
{ const d = leerArmado(escribirArmado(de('co2'))); igual('el CO₂ vuelve con sus dos enlaces dobles', [d.atomos.map((a) => a.s).sort().join(''), d.enlaces.map((e) => e[2])], ['COO', [2, 2]]); }
{ const d = leerArmado(escribirArmado(de('n2'))); igual('el N₂, con su enlace triple', [d.atomos.map((a) => a.s).join(''), d.enlaces.map((e) => e[2])], ['NN', [3]]); }
vuelve('varias moléculas y átomos sueltos', junta(de('h2o', [-3.2, 0.4, 0]), de('co2', [0.6, -0.8, 1]), suelto('Na', [-1.4, 2.6, -1]), suelto('H', [4, 4, 4]), de('ch4', [4.2, 0.6, -0.5])));
for (const e of ELEMENTOS) ok(`un átomo de ${e.s}`, typeof mismo(suelto(e.s, [1, 2, 3]), leerArmado(escribirArmado(suelto(e.s, [1, 2, 3])))) === 'object');
vuelve('una cadena de 120 átomos (el camino se devuelve de lejos)', revuelve(cadena(120)));
{ // de vuelta por un camino de más de 32 pasos: la rama cuelga del primer átomo
  const d = cadena(150); d.atomos.push({ s: 'O', p: d.atomos[0].p.map((x, c) => x + [-1, 1, 1][c]), qx: 0, f: 0, m: 0 }); d.enlaces = [...d.enlaces, [0, d.atomos.length - 1, 1, 'cov', 0]]; vuelve('una rama al comienzo de una cadena larga', d); }
{ const cubo = { ...suelto('Na', [0, 0, 0]), atomos: [], enlaces: [] }; for (let i = 0; i < 27; i++) cubo.atomos.push({ s: i % 2 ? 'Cl' : 'Na', p: [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)].map((x) => (x - 1) * 2.83), qx: i % 2 ? -1 : 1, f: 1, m: 0 }); cubo.atomos.forEach((a, i) => cubo.atomos.forEach((b, j) => { if (j > i && Math.abs(Math.hypot(...a.p.map((x, c) => x - b.p[c])) - 2.83) < 0.01) cubo.enlaces.push([i, j, 1, 'ion', 1]); })); vuelve(`la red del NaCl (27 iones fijos y ${cubo.enlaces.length} enlaces)`, cubo); }
{ const d = de('etanol'); d.rep = 'lewis'; d.ver = { simbolos: false, nombres: true, polaridad: true, electrones: true, auto: false, rotulos: true, fuerza: true }; vuelve('con otra representación y geometría libre', d); }
for (const rep of REPS) for (const k of VER) { const d = de('h2o'); d.rep = rep; d.ver[k] = !d.ver[k]; const x = leerArmado(escribirArmado(d)); ok(`vista ${rep}, ${k}`, x.rep === rep && VER.every((q) => x.ver[q] === d.ver[q])); }
{ const d = junta(de('h2o'), de('co2', [5, 0, 0])); d.atomos.slice(0, 3).forEach((a) => { a.m = 1; }); vuelve('una que todavía se acomoda y otra que ya no', d); }
{ const d = de('h2o'); d.atomos[1].p = [40, 0, 0]; vuelve('geometría libre: un enlace estirado', d); d.atomos[1].p = [900, NaN, 0]; const x = leerArmado(escribirArmado(d)); ok('un átomo perdido en el espacio queda dentro del límite', x && x.atomos.every((a) => a.p.every((v) => Math.abs(v) <= 65))); }
for (let i = 0; i < 300; i++) { // cualquier cosa: árboles con anillos al azar
  const n = 1 + hasta(40), d = { ...suelto('H', [0, 0, 0]), atomos: [], enlaces: [] };
  for (let k = 0; k < n; k++) { const a = k && azar() < 0.8 ? hasta(k) : -1, b = a < 0 ? [0, 1, 2].map(() => azar() * 60 - 30) : d.atomos[a].p.map((x) => x + azar() * 3 - 1.5); d.atomos.push({ s: azar() < 0.5 ? 'HCON'[hasta(4)] : ELEMENTOS[hasta(118)].s, p: b, qx: azar() < 0.1 ? hasta(7) - 3 : 0, f: 0, m: 0 }); if (a >= 0) d.enlaces.push([a, k, 1 + hasta(3), azar() < 0.2 ? 'ion' : 'cov', 0]); }
  for (let k = 0; k < hasta(5) && n > 3; k++) { const a = hasta(n), b = hasta(n); if (a !== b && !d.enlaces.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) d.enlaces.push([a, b, 1, 'cov', 0]); }
  const x = leerArmado(escribirArmado(d)), cuenta = (q) => q.atomos.map((a) => a.s).sort().join() + q.enlaces.map(([a, b, o, t]) => [q.atomos[a].s, q.atomos[b].s].sort().join('') + o + t).sort().join();
  ok('al azar', !!x && cuenta(x) === cuenta(d) && JSON.stringify(escribirArmado(x)) === JSON.stringify(escribirArmado(d)));
}

/* ---------- el enlace ---------- */
const VIEJO = '#e1.libre.-J2SunjOj-IPJsV45HDI'; // uno de verdad, hecho con la 1.5.0
{ const r = leerEnlace(VIEJO); ok('el enlace de la 1.5.0 abre con su cámara', r && r.seccion === 'libre' && !r.incompleto && !!r.estado.camara && !('armado' in r.estado) && !r.estado.controles.length, JSON.stringify(r)); igual('y escrito otra vez sale idéntico, letra por letra', `#${escribirEnlace('libre', r.estado)}`, VIEJO); }
igual('laboratorio vacío: el enlace corto de siempre', [escribirEnlace('libre', {}), escribirEnlace('libre', { armado: null }), escribirEnlace('libre', { armado: { atomos: [], enlaces: [] } })], ['libre', 'libre', 'libre']);
igual('vacío y con la cámara movida: los mismos bytes que en la 1.5.0', escribirEnlace('libre', { camara: CAMARA, armado: null }), escribirEnlace('libre', { camara: CAMARA }));
{ const e = { camara: CAMARA, letreros: 'pasar', controles: [['b', 77, true]], armado: de('etanol') }, r = leerEnlace(`#${escribirEnlace('libre', e)}`); ok('va junto con todo lo demás', !r.incompleto && r.estado.letreros === 'pasar' && r.estado.controles.length === 1 && Math.abs(r.estado.camara.lejos - 9) < 0.01 && typeof mismo(e.armado, r.estado.armado) === 'object'); }
// congelados: si uno de estos cambia, los códigos ya impresos dejan de servir
for (const [k, t] of Object.entries(JSON.parse(fs.readFileSync(new URL('./armado-1.6.0.json', import.meta.url), 'utf8')))) { igual(`${k}: el mismo enlace de la 1.6.0`, enlaceDe(de(k)), t); ok(`${k}: y se sigue leyendo igual`, typeof mismo(de(k), leerEnlace(t).estado.armado) === 'object'); }

/* ---------- dañado: jamás se cae y jamás inventa ---------- */
const suma = (b) => { let c = 0x5a; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = c & 128 ? ((c << 1) ^ 0x07) & 255 : c << 1; } return c; };
const conSuma = (b, sec = 'libre') => `#e1.${sec}.${aLetras([suma([...new TextEncoder().encode(sec), ...b]), ...b])}`; // un enlace con la suma buena y lo armado que uno quiera
const enBloques = (by) => { const l = []; for (let i = 0; i < by.length; i += 15) { const t = by.slice(i, i + 15); l.push(160 | t.length, ...t); } return l; };
const NADA = { seccion: 'libre', estado: {}, incompleto: true }, bueno = escribirArmado(de('etanol'));
ok('la prueba arma bien sus enlaces', !leerEnlace(conSuma(enBloques(bueno))).incompleto);
for (let n = 0; n < bueno.length; n++) igual(`cortado en ${n} bytes`, leerArmado(bueno.slice(0, n)), null);
for (let n = 1; n < bueno.length; n += 3) igual(`cortado en ${n} bytes, con la suma buena`, leerEnlace(conSuma(enBloques(bueno.slice(0, n)))), NADA);
igual('con bytes de más', [leerArmado([...bueno, 0]), leerArmado([...bueno, 255])], [null, null]);
{ const t = `#${enlaceDe(de('etanol'))}`; for (let n = 10; n < t.length; n += 5) ok('el enlace cortado abre el Laboratorio y avisa', leerEnlace(t.slice(0, n)) === null || JSON.stringify(leerEnlace(t.slice(0, n))) === JSON.stringify(NADA), t.slice(0, n)); }
const bitsA = (t) => { const l = t.replace(/\s/g, ''), r = []; for (let i = 0; i < l.length; i += 8) r.push(parseInt(l.slice(i, i + 8).padEnd(8, '0'), 2)); return r; };
//                                           vista raro cuántos anchos   elemento lugar
igual('un elemento que no existe (el 119)', leerArmado(bitsA(`0 0 1 000 000 000   111 1110111 ${'0'.repeat(21)} 1`)), null);
igual('el elemento 0', leerArmado(bitsA(`0 0 1 000 000 000   111 0000000 ${'0'.repeat(21)} 1`)), null);
ok('el mismo, con un elemento que sí', leerArmado(bitsA(`0 0 1 000 000 000   111 1110110 ${'0'.repeat(21)} 1`)).atomos[0].s === 'Og');
igual('un átomo fuera de la escena', leerArmado(bitsA(`0 0 1 111 000 000   0 01111111111111 ${'0'.repeat(28)} 1`)), null);
igual(`más de ${MAX_ATOMOS} átomos`, leerArmado(bitsA(`0 0 0000000 11111111 ${'0'.repeat(4000)}`)), null);
igual('un átomo unido a sí mismo', leerArmado(bitsA(`0 0 010 000 000 000   0 ${'0'.repeat(21)}   0 1 0 ${'0'.repeat(27)}   010 0 0 0`)), null);
igual('dos veces el mismo enlace', leerArmado(bitsA(`0 0 010 000 000 000   0 ${'0'.repeat(21)}   0 1 0 ${'0'.repeat(27)}   010 0 1 0`)), null);
ok('esos dos átomos, sin eso', leerArmado(bitsA(`0 0 010 000 000 000   0 ${'0'.repeat(21)}   0 1 0 ${'0'.repeat(27)}   1`)).enlaces.length === 1);
igual('vacío', [leerArmado([]), leerArmado([0]), leerArmado([255])], [null, null, null]);
let pasan = 0; const sano = (d) => d.atomos.length <= MAX_ATOMOS && d.atomos.every((a) => ELEMENTOS.some((e) => e.s === a.s) && a.p.every((x) => Math.abs(x) <= 65) && Math.abs(a.qx) <= 7) && d.enlaces.every(([i, j, o, t]) => i !== j && i >= 0 && j >= 0 && i < d.atomos.length && j < d.atomos.length && o >= 1 && o <= 3 && (t === 'cov' || t === 'ion')) && REPS.includes(d.rep);
for (let i = 0; i < 30000; i++) {
  const b = i % 3 ? [...bueno] : Array.from({ length: hasta(60) }, () => hasta(256)); if (i % 3) for (let k = 0; k <= hasta(3); k++) b[hasta(b.length)] = hasta(256);
  try { const d = leerArmado(b); if (d) { pasan++; if (!sano(d)) ok('lo que se lee está sano', false, JSON.stringify(d).slice(0, 200)); } } catch (x) { ok('bytes al azar no se caen', false, String(x)); }
  if (!(i % 10)) try { leerEnlace(conSuma(enBloques(b))); leerEnlace(conSuma(b)); } catch (x) { ok('un enlace con basura no se cae', false, String(x)); }
}
ok(`30.000 dañados sin caerse (${pasan} se alcanzan a leer, todos sanos)`, true);
igual('en otra sección no estorba', leerEnlace(conSuma(enBloques(bueno), 'enlace-ionico')).incompleto, false);

/* ---------- cuánto cabe en un código ---------- */
const V = Object.fromEntries(['h2o', 'co2', 'n2', 'nh3', 'ch4', 'etanol', 'glucosa'].map((k) => [k, version(de(k, [1.2, -0.7, 0.4]))]));
ok(`las de clase dan un código liviano (${JSON.stringify(V)})`, V.h2o <= 6 && V.co2 <= 6 && V.n2 <= 6 && V.nh3 <= 7 && V.ch4 <= 7 && V.etanol <= 8 && V.glucosa <= 11);
for (const k of Object.keys(V)) { const t = url(enlaceDe(de(k, [1.2, -0.7, 0.4]))), q = codigoQR(t), r = leerQR(q.en, q.lado); ok(`${k}: el código se lee y trae la molécula`, r.texto === t && !r.malos && typeof mismo(de(k, [1.2, -0.7, 0.4]), leerEnlace(r.texto).estado.armado) === 'object'); }
const tope = (hace, cabe) => { let n = 5; while (n < 400 && cabe(hace(n + 1))) n++; return hace(n).atomos.length; };
const enQR = (d) => version(d) !== null, enEnlace = (d) => { const e = leerEnlace(enlaceDe(d)).estado; return !!e.armado; };
const sueltos = (n) => junta(...Array.from({ length: n }, (_, i) => suelto(['C', 'O', 'N', 'H', 'Na', 'Cl'][i % 6], [(i % 7) * 2 - 6, Math.floor(i / 7) * 2 - 5, 0]))), aguas = (n) => junta(...Array.from({ length: n }, (_, i) => de('h2o', [(i % 5) * 3 - 6, Math.floor(i / 5) * 3 - 5, 0])));
const T = { cadena: [tope(cadena, enQR), tope(cadena, enEnlace)], aguas: [tope(aguas, enQR), tope(aguas, enEnlace)], sueltos: [tope(sueltos, enQR), tope(sueltos, enEnlace)] };
ok(`caben los ${ATOMOS_QR} átomos que dice la app: ${JSON.stringify(T)} en [código, enlace]`, Object.values(T).every(([q]) => q >= ATOMOS_QR) && T.cadena[0] <= ATOMOS_QR + 12);
ok('pasado el código queda el enlace', T.cadena[1] > T.cadena[0] + 20);
{ const d = cadena(180), t = enlaceDe(d), r = leerEnlace(t); ok('si no cabe ni en el enlace, va lo demás y no lo armado', t.length <= TOPE && !r.incompleto && !r.estado.armado && !!r.estado.camara); igual('igual que sin nada armado', t, escribirEnlace('libre', { camara: CAMARA })); }
igual('una exageración no se intenta', escribirArmado(cadena(MAX_ATOMOS + 20)), null);
ok('la versión más densa sigue siendo la 12', VERSION_MAXIMA === 12);
{ const p = fs.readFileSync(new URL('../../src/plantilla.html', import.meta.url), 'utf8'); ok('la Ayuda dice el mismo número', p.includes(`en el código caben unos ${ATOMOS_QR} átomos`)); ok('y ya no dice que lo armado se queda', !/No lleva nombres, avance ni lo que se haya armado a mano/.test(p)); }
ok('la precisión declarada', 1 / POR_PASO < 0.005 && 1 / POR_LUGAR < 0.02);
{ const t = performance.now(), d = cadena(40); for (let i = 0; i < 50; i++) leerEnlace(enlaceDe(d)); const ms = (performance.now() - t) / 50; ok(`escribir y leer 40 átomos toma ${ms.toFixed(2)} ms`, ms < 8); }
console.log(`armado: ${van - fallas} de ${van} · versión del código: ${JSON.stringify(V)} · átomos que caben [código, enlace]: ${JSON.stringify(T)}`);
if (fallas) process.exit(1);
