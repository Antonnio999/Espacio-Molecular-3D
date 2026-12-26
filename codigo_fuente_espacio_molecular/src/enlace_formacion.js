// Las moléculas que se arman paso a paso en Enlace covalente, Enlace iónico y Formación de enlaces, por cuántos elementos tienen.
// Solo datos y cuentas, sin three.js: tools/pruebas/enlaces-formacion.mjs las revisa una por una.
//   id: el del selector (los que ya existían conservan su número: hay ajustes guardados que lo usan)
//   at: átomos · en: [i, j, pares o electrones, 'cov' | 'ion'], en el orden en que se forman
//   plano: [oxígeno, su hidrógeno] que quedan en el mismo plano que el resto
//   pos: dónde parten (con tres elementos importa el orden: los grupos –OH parten juntos y lejos del resto)
import { EL, esMetal, electronesValencia, cargaSup } from './quimica.js';

export const CATEGORIAS = {
  homo: { t: 'Homonucleares: un solo elemento', corto: 'Homonuclear', n: 1 },
  bin: { t: 'Binarias: dos elementos', corto: 'Binaria', n: 2 },
  ter: { t: 'Ternarias: tres elementos', corto: 'Ternaria', n: 3 },
};
const cov = (cat, id, f, nombre, sub, at, en, mas) => ({ sec: 'covalente', cat, id, f, nombre, sub, at, en: en.map((e) => [...e, 'cov']), ...mas });
const ion = (cat, id, f, nombre, sub, at, en, mas) => ({ sec: 'ionico', cat, id, f, nombre, sub, at, en: en.map((e) => (e.length > 3 ? e : [...e, 'ion'])), ...mas });
export const FORMACION = [
  cov('homo', 0, 'H₂', 'Hidrógeno', 'enlace simple', ['H', 'H'], [[0, 1, 1]]),
  cov('homo', 1, 'Cl₂', 'Cloro', 'enlace simple', ['Cl', 'Cl'], [[0, 1, 1]]),
  cov('homo', 2, 'O₂', 'Oxígeno', 'enlace doble', ['O', 'O'], [[0, 1, 2]]),
  cov('homo', 3, 'N₂', 'Nitrógeno', 'enlace triple', ['N', 'N'], [[0, 1, 3]]),
  cov('bin', 5, 'H₂O', 'Agua', 'dos simples', ['O', 'H', 'H'], [[0, 1, 1], [0, 2, 1]]),
  cov('bin', 8, 'CO₂', 'Dióxido de carbono', 'dos dobles', ['C', 'O', 'O'], [[0, 1, 2], [0, 2, 2]]),
  cov('bin', 6, 'NH₃', 'Amoníaco', 'tres simples', ['N', 'H', 'H', 'H'], [[0, 1, 1], [0, 2, 1], [0, 3, 1]]),
  cov('bin', 7, 'CH₄', 'Metano', 'cuatro simples', ['C', 'H', 'H', 'H', 'H'], [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]]),
  cov('bin', 4, 'HCl', 'Cloruro de hidrógeno', 'enlace simple', ['H', 'Cl'], [[0, 1, 1]]),
  cov('ter', 9, 'HCN', 'Cianuro de hidrógeno', 'simple y triple', ['C', 'H', 'N'], [[0, 1, 1], [0, 2, 3]], { pos: [[0, 0], [-2.9, 0], [2.9, 0]],
    nota: 'El carbono comparte 1 par con el hidrógeno y 3 pares con el nitrógeno: así cuenta 8 electrones.',
    pista: 'El C puede compartir 4 pares: 1 con el H y 3 con el N.' }),
  cov('ter', 10, 'CH₃OH', 'Metanol', 'cinco simples', ['C', 'O', 'H', 'H', 'H', 'H'], [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [1, 5, 1]], { pos: [[-2, 0], [2.8, 0], [-2, 2.6], [-4.6, 0], [-2, -2.6], [2.8, 2.6]],
    nota: 'El carbono comparte 4 pares: 3 con hidrógenos y 1 con el oxígeno. El cuarto hidrógeno va unido al oxígeno.',
    pista: 'Acerque el O, que ya tiene su H, al C.' }),
  cov('ter', 11, 'H₂CO₃', 'Ácido carbónico', 'un doble y cuatro simples', ['C', 'O', 'O', 'O', 'H', 'H'], [[0, 1, 2], [0, 2, 1], [0, 3, 1], [2, 4, 1], [3, 5, 1]], { plano: [[2, 4], [3, 5]], pos: [[0, 0], [0, 2.9], [-3.3, -2], [3.3, -2], [-5.1, -3.9], [5.1, -3.9]],
    nota: 'El carbono comparte 2 pares con un oxígeno y 1 par con cada uno de los otros dos. Los hidrógenos van unidos a los oxígenos, no al carbono.',
    pista: 'Acerque al C, uno por uno, los dos O que ya tienen su H.' }),
  ion('bin', 0, 'NaCl', 'Cloruro de sodio', 'pasa 1 electrón', ['Na', 'Cl'], [[0, 1, 1]]),
  ion('bin', 1, 'KBr', 'Bromuro de potasio', 'pasa 1 electrón', ['K', 'Br'], [[0, 1, 1]]),
  ion('bin', 2, 'MgO', 'Óxido de magnesio', 'pasan 2 electrones', ['Mg', 'O'], [[0, 1, 2]]),
  ion('bin', 3, 'CaCl₂', 'Cloruro de calcio', 'pasan 2 electrones', ['Ca', 'Cl', 'Cl'], [[0, 1, 1], [0, 2, 1]]),
  ion('bin', 4, 'Na₂O', 'Óxido de sodio', 'pasan 2 electrones', ['O', 'Na', 'Na'], [[0, 1, 1], [0, 2, 1]]),
  ion('bin', 5, 'Al₂O₃', 'Óxido de aluminio', 'pasan 6 electrones', ['Al', 'Al', 'O', 'O', 'O'], [[0, 2, 2], [0, 3, 1], [1, 3, 1], [1, 4, 2]], { pos: [[-3.4, -1.6], [4.6, -4.2], [-7, 1.2], [0.6, 1.5], [6.6, 1.4]] }),
  ion('ter', 6, 'NaOH', 'Hidróxido de sodio', 'iónico y covalente', ['O', 'H', 'Na'], [[0, 1, 1, 'cov'], [0, 2, 1]], { pos: [[1.2, 0], [3.7, 0], [-3.4, 0]], iones: 'Na⁺ y OH⁻',
    nota: 'El oxígeno y el hidrógeno comparten 1 par: es un enlace covalente. El sodio cede su electrón al oxígeno y quedan los iones Na⁺ y OH⁻, que se atraen: es un enlace iónico.',
    pista: 'Acerque el Na al O, que ya tiene su H: le cede 1 electrón.' }),
];
export const deFormula = (f) => FORMACION.find((m) => m.f === f);
export const deSeccion = (sec) => FORMACION.filter((m) => m.sec === sec);

