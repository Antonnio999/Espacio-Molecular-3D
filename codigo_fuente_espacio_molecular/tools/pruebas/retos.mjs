// El motor único de retos (1.7.0): cada reto está completo, el sorteo no repite, los errores se reconocen y lo guardado aguanta datos dañados.
//   node --no-warnings tools/pruebas/retos.mjs
import { REACCIONES, reaccionDe } from '../../src/modos/escenas/pistas_calc.js';
import { FABRICA, VECES_MAX } from '../../src/modos/escenas/reactor_calc.js';
import { mesa, OFRECE } from '../../src/modos/escenas/mesa_calc.js';
import { PIGMENTOS, ANIOS } from '../../src/modos/escenas/pigmentos_calc.js';
import { LUGARES, MUESTRAS } from '../../src/modos/escenas/corrosion_calc.js';
import { QUE, TROZOS, TEMP } from '../../src/modos/escenas/espuma_calc.js';
import { DATOS } from '../../src/modos/escenas/evidencias_calc.js';
import { muestra, gramosDe, MAX_MOL } from '../../src/modos/escenas/mol_balanza_calc.js';
import { TOPE } from '../../src/modos/escenas/completos_calc.js';
import fs from 'node:fs';
import './sin-navegador.mjs';
import * as R from '../../src/retos_calc.js';
import { RETOS_M1 } from '../../src/modos/escenas/retos_m1.js';
import { OAS, HABILIDADES_OA } from '../../src/curriculo.js';
import { estado } from '../../src/modos/escenas/quemador_calc.js';
import { armarFicha, textoFicha } from '../../src/ficha_calc.js';
import { matrazCon, botella, CIERRES, VINAGRE, BICARB, TRAMO } from '../../src/modos/escenas/globo_calc.js';

