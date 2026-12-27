// Modo docente 2.0 · reglas puras de los momentos: avanzar, retroceder, fin de sección, preguntas y revisión de los datos.
// Sin página: lo revisa tools/pruebas/momentos.mjs.
export const MAX_NOMBRE = 28;    // letras del nombre de un momento
export const MAX_PREGUNTA = 90;  // letras de una pregunta proyectada
export const claveSeccion = (modo, sub) => (sub ? `${modo}-${sub}` : modo);

/* ---------- avanzar y retroceder ----------
   e = { i: momento actual (−1: ninguno), n: cuántos hay, corriendo: ¿se está animando?, aviso: 0 | 1 | −1 }
   aviso dice hacia dónde ya se anunció el cambio de sección: solo entonces una segunda pulsación cambia. */
export function avanzarMomento({ i = -1, n = 0, corriendo = false, aviso = 0 } = {}) {
  if (corriendo) return { hacer: 'completar', i, aviso: 0 };
  if (i < n - 1) return { hacer: 'ir', i: i + 1, aviso: 0 };
  return aviso === 1 ? { hacer: 'seccion', d: 1, i, aviso: 0 } : { hacer: 'avisar', d: 1, i, aviso: 1 };
}
export function retrocederMomento({ i = -1, n = 0, aviso = 0 } = {}) {
  if (i > 0 && n) return { hacer: 'ir', i: i - 1, aviso: 0 };
  return aviso === -1 ? { hacer: 'seccion', d: -1, i, aviso: 0 } : { hacer: 'avisar', d: -1, i, aviso: -1 };
}
// tecla 1 a 5 → momento, o null si no hay ese momento
export const momentoDeTecla = (tecla, n) => (/^[1-9]$/.test(tecla) && +tecla <= n ? +tecla - 1 : null);

/* ---------- salir de a poco con Esc ---------- */
export function pasoEsc({ dialogo = false, ventana = false, negro = false, hoja = false, pregunta = false } = {}) {
  if (dialogo) return 'dialogo';
  if (negro) return 'negro';
  if (ventana) return 'ventana';
  if (hoja) return 'hoja';
  return pregunta ? 'pregunta' : 'modo';
}

/* ---------- paradas de la clase ---------- */
const calza = ([m, s], modo, sub) => m === modo && (s === null || s === sub);
export const paradaDe = (secciones, modo, sub) => secciones.findIndex((x) => calza(x, modo, sub));
export function paradaVecina(secciones, pos, d) {
  const i = pos < 0 ? (d > 0 ? 0 : secciones.length - 1) : pos + d;
  return i >= 0 && i < secciones.length ? i : -1;
}

/* ---------- preguntas ----------
   p = { en, tipo, q, r } escrita acá, o { en, tipo, de: 'ticket:8-13#2' | 'cierre:id' } que se busca donde ya vive.
   Con q y «de» a la vez, la redacción de la franja manda y las alternativas salen del banco. «cierre:*» es la del ejemplo a la
   vista, y «segun: true», una respuesta que depende de lo que muestra la escena. */
const mayus = (t) => t.replace(/^(\P{L}*)(\p{L})/u, (_, a, b) => a + b.toUpperCase());
const punto = (t) => (/[.!?…)]$/.test(t) ? t : `${t}.`);
export function leerOrigen(de = '') {
  const t = /^ticket:([\w-]+)#(\d+)$/.exec(de), c = /^cierre:(\w+|\*)$/.exec(de);
  return t ? { banco: 'ticket', oa: t[1], n: +t[2] } : c ? { banco: 'cierre', id: c[1] } : null;
}
export function resolverPregunta(p, { ticket = [], cierre = [], ejemplo = null } = {}) {
  if (!p) return null;
  const o = leerOrigen(p.de);
  if (!o) return p.q && (p.r || p.segun) ? { en: p.en, tipo: p.tipo, q: p.q, r: p.r || null, segun: !!p.segun, op: null } : null;
  const x = o.banco === 'ticket' ? ticket.find((y) => y.id === `${o.oa}-${o.n}`) : cierre.find((y) => y.id === (o.id === '*' ? ejemplo : o.id));
  if (!x) return null;
  return { en: p.en, tipo: p.tipo, q: p.q || x.q, r: p.r || punto(mayus(x.op[x.ok])), op: x.op.slice() };
}
// una clase guardada con preguntas propias para la sección manda sobre la de la app
// (si trae varias, se pasa de una a otra con «Otra pregunta»: k dice cuál)
export function preguntaDeClase(l, p, k = 0) {
  if (!l || !l.length) return null;
  const y = l[k % l.length], x = { en: p ? p.en : 1, tipo: 'clase', q: y.q, r: punto(y.op[y.ok]), op: y.op.slice(), plana: true };
  return l.length > 1 ? { ...x, k: k % l.length, de: l.length } : x;
}

/* ---------- correr un tramo del reproductor ----------
   De un paso a otro ('fin': el último) y se detiene ahí. Para un pelo antes del corte: justo en él ya empieza el siguiente.
   corte: qué parte del último paso se muestra (0,8 = se detiene antes de que la escena parta hacia el paso siguiente) */