/** Cómo queda cada átomo: ve (los suyos), pares que comparte, los que recibe o cede, y cuántos cuenta en su último nivel */
export function cuentaFinal(m) {
  return m.at.map((s, i) => {
    const suma = (t) => m.en.reduce((k, [a, b, o, q]) => k + (q === t && (a === i || b === i) ? o : 0), 0);
    const ve = electronesValencia(s), pares = suma('cov'), pasa = suma('ion'), metal = esMetal(s);
    const recibe = metal ? 0 : pasa, cede = metal ? pasa : 0;
    // un metal que cede todos los suyos queda con el nivel de adentro, que ya estaba lleno
    return { s, ve, pares, recibe, cede, q: cede - recibe, tiene: metal ? (cede === ve ? 8 : ve - cede) : ve + pares + recibe, meta: s === 'H' ? 2 : 8 };
  });
}
/** Pares compartidos y electrones que pasan de un átomo a otro */
export const totales = (m) => ({ pares: m.en.reduce((k, e) => k + (e[3] === 'cov' ? e[2] : 0), 0), pasan: m.en.reduce((k, e) => k + (e[3] === 'ion' ? e[2] : 0), 0) });
/** «Na⁺ y Cl⁻», «2 Na⁺ y O²⁻»: primero el catión */
function ionesDe(m) {
  if (m.iones) return m.iones;
  const L = [];
  for (const c of cuentaFinal(m)) { const t = c.s + cargaSup(c.q), g = L.find((x) => x.t === t); if (g) g.n++; else L.push({ t, q: c.q, n: 1 }); }
  return L.sort((a, b) => b.q - a.q).map((x) => (x.n > 1 ? `${x.n} ` : '') + x.t).join(' y ');
}
const juntar = (L) => (L.length > 1 ? `${L.slice(0, -1).join(', ')} y ${L[L.length - 1]}` : L[0]);
const frase = (t) => t[0].toUpperCase() + t.slice(1) + '.';

