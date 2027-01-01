// Reacciones que las escenas de “Reacciones en la vida diaria” (OA 17) muestran por dentro, y las cuentas del pH.
// No usa three.js: la prueba tools/pruebas/reacciones_vida.mjs revisa aquí que no se pierda ni aparezca ningún átomo.
import { MOLECULAS } from '../../data/moleculas.js';

// sustancias que no están en la biblioteca de moléculas (solo para dibujarlas)
const ion = (i, j) => [i, j, 1, 'ion'];
export const EXTRA = {
  // sulfato de hierro(II): el mismo grupo sulfato del sulfato de cobre, con hierro en su lugar
  feso4: { f: 'FeSO4', n: 'Sulfato de hierro', at: [['O', 0.44, -1.2, -0.05], ['S', -0.41, 0, 0], ['O', -1.26, 0.05, -1.2], ['O', -1.26, -0.05, 1.2], ['O', 0.44, 1.2, 0.05], ['Fe', 2.06, 0, 0]], b: [[0, 1, 1], [1, 2, 2], [1, 3, 2], [1, 4, 1], ion(0, 5), ion(4, 5)] },
  acetatoNa: { f: 'CH3COONa', n: 'Acetato de sodio', at: [['C', -0.96, -0.08, 0], ['C', 0.48, 0.3, 0], ['O', 0.93, 1.43, 0], ['O', 1.3, -0.77, 0], ['H', -1.19, -0.66, 0.9], ['H', -1.57, 0.82, 0], ['H', -1.19, -0.66, -0.9], ['Na', 2.9, -0.9, 0]], b: [[0, 1, 1], [1, 2, 2], [1, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], ion(3, 7)] },
  fe2o3: { f: 'Fe2O3', n: 'Óxido de hierro', at: [['Fe', -0.8, 0, 0], ['Fe', 0.8, 0, 0], ['O', 0, 0.55, 0], ['O', -1.6, -0.6, 0], ['O', 1.6, -0.6, 0]], b: [ion(0, 2), ion(1, 2), ion(0, 3), ion(1, 4)] },
  // la herrumbre y el hierro con azufre (A2)
  feooh: { f: 'FeO(OH)', n: 'Óxido de hierro hidratado', at: [['Fe', 0, 0, 0], ['O', -0.95, 0.35, 0], ['O', 0.92, 0.4, 0], ['H', 1.45, -0.2, 0]], b: [ion(0, 1), ion(0, 2), [2, 3, 1]] },
  fes: { f: 'FeS', n: 'Sulfuro de hierro', at: [['Fe', -0.6, 0, 0], ['S', 0.6, 0, 0]], b: [ion(0, 1)] },
  // el amarillo de cadmio y lo que queda cuando se degrada: el mismo sulfato, con cadmio en lugar de hierro
  cds: { f: 'CdS', n: 'Sulfuro de cadmio', at: [['Cd', -0.95, 0, 0], ['S', 0.95, 0, 0]], b: [ion(0, 1)] },
};
EXTRA.cdso4 = { ...EXTRA.feso4, f: 'CdSO4', n: 'Sulfato de cadmio', at: EXTRA.feso4.at.map(([s, ...x]) => [s === 'Fe' ? 'Cd' : s, ...x]) };
const BIB = Object.fromEntries(MOLECULAS.map((m) => [m.k, m]));
// un eslabón de la celulosa: glucosa sin el agua que soltó al encadenarse. Por ahí sigue la cadena
const SUELTA = [5, 17, 21], quedan = BIB.glucosa.at.map((_, i) => i).filter((i) => !SUELTA.includes(i));
EXTRA.celulosa = { f: 'C6H10O5', n: 'Celulosa (un eslabón)', at: quedan.map((i) => BIB.glucosa.at[i]), b: BIB.glucosa.b.filter(([i, j]) => quedan.includes(i) && quedan.includes(j)).map(([i, j, o]) => [quedan.indexOf(i), quedan.indexOf(j), o]) };

// una especie: molécula de la biblioteca, de la lista de arriba o un átomo suelto (su símbolo)
export function especie(k) {
  const m = EXTRA[k] || BIB[k];
  if (m) return { at: m.at, b: m.b, f: m.f, n: m.n };
  return { at: [[k, 0, 0, 0]], b: [], f: k, n: k };
}

