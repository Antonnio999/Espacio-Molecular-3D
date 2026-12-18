// Motor puro de nomenclatura inorgánica (tradicional, Stock y sistemática), estados de oxidación por neutralidad
// y clasificación (OA 19). No usa three.js ni la página: lo revisa tools/pruebas/nomenclatura.mjs.
import { METALES, NO_METALES, SECUENCIA, HIDRUROS_PROPIOS, COMUNES, PREF, MULT, ROMANO } from './nomenclatura_datos.js';
import { leerFormula, balance } from './estequio_calc.js';
import { ELEMENTOS } from '../../data/elementos.js';

const EN = new Map(ELEMENTOS.map((e) => [e.s, e.en]));

export class ErrorNomenclatura extends Error {
  constructor(codigo, mensaje) { super(mensaje); this.name = 'ErrorNomenclatura'; this.codigo = codigo; }
}
const mcd = (a, b) => (b ? mcd(b, a % b) : Math.abs(a));
const mcm = (a, b) => (a / mcd(a, b)) * b;

/* ---------- palabras ---------- */
// tilde en la última vocal de la raíz; en "au" va sobre la vocal fuerte (áurico)
export function acentuar(raiz) {
  const v = 'aeiou', t = 'áéíóú';
  for (let i = raiz.length - 1; i >= 0; i--) {
    let k = v.indexOf(raiz[i]);
    if (k < 0) continue;
    if ((k === 2 || k === 4) && i > 0 && 'aeo'.includes(raiz[i - 1])) { i--; k = v.indexOf(raiz[i]); }
    return raiz.slice(0, i) + t[k] + raiz.slice(i + 1);
  }
  return raiz;
}
// patrón tradicional según cuántos estados tiene el elemento
const PATRONES = { 1: ['ico'], 2: ['oso', 'ico'], 3: ['hipooso', 'oso', 'ico'], 4: ['hipooso', 'oso', 'ico', 'perico'] };
function sufijo(estados, eo, patron) {
  const k = estados.indexOf(eo);
  if (k < 0) throw new ErrorNomenclatura('estado', `El estado +${eo} no está en la tabla de este elemento.`);
  return (patron || PATRONES[estados.length])[k];
}
export function adjetivo(raiz, tipo, oso) {
  if (tipo === 'oso') return oso || `${raiz}oso`;
  if (tipo === 'ico') return `${acentuar(raiz)}ico`;
  if (tipo === 'hipooso') return `hipo${raiz}oso`;
  if (tipo === 'perico') return `per${acentuar(raiz)}ico`;
  throw new ErrorNomenclatura('patron', tipo);
}
// oxoanión tradicional: -oso → -ito, -ico → -ato
export function anionTradicional(rn, tipo) {
  return { oso: `${rn}ito`, ico: `${rn}ato`, hipooso: `hipo${rn}ito`, perico: `per${rn}ato` }[tipo];
}
// prefijo multiplicador; "mono" + "óxido" = "monóxido" (la única elisión obligatoria)
export function prefijar(n, palabra, { mono = false } = {}) {
  if (n === 1) return mono ? (palabra.startsWith('ó') ? `mon${palabra}` : `mono${palabra}`) : palabra;
  return PREF[n] + palabra;
}
const elidir = (t) => t.replace(/(tetr|pent|hex|hept|oct|non|dec)aóxido/g, '$1óxido');
const romano = (eo, variable) => (variable ? `(${ROMANO[eo]})` : '');

/* ---------- iones ---------- */
function cation(s, eo) {
  if (s === 'NH4') return { s, poli: true, atomos: 1, carga: 1, nombre: 'amonio', variable: false, metal: true, eo: 1 };
  const m = METALES[s];
  if (m) {
    const atomos = m.dimero === eo ? 2 : 1;
    if (!m.eo.includes(eo)) throw new ErrorNomenclatura('estado', `El ${m.n} no tiene estado +${eo} en la tabla.`);
    const variable = m.eo.length > 1;
    const adj = variable ? adjetivo(m.raiz, sufijo(m.eo, eo), m.oso) : m.raiz ? adjetivo(m.raiz, 'ico') : null;
    return { s, atomos, carga: atomos * eo, eo, nombre: m.n, variable, adj, metal: true };
  }
  const x = NO_METALES[s];
  if (!x) throw new ErrorNomenclatura('elemento', `${s} no está en la tabla de la fábrica.`);
  const estados = s === 'H' ? [1] : x.ox || [];
  return { s, atomos: 1, carga: eo, eo, nombre: x.n, variable: estados.length > 1, metal: false };
}
function anionSimple(s) {
  const x = NO_METALES[s];
  if (!x || x.neg == null) throw new ErrorNomenclatura('elemento', `${s} no forma anión simple en la tabla.`);
  return { s, atomos: 1, carga: x.neg, palabra: x.uro, eo: x.neg };
}
const PEROXIDO = { s: 'O', atomos: 2, carga: -2, palabra: 'óxido', eo: -1, peroxido: true };
const HIDROXIDO = { s: 'OH', poli: true, atomos: 1, carga: -1, palabra: 'hidróxido' };

