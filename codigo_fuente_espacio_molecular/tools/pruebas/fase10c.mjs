// Fase 10C · Tema 4: cilindros de enlace entre esferas, desfase perpendicular, arcos de ángulo, giro entre cuadros y la
// lista de ejemplos de «¿Qué enlace se forma?» (16, sin repetir y cumpliendo la regla de electronegatividad).
//   node --no-warnings tools/pruebas/fase10c.mjs
import assert from 'node:assert/strict';
import { tramo, perpendicular, arcoAngulo, anguloEntre, dentroDeEsfera, seguidorDeGiro, SOLAPE } from '../../src/enlace_geom.js';
import { EJ_VARIOS, EJ_CARBONO, revisarEjemplos } from '../../src/enlace_ejemplos.js';
import { quimica } from './sin-navegador.mjs';
const { tipoEnlace, EL } = quimica;
const { planCompuesto } = await import('../../src/compuestos.js');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/* ---------- tramo: ningún cilindro empieza dentro de una esfera ---------- */
{
  const a = [0, 0, 0], b = [2, 0, 0], ra = 0.7, rb = 0.5;
  const [i, f] = tramo(a, b, ra, rb);
  ok(i[0] > 0 && f[0] < 2 && i[0] < f[0], 'el tramo va de una superficie a la otra');
  ok(Math.abs(i[0] - ra * (1 - SOLAPE)) < 1e-9 && Math.abs(f[0] - (2 - rb * (1 - SOLAPE))) < 1e-9, 'entra solo el 4 % del radio en cada esfera');
  ok(!dentroDeEsfera(i, a, ra) && !dentroDeEsfera(f, b, rb), 'ningún extremo queda metido de más');
  ok(dist(i, a) <= ra && dist(f, b) <= rb, 'y tampoco queda una rendija: llega a la superficie');
}
// con enlace oblicuo y desfases perpendiculares, en todas las direcciones
{
  let peor = 0, dentroMal = 0, rendija = 0;
  for (let k = 0; k < 400; k++) {
    const th = k * 0.37, ph = k * 0.91;
    const u = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
    const a = [1, -2, 0.5], b = [a[0] + u[0] * 1.75, a[1] + u[1] * 1.75, a[2] + u[2] * 1.75];
    const hacia = [0.3, 0.8, 0.5];
    const nv = perpendicular(a, b, hacia);
    for (const lado of [-0.13, 0.13, 0.2]) {
      const [i, f] = tramo(a, b, 0.7, 0.7, SOLAPE, nv.map((v) => v * lado));
      if (dentroDeEsfera(i, a, 0.7) || dentroDeEsfera(f, b, 0.7)) dentroMal++;
      if (dist(i, a) > 0.7 + 1e-9 || dist(f, b) > 0.7 + 1e-9) rendija++;
      peor = Math.max(peor, Math.abs(punto(resta(f, i), nv)));
    }
  }
  ok(dentroMal === 0, `400 orientaciones con desfase: ningún extremo dentro de una esfera (${dentroMal})`);
  ok(rendija === 0, `400 orientaciones con desfase: ninguna rendija (${rendija})`);
  ok(peor < 1e-9, 'el cilindro corrido sigue paralelo al enlace');
}
// esferas que se tocan: no hay tramo visible
{
  const [i, f] = tramo([0, 0, 0], [1, 0, 0], 0.7, 0.7);
  ok(dist(i, f) < 1e-9, 'si las esferas se pisan, el tramo mide cero');
  const [p, q] = tramo([0, 0, 0], [0, 0, 0], 0.5, 0.5);
  ok(Number.isFinite(p[0]) && Number.isFinite(q[2]), 'dos centros iguales no dan NaN');
}

