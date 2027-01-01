// Validador de "Presets de clase" (Fase 9, bloque C). Puro: sin página ni three.js.
// Lo revisa tools/pruebas/presets.mjs. Nunca lanza por datos malos: devuelve { ok, preset, errores, avisos }.
// Todo texto queda como TEXTO PLANO: la vista lo pone con textContent; aquí se limpian caracteres de control
// y de dirección (bidi), se normaliza (NFC) y se corta al largo máximo.

import { guionDeClase } from './preguntas_calc.js'; // ese módulo usa las limpiezas de este: se llaman entre sí solo dentro de funciones

export const FORMATO = 'em3d-preset';
export const VERSION_ESQUEMA = 1;
export const LIMITES = Object.freeze({
  bytes: 262144,          // 256 KiB por archivo
  titulo: 80, curso: 40, consigna: 600, autor: 80,
  pregunta: 300, opcion: 120, por: 300, opcionesMin: 2, opcionesMax: 5,
  preguntasPorOA: 20, oasTicket: 20, seccionesCierre: 30, preguntasPorSeccion: 5,
  ruta: 40, nota: 600, notas: 40, paradas: 30, minutos: 120, tituloPaso: 60, notaPaso: 600, enlace: 600, contenidoPorLista: 40, idTexto: 40, profundidad: 8,
});
const PROHIBIDAS = new Set(['__proto__', 'prototype', 'constructor']);
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const ID = /^[a-z0-9][a-z0-9_-]*$/;
const OA_ID = /^(7r|(7|8|1m|2m)-\d{1,2})$/; // '7r' es el repaso de 7.° básico en curriculo.js

/* ---------- texto plano ---------- */
export function textoPlano(x, max, { lineas = false } = {}) {
  if (typeof x !== 'string') return null;
  let t = x.normalize('NFC').replace(/\r\n?/g, '\n').replace(CONTROL, '');
  t = lineas ? t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n') : t.replace(/\s+/g, ' ');
  t = t.trim();
  return [...t].length > max ? [...t].slice(0, max).join('') : t;
}

/* ---------- lectura segura ---------- */
// Lee el texto del archivo; revisa tamaño y JSON; reconstruye el objeto sin claves peligrosas.
export function leerArchivo(texto, cat = CATALOGO_VACIO) {
  if (typeof texto !== 'string') return fallo('archivo', 'No se pudo leer el archivo.');
  const bytes = new TextEncoder().encode(texto).length;
  if (bytes > LIMITES.bytes) return fallo('tamano', `El archivo pesa ${Math.ceil(bytes / 1024)} KB; el máximo es ${LIMITES.bytes / 1024} KB.`);
  let crudo;
  try { crudo = JSON.parse(texto.replace(/^\uFEFF/, '')); } catch { return fallo('json', 'El archivo no es un preset válido (JSON con errores).'); }
  const limpio = clonarSeguro(crudo, 0);
  if (limpio === FALLO_PROF) return fallo('profundidad', 'El archivo tiene demasiados niveles anidados.');
  return validarPreset(limpio, cat);
}
const FALLO_PROF = Symbol('prof');
// Exportada para la prueba: copia sin claves peligrosas (__proto__, prototype, constructor).
export const limpiarObjeto = (x) => clonarSeguro(x, 0);
function clonarSeguro(x, nivel) {
  if (nivel > LIMITES.profundidad) return FALLO_PROF;
  if (Array.isArray(x)) { const out = []; for (const y of x) { const c = clonarSeguro(y, nivel + 1); if (c === FALLO_PROF) return c; out.push(c); } return out; }
  if (x && typeof x === 'object') {
    const out = Object.create(null);
    for (const k of Object.keys(x)) { if (PROHIBIDAS.has(k)) continue; const c = clonarSeguro(x[k], nivel + 1); if (c === FALLO_PROF) return c; out[k] = c; }
    return out;
  }
  return x;
}
const fallo = (codigo, mensaje) => ({ ok: false, preset: null, errores: [{ campo: '', codigo, mensaje }], avisos: [] });

