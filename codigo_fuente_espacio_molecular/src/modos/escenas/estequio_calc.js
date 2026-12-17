// Cuentas de “Estequiometría” (OA 20): fórmulas, masa molar, mol, partículas, reactivo limitante y rendimiento.
// No usa three.js ni la página: la prueba tools/pruebas/estequiometria.mjs lo revisa solo.
// Todo se calcula sin redondear; se redondea únicamente al escribir (cifra, cientifica).
import { ELEMENTOS } from '../../data/elementos.js';

export const NA = 6.022e23;          // partículas en un mol (valor del curso; el exacto es 6,02214076 × 10²³)
export const TOL_RESPUESTA = 0.02;   // respuestas escritas: acepta las masas redondeadas del colegio (H = 1, Mg = 24)
export const TOL_EXACTA = 0.01;      // “casi en proporción exacta” y margen de la balanza en el rendimiento
const MASA = new Map(ELEMENTOS.map((e) => [e.s, e.m]));
const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/* ---------- fórmulas ---------- */
export class ErrorQuimico extends Error {
  constructor(codigo, mensaje, pos = -1) { super(mensaje); this.name = 'ErrorQuimico'; this.codigo = codigo; this.pos = pos; }
}
export function leerFormula(texto) {
  if (typeof texto !== 'string' || !texto.trim()) throw new ErrorQuimico('vacia', 'Escriba una fórmula.');
  const f = texto.replace(/\s+/g, '').replace(/[₀-₉]/g, (d) => SUB.indexOf(d)).replace(/[*•]/g, '·');
  const total = {};
  let base = 0;
  f.split('·').forEach((parte, i) => {
    let cuantas = 1, cuerpo = parte, corrido = 0;
    const m = parte.match(/^\d+/);
    if (m) {
      if (i === 0) throw new ErrorQuimico('coeficiente', 'El número de adelante es el coeficiente: va fuera de la fórmula.', 0);
      cuantas = entero(m[0], base); cuerpo = parte.slice(m[0].length); corrido = m[0].length;
    }
    if (!cuerpo) throw new ErrorQuimico('vacia', 'Falta una parte de la fórmula.', base);
    sumar(total, unaParte(cuerpo, base + corrido), cuantas);
    base += parte.length + 1;
  });
  return total;
}
function entero(d, pos) {
  if (d[0] === '0') throw new ErrorQuimico('subindice', 'Un subíndice parte desde 1.', pos);
  return +d;
}
function sumar(a, b, n) { for (const s in b) a[s] = (a[s] || 0) + b[s] * n; }
function unaParte(f, base) {
  const pila = [{}]; const abre = [];
  let i = 0;
  const numero = () => { const m = f.slice(i).match(/^\d+/); if (!m) return 1; const n = entero(m[0], base + i); i += m[0].length; return n; };
  while (i < f.length) {
    const c = f[i];
    if (c === '(') { pila.push({}); abre.push(i); i++; continue; }
    if (c === ')') {
      if (pila.length === 1) throw new ErrorQuimico('parentesis', 'Sobra un paréntesis que cierra.', base + i);
      const g = pila.pop(); abre.pop();
      if (!Object.keys(g).length) throw new ErrorQuimico('parentesis', 'El paréntesis está vacío.', base + i);
      i++; sumar(pila.at(-1), g, numero()); continue;
    }
    if (/[A-Z]/.test(c)) {
      const s = /[a-z]/.test(f[i + 1] || '') ? c + f[i + 1] : c;
      if (!MASA.has(s)) throw new ErrorQuimico('elemento', `“${s}” no es el símbolo de ningún elemento.`, base + i);
      i += s.length; sumar(pila.at(-1), { [s]: 1 }, numero()); continue;
    }
    if (/[a-z]/.test(c)) throw new ErrorQuimico('minuscula', 'El símbolo de un elemento empieza con mayúscula.', base + i);
    throw new ErrorQuimico('caracter', `“${c}” no va en una fórmula.`, base + i);
  }
  if (pila.length > 1) throw new ErrorQuimico('parentesis', 'Falta cerrar un paréntesis.', base + abre.at(-1));
  return pila[0];
}
export const contarAtomos = (f) => Object.values(leerFormula(f)).reduce((a, n) => a + n, 0);
export function masaMolar(f) { const c = leerFormula(f); let m = 0; for (const s in c) m += MASA.get(s) * c[s]; return m; }
export function desglose(f) {
  const c = leerFormula(f), M = masaMolar(f);
  return Object.entries(c).map(([s, n]) => ({ s, n, m: MASA.get(s), total: MASA.get(s) * n, pct: (100 * MASA.get(s) * n) / M }));
}