let mal = 0, n = 0;
const ok = (que, v, extra = '') => { n++; if (!v) { mal++; console.log(`MAL  ${que}${extra !== '' ? `  → ${extra}` : ''}`); } };
const fuente = fs.readFileSync(new URL('../../src/modos/index.js', import.meta.url), 'utf8'), secciones = [];
for (const [bloque, modo] of fuente.matchAll(/\{ id: '(\w+)', grupo:[\s\S]*?(?=\n {2}\{ id:|\n\];)/g)) { const subs = bloque.match(/subs: \[(.*)\]/); if (!subs) secciones.push(modo); else for (const [, s] of subs[1].matchAll(/\{ id: '(\w+)'/g)) secciones.push(`${modo}-${s}`); }
const saber = { oas: OAS.map((o) => o.id), habilidades: (oa) => HABILIDADES_OA[(OAS.find((o) => o.id === oa) || {}).curso] || {}, secciones };
// lo propio de cada escenario: adónde puede llevar «Verlo en la escena» y qué puede haber en la mesa cuando se responde haciendo
const en = (x, [a, b, p]) => x >= a && x <= b && Math.abs((x - a) / p - Math.round((x - a) / p)) < 1e-9;
const prueba = (c) => !c || (!!QUE[c.que] && !!TROZOS[c.trozos] && en(c.temp, TEMP)), una = (l) => l[Math.floor(azar() * l.length)], alguna = () => ({ que: una(Object.keys(QUE)), temp: 5 + 5 * Math.floor(azar() * 8), trozos: una(Object.keys(TROZOS)) });
const SIETE = ['H2O', 'NaCl', 'C', 'Al', 'Fe', 'Cu', 'C12H22O11'], plato = { ver: (x) => x.f.length === 2 && x.f.every((f) => SIETE.includes(f) && !!muestra(f)) && x.f[0] !== x.f[1] && (x.mol ? [0.5, 1, 1.5, 2].includes(x.mol) : x.g.every((g, i) => g > 0 && g <= gramosDe(x.f[i], MAX_MOL) + 0.1)),
  hacer: (v) => { const f = azar() < 0.8 ? [...v.ver.f] : [una(SIETE), una(SIETE)], bien = v.ver.g || f.map((q) => gramosDe(q, v.ver.mol)); return { f, g: f.map((q, i) => (azar() < 0.6 ? bien[i] : gramosDe(q, una([0.5, 1, 2])))), fin: azar() < 0.8 }; } };
const PROPIO = {
  'estequiometria-mol': plato, 'estequiometria-molar': plato,
  'estequiometria-limitante#mas': { ver: (x) => en(x.pan, [1, TOPE.pan, 1]) && en(x.vienesa, [1, TOPE.vienesa, 1]), hacer: (v) => ({ pan: azar() < 0.7 ? v.ver.pan : 1 + Math.floor(azar() * 4), vienesa: azar() < 0.7 ? v.ver.vienesa : 1 + Math.floor(azar() * 12), mol: azar() < 0.8 ? !!v.ver.mol : azar() < 0.5, fin: azar() < 0.8 }) },
  'cotidianas-oxidacion': { ver: (x) => en(x.h, [0, 10, 1]) && en(x.s, [0, 10, 1]) && MUESTRAS.includes(x.muestra), hacer: () => ({ lugar: una(Object.keys(LUGARES)), muestra: azar() < 0.7 ? 'placa' : una(MUESTRAS), fin: azar() < 0.8 }) },
  'cotidianas-rapidez': { ver: (x) => !!x.ahora && prueba(x.ahora) && prueba(x.antes), hacer: (v) => ({ antes: azar() < 0.8 ? { ...(v.ver.antes || alguna()) } : null, ahora: azar() < 0.5 ? v.ver.ahora : alguna(), fin: azar() < 0.8 }) },
  'cotidianas-evidencias': { ver: (x) => !!DATOS[x.caso], hacer: () => ({ caso: una(Object.keys(DATOS)), fin: azar() < 0.8 }) },
  'cotidianas-combustion': { ver: (x) => en(x, [40, 130, 5]), hacer: () => estado(40 + 5 * Math.floor(azar() * 19)) },
  'conservacion-abierto': { ver: (x) => CIERRES.includes(x.cierre) && en(x.vinagre, VINAGRE) && en(x.bicarbonato, BICARB), hacer: (v) => { const m = { ...v.ver, apretado: false, cierre: CIERRES[Math.floor(azar() * 4)], bicarbonato: azar() < 0.6 ? v.ver.bicarbonato : 1 }; return { reaccion: 'bicarbonato', ...m, hecho: azar() < 0.8, e: matrazCon(m) }; } },
  'estequiometria-limitante': { ver: (x) => x.gramos.length > 0 && x.gramos.length <= 5 && x.gramos.every((g) => en(g, TRAMO)), hacer: (v) => ({ activa: Math.floor(azar() * 5), botellas: [1, 2, 3, 4, 5].map((g, i) => ({ g: azar() < 0.5 && v.ver.gramos[i] ? v.ver.gramos[i] : g, hecha: azar() < 0.7, predijo: [null, 'acido', 'justo'][Math.floor(azar() * 3)] })) }) },
  'nomenclatura-fabrica': { ver: (x) => OFRECE.cat.includes(x.cat) && OFRECE.an.includes(x.an) && mesa(x.cat, x.an, x.nC, x.nA).lista, hacer: (v) => ({ cat: azar() < 0.8 ? v.cat : OFRECE.cat[Math.floor(azar() * OFRECE.cat.length)], an: azar() < 0.8 ? v.an : OFRECE.an[Math.floor(azar() * OFRECE.an.length)], nC: Math.floor(azar() * 5), nA: Math.floor(azar() * 5) }) },
  'reacciones': { ver: (x) => REACCIONES.some((r) => r.id === x.id), hacer: (v) => { const id = azar() < 0.8 ? v.id : REACCIONES[Math.floor(azar() * REACCIONES.length)].id, r = reaccionDe(id), coef = [...r.r, ...r.p].map(() => 1 + Math.floor(azar() * 4)); return { fase: ['mirar', 'armar', 'ver'][Math.floor(azar() * 3)], id, coef }; } },
  'estequiometria-proporciones': { ver: (x) => { const f = FABRICA[x.id]; return !!f && [x.a, x.b].every((n, i) => n % f.c[i] === 0 && n / f.c[i] >= 1 && n / f.c[i] <= VECES_MAX); }, hacer: (v) => { const id = azar() < 0.8 ? v.id : 'agua', { c } = FABRICA[id], n = () => 1 + Math.floor(azar() * 6); return { id, a: azar() < 0.5 && v.ver.id === id ? v.ver.a : c[0] * n(), b: azar() < 0.5 && v.ver.id === id ? v.ver.b : c[1] * n() }; } },
  'nomenclatura-pigmentos': { ver: (x) => PIGMENTOS.some((p) => p.id === x.pig) && (x.anios === undefined || ANIOS.includes(x.anios)), hacer: () => ({ pig: PIGMENTOS[Math.floor(azar() * 5)].id, pintado: azar() < 0.7 }) },
};
let s = 7; const azar = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };

/* ---------- cada reto ---------- */
const textos = [];
// una sección puede traer dos juegos: el de su escena y «mas», el de otra de sus vistas
for (const [k, { retos, indicadores }, propio = k] of Object.entries(RETOS_M1).flatMap(([q, x]) => [[q, x], ...(x.mas ? [[q, { retos: x.mas, indicadores: [] }, `${q}#mas`]] : [])])) {
  ok(`${k}: la sección existe`, secciones.includes(k)); ok(`${k}: tres niveles en orden`, retos.map((r) => r.nivel).join() === '1,2,3');
  ok(`${k}: todo indicador declarado tiene su reto`, R.sinReto(indicadores, retos).length === 0);
  const x = armarFicha(...(k.includes('-') ? [k.slice(0, k.indexOf('-')), k.slice(k.indexOf('-') + 1)] : [k, null]));
  ok(`${k}: la ficha trae la tabla de especificaciones`, x.tabla.length === 3 * (RETOS_M1[k].mas ? 2 : 1) && retos.every((r) => textoFicha(x, { nombre: 'X', nombreDe: (q) => q }).includes(r.indicador.t)));
  for (const r of retos) {
    const f = R.fallasDe(r, saber); ok(`${r.id}: completo`, !f.length, f.join(' · ')); ok(`${r.id}: su sección es esta`, r.seccion === k);
    r.variantes.forEach((v, i) => {
      for (const m of r.modosRespuesta) {
        const t = r.enunciado(v, m); textos.push(t); ok(`${r.id} ${i + 1}: enunciado de hasta 230 letras`, t.length <= 230, `${t.length}: ${t}`);
        if (m === 'elegir') {
          const o = r.opciones(v), l = o.map((q) => q.t.length); ok(`${r.id} ${i + 1}: sin «todas las anteriores» ni repetidas`, new Set(o.map((q) => q.t)).size === o.length && !o.some((q) => /todas las|ninguna de las/i.test(q.t)));
          ok(`${r.id} ${i + 1}: la correcta no se delata por larga`, o.find((q) => q.id === 'bien').t.length <= Math.max(...l.filter((_, j) => o[j].id !== 'bien')) * 1.6);
          for (const q of o) ok(`${r.id} ${i + 1}: «${q.t}» se reconoce`, (R.evaluar(r, v, m, q.id).bien) === (q.id === 'bien'));
        }
        if (m === 'explicar') ok(`${r.id} ${i + 1}: la pauta mira lo visto, lo medido y las partículas`, /vio/.test(r.pauta(v)[0]) && /mid/.test(r.pauta(v)[1]) && /partículas/.test(r.pauta(v)[2]));
      }
      const e = R.evaluar(r, v, r.modosRespuesta[0], r.solucion(v, r.modosRespuesta[0]) && r.modosRespuesta[0] !== 'elegir' ? r.solucion(v, r.modosRespuesta[0]) : 'bien'); ok(`${r.id} ${i + 1}: la solución da bien y dice por qué`, e.bien && e.simbolo === '✔' && e.mensaje.length > 20, JSON.stringify(e));
      ok(`${r.id} ${i + 1}: «Verlo en la escena» lleva a algo posible`, PROPIO[propio].ver(v.ver), JSON.stringify(v.ver));
    });
    ok(`${r.id}: quienes aparecen no se repiten`, new Set(r.variantes.map((v) => v.quien.split(' ')[0])).size === r.variantes.length);
  }
  // 200 respuestas al azar: menos del 15 % puede quedar sin diagnóstico
  let otro = 0; const cuales = {};
  for (let i = 0; i < 200; i++) {
    const r = retos[i % 3], v = r.variantes[Math.floor(azar() * r.variantes.length)], ms = r.modosRespuesta.filter((m) => m !== 'explicar'), m = ms[Math.floor(azar() * ms.length)];
    const resp = m === 'hacer' ? PROPIO[propio].hacer(v) : m === 'elegir' ? r.opciones(v)[Math.floor(azar() * r.opciones(v).length)].id : [String(Math.floor(azar() * 25)), `${Math.floor(azar() * 9)},5`, 'no sé', 'dos', '-3', ''][Math.floor(azar() * 14) > 8 ? 1 + Math.floor(azar() * 5) : 0];
    const e = R.evaluar(r, v, m, resp); cuales[e.id] = (cuales[e.id] || 0) + 1; if (e.id === 'otro') otro++;
    ok(`${r.id}: respuesta «${m === 'hacer' ? 'hecho en la mesa' : resp}» dice algo útil`, e.mensaje && (e.bien || (e.pista && e.simbolo === '▲')), JSON.stringify(e));
  }
  ok(`${propio}: menos del 15 % sin diagnóstico`, otro < 30, `${otro} de 200`); console.log(`${propio}: ${otro} de 200 respuestas al azar sin diagnóstico · ${Object.keys(cuales).length} resultados distintos`);
}
ok('N3 del plan: 6 CH₄ con 10 O₂, faltan 2', (() => { const r = RETOS_M1['cotidianas-combustion'].retos[2], v = r.variantes.find((x) => x.n === 6 && x.o === 10); return r.revisar('2', v, 'escribir') === 'bien' && r.revisar('dos', v, 'escribir') === 'bien' && r.revisar('12', v, 'escribir') === 'total'; })());
ok('B1 N3 del plan: con 5,0 g y vinagre de sobra baja 2,6 g', (() => { const r = RETOS_M1['conservacion-abierto'].retos[2], v = r.variantes.find((x) => x.b === 5); return ['2,6', '2,62', '2,6 g'].every((x) => r.revisar(x, v, 'escribir') === 'bien') && r.revisar('5', v, 'escribir') === 'todo' && r.revisar('3', v, 'escribir') === 'de-mas'; })());
ok('D2 N3 del plan: 4,2 g con 2,4 g, limita el ácido y se forman 1,76 g', (() => { const r = RETOS_M1['estequiometria-limitante'].retos[2], v = r.variantes.find((x) => x.b === 4.2 && x.a === 2.4); return v.acido && r.opciones(v).find((o) => o.id === 'bien').t === 'El ácido acético' && r.revisar('1,76', v, 'escribir') === 'bien' && r.revisar('2,2', v, 'escribir') === 'del-que-sobra' && Math.abs(botella(4.2, 2.4).co2 - 1.76) < 0.005; })());
ok('D1 N2 del plan: los gramos de hierro y de cobre con el mismo número de átomos', (() => { const r = RETOS_M1['estequiometria-mol'].retos[1], v = r.variantes[0]; return v.g === 27.9 && v.c === 31.8 && r.revisar('31,8', v, 'escribir') === 'bien' && r.revisar('27,9', v, 'escribir') === 'igual-masa'; })());
ok('D1 N3 del plan: en 250 mL de agua hay unas 8,4 × 10²⁴ moléculas', (() => { const r = RETOS_M1['estequiometria-mol'].retos[2], v = r.variantes.find((x) => x.ml === 250); return v.c === 8.4 && ['8,4', '8,36', '8.4'].every((q) => r.revisar(q, v, 'escribir') === 'bien') && r.revisar('13,9', v, 'escribir') === 'en-mol' && r.revisar('83,6', v, 'escribir') === 'la-potencia'; })());
ok('D5 N1 del plan: con 4 panes y 6 vienesas salen 4 completos', (() => { const r = RETOS_M1['estequiometria-limitante'].mas[0], v = r.variantes[0]; return v.c === 4 && r.revisar('4', v, 'escribir') === 'bien' && r.revisar('8', v, 'escribir') === 'por-el-que-sobra' && r.revisar('2', v, 'escribir') === 'por-vez'; })());
ok('enunciados de dos frases y una pregunta como máximo', textos.every((t) => (t.match(/[.?](\s|$)/g) || []).length <= 3 && (t.match(/¿/g) || []).length <= 1), textos.find((t) => (t.match(/[.?](\s|$)/g) || []).length > 3));

/* ---------- a un reto al que le falta algo, la prueba lo dice ---------- */
const [n1, n2, n3] = RETOS_M1['cotidianas-combustion'].retos;
for (const [que, r] of [['sin OA', { ...n1, oa: '' }], ['OA inventado', { ...n1, oa: '1m-99' }], ['sin indicador', { ...n1, indicador: null }], ['habilidad que no está', { ...n1, habilidad: 'z' }], ['una sola manera', { ...n1, modosRespuesta: ['elegir'] }], ['N2 solo de elegir', { ...n2, modosRespuesta: ['elegir', 'elegir'] }],
  ['N3 sin explicar', { ...n3, modosRespuesta: ['escribir'] }], ['5 variantes', { ...n2, variantes: n2.variantes.slice(0, 5) }], ['una trampa', { ...n2, trampas: n2.trampas.slice(0, 1) }], ['trampa sin pista', { ...n2, trampas: n2.trampas.map((t, i) => (i ? t : { ...t, pista: '' })) }],
  ['dos pistas', { ...n2, pistas: () => ['a', 'b'] }], ['pauta de 2', { ...n3, pauta: () => ['a', 'b'] }], ['lleva a una sección que no existe', { ...n1, lleva: 'nada-nada' }], ['solución que no da bien', { ...n3, solucion: () => '99' }], ['sin porque', { ...n1, porque: '' }]]) ok(`se nota un reto ${que}`, R.fallasDe(r, saber).length > 0);

/* ---------- la plantilla: un reto nuevo se escribe con sus datos y nada más ---------- */
{
  const r = R.escenario('cotidianas-combustion', '1m-17')('prueba', 2, [n2.indicador.t, 346], 'h', 'es', 'Que sirve.', { gente: 20, filas: [1, 2, 3, 4, 5, 6], de: (x) => ({ x }), enunciado: (v) => `${v.quien}: ${v.x}`, opciones: (v) => [`${v.x}`, ['a', 'uno'], ['b', 'otro-mas']], solucion: (v) => String(v.x), revisar: (q, v) => R.numero(q, v.x, [{ valor: 40, id: 'uno' }]), trampas: [['uno', 'Uno', 'M', 'P'], ['otro-mas', 'Dos', 'M', 'P', 'reacciones'], ...R.cifras(3, 'Corto', 'Largo', 'P')], pistas: ['a', 'b', 'c'], porque: 'Porque sí.' });
  ok('sale completo', !R.fallasDe(r, saber).length, R.fallasDe(r, saber).join(' · ')); ok('reparte las personas sin repetir y da la vuelta', r.variantes[0].quien === R.GENTE[20] && r.variantes[1].quien === R.GENTE[0] && new Set(R.GENTE.map((g) => g.split(',')[0])).size === R.GENTE.length);
  ok('sin lleva, la trampa vuelve a su sección', r.trampas[0].lleva === 'cotidianas-combustion' && r.trampas[1].lleva === 'reacciones'); ok('el número dice si falta, sobra o no se lee', ['1', '9', 'hola', '40', '3'].map((q) => r.revisar(q, r.variantes[2], 'escribir')).join() === 'faltan,de-mas,ilegible,uno,bien');
}

/* ---------- sorteo ---------- */
for (const total of [6, 7, 8]) { const L = []; let peor = 0; for (let i = 0; i < 200; i++) { const x = R.sortear(total, L.slice(-4), azar); if (L.slice(-4).includes(x)) peor++; L.push(x); } ok(`${total} variantes: 200 sorteos sin repetir las últimas 4`, peor === 0 && new Set(L).size === total); }
ok('con dos variantes alterna y con una no se cuelga', R.sortear(2, [0], azar) === 1 && R.sortear(1, [0], azar) === 0);
{ const o = [{ t: 'a', id: 'bien' }, { t: 'b' }, { t: 'c' }, { t: 'd' }], pos = [0, 0, 0, 0]; for (let i = 1; i <= 400; i++) pos[R.ordenar(o, i).findIndex((x) => x.id === 'bien')]++; ok('la correcta cae en los cuatro lugares por igual', pos.every((x) => x > 60 && x < 140), pos.join()); ok('mismo orden para la misma semilla', JSON.stringify(R.ordenar(o, 9)) === JSON.stringify(R.ordenar(o, 9))); }

/* ---------- lo que se recuerda: solo nivel y últimas 4 ---------- */
let d = {}; for (let i = 0; i < 9; i++) d = R.anotar(d, 'cotidianas-combustion', 1 + (i % 2), i % 6);
ok('guarda el nivel y las últimas 4, y nada más', JSON.stringify(d) === '{"cotidianas-combustion":{"n":1,"u":[[2,5],[1,0],[2,1],[1,2]]}}', JSON.stringify(d));
ok('por nivel', R.recientesDe(d, 'cotidianas-combustion', 1).join() === '0,2' && R.nivelDe(d, 'cotidianas-combustion') === 1 && R.nivelDe(d, 'otra') === 1);
ok('ida y vuelta', JSON.stringify(R.limpiar(JSON.parse(JSON.stringify(d)))) === JSON.stringify(d));
for (const x of [null, 5, 'x', [], { 'a b': {} }, { 'cotidianas-combustion': 3 }, { 'cotidianas-combustion': { n: 9, u: 'x' } }, { 'cotidianas-combustion': { n: '2', u: [[1], [4, 1], [1, -2], [1, 1.5], [1, 3]] } }, { constructor: { n: 2 } }]) { let r = null; try { r = R.limpiar(x); } catch (e) { ok('dato dañado', false, e.message); } ok(`dato dañado no rompe: ${JSON.stringify(x)}`, r && Object.values(r).every((q) => [1, 2, 3].includes(q.n) && q.u.length <= 4)); }

/* ---------- los 16 Desafíos de siempre caben en este formato ---------- */
const { DESAFIOS } = await import('../../src/modos/desafios.js');
ok('son 16', DESAFIOS.length === 16, DESAFIOS.length);
for (const q of DESAFIOS) { const r = R.deDesafio({ ...q, check: () => ({ ok: true, msg: 'Muy bien.' }) }), m = R.deDesafio({ ...q, check: () => ({ ok: false, msg: 'Falta algo.' }) }); ok(`${q.id}: conserva id, OA y texto`, r.id === q.id && r.oa === q.oa && r.enunciado() === q.d && r.demuestra === q.t && secciones.some((k) => k === r.lleva || k.startsWith(`${r.lleva}-`)), r.lleva); ok(`${q.id}: se revisa igual`, R.evaluar(r, q, 'hacer', {}).bien && R.evaluar(r, q, 'hacer', {}).mensaje === 'Muy bien.' && !R.evaluar(m, q, 'hacer', {}).bien); }

console.log(mal ? `\n${mal} fallas de ${n}` : `Retos: ${n} comprobaciones\n\nTodo bien`);
process.exit(mal ? 1 : 0);
