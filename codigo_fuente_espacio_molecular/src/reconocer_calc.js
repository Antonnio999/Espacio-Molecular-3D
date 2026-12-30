// ¿Qué se armó? Reconoce una molécula del catálogo por su fórmula Y por cómo están unidos sus átomos (1.6.0). Sin dibujo: se prueba en Node.
// Regla: un nombre se pone solo si los enlaces calzan. Lo que no está en el catálogo lleva su fórmula calculada, nunca un nombre inventado.
import { MOLECULAS, NOMBRES, EL, contar, formulaTexto, nombreDe, esMetal, mcd } from './quimica.js';

const resumir = (t) => { let x = 5381; for (let i = 0; i < t.length; i++) x = ((x * 33) ^ t.charCodeAt(i)) >>> 0; return x.toString(36); };
/** Huella de cómo están unidos los átomos: igual para dos moléculas iguales, aunque sus átomos vengan en otro orden.
 *  conOrden: distingue además los enlaces simples, dobles y triples */
export function huella(simbolos, enlaces, conOrden = false) {
  const vec = simbolos.map(() => []);
  enlaces.forEach(([i, j, o]) => { const k = conOrden ? `${o || 1}` : ''; vec[i].push([j, k]); vec[j].push([i, k]); });
  let marca = simbolos.slice();
  for (let r = 0, n = Math.min(12, Math.max(4, simbolos.length)); r < n; r++) marca = marca.map((m, i) => resumir(`${m}(${vec[i].map(([j, k]) => k + marca[j]).sort().join(',')})`));
  return marca.sort().join('|');
}
const cargaDe = (m) => m.at.reduce((s, a) => s + (a[4] || 0), 0);

// los trozos unidos por enlaces covalentes: en un compuesto iónico, cada ion por separado, en su proporción más simple (Na, Na, CO3)
function iones(simbolos, enlaces) {
  const de = simbolos.map((_, i) => i), raiz = (i) => { while (de[i] !== i) i = de[i]; return i; };
  const cov = enlaces.filter(([i, j, , t]) => (t ? t !== 'ion' : esMetal(simbolos[i]) === esMetal(simbolos[j])));
  cov.forEach(([i, j]) => { de[raiz(i)] = raiz(j); });
  const grupos = new Map(); simbolos.forEach((_, i) => { const r = raiz(i); if (!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(i); });
  const cuenta = {};
  for (const g of grupos.values()) { const nuevo = new Map(g.map((i, k) => [i, k])), h = huella(g.map((i) => simbolos[i]), cov.filter(([i]) => nuevo.has(i)).map(([i, j]) => [nuevo.get(i), nuevo.get(j)])); cuenta[h] = (cuenta[h] || 0) + 1; }
  const d = Object.values(cuenta).reduce((a, b) => mcd(a, b));
  return Object.entries(cuenta).map(([h, n]) => `${h}×${n / d}`).sort().join(' + ');
}

let porFormula = null; // fórmula y carga → las del catálogo que la tienen
const claveDe = (f, q) => `${f}|${q || 0}`;
function catalogo() {
  if (porFormula) return porFormula;
  porFormula = new Map();
  for (const m of MOLECULAS) {
    const s = m.at.map((a) => a[0]), k = claveDe(formulaTexto(contar(s)), cargaDe(m)), ionica = m.b.some(([i, j]) => esMetal(s[i]) !== esMetal(s[j])) && !m.b.some(([i, j]) => s[i] === 'H' && s[j] === 'H') && /Na|K|Li|Mg|Ca|Ag|Cu|Zn|Fe/.test(m.f);
    const x = { m, une: huella(s, m.b), justa: huella(s, m.b, true), iones: ionica ? iones(s, m.b) : null };
    if (porFormula.has(k)) porFormula.get(k).push(x); else porFormula.set(k, [x]);
  }
  return porFormula;
}
/** La fórmula más simple de una red: Na32Cl32 → NaCl */
export function formulaSimple(cuenta) {
  const d = Object.values(cuenta).reduce((a, b) => mcd(a, b)); return d > 1 ? formulaTexto(Object.fromEntries(Object.entries(cuenta).map(([s, n]) => [s, n / d]))) : null;
}
// nombres por fórmula que no están en el catálogo (CH₂Cl₂, BH₃…): valen solo si todos los átomos van unidos a uno central
const estrella = (n, enlaces) => enlaces.length === n - 1 && (n === 2 || Array.from({ length: n }, (_, i) => i).some((c) => enlaces.every(([i, j]) => i === c || j === c)));
const TOPE = 40;

/**
 * d: { simbolos, enlaces: [[i, j, orden, tipo]], carga, libres: electrones sin compartir }
 * → { estado, nombre, mol, parecida, simple }
 *   atomo · catalogo (mol: su ficha) · nombre (se conoce el nombre, sin ficha) · incompleta (parecida: a cuál va) · isomero (parecida: con
 *   cuál comparte la fórmula) · armando (le quedan electrones) · propia (completa, sin ficha) · red (un sólido que se repite)
 */
export function reconocer({ simbolos, enlaces, carga = 0, libres = 0 }) {
  const n = simbolos.length, nada = { nombre: null, mol: null, parecida: null, simple: null };
  if (n === 1) return { ...nada, estado: 'atomo', nombre: EL[simbolos[0]].n };
  const cuenta = contar(simbolos), f = formulaTexto(cuenta), ionica = enlaces.some((e) => e[3] === 'ion');
  const hay = (k, q) => catalogo().get(claveDe(k, q)) || [];
  if (ionica) {
    // en un sólido iónico no hay moléculas: vale la proporción entre sus iones, sin importar cuántos se dibujaron
    const simple = formulaSimple(cuenta), mia = iones(simbolos, enlaces), igual = [...hay(f, carga), ...(simple ? hay(simple, carga) : [])].find((x) => x.iones === mia);
    const red = n > 12 || (simple && enlaces.length >= n);
    if (igual) return { ...nada, estado: red ? 'red' : 'catalogo', nombre: igual.m.n, mol: igual.m, simple: simple && igual.m.f };
    const sueltos = !enlaces.some((e) => e[3] !== 'ion'), nombre = sueltos ? nombreDe(f, n, carga) || (simple && nombreDe(simple, 2, carga)) : null;
    return { ...nada, estado: nombre ? (red ? 'red' : 'nombre') : red ? 'red' : libres ? 'armando' : 'propia', nombre: nombre || null, simple: red ? simple : null };
  }
  if (n > TOPE) return { ...nada, estado: 'red', simple: formulaSimple(cuenta) };
  const iguales = hay(f, carga), mia = huella(simbolos, enlaces), exacta = iguales.length ? huella(simbolos, enlaces, true) : '';
  const x = iguales.find((c) => c.justa === exacta) || iguales.find((c) => c.une === mia);
  if (x && (x.justa === exacta || !libres)) return { ...nada, estado: 'catalogo', nombre: x.m.n, mol: x.m };
  if (x) return { ...nada, estado: 'incompleta', parecida: x.m };
  const otra = iguales[0] || hay(f, 0)[0];
  if (otra && !libres && !carga) return { ...nada, estado: 'isomero', parecida: otra.m };
  const nombre = NOMBRES[carga ? `${f}|${carga}` : f];
  if (nombre && !otra && estrella(n, enlaces) && (!libres || /^Radical/.test(nombre))) return { ...nada, estado: 'nombre', nombre };
  return { ...nada, estado: libres ? 'armando' : 'propia' };
}
