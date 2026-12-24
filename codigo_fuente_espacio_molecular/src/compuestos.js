// Arma compuestos de 2 a 4 elementos distintos siguiendo reglas escolares de valencia (octeto).
// Devuelve un "plan": la lista de átomos y de enlaces, la fórmula y una explicación.
import { EL, esMetal, esNoble, valencia, contar, formulaTexto, nombreDe, mcd } from './quimica.js';
import { sub } from './ui.js';

const NOMBRES_EXTRA = {
  CH4O: ['CH₃OH', 'Metanol'], CH5N: ['CH₃NH₂', 'Metilamina'], CH3Cl: ['CH₃Cl', 'Clorometano'], CH3F: ['CH₃F', 'Fluorometano'],
  CH3Br: ['CH₃Br', 'Bromometano'], CH3I: ['CH₃I', 'Yodometano'], CH4S: ['CH₃SH', 'Metanotiol (olor del gas)'],
  CCl2F2: ['CCl₂F₂', 'Diclorodifluorometano (freón)'], CBr2Cl2: ['CCl₂Br₂', 'Dibromodiclorometano'], CCl2I2: ['CCl₂I₂', 'Diclorodiyodometano'],
  HClO: ['HClO', 'Ácido hipocloroso'], HBrO: ['HBrO', 'Ácido hipobromoso'], H3NO: ['NH₂OH', 'Hidroxilamina'],
  COS: ['OCS', 'Sulfuro de carbonilo'], CHN: ['HCN', 'Cianuro de hidrógeno'], CH2O: ['CH₂O', 'Metanal (formaldehído)'],
  CH5NO: ['CH₂(OH)NH₂', 'Aminometanol'], H2O2: ['H₂O₂', 'Agua oxigenada'], ClHO: ['HClO', 'Ácido hipocloroso'],
};
const SUFIJO_GRUPO = { OH: 'Hidróxido', CO3: 'Carbonato', NO2: 'Nitrito', ClO: 'Hipoclorito', BrO: 'Hipobromito', IO: 'Hipoyodito', CH3O: 'Metóxido', BO2: 'Metaborato' };

// ---------- grafo abstracto ----------
function grafo() { return { at: [], libre: [], en: [] }; }
function agregar(G, s) { G.at.push(s); G.libre.push(valencia(s) || 0); return G.at.length - 1; }
function unir(G, i, j, o = 1) {
  const e = G.en.find(x => (x[0] === i && x[1] === j) || (x[0] === j && x[1] === i));
  if (e) e[2] += o; else G.en.push([i, j, o, 'cov']);
  G.libre[i] -= o; G.libre[j] -= o;
}
const libres = (G) => G.libre.reduce((a, b) => a + b, 0);
const en = (s) => EL[s].en ?? 2;

// Átomo con más electrones sin pareja (que no sea H)
function mejorAncla(G) {
  let k = -1;
  G.at.forEach((s, i) => { if (s !== 'H' && G.libre[i] > 0 && (k < 0 || G.libre[i] > G.libre[k])) k = i; });
  return k;
}

// Parte covalente con los no metales: central + uno de cada uno de los demás
function esqueleto(nm) {
  const G = grafo();
  const pesados = nm.filter(s => s !== 'H');
  const central = pesados.length ? pesados.slice().sort((a, b) => valencia(b) - valencia(a) || en(a) - en(b))[0] : 'H';
  agregar(G, central);
  // primero los que no son H, después el H
  const resto = nm.filter(s => s !== central).sort((a, b) => (a === 'H') - (b === 'H') || valencia(b) - valencia(a));
  for (const s of resto) {
    const k = mejorAncla(G);
    if (k < 0) return null;
    const i = agregar(G, s);
    unir(G, k, i);
  }
  return { G, central };
}

function completarConH(G, cuantos = Infinity, ordenPor = 'en') {
  const idx = G.at.map((s, i) => i).filter(i => G.at[i] !== 'H').sort((a, b) => ordenPor === 'en' ? en(G.at[a]) - en(G.at[b]) : 0);
  let n = 0;
  for (const i of idx) while (G.libre[i] > 0 && n < cuantos) { const h = agregar(G, 'H'); unir(G, i, h); n++; }
}

