// Plataforma y teclado (Fase 9D): detección de Mac, rótulos de atajos, teclas alternativas y gestos del trackpad.
//   node --no-warnings tools/pruebas/plataforma.mjs
import * as P from '../../src/plataforma.js';

let bien = 0, mal = 0;
const ok = (c, nombre, detalle = '') => { if (c) bien++; else { mal++; console.log('✗', nombre, detalle); } };
const igual = (a, b, nombre) => ok(a === b, nombre, `\n   esperado: ${JSON.stringify(b)}\n   obtenido: ${JSON.stringify(a)}`);

/* ===== 1. detección de Mac (7.1) ===== */
ok(P.esMac({ platform: 'MacIntel', maxTouchPoints: 0 }) === true, 'MacIntel sin toque es Mac');
ok(P.esMac({ platform: 'MacIntel' }) === true, 'MacIntel sin maxTouchPoints es Mac');
ok(P.esMac({ platform: 'MacIntel', maxTouchPoints: 1 }) === true, 'un solo punto de toque (trackpad raro) sigue siendo Mac');
ok(P.esMac({ platform: 'MacIntel', maxTouchPoints: 5 }) === false, 'iPad en modo escritorio (5 puntos de toque) no es Mac');
ok(P.esMac({ platform: 'iPad', maxTouchPoints: 5 }) === false, 'iPad no es Mac');
ok(P.esMac({ platform: 'Win32' }) === false, 'Win32 no es Mac');
ok(P.esMac({ platform: 'Linux x86_64' }) === false, 'Linux no es Mac');
ok(P.esMac({ platform: 'Win32', userAgentData: { platform: 'macOS' } }) === true, 'userAgentData con macOS es Mac');
ok(P.esMac({ platform: 'MacIntel', userAgentData: { platform: 'Windows' } }) === false, 'userAgentData manda sobre platform');
ok(P.esMac(null) === false && P.esMac(undefined) === (typeof navigator !== 'undefined' ? P.esMac(navigator) : false), 'sin navigator no es Mac');
ok(P.esMac({}) === false, 'navigator vacío no es Mac');
ok(P.esMac({ platform: 'MACINTEL' }) === true, 'mayúsculas da igual');

/* ===== 2. rótulos de atajos (7.1, 7.2) ===== */
igual(P.atajo(['mod', 'shift', 'Z'], true), '⇧⌘Z', 'rehacer en Mac (orden de Apple: ⇧ antes que ⌘, como en los menús de macOS)');
igual(P.atajo(['mod', 'shift', 'Z'], false), 'Ctrl+Mayús+Z', 'rehacer en Windows');
igual(P.atajo(['mod', 'Z'], true), '⌘Z', 'deshacer en Mac');
igual(P.atajo(['mod', 'Z'], false), 'Ctrl+Z', 'deshacer en Windows');
igual(P.atajo(['mod', 'ctrl', 'F'], true), '⌃⌘F', 'orden de Apple: ⌃ antes que ⌘');
igual(P.atajo(['mod', 'shift', 'alt', 'ctrl', 'K'], true), '⌃⌥⇧⌘K', 'orden de Apple completo: ⌃ ⌥ ⇧ ⌘ y la tecla');
igual(P.atajo(['shift', 'mod', 'S'], true), '⇧⌘S', 'el orden de Apple no depende del orden en que se pide');
igual(P.atajo(['alt', 'R'], true), '⌥R', 'Opción + R');
igual(P.atajo(['alt', 'R'], false), 'Alt+R', 'Alt + R en Windows');
igual(P.atajo(['alt', 'izq'], true), '⌥←', 'Opción + flecha izquierda');
igual(P.atajo(['F2'], true), 'F2', 'una tecla de función sola');
igual(P.atajo(['borrar'], true), '⌫', 'borrar en Mac');
igual(P.atajo(['supr'], true), '⌦', 'suprimir en Mac (fn + ⌫)');
igual(P.atajo(['borrar'], false), 'Retroceso', 'borrar en Windows');
igual(P.atajo(['supr'], false), 'Supr', 'suprimir en Windows');
igual(P.tecla(true).sep, '', 'en Mac los símbolos van pegados');
igual(P.tecla(false).sep, '+', 'en Windows van con +');
for (const [id, win, mac] of [
  ['inicio', 'F8', '⌥I'], ['presentar', 'F2', '⌥R'], ['docente', 'F4', '⌥T'], ['completa', 'F11', '⌃⌘F'],
  ['ayuda', 'F1', '⌘?'], ['deshacer', 'Ctrl+Z', '⌘Z'], ['rehacer', 'Ctrl+Mayús+Z', '⇧⌘Z'], ['guardar', 'Ctrl+S', '⌘S'],
  ['anterior', 'Re Pág', '⌥←'], ['siguiente', 'Av Pág', '⌥→'],
]) {
  igual(P.rotulo(id, false), win, `rótulo de ${id} en Windows`);
  igual(P.rotulo(id, true), mac, `rótulo de ${id} en Mac`);
}
igual(P.rotulo('no-existe', true), '', 'rótulo desconocido queda vacío');
igual(P.rotuloBorrar(true), '⌫', 'rótulo de borrar en Mac');
igual(P.rotuloBorrar(false), 'Supr o Retroceso', 'rótulo de borrar en Windows');
// nada de lo reservado por macOS se promete en ningún rótulo
const reservados = /⌘[HQWM]\b|⌘Tab|⌘Espacio/;
ok(!['inicio', 'presentar', 'docente', 'completa', 'ayuda', 'deshacer', 'rehacer', 'guardar', 'anterior', 'siguiente'].some((id) => reservados.test(P.rotulo(id, true))), 'ningún rótulo usa ⌘H ⌘Q ⌘W ⌘M ⌘Tab ni ⌘Espacio');