// r: reactantes, p: productos → [clave, cuántas]
export const REACC = {
  fermentacion: { r: [['glucosa', 1]], p: [['etanol', 2], ['co2', 2]] },
  completa: { r: [['ch4', 1], ['o2', 2]], p: [['co2', 1], ['h2o', 2]] },
  incompleta: { r: [['ch4', 2], ['o2', 3]], p: [['co', 2], ['h2o', 4]] },
  hollin: { r: [['ch4', 1], ['o2', 1]], p: [['C', 1], ['h2o', 2]] },
  sintesis: { r: [['Mg', 2], ['o2', 1]], p: [['mgo', 2]] },
  descomposicion: { r: [['h2o2', 2]], p: [['h2o', 2], ['o2', 1]] },
  sustitucion: { r: [['Fe', 1], ['cuso4', 1]], p: [['feso4', 1], ['Cu', 1]] },
  doble: { r: [['hcl', 1], ['naoh', 1]], p: [['nacl', 1], ['h2o', 1]] },
  bicarbonato: { r: [['nahco3', 1], ['acetico', 1]], p: [['acetatoNa', 1], ['co2', 1], ['h2o', 1]] },
  aguaCal: { r: [['caoh2', 1], ['co2', 1]], p: [['caco3', 1], ['h2o', 1]] },
  trioxido: { r: [['so2', 2], ['o2', 1]], p: [['so3', 2]] },
  sulfurico: { r: [['so3', 1], ['h2o', 1]], p: [['h2so4', 1]] },
  nitrico: { r: [['no2', 3], ['h2o', 1]], p: [['hno3', 2], ['no', 1]] },
  marmol: { r: [['caco3', 1], ['h2so4', 1]], p: [['caso4', 1], ['h2o', 1], ['co2', 1]] },
  hidratado: { r: [['Fe', 4], ['o2', 3], ['h2o', 2]], p: [['feooh', 4]] },
  sulfuro: { r: [['Fe', 1], ['S', 1]], p: [['fes', 1]] },
  papel: { r: [['celulosa', 1], ['o2', 6]], p: [['co2', 6], ['h2o', 5]] },
  herrumbre: { r: [['Fe', 4], ['o2', 3]], p: [['fe2o3', 2]] },
  // OA 20 (Estequiometría)
  agua: { r: [['h2', 2], ['o2', 1]], p: [['h2o', 2]] },
  amoniaco: { r: [['n2', 1], ['h2', 3]], p: [['nh3', 2]] },
  fotosintesis: { r: [['co2', 6], ['h2o', 6]], p: [['glucosa', 1], ['o2', 6]] },
  // OA 18 (Conservación de la masa): dos disoluciones claras que forman un sólido
  precipitado: { r: [['cacl2', 1], ['na2co3', 1]], p: [['caco3', 1], ['nacl', 2]] },
  // la gasolina es una mezcla: aquí se representa con octano, que no está en la biblioteca
  octano: { r: [['C8H18', 2], ['o2', 25]], p: [['co2', 16], ['h2o', 18]] },
};

const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const formula = (k) => (k === 'C8H18' ? k : especie(k).f).replace(/\d/g, (d) => SUB[+d]);
const lado = (l) => l.map(([k, n]) => `${n > 1 ? `${n} ` : ''}${formula(k)}`).join(' + ');
export const ecuacion = (id) => `${lado(REACC[id].r)} → ${lado(REACC[id].p)}`;

// cuántos átomos de cada elemento hay en un lado
export function atomosDe(l) {
  const c = {};
  for (const [k, n] of l) {
    if (k === 'C8H18') { c.C = (c.C || 0) + 8 * n; c.H = (c.H || 0) + 18 * n; continue; }
    for (const [s] of especie(k).at) c[s] = (c[s] || 0) + n;
  }
  return c;
}

/* ---------- neutralización: cada gota agrega la misma cantidad de H⁺ o de OH⁻ ---------- */
export const H_INICIAL = 8; // H⁺ que trae el vaso de ácido clorhídrico diluido
const POR_GOTA = 0.00125;   // mol/L de H⁺ u OH⁻ que representa cada partícula dibujada
export function ph(neto) { // neto = H⁺ − OH⁻
  if (neto === 0) return 7;
  const c = Math.abs(neto) * POR_GOTA;
  return neto > 0 ? -Math.log10(c) : 14 + Math.log10(c);
}
// color del jugo de repollo morado según el pH (aproximado)
export function colorRepollo(v) {
  if (v < 3.2) return { nombre: 'rojo', color: '#D9304A' };
  if (v < 5.5) return { nombre: 'rosado', color: '#C8509B' };
  if (v < 7.8) return { nombre: 'morado', color: '#7A45B8' };
  if (v < 9.5) return { nombre: 'azul', color: '#2F6BD0' };
  if (v < 11.8) return { nombre: 'verde', color: '#1F9C77' };
  return { nombre: 'amarillo verdoso', color: '#C3C92B' };
}
