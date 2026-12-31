// Cuántos píxeles y qué suavizado lleva cada equipo (1.7.0): nitidez_calc.js, y que la app de verdad lo use
import fs from 'node:fs';
import { nitidezPara, conSuavizado, saltaCuadro, esIOS, esModesto, TOPES, PISOS, PIXELES } from '../../src/nitidez_calc.js';
let bien = 0, mal = 0;
const ver = (ok, que) => { if (ok) bien++; else { mal++; console.error(`FALLA: ${que}`); } };
const cerca = (a, b) => Math.abs(a - b) < 0.011;
const cel = (dpr, mas = {}) => ({ dpr, movil: true, ...mas }), pc = (dpr, mas = {}) => ({ dpr, movil: false, ...mas });
const VERTICAL = [390, 844];

/* ---------- teléfonos ---------- */
for (const [w, h] of [[360, 800], [390, 844], [412, 915], [430, 932], [844, 390]]) for (const dpr of [2, 2.625, 3, 3.5, 4]) {
  const a = nitidezPara('auto', cel(dpr), w, h), i = nitidezPara('auto', cel(dpr, { ios: true }), w, h), m = nitidezPara('auto', cel(dpr, { modesto: true }), w, h);
  ver(cerca(a.max, Math.min(dpr, 2.5)), `Android capaz ×${dpr} en ${w}×${h}: ${a.max}`);
  ver(a.min === 1.5 && a.max >= a.min, `la automática no baja de 1,5 (${a.min})`);
  ver(i.max === 2 && i.min === 1.5, `iPhone ×${dpr}: nunca más de 2 (${i.max})`);
  ver(m.max === 2 && m.min === 1.25, `poca memoria ×${dpr}: hasta 2 (${m.max})`);
  for (const modo of ['auto', 'alta', 'media', 'baja']) {
    ver(nitidezPara(modo, cel(dpr, { ios: true }), w, h).max <= TOPES.ios, `iPhone en «${modo}» no pasa de 2`);
    ver(nitidezPara(modo, cel(dpr), w, h).max > 1, `en «${modo}» nunca se recorta a 1`);
    const r = nitidezPara(modo, cel(dpr), w, h).max; ver(w * h * r * r <= PIXELES.tactil * 1.001, `«${modo}» ×${dpr} en ${w}×${h} cabe en el presupuesto de píxeles`);
  }
}
ver(nitidezPara('alta', cel(3), ...VERTICAL).max === 3, '«Alta» usa todos los píxeles de una pantalla ×3');
ver(nitidezPara('baja', cel(3), ...VERTICAL).max === TOPES.ahorro && nitidezPara('media', cel(3), ...VERTICAL).max === TOPES.media, '«Ahorro» y «Media» gastan menos');
{ const o = ['baja', 'media', 'auto', 'alta'].map((m) => nitidezPara(m, cel(3), ...VERTICAL).max); ver(o.every((x, i) => !i || x > o[i - 1]), `cada opción es más nítida que la anterior: ${o.join(' < ')}`); }
ver(nitidezPara('auto', cel(1), ...VERTICAL).max === 1, 'una pantalla de densidad 1 se queda en 1');
{ const p = nitidezPara('auto', cel(2, { ios: true }), 1024, 1366); ver(p.max < 2 && p.max > 1.6 && 1024 * 1366 * p.max ** 2 <= PIXELES.tactil * 1.001, `iPad grande: dentro del presupuesto (${p.max.toFixed(2)})`); }
{ const r = nitidezPara('auto', cel(3), ...VERTICAL, 1.5); ver(r.max === 1.5 && r.min === 1.5, 'tras perder la tarjeta de video: 1,5 por el resto de la sesión'); }
ver(PISOS.movil >= 1.5 && PISOS.modesto > 1, 'los pisos no dejan la imagen borrosa');

/* ---------- el computador, igual que en la 1.6.0 ---------- */
const antes = (m, dpr, w, h, mac) => { const auto = Math.min(dpr, 2, mac ? 2 : Math.max(1, Math.sqrt(6.5e6 / Math.max(1, w * h)))), max = m === 'alta' ? Math.min(dpr, 2) : m === 'media' ? Math.min(dpr, 1.25) : m === 'baja' ? Math.min(dpr, 1) * 0.75 : auto; return { max, min: m === 'auto' ? Math.min(max, 0.8) : max }; };
for (const m of ['auto', 'alta', 'media', 'baja']) for (const dpr of [1, 1.25, 1.5, 2, 3]) for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1440], [3840, 2160]]) for (const mac of [false, true]) {
  const a = antes(m, dpr, w, h, mac), n = nitidezPara(m, pc(dpr, { mac }), w, h);
  ver(a.max === n.max && a.min === n.min, `computador «${m}» ×${dpr} ${w}×${h}: ${JSON.stringify(n)} en vez de ${JSON.stringify(a)}`);
}
ver(nitidezPara('auto', pc(1, { software: true }), 1366, 768).max === 0.85 && nitidezPara('auto', pc(1, { software: true }), 1366, 768).min === 0.5, 'sin tarjeta de video: como siempre');

