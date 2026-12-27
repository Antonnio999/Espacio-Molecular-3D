// Choques entre esferas (1.4.1): partículas que se mueven dentro de una caja, rebotan entre ellas y en las paredes, y no se meten unas en
// otras. Cálculo puro (sin THREE ni documento): sirve cualquier objeto con x, y, z. Se prueba en Node (tools/pruebas/choques3d.mjs).
//
// Una partícula («cuerpo») es una esfera o varias pegadas (una molécula). En cada paso corto:
//   1. todos avanzan (y las moléculas giran);
//   2. se buscan los que están cerca, ordenados a lo largo de un eje: no se comparan todos con todos;
//   3. los que se tocan se separan —el liviano se corre más que el pesado— y rebotan conservando el impulso. Se repite unas pocas veces.
//      De los que no se tocan se anota el espacio que les queda: no se vuelven a mirar hasta que se hayan movido lo bastante como para tocarse.

const PASO = 1 / 60, MAS = 4, MARGEN = 1e-6; // pasos de a lo más 1/60 s; en un computador lento, no más de 4 por cuadro

/** cuerpo: { p, v, m, bolas: [[x, y, z, radio]…], k: tamaño, q: giro (o null), w: velocidad de giro, rebote, min, max: caja propia, fuera } */
export function crearChoques({ cuerpos, min, max, rebote = 1, vueltas = 6, freno = 0 }) {
  const fichas = cuerpos.map((c, i) => {
    const f = { c, i, n: 0, bolas: null, off: null, r: null, R: 0, im: 0, ii: 0, k: NaN, izq: 0, anda: 0, pared: 0 }; // anda: lo más que la pueden haber corrido los empujones de este paso · pared: hasta cuánto puede andar sin tocar una
    return f;
  });
  const orden = fichas.slice(), pares = [], libre = []; // libre: por cada par, cuánto pueden andar entre los dos sin tocarse
  let hueco = 0; // espacio libre que encontró la última revisión
  const lados = [min, max], EJES = ['x', 'y', 'z'];

  function medir(f) { // el tamaño puede cambiar (una molécula que aparece de a poco)
    const c = f.c, k = c.k ?? 1;
    f.im = c.fijo ? 0 : 1 / (c.m || 1);
    if (f.bolas !== c.bolas) { f.bolas = c.bolas; f.n = c.bolas.length; f.off = new Float64Array(3 * f.n); f.r = new Float64Array(f.n); f.k = NaN; } // se unió con otra: cambia de forma
    if (f.k === k) return;
    f.k = k; f.R = 0;
    let vol = 0, giro = 0;
    c.bolas.forEach(([x, y, z, r], j) => {
      const d2 = (x * x + y * y + z * z) * k * k, rr = r * k, w = rr ** 3;
      f.r[j] = rr; f.R = Math.max(f.R, Math.sqrt(d2) + rr); vol += w; giro += w * (d2 * 2 / 3 + 0.4 * rr * rr);
    });
    f.ii = c.fijo || !c.q || f.n < 2 ? 0 : vol / ((c.m || 1) * giro);
  }
  function girar(f) { // dónde queda cada esfera de la molécula, desde su centro
    const { c, off } = f, k = f.k, q = c.q;
    for (let j = 0; j < f.n; j++) {
      const b = c.bolas[j]; let x = b[0] * k, y = b[1] * k, z = b[2] * k;
      if (q) {
        const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
        const X = x + q.w * tx + q.y * tz - q.z * ty, Y = y + q.w * ty + q.z * tx - q.x * tz, Z = z + q.w * tz + q.x * ty - q.y * tx;
        x = X; y = Y; z = Z;
      }
      off[3 * j] = x; off[3 * j + 1] = y; off[3 * j + 2] = z;
    }
  }
  // gira la molécula en (x, y, z), un ángulo chico alrededor de ejes de la escena
  function rotar(f, x, y, z) {
    const q = f.c.q, a = Math.hypot(x, y, z);
    if (!q || a < 1e-9) return;
    const h = Math.min(a, 0.3) / 2, s = Math.sin(h) / a, w = Math.cos(h); x *= s; y *= s; z *= s;
    const X = w * q.x + x * q.w + y * q.z - z * q.y, Y = w * q.y + y * q.w + z * q.x - x * q.z, Z = w * q.z + z * q.w + x * q.y - y * q.x, W = w * q.w - x * q.x - y * q.y - z * q.z;
    const n = 1 / Math.hypot(X, Y, Z, W);
    if (q.set) q.set(X * n, Y * n, Z * n, W * n); else { q.x = X * n; q.y = Y * n; q.z = Z * n; q.w = W * n; }
    girar(f);
  }
  // empuja un cuerpo `cuanto` hacia (nx, ny, nz), aplicado en su esfera j: lo corre y, si es una molécula, también la gira
  function empujar(f, j, nx, ny, nz, cuanto) {
    const p = f.c.p, o = f.off, x = o[3 * j], y = o[3 * j + 1], z = o[3 * j + 2];
    f.anda += Math.abs(cuanto) * (f.im + f.R * f.R * f.ii); // lo que se corre y, en el borde, lo que gira
    p.x += nx * cuanto * f.im; p.y += ny * cuanto * f.im; p.z += nz * cuanto * f.im;
    if (f.ii) { const g = cuanto * f.ii; rotar(f, (y * nz - z * ny) * g, (z * nx - x * nz) * g, (x * ny - y * nx) * g); }
  }
  // cuánto cuesta moverlo empujándolo ahí
  function blando(f, j, nx, ny, nz) {
    if (!f.ii) return f.im;
    const o = f.off, x = o[3 * j], y = o[3 * j + 1], z = o[3 * j + 2];
    return f.im + ((y * nz - z * ny) ** 2 + (z * nx - x * nz) ** 2 + (x * ny - y * nx) ** 2) * f.ii;
  }
  // velocidad de ese punto en la dirección dada
  function rapidez(f, j, nx, ny, nz) {
    const v = f.c.v, w = f.c.w; let s = v.x * nx + v.y * ny + v.z * nz;
    if (f.ii && w) { const o = f.off, x = o[3 * j], y = o[3 * j + 1], z = o[3 * j + 2]; s += w.x * (y * nz - z * ny) + w.y * (z * nx - x * nz) + w.z * (x * ny - y * nx); }
    return s;
  }
  function golpear(f, j, nx, ny, nz, J) {
    const v = f.c.v, w = f.c.w; v.x += nx * J * f.im; v.y += ny * J * f.im; v.z += nz * J * f.im;
    if (f.ii && w) { const o = f.off, x = o[3 * j], y = o[3 * j + 1], z = o[3 * j + 2], g = J * f.ii; w.x += (y * nz - z * ny) * g; w.y += (z * nx - x * nz) * g; w.z += (x * ny - y * nx) * g; }
  }
  const elastico = (c) => c.rebote ?? rebote;

  function entreDos(a, b, alChocar) {
    const pa = a.c.p, pb = b.c.p; let peor = 0;
    hueco = 0;
    if (a.c.fuera || b.c.fuera) return 0;
    const lejos2 = (pa.x - pb.x) ** 2 + (pa.y - pb.y) ** 2 + (pa.z - pb.z) ** 2;
    if (lejos2 >= (a.R + b.R) ** 2) { hueco = Math.sqrt(lejos2) - a.R - b.R; return 0; }
    let cabe = Infinity;
    for (let i = 0; i < a.n; i++) for (let j = 0; j < b.n; j++) {
      let x = pb.x + b.off[3 * j] - pa.x - a.off[3 * i], y = pb.y + b.off[3 * j + 1] - pa.y - a.off[3 * i + 1], z = pb.z + b.off[3 * j + 2] - pa.z - a.off[3 * i + 2];
      const s = a.r[i] + b.r[j], d2 = x * x + y * y + z * z;
      let d = Math.sqrt(d2);
      if (d2 >= s * s) { if (d - s < cabe) cabe = d - s; continue; }
      cabe = -1;
      if (d < 1e-6) { x = 0; y = (a.i + b.i) % 2 ? 1 : -1; z = 0; d = 0; } else { x /= d; y /= d; z /= d; } // justo encima: cualquier lado sirve
      const wa = blando(a, i, x, y, z), wb = blando(b, j, x, y, z), W = wa + wb;
      if (!W) continue;
      const v = rapidez(b, j, x, y, z) - rapidez(a, i, x, y, z);
      if (v < 0) { const J = -(1 + Math.min(elastico(a.c), elastico(b.c))) * v / W; golpear(a, i, x, y, z, -J); golpear(b, j, x, y, z, J); if (alChocar) { alChocar(a.c, b.c, -v); a.anda = b.anda = Infinity; } } // al reaccionar pueden cambiar de lugar: estas dos se revisan siempre
      const h = s - d, cuanto = h * 1.001 / W;
      empujar(a, i, x, y, z, -cuanto); empujar(b, j, x, y, z, cuanto);
      peor = Math.max(peor, h / Math.min(a.r[i], b.r[j]));
    }
    hueco = cabe;
    return peor;
  }
  function conParedes(f) {
    if (!f.im || f.anda < f.pared) return;
    let cabe = Infinity;
    for (let e = 0; e < 3; e++) for (let l = 0; l < 2; l++) {
      const eje = EJES[e], caja = (l ? f.c.max : f.c.min) || lados[l], tope = caja ? caja[eje] : undefined, s = l ? -1 : 1;
      if (tope === undefined) continue;
      const lejos = (f.c.p[eje] - tope) * s;
      if (lejos >= f.R) { cabe = Math.min(cabe, lejos - f.R); continue; }
      const nx = e === 0 ? s : 0, ny = e === 1 ? s : 0, nz = e === 2 ? s : 0;
      for (let j = 0; j < f.n; j++) {
        const h = f.r[j] - (f.c.p[eje] + f.off[3 * j + e] - tope) * s;
        if (h <= 0) { cabe = Math.min(cabe, -h); continue; }
        cabe = -1;
        const W = blando(f, j, nx, ny, nz), v = rapidez(f, j, nx, ny, nz);
        if (v < 0) golpear(f, j, nx, ny, nz, -(1 + elastico(f.c)) * v / W);
        empujar(f, j, nx, ny, nz, h / W);
      }
    }
    f.pared = f.anda + cabe - MARGEN;
  }
  function separar(veces, alChocar) {
    for (const f of fichas) { medir(f); girar(f); }
    // los que pueden tocarse: se ordenan por su borde izquierdo (casi no cambia de un paso a otro) y cada uno mira solo hasta su borde derecho
    const AIRE = 0.06;
    for (const f of fichas) { f.izq = f.c.fuera ? Infinity : f.c.p.x - f.R; f.anda = f.pared = 0; }
    for (let i = 1; i < orden.length; i++) { const f = orden[i], x = f.izq; let j = i - 1; while (j >= 0 && orden[j].izq > x) { orden[j + 1] = orden[j]; j--; } orden[j + 1] = f; }
    pares.length = libre.length = 0;
    for (let i = 0; i < orden.length; i++) {
      const a = orden[i]; if (a.c.fuera) break;
      const der = a.c.p.x + a.R + AIRE;
      for (let j = i + 1; j < orden.length; j++) {
        const b = orden[j]; if (b.izq > der) break;
        const s = a.R + b.R + AIRE, p = a.c.p, q = b.c.p;
        if (Math.abs(p.y - q.y) < s && Math.abs(p.z - q.z) < s && (a.im || b.im)) { pares.push(a, b); libre.push(0); }
      }
    }
    let peor = 0;
    for (let n = 0; n < veces; n++) {
      peor = 0;
      for (let i = 0; i < libre.length; i++) {
        const a = pares[2 * i], b = pares[2 * i + 1];
        if (a.anda + b.anda < libre[i]) continue;
        peor = Math.max(peor, entreDos(a, b, alChocar));
        libre[i] = a.anda + b.anda + hueco - MARGEN;
      }
      for (const f of fichas) if (!f.c.fuera) conParedes(f);
      if (peor < 0.004) break;
    }
    return peor;
  }
  function paso(dt, alChocar) {
    for (const f of fichas) {
      const { p, v, w, q, fuera, fijo } = f.c;
      if (fuera || fijo) continue;
      p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
      if (q && w) { medir(f); rotar(f, w.x * dt, w.y * dt, w.z * dt); if (freno) { const k = Math.exp(-freno * dt); w.x *= k; w.y *= k; w.z *= k; } }
    }
    return separar(vueltas, alChocar);
  }
  return {
    /** Avanza dt segundos. antes(h): lo que cambia las velocidades (gravedad, agitación), una vez por paso corto · alChocar(a, b, fuerza) */
    avanzar(dt, antes, alChocar) {
      const n = Math.max(1, Math.min(MAS, Math.ceil(dt / PASO - 1e-6))), h = Math.min(dt / n, PASO);
      for (let i = 0; i < n; i++) { if (antes) antes(h); paso(h, alChocar); }
    },
    /** Reparte a los que partieron encimados, sin mover el reloj. Devuelve cuánto quedan metidos */
    acomodar(veces = 200) { let peor = 1; for (let i = 0; i < veces && peor > 0.004; i++) peor = separar(4); return peor; },
  };
}

