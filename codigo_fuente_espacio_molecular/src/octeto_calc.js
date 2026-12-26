// Estabilidad (octeto y dueto): qué hace cada elemento para quedar como su gas noble y cómo se lee. Solo reglas y textos, sin
// three.js: lo usan la escena (src/modos/octeto.js) y la prueba tools/pruebas/octeto.mjs.
import { EL, porZ, esMetal, esNoble, electronesValencia } from './quimica.js';

const NOBLES = [2, 10, 18, 36];
export const NO_DISP = ['Ga']; // su ion (Ga³⁺) no queda igual a un gas noble: se deja fuera para no confundir
/** Los elementos representativos de los períodos 1 a 4, en orden */
export const FICHAS = Array.from({ length: 36 }, (_, i) => porZ(i + 1)).filter((e) => e.g < 3 || e.g > 12).map((e) => e.s);
export const columna = (s) => (EL[s].g <= 2 ? EL[s].g : EL[s].g - 10);

// Qué hace cada elemento para parecerse a un gas noble
export function planOcteto(s) {
  const e = EL[s], z = e.z, ve = electronesValencia(s);
  if (esNoble(s)) return { modos: [], noble: s, k: 0, ve };
  if (esMetal(s)) { const nz = NOBLES.filter(n => n < z).pop() || 2; return { modos: ['pierde'], noble: porZ(nz).s, k: z - nz, ve }; }
  const nz = NOBLES.find(n => n >= z);
  const k = nz - z;
  if (s === 'H') return { modos: ['comparte', 'gana'], noble: 'He', k: 1, ve };
  if (s === 'B') return { modos: ['comparte'], noble: 'Ne', k: 3, ve, excepcion: true };
  if (ve === 4) return { modos: ['comparte'], noble: porZ(nz).s, k, ve };
  return { modos: ['gana', 'comparte'], noble: porZ(nz).s, k, ve };
}

/** La lectura directa: quién es, cuántos electrones de valencia tiene y qué hace para quedar como su gas noble */
export function lecturaOcteto(s) {
  const p = planOcteto(s), N = EL[p.noble], regla = p.noble === 'He' ? 'dueto' : 'octeto', k = p.k;
  const quien = `${EL[s].n} (${s})`, gas = `${N.n} (${N.s})`;
  const L = { quien, gas, regla, tiene: `tiene ${p.ve} ${p.ve === 1 ? 'electrón' : 'electrones'} de valencia`, hace: '', como: '', para: '' };
  if (esNoble(s)) Object.assign(L, { hace: `su ${regla} está completo`, para: 'y por eso casi no reacciona' });
  else if (p.modos[0] === 'pierde') Object.assign(L, { hace: `cede ${k} e⁻`, para: `para quedar con ${regla === 'dueto' ? 'el dueto' : 'la capa'} estable del ${gas}` });
  else if (p.excepcion) Object.assign(L, { hace: `comparte ${k} e⁻`, para: `y queda con ${2 * k} a su alrededor: es una excepción, no llega al octeto del ${gas}` });
  else Object.assign(L, { hace: `${k === 1 ? 'le falta' : 'le faltan'} ${k} e⁻`, como: `(${p.modos.includes('gana') ? 'gana o comparte' : 'comparte'} ${k})`, para: `para completar el ${regla} como el ${gas}` });
  L.texto = `${quien}: ${L.tiene} → ${[L.hace, L.como, L.para].filter(Boolean).join(' ')}.`;
  return L;
}

/** Los puntos de Lewis de un elemento: uno por lado (0 arriba, 1 derecha, 2 abajo, 3 izquierda) y después en parejas.
    tipo: 'propio', 'cede' (se va) o 'falta' (un lugar que completa ganando o compartiendo). par: -1 y 1 en pareja, 0 solo */
export function puntosLewis(s) {
  const p = planOcteto(s), cede = p.modos[0] === 'pierde';
  if (p.noble === 'He' && !cede) return [0, 1].map((i) => ({ lado: 1, par: i ? 1 : -1, tipo: i < p.ve ? 'propio' : 'falta' }));
  const lugar = new Array(8).fill(null);
  for (let i = 0; i < p.ve; i++) lugar[i] = cede ? 'cede' : 'propio';
  if (!cede) for (let i = p.excepcion ? 4 : p.ve, n = 0; n < p.k; i++, n++) lugar[i] = 'falta'; // el boro empareja los 3 que tiene
  return lugar.map((tipo, i) => tipo && { lado: i % 4, par: i > 3 ? 1 : lugar[i + 4] ? -1 : 0, tipo }).filter(Boolean);
}
