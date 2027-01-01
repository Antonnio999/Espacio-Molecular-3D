// El enlace que lleva a la misma vista (1.5.0, bloque E). Puro: sin página ni three.js. Lo revisa tools/pruebas/estado.mjs.
//
//   #sustancias-zoom                    el de siempre: abre la sección. Sirve para siempre
//   #e1.sustancias-zoom.<estado>        la sección y cómo estaba: ejemplo, paso, perillas, capas, letreros, «sin nombres», cámara y lo armado
//
// <estado> son bytes en base64url: [suma de control][bloque][bloque]… Cada bloque parte con un byte: qué es (4 bits) y cuánto trae (4 bits). Los
// controles se reconocen por la huella de su nombre, no por su lugar en la pantalla: agregar un botón nuevo no rompe un enlace ya impreso.
// El enlace viene de afuera: nada de lo que trae se usa sin revisar, y si algo no calza se abre la sección y se avisa.
import { escribirArmado, leerArmado } from './armado_calc.js';

export const TOPE = 600; // caracteres
export const MARCA = 'e1.';

// Secciones con las que se han publicado enlaces. Un QR impreso en una guía debe servir en muchos años: NO se borra ni se reordena; solo se agrega al
// final. Si una sección cambia de nombre, el viejo se deja aquí y se anota en MUDADAS.
export const DICCIONARIO = Object.freeze(`libre materia-estados materia-mezclas entorno-universo entorno-cuerpo entorno-aire entorno-corteza entorno-chon entorno-bio entorno-litio vida-tierra vida-carbono vida-nitrogeno vida-cadenas vida-traza vida-recursos modelos-cuatro modelos-democrito modelos-leyes modelos-dalton modelos-thomson modelos-millikan modelos-rutherford modelos-bohr modelos-cuantico modelos-chadwick modelos-comparar atomo-armar atomo-isotopos atomo-particulas tabla-tabla3d tabla-historia tabla-propiedades tabla-alcalinos tabla-armar sustancias-zoom sustancias-clasificar sustancias-alotropos enlace-formacion enlace-octeto enlace-prediccion enlace-covalente enlace-ionico enlace-metalico enlace-redes enlace-propiedades fuerzas-geometria fuerzas-polaridad fuerzas-puentes fuerzas-dipolo experimentos-electrica experimentos-globo experimentos-llama experimentos-calor experimentos-conveccion experimentos-temperatura cargas-electroscopio cargas-riesgos circuitos-circuito circuitos-casa generacion-pila generacion-panel generacion-generador generacion-matriz cotidianas-evidencias cotidianas-fermentacion cotidianas-combustion cotidianas-oxidacion cotidianas-rapidez cotidianas-tipos cotidianas-neutralizacion cotidianas-atmosfera reacciones estequiometria-mol estequiometria-molar estequiometria-proporciones estequiometria-limitante estequiometria-rendimiento estequiometria-fotosintesis estequiometria-formula conservacion-abierto conservacion-asado conservacion-datos nomenclatura-fabrica nomenclatura-estados nomenclatura-formacion nomenclatura-clasificar nomenclatura-nombres nomenclatura-casa desafios nomenclatura-pigmentos`.split(' '));
export const MUDADAS = Object.freeze({}); // 'nombre-viejo': 'nombre-nuevo'

/* ---------- bytes y letras ---------- */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function aLetras(b) {
  let s = '';
  for (let i = 0; i < b.length; i += 3) { const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0); s += ABC[n >> 18] + ABC[(n >> 12) & 63] + (i + 1 < b.length ? ABC[(n >> 6) & 63] : '') + (i + 2 < b.length ? ABC[n & 63] : ''); }
  return s;
}
export function deLetras(s) {
  if (!/^[\w-]*$/.test(s) || s.length % 4 === 1) return null;
  const r = [];
  for (let i = 0; i < s.length; i += 4) { const v = [0, 1, 2, 3].map((k) => (i + k < s.length ? ABC.indexOf(s[i + k]) : 0)), n = (v[0] << 18) | (v[1] << 12) | (v[2] << 6) | v[3], q = s.length - i; r.push(n >> 16); if (q > 2) r.push((n >> 8) & 255); if (q > 3) r.push(n & 255); }
  return r;
}
// CRC-8 sobre la sección y los datos: una letra cambiada, perdida o de más se nota
const suma = (b) => { let c = 0x5a; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = c & 128 ? ((c << 1) ^ 0x07) & 255 : c << 1; } return c; };
/** La huella de un nombre: 16 bits (FNV-1a plegada). Sin mayúsculas ni tildes, para que una corrección de ortografía no rompa un enlace */
export function huella(t) {
  let h = 0x811c9dc5;
  for (const x of new TextEncoder().encode(String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim())) { h ^= x; h = Math.imul(h, 0x01000193) >>> 0; }
  return (h >>> 16) ^ (h & 0xffff);
}

