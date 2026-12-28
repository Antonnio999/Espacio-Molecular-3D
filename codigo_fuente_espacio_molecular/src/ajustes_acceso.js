// «Accesibilidad» en Ajustes (1.5.0): leer, colores de los átomos, movimiento, lectura en voz alta y atajos. Cada grupo dice qué hace en una
// frase, se ve al tiro y queda guardado en este computador (accesibilidad.js).
import { h, segmentado, interruptor, boton } from './ui.js';
import { acceso, ponerAcceso } from './accesibilidad.js';
import { interruptorCalma } from './calma.js';
import { ajustesVoz } from './voz.js';
import { APROBADOS, DALTONISMO, tintaAtomo } from './paleta_atomos.js';
import { ELEMENTOS } from './quimica.js';
import { verComo, vistaDaltonica, vistaLenta } from './senas_atomos.js';
import { PERFILES, LIMITES, lecturaDe } from './accesibilidad_calc.js';

const grupo = (titulo, ...hijos) => h('section', { class: 'acc-g', 'aria-label': titulo }, h('p', { class: 'ptxt nm-rotulo' }, titulo), ...hijos);
const nota = (t) => h('p', { class: 'ptxt suave' }, t);

/* ---------- cómo quiero leer ---------- */
const coma = (v) => String(v).replace('.', ',');
const FINOS = [
  ['tam', 'Tamaño de la letra', (v) => `${Math.round(v * 100)} %`],
  ['alto', 'Espacio entre renglones', (v) => coma(v)],
  ['sep', 'Espacio entre letras', (v) => (v ? `+${Math.round(v * 100)} %` : 'normal')],
  ['ancho', 'Largo del renglón', (v) => `${v} letras`],
];
function lectura() {
  const perfiles = Object.entries(PERFILES).map(([id, q]) => {
    const b = h('button', { class: 'tema-b', 'data-perfil': id }, h('b', {}, q.n), h('small', {}, q.d));
    b.addEventListener('click', () => { ponerAcceso({ lectura: id, fino: {} }); pintar(); }); // elegir un perfil parte limpio
    return b;
  });
  const letra = segmentado([['app', 'La de la app'], ['legible', 'Más legible']], '', (v) => { ponerAcceso({ fino: { ...acceso().fino, letra: v } }); pintar(); });
  letra.setAttribute('aria-label', 'Letra');
  const filas = FINOS.map(([k, nombre, dice]) => {
    const [min, max, paso] = LIMITES[k], sale = h('output', {});
    const r = h('input', { type: 'range', min: String(min), max: String(max), step: String(paso), 'aria-label': nombre });
    r.addEventListener('input', () => { ponerAcceso({ fino: { ...acceso().fino, [k]: +r.value } }); pintar(); });
    return { k, r, sale, dice, el: h('label', { class: 'acc-des' }, h('span', {}, nombre), r, sale) };
  });
  const volver = boton('Volver a lo que trae el perfil', () => { ponerAcceso({ fino: {} }); pintar(); });
  function pintar() {
    const L = lecturaDe(acceso());
    perfiles.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.perfil === acceso().lectura)));
    letra.poner(L.letra);
    for (const f of filas) { f.r.value = String(L[f.k]); f.sale.textContent = f.dice(L[f.k]); f.r.setAttribute('aria-valuetext', f.dice(L[f.k])); }
    volver.hidden = !Object.keys(acceso().fino).length;
  }
  pintar();
  return grupo('Cómo quiero leer',
    h('div', { class: 'temas acc-perfiles' }, ...perfiles),
    h('div', { class: 'acc-muestra', html: '<p class="ptxt"><b>Así se va a leer.</b> El agua (<span class="fq">H₂O</span>) tiene dos átomos de hidrógeno y uno de oxígeno. En estado líquido sus moléculas están cerca, pero pueden moverse unas entre otras.</p>' }),
    h('details', { class: 'acc-fino' }, h('summary', {}, 'Ajustar a mano'), letra, ...filas.map((f) => f.el), h('div', { class: 'acciones' }, volver)),
    h('div', { class: 'interrs' }, interruptor('Regla de lectura', acceso().regla, (v) => ponerAcceso({ regla: v }))),
    nota('Cambia el texto de «Leer», las fichas y el glosario. Con la regla, al tocar un párrafo los demás se atenúan.'));
}