// oxoácido: anhídrido + 1 H₂O (o + 3 H₂O en los "orto": P, B)
export function composicionOxoacido(X, eo) {
  const d = NO_METALES[X] || METALES[X];
  const estados = d.acido || [];
  if (!estados.includes(eo)) throw new ErrorNomenclatura('estado', `Con +${eo} el ${d.n} no forma oxoácido en la tabla.`);
  if (d.sinOxoacido) throw new ErrorNomenclatura('sinAcido', `El ${d.n} no tiene un oxoácido simple en este nivel.`);
  let x = 2, o = eo; const g0 = mcd(x, o); x /= g0; o /= g0;
  const aguas = d.orto ? 3 : 1;
  let H = 2 * aguas, Xn = x, O = o + aguas;
  const g = mcd(mcd(H, Xn), O); H /= g; Xn /= g; O /= g;
  if (Xn !== 1) throw new ErrorNomenclatura('raro', 'Oxoácido con más de un átomo central (fuera del motor).');
  const tipo = sufijo(estados, eo, d.patron);
  const rn = d.rn || d.raiz, ra = d.ra || d.raiz;
  return { H, X, O, eo, tipo, rn, ra, variable: (d.ox || d.acido).length > 1 || (METALES[X] ? true : false), nombreElem: d.n };
}
function oxoanion(X, eo) {
  const a = composicionOxoacido(X, eo);
  const d = NO_METALES[X];
  if (d?.sales && !d.sales.includes(eo)) throw new ErrorNomenclatura('sinSal', `Con +${eo} el ${d.n} no forma sales comunes (solo el fosfato).`);
  const s = `${X}${a.O > 1 ? a.O : ''}`;
  return { s: `${X}O${a.O > 1 ? a.O : ''}`, poli: true, atomos: 1, carga: -a.H, a, palabraTrad: anionTradicional(a.rn, a.tipo), sistematico: `${prefijar(a.O, 'oxo')}${a.rn}ato${romano(eo, a.variable)}` };
}

/* ---------- fórmula ---------- */
function parte(ion, n) {
  if (ion.poli) return n > 1 ? `(${ion.s})${n}` : ion.s;
  const k = ion.atomos * n;
  return ion.s + (k > 1 ? k : '');
}
function combinar(cat, an) {
  const m = mcm(cat.carga, -an.carga);
  const nC = m / cat.carga, nA = m / -an.carga;
  return { nC, nA, formula: parte(cat, nC) + parte(an, nA), iones: [[cat.carga, nC], [an.carga, nA]] };
}
const elementos = (f) => Object.keys(leerFormula(f));
export function clase(f) {
  const n = elementos(f).length;
  return n === 1 ? 'elemento' : n === 2 ? 'binario' : n === 3 ? 'ternario' : 'cuaternario';
}
function enlace(cat, an) {
  if (an.poli || cat.poli) return cat.metal ? 'iónico entre los iones y covalente dentro del ion poliatómico' : 'covalente';
  const d = Math.abs(EN.get(cat.s) - EN.get(an.s));
  return cat.metal ? 'iónico' : d < 0.4 ? 'covalente apolar' : 'covalente polar';
}
function armar(base) {
  const { formula } = base;
  const c = leerFormula(formula);
  // carga neta 0, por iones (siempre) y por estados de oxidación (si cada elemento tiene uno solo)
  const porIones = (base.iones || []).reduce((t, [q, n]) => t + q * n, 0);
  const porEO = base.mixto ? 0 : Object.entries(base.eo).reduce((t, [s, e]) => t + e * c[s], 0);
  if (Math.abs(porIones) > 1e-9 || Math.abs(porEO) > 1e-9) throw new ErrorNomenclatura('carga', `${formula} no queda neutro.`);
  if (!base.mixto && Object.keys(base.eo).sort().join() !== Object.keys(c).sort().join()) throw new ErrorNomenclatura('eo', `Faltan estados en ${formula}.`);
  const comun = COMUNES[base.estado === 'ac' ? `${formula}_ac` : formula] ?? null;
  const tambien = Object.fromEntries(Object.entries(base.tambien || {}).filter(([, l]) => l.length));
  return { clase: clase(formula), comun, ...base, tambien };
}
const conTambien = (t, extra = []) => [...new Set([elidir(t), ...extra])].filter((x) => x && x !== t);