/* ===== 3. teclas alternativas de Mac (7.2, D16, D26) ===== */
const ev = (o) => ({ key: '', code: '', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...o });
// con ⌥ la letra cambia de carácter (⌥R escribe ®): lo que vale es e.code
igual(P.accionMac(ev({ altKey: true, key: '®', code: 'KeyR' })), 'presentar', '⌥R (la tecla escribe ®)');
igual(P.accionMac(ev({ altKey: true, key: 'ˇ', code: 'KeyT' })), 'docente', '⌥T');
igual(P.accionMac(ev({ altKey: true, key: 'ˆ', code: 'KeyI' })), 'inicio', '⌥I');
igual(P.accionMac(ev({ altKey: true, key: 'ArrowLeft', code: 'ArrowLeft' })), 'anterior', '⌥←');
igual(P.accionMac(ev({ altKey: true, key: 'ArrowRight', code: 'ArrowRight' })), 'siguiente', '⌥→');
igual(P.accionMac(ev({ metaKey: true, ctrlKey: true, key: 'f', code: 'KeyF' })), 'completa', '⌃⌘F');
igual(P.accionMac(ev({ metaKey: true, shiftKey: true, key: '?', code: 'Slash' })), 'ayuda', '⌘⇧/ en teclado estadounidense');
igual(P.accionMac(ev({ metaKey: true, shiftKey: true, key: '?', code: 'Minus' })), 'ayuda', '⌘? en español latino (el ? está en otra tecla)');
igual(P.accionMac(ev({ metaKey: true, shiftKey: true, key: '_', code: 'Minus' })), null, '⌘⇧- no es ayuda');
igual(P.accionMac(ev({ metaKey: true, key: '/', code: 'Slash' })), null, '⌘/ sin Mayús no es ayuda');
igual(P.accionMac(ev({ code: 'KeyR' })), null, 'R sola no hace nada aquí');
igual(P.accionMac(ev({ altKey: true, shiftKey: true, code: 'KeyR' })), null, '⌥⇧R no es ⌥R');
igual(P.accionMac(ev({ altKey: true, metaKey: true, code: 'KeyR' })), null, '⌥⌘R no es ⌥R');
igual(P.accionMac(ev({ altKey: true, code: 'KeyE' })), null, '⌥E (acento) no es un atajo');
igual(P.accionMac(ev({ metaKey: true, key: 'h', code: 'KeyH' })), null, '⌘H es del sistema: nunca');
igual(P.accionMac(ev({ metaKey: true, key: 'q', code: 'KeyQ' })), null, '⌘Q es del sistema: nunca');
igual(P.accionMac(ev({ metaKey: true, key: 'w', code: 'KeyW' })), null, '⌘W es del sistema: nunca');
igual(P.accionMac(ev({ metaKey: true, key: 'm', code: 'KeyM' })), null, '⌘M es del sistema: nunca');
igual(P.accionMac(ev({ metaKey: true, key: ' ', code: 'Space' })), null, '⌘Espacio es del sistema: nunca');
igual(P.accionMac(null), null, 'sin evento');

