// Motor único de retos de la app (1.7.0): qué es un reto, qué variante toca, qué error hubo y qué se recuerda. Sin página ni gráficos: se prueba
// con Node (tools/pruebas/retos.mjs). Lo que se ve está en modos/escenas/kit_retos.js.
//
// Un reto: { id, seccion, oa, indicador: { t, p }, habilidad, nivel, demuestra, modosRespuesta, variantes, enunciado(v, modo), revisar(resp, v, modo),
//   trampas, pistas(v), porque(v), lleva, … }. revisar() devuelve 'bien', el id de una trampa u 'otro'. Según el modo lleva además:
//   elegir → opciones(v): [{ t, id }] · escribir → unidad, solucion(v) · explicar → pauta(v): 3 puntos · hacer → tarea(v)
import { diagnostico, leerNumero } from './modos/escenas/estequio_calc.js';

export const MODOS_RESPUESTA = { hacer: 'Hacerlo en la escena', elegir: 'Elegir', escribir: 'Escribir', explicar: 'Explicar' };
export const NIVELES = { 1: 'Reconocer', 2: 'Relacionar', 3: 'Resolver' };
export const MIN_VARIANTES = 6, SIN_REPETIR = 4;
export const CLAVE_RETOS = 'retos'; // en el equipo queda como em3d-retos: por sección, el nivel y las últimas 4 variantes. Nada más

const da = (x, ...a) => (typeof x === 'function' ? x(...a) : x);
const hay = (t) => typeof t === 'string' && t.trim().length > 0;

/* ---------- ¿el reto está completo? ---------- */
/** Lista de lo que le falta a un reto (vacía si está bien). saber: { oas, habilidades(curso), secciones } para revisar lo que cita */
export function fallasDe(r, saber = {}) {
  const f = [], n = r.nivel, modos = r.modosRespuesta || [];
  for (const k of ['id', 'seccion', 'oa', 'habilidad', 'demuestra', 'lleva']) if (!hay(r[k])) f.push(`falta ${k}`);
  if (!r.indicador || !hay(r.indicador.t) || !(r.indicador.p > 0)) f.push('falta indicador con su página');
  if (!NIVELES[n]) f.push('falta nivel');
  if (!modos.length || modos.some((m) => !MODOS_RESPUESTA[m])) f.push('falta modosRespuesta');
  else if (n < 3 && modos.length < 2) f.push('necesita dos maneras de responder');
  else if (n === 3 && !modos.includes('explicar')) f.push('el nivel 3 siempre pide explicar');
  if (n > 1 && modos.length && modos.every((m) => m === 'elegir')) f.push('un nivel 2 o 3 no puede pedir solo reconocer');
  if (typeof r.revisar !== 'function') f.push('falta revisar');
  const V = r.variantes || [], T = r.trampas || [];
  if (V.length < MIN_VARIANTES) f.push(`necesita ${MIN_VARIANTES} variantes`);
  if (n > 1 && T.length < 2) f.push('necesita dos trampas');
  for (const t of T) for (const k of ['id', 'nombre', 'mensaje', 'pista', 'lleva']) if (!(typeof t[k] === 'function' ? V.length && V.every((v) => hay(t[k](v))) : hay(t[k]))) f.push(`a la trampa ${t.id || '?'} le falta ${k}`);
  V.forEach((v, i) => {
    for (const m of modos) if (!hay(da(r.enunciado, v, m))) f.push(`variante ${i + 1}: falta enunciado (${m})`);
    if (!hay(da(r.porque, v))) f.push(`variante ${i + 1}: falta porque`);
    const p = da(r.pistas, v) || [];
    if (p.length !== 3 || !p.every(hay)) f.push(`variante ${i + 1}: necesita 3 pistas`);
    if (modos.includes('elegir')) {
      const o = r.opciones ? r.opciones(v) : [];
      if (o.length < 3 || o.length > 4 || o.filter((x) => x.id === 'bien').length !== 1) f.push(`variante ${i + 1}: alternativas mal armadas`);
      if (o.some((x) => x.id !== 'bien' && !T.some((t) => t.id === x.id))) f.push(`variante ${i + 1}: una alternativa no dice de qué error sale`);
    }
    if (modos.includes('explicar') && (!r.pauta || r.pauta(v).length !== 3)) f.push(`variante ${i + 1}: la pauta lleva 3 puntos`);
    if (r.solucion && typeof r.revisar === 'function') for (const m of modos) if (m !== 'elegir' && m !== 'explicar' && r.revisar(r.solucion(v, m), v, m) !== 'bien') f.push(`variante ${i + 1}: su propia solución no da bien (${m})`);
  });
  if (saber.oas && !saber.oas.includes(r.oa)) f.push(`el OA ${r.oa} no existe`);
  if (saber.habilidades && !saber.habilidades(r.oa)[r.habilidad]) f.push(`la habilidad ${r.habilidad} no está en curriculo.js`);
  if (saber.secciones) for (const s of [r.lleva, ...T.map((t) => t.lleva)]) if (hay(s) && !saber.secciones.includes(s.split('#')[0])) f.push(`lleva a ${s}, que no existe`);
  return f;
}

