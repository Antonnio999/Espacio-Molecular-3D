// B3 · Balanceo vivo (1.7.0, OA 18): las reacciones de la sección, la cuenta de átomos por elemento, las tres pistas, lo que pasa al reaccionar sin
// balancear y la sustancia que aparece al cambiar un subíndice. Sin página ni gráficos: lo revisa tools/pruebas/pistas.mjs.
import { especie, formula } from './reac_datos.js';

// r y p: [sustancia, coeficiente correcto]. f: lo que se ve dentro de la campana (campana.js)
export const REACCIONES = [
  { id: 'agua', n: 'Formación de agua', r: [['h2', 2], ['o2', 1]], p: [['h2o', 2]], estados: { r: ['g', 'g'], p: ['l'] }, f: 'llama', t: 'El hidrógeno arde en presencia de oxígeno y forma agua. Se usa como combustible limpio en algunos cohetes y buses.' },
  { id: 'metano', n: 'Combustión del metano', r: [['ch4', 1], ['o2', 2]], p: [['co2', 1], ['h2o', 2]], estados: { r: ['g', 'g'], p: ['g', 'g'] }, f: 'llama', t: 'Es lo que ocurre en la llama de una cocina a gas natural: el metano reacciona con oxígeno. Se libera energía porque formar los enlaces del CO₂ y del H₂O entrega más de la que cuesta romper los del combustible y del O₂.' },
  { id: 'amoniaco', n: 'Síntesis del amoníaco', r: [['n2', 1], ['h2', 3]], p: [['nh3', 2]], estados: { r: ['g', 'g'], p: ['g'] }, f: 'rejilla', t: 'Con esta reacción (proceso de Haber) se fabrican los fertilizantes nitrogenados.' },
  { id: 'hcl', n: 'Formación de cloruro de hidrógeno', r: [['h2', 1], ['cl2', 1]], p: [['hcl', 2]], estados: { r: ['g', 'g'], p: ['g'] }, f: 'llama', t: 'El cloruro de hidrógeno disuelto en agua es el ácido clorhídrico, presente en el jugo gástrico.' },
  { id: 'nacl', n: 'Formación de cloruro de sodio', r: [['Na', 2], ['cl2', 1]], p: [['NaCl', 2]], estados: { r: ['s', 'g'], p: ['s'] }, f: 'sodio', t: 'El sodio (un metal) reacciona con el cloro (un gas tóxico) y forma la sal común. Aquí se muestra cada par de iones Na⁺ Cl⁻.' },
  { id: 'carbono', n: 'Combustión del carbono', r: [['C', 1], ['o2', 1]], p: [['co2', 1]], estados: { r: ['s', 'g'], p: ['g'] }, f: 'brasa', t: 'El carbón arde y forma dióxido de carbono. El carbono sólido se representa aquí como un átomo suelto.' },
  { id: 'peroxido', n: 'Descomposición del agua oxigenada', r: [['h2o2', 2]], p: [['h2o', 2], ['o2', 1]], estados: { r: ['ac'], p: ['l', 'g'] }, f: 'burbujas', t: 'El agua oxigenada burbujea en una herida porque se descompone y libera oxígeno.' },
  { id: 'propano', n: 'Combustión del propano', r: [['c3h8', 1], ['o2', 5]], p: [['co2', 3], ['h2o', 4]], estados: { r: ['g', 'g'], p: ['g', 'g'] }, f: 'llama', t: 'Es la reacción del gas licuado de los balones en estufas y calefones.' },
  { id: 'fotosintesis', n: 'Fotosíntesis', r: [['co2', 6], ['h2o', 6]], p: [['glucosa', 1], ['o2', 6]], estados: { r: ['g', 'l'], p: ['ac', 'g'] }, f: 'planta', t: 'Las plantas usan la energía de la luz para transformar dióxido de carbono y agua en glucosa y oxígeno.' },
  { id: 'hierro', n: 'Oxidación del hierro', r: [['Fe', 4], ['o2', 3]], p: [['fe2o3', 2]], estados: { r: ['s', 'g'], p: ['s'] }, f: 'clavo', t: 'Un clavo se oxida cuando su hierro se une con el oxígeno del aire. El óxido de hierro real lleva además agua; aquí se muestra la parte principal.' },
  { id: 'butano', n: 'Combustión del butano', r: [['c4h10', 2], ['o2', 13]], p: [['co2', 8], ['h2o', 10]], estados: { r: ['g', 'g'], p: ['g', 'g'] }, f: 'llama', t: 'El butano es el gas de los encendedores y va mezclado con propano en los balones de gas licuado.' },
];
export const reaccionDe = (id) => REACCIONES.find((r) => r.id === id);
/** Hasta dónde sube un coeficiente: 9, o lo que pida la reacción */
export const topeDe = (reac) => Math.max(9, ...[...reac.r, ...reac.p].map((x) => x[1]));
export const enUno = (reac) => ({ r: reac.r.map(() => 1), p: reac.p.map(() => 1) });
export const solucion = (reac) => ({ r: reac.r.map((x) => x[1]), p: reac.p.map((x) => x[1]) });