/* ---------- conversiones ---------- */
function cantidad(x, que = 'La cantidad') {
  if (typeof x !== 'number' || !Number.isFinite(x)) throw new ErrorQuimico('numero', `${que} no es un número.`);
  if (x < 0) throw new ErrorQuimico('negativo', `${que} no puede ser negativa.`);
  return x;
}
export const molDeMasa = (g, f) => cantidad(g, 'La masa') / masaMolar(f);
export const masaDeMol = (n, f) => cantidad(n) * masaMolar(f);
export const particulasDeMol = (n) => cantidad(n) * NA;
export const molDeParticulas = (N) => cantidad(N) / NA;
export const atomosDeMol = (n, f, s) => { const c = leerFormula(f); return cantidad(n) * NA * (s ? c[s] || 0 : contarAtomos(f)); };

/* ---------- ecuaciones: { r: [[formula, coef]], p: [...] } ---------- */
const atomos = (l) => { const t = {}; for (const [f, n] of l) sumar(t, leerFormula(f), n); return t; };
export function balance(ec) {
  const r = atomos(ec.r), p = atomos(ec.p);
  const ok = [...new Set([...Object.keys(r), ...Object.keys(p)])].every((s) => r[s] === p[s]);
  return { ok, r, p };
}
const coef = (ec, f) => { const x = [...ec.r, ...ec.p].find((e) => e[0] === f); if (!x) throw new ErrorQuimico('especie', `${f} no está en la ecuación.`); return x[1]; };
export const molAMol = (ec, de, n, a) => (cantidad(n) / coef(ec, de)) * coef(ec, a);
export const masaAMasa = (ec, de, g, a) => masaDeMol(molAMol(ec, de, molDeMasa(g, de), a), a);
export const masasDeEcuacion = (ec) => ({ r: ec.r.map(([f, n]) => n * masaMolar(f)), p: ec.p.map(([f, n]) => n * masaMolar(f)) });

const suma = (l) => l.reduce((a, x) => a + x, 0);
export function limitante(ec, gramos) {
  const n0 = ec.r.map(([f]) => molDeMasa(gramos[f] ?? 0, f));
  const vueltas = n0.map((n, i) => n / ec.r[i][1]);
  const xi = Math.min(...vueltas);
  const casiIgual = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(a, b);
  const lim = ec.r.filter((_, i) => casiIgual(vueltas[i], xi)).map(([f]) => f);
  const exacta = xi > 0 && lim.length === ec.r.length;
  const sobra = ec.r.map(([f, c], i) => ({ f, mol: lim.includes(f) ? 0 : n0[i] - xi * c })).map((s) => ({ ...s, g: s.mol * masaMolar(s.f) }));
  const forma = ec.p.map(([f, c]) => ({ f, mol: xi * c, g: xi * c * masaMolar(f) }));
  const casi = xi > 0 && !exacta && vueltas.every((v) => (v - xi) / v <= TOL_EXACTA);
  return { estado: xi === 0 ? 'nada' : exacta ? 'exacta' : casi ? 'casi' : 'sobra', xi, limitante: exacta ? [] : lim, sobra, forma,
    masaInicial: suma(ec.r.map(([f]) => gramos[f] ?? 0)), masaFinal: suma(sobra.map((s) => s.g)) + suma(forma.map((s) => s.g)) };
}
export function limitanteEnteros(ec, n) {
  const vueltas = Math.min(...ec.r.map(([f, c]) => Math.floor(n[f] / c)));
  const sobra = Object.fromEntries(ec.r.map(([f, c]) => [f, n[f] - vueltas * c]));
  const forma = Object.fromEntries(ec.p.map(([f, c]) => [f, vueltas * c]));
  const razon = ec.r.map(([f, c]) => n[f] / c), menor = Math.min(...razon);
  const exacta = menor > 0 && razon.every((v) => v === menor);
  return { vueltas, sobra, forma, exacta, limitante: exacta ? [] : ec.r.filter((_, i) => razon[i] === menor).map(([f]) => f) };
}
export function rendimiento(real, teorico) {
  cantidad(real, 'La masa obtenida'); cantidad(teorico, 'La masa teórica');
  if (teorico === 0) throw new ErrorQuimico('sinTeorico', 'Sin producto teórico no se puede calcular un rendimiento.');
  const pct = (100 * real) / teorico;
  return { pct, estado: pct > 100 * (1 + TOL_EXACTA) ? 'imposible' : pct > 100 ? 'redondeo' : 'posible', diferencia: teorico - real };
}

