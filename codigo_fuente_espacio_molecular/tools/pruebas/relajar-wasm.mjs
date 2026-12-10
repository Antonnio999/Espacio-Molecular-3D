// Fase 3: ¿conviene pasar Mundo._relajar a WebAssembly? Compara el prototipo en Rust (relajar-wasm/) con la versión
// optimizada en JS que ya está en src/mundo.js: 1) que den lo mismo y 2) cuánto tarda cada una por cuadro.
// Antes: cd tools/pruebas/relajar-wasm && cargo build --release --target wasm32-unknown-unknown
//   node --no-warnings tools/pruebas/relajar-wasm.mjs [--salida=archivo.json]
// Solo para pruebas: no forma parte de la app.
import fs from 'node:fs';
import { Mundo, quimica } from './sin-navegador.mjs';
import { LAB, armar, cadena, correr, ESCENAS_RENDIMIENTO, medirCuadros } from './escenas.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map((a) => { const m = a.match(/^--([^=]+)(?:=(.*))?$/); return m ? [m[1], m[2] ?? 'si'] : [a, 'si']; }));
const JS = Mundo.prototype._relajar;
const PASO = 0.25; // el de src/mundo.js
const ARCHIVO = new URL('./relajar-wasm/target/wasm32-unknown-unknown/release/relajar_wasm.wasm', import.meta.url);
const bytes = fs.readFileSync(ARCHIVO);
const { instance } = await WebAssembly.instantiate(bytes, { env: { azar: () => Math.random() } });
const W = instance.exports;

/** Sube a WASM lo que depende solo de los enlaces (una vez por molécula, como _prepRelajar). */
function registrar(mundo, c) {
  const r = mundo._prepRelajar(c);
  const A = c.atomos, idx = new Map(A.map((a, i) => [a, i]));
  const nv = r.angulos.reduce((s, g) => s + g.x.length, 0);
  const id = W.nueva(A.length, c.enlaces.length, r.angulos.length, nv, r.px.length);
  const f64 = (p, n) => new Float64Array(W.memory.buffer, p >>> 0, n);
  const u32 = (p, n) => new Uint32Array(W.memory.buffer, p >>> 0, n);
  const enl = u32(W.ptr_enlaces(id), 2 * c.enlaces.length);
  c.enlaces.forEach((e, k) => { enl[2 * k] = idx.get(e.a); enl[2 * k + 1] = idx.get(e.b); });
  f64(W.ptr_largos(id), r.largos.length).set(r.largos);
  const cen = u32(W.ptr_centro(id), r.angulos.length), ini = u32(W.ptr_inicio(id), r.angulos.length + 1);
  const vec = u32(W.ptr_vecinos(id), nv), th0 = f64(W.ptr_th0(id), r.angulos.length);
  let o = 0;
  r.angulos.forEach((g, k) => { cen[k] = idx.get(g.a); ini[k] = o; th0[k] = g.th0; for (const x of g.x) vec[o++] = idx.get(x); });
  ini[r.angulos.length] = o;
  const par = u32(W.ptr_pares(id), 2 * r.px.length);
  r.px.forEach((x, k) => { par[2 * k] = idx.get(x); par[2 * k + 1] = idx.get(r.py[k]); });
  f64(W.ptr_radios(id), r.pr.length).set(r.pr);
  return { id, ptr: W.ptr_pos(id) >>> 0, n: A.length, buf: null, pos: null };
}

/** Igual que Mundo._relajar, pero el cálculo va en WASM (copiando las posiciones de ida y vuelta en cada cuadro). */
function relajarWasm(c, n) {
  const A = c.atomos;
  if (A.length < 2 || c.fijo) { c.dormido = true; return; }
  // 5 o 6 pares alrededor de un átomo (figura de la TRPEV): eso queda en JS
  if (this._prepRelajar(c).angulos.some((g) => !g.x)) return JS.call(this, c, n);
  const w = c._wasm || (c._wasm = registrar(this, c));
  if (w.buf !== W.memory.buffer) { w.buf = W.memory.buffer; w.pos = new Float64Array(w.buf, w.ptr, 3 * w.n); }
  const P = w.pos;
  for (let i = 0; i < A.length; i++) { const p = A[i].p; P[3 * i] = p.x; P[3 * i + 1] = p.y; P[3 * i + 2] = p.z; }
  const maxF = W.relajar(w.id, n, PASO);
  for (let i = 0; i < A.length; i++) A[i].p.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
  if (maxF < 0.0025) c.dormido = true;
}