/* ---------- familias ---------- */
export function oxido(s, eo) {
  if (s === 'F') return armar({ formula: 'OF2', familia: 'fluoruro de oxígeno (excepción)', eo: { O: 2, F: -1 }, enlace: 'covalente polar',
    nombres: { tradicional: null, stock: 'fluoruro de oxígeno', sistematica: 'difluoruro de oxígeno' }, nota: 'El flúor es más electronegativo que el oxígeno: el oxígeno queda con +2 y no es un óxido.' });
  if (s === 'H') return armar({ formula: 'H2O', familia: 'hidruro no metálico (nombre propio)', eo: { H: 1, O: -2 }, enlace: 'covalente polar',
    nombres: { tradicional: null, stock: null, sistematica: 'óxido de dihidrógeno', iupac: 'oxidano' } });
  const cat = cation(s, eo), an = anionSimple('O');
  const { nC, nA, formula, iones } = combinar(cat, an);
  const atC = nC * cat.atomos;
  const sistematica = `${prefijar(nA, 'óxido', { mono: nA === 1 && atC === 1 && cat.variable })} de ${prefijar(atC, cat.nombre)}`;
  const stock = `óxido de ${cat.nombre}${romano(eo, cat.variable)}`;
  let tradicional, familia, tradTambien = [];
  if (cat.metal) {
    familia = 'óxido básico (metálico)';
    tradicional = cat.variable ? `óxido ${cat.adj}` : `óxido de ${cat.nombre}`;
    if (!cat.variable && cat.adj) tradTambien.push(`óxido ${cat.adj}`);
  } else {
    const d = NO_METALES[s];
    if (d.acido?.includes(eo)) { familia = 'óxido ácido (anhídrido)'; tradicional = `anhídrido ${adjetivo(d.ra, sufijo(d.acido, eo))}`; }
    else { familia = 'óxido no metálico que no forma ácido'; tradicional = null; }
  }
  return armar({ formula, iones, familia, eo: { [s]: eo, O: -2 }, enlace: enlace(cat, an),
    nombres: { tradicional, stock, sistematica }, tambien: { sistematica: conTambien(sistematica), tradicional: tradTambien } });
}
export function peroxido(s) {
  const eo = s === 'H' || METALES[s]?.eo[0] === 1 ? 1 : 2;
  const cat = cation(s, eo);
  const { nC, formula, iones } = combinar(cat, PEROXIDO);
  const atC = nC * cat.atomos;
  return armar({ formula, iones, familia: 'peróxido (O₂²⁻: no se simplifica)', eo: { [s]: eo, O: -1 }, enlace: s === 'H' ? 'covalente' : 'iónico, con enlace O–O dentro del ion',
    nombres: { tradicional: `peróxido de ${cat.nombre}`, stock: `peróxido de ${cat.nombre}`, sistematica: `dióxido de ${prefijar(atC, cat.nombre)}` } });
}
export function hidruro(s, eo) {
  const p = HIDRUROS_PROPIOS[s];
  if (p) {
    const c = leerFormula(p.f), x = s;
    return armar({ formula: p.f, familia: 'hidruro no metálico (nombre propio)', eo: { [x]: p.eoX, H: -p.eoX / c.H }, enlace: 'covalente',
      nombres: { tradicional: p.comun, stock: null, sistematica: `${prefijar(c.H, 'hidruro')} de ${NO_METALES[x].n}`, iupac: p.iupac },
      tambien: { tradicional: p.comun !== p.iupac ? [p.iupac] : [] }, nota: p.nota });
  }
  if (!METALES[s]) throw new ErrorNomenclatura('hidruro', 'Con F, Cl, Br, I, S y Se el hidrógeno forma hidrácidos.');
  const cat = cation(s, eo ?? METALES[s].eo[0]), an = anionSimple('H');
  if (!cat.metal) throw new ErrorNomenclatura('hidruro', 'Con F, Cl, Br, I, S y Se el hidrógeno forma hidrácidos.');
  const { nC, nA, formula, iones } = combinar(cat, an);
  const atC = nC * cat.atomos;
  const sistematica = `${prefijar(nA, 'hidruro', { mono: nA === 1 && atC === 1 && cat.variable })} de ${prefijar(atC, cat.nombre)}`;
  return armar({ formula, iones, familia: 'hidruro metálico', eo: { [s]: cat.eo, H: -1 }, enlace: 'iónico',
    nombres: { tradicional: cat.variable ? `hidruro ${cat.adj}` : `hidruro de ${cat.nombre}`, stock: `hidruro de ${cat.nombre}${romano(cat.eo, cat.variable)}`, sistematica } });
}
export function hidracido(X, estado = 'g') {
  const d = NO_METALES[X];
  if (!d?.hidr) throw new ErrorNomenclatura('hidracido', `${X} no forma hidrácido.`);
  const cat = cation('H', 1), an = anionSimple(X);
  const { nC, formula, iones } = combinar(cat, an);
  const gas = { tradicional: `${d.uro} de hidrógeno`, stock: `${d.uro} de hidrógeno`, sistematica: `${d.uro} de ${prefijar(nC, 'hidrógeno')}` };
  const nombres = estado === 'ac' ? { tradicional: `ácido ${d.hidr}ídrico`, stock: null, sistematica: `${gas.sistematica} (ac)` } : gas;
  return armar({ formula, iones, estado, familia: estado === 'ac' ? 'hidrácido (disuelto en agua)' : 'haluro o calcogenuro de hidrógeno (gas puro)',
    eo: { H: 1, [X]: d.neg }, enlace: 'covalente polar', nombres, gas });
}
// sal binaria (metal + no metal) o binario covalente (no metal + no metal)
export function binaria(s, eo, X) {
  if (X === 'O') return oxido(s, eo);
  if (X === 'H') return hidruro(s, eo);
  const cat = cation(s, eo), an = anionSimple(X);
  if (!cat.metal && SECUENCIA.indexOf(s) > SECUENCIA.indexOf(X)) throw new ErrorNomenclatura('orden', `Con ${X}, el ${cat.nombre} es el más electronegativo: se escribe al final.`);
  const { nC, nA, formula, iones } = combinar(cat, an);
  const atC = nC * cat.atomos;
  const sistematica = `${prefijar(nA, an.palabra, { mono: nA === 1 && atC === 1 && cat.variable })} de ${prefijar(atC, cat.nombre)}`;
  const tradicional = cat.metal ? (cat.variable ? `${an.palabra} ${cat.adj}` : `${an.palabra} de ${cat.nombre}`) : null;
  return armar({ formula, iones, familia: cat.metal ? 'sal binaria (sal de hidrácido)' : 'compuesto binario covalente', eo: { [s]: cat.eo, [X]: an.eo }, enlace: enlace(cat, an),
    nombres: { tradicional, stock: `${an.palabra} de ${cat.nombre}${romano(cat.eo, cat.variable)}`, sistematica },
    tambien: { tradicional: cat.metal && !cat.variable && cat.adj ? [`${an.palabra} ${cat.adj}`] : [] } });
}
export function hidroxido(s, eo) {
  const cat = cation(s, eo ?? METALES[s]?.eo[0]);
  if (!cat.metal || cat.poli) throw new ErrorNomenclatura('hidroxido', 'Los hidróxidos se forman con metales.');
  const { nC, nA, formula, iones } = combinar(cat, HIDROXIDO);
  const sistematica = `${prefijar(nA, 'hidróxido', { mono: nA === 1 && cat.variable })} de ${prefijar(nC * cat.atomos, cat.nombre)}`;
  return armar({ formula, iones, familia: 'hidróxido (base)', eo: { [s]: cat.eo, O: -2, H: 1 }, enlace: enlace(cat, HIDROXIDO),
    nombres: { tradicional: cat.variable ? `hidróxido ${cat.adj}` : `hidróxido de ${cat.nombre}`, stock: `hidróxido de ${cat.nombre}${romano(cat.eo, cat.variable)}`, sistematica },
    tambien: { tradicional: !cat.variable && cat.adj ? [`hidróxido ${cat.adj}`] : [] } });
}
export function oxoacido(X, eo) {
  const a = composicionOxoacido(X, eo);
  const formula = `H${a.H > 1 ? a.H : ''}${X}O${a.O > 1 ? a.O : ''}`;
  const anion = `${prefijar(a.O, 'oxo')}${a.rn}ato${romano(eo, a.variable)}`;
  return armar({ formula, iones: [[1, a.H], [-a.H, 1]], familia: 'oxoácido', eo: { H: 1, [X]: eo, O: -2 }, enlace: 'covalente',
    nombres: {
      tradicional: `ácido ${adjetivo(a.ra, a.tipo)}`,
      stock: `ácido ${prefijar(a.O, 'oxo')}${acentuar(a.ra)}ico${romano(eo, a.variable)}`,
      sistematica: `${anion} de hidrógeno`,
      iupac2005: `${a.H > 1 ? PREF[a.H] : ''}hidrogeno(${prefijar(a.O, 'oxido')}${a.rn}ato)`,
    },
    tambien: { sistematica: a.O === 1 ? [`monoxo${a.rn}ato${romano(eo, a.variable)} de hidrógeno`] : [] } });
}
export function oxosal(s, eo, X, eoX) {
  const cat = cation(s, eo), an = oxoanion(X, eoX);
  // CuMnO₄ sería a la vez "permanganato cuproso" y "manganato cúprico": los aniones de Mn y Cr solo con cationes de un estado
  if (METALES[X] && (cat.variable || s === X)) throw new ErrorNomenclatura('ambiguo', 'Con ese catión la fórmula se confunde con otra sal.');
  const { nC, nA, formula, iones } = combinar(cat, an);
  const atC = nC * cat.atomos;
  const tradicional = cat.variable ? `${an.palabraTrad} ${cat.adj}` : `${an.palabraTrad} de ${cat.nombre}`;
  const metal = `${cat.nombre}${romano(cat.eo, cat.variable)}`;
  const estequiometrica = `${nA > 1 ? `${MULT[nA]}[${an.sistematico}]` : an.sistematico} de ${prefijar(atC, cat.nombre)}`;
  const mixto = s === X || (s === 'NH4' && X === 'N'); // NH₄NO₃: el N está con −3 y con +5
  return armar({ formula, iones, mixto, familia: 'oxosal (sal neutra)', eo: { [s === 'NH4' ? 'N' : s]: s === 'NH4' ? -3 : cat.eo, ...(s === 'NH4' ? { H: 1 } : {}), [X]: eoX, O: -2 },
    enlace: enlace(cat, an),
    nombres: { tradicional, stock: `${an.palabraTrad} de ${metal}`, sistematica: `${an.sistematico} de ${metal}` },
    tambien: { sistematica: conTambien(`${an.sistematico} de ${metal}`, [estequiometrica]), tradicional: !cat.variable && cat.adj ? [`${an.palabraTrad} ${cat.adj}`] : [] } });
}
// sal binaria con amonio (NH₄Cl): el amonio actúa como un metal de +1
export function salAmonio(X, eoX) {
  const cat = cation('NH4', 1);
  if (eoX == null) {
    const an = anionSimple(X), { formula, iones } = combinar(cat, an);
    return armar({ formula, iones, familia: 'sal de amonio', eo: { N: -3, H: 1, [X]: an.eo }, enlace: enlace(cat, an),
      nombres: { tradicional: `${an.palabra} de amonio`, stock: `${an.palabra} de amonio`, sistematica: `${an.palabra} de amonio` } });
  }
  return oxosal('NH4', 1, X, eoX);
}