/* ---------- validación ---------- */
// cat: catálogo de la app (lo arma la vista; en Node se pasa uno de prueba)
//   { seccionExiste(modo, sub) → bool, oaExiste(id) → bool, molecula(id) → bool, compuesto(formula) → bool }
export function validarPreset(obj, cat = CATALOGO_VACIO) {
  const errores = [], avisos = [];
  const err = (campo, codigo, mensaje) => errores.push({ campo, codigo, mensaje });
  const avi = (campo, codigo, mensaje) => avisos.push({ campo, codigo, mensaje });
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return fallo('raiz', 'El preset debe ser un objeto JSON.');
  if (obj.formato !== FORMATO) err('formato', 'formato', 'Este archivo no es un preset de Espacio Molecular 3D.');
  if (!Number.isInteger(obj.version)) err('version', 'version', 'Falta la versión del esquema.');
  else if (obj.version > VERSION_ESQUEMA) err('version', 'version_nueva', `El preset es de una versión más nueva (esquema ${obj.version}). Actualice la app.`);
  else if (obj.version < 1) err('version', 'version', 'Versión de esquema no válida.');
  if (errores.length) return { ok: false, preset: null, errores, avisos };

  const conocidas = new Set(['formato', 'version', 'ficha', 'preguntas', 'aula', 'creado', 'app']);
  for (const k of Object.keys(obj)) if (!conocidas.has(k)) avi(k, 'campo_desconocido', `Se ignoró el campo “${textoPlano(k, 40)}”.`);

  const preset = { formato: FORMATO, version: VERSION_ESQUEMA, ficha: null, preguntas: { ticket: {}, modoTicket: 'agregar', cierre: {}, modoCierre: 'agregar' }, aula: { ruta: [], docente: null, contenido: { libre: [], nomenclatura: [] } } };
  preset.creado = typeof obj.creado === 'string' && /^\d{4}-\d{2}-\d{2}/.test(obj.creado) ? obj.creado.slice(0, 25) : null;
  preset.app = typeof obj.app === 'string' && /^\d+\.\d+\.\d+$/.test(obj.app) ? obj.app : null;

  // ficha (obligatoria)
  const f = obj.ficha;
  if (!f || typeof f !== 'object') err('ficha', 'ficha', 'Falta la ficha de la actividad.');
  else {
    const titulo = textoPlano(f.titulo, LIMITES.titulo);
    if (!titulo) err('ficha.titulo', 'vacio', 'La actividad necesita un título.');
    if (typeof f.titulo === 'string' && [...f.titulo.trim()].length > LIMITES.titulo) avi('ficha.titulo', 'cortado', `El título se cortó a ${LIMITES.titulo} caracteres.`);
    const ficha = { titulo, curso: textoPlano(f.curso, LIMITES.curso) || '', consigna: textoPlano(f.consigna, LIMITES.consigna, { lineas: true }) || '', autor: textoPlano(f.autor, LIMITES.autor) || '', inicio: null };
    if (f.inicio != null) {
      const s = seccion(f.inicio);
      if (!s || !cat.seccionExiste(s[0], s[1])) avi('ficha.inicio', 'seccion', 'La sección de inicio no existe en esta versión: se abrirá la portada.');
      else ficha.inicio = s;
    }
    preset.ficha = ficha;
  }

  // preguntas
  const p = obj.preguntas;
  if (p != null) {
    if (typeof p !== 'object') avi('preguntas', 'tipo', 'Se ignoraron las preguntas (formato no válido).');
    else {
      preset.preguntas.modoTicket = p.modoTicket === 'reemplazar' ? 'reemplazar' : 'agregar';
      preset.preguntas.modoCierre = p.modoCierre === 'reemplazar' ? 'reemplazar' : 'agregar';
      const tk = p.ticket && typeof p.ticket === 'object' ? Object.keys(p.ticket) : [];
      if (tk.length > LIMITES.oasTicket) avi('preguntas.ticket', 'muchos', `Solo se usan los primeros ${LIMITES.oasTicket} OA.`);
      for (const oa of tk.slice(0, LIMITES.oasTicket)) {
        if (!OA_ID.test(oa) || !cat.oaExiste(oa)) { avi(`preguntas.ticket.${textoPlano(oa, 12)}`, 'oa', `El OA “${textoPlano(oa, 12)}” no existe en esta versión.`); continue; }
        const lista = listaPreguntas(p.ticket[oa], `preguntas.ticket.${oa}`, LIMITES.preguntasPorOA, err, avi);
        if (lista.length) preset.preguntas.ticket[oa] = lista;
      }
      if (preset.preguntas.modoTicket === 'reemplazar') for (const oa of Object.keys(preset.preguntas.ticket)) if (preset.preguntas.ticket[oa].length < 2) err(`preguntas.ticket.${oa}`, 'pocas', 'Para reemplazar el banco de un OA se necesitan al menos 2 preguntas.');
      const ck = p.cierre && typeof p.cierre === 'object' ? Object.keys(p.cierre) : [];
      if (ck.length > LIMITES.seccionesCierre) avi('preguntas.cierre', 'muchos', `Solo se usan las primeras ${LIMITES.seccionesCierre} secciones.`);
      for (const k of ck.slice(0, LIMITES.seccionesCierre)) {
        const s = seccion(k);
        if (!s || !cat.seccionExiste(s[0], s[1])) { avi(`preguntas.cierre.${textoPlano(k, 40)}`, 'seccion', `La sección “${textoPlano(k, 40)}” no existe en esta versión.`); continue; }
        const lista = listaPreguntas(p.cierre[k], `preguntas.cierre.${k}`, LIMITES.preguntasPorSeccion, err, avi);
        if (lista.length) preset.preguntas.cierre[s.join('/')] = lista;
      }
      // el guion de preguntas del Modo docente (1.6.0). Solo se escribe si viene: así la huella de las clases de antes no cambia
      if (p.guion != null) {
        const g = guionDeClase(p.guion, (k) => { const s = seccion(k); return !!s && cat.seccionExiste(s[0], s[1]); }, (t) => avi('preguntas.guion', 'guion', t));
        if (g) preset.preguntas.guion = g;
      }
    }
  }

  // aula
  const a = obj.aula;
  if (a != null && typeof a === 'object') {
    if (Array.isArray(a.ruta)) {
      if (a.ruta.length > LIMITES.ruta) avi('aula.ruta', 'muchos', `La ruta se cortó a ${LIMITES.ruta} secciones.`);
      const vistas = new Set();
      for (const r of a.ruta.slice(0, LIMITES.ruta)) {
        const s = seccion(r);
        if (!s || !cat.seccionExiste(s[0], s[1])) { avi('aula.ruta', 'seccion', `Se saltó una sección que no existe (“${textoPlano(String(r), 40)}”).`); continue; }
        const k = s.join('/'); if (vistas.has(k)) { avi('aula.ruta', 'repetida', `“${k}” estaba repetida.`); continue; }
        vistas.add(k); preset.aula.ruta.push(s);
      }
    }
    if (a.docente && typeof a.docente === 'object') preset.aula.docente = { activo: a.docente.activo === true, respuestasOcultas: a.docente.respuestasOcultas !== false };
    const c = a.contenido && typeof a.contenido === 'object' ? a.contenido : {};
    for (const [lista, existe] of [['libre', cat.molecula], ['nomenclatura', cat.compuesto]]) {
      if (!Array.isArray(c[lista])) continue;
      const vistos = new Set();
      for (const x of c[lista].slice(0, LIMITES.contenidoPorLista)) {
        const t = textoPlano(x, LIMITES.idTexto);
        if (!t || !existe(t)) { avi(`aula.contenido.${lista}`, 'desconocido', `Se ignoró “${t || '?'}”: no está en la app.`); continue; }
        if (!vistos.has(t)) { vistos.add(t); preset.aula.contenido[lista].push(t); }
      }
      if (c[lista].length > LIMITES.contenidoPorLista) avi(`aula.contenido.${lista}`, 'muchos', `Solo se usan los primeros ${LIMITES.contenidoPorLista}.`);
    }
    // «Lo vi en mi curso» (1.6.0). Solo se escribe si hay notas: así la huella de las clases de antes no cambia
    // la secuencia con tiempos (1.6.0), por la misma razón: solo si trae pasos. Las versiones anteriores leen «ruta» y se la saltan sin quejarse
    const paradas = paradasLimpias(a.paradas, cat, avi);
    if (paradas.length) {
      preset.aula.paradas = paradas;
      if (!preset.aula.ruta.length) for (const { s } of paradas) if (!preset.aula.ruta.some((r) => r.join('/') === s.join('/'))) preset.aula.ruta.push(s.slice());
    }
    const notas = notasLimpias(a.notas, cat.seccionExiste);
    if (notas) preset.aula.notas = notas;
    else if (a.notas != null) avi('aula.notas', 'notas', 'Se ignoraron las notas del docente: no se pudieron leer.');
  } else if (a != null) avi('aula', 'tipo', 'Se ignoró la configuración de aula (formato no válido).');

  return { ok: errores.length === 0, preset: errores.length ? null : congelar(preset), errores, avisos };
}

