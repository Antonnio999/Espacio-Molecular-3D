// Teclas configurables: movimiento inmersivo (laboratorio y formación de enlaces) y barra rápida.
import { h, boton } from './ui.js';
import { MAC, rotulo } from './plataforma.js';
import { acceso } from './accesibilidad.js';
import { revisarTecla, libres, nombreCasa, casaGuardada, esDeUnaLetra } from './ajustes_calc.js';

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
  const cont = h('div', { class: 'teclas-cfg' }), foco = (i) => cont.querySelectorAll('.tecla-b')[i].focus({ preventScroll: true }), dice = h('p', { class: 'ptxt suave', role: 'status' });
  const pintar = () => {
    cont.innerHTML = '';
    const T = teclas(app);
    ACCIONES.forEach(([k, nombre], i) => {
      const b = h('button', { class: 'btn tecla-b', title: 'Cambiar la tecla' }, nombreTecla(T[k]));
      b.addEventListener('click', () => {
        const capt = (e) => {
          e.preventDefault(); e.stopPropagation();
          soltarEspera();
          const mia = teclaCasa(app);
          if (e.code !== 'Escape' && mia && (e.key === mia || String(e.key).toLowerCase() === mia)) { dice.textContent = `La tecla ${nombreCasa(mia)} es la del botón Inicio. Quítela ahí primero o elija otra.`; } else if (e.code !== 'Escape') {
            dice.textContent = '';
            app.ajustes.teclas = { ...(app.ajustes.teclas || {}) };
            // si la tecla ya estaba en otra acción, se intercambian
            const otra = Object.keys(T).find(x => x !== k && normal(T[x]) === normal(e.code));
            if (otra) app.ajustes.teclas[otra] = T[k];
            app.ajustes.teclas[k] = normal(e.code);
            guardar();
          }
          pintar(); foco(i);
        };
        esperarTecla(capt, pintar);
        b.textContent = 'Presione una tecla…'; b.classList.add('esperando');
      });
      cont.append(h('div', { class: 'tecla-fila' }, h('span', {}, nombre), b));
    });
    cont.append(h('div', { class: 'acciones' }, boton('Restablecer teclas', () => { app.ajustes.teclas = {}; guardar(); pintar(); }))); cont.append(dice);
  };
  pintar();
  return cont;
}

/* ---------- esperar una tecla ---------- */
// Una sola espera a la vez. Al cerrar Ajustes se suelta: si no, la próxima tecla que se apretara en la escena se tomaría como la elegida
let espera = null;
function esperarTecla(capt, alSoltar) { soltarEspera(); espera = { capt, alSoltar }; window.addEventListener('keydown', capt, true); }
export function soltarEspera() { if (!espera) return; const { capt, alSoltar } = espera; espera = null; window.removeEventListener('keydown', capt, true); alSoltar(); }

/* ---------- la tecla del botón Inicio (la casa) ---------- */
const suyas = (app) => Object.fromEntries(Object.entries(teclas(app)).map(([k, c]) => [normal(c), (ACCIONES.find((x) => x[0] === k) || [])[1]]));
/** La tecla elegida para la casa, o '' si no tiene. Si después otra acción se quedó con ella, no vale */
export const teclaCasa = (app) => casaGuardada(app.ajustes.teclaCasa, suyas(app));
/** Cómo se aprieta, según «Atajos de una letra»: K, Alt+K, o '' si no hay o están apagados */
export function rotuloCasa(app) {
  const t = teclaCasa(app), modo = acceso().teclas;
  return !t || (esDeUnaLetra(t) && modo === 'no') ? '' : `${esDeUnaLetra(t) && modo === 'alt' ? (MAC ? '⌥ ' : 'Alt+') : ''}${nombreCasa(t)}`;
}
/** En Ajustes, Teclado: elegir la tecla o quitarla. Mientras espera, Esc cancela y Tab sigue de largo */
export function ajusteCasa(app, guardar) {
  const b = h('button', { class: 'btn tecla-b', 'aria-label': 'Tecla del botón Inicio' }), quita = boton('Quitar', () => { app.ajustes.teclaCasa = ''; guardar(); pintar(); dice('Listo: el botón Inicio quedó sin tecla.'); b.focus({ preventScroll: true }); });
  const voz = h('p', { class: 'ptxt suave', role: 'status' }), como = h('p', { class: 'ptxt suave' }), dice = (t) => { voz.textContent = t; };
  function pintar() {
    const t = teclaCasa(app), modo = acceso().teclas, letra = esDeUnaLetra(t);
    b.textContent = t ? nombreCasa(t) : 'Sin tecla'; b.title = t ? 'Cambiar la tecla' : 'Elegir una tecla'; quita.hidden = !t;
    como.textContent = `La casa, junto al menú, lleva a la pantalla de inicio sin borrar nada. ${!t ? `Si quiere, dele una tecla: están libres ${libres(suyas(app)).map((x) => x.toUpperCase()).join(', ')} e Inicio.` : letra && modo === 'no' ? `La ${nombreCasa(t)} no va a funcionar mientras los atajos de una letra estén apagados. La tecla Inicio sí.` : `Se usa con ${rotuloCasa(app)}.`} ${rotulo('inicio')} también lleva al inicio.`;
    if (app.rotularCasa) app.rotularCasa();
  }
  b.addEventListener('click', () => {
    if (b.classList.contains('esperando')) { soltarEspera(); return; }
    const capt = (e) => {
      if (e.key === 'Tab') { soltarEspera(); return; }
      e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
      if (e.key === 'Escape') { soltarEspera(); return; }
      const r = revisarTecla(e, suyas(app)); if (r.espera) return;
      if (r.no) { dice(`${r.no} Pruebe con otra, o Esc para dejarlo.`); return; }
      app.ajustes.teclaCasa = r.tecla; guardar(); soltarEspera(); dice(`Listo: ${nombreCasa(r.tecla)} lleva a la pantalla de inicio.`);
    };
    esperarTecla(capt, () => { b.removeEventListener('blur', soltarEspera); b.classList.remove('esperando'); pintar(); });
    b.textContent = 'Presione una tecla…'; b.classList.add('esperando'); dice(''); b.focus({ preventScroll: true }); b.addEventListener('blur', soltarEspera); // Safari no da el foco al tocar
  });
  const el = h('div', { class: 'teclas-cfg aj-casa' }, h('div', { class: 'tecla-fila' }, h('span', {}, 'Volver a la pantalla de inicio'), h('div', { class: 'aj-dos' }, b, quita)), voz, como);
  el.pintar = pintar; pintar();
  return el;
}
