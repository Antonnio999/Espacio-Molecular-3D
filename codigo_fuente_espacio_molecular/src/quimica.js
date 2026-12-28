// Datos y reglas químicas compartidas
import { ELEMENTOS } from './data/elementos.js';
import { MOLECULAS, CATEGORIAS_MOL } from './data/moleculas.js';
import { sup } from './ui.js';
import { DISTINGUIBLES } from './paleta_atomos.js';

export { ELEMENTOS, MOLECULAS, CATEGORIAS_MOL };
export const EL = {};
ELEMENTOS.forEach(e => { EL[e.s] = e; });
export const MOL = {};
MOLECULAS.forEach(m => { MOL[m.k] = m; });
export const porZ = (z) => ELEMENTOS[z - 1];

export const esMetal = (s) => EL[s]?.clase === 'metal';
export const esNoble = (s) => EL[s]?.clase === 'noble';
export const esMetaloide = (s) => EL[s]?.clase === 'metaloide';

export function electronesValencia(s) {
  if (s === 'H') return 1;
  if (s === 'He') return 2;
  const e = EL[s];
  if (e.ve !== null && e.ve !== undefined) return e.ve;
  return null;
}
export const valencia = (s) => EL[s]?.val ?? null;
export const radioCov = (s) => (EL[s]?.rc || 150) / 100;
export const radioVdw = (s) => (EL[s]?.rv || (EL[s]?.rc || 150) * 1.55) / 100;
export const radioIon = (s) => (EL[s]?.ion ? EL[s].ion[1] / 100 : radioCov(s));
export const masa = (s) => EL[s]?.m || 0;

// la paleta activa: la de siempre o la distinguible (paleta_atomos.js). La cambia solo cambiarPaleta(), de graficos.js
let distinguible = false;
export function usarPaleta(distinguir) { distinguible = !!distinguir; }
export const paletaDistinguible = () => distinguible;
export function colorDe(s) { return (distinguible && DISTINGUIBLES[s]) || EL[s]?.col || '#9AA3B2'; }

// Color del texto de la etiqueta según el color de la esfera
export function tintaSobre(hex) {
  const c = parseInt(hex.slice(1), 16);
  const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return l > 0.62 ? '#17202E' : '#FFFFFF';
}

/* ---------- configuración electrónica ---------- */
export const ORDEN = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
export const CAP = { s: 2, p: 6, d: 10, f: 14 };
const EXC = {
  24: { '4s': 1, '3d': 5 }, 29: { '4s': 1, '3d': 10 }, 41: { '5s': 1, '4d': 4 }, 42: { '5s': 1, '4d': 5 },
  44: { '5s': 1, '4d': 7 }, 45: { '5s': 1, '4d': 8 }, 46: { '5s': 0, '4d': 10 }, 47: { '5s': 1, '4d': 10 },
  57: { '4f': 0, '5d': 1 }, 58: { '4f': 1, '5d': 1 }, 64: { '4f': 7, '5d': 1 }, 78: { '6s': 1, '5d': 9 },
  79: { '6s': 1, '5d': 10 }, 89: { '5f': 0, '6d': 1 }, 90: { '5f': 0, '6d': 2 }, 91: { '5f': 2, '6d': 1 },
  92: { '5f': 3, '6d': 1 }, 93: { '5f': 4, '6d': 1 }, 96: { '5f': 7, '6d': 1 },
};
// Devuelve [[subnivel, electrones], ...] en orden de llenado (diagrama de Möller)
export function configuracion(ne, z = ne) {
  const res = [];
  let resto = ne;
  for (const o of ORDEN) {
    if (resto <= 0) break;
    const n = Math.min(CAP[o[1]], resto);
    res.push([o, n]); resto -= n;
  }
  if (ne === z && EXC[z]) {
    const m = new Map(res);
    for (const [o, n] of Object.entries(EXC[z])) m.set(o, n);
    return ORDEN.filter(o => m.has(o) && m.get(o) > 0).map(o => [o, m.get(o)]);
  }
  return res;
}
export function configTexto(conf) {
  return conf.map(([o, n]) => `${o}<sup>${n}</sup>`).join(' ');
}
export function configAbreviada(conf) {
  const nobles = [[2, 'He'], [10, 'Ne'], [18, 'Ar'], [36, 'Kr'], [54, 'Xe'], [86, 'Rn']];
  let total = conf.reduce((a, [, n]) => a + n, 0);
  let base = null;
  for (const [ne, s] of nobles) if (ne < total) base = [ne, s];
  if (!base) return configTexto(conf);
  const ref = new Map(configuracion(base[0]));
  const rest = conf.filter(([o, n]) => !(ref.get(o) === n));
  return `[${base[1]}] ` + configTexto(rest);
}
// electrones por nivel (modelo de Bohr)
export function porNivel(conf) {
  const niv = [];
  conf.forEach(([o, n]) => { const k = +o[0] - 1; niv[k] = (niv[k] || 0) + n; });
  for (let i = 0; i < niv.length; i++) niv[i] = niv[i] || 0;
  return niv;
}
// números cuánticos del último electrón (regla de Hund, llenando m de -l a +l)
export function ultimoElectron(conf) {
  if (!conf.length) return null;
  const [o, k] = conf[conf.length - 1];
  const n = +o[0], l = 'spdf'.indexOf(o[1]), orb = 2 * l + 1;
  let m, s;
  if (k <= orb) { m = -l + (k - 1); s = '+½'; } else { m = -l + (k - orb - 1); s = '−½'; }
  return { n, l, m, s, sub: o };
}