/* ---------- los campos ---------- */
// qué es cada bloque: solo se agrega al final
const EJEMPLO = 1, PASO = 2, PRENDE = 3, APAGA = 4, PERILLA = 5, LISTA = 6, LETREROS = 7, SIN_NOMBRES = 8, CAMARA = 9;
const ARMADO = 10; // 1.6.0: lo armado a mano en el Laboratorio (armado_calc.js), en bloques de hasta 15 bytes, uno tras otro. La 1.5.0 se los salta: abre el Laboratorio con la cámara
export const NIVELES = ['todos', 'pasar', 'ninguno'], TAPA = ['todo', 'nombres', 'formulas', 'numeros'];
const MAX_CONTROLES = 40;
const entre = (x, a, b) => Math.min(b, Math.max(a, x)), u16 = (x) => [(x >> 8) & 255, x & 255];
const esNum = (x) => typeof x === 'number' && Number.isFinite(x);

// la cámara, 13 bytes. mira: a qué punto de la escena (±64) · giro y alto, en radianes · lejos: distancia a ese punto. Para una pantalla de otra
// forma van además lo cerca que está respecto del encuadre de la app (razon: 1 es igual) y la forma de la pantalla en que se compartió (forma)
const cam16 = (x) => Math.round((entre(x, -64, 64) + 64) / 128 * 65535), decam16 = (n) => n / 65535 * 128 - 64;
const enLog = (x, a, b, tope) => Math.round((entre(Math.log2(entre(x, 1e-6, 1e6)), a, b) - a) / (b - a) * tope), deLog = (n, a, b, tope) => 2 ** (n / tope * (b - a) + a);
const VUELTA = Math.PI * 2;
function bytesCamara({ mira, giro, alto, lejos, razon = 1, forma = 1 }) {
  const g = Math.round((((giro % VUELTA) + VUELTA) % VUELTA) / VUELTA * 4096) % 4096, a = Math.round(entre(alto, 0, Math.PI) / Math.PI * 4095);
  return [...mira.flatMap((x) => u16(cam16(x))), g >> 4, ((g & 15) << 4) | (a >> 8), a & 255, ...u16(enLog(lejos, -3, 8, 65535)), enLog(razon, -4, 4, 255), enLog(forma, -2, 2, 255)];
}
const camaraDe = (b) => ({ mira: [0, 2, 4].map((i) => decam16((b[i] << 8) | b[i + 1])), giro: ((b[6] << 4) | (b[7] >> 4)) / 4096 * VUELTA, alto: (((b[7] & 15) << 8) | b[8]) / 4095 * Math.PI, lejos: deLog((b[9] << 8) | b[10], -3, 8, 65535), razon: deLog(b[11], -4, 4, 255), forma: deLog(b[12], -2, 2, 255) });
/** ¿Con qué distancia se ve lo mismo? En una pantalla de la misma forma, la misma; en otra, igual de cerca respecto del encuadre de la app */
export const lejosEn = (c, { forma, casa }) => (Math.abs(Math.log2(forma / c.forma)) < 0.06 ? c.lejos : c.razon * casa);

/**
 * estado: { ejemplo: huella, paso: { n, t (centésimas) }, controles: [['b', huella, sí o no] | ['p', huella, 0…1] | ['l', huella, huella]], en el orden
 *   en que se tocaron, letreros, sinNombres, camara, armado }. Todo es opcional. Devuelve lo que va después del «#». Si lo armado no cabe, va todo lo
 *   demás: quien lo pide mira con leerEnlace() si «armado» quedó adentro
 */
export function escribirEnlace(seccion, e = {}) {
  const b = [], bloque = (que, l) => { b.push((que << 4) | l.length, ...l); };
  if (Number.isInteger(e.ejemplo)) bloque(EJEMPLO, u16(e.ejemplo));
  for (const [que, k, v] of (e.controles || []).slice(-MAX_CONTROLES)) { // si no caben todos, los últimos que se tocaron
    if (que === 'b') bloque(v ? PRENDE : APAGA, u16(k)); else if (que === 'l') bloque(LISTA, [...u16(k), ...u16(v)]); else if (que === 'p') bloque(PERILLA, [...u16(k), ...u16(Math.round(entre(v, 0, 1) * 65535))]);
  }
  if (e.paso && esNum(e.paso.t)) bloque(PASO, [entre(e.paso.n | 0, 0, 255), ...u16(Math.round(entre(e.paso.t, 0, 655) * 100))]);
  if (NIVELES.includes(e.letreros)) bloque(LETREROS, [NIVELES.indexOf(e.letreros)]);
  if (TAPA.includes(e.sinNombres)) bloque(SIN_NOMBRES, [TAPA.indexOf(e.sinNombres)]);
  if (e.camara) bloque(CAMARA, bytesCamara(e.camara));
  const armado = e.armado && escribirArmado(e.armado);
  if (armado) for (let i = 0; i < armado.length; i += 15) bloque(ARMADO, armado.slice(i, i + 15));
  if (!b.length) return seccion;
  const s = `${MARCA}${seccion}.${aLetras([suma([...new TextEncoder().encode(seccion), ...b]), ...b])}`;
  return s.length <= TOPE ? s : armado ? escribirEnlace(seccion, { ...e, armado: null }) : seccion;
}

