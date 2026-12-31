// Presets de clase (Fase 9C): lectura segura, texto plano, preguntas, aula, exportar y catálogo real.
//   node --no-warnings tools/pruebas/presets.mjs
import fs from 'node:fs';
import * as P from '../../src/preset_calc.js';
import { leerCampo, leerCampos } from '../../src/edicion_calc.js';
import { OAS } from '../../src/curriculo.js';
import { MOLECULAS } from '../../src/data/moleculas.js';
import { todos, paresDe, combinarIones } from '../../src/modos/escenas/nomenclatura_calc.js';
import { BANCO, elegirPreguntas } from '../../src/ticket_datos.js';

let bien = 0, mal = 0;
const ok = (c, nombre, detalle = '') => { if (c) bien++; else { mal++; console.log('✗', nombre, detalle); } };
const igual = (a, b, nombre) => ok(a === b, nombre, `\n   esperado: ${JSON.stringify(b)}\n   obtenido: ${JSON.stringify(a)}`);

/* ===== 13. presets: lectura segura ===== */
const CAT = {
  seccionExiste: (m, s) => ['enlace/ionico', 'estequiometria/limitante', 'estequiometria/mol', 'libre/null', 'nomenclatura/fabrica'].includes(`${m}/${s}`),
  oaExiste: (id) => ['1m-20', '1m-19', '8-13', '7r'].includes(id),
  molecula: (id) => ['h2o', 'co2', 'nh3'].includes(id),
  compuesto: (f) => ['NaCl', 'CaO', 'H2SO4'].includes(f),
};
const base = () => ({ formato: 'em3d-preset', version: 1, ficha: { titulo: 'Reactivo limitante con la valla', curso: '1.° medio B', consigna: 'Calculen\ncuánto O₂ falta.', inicio: ['estequiometria', 'limitante'] } });
const val = (o) => P.validarPreset(JSON.parse(JSON.stringify(o)), CAT);
{
  const r1 = val(base()); ok(r1.ok, 'preset mínimo válido', JSON.stringify(r1.errores));
  igual(r1.preset.ficha.consigna, 'Calculen\ncuánto O₂ falta.', 'consigna conserva saltos de línea');
  ok(Object.isFrozen(r1.preset) && Object.isFrozen(r1.preset.ficha), 'preset congelado');
  igual(P.validarPreset(null, CAT).errores[0].codigo, 'raiz', 'null → error raíz');
  igual(val({ ...base(), formato: 'otro' }).errores[0].codigo, 'formato', 'formato ajeno');
  igual(val({ ...base(), version: 2 }).errores[0].codigo, 'version_nueva', 'versión más nueva');
  igual(val({ ...base(), version: '1' }).errores[0].codigo, 'version', 'versión como texto');
  igual(val({ ...base(), ficha: { titulo: '   ' } }).errores[0].codigo, 'vacio', 'título vacío');
  igual(P.leerArchivo('{nope').errores[0].codigo, 'json', 'JSON roto');
  igual(P.leerArchivo('x'.repeat(300000)).errores[0].codigo, 'tamano', 'más de 256 KB');
  { const rb = P.leerArchivo('\uFEFF' + JSON.stringify(base())); ok(rb.ok && rb.preset.ficha.inicio === null && rb.avisos.some((a) => a.codigo === 'seccion'), 'BOM aceptado; sección de inicio desconocida → aviso, no error'); }
  { const rc = P.leerArchivo(JSON.stringify(base()), CAT); ok(rc.ok && rc.preset.ficha.inicio?.join('/') === 'estequiometria/limitante', 'leerArchivo usa el catálogo que recibe'); }
  let prof = {}; let cur = prof; for (let i = 0; i < 20; i++) { cur.a = {}; cur = cur.a; }
  igual(P.leerArchivo(JSON.stringify({ ...base(), x: prof })).errores[0]?.codigo, 'profundidad', 'anidado excesivo');
  const contaminado = P.leerArchivo('{"formato":"em3d-preset","version":1,"__proto__":{"pirata":true},"ficha":{"titulo":"x","constructor":{"prototype":{"malo":1}}}}');
  ok(({}).pirata === undefined && ({}).malo === undefined, '__proto__/constructor no contaminan Object.prototype');
  ok(contaminado.ok, 'preset con claves peligrosas se lee sin ellas');
  const sucio = P.limpiarObjeto(JSON.parse('{"a":{"__proto__":{"x":1},"constructor":2,"b":[{"prototype":3,"c":4}]}}'));
  ok(!Object.keys(sucio.a).includes('__proto__') && !('constructor' in sucio.a) && !('prototype' in sucio.a.b[0]) && sucio.a.b[0].c === 4, 'limpiarObjeto quita claves peligrosas en todos los niveles');
}

