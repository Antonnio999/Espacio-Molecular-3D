// Preguntas del Modo docente (1.6.0): reglas puras de los guiones. Sin página: lo revisa tools/pruebas/preguntas.mjs.
//
// Una pregunta: { t: tipo, e: etapa, q: enunciado, r: respuesta esperada, p: pista, op: alternativas, ok: cuál es la correcta, v: ¿es verdadera? }
// Un guion: { id, nombre, s: { 'modo-sub': [entradas] } } y una entrada es { id, off: escondida, x: lo escrito por el docente }.
//   id 'app' es la pregunta de siempre de la sección, 'b1'… las del banco (por su lugar) y 'm1'… las propias.
//   Solo se guarda lo que cambió: las del banco van por su id, así las correcciones de una versión nueva llegan solas y
//   siempre se puede volver a la original. Una pregunta nueva del banco aparece al final aunque el guion sea de antes.
// Todo texto es plano: la vista lo escribe con textContent. Lo que viene de un archivo se limpia y se corta aquí.
import { textoPlano, limpiarObjeto, seccion } from './preset_calc.js';

export const FORMATO = 'em3d-preguntas';
export const VERSION = 1;
export const LIMITES = Object.freeze({ bytes: 1048576, nombre: 60, pregunta: 300, opcion: 120, respuesta: 600, pista: 200, opcionesMin: 2, opcionesMax: 5, porSeccion: 300, guiones: 40 });
export const TIPOS = Object.freeze([
  ['abierta', 'Respuesta abierta u oral', 'Para conversar'],
  ['alternativas', 'Alternativas', 'Elijan una alternativa'],
  ['vf', 'Verdadero o falso', '¿Verdadero o falso?'],
  ['prediccion', 'Predicción', 'Predigan antes de mirar'],
]);
export const ETAPAS = Object.freeze([['explorar', 'Explorar'], ['comprender', 'Comprender'], ['aplicar', 'Aplicar'], ['desafiar', 'Desafiar']]);
const ES_TIPO = new Set(TIPOS.map(([t]) => t)), ES_ETAPA = new Set(ETAPAS.map(([e]) => e));
export const nombreTipo = (t) => (TIPOS.find(([x]) => x === t) || TIPOS[0])[1];
export const rotuloTipo = (t) => (TIPOS.find(([x]) => x === t) || TIPOS[0])[2];
export const nombreEtapa = (e) => (ETAPAS.find(([x]) => x === e) || ['', ''])[1];
export const LETRAS = 'ABCDE';
export const esPropia = (id) => /^m\d+$/.test(id);

/* ---------- las que trae la app ---------- */
// las alternativas del banco están escritas con la correcta primero: aquí cambia de lugar, siempre al mismo para cada pregunta
export function barajar(op, ok, clave) {
  let h = 0; for (const c of clave) h = (Math.imul(h, 31) + c.codePointAt(0)) >>> 0;
  const n = op.length, d = h % n, l = op.map((_, i) => op[(i + d) % n]);
  return { op: l, ok: (ok - d + n) % n };
}
export function deBanco(clave, l = []) {
  return l.map((x, i) => ({ id: `b${i + 1}`, ...x, ...(x.t === 'alternativas' ? barajar(x.op, x.ok, `${clave}#${i}`) : {}) }));
}
// la pregunta de siempre puede traer H<sub>2</sub>O: para editarla o buscarla se pasa a texto (H₂O)
const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '−': '⁻' };
export const sinEtiquetas = (t) => String(t ?? '').replace(/<sub>(.*?)<\/sub>/g, (_, x) => x.replace(/\d/g, (c) => SUB[c])).replace(/<sup>(.*?)<\/sup>/g, (_, x) => x.replace(/[\d+−-]/g, (c) => SUP[c]))
  .replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** De lo que entrega resolverPregunta() a una pregunta que se puede editar */