/* ---------- perpendicular ---------- */
{
  const a = [0, 0, 0], b = [1.5, -0.8, 0.3];
  for (const hacia of [[0, 0, 1], [0, 1, 0], [1, 1, 1], [-0.4, 0.2, 0.9]]) {
    const v = perpendicular(a, b, hacia);
    ok(Math.abs(punto(v, resta(b, a))) < 1e-9, `perpendicular al enlace (hacia ${hacia})`);
    ok(Math.abs(Math.hypot(...v) - 1) < 1e-9, 'es unitario');
    ok(punto(v, hacia) > -1e-9, 'apunta hacia donde se pidió');
  }
  const paralelo = perpendicular([0, 0, 0], [0, 0, 2], [0, 0, 1]); // la cámara mira justo por el enlace
  ok(Math.abs(Math.hypot(...paralelo) - 1) < 1e-9 && Math.abs(paralelo[2]) < 1e-9, 'con la vista paralela al enlace igual da una perpendicular');
}
// ozono: desfases de ±0,13 en el plano de la molécula, simétricos entre los dos lados
{
  const L = 1.75, medio = (116.8 / 2) * Math.PI / 180;
  const C = [1.6, 0.8, 0], I = [C[0] - L * Math.sin(medio), C[1] - L * Math.cos(medio), 0], D = [C[0] + L * Math.sin(medio), C[1] - L * Math.cos(medio), 0];
  const lado = (X, otro) => {
    let n = perpendicular(C, X, [0, 1, 0]);
    if (punto(n, resta(otro, C)) > 0) n = n.map((v) => -v); // hacia fuera de la molécula
    return n;
  };
  const nI = lado(I, D), nD = lado(D, I);
  ok(Math.abs(nI[2]) < 1e-9 && Math.abs(nD[2]) < 1e-9, 'los desfases quedan en el plano de la molécula (z = 0)');
  ok(Math.abs(nI[0] + nD[0]) < 1e-9 && Math.abs(nI[1] - nD[1]) < 1e-9, 'los dos lados son simétricos (espejo)');
  for (const s of [0.13, -0.13]) {
    const [a1, b1] = tramo(C, I, 0.7, 0.7, SOLAPE, nI.map((v) => v * s)), [a2, b2] = tramo(C, D, 0.7, 0.7, SOLAPE, nD.map((v) => v * s));
    ok(Math.abs(dist(a1, b1) - dist(a2, b2)) < 1e-9, `los dos cilindros de ${s} miden lo mismo`);
    ok(!dentroDeEsfera(a1, C, 0.7) && !dentroDeEsfera(b1, I, 0.7) && !dentroDeEsfera(a2, C, 0.7) && !dentroDeEsfera(b2, D, 0.7), `ozono ${s}: sin extremos dentro de las esferas`);
  }
}

/* ---------- arcos de ángulo ---------- */
{
  const c = [0, 0, 0], r = 0.62;
  const ang120 = arcoAngulo(c, [1, 0, 0], [Math.cos(2 * Math.PI / 3), Math.sin(2 * Math.PI / 3), 0], r);
  const p0 = ang120.puntos[0], pN = ang120.puntos[ang120.puntos.length - 1];
  ok(Math.abs(anguloEntre(p0, pN) - 120) < 1e-6, 'un arco de 120° tiene sus extremos a 120°');
  ok(Math.abs(ang120.angulo - 120) < 1e-6, 'y dice que mide 120°');
  ok(ang120.puntos.every((p) => Math.abs(Math.hypot(...p) - r) < 1e-9), 'todos los puntos están a la distancia pedida del centro');
  ok(ang120.segmentos >= 40 && ang120.puntos.length === ang120.segmentos + 1, 'segmentos = max(24, ángulo/3) → 40 para 120°');
  ok(arcoAngulo(c, [1, 0, 0], [0, 1, 0], r).segmentos === 30, '90° → 30 segmentos');
  ok(arcoAngulo(c, [1, 0, 0], [Math.cos(0.3), Math.sin(0.3), 0], r).segmentos === 24, 'un ángulo chico no baja de 24 segmentos');
  ok(arcoAngulo(c, [1, 0, 0], [0, 1, 0], r, 10).segmentos === 10, 'se puede pedir otro número de segmentos');
  // el barrido es parejo: el ángulo entre puntos vecinos es el mismo
  const pasos = ang120.puntos.slice(1).map((p, i) => anguloEntre(ang120.puntos[i], p));
  ok(Math.max(...pasos) - Math.min(...pasos) < 1e-6, 'el arco avanza parejo');
  // el arco no sale del plano de los dos enlaces
  const o = arcoAngulo([1, 2, 3], [2, 2, 3], [1, 3, 4], 0.5);
  ok(Math.abs(o.angulo - 90) < 1e-6, 'ángulo de dos enlaces en 3D');
  const norma = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const nn = norma([1, 0, 0], [0, 1, 1]);
  ok(o.puntos.every((p) => Math.abs(punto(resta(p, [1, 2, 3]), nn)) < 1e-9), 'el arco queda en el plano de los dos enlaces');
  const recta = arcoAngulo(c, [1, 0, 0], [-1, 0, 0], r);
  ok(Math.abs(recta.angulo - 180) < 1e-6 && recta.puntos.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2])), '180° (CO₂) no da NaN');
  ok(Math.abs(anguloEntre(recta.puntos[0], recta.puntos[recta.puntos.length - 1]) - 180) < 1e-6, 'y llega a 180°');
  ok(Math.abs(dist(ang120.medio, c) - r) < 1e-9 && Math.abs(anguloEntre(p0, ang120.medio) - 60) < 1e-6, 'el punto medio está a 60° del inicio');
}

