// Datos de nomenclatura inorgánica (OA 19, 1.° medio). Sin three.js: los usa nomenclatura_calc.js.
// eo: estados de oxidación positivos comunes. Un metal con un solo estado no lleva número romano.

// Metales. raiz: raíz latina de la nomenclatura tradicional (-oso / -ico).
export const METALES = {
  Li: { n: 'litio', eo: [1], raiz: 'lit' },
  Na: { n: 'sodio', eo: [1], raiz: 'sod' },
  K: { n: 'potasio', eo: [1], raiz: 'potas' },
  Ag: { n: 'plata', eo: [1], raiz: 'argent' },
  Mg: { n: 'magnesio', eo: [2], raiz: 'magnes' },
  Ca: { n: 'calcio', eo: [2], raiz: 'calc' },
  Ba: { n: 'bario', eo: [2], raiz: 'bar' },
  Zn: { n: 'zinc', eo: [2], raiz: null, alias: ['cinc'] },
  Cd: { n: 'cadmio', eo: [2], raiz: null }, // 1.7.0: el amarillo de la caja de pigmentos
  Al: { n: 'aluminio', eo: [3], raiz: 'alumin' },
  Fe: { n: 'hierro', eo: [2, 3], raiz: 'ferr', alias: ['fierro'] },
  Cu: { n: 'cobre', eo: [1, 2], raiz: 'cupr' },
  Pb: { n: 'plomo', eo: [2, 4], raiz: 'plumb' },
  Au: { n: 'oro', eo: [1, 3], raiz: 'aur' },
  Sn: { n: 'estaño', eo: [2, 4], raiz: 'estann' },
  Hg: { n: 'mercurio', eo: [1, 2], raiz: 'mercur', oso: 'mercurioso', dimero: 1 }, // Hg(I) es Hg₂²⁺
  Ni: { n: 'níquel', eo: [2, 3], raiz: 'niquel' },
  Co: { n: 'cobalto', eo: [2, 3], raiz: 'cobalt' },
  Pt: { n: 'platino', eo: [2, 4], raiz: 'platin' },
  // metales de transición que además forman oxoácidos con sus estados altos
  Cr: { n: 'cromo', eo: [2, 3], raiz: 'crom', acido: [6], patron: ['ico'] },
  Mn: { n: 'manganeso', eo: [2, 3], raiz: 'mangan', acido: [6, 7], patron: ['ico', 'perico'] },
};

// No metales. neg: estado negativo (binarios); ox: estados positivos con oxígeno; acido: los que forman oxoácido;
// ra: raíz del ácido (-oso/-ico); rn: raíz del anión (-ito/-ato); uro: nombre del anión binario; hidr: hidrácido.
export const NO_METALES = {
  H: { n: 'hidrógeno', neg: -1, uro: 'hidruro' },
  O: { n: 'oxígeno', neg: -2, uro: 'óxido', ox: [2] },
  F: { n: 'flúor', neg: -1, uro: 'fluoruro', hidr: 'fluorh' },
  Cl: { n: 'cloro', neg: -1, uro: 'cloruro', hidr: 'clorh', ox: [1, 3, 5, 7], acido: [1, 3, 5, 7], ra: 'clor', rn: 'clor' },
  Br: { n: 'bromo', neg: -1, uro: 'bromuro', hidr: 'bromh', ox: [1, 3, 5, 7], acido: [1, 3, 5, 7], ra: 'brom', rn: 'brom' },
  I: { n: 'yodo', neg: -1, uro: 'yoduro', hidr: 'yodh', ox: [1, 3, 5, 7], acido: [1, 3, 5, 7], ra: 'yod', rn: 'yod' },
  S: { n: 'azufre', neg: -2, uro: 'sulfuro', hidr: 'sulfh', ox: [4, 6], acido: [4, 6], ra: 'sulfur', rn: 'sulf' },
  Se: { n: 'selenio', neg: -2, uro: 'seleniuro', hidr: 'selenh', ox: [4, 6], acido: [4, 6], ra: 'selen', rn: 'selen' },
  N: { n: 'nitrógeno', neg: -3, uro: 'nitruro', ox: [1, 2, 3, 4, 5], acido: [3, 5], ra: 'nitr', rn: 'nitr' },
  P: { n: 'fósforo', neg: -3, uro: 'fosfuro', ox: [3, 5], acido: [1, 3, 5], orto: true, ra: 'fosfor', rn: 'fosf', sales: [5] },
  C: { n: 'carbono', neg: -4, uro: 'carburo', ox: [2, 4], acido: [4], ra: 'carbon', rn: 'carbon' },
  B: { n: 'boro', neg: -3, uro: 'boruro', ox: [3], acido: [3], orto: true, ra: 'bor', rn: 'bor' },
  Si: { n: 'silicio', neg: -4, uro: 'siliciuro', ox: [4], acido: [4], ra: 'silic', rn: 'silic', sinOxoacido: true },
};

// Orden de la IUPAC (Libro Rojo 2005, tabla VI, solo no metales): el que va después es el "más electronegativo",
// se escribe al final de la fórmula y se nombra primero (con -uro u óxido).
export const SECUENCIA = ['B', 'Si', 'C', 'Sb', 'As', 'P', 'N', 'H', 'Te', 'Se', 'S', 'I', 'Br', 'Cl', 'O', 'F'];

// Hidruros con nombre propio (el no metal se escribe primero)
export const HIDRUROS_PROPIOS = {
  N: { f: 'NH3', eoX: -3, comun: 'amoníaco', iupac: 'azano' },
  P: { f: 'PH3', eoX: -3, comun: 'fosfina', iupac: 'fosfano' },
  C: { f: 'CH4', eoX: -4, comun: 'metano', iupac: 'metano' },
  Si: { f: 'SiH4', eoX: 4, comun: 'silano', iupac: 'silano' },
  B: { f: 'BH3', eoX: 3, comun: 'borano', iupac: 'borano', nota: 'En la realidad es B₂H₆ (diborano).' },
};

// Nombres de uso diario (compuestos de la casa y del entorno)
export const COMUNES = {
  H2O: 'agua', H2O2: 'agua oxigenada', NH3: 'amoníaco', CH4: 'metano', NaCl: 'sal de mesa', NaOH: 'soda cáustica',
  KOH: 'potasa cáustica', CaO: 'cal viva', 'Ca(OH)2': 'cal apagada', 'Mg(OH)2': 'leche de magnesia', CaCO3: 'caliza, mármol, tiza',
  NaClO: 'cloro de uso doméstico (disuelto)', NaNO3: 'salitre', KNO3: 'salitre potásico', CO2: 'gas carbónico',
  CO: 'monóxido de carbono', N2O: 'óxido nitroso (gas hilarante)', NO: 'óxido nítrico', Fe2O3: 'herrumbre, hematita', SiO2: 'cuarzo, arena',
  CuSO4: 'sulfato de cobre (piedra lipe hidratada)', H2SO4: 'ácido de batería', HCl_ac: 'ácido muriático',
};

export const PREF = ['', 'mono', 'di', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona', 'deca'];
export const MULT = ['', '', 'bis', 'tris', 'tetrakis', 'pentakis', 'hexakis'];
export const ROMANO = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
