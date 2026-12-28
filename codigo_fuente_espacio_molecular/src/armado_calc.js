// Lo armado a mano en el Laboratorio, en los menos bytes posibles, para que viaje en el enlace y en el QR de «Compartir» (1.6.0). Puro: sin página
// ni three.js. Lo revisa tools/pruebas/armado.mjs. El enlace que lo lleva se arma en estado_calc.js.
//
// Los átomos se recorren por sus enlaces, desde el primero de cada molécula, y de cada uno se escribe solo cuánto se corre respecto del átomo al que
// está unido: son números chicos. Los bits van seguidos, sin separar por bytes. Un QR impreso debe servir en muchos años: este orden NO se cambia (para
// otro formato se usa otro número de bloque en estado_calc.js):
//
//   ¿cambió la vista? 1 → representación (2) y qué se muestra (7, en el orden de VER)
//   ¿hay algo especial? 1 → un bit por cada cosa de ESPECIAL; solo si está en 1 se escribe después ese dato en cada átomo o enlace
//   cuántos átomos · tres anchos (3 bits cada uno): lugar del primer átomo de cada molécula, paso hacia un H, paso hacia otro elemento
//   por átomo: elemento · a cuál se une (cuántos se devuelve por el camino; devolverse entero es empezar otra molécula) · orden del enlace · lugar
//   cuántos enlaces quedan, los que cierran anillos: los dos átomos y el orden
//
// Lo que llega en un enlace viene de afuera: leerArmado() revisa todo y, si algo no calza, devuelve null.
import { ELEMENTOS } from './data/elementos.js';

export const REPS = ['kit', 'compacto', 'varillas', 'lewis'], VER = ['simbolos', 'nombres', 'polaridad', 'electrones', 'auto', 'rotulos', 'fuerza'];
export const VISTA = Object.freeze({ rep: 'kit', ver: Object.freeze({ simbolos: true, nombres: false, polaridad: false, electrones: false, auto: true, rotulos: false, fuerza: false }) }); // como parte el Laboratorio
const ESPECIAL = ['mueve', 'carga', 'fijo', 'ion', 'red'];
export const MAX_ATOMOS = 200;
export const ATOMOS_QR = 30; // lo que se le dice a la persona: átomos que caben con holgura en el código más denso que se dibuja, junto con la cámara
export const POR_LUGAR = 64, POR_PASO = 220; // partes de Å: 0,016 para dónde está cada molécula; 0,0045 dentro de ella (el ángulo H–O–H cambia menos de 0,4°)
const LEJOS = 64; // Å desde el centro, el mismo tope de la cámara
const ANCHO_LUGAR = 7, ANCHO_PASO = 9; // bits del ancho más chico; se escribe cuántos más hacen falta (0 a 7)
const COMUNES = ['C', 'O', 'N']; // el H lleva 1 bit; estos, 3; el resto, 10

const Z = new Map(ELEMENTOS.map((e) => [e.s, e.z])), SIMBOLO = ELEMENTOS.map((e) => e.s);
const entre = (x, a, b) => Math.min(b, Math.max(a, x)), numero = (x) => (Number.isFinite(x) ? x : 0);
const largoDe = (n) => 32 - Math.clz32(n); // cuántos bits ocupa
const anchoDe = (l, minimo) => entre(Math.max(0, ...l.map((x) => largoDe(Math.abs(x)) + 1)) - minimo, 0, 7);

/**
 * armado: { atomos: [{ s, p: [x, y, z], qx, f, m }], enlaces: [[i, j, orden, 'cov' | 'ion', red]], rep, ver }
 *   qx: carga propia · f: fijo en su lugar · m: todavía se está acomodando. Devuelve los bytes, o null si no hay nada o son demasiados
 */
