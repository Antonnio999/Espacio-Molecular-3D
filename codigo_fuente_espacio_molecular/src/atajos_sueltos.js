// Atajos de una sola letra (1.5.0, WCAG 2.1.4): se pueden apagar o pedir con Alt. A quien dicta por voz, o roza el teclado sin querer, una
// letra suelta le cambia de herramienta, le esconde los botones o le apaga el sonido.
// Una sola puerta para toda la app: este oyente se registra antes que los de las secciones, la barra rápida y el Modo docente, así ninguno
// tiene que preguntar. No toca lo que se escribe en una casilla, las flechas, Esc, Enter, Tab, Espacio, F1 a F11 ni Av Pág.
import { MAC, accionMac } from './plataforma.js';
import { escribiendo } from './ui.js';
import { acceso } from './accesibilidad.js';
import { filtrarTecla } from './accesibilidad_calc.js';

let entregando = false;
window.addEventListener('keydown', (e) => {
  if (entregando || escribiendo(e) || document.querySelector('.esperando')) return; // .esperando: en Ajustes se está eligiendo una tecla
  const modo = acceso().teclas;
  if (modo === 'alt' && MAC && accionMac(e)) return;
  const r = filtrarTecla(e, modo, MAC);
  if (r === 'pasa') return;
  e.stopImmediatePropagation();
  if (r === 'calla') return;
  // con Alt: los atajos reciben la misma tecla, sin Alt
  e.preventDefault();
  entregando = true;
  try { e.target.dispatchEvent(new KeyboardEvent('keydown', { ...r, shiftKey: e.shiftKey, repeat: e.repeat, bubbles: true, cancelable: true })); } finally { entregando = false; }
}, true);

/** Las teclas dibujadas en los botones y en la ayuda que son de una sola letra: con los atajos apagados se esconden, con Alt se dice */
export function marcarSueltas(raiz = document) {
  raiz.querySelectorAll('kbd:not([data-suelta])').forEach((k) => { if ([...k.textContent.trim()].length === 1 && !/[←→↑↓⌘⌥⌃⇧⌫]/.test(k.textContent) && !/\+\s*$/.test((k.previousSibling || {}).textContent || '')) k.dataset.suelta = ''; });
}
