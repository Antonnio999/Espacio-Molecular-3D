// Física de los globos con carga: hilo, peso y choques. El globo que se lleva con la mano se acerca al que cuelga hasta los topes
// de arriba y de los lados, a cualquier rapidez, y nunca lo atraviesa ni aparece al otro lado.
import { crearColgantes, curvaHilo } from '../../src/pendulo_calc.js';
import { RB, PIVOTE, LARGO, LANA, LUGAR, BARRAS, LIMITES, FRENO, MESA, CLAVO, LARGO_2, FRENO_2, FRENO_QUIETO, REBOTE, fuerzaCargas } from '../../src/globos_datos.js';
let ok = 0, mal = 0;
const comprobar = (v, t) => { if (v) ok++; else { mal++; console.log('MAL ' + t); } };
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), c3 = (p) => ({ ...p });
const FPS = 1 / 60;

function escena({ rojo = LUGAR.rojo, freno = FRENO, carga = 0 } = {}) {
  const R = { p: c3(rojo), r: RB, ...LIMITES.rojo }, A = { p: c3(LUGAR.azul), r: RB, plano: true, cuerda: { p: PIVOTE, L: LARGO }, ...LIMITES.azul };
  const K = { p: c3(LUGAR.lana), ...LANA, ...LIMITES.lana, piso: LUGAR.lana.y };
  const m = crearColgantes({ cuerpos: [R, A], barras: BARRAS, cajas: [K], freno });
  const fuerza = carga ? (c, F) => { const d = D(A.p, R.p), f = fuerzaCargas(carga, carga, d); F.x = (A.p.x - R.p.x) / d * f; F.y = (A.p.y - R.p.y) / d * f; } : null;
  const v = { menor: Infinity, corte: Infinity, hilo: 0, salto: 0, metido: -Infinity };
  let ra = c3(R.p), aa = c3(A.p);
  // en cada tramo: distancia entre los globos, y lo más cerca que pasaron entre un tramo y el siguiente (si se cruzaran, sería casi 0)
  const cadaTramo = () => {
    const x0 = { x: aa.x - ra.x, y: aa.y - ra.y, z: aa.z - ra.z }, x1 = { x: A.p.x - R.p.x, y: A.p.y - R.p.y, z: A.p.z - R.p.z };
    const u = { x: x1.x - x0.x, y: x1.y - x0.y, z: x1.z - x0.z }, l = u.x ** 2 + u.y ** 2 + u.z ** 2;
    const s = l < 1e-12 ? 0 : Math.max(0, Math.min(1, -(x0.x * u.x + x0.y * u.y + x0.z * u.z) / l));
    v.corte = Math.min(v.corte, Math.hypot(x0.x + u.x * s, x0.y + u.y * s, x0.z + u.z * s));
    v.menor = Math.min(v.menor, D(A.p, R.p)); v.metido = Math.max(v.metido, m.masMetido()); v.hilo = Math.max(v.hilo, D(A.p, PIVOTE));
    v.salto = Math.max(v.salto, D(A.p, aa), D(R.p, ra)); ra = c3(R.p); aa = c3(A.p);
  };
  const correr = (s, cada = null) => { for (let i = 0; i < Math.round(s / FPS); i++) { if (cada) cada(i * FPS); m.avanzar(FPS, { fuerza, cadaTramo }); } };
  return { R, A, K, m, v, correr };
}
const sano = (e, t) => {
  comprobar(e.v.menor >= 2 * RB, `${t}: 0 penetraciones (mínimo ${e.v.menor.toFixed(4)} ≥ ${2 * RB})`);
  comprobar(e.v.corte >= 2 * RB - 0.02, `${t}: 0 cruces entre un cuadro y otro (${e.v.corte.toFixed(4)})`);
  comprobar(e.v.metido <= 1e-9, `${t}: nada se mete en el hilo, el soporte ni la lana (${e.v.metido.toFixed(5)})`);
  comprobar(e.v.hilo <= LARGO + 0.003, `${t}: el hilo no se estira (${e.v.hilo.toFixed(4)})`);
  comprobar(e.v.salto < 0.4, `${t}: 0 saltos (${e.v.salto.toFixed(3)} en un tramo)`);
};

