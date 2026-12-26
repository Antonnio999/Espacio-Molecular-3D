// Vista final de Modelos atómicos: los seis modelos lado a lado
import { h } from '../../ui.js';
import { pegarSobreBarra } from '../comun.js';
import { definirHitos, hito } from '../../progreso.js';
import { sonido } from '../../sonido.js';

const dib = (c) => `<svg viewBox="0 0 80 80" aria-hidden="true">${c}</svg>`;
const pto = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const aro = (r) => `<circle cx="40" cy="40" r="${r}" fill="none" stroke="#8C9BB8" stroke-width="1.6"/>`;
const elec = (lista) => lista.map(([x, y]) => pto(x, y, 4, '#2B6FE0')).join('');
const orbita = (giro) => `<ellipse cx="40" cy="40" rx="33" ry="13" fill="none" stroke="#8C9BB8" stroke-width="1.6" transform="rotate(${giro} 40 40)"/>`;
// nube del modelo mecanocuántico: puntos más juntos cerca del núcleo
const nube = Array.from({ length: 150 }, (_, i) => {
  const a = i * 2.39996, r = 36 * Math.pow(((i * 53) % 150) / 150, 0.9);
  return `<circle cx="${(40 + Math.cos(a) * r).toFixed(1)}" cy="${(40 + Math.sin(a) * r).toFixed(1)}" r="1.3" fill="#2B6FE0" opacity="0.65"/>`;
}).join('');

const MODELOS = [
  { id: 'democrito', n: 'Demócrito', a: 's. V a. C.', svg: dib(pto(40, 40, 26, '#8C7A64')), idea: 'Partículas de muchas formas que no se pueden dividir y se mueven en el vacío.', prueba: 'Solo razonamiento, sin experimentos.', falto: 'Comprobarlo con experimentos.' },
  { id: 'dalton', n: 'Dalton', a: '1808', svg: dib(pto(40, 40, 28, '#4B5563') + pto(31, 31, 7, 'rgba(255,255,255,0.35)')), idea: 'Esferas macizas; cada elemento tiene átomos de una masa propia.', prueba: 'Las masas que se combinan al formar compuestos.', falto: 'Que el átomo tiene partes.' },
  { id: 'thomson', n: 'Thomson', a: '1897-1904', svg: dib(pto(40, 40, 30, '#F6B3C0') + elec([[29, 28], [52, 31], [40, 44], [26, 50], [54, 52]])), idea: 'Esfera positiva con electrones incrustados.', prueba: 'Rayos catódicos que se desvían con placas cargadas.', falto: 'Un núcleo.' },
  { id: 'rutherford', n: 'Rutherford', a: '1911', svg: dib(orbita(30) + orbita(-30) + pto(40, 40, 7, '#E5484D') + elec([[69, 56], [11, 56]])), idea: 'Núcleo pequeño y positivo; electrones alrededor, casi todo vacío.', prueba: 'Partículas alfa lanzadas contra una lámina de oro.', falto: 'Explicar por qué los electrones no caen al núcleo.' },
  { id: 'bohr', n: 'Bohr', a: '1913', svg: dib(aro(14) + aro(24) + aro(34) + pto(40, 40, 7, '#E5484D') + elec([[54, 40], [40, 6]])), idea: 'Electrones en órbitas fijas, cada una con su nivel de energía.', prueba: 'Las líneas de color de la luz del hidrógeno.', falto: 'Funcionar con átomos de muchos electrones.' },
  { id: 'cuantico', n: 'Mecano­cuántico', a: '1926', svg: dib(nube + pto(40, 40, 4, '#E5484D')), idea: 'Sin órbitas: orbitales, zonas donde es probable hallar al electrón.', prueba: 'Los electrones también se comportan como ondas.', falto: 'Es el modelo que se usa hoy.' },
];
const PREGUNTAS = [
  ['¿Átomo indivisible?', ['democrito', 'dalton']],
  ['¿Tiene electrones?', ['thomson', 'rutherford', 'bohr', 'cuantico']],
  ['¿Tiene núcleo?', ['rutherford', 'bohr', 'cuantico']],
  ['¿Niveles de energía?', ['bohr', 'cuantico']],
  ['¿Nació de experimentos?', ['dalton', 'thomson', 'rutherford', 'bohr', 'cuantico']],
];

/* ---------- juego: poner cada tarjeta (idea, evidencia o lo que le faltaba) en su modelo ---------- */
const TIPOS = [['idea', 'Idea'], ['prueba', 'Evidencia'], ['falto', 'Le faltaba']];
const EN_JUEGO = MODELOS.slice(1); // Demócrito no tuvo experimentos
const revolver = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const nombre = (m) => m.n.replace('\u00ad', '');