/* ---------- estados de oxidación por neutralidad ---------- */
const FIJOS = [['F', -1], ['Li', 1], ['Na', 1], ['K', 1], ['Mg', 2], ['Ca', 2], ['Ba', 2], ['Al', 3], ['Zn', 2], ['Ag', 1], ['H', 1], ['O', -2], ['Cl', -1], ['Br', -1], ['I', -1]];
export function deducirEO(formula, carga = 0) {
  const c = leerFormula(formula), els = Object.keys(c);
  if (els.length === 1) return { eo: { [els[0]]: carga / c[els[0]] }, pasos: ['Elemento solo: su estado es la carga repartida.'] };
  const eo = {}, pasos = [];
  const faltan = () => els.filter((s) => !(s in eo));
  const resolverUno = () => {
    const [s] = faltan();
    const suma = els.filter((x) => x in eo).reduce((t, x) => t + eo[x] * c[x], 0);
    eo[s] = (carga - suma) / c[s];
    pasos.push(`${s}: lo que falta para llegar a ${carga}`);
  };
  for (const [s, v] of FIJOS) {
    if (faltan().length <= 1) break;
    if (!(s in c) || s in eo) continue;
    // un halógeno solo es −1 si es el último (más electronegativo) del compuesto y no hay oxígeno
    if (s === 'H' && !('O' in c) && els.every((x) => x === 'H' || METALES[x] || x === 'B' || x === 'Si')) continue;
    if (['Cl', 'Br', 'I'].includes(s) && ('O' in c || els.some((x) => SECUENCIA.indexOf(x) > SECUENCIA.indexOf(s)))) continue;
    eo[s] = v; pasos.push(`${s}: ${v > 0 ? '+' : ''}${v} (regla)`);
  }
  if (faltan().length > 1) {
    // ¿hay un oxoanión conocido? (Fe₂(SO₄)₃: S y Fe desconocidos)
    // el primer elemento escrito es el catión: el átomo central del anión es otro. Se prueban primero los no metales
    // y se acepta el primer anión que deja al catión con un estado de su tabla (Fe(MnO₄)₂: permanganato y Fe²⁺).
    const primero = els[0];
    const centrales = faltan().filter((x) => x !== primero).sort((a, b) => (METALES[a] ? 1 : 0) - (METALES[b] ? 1 : 0));
    const sumaCon = (X, e) => els.filter((x) => x in eo).reduce((t, x) => t + eo[x] * c[x], 0) + e * c[X];
    busca: for (const X of faltan().length === 2 ? centrales : []) {
      const d = NO_METALES[X] || METALES[X];
      for (const e of d?.acido || []) {
        let a; try { a = composicionOxoacido(X, e); } catch { continue; }
        if (!c.O || c.O !== a.O * c[X]) continue;
        const resto = faltan().find((x) => x !== X), v = (carga - sumaCon(X, e)) / c[resto];
        if (METALES[resto] && !METALES[resto].eo.includes(v)) continue;
        if (!Number.isInteger(v)) continue;
        eo[X] = e; pasos.push(`${X}O${a.O}: ion de carga −${a.H}`); break busca;
      }
    }
  }
  if (faltan().length > 1) {
    // no metal que va al final: su estado negativo (CS₂ → S −2)
    const ult = faltan().sort((a, b) => SECUENCIA.indexOf(b) - SECUENCIA.indexOf(a))[0];
    if (NO_METALES[ult]?.neg != null) { eo[ult] = NO_METALES[ult].neg; pasos.push(`${ult}: ${NO_METALES[ult].neg} (va al final)`); }
  }
  if (faltan().length === 1) resolverUno();
  if (faltan().length) throw new ErrorNomenclatura('indeterminado', 'Faltan datos para deducir los estados.');
  const entero = Object.values(eo).every((v) => Number.isInteger(v));
  return { eo, pasos, entero, suma: els.map((s) => [eo[s], c[s]]) };
}