/* ---------- fórmulas y nombres ---------- */
export function contar(simbolos) {
  const c = {};
  simbolos.forEach(s => { c[s] = (c[s] || 0) + 1; });
  return c;
}
export function ordenFormula(c) {
  const els = Object.keys(c);
  if (els.includes('C')) return ['C', ...(els.includes('H') ? ['H'] : []), ...els.filter(e => e !== 'C' && e !== 'H').sort()];
  if (els.length === 2 && els.includes('H') && (els.includes('N') || els.includes('P'))) return els.sort((a, b) => (a === 'H') - (b === 'H'));
  return els.sort((a, b) => (EL[a].en ?? 0) - (EL[b].en ?? 0) || a.localeCompare(b));
}
export function formulaTexto(c) {
  return ordenFormula(c).map(e => e + (c[e] > 1 ? c[e] : '')).join('');
}
export function masaMolar(c) {
  return Object.entries(c).reduce((a, [s, n]) => a + masa(s) * n, 0);
}

export const NOMBRES = {
  H2O: 'Agua', NaCl: 'Cloruro de sodio', KCl: 'Cloruro de potasio', LiF: 'Fluoruro de litio', NaF: 'Fluoruro de sodio',
  MgCl2: 'Cloruro de magnesio', CaCl2: 'Cloruro de calcio', MgO: 'Óxido de magnesio', CaO: 'Óxido de calcio',
  Na2O: 'Óxido de sodio', K2O: 'Óxido de potasio', Li2O: 'Óxido de litio', Al2O3: 'Óxido de aluminio', AlCl3: 'Cloruro de aluminio',
  NaBr: 'Bromuro de sodio', KBr: 'Bromuro de potasio', NaI: 'Yoduro de sodio', KI: 'Yoduro de potasio', Na2S: 'Sulfuro de sodio',
  HBr: 'Bromuro de hidrógeno', HI: 'Yoduro de hidrógeno', CH3Cl: 'Clorometano', CH2Cl2: 'Diclorometano', CHCl3: 'Cloroformo',
  CO: 'Monóxido de carbono', SO2: 'Dióxido de azufre', NO2: 'Dióxido de nitrógeno', PH3: 'Fosfina', SiH4: 'Silano',
  OF2: 'Difluoruro de oxígeno', NCl3: 'Tricloruro de nitrógeno', PCl3: 'Tricloruro de fósforo', CS2: 'Disulfuro de carbono',
  Br2: 'Bromo', I2: 'Yodo', BH3: 'Borano', BeH2: 'Hidruro de berilio', NaH: 'Hidruro de sodio', LiH: 'Hidruro de litio',
  CaF2: 'Fluoruro de calcio', MgF2: 'Fluoruro de magnesio', N2H4: 'Hidracina', C2H6O: 'Etanol', CH4O: 'Metanol',
  C2H4O2: 'Ácido acético', C6H12O6: 'Glucosa', C2H5NO2: 'Glicina', C3H7NO2: 'Alanina', C3H8O3: 'Glicerol',
  C4H8O2: 'Ácido butanoico', C5H5N5: 'Adenina', CH4N2O: 'Urea', HO: 'Radical hidroxilo', CH3: 'Radical metilo',
};
// Lo que se sabe de cada sustancia de la biblioteca, por fórmula (y carga, para distinguir iones)
const claveF = (f, q = 0) => (q ? `${f}|${q}` : f);
const INFO_MOL = {};
MOLECULAS.forEach(m => {
  const q = m.at.reduce((s, a) => s + (a[4] || 0), 0);
  const k = claveF(formulaTexto(contar(m.at.map(a => a[0]))), q);
  if (!INFO_MOL[k]) INFO_MOL[k] = m;
  if (!NOMBRES[k]) NOMBRES[k] = m.n;
});
NOMBRES.H2 = 'Hidrógeno'; NOMBRES.O2 = 'Oxígeno'; NOMBRES.N2 = 'Nitrógeno'; NOMBRES.Cl2 = 'Cloro'; NOMBRES.F2 = 'Flúor';

