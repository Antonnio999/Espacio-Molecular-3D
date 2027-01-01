// C1 · La mesa de equilibrio de cargas (1.7.0, OA 19): un solo estado del que salen la inclinación, los bloques, la fórmula, los números y el error.
// Sin página ni gráficos: lo revisa tools/pruebas/mesa.mjs. Los iones, sus cargas y sus nombres salen de nomenclatura_calc.js, que no se toca.
import { combinarIones, ionCation, ionAnion, CATIONES_FIJOS, CATIONES_VARIABLES, CATIONES_AVANZADOS, ANIONES_OXO, ErrorNomenclatura } from './nomenclatura_calc.js';
import { leerFormula } from './estequio_calc.js';
import { modelo, geoIon } from './nom_geometria.js';

export const TOPE = 8, GIRO = 0.19; // hasta 8 iones por lado · cuánto se inclina la mesa, en radianes, con la carga más desigual
const variables = (o) => Object.entries(o).flatMap(([s, eos]) => eos.map((e) => `${s}${e}`));
/** Lo que se ofrece en la mesa: siempre iones de verdad. El H₂O, el CO₂ y el HCl no están: son moléculas */
export const CATIONES = [...CATIONES_FIJOS, 'Cd2'], CAT_VARIABLES = variables(CATIONES_VARIABLES), CAT_AVANZADOS = variables(CATIONES_AVANZADOS);
export const SIMPLES = ['O', 'H', 'F', 'Cl', 'Br', 'I', 'S', 'N'], VARIOS = ['OH', 'CO3', 'NO3', 'SO4'];
export const MAS_ANIONES = ANIONES_OXO.filter((a) => !VARIOS.includes(a));
export const OFRECE = { cat: [...CATIONES, ...CAT_VARIABLES, ...CAT_AVANZADOS, 'NH4'], an: [...SIMPLES, ...VARIOS, 'O2', ...MAS_ANIONES] };

const mcd = (a, b) => (b ? mcd(b, a % b) : a);
const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const bajar = (t) => String(t).replace(/\d/g, (d) => SUB[+d]);
/** ¿Ese ion, tantas veces, lleva paréntesis? Solo si es un bloque de varios átomos y se repite */
export const llevaParentesis = (ion, n) => !!ion.poli && n > 1;
/** Cuántos de cada uno hacen falta para que la suma dé 0, con los números más chicos */
export const proporcion = (cat, an) => { const q = cat.carga, r = -an.carga, d = mcd(q, r); return [r / d, q / d]; };

/** Todo lo que se ve con nC cationes y nA aniones sobre la mesa */
export function mesa(idCat, idAn, nC, nA) {
  const cat = ionCation(idCat), an = ionAnion(idAn), [jC, jA] = proporcion(cat, an);
  let r = null, porque = '';
  try { r = combinarIones(idCat, idAn); } catch (e) { if (!(e instanceof ErrorNomenclatura)) throw e; porque = e.message; }
  const mas = nC * cat.carga, menos = -nA * an.carga, neta = mas - menos, dos = nC > 0 && nA > 0, cero = dos && neta === 0, simple = cero && nC === jC;
  const error = !dos ? (nC + nA > 1 ? 'mismo-signo' : null) : !cero ? 'inclinada' : !r ? (idCat === 'NH4' && idAn === 'OH' ? 'se-deshace' : 'no-se-forma') : simple ? null : 'sin-simplificar';
  const lista = simple && !!r;
  return {
    cat, an, nC, nA, error, porque, lista, r, justa: [jC, jA],
    macro: { giro: Math.max(-1, Math.min(1, neta / 6)), nivelada: neta === 0, cristaliza: lista, muestra: lista ? muestraDe(r.c.formula) : null },
    particulas: { cationes: nC, aniones: nA, bloque: !!(cat.poli || an.poli) },
    simbolos: { formula: lista ? r.c.formula : '', clase: lista ? r.c.clase : '', familia: lista ? r.c.familia : '', nombres: lista ? r.c.nombres : null, parentesis: lista && (llevaParentesis(cat, nC) || llevaParentesis(an, nA)) },
    medidas: { mas, menos, neta },
  };
}
/** En «Necesito calma» la mesa tiene tres posiciones y no se balancea */
export const posicion = (neta, calma) => (calma ? Math.sign(neta) * 0.6 : neta ? Math.sign(neta) * (0.28 + 0.72 * Math.min(1, Math.abs(neta) / 6)) : 0);