/**
 * Lee lo que venga detrás del «#». existe(id): ¿esa sección está en esta versión? Nunca lanza. Devuelve null si no es un enlace de la app, o
 * { seccion, estado, incompleto }: con «incompleto» se abre la sección tal como parte y se avisa
 */
export function leerEnlace(texto, existe = (s) => DICCIONARIO.includes(s)) {
  let t = String(texto ?? '');
  if (t.length > 4096) return null; // ni se mira
  const i = t.indexOf('#'); if (i >= 0) t = t.slice(i + 1);
  t = t.trim();
  if (/%[0-9a-f]{2}/i.test(t)) { try { t = decodeURIComponent(t); } catch (_) { /* sigue tal cual */ } }
  const deVerdad = (s) => { const q = Object.prototype.hasOwnProperty.call(MUDADAS, s) ? MUDADAS[s] : s; return /^[a-z0-9][a-z0-9-]{0,60}$/.test(q) && existe(q) ? q : null; };
  if (!/^e\d+\./.test(t)) { const s = deVerdad(t); return s ? { seccion: s, estado: {}, incompleto: false } : null; }
  const [version, nombre = '', datos = ''] = t.split('.'), seccion = deVerdad(nombre);
  if (!seccion) return null;
  const mal = { seccion, estado: {}, incompleto: true };
  if (`${version}.` !== MARCA || t.length > TOPE || t.split('.').length !== 3) return mal; // de una versión más nueva, cortado o con algo pegado
  const b = deLetras(datos);
  if (!b || b.length < 3 || aLetras(b) !== datos || suma([...new TextEncoder().encode(nombre), ...b.slice(1)]) !== b[0]) return mal;
  const e = { controles: [] }, armado = []; let k = 1, van = 0;
  while (k < b.length) {
    const que = b[k] >> 4, n = b[k] & 15, d = b.slice(k + 1, k + 1 + n), v = (j) => (d[j] << 8) | d[j + 1];
    if (d.length < n) return mal;
    k += 1 + n;
    if ([PRENDE, APAGA, PERILLA, LISTA].includes(que) && ++van > MAX_CONTROLES) return mal;
    if (que === ARMADO) { armado.push(...d); continue; }
    const largo = { [EJEMPLO]: 2, [PASO]: 3, [PRENDE]: 2, [APAGA]: 2, [PERILLA]: 4, [LISTA]: 4, [LETREROS]: 1, [SIN_NOMBRES]: 1, [CAMARA]: 13 }[que];
    if (largo === undefined) continue; // un campo que esta versión no conoce: se salta
    if (largo !== n) return mal;
    if (que === EJEMPLO) e.ejemplo = v(0); else if (que === PASO) e.paso = { n: d[0], t: v(1) / 100 };
    else if (que === PRENDE || que === APAGA) e.controles.push(['b', v(0), que === PRENDE]);
    else if (que === PERILLA) e.controles.push(['p', v(0), v(2) / 65535]); else if (que === LISTA) e.controles.push(['l', v(0), v(2)]);
    else if (que === LETREROS) { if (d[0] >= NIVELES.length) return mal; e.letreros = NIVELES[d[0]]; } else if (que === SIN_NOMBRES) { if (d[0] >= TAPA.length) return mal; e.sinNombres = TAPA[d[0]]; } else if (que === CAMARA) e.camara = camaraDe(d);
  }
  if (armado.length) { e.armado = leerArmado(armado); if (!e.armado) return mal; }
  return { seccion, estado: e, incompleto: false };
}

/** La dirección que codifican el QR y «Copiar»: en la web, la misma página; desde el programa o el archivo suelto, la web publicada */
export function direccionBase(lugar, publica) {
  try { const u = new URL(lugar); if (/^https?:$/.test(u.protocol) && !/(^|\.)localhost$|^127\.|^\[/.test(u.hostname)) return `${u.origin}${u.pathname}`.replace(/index\.html$/, ''); } catch (_) { /* no es una dirección */ }
  return publica;
}
