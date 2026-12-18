// Glosario: cada enlace lleva a una sección del menú, las 21 habilidades oficiales están y la búsqueda funciona.
//   node --no-warnings tools/pruebas/glosario.mjs
import fs from 'node:fs';
import { TERMINOS, HABILIDADES, ETAPAS, porId, buscarTerminos, inicial } from '../../src/glosario_datos.js';
import { OAS } from '../../src/curriculo.js';

let mal = 0, n = 0;
const comprobar = (que, ok, detalle = '') => { n++; if (!ok) { mal++; console.log(`MAL  ${que}${detalle ? ` → ${detalle}` : ''}`); } };

// las secciones del menú, leídas como texto (igual que claves_progreso.mjs)
const indice = fs.readFileSync(new URL('../../src/modos/index.js', import.meta.url), 'utf8');
const menu = new Set(['cuaderno']);
for (const [bloque, modo] of indice.matchAll(/\{ id: '(\w+)', grupo:[\s\S]*?(?=\n {2}\{ id:|\n\];)/g)) {
  const subs = bloque.match(/subs: \[(.*)\]/);
  menu.add(modo);
  if (subs) for (const [, s] of subs[1].matchAll(/\{ id: '(\w+)'/g)) menu.add(`${modo}/${s}`);
}

const ids = TERMINOS.map((x) => x.id);
comprobar('sin ids repetidos', new Set(ids).size === ids.length, ids.filter((x, i) => ids.indexOf(x) !== i).join(' '));
const nombres = TERMINOS.map((x) => x.t.toLowerCase());
comprobar('sin términos repetidos', new Set(nombres).size === nombres.length, nombres.filter((x, i) => nombres.indexOf(x) !== i).join(', '));
for (const x of TERMINOS) {
  for (const [m, s] of x.ir) comprobar(`${x.id}: “${m}${s ? `/${s}` : ''}” existe en el menú`, menu.has(s ? `${m}/${s}` : m) && (s || m === 'libre' || m === 'cuaderno' || m === 'reacciones' || m === 'inicio'));
  comprobar(`${x.id}: tiene adónde ir`, x.ir.length >= 1);
  if (x.eje !== 'Habilidad') comprobar(`${x.id}: su OA existe`, OAS.some((o) => o.id === x.oa), x.oa);
  comprobar(`${x.id}: definición de 40 a 320 letras`, x.def.length >= 40 && x.def.length <= 320, String(x.def.length));
  comprobar(`${x.id}: curso y eje`, x.curso.length >= 1 && x.curso.every((c) => c === '8' || c === '1m') && ['Química', 'Física', 'Habilidad'].includes(x.eje));
  for (const v of x.ver) comprobar(`${x.id}: “ver también” ${v} existe`, porId.has(v));
}

// los nombres del “Glosario de habilidades científicas” de las Bases Curriculares 2015 (7.° a 2.° medio): son 21
const OFICIALES = ['Analizar', 'Argumentar', 'Comparar', 'Comunicar', 'Concluir', 'Desarrollar y usar modelos', 'Evaluar', 'Formular hipótesis', 'Formular problemas', 'Identificar variables',
  'Interpretar', 'Investigar', 'Medir', 'Observar', 'Planificar', 'Predecir', 'Preguntar', 'Procesar evidencias', 'Registrar evidencias', 'Usar instrumentos', 'Usar TIC'];
comprobar('están las 21 habilidades oficiales', JSON.stringify(HABILIDADES.map((h) => h[1])) === JSON.stringify(OFICIALES), HABILIDADES.map((h) => h[1]).join(', '));
comprobar('las 5 etapas', ETAPAS.length === 5);
const conceptos = TERMINOS.filter((x) => x.eje !== 'Habilidad');
comprobar('130 conceptos o más', conceptos.length >= 130, String(conceptos.length));
comprobar('cada OA tiene conceptos', OAS.every((o) => conceptos.some((x) => x.oa === o.id)), OAS.filter((o) => !conceptos.some((x) => x.oa === o.id)).map((o) => o.id).join(' '));

/* ---------- búsquedas fijas ---------- */
const primero = (q, id, f) => { const r = buscarTerminos(q, f); comprobar(`“${q}” → ${id} primero`, r[0]?.id === id, r.slice(0, 4).map((x) => x.id).join(' ')); };
const incluye = (q, id, f) => { const r = buscarTerminos(q, f).slice(0, 8); comprobar(`“${q}” encuentra ${id}`, r.some((x) => x.id === id), r.map((x) => x.id).join(' ') || 'nada'); };
primero('enlace ionico', 'enlace-ionico');
primero('Enlace iónico', 'enlace-ionico');
primero('mol', 'mol');
primero('estequiometria', 'estequiometria');
primero('estequiometira', 'estequiometria'); // mal escrita
primero('isotopo', 'isotopo');
incluye('clor', 'calor');
incluye('oxidasion', 'oxidacion');
incluye('registrar', 'h-registrar');
incluye('hipotesis', 'h-hipotesis');
comprobar('“xyzw” no encuentra nada', buscarTerminos('xyzw').length === 0);
comprobar('sin escribir salen todos', buscarTerminos('').length === TERMINOS.length);
comprobar('filtro 1.° medio', buscarTerminos('', { curso: '1m' }).every((x) => x.curso.includes('1m')) && !buscarTerminos('', { curso: '1m' }).some((x) => x.id === 'pararrayos'));
comprobar('filtro Habilidades trae las 21', buscarTerminos('', { eje: 'Habilidad' }).length === 21);
comprobar('filtro por letra', buscarTerminos('', { letra: 'M' }).every((x) => inicial(x.t) === 'M') && buscarTerminos('', { letra: 'M' }).length > 3);

console.log(`Términos: ${conceptos.length} conceptos + ${HABILIDADES.length} habilidades`);
console.log(mal ? `\n${mal} fallas de ${n}` : `bien ${n} casos\n\nTodo bien`);
process.exit(mal ? 1 : 0);
