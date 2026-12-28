// Preferencias de acceso (1.5.0): lo guardado siempre sale completo y válido, el nivel de movimiento obedece el orden correcto y los
// atajos de una sola letra se callan o piden Alt sin tocar nada más (WCAG 2.1.4).
//   node --no-warnings tools/pruebas/accesibilidad.mjs
import fs from 'node:fs';
import { DEFECTO, PERFILES, LIMITES, sanear, lecturaDe, lecturaNormal, nivelDe, esSuelta, filtrarTecla } from '../../src/accesibilidad_calc.js';

let mal = 0;
const ok = (que, si, extra = '') => { if (!si) mal++; console.log(`${si ? 'bien' : 'MAL '} ${que}${si || extra === '' ? '' : ` · ${extra}`}`); };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- guardado ---------- */
ok('sin nada guardado sale lo de siempre', igual(sanear(null), DEFECTO), JSON.stringify(sanear(null)));
for (const roto of [undefined, 5, 'x', [], { color: 'rojo', lectura: '__proto__', mov: 3, teclas: null, fino: 7, voz: [] }, { fino: { tam: NaN, alto: '2' } }]) {
  ok(`lo dañado vuelve a lo de siempre: ${JSON.stringify(roto)}`, igual(sanear(roto), DEFECTO), JSON.stringify(sanear(roto)));
}
const bueno = { v: 1, color: 'senas', lectura: 'espacio', fino: { tam: 1.3 }, regla: true, mov: 'suave', calma: { sonido: true }, teclas: 'alt', voz: { vel: 1.25, id: 'es-CL' }, propuesto: true };
ok('lo válido se conserva entero', igual(sanear(bueno), bueno), JSON.stringify(sanear(bueno)));
ok('guardar y volver a leer no cambia nada', igual(sanear(JSON.parse(JSON.stringify(sanear(bueno)))), bueno));
ok('un ajuste fuera de rango queda en el borde', sanear({ fino: { tam: 9, sep: -1 } }).fino.tam === LIMITES.tam[1] && sanear({ fino: { sep: -1 } }).fino.sep === 0);
ok('no agrega claves desconocidas', !('otra' in sanear({ otra: 1 })));

/* ---------- lectura ---------- */
ok('de fábrica el texto no cambia', lecturaNormal(sanear(null)) && !lecturaNormal(sanear({ lectura: 'comoda' })) && !lecturaNormal(sanear({ fino: { alto: 2 } })));
ok('un ajuste a mano manda sobre el perfil', lecturaDe(sanear({ lectura: 'espacio', fino: { alto: 1.6 } })).alto === 1.6 && lecturaDe(sanear({ lectura: 'espacio', fino: { alto: 1.6 } })).sep === PERFILES.espacio.sep);

/* ---------- movimiento ---------- */
ok('según el equipo: sigue al sistema', nivelDe(sanear(null), false) === 2 && nivelDe(sanear(null), true) === 0);
ok('lo elegido manda sobre el sistema', nivelDe(sanear({ mov: 'todo' }), true) === 2 && nivelDe(sanear({ mov: 'suave' }), true) === 1 && nivelDe(sanear({ mov: 'quieto' }), false) === 0);
ok('«Necesito calma» manda sobre todo y no borra lo elegido', nivelDe(sanear({ mov: 'todo', calma: { sonido: true } }), false) === 0 && sanear({ mov: 'todo', calma: { sonido: true } }).mov === 'todo');

/* ---------- atajos de una letra ---------- */
const T = (key, extra = {}) => ({ key, code: '', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...extra });
const SUELTAS = ['u', 'U', 'h', 'c', 'v', 'r', 'l', 'm', 'x', 'n', 't', 'g', 'p', 'b', '1', '5', '0', '.', ',', '+', '-', 'ñ'];
const OTRAS = ['ArrowLeft', 'ArrowUp', 'Escape', 'Enter', 'Tab', ' ', 'F1', 'F2', 'F4', 'F8', 'F11', 'PageUp', 'PageDown', 'Delete', 'Backspace', 'Shift', 'Pause'];
ok('letras, números y signos son atajos de una tecla', SUELTAS.every((k) => esSuelta(T(k))));
ok('flechas, Esc, Enter, Tab, Espacio, F y Av Pág no lo son', OTRAS.every((k) => !esSuelta(T(k))));
ok('activados: pasa todo', [...SUELTAS, ...OTRAS].every((k) => filtrarTecla(T(k), 'si') === 'pasa'));
ok('apagados: se callan las sueltas y pasa el resto', SUELTAS.every((k) => filtrarTecla(T(k), 'no') === 'calla') && OTRAS.every((k) => filtrarTecla(T(k), 'no') === 'pasa'));
ok('apagados: Ctrl+Z, Ctrl+S y ⌘Z siguen', ['z', 's'].every((k) => filtrarTecla(T(k, { ctrlKey: true }), 'no') === 'pasa' && filtrarTecla(T(k, { metaKey: true }), 'no') === 'pasa'));
ok('con Alt: sola se calla, con Alt llega sin Alt', SUELTAS.every((k) => filtrarTecla(T(k), 'alt') === 'calla' && filtrarTecla(T(k, { altKey: true }), 'alt').key === k));
ok('con Alt en Mac: la letra sale de la tecla y no del signo que escribe', filtrarTecla(T('˙', { altKey: true, code: 'KeyH' }), 'alt', true).key === 'h' && filtrarTecla(T('¡', { altKey: true, code: 'Digit1' }), 'alt', true).key === '1');
ok('AltGr (Ctrl + Alt) escribe @ y no es un atajo', filtrarTecla(T('@', { ctrlKey: true, altKey: true }), 'alt') === 'pasa');

/* ---------- la puerta va primero ---------- */
const leer = (r) => fs.readFileSync(new URL(`../../src/${r}`, import.meta.url), 'utf8');
const main = leer('main.js');
ok('la puerta de los atajos se carga con la app, antes de armar la barra rápida y las secciones', main.indexOf("from './atajos_sueltos.js'") > 0 && main.indexOf("from './atajos_sueltos.js'") < main.indexOf('iniciarHotbar(app)'));
ok('la puerta no mira lo que se escribe en una casilla', /escribiendo\(e\)/.test(leer('atajos_sueltos.js')));

console.log(mal ? `\n${mal} fallas` : '\nTodo bien');
process.exit(mal ? 1 : 0);
