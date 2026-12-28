// Buscador de toda la app (1.5.0): cómo se compara lo que se escribe con lo que hay. Puro, sin página: lo prueba
// tools/pruebas/buscador_global.mjs. Las tildes, las faltas y los errores de tecleo se miden con las mismas reglas del buscador por OA y
// del glosario (curriculo.js). Aquí se agregan las fórmulas (H2O, h₂o, SO4 2-, Fe+3), los símbolos, los números y el orden.
import { sinTildes, notaPalabra } from './curriculo.js';
import { SUBS, SUPS } from './formulas_texto.js';

/* ---------- texto y fórmulas en una sola escritura ---------- */
const PEGADOS = new RegExp(`[${SUBS}${SUPS}⁺⁻−–]`, 'g');
const comun = (c) => { const i = SUBS.indexOf(c); if (i >= 0) return String(i); const j = SUPS.indexOf(c); return j >= 0 ? String(j) : c === '⁺' ? '+' : '-'; };
/** H₂O → H2O, SO₄²⁻ → SO42- (conserva mayúsculas) */
export const plano = (t) => String(t).replace(PEGADOS, comun);
const llano = (t) => sinTildes(plano(t));
export const palabrasDe = (t) => llano(t).split(/[^a-z0-9]+/).filter(Boolean);
// palabras que no dicen de qué se trata: «por qué flota el hielo» busca flota y hielo
const VACIAS = new Set('a al ante como con cual cuales cuando cuanto cuantos de del desde donde e el ella en entre es eso esta este esto hace hacer hay la las lo los me mi muy ni nos o para pero por porque que quien se ser si sin sobre son su sus un una unas uno unos u y ya'.split(' '));
const conSentido = (l) => { const x = l.filter((p) => !VACIAS.has(p)); return x.length ? x : l; };
const nombreDe = (t) => conSentido(palabrasDe(t)).join(' ');

/** Todas las formas de escribir una fórmula: SO₄²⁻ → so4, so42-, so4-2, so4-- · Ca(OH)₂ → ca(oh)2, caoh2 */
export function formasDe(f) {
  const m = new RegExp(`^(.+?)([${SUPS}]*)([⁺⁻])$`).exec(f), nucleo = plano(m ? m[1] : f).toLowerCase(), l = [nucleo, nucleo.replace(/[()[\]]/g, '')];
  if (!m) return [...new Set(l)];
  const n = plano(m[2]) || '1', s = m[3] === '⁺' ? '+' : '-';
  return [...new Set(l.flatMap((x) => [x, ...(n === '1' ? [x + s, `${x}1${s}`, `${x}${s}1`] : [x + n + s, x + s + n, x + s.repeat(+n)])]))];
}
const compacta = (q) => plano(q).replace(/[\s^_·*]/g, '');

/* ---------- el índice ----------
   Cada entrada: { id, tipo, t: título, f: fórmula o símbolo, formas: otras fórmulas que la nombran, alt: ['otros nombres'],
                   claves: 'palabras que la mencionan', num: número atómico, peso: cuánto baja entre iguales } */
const PESO = { seccion: 0, elemento: 0.05, molecula: 0.08, compuesto: 0.1, ajuste: 0.1, ejemplo: 0.12, escena: 0.16, concepto: 0.35, oa: 0.4 };
// OTRO: calzar con otro de sus nombres vale menos que con el título · REPITE: de los que se llaman igual («Agua» está en cinco
// secciones) van tres arriba y el resto después, para que se vea también lo demás
const EXACTO = 3.3, IGUAL = 3, OTRO = 0.5, PARTE = 1.2, ADENTRO = 0.6, MENCION = 1, FALTA = 2.5, IGUALES = 3, REPITE = 1.5;

