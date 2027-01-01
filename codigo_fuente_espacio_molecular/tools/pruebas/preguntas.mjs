// Preguntas del Modo docente (1.6.0): el banco ampliado, los guiones propios y sus archivos.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import * as C from '../../src/preguntas_calc.js';
import { PREGUNTAS } from '../../src/preguntas/banco.js';
import { MOMENTOS } from '../../src/momentos_datos.js';
import { resolverPregunta } from '../../src/momentos_calc.js';
import { BANCO } from '../../src/ticket_datos.js';
import { validarPreset, serializarPreset, leerArchivo, huella } from '../../src/preset_calc.js';

let bien = 0, mal = 0;
const comprobar = (ok, t, x = '') => { if (ok) bien++; else { mal++; console.log('✗', t, x); } };
const existe = (k) => !!MOMENTOS[k];

/* ---------- el banco ---------- */
const errores = C.revisarBanco(PREGUNTAS, Object.keys(MOMENTOS));
comprobar(!errores.length, 'el banco cubre todas las secciones y está completo', errores.slice(0, 8).join(' | '));
const todas = Object.entries(PREGUNTAS).flatMap(([k, l]) => C.deBanco(k, l).map((x) => ({ k, ...x })));
comprobar(todas.length >= 4 * Object.keys(MOMENTOS).length, 'hay al menos 4 preguntas nuevas por sección', todas.length);
for (const [t] of C.TIPOS) comprobar(todas.filter((x) => x.t === t).length >= 30, `hay variedad de «${t}»`);
{ // la correcta no está siempre en el mismo lugar y sigue siendo la correcta
  const al = todas.filter((x) => x.t === 'alternativas'), veces = [0, 0, 0];
  for (const x of al) { veces[x.ok]++; const o = PREGUNTAS[x.k][+x.id.slice(1) - 1]; comprobar(x.op[x.ok] === o.op[o.ok] && [...x.op].sort().join() === [...o.op].sort().join(), `${x.k} ${x.id}: al cambiar de lugar las alternativas se conserva la correcta`); }
  comprobar(Math.min(...veces) > al.length * 0.2, 'la correcta se reparte entre A, B y C', veces.join('/'));
  comprobar(JSON.stringify(C.deBanco('libre', PREGUNTAS.libre)) === JSON.stringify(C.deBanco('libre', PREGUNTAS.libre)), 'y siempre queda en el mismo lugar');
}
{ // la de siempre se puede editar: pasa a texto sin perder nada
  comprobar(C.sinEtiquetas('El CO<sub>2</sub> y el Na<sup>+</sup> &amp; <b>más</b>') === 'El CO₂ y el Na⁺ & más', 'las fórmulas pasan a texto');
  for (const [k, m] of Object.entries(MOMENTOS)) { const q = resolverPregunta(m.p, { ticket: BANCO }); if (!q) continue; const x = C.deApp(q), v = C.validarPregunta({ ...x, r: x.r || '' }); comprobar(v.ok && !/[<>]/.test(x.q + x.r), `${k}: la pregunta de siempre se puede editar`, v.error); if (q.op) comprobar(C.aProyectar({ ...x, r: x.r }).r.toLowerCase().includes(x.op[x.ok].toLowerCase()), `${k}: conserva la correcta`); }
}

