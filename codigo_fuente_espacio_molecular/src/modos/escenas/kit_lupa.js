// Kit de 1.° medio (1.7.0) · La lupa: una ventana redonda con las partículas, sincronizada con la perilla. No decide cantidades: las lee del
// cálculo de la escena (receta = { antes: [[clave, cuántas], …], despues: […] }). Los mismos átomos parten como reactantes y terminan como productos.
// Hasta 60 moléculas (30 en el celular). Lo que no cabe se dice en el contador: nunca se borra en silencio.
// Lo que sale igual que entró viaja entero. La receta puede llevar marcas: { antes, despues } con [[clave, cuántas, 'sobra'], …] (aro y rótulo) y
// velo: true, que apaga lo que ya reaccionó y deja adelante lo marcado.
// Por turnos (1.7.0, reactor.js): receta.plan = { esc, fila, grupos, turnos } trae los lugares ya repartidos y cada molécula dice en qué turno reacciona
// (turno: 0, 1, …; null si se queda igual). Así k recorre la reacción de a una receta por vez, hacia adelante y hacia atrás.
import * as THREE from 'three';
import { matElemento, matColor, texTexto, estiloSimbolo, temaActual } from '../../graficos.js';
import { colorDe } from '../../quimica.js';
import { copias } from '../../piezas.js';
import { LIVIANO } from '../../dispositivo.js';
import { especie } from './reac_datos.js';
import { radioDe, enTramo } from './reac_comun.js';
import { fondoDe } from './kit_diorama.js';

export const TOPE_MOLECULAS = LIVIANO ? 30 : 60;

/** Cuántas de cada una se dibujan si no caben todas: se achican todos los grupos por igual, y ninguno desaparece. → { lista, sobran } */
export function queCabe(lista, tope = TOPE_MOLECULAS) {
  const total = lista.reduce((s, [, n]) => s + n, 0);
  if (total <= tope) return { lista: lista.map((x) => [...x]), sobran: 0 };
  const L = lista.map(([k, n]) => [k, Math.max(1, Math.floor((n * tope) / total))]);
  return { lista: L, sobran: total - L.reduce((s, [, n]) => s + n, 0) };
}
/** Lugares dentro de un círculo de radio 1, por filas, para n moléculas: [[x, y], …] y el espacio de cada una */
export function lugaresEn(n) {
  for (let filas = 2; filas < 12; filas++) {
    const alto = 1.72 / filas, L = [];
    for (let i = 0; i < filas; i++) {
      const y = 0.86 - alto * (i + 0.5), medio = Math.sqrt(Math.max(0, 1 - (Math.abs(y) + alto * 0.36) ** 2)) * 0.96, caben = Math.max(0, Math.floor((2 * medio) / (alto * 1.04)));
      for (let j = 0; j < caben; j++) L.push([(j - (caben - 1) / 2) * alto * 1.04, y]);
    }
    if (L.length >= n) {
      // las filas que sobran se reparten arriba y abajo: el grupo queda al centro
      const de = Math.floor((L.length - n) / 2); return { lugares: L.slice(de, de + n), espacio: alto };
    }
  }
  return { lugares: [], espacio: 0.1 };
}
// aro y rótulo de una partícula marcada: [fondo, letra]. Contrastan con el fondo de la lupa en los seis temas
export const MARCA = { claro: ['#A8480A', '#FFFFFF'], noche: ['#FFC247', '#1A1300'], pizarra: ['#FFD76A', '#1A1300'], papel: ['#8F3F06', '#FFFFFF'], contraste: ['#FFFF00', '#000000'], daltonismo: ['#A8480A', '#FFFFFF'] };
const ANCHOS = new Map();
/** Lo que ocupa una molécula a lo ancho, con el radio de sus átomos: [a la izquierda, a la derecha] de su centro */
export const anchoDe = (k) => {
  if (!ANCHOS.has(k)) { const at = especie(k).at, c = at.reduce((s, a) => s + a[1], 0) / at.length; ANCHOS.set(k, [Math.max(...at.map((a) => c - a[1] + radioDe(a[0]))), Math.max(...at.map((a) => a[1] - c + radioDe(a[0])))]); }
  return ANCHOS.get(k);
};
/** Reparte cada lista dentro de un vidrio de radio r, todas a la misma escala. Cada molécula ocupa lo que mide (el CO₂ es más ancho que el agua):
 *  no se enciman ni pisan el aro. → { esc, grupos: [{ at, en }, …] } */