/* ---------- suavizado ---------- */
ver(conSuavizado('auto', cel(3)) && conSuavizado('alta', cel(2, { ios: true })) && conSuavizado('media', cel(3, { modesto: true })), 'en el teléfono los bordes van suavizados');
ver(!conSuavizado('baja', cel(3)), '…menos en «Ahorro»');
ver(!conSuavizado('auto', cel(3, { software: true })) && !conSuavizado('auto', pc(1, { software: true })), '…y sin tarjeta de video tampoco');
ver(conSuavizado('auto', pc(1)) && conSuavizado('baja', pc(1.5)) && !conSuavizado('auto', pc(2)), 'en computador, igual que antes');

/* ---------- qué equipo es ---------- */
ver(esIOS({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X)', plataforma: 'iPhone', toques: 5 }), 'un iPhone');
ver(esIOS({ ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', plataforma: 'MacIntel', toques: 5 }), 'un iPad, que se presenta como un Mac');
ver(!esIOS({ ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', plataforma: 'MacIntel', toques: 0 }), 'un Mac no es un iPad');
ver(!esIOS({ ua: 'Mozilla/5.0 (Linux; Android 15; Pixel 9)', plataforma: 'Linux armv81', toques: 5 }) && !esIOS({}), 'un Android no es un iPhone');
ver(esModesto({ memoria: 2, nucleos: 8 }) && esModesto({ memoria: 8, nucleos: 4 }) && !esModesto({ memoria: 8, nucleos: 8 }) && !esModesto({ nucleos: 8 }) && !esModesto({}), 'poca memoria o pocos núcleos');

/* ---------- pantallas que cambian de velocidad (120 → 60 Hz al soltar el dedo) ---------- */
// el mismo ciclo de main.js: cuántos cuadros por segundo se dibujan si la app todavía cree que la pantalla va a `cree` Hz y va a `va`
function dibujados(cree, va, salta) {
  const cada = Math.max(1, Math.floor(cree / 60 + 0.15)); let turno = 0, ult = -1e9, n = 0;
  for (let i = 0; i < va * 4; i++) { const t = i * 1000 / va; if (salta(cada, ++turno, t - ult)) continue; turno = 0; ult = t; n++; }
  return n / 4;
}
const viejo = (cada, turno) => cada > 1 && turno % cada !== 0;
ver(dibujados(120, 60, viejo) === 30, 'así fallaba: a 30 por segundo justo después de cada toque');
ver(dibujados(120, 60, saltaCuadro) === 60, `ahora sigue a 60 (${dibujados(120, 60, saltaCuadro)})`);
ver(dibujados(144, 60, saltaCuadro) === 60 && dibujados(120, 90, saltaCuadro) >= 45, 'también desde 144 o hacia 90 Hz');
for (const hz of [60, 75, 90, 100, 120, 144, 165, 240]) ver(cerca(dibujados(hz, hz, saltaCuadro), dibujados(hz, hz, viejo)), `a ${hz} Hz parejos se dibuja lo mismo que antes (${dibujados(hz, hz, saltaCuadro)})`);

/* ---------- la app lo usa ---------- */
const M = fs.readFileSync(new URL('../../src/main.js', import.meta.url), 'utf8'), F = fs.readFileSync(new URL('../../src/modos/formacion.js', import.meta.url), 'utf8'), X = fs.readFileSync(new URL('../../src/extras.js', import.meta.url), 'utf8');
ver(/antialias: conSuavizado\(calidadGuardada, EQUIPO\)/.test(M) && /setPixelRatio\(rango\(calidadGuardada\)\.max\)/.test(M), 'main.js toma de aquí el suavizado y la nitidez');
ver(/if \(saltaCuadro\(div, \+\+tick, ahora - ultCuadro\)\) return;/.test(M), 'main.js toma de aquí qué cuadros se saltan');
ver(/webglcontextlost[^\n]*preventDefault\(\)/.test(M) && /webglcontextrestored/.test(M) && /recorte = 1\.5/.test(M), 'la página se recupera si le quitan la tarjeta de video');
for (const t of ["'auto', 'Automática (nítida)'", "'alta', 'Alta'", "'baja', 'Ahorro (batería)'"]) ver(X.includes(t), `Ajustes ofrece ${t}`);
{ const n = +/LADOS_ANILLO = (\d+)/.exec(F)[1], hundido = 1200 / 2 * (1 - Math.cos(Math.PI / n)); ver(hundido < 0.4, `un anillo del ancho de la pantalla se aparta ${hundido.toFixed(2)} px de la curva: no se ve quebrado`); }

console.log(`${bien} comprobaciones, ${mal} fallas`);
process.exit(mal ? 1 : 0);
