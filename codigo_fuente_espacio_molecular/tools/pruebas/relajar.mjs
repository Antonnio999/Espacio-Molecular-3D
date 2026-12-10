// Pruebas de Mundo._relajar (Fase 3), con el código real de src/ en Node (sin navegador).
//   node --no-warnings tools/pruebas/relajar.mjs                 1) equivalencia: la versión optimizada da exactamente
//        lo mismo que la original (relajar-original.mjs) con el mismo paso; 2) todas las moléculas se "duermen"
//   node --no-warnings tools/pruebas/relajar.mjs --rendimiento   tiempo por cuadro, original vs. optimizada
//   --salida=archivo.json                                        guarda los resultados
// Sale con error si algo no cumple. Solo para pruebas: no forma parte de la app.
import fs from 'node:fs';
import { THREE, Mundo, quimica, azar } from './sin-navegador.mjs';
import { relajarOriginal } from './relajar-original.mjs';
import { LAB, armar, cadena, correr, ESCENAS_RENDIMIENTO, medirCuadros } from './escenas.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? 'si'] : [a, 'si']; }));
const V = THREE.Vector3;
const NUEVA = Mundo.prototype._relajar;
// El paso de src/mundo.js (antes 0,5; ahora 0,25 para que las moléculas dejen de ir y venir).
const PASO_NUEVO = 0.25;
const ORIGINAL = function (c, n) { return relajarOriginal.call(this, c, n, PASO_NUEVO); };
const ORIGINAL_102 = function (c, n) { return relajarOriginal.call(this, c, n, 0.5); };
const CLAVES = Object.keys(quimica.MOL);

/** Compara las dos versiones cuadro a cuadro: las posiciones deben ser idénticas, bit a bit. */
function comparar(nombre, crear, cuadros) {
  const a = correr(crear(), ORIGINAL, cuadros, 7);
  const b = correr(crear(), NUEVA, cuadros, 7);
  for (let k = 0; k < cuadros; k++) {
    if (a[k].dormidos !== b[k].dormidos) return { nombre, ok: false, cuadro: k + 1, motivo: 'distinto estado dormido' };
    for (let i = 0; i < a[k].p.length; i++) {
      if (!Object.is(a[k].p[i], b[k].p[i])) return { nombre, ok: false, cuadro: k + 1, motivo: `coordenada ${i}: ${a[k].p[i]} vs ${b[k].p[i]}` };
    }
  }
  return { nombre, ok: true, cuadros, atomos: a[0].p.length / 3 };
}

const res = { fecha: new Date().toISOString(), node: process.version };