/* ===== 14. presets: texto plano ===== */
{
  const p = base(); p.ficha.titulo = '<img src=x onerror=alert(1)> Ácidos\u202E'; p.ficha.consigna = 'Hola\u0000\u200Bmundo';
  const r2 = val(p);
  igual(r2.preset.ficha.titulo, '<img src=x onerror=alert(1)> Ácidos', 'HTML queda como texto literal; se quita bidi');
  igual(r2.preset.ficha.consigna, 'Holamundo', 'se quitan caracteres de control e invisibles');
  igual(P.textoPlano('A\u0301cido', 10), 'Ácido', 'normaliza a NFC');
  igual([...P.textoPlano('😀'.repeat(100), 80)].length, 80, 'corta por caracteres, no por bytes (emoji)');
  const largo = base(); largo.ficha.titulo = 'x'.repeat(200);
  const r3 = val(largo); igual(r3.preset.ficha.titulo.length, 80, 'título cortado a 80'); ok(r3.avisos.some((a) => a.codigo === 'cortado'), 'aviso de título cortado');
}

/* ===== 15. presets: preguntas ===== */
{
  const p = base();
  p.preguntas = { modoTicket: 'agregar', ticket: { '1m-20': [
    { q: '¿Qué reactivo se acaba primero?', op: ['El O₂', 'El Fe', 'Ninguno'], ok: 1, por: 'Se compara mol / coeficiente.' },
    { q: '¿Qué se conserva?', op: ['La masa', 'El volumen'], ok: 'la masa' },
    { q: 'Mala', op: ['a', 'a'], ok: 0 },
    { q: 'Sin correcta', op: ['a', 'b'], ok: 5 },
    { q: '¿Qué reactivo se acaba primero?', op: ['x', 'y'], ok: 0 },
  ], '9-99': [{ q: 'x', op: ['a', 'b'], ok: 0 }] },
  cierre: { 'enlace/ionico': [{ q: '¿Quién cede el electrón?', op: ['Na', 'Cl'], ok: 0 }], 'enlace/inventada': [{ q: 'x', op: ['a', 'b'], ok: 0 }] } };
  const r4 = val(p);
  igual(r4.ok, false, 'errores en preguntas impiden cargar');
  igual(r4.errores.map((e) => e.codigo).sort().join(','), 'correcta,repetida', 'errores: alternativa repetida y correcta inexistente');
  p.preguntas.ticket['1m-20'] = p.preguntas.ticket['1m-20'].filter((q) => q.q !== 'Mala' && q.q !== 'Sin correcta');
  const r5 = val(p);
  ok(r5.ok, 'corregido: válido', JSON.stringify(r5.errores));
  igual(r5.preset.preguntas.ticket['1m-20'].length, 2, 'pregunta duplicada se usa una vez');
  igual(r5.preset.preguntas.ticket['1m-20'][1].ok, 0, 'ok por texto sin tildes ni mayúsculas');
  ok(!('9-99' in r5.preset.preguntas.ticket) && r5.avisos.some((a) => a.codigo === 'oa'), 'OA inexistente → aviso');
  ok('enlace/ionico' in r5.preset.preguntas.cierre && r5.avisos.some((a) => a.codigo === 'seccion'), 'sección inexistente en cierre → aviso');
  const rr = base(); rr.preguntas = { modoTicket: 'reemplazar', ticket: { '8-13': [{ q: '¿Uno?', op: ['a', 'b'], ok: 0 }] } };
  igual(val(rr).errores[0]?.codigo, 'pocas', 'reemplazar exige ≥ 2 preguntas');
  igual(val({ ...base(), preguntas: { ticket: { '8-13': [{ q: '¿Sola?', op: ['única'], ok: 0 }] } } }).errores[0]?.codigo, 'cantidad', 'una sola alternativa no vale');
  { const r7 = val({ ...base(), preguntas: { ticket: { '7r': [{ q: '¿Qué es la materia?', op: ['Lo que ocupa espacio y tiene masa', 'Solo los sólidos'], ok: 0 }], '7x': [{ q: 'x', op: ['a', 'b'], ok: 0 }] } } });
    ok(r7.ok && '7r' in r7.preset.preguntas.ticket && !('7x' in r7.preset.preguntas.ticket) && r7.avisos.some((a) => a.codigo === 'oa'), 'OA 7r de curriculo.js aceptado; 7x → aviso'); }
  const bancoOriginal = Object.freeze([{ id: 'a' }, { id: 'b' }]);
  igual(P.bancoConPreset(bancoOriginal, [{ id: 'c' }], 'agregar').length, 3, 'agregar suma al banco');
  igual(P.bancoConPreset(bancoOriginal, [{ id: 'c' }], 'reemplazar').length, 1, 'reemplazar usa solo el preset');
  igual(P.bancoConPreset(bancoOriginal, [], 'reemplazar').length, 2, 'sin preguntas vuelve al banco');
  ok(bancoOriginal.length === 2, 'el banco original no cambia (capa no destructiva)');
}

