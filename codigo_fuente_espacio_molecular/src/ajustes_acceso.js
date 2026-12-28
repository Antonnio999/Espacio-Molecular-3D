// «Accesibilidad» en Ajustes (1.5.0): leer, colores de los átomos, movimiento, lectura en voz alta y atajos. Cada grupo dice qué hace en una
// frase, se ve al tiro y queda guardado en este computador (accesibilidad.js).
import { h, segmentado } from './ui.js';
import { acceso, ponerAcceso } from './accesibilidad.js';

const grupo = (titulo, ...hijos) => h('section', { class: 'acc-g', 'aria-label': titulo }, h('p', { class: 'ptxt nm-rotulo' }, titulo), ...hijos);
const nota = (t) => h('p', { class: 'ptxt suave' }, t);

function atajos() {
  return grupo('Atajos de una letra',
    segmentado([['si', 'Activados'], ['no', 'Apagados'], ['alt', 'Solo con Alt']], acceso().teclas, (v) => ponerAcceso({ teclas: v })),
    nota('Letras, números y signos sueltos, como U, H o C. Apáguelos si dicta por voz o si los aprieta sin querer. Las flechas, Esc, F1, F2, Av Pág y Re Pág siguen funcionando.'));
}

export function ajustesAcceso() {
  return h('div', { id: 'ajAcceso', class: 'acc' },
    h('h3', {}, 'Accesibilidad'),
    nota('Para leer, mirar y manejar la app como más le acomode. Se guarda solo en este computador.'),
    atajos());
}
