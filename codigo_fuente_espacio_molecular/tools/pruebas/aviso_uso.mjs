// El aviso de uso de la app dice lo mismo que LICENSE y README.md: gratis en clases, se puede compartir sin modificar, y lo que
// necesita permiso. Falla si vuelve a aparecer la frase antigua («Prohibida su reproducción…»), que contradecía a la licencia.
//   node --no-warnings tools/pruebas/aviso_uso.mjs
import fs from 'node:fs';
import path from 'node:path';
import { DERECHOS, AVISO_USO, AVISO_PERMISO } from '../../src/aviso_uso.js';

const FUENTE = path.resolve(import.meta.dirname, '../..'), RAIZ = path.resolve(FUENTE, '..');
const leer = (r) => fs.readFileSync(r, 'utf8'), liso = (t) => t.replace(/\s+/g, ' ');
let mal = 0;
const ok = (que, si, extra = '') => { if (!si) mal++; console.log(`${si ? 'bien' : 'MAL '} ${que}${si || !extra ? '' : ` · ${extra}`}`); };

const licencia = liso(leer(path.join(RAIZ, 'LICENSE'))), leeme = liso(leer(path.join(RAIZ, 'README.md')));
// cada permiso y cada límite del aviso, con las palabras con que lo dicen los dos documentos
for (const [idea, aviso, regla] of [
  ['uso gratuito permitido', AVISO_USO, /uso gratuito permitido/i],
  ['en clases y para estudiar', AVISO_USO, /en clases y para estudiar/i],
  ['descargar y compartir sin modificar', AVISO_USO, /descargar.{0,60}compartir.{0,40}sin modificar/i],
  ['indicando el nombre y el autor', AVISO_USO, /indicando siempre el nombre de la aplicación y a su autor/i],
  ['lo demás necesita permiso escrito', AVISO_PERMISO, /sin permiso escrito del autor/i],
  ['no modificar', AVISO_PERMISO, /modificar/i],
  ['no vender', AVISO_PERMISO, /vender/i],
  ['no presentar como propia', AVISO_PERMISO, /presentar.{0,60}como propi[ao]/i],
]) {
  ok(`el aviso dice: ${idea}`, regla.test(aviso));
  // LICENSE y README conjugan distinto (venderla, presentarla): basta con la raíz de la palabra
  const suelta = new RegExp(regla.source.replace('vender', 'vend').replace('presentar', 'present'), 'i');
  ok(`   igual que LICENSE`, suelta.test(licencia)); ok(`   igual que README`, suelta.test(leeme));
}
ok('los derechos son los de LICENSE y README', /© 2026 Sebastián Ramírez\. Todos los derechos reservados\./.test(DERECHOS) && licencia.includes(DERECHOS) && leeme.includes(DERECHOS));

// la frase antigua no queda en ninguna parte del código, ni en el archivo que se reparte
const ANTIGUA = /prohibida su reproducci/i, archivos = [];
const andar = (d) => { for (const a of fs.readdirSync(d, { withFileTypes: true })) { const r = path.join(d, a.name); if (a.isDirectory()) andar(r); else if (/\.(js|mjs|html|css|json)$/.test(a.name)) archivos.push(r); } };
andar(path.join(FUENTE, 'src')); archivos.push(path.join(FUENTE, 'tools/build.mjs'));
const con = archivos.filter((r) => ANTIGUA.test(leer(r)));
ok(`sin la frase antigua en ${archivos.length} archivos`, !con.length && archivos.length > 50, con.map((r) => path.relative(FUENTE, r)).join(', '));
const extras = leer(path.join(FUENTE, 'src/extras.js')), build = leer(path.join(FUENTE, 'tools/build.mjs'));
ok('Ajustes y la portada usan el aviso compartido', (extras.match(/AVISO_USO/g) || []).length >= 3 && extras.includes('AVISO_PERMISO'));
ok('el comienzo del programa usa el aviso compartido', build.includes('AVISO_USO') && build.includes('AVISO_PERMISO'));
const armado = path.join(FUENTE, 'dist/Espacio_Molecular_3D.html');
if (fs.existsSync(armado)) { const t = leer(armado); ok('el HTML armado trae el aviso nuevo y no el antiguo', !ANTIGUA.test(t) && t.includes(AVISO_USO), 'falta correr tools/build.mjs'); }

console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
