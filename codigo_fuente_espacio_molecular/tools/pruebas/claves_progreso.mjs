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
console.log(mal ? `\n${mal} fallas` : `bien ${n} claves de progreso en ${secciones.size} secciones\n\nTodo bien`);
process.exit(mal || n < 20 ? 1 : 0);