export function acomodar(listas, r, suelta = false) { // suelta: una lista corta usa sus propias filas y se ve más grande
  const L = listas.map((l) => l.flatMap(([k, n]) => Array(n).fill(k))), total = Math.max(1, ...L.map((l) => l.length)), { lugares, espacio } = lugaresEn(total), de = (l) => (suelta ? lugaresEn(l.length).lugares : lugares.slice(Math.floor((total - l.length) / 2)).slice(0, l.length));
  const filas = L.map((l) => { const F = new Map(); de(l).forEach(([, y], i) => { if (!F.has(y)) F.set(y, []); F.get(y).push(l[i]); }); return [...F]; });
  const cuerda = (y) => 2 * r * (suelta ? 0.86 : 0.95) * Math.sqrt(Math.max(0.05, 1 - (Math.abs(y) + espacio * 0.36) ** 2)), suma = (f) => f.reduce((s, k) => s + anchoDe(k)[0] + anchoDe(k)[1], 0), AIRE = 0.02 * r;
  const tope = (espacio * r) / 2.1, limite = (F) => Math.min(...F.map(([y, f]) => (cuerda(y) - AIRE * (f.length - 1)) / suma(f)));
  // si una fila de moléculas anchas obliga a achicar todo, las anchas se reparten: cada una va a la fila donde más espacio sobra
  const repartidas = filas.map((F) => {
    if (limite(F) >= tope) return F;
    const N = F.map(([y, f]) => ({ y, cabe: f.length, f: [] })), todas = F.flatMap(([, f]) => f), orden = [...new Set(todas)].sort((a, b) => suma([b]) - suma([a]));
    for (const k of orden) for (let n = todas.filter((q) => q === k).length; n > 0; n--) N.filter((q) => q.f.length < q.cabe).sort((a, b) => (cuerda(b.y) - suma(b.f)) / (b.cabe - b.f.length) - (cuerda(a.y) - suma(a.f)) / (a.cabe - a.f.length))[0].f.push(k);
    const G = N.map((q) => [q.y, q.f]); return limite(G) > limite(F) ? G : F;
  });
  const esc = Math.min(tope, ...repartidas.map(limite));
  const grupos = repartidas.map((F) => {
    const at = [], en = [], mol = [];
    for (const [y, f] of F) {
      const w = suma(f) * esc, n = f.length - 1, hueco = n ? Math.min((cuerda(y) - w) / n, Math.max(AIRE, espacio * r * 1.04 - w / f.length)) : 0;
      let x = -(w + hueco * n) / 2;
      for (const k of f) {
        const e = especie(k), base = at.length, [iz, de] = anchoDe(k), c = [0, 1, 2].map((d) => e.at.reduce((s, a) => s + a[d + 1], 0) / e.at.length), cx = x + iz * esc, cy = y * r;
        mol.push({ k, base, n: e.at.length, cx, cy, w: ((iz + de) / 2) * esc });
        for (const [s, ax, ay, az] of e.at) at.push({ s, x: cx + (ax - c[0]) * esc, y: cy + (ay - c[1]) * esc, z: (az - c[2]) * esc, cx, cy });
        for (const [i, j, orden, tipo] of e.b) if (tipo !== 'ion') en.push([base + i, base + j, orden]);
        x += (iz + de) * esc + hueco;
      }
    }
    return { at, en, mol };
  });
  return { esc, grupos, fila: espacio * r };
}