/* ===== 16. presets: aula ===== */
{
  const p = base();
  p.aula = { ruta: [['estequiometria', 'mol'], 'estequiometria/limitante', 'estequiometria-limitante', ['fantasma', 'x'], ['libre', null]], docente: { activo: true }, contenido: { libre: ['h2o', 'H2O', 'oro', 'co2', 'h2o'], nomenclatura: ['NaCl', 'Xx9'] } };
  const r6 = val(p);
  igual(r6.preset.aula.ruta.map((s) => s.join('/')).join(' '), 'estequiometria/mol estequiometria/limitante libre/', 'ruta: formas aceptadas, sin repetidas ni inexistentes');
  ok(r6.preset.aula.docente.activo && r6.preset.aula.docente.respuestasOcultas, 'docente activo y respuestas ocultas por omisión');
  igual(r6.preset.aula.contenido.libre.join(','), 'h2o,co2', 'contenido del laboratorio filtrado y sin repetir');
  igual(r6.preset.aula.contenido.nomenclatura.join(','), 'NaCl', 'compuestos filtrados');
  ok(r6.avisos.some((a) => a.codigo === 'repetida'), 'aviso de sección repetida');
  igual(P.seccion('enlace-ionico').join('/'), 'enlace/ionico', 'seccion desde el #hash');
  igual(P.seccion(['libre']).join('/'), 'libre/', 'seccion sin sub');
  igual(P.seccion('../etc'), null, 'seccion rechaza rutas raras');
  igual(P.seccion(['A b', 'c']), null, 'seccion rechaza mayúsculas y espacios');
  ok(val({ ...base(), raro: 1 }).avisos.some((a) => a.codigo === 'campo_desconocido'), 'campo desconocido → aviso, no error');
}

/* ===== 17. exportar ===== */
{
  const r7 = val(base());
  const t1 = P.serializarPreset(r7.preset, { app: '1.1.7', ahora: '2026-12-18T10:42:00' });
  const t2 = P.serializarPreset(r7.preset, { app: '1.1.7', ahora: '2026-12-18T10:42:00' });
  igual(t1, t2, 'serializar es estable');
  ok(t1.endsWith('\n') && t1.startsWith('{\n  "formato": "em3d-preset"'), 'serializar: formato primero y salto final');
  const ida = P.validarPreset(JSON.parse(t1), CAT);
  ok(ida.ok && ida.preset.ficha.titulo === r7.preset.ficha.titulo, 'exportar → importar da lo mismo');
  igual(P.huella(r7.preset), P.huella(ida.preset), 'huella igual tras ida y vuelta');
  ok(/^[0-9a-f]{8}$/.test(P.huella(r7.preset)), 'huella de 8 hexadecimales');
  const otro = val({ ...base(), ficha: { ...base().ficha, titulo: 'Otro' } });
  ok(P.huella(otro.preset) !== P.huella(r7.preset), 'huella cambia con el contenido');
}