/* ---------- catálogo completo, búsqueda por nombre y revisión de respuestas ---------- */
export function todos() {
  const l = [];
  const intentar = (fn) => { try { l.push(fn()); } catch (e) { if (!(e instanceof ErrorNomenclatura)) throw e; } };
  const metales = Object.entries(METALES);
  for (const [s, m] of metales) for (const e of m.eo) {
    intentar(() => oxido(s, e)); intentar(() => hidroxido(s, e));
    if (['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al'].includes(s)) intentar(() => hidruro(s, e));
    for (const X of ['F', 'Cl', 'Br', 'I', 'S', 'N']) intentar(() => binaria(s, e, X));
    for (const [X, d] of [...Object.entries(NO_METALES), ['Mn', METALES.Mn], ['Cr', METALES.Cr]]) for (const eX of d.acido || []) intentar(() => oxosal(s, e, X, eX));
  }
  for (const [X, d] of Object.entries(NO_METALES)) {
    for (const e of X === 'O' || X === 'H' ? [] : d.ox || []) intentar(() => oxido(X, e));
    for (const e of d.acido || []) intentar(() => oxoacido(X, e));
    if (d.hidr) { intentar(() => hidracido(X, 'g')); intentar(() => hidracido(X, 'ac')); intentar(() => salAmonio(X)); }
    intentar(() => hidruro(X));
  }
  for (const X of ['Mn', 'Cr']) for (const e of METALES[X].acido) intentar(() => oxoacido(X, e));
  for (const [X, d] of Object.entries(NO_METALES)) for (const e of d.acido || []) intentar(() => salAmonio(X, e));
  intentar(() => oxido('F')); intentar(() => oxido('H'));
  for (const s of ['H', 'Na', 'K', 'Ba', 'Ca']) intentar(() => peroxido(s));
  for (const [s, e, X] of [['P', 3, 'Cl'], ['P', 5, 'Cl'], ['C', 4, 'Cl'], ['C', 4, 'S'], ['S', 6, 'F'], ['N', 3, 'Cl'], ['Si', 4, 'Cl']]) intentar(() => binaria(s, e, X));
  return l;
}
export const normalizar = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\[/g, '(').replace(/\]/g, ')').replace(/\s+/g, ' ').replace(/\s*\(\s*/g, '(').replace(/\s*\)/g, ')')
  .replace(/\bfierro\b/g, 'hierro').replace(/\bcinc\b/g, 'zinc').trim();
const SISTEMAS = ['tradicional', 'stock', 'sistematica', 'iupac', 'iupac2005'];
export function nombresDe(c) {
  const l = [];
  for (const k of SISTEMAS) if (c.nombres[k]) l.push([k, c.nombres[k]]);
  for (const [k, v] of Object.entries(c.tambien)) for (const t of v) l.push([k, t]);
  if (c.comun) l.push(['comun', c.comun]);
  return l;
}
let indice = null;
function crearIndice() {
  indice = new Map();
  for (const c of todos()) for (const [sis, t] of nombresDe(c)) {
    const k = normalizar(t);
    if (!indice.has(k)) indice.set(k, []);
    const l = indice.get(k);
    if (!l.some((x) => x.c.formula === c.formula && x.c.estado === c.estado)) l.push({ c, sis });
  }
  return indice;
}
export const buscarPorNombre = (t) => (indice || crearIndice()).get(normalizar(t)) || [];
// diagnóstico de un nombre escrito para un compuesto y un sistema
export function revisarNombre(dado, c, sistema) {
  const d = normalizar(dado);
  const ok = [c.nombres[sistema], ...(c.tambien[sistema] || [])].filter(Boolean).map(normalizar);
  if (ok.includes(d)) return 'bien';
  if (nombresDe(c).some(([, t]) => normalizar(t) === d)) return 'otroSistema';
  const sinNumero = (t) => t.replace(/\([ivx]+\)/g, '');
  if (ok.some((t) => sinNumero(t) === sinNumero(d))) return /\([ivx]+\)/.test(d) ? (/\([ivx]+\)/.test(ok[0]) ? 'numeroMal' : 'numeroSobra') : 'faltaNumero';
  const otro = buscarPorNombre(dado).find((x) => x.c.formula !== c.formula);
  if (otro) return 'otroCompuesto';
  const sinPref = (t) => t.replace(/\b(mono|di|tri|tetra|penta|hexa|hepta)(?=[a-z])/g, '');
  if (ok.some((t) => sinPref(t) === sinPref(d))) return 'prefijoMal';
  return 'lejos';
}

/* ---------- Laboratorio libre: ¿lo que se armó es un compuesto de los que la app sabe nombrar? ----------
   Se compara la composición (no el texto: el laboratorio escribe en orden de Hill, H₂SO₄ sería H₂O₄S) y además
   cómo están unidos los átomos, para no ponerle nombre a un isómero. */