/* ---------- qué variante toca ---------- */
/** Una variante al azar que no esté entre las últimas 4 (o las que se pueda, si son pocas) */
export function sortear(total, recientes = [], azar = Math.random) {
  const n = Math.min(SIN_REPETIR, total - 1), evitar = n > 0 ? recientes.slice(-n) : [];
  const libres = Array.from({ length: total }, (_, i) => i).filter((i) => !evitar.includes(i));
  return libres[Math.min(libres.length - 1, Math.floor(azar() * libres.length))];
}
/** Las alternativas en otro orden, siempre el mismo para la misma variante y vuelta: la correcta no queda siempre en el mismo lugar */
export function ordenar(opciones, semilla) {
  let s = (semilla * 2654435761 + 1013904223) >>> 0;
  const L = opciones.map((o) => ({ ...o }));
  for (let i = L.length - 1; i > 0; i--) { s = (Math.imul(s ^ (s >>> 15), 2246822519) + 374761393) >>> 0; const j = s % (i + 1); [L[i], L[j]] = [L[j], L[i]]; }
  return L;
}

/* ---------- lo que se recuerda ---------- */
const NIVEL = (n) => (n === 2 || n === 3 ? n : 1);
/** Lee lo guardado sin confiar en él: { seccion: { n: nivel, u: [[nivel, variante], …] } } */
export function limpiar(d) {
  const r = {};
  if (d && typeof d === 'object' && !Array.isArray(d)) for (const [k, v] of Object.entries(d).slice(0, 200)) {
    if (!/^[a-z0-9-]{3,60}$/.test(k) || !v || typeof v !== 'object') continue;
    const u = (Array.isArray(v.u) ? v.u : []).filter((x) => Array.isArray(x) && NIVELES[x[0]] && Number.isInteger(x[1]) && x[1] >= 0 && x[1] < 100).map((x) => [x[0], x[1]]);
    r[k] = { n: NIVEL(v.n), u: u.slice(-SIN_REPETIR) };
  }
  return r;
}
export const nivelDe = (d, seccion) => (d[seccion] ? d[seccion].n : 1);
export const recientesDe = (d, seccion, nivel) => (d[seccion] ? d[seccion].u.filter((x) => x[0] === nivel).map((x) => x[1]) : []);
export function anotar(d, seccion, nivel, variante) {
  const antes = d[seccion] ? d[seccion].u : [];
  return { ...d, [seccion]: { n: NIVEL(nivel), u: [...antes, [nivel, variante]].slice(-SIN_REPETIR) } };
}