const res = { fecha: new Date().toISOString(), node: process.version, wasmBytes: bytes.length };

/* ---------- 1) equivalencia con la versión JS ---------- */
// Tolerancia: 1e-9 Å (una mil millonésima de angstrom; en pantalla 1 píxel es ~0,01 Å). Las dos versiones hacen las
// mismas operaciones en el mismo orden; solo acos podría diferir en el último bit, y la relajación achica las diferencias.
const TOL = 1e-9;
function comparar(nombre, crear, cuadros) {
  const a = correr(crear(), JS, cuadros, 7);
  const b = correr(crear(), relajarWasm, cuadros, 7);
  let difMax = 0, identicas = true;
  for (let k = 0; k < cuadros; k++) {
    if (a[k].dormidos !== b[k].dormidos) return { nombre, ok: false, cuadro: k + 1, motivo: 'distinto estado dormido' };
    for (let i = 0; i < a[k].p.length; i++) {
      const d = Math.abs(a[k].p[i] - b[k].p[i]);
      if (!Object.is(a[k].p[i], b[k].p[i])) identicas = false;
      if (!(d <= TOL)) return { nombre, ok: false, cuadro: k + 1, motivo: `coordenada ${i}: ${a[k].p[i]} vs ${b[k].p[i]}` };
      if (d > difMax) difMax = d;
    }
  }
  return { nombre, ok: true, identicas, difMax };
}
const pruebas = [];
for (const k of Object.keys(quimica.MOL)) {
  pruebas.push(comparar(`${k} (biblioteca)`, () => armar([[k, 0, 0, 0]], 1, 0), 90));
  pruebas.push(comparar(`${k} (movida al azar)`, () => armar([[k, 0, 0, 0]], 1, 0.6), 90));
}
pruebas.push(comparar('Laboratorio de la medición', () => armar(LAB, 3, 0.3), 120));
pruebas.push(comparar('Cadena C40H82 movida', () => cadena(40, 2, 0.4), 120));
const malas = pruebas.filter((p) => !p.ok);
const bitABit = pruebas.filter((p) => p.ok && p.identicas).length;
const difMax = Math.max(0, ...pruebas.filter((p) => p.ok).map((p) => p.difMax));
console.log(`Equivalencia: ${pruebas.length - malas.length} de ${pruebas.length} escenas dentro de ${TOL} Å (${bitABit} idénticas bit a bit; diferencia máxima ${difMax.toExponential(2)} Å).`);
malas.slice(0, 10).forEach((p) => console.log('DISTINTA:', JSON.stringify(p)));
res.equivalencia = { escenas: pruebas.length, dentroDeTolerancia: pruebas.length - malas.length, bitABit, difMaxA: difMax, toleranciaA: TOL };

/* ---------- 2) tiempo por cuadro: JS optimizado vs. WASM ---------- */
res.rendimiento = [];
for (const [nombre, crear] of ESCENAS_RENDIMIENTO) {
  const mj = crear(), mw = crear();
  const cuadros = nombre.includes('C80') ? 150 : 400;
  medirCuadros(mj, JS, 60); medirCuadros(mw, relajarWasm, 60); // calentar
  const j = [], w = [];
  for (let r = 0; r < 5; r++) { j.push(medirCuadros(mj, JS, cuadros)); w.push(medirCuadros(mw, relajarWasm, cuadros)); }
  const med = (L, k) => L.map((x) => x[k]).sort((x, y) => x - y)[2];
  const fila = { escena: nombre, jsMs: +med(j, 'mediana').toFixed(4), wasmMs: +med(w, 'mediana').toFixed(4),
    jsP95Ms: +med(j, 'p95').toFixed(4), wasmP95Ms: +med(w, 'p95').toFixed(4) };
  fila.ganancia = `${Math.round((1 - fila.wasmMs / fila.jsMs) * 100)} %`;
  res.rendimiento.push(fila);
  console.log(JSON.stringify(fila));
}
if (arg.salida) fs.writeFileSync(arg.salida, JSON.stringify(res, null, 2));
process.exitCode = malas.length ? 1 : 0;