let porComposicion = null;
const claveComposicion = (c) => Object.keys(c).sort().map((s) => `${s}${c[s]}`).join('.');
function indiceComposicion() {
  porComposicion = new Map();
  for (const c of todos()) {
    if (c.estado === 'ac') continue; // el nombre de la sustancia pura, no el de su disolución
    const k = claveComposicion(leerFormula(c.formula));
    if (!porComposicion.has(k)) porComposicion.set(k, []);
    porComposicion.get(k).push(c);
  }
  return porComposicion;
}
// ¿los enlaces armados calzan con la familia del compuesto?
function calzaEstructura(c, simbolos, enlaces) {
  const es = (i, j, a, b) => (simbolos[i] === a && simbolos[j] === b) || (simbolos[i] === b && simbolos[j] === a);
  const hay = (a, b) => enlaces.some(([i, j]) => es(i, j, a, b));
  const peroxido_ = c.familia.startsWith('peróxido');
  if (peroxido_ !== hay('O', 'O')) return false; // O–O solo (y siempre) en los peróxidos
  if (hay('H', 'H')) return false;
  const els = Object.keys(leerFormula(c.formula));
  const conHidroxilo = peroxido_ ? els.includes('H') : els.includes('H') && els.includes('O') && !els.includes('N') ? true : c.familia === 'oxoácido' || c.familia.startsWith('hidróxido');
  if (conHidroxilo && !simbolos.every((s, i) => s !== 'H' || enlaces.some(([a, b]) => (a === i && simbolos[b] === 'O') || (b === i && simbolos[a] === 'O')))) return false;
  // en un óxido u otro binario los átomos del mismo elemento no van unidos entre sí (salvo N₂O, N₂O₃… y Hg₂²⁺)
  if (els.length === 2 && enlaces.some(([i, j]) => simbolos[i] === simbolos[j] && !['N', 'Hg', 'O'].includes(simbolos[i]))) return false;
  return true;
}
export function compuestoArmado({ simbolos, enlaces, ionica = false, carga = 0 }) {
  if (carga !== 0 || simbolos.length < 2 || new Set(simbolos).size < 2) return null;
  const ind = porComposicion || indiceComposicion();
  const cuenta = {};
  for (const s of simbolos) cuenta[s] = (cuenta[s] || 0) + 1;
  let candidatos = ind.get(claveComposicion(cuenta)) || [];
  // un trozo de red iónica (Na₄Cl₄) es la misma sal
  if (!candidatos.length && ionica) {
    const d = Object.values(cuenta).reduce(mcd);
    if (d > 1) candidatos = ind.get(claveComposicion(Object.fromEntries(Object.entries(cuenta).map(([s, n]) => [s, n / d])))) || [];
  }
  return candidatos.find((c) => calzaEstructura(c, simbolos, enlaces)) || null;
}

/* ---------- balancear una ecuación: los coeficientes enteros más chicos, de 1 a 12 ---------- */
// reactantes y productos: listas de fórmulas. Devuelve { r: [[fórmula, coef]], p: [[fórmula, coef]] }
export function balancear(reactantes, productos, max = 12) {
  const todos = [...reactantes, ...productos], n = todos.length;
  const coef = Array(n).fill(1);
  const armarEc = () => ({ r: reactantes.map((f, i) => [f, coef[i]]), p: productos.map((f, i) => [f, coef[reactantes.length + i]]) });
  // reparte la suma s entre las especies que faltan; la primera solución encontrada tiene la suma más chica
  const repartir = (i, resto) => {
    if (i === n - 1) {
      if (resto < 1 || resto > max) return null;
      coef[i] = resto;
      const ec = armarEc();
      return balance(ec).ok ? ec : null;
    }
    const faltan = n - 1 - i;
    for (let k = Math.max(1, resto - faltan * max); k <= Math.min(max, resto - faltan); k++) {
      coef[i] = k;
      const ec = repartir(i + 1, resto - k);
      if (ec) return ec;
    }
    return null;
  };
  for (let s = n; s <= n * max; s++) { const ec = repartir(0, s); if (ec) return ec; }
  throw new ErrorNomenclatura('balance', 'No hay coeficientes de 1 a 12 que igualen los átomos.');
}

/* ---------- anatomía del nombre: prefijo, raíz, sufijo y número romano, para colorearlos ---------- */
const NOMBRES_DE_ELEMENTOS = new Set([...ELEMENTOS.map((e) => e.n.toLowerCase()), 'zinc', 'níquel']);
const PALABRAS_SUELTAS = new Set(['de', 'del', 'ácido', 'anhídrido', 'agua', 'amonio', 'amoníaco', 'azano', 'fosfano', 'fosfina', 'metano', 'silano', 'borano', 'oxidano', 'dihidratado', 'ac']);
const MULTIPLICADORES = /^(tetrakis|pentakis|hexakis|tris|bis|mono|mon(?=ó)|hipo|per|penta|pent(?=[óo])|hepta|hept(?=[óo])|tetra|tetr(?=[óo])|hexa|hex(?=[óo])|octa|oct(?=[óo])|nona|deca|tri|di)/i;
const SUFIJOS = /(ídrico|ico|oso|ato|ito|uro|ido)$/i;
function partirPalabra(w, salida) {
  let resto = w;
  if (/^(bis|tris|tetrakis|pentakis|hexakis)$/i.test(w)) { salida.push({ t: w, tipo: 'prefijo' }); return; }
  const suelta = (t) => NOMBRES_DE_ELEMENTOS.has(t.toLowerCase()) || PALABRAS_SUELTAS.has(t.toLowerCase());
  for (;;) {
    if (suelta(resto)) { salida.push({ t: resto, tipo: PALABRAS_SUELTAS.has(resto.toLowerCase()) ? 'texto' : 'raiz' }); return; }
    const m = resto.match(MULTIPLICADORES);
    if (!m || resto.length - m[0].length < 3) break;
    salida.push({ t: m[0], tipo: 'prefijo' });
    resto = resto.slice(m[0].length);
  }
  // los ligandos “oxo” y “oxido” van aparte de la raíz del átomo central (tetraoxosulfato)
  const lig = resto.match(/^(oxido|oxo)(?=[a-záéíóú]{3})/i);
  if (lig) { salida.push({ t: lig[0], tipo: 'raiz' }); partirPalabra(resto.slice(lig[0].length), salida); return; }
  const s = resto.match(SUFIJOS);
  if (s && resto.length > s[0].length) {
    salida.push({ t: resto.slice(0, -s[0].length), tipo: 'raiz' }, { t: s[0], tipo: 'sufijo' });
  } else salida.push({ t: resto, tipo: 'raiz' });
}
// devuelve [{ t, tipo }]; juntando los t se obtiene el nombre tal cual
export function anatomia(nombre) {
  const salida = [];
  for (const trozo of String(nombre ?? '').split(/(\([IVX]+\)|[A-Za-zÁÉÍÓÚÑÜáéíóúñü]+)/)) {
    if (!trozo) continue;
    if (/^\([IVX]+\)$/.test(trozo)) salida.push({ t: trozo, tipo: 'romano' });
    else if (/^[A-Za-zÁÉÍÓÚÑÜáéíóúñü]+$/.test(trozo)) partirPalabra(trozo, salida);
    else salida.push({ t: trozo, tipo: 'texto' });
  }
  return salida;
}