/* ---------- escribir y leer números ---------- */
const corre = (x, d) => Number(`${Math.round(Number(`${Number(x.toPrecision(12))}e${d}`))}e-${d}`);
export const redondear = (x, d = 2) => (Math.abs(x) < 1e-6 ? 0 : corre(x, d));
export function cifra(x, d = 2) {
  const [e, f] = Math.abs(redondear(x, d)).toFixed(d).split('.');
  const signo = redondear(x, d) < 0 ? '−' : '';
  return signo + e.replace(/\B(?=(\d{3})+$)/g, '.') + (f ? `,${f}` : '');
}
export function cientifica(x, d = 3) {
  if (x === 0) return '0';
  let e = Math.floor(Math.log10(x)), m = x / 10 ** e;
  m = redondear(m, d); if (m >= 10) { m /= 10; e++; }
  return `${cifra(m, d)} × 10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).replace(/\d/g, (q) => SUP[+q])}`;
}
export function leerNumero(t) {
  let s = String(t).trim().replace(/\s/g, '');
  if (!/^[-−]?[\d.,]+$/.test(s)) return NaN;
  s = s.replace('−', '-');
  const u = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
  if (u < 0) return Number(s);
  const ent = s.slice(0, u), dc = s.slice(u + 1), sep = s[u];
  if (ent.includes(sep) || !/^\d*$/.test(dc)) return NaN;
  if (/[.,]/.test(ent) && !/^-?\d{1,3}([.,]\d{3})+$/.test(ent)) return NaN;
  return Number(`${ent.replace(/[.,]/g, '') || '0'}.${dc || '0'}`);
}
export const coincide = (dado, correcto, minimo = 0.005) => Number.isFinite(dado) && Math.abs(dado - correcto) <= Math.max(TOL_RESPUESTA * Math.abs(correcto), minimo) * (1 + 1e-9);
export function cuadre(valores, d = 2) {
  const total = suma(valores), vistos = valores.map((v) => redondear(v, d));
  return { textos: valores.map((v) => cifra(v, d)), total: cifra(total, d), desfase: redondear(suma(vistos) - redondear(total, d), d) };
}
export const txFormula = (f) => f.split('·').map((p, i) => { const m = i ? p.match(/^\d+/) : null; const k = m ? m[0] : ''; return k + p.slice(k.length).replace(/\d/g, (q) => SUB[+q]); }).join('·');
export const txEcuacion = (ec) => [ec.r, ec.p].map((l) => l.map(([f, n]) => `${n > 1 ? `${n} ` : ''}${txFormula(f)}`).join(' + ')).join(' → ');

// qué le pasó a una respuesta escrita. trampas: [{ valor, id }] de errores típicos
export function diagnostico(dado, correcto, trampas = [], minimo = 0.005) {
  if (!Number.isFinite(dado)) return 'ilegible';
  if (dado < 0) return 'negativo';
  if (coincide(dado, correcto, minimo)) return 'bien';
  const t = trampas.find((x) => !coincide(x.valor, correcto, minimo) && coincide(dado, x.valor, minimo));
  if (t) return t.id;
  return Math.abs(dado - correcto) <= 0.06 * correcto ? 'redondeo' : 'lejos';
}

/* ---------- fórmula empírica y molecular ---------- */
export const TOL_ENTERO = 0.1;   // un cociente “es entero” si queda a 0,1 o menos de un entero
export const MAX_MULT = 6;       // se prueba ×1, ×2, … ×6
export const TOL_SUMA_PCT = 1.0; // los porcentajes deben sumar 100 ± 1
export const TOL_N = 0.03;       // masa molar dada / masa de la empírica: entero ± 3 %

const mcdEmp = (a, b) => (b ? mcdEmp(b, a % b) : a);
export const escribirFormula = (conteo, orden = Object.keys(conteo)) => orden.filter((s) => conteo[s]).map((s) => s + (conteo[s] > 1 ? conteo[s] : '')).join('');

// multiplicador entero más chico que deja todos los cocientes enteros (1,5 → ×2; 1,33 → ×3; 1,25 → ×4; 1,2 → ×5)
export function multiplicador(razones, tol = TOL_ENTERO, max = MAX_MULT) {
  for (let k = 1; k <= max; k++) if (razones.every((r) => Math.abs(r * k - Math.round(r * k)) <= tol)) return k;
  return null;
}

