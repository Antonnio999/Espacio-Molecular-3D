// Modelo de choques (sin three.js, para poder probarlo): partículas que rebotan en una caja y reaccionan si chocan
// “con suficiente fuerza” (una probabilidad que crece con la temperatura y con el catalizador). Se calcula entera
// de una vez, con azar repetible: así el reproductor puede pausar, retroceder y comparar.
export const CAJA = { x0: -5.6, x1: 5.6, y0: -3, y1: 2.6 };
export const DURA = 16;      // segundos que dura la mezcla
export const PASO = 1 / 30;  // cada cuánto se guarda una foto
export const RADIO = 0.24;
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
    while (intentos < 200 && (enSolido(x, y) || q.some((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < 4 * RADIO * RADIO)));
    const a = azar() * Math.PI * 2, v = T.v * (0.7 + 0.6 * azar());
    q.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, e: solido || i % 2 === 0 ? 0 : 1 });
  }
  const pasos = Math.round(DURA / PASO), fotos = [];
  let choques = 0, efectivos = 0;
  const foto = () => {
    const pos = new Float32Array(n * 2), est = new Uint8Array(n);
    q.forEach((o, i) => { pos[2 * i] = o.x; pos[2 * i + 1] = o.y; est[i] = o.e; });
    fotos.push({ pos, est, productos: efectivos, choques, vivos: vivo ? vivo.slice() : null });
  };
  foto();
  for (let s = 0; s < pasos; s++) {
    q.forEach((o) => {
      if (o.e === 3) return;
      o.x += o.vx * PASO; o.y += o.vy * PASO;
      if (o.x < CAJA.x0 + RADIO && o.vx < 0) o.vx = -o.vx;
      if (o.x > CAJA.x1 - RADIO && o.vx > 0) o.vx = -o.vx;
      if (o.y < CAJA.y0 + RADIO && o.vy < 0) o.vy = -o.vy;
      if (o.y > CAJA.y1 - RADIO && o.vy > 0) o.vy = -o.vy;
      if (!solido) return;
      for (let k = 0; k < solido.length; k++) {
        if (!vivo[k]) continue;
        const c = solido[k], dx = o.x - c.x, dy = o.y - c.y, m = LADO / 2 + RADIO;
        if (Math.abs(dx) >= m || Math.abs(dy) >= m || !expuesto(solido, vivo, k)) continue;
        if (Math.abs(dx) > Math.abs(dy)) o.vx = Math.sign(dx || 1) * Math.abs(o.vx); else o.vy = Math.sign(dy || 1) * Math.abs(o.vy);
        if (o.e === 0) {
          choques++;
          if (azar() < p) { o.e = 2; vivo[k] = false; efectivos++; }
        }
        break;
      }
    });
    for (let i = 0; i < n; i++) {
      const a = q[i];
      if (a.e === 3) continue;
      for (let j = i + 1; j < n; j++) {
        const b = q[j];
        if (b.e === 3) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 >= 4 * RADIO * RADIO || d2 === 0) continue;
        const d = Math.sqrt(d2), ux = dx / d, uy = dy / d;
        const v = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
        if (v >= 0) continue; // ya se están separando
        a.vx += v * ux; a.vy += v * uy; b.vx -= v * ux; b.vy -= v * uy;
        if (a.e + b.e === 1) { // una A y una B
          choques++;
          if (azar() < p) { a.e = 2; b.e = 3; efectivos++; }
        }
      }
    }
    foto();
  }
  return { n, fotos, p, maximo: solido ? 40 : n / 2 };
}
// cuántos productos hay en el segundo t
export const productosEn = (sim, t) => sim.fotos[Math.min(sim.fotos.length - 1, Math.round(t / PASO))].productos;