export function escribirArmado(d) {
  const A = d && d.atomos, n = A ? A.length : 0;
  if (!n || n > MAX_ATOMOS || !A.every((a) => Z.has(a.s))) return null;
  const vecinos = A.map(() => []); d.enlaces.forEach((e, k) => { vecinos[e[0]].push([e[1], k]); vecinos[e[1]].push([e[0], k]); });
  // el recorrido: { i, de, sube, k } · de: a cuál se une (−1 si empieza una molécula) · k: por qué enlace
  const orden = [], puesto = new Map(), usados = new Set(), lugar = A.map((a) => a.p.map((x) => entre(numero(x), -LEJOS, LEJOS))), sale = [];
  let corre = [0, 0, 0]; // lo que se movió la molécula entera al redondear su primer átomo: todos los demás se corren lo mismo y la forma no cambia
  const pon = (i, de, sube, k) => { // el lugar se cuenta desde donde quedó escrito el anterior: los redondeos no se suman
    const base = de < 0 ? [0, 0, 0] : sale[de], parte = de < 0 ? POR_LUGAR : POR_PASO, paso = lugar[i].map((x, c) => Math.round((x + (de < 0 ? 0 : corre[c]) - base[c]) * parte));
    if (de < 0) corre = paso.map((x, c) => x / parte - lugar[i][c]);
    puesto.set(i, orden.length); sale[i] = paso.map((x, c) => base[c] + x / parte); orden.push({ i, de, sube, k, paso });
  };
  for (let r = 0; r < n; r++) {
    if (puesto.has(r)) continue;
    const camino = [r]; let sube = 0; pon(r, -1, 0, -1);
    while (camino.length) {
      const de = camino[camino.length - 1], v = vecinos[de].find(([x]) => !puesto.has(x));
      if (!v) { camino.pop(); sube++; continue; }
      pon(v[0], de, sube, v[1]); usados.add(v[1]); camino.push(v[0]); sube = 0;
    }
  }
  const cierran = d.enlaces.filter((_, k) => !usados.has(k));
  const lugares = [], pasosH = [], pasos = []; for (const o of orden) (o.de < 0 ? lugares : A[o.i].s === 'H' ? pasosH : pasos).push(...o.paso);

  const bits = [], b = (v, ancho) => { for (let i = ancho - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  const cuantos = (x) => { const l = largoDe(x); b(0, l - 1); b(x, l); }; // 1 → 1 bit, 2 y 3 → 3 bits, 4 a 7 → 5 bits…
  const conSigno = (x, ancho) => { const tope = 2 ** (ancho - 1) - 1; b(entre(x, -tope, tope) & (2 ** ancho - 1), ancho); };
  const cuanto = (o) => { if (o === 1) b(0, 1); else b(o === 2 ? 2 : 3, 2); };
  const vista = { rep: d.rep || VISTA.rep, ver: { ...VISTA.ver, ...d.ver } }, otra = vista.rep !== VISTA.rep || VER.some((k) => !!vista.ver[k] !== VISTA.ver[k]);
  b(otra ? 1 : 0, 1); if (otra) { b(Math.max(0, REPS.indexOf(vista.rep)), 2); for (const k of VER) b(vista.ver[k] ? 1 : 0, 1); }
  const hay = { mueve: A.some((a) => a.m), carga: A.some((a) => a.qx), fijo: A.some((a) => a.f), ion: d.enlaces.some((e) => e[3] === 'ion'), red: d.enlaces.some((e) => e[4]) }, raro = ESPECIAL.some((k) => hay[k]);
  b(raro ? 1 : 0, 1); if (raro) for (const k of ESPECIAL) b(hay[k] ? 1 : 0, 1);
  cuantos(n);
  const aL = anchoDe(lugares, ANCHO_LUGAR), aH = anchoDe(pasosH, ANCHO_PASO), aP = anchoDe(pasos, ANCHO_PASO); b(aL, 3); b(aH, 3); b(aP, 3);
  const enlace = (e) => { cuanto(e[2]); if (hay.ion) b(e[3] === 'ion' ? 1 : 0, 1); if (hay.red) b(e[4] ? 1 : 0, 1); };
  let hondo = 0;
  for (const o of orden) {
    const a = A[o.i], c = COMUNES.indexOf(a.s);
    if (a.s === 'H') b(0, 1); else if (c >= 0) b(4 + c, 3); else { b(7, 3); b(Z.get(a.s), 7); }
    if (o.de < 0) { b(0, hondo); hondo = 1; } else { b(0, o.sube); b(1, 1); hondo += 1 - o.sube; enlace(d.enlaces[o.k]); }
    const ancho = o.de < 0 ? ANCHO_LUGAR + aL : ANCHO_PASO + (a.s === 'H' ? aH : aP); for (const x of o.paso) conSigno(x, ancho);
    if (hay.mueve && o.de < 0) b(a.m ? 1 : 0, 1);
    if (hay.carga) { b(a.qx ? 1 : 0, 1); if (a.qx) conSigno(a.qx, 4); }
    if (hay.fijo) b(a.f ? 1 : 0, 1);
  }
  cuantos(cierran.length + 1);
  for (const e of cierran) { const q = largoDe(n - 1); b(puesto.get(e[0]), q); b(puesto.get(e[1]), q); enlace(e); }
  const r = []; for (let i = 0; i < bits.length; i += 8) { let x = 0; for (let k = 0; k < 8; k++) x = (x << 1) | (bits[i + k] || 0); r.push(x); }
  return r;
}

/** De los bytes a lo armado, con los átomos en el orden del recorrido. null si está cortado, le sobra algo o trae algo imposible. Nunca lanza */
export function leerArmado(bytes) {
  const total = bytes.length * 8; let en = 0, mal = false;
  const b = (ancho) => { let v = 0; for (let i = 0; i < ancho; i++, en++) { if (en >= total) { mal = true; return 0; } v = (v << 1) | ((bytes[en >> 3] >> (7 - (en & 7))) & 1); } return v; };
  const cuantos = () => { let ceros = 0; while (!mal && !b(1)) if (++ceros > 12) mal = true; return mal ? 0 : (1 << ceros) | b(ceros); };
  const conSigno = (ancho) => { const v = b(ancho), medio = 2 ** (ancho - 1); if (v === medio) mal = true; return v > medio ? v - 2 * medio : v; };
  const cuanto = () => (b(1) ? 2 + b(1) : 1);
  const d = { atomos: [], enlaces: [], rep: VISTA.rep, ver: { ...VISTA.ver } };
  if (b(1)) { d.rep = REPS[b(2)]; for (const k of VER) d.ver[k] = !!b(1); }
  const hay = {}, raro = b(1); for (const k of ESPECIAL) hay[k] = raro ? b(1) : 0;
  const n = cuantos(); if (mal || n > MAX_ATOMOS) return null;
  const aL = ANCHO_LUGAR + b(3), aH = ANCHO_PASO + b(3), aP = ANCHO_PASO + b(3);
  const enlace = (i, j) => { const o = cuanto(), ion = hay.ion ? b(1) : 0, red = hay.red ? b(1) : 0; d.enlaces.push([i, j, o, ion ? 'ion' : 'cov', red]); };
  let camino = [], mueve = 0;
  for (let i = 0; i < n && !mal; i++) {
    const s = !b(1) ? 'H' : [...COMUNES, null][b(2)] || SIMBOLO[b(7) - 1]; if (!s) return null;
    let sube = 0; while (sube < camino.length && !mal && !b(1)) sube++;
    camino = camino.slice(0, camino.length - sube);
    const de = camino.length ? camino[camino.length - 1] : -1; if (de >= 0) enlace(de, i);
    const base = de < 0 ? [0, 0, 0] : d.atomos[de].p, parte = de < 0 ? POR_LUGAR : POR_PASO, ancho = de < 0 ? aL : s === 'H' ? aH : aP;
    const p = base.map((x) => x + conSigno(ancho) / parte); if (p.some((x) => Math.abs(x) > LEJOS + 1)) return null;
    if (de < 0) mueve = hay.mueve ? b(1) : 0;
    const qx = hay.carga && b(1) ? conSigno(4) : 0, f = hay.fijo ? b(1) : 0;
    d.atomos.push({ s, p, qx, f, m: mueve }); camino.push(i);
  }
  const quedan = cuantos() - 1, q = largoDe(n - 1), van = new Set(d.enlaces.map(([i, j]) => i * n + j));
  if (mal || quedan > n * 6) return null;
  for (let k = 0; k < quedan && !mal; k++) {
    const i = b(q), j = b(q), par = Math.min(i, j) * n + Math.max(i, j);
    if (mal || i >= n || j >= n || i === j || van.has(par)) return null; // un átomo consigo mismo o dos veces el mismo par
    van.add(par); enlace(i, j);
  }
  if (mal || total - en >= 8) return null;
  while (en < total) if (b(1)) return null; // el relleno va en ceros
  return d;
}