export const ELEMENTO = { H: 'hidrógeno', O: 'oxígeno', C: 'carbono', N: 'nitrógeno', Cl: 'cloro', Na: 'sodio', Fe: 'hierro' };
const CLAVE = { NaCl: 'nacl' }, VISTOS = new Map();
/** Átomos de una molécula: { H: 2, O: 1 } */
export function atomosEn(k) {
  if (!VISTOS.has(k)) { const c = {}; for (const [s] of especie(CLAVE[k] || k).at) c[s] = (c[s] || 0) + 1; VISTOS.set(k, c); }
  return VISTOS.get(k);
}
export const tx = (k) => formula(CLAVE[k] || k);
const sumar = (c, k, n) => { for (const [s, m] of Object.entries(atomosEn(k))) c[s] = (c[s] || 0) + m * n; return c; };
export const contar = (lista, coef) => lista.reduce((c, [k], i) => sumar(c, k, coef[i]), {});
/** La cuenta de cada elemento a los dos lados: [{ s, r, p }, …] */
export function filas(reac, coef) {
  const r = contar(reac.r, coef.r), p = contar(reac.p, coef.p);
  return [...new Set([...Object.keys(r), ...Object.keys(p)])].map((s) => ({ s, r: r[s] || 0, p: p[s] || 0 }));
}
export const balanceada = (reac, coef) => filas(reac, coef).every((x) => x.r === x.p);
const mcd = (a, b) => (b ? mcd(b, a % b) : a);
/** ¿Está balanceada, pero con todos los números al doble o al triple? Devuelve cuántas veces (1 si ya es la más simple) */
export const veces = (coef) => [...coef.r, ...coef.p].reduce(mcd);
/** «falta 1 a la derecha», o vacío si ese elemento está igual */
export const falta = ({ r, p }) => (r === p ? '' : `${Math.abs(r - p) === 1 ? 'falta' : 'faltan'} ${Math.abs(r - p)} a la ${r < p ? 'izquierda' : 'derecha'}`);

/* ---------- las tres pistas ---------- */
const con = (lista, s) => lista.filter(([k]) => atomosEn(k)[s]).map(([k]) => k);
const simple = (k) => Object.keys(atomosEn(k)).length === 1; // hecha de un solo elemento, como el O₂
/** Mirar, empezar por uno y un coeficiente. La tercera lleva { lado, i, n } si la app lo deja puesto; nunca termina la ecuación */
export function pistas(reac, coef) {
  const F = filas(reac, coef), mal = F.filter((x) => x.r !== x.p);
  if (!mal.length) { const n = veces(coef); return [{ t: 'Cuente cada elemento: hay lo mismo a los dos lados.' }, { t: n > 1 ? `Está balanceada, pero todos los números se pueden dividir por ${n}.` : 'No hay que igualar nada más.' }, { t: n > 1 ? 'La ecuación se escribe con los números enteros más chicos.' : 'Ya puede ver la animación.' }]; }
  const peor = mal.reduce((a, b) => (Math.abs(b.r - b.p) > Math.abs(a.r - a.p) ? b : a));
  const sola = (x) => con(reac.r, x.s).length === 1 && con(reac.p, x.s).length === 1, suelto = (x) => [...con(reac.r, x.s), ...con(reac.p, x.s)].some(simple);
  const primero = mal.filter(sola).sort((a, b) => suelto(a) - suelto(b))[0], foco = primero || peor, libre = [...reac.r, ...reac.p].find(([k]) => simple(k) && atomosEn(k)[foco.s]);
  const P = [{ t: `Cuente el ${ELEMENTO[peor.s]}: hay ${peor.r} a la izquierda y ${peor.p} a la derecha.`, s: peor.s }];
  P.push(primero ? { s: primero.s, t: `Empiece por el ${ELEMENTO[primero.s]}: está en una sola sustancia a cada lado, ${tx(con(reac.r, primero.s)[0])} y ${tx(con(reac.p, primero.s)[0])}. Iguale esas dos antes de tocar lo demás.` }
    : { s: foco.s, t: `Deje el ${ELEMENTO[foco.s]} para el final${libre ? `: el ${tx(libre[0])} tiene solo ${ELEMENTO[foco.s]}, y al cambiarlo no se desarma nada` : ''}. Si no calza con un número entero, duplique los demás.` });
  const S = solucion(reac), L = ['r', 'p'].flatMap((lado) => reac[lado].map(([k], i) => ({ lado, i, k, n: S[lado][i], ahora: coef[lado][i] }))).filter((x) => x.n !== x.ahora);
  // se elige una sustancia del elemento que toca; las hechas de un solo elemento, al final
  const x = L.sort((a, b) => !atomosEn(a.k)[foco.s] - !atomosEn(b.k)[foco.s] || simple(a.k) - simple(b.k) || b.n - a.n)[0];
  P.push(L.length > 1 ? { s: foco.s, t: `El ${tx(x.k)} lleva un ${x.n}. Ya quedó puesto: ajuste usted los demás.`, pone: { lado: x.lado, i: x.i, n: x.n } }
    : { s: foco.s, t: `Falta un solo número, el del ${tx(x.k)}. Cada una lleva ${atomosEn(x.k)[foco.s] || Object.values(atomosEn(x.k))[0]} de ${ELEMENTO[atomosEn(x.k)[foco.s] ? foco.s : Object.keys(atomosEn(x.k))[0]]}: ¿cuántas hacen falta?` });
  return P;
}
/** Otra que se resuelve igual, para hacerla sin ayuda después de ver una solución */
export const PARECIDA = { agua: 'amoniaco', amoniaco: 'agua', metano: 'propano', propano: 'metano', butano: 'propano', hcl: 'nacl', nacl: 'hcl', carbono: 'hcl', peroxido: 'agua', fotosintesis: 'butano', hierro: 'amoniaco' };