/* ---------- atajos ---------- */
function atajos() {
  return grupo('Atajos de una letra',
    segmentado([['si', 'Activados'], ['no', 'Apagados'], ['alt', 'Solo con Alt']], acceso().teclas, (v) => ponerAcceso({ teclas: v })),
    nota('Letras, números y signos sueltos, como U, H o C. Apáguelos si dicta por voz o si los aprieta sin querer. Las flechas, Esc, F1, F2, Av Pág y Re Pág siguen funcionando.'));
}

/* ---------- colores de los átomos ---------- */
const MUESTRA = ['H', 'C', 'N', 'O', 'S', 'Cl', 'Na', 'Fe'];
let pintarColores = () => {};
function colores(app) {
  const deSiempre = Object.fromEntries(ELEMENTOS.map((e) => [e.s, e.col]));
  const muestra = h('div', { class: 'acc-atomos', role: 'img' });
  const elige = segmentado([['siempre', 'De siempre'], ['distinguibles', 'Distinguibles'], ['senas', 'Con señas']], acceso().color, (v) => { ponerAcceso({ color: v }); pintar(); });
  const comoVe = h('p', { class: 'ptxt suave', 'aria-live': 'polite' });
  const ver = segmentado([['', 'Apagado'], ...Object.entries(DALTONISMO).map(([k, d]) => [k, d.n])], vistaDaltonica(), (v) => { verComo(app, v); pintar(); });
  ver.setAttribute('aria-label', 'Ver como una persona con daltonismo');
  function pintar() {
    const c = acceso().color, d = DALTONISMO[vistaDaltonica()];
    muestra.replaceChildren(...MUESTRA.map((s) => { const col = c === 'siempre' ? deSiempre[s] : APROBADOS[s]; return h('span', { style: { background: col, color: tintaAtomo(col) } }, c === 'senas' ? s : ''); }));
    muestra.setAttribute('aria-label', `Colores de ${MUESTRA.join(', ')}`);
    elige.poner(c); ver.poner(vistaDaltonica());
    comoVe.textContent = d ? `${d.d} Se apaga al cambiar de sección.${vistaLenta ? ' En este equipo, sin tarjeta de video, puede ir lento.' : ''}` : 'Toda la pantalla se ve como la vería esa persona. Sirve para conversarlo en clase.';
  }
  pintarColores = pintar; pintar();
  return grupo('Colores de los átomos', elige, muestra,
    nota('“De siempre” son los colores de los libros. “Distinguibles” separa los que se confunden con daltonismo. “Con señas” usa esos mismos y además escribe el símbolo sobre cada átomo.'),
    h('p', { class: 'ptxt acc-sub' }, 'Ver como lo ve una persona con daltonismo'), ver, comoVe);
}
/** Bajo las paletas de la app: con «Colores seguros», ofrece una sola vez que los átomos también se distingan */
export function propuestaColores(app) {
  const caja = h('div', { class: 'acc-propuesta', role: 'status' });
  const responde = (color) => () => { ponerAcceso({ propuesto: true, ...(color ? { color } : {}) }); pintarColores(); pintar(); };
  function pintar() {
    const va = app.ajustes.tema === 'daltonismo' && acceso().color === 'siempre' && !acceso().propuesto;
    caja.hidden = !va;
    caja.replaceChildren(...(va ? [h('p', { class: 'ptxt' }, '¿Quiere que los átomos también usen colores distinguibles?'), h('div', { class: 'acciones' }, boton('Sí, usarlos', responde('distinguibles')), boton('Ahora no', responde()))] : []));
  }
  pintar(); caja.pintar = pintar;
  return caja;
}

/* ---------- movimiento ---------- */
function movimiento(app) {
  return grupo('Movimiento',
    segmentado([['equipo', 'Según el equipo'], ['todo', 'Todo'], ['suave', 'Suave'], ['quieto', 'Quieto']], acceso().mov, (v) => ponerAcceso({ mov: v })),
    h('div', { class: 'interrs' }, interruptorCalma(app)),
    nota('“Suave” va más lento y la vista casi no se desliza. En “Quieto” las escenas responden al tocarlas y se detienen, y las animaciones avanzan paso a paso. “Necesito calma” deja además todo en silencio y sin avisos; también está en Más y en la tecla Pausa.'));
}

export function ajustesAcceso(app) {
  return h('div', { id: 'ajAcceso', class: 'acc' },
    h('h3', {}, 'Accesibilidad'),
    nota('Para leer, mirar y manejar la app como más le acomode. Se guarda solo en este computador.'),
    lectura(), ajustesVoz(app, grupo, nota), colores(app), movimiento(app), atajos());
}
