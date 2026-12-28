// Enlace a la vista exacta (1.5.0, bloque E): ida y vuelta, enlaces antiguos, enlaces dañados y el orden del diccionario, que no puede cambiar.
import { createHash } from 'node:crypto';
import { lejosEn, DICCIONARIO, MUDADAS, TOPE, NIVELES, TAPA, escribirEnlace, leerEnlace, huella, aLetras, deLetras, direccionBase } from '../../src/estado_calc.js';
import { codigoQR } from '../../src/qr_calc.js';
import { SECCIONES } from '../../escritorio-tauri/tools/edge.mjs';
import { SITIO } from '../../src/versiones.js';

let fallas = 0, van = 0;
const ok = (que, si, mas = '') => { van++; if (!si) { fallas++; console.log(`✗ ${que}${mas ? `: ${mas}` : ''}`); } };
const igual = (que, a, b) => ok(que, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
let s = 11; const azar = () => (s = (s * 48271) % 2147483647) / 2147483647, hasta = (n) => Math.floor(azar() * n);

/* ---------- el diccionario ---------- */
const reales = SECCIONES.filter((x) => !x.startsWith('inicio'));
ok('están todas las secciones de hoy', reales.every((x) => DICCIONARIO.includes(x)), reales.filter((x) => !DICCIONARIO.includes(x)).join());
ok('sin repetidas', new Set(DICCIONARIO).size === DICCIONARIO.length);
ok('cada una existe o tiene su nombre nuevo', DICCIONARIO.every((x) => reales.includes(x) || reales.includes(MUDADAS[x])));
// las 90 de la 1.5.0, en su orden: si esto falla, alguien cambió el orden o borró una. Los QR ya impresos dejarían de servir
igual('las primeras 90 siguen iguales y en el mismo orden', createHash('sha256').update(DICCIONARIO.slice(0, 90).join(' ')).digest('hex').slice(0, 16), '57feb0e6ea3c7a8a');

/* ---------- letras ---------- */
for (let n = 0; n < 40; n++) { const b = Array.from({ length: n }, () => hasta(256)); igual(`base64url de ${n} bytes`, deLetras(aLetras(b)), b); ok('sin signos que haya que escapar', /^[\w-]*$/.test(aLetras(b))); }
ok('la huella no mira tildes ni mayúsculas', huella('Fórmula  Química') === huella('formula quimica') && huella('Agua') !== huella('Aguas'));

/* ---------- ida y vuelta en todas las secciones ---------- */
const cerca = (a, b, t) => Math.abs(a - b) <= t;
const alAzar = () => ({ ejemplo: azar() < 0.6 ? hasta(65536) : undefined, paso: azar() < 0.5 ? { n: hasta(9), t: hasta(4000) / 100 } : undefined, controles: Array.from({ length: hasta(11) }, () => { const q = 'bpl'[hasta(3)]; return [q, hasta(65536), q === 'b' ? azar() < 0.6 : q === 'p' ? azar() : hasta(65536)]; }),
  letreros: azar() < 0.4 ? NIVELES[hasta(3)] : undefined, sinNombres: azar() < 0.3 ? TAPA[hasta(4)] : undefined, camara: azar() < 0.7 ? { mira: [azar() * 100 - 50, azar() * 6 - 3, azar() * 6 - 3], giro: azar() * 6.28, alto: azar() * 3.14, lejos: 2 ** (azar() * 8 - 1), razon: 2 ** (azar() * 6 - 3), forma: 2 ** (azar() * 3 - 1.5) } : undefined });
let largo = 0;
for (const sec of reales) for (let n = 0; n < 12; n++) {
  const e = alAzar(), t = escribirEnlace(sec, e), r = leerEnlace(`#${t}`); largo = Math.max(largo, t.length);
  const q = r.estado, c = e.camara, d = q.camara, vacio = t === sec;
  ok(`${sec}: ida y vuelta`, r && r.seccion === sec && !r.incompleto && q.ejemplo === e.ejemplo && q.letreros === e.letreros && q.sinNombres === e.sinNombres && (vacio || (q.controles.length === e.controles.length && q.controles.every(([t, k, v], i) => { const [t0, k0, v0] = e.controles[i]; return t === t0 && k === k0 && (t === 'p' ? cerca(v, v0, 1e-5) : v === v0); })))
    && (!e.paso || (q.paso.n === e.paso.n && cerca(q.paso.t, e.paso.t, 0.0051))) && (!c || (c.mira.every((x, i) => cerca(x, d.mira[i], 1e-3)) && cerca(c.alto, d.alto, 4e-4) && (cerca(c.giro, d.giro, 8e-4) || cerca(Math.abs(c.giro - d.giro), Math.PI * 2, 8e-4)) && cerca(c.lejos / d.lejos, 1, 1e-3) && cerca(c.razon / d.razon, 1, 0.012) && cerca(c.forma / d.forma, 1, 0.006))), `${t} → ${JSON.stringify(r)}`);
  ok(`${sec}: cabe en un QR`, codigoQR(`${SITIO}#${t}`) !== null, String(t.length));
}
igual('sin nada que guardar queda el enlace corto de siempre', escribirEnlace('enlace-ionico', {}), 'enlace-ionico');

/* ---------- los enlaces ya publicados ---------- */
for (const sec of reales) igual(`#${sec}`, leerEnlace(`#${sec}`), { seccion: sec, estado: {}, incompleto: false });
igual('pegado con la dirección entera', leerEnlace(`  ${SITIO}#enlace-ionico `).seccion, 'enlace-ionico');
for (const t of ['', '#', '#nada', '#enlace-nada', 'https://otra.cl/', '#e1.', '#e1.nada.AAAA', '#__proto__', '#constructor', '#e1.__proto__.AAAA', '#<img src=x onerror=alert(1)>', 'javascript:alert(1)#', null, undefined, 42, {}, '%E0%A4%A', 'x'.repeat(5000)]) igual(`no es un enlace: ${String(t).slice(0, 30)}`, leerEnlace(t), null);

/* ---------- dañados: jamás se cae y jamás inventa ---------- */
const bueno = escribirEnlace('sustancias-zoom', { ejemplo: 1234, controles: [['b', 5, true], ['b', 6, true], ['p', 9, 0.5]], camara: { mira: [0, 0, 0], giro: 1, alto: 1, lejos: 1 } });
igual('de una versión más nueva: abre la sección y avisa', leerEnlace(bueno.replace('e1.', 'e2.')), { seccion: 'sustancias-zoom', estado: {}, incompleto: true });
for (const [n, t] of [['cortado', bueno.slice(0, -5)], ['sin datos', 'e1.sustancias-zoom'], ['con datos vacíos', 'e1.sustancias-zoom.'], ['con algo pegado', `${bueno}.más`], ['con un punto final', `${bueno}.`], ['de otra sección', bueno.replace('sustancias-zoom', 'enlace-ionico')], ['larguísimo', `e1.sustancias-zoom.${'A'.repeat(700)}`]]) { const r = leerEnlace(t); ok(`${n}: abre la sección y avisa`, r && r.incompleto && JSON.stringify(r.estado) === '{}', JSON.stringify(r)); }
let colados = 0, distintos = 0;
for (let i = 0; i < 5000; i++) {
  const l = [...(i % 2 ? bueno : escribirEnlace(reales[hasta(reales.length)], { ...alAzar(), letreros: 'pasar' }))], antes = l.join('');
  for (let k = 0; k <= hasta(4); k++) { const en = hasta(l.length), que = hasta(4); if (que === 0) l[en] = String.fromCharCode(32 + hasta(95)); else if (que === 1) l.splice(en, 1); else if (que === 2) l.splice(en, 0, String.fromCharCode(hasta(65536))); else l.length = Math.max(1, en); }
  const t = l.join(''); if (t === antes) continue; distintos++;
  try { const r = leerEnlace(t); if (r && !r.incompleto && r.estado.camara && t !== r.seccion) { const c = r.estado.camara; ok('lo que se cuela igual está dentro de los límites', c.mira.every((x) => Math.abs(x) <= 64) && c.lejos >= 0.12 && c.lejos <= 257 && r.estado.controles.length <= 40); colados++; } } catch (x) { ok('un enlace dañado no se cae', false, `${t}: ${x}`); }
}
ok(`la suma de control los descubre (${colados} de ${distintos} se colaron)`, colados < distintos * 0.012);
ok('cualquier letra cambiada se nota', [...bueno].every((c, i) => { if (i < bueno.lastIndexOf('.') + 1) return true; const r = leerEnlace(bueno.slice(0, i) + (c === 'A' ? 'B' : 'A') + bueno.slice(i + 1)); return r.incompleto; }));
{ const m = escribirEnlace('libre', { controles: Array.from({ length: 500 }, (_, i) => ['b', i, true]) }); ok('no crece sin tope: quedan los últimos', m.length <= TOPE && leerEnlace(m).estado.controles.length === 40 && leerEnlace(m).estado.controles[39][1] === 499, String(m.length)); }

/* ---------- la distancia en otra pantalla ---------- */
{ const c = { lejos: 9, razon: 0.5, forma: 1366 / 768 }; ok('en una pantalla de la misma forma, la misma distancia', lejosEn(c, { forma: 1920 / 1080, casa: 30 }) === 9); ok('en el celular, igual de cerca respecto del encuadre', lejosEn(c, { forma: 390 / 844, casa: 30 }) === 15); }

/* ---------- a qué dirección apunta ---------- */
for (const [de, a] of [['http://em3d.localhost/#x', SITIO], ['file:///C:/clase/Espacio.html', SITIO], ['http://localhost:8080/', SITIO], ['http://127.0.0.1:5500/index.html', SITIO], ['http://[::1]:80/', SITIO], ['about:blank', SITIO], ['', SITIO], [`${SITIO}?a=1#libre`, SITIO], [`${SITIO}index.html#libre`, SITIO], ['https://miescuela.cl/em3d/#libre', 'https://miescuela.cl/em3d/']]) igual(`desde «${de}»`, direccionBase(de, SITIO), a);
igual('caracteres de la dirección publicada', SITIO.length, 51);
console.log(`estado: ${van - fallas} de ${van} (el enlace más largo de la prueba: ${largo + SITIO.length + 1} caracteres)`);
if (fallas) process.exit(1);