/* ---------- iones de la Fábrica: con qué se arma cada compuesto ---------- */
// cationes: 'Na1', 'Fe3', 'Hg1' (Hg₂²⁺), 'H1', 'NH4' y no metales con estado positivo ('C4', 'Cl7')
export const CATIONES_FIJOS = ['Li1', 'Na1', 'K1', 'Ag1', 'Mg2', 'Ca2', 'Ba2', 'Zn2', 'Al3'];
export const CATIONES_VARIABLES = { Fe: [2, 3], Cu: [1, 2], Pb: [2, 4], Sn: [2, 4], Au: [1, 3], Ni: [2, 3], Co: [2, 3], Hg: [1, 2] };
export const CATIONES_AVANZADOS = { Mn: [2, 3], Cr: [2, 3] };
export const NO_METALES_POSITIVOS = { C: [2, 4], N: [1, 2, 3, 4, 5], S: [4, 6], P: [3, 5], Cl: [1, 3, 5, 7], Br: [1, 3, 5, 7], I: [1, 3, 5, 7], Si: [4], B: [3] };
// binarios covalentes sin oxígeno que existen; los demás no se ofrecen
export const COVALENTES = new Set(['B3-F', 'B3-Cl', 'B3-Br', 'B3-I', 'B3-S', 'B3-N', 'C4-F', 'C4-Cl', 'C4-Br', 'C4-I', 'C4-S', 'Si4-F', 'Si4-Cl', 'Si4-Br', 'Si4-I', 'Si4-S', 'Si4-N',
  'N3-F', 'N3-Cl', 'N3-Br', 'N3-I', 'P3-F', 'P3-Cl', 'P3-Br', 'P3-I', 'P3-S', 'P5-F', 'P5-Cl', 'P5-Br', 'P5-S', 'P5-N', 'S4-F', 'S4-Cl', 'S6-F',
  'Cl1-F', 'Cl3-F', 'Cl5-F', 'Br1-F', 'Br1-Cl', 'Br3-F', 'Br5-F', 'I1-Cl', 'I1-Br', 'I3-F', 'I3-Cl', 'I5-F', 'I7-F']);
const OXO = [['Cl', 1], ['Cl', 3], ['Cl', 5], ['Cl', 7], ['Br', 1], ['Br', 3], ['Br', 5], ['Br', 7], ['I', 1], ['I', 3], ['I', 5], ['I', 7],
  ['S', 4], ['S', 6], ['N', 3], ['N', 5], ['C', 4], ['P', 5], ['Mn', 7], ['Cr', 6]];
const SUPER = { 1: '⁺', 2: '²⁺', 3: '³⁺', 4: '⁴⁺', 5: '⁵⁺', 6: '⁶⁺', 7: '⁷⁺' };
const SUPER_NEG = { 1: '⁻', 2: '²⁻', 3: '³⁻', 4: '⁴⁻' };
const sub = (t) => t.replace(/\d+/g, (d) => [...d].map((x) => '₀₁₂₃₄₅₆₇₈₉'[+x]).join(''));

export function ionCation(id) {
  if (id === 'NH4') return { id, s: 'NH4', eo: 1, carga: 1, atomos: 1, poli: true, metal: false, clase: 'ion', conteo: { N: 1, H: 4 }, tx: 'NH₄⁺', nombre: 'amonio' };
  const m = /^([A-Z][a-z]?)(\d)$/.exec(id || '');
  if (!m) throw new ErrorNomenclatura('elemento', `Catión desconocido: ${id}`);
  const s = m[1], eo = +m[2];
  if (s === 'H') return { id, s, eo: 1, carga: 1, atomos: 1, metal: false, clase: 'ion', conteo: { H: 1 }, tx: 'H⁺', nombre: 'hidrógeno' };
  if (METALES[s]) {
    const c = cation(s, eo);
    return { id, s, eo, carga: c.carga, atomos: c.atomos, metal: true, clase: 'ion', variable: c.variable, conteo: { [s]: c.atomos },
      tx: `${s}${c.atomos > 1 ? '₂' : ''}${SUPER[c.carga]}`, nombre: c.nombre };
  }
  if (!NO_METALES_POSITIVOS[s]?.includes(eo)) throw new ErrorNomenclatura('estado', `El ${NO_METALES[s]?.n || s} no tiene estado +${eo} en la tabla.`);
  return { id, s, eo, carga: eo, atomos: 1, metal: false, clase: 'estado', conteo: { [s]: 1 }, tx: `${s} (+${eo})`, nombre: NO_METALES[s].n };
}
export function ionAnion(id) {
  if (id === 'O') return { id, tipo: 'oxido', s: 'O', carga: -2, conteo: { O: 1 }, tx: 'O²⁻', nombre: 'óxido' };
  if (id === 'O2') return { id, tipo: 'peroxido', s: 'O', carga: -2, conteo: { O: 2 }, tx: 'O₂²⁻', nombre: 'peróxido' };
  if (id === 'H') return { id, tipo: 'hidruro', s: 'H', carga: -1, conteo: { H: 1 }, tx: 'H⁻', nombre: 'hidruro' };
  if (id === 'OH') return { id, tipo: 'hidroxido', s: 'OH', carga: -1, poli: true, conteo: { O: 1, H: 1 }, tx: 'OH⁻', nombre: 'hidróxido' };
  const d = NO_METALES[id];
  if (d && ['F', 'Cl', 'Br', 'I', 'S', 'N'].includes(id)) return { id, tipo: 'simple', s: id, carga: d.neg, conteo: { [id]: 1 }, tx: `${id}${SUPER_NEG[-d.neg]}`, nombre: d.uro };
  for (const [X, eoX] of OXO) {
    const a = composicionOxoacido(X, eoX);
    const f = `${X}O${a.O > 1 ? a.O : ''}`;
    if (f === id) return { id, tipo: 'oxo', s: id, X, eoX, nO: a.O, carga: -a.H, poli: true, conteo: { [X]: 1, O: a.O }, tx: `${sub(f)}${SUPER_NEG[a.H]}`, nombre: anionTradicional(a.rn, a.tipo) };
  }
  throw new ErrorNomenclatura('elemento', `Anión desconocido: ${id}`);
}
export const ANIONES_SIMPLES = ['O', 'O2', 'H', 'F', 'Cl', 'Br', 'I', 'S', 'N', 'OH'];
export const ANIONES_OXO = OXO.map(([X, eo]) => { const a = composicionOxoacido(X, eo); return `${X}O${a.O > 1 ? a.O : ''}`; });
const PEROXIDOS = ['H', 'Na', 'K', 'Ba'];
const CON_HIDRURO = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al'];