export function deApp(p) {
  if (!p) return null;
  const x = { id: 'app', t: p.op ? 'alternativas' : p.tipo === 'predecir' ? 'prediccion' : 'abierta', e: { predecir: 'explorar', observar: 'explorar', explicar: 'comprender', repasar: 'aplicar' }[p.tipo] || 'comprender', q: sinEtiquetas(p.q), r: sinEtiquetas(p.r) };
  if (p.op) { x.op = p.op.map(sinEtiquetas); x.ok = Number.isInteger(p.ok) ? p.ok : Math.max(0, x.op.findIndex((o) => x.r.toLowerCase().startsWith(o.toLowerCase()))); if (x.r.replace(/\.$/, '').toLowerCase() === x.op[x.ok].replace(/\.$/, '').toLowerCase()) x.r = ''; }
  return x;
}

/* ---------- escribir una pregunta ---------- */
/** Revisa y limpia lo que escribió el docente (o lo que trae un archivo). { ok, x, error, campo } */
export function validarPregunta(d) {
  const mal = (campo, error) => ({ ok: false, x: null, campo, error });
  if (!d || typeof d !== 'object') return mal('q', 'No se pudo leer la pregunta.');
  const t = ES_TIPO.has(d.t) ? d.t : 'abierta', q = textoPlano(d.q, LIMITES.pregunta, { lineas: true });
  if (!q) return mal('q', 'Escriba la pregunta.');
  const x = { t, e: ES_ETAPA.has(d.e) ? d.e : t === 'prediccion' ? 'explorar' : 'comprender', q };
  if (t === 'alternativas') {
    const crudas = Array.isArray(d.op) ? d.op.slice(0, 20).map((o) => textoPlano(o, LIMITES.opcion) || '') : [], cual = crudas[Number.isInteger(d.ok) ? d.ok : 0], op = crudas.filter(Boolean).slice(0, LIMITES.opcionesMax);
    if (op.length < LIMITES.opcionesMin) return mal('op', `Escriba al menos ${LIMITES.opcionesMin} alternativas.`);
    if (new Set(op.map(normal)).size !== op.length) return mal('op', 'Hay dos alternativas iguales.');
    if (!cual || !op.includes(cual)) return mal('ok', 'La alternativa correcta está vacía. Escríbala o elija otra.');
    x.op = op; x.ok = op.indexOf(cual);
  }
  if (t === 'vf') x.v = d.v === true;
  const r = textoPlano(d.r, LIMITES.respuesta, { lineas: true }), p = textoPlano(d.p, LIMITES.pista);
  if (r) x.r = r; if (p) x.p = p;
  return { ok: true, x, error: '', campo: '' };
}
export const normal = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/* ---------- la lista de una sección ----------
   base: las que trae la app, ya con su id · entradas: lo guardado en el guion (o nada) */