// Acepta ['enlace','ionico'], 'enlace/ionico', 'enlace-ionico' (como el #hash) o ['libre', null].
export function seccion(x) {
  let m, s;
  if (Array.isArray(x)) [m, s] = x;
  else if (typeof x === 'string') [m, s] = x.includes('/') ? x.split('/') : x.split(/-(.+)/);
  else return null;
  if (typeof m !== 'string' || !ID.test(m) || m.length > LIMITES.idTexto) return null;
  if (s === undefined || s === '' || s === null) return [m, null];
  if (typeof s !== 'string' || !ID.test(s) || s.length > LIMITES.idTexto) return null;
  return [m, s];
}

/** Notas del docente {'modo-sub': texto}: solo texto plano, con tope, y de secciones que existen. Sin ninguna: null */
export function notasLimpias(x, existe) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const r = {};
  for (const k of Object.keys(x).slice(0, LIMITES.notas)) {
    const s = seccion(k), t = s && existe(s[0], s[1]) ? textoPlano(x[k], LIMITES.nota, { lineas: true }) : null;
    if (t) r[s.filter(Boolean).join('-')] = t;
  }
  return Object.keys(r).length ? r : null;
}

/** Los pasos de una secuencia: { s: sección, min, tipo: etapa 5E (0: ninguna), t: título, m: momento o e: vista exacta, nota, itr: parte interrogando, h: herramienta } */
export function paradasLimpias(x, cat, avi = () => {}) {
  if (x == null) return [];
  if (!Array.isArray(x)) { avi('aula.paradas', 'tipo', 'Se ignoró la secuencia de la clase (formato no válido).'); return []; }
  if (x.length > LIMITES.paradas) avi('aula.paradas', 'muchos', `La secuencia se cortó a ${LIMITES.paradas} pasos.`);
  const l = [];
  for (const p of x.slice(0, LIMITES.paradas)) {
    const s = p && typeof p === 'object' ? seccion(p.s) : null;
    if (!s || !cat.seccionExiste(s[0], s[1])) { avi('aula.paradas', 'seccion', 'Se saltó un paso de una sección que no existe en esta versión.'); continue; }
    const q = { s, min: Number.isFinite(p.min) ? Math.max(1, Math.min(LIMITES.minutos, Math.round(p.min))) : 5, tipo: Number.isInteger(p.tipo) && p.tipo >= 0 && p.tipo <= 5 ? p.tipo : 0 };
    const t = textoPlano(p.t, LIMITES.tituloPaso), nota = textoPlano(p.nota, LIMITES.notaPaso, { lineas: true });
    if (t) q.t = t;
    const de = typeof p.e === 'string' && p.e.length <= LIMITES.enlace ? /^e1\.([a-z0-9-]+)\.[\w-]+$/.exec(p.e) : null;
    if (de && de[1] === s.filter(Boolean).join('-')) q.e = p.e; else if (Number.isInteger(p.m) && p.m >= 1 && p.m <= 5) q.m = p.m;
    if (nota) q.nota = nota;
    if (p.itr === true) q.itr = true;
    if (p.h === 'ticket' || p.h === 'compartir') q.h = p.h;
    l.push(q);
  }
  return l;
}

