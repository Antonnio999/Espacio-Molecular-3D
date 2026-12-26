// Modelo de choques (sin three.js, para poder probarlo): partículas que rebotan en una caja y entre ellas (choques3d_calc.js) y reaccionan si chocan
// “con suficiente fuerza” (una probabilidad que crece con la temperatura y con el catalizador). Se calcula entera
// de una vez, con azar repetible: así el reproductor puede pausar, retroceder y comparar.
import { crearChoques } from '../../choques3d_calc.js';

export const CAJA = { x0: -5.6, x1: 5.6, y0: -3, y1: 2.6 };
export const DURA = 16;      // segundos que dura la mezcla
export const PASO = 1 / 30;  // cada cuánto se guarda una foto
export const RADIO = 0.24;
export const UNION = 0.65;   // en el producto, cada una queda a 0,65 radios del centro
const SOLA = [[0, 0, 0, RADIO]], PAR = [[-UNION * RADIO, 0, 0, RADIO], [UNION * RADIO, 0, 0, RADIO]];
const TEMP = { fria: { v: 1.2, p: 0.12 }, templada: { v: 2.1, p: 0.3 }, caliente: { v: 3.3, p: 0.62 } };

// estados: 0 = partícula A, 1 = partícula B, 2 = producto, 3 = ya no está
function sorteo(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// el sólido es una cuadrícula de 8 × 8 cubitos: entero, en 4 trozos o en 16 trocitos (molido)
export const LADO = 0.42;
export function cubos(trozos) {
  const porFila = Math.sqrt(trozos), n = 8 / porFila;
  // los huecos son más anchos que una partícula: por ahí también pueden entrar a chocar
  const [hx, hy] = trozos === 1 ? [0, 0] : trozos === 4 ? [1.2, 0.9] : [1.1, 0.66];
  const ancho = 8 * LADO + (porFila - 1) * hx, alto = 8 * LADO + (porFila - 1) * hy;
  const L = [];
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    L.push({ i, j, x: 0.6 - ancho / 2 + (i + 0.5) * LADO + Math.floor(i / n) * hx, y: -0.2 - alto / 2 + (j + 0.5) * LADO + Math.floor(j / n) * hy, bloque: `${Math.floor(i / n)},${Math.floor(j / n)}` });
  }
  return L;
}
// un cubito se puede alcanzar si tiene alguna cara sin vecino en su mismo trozo
function expuesto(L, vivo, k) {
  const c = L[k];
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([di, dj]) => {
    const i = c.i + di, j = c.j + dj;
    if (i < 0 || i > 7 || j < 0 || j > 7) return true;
    const o = j * 8 + i;
    return L[o].bloque !== c.bloque || !vivo[o];
  });
}
export const superficie = (trozos) => { const L = cubos(trozos), v = L.map(() => true); return L.filter((_, k) => expuesto(L, v, k)).length; };

export function simular({ tipo = 'gas', temp = 'templada', muchas = true, catalizador = false, trozos = 1, semilla = 7 } = {}) {
  const azar = sorteo(semilla), T = TEMP[temp];
  const p = Math.min(1, T.p * (catalizador ? 2.6 : 1));
  const solido = tipo === 'solido' ? cubos(trozos) : null;
  const vivo = solido ? solido.map(() => true) : null;
  const n = solido ? 40 : muchas ? 40 : 20;
  const enSolido = (x, y) => !!solido && solido.some((c) => Math.abs(x - c.x) < LADO / 2 + RADIO && Math.abs(y - c.y) < LADO / 2 + RADIO);
  const q = [];
  for (let i = 0; i < n; i++) {
    let x, y, intentos = 0;
    do { x = CAJA.x0 + RADIO + azar() * (CAJA.x1 - CAJA.x0 - 2 * RADIO); y = CAJA.y0 + RADIO + azar() * (CAJA.y1 - CAJA.y0 - 2 * RADIO); intentos++; }
    while (intentos < 200 && (enSolido(x, y) || q.some((o) => (o.p.x - x) ** 2 + (o.p.y - y) ** 2 < 4 * RADIO * RADIO)));
    const a = azar() * Math.PI * 2, v = T.v * (0.7 + 0.6 * azar());
    q.push({ p: { x, y, z: 0 }, v: { x: Math.cos(a) * v, y: Math.sin(a) * v, z: 0 }, m: 1, bolas: SOLA, fuera: false, e: solido || i % 2 === 0 ? 0 : 1 });
  }
  const mundo = crearChoques({ cuerpos: q, min: { x: CAJA.x0, y: CAJA.y0 }, max: { x: CAJA.x1, y: CAJA.y1 } });
  const pasos = Math.round(DURA / PASO), fotos = [];
  let choques = 0, efectivos = 0;
  const foto = () => {
    const pos = new Float32Array(n * 2), est = new Uint8Array(n);
    q.forEach((o, i) => { pos[2 * i] = o.p.x; pos[2 * i + 1] = o.p.y; est[i] = o.e; });
    fotos.push({ pos, est, productos: efectivos, choques, vivos: vivo ? vivo.slice() : null });
  };
  foto();
  for (let s = 0; s < pasos; s++) {
    mundo.avanzar(PASO, null, (a, b) => {
      if (solido || a.e + b.e !== 1) return; // solo cuenta una A con una B
      choques++;
      if (azar() < p) { a.e = 2; a.bolas = PAR; a.p.x = (a.p.x + b.p.x) / 2; a.p.y = (a.p.y + b.p.y) / 2; b.e = 3; b.fuera = true; efectivos++; } // quedan unidas donde chocaron
    });
    if (solido) q.forEach((o) => {
      for (const [bx] of o.bolas) for (let k = 0; k < solido.length; k++) {
        if (!vivo[k]) continue;
        const c = solido[k], dx = o.p.x + bx - c.x, dy = o.p.y - c.y, m = LADO / 2 + RADIO, hx = m - Math.abs(dx), hy = m - Math.abs(dy);
        if (hx <= 0 || hy <= 0 || !expuesto(solido, vivo, k)) continue;
        // rebota en la cara por donde entró y vuelve a quedar afuera
        if (hx < hy) { o.v.x = Math.sign(dx || 1) * Math.abs(o.v.x); o.p.x += Math.sign(dx || 1) * hx; } else { o.v.y = Math.sign(dy || 1) * Math.abs(o.v.y); o.p.y += Math.sign(dy || 1) * hy; }
        if (o.e === 0) {
          choques++;
          if (azar() < p) { o.e = 2; o.bolas = PAR; vivo[k] = false; efectivos++; }
        }
        break;
      }
    });
    if (efectivos) mundo.acomodar(8); // lo recién unido es más ancho: sus vecinas le hacen lugar
    foto();
  }
  return { n, fotos, p, maximo: solido ? 40 : n / 2 };
}
// cuántos productos hay en el segundo t
export const productosEn = (sim, t) => sim.fotos[Math.min(sim.fotos.length - 1, Math.round(t / PASO))].productos;