export function entradasDe(base, guardado) {
  const ids = new Set(base.map((x) => x.id)), van = new Set(), l = [];
  for (const y of Array.isArray(guardado) ? guardado : []) {
    if (van.has(y.id) || !(ids.has(y.id) || (esPropia(y.id) && y.x))) continue;
    van.add(y.id); l.push({ ...y });
  }
  for (const { id } of base) if (!van.has(id)) l.push({ id });
  return l;
}
/** Lo que se ve: cada pregunta con su texto y sus marcas */
export function listaDe(base, guardado) {
  const de = new Map(base.map((x) => [x.id, x]));
  return entradasDe(base, guardado).map((y) => ({ ...(y.x || de.get(y.id)), id: y.id, on: !y.off, propia: esPropia(y.id), editada: !!y.x && !esPropia(y.id) }));
}
/** Lo que se guarda, o null si quedó igual que la de la app */
export function guardable(base, entradas) {
  const igual = entradas.length === base.length && entradas.every((y, i) => y.id === base[i].id && !y.off && !y.x);
  return igual ? null : entradas.map((y) => ({ id: y.id, ...(y.off ? { off: true } : {}), ...(y.x ? { x: y.x } : {}) }));
}
/** Sube o baja una pregunta. visibles: ids a la vista (con un filtro puesto se salta lo que no se ve) */
export function mover(entradas, id, d, visibles = null) {
  const l = entradas.slice(), i = l.findIndex((y) => y.id === id); if (i < 0) return l;
  let j = i + d; while (l[j] && visibles && !visibles.includes(l[j].id)) j += d;
  if (!l[j]) return l;
  const [y] = l.splice(i, 1); l.splice(j, 0, y);
  return l;
}
export const mostrar = (entradas, id, on) => entradas.map((y) => { if (y.id !== id) return y; const { off, ...z } = y; return on ? z : { ...z, off: true }; });
export const editar = (entradas, id, x) => entradas.map((y) => (y.id === id ? { ...y, x } : y));
export const restaurar = (entradas, id) => entradas.map((y) => { if (y.id !== id || esPropia(id)) return y; const { x, ...z } = y; return z; });
export const quitar = (entradas, id) => (esPropia(id) ? entradas.filter((y) => y.id !== id) : entradas);
export function agregar(entradas, x) {
  if (entradas.length >= LIMITES.porSeccion) return { entradas, id: null };
  const id = `m${1 + Math.max(0, ...entradas.map((y) => (esPropia(y.id) ? +y.id.slice(1) : 0)))}`;
  return { entradas: [...entradas, { id, x }], id };
}

/* ---------- buscar y filtrar ---------- */
/** cuales: 'todas' | 'clase' (las que se proyectan) | 'escondidas' | 'mias' (propias o cambiadas). Nunca mira la respuesta. */
export function filtrar(lista, { texto = '', tipo = '', cuales = 'todas' } = {}) {
  const pal = normal(texto).split(' ').filter(Boolean);
  return lista.filter((x) => {
    if (!x.q || (tipo && x.t !== tipo)) return false;
    if (cuales === 'clase' && !x.on) return false;
    if (cuales === 'escondidas' && x.on) return false;
    if (cuales === 'mias' && !x.propia && !x.editada) return false;
    if (!pal.length) return true;
    const t = normal([x.q, ...(x.op || []), x.p || '', nombreTipo(x.t), nombreEtapa(x.e)].join(' '));
    return pal.every((p) => t.includes(p));
  });
}

/* ---------- lo que se proyecta ---------- */
const punto = (t) => (/[.!?…)»]$/.test(t) ? t : `${t}.`), mayus = (t) => t.replace(/^(\P{L}*)(\p{L})/u, (_, a, b) => a + b.toUpperCase());
export function aProyectar(x, en = 1) {
  const y = { id: x.id, en, tipo: 'guion', t: x.t, q: x.q, pista: x.p || '', op: null, plana: true };
  if (x.t === 'vf') { y.op = ['Verdadero', 'Falso']; y.ok = x.v ? 0 : 1; y.conOp = true; } else if (x.t === 'alternativas') { y.op = x.op.slice(); y.ok = x.ok; }
  y.r = [y.op ? punto(x.t === 'vf' ? y.op[y.ok] : mayus(y.op[y.ok])) : '', x.r || ''].filter(Boolean).join(' ') || 'Esta pregunta no tiene una respuesta escrita: se conversa.';
  return y;
}

