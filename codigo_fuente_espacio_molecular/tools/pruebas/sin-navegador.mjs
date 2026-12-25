// Carga el código real de src/ en Node, sin navegador, para probar los cálculos (no dibuja nada).
// Pone solo lo mínimo que los módulos leen al cargarse: window, screen, matchMedia y un lienzo 2D que no hace nada.
// Solo para pruebas: no forma parte de la app.
const lienzo2d = new Proxy({}, {
  get: (t, k) => {
    if (k === 'measureText') return () => ({ width: 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
    if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
    if (k === 'canvas') return { width: 64, height: 64 };
    if (typeof k !== 'string') return undefined;
    return k in t ? t[k] : () => {};
  },
  set: (t, k, v) => { t[k] = v; return true; },
});
globalThis.window = globalThis;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.screen = { width: 1920, height: 1080 };
globalThis.document = {
  createElement: (tag) => (tag === 'canvas'
    ? { width: 64, height: 64, style: {}, getContext: (t) => (t === '2d' ? lienzo2d : null) }
    : { style: {}, classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, append() {}, setAttribute() {}, addEventListener() {} }),
  fonts: { ready: Promise.resolve() },
};

export const THREE = await import('three');
export const { Mundo } = await import('../../src/mundo.js');
export const quimica = await import('../../src/quimica.js');

/** Un mundo vacío del laboratorio (sin escena real). */
export function mundoNuevo() {
  return new Mundo({ scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() });
}

/** Números al azar repetibles (mulberry32): la misma semilla da siempre la misma serie. */
export function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
