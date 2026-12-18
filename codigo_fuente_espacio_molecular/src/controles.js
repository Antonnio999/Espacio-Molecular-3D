// Teclas configurables: movimiento inmersivo (laboratorio y formación de enlaces) y barra rápida.
import { h, boton } from './ui.js';
import { MAC } from './plataforma.js';

export const ACCIONES = [
  ['adelante', 'Avanzar', 'KeyW'], ['atras', 'Retroceder', 'KeyS'], ['izquierda', 'Izquierda', 'KeyA'], ['derecha', 'Derecha', 'KeyD'],
  ['subir', 'Subir', 'Space'], ['bajar', 'Bajar', 'Control'], ['rapido', 'Más rápido (mantener)', 'Shift'], ['barra', 'Mostrar u ocultar la barra rápida', 'KeyE'],
];
const DEF = Object.fromEntries(ACCIONES.map(([k, , c]) => [k, c]));

// "ShiftLeft" y "ShiftRight" cuentan como la misma tecla (igual Control y Alt)
export function normal(code) { return String(code || '').replace(/(Shift|Control|Alt|Meta)(Left|Right)$/, '$1'); }
export function nombreTecla(code) {
  const c = normal(code);
  const esp = { Space: 'Espacio', Control: 'Ctrl', Shift: 'Shift', Alt: 'Alt', Meta: 'Windows', Enter: 'Enter', Tab: 'Tab', Backquote: 'º', Minus: '−', Equal: '+', Comma: ',', Period: '.', Semicolon: 'Ñ', Quote: '´', BracketLeft: '`', BracketRight: '+', Backslash: 'Ç', IntlBackslash: '<', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  // en Mac, las teclas modificadoras tienen otro nombre y su símbolo; el código guardado (Control, Meta…) no cambia
  if (MAC) { const mac = { Meta: '⌘', Control: '⌃ Control', Alt: '⌥ Opción', Shift: '⇧ Mayús' }; if (mac[c]) return mac[c]; }
  if (esp[c]) return esp[c];
  if (/^Key[A-Z]$/.test(c)) return c.slice(3);
  if (/^Digit\d$/.test(c)) return c.slice(5);
  if (/^Numpad\d$/.test(c)) return 'Num ' + c.slice(6);
  return c;
}
export function teclas(app) { return { ...DEF, ...((app.ajustes && app.ajustes.teclas) || {}) }; }
export function accionDe(app, e) {
  const T = teclas(app), c = normal(e.code);
  return Object.keys(T).find(k => normal(T[k]) === c) || null;
}

// Sección de Ajustes para cambiar las teclas
export function ajustesTeclas(app, guardar) {
  const cont = h('div', { class: 'teclas-cfg' });
  const pintar = () => {
    cont.innerHTML = '';
    const T = teclas(app);
    ACCIONES.forEach(([k, nombre]) => {
      const b = h('button', { class: 'btn tecla-b', title: 'Cambiar la tecla' }, nombreTecla(T[k]));
      b.addEventListener('click', () => {
        b.textContent = 'Presione una tecla…'; b.classList.add('esperando');
        const capt = (e) => {
          e.preventDefault(); e.stopPropagation();
          window.removeEventListener('keydown', capt, true);
          if (e.code !== 'Escape') {
            app.ajustes.teclas = { ...(app.ajustes.teclas || {}) };
            // si la tecla ya estaba en otra acción, se intercambian
            const otra = Object.keys(T).find(x => x !== k && normal(T[x]) === normal(e.code));
            if (otra) app.ajustes.teclas[otra] = T[k];
            app.ajustes.teclas[k] = normal(e.code);
            guardar();
          }
          pintar();
        };
        window.addEventListener('keydown', capt, true);
      });
      cont.append(h('div', { class: 'tecla-fila' }, h('span', {}, nombre), b));
    });
    cont.append(h('div', { class: 'acciones' }, boton('Restablecer teclas', () => { app.ajustes.teclas = {}; guardar(); pintar(); })));
  };
  pintar();
  return cont;
}