export function crearBuscador(entradas) {
  const donde = new Map(), formulas = new Map(), numeros = new Map(), vocab = new Set(); // donde: palabra → [[entrada, 0 en el nombre | 1 mención]]
  const nombres = entradas.map((e, i) => {
    const alt = e.alt || [], fuertes = new Set([e.t, ...alt].flatMap(palabrasDe)), debiles = new Set(palabrasDe(e.claves || ''));
    for (const f of [e.f, ...(e.formas || [])].filter(Boolean)) {
      for (const k of formasDe(f)) { if (!formulas.has(k)) formulas.set(k, []); formulas.get(k).push([i, plano(f).replace(/\d*[+-]$/, ''), f === e.f ? 0 : 0.25]); }
      for (const w of palabrasDe(formasDe(f)[1] || formasDe(f)[0])) fuertes.add(w);
    }
    if (e.num) numeros.set(String(e.num), i);
    for (const [lista, m] of [[fuertes, 0], [debiles, 1]]) for (const w of lista) { if (m && fuertes.has(w)) continue; vocab.add(w); if (!donde.has(w)) donde.set(w, []); donde.get(w).push([i, m]); }
    return [e.t, ...alt].map(nombreDe);
  });
  const palabras = [...vocab], memo = new Map();

  // las palabras del índice que calzan con una escrita, y qué tan bien (0: es la misma). l.falta: ninguna empieza así, está mal escrita
  function parecidas(p) {
    if (memo.has(p)) return memo.get(p);
    const l = [];
    l.falta = !palabras.some((w) => w.startsWith(p));
    for (const w of palabras) {
      if (w === p) { l.push([w, 0]); continue; }
      if (p.length > 2 && (w === `${p}s` || w === `${p}es` || p === `${w}s` || p === `${w}es`)) { l.push([w, 0.1]); continue; } // singular y plural
      if (w.length < p.length - 2) continue;
      const n = notaPalabra(p, [w], vocab);
      if (n !== null) l.push([w, n + 0.25]);
    }
    if (memo.size > 400) memo.clear();
    memo.set(p, l);
    return l;
  }
  const nota = (i, total, frase) => {
    let mejora = 0;
    nombres[i].forEach((n, k) => {
      const otro = k ? OTRO : 0;
      let v = 0;
      if (n === frase || n === `${frase}s` || n === `${frase}es` || frase === `${n}s` || frase === `${n}es`) v = IGUAL - otro;
      else if (n.startsWith(frase)) v = PARTE - otro - Math.min(0.2, 0.01 * (n.length - frase.length));
      else if (` ${n}`.includes(` ${frase}`)) v = ADENTRO - otro;
      mejora = Math.max(mejora, v);
    });
    return total - mejora;
  };

  /** { l: [{ e, nota }] en orden, total, cerca: true si nada calza entero y es solo lo más parecido } */
  function buscar(consulta, { max = 24, filtro = null } = {}) {
    const q = String(consulta || '').trim(), todas = palabrasDe(q), pedidas = conSentido(todas), notas = new Map();
    if (!q) return { l: [], total: 0, cerca: false };
    const poner = (i, n) => { if (!notas.has(i) || n < notas.get(i)) notas.set(i, n); };
    // 1. una fórmula, un ion o un símbolo escritos tal cual. Si además calzan las mayúsculas, mejor: Co es cobalto y CO, monóxido
    const junta = compacta(q);
    for (const [i, cruda, extra] of formulas.get(junta.toLowerCase()) || []) poner(i, -EXACTO + extra + (junta.replace(/\d*[+-]+\d*$/, '') === cruda ? -0.4 : 0));
    // 2. un número: el elemento con ese número atómico
    if (numeros.has(q)) poner(numeros.get(q), -EXACTO);
    // 3. las palabras
    const frase = pedidas.join(' ');
    const contar = (minimo) => {
      const suma = new Map();
      pedidas.forEach((p, k) => {
        const deEsta = new Map(), cerca = parecidas(p);
        for (const [w, n] of cerca) for (const [i, m] of donde.get(w)) { const v = n + m * MENCION; if (!deEsta.has(i) || v < deEsta.get(i)[0]) deEsta.set(i, [v, w]); }
        for (const [i, [v, w]] of deEsta) { const s = suma.get(i) || [0, 0, []]; if (s[1] + pedidas.length - k >= minimo) suma.set(i, [s[0] + v, s[1] + 1, [...s[2], cerca.falta ? w : p]]); }
      });
      // con una palabra mal escrita, el nombre se compara con la bien escrita: «hidrojeno» es Hidrógeno
      for (const [i, [v, n, dichas]] of suma) if (n >= minimo) poner(i, nota(i, v + (pedidas.length - n) * FALTA, n === pedidas.length ? dichas.join(' ') : frase));
    };
    if (pedidas.length) contar(pedidas.length);
    let cerca = false;
    if (!notas.size && pedidas.length > 1) { contar(Math.ceil(pedidas.length / 2)); cerca = notas.size > 0; }
    const orden = (a, b) => a.nota - b.nota || a.i - b.i, veces = new Map();
    const l = [...notas].filter(([i]) => !filtro || filtro(entradas[i])).map(([i, n]) => ({ e: entradas[i], nota: n + PESO[entradas[i].tipo] + (entradas[i].peso || 0), i })).sort(orden);
    for (const x of l) { const n = nombres[x.i][0], v = (veces.get(n) || 0) + 1; veces.set(n, v); if (v > IGUALES) x.nota += REPITE; }
    l.sort(orden);
    return { l: l.slice(0, max), total: l.length, cerca };
  }
  return { buscar, entradas, palabras: palabras.length };
}

/* ---------- lo que se dice y cómo se mueve la elección ---------- */
export const cuantos = ({ l, total, cerca }) => (!total ? 'Sin resultados' : cerca ? 'Nada calza justo. Esto es lo más parecido' : total === 1 ? '1 resultado' : total > l.length ? `Más de ${l.length} resultados` : `${total} resultados`);
/** Flechas, Av Pág y Re Pág: de la última se vuelve a la primera. Inicio y Fin quedan para el cursor de lo que se escribe */
export function mover(i, n, tecla) {
  if (!n) return -1;
  return { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, PageDown: Math.min(n - 1, i + 5), PageUp: Math.max(0, i - 5) }[tecla] ?? i;
}
/** Las últimas cinco, sin repetir y con la más nueva primero. Viven solo mientras la app está abierta: no se guarda lo que la gente busca */
export const recordar = (l, e, max = 5) => [e, ...l.filter((x) => x.id !== e.id)].slice(0, max);
