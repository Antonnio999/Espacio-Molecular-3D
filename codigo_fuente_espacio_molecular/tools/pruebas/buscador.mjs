// Buscador de la pantalla de inicio: sin tildes y tolerante a errores de tecleo.
//   node --no-warnings tools/pruebas/buscador.mjs
import { buscarOA, distancia } from '../../src/curriculo.js';

let mal = 0;
const ids = (q, curso) => buscarOA(q, curso).map(o => o.id);
const comprobar = (nombre, ok, detalle = '') => { if (!ok) mal++; console.log(`${ok ? 'bien' : 'MAL '} ${nombre}${ok ? '' : ` → ${detalle}`}`); };
const primero = (q, id) => comprobar(`“${q}” encuentra ${id} primero`, ids(q)[0] === id, ids(q).join(' '));
const incluye = (q, id) => comprobar(`“${q}” encuentra ${id}`, ids(q).includes(id), ids(q).join(' ') || 'nada');
const nada = (q) => comprobar(`“${q}” no encuentra nada`, ids(q).length === 0, ids(q).join(' '));

comprobar('distancia: falta una letra', distancia('clor', 'calor') === 1);
comprobar('distancia: letras intercambiadas', distancia('claor', 'calor') === 1);

primero('calor', '8-11');
primero('clor', '8-11');     // falta la a (el ejemplo de Sebastián)
incluye('calr', '8-11');
incluye('claor', '8-11');
incluye('temperatrua', '8-11');
incluye('tabal', '8-14');
incluye('periodika', '8-14');
incluye('circito', '8-10');
incluye('electrisidad', '8-8');
incluye('pararrayos', '8-8');
incluye('electroscopio', '8-8');
incluye('fotovoltaico', '8-9');
incluye('hidroelectrica', '8-9');
incluye('bateira', '8-9');
primero('OA 9', '8-9');
primero('OA 8', '8-8');
incluye('milikan', '8-12');
incluye('lavosier', '8-12');
incluye('combustin', '1m-17');
incluye('estequiometria', '1m-20');
incluye('estequiometría', '1m-20');
incluye('MODELOS ATÓMICOS', '8-12');
incluye('atomicos', '8-12');
incluye('tabla periodica', '8-14');
incluye('conveccion', '8-11');
incluye('modelo atomco', '8-12');
primero('OA 12', '8-12');
primero('oa12', '8-12');
primero('17', '1m-17');
comprobar('“oa 1” no inventa parecidos', ids('oa 1').length === 0, ids('oa 1').join(' '));
comprobar('“calor” bien escrito no trae resultados de más', ids('calor').join() === '8-11', ids('calor').join(' '));
nada('xyzw');
nada('pizarron');
comprobar('sin escribir nada salen todos', ids('').length === 13, String(ids('').length));
comprobar('respeta el filtro por curso', !ids('clor', '1m').includes('8-11'), ids('clor', '1m').join(' '));

// los casos acordados de “clor” (Fase 8): no cambiar sin pedirlo
comprobar('“clor”: Calor primero y OA 19 segundo', ids('clor').slice(0, 2).join() === '8-11,1m-19', ids('clor').join(' '));
comprobar('“cloro” trae solo OA 19', ids('cloro').join() === '1m-19', ids('cloro').join(' '));
incluye('clro', '1m-19');
incluye('calr', '8-11');

console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