/* ---------- los guiones guardados y sus archivos ---------- */
/** Limpia las secciones de un guion. existe('modo-sub') dice si la sección está en esta versión */
export function seccionesLimpias(s, existe, avisar = () => {}) {
  const r = {};
  if (!s || typeof s !== 'object' || Array.isArray(s)) return r;
  for (const k of Object.keys(s)) {
    const par = seccion(k), clave = par && par.filter(Boolean).join('-');
    if (!clave || !existe(clave)) { avisar(`Se saltó una sección que no existe en esta versión («${textoPlano(k, 40) || '?'}»).`); continue; }
    if (!Array.isArray(s[k])) { avisar(`Se saltaron las preguntas de «${clave}»: no se pudieron leer.`); continue; }
    if (s[k].length > LIMITES.porSeccion) avisar(`En «${clave}» solo se usan las primeras ${LIMITES.porSeccion} preguntas.`);
    const van = new Set(), l = [];
    let malas = 0;
    for (const y of s[k].slice(0, LIMITES.porSeccion)) {
      const id = y && typeof y === 'object' && typeof y.id === 'string' && /^(app|b\d{1,3}|m\d{1,6})$/.test(y.id) ? y.id : null;
      if (!id || van.has(id)) { malas++; continue; }
      const v = y.x == null ? null : validarPregunta(y.x);
      if ((v && !v.ok) || (!v && esPropia(id))) { malas++; continue; }
      van.add(id); l.push({ id, ...(y.off === true ? { off: true } : {}), ...(v ? { x: v.x } : {}) });
    }
    if (malas) avisar(`En «${clave}» se ${malas === 1 ? 'saltó 1 pregunta incompleta o repetida' : `saltaron ${malas} preguntas incompletas o repetidas`}.`);
    if (l.length) r[clave] = l;
  }
  return r;
}
export const libroNuevo = () => ({ activo: null, l: [] });
/** Lo guardado en el equipo: lo que no se entiende se deja fuera, sin perder lo demás */
export function libroLimpio(x, existe) {
  const r = libroNuevo(); if (!x || typeof x !== 'object' || !Array.isArray(x.l)) return r;
  for (const g of x.l.slice(0, LIMITES.guiones)) {
    if (!g || typeof g !== 'object' || !/^g\d{1,6}$/.test(g.id) || r.l.some((y) => y.id === g.id)) continue;
    r.l.push({ id: g.id, nombre: textoPlano(g.nombre, LIMITES.nombre) || 'Mis preguntas', s: seccionesLimpias(g.s, existe) });
  }
  const hay = (id) => r.l.some((g) => g.id === id);
  if (x.activo === 'clase' || hay(x.activo)) r.activo = x.activo;
  if (r.activo === 'clase' && hay(x.previo)) r.previo = x.previo; // el que estaba en uso antes de activar la clase guardada
  return r;
}
export function guionNuevo(libro, nombre, s = {}) {
  if (libro.l.length >= LIMITES.guiones) return null;
  const base = textoPlano(nombre, LIMITES.nombre) || 'Mis preguntas'; let t = base, k = 2;
  while (libro.l.some((g) => normal(g.nombre) === normal(t))) t = `${[...base].slice(0, LIMITES.nombre - 5).join('')} (${k++})`;
  return { id: `g${1 + Math.max(0, ...libro.l.map((g) => +g.id.slice(1)))}`, nombre: t, s: JSON.parse(JSON.stringify(s)) };
}
export const contar = (s) => Object.values(s || {}).reduce((n, l) => { for (const y of l) if (y.x) n[esPropia(y.id) ? 'propias' : 'cambiadas']++; else if (y.off) n.escondidas++; return n; }, { propias: 0, cambiadas: 0, escondidas: 0 });

