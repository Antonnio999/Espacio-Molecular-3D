// «Para docentes» (1.6.0): las 26 fichas contra el resto de la app (OA, secciones, momentos), sus fuentes, los tiempos y las notas propias.
//   node --no-warnings tools/pruebas/fichas.mjs
import fs from 'node:fs';
import { FICHAS } from '../../src/fichas_docente/index.js';
import { FUENTES, ADEMAS } from '../../src/fichas_docente/fuentes.js';
import * as F from '../../src/ficha_calc.js';
import * as P from '../../src/preset_calc.js';
import { OAS, HABILIDADES_OA, textoOficial } from '../../src/curriculo.js';
import { oasDeSeccion } from '../../src/ticket_datos.js';
import { MOMENTOS } from '../../src/momentos_datos.js';
import { claveSeccion } from '../../src/momentos_calc.js';
import { filtrarTecla } from '../../src/accesibilidad_calc.js';

let mal = 0, n = 0;
const ok = (que, si, detalle = '') => { n++; if (!si) { mal++; console.log(`MAL  ${que}${detalle ? ` → ${detalle}` : ''}`); } };
const igual = (que, a, b) => ok(que, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const leer = (f) => fs.readFileSync(new URL(`../../src/${f}`, import.meta.url), 'utf8');
const oa = (id) => OAS.find((o) => o.id === id);
const suma = (l) => l.reduce((a, b) => a + b, 0);

/* ---------- cobertura ---------- */
const claves = Object.keys(FICHAS);
igual('26 secciones con ficha', claves.length, 26);
const archivos = fs.readdirSync(new URL('../../src/fichas_docente/', import.meta.url)).filter((f) => !['index.js', 'fuentes.js'].includes(f));
{ // un archivo por módulo, y ninguno pisa a otro
  const lista = (await Promise.all(archivos.map((f) => import(`../../src/fichas_docente/${f}`)))).flatMap((x, i) => Object.keys(x.default).map((k) => [k, archivos[i]]));
  igual('ninguna clave repetida entre archivos', [lista.length, new Set(lista.map(([k]) => k)).size], [26, 26]);
  igual('cada ficha está en el archivo de su módulo', lista.filter(([k, f]) => `${k.split('-')[0]}.js` !== f), []);
}
const conOficial = OAS.filter((o) => textoOficial(o));
igual('todos los OA con texto oficial tienen alguna ficha', conOficial.filter((o) => !F.conFicha(o.id).length).map((o) => o.id), []);
igual('el índice las trae todas, una vez', F.indiceFichas().flatMap(([, l]) => l).sort(), claves.slice().sort());

/* ---------- OA oficiales ---------- */
ok('el repaso de 7.° no se hace pasar por un OA', textoOficial(oa('7r')) === null);
for (const o of conOficial) {
  const t = textoOficial(o);
  ok(`${o.id}: el texto oficial es una frase completa`, /^[A-ZÁÉÍÓÚ]/.test(t.texto) && t.texto.length > 40 && /[.:]$/.test(t.texto.trim()), t.texto);
  ok(`${o.id}: si anuncia una lista, la trae`, /:$/.test(t.texto.trim()) === (t.puntos.length > 0), String(t.puntos.length));
}
ok('cada habilidad tiene texto', Object.values(HABILIDADES_OA).every((c) => Object.values(c).every((t) => t.length > 40)));

/* ---------- cada ficha ---------- */
const textos = []; // [dónde, texto]
const mira = (k, donde, t, max) => { textos.push([`${k} ${donde}`, t]); ok(`${k}: ${donde} no está vacío ni se pasa de ${max}`, typeof t === 'string' && t.trim() === t && t.length > 2 && t.length <= max, `${t && t.length}: ${t}`); };
const seccionExiste = (k) => OAS.some((o) => o.secciones.some(([m, s]) => claveSeccion(m, s) === k)) || !!MOMENTOS[k];
for (const [k, f] of Object.entries(FICHAS)) {
  const [m, s] = F.seccionDe(k), hay = MOMENTOS[k] ? MOMENTOS[k].m.length : 0;
  ok(`${k}: la sección existe y tiene momentos`, hay > 0);
  ok(`${k}: su OA es de verdad y trabaja esta sección`, oa(f.oa) && textoOficial(oa(f.oa)) && oasDeSeccion(m, s).includes(f.oa), `${f.oa} / ${oasDeSeccion(m, s)}`);
  ok(`${k}: su habilidad es del curso del OA`, !!(HABILIDADES_OA[oa(f.oa).curso] || {})[f.hab], f.hab);
  igual(`${k}: solo las partes del formato`, Object.keys(f).sort(), ['antes', 'apoyo', 'c5', 'creen', 'desafio', 'hab', 'mas', 'niveles', 'oa', 'preg', 't']);
  ok(`${k}: 2 o 3 ideas previas`, f.antes.length >= 2 && f.antes.length <= 3);
  for (const [t, ir] of f.antes) { mira(k, 'antes', t, 130); ok(`${k}: «antes» lleva a una sección real y distinta`, seccionExiste(ir) && ir !== k, ir); }
  ok(`${k}: 2 o 3 ideas erróneas`, f.creen.length >= 2 && f.creen.length <= 3);
  for (const c of f.creen) {
    for (const [p, max] of [['dice', 130], ['porque', 170], ['muestra', 280], ['q', 220], ['r', 220]]) mira(k, `creen.${p}`, c[p], max);
    ok(`${k}: la idea errónea tiene fuente`, !!FUENTES[c.f], c.f);
    ok(`${k}: el momento de la idea existe`, Number.isInteger(c.m) && c.m >= 0 && c.m <= hay, String(c.m));
    ok(`${k}: la pregunta pregunta`, /\?/.test(c.q), c.q);
  }
  ok(`${k}: alguna idea se muestra en un momento`, f.creen.some((c) => c.m > 0));
  igual(`${k}: tres preguntas`, f.preg.length, 3);
  for (const [q, r] of f.preg) { mira(k, 'pregunta', q, 220); mira(k, 'respuesta', r, 240); }
  igual(`${k}: cinco etapas`, f.c5.length, 5);
  for (const [t, mo, h] of f.c5) {
    mira(k, 'etapa', t, 260);
    ok(`${k}: la etapa apunta a un momento real`, Number.isInteger(mo) && mo >= 0 && mo <= hay, String(mo));
    ok(`${k}: la herramienta existe`, h === undefined || ['interrogar', 'compartir', 'ticket'].includes(h), h);
  }
  ok(`${k}: la clase usa la escena y cierra con una herramienta o un momento`, f.c5.some((e) => e[1] > 0) && (f.c5[4][1] > 0 || !!f.c5[4][2]));
  igual(`${k}: los tiempos suman 45 y 90`, f.t.map(suma), F.DURACIONES);
  ok(`${k}: 5 tiempos enteros de al menos 3 minutos`, f.t.every((l) => l.length === 5 && l.every((x) => Number.isInteger(x) && x >= 3)));
  ok(`${k}: con 90 ninguna etapa se achica`, f.t[1].every((x, i) => x >= f.t[0][i]), JSON.stringify(f.t));
  mira(k, 'mas', f.mas, 240); mira(k, 'apoyo', f.apoyo, 240); mira(k, 'desafio', f.desafio, 240);
  igual(`${k}: tres niveles`, f.niveles.length, 3);
  f.niveles.forEach((t) => mira(k, 'nivel', t, 170));
}
{
  const usadas = new Set(claves.flatMap((k) => [...FICHAS[k].creen.map((c) => c.f), ...(ADEMAS[k] || [])]));
  ok('las fuentes que se suman son de una ficha y existen', Object.entries(ADEMAS).every(([k, l]) => FICHAS[k] && l.length && l.every((f) => FUENTES[f]) && l.every((f) => F.armarFicha(k, null).fuentes.includes(FUENTES[f].r))));
  igual('no sobra ninguna fuente', Object.keys(FUENTES).filter((k) => !usadas.has(k)), []);
  ok('cada fuente trae cita corta y referencia', Object.values(FUENTES).every((x) => x.c.length > 2 && x.r.length > 25));
  ok('la mayoría de las fuentes dice su año, o que no tiene fecha', Object.values(FUENTES).filter((x) => /\b(19|20)\d\d[a-z]?\b|\(s\. f\.\)/.test(x.r)).length >= Object.keys(FUENTES).length - 5);
}
{ // redacción: sin etiquetas ni restos, sin repetir y con los signos completos
  const malos = textos.filter(([, t]) => /[<>]\/?[a-z]|&\w+;|undefined|\bTODO\b|XXX|\s{2}|\.\.\.|\s[,.;?!]/.test(t));
  igual('sin etiquetas, dobles espacios ni restos', malos, []);
  igual('las preguntas abren y cierran sus signos', textos.filter(([, t]) => (t.match(/¿/g) || []).length !== (t.match(/\?/g) || []).length), []);
  const largos = textos.filter(([d]) => !d.endsWith(' antes')).map(([, t]) => t).filter((t) => t.length > 40); // una misma idea previa sí puede servir a dos secciones
  igual('ninguna frase larga se repite', largos.filter((t, i) => largos.indexOf(t) !== i), []);
  igual('no afirma que sea oficial ni aprobado', textos.filter(([, t]) => /certificad|aprobado por|oficial del mineduc/i.test(t)), []);
}

/* ---------- lo que arma la vista ---------- */
{
  const x = F.armarFicha('enlace', 'ionico');
  igual('una ficha completa', [x.clave, x.oa.id, !!x.oficial, x.cerca.length, x.fuentes.length > 0], ['enlace-ionico', FICHAS['enlace-ionico'].oa, true, 0, true]);
  ok('los otros OA no repiten el principal', !x.otros.some((o) => o.id === x.oa.id));
  const r = F.armarFicha('reacciones', null); igual('una sección sin partes', [r.clave, !!r.f, r.oa.id], ['reacciones', true, '1m-18']);
  const b = F.armarFicha('enlace', 'metalico'); igual('una sección sin ficha no inventa nada', [b.f, b.fuentes, b.hab], [null, [], null]);
  ok('y propone las del mismo OA', b.cerca.length > 0 && b.cerca.every((k) => FICHAS[k]), b.cerca.join());
  const nada = F.armarFicha('nohay', null); igual('una sección sin OA no se cae', [nada.f, nada.oa, nada.oficial, nada.otros.length], [null, null, null, 0]);
  for (const k of claves) for (const dur of F.DURACIONES) {
    const y = F.armarFicha(...F.seccionDe(k)), t = F.textoFicha(y, { nombre: k, nombreDe: (z) => z, dur, nota: 'mi nota' });
    ok(`${k} (${dur}): el texto para copiar está completo`, ['QUÉ SE TRABAJA', 'ANTES CONVIENE SABER', 'LO QUE SUELEN CREER', 'LO VI EN MI CURSO', 'mi nota', 'TRES PREGUNTAS', `${dur} MINUTOS`, 'LOS TRES NIVELES', 'FUENTES'].every((z) => t.includes(z)) && !/undefined|null|\[object/.test(t) && t.includes('Además:') === (dur === 90));
  }
}

/* ---------- notas propias en la clase guardada ---------- */
{
  const existe = (m, s) => `${m}/${s}` === 'enlace/ionico' || `${m}/${s}` === 'reacciones/null', CAT = { ...P.CATALOGO_VACIO, seccionExiste: existe };
  igual('se quedan solo las que valen', P.notasLimpias({ 'enlace-ionico': ' creen que\u202E es un palito ', reacciones: 'ok', 'no-existe': 'x', 'enlace-ionico2': 'x', raro: 5 }, existe), { 'enlace-ionico': 'creen que es un palito', reacciones: 'ok' });
  igual('nada que guardar', [P.notasLimpias(null, existe), P.notasLimpias([], existe), P.notasLimpias({ 'enlace-ionico': '  ' }, existe), P.notasLimpias('x', existe)], [null, null, null, null]);
  ok('una nota larga se corta', P.notasLimpias({ reacciones: 'a'.repeat(5000) }, existe).reacciones.length <= P.LIMITES.nota);
  const base = { formato: P.FORMATO, version: 1, ficha: { titulo: 'Clase' }, aula: { ruta: ['enlace/ionico'] } };
  const sin = P.validarPreset(base, CAT).preset, con = P.validarPreset({ ...base, aula: { ...base.aula, notas: { 'enlace-ionico': '<b>hola</b>' } } }, CAT).preset;
  ok('sin notas, la clase queda igual que antes', !('notas' in sin.aula) && !P.serializarPreset(sin).includes('notas'));
  igual('la nota viaja como texto', con.aula.notas, { 'enlace-ionico': '<b>hola</b>' });
  igual('ida y vuelta por el archivo', P.leerArchivo(P.serializarPreset(con), CAT).preset.aula.notas, con.aula.notas);
  ok('con notas, la huella cambia', P.huella(sin) !== P.huella(con));
  const rara = P.validarPreset({ ...base, aula: { notas: 'hola' } }, CAT); ok('unas notas dañadas no botan la clase', rara.ok && !rara.preset.aula.notas && rara.avisos.some((a) => a.codigo === 'notas'));
}

/* ---------- acceso: tecla, buscador y no mostrar respuestas sin querer ---------- */
{
  const T = (key, x = {}) => ({ key, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, ...x });
  igual('con los atajos de una letra apagados, la O se calla', filtrarTecla(T('o'), 'no'), 'calla');
  igual('con Alt: sola se calla y con Alt funciona', [filtrarTecla(T('o'), 'alt'), filtrarTecla(T('o', { altKey: true, code: 'KeyO' }), 'alt').key], ['calla', 'o']);
  const v = leer('ficha_docente.js'), clase = leer('clase.js');
  ok('la O solo abre la ficha', (clase.match(/k === 'o'/g) || []).length === 1 && /k === 'o'\) \{ app\.paraDocentes\.abrir\(\)/.test(clase));
  ok('no escucha el teclado por su cuenta', !/addEventListener\('key/.test(v));
  ok('proyectando o interrogando, pregunta antes de mostrar', /seProyecta = \(\) => app\.modoId !== 'inicio' && \(app\.ajustes\.docente \|\| app\.interrogar\.activo\)/.test(v) && /seProyecta\(\) \? preguntar\(mostrar\)/.test(v) && /seProyecta\(\) && !permiso\) preguntar\(mostrar\)/.test(v));
  ok('al cerrar no queda nada escondido en la página', /function alCerrar\(\)[\s\S]*?d\.cuerpo\.replaceChildren\(\);/.test(v));
  ok('lo que escribe el docente nunca entra como HTML', !/innerHTML|html:/.test(v));
  ok('está en el buscador, en el menú Clase, en «⋯» y en la Ayuda', /'para-docentes': \(o\) => app\.paraDocentes\.abrir\(o\)/.test(leer('buscador.js')) && /id: 'para-docentes'/.test(leer('indice.js')) && /fila\('Para docentes'/.test(clase) && /op\('Ficha para docentes'/.test(leer('momentos.js')) && /<kbd>O<\/kbd>/.test(leer('plantilla.html')));
}

console.log(mal ? `\n${mal} de ${n} comprobaciones fallaron` : `Fichas para docentes: ${n} comprobaciones en orden (${claves.length} fichas, ${Object.keys(FUENTES).length} fuentes)`);
process.exit(mal ? 1 : 0);