/** Columnas y filas de la bandeja para que quepan n iones: dos surcos como mínimo; angosta: el celular de pie */
export const surcos = (n, angosta = false) => { const col = n > 4 ? (angosta ? 3 : 4) : angosta && n === 4 ? 2 : Math.max(2, n); return [col, Math.max(1, Math.ceil(n / col))]; };
/** El trozo de red que se dibuja: [{ esCat, geo, x, y, z, eje }]. La sal va entera: el Na⁺ del centro toca 6 Cl⁻. Los demás 1 : 1 de un solo átomo usan el trozo
 *  de siempre, y el resto es un esquema: el mismo grupo repetido en filas corridas, para que al lado de cada ion quede uno del signo contrario. eje: el grupo del medio */
export function redDe(r, cupo = 100) {
  const m = modelo(r), base = m.iones.map(({ esCat, geo, x, y, z }) => ({ esCat, geo, x, y, z, eje: true }));
  if (r.c.formula === 'NaCl') {
    const gc = geoIon(r.cat), ga = geoIon(r.an), a = (gc.R + ga.R) * 1.02, L = [];
    for (let i = 0; i < 27; i++) { const q = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)], esCat = (q[0] + q[1] + q[2]) % 2 === 1; L.push({ esCat, geo: esCat ? gc : ga, x: (q[0] - 1) * a, y: (q[1] - 1) * a, z: (q[2] - 1) * a, eje: true }); }
    return L;
  }
  if (m.red) return base;
  const atomos = base.reduce((s, i) => s + i.geo.at.length, 0), d = Math.abs(base[1].x - base[0].x), ys = base.map((i) => i.y), alto = Math.max(...ys) - Math.min(...ys) + (base[0].geo.R + base[1].geo.R) * 0.98, ancho = d * base.length;
  const cabe = Math.floor(cupo / atomos), col = ancho < 5 && cabe >= 9 ? 1 : 0, fil = cabe >= 3 ? 1 : 0, L = [...base];
  for (let f = -fil; f <= fil; f++) for (let c = -col; c <= col; c++) if (f || c) L.push(...base.map((i) => ({ ...i, x: i.x + c * ancho + (f ? d : 0) * (c > 0 ? -1 : 1), y: i.y + f * alto, eje: false })));
  return L;
}