function listaPreguntas(x, campo, max, err, avi) {
  if (!Array.isArray(x)) { avi(campo, 'tipo', 'Se esperaba una lista de preguntas.'); return []; }
  if (x.length > max) avi(campo, 'muchos', `Solo se usan las primeras ${max} preguntas.`);
  const out = [], vistas = new Set();
  x.slice(0, max).forEach((q, i) => {
    const c = `${campo}[${i}]`;
    if (!q || typeof q !== 'object') { err(c, 'tipo', 'La pregunta no tiene el formato esperado.'); return; }
    const texto = textoPlano(q.q, LIMITES.pregunta, { lineas: true });
    if (!texto) { err(c + '.q', 'vacio', 'La pregunta no tiene texto.'); return; }
    if (!Array.isArray(q.op)) { err(c + '.op', 'tipo', 'Faltan las alternativas.'); return; }
    const op = q.op.map((o) => textoPlano(o, LIMITES.opcion)).filter(Boolean);
    if (op.length < LIMITES.opcionesMin || op.length > LIMITES.opcionesMax) { err(c + '.op', 'cantidad', `Cada pregunta lleva de ${LIMITES.opcionesMin} a ${LIMITES.opcionesMax} alternativas.`); return; }
    if (new Set(op.map(normal)).size !== op.length) { err(c + '.op', 'repetida', 'Hay alternativas repetidas.'); return; }
    // ok puede ser el índice (0, 1, 2…) o el texto exacto de la alternativa correcta
    let ok = Number.isInteger(q.ok) ? q.ok : op.findIndex((o) => normal(o) === normal(textoPlano(q.ok, LIMITES.opcion) || ''));
    if (!(ok >= 0 && ok < op.length)) { err(c + '.ok', 'correcta', 'La respuesta correcta no está entre las alternativas.'); return; }
    if (vistas.has(normal(texto))) { avi(c, 'repetida', 'Pregunta repetida: se usa una vez.'); return; }
    vistas.add(normal(texto));
    out.push({ id: `preset-${out.length}`, q: texto, op, ok, por: textoPlano(q.por, LIMITES.por, { lineas: true }) || '' });
  });
  return out;
}
const normal = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
function congelar(x) { if (x && typeof x === 'object') { Object.values(x).forEach(congelar); Object.freeze(x); } return x; }
export const CATALOGO_VACIO = Object.freeze({ seccionExiste: () => false, oaExiste: () => false, molecula: () => false, compuesto: () => false });