/* ===== 18. formato real de la app (Paso 0.4) ===== */
{
  const pr = val({ ...base(), preguntas: { ticket: { '8-13': [{ q: '¿Qué es un enlace?', op: ['Unión', 'Mezcla'], ok: 0, por: 'Une átomos.' }] }, cierre: { 'enlace/ionico': [{ q: '¿Quién cede?', op: ['Na', 'Cl'], ok: 'na' }] } } }).preset;
  const t = P.aPreguntaTicket(pr.preguntas.ticket['8-13'][0], '8-13');
  ok(t.preset === true && t.oa === '8-13' && t.id === 'preset-0' && t.ok === 0 && t.por === 'Une átomos.', 'aPreguntaTicket tiene la forma del banco (id, oa, q, op, ok, por)');
  const c = P.aPreguntaCierre(pr.preguntas.cierre['enlace/ionico'][0]);
  ok(c.preset === true && c.si === 'Correcto.' && /^Todavía no/.test(c.no) && c.ok === 0 && Array.isArray(c.op), 'aPreguntaCierre tiene la forma de cierre() (id, q, op, ok, si, no)');
  const bancoReal = BANCO.filter((p) => p.oa === '8-13');
  const mezcla = P.bancoConPreset(bancoReal, [t], 'agregar');
  ok(mezcla.length === bancoReal.length + 1 && mezcla.at(-1).preset, 'el banco real + preset: una pregunta más');
  ok(BANCO.every((p) => !p.preset) && BANCO.length === 65, 'el banco original queda intacto (65 preguntas, ninguna del preset)');
  // elegirPreguntas acepta el preset como cuarto argumento y no cambia lo que había sin él
  const sin = elegirPreguntas('8-13', 2, 7), con = elegirPreguntas('8-13', 2, 7, null);
  igual(JSON.stringify(sin), JSON.stringify(con), 'elegirPreguntas sin preset da lo mismo que antes');
  const solo = elegirPreguntas('8-13', 2, 7, { preguntas: [t, { ...t, id: 'preset-1', q: '¿Otra?' }], modo: 'reemplazar' });
  ok(solo.length === 2 && solo.every((p) => p.preset), 'reemplazar usa solo las del preset');
  const mix = elegirPreguntas('8-13', 5, 7, { preguntas: [t], modo: 'agregar' });
  ok(mix.some((p) => p.preset) && mix.some((p) => !p.preset), 'agregar mezcla las del preset con las de la app');
  igual(P.claveCierre(['experimentos', 'calor']), 'experimentos/conveccion', 'calor y convección comparten cierre');
  igual(P.claveCierre('estequiometria/mol'), 'estequiometria/mol', 'claveCierre deja las demás');
  // ids estables aunque haya una pregunta repetida al medio (la huella no debe cambiar al volver a leer)
  const dup = val({ ...base(), preguntas: { ticket: { '8-13': [{ q: 'A', op: ['x', 'y'], ok: 0 }, { q: 'A', op: ['x', 'y'], ok: 0 }, { q: 'B', op: ['x', 'y'], ok: 1 }] } } });
  igual(dup.preset.preguntas.ticket['8-13'].map((p) => p.id).join(), 'preset-0,preset-1', 'ids seguidos tras quitar la repetida');
  const otra = P.validarPreset(JSON.parse(P.serializarPreset(dup.preset)), CAT);
  igual(P.huella(otra.preset), P.huella(dup.preset), 'huella estable tras exportar e importar con repetidas');
}