/** Las frases de la película: qué le falta a cada átomo, qué se comparte o pasa, y cómo queda */
export function frases(m) {
  const G = []; // cada elemento una vez, con cuántos átomos hay
  for (const c of cuentaFinal(m)) { const g = G.find((x) => x.s === c.s); if (g) g.n++; else G.push({ ...c, n: 1 }); }
  const { pares, pasan } = totales(m), iones = pasan ? ionesDe(m) : '';
  const antes = G.map((g) => {
    const k = g.cede ? g.ve : g.meta - g.ve;
    return `${g.n > 1 ? `a cada ${g.s}` : `al ${g.s}`} le ${g.cede ? 'sobra' : 'falta'}${k > 1 ? 'n' : ''} ${k} e⁻`;
  });
  const fin = G.map((g) => (g.cede ? `el ${g.s} queda como ${g.s}${cargaSup(g.q)}` : `${g.n > 1 ? 'cada' : 'el'} ${g.s} cuenta ${g.tiene} e⁻ (${g.meta === 2 ? 'dueto' : 'octeto'})`));
  return {
    antes: frase(juntar(antes)),
    acercan: pasan ? 'Se acercan. Todavía son átomos neutros.' : 'Cada núcleo atrae también los electrones del otro.',
    // k: pares ya hechos
    pares: (k) => (pares === 1 ? 'Comparten 1 par de electrones: enlace simple.' : `Pares de electrones compartidos: ${k} de ${pares}.`),
    pasa: (n, de, a, van) => `El ${de} le cede ${n} e⁻ al ${a}${n < pasan ? `: van ${van} de ${pasan}` : ''}.`,
    iones: `Quedan los iones ${iones}.`,
    atraen: 'Las cargas opuestas se atraen: enlace iónico.',
    fin: pares ? frase(juntar(fin)) : `Quedan ${iones}: cada ion tiene 8 e⁻ en su último nivel (octeto).`,
  };
}

/** ¿Cumple las reglas? Devuelve la lista de problemas (vacía si todo está bien) */
export function revisarMolecula(m) {
  const mal = [], C = cuentaFinal(m), distintos = new Set(m.at).size;
  if (distintos !== CATEGORIAS[m.cat].n) mal.push(`${m.f}: tiene ${distintos} elementos y está en «${m.cat}»`);
  if (!m.at.every((s) => EL[s])) mal.push(`${m.f}: símbolo desconocido`);
  C.forEach((c, i) => { if (c.tiene !== c.meta || (esMetal(c.s) && c.pares)) mal.push(`${m.f}: ${c.s} (${i}) cuenta ${c.tiene} y debe contar ${c.meta}`); });
  if (C.reduce((k, c) => k + c.q, 0) !== 0) mal.push(`${m.f}: las cargas no suman 0`);
  for (const [a, b, o, t] of m.en) if (o < 1 || o > 3 || (t === 'ion') !== (esMetal(m.at[a]) !== esMetal(m.at[b]))) mal.push(`${m.f}: enlace ${m.at[a]}–${m.at[b]} mal puesto`);
  const visto = new Set([0]);
  for (let crece = true; crece;) { crece = false; for (const [a, b] of m.en) if (visto.has(a) !== visto.has(b)) { visto.add(a).add(b); crece = true; } }
  if (visto.size !== m.at.length) mal.push(`${m.f}: queda algún átomo suelto`);
  return mal;
}