/* ---------- seguidor de giro (sin saltos de orientación entre cuadros) ---------- */
{
  const s = seguidorDeGiro();
  for (let g = 0; g <= 90; g += 2) s.muestrear([Math.cos(g * Math.PI / 180), Math.sin(g * Math.PI / 180), 0]);
  ok(Math.abs(s.mayor() - 2) < 1e-6, 'un giro parejo de 2° por cuadro marca 2°');
  s.muestrear([-1, 0, 0]);
  ok(s.mayor() > 80, 'un salto grande queda anotado');
  s.reiniciar(); s.muestrear([1, 0, 0]); s.cortar(); s.muestrear([0, 1, 0]);
  ok(s.mayor() === 0, 'al cambiar de ejemplo (cortar) no cuenta como salto');
  s.muestrear(null); s.muestrear([0, 0, 0]);
  ok(s.mayor() === 0, 'un eje vacío no da NaN');
}

/* ---------- ejemplos de «¿Qué enlace se forma?» ---------- */
{
  ok(EJ_VARIOS.length === 16, `hay 16 ejemplos (D14): ${EJ_VARIOS.length}`);
  const mal = revisarEjemplos(EJ_VARIOS, { tipoEnlace, planCompuesto });
  ok(mal.length === 0, `la lista no repite y cumple la regla de electronegatividad: ${mal.join(' | ')}`);
  ok(EJ_VARIOS.every(([L]) => L.every((s) => EL[s])), 'todos los símbolos existen');
  ok(!EJ_VARIOS.some(([, nombre]) => /NaClO/.test(nombre)), 'NaClO (enlace Cl–O «apolar») ya no está');
  // el revisor sí detecta los errores
  ok(revisarEjemplos([[['Na', 'Cl'], 'NaCl', 'polar']], { tipoEnlace, planCompuesto }).length === 1, 'detecta un tipo equivocado');
  ok(revisarEjemplos([[['Na', 'Cl'], 'A', 'ionico'], [['Cl', 'Na'], 'B', 'ionico']], { tipoEnlace, planCompuesto }).length === 1, 'detecta una combinación repetida');
  ok(revisarEjemplos([[['Na', 'Cl'], 'A', 'ionico'], [['Ca', 'O'], 'A', 'ionico']], { tipoEnlace, planCompuesto }).length === 1, 'detecta un nombre repetido');
  // O–N vale 0,40: con la regla «menor que 0,4» tiene que salir polar (antes salía «apolar 0,40»)
  const on = tipoEnlace('O', 'N');
  ok(Math.abs(on.d - 0.4) < 1e-6 && on.tipo === 'polar', `O–N (0,40) es polar, no «apolar 0,40»: ${on.tipo}`);
  ok(tipoEnlace('C', 'H').tipo === 'apolar' && tipoEnlace('S', 'H').tipo === 'apolar' && tipoEnlace('H', 'Cl').tipo === 'polar', 'el resto de la regla no cambió');
}

/* ---------- carbono en «Estabilidad» ---------- */
{
  ok(EJ_CARBONO.map((e) => e.id).join() === 'ch4,c2h6,co2,ccl4', 'CH₄, C₂H₆, CO₂ y CCl₄');
  ok(EJ_CARBONO.every((e) => e.socios.reduce((s, x) => s + x.e, 0) === 4), 'cada ejemplo completa los 4 electrones que le faltan al carbono');
  ok(EJ_CARBONO.every((e) => new Set(e.socios.map((x) => x.lado)).size === e.socios.length), 'un socio por lado');
  ok(EJ_CARBONO.every((e) => e.socios.every((x) => x.e <= 2 && [0, 1, 2, 3].includes(x.lado) && EL[x.s])), 'sin enlaces triples y con elementos reales');
  ok(new Set(EJ_CARBONO.map((e) => e.f)).size === 4, 'fórmulas distintas');
}

console.log(`fase10c: ${n} comprobaciones OK`);