// datos: [{ s, v }] con v en % (modo 'pct') o en gramos (modo 'g'). Devuelve todos los pasos para mostrarlos.
export function formulaEmpirica(datos, { modo = 'pct' } = {}) {
  if (!Array.isArray(datos) || datos.length < 2) throw new ErrorQuimico('pocos', 'Hacen falta al menos dos elementos.');
  const vistos = new Set();
  for (const { s, v } of datos) {
    leerFormula(s); // el símbolo existe
    if (vistos.has(s)) throw new ErrorQuimico('repetido', `${s} está dos veces.`);
    vistos.add(s);
    if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) throw new ErrorQuimico('numero', `La cantidad de ${s} debe ser un número mayor que 0.`);
  }
  const total = datos.reduce((t, x) => t + x.v, 0);
  if (modo === 'pct' && Math.abs(total - 100) > TOL_SUMA_PCT) throw new ErrorQuimico('suma', `Los porcentajes suman ${total.toFixed(1)} y deben sumar 100.`);
  const pasos = datos.map(({ s, v }) => ({ s, v, M: masaMolar(s), mol: v / masaMolar(s) }));
  const menor = Math.min(...pasos.map((p) => p.mol));
  pasos.forEach((p) => { p.razon = p.mol / menor; });
  const k = multiplicador(pasos.map((p) => p.razon));
  if (k == null) throw new ErrorQuimico('noEntero', 'Los cocientes no se acercan a números enteros: revise los datos.');
  pasos.forEach((p) => { p.entero = Math.round(p.razon * k); });
  const g = pasos.reduce((a, p) => mcdEmp(a, p.entero), 0);
  pasos.forEach((p) => { p.entero /= g; });
  const conteo = Object.fromEntries(pasos.map((p) => [p.s, p.entero]));
  const formula = escribirFormula(conteo, datos.map((d) => d.s));
  return { pasos, menor, k, conteo, formula, M: masaMolar(formula) };
}

// análisis por combustión de una muestra de C, H y (quizás) O: todo el C termina en CO₂ y todo el H en H₂O
export function analisisCombustion({ muestra, co2, h2o }) {
  const mC = (co2 * masaMolar('C')) / masaMolar('CO2');
  const mH = (h2o * 2 * masaMolar('H')) / masaMolar('H2O');
  const mO = muestra - mC - mH;
  if (mO < -0.01 * muestra) throw new ErrorQuimico('masa', 'El C y el H pesan más que la muestra: revise los datos.');
  const datos = [{ s: 'C', v: mC }, { s: 'H', v: mH }];
  if (mO > 0.01 * muestra) datos.push({ s: 'O', v: mO });
  return { mC, mH, mO: Math.max(0, mO), ...formulaEmpirica(datos, { modo: 'g' }) };
}

// de la empírica a la molecular con la masa molar medida
export function formulaMolecular(empirica, Mdada) {
  const Me = masaMolar(empirica);
  if (typeof Mdada !== 'number' || !(Mdada > 0)) throw new ErrorQuimico('numero', 'La masa molar debe ser un número mayor que 0.');
  const n = Mdada / Me, ni = Math.round(n);
  if (ni < 1 || Math.abs(n - ni) > TOL_N * ni) throw new ErrorQuimico('noMultiplo', `La masa molar dada no es múltiplo de la empírica (${n.toFixed(2)} veces).`);
  const c = leerFormula(empirica);
  const conteo = Object.fromEntries(Object.entries(c).map(([s, x]) => [s, x * ni]));
  return { Me, n, ni, conteo, formula: escribirFormula(conteo, Object.keys(c)) };
}

// qué le pasó a una fórmula empírica escrita (errores típicos)
export function diagnosticoEmpirica(dada, res) {
  let c;
  try { c = leerFormula(dada); } catch { return 'ilegible'; }
  const ok = res.conteo, els = Object.keys(ok);
  if (Object.keys(c).sort().join() !== els.sort().join()) return 'elementos';
  if (els.every((s) => c[s] === ok[s])) return 'bien';
  const r = c[els[0]] / ok[els[0]];
  if (Number.isInteger(r) && r > 1 && els.every((s) => c[s] === ok[s] * r)) return 'sinSimplificar';
  if (res.k > 1 && els.every((s) => c[s] === Math.round(res.pasos.find((p) => p.s === s).razon))) return 'redondeoForzado';
  if (els.every((s) => c[s] === Math.round(res.pasos.find((p) => p.s === s).v))) return 'usoPorcentajes';
  return 'lejos';
}