// Sube órdenes de enlace entre vecinos que tienen electrones sin pareja (enlaces dobles y triples)
function subirOrdenes(G) {
  let cambio = true;
  while (cambio) {
    cambio = false;
    for (const e of G.en) {
      if (G.libre[e[0]] > 0 && G.libre[e[1]] > 0 && e[2] < 3) { unir(G, e[0], e[1]); cambio = true; }
    }
  }
}

export function planCompuesto(lista) {
  const els = [...new Set(lista)];
  const nobles = els.filter(esNoble);
  if (nobles.length) return { ok: false, msg: `${nobles.map(s => EL[s].n).join(' y ')} ${nobles.length > 1 ? 'son gases nobles' : 'es un gas noble'}: ya ${nobles.length > 1 ? 'tienen' : 'tiene'} su capa de valencia completa y no forma compuestos aquí. Quítelo para continuar.` };
  const met = els.filter(esMetal), nm = els.filter(s => !esMetal(s));
  if (met.length && !nm.length) return { ok: false, tipo: 'metalico', msg: 'Entre metales no se forman moléculas: se unen con enlace metálico y forman aleaciones, como el bronce (cobre y estaño).' };
  if (met.length > 1) return { ok: false, msg: 'Con dos metales y no metales se forman compuestos más complejos que el simulador no arma. Pruebe con un solo metal.' };
  if (!nm.length) return { ok: false, msg: 'Elija al menos un no metal.' };

  if (nm.includes('O') && nm.some(x => x === 'S' || x === 'P') && nm.filter(x => x !== 'H').length === 2) return { ok: false, msg: 'El azufre y el fósforo con oxígeno forman compuestos (como el ácido sulfúrico) con más enlaces de los que explica la regla del octeto. El simulador no los arma.' };
  const sk = esqueleto(nm);
  if (!sk) return { ok: false, msg: 'Con estos elementos no se puede armar un esqueleto que cumpla el octeto.' };
  const { G, central } = sk;

  if (!met.length) {
    // ---------- compuesto covalente ----------
    if (nm.includes('H')) completarConH(G);
    else {
      subirOrdenes(G);
      // si aún quedan electrones sin pareja, se agregan átomos terminales (primero los que forman 1 enlace)
      const term = nm.filter(s => s !== central && valencia(s) === 1);
      let t = 0, guard = 0;
      while (term.length && libres(G) > 0 && guard++ < 12) {
        const k = mejorAncla(G);
        if (k < 0) break;
        const s = term[t % term.length]; t++;
        const i = agregar(G, s);
        const o = Math.min(G.libre[k], G.libre[i], 3);
        if (o < 1) return { ok: false, msg: 'No se pudo completar el octeto de todos los átomos.' };
        unir(G, k, i, o);
        subirOrdenes(G);
      }
      if (libres(G) > 0) return { ok: false, msg: 'Con estos elementos no se logra que todos los átomos completen su octeto. Agregue hidrógeno o cambie un elemento.' };
    }
    const c = contar(G.at);
    const f = formulaTexto(c);
    const ex = NOMBRES_EXTRA[f];
    return {
      ok: true, tipo: 'covalente', at: G.at, en: G.en, central,
      formula: f, formulaVis: ex ? ex[0] : sub(f), nombre: ex ? ex[1] : nombreDe(f, 2) || null,
      explica: `El ${EL[central].n.toLowerCase()} queda al centro porque es el que forma más enlaces (${valencia(central)}). ${nm.includes('H') ? 'Los electrones que quedaron sin pareja se completan con hidrógeno.' : 'Los electrones sin pareja que quedan forman enlaces dobles o se unen a más átomos.'}`,
    };
  }

  // ---------- compuesto iónico: un metal y un grupo de no metales ----------
  const M = met[0], vM = valencia(M);
  if (!nm.includes('H') && nm.includes('O') && central !== 'O') {
    // oxoaniones: el átomo central se rodea de oxígenos (carbonato, nitrito, hipoclorito)
    const k = G.at.indexOf(central);
    while (G.libre[k] >= 2) { const o = agregar(G, 'O'); unir(G, k, o, 2); }
    if (G.libre[k] === 1) { const o = agregar(G, 'O'); unir(G, k, o, 1); }
  }
  let F = libres(G);
  if (nm.includes('H') && F > vM) { completarConH(G, F - vM); F = libres(G); }
  if (F === 0) return { ok: false, msg: 'Los no metales completaron su octeto entre ellos: no queda lugar para recibir los electrones del metal.' };
  if (F > 6) return { ok: false, msg: 'Este compuesto es más complejo que lo que el simulador arma automáticamente.' };
  const g = mcd(F, vM), nMet = F / g, nGr = vM / g;
  if (nMet * 1 + nGr * G.at.length > 30) return { ok: false, msg: 'El compuesto tendría demasiados átomos para mostrarlo.' };
  // copias del grupo y de los metales
  const at = [], enl = [], libresPorAtomo = [];
  for (let c = 0; c < nGr; c++) {
    const base = at.length;
    G.at.forEach((s, i) => { at.push(s); libresPorAtomo.push(G.libre[i]); });
    G.en.forEach(([i, j, o]) => enl.push([base + i, base + j, o, 'cov']));
  }
  const metales = [];
  for (let c = 0; c < nMet; c++) { metales.push(at.length); at.push(M); }
  // cada metal entrega sus electrones a los átomos con lugar libre (el más electronegativo primero)
  const receptores = libresPorAtomo.map((l, i) => i).filter(i => libresPorAtomo[i] > 0).sort((a, b) => en(at[b]) - en(at[a]));
  for (const m of metales) {
    let quedan = vM;
    for (const r of receptores) {
      while (libresPorAtomo[r] > 0 && quedan > 0) {
        const e = enl.find(x => x[0] === m && x[1] === r);
        if (e) e[2]++; else enl.push([m, r, 1, 'ion']);
        libresPorAtomo[r]--; quedan--;
      }
      if (!quedan) break;
    }
  }
  // fórmula al estilo escolar: metal + grupo (con paréntesis si hay más de uno)
  const cg = contar(G.at);
  const fg = (Object.keys(cg).length === 2 && cg.O === 1 && cg.H === 1) ? 'OH'
    : (cg.C && cg.H) ? formulaTexto(cg) : Object.keys(cg).sort((a, b) => (a === 'H') - (b === 'H') || en(a) - en(b)).map(s => s + (cg[s] > 1 ? cg[s] : '')).join('');
  const fVis = `${M}${nMet > 1 ? nMet : ''}${nGr > 1 ? `(${fg})${nGr}` : fg}`;
  const suf = SUFIJO_GRUPO[fg];
  return {
    ok: true, tipo: 'ionico', at, en: enl, central, metal: M,
    formula: formulaTexto(contar(at)), formulaVis: sub(fVis),
    nombre: suf ? `${suf} de ${EL[M].n.toLowerCase()}` : null,
    explica: `Los no metales se unen entre sí con enlaces covalentes y forman un grupo (${sub(fg)}). El ${EL[M].n.toLowerCase()} le cede ${vM} ${vM > 1 ? 'electrones' : 'electrón'}${nGr > 1 ? ` y por eso se necesitan ${nGr} grupos` : ''}${nMet > 1 ? `; se necesitan ${nMet} átomos de ${EL[M].n.toLowerCase()}` : ''}: así se forma un compuesto iónico.`,
  };
}

// Orden de construcción: cada enlace une un átomo nuevo a lo ya armado (árbol primero, luego el resto)
export function ordenConstruccion(plan) {
  const hecho = new Set([0]);
  const pend = plan.en.slice();
  const out = [];
  let guard = 0;
  while (pend.length && guard++ < 500) {
    const k = pend.findIndex(([i, j]) => hecho.has(i) !== hecho.has(j)) ;
    const idx = k >= 0 ? k : pend.findIndex(([i, j]) => hecho.has(i) && hecho.has(j));
    const e = pend.splice(idx >= 0 ? idx : 0, 1)[0];
    let [i, j] = e;
    if (!hecho.has(i) && hecho.has(j)) [i, j] = [j, i];
    if (!hecho.has(i) && !hecho.has(j)) hecho.add(i);
    out.push({ ancla: i, nuevo: j, o: e[2], t: e[3], nuevoAtomo: !hecho.has(j) });
    hecho.add(j);
  }
  return out;
}