/** Lo mismo, con cada molécula en el lugar que se le diga, en un vidrio de radio 1: lados = [antes, después], y cada uno [[clave, [[x, y, turno], …]], …] */
export const enSuLugar = (lados, r, esc, turnos = 0) => ({ esc, turnos, fila: 0.24 * r, grupos: lados.map((l) => {
  const at = [], en = [], mol = [];
  for (const [k, P] of l) for (const [x, y, turno = null] of P) {
    const e = especie(k), base = at.length, c = [1, 2, 3].map((d) => e.at.reduce((s, a) => s + a[d], 0) / e.at.length), cx = x * r, cy = y * r, [iz, de] = anchoDe(k); mol.push({ k, base, n: e.at.length, cx, cy, w: ((iz + de) / 2) * esc, turno });
    for (const [s, ax, ay, az] of e.at) at.push({ s, x: cx + (ax - c[0]) * esc, y: cy + (ay - c[1]) * esc, z: (az - c[2]) * esc, cx, cy, turno });
    for (const [i, j, orden, tipo] of e.b) if (tipo !== 'ion') en.push([base + i, base + j, orden]);
  }
  return { at, en, mol };
}) });

const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _u = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

/** lupa(tl, { receta, r }) → { g, receta(R), poner(k), sobran, moleculas }. k de 0 (antes) a 1 (después) */
export function lupa(tl, { receta = null, x = 0, y = 0, z = 0, r = 3, tope = TOPE_MOLECULAS, desde = null, caras = null, cerca = 0, padre = tl.raiz } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g);
  const [fondo, orilla] = fondoDe();
  tl.malla(tl.guardar(new THREE.CircleGeometry(r, LIVIANO ? 40 : 56)), tl.basico({ color: fondo, toneMapped: false }), 0, 0, -0.62, g);
  const aro = tl.malla(tl.guardar(new THREE.TorusGeometry(r, r * 0.028, LIVIANO ? 6 : 8, LIVIANO ? 48 : 72)), tl.mat({ color: orilla, roughness: 0.45, metalness: 0.2 }), 0, 0, -0.55, g);
  // el rayo que une la lupa con el lugar que agranda
  let rayo = null;
  if (desde) { const f = tl.guardar(new THREE.BufferGeometry()); f.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); rayo = tl.malla(f, tl.basico({ color: orilla, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), 0, 0, 0, padre); rayo.frustumCulled = false; rayo.renderOrder = 1; }
  const moverRayo = () => {
    if (!rayo) return;
    const c = g.position, d = _p.set(...desde).sub(c), n = _q.set(0, 0, 1).applyQuaternion(g.quaternion), t = _u.crossVectors(n, d).normalize().multiplyScalar(r * g.scale.x), a = rayo.geometry.attributes.position;
    n.multiplyScalar(-0.7); a.setXYZ(0, ...desde); a.setXYZ(1, c.x + t.x + n.x, c.y + t.y + n.y, c.z + t.z + n.z); a.setXYZ(2, c.x - t.x + n.x, c.y - t.y + n.y, c.z - t.z + n.z); a.needsUpdate = true;
  };

  // un lote por elemento, uno para los enlaces y uno por letra: la lupa entera son pocas llamadas de dibujo
  const lotes = new Map(), [c1, c2, c3, c4] = caras || (LIVIANO ? [10, 7, 8, 6] : [16, 11, 13, 9]), geoBola = tl.guardar(new THREE.SphereGeometry(1, c1, c2)), geoChica = tl.guardar(new THREE.SphereGeometry(1, c3, c4)); // el hidrógeno es el más chico y el que más se repite
  const palos = { n: 0, c: null, lista: [] };
  const lote = (s, n) => {
    let l = lotes.get(s);
    if (l && l.n >= n) return l;
    const cupo = Math.ceil(n * 1.5);
    if (l) { g.remove(l.c.malla, l.t.malla); l.c.malla.dispose(); l.t.malla.dispose(); } else {
      const tex = tl.guardar(texTexto(s, { ...estiloSimbolo(colorDe(s)), tam: 96, padding: 10, suelta: true })); tex.anisotropy = 8;
      l = { mt: tl.guardar(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })), gl: tl.guardar(new THREE.PlaneGeometry(2 * tex.userData.aspecto, 2)) };
    }
    l = { ...l, n: cupo, c: copias(tl.guardar, s === 'H' ? geoChica : geoBola, matElemento(s), cupo, g), t: copias(tl.guardar, l.gl, l.mt, cupo, g) };
    l.t.malla.renderOrder = 3; l.c.malla.userData.conSimbolo = true; if (cerca) Object.assign(l.c.malla.userData.cerca, { caras: cerca }); /* caras que puede sumar cada elemento en una pantalla grande */ lotes.set(s, l); return l;
  };
  const obj = () => { const o = new THREE.Object3D(); o.visible = false; return o; };

  let A = null, B = null, turnos = 0, destino = [], sep = [], esc = 0.2, k0 = -1, R = null, sobran = 0, total = 0, marcas = [], conVelo = false, zVelo = 0.5, fila = 1;
  const cuerpos = [], M = { aro: null, rot: new Map(), velo: null };
  // aros y rótulos: una malla para todos los aros y una por palabra
  function armarMarcas() {
    if (conVelo && !M.velo) { M.velo = tl.malla(tl.guardar(new THREE.CircleGeometry(r * 0.985, LIVIANO ? 40 : 56)), tl.basico({ color: fondo, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), 0, 0, 0, g); M.velo.renderOrder = 4; M.velo.raycast = () => {}; aro.material.transparent = true; aro.renderOrder = 4.5; /* el marco se dibuja después del velo: si no, mirado de costado le desteñía un lado */ }
    if (!marcas.length) return;
    const [tono, letra] = MARCA[temaActual()] || MARCA.claro;
    if (!M.aro) { M.aro = copias(tl.guardar, new THREE.RingGeometry(0.91, 1, LIVIANO ? 28 : 40), tl.basico({ color: tono, toneMapped: false }), 40, g); M.aro.malla.renderOrder = 5; M.ob = Array.from({ length: 40 }, obj); }
    for (const { t } of marcas) if (!M.rot.has(t)) {
      const tex = tl.guardar(texTexto(t, { color: letra, fondo: tono, cara: true, tam: 72, padding: 16, suelta: true })), c = copias(tl.guardar, new THREE.PlaneGeometry(tex.userData.aspecto, 1), tl.guardar(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })), 40, g);
      c.malla.renderOrder = 6; M.rot.set(t, c);
    }
  }
  const _m = (q, k) => { const s = q.va ? enTramo(k, 0.3, 0.95) : 1, a = q.va || q.mol; return [a.cx + (q.mol.cx - a.cx) * s, a.cy + (q.mol.cy - a.cy) * s]; };
  function ponerMarcas(k) {
    if (M.velo) M.velo.material.opacity = conVelo ? 0.62 * enTramo(k, 0.86, 1) : 0;
    if (M.velo) { M.velo.visible = M.velo.material.opacity > 0.01; M.velo.position.z = zVelo; }
    if (!M.aro) return;
    const L = marcas.filter((q) => (q.lado === 'antes' ? k < 0.3 : k > 0.86)), z = conVelo ? zVelo * 3.4 : zVelo * 1.15;
    M.ob.forEach((o, i) => { o.visible = i < L.length; if (o.visible) { o.position.set(..._m(L[i], k), z); o.scale.set(Math.max(L[i].mol.w, fila * 0.42) + 0.03 * r, fila * 0.48, 1); } }); M.aro.seguir(M.ob);
    for (const [t, c] of M.rot) { const Q = L.filter((q) => q.t === t); c.poner((i) => { if (i >= Q.length) return null; const [x, y] = _m(Q[i], k); return [x, y - fila * 0.47, z + 0.02, Math.min(0.125 * r, 0.33 * fila)]; }); }
  }
  const suyo = (q, k) => (turnos && q.turno !== null ? Math.min(1, Math.max(0, k * turnos - q.turno)) : k); // por turnos, cada una va en su propio instante
  function poner(k0_) {
    if (!A || Math.abs(k0_ - k0) < 1e-5) return;
    k0 = k0_;
    const u = {};
    A.at.forEach((a, i) => {
      const k = suyo(a, k0), o = cuerpos[i], b = B.at[destino[i]], q = a.fija ? a.fija.i : i, s = k <= 0.3 ? enTramo(k, 0, 0.3) : enTramo(k, 0.3, 0.95), de = k <= 0.3 ? a : sep[i], hasta = k <= 0.3 ? sep[i] : b;
      o.position.set(de.x + (hasta.x - de.x) * s, de.y + (hasta.y - de.y) * s, de.z + (hasta.z - de.z) * s + (k > 0.3 && !(turnos && a.fija) ? Math.sin(Math.PI * s) * (0.12 + (q % 3) * 0.07) * r : 0) + (a.fija && a.fija.marca && conVelo ? zVelo * 2.2 * enTramo(k, 0.8, 1) : 0));
      o.scale.setScalar(radioDe(a.s) * esc); o.visible = true; (u[a.s] = u[a.s] || []).push(o);
    });
    for (const [s, l] of lotes) {
      const L = u[s] || []; l.c.seguir(L);
      // la lupa entera mira a la cámara (mirar): la letra solo va adelantada, pegada a su átomo
      l.t.poner((i) => (i < L.length ? [L[i].position.x, L[i].position.y, L[i].position.z + L[i].scale.x * 1.02, L[i].scale.x * (s.length > 1 ? 0.62 : 0.78)] : null));
    }
    const E = [...A.en.filter(([i]) => A.at[i].fija || suyo(A.at[i], k0) < 0.16).map(([i, j, o]) => [cuerpos[i], cuerpos[j], o]), ...B.en.filter(([i]) => !B.at[i].ya && suyo(B.at[i], k0) > 0.86).map(([i, j, o]) => [cuerpos[quien[i]], cuerpos[quien[j]], o])];
    let n = 0;
    for (const [a, b, orden] of E) for (let c = 0; c < orden; c++) {
      const o = palos.lista[n++]; _p.copy(a.position); _q.copy(b.position); _u.subVectors(_q, _p); const largo = _u.length();
      o.quaternion.setFromUnitVectors(Y, _u.clone().normalize()); _u.cross(Z); if (_u.lengthSq() < 1e-8) _u.set(1, 0, 0); _u.normalize().multiplyScalar((c - (orden - 1) / 2) * 0.15 * esc);
      o.position.addVectors(_p, _q).multiplyScalar(0.5).add(_u); o.scale.set((orden > 1 ? 0.055 : 0.09) * esc, largo, (orden > 1 ? 0.055 : 0.09) * esc); o.visible = true;
    }
    for (let i = n; i < palos.lista.length; i++) palos.lista[i].visible = false;
    if (palos.c) palos.c.seguir(palos.lista);
    ponerMarcas(turnos ? Math.min(1, Math.max(0, k0 * turnos - turnos + 1)) : k0);
  }
  let quien = [], movida = true;
  const L = {
    g, aro,
    /** Se llama en cada cuadro: como una lupa de verdad, queda de frente a quien mira */
    mirar(camara) { if (g.quaternion.equals(camara.quaternion) && !movida) return; g.quaternion.copy(camara.quaternion); movida = false; moverRayo(); },
    desde(p) { desde = p; movida = true; },
    mover(px, py, e = 1) { g.position.x = px; g.position.y = py; g.scale.setScalar(e); movida = true; },
    get sobran() { return sobran; }, get moleculas() { return total; }, get k() { return k0; },
    /** ver(si): la lupa y su rayo aparecen juntos */
    ver(si) { g.visible = si; if (rayo) rayo.visible = si; },
    receta(nueva) {
      const clave = JSON.stringify(nueva); if (clave === R) return; R = clave;
      const a = queCabe(nueva.antes, tope), recorta = a.sobran > 0, b = recorta ? { lista: a.lista.map((x) => [...x]) } : { lista: nueva.despues };
      sobran = a.sobran; const nA = a.lista.reduce((s, [, n]) => s + n, 0), nB = b.lista.reduce((s, [, n]) => s + n, 0); total = Math.max(nA, nB);
      const R0 = nueva.plan || acomodar([a.lista, b.lista], r, nueva.suelta); turnos = nueva.plan ? nueva.plan.turnos : 0; esc = R0.esc; fila = R0.fila; [A, B] = R0.grupos;
      // lo que está igual en los dos lados viaja entero, cada molécula a su lugar más cercano
      const puestas = new Set();
      B.mol.forEach((m) => { let v = -1, d = Infinity; A.mol.forEach((q, i) => { if (q.k !== m.k || puestas.has(i)) return; const e = (q.cx - m.cx) ** 2 + (q.cy - m.cy) ** 2; if (e < d) { d = e; v = i; } }); if (v < 0) return; puestas.add(v); m.va = A.mol[v]; const f = { i: v, marca: false }; m.fija = f; for (let j = 0; j < m.n; j++) { A.at[A.mol[v].base + j].fija = f; A.at[A.mol[v].base + j].a = m.base + j; B.at[m.base + j].ya = true; } });
      const Q = nueva.marcas || {}; conVelo = !!nueva.velo && !recorta; marcas = [];
      if (!recorta) for (const lado of ['antes', 'despues']) for (const [k, n, t] of Q[lado] || []) (lado === 'antes' ? A : B).mol.filter((m) => m.k === k).sort((x, y) => !!y.fija - !!x.fija).slice(0, n).forEach((m) => { if (m.fija) m.fija.marca = true; marcas.push({ lado, t, mol: m, va: m.va }); });
      zVelo = Math.max(...B.at.map((q) => q.z + radioDe(q.s) * esc)) * 1.06; armarMarcas();
      const libres = B.at.map((q, i) => ({ s: q.s, i, x: q.x, y: q.y, ya: q.ya, turno: q.turno })).filter((q) => !q.ya);
      destino = A.at.map((q) => { if (q.fija) return q.a; let m = -1, d = Infinity; libres.forEach((l, j) => { if (l.s !== q.s || l.turno !== q.turno) return; const e = (l.x - q.x) ** 2 + (l.y - q.y) ** 2; if (e < d) { d = e; m = j; } }); return m < 0 ? 0 : libres.splice(m, 1)[0].i; });
      quien = []; destino.forEach((d, i) => { quien[d] = i; });
      sep = A.at.map((q) => { if (q.fija) return q; const dx = q.x - q.cx, dy = q.y - q.cy, l = Math.hypot(dx, dy) || 1; return { x: q.x + (dx / l) * 0.45 * esc, y: q.y + ((l === 1 && !dx && !dy ? 1 : dy) / l) * 0.45 * esc, z: q.z }; });
      while (cuerpos.length < A.at.length) cuerpos.push(obj());
      const cuenta = {}; A.at.forEach((q) => { cuenta[q.s] = (cuenta[q.s] || 0) + 1; }); Object.entries(cuenta).forEach(([s, n]) => lote(s, n));
      const nP = Math.max(...[A, B].map((q) => q.en.reduce((s, e) => s + e[2], 0)));
      if (nP > palos.n) { if (palos.c) { g.remove(palos.c.malla); palos.c.malla.dispose(); } palos.n = Math.ceil(nP * 1.3); palos.c = copias(tl.guardar, new THREE.CylinderGeometry(1, 1, 1, LIVIANO ? 5 : 8, 1, true), matColor('#B9C0CC'), palos.n, g); while (palos.lista.length < palos.n) palos.lista.push(obj()); }
      const k = Math.max(0, k0); k0 = -1; poner(k);
    },
    poner,
    /** La deja sin moléculas, para dibujar otra cosa dentro (una red). poner(k) las trae de vuelta */
    vaciar() { for (const l of lotes.values()) { l.c.seguir([]); l.t.poner(() => null); } if (palos.c) palos.c.seguir([]); if (M.velo) M.velo.visible = false; k0 = -1; },
    /** Qué molécula hay bajo un toque: { k, marca } (marca: su rótulo, si lo tiene), o null fuera de la lupa */
    quien(ray) {
      if (!g.visible || !A) return null;
      const o = g.worldToLocal(_p.copy(ray.ray.origin)), d = _q.copy(ray.ray.origin).add(ray.ray.direction); g.worldToLocal(d); d.sub(o);
      const f = (zVelo - o.z) / d.z, x = o.x + d.x * f, y = o.y + d.y * f; if (!(f > 0) || Math.hypot(x, y) > r) return null;
      const m = (turnos ? [...A.mol.filter((q) => q.turno === null || suyo(q, k0) < 0.6), ...B.mol.filter((q) => q.turno !== null && suyo(q, k0) >= 0.6)] : (k0 > 0.6 ? B : A).mol).find((q) => Math.abs(q.cx - x) < q.w + 0.05 * r && Math.abs(q.cy - y) < fila * 0.5); if (!m) return { k: null, marca: null };
      const c = marcas.find((q) => q.mol === m || q.va === m); return { k: m.k, marca: c ? c.t : null };
    },
  };
  if (receta) L.receta(receta);
  return L;
}