if (arg.rendimiento) {
  // tiempo por cuadro con todas las moléculas despiertas (lo que pasaba con etanol, benceno y glucosa)
  const escenas = ESCENAS_RENDIMIENTO;
  const medir = medirCuadros;
  res.rendimiento = [];
  for (const [nombre, crear] of escenas) {
    const mo = crear(), mn = crear();
    const cuadros = nombre.includes('C80') ? 150 : 400;
    medir(mo, ORIGINAL, 60); medir(mn, NUEVA, 60); // calentar el compilador de JS
    const o = [], n = [];
    for (let r = 0; r < 3; r++) { o.push(medir(mo, ORIGINAL, cuadros)); n.push(medir(mn, NUEVA, cuadros)); }
    const med = (L, k) => L.map((x) => x[k]).sort((x, y) => x - y)[1];
    const fila = { escena: nombre, atomos: mo.atomos.length, originalMs: +med(o, 'mediana').toFixed(3), nuevaMs: +med(n, 'mediana').toFixed(3),
      originalP95Ms: +med(o, 'p95').toFixed(3), nuevaP95Ms: +med(n, 'p95').toFixed(3) };
    fila.mejora = `${Math.round((1 - fila.nuevaMs / fila.originalMs) * 100)} %`;
    res.rendimiento.push(fila);
    console.log(JSON.stringify(fila));
  }
} else {
  /* ---------- 1) equivalencia ---------- */
  const pruebas = [];
  CLAVES.forEach((k, i) => {
    pruebas.push(comparar(`${k} (como viene de la biblioteca)`, () => armar([[k, 0, 0, 0]], i + 1, 0), 90));
    pruebas.push(comparar(`${k} (átomos movidos al azar)`, () => armar([[k, 0, 0, 0]], i + 1, 0.6), 90));
  });
  pruebas.push(comparar('Laboratorio de la medición (12 moléculas)', () => armar(LAB, 3, 0.3), 120));
  pruebas.push(comparar('Cadena C40H82', () => cadena(40, 4, 0.3), 120));
  res.equivalencia = pruebas;
  const malas = pruebas.filter((p) => !p.ok);
  console.log(`${pruebas.length - malas.length} de ${pruebas.length} escenas idénticas (posiciones bit a bit y estado dormido, cuadro a cuadro).`);
  malas.slice(0, 10).forEach((p) => console.log('DISTINTA:', JSON.stringify(p)));

  /* ---------- 2) todas se duermen (cuadros hasta quedar quietas; máximo 600 = 10 s, o 3000 en las cadenas) ---------- */
  const dormirEn = (m, relajar, max) => {
    const azarOriginal = Math.random; Math.random = azar(5);
    try {
      for (let f = 1; f <= max; f++) {
        for (const c of m.comps) if (!c.dormido && !c.fijo) relajar.call(m, c, 14);
        if (m.comps.every((c) => c.dormido || c.fijo)) return f;
      }
      return null;
    } finally { Math.random = azarOriginal; }
  };
  // forma = distancias entre todos los pares de átomos (no depende de giros ni traslados)
  const forma = (m) => { const A = m.atomos, d = []; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) d.push(A[i].p.distanceTo(A[j].p)); return d; };
  const casos = [];
  CLAVES.forEach((k) => {
    casos.push({ nombre: `${k} (biblioteca)`, crear: () => armar([[k, 0, 0, 0]], 1, 0), max: 600, comparar102: true });
    for (const s of [11, 22, 33]) casos.push({ nombre: `${k} (movida al azar ${s})`, crear: () => armar([[k, 0, 0, 0]], s, 0.6), max: 600 });
  });
  casos.push({ nombre: 'Laboratorio de la medición (12 moléculas)', crear: () => armar(LAB, 3, 0.3), max: 600 });
  for (const [n, d] of [[10, 0.3], [40, 0.3], [40, 0.6], [80, 0.3]]) for (const s of [1, 2]) casos.push({ nombre: `Cadena C${n} (movida ±${d}, ${s})`, crear: () => cadena(n, s, d), max: 3000 });
  res.dormir = [];
  let cambioForma = 0, conAntes = 0;
  for (const caso of casos) {
    const m = caso.crear();
    const cuadro = dormirEn(m, NUEVA, caso.max);
    const fila = { caso: caso.nombre, atomos: m.atomos.length, seDuermeEnCuadro: cuadro };
    if (caso.comparar102) {
      // las que ya se dormían en la 1.0.2 deben quedar con la misma forma
      const m102 = caso.crear();
      fila.antesSeDormiaEnCuadro = dormirEn(m102, ORIGINAL_102, caso.max);
      if (fila.antesSeDormiaEnCuadro && cuadro) {
        const a = forma(m), b = forma(m102);
        fila.cambioFormaA = +Math.max(0, ...a.map((x, i) => Math.abs(x - b[i]))).toFixed(4);
        cambioForma = Math.max(cambioForma, fila.cambioFormaA); conAntes++;
      }
    }
    res.dormir.push(fila);
  }
  const nunca = res.dormir.filter((x) => x.seDuermeEnCuadro === null);
  const antesNunca = res.dormir.filter((x) => x.antesSeDormiaEnCuadro === null).map((x) => x.caso.replace(' (biblioteca)', ''));
  const cs = res.dormir.map((x) => x.seDuermeEnCuadro).filter(Boolean).sort((a, b) => a - b);
  console.log(`${res.dormir.length - nunca.length} de ${res.dormir.length} casos se duermen (mediana ${cs[cs.length >> 1]} cuadros, máximo ${cs[cs.length - 1]}).`);
  console.log(`En la 1.0.2 no se dormían (de la biblioteca): ${antesNunca.join(', ') || 'ninguna'}.`);
  console.log(`Las ${conAntes} que ya se dormían quedan con la misma forma: diferencia máxima ${cambioForma.toFixed(4)} Å.`);
  nunca.slice(0, 10).forEach((x) => console.log('NO SE DUERME:', x.caso));
  res.resumen = { equivalentes: pruebas.length - malas.length, escenas: pruebas.length, seDuermen: res.dormir.length - nunca.length, casos: res.dormir.length, antesNunca, cambioFormaMaxA: cambioForma };
  process.exitCode = malas.length || nunca.length || cambioForma > 0.05 ? 1 : 0;
}
if (arg.salida) fs.writeFileSync(arg.salida, JSON.stringify(res, null, 2));
