// Prueba de los textos de «Límites del modelo» (src/avisos_modelo_datos.js), sin navegador. Fase 9B.
//   node --no-warnings tools/pruebas/avisos_modelo.mjs
// Cada clave debe existir en MODOS (src/modos/index.js), cada una tiene de 1 a 4 frases de 20 a 220 caracteres, sin
// "<" ni ">" y sin las palabras que el análisis dimensional nunca usa. Las D13 (secciones que llevan aviso) deben estar.
import fs from 'node:fs';
import { AVISOS, NOMBRE_PARTE, TITULO_LIMITES } from '../../src/avisos_modelo_datos.js';

let n = 0, mal = 0;
const ok = (que, c, detalle = '') => { n++; if (!c) { mal++; console.log(`MAL  ${que}${detalle ? ` → ${detalle}` : ''}`); } };

// MODOS sin cargar la app: se leen los id y las partes del archivo (cada modo es una línea con "id:" y su "subs: [...]")
const fuente = fs.readFileSync(new URL('../../src/modos/index.js', import.meta.url), 'utf8');
const cuerpo = fuente.slice(fuente.indexOf('export const MODOS = ['));
const MODOS = {};
for (const m of cuerpo.matchAll(/\{ id: '(\w+)', grupo: '\w+'[\s\S]*?(?=\n  \{ id: '|\n\];)/g)) {
  const subs = m[0].match(/subs: \[(.*)\] \}/s);
  MODOS[m[1]] = subs ? [...subs[1].matchAll(/\{ id: '(\w+)'/g)].map((x) => x[1]) : null;
}
ok('se leyeron los modos de index.js', Object.keys(MODOS).length >= 20 && MODOS.estequiometria && MODOS.libre !== undefined, String(Object.keys(MODOS).length));
ok('estequiometría tiene sus 7 partes', MODOS.estequiometria && MODOS.estequiometria.length === 7, JSON.stringify(MODOS.estequiometria));

const PROHIBIDAS = /tach|cancel|elimin|se van\b|desaparec/i;
const claves = Object.keys(AVISOS);
ok('hay avisos', claves.length >= 14, String(claves.length));
for (const clave of claves) {
  const [base, parte] = clave.split('#');
  const [modo, sub] = base.split('/');
  ok(`${clave}: el modo existe en MODOS`, modo in MODOS);
  if (sub) ok(`${clave}: la parte existe en el modo`, !!MODOS[modo] && MODOS[modo].includes(sub), String(MODOS[modo]));
  else ok(`${clave}: un modo sin partes no lleva "/"`, MODOS[modo] === null);
  if (parte !== undefined) ok(`${clave}: la parte con # tiene nombre corto`, typeof NOMBRE_PARTE[clave] === 'string' && NOMBRE_PARTE[clave].length > 3);
  const f = AVISOS[clave];
  ok(`${clave}: de 1 a 4 frases`, Array.isArray(f) && f.length >= 1 && f.length <= 4, String(f && f.length));
  ok(`${clave}: sin frases repetidas`, new Set(f).size === f.length);
  for (const t of f) {
    ok(`${clave}: 20 a 220 caracteres`, typeof t === 'string' && t.length >= 20 && t.length <= 220, `${t.length}: ${t.slice(0, 40)}`);
    ok(`${clave}: sin "<" ni ">"`, !/[<>]/.test(t), t.slice(0, 40));
    ok(`${clave}: sin palabras prohibidas`, !PROHIBIDAS.test(t), (t.match(PROHIBIDAS) || [''])[0]);
    ok(`${clave}: termina en punto`, /[.)]$/.test(t), t.slice(-10));
  }
}
for (const clave of Object.keys(NOMBRE_PARTE)) ok(`${clave}: tiene aviso`, clave in AVISOS);
// D13: Formación de enlaces, Laboratorio libre, Estequiometría, Conservación de la masa, mezclas y reactivo limitante
const D13 = ['enlace/formacion', 'libre', 'materia/mezclas', 'estequiometria/limitante', 'estequiometria/limitante#valla', 'materia/mezclas#agua',
  ...MODOS.estequiometria.map((s) => `estequiometria/${s}`), ...(MODOS.conservacion || []).map((s) => `conservacion/${s}`)];
for (const c of D13) ok(`D13: ${c} tiene aviso`, c in AVISOS);
ok('título del botón', TITULO_LIMITES === 'Límites del modelo');
// la sacarosa se nombra bien (H29) y la sal y el azúcar disueltos "se disuelven", no "desaparecen"
ok('el aviso de la mezcla aclara que el azúcar de mesa es sacarosa', /sacarosa \(C₁₂H₂₂O₁₁\)/.test(AVISOS['materia/mezclas#agua'].join(' ')));
ok('el aviso de la mezcla dice que se disuelven', /disuelv/.test(AVISOS['materia/mezclas#agua'].join(' ')));

console.log(`${n - mal} de ${n} comprobaciones bien`);
if (mal) process.exit(1);
console.log('Todo bien');