export function juegoModelos(app) {
  const CLAVE = 'modelos/comparar';
  definirHitos(CLAVE, EN_JUEGO.length);
  let mano = [], elegida = null, puestas = 0;
  const nota = h('p', { class: 'cp-nota', 'aria-live': 'polite' });
  const zonaMano = h('div', { class: 'jg-mano' });
  const cols = h('div', { class: 'cp-cols jg-cols' });
  const el = h('section', { class: 'tablero cp cm jg', 'aria-label': 'Ordenar las tarjetas de los modelos atómicos' },
    h('div', { class: 'tb-cab' }, h('div', {}, h('h3', {}, 'Ordene las tarjetas'), h('p', {}, 'Toque una tarjeta y después el modelo al que corresponde.')),
      h('button', { class: 'btn mini', onclick: () => empezar() }, 'Empezar de nuevo')),
    zonaMano, nota, cols);
  const celdas = {};
  function empezar() {
    mano = revolver(EN_JUEGO.flatMap(m => TIPOS.map(([k, t]) => ({ m, k, t, txt: m[k] }))));
    elegida = null; puestas = 0;
    cols.innerHTML = '';
    EN_JUEGO.forEach(m => {
      const col = h('button', { class: 'cp-col cm-col jg-col', onclick: () => poner(m) },
        h('div', { class: 'cm-dib', html: m.svg }), h('h4', {}, m.n), h('small', {}, m.a),
        ...TIPOS.map(([k, t]) => { const c = h('span', { class: 'jg-celda' }, h('b', {}, t)); celdas[m.id + k] = c; return c; }));
      cols.append(col);
    });
    nota.textContent = `${mano.length} tarjetas por ordenar.`;
    pintarMano();
  }
  function pintarMano() {
    zonaMano.innerHTML = '';
    mano.slice(0, 4).forEach(c => zonaMano.append(h('button', { class: 'jg-carta', 'aria-pressed': String(c === elegida), 'data-m': c.m.id, onclick: () => { elegida = c; sonido.tocar('agarrar'); pintarMano(); } },
      h('b', {}, c.t), h('span', {}, c.txt))));
    if (!mano.length) zonaMano.append(h('p', { class: 'jg-fin' }, '✓ Las 15 tarjetas están en su lugar. Cada modelo nació de una evidencia y dejó algo sin explicar.'));
  }
  function poner(m) {
    if (!elegida) { nota.textContent = 'Primero toque una tarjeta de arriba.'; return; }
    const c = elegida;
    if (c.m !== m) { sonido.tocar('aviso'); nota.textContent = `Esa tarjeta no es de ${nombre(m)}. Piense qué se sabía en ${m.a}.`; return; }
    celdas[m.id + c.k].append(h('span', {}, c.txt));
    celdas[m.id + c.k].classList.add('ok');
    mano = mano.filter(x => x !== c); elegida = null; puestas++; sonido.tocar(mano.length ? 'acierto' : 'acierto:logro');
    if (!mano.some(x => x.m === m)) { hito(CLAVE, m.id); nota.textContent = `✓ Completó ${nombre(m)}.`; }
    else nota.textContent = `✓ Bien. Quedan ${mano.length} tarjetas.`;
    pintarMano();
  }
  empezar();
  return pegarSobreBarra(app, el);
}

export function tableroModelos(app) {
  let pregunta = null;
  const cols = h('div', { class: 'cp-cols' }, ...MODELOS.map(m => {
    const col = h('div', { class: 'cp-col cm-col' },
      h('div', { class: 'cm-dib', html: m.svg }), h('h4', {}, m.n), h('small', {}, m.a),
      h('p', {}, m.idea),
      h('b', {}, 'Evidencia'), h('p', {}, m.prueba),
      h('b', {}, m.id === 'cuantico' ? 'Hoy' : 'Le faltaba'), h('p', {}, m.falto),
      h('button', { class: 'btn mini', onclick: () => app.irModo('modelos', m.id) }, 'Ver en 3D'));
    col.dataset.id = m.id;
    return col;
  }));
  const nota = h('p', { class: 'cp-nota', 'aria-live': 'polite' });
  const chips = PREGUNTAS.map(([t], i) => h('button', { class: 'chip cp-chip', 'aria-pressed': 'false', onclick: () => { pregunta = pregunta === i ? null : i; pintar(); } }, t));
  const el = h('section', { class: 'tablero cp cm', 'aria-label': 'Comparación de los modelos atómicos' },
    h('div', { class: 'tb-cab' }, h('div', {}, h('h3', {}, '¿Cómo cambió la idea de átomo?'), h('p', {}, 'Haga una pregunta y vea qué modelos responden que sí.'))),
    h('div', { class: 'cp-chips' }, ...chips), cols, nota);
  function pintar() {
    chips.forEach((c, i) => c.setAttribute('aria-pressed', String(i === pregunta)));
    const si = pregunta === null ? null : PREGUNTAS[pregunta][1];
    [...cols.children].forEach(c => { c.classList.toggle('resalta', !!si && si.includes(c.dataset.id)); c.classList.toggle('apaga', !!si && !si.includes(c.dataset.id)); });
    nota.textContent = si ? `Responden que sí: ${MODELOS.filter(m => si.includes(m.id)).map(m => m.n.replace('­', '')).join(', ')}.` : 'Cada modelo conservó lo que funcionaba y corrigió lo que la evidencia mostró que faltaba.';
  }
  pintar();
  return pegarSobreBarra(app, el);
}