// 1. suelto, cuelga derecho y oscila como un péndulo de verdad
{
  const e = escena({ rojo: { x: -8, y: 5, z: 0 }, freno: 0 }), a = 0.12;
  e.A.p.x = PIVOTE.x + Math.sin(a) * LARGO; e.A.p.y = PIVOTE.y - Math.cos(a) * LARGO;
  const cruces = []; let antes = e.A.p.x - PIVOTE.x;
  e.correr(14, (t) => { const x = e.A.p.x - PIVOTE.x; if (antes > 0 && x <= 0) cruces.push(t); antes = x; });
  const T = (cruces.at(-1) - cruces[0]) / (cruces.length - 1), real = 2 * Math.PI * Math.sqrt(LARGO / 9.8);
  comprobar(Math.abs(T / real - 1) < 0.02, `período ${T.toFixed(3)} s; el de un péndulo de ese largo es ${real.toFixed(3)} s`);
}
// 2. la mano lleva el globo hasta cada extremo, desde los dos lados, lento y de golpe
const EXTREMOS = { 'arriba a la derecha': [9.4, 8], 'arriba a la izquierda': [-9.4, 8], 'arriba al medio': [3, 8], 'derecha': [9.4, 1.3], 'izquierda': [-9.4, 1.3], 'justo en el azul': [3, 1.3], 'en el clavo': [3, 5.3], 'bajo el brazo': [5, 5], 'abajo': [3, -3] };
const INICIOS = { 'desde la izquierda': { x: -1.4, y: 1, z: 0 }, 'desde la derecha': { x: 5.2, y: -1.4, z: 0 }, 'desde abajo': { x: 3, y: -1.45, z: 0 } };
for (const [ini, p] of Object.entries(INICIOS)) for (const [fin, [x, y]] of Object.entries(EXTREMOS)) for (const k of [3, 18, 200]) {
  const e = escena({ rojo: p }), t = `${ini} → ${fin} (rapidez ${k})`;
  e.R.mano = { p: { x, y, z: 0 }, k }; e.correr(3);
  // y vuelve por el otro lado, sin soltar
  e.R.mano.p = { x: 6 - x, y: 2 - y / 4, z: 0.6 }; e.correr(2);
  sano(e, t);
  // al alejarse, el azul vuelve solo a su lugar
  e.R.mano.p = { x: -8, y: 4, z: 0 }; e.correr(1.2); const lejosDe = D(e.R.p, LUGAR.azul) > 4;
  if (lejosDe) { e.correr(14); comprobar(D(e.A.p, LUGAR.azul) < 0.05, `${t}: vuelve por su peso (${D(e.A.p, LUGAR.azul).toFixed(3)})`); }
  sano(e, t + ', al volver');
}
// 2b. tampoco pasa por detrás ni por delante del hilo: empujando hacia la derecha se queda a la izquierda del azul, y al revés
for (const z of [-1.4, -0.4, 0, 0.7, 1.4]) for (const y of [2.4, 3.6, 4.6]) for (const lado of [1, -1]) {
  const e = escena({ rojo: { x: PIVOTE.x - lado * 2.45, y: lado > 0 ? 1.3 : 0.6, z: 0 } }); e.R.mano = { p: { x: PIVOTE.x - lado * 1.6, y, z }, k: 18 }; e.correr(1);
  // de qué lado del hilo está el rojo (el signo no debe cambiar nunca)
  const delLado = () => lado * ((e.A.p.x - PIVOTE.x) * (e.R.p.y - PIVOTE.y) - (e.A.p.y - PIVOTE.y) * (e.R.p.x - PIVOTE.x)); let hiloMin = Infinity;
  let menos = Infinity, rapido = 0, antes = c3(e.A.p); e.R.mano.p = { x: PIVOTE.x + lado * 3.6, y, z };
  e.correr(2, () => { hiloMin = Math.min(hiloMin, -delLado()); menos = Math.min(menos, lado * (e.A.p.x - PIVOTE.x)); rapido = Math.max(rapido, D(e.A.p, antes)); antes = c3(e.A.p); });
  comprobar(hiloMin > 0, `profundidad ${z}, alto ${y}: el rojo sigue de su lado del hilo (${hiloMin.toFixed(2)})`);
  comprobar(menos > -0.6, `profundidad ${z}, alto ${y}: el azul nunca salta al otro lado (${menos.toFixed(2)})`);
  comprobar(rapido < 0.75, `profundidad ${z}, alto ${y}: el azul no sale disparado (${rapido.toFixed(2)} en un cuadro)`); sano(e, `profundidad ${z}, alto ${y}`);
}
// 3. empujado hasta su tope no queda pegado: al soltarlo cae, pasa por abajo y cada vuelta es más corta
{
  const e = escena({ rojo: { x: 5.2, y: -1.4, z: 0 } });
  e.R.mano = { p: { x: 5.2, y: 1.3, z: 0 }, k: 12 }; e.correr(1); e.R.mano.p = { x: 1.5, y: 3.4, z: 0 }; e.correr(1.5);
  comprobar(e.A.p.x < PIVOTE.x - 2, `empujado a la izquierda se levanta (x ${e.A.p.x.toFixed(2)})`);
  e.R.mano.p = { x: 1, y: -1.45, z: 0 }; e.correr(0.05); e.R.p = Object.assign(e.R.p, { x: 8.6, y: 7, z: 0 }); e.R.mano = null;
  const x = []; let ultimo = e.A.p.x, sube = 0; const topes = [];
  e.correr(12, () => { const q = e.A.p.x; const s = Math.sign(q - ultimo); if (s && sube && s !== sube) topes.push(Math.abs(ultimo - PIVOTE.x)); if (s) sube = s; ultimo = q; x.push(q); });
  comprobar(Math.max(...x) > PIVOTE.x + 0.5, 'suelto, cae y pasa al otro lado como un péndulo');
  comprobar(topes.length >= 3 && topes.every((q, i) => !i || q <= topes[i - 1] + 1e-3), `cada vuelta es más corta: ${topes.slice(0, 5).map((q) => q.toFixed(2)).join(' · ')}`);
}
// 4. si lo levantan por debajo, el hilo queda flojo (no es una varilla)
{
  const e = escena({ rojo: { x: 1.2, y: -1.4, z: 0 } }); let menor = Infinity;
  e.R.mano = { p: { x: 2.2, y: 2.2, z: 0 }, k: 8 }; e.correr(3, () => { menor = Math.min(menor, D(e.A.p, PIVOTE)); }); sano(e, 'desde abajo');
  const h = curvaHilo(PIVOTE, { x: 3, y: 3.3, z: 0 }, 3), largo = h.slice(1).reduce((s, p, i) => s + D(p, h[i]), 0);
  comprobar(Math.abs(largo - 3) < 0.35 && D(h[0], PIVOTE) < 1e-9, `el hilo dibujado mide lo mismo aunque esté flojo (${largo.toFixed(2)} de 3)`);
}
// 5. llevado a cualquier parte, con carga y sin ella, con la lana y con el azul en la mano
let semilla = 7; const azar = (a, b) => { semilla = (semilla * 16807) % 2147483647; return a + (b - a) * semilla / 2147483647; };
for (let n = 0; n < 24; n++) {
  const e = escena({ carga: n % 3 ? -(n % 8) : 0 }), quien = n % 4 === 3 ? e.A : e.R; let cambio = 0;
  e.correr(12, (t) => {
    if (t < cambio) return; cambio = t + azar(0.05, 0.9);
    e.R.mano = e.A.mano = e.K.mano = null; const o = azar(0, 1) < 0.15 ? e.K : quien;
    if (azar(0, 1) < 0.9) o.mano = { p: { x: azar(-9.4, 9.4), y: azar(-3, 8), z: azar(-1.4, 1.4) }, k: azar(4, 40) };
  });
  sano(e, `al azar ${n + 1}`);
}
// 6. dos globos del mismo clavo: neutros se tocan; con carga igual se separan y quedan quietos y parejos
for (const q of [0, -3, -6]) {
  const cu = [-1, 1].map((s) => ({ p: { x: CLAVO.x + s * Math.sin(0.3) * LARGO_2, y: CLAVO.y - Math.cos(0.3) * LARGO_2, z: 0 }, r: RB, plano: true, cuerda: { p: CLAVO, L: LARGO_2 }, max: { x: 9, y: CLAVO.y, z: 0 } }));
  const m = crearColgantes({ cuerpos: cu, freno: FRENO_2, rebote: REBOTE }), f = (c, F) => { const o = cu.find((x) => x !== c), d = D(c.p, o.p), w = fuerzaCargas(q, q, d); F.x = (c.p.x - o.p.x) / d * w; F.y = (c.p.y - o.p.y) / d * w; };
  let menor = Infinity; for (let i = 0; i < 2100; i++) { m.avanzar(FPS, { fuerza: q ? f : null }); menor = Math.min(menor, D(cu[0].p, cu[1].p)); }
  const d = D(cu[0].p, cu[1].p), ang = Math.asin(cu[1].p.x / LARGO_2);
  comprobar(menor >= 2 * RB && !m.vivo() && Math.abs(cu[0].p.x + cu[1].p.x) < 0.02, `dos globos con carga ${q}: quietos y parejos (${d.toFixed(2)})`);
  comprobar(q ? d > 2 * RB + 0.5 && Math.abs(9.8 * Math.tan(ang) - Math.abs(fuerzaCargas(q, q, d))) < 0.3 : d < 2 * RB + 0.02, `con carga ${q} quedan donde el peso y la fuerza se igualan`);
}
// 7. al cargarse se balancean varias veces, cada vez menos y sin tirones, hasta quedar quietos; no se clavan en el aire
const par = (lado) => [-1, 1].map((s) => ({ p: { x: CLAVO.x + s * lado, y: CLAVO.y - Math.sqrt(LARGO_2 ** 2 - lado ** 2), z: 0 }, r: RB, plano: true, cuerda: { p: CLAVO, L: LARGO_2 }, max: { x: 9, y: CLAVO.y, z: 0 } }));
const empujan = (cu, q) => (c, F) => { const o = cu.find((x) => x !== c), d = D(c.p, o.p), w = fuerzaCargas(q, q, d); F.x = (c.p.x - o.p.x) / d * w; F.y = (c.p.y - o.p.y) / d * w; };
for (const [freno, nombre, minimo, maximo, segundos] of [[FRENO_2, 'movimiento normal', 3, 40, 40], [FRENO_QUIETO, 'con «Todo quieto»', 0, 2, 12]]) {
  const cu = par(1.23), m = crearColgantes({ cuerpos: cu, freno, rebote: REBOTE }); let q = 0, v0 = null, tiron = 0, sube = 0, ultimo = cu[1].p.x, para = 0; const topes = [];
  for (let i = 0; i < segundos * 60; i++) {
    q += (-6 - q) * (1 - Math.exp(-FPS * 4)); m.avanzar(FPS, { fuerza: empujan(cu, q) }); const c = cu[1], v = { ...c.v };
    if (v0) tiron = Math.max(tiron, D(v, v0)); v0 = v; if (Math.hypot(v.x, v.y) > 0.02) para = i * FPS;
    const s = Math.sign(c.p.x - ultimo); if (s && sube && s !== sube && Math.abs(c.p.x - ultimo) > 1e-5) topes.push(ultimo); if (s) sube = s; ultimo = c.p.x;
  }
  const fin = cu[1].p.x, lejosDe = topes.map((x) => Math.abs(x - fin)).filter((x) => x > 0.03);
  comprobar(lejosDe.length >= minimo && lejosDe.length <= maximo, `${nombre}: ${lejosDe.length} vaivenes que se notan`);
  comprobar(lejosDe.every((x, i) => !i || x < lejosDe[i - 1]), `${nombre}: cada uno más corto (${lejosDe.slice(0, 5).map((x) => x.toFixed(2)).join(' · ')})`);
  comprobar(tiron < 0.45, `${nombre}: 0 tirones: de un cuadro a otro la rapidez cambia a lo más ${tiron.toFixed(3)}`);
  comprobar(!m.vivo() && para < segundos - 1, `${nombre}: queda quieto a los ${para.toFixed(1)} s, donde el peso y la fuerza se igualan (${(2 * fin).toFixed(2)})`);
}
// 8. al descargarlos caen, chocan y rebotan cada vez menos: ni se atraviesan ni quedan pegados de golpe
{
  const cu = par(2.95), m = crearColgantes({ cuerpos: cu, freno: FRENO_2, rebote: REBOTE }); let menor = 9, junto = false, golpes = 0, antes = 0; const saltos = []; let alto = 0;
  for (let i = 0; i < 40 * 60; i++) { m.avanzar(FPS); const d = D(cu[0].p, cu[1].p); menor = Math.min(menor, d); const toca = d < 2 * RB + 0.03, v = cu[1].v.x; if (toca && !junto && antes < -0.12) { golpes++; if (golpes > 1) saltos.push(alto); alto = 0; } alto = Math.max(alto, d - 2 * RB); junto = toca; antes = v; }
  comprobar(menor >= 2 * RB, `al chocar no se atraviesan (${menor.toFixed(4)})`); comprobar(golpes >= 3, `rebotan ${golpes} veces`);
  comprobar(saltos.every((s, i) => !i || s < saltos[i - 1]) && saltos[0] > 0.1 && saltos[0] < 2, `cada rebote es más corto (${saltos.slice(0, 5).map((s) => s.toFixed(2)).join(' · ')})`);
  comprobar(!m.vivo() && D(cu[0].p, cu[1].p) < 2 * RB + 0.02, 'y terminan juntos y quietos');
  const pega = par(2.95), n = crearColgantes({ cuerpos: pega, freno: FRENO_2 }); let salta = 0, toco = false; for (let i = 0; i < 6 * 60; i++) { n.avanzar(FPS); const d = D(pega[0].p, pega[1].p); if (d < 2 * RB + 0.01) toco = true; if (toco) salta = Math.max(salta, d - 2 * RB); }
  comprobar(salta < 0.05, 'sin `rebote` todo sigue como antes: Electricidad estática no cambia');
}
// 9. empujado con la mano contra el otro y soltado: el otro se aparta sin tocarse a la fuerza y los dos vuelven a su lugar
{
  const cu = par(2.95), m = crearColgantes({ cuerpos: cu, freno: FRENO_2, rebote: REBOTE }), f = empujan(cu, -6); let menor = 9;
  cu[0].mano = { p: { x: 0.6, y: 0, z: 0 }, k: 20 }; for (let i = 0; i < 180; i++) { m.avanzar(FPS, { fuerza: f }); menor = Math.min(menor, D(cu[0].p, cu[1].p)); } const x1 = cu[1].p.x;
  cu[0].mano = null; for (let i = 0; i < 40 * 60; i++) m.avanzar(FPS, { fuerza: f });
  comprobar(menor >= 2 * RB && x1 > 3.2, `el que cuelga se aparta (${x1.toFixed(2)})`); comprobar(!m.vivo() && Math.abs(cu[0].p.x + cu[1].p.x) < 0.03, `y al soltarlo los dos vuelven a quedar parejos (${cu[0].p.x.toFixed(2)} y ${cu[1].p.x.toFixed(2)})`);
}
console.log(`bien ${ok} de ${ok + mal}`); if (mal) process.exit(1); console.log('Todo bien');