/* ---------- exportar ---------- */
// JSON estable (mismo preset → mismos bytes): orden fijo de claves, 2 espacios, salto final.
export function serializarPreset(p, { app = null, ahora = null } = {}) {
  const orden = { formato: FORMATO, version: VERSION_ESQUEMA, app: app || p.app || null, creado: ahora || p.creado || null, ficha: p.ficha, preguntas: p.preguntas, aula: p.aula };
  return JSON.stringify(orden, null, 2) + '\n';
}
// Huella corta para el chip (FNV-1a de 32 bits sobre ficha + preguntas + aula) → 'a1b2c3d4'
export function huella(p) {
  let h = 0x811c9dc5;
  const nucleo = JSON.stringify({ ficha: p.ficha, preguntas: p.preguntas, aula: p.aula });   // sin fecha ni versión de app
  for (const b of new TextEncoder().encode(nucleo)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
// Nombre del archivo: "Preset · <título> 2026-12-17 10.42.json" (la vista usa nombreSeguro/fechaArchivo de la app)
export const nombreBase = (p) => `Preset · ${p.ficha?.titulo || 'Actividad'}`;

/* ---------- combinar con el banco (capa no destructiva) ---------- */
// Nunca muta el banco original: devuelve una lista nueva.
export function bancoConPreset(base, extra, modo) {
  const b = Array.isArray(base) ? base : [];
  if (!extra || !extra.length) return b.slice();
  return modo === 'reemplazar' ? extra.slice() : [...b, ...extra];
}

/* ---------- formato real de la app (Paso 0.4 de 9C) ---------- */
// Secciones donde la escena llama a cierre(app, clave, …) (src/modos/escenas/*.js). Lo vigila tools/pruebas/presets.mjs.
export const CIERRES = Object.freeze([
  'cargas/electroscopio', 'cargas/riesgos', 'circuitos/casa', 'circuitos/circuito', 'conservacion/abierto', 'conservacion/asado',
  'cotidianas/atmosfera', 'cotidianas/combustion', 'cotidianas/evidencias', 'cotidianas/fermentacion', 'cotidianas/neutralizacion',
  'cotidianas/oxidacion', 'cotidianas/rapidez', 'cotidianas/tipos', 'estequiometria/formula', 'estequiometria/fotosintesis',
  'estequiometria/limitante', 'estequiometria/mol', 'estequiometria/molar', 'estequiometria/proporciones', 'estequiometria/rendimiento',
  'experimentos/conveccion', 'experimentos/temperatura', 'generacion/generador', 'generacion/matriz', 'generacion/panel', 'generacion/pila',
  'modelos/chadwick', 'modelos/leyes', 'modelos/millikan', 'nomenclatura/casa', 'nomenclatura/clasificar', 'nomenclatura/estados',
  'nomenclatura/fabrica', 'nomenclatura/formacion', 'nomenclatura/pigmentos', 'sustancias/alotropos', 'sustancias/clasificar', 'sustancias/zoom', 'tabla/alcalinos',
  'vida/cadenas', 'vida/carbono', 'vida/nitrogeno', 'vida/recursos', 'vida/tierra', 'vida/traza',
]);
// “Transferencia de calor” junta dos pestañas: su cierre se llama 'experimentos/conveccion' (igual que el progreso)
export const claveCierre = (s) => { const k = Array.isArray(s) ? s.filter(Boolean).join('/') : String(s); return k === 'experimentos/calor' ? 'experimentos/conveccion' : k; };

// Pregunta del preset → forma del banco del ticket: { id, oa, q, op, ok, por } (ticket_datos.js)
export const aPreguntaTicket = (p, oa) => ({ id: p.id, oa, q: p.q, op: p.op.slice(), ok: p.ok, por: p.por || 'Esa es la respuesta correcta.', preset: true });
// … y a la de cierre(): { id, q, op, ok, si, no } (taller.js). `preset` hace que no marque hitos (D18) y se escriba como texto plano.
export const aPreguntaCierre = (p) => ({ id: p.id, q: p.q, op: p.op.slice(), ok: p.ok, si: p.por || 'Correcto.', no: 'Todavía no. Lea otra vez la pregunta y elija de nuevo.', preset: true });

/* ---------- catálogo real: lo arma presets.js con MODOS, OAS, MOLECULAS y todos() de nomenclatura ---------- */
// modos: [{ id, subs?: [{ id }] }] · oas, moleculas, compuestos: listas de identificadores (texto)
export function catalogoDe({ modos = [], oas = [], moleculas = [], compuestos = [] } = {}) {
  const partes = new Map(modos.filter((m) => m && m.id !== 'inicio').map((m) => [m.id, new Set((m.subs || []).map((s) => s.id))]));
  const O = new Set(oas), M = new Set(moleculas), C = new Set(compuestos);
  return Object.freeze({
    // un modo con partes pide una de ellas; un modo sin partes (libre, reacciones…) va con sub = null
    seccionExiste: (modo, sub) => { const p = partes.get(modo); return !!p && (p.size ? sub != null && p.has(sub) : sub == null); },
    oaExiste: (id) => O.has(id),
    molecula: (id) => M.has(id),
    compuesto: (f) => C.has(f),
  });
}