/* ===== 19. catálogo real y vigilancia de las secciones con cierre ===== */
{
  const src = fs.readFileSync(new URL('../../src/modos/index.js', import.meta.url), 'utf8');
  const modos = [...src.matchAll(/^  \{ id: '([a-z0-9]+)', grupo: '[a-z0-9]+'[^\n]*?(?:\n[^\n]*?)*?(?=\n  \{ id: |\n\];)/gm)].map((m) => ({ id: m[1], subs: [...m[0].matchAll(/\{ id: '([a-z0-9]+)', nombre/g)].map((s) => ({ id: s[1] })) }));
  ok(modos.length >= 21 && modos.some((m) => m.id === 'estequiometria' && m.subs.length === 7), 'se leyeron los modos de modos/index.js', String(modos.length));
  const cat = P.catalogoDe({ modos, oas: OAS.map((o) => o.id), moleculas: MOLECULAS.map((m) => m.k), compuestos: todos().map((c) => c.formula) });
  ok(cat.seccionExiste('estequiometria', 'limitante') && cat.seccionExiste('libre', null) && cat.seccionExiste('reacciones', null), 'catálogo: secciones con y sin partes');
  ok(!cat.seccionExiste('libre', 'x') && !cat.seccionExiste('estequiometria', null) && !cat.seccionExiste('inicio', null) && !cat.seccionExiste('fantasma', null), 'catálogo: rechaza partes de más, de menos, la portada y lo inventado');
  const faltan = OAS.flatMap((o) => o.secciones.filter(([m, s]) => !cat.seccionExiste(m, s)).map((x) => `${o.id}:${x.join('/')}`));
  ok(faltan.length === 0, 'todas las secciones de curriculo.js existen en el catálogo', faltan.join(' '));
  ok(OAS.every((o) => cat.oaExiste(o.id)) && cat.oaExiste('7r') && !cat.oaExiste('9-99'), 'catálogo: OA reales (incluido 7r)');
  ok(cat.molecula('h2o') && cat.molecula('glucosa') && !cat.molecula('sacarosa'), 'catálogo: moléculas del Laboratorio libre');
  ok(cat.compuesto('NaCl') && cat.compuesto('Li2O') && !cat.compuesto('Xx9'), 'catálogo: compuestos de Nomenclatura');
  const real = P.validarPreset({ formato: 'em3d-preset', version: 1, ficha: { titulo: 'Real', inicio: 'estequiometria-limitante' }, preguntas: { cierre: { 'experimentos/calor': [{ q: '¿Q?', op: ['a', 'b'], ok: 0 }] } }, aula: { ruta: [['estequiometria', 'mol'], ['libre', null], ['reacciones']] } }, cat);
  ok(real.ok && real.preset.ficha.inicio.join('/') === 'estequiometria/limitante' && real.preset.aula.ruta.length === 3 && real.avisos.length === 0, 'preset con identificadores reales: sin errores ni avisos', JSON.stringify(real.avisos));
  // las secciones con cierre del plan son exactamente las que llaman a cierre(app, 'x/y', …) en las escenas
  const dir = new URL('../../src/modos/escenas/', import.meta.url);
  const enCodigo = new Set();
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.js')) for (const m of fs.readFileSync(new URL(f, dir), 'utf8').matchAll(/\bcierre\(app, '([a-z0-9]+\/[a-z0-9]+)'/g)) enCodigo.add(m[1]);
  igual([...enCodigo].sort().join(' '), [...P.CIERRES].sort().join(' '), 'CIERRES coincide con las escenas que llaman a cierre()');
  ok(P.CIERRES.every((k) => cat.seccionExiste(...k.split('/'))), 'cada sección con cierre existe en el catálogo');
}

/* ===== 20. compuestos de la clase → parejas de «Practicar nombres» ===== */
{
  const pares = paresDe(['NaCl', 'H2SO4', 'Ca(OH)2', 'NaCl', 'Xx9']);
  igual(pares.join(' | '), 'Na1 Cl | H1 SO4 | Ca2 OH', 'paresDe: fórmula → catión y anión, sin repetir ni inventar');
  ok(pares.every((p) => { const [c, a] = p.split(' '); return combinarIones(c, a).c.formula; }), 'cada pareja arma un compuesto');
  const todas = [...new Set(todos().map((c) => c.formula))];
  const con = paresDe(todas);
  ok(con.length > 800 && con.length <= todas.length, 'la mayoría de los compuestos tiene pareja', String(con.length));
}

/* ===== 21. «Editar datos»: lectura de un campo numérico ===== */
{
  const mol = { etiqueta: 'Cantidad', unidad: 'mol', min: 0, max: 3, decimales: 3 };
  const v = (t, c = mol) => leerCampo(t, c);
  igual(v('2,5').valor, 2.5, 'coma decimal');
  igual(v('2.5').valor, 2.5, 'punto decimal');
  igual(v(' 1,25 mol ').valor, 1.25, 'con la unidad correcta y espacios');
  igual(v('0').valor, 0, 'el mínimo vale');
  igual(v('3').valor, 3, 'el máximo vale');
  ok(!v('').ok && !v('   ').ok, 'vacío se rechaza');
  ok(!v('abc').ok && !v('1,2,3').ok && !v('NaN').ok && !v('Infinity').ok, 'no número se rechaza');
  ok(!v('3,001').ok && !v('-0,1').ok && !v('5').ok, 'fuera de rango se rechaza');
  ok(!v('1,2345').ok && /decimal/.test(v('1,2345').mensaje), 'demasiados decimales');
  ok(!v('2 kg').ok && /mol/.test(v('2 kg').mensaje), 'unidad equivocada');
  ok(!v('1.234,5', { ...mol, max: 9999 }).ok && /miles/.test(v('1.234,5', { ...mol, max: 9999 }).mensaje), 'separador de miles ambiguo');
  ok(!v('2 mol', { etiqueta: 'Ceniza', unidad: '', min: 1, max: 5, decimales: 1 }).ok, 'campo sin unidad no admite una');
  igual(v('3,5 %', { etiqueta: 'Ceniza', unidad: '%', min: 1, max: 5, decimales: 1 }).valor, 3.5, 'porcentaje con su unidad');
  igual(v('2 moles', { ...mol, alias: ['moles'] }).valor, 2, 'alias de unidad');
  igual(v('−1', { ...mol, min: -2 }).valor, -1, 'signo menos tipográfico');
  const r = leerCampos({ a: '1', b: 'x' }, [{ id: 'a', etiqueta: 'A', min: 0, max: 2 }, { id: 'b', etiqueta: 'B', min: 0, max: 2 }]);
  ok(!r.ok && r.valores.a === 1 && r.errores.b && !r.errores.a, 'leerCampos informa el error por campo');
}

/* ===== 22. una clase guardada de verdad: la exportó la 1.3.0 publicada (clase-guardada-1.3.0.json) ===== */
{
  const texto = fs.readFileSync(new URL('clase-guardada-1.3.0.json', import.meta.url), 'utf8'), crudo = JSON.parse(texto);
  const src = fs.readFileSync(new URL('../../src/modos/index.js', import.meta.url), 'utf8');
  const existe = (m, s) => src.includes(`{ id: '${m}', grupo:`) && (s === null || src.includes(`{ id: '${s}', nombre`));
  const cat = P.catalogoDe({ modos: [], oas: OAS.map((o) => o.id), moleculas: MOLECULAS.map((m) => m.k), compuestos: todos().map((c) => c.formula) });
  const r = P.leerArchivo(texto, { ...cat, seccionExiste: existe });
  ok(crudo.app === '1.3.0' && crudo.formato === 'em3d-preset' && crudo.version === 1, 'el archivo es de la 1.3.0, formato em3d-preset versión 1');
  ok(r.ok && !r.avisos.length, 'abre sin errores ni avisos', JSON.stringify(r.errores || r.avisos));
  const nucleo = (o) => JSON.stringify({ ficha: o.ficha, preguntas: o.preguntas, aula: o.aula });
  igual(nucleo(r.preset), nucleo(crudo), 'no se pierde nada: ficha, preguntas de ticket y de cierre, ruta, Modo docente y contenido');
  igual(P.huella(r.preset), '39b8473f', 'con la misma huella que tenía en la 1.3.0');
  igual(nucleo(JSON.parse(P.serializarPreset(r.preset))), nucleo(crudo), 'y al volver a exportarla queda igual');
}

/* ===== 23. y otra que exportó la 1.6.0 publicada: con guion de preguntas, secuencia con minutos, una vista exacta y notas ===== */
{
  const texto = fs.readFileSync(new URL('clase-guardada-1.6.0.json', import.meta.url), 'utf8'), crudo = JSON.parse(texto);
  const src = fs.readFileSync(new URL('../../src/modos/index.js', import.meta.url), 'utf8');
  const existe = (m, s) => src.includes(`{ id: '${m}', grupo:`) && (s === null || src.includes(`{ id: '${s}', nombre`));
  const cat = P.catalogoDe({ modos: [], oas: OAS.map((o) => o.id), moleculas: MOLECULAS.map((m) => m.k), compuestos: todos().map((c) => c.formula) });
  const r = P.leerArchivo(texto, { ...cat, seccionExiste: existe });
  ok(crudo.app === '1.6.0' && crudo.formato === 'em3d-preset' && crudo.version === 1, 'el archivo es de la 1.6.0, con el mismo formato versión 1');
  ok(r.ok && !r.avisos.length, 'la clase de la 1.6.0 abre sin errores ni avisos', JSON.stringify(r.errores.length ? r.errores : r.avisos));
  igual(P.serializarPreset(r.preset), texto, 'y vuelve a dar los mismos bytes: no se pierde nada');
  igual(P.huella(r.preset), '1e649681', 'con la misma huella que tenía en la 1.6.0');
  const a = r.preset.aula, g = r.preset.preguntas.guion;
  igual(JSON.stringify([a.paradas.length, a.paradas.reduce((n, p) => n + p.min, 0), a.ruta.length, Object.keys(g.s).length, !!a.notas['cotidianas-combustion']]), '[10,45,5,5,true]', '10 pasos de 45 minutos, sus 5 secciones, el guion y la nota');
}

console.log(`${bien} bien · ${mal} mal · total ${bien + mal}`);
process.exit(mal ? 1 : 0);