/* ---------- la lista de una sección ---------- */
const base = [{ id: 'app', t: 'abierta', e: 'explorar', q: '¿La de siempre?', r: 'Sí.' }, ...C.deBanco('libre', PREGUNTAS.libre)];
const ids = (l) => l.map((x) => x.id).join(' ');
comprobar(ids(C.listaDe(base)) === 'app b1 b2 b3 b4' && C.listaDe(base).every((x) => x.on && !x.propia && !x.editada), 'sin guion: la de siempre primero y después el banco');
comprobar(C.guardable(base, C.entradasDe(base)) === null, 'si no cambió nada, no se guarda nada');
let e = C.entradasDe(base);
e = C.mover(e, 'b2', -1); comprobar(ids(e) === 'app b2 b1 b3 b4', 'subir una'); e = C.mover(e, 'b2', 1); comprobar(ids(e) === 'app b1 b2 b3 b4', 'bajarla la deja igual');
comprobar(ids(C.mover(e, 'app', -1)) === ids(e) && ids(C.mover(e, 'b4', 1)) === ids(e), 'en las puntas no se mueve');
comprobar(ids(C.mover(e, 'b4', -1, ['b1', 'b4'])) === 'app b4 b1 b2 b3', 'con un filtro, salta lo que no se ve');
e = C.mostrar(e, 'b3', false); comprobar(C.listaDe(base, C.guardable(base, e)).find((x) => x.id === 'b3').on === false, 'esconder una del guion');
e = C.mostrar(e, 'b3', true); comprobar(C.guardable(base, e) === null, 'mostrarla otra vez deja todo como estaba');
const nueva = C.validarPregunta({ t: 'abierta', q: '  ¿Qué   pasaría si…? ', r: 'Se conversa.' }).x;
e = C.editar(e, 'b1', nueva); let v = C.listaDe(base, C.guardable(base, e)).find((x) => x.id === 'b1');
comprobar(v.editada && v.q === '¿Qué pasaría si…?' && !v.propia, 'editar una de la app');
e = C.restaurar(e, 'b1'); comprobar(C.listaDe(base, e).find((x) => x.id === 'b1').q === base[1].q && C.guardable(base, e) === null, 'volver a la original');
comprobar(ids(C.quitar(e, 'b1')) === ids(e), 'las de la app no se eliminan: solo se esconden');
{ // cuarenta y más en el mismo modelo
  const tipos = C.TIPOS.map(([t]) => t); let l = C.entradasDe(base);
  for (let i = 0; i < 45; i++) { const p = C.validarPregunta({ t: tipos[i % 4], q: `Pregunta propia ${i + 1}`, op: ['Una', 'Dos', 'Tres'], ok: i % 3, v: i % 2 === 0, r: `Respuesta ${i + 1}` }); const r = C.agregar(l, p.x); l = r.entradas; }
  const g = JSON.parse(JSON.stringify(C.guardable(base, l))), x = C.listaDe(base, g);
  comprobar(x.length === 50 && x.filter((y) => y.propia).length === 45 && new Set(x.map((y) => y.id)).size === 50, '45 preguntas propias en la misma escena, cada una con su lugar');
  l = C.quitar(l, 'm7'); comprobar(C.agregar(l, nueva).id === 'm46' && l.length === 49, 'al eliminar una no se repite su nombre');
  for (let i = 0; i < 49; i++) l = C.mover(l, 'm45', -1); comprobar(l[0].id === 'm45', 'la última puede llegar a ser la primera');
  comprobar(C.filtrar(x, { tipo: 'vf' }).every((y) => y.t === 'vf') && C.filtrar(x, { cuales: 'mias' }).length === 45 && C.filtrar(x, { texto: 'propia 12' }).length === 1, 'filtrar por tipo, por propias y por texto');
  comprobar(C.filtrar(x, { texto: 'respuesta 12' }).length === 0, 'la búsqueda no mira las respuestas esperadas');
  comprobar(C.filtrar(x, { texto: 'OXIGENO' }).length > 0, 'la búsqueda no distingue tildes ni mayúsculas');
  let lleno = l; for (let i = 0; i < 400; i++) lleno = C.agregar(lleno, nueva).entradas; comprobar(lleno.length === C.LIMITES.porSeccion && C.agregar(lleno, nueva).id === null, 'hay un tope alto y al llegar avisa');
}
comprobar(ids(C.listaDe([...base, { id: 'b5', t: 'abierta', q: '¿Nueva?', r: 'x' }], [{ id: 'b2' }, { id: 'app', off: true }, { id: 'b99' }])) === 'b2 app b1 b3 b4 b5', 'un guion de antes recibe las preguntas nuevas al final y olvida las que ya no existen');

/* ---------- escribir ---------- */
const V = C.validarPregunta;
comprobar(!V({ q: '   ' }).ok && !V(null).ok && V({ q: '   ' }).campo === 'q', 'sin enunciado no se guarda');
comprobar(V({ t: 'alternativas', q: '¿?', op: ['a'], ok: 0 }).campo === 'op' && V({ t: 'alternativas', q: '¿?', op: ['Á', 'a'], ok: 0 }).campo === 'op', 'alternativas: al menos dos y distintas');
comprobar(V({ t: 'alternativas', q: '¿?', op: ['a', '', 'c'], ok: 1 }).campo === 'ok', 'la correcta no puede estar vacía');
{ const r = V({ t: 'alternativas', q: '¿?', op: ['a', '', 'c'], ok: 2 }); comprobar(r.ok && r.x.op.join() === 'a,c' && r.x.ok === 1, 'una alternativa vacía se salta y la correcta se conserva'); }
comprobar(V({ t: 'rara', q: 'x' }).x.t === 'abierta' && V({ t: 'vf', q: 'x', v: 'sí' }).x.v === false, 'un tipo desconocido queda como abierta');
comprobar([...V({ q: 'x'.repeat(900) }).x.q].length === C.LIMITES.pregunta, 'los textos se cortan en su tope');

