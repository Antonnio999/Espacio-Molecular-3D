// Cada escena guarda sus logros con la clave “modo/sección” de una sección que existe en el menú.
// Si no calza, el estudiante responde bien y el mapa, el menú y las tarjetas no lo muestran.
//   node --no-warnings tools/pruebas/claves_progreso.mjs
import fs from 'node:fs';

const raiz = new URL('../../src/modos/', import.meta.url);
const leer = (r) => fs.readFileSync(new URL(r, raiz), 'utf8');
const secciones = new Set();
for (const [bloque, modo] of leer('index.js').matchAll(/\{ id: '(\w+)', grupo:[\s\S]*?(?=\n {2}\{ id:|\n\];)/g)) {
  const subs = bloque.match(/subs: \[(.*)\]/);
  if (!subs) secciones.add(modo); else for (const [, s] of subs[1].matchAll(/\{ id: '(\w+)'/g)) secciones.add(`${modo}/${s}`);
}
let mal = 0, n = 0;
for (const a of fs.readdirSync(new URL('escenas/', raiz))) {
  for (const [, k] of leer(`escenas/${a}`).matchAll(/(?:cierre\(app, |definirHitos\(|(?:CLAVE|HITOS|PROGRESO) = )'([\w/]+)'/g)) {
    n++;
    if (!secciones.has(k)) { mal++; console.log(`MAL  ${a}: “${k}” no es una sección del menú`); }
  }
}
// 1.7.0: los retos guardan solo en «em3d-retos», con el nombre de cada sección como en los enlaces (modo-sección). Los nombres de la 1.6.0 no cambian
{
  const src = new URL('../../src/', import.meta.url), todo = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? todo(new URL(`${f.name}/`, d)) : f.name.endsWith('.js') ? [fs.readFileSync(new URL(f.name, d), 'utf8')] : [])).join('\n');
  const t = todo(src), guion = new Set([...secciones].map((k) => k.replace('/', '-')));
  const falta = (que, v) => { n++; if (!v) { mal++; console.log(`MAL  ${que}`); } };
  falta('los retos usan la clave «retos» (em3d-retos)', /CLAVE_RETOS = 'retos'/.test(t) && /escribir\(CLAVE_RETOS,/.test(t));
  const { RETOS_M1 } = await import('../../src/modos/escenas/retos_m1.js');
  for (const k of Object.keys(RETOS_M1)) falta(`retos: «${k}» es una sección del menú`, guion.has(k));
  const usadas = new Set([...t.matchAll(/(?:leer|escribir|borrar)\('([\w-]+)'/g)].map((m) => m[1]));
  for (const k of ['ajustes', 'progreso', 'desafios', 'preguntas', 'secuencia']) falta(`la clave «${k}» de la 1.6.0 sigue en uso`, usadas.has(k) || new RegExp(`= '(?:em3d-)?${k}'`).test(t));
}
console.log(mal ? `\n${mal} fallas` : `bien ${n} claves de progreso en ${secciones.size} secciones\n\nTodo bien`);
process.exit(mal || n < 20 ? 1 : 0);
