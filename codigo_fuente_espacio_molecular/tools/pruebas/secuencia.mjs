// «Secuencia de clase» (1.6.0): los pasos de las 26 fichas en 45 y 90 minutos, las plantillas, las cuentas, el reloj, «seguir otro día»
// y el formato guardado (sus límites, los archivos de versiones anteriores y lo que se descarta).
//   node --no-warnings tools/pruebas/secuencia.mjs
import fs from 'node:fs';
import * as S from '../../src/secuencia_calc.js';
import * as P from '../../src/preset_calc.js';
import { FICHAS } from '../../src/fichas_docente/index.js';
import { ETAPAS } from '../../src/ficha_calc.js';
import { MOMENTOS } from '../../src/momentos_datos.js';
import { claveSeccion } from '../../src/momentos_calc.js';

let bien = 0, mal = 0;
const ok = (c, n, d = '') => { if (c) bien++; else { mal++; console.log('✗', n, d); } };
const igual = (a, b, n) => ok(JSON.stringify(a) === JSON.stringify(b), n, `\n   esperado: ${JSON.stringify(b)}\n   obtenido: ${JSON.stringify(a)}`);
const CAT = { seccionExiste: (m, s) => !!(MOMENTOS[claveSeccion(m, s)] || FICHAS[[m, s].filter(Boolean).join('-')]), oaExiste: () => true, molecula: () => true, compuesto: () => true };
const crudo = (paradas, aula = {}) => ({ formato: 'em3d-preset', version: 1, ficha: { titulo: 'Mi clase' }, aula: { ...aula, paradas } });
const val = (o) => P.validarPreset(JSON.parse(JSON.stringify(o)), CAT);

/* ===== las 26 fichas, en 45 y 90 minutos ===== */
const claves = Object.keys(FICHAS); igual(claves.length, 26, 'hay 26 fichas');
for (const k of claves) for (const dur of [45, 90]) {
  const l = S.deFicha(k, dur), f = FICHAS[k], M = MOMENTOS[k], n = `${k} (${dur})`;
  igual(l.map((p) => p.t), ETAPAS, `${n}: las cinco etapas en orden`);
  igual(S.totalMin(l), dur, `${n}: suma ${dur}`);
  igual(l.map((p) => p.min), f.t[dur === 45 ? 0 : 1], `${n}: son los minutos de la ficha`);
  ok(l.every((p) => p.s.filter(Boolean).join('-') === k), `${n}: todos los pasos en su sección`);
  ok(l.every((p) => p.m >= 1 && M && p.m <= M.m.length), `${n}: cada paso apunta a un momento que existe`, l.map((p) => p.m).join());
  ok(f.c5.every((e, i) => !e[1] || l[i].m === e[1]), `${n}: y es el que dice la ficha`);
  ok(f.c5.every((e, i) => l[i].nota.startsWith(e[0]) && (e[2] === 'interrogar' ? l[i].itr === true : e[2] ? l[i].h === e[2] : !l[i].h && !l[i].itr)), `${n}: con su texto y su herramienta`);
  const r = val(crudo(l)); ok(r.ok && !r.avisos.length, `${n}: se puede guardar como clase propia sin perder nada`, JSON.stringify(r.errores || r.avisos));
  if (r.ok) ok(l.every((p, i) => ['min', 'tipo', 't', 'm', 'nota', 'itr', 'h'].every((c) => r.preset.aula.paradas[i][c] === p[c])), `${n}: cada dato queda igual`);
  igual(S.leerClaveFicha(S.claveFicha(k, dur)), { clave: k, dur }, `${n}: su nombre va y vuelve`);
}
igual([S.deFicha('nada', 45), S.deFicha(claves[0], 60), S.leerClaveFicha('ficha:nada:45'), S.leerClaveFicha(`ficha:${claves[0]}:60`), S.leerClaveFicha(null)], [null, null, null, null, null], 'lo que no existe no da pasos');

/* ===== plantillas ===== */
igual(S.plantillas().map(([id]) => S.totalMin(S.dePlantilla(id, ['enlace', 'ionico']))), [45, 90, 45], 'las plantillas suman 45, 90 y 45');
for (const [id] of S.plantillas()) { const r = val(crudo(S.dePlantilla(id, ['enlace', 'ionico']))); ok(r.ok && !r.avisos.length && r.preset.aula.paradas.length === 5, `plantilla ${id} se guarda`); }