// archivo: orden fijo de claves, para que el mismo guion dé los mismos bytes
export function serializarGuion(g, { app = null, ahora = null } = {}) {
  const s = Object.fromEntries(Object.keys(g.s).sort().map((k) => [k, g.s[k]]));
  return JSON.stringify({ formato: FORMATO, version: VERSION, app, creado: ahora, nombre: g.nombre, s }, null, 1) + '\n';
}
export function leerGuion(texto, existe) {
  const mal = (error) => ({ ok: false, guion: null, error, avisos: [] });
  if (typeof texto !== 'string') return mal('No se pudo leer el archivo.');
  const bytes = new TextEncoder().encode(texto).length;
  if (bytes > LIMITES.bytes) return mal(`El archivo pesa ${Math.ceil(bytes / 1024)} KB y el máximo es ${LIMITES.bytes / 1024} KB.`);
  let c; try { c = limpiarObjeto(JSON.parse(texto.replace(/^\uFEFF/, ''))); } catch { return mal('El archivo está dañado o no es un guion de preguntas.'); }
  if (!c || typeof c !== 'object' || Array.isArray(c)) return mal('El archivo no es un guion de preguntas.');
  if (c.formato === 'em3d-preset') return mal('Este archivo es una clase guardada, no un guion de preguntas. Ábralo en Más → Clase → Clase guardada.');
  if (c.formato !== FORMATO) return mal('El archivo no es un guion de preguntas de Espacio Molecular 3D.');
  if (!Number.isInteger(c.version) || c.version < 1) return mal('Al archivo le falta la versión.');
  if (c.version > VERSION) return mal('El archivo es de una versión más nueva de la app. Actualícela para abrirlo.');
  const avisos = [], s = seccionesLimpias(c.s, existe, (t) => avisos.push(t));
  if (!Object.keys(s).length) return mal('El archivo no trae preguntas que esta versión pueda usar.');
  return { ok: true, guion: { nombre: textoPlano(c.nombre, LIMITES.nombre) || 'Guion importado', s }, error: '', avisos };
}

/** El guion que viaja dentro de una clase guardada (lo llama preset_calc.js). Sin preguntas válidas: null */
export function guionDeClase(x, existe, avisar) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) { avisar('Se ignoró el guion de preguntas: no se pudo leer.'); return null; }
  const s = seccionesLimpias(x.s, existe, avisar);
  return Object.keys(s).length ? { nombre: textoPlano(x.nombre, LIMITES.nombre) || 'Preguntas de la clase', s } : null;
}

/* ---------- revisión del banco (la usa la prueba) ---------- */
export function revisarBanco(PREGUNTAS, secciones) {
  const mal = [], vistas = new Map();
  for (const k of secciones) if (!PREGUNTAS[k]) mal.push(`${k}: sin preguntas`);
  for (const [k, l] of Object.entries(PREGUNTAS)) {
    if (!secciones.includes(k)) mal.push(`${k}: esa sección no existe`);
    if (l.length < 4) mal.push(`${k}: menos de 4 preguntas`);
    for (const [e] of ETAPAS) if (!l.some((x) => x.e === e)) mal.push(`${k}: falta una de «${nombreEtapa(e)}»`);
    l.forEach((x, i) => {
      const d = `${k} ${i + 1}`, v = validarPregunta(x), n = normal(x.q);
      if (!v.ok) mal.push(`${d}: ${v.error}`); else if (JSON.stringify(v.x.q) !== JSON.stringify(x.q) || v.x.r !== x.r || (x.p || undefined) !== v.x.p) mal.push(`${d}: un texto quedó cortado o con espacios de más`);
      if (!x.r || x.r.length < 15) mal.push(`${d}: respuesta vacía o muy corta`);
      if (x.t === 'vf' && typeof x.v !== 'boolean') mal.push(`${d}: no dice si es verdadera o falsa`);
      if ([...x.q].length > 190) mal.push(`${d}: enunciado demasiado largo para proyectar`);
      if (/[<>]|TODO|XXX|[Ll]orem|\bnull\b|undefined|\s{2}/.test([x.q, x.r, x.p, ...(x.op || [])].filter(Boolean).join(' '))) mal.push(`${d}: texto con marcas o sin terminar`);
      if (x.t !== 'vf' && !/[?.]$/.test(x.q) && !/…$/.test(x.q)) mal.push(`${d}: le falta el signo final`);
      if ((x.q.match(/¿/g) || []).length !== (x.q.match(/\?/g) || []).length) mal.push(`${d}: signos de pregunta sin pareja`);
      if (vistas.has(n)) mal.push(`${d}: repetida con ${vistas.get(n)}`); vistas.set(n, d);
    });
  }
  return mal;
}