/* ===== 4. deshacer, rehacer y guardar (7.2) ===== */
igual(P.esDeshacer(ev({ metaKey: true, key: 'z' }), true), true, '⌘Z deshace en Mac');
igual(P.esDeshacer(ev({ ctrlKey: true, key: 'z' }), true), false, 'Ctrl+Z no deshace en Mac');
igual(P.esDeshacer(ev({ ctrlKey: true, key: 'z' }), false), true, 'Ctrl+Z deshace en Windows');
igual(P.esDeshacer(ev({ metaKey: true, key: 'z' }), false), false, 'la tecla Windows + Z no deshace');
igual(P.esDeshacer(ev({ ctrlKey: true, key: 'Z', shiftKey: true }), false), false, 'Ctrl+Mayús+Z no es deshacer');
igual(P.esDeshacer(ev({ metaKey: true, key: 'Z', shiftKey: true }), true), false, '⌘⇧Z no es deshacer');
igual(P.esDeshacer(ev({ key: 'z' }), true), false, 'Z sola no es deshacer');
igual(P.esDeshacer(ev({ metaKey: true, altKey: true, key: 'z' }), true), false, '⌥⌘Z no es deshacer');
igual(P.esRehacer(ev({ metaKey: true, shiftKey: true, key: 'Z' }), true), true, '⌘⇧Z rehace en Mac');
igual(P.esRehacer(ev({ ctrlKey: true, shiftKey: true, key: 'Z' }), false), true, 'Ctrl+Mayús+Z rehace en Windows');
igual(P.esRehacer(ev({ ctrlKey: true, key: 'y' }), false), true, 'Ctrl+Y rehace en Windows');
igual(P.esRehacer(ev({ metaKey: true, key: 'y' }), true), false, '⌘Y no rehace en Mac');
igual(P.esRehacer(ev({ ctrlKey: true, key: 'y' }), true), false, 'Ctrl+Y no se usa en Mac');
igual(P.esRehacer(ev({ metaKey: true, key: 'z' }), true), false, '⌘Z solo no es rehacer');
igual(P.esRehacer(ev({ ctrlKey: true, shiftKey: true, key: 'Z' }), true), false, 'Ctrl+Mayús+Z no rehace en Mac');
igual(P.esRehacer(ev({ ctrlKey: true, shiftKey: true, key: 'y' }), false), false, 'Ctrl+Mayús+Y no rehace');
igual(P.esGuardar(ev({ metaKey: true, key: 's' }), true), true, '⌘S guarda en Mac');
igual(P.esGuardar(ev({ ctrlKey: true, key: 'S' }), false), true, 'Ctrl+S guarda en Windows');
igual(P.esGuardar(ev({ ctrlKey: true, key: 's' }), true), false, 'Ctrl+S no guarda en Mac');
igual(P.esGuardar(ev({ ctrlKey: true, shiftKey: true, key: 's' }), false), false, 'Ctrl+Mayús+S no guarda');