/* ===== cuentas ===== */
const p = (min, s = ['enlace', 'ionico'], x = {}) => ({ s, min, tipo: 0, ...x });
igual(S.resumen([]), 'Todavía no hay pasos', 'sin pasos');
igual(S.resumen([p(45)]), '1 paso · 45 min', 'un paso');
igual(S.resumen([p(40), p(12)]), '2 pasos · 52 min (7 más que una clase de 45)', 'se pasa de 45');
igual(S.resumen([p(40), p(40)]), '2 pasos · 80 min (10 menos que una clase de 90)', 'le falta para 90');
igual(S.rutaDe([p(1), p(1, ['atomo', 'armar']), p(1)]), [['enlace', 'ionico'], ['atomo', 'armar']], 'la ruta nombra cada sección una vez');
igual([S.esFijo(p(1)), S.esFijo(p(1, undefined, { m: 2 })), S.esFijo(p(1, undefined, { e: 'e1.x.y' })), S.esFijo(null)], [false, true, true, false], 'cuándo un paso dice qué mostrar');
igual(S.mover([1, 2, 3], 0, 1), [2, 1, 3], 'bajar'); igual(S.mover([1, 2, 3], 2, -1), [1, 3, 2], 'subir'); igual(S.mover([1, 2, 3], 0, -1), [1, 2, 3], 'el primero no sube'); igual(S.mover([1, 2, 3], 2, 1), [1, 2, 3], 'el último no baja');

/* ===== el reloj ===== */
{
  const r = S.relojNuevo(3); let t = 1e6; const pasa = (s) => { for (let i = 0; i < s; i++) { t += 1000; S.mirar(r, t); } };
  pasa(30); igual(r.gasto, [0, 0, 0], 'sin partir no cuenta');
  S.andar(r, true, t); pasa(125); igual([S.llevaPaso(r), S.llevaTodo(r)], [2, 2], '2 min 5 s son 2 minutos');
  S.andar(r, false, t); pasa(600); igual(r.gasto[0], 125, 'en pausa no cuenta'); S.andar(r, true, t);
  S.irAPaso(r, 1, t); pasa(60); igual(r.gasto, [125, 60, 0], 'cada paso lleva lo suyo'); igual(S.llevaTodo(r), 3, 'la clase suma los pasos');
  S.irAPaso(r, 0, t); pasa(10); igual(r.gasto, [135, 60, 0], 'al volver a un paso, sigue contando desde donde iba');
  t += 3 * 3600 * 1000; S.mirar(r, t); igual(r.gasto[0], 135 + S.SALTO, 'si el computador se durmió, esas horas no cuentan');
  t -= 5000; S.mirar(r, t); igual(r.gasto[0], 135 + S.SALTO, 'si el reloj del equipo retrocede, no resta');
  S.irAPaso(r, 9, t); igual(r.i, 2, 'no pasa del último'); S.irAPaso(r, -4, t); igual(r.i, 0, 'ni antes del primero');
  igual([S.parte(r, 10) < 1, S.parte(r, 1), S.parte(r, 0)], [true, 1, 0], 'la línea se llena y ahí se queda');
  S.irAPaso(r, 2, t); S.ajustar(r, 2); igual([r.i, r.gasto.length], [1, 2], 'si se quita un paso mientras se da, queda en el último'); S.ajustar(r, 4); igual(r.gasto.length, 4, 'y si se agregan, hay lugar'); igual(r.gasto[3], 0, 'el nuevo parte en cero');
}

/* ===== seguir otro día ===== */
{
  const r = { i: 2, gasto: [300.4, 612.7, 20], anda: true, ult: 5 }, a = S.anotar(null, 'mia', r);
  igual(a, { v: 1, activa: 'mia', m: { mia: { i: 2, gasto: [300, 613, 20] } } }, 'anota el paso y los segundos'); igual(S.leerLibro(JSON.parse(JSON.stringify(a))), a, 'sobrevive a cerrar la app');
  igual(S.anotar(a, 'mia', r, false).activa, null, 'al salir del Modo docente ya no está activa, pero se recuerda');
  let l = a; for (const k of claves) l = S.anotar(l, S.claveFicha(k, 45), r); ok(Object.keys(l.m).length === 12 && Object.keys(l.m).pop() === S.claveFicha(claves.at(-1), 45), 'recuerda las 12 últimas, la más nueva al final');
  l = S.anotar(l, Object.keys(l.m)[3], r); igual(Object.keys(l.m).length, 12, 'volver a una no agranda la lista');
  for (const x of [null, 5, 'x', [], { m: 3 }, { m: { mia: null } }, { m: { mia: { i: 5, gasto: [1] } } }, { m: { mia: { i: 0, gasto: [-1] } } }, { m: { mia: { i: 0, gasto: ['1'] } } }, { m: { otra: { i: 0, gasto: [1] } } }, { activa: 'mia', m: {} }, { m: { mia: { i: 0.5, gasto: [1, 2] } } }]) igual(S.leerLibro(x), { v: 1, activa: null, m: {} }, `dañado: ${JSON.stringify(x)}`);
}