export function limitesTramo(durs, i, hasta = i, corte = 1) {
  const n = durs.length, entre = (x) => Math.max(0, Math.min(n - 1, x | 0));
  const a = entre(i), b = hasta === 'fin' ? n - 1 : Math.max(a, entre(hasta));
  const parte = (k) => durs.slice(0, k).reduce((s, x) => s + x, 0);
  return { desde: parte(a) + 0.001, alto: corte < 1 ? parte(b) + durs[b] * corte : b === n - 1 ? parte(n) : parte(b) + durs[b] - 0.001 };
}
// al llegar a una sección el primer momento se ve quieto: donde iba a correr un tramo, queda al inicio de ese paso
export const pasosDeEntrada = (haz) => haz.map(([f, ...a]) => (f === 'tramo' ? ['paso', a[0]] : [f, ...a]));
// secciones donde cada momento es un ejemplo: ¿cuál es el de este?
export const momentoDeEjemplo = (momentos, id) => momentos.findIndex((m) => m.haz.some(([f, ...a]) => (f === 'ejemplo' || f === 'gancho') && a.includes(id)));

/* ---------- letra y avisos ---------- */
// letreros: el alto mínimo de cada línea. En un celular manda el piso de 22 px, el mismo de un computador (con 14 quedaban más chicos
// que fuera del Modo docente, donde el mínimo es 15)
export const tamLetra = (ancho, k = 1) => ({ momentos: Math.max(16, 0.0165 * ancho) * k, pregunta: Math.max(20, 0.0264 * ancho) * k, letreros: Math.max(22, 0.016 * ancho) * k });
export const ESCALAS = [0.85, 1, 1.15, 1.3];
export const otraEscala = (k, d) => ESCALAS[Math.max(0, Math.min(ESCALAS.length - 1, ESCALAS.reduce((m, x, i) => (Math.abs(x - k) < Math.abs(ESCALAS[m] - k) ? i : m), 0) + d))];

/* ---------- revisión de los datos (la prueba y el guion usan la misma) ---------- */
export function revisarMomentos(MOMENTOS, SIN_MOMENTOS, secciones) {
  const mal = [];
  for (const s of secciones) if (!MOMENTOS[s] === !SIN_MOMENTOS[s]) mal.push(`${s}: ${MOMENTOS[s] ? 'tiene momentos y también un motivo para no tenerlos' : 'sin momentos ni motivo'}`);
  for (const s of [...Object.keys(MOMENTOS), ...Object.keys(SIN_MOMENTOS)]) if (!secciones.includes(s)) mal.push(`${s}: esa sección no existe`);
  for (const [s, motivo] of Object.entries(SIN_MOMENTOS)) if (String(motivo).length < 12) mal.push(`${s}: falta el motivo`);
  for (const [s, x] of Object.entries(MOMENTOS)) {
    if (!Array.isArray(x.m) || x.m.length < 2 || x.m.length > 5) { mal.push(`${s}: debe tener entre 2 y 5 momentos`); continue; }
    if (new Set(x.m.map((m) => m.n)).size !== x.m.length) mal.push(`${s}: dos momentos se llaman igual`);
    x.m.forEach((m, i) => {
      if (!m.n || [...m.n].length > MAX_NOMBRE) mal.push(`${s} ${i + 1}: nombre vacío o de más de ${MAX_NOMBRE} letras`);
      if (!Array.isArray(m.haz)) mal.push(`${s} ${i + 1}: no dice qué hace`);
    });
    if (x.p && !x.p.de && !(x.p.q && (x.p.r || x.p.segun))) mal.push(`${s}: la pregunta no tiene texto o respuesta`);
    if (x.p && x.p.de && !leerOrigen(x.p.de)) mal.push(`${s}: no se entiende de dónde sale la pregunta`);
    if (x.p && x.p.q && [...x.p.q].length > MAX_PREGUNTA) mal.push(`${s}: pregunta de más de ${MAX_PREGUNTA} letras`);
    if (x.p && !(Number.isInteger(x.p.en) && x.p.en >= 1 && x.p.en <= x.m.length)) mal.push(`${s}: la pregunta apunta a un momento que no existe`);
    if (x.p && !['predecir', 'observar', 'explicar', 'repasar'].includes(x.p.tipo)) mal.push(`${s}: tipo de pregunta desconocido`);
  }
  return mal;
}

/* ---------- nombres en la franja ---------- */
// parte un nombre en dos líneas lo más parejas posible («Se transfiere | el electrón»); una sola palabra queda en una
export function dosLineas(t) {
  const p = String(t).split(' ');
  let mejor = [t], largo = Infinity;
  for (let k = 1; k < p.length; k++) {
    const l = [p.slice(0, k).join(' '), p.slice(k).join(' ')], m = Math.max(l[0].length, l[1].length);
    if (m < largo) { largo = m; mejor = l; }
  }
  return mejor;
}