/* ---------- proyectar ---------- */
{ const f = C.aProyectar({ id: 'm1', t: 'vf', q: 'x', v: false, r: 'Porque no.' }), a = C.aProyectar({ id: 'm2', t: 'alternativas', q: 'x', op: ['uno', 'dos'], ok: 1 }), o = C.aProyectar({ id: 'm3', t: 'abierta', q: 'x' });
  comprobar(f.r === 'Falso. Porque no.' && f.conOp && f.ok === 1, 'verdadero o falso'); comprobar(a.r === 'Dos.' && !a.conOp, 'alternativas: se muestran al pedirlas'); comprobar(/se conversa/.test(o.r) && !o.op, 'abierta sin respuesta escrita');
  comprobar([f, a, o].every((x) => x.plana), 'todo lo del guion se escribe como texto plano'); }

/* ---------- guiones ---------- */
let libro = C.libroNuevo(); const g1 = C.guionNuevo(libro, 'Primero medio A', { libre: [{ id: 'm1', x: nueva }] }); libro.l.push(g1);
const g2 = C.guionNuevo(libro, 'primero MEDIO a'); libro.l.push(g2); libro.activo = 'g2';
comprobar(g1.id === 'g1' && g2.id === 'g2' && g2.nombre === 'primero MEDIO a (2)', 'dos guiones no quedan con el mismo nombre');
comprobar(JSON.stringify(C.libroLimpio(JSON.parse(JSON.stringify(libro)), existe)) === JSON.stringify(libro), 'lo guardado se lee igual');
for (const x of [null, 5, 'x', [], {}, { l: 4 }, { l: [null, 3, { id: 'x' }], activo: 'g9' }]) comprobar(C.libroLimpio(x, existe).activo === null, 'algo guardado que no se entiende no rompe la app');
comprobar(C.libroLimpio({ l: [{ id: 'g1', nombre: 'A', s: { libre: [{ id: 'm1' }, { id: 'b1', off: true }], nada: [] } }] }, existe).l[0].s.libre.length === 1, 'se salva lo que está bien');

/* ---------- archivos ---------- */
const t1 = C.serializarGuion(g1, { app: '1.5.0', ahora: '2026-12-30T10:00:00' }), vuelta = C.leerGuion(t1, existe);
comprobar(vuelta.ok && vuelta.guion.nombre === g1.nombre && JSON.stringify(vuelta.guion.s) === JSON.stringify(g1.s) && !vuelta.avisos.length, 'guardar en un archivo y abrirlo deja lo mismo', vuelta.error);
comprobar(C.serializarGuion({ ...vuelta.guion, id: 'g7' }, { app: '1.5.0', ahora: '2026-12-30T10:00:00' }) === t1, 'y vuelve a dar los mismos bytes');
const con = (s, mas = {}) => JSON.stringify({ formato: C.FORMATO, version: 1, nombre: 'x', s, ...mas });
for (const [t, x] of [['vacío', ''], ['cortado', t1.slice(0, 80)], ['otra cosa', '[1,2]'], ['de otro programa', '{"formato":"otro","version":1}'], ['sin versión', JSON.stringify({ formato: C.FORMATO, s: {} })], ['de una versión futura', con({}, { version: 9 })], ['sin preguntas', con({})], ['gigante', 'x'.repeat(C.LIMITES.bytes + 1)], ['muy anidado', '{"formato":"em3d-preguntas","version":1,"s":' + '['.repeat(60) + ']'.repeat(60) + '}']]) { const r = C.leerGuion(x, existe); comprobar(!r.ok && r.error.length > 10, `archivo ${t}: se rechaza con un aviso claro`); }
comprobar(/clase guardada/.test(C.leerGuion('{"formato":"em3d-preset","version":1}', existe).error), 'si es una clase guardada, dice dónde abrirla');
{ // un archivo con trampas: el texto queda como texto y lo raro no entra
  const r = C.leerGuion(`{"formato":"em3d-preguntas","version":1,"nombre":"<img src=x onerror=alert(1)>","__proto__":{"mala":1},"s":{"libre":[{"id":"m1","x":{"t":"abierta","q":"<script>alert(1)</script>\\u202Ehola","__proto__":{"mala":1}}},{"id":"m1","x":{"q":"repetida"}},{"id":"../x","x":{"q":"x"}},{"id":"m2","x":{"t":"alternativas","q":"x","op":["a"]}}],"__proto__":[],"no-existe":[{"id":"b1"}]}}`, existe);
  comprobar(r.ok && r.guion.s.libre.length === 1 && r.guion.s.libre[0].x.q === '<script>alert(1)</script>hola' && r.avisos.length === 2, 'solo entra lo válido, y avisa lo que dejó fuera', JSON.stringify(r.avisos));
  comprobar(({}).mala === undefined && C.aProyectar({ id: 'm1', ...r.guion.s.libre[0].x }).plana, 'sin claves peligrosas y siempre como texto');
}