/* ===== el archivo de la clase ===== */
{
  const L = P.LIMITES, uno = (x) => { const r = val(crudo([{ s: 'enlace/ionico', min: 10, ...x }])); return r.ok ? r.preset.aula.paradas?.[0] : null; }, a = (s) => (Array.isArray(s) ? s.filter(Boolean).join('/') : s);
  const s = ['enlace', 'ionico'], q = (x) => uno({ s, ...x });
  igual(a(q({}).s), 'enlace/ionico', 'un paso mínimo'); igual([q({ min: 0 })?.min >= 1, q({ min: 9999 })?.min <= L.minutos, Number.isInteger(q({ min: 7.6 })?.min)], [true, true, true], 'los minutos quedan entre 1 y el máximo');
  ok((q({ t: 'x'.repeat(500) }).t || '').length <= L.tituloPaso && (q({ nota: 'x'.repeat(5000) }).nota || '').length <= L.notaPaso, 'los textos largos se recortan');
  ok(!q({ e: 'x'.repeat(L.enlace + 1) }).e && !q({ e: 'javascript:alert(1)' }).e, 'un enlace que no es de la app se descarta');
  igual(q({ e: 'e1.enlace-ionico.a' }).e, 'e1.enlace-ionico.a', 'una vista exacta se conserva'); ok(!q({ h: 'borrar' }).h && q({ h: 'ticket' }).h === 'ticket', 'solo las herramientas que existen');
  const r = val(crudo([{ s, min: 5 }, { s: ['no', 'existe'], min: 5 }, 'basura', null, { s, min: 5 }])); ok(r.ok && r.preset.aula.paradas.length === 2 && r.avisos.length, 'lo que no existe se salta y se avisa');
  ok(val(crudo(Array(L.paradas + 9).fill({ s, min: 5 }))).preset.aula.paradas.length === L.paradas, `hasta ${L.paradas} pasos`);
  const viejo = val({ formato: 'em3d-preset', version: 1, ficha: { titulo: 'Vieja' }, aula: { ruta: [s] } }); ok(viejo.ok && !('paradas' in viejo.preset.aula), 'una clase de la 1.4 o 1.5 se lee igual y no gana campos');
  igual(P.huella(viejo.preset), P.huella(val({ formato: 'em3d-preset', version: 1, ficha: { titulo: 'Vieja' }, aula: { ruta: [s], paradas: [] } }).preset), 'y su huella no cambia');
  const nueva = val(crudo([{ s, min: 5 }, { s: ['atomo', 'armar'], min: 5 }, { s, min: 5 }])).preset; igual(nueva.aula.ruta.map(a), ['enlace/ionico', 'atomo/armar'], 'las versiones anteriores reciben la ruta'); igual(nueva.version, 1, 'el archivo sigue siendo versión 1');
}

/* ===== la clase que exportó la 1.6.0 publicada (clase-guardada-1.6.0.json) ===== */
{
  const crudo16 = JSON.parse(fs.readFileSync(new URL('clase-guardada-1.6.0.json', import.meta.url), 'utf8')), r = val(crudo16), l = r.ok ? r.preset.aula.paradas : [];
  ok(crudo16.app === '1.6.0' && r.ok && !r.avisos.length, 'la secuencia de la 1.6.0 abre sin avisos', JSON.stringify(r.errores.length ? r.errores : r.avisos));
  igual(l, crudo16.aula.paradas, 'sus 10 pasos quedan iguales: sección, minutos, momento, vista exacta, notas y herramientas');
  ok(l.every((p) => p.e || p.m <= MOMENTOS[claveSeccion(...p.s)].m.length), 'cada paso apunta a un momento que todavía existe');
  igual([S.totalMin(l), S.rutaDe(l).length, S.resumen(l)], [45, 5, '10 pasos · 45 min'], 'suma 45 minutos y pasa por 5 secciones');
}
console.log(`secuencia: ${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
