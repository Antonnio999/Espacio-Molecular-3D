// Escenas de prueba para la relajación (las usan relajar.mjs y relajar-wasm.mjs). Solo para pruebas.
import { THREE, mundoNuevo, azar } from './sin-navegador.mjs';

const V = THREE.Vector3;

// La de las mediciones (tools/medir.mjs): 12 moléculas medianas en el Laboratorio libre.
export const LAB = ['glucosa', 'glucosa', 'glucosa', 'glucosa', 'adenina', 'adenina', 'glicerol', 'glicerol', 'benceno', 'benceno', 'butirico', 'alanina']
  .map((k, i) => [k, ((i % 4) - 1.5) * 7, (Math.floor(i / 4) - 1) * 6, 0]);

/** Mundo con moléculas de la biblioteca, todas despiertas y (si `desorden`) con los átomos movidos al azar. */
export function armar(escena, semilla, desorden) {
  const m = mundoNuevo();
  for (const [k, x, y, z] of escena) m.agregarMolecula(k, new V(x, y, z), { relajar: true });
  return desordenar(m, semilla, desorden);
}
/** Cadena de carbonos CₙH₂ₙ₊₂ (una sola molécula grande), en zigzag aproximado. */
export function cadena(n, semilla, desorden) {
  const m = mundoNuevo();
  const C = [];
  for (let i = 0; i < n; i++) C.push(m.agregarAtomo('C', new V(i * 1.27, (i % 2) * 0.88, 0)));
  for (let i = 1; i < n; i++) m.crearEnlace(C[i - 1], C[i]);
  C.forEach((c, i) => {
    const h = [new V(0, 0, 1.05), new V(0, 0, -1.05)];
    if (i === 0) h.push(new V(-1.05, 0, 0));
    if (i === n - 1) h.push(new V(1.05, 0, 0));
    h.forEach((d) => m.crearEnlace(c, m.agregarAtomo('H', c.p.clone().add(d))));
  });
  return desordenar(m, semilla, desorden);
}
function desordenar(m, semilla, desorden) {
  m.compDe(m.atomos[0]);
  const r = azar(semilla);
  if (desorden) for (const a of m.atomos) a.p.set(a.p.x + (r() - 0.5) * desorden, a.p.y + (r() - 0.5) * desorden, a.p.z + (r() - 0.5) * desorden);
  for (const c of m.comps) c.dormido = false;
  return m;
}

/** Corre `cuadros` cuadros como Mundo.actualizar (14 pasos por molécula despierta). Devuelve una foto por cuadro. */
export function correr(m, relajar, cuadros, semillaAzar) {
  const azarOriginal = Math.random;
  Math.random = azar(semillaAzar); // la relajación usa Math.random en un caso raro: misma serie en las dos versiones
  const fotos = [];
  try {
    for (let k = 0; k < cuadros; k++) {
      for (const c of m.comps) if (!c.dormido && !c.fijo) relajar.call(m, c, 14);
      const p = new Float64Array(m.atomos.length * 3);
      m.atomos.forEach((a, i) => { p[3 * i] = a.p.x; p[3 * i + 1] = a.p.y; p[3 * i + 2] = a.p.z; });
      fotos.push({ p, dormidos: m.comps.map((c) => c.dormido).join('') });
    }
  } finally { Math.random = azarOriginal; }
  return fotos;
}

/** Escenas para medir el tiempo por cuadro (todas las moléculas despiertas). */
export const ESCENAS_RENDIMIENTO = [
  ['Laboratorio de la medición (12 moléculas, 205 átomos)', () => armar(LAB, 1, 0)],
  ['Glucosa sola (24 átomos)', () => armar([['glucosa', 0, 0, 0]], 1, 0)],
  ['Cadena C40H82 (122 átomos, una molécula)', () => cadena(40, 1, 0)],
  ['Cadena C80H162 (242 átomos, una molécula)', () => cadena(80, 1, 0)],
];

/** Tiempo por cuadro (mediana y p95, en ms) de `cuadros` cuadros con todas las moléculas despiertas. */
export function medirCuadros(m, relajar, cuadros) {
  const t = [];
  for (let k = 0; k < cuadros; k++) {
    for (const c of m.comps) c.dormido = false;
    const t0 = performance.now();
    for (const c of m.comps) if (!c.fijo) relajar.call(m, c, 14);
    t.push(performance.now() - t0);
  }
  t.sort((x, y) => x - y);
  return { mediana: t[t.length >> 1], p95: t[Math.floor(t.length * 0.95)] };
}
