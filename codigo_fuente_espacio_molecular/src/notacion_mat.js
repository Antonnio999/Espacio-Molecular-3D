// Motor de notación matemática de Espacio Molecular 3D (Fase 9, bloque B).
// Puro: no usa three.js ni la página. Lo revisa tools/pruebas/notacion.mjs.
// Calcula SIEMPRE con fracciones exactas (BigInt) y redondea solo al escribir.
// Entrega un "árbol de presentación" neutro; notacion_vista.js lo convierte en HTML con textContent (nunca innerHTML).

export const ESQUEMA_NOTACION = 1;
export const OPCIONES_BASE = Object.freeze({
  numero: 'decimal',       // 'decimal' | 'irreducible' | 'equivalente'
  cifras: null,            // null = estándar del ejercicio (decimales fijos d) | 2 | 3 | 4
  division: 'fraccion',    // 'fraccion' | 'barra' | 'dospuntos' | 'obelo' | 'inverso'
  resta: 'clasica',        // 'clasica' | 'opuesto'
  unidades: 'integrada',   // 'integrada' | 'separada'
});
const VALORES = {
  numero: ['decimal', 'irreducible', 'equivalente'],
  cifras: [null, 2, 3, 4],
  division: ['fraccion', 'barra', 'dospuntos', 'obelo', 'inverso'],
  resta: ['clasica', 'opuesto'],
  unidades: ['integrada', 'separada'],
};
export const LIMITE_FRACCION = 9999;      // denominador irreducible máximo que se muestra como fracción
export const LIMITE_DIGITOS_EQUIV = 7;    // dígitos máximos de cada término de una fracción equivalente
const MENOS = '−', POR = '·', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

export class ErrorNotacion extends Error {
  constructor(codigo, mensaje) { super(mensaje); this.name = 'ErrorNotacion'; this.codigo = codigo; }
}

export function opciones(parcial = {}) {
  const o = { ...OPCIONES_BASE };
  for (const k of Object.keys(parcial || {})) {
    if (!(k in VALORES)) continue;                 // claves desconocidas se ignoran
    if (VALORES[k].includes(parcial[k])) o[k] = parcial[k];
  }
  return Object.freeze(o);
}

/* ---------------- racionales exactos ---------------- */
const abs = (x) => (x < 0n ? -x : x);
function mcd(a, b) { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; }
export function Q(n, d = 1n) {
  n = BigInt(n); d = BigInt(d);
  if (d === 0n) throw new ErrorNotacion('division_cero', 'No se puede dividir por cero.');
  if (d < 0n) { n = -n; d = -d; }
  const g = mcd(n, d) || 1n;
  return Object.freeze({ n: n / g, d: d / g });
}
export const sumarQ = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
export const restarQ = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
export const multQ = (a, b) => Q(a.n * b.n, a.d * b.d);
export const dividirQ = (a, b) => { if (b.n === 0n) throw new ErrorNotacion('division_cero', 'No se puede dividir por cero.'); return Q(a.n * b.d, a.d * b.n); };
export const aNumero = (q) => Number(q.n) / Number(q.d);

