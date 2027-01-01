// Cola de avisos pasajeros (1.3.0): tiempo mínimo a la vista, alertas primero, repetidos y tope.
//   node --no-warnings tools/pruebas/cola_avisos.mjs
import assert from 'node:assert/strict';
import { crearCola, MINIMO, TOPE } from '../../src/avisos_cola.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const av = (html, nivel = 'info', dura = 5000) => ({ html, nivel, dura });
const ve = (c) => (c.actual() ? c.actual().html : null);

let c = crearCola();
ok(ve(c) === null && !c.pasar(200), 'vacía: nada a la vista');
ok(c.poner(av('A')) && ve(c) === 'A', 'el primero sale de inmediato');
c.pasar(100);
ok(!c.poner(av('B')) && ve(c) === 'A', 'el nuevo no borra a uno recién puesto');
ok(!c.pasar(MINIMO - 200) && ve(c) === 'A', 'antes del mínimo sigue el primero');
ok(c.pasar(200) && ve(c) === 'B', 'cumplido el mínimo pasa al que esperaba');
ok(!c.pasar(4900) && ve(c) === 'B', 'sin nadie esperando dura su tiempo completo');
ok(c.pasar(100) && ve(c) === null, 'y después se va');

c = crearCola(); c.poner(av('A')); c.pasar(MINIMO);
ok(c.poner(av('B')) && ve(c) === 'B' && !c.enEspera().length, 'si el que se ve ya cumplió el mínimo, el nuevo sale al tiro');

c = crearCola(); c.poner(av('A')); c.poner(av('B')); c.poner(av('¡ojo!', 'alerta'));
ok(c.enEspera().join() === '¡ojo!,B', 'la alerta pasa adelante de los que esperan');
c.poner(av('¡ojo 2!', 'alerta'));
ok(c.enEspera().join() === '¡ojo!,¡ojo 2!', 'dos alertas respetan su orden y el tope descarta al que no es alerta');

c = crearCola(); ['A', 'B', 'C', 'D', 'E'].forEach((t) => c.poner(av(t)));
ok(1 + c.enEspera().length === TOPE && c.enEspera().join() === 'D,E', 'tope de 3: quedan los más nuevos');
c.poner(av('D'));
ok(c.enEspera().join() === 'E,D', 'un texto que ya esperaba no se duplica');

c = crearCola(); c.poner(av('A')); c.pasar(1400); c.poner(av('B')); c.poner(av('A', 'ok'));
ok(ve(c) === 'A' && c.actual().nivel === 'ok' && c.actual().queda === 5000 && !c.enEspera().length, 'el repetido reinicia su tiempo y no se encola');
c = crearCola(); c.poner(av('A')); c.poner(av('Z', 'alerta')); c.poner(av('Y', 'alerta')); c.poner(av('B'));
ok(c.enEspera().length === TOPE - 1, 'con puras alertas esperando tampoco pasa del tope');

c = crearCola(); c.poner(av('A')); c.poner(av('B')); c.cerrar();
ok(ve(c) === 'B', 'la × muestra el siguiente');
c.poner(av('C')); c.vaciar();
ok(ve(c) === null && !c.enEspera().length, 'al cambiar de sección se vacía');

// Modo docente: lo que explica espera a «Mostrar respuesta»; lo de seguridad y lo que dice por qué algo no se puede, no
const ex = (html, nivel) => ({ ...av(html, nivel), explica: true });
c = crearCola(); c.retener(true);
ok(!c.poner(ex('Bajó porque salió CO₂')) && ve(c) === null && c.guardados().join() === 'Bajó porque salió CO₂', 'reteniendo, el que explica se guarda');
ok(c.poner(av('Hay una fuga', 'alerta')) && ve(c) === 'Hay una fuga', 'el de seguridad sale igual');
ok(!c.poner(ex('Bajó porque salió CO₂')) && c.guardados().length === 1, 'guardado dos veces, queda una');
c.cerrar();
ok(c.soltar() && ve(c) === 'Bajó porque salió CO₂' && !c.guardados().length, 'al mostrar la respuesta sale lo guardado');
c.pasar(MINIMO);
ok(c.poner(ex('Y el otro')) && ve(c) === 'Y el otro', 'y desde ahí se muestran como siempre');
c = crearCola(); c.retener(true); ['1', '2', '3', '4'].forEach((t) => c.poner(ex(t)));
ok(c.guardados().join() === '2,3,4', 'se guardan los 3 últimos');
c.vaciar(); ok(!c.guardados().length && !c.poner(ex('5')) && ve(c) === null, 'al cambiar de sección se olvidan y sigue reteniendo');
c.retener(false); ok(!c.guardados().length && c.poner(ex('6')) && ve(c) === '6', 'fuera del Modo docente no se guarda nada');
c = crearCola(); c.callar(true);
ok(!c.poner(av('Todo volvió al comienzo')) && c.poner(av('Hay una fuga', 'alerta')), 'mientras un momento usa los controles, solo salen los de seguridad');
c.callar(false); c.cerrar(); ok(c.poner(av('Todo volvió al comienzo')), 'después, todos');
c = crearCola(); ok(c.poner(ex('A')) && !c.soltar(), 'sin nada guardado, soltar no cambia lo que se ve');
// En el celular, al abrir una hoja se despiden los pasajeros: si se borran después, la hoja baja justo cuando se está leyendo
c = crearCola(); c.poner(av('A')); c.poner(av('B')); c.despejar();
ok(ve(c) === null && !c.enEspera().length, 'al abrir una hoja se van los avisos pasajeros, también los que esperan');
c.poner(av('Hay una fuga', 'alerta')); c.poner(av('B')); c.despejar();
ok(ve(c) === 'Hay una fuga' && !c.enEspera().length, 'el de alerta se queda');
c = crearCola(); c.poner(av('A')); c.poner(av('Hay una fuga', 'alerta')); c.despejar();
ok(ve(c) === 'Hay una fuga', 'y si esperaba, pasa adelante');
c = crearCola(); c.retener(true); c.poner(ex('1')); c.despejar();
ok(c.soltar() && ve(c) === '1', 'lo guardado para «Mostrar respuesta» no se pierde');
c = crearCola(); c.despejar(); ok(ve(c) === null, 'sin avisos, no pasa nada');
console.log(`Todo bien (${n} comprobaciones de la cola de avisos)`);