/* ---------- la fórmula escrita a mano ---------- */
const limpia = (t) => String(t || '').replace(/[₀-₉]/g, (d) => SUB.indexOf(d)).replace(/[[\]{}]/g, (c) => ('[{'.includes(c) ? '(' : ')')).replace(/\s+/g, '');
const contar = (t) => { try { return leerFormula(t); } catch { return null; } };
/** Lee una fórmula escrita para esos dos iones: { id: 'bien' o el error que tiene, n: [cationes, aniones] que dice }. CaOH₂ y CaOH son dos errores distintos */
export function leerEscrita(texto, idCat, idAn) {
  const t = limpia(texto), J = proporcion(ionCation(idCat), ionAnion(idAn)), { cat, an, r } = mesa(idCat, idAn, ...J), igual = (a, b) => a.toLowerCase() === b.toLowerCase(), c = contar(t);
  if (!r) return { id: 'otro', n: null };
  const f = r.c.formula, K = Object.keys({ ...cat.conteo, ...an.conteo });
  if (igual(t, f)) return { id: 'bien', n: J };
  if (igual(t, f.replace(/[()]/g, ''))) return { id: 'sin-parentesis', n: J };
  if (t.includes('(') && igual(t.replace(/\((\w+)\)1?(?!\d)|\(([A-Z][a-z]?)\)(\d)/gi, '$1$2$3'), f)) return { id: 'parentesis-de-mas', n: J };
  if (!c) return { id: 'ilegible', n: null };
  if (Object.keys(c).some((s) => !K.includes(s)) || K.some((s) => !c[s])) return { id: 'otros-iones', n: null };
  // ¿cuántos iones de cada uno dicen esos números?
  for (let a = 1; a <= TOPE; a++) for (let b = 1; b <= TOPE; b++) if (K.every((s) => c[s] === a * (cat.conteo[s] || 0) + b * (an.conteo[s] || 0))) return { id: a * cat.carga + b * an.carga !== 0 ? 'carga-sin-sumar' : a > J[0] ? 'sin-simplificar' : 'sin-parentesis', n: [a, b] };
  return { id: an.poli || cat.poli ? 'otros-iones' : 'carga-sin-sumar', n: null };
}
export const revisarFormula = (...a) => leerEscrita(...a).id;
/** Lo que dice al pie de la letra una fórmula: «1 Ca, 1 O y 2 H» */
export function leido(t) { const l = Object.entries(contar(limpia(t)) || {}).map(([s, n]) => `${n} ${s}`); return l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l.join(''); }

/* ---------- la muestra real ---------- */
// color y forma del sólido a temperatura ambiente, solo de los más conocidos. rotulo: lo que hay que decir para no engañar
const BLANCO = '#F4F4EF', polvo = (color, dice) => ({ color, tipo: 'grano', dice }), cubos = (color, dice) => ({ color, tipo: 'cubo', dice });
const MUESTRAS = {
  NaCl: cubos(BLANCO, 'cristales blancos'), KCl: cubos(BLANCO, 'cristales blancos'), NaNO3: cubos(BLANCO, 'cristales blancos'), KNO3: cubos(BLANCO, 'cristales blancos'), NH4Cl: cubos(BLANCO, 'cristales blancos'), 'Ca(NO3)2': cubos(BLANCO, 'cristales blancos'),
  CuSO4: { color: '#1F6FD0', tipo: 'prisma', dice: 'cristales azules', rotulo: 'hidratado, CuSO₄·5H₂O' },
  Cu2O: polvo('#A8322A', 'polvo rojo'), Fe2O3: polvo('#9A3B26', 'polvo rojo pardo'), 'Fe(OH)3': polvo('#A5562C', 'sólido pardo rojizo'), CuO: polvo('#2A2726', 'polvo negro'), FeO: polvo('#2A2726', 'polvo negro'), CdS: polvo('#F2B705', 'polvo amarillo'), HgS: polvo('#C4302B', 'polvo rojo'),
};
for (const f of 'NaOH,KOH,Ca(OH)2,Mg(OH)2,Al(OH)3,CaCO3,Na2CO3,CaO,MgO,ZnO,Al2O3,Al2(SO4)3,Na2SO4,(NH4)2SO4,BaSO4,CaSO4,AgCl,MgCl2,CaCl2'.split(',')) MUESTRAS[f] = polvo(BLANCO, 'sólido blanco');
export const muestraDe = (f) => MUESTRAS[f] || null;

/* ---------- cómo se dice en la app ---------- */
/** «oxosal» y «oxisal» son el mismo grupo: en pantalla van los dos */
export const familiaEnPantalla = (t) => t.replace('oxosal', 'oxosal u oxisal');
/** Por qué esta fórmula lleva o no lleva paréntesis */
export function fraseParentesis(e) {
  const [ion, n] = e.an.poli && (e.nA > 1 || !(e.cat.poli && e.nC > 1)) ? [e.an, e.nA] : [e.cat, e.nC]; // si los dos son de varios átomos, el que se repite
  return !ion.poli ? '' : n > 1 ? `${n} bloques ${ion.tx}: el marco pasa a ser paréntesis` : `1 bloque ${ion.tx}: el marco se borra`;
}