export function nombreDe(formula, n, carga = 0) {
  if (n === 1) return EL[formula] ? EL[formula].n : null;
  return NOMBRES[claveF(formula, carga)] || null;
}
export function infoMol(formula, carga = 0) { return INFO_MOL[claveF(formula, carga)] || null; }
// Fórmula como se escribe en el cuaderno (NaOH y no NaHO); los iones llevan su carga
export function formulaVis(formula, carga = 0) {
  const m = infoMol(formula, carga);
  if (m) return m.f;
  return formula + (carga ? sup((Math.abs(carga) > 1 ? Math.abs(carga) : '') + (carga > 0 ? '+' : '-')) : '');
}
// Átomos del período 3 en adelante que pueden rodearse de más de 8 electrones (octeto expandido)
export const EXPANDE = new Set(['P', 'S', 'Cl', 'As', 'Se', 'Br', 'Sb', 'Te', 'I', 'Xe', 'Kr']);

// Tipo de enlace entre dos elementos según metal/no metal y diferencia de electronegatividad
export function tipoEnlace(a, b) {
  const ma = esMetal(a), mb = esMetal(b);
  const ea = EL[a].en, eb = EL[b].en;
  const d = (ea != null && eb != null) ? Math.abs(ea - eb) : null;
  if (esNoble(a) || esNoble(b)) return { tipo: 'ninguno', d, texto: 'Sin enlace', detalle: 'Los gases nobles ya tienen su capa de valencia completa y casi no forman enlaces.' };
  if (ma && mb) return { tipo: 'metalico', d, texto: 'Enlace metálico', detalle: 'Entre metales: los átomos ceden sus electrones de valencia a un “mar” de electrones compartido por todos.' };
  if (ma !== mb) return { tipo: 'ionico', d, texto: 'Enlace iónico', detalle: 'Un metal cede electrones a un no metal. Se forman iones de carga opuesta que se atraen.' };
  // se compara con la diferencia como se muestra (2 decimales): O–N vale 0,40 y no puede salir «apolar» con la regla «menor que 0,4»
  if (d !== null && Math.round(d * 100) / 100 < 0.4) return { tipo: 'apolar', d, texto: 'Covalente apolar', detalle: 'Dos no metales comparten electrones de forma pareja: la diferencia de electronegatividad es menor que 0,4.' };
  return { tipo: 'polar', d, texto: 'Covalente polar', detalle: 'Dos no metales comparten electrones, pero el más electronegativo los atrae más y queda con carga parcial negativa (δ−).' };
}

export function regla(s) {
  const ve = electronesValencia(s);
  const e = EL[s];
  if (esNoble(s)) return `${e.n} ya tiene ${s === 'He' ? '2 electrones (dueto)' : '8 electrones de valencia (octeto)'}: es estable y casi no reacciona.`;
  if (s === 'H') return 'El hidrógeno tiene 1 electrón. Para quedar como el helio (dueto) comparte 1 electrón o, frente a un metal, gana 1.';
  if (esMetal(s) && ve <= 3) return `${e.n} tiene ${ve} ${ve > 1 ? 'electrones' : 'electrón'} de valencia. Tiende a perder${ve > 1 ? 'los' : 'lo'} y queda como ion ${s}${cargaSup(ve)}, con la configuración del gas noble anterior.`;
  if (ve === 4) return `${e.n} tiene 4 electrones de valencia. Ganar o perder 4 requiere demasiada energía: por eso comparte 4 electrones y forma 4 enlaces covalentes.`;
  if (ve >= 5) return `${e.n} tiene ${ve} electrones de valencia. ${ve === 7 ? 'Le falta 1' : `Le faltan ${8 - ve}`} para el octeto: ${ve === 7 ? 'lo' : 'los'} gana frente a un metal (ion ${s}${cargaSup(-(8 - ve))}) o ${ve === 7 ? 'lo' : 'los'} comparte con otro no metal.`;
  return `${e.n} tiene ${ve} electrones de valencia.`;
}
export function cargaSup(q) { return sup((Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '-')); }

// Gas noble más cercano (para comparar configuraciones)
export function nobleCercano(s) {
  const z = EL[s].z;
  const nob = [2, 10, 18, 36, 54, 86];
  const ve = electronesValencia(s);
  if (esMetal(s)) return porZ(nob.filter(n => n < z).pop() || 2).s;
  if (s === 'H') return 'He';
  return porZ(nob.find(n => n >= z) || 86).s;
}

export function mcd(a, b) { return b ? mcd(b, a % b) : a; }
export function mcm(a, b) { return a / mcd(a, b) * b; }