/* ---------- revisar ---------- */
const OTRO = { nombre: 'Todavía no', mensaje: 'Esa respuesta no calza con lo que muestra la escena.' };
/** Qué pasó con la respuesta: { bien, id, mensaje, pista, lleva }. Es lo que ve la persona: color, símbolo, porqué y adónde ir */
export function evaluar(r, v, modo, resp) {
  const id = r.revisar(resp, v, modo) || 'otro';
  if (id === 'bien') return { bien: true, id, simbolo: '✔', titulo: 'Bien', mensaje: da(r.porque, v), pista: '', lleva: r.lleva };
  const t = (r.trampas || []).find((x) => x.id === id), q = t || OTRO;
  return { bien: false, id: t ? id : 'otro', simbolo: '▲', titulo: q.nombre, mensaje: da(q.mensaje, v, resp), pista: t ? da(t.pista, v) : (da(r.pistas, v) || [''])[0], lleva: t ? t.lleva : r.lleva };
}
/** Un número escrito a mano: lee «2», «2,5» o «dos», y le pregunta a diagnostico() qué error fue. trampas: [{ valor, id }] */
const PALABRAS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis'];
export function numeroEscrito(t) {
  const s = String(t == null ? '' : t).trim().toLowerCase().replace(/\s*(moléculas?|de o₂|de o2|o₂|o2|veces|%)\s*/g, ' ').replace(/\s*g(ramos?)?\.?\s*$/, '').trim(), i = PALABRAS.indexOf(s === 'una' ? 'uno' : s === 'dieciseis' ? 'dieciséis' : s);
  return i >= 0 ? i : leerNumero(s);
}
export function revisarNumero(resp, correcto, trampas = [], minimo) {
  const d = diagnostico(numeroEscrito(resp), correcto, trampas, minimo);
  return d === 'ilegible' || d === 'negativo' || d === 'lejos' || d === 'redondeo' ? { ilegible: 'ilegible', negativo: 'ilegible', redondeo: 'casi', lejos: 'otro' }[d] : d;
}

/* ---------- escribir un reto con lo que de verdad cambia ----------
   Un escenario declara su sección y su OA una vez; cada reto, sus textos y sus filas de datos. Lo que se repetía en cada uno (las maneras de
   responder, los errores de escribir un número, los encabezados de la pauta, las personas) vive aquí. Las reglas de fallasDe() no cambian. */
/** Personas de muchos oficios y lugares. Un reto con gente: n toma las que siguen desde la n */
export const GENTE = ['Camila, dueña de una lavandería en Talcahuano', 'Esteban, chofer de bus en Copiapó', 'Lientur, guardaparque de Conguillío', 'Olga, jubilada de San Antonio', 'Vicente, estudiante de Rengo', 'Paola, ingeniera de una planta de Los Andes', 'Rubén, conserje de un edificio de Ñuñoa',
  'Millaray, química de una planta de Quillota', 'Germán, profesor de Porvenir', 'Trinidad, estudiante de Colina', 'Orlando, panadero de Castro', 'Julieta, nutricionista de Angol', 'Hernán, agricultor de Ovalle', 'Ayún, técnica de un laboratorio de Temuco',
  'Berta, artesana de Pomaire', 'Alonso, pescador de Dichato', 'Ingrid, minera de El Salvador', 'Tomás, paramédico de Los Ángeles', 'Danae, bombera de Valdivia', 'Matías, cocinero de Pucón', 'Amalia, estudiante de Ancud'];