/* ---------- reaccionar tal como está escrita ----------
   Se arman los productos escritos mientras alcancen los átomos. Lo demás queda sin usar: moléculas enteras si se puede, o átomos sueltos. */
export function reaccionar(reac, coef) {
  const hay = contar(reac.r, coef.r), sale = reac.p.map(() => 0);
  const cabe = (k) => Object.entries(atomosEn(k)).every(([s, n]) => (hay[s] || 0) >= n);
  for (let sigue = true; sigue;) { sigue = false; reac.p.forEach(([k], i) => { if (sale[i] < coef.p[i] && cabe(k)) { sumar(hay, k, -1); sale[i]++; sigue = true; } }); }
  const enteras = reac.r.map(([k], i) => { let n = 0; while (n < coef.r[i] && cabe(k)) { sumar(hay, k, -1); n++; } return n; });
  const sueltos = Object.fromEntries(Object.entries(hay).filter(([, n]) => n > 0)), faltan = coef.p.map((n, i) => n - sale[i]);
  return { sale, enteras, sueltos, faltan, exacta: !Object.keys(sueltos).length && enteras.every((n) => !n) && faltan.every((n) => !n) };
}
const juntas = (l) => l.join(', ').replace(/, ([^,]+)$/, ' y $1');
export const lista = (pares) => juntas(pares.filter(([, n]) => n > 0).map(([k, n]) => `${n} ${tx(k)}`));
/** Lo que quedó sin usar, para el letrero: «1 O₂ y 2 H sueltos», «3 C y 10 H sueltos» */
export const sinUsar = (reac, R) => juntas([...reac.r.map(([k], i) => [k, R.enteras[i]]).filter(([, n]) => n).map(([k, n]) => `${n} ${tx(k)}`), ...Object.entries(R.sueltos).map(([s, n], i, l) => `${n} ${s}${i < l.length - 1 ? '' : n === 1 && !i ? ' suelto' : ' sueltos'}`)]);
export function frase(reac, R) {
  if (R.exacta) return 'No sobró ni faltó ningún átomo.';
  const hizo = lista(reac.p.map(([k], i) => [k, R.sale[i]])), no = lista(reac.p.map(([k], i) => [k, R.faltan[i]])), resto = sinUsar(reac, R);
  return [hizo ? `Alcanzó para ${hizo}.` : 'No alcanzó para ningún producto.', no && hizo ? `Faltaron átomos para ${no}.` : '', resto ? `Sin usar: ${resto}.` : ''].filter(Boolean).join(' ');
}

/* ---------- cambiar un subíndice es cambiar de sustancia ----------
   Otra sustancia que existe, con su nombre y para qué se conoce. Las que no están aquí no tienen otra parecida que se sostenga. */
export const OTRAS = {
  h2o: ['h2o2', 'agua oxigenada', 'desinfecta y destiñe la ropa; no se bebe'], h2o2: ['h2o', 'agua', 'es la que se bebe; no desinfecta'], o2: ['o3', 'ozono', 'irrita los pulmones; en la altura filtra la luz ultravioleta'],
  co2: ['co', 'monóxido de carbono', 'es venenoso y no tiene olor'], nh3: ['n2h4', 'hidracina', 'es un combustible de cohetes'], ch4: ['c2h6', 'etano', 'es otro gas, que arde distinto'],
  c3h8: ['c4h10', 'butano', 'es el gas de los encendedores'], c4h10: ['c3h8', 'propano', 'es el gas principal de los balones'],
};
/** { k, n, dice, existe }: en qué se transforma k si se le cambia un número de abajo */
export function cambiarSubindice(k) {
  const o = OTRAS[k];
  return o ? { k: o[0], n: o[1], existe: true, dice: `${tx(k)} pasó a ser ${tx(o[0])}: ${o[1]}. Es otra sustancia: ${o[2]}.` } : { k, n: '', existe: false, dice: `Con otro número, ${tx(k)} no forma una sustancia que se sostenga: vuelve a como estaba.` };
}