// Lee un decimal escrito ('18,02', '18.02', '-3,5', '6,022e23', '6,022 × 10²³') SIN pasar por float.
export function leerDecimal(texto) {
  if (typeof texto === 'number') {
    if (!Number.isFinite(texto)) throw new ErrorNotacion('numero', 'No es un número.');
    texto = String(texto);                         // representación más corta que vuelve al mismo número
  }
  if (typeof texto !== 'string') throw new ErrorNotacion('numero', 'No es un número.');
  let t = texto.trim().replace(/\s+/g, '').replace(/−/g, '-');
  t = t.replace(/[×x]10([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/, (_, e) => 'e' + [...e].map((c) => (c === '⁻' ? '-' : c === '⁺' ? '' : SUP.indexOf(c))).join(''));
  const m = t.match(/^([+-]?)(\d+)(?:[.,](\d+))?(?:[eE]([+-]?\d+))?$/);
  if (!m) throw new ErrorNotacion('numero', `“${texto}” no es un número.`);
  const [, signo, ent, dec = '', ex = '0'] = m;
  let n = BigInt(ent + dec), d = 10n ** BigInt(dec.length);
  const e = parseInt(ex, 10);
  if (Math.abs(e) > 400) throw new ErrorNotacion('numero', 'Número fuera de rango.');
  if (e > 0) n *= 10n ** BigInt(e); else if (e < 0) d *= 10n ** BigInt(-e);
  if (signo === '-') n = -n;
  return { q: Q(n, d), decimales: Math.max(0, dec.length - e), bruto: { n, d } };
}

/* ---------------- unidades ---------------- */
// Una unidad es una lista de factores { s: 'g', de: 'H₂O' | '', e: entero ≠ 0 }.
// 'g' de H₂O y 'g' de H₂ son unidades DISTINTAS (no forman 1 entre sí).
export function unidad(texto) {
  if (texto == null || texto === '' || texto === '1') return [];
  if (Array.isArray(texto)) return texto.map((f) => ({ s: f.s, de: f.de || '', e: f.e }));
  // Forma corta: 'g/mol', 'g·mol^-1', 'mol H2O', 'J/(g·°C)'
  const [arriba, abajo = ''] = String(texto).split('/');
  const leer = (parte, signo) => parte.replace(/[()]/g, '').split(/[·*]/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = x.match(/^(\S+?)(?:\^(-?\d+))?(?:\s+(.+))?$/);
    return { s: m[1], de: (m[3] || '').trim(), e: signo * (m[2] ? parseInt(m[2], 10) : 1) };
  });
  return [...leer(arriba, 1), ...leer(abajo, -1)];
}
const clave = (f) => f.s + '|' + f.de;
export function normalizarUnidad(fs) {
  const m = new Map();
  for (const f of fs) m.set(clave(f), { s: f.s, de: f.de, e: (m.get(clave(f))?.e || 0) + f.e });
  return [...m.values()].filter((f) => f.e !== 0);
}
export const multUnidad = (a, b) => normalizarUnidad([...a, ...b]);
export const invertirUnidad = (a) => a.map((f) => ({ ...f, e: -f.e }));
export function mismaUnidad(a, b) {
  const x = normalizarUnidad(a), y = normalizarUnidad(b);
  if (x.length !== y.length) return false;
  const m = new Map(x.map((f) => [clave(f), f.e]));
  return y.every((f) => m.get(clave(f)) === f.e);
}

/* ---------------- expresiones ---------------- */
// Nodos: {t:'dato', q, bruto, decimales, u, texto} | {t:'div', a, b} | {t:'mul', fs} | {t:'res', a, b} | {t:'sum', ts} | {t:'par', x}
export function dato(valor, u = '', { texto } = {}) {
  const r = leerDecimal(valor);
  return { t: 'dato', q: r.q, bruto: r.bruto, decimales: r.decimales, u: unidad(u), texto: texto ?? null };
}
export const cociente = (a, b) => ({ t: 'div', a, b });
export const producto = (...fs) => ({ t: 'mul', fs });
export const diferencia = (a, b) => ({ t: 'res', a, b });
export const suma = (...ts) => ({ t: 'sum', ts });

export function evaluar(x) {
  switch (x.t) {
    case 'dato': return { q: x.q, u: normalizarUnidad(x.u) };
    case 'div': { const a = evaluar(x.a), b = evaluar(x.b); return { q: dividirQ(a.q, b.q), u: multUnidad(a.u, invertirUnidad(b.u)) }; }
    case 'mul': return x.fs.map(evaluar).reduce((p, f) => ({ q: multQ(p.q, f.q), u: multUnidad(p.u, f.u) }), { q: Q(1), u: [] });
    case 'res': case 'sum': {
      const ts = x.t === 'res' ? [x.a, x.b] : x.ts;
      const v = ts.map(evaluar);
      for (const w of v.slice(1)) if (!mismaUnidad(v[0].u, w.u)) throw new ErrorNotacion('unidades_distintas', 'Solo se pueden sumar o restar cantidades con la misma unidad.');
      const q = x.t === 'res' ? restarQ(v[0].q, v[1].q) : v.reduce((p, w) => sumarQ(p, w.q), Q(0));
      return { q, u: v[0].u };
    }
    default: throw new ErrorNotacion('nodo', 'Expresión desconocida.');
  }
}

/* ---------------- escribir números ---------------- */
// D24: igual que num() de ui.js (toLocaleString 'es-CL'): punto desde 4 cifras enteras. Si el Paso 0.1 de 9A
// muestra otra cosa en el WebView, solo se cambia este número.
const MILES_DESDE = 4;
function agruparMiles(ent) { return ent.length < MILES_DESDE ? ent : ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
// Redondeo "mitad hacia afuera" (el del colegio): 2,345 → 2,35 ; −2,345 → −2,35
function redondearEntero(n, d) { const neg = n < 0n; n = abs(n); const q = n / d, r = n % d; const k = 2n * r >= d ? q + 1n : q; return neg ? -k : k; }
export function decimalFijo(q, d) {
  const k = redondearEntero(q.n * 10n ** BigInt(d), q.d);
  const neg = k < 0n; let s = abs(k).toString().padStart(d + 1, '0');
  const ent = s.slice(0, s.length - d), dec = s.slice(s.length - d);
  const cuerpo = agruparMiles(ent) + (d > 0 ? ',' + dec : '');
  return (neg && k !== 0n ? MENOS : '') + cuerpo;
}
function exponente10(q) {           // e tal que 10^e ≤ |q| < 10^(e+1)
  let n = abs(q.n), d = q.d; if (n === 0n) return 0;
  let e = n.toString().length - d.toString().length;
  const pot = (k) => (k >= 0 ? [10n ** BigInt(k), 1n] : [1n, 10n ** BigInt(-k)]);
  let [a, b] = pot(e); if (n * b < a * d) e -= 1;
  return e;
}
const sup = (k) => (k < 0 ? '⁻' : '') + [...String(Math.abs(k))].map((c) => SUP[+c]).join('');
// Cifras significativas c (2, 3 o 4). Científica si |x| ≥ 10⁶ o 0 < |x| < 10⁻³.
// Con la parte entera más larga que c cifras (y menos de 10⁶) se redondea y se rellena con ceros:
// 1234 con 2 cifras → 1.200 (corrección de la sesión 9A: el prototipo devolvía 1.234).
export function conCifras(q, c) {
  if (q.n === 0n) return decimalFijo(q, c - 1);
  let e = exponente10(q);
  const escala = c - 1 - e;
  const pot = escala >= 0 ? Q(10n ** BigInt(escala)) : Q(1n, 10n ** BigInt(-escala));
  const esc = multQ(q, pot);
  const k = redondearEntero(esc.n, esc.d);                            // entero con c cifras (c + 1 si hubo acarreo)
  const acarreo = abs(k).toString().length > c;
  if (acarreo) e += 1;                                                // 9,996 → 10,0
  if (e >= 6 || e < -3) {
    const m = Q(k, 10n ** BigInt(c - 1));
    return decimalFijo(acarreo ? Q(m.n, m.d * 10n) : m, c - 1) + ' × 10' + sup(e);
  }
  if (escala < 0) return decimalFijo(Q(k * 10n ** BigInt(-escala)), 0); // 1234 → 1.200 ; 15678 → 16.000
  return decimalFijo(q, Math.max(0, c - 1 - e));
}
// Texto de un valor exacto según las opciones. d = decimales del ejercicio (estándar).
export function escribirValor(q, o, d = 2) {
  return o.cifras ? conCifras(q, o.cifras) : decimalFijo(q, d);
}

/* ---------------- árbol de presentación ---------------- */
// Hojas: {k:'n', s} número · {k:'u', s} símbolo de unidad · {k:'de', s} especie · {k:'o', s} operador
// Ramas: {k:'fila', c:[]} · {k:'frac', num:[], den:[]} · {k:'pot', base:[], exp:'−1'} · {k:'par', c:[]}
const n = (s) => ({ k: 'n', s }), op = (s) => ({ k: 'o', s }), fila = (...c) => ({ k: 'fila', c: c.flat() });

// El exponente va pegado al símbolo y la especie después: mol⁻¹ H₂O (nunca "mol H₂O⁻¹").
function hojasFactor(f, pos) {
  const e = pos ? Math.abs(f.e) : f.e;
  const u = e === 1 ? [{ k: 'u', s: f.s }] : [{ k: 'pot', base: [{ k: 'u', s: f.s }], exp: (e < 0 ? MENOS : '') + Math.abs(e) }];
  return f.de ? [...u, { k: 'de', s: f.de }] : u;
}
function juntar(lista) { const out = []; lista.forEach((x, i) => { if (i) out.push(op(POR)); out.push(...x); }); return out; }
// Unidad según el modo: fracción vertical, barra (también para : y ÷) o inverso multiplicativo.
export function presentarUnidad(u, modo) {
  const fs = normalizarUnidad(u); if (!fs.length) return [];
  if (modo === 'inverso') return juntar(fs.map((f) => hojasFactor(f, false)));
  const arriba = fs.filter((f) => f.e > 0).map((f) => hojasFactor(f, true));
  const abajo = fs.filter((f) => f.e < 0).map((f) => hojasFactor(f, true));
  if (!abajo.length) return juntar(arriba);
  const num = arriba.length ? juntar(arriba) : [n('1')];
  if (modo === 'fraccion') return [{ k: 'frac', num, den: juntar(abajo) }];
  const den = juntar(abajo);
  return [...num, op('/'), ...(abajo.length > 1 ? [{ k: 'par', c: den }] : den)];
}

// Valor numérico de un resultado (decimal, irreducible o equivalente) como hojas.
export function presentarNumero(q, o, { d = 2, bruto = null } = {}) {
  if (o.numero === 'decimal') return { hojas: [n(escribirValor(q, o, d))], aviso: null };
  if (o.numero === 'irreducible' && q.d === 1n) return { hojas: [n(decimalFijo(q, 0))], aviso: null };
  if (o.numero === 'irreducible') {
    if (q.d > BigInt(LIMITE_FRACCION)) return { hojas: [n(escribirValor(q, o, d))], aviso: 'fraccion_grande' };
    return { hojas: [fraccionNumeros(decimalFijo(Q(q.n), 0), decimalFijo(Q(q.d), 0), o)], aviso: null };
  }
  // equivalente: razón directa de los datos, sin simplificar (bruto = {n, d} enteros)
  const b = bruto || q;
  if (b.n.toString().replace('-', '').length > LIMITE_DIGITOS_EQUIV || b.d.toString().length > LIMITE_DIGITOS_EQUIV)
    return { hojas: [n(escribirValor(q, o, d))], aviso: 'fraccion_grande' };
  if (b.d === 1n) return { hojas: [n(decimalFijo(Q(b.n), 0))], aviso: null };
  return { hojas: [fraccionNumeros(decimalFijo(Q(b.n), 0), decimalFijo(Q(b.d), 0), o)], aviso: null };
}
function fraccionNumeros(a, b, o) {
  switch (o.division) {
    case 'fraccion': return { k: 'frac', num: [n(a)], den: [n(b)] };
    case 'barra': return fila(n(a), op('/'), n(b));
    case 'dospuntos': return fila(n(a), op(':'), n(b));
    case 'obelo': return fila(n(a), op('÷'), n(b));
    default: return fila(n(a), op(POR), { k: 'pot', base: [n(b)], exp: MENOS + '1' });
  }
}

const SEP_DIV = { barra: '/', dospuntos: ':', obelo: '÷' };
// Convierte una expresión en hojas, sin evaluar (muestra el cálculo como se escribe).
export function presentar(x, o, { d = 2 } = {}) {
  switch (x.t) {
    case 'dato': {
      const num = x.texto ? n(x.texto) : n(decimalFijo(x.q, x.decimales));
      return [num, ...presentarUnidad(x.u, o.division)];
    }
    case 'par': return [{ k: 'par', c: presentar(x.x, o, { d }) }];
    case 'mul': return juntar(x.fs.map((f) => envolver(f, o, d, 'mul')));
    case 'sum': return x.ts.flatMap((t, i) => (i ? [op('+'), ...envolver(t, o, d, 'sum')] : envolver(t, o, d, 'sum')));
    case 'res': {
      const a = envolver(x.a, o, d, 'sum'), b = envolver(x.b, o, d, 'sum');
      return o.resta === 'opuesto' ? [...a, op('+'), { k: 'par', c: [op(MENOS), ...b] }] : [...a, op(MENOS), ...b];
    }
    case 'div': {
      const a = envolver(x.a, o, d, 'divA'), b = envolver(x.b, o, d, 'div');
      if (o.division === 'fraccion') return [{ k: 'frac', num: presentar(x.a, o, { d }), den: presentar(x.b, o, { d }) }];
      if (o.division === 'inverso') return [...a, op(POR), { k: 'pot', base: tieneVarias(x.b) ? [{ k: 'par', c: presentar(x.b, o, { d }) }] : b, exp: MENOS + '1' }];
      return [...a, op(SEP_DIV[o.division]), ...b];
    }
    default: throw new ErrorNotacion('nodo', 'Expresión desconocida.');
  }
}
const tieneVarias = (x) => !(x.t === 'dato' && x.u.length === 0);
function envolver(x, o, d, padre) {
  const h = presentar(x, o, { d });
  const necesita = (padre === 'mul' && (x.t === 'sum' || x.t === 'res')) ||
    (padre === 'divA' && x.t !== 'dato') ||
    (padre === 'div' && o.division !== 'fraccion' && (x.t !== 'dato' || x.u.length > 0)) ||
    (padre === 'mul' && x.t === 'div' && o.division !== 'fraccion' && o.division !== 'inverso');
  return necesita ? [{ k: 'par', c: h }] : h;
}

// Igualdad completa: expresión = resultado (el resultado respeta numero y cifras).
// unidadFinal (opcional, extensión de 9A): unidad con que se escribe el resultado cuando es equivalente a la que sale
// del cálculo (V/Ω = A, W·h = Wh). Solo cambia lo que se escribe, no el valor.
export function ecuacion(x, o, { d = 2, unidadFinal = null } = {}) {
  const v = evaluar(x);
  const bruto = x.t === 'div' && x.a.t === 'dato' && x.b.t === 'dato' ? brutoDeDivision(x.a, x.b) : null;
  const r = presentarNumero(v.q, o, { d, bruto });
  const uFin = unidadFinal == null ? v.u : unidad(unidadFinal);
  return { arbol: fila(...presentar(x, o, { d }), op('='), ...r.hojas, ...presentarUnidad(uFin, o.division)), valor: v, aviso: r.aviso, unidadFinal: uFin };
}
// 36,04 / 18,02 → 3604 / 1802 (se amplifica por la menor potencia de 10 que deja enteros)
function brutoDeDivision(a, b) {
  const k = Math.max(a.decimales, b.decimales);
  const ent = (q) => q.n * 10n ** BigInt(k) / q.d;
  return { n: ent(a.q), d: ent(b.q) };
}

/* ---------------- análisis dimensional ---------------- */
// Lista de factores de unidad en el orden en que aparecen (las divisiones se escriben como inversos).
function factoresDeUnidad(x, signo = 1) {
  switch (x.t) {
    case 'dato': return x.u.map((f) => ({ ...f, e: f.e * signo }));
    case 'mul': return x.fs.flatMap((f) => factoresDeUnidad(f, signo));
    case 'div': return [...factoresDeUnidad(x.a, signo), ...factoresDeUnidad(x.b, -signo)];
    case 'par': return factoresDeUnidad(x.x, signo);
    default: return normalizarUnidad(evaluar(x).u).map((f) => ({ ...f, e: f.e * signo }));
  }
}
const textoFactor = (f) => f.s + (f.e === 1 ? '' : sup(f.e)) + (f.de ? ' ' + f.de : '');
// Pasos explicados SIN "tachar", "cancelar" ni "eliminar": cada unidad por su inverso multiplicativo da 1.
export function analisisDimensional(x) {
  const fs = factoresDeUnidad(x);
  const grupos = new Map();
  for (const f of fs) { const k = clave(f); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(f); }
  const pasos = [];
  pasos.push({ tipo: 'escribir', texto: fs.map(textoFactor).join(' · ') || '1', explica: 'Cada división se escribe como multiplicación por el inverso multiplicativo.' });
  const neutros = [], quedan = [];
  for (const [, g] of grupos) {
    const total = g.reduce((a, f) => a + f.e, 0);
    const conSigno = g.some((f) => f.e > 0) && g.some((f) => f.e < 0);
    if (conSigno && total === 0) neutros.push(g);
    else { if (conSigno) pasos.push({ tipo: 'potencia', texto: `${g.map(textoFactor).join(' · ')} = ${textoFactor({ ...g[0], e: total })}`, explica: 'Al multiplicar potencias de la misma unidad se suman los exponentes.' }); if (total !== 0) quedan.push({ ...g[0], e: total }); }
  }
  for (const g of neutros) pasos.push({ tipo: 'neutro', texto: `${g.map(textoFactor).join(' · ')} = 1`, explica: `${textoFactor({ ...g[0], e: 1 })} por su inverso multiplicativo da 1, el elemento neutro de la multiplicación: no cambia el valor.` });
  const final = quedan.map(textoFactor).join(' · ') || '1 (sin unidad)';
  if (neutros.length) pasos.push({ tipo: 'producto', texto: `${neutros.map(() => '1').join(' · ')} · ${quedan.map(textoFactor).join(' · ') || '1'} = ${final}`, explica: 'Multiplicar por 1 deja igual el resto: esa es la unidad del resultado.' });
  pasos.push({ tipo: 'resultado', texto: final, explica: 'Unidad del resultado.' });
  return { pasos, unidad: quedan };
}
// Bloque numérico separado: solo los números, con la misma notación de división.
export function bloqueNumerico(x, o, { d = 2 } = {}) {
  const sinU = (y) => {
    switch (y.t) {
      case 'dato': return { ...y, u: [] };
      case 'div': return { ...y, a: sinU(y.a), b: sinU(y.b) };
      case 'res': return { ...y, a: sinU(y.a), b: sinU(y.b) };
      case 'mul': return { ...y, fs: y.fs.map(sinU) };
      case 'sum': return { ...y, ts: y.ts.map(sinU) };
      case 'par': return { ...y, x: sinU(y.x) };
      default: return y;
    }
  };
  return ecuacion(sinU(x), o, { d });
}

/* ---------------- texto plano (aria-label, CSV, portapapeles) ---------------- */
export function aTexto(h) {
  if (Array.isArray(h)) return h.map(aTexto).filter(Boolean).join(' ').replace(/\s+([⁻⁰¹²³⁴⁵⁶⁷⁸⁹])/g, '$1').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/\(− /g, '(−');
  switch (h.k) {
    case 'n': case 'u': case 'de': case 'o': return h.s;
    case 'fila': return aTexto(h.c);
    case 'par': return '(' + aTexto(h.c) + ')';
    case 'frac': return `${envolverTexto(h.num)} / ${envolverTexto(h.den)}`;
    case 'pot': return aTexto(h.base) + sup(Number(h.exp.replace(MENOS, '-')));
    default: return '';
  }
}
const envolverTexto = (c) => { const t = aTexto(c); return /[·/:÷+−=]/.test(t) ? `(${t})` : t; };
// Lectura en voz (lectores de pantalla): "36,04 gramos dividido en 18,02 gramos por mol"
const VOZ_OP = { '·': 'por', '/': 'dividido en', ':': 'es a', '÷': 'dividido en', '=': 'igual a', '+': 'más', '−': 'menos' };
export function aVoz(h) {
  if (Array.isArray(h)) return h.map(aVoz).filter(Boolean).join(' ');
  switch (h.k) {
    case 'n': return h.s.replace('−', 'menos ');
    case 'u': case 'de': return h.s;
    case 'o': return VOZ_OP[h.s] || h.s;
    case 'fila': return aVoz(h.c);
    case 'par': return 'abre paréntesis ' + aVoz(h.c) + ' cierra paréntesis';
    case 'frac': return `fracción ${aVoz(h.num)} sobre ${aVoz(h.den)}`;
    case 'pot': return `${aVoz(h.base)} elevado a ${h.exp.replace(MENOS, 'menos ')}`;
    default: return '';
  }
}