// junta un catión con un anión: { c (compuesto del motor), nC, nA, cat, an }. Si no existe, ErrorNomenclatura con el porqué
export function combinarIones(idCat, idAn, estado = 'g') {
  const cat = ionCation(idCat), an = ionAnion(idAn);
  const no = (porque, codigo = 'noExiste') => { throw new ErrorNomenclatura(codigo, porque); };
  let c;
  if (cat.s === 'H') {
    if (an.tipo === 'oxido' || an.tipo === 'hidroxido') c = oxido('H');
    else if (an.tipo === 'peroxido') c = peroxido('H');
    else if (an.tipo === 'hidruro') no('Dos hidrógenos forman H₂: es un elemento, no un compuesto.');
    else if (an.tipo === 'oxo') c = oxoacido(an.X, an.eoX);
    else if (an.s === 'N') c = hidruro('N');
    else c = hidracido(an.s, estado);
  } else if (cat.s === 'NH4') {
    if (an.tipo === 'oxo') c = salAmonio(an.X, an.eoX);
    else if (an.tipo === 'simple' && an.s !== 'N') c = salAmonio(an.s);
    else if (an.tipo === 'hidroxido') no('No existe un “hidróxido de amonio” aislado: es amoníaco (NH₃) disuelto en agua.');
    else no('El amonio no forma ese compuesto.');
  } else if (cat.metal) {
    if (an.tipo === 'oxido') c = oxido(cat.s, cat.eo);
    else if (an.tipo === 'peroxido') {
      if (!PEROXIDOS.includes(cat.s)) no('En esta tabla solo forman peróxido el H, Na, K y Ba.');
      c = peroxido(cat.s);
    } else if (an.tipo === 'hidruro') {
      if (!CON_HIDRURO.includes(cat.s)) no('Aquí solo se arman hidruros con los metales de los grupos 1 y 2 y con el aluminio.');
      c = hidruro(cat.s, cat.eo);
    } else if (an.tipo === 'hidroxido') c = hidroxido(cat.s, cat.eo);
    else if (an.tipo === 'oxo') c = oxosal(cat.s, cat.eo, an.X, an.eoX);
    else c = binaria(cat.s, cat.eo, an.s);
  } else {
    if (an.tipo === 'oxido') c = oxido(cat.s, cat.eo);
    else if (an.tipo === 'simple') {
      if (!COVALENTES.has(`${idCat}-${an.s}`)) no(`No hay un compuesto estable de ${cat.nombre} (+${cat.eo}) con ${NO_METALES[an.s].n}.`);
      c = binaria(cat.s, cat.eo, an.s);
    } else if (an.tipo === 'hidruro') no(`Con los no metales el hidrógeno forma compuestos con nombre propio: elija H⁺ y el anión de ${NO_METALES[cat.s].n}.`);
    else no('Un no metal no forma hidróxidos, peróxidos ni sales: con el oxígeno da un óxido y con agua, un ácido.');
  }
  const m = mcm(cat.carga, -an.carga);
  return { c, nC: m / cat.carga, nA: m / -an.carga, cat, an };
}

/* ---------- de una fórmula a la pareja «catión anión» de Practicar nombres (presets de clase, Fase 9C) ---------- */
let indicePares = null;
function crearIndicePares() {
  const cats = [...CATIONES_FIJOS,
    ...[CATIONES_VARIABLES, CATIONES_AVANZADOS, NO_METALES_POSITIVOS].flatMap((t) => Object.entries(t).flatMap(([s, l]) => l.map((e) => `${s}${e}`))),
    'H1', 'NH4'];
  indicePares = new Map();
  for (const c of cats) for (const a of [...ANIONES_SIMPLES, ...ANIONES_OXO]) {
    try { const f = combinarIones(c, a).c.formula; if (!indicePares.has(f)) indicePares.set(f, `${c} ${a}`); } catch (e) { if (!(e instanceof ErrorNomenclatura)) throw e; }
  }
  return indicePares;
}
// Las fórmulas que se pueden armar con los iones de la Fábrica, como las parejas «Na1 Cl» de Practicar nombres.
// Una fórmula con iones fuera de esas listas (por ejemplo, selenatos) no tiene pareja y se omite.
export const paresDe = (formulas) => [...new Set(formulas)].map((f) => (indicePares || crearIndicePares()).get(f)).filter(Boolean);
