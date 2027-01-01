// Modo docente 2.0 · datos de los momentos (93 secciones), preguntas aprobadas y reglas de avance.
//   node --no-warnings tools/pruebas/momentos.mjs
import fs from 'node:fs';
import * as C from '../../src/momentos_calc.js';
import { MOMENTOS, SIN_MOMENTOS } from '../../src/momentos_datos.js';
import { BANCO } from '../../src/ticket_datos.js';
import { irPaso, estado, avanzar, total } from '../../src/reproductor_calc.js';

let mal = 0, n = 0;
const ok = (que, si, detalle = '') => { n++; if (!si) { mal++; console.log(`MAL  ${que}${detalle ? ` → ${detalle}` : ''}`); } };
const igual = (que, a, b) => ok(que, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

/* ---------- las 93 secciones ---------- */
// index.js importa las escenas 3D: aquí se lee su texto, donde cada módulo dice sus partes (Inicio tiene dos vistas y no las anota)
const raiz = new URL('../../src/', import.meta.url);
const leer = (f) => fs.readFileSync(new URL(f, raiz), 'utf8');
const indice = leer('modos/index.js').split('export const MODOS')[1];
const secciones = [...indice.matchAll(/\{ id: '(\w+)', grupo:[\s\S]*?(?=\n  \{ id: '\w+', grupo:|\n\];)/g)].flatMap(([bloque, id]) => {
  if (id === 'inicio') return ['inicio-tarjetas', 'inicio-mapa'];
  const subs = /subs: \[([\s\S]*?)\]/.exec(bloque);
  return subs ? [...subs[1].matchAll(/\{ id: '(\w+)'/g)].map((x) => C.claveSeccion(id, x[1])) : [id];
});
igual('93 secciones', secciones.length, 93);
const faltas = C.revisarMomentos(MOMENTOS, SIN_MOMENTOS, secciones);
ok('cada sección tiene sus momentos o un motivo', faltas.length === 0, faltas.join(' · '));
igual('90 con momentos y 3 sin', [Object.keys(MOMENTOS).length, Object.keys(SIN_MOMENTOS).sort().join()], [90, 'desafios,inicio-mapa,inicio-tarjetas']);
igual('357 momentos', Object.values(MOMENTOS).reduce((a, x) => a + x.m.length, 0), 357);
ok('las 90 tienen una pregunta', Object.values(MOMENTOS).every((x) => x.p));
const tipos = Object.values(MOMENTOS).reduce((a, x) => ({ ...a, [x.p.tipo]: (a[x.p.tipo] || 0) + 1 }), {});
igual('por tipo', [tipos.predecir, tipos.observar, tipos.explicar, tipos.repasar], [36, 6, 47, 1]);
{ // la revisión sí encuentra lo que está mal
  const mala = C.revisarMomentos({ a: { m: [{ n: 'x', haz: [] }] }, b: { m: [{ n: 'uno', haz: [] }, { n: 'uno', haz: [] }], p: { en: 4, tipo: 'raro', q: '¿?', r: 'r' } }, z: { m: [] } }, { c: 'no' }, ['a', 'b', 'c', 'd']);
  ok('la revisión encuentra los errores', ['a: debe', 'b: dos', 'b: la pregunta apunta', 'b: tipo', 'c: falta', 'd: sin', 'z: esa'].every((t) => mala.some((x) => x.startsWith(t))), mala.join(' · '));
}

/* ---------- los controles que usan existen en el código ---------- */
const archivos = [...fs.readdirSync(new URL('modos/', raiz)).filter((f) => f.endsWith('.js')).map((f) => `modos/${f}`), ...fs.readdirSync(new URL('modos/escenas/', raiz)).filter((f) => f.endsWith('.js')).map((f) => `modos/escenas/${f}`)];
const codigo = archivos.map(leer).join('\n');
// textos que la app arma con una variable: «Grupo ${g.id}», la escalera del cloro, los botones del átomo
const ARMADOS = { 'Agregar neutrones': 'Agregar ${nombre.toLowerCase()}', 'Agregar protones': 'Agregar ${nombre.toLowerCase()}', 'Quitar electrones': 'Quitar ${nombre.toLowerCase()}', 'Grupo A': 'Grupo ${g.id}', 'Grupo B': 'Grupo ${g.id}', 'Grupo C': 'Grupo ${g.id}', 'Grupo D': 'Grupo ${g.id}' };
const LIBRES = new Set(['−1', '+1', '+7', '1', '2']);
const CON_TEXTO = ['toca', 'elige', 'pon', 'siHay', 'selecciona', 'clic'], OTROS = ['ejemplo', 'suyo', 'tramo', 'paso', 'inicio', 'fin', 'fijar', 'valor', 'gancho'];
for (const [s, x] of Object.entries(MOMENTOS)) x.m.forEach((m, i) => m.haz.forEach(([f, a]) => {
  ok(`${s} ${i + 1}: paso conocido`, CON_TEXTO.includes(f) || OTROS.includes(f), f);
  if (CON_TEXTO.includes(f)) ok(`${s} ${i + 1}: existe «${a}»`, LIBRES.has(a) || [`'${a}'`, `>${a}<`, `\`${a}`, `${ARMADOS[a]}`].some((t) => codigo.includes(t)));
  if (f === 'ejemplo') ok(`${s} ${i + 1}: existe el ejemplo ${a}`, codigo.includes(`'${a}'`) || new RegExp(`\\b${a}: \\{`).test(codigo));
}));

// lo que no tiene botón: la función que la escena deja en app.ganchos
const GANCHOS = new Set([...codigo.matchAll(/app\.ganchos\.(\w+) = /g)].map((m) => m[1]));
for (const [, bloque] of codigo.matchAll(/Object\.assign\(app\.ganchos, \{\n([\s\S]*?)\n\s*\}\);/g)) for (const m of bloque.matchAll(/^\s+(\w+)[:,]/gm)) GANCHOS.add(m[1]);
for (const [s, x] of Object.entries(MOMENTOS)) x.m.forEach((m, i) => m.haz.filter(([f]) => f === 'gancho').forEach(([, a]) => ok(`${s} ${i + 1}: existe el gancho «${a}»`, GANCHOS.has(a))));

/* ---------- ir directo es lo mismo que llegar de a poco ----------
   Un interruptor que mueve un momento lo tienen que fijar todos los de su misma vista (la primera opción que eligen);
   si no, al saltar quedaría como lo dejó el anterior. Se salvan las secciones que parten de nuevo. */
const SE_REPONE = { 'circuitos-casa': '¿Y sin diferencial?', 'experimentos-conveccion': 'Lámpara' }; // cambiar de situación ya lo apaga (casa.js, preparar); tocar «Radiación» arma esa vista de nuevo
for (const [s, x] of Object.entries(MOMENTOS)) {
  if (x.reabrir) continue;
  const vista = (m) => { const e = m.haz.find(([f]) => f === 'elige' || f === 'toca'); return e && ['Experimento', 'Modelo'].includes(e[1]) ? e[1] : m.haz[0][0] === 'elige' ? m.haz[0][1] : ''; };
  const pones = (m) => m.haz.filter(([f]) => f === 'pon').map(([, t]) => t);
  x.m.forEach((m) => pones(m).filter((t) => SE_REPONE[s] !== t).forEach((t) => x.m.forEach((o, k) => {
    if (vista(o) === vista(m)) ok(`${s} ${k + 1}: fija «${t}»`, pones(o).includes(t));
  })));
}

/* ---------- preguntas ---------- */
// las que ya están en las escenas: su id tiene que existir dentro del cierre(app, 'modo/sección', …) de esa sección
for (const [s, x] of Object.entries(MOMENTOS)) {
  const o = C.leerOrigen(x.p.de);
  if (!o) continue;
  if (o.banco === 'ticket') { ok(`${s}: está en el banco del ticket`, BANCO.some((y) => y.id === `${o.oa}-${o.n}`), x.p.de); continue; }
  const clave = s.replace('-', '/');
  const f = archivos.find((a) => leer(a).includes(`cierre(app, '${clave}'`));
  ok(`${s}: tiene preguntas de cierre`, !!f, clave);
  if (f && o.id !== '*') ok(`${s}: existe la pregunta «${o.id}»`, new RegExp(`(id: '${o.id}'|caso\\('${o.id}')`).test(leer(f)));
}
// Anexo 3 de PLAN_1.4.0.md: 22 nuevas y 7 reformuladas, con la redacción exacta que se aprobó
// (la de Litio se cambió al cierre: la escena parte con las piscinas a la vista y la anterior se contestaba sola)
const NUEVAS = {
  libre: [1, 'predecir', 'Vamos a unir hidrógenos a un carbono. ¿Cuántos aceptará? ¿Por qué no más?', 'Cuatro: el carbono comparte sus 4 electrones de valencia y completa 8.'],
  'materia-mezclas': [3, 'predecir', 'Echamos sal al agua y deja de verse. ¿Desapareció? ¿Cómo lo comprobarían?', 'No: sus partículas quedan repartidas entre las del agua. La masa es la misma y, si el agua se evapora, la sal vuelve a verse.'],
  'entorno-universo': [1, 'predecir', 'Si tomamos 100 átomos del universo al azar, ¿cuántos serán de hidrógeno?', 'Unos 92 de cada 100.'],
  'entorno-cuerpo': [2, 'explicar', '¿Por qué el hidrógeno es el átomo que más se repite en el cuerpo?', 'Porque el agua y casi todas las moléculas del cuerpo lo llevan: son 62 de cada 100 átomos.'],
  'entorno-aire': [1, 'predecir', 'Al respirar, ¿qué gas entra en mayor cantidad?', 'Nitrógeno: cerca de 78 de cada 100 moléculas. El oxígeno es cerca de 21.'],
  'entorno-corteza': [1, 'explicar', 'El oxígeno es casi la mitad de la masa de las rocas. ¿Dónde está, si no es gas?', 'Unido al silicio, al aluminio y a otros elementos: ahí no es O₂.'],
  'entorno-chon': [1, 'observar', 'Sigan un carbono y un hidrógeno: ¿cuántos enlaces forma cada uno?', 'El carbono 4 y el hidrógeno 1, en todas las moléculas de la escena.'],
  'entorno-bio': [3, 'observar', '¿Qué elementos se repiten en casi todas estas moléculas?', 'Carbono, hidrógeno y oxígeno; algunas también llevan nitrógeno, fósforo o azufre.'],
  'entorno-litio': [1, 'predecir', 'El sol evaporará el agua de estas piscinas. ¿Qué pasará con el litio disuelto?', 'Se queda en la salmuera: solo se evapora el agua. Por eso el litio pasa de 0,2 % a cerca de 6 %.'],
  'modelos-dalton': [1, 'predecir', 'El CO tiene 16 g de oxígeno por cada 12 g de carbono. ¿Cuántos gramos tendrá el CO₂?', '32 g: el doble exacto. Calza con átomos enteros, que no se parten.'],
  'modelos-thomson': [1, 'predecir', 'Vamos a encender las placas. Si el haz tiene carga negativa, ¿hacia cuál se curvará?', 'Hacia la placa positiva: cargas distintas se atraen.'],
  'modelos-cuantico': [1, 'predecir', 'Si los electrones fueran solo bolitas, ¿cuántas bandas marcarían en la pantalla?', 'Dos. Aparecen muchas franjas: también se comportan como ondas.'],
  'atomo-armar': [2, 'predecir', 'Si le agregamos un protón al carbono, ¿sigue siendo carbono?', 'No: es nitrógeno. El número de protones dice qué elemento es.'],
  'atomo-isotopos': [2, 'explicar', 'Los átomos de cloro tienen masa 35 o 37. ¿Por qué la tabla dice 35,45?', 'Es un promedio: hay cerca de 3 átomos de cloro-35 por cada uno de cloro-37.'],
  'enlace-formacion': [4, 'explicar', 'El neón está junto al cloro y no se unen. ¿Por qué?', 'El neón tiene 8 electrones en su último nivel: es estable sin formar enlaces.'],
  'enlace-octeto': [1, 'predecir', 'El sodio tiene 1 electrón de valencia y el cloro, 7. ¿Cuál perderá uno y cuál ganará uno?', 'El sodio lo pierde y el cloro lo gana: los dos quedan con 8 en su último nivel.'],
  'enlace-prediccion': [1, 'predecir', 'Miren dónde está cada elemento en la tabla: ¿cederán electrones o los compartirán?', 'Metal con no metal: ceden. No metal con no metal: comparten. La barra de electronegatividad lo confirma.'],
  'enlace-metalico': [1, 'predecir', 'Si golpeamos el metal y sus capas se corren, ¿se quebrará o cambiará de forma?', 'Cambia de forma: los iones siguen rodeados de electrones móviles.'],
  'fuerzas-geometria': [5, 'explicar', 'El CO₂ y el agua tienen 3 átomos cada uno. ¿Por qué uno es recto y el otro, angular?', 'El oxígeno del agua tiene 2 pares de electrones libres que también ocupan lugar y repelen a los enlaces.'],
  'fuerzas-puentes': [1, 'predecir', 'Al calentar agua, ¿qué se rompe: los puentes entre moléculas o los enlaces O–H?', 'Los puentes de hidrógeno, que son más débiles. Cada molécula de agua sigue entera.'],
  'fuerzas-dipolo': [1, 'observar', '¿Qué extremo de cada molécula queda frente a su vecina? ¿Por qué?', 'El positivo (δ+) frente al negativo (δ−): cargas distintas se atraen.'],
  'experimentos-llama': [2, 'explicar', 'La llama es la misma. ¿Por qué cada sal da un color distinto?', 'Cada elemento tiene sus propios niveles de energía; sus electrones, al volver, emiten luz de colores propios.'],
};
const REFORMULADAS = {
  'modelos-rutherford': ['Casi todas las partículas atravesaron el oro. ¿Qué nos dice eso del átomo?', 'ticket:8-12#1'],
  'modelos-bohr': ['¿Qué tiene que hacer el electrón para que el átomo emita luz?', 'ticket:8-12#3'],
  'tabla-tabla3d': ['Al bajar en un grupo, ¿los átomos serán más grandes o más chicos?', null],
  'enlace-ionico': ['¿Qué le pasará al electrón del sodio cuando se acerque el cloro?', null],
  'experimentos-electrica': ['Los dos globos tienen carga del mismo signo. ¿Qué harán al acercarlos?', 'ticket:8-8#2'],
  reacciones: ['Después de reaccionar, ¿habrá más átomos, menos o los mismos?', null],
  'nomenclatura-nombres': ['¿Qué nos dice el III en «óxido de hierro(III)»?', 'ticket:1m-19#5'],
};
igual('22 nuevas y 7 reformuladas', [Object.keys(NUEVAS).length, Object.keys(REFORMULADAS).length], [22, 7]);
for (const [s, [en, tipo, q, r]] of Object.entries(NUEVAS)) { const p = MOMENTOS[s].p; igual(`${s}: pregunta aprobada`, [p.en, p.tipo, p.q, p.r], [en, tipo, q, r]); }
for (const [s, [q, de]] of Object.entries(REFORMULADAS)) { const p = MOMENTOS[s].p; igual(`${s}: pregunta reformulada`, [p.q, p.de || null], [q, de]); }
// con la redacción nueva la respuesta tiene que contestar esa pregunta, no completar la frase del ticket
const res = (s, extra) => C.resolverPregunta(MOMENTOS[s].p, { ticket: BANCO, ...extra });
igual('del ticket: respuesta y alternativas', [res('materia-estados').r, res('materia-estados').op.length], ['Se mueven más rápido.', 3]);
igual('reformulada: manda la franja', [res('modelos-bohr').q, res('modelos-bohr').r], [REFORMULADAS['modelos-bohr'][0], 'Salta a un nivel de menor energía.']);
const casos = [{ id: 'leche', q: '¿Hubo reacción?', op: ['Sí', 'No'], ok: 0 }, { id: 'hervir', q: '¿Y al hervir?', op: ['sí', 'no: sigue siendo agua'], ok: 1 }];
igual('la del ejemplo a la vista', [res('cotidianas-evidencias', { cierre: casos, ejemplo: 'leche' }).q, res('cotidianas-evidencias', { cierre: casos, ejemplo: 'hervir' }).r], ['¿Hubo reacción?', 'No: sigue siendo agua.']);
ok('sin la pregunta de cierre no se inventa otra', res('vida-tierra', { cierre: [] }) === null);
ok('la que depende de la escena se marca', res('tabla-propiedades').segun === true && res('tabla-propiedades').r === null);
igual('la de una clase guardada manda y va como texto', C.preguntaDeClase([{ q: '¿<b>x</b>?', op: ['a', 'b'], ok: 1 }], { en: 3 }), { en: 3, tipo: 'clase', q: '¿<b>x</b>?', r: 'b.', op: ['a', 'b'], plana: true });
{ const l = [0, 1, 2].map((k) => ({ q: `¿${k}?`, op: ['a', 'b'], ok: k % 2 })), v = [0, 1, 2, 3].map((k) => C.preguntaDeClase(l, null, k)); ok('con varias preguntas se llega a todas y vuelve a la primera', v.map((x) => x.q).join() === '¿0?,¿1?,¿2?,¿0?' && v.map((x) => x.r).join() === 'a.,b.,a.,a.' && v.every((x) => x.de === 3)); }
ok('sin preguntas de clase: null', C.preguntaDeClase([], { en: 1 }) === null && C.preguntaDeClase(null) === null);

/* ---------- Av Pág y Re Pág ---------- */
igual('de ninguno al primero', C.avanzarMomento({ i: -1, n: 5 }), { hacer: 'ir', i: 0, aviso: 0 });
igual('de uno en uno', C.avanzarMomento({ i: 2, n: 5 }), { hacer: 'ir', i: 3, aviso: 0 });
igual('con una animación andando, la termina', C.avanzarMomento({ i: 2, n: 5, corriendo: true }).hacer, 'completar');
{ // nunca cambia de sección con una sola pulsación
  let e = { i: 4, n: 5, aviso: 0 }, v = C.avanzarMomento(e);
  igual('en el último, avisa', [v.hacer, v.i, v.aviso], ['avisar', 4, 1]);
  igual('la segunda cambia', C.avanzarMomento({ ...e, aviso: v.aviso }).hacer, 'seccion');
  igual('si el aviso era hacia atrás, no cuenta', C.avanzarMomento({ ...e, aviso: -1 }).hacer, 'avisar');
  igual('en el primero, Re Pág avisa', [C.retrocederMomento({ i: 0, n: 5 }).hacer, C.retrocederMomento({ i: 0, n: 5, aviso: -1 }).hacer, C.retrocederMomento({ i: 0, n: 5, aviso: 1 }).hacer], ['avisar', 'seccion', 'avisar']);
  igual('hacia atrás, de uno en uno', C.retrocederMomento({ i: 3, n: 5 }), { hacer: 'ir', i: 2, aviso: 0 });
  igual('sin momentos (Desafíos) también pide dos', [C.avanzarMomento({ n: 0 }).hacer, C.avanzarMomento({ n: 0, aviso: 1 }).hacer], ['avisar', 'seccion']);
}
igual('teclas 1 a 5', ['1', '3', '5', '6', '0', 'a'].map((k) => C.momentoDeTecla(k, 5)), [0, 2, 4, null, null, null]);
igual('la 4 en una sección de 3', C.momentoDeTecla('4', 3), null);

/* ---------- Esc sale de a poco ---------- */
igual('Esc: diálogo, pantalla en pausa, ventana, hoja, pregunta y modo', [{ dialogo: true, pregunta: true }, { negro: true, pregunta: true }, { ventana: true, pregunta: true }, { hoja: true, pregunta: true }, { pregunta: true }, {}].map(C.pasoEsc), ['dialogo', 'negro', 'ventana', 'hoja', 'pregunta', 'modo']);

/* ---------- paradas ---------- */
const clase = [['materia', 'estados'], ['desafios', null], ['enlace', 'ionico']];
igual('dónde va', [C.paradaDe(clase, 'enlace', 'ionico'), C.paradaDe(clase, 'desafios', null), C.paradaDe(clase, 'libre', null)], [2, 1, -1]);
igual('la que sigue', [C.paradaVecina(clase, 0, 1), C.paradaVecina(clase, 2, 1), C.paradaVecina(clase, 0, -1), C.paradaVecina(clase, -1, 1)], [1, -1, -1, 0]);

/* ---------- tramos del reproductor: con las mismas reglas de reproductor_calc.js ---------- */
const P = [{ t: 'a', dur: 2 }, { t: 'b', dur: 3 }, { t: 'c', dur: 4 }], D = P.map((p) => p.dur);
for (let i = 0; i < 3; i++) {
  const r = C.limitesTramo(D, i);
  ok(`tramo ${i + 1}: parte donde deja «ir»`, Math.abs(r.desde - irPaso(P, i).t) < 1e-9);
  const e = estado(P, r.alto, false);
  ok(`tramo ${i + 1}: se detiene en su paso, completo`, e.paso === i && e.k > 0.999, `${e.paso} ${e.k}`);
}
igual('hasta el final', [C.limitesTramo(D, 1, 'fin').alto, C.limitesTramo(D, 0, 99).alto, C.limitesTramo(D, 2).alto], [9, 9, 9]);
ok('de un paso a otro', estado(P, C.limitesTramo(D, 0, 1).alto, false).paso === 1);
igual('con corte', C.limitesTramo(D, 1, 1, 0.5).alto, 3.5);
ok('un tramo al revés no retrocede', C.limitesTramo(D, 2, 0).alto === 9);
{ let t = C.limitesTramo(D, 0).desde, andando = true; while (andando) ({ t, andando } = avanzar(P, t, andando, 0.1)); ok('sin tramo sigue hasta el final, como antes', t === total(P)); }
igual('al entrar, el tramo queda quieto en su inicio', C.pasosDeEntrada([['elige', 'x'], ['tramo', 1, 2], ['fin']]), [['elige', 'x'], ['paso', 1], ['fin']]);
igual('el momento de un ejemplo', [C.momentoDeEjemplo(MOMENTOS['nomenclatura-casa'].m, 'CaO'), C.momentoDeEjemplo(MOMENTOS['vida-traza'].m, 'F'), C.momentoDeEjemplo(MOMENTOS['nomenclatura-casa'].m, 'nada')], [2, 2, -1]);

/* ---------- la clase que exportó la 1.6.0 publicada ----------
   Un paso guardado recuerda el número del momento: si cambia cuántos hay o qué muestra cada uno, la clase del docente abriría otra cosa. */
{
  const clase = JSON.parse(fs.readFileSync(new URL('clase-guardada-1.6.0.json', import.meta.url), 'utf8')), pasos = clase.aula.paradas.filter((p) => p.m);
  ok('la clase de la 1.6.0 apunta a momentos que existen', clase.app === '1.6.0' && pasos.length === 9 && pasos.every((p) => MOMENTOS[C.claveSeccion(...p.s)]?.m[p.m - 1]));
  const c = MOMENTOS['cotidianas-combustion'].m, sentido = [/mucho aire/i, /^con poco aire/i, /muy poco aire/i, /motor/i, /calefactor/i];
  igual('combustión: los mismos 5 momentos de la 1.6.0, en el mismo orden', c.map((m, i) => sentido[i] && sentido[i].test(m.n)), [true, true, true, true, true]);
  // 1.7.0: a estas dos se les agregó un quinto momento, siempre al final
  igual('abierto o cerrado: los 4 de la 1.6.0 en su lugar y uno nuevo al final', MOMENTOS['conservacion-abierto'].m.map((m) => m.n), ['Pesar antes', 'Reaccionan', 'Pesar después', 'Repetir con globo', 'Con el frasco de válvula']);
  // el sándwich de la 1.6.0 pasó a ser un completo: mismo lugar y misma idea
  igual('reactivo limitante: los 4 de la 1.6.0 en su lugar y uno nuevo al final', MOMENTOS['estequiometria-limitante'].m.map((m) => m.n), ['Panes y vienesas', 'Con moléculas', 'En gramos', 'La valla de hierro', 'El globo que deja de crecer']);
}

/* ---------- nombres en dos líneas ---------- */
igual('parte parejo', [C.dosLineas('Se transfiere el electrón'), C.dosLineas('Antes'), C.dosLineas('Se atraen')], [['Se transfiere', 'el electrón'], ['Antes'], ['Se', 'atraen']]);
ok('partir no cambia ningún nombre', Object.values(MOMENTOS).every((x) => x.m.every((m) => C.dosLineas(m.n).join(' ') === m.n)));

/* ---------- las piezas del modo solo se ven dentro del modo ---------- */
const css = fs.readFileSync(new URL('../../src/plantilla.html', import.meta.url), 'utf8');
ok('escondidas fuera del modo, con más fuerza que el display de .doc-b', /\n#app \.doc-ui \{ display: none; \}/.test(css) && /\n#app\.docente:not\(\.en-portada, \.sin-ui\) \.doc-ui:not\(\[hidden\]\) \{ display: flex; \}/.test(css));
ok('sin restos del zoom ni de la presentación antigua', !/--zd|zoom:|\.presentar\b|salirPres|chipDocente|guionOA/.test(css));

/* ---------- letra de sala ---------- */
const g = C.tamLetra(1366), g19 = C.tamLetra(1920), cel = C.tamLetra(390);
ok('1366: momentos 22,5 y pregunta 36', Math.abs(g.momentos - 22.5) < 0.1 && Math.abs(g.pregunta - 36) < 0.1, `${g.momentos} ${g.pregunta}`);
ok('1366: letreros 3D de 22 px o más al redondear', Math.ceil(g.letreros) >= 22, String(g.letreros));
ok('1920: crece con la pantalla', g19.momentos > 31 && g19.pregunta > 50);
igual('celular: mínimos 16, 20 y 22', cel, { momentos: 16, pregunta: 20, letreros: 22 });
ok('los letreros 3D nunca quedan más chicos que fuera del Modo docente (15 px), ni con A−', [320, 390, 844, 1366, 1920].every((w) => C.tamLetra(w, 0.85).letreros > 15));
igual('A− y A+ con tope', [C.otraEscala(1, 1), C.otraEscala(1.3, 1), C.otraEscala(1, -1), C.otraEscala(0.85, -1)], [1.15, 1.3, 0.85, 0.85]);

if (mal) { console.log(`\n${mal} de ${n} fallaron`); process.exit(1); }
console.log(`Todo bien (${n} comprobaciones de los momentos)`);
