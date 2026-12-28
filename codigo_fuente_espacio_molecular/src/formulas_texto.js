// Encuentra fórmulas químicas dentro de un texto (1.5.0). Lo usan la lectura cómoda, que no las separa ni las parte, y la voz, que las
// deletrea. Puro: se prueba en Node (tools/pruebas/voz.mjs y lectura.mjs). Trabaja con subíndices y cargas Unicode: H₂O, SO₄²⁻.
import { ELEMENTOS } from './data/elementos.js';

export const SUBS = '₀₁₂₃₄₅₆₇₈₉', SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const SIMBOLOS = ELEMENTOS.map((e) => e.s).sort((a, b) => b.length - a.length).join('|');
export const CARGA = '[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]';
const ATOMO = `(?:${SIMBOLOS})[${SUBS}]*`, NUCLEO = `(?:${ATOMO}|\\((?:${ATOMO})+\\)[${SUBS}]*|\\[(?:${ATOMO}|\\((?:${ATOMO})+\\)[${SUBS}]*)+\\][${SUBS}]*)+`;
export const NUCLEO_QUIMICO = NUCLEO;
const RE = new RegExp(`(?<![\\p{L}\\d₀-₉⁰¹²³⁴-⁹⁺⁻])(${NUCLEO})(${CARGA})?(?:\\((s|l|g|ac)\\))?(?![\\p{L}₀-₉⁰¹²³⁴-⁹⁺⁻])`, 'gu');
// todas mayúsculas y sin números, «CO» es una fórmula y «NO», «COCO» o «HOY» son palabras: valen solo estas
const MAYUSCULAS = new Set(['CO', 'HF', 'HI', 'KI', 'KF', 'KOH', 'OH', 'HCN', 'CH', 'NH', 'BF', 'CN']);

/** ¿Es una fórmula o un ion? Un símbolo solo («Na», «He», «Si») se deja como está: varios también son palabras */
function vale(cuerpo, carga) {
  if (carga) return true;
  if (/[₀-₉]/.test(cuerpo)) return true;
  const n = (cuerpo.match(/[A-Z]/g) || []).length;
  return n > 1 && (/[a-z]/.test(cuerpo) || MAYUSCULAS.has(cuerpo));
}
/** [{ i, fin, texto, cuerpo, carga, estado }] en el orden del texto */
export function hallarFormulas(t) {
  const r = [];
  for (const m of t.matchAll(RE)) {
    if (!vale(m[1], m[2])) continue;
    // «(H₂O)»: el paréntesis es de la frase y no de la fórmula
    const suelto = !m[2] && /^\(([^()]+)\)$/.exec(m[1]), a = suelto ? 1 : 0;
    r.push({ i: m.index + a, fin: m.index + m[0].length - a, texto: suelto ? suelto[1] : m[0], cuerpo: suelto ? suelto[1] : m[1], carga: m[2] || '', estado: suelto ? '' : m[3] || '' });
  }
  return r;
}