const MANERA = { h: 'hacer', e: 'elegir', s: 'escribir', x: 'explicar' }, VISTO = ['Qué se vio: ', 'Qué se midió: ', 'Qué pasó con las partículas: '];
/** Las tres trampas de todo número escrito: le falta, se pasó o no se entiende */
export const cifras = (ejemplo, corto, largo, pista, lleva) => [['faltan', 'Es más', corto, pista, lleva], ['de-mas', 'Es menos', largo, pista, lleva], ['ilegible', 'Escriba un número', `La respuesta tiene que ser un número, por ejemplo ${ejemplo}.`, 'Si lleva decimales, use la coma.', lleva]];
/** Un número escrito: ¿es uno de los errores conocidos? Si no, dice si se quedó corto o se pasó */
export const numero = (r, c, sabidos, minimo, menos = 'faltan', mas = 'de-mas') => { const x = revisarNumero(r, c, sabidos, minimo); return x !== 'otro' && x !== 'casi' ? x : Number(String(r).replace(',', '.')) < c ? menos : mas; };
/** escenario(sección, oa) → reto(id, nivel, [indicador, página], habilidad, maneras, qué demuestra, datos). En datos:
 *  maneras: letras de MANERA, en el orden en que se ofrecen («he») · filas + de(…): cada fila son los datos de una variante, y de() la arma ·
 *  trampas: [id, nombre, mensaje, pista, lleva] (sin lleva, esta misma sección) · opciones(v): la correcta es un texto y las demás, [texto, trampa] ·
 *  revisar(r, v, modo): solo lo escrito o lo hecho en la escena; elegir y explicar se revisan solos · pauta(v): los tres puntos, sin encabezado */
export const escenario = (seccion, oa) => (id, nivel, [t, p], habilidad, maneras, demuestra, { gente, filas, de = (x) => x, trampas = [], opciones, pauta, revisar, ...d }) => ({
  id, seccion, oa, nivel, indicador: { t, p }, habilidad, demuestra, lleva: seccion, ...d, modosRespuesta: [...maneras].map((k) => MANERA[k]),
  variantes: filas.map((f, i) => { const q = Array.isArray(f) ? f : [f]; return gente === undefined ? { quien: q[0], ...de(...q.slice(1)) } : { quien: GENTE[(gente + i) % GENTE.length], ...de(...q) }; }),
  trampas: trampas.map(([i, nombre, mensaje, pista, lleva = seccion]) => ({ id: i, nombre, mensaje, pista, lleva })),
  ...(opciones ? { opciones: (v) => opciones(v).map((o) => (typeof o === 'string' ? { t: o, id: 'bien' } : { t: o[0], id: o[1] })) } : {}),
  ...(pauta ? { pauta: (v) => pauta(v).map((x, i) => VISTO[i] + x) } : {}),
  revisar: (r, v, modo) => (modo === 'elegir' ? r : modo === 'explicar' ? (r === 'pauta' ? 'bien' : 'otro') : revisar(r, v, modo)),
});

/* ---------- tabla de especificaciones (para la ficha del docente) ---------- */
/** Qué indicador mide cada reto: una fila por reto. Sirve para verla, imprimirla y para que la prueba busque vacíos */
export const tablaDe = (retos) => retos.map((r) => ({ indicador: r.indicador.t, pagina: r.indicador.p, nivel: r.nivel, nombre: NIVELES[r.nivel], habilidad: r.habilidad, demuestra: r.demuestra, maneras: r.modosRespuesta.map((m, i) => (i ? MODOS_RESPUESTA[m].toLowerCase() : MODOS_RESPUESTA[m])).join(' o '), variantes: r.variantes.length }));
/** Indicadores declarados por el escenario que ningún reto mide */
export const sinReto = (indicadores, retos) => indicadores.filter((t) => !retos.some((r) => r.indicador.t === t.t));

/* ---------- los Desafíos de siempre, en este mismo formato ---------- */
/** Un desafío { id, oa, t, d, modo, sub, check(app) } leído como reto. No pierde su id, su OA ni su mensaje. (En pantalla siguen igual) */
export function deDesafio(d) {
  let ultimo = null;
  return {
    id: d.id, seccion: 'desafios', oa: d.oa, nivel: 2, demuestra: d.t, modosRespuesta: ['hacer'], variantes: [d], desafio: true,
    enunciado: () => d.d, tarea: () => d.d, lleva: d.sub ? `${d.modo}-${d.sub}` : d.modo,
    revisar(app) { const r = d.check(app); ultimo = r; return r.ok ? 'bien' : 'otro'; },
    porque: () => (ultimo && ultimo.msg) || d.t,
  };
}