/* ---------- con la clase guardada ---------- */
{
  const cat = { seccionExiste: (m, s) => existe([m, s].filter(Boolean).join('-')), oaExiste: () => true, molecula: () => true, compuesto: () => true };
  const p = { formato: 'em3d-preset', version: 1, ficha: { titulo: 'Clase' }, preguntas: { guion: { nombre: 'Mías', s: g1.s } } };
  const r = validarPreset(p, cat), sin = validarPreset({ ...p, preguntas: {} }, cat);
  comprobar(r.ok && r.preset.preguntas.guion.nombre === 'Mías' && r.preset.preguntas.guion.s.libre[0].x.q === nueva.q, 'la clase guardada puede llevar el guion');
  comprobar(!('guion' in sin.preset.preguntas), 'una clase sin guion queda como antes (su huella no cambia)');
  const v2 = leerArchivo(serializarPreset(r.preset), cat); comprobar(v2.ok && huella(v2.preset) === huella(r.preset), 'y va y vuelve en el archivo de la clase');
  const roto = validarPreset({ ...p, preguntas: { guion: { s: 'x' } } }, cat); comprobar(roto.ok && !roto.preset.preguntas.guion, 'un guion dañado no impide abrir la clase');
}

/* ---------- lo que guardó la 1.6.0 ----------
   Un guion nombra las preguntas del banco por su lugar (b1, b2…): agregar una en medio cambiaría cuál es cuál. Las nuevas van siempre al final. */
{
  const CUATRO = 4, DESPUES = ['nomenclatura-pigmentos'], /* secciones que nacieron después de la 1.6.0 */ claves = Object.keys(PREGUNTAS).filter((k) => !DESPUES.includes(k)).sort(), huella4 = createHash('sha256').update(claves.map((k) => [k, ...PREGUNTAS[k].slice(0, CUATRO).map((x) => x.q)].join('|')).join('\n')).digest('hex').slice(0, 16);
  comprobar(claves.length === 89 && huella4 === '5961ea0d2161f019', 'las 356 preguntas de la 1.6.0 siguen siendo b1 a b4, con el mismo enunciado y en el mismo orden', `${claves.length} ${huella4}`);
  const conOtra = (i) => createHash('sha256').update(claves.map((k) => { const l = PREGUNTAS[k].map((x) => x.q); if (k === 'cotidianas-combustion') l.splice(i, 0, '¿Otra?'); return [k, ...l.slice(0, CUATRO)].join('|'); }).join('\n')).digest('hex').slice(0, 16);
  comprobar(conOtra(2) !== huella4 && conOtra(4) === huella4, 'poner una en medio hace fallar esta prueba; ponerla al final, no');
  const t = fs.readFileSync(new URL('guion-1.6.0.json', import.meta.url), 'utf8'), crudo = JSON.parse(t), r = C.leerGuion(t, existe);
  comprobar(crudo.app === '1.6.0' && r.ok && !r.avisos.length, 'el guion exportado por la 1.6.0 abre sin avisos', r.error || JSON.stringify(r.avisos));
  comprobar(C.serializarGuion(r.guion, { app: crudo.app, ahora: crudo.creado }) === t, 'y vuelve a dar los mismos bytes');
  for (const [k, guardado] of Object.entries(r.guion.s)) {
    const b = [{ id: 'app', t: 'abierta', q: '¿La de siempre?', r: 'Sí.' }, ...C.deBanco(k, PREGUNTAS[k])], l = C.listaDe(b, guardado), n = guardado.length;
    comprobar(l.slice(0, n).map((x) => x.id).join() === guardado.map((x) => x.id).join(), `${k}: el orden que eligió el docente queda igual`);
    comprobar(l.slice(n).every((x) => x.on && !x.propia && +x.id.slice(1) > CUATRO), `${k}: lo nuevo de la app llega al final`);
    comprobar(guardado.every((x) => { const y = l.find((z) => z.id === x.id); return y.on === !x.off && (!x.x || y.q === x.x.q); }), `${k}: lo escrito y lo escondido se respetan`);
  }
}
console.log(`preguntas: ${bien} bien · ${mal} mal · ${todas.length} preguntas en el banco, más las ${Object.keys(MOMENTOS).length} de siempre`);
assert.equal(mal, 0);