/** Lo más metida que está una esfera en otra de un cuerpo distinto, en radios de la más chica (0: ninguna se toca). A la fuerza: para las pruebas */
export function masMetida(cuerpos) {
  const L = [];
  cuerpos.forEach((c, i) => { if (!c.fuera) for (const [x, y, z, r] of c.bolas) {
    const k = c.k ?? 1, q = c.q || { x: 0, y: 0, z: 0, w: 1 }, tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
    L.push([i, c.p.x + k * (x + q.w * tx + q.y * tz - q.z * ty), c.p.y + k * (y + q.w * ty + q.z * tx - q.x * tz), c.p.z + k * (z + q.w * tz + q.x * ty - q.y * tx), r * k]);
  } });
  let peor = 0;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (a[0] === b[0]) continue;
    peor = Math.max(peor, (a[4] + b[4] - Math.hypot(a[1] - b[1], a[2] - b[2], a[3] - b[3])) / Math.min(a[4], b[4]));
  }
  return peor;
}
/** Para bolitas cuyo lugar lo decide otra cuenta (una corriente, un vaivén): las aparta un poco si se encimaron. lugares: objetos con x, y, z */
export function crearApartar(lugares, r, { min, max, fijos = [] } = {}) {
  const quieto = { x: 0, y: 0, z: 0 };
  const cuerpos = [...lugares.map((p) => ({ p, v: { ...quieto }, m: 1, bolas: [[0, 0, 0, r]] })), ...fijos.map((f) => Object.defineProperties(f, { v: { value: { ...quieto } }, fijo: { value: true } }))];
  const c = crearChoques({ cuerpos, min, max });
  return () => c.acomodar(1);
}
/** Azar repetible, para las escenas que parten siempre igual y para las pruebas */
export function azarDe(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