/* ===== 5. trackpad, Magic Mouse y rueda (7.4) ===== */
igual(P.clasificarRueda({ ctrlKey: true, deltaY: -2, deltaMode: 0 }), 'pellizco', 'wheel con ctrlKey es pellizco');
igual(P.clasificarRueda({ ctrlKey: true, deltaY: -100, deltaMode: 0 }), 'pellizco', 'ctrlKey manda aunque el salto sea grande');
igual(P.clasificarRueda({ ctrlKey: false, deltaY: 100, deltaMode: 0 }), 'rueda', 'salto de 100 es rueda clásica');
igual(P.clasificarRueda({ ctrlKey: false, deltaY: -120, deltaMode: 0 }), 'rueda', 'salto de −120 es rueda clásica');
igual(P.clasificarRueda({ ctrlKey: false, deltaY: 3, deltaMode: 1 }), 'rueda', 'deltaMode 1 (líneas) es rueda clásica');
igual(P.clasificarRueda({ ctrlKey: false, deltaY: 1, deltaMode: 2 }), 'rueda', 'deltaMode 2 (páginas) es rueda clásica');
igual(P.clasificarRueda({ ctrlKey: false, deltaX: 4, deltaY: 1, deltaMode: 0 }), 'trackpad', 'movimiento de lado es trackpad');
igual(P.clasificarRueda({ ctrlKey: false, deltaX: 0, deltaY: 7.5, deltaMode: 0 }), 'trackpad', 'deltas pequeños son trackpad');
igual(P.clasificarRueda({ ctrlKey: false, deltaY: -49, deltaMode: 0 }), 'trackpad', '49 todavía es trackpad');
igual(P.clasificarRueda({ ctrlKey: false, deltaY: 50, deltaMode: 0 }), 'rueda', '50 ya es rueda');
igual(P.clasificarRueda({ deltaY: 2 }), 'trackpad', 'sin deltaMode se toma como píxeles');
// el pellizco: un evento nunca mueve más que PELLIZCO_MAX y el signo se conserva
igual(P.deltaPellizco(0), 0, 'sin movimiento, sin zoom');
ok(P.deltaPellizco(-2) < 0 && P.deltaPellizco(2) > 0, 'el pellizco conserva el signo (acercar < 0)');
igual(P.deltaPellizco(5000), P.PELLIZCO_MAX * 8, 'un pellizco muy rápido queda limitado');
igual(P.deltaPellizco(-5000), -P.PELLIZCO_MAX * 8, 'también hacia el otro lado');
ok(Math.abs(P.deltaPellizco(1)) < Math.abs(P.deltaPellizco(10)), 'más pellizco, más zoom');
// con zoomSpeed 0,8, un evento de PELLIZCO_MAX acerca como máximo ~12 %, nunca atraviesa la escena
const maxPaso = 1 - Math.pow(0.95, 0.8 * Math.abs(P.deltaPellizco(1e9)) * 0.01);
ok(maxPaso > 0.05 && maxPaso < 0.15, 'el máximo por evento es moderado', String(maxPaso));
igual(P.deltaPellizco(NaN), 0, 'NaN no rompe');
igual(P.deltaPellizco(undefined), 0, 'undefined no rompe');
// gesto de Safari: separar los dedos acerca (delta negativo), juntarlos aleja, y la cuenta cierra con OrbitControls
ok(P.deltaGesto(1.1, 1) < 0, 'separar los dedos acerca');
ok(P.deltaGesto(0.9, 1) > 0, 'juntar los dedos aleja');
igual(P.deltaGesto(1, 1), 0, 'sin cambio de escala, sin zoom');
igual(P.deltaGesto(0, 1), 0, 'escala inválida no rompe');
{
  const d = P.deltaGesto(1.05, 1), factor = Math.pow(0.95, 0.8 * Math.abs(d) * 0.01);
  ok(Math.abs(factor - 1 / 1.05) < 1e-6, 'el delta del gesto reproduce el cambio de escala', String(factor));
}
igual(P.deltaGesto(100, 1), -P.PELLIZCO_MAX * 8, 'un gesto enorme queda limitado');
ok(P.RAD_POR_PX > 0 && P.RAD_POR_PX < 0.02, 'orbitar con dos dedos: sensibilidad razonable');

console.log(`${bien} bien · ${mal} mal · total ${bien + mal}`);
process.exit(mal ? 1 : 0);
