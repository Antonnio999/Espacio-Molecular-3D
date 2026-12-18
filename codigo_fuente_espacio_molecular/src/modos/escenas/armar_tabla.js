// Armar la tabla periódica: 1) ubicar elementos por su configuración electrónica, 2) el rompecabezas de Mendeléiev
import * as THREE from 'three';
import { h, seccion, segmentado, boton } from '../../ui.js';
import { EL, porZ, configuracion, porNivel, configTexto } from '../../quimica.js';
import { definirHitos, hito } from '../../progreso.js';
import { respuestaOculta, botonMostrar } from '../../docente.js';
import { texto, pegarSobreBarra } from '../comun.js';

const CLAVE = 'tabla/armar';
const GRUPOS = [1, 2, 13, 14, 15, 16, 17, 18];
const CUANTOS = 10;
const revolver = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const lugar = (z) => {
  const niv = porNivel(configuracion(z));
  const ult = niv[niv.length - 1];
  return { periodo: niv.length, grupo: z === 2 ? 18 : ult <= 2 ? ult : ult + 10, niveles: niv };
};

// masa, fórmula del óxido y columna de cada carta del rompecabezas (datos que manejaba Mendeléiev)
const OXIDOS = ['R₂O', 'RO', 'R₂O₃', 'RO₂', 'R₂O₅', 'RO₃', 'R₂O₇'];
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const FIJAS = [
  [['Li', '7'], ['Be', '9'], ['B', '11'], ['C', '12'], ['N', '14'], ['O', '16'], ['F', '19']],
  [['Na', '23'], ['Mg', '24'], ['Al', '27'], ['Si', '28'], ['P', '31'], ['S', '32'], ['Cl', '35,5']],
];
const CARTAS = [
  { s: 'Cu', m: '63,5', ox: 'Cu₂O', col: 0 }, { s: 'Zn', m: '65', ox: 'ZnO', col: 1 }, { s: 'As', m: '75', ox: 'As₂O₅', col: 4 },
  { s: 'Se', m: '79', ox: 'SeO₃', col: 5 }, { s: 'Br', m: '80', ox: 'Br₂O₇', col: 6 },
];

function porConfiguracion() {
  let mano = [], puestos = 0;
  const carta = h('div', { class: 'at-carta' });
  const nota = h('p', { class: 'cp-nota', 'aria-live': 'polite' });
  const rejilla = h('div', { class: 'at-rejilla' });
  const el = h('div', { class: 'at-parte' }, carta, nota, rejilla);
  const celdas = {};
  function empezar() {
    mano = revolver(Array.from({ length: 20 }, (_, i) => i + 1)).slice(0, CUANTOS);
    puestos = 0;
    rejilla.innerHTML = '';
    rejilla.append(h('span', { class: 'at-cab' }, ''), ...GRUPOS.map(g => h('span', { class: 'at-cab' }, `Grupo ${g}`)));
    for (let p = 1; p <= 4; p++) {
      rejilla.append(h('span', { class: 'at-cab' }, `Período ${p}`));
      GRUPOS.forEach(g => {
        const existe = !(p === 1 && g !== 1 && g !== 18);
        const c = h('button', { class: 'at-celda', disabled: !existe, 'aria-label': `Período ${p}, grupo ${g}`, onclick: () => poner(p, g) });
        celdas[`${p}-${g}`] = c; rejilla.append(c);
      });
    }
    nota.textContent = 'Toque el casillero donde va el elemento.';
    pintar();
  }
  function pintar() {
    carta.innerHTML = '';
    if (!mano.length) { carta.append(h('b', {}, `✓ Ubicó los ${CUANTOS} elementos.`), h('span', {}, 'El período es el número de niveles; el grupo, los electrones del último nivel.')); return; }
    const z = mano[0], l = lugar(z);
    carta.append(h('small', {}, `Elemento ${puestos + 1} de ${CUANTOS} · ${z} electrones`), h('b', {}, `Capas: ${l.niveles.join(' · ')}`), h('span', { html: configTexto(configuracion(z)) }));
  }
  function poner(p, g) {
    if (!mano.length) return;
    const z = mano[0], l = lugar(z);
    if (l.periodo !== p) { nota.textContent = `Revise el período: tiene ${l.niveles.length} ${l.niveles.length === 1 ? 'nivel' : 'niveles'} de energía.`; return; }
    if (l.grupo !== g) {
      nota.textContent = z === 2 ? 'El helio tiene su único nivel completo: va con los gases nobles.' : `Revise el grupo: en el último nivel hay ${l.niveles[l.niveles.length - 1]} electrones.`;
      return;
    }
    const { s } = porZ(z);
    const c = celdas[`${p}-${g}`];
    c.innerHTML = `<b>${s}</b><small>${z} · ${EL[s].n}</small>`;
    c.classList.add('ok'); c.disabled = true;
    mano.shift(); puestos++;
    nota.textContent = `✓ ${EL[s].n}: período ${p}, grupo ${g}.`;
    if (!mano.length) hito(CLAVE, 'configuracion');
    pintar();
  }
  empezar();
  return { el, empezar };
}

function comoMendeleiev() {
  let mano = [], elegida = null, respondida = false;
  const zonaMano = h('div', { class: 'at-mano' });
  const nota = h('p', { class: 'cp-nota', 'aria-live': 'polite' });
  const rejilla = h('div', { class: 'at-rejilla mend' });
  const pregunta = h('div', { class: 'preg' });
  const el = h('div', { class: 'at-parte' }, zonaMano, nota, rejilla, pregunta);
  const huecos = [];
  const celda = (s, m, ox) => h('span', { class: 'at-celda ok', html: `<b>${s}</b><small>${m}${ox ? ` · ${ox}` : ''}</small>` });
  function empezar() {
    mano = revolver(CARTAS.slice()); elegida = null; respondida = false;
    rejilla.innerHTML = ''; huecos.length = 0; pregunta.innerHTML = '';
    rejilla.append(h('span', { class: 'at-cab' }, ''), ...ROMANOS.map((r, i) => h('span', { class: 'at-cab' }, `${r} · ${OXIDOS[i]}`)));
    FIJAS.forEach((fila, i) => rejilla.append(h('span', { class: 'at-cab' }, `Fila ${i + 1}`), ...fila.map(([s, m]) => celda(s, m))));
    rejilla.append(h('span', { class: 'at-cab' }, 'Fila 3'));
    for (let col = 0; col < 7; col++) {
      const c = h('button', { class: 'at-celda', 'aria-label': `Fila 3, columna ${ROMANOS[col]}`, onclick: () => poner(col, c) });
      huecos[col] = c; rejilla.append(c);
    }
    nota.textContent = 'Los elementos de una columna forman óxidos parecidos. Ubique las cinco tarjetas en la fila 3.';
    pintar();
  }
  function pintar() {
    zonaMano.innerHTML = '';
    mano.forEach(c => zonaMano.append(h('button', { class: 'jg-carta', 'aria-pressed': String(c === elegida), 'data-col': String(c.col), onclick: () => { elegida = c; pintar(); },
      html: `<b>${c.s} · ${EL[c.s].n}</b><span>Masa ${c.m} · óxido ${c.ox}</span>` })));
  }
  function poner(col, c) {
    if (!elegida) { nota.textContent = mano.length ? 'Primero toque una tarjeta de arriba.' : 'Esos casilleros quedaron vacíos.'; return; }
    if (elegida.col !== col) { nota.textContent = `El óxido de ${EL[elegida.s].n.toLowerCase()} es ${elegida.ox}: no se parece a los de la columna ${ROMANOS[col]} (${OXIDOS[col]}).`; return; }
    c.innerHTML = `<b>${elegida.s}</b><small>${elegida.m} · ${elegida.ox}</small>`; c.classList.add('ok'); c.disabled = true;
    mano = mano.filter(x => x !== elegida); elegida = null;
    nota.textContent = mano.length ? `✓ Bien. Quedan ${mano.length}.` : 'Quedaron dos casilleros sin elemento.';
    pintar();
    if (!mano.length) preguntar();
  }
  function preguntar() {
    [2, 3].forEach(i => huecos[i].classList.add('hueco'));
    const res = h('p', { class: 'preg-res' });
    let marcada = null;
    const contestar = (bien, vista = false) => {
      res.className = `preg-res ${bien || vista ? 'ok' : 'no'}`;
      const hallazgo = 'se descubrieron el <b>galio</b> (1875) y el <b>germanio</b> (1886), con propiedades muy parecidas a las que predijo.';
      res.innerHTML = bien ? `✓ Así fue: ${hallazgo}` : vista ? `Respuesta: que faltaban elementos por descubrir. Después ${hallazgo}` : 'Todavía no. Si se corre el arsénico, ¿su óxido sigue calzando con la columna?';
      if (bien && !respondida) {
        respondida = true; hito(CLAVE, 'mendeleiev');
        huecos[2].innerHTML = '<b>Ga</b><small>69,7 · Ga₂O₃</small>'; huecos[3].innerHTML = '<b>Ge</b><small>72,6 · GeO₂</small>';
      }
    };
    // modo docente: tocar solo marca; la respuesta sale con “Mostrar respuesta”
    const responder = (i) => {
      marcada = i;
      if (!respuestaOculta(app)) { contestar(i === 0); return; }
      botones.forEach((b, k) => b.toggleAttribute('data-elegida', k === i));
      res.className = 'preg-res'; res.textContent = ''; ver.hidden = false;
    };
    const botones = ['Que faltaban elementos por descubrir', 'Que había que correr el As', 'Que la tabla estaba mal'].map((t, i) => boton(t, () => responder(i)));
    const ver = botonMostrar(() => { ver.hidden = true; botones.forEach((b) => b.removeAttribute('data-elegida')); botones[0].classList.add('primario'); contestar(marcada === 0, true); });
    ver.hidden = !respuestaOculta(app);
    pregunta.innerHTML = '';
    pregunta.append(h('b', {}, '¿Qué propuso Mendeléiev para esos huecos?'), ...botones, h('div', { class: 'preg-fila' }, ver, res));
  }
  empezar();
  return { el, empezar };
}

export function escenaArmar(app) {
  definirHitos(CLAVE, 2);
  let parte = null;
  const cuerpo = h('div', { class: 'at-cuerpo' });
  const titulo = h('h3', {});
  const ayuda = h('p', {});
  const caja = h('section', { class: 'tablero cp at', 'aria-label': 'Armar la tabla periódica' },
    h('div', { class: 'tb-cab' }, h('div', {}, titulo, ayuda), h('button', { class: 'btn mini', onclick: () => parte.empezar() }, 'Empezar de nuevo')),
    cuerpo);
  const PARTES = {
    configuracion: [porConfiguracion, 'Ubique por configuración electrónica', 'La tarjeta dice cómo se reparten sus electrones. ¿En qué período y grupo va?'],
    mendeleiev: [comoMendeleiev, 'El rompecabezas de Mendeléiev (1869)', 'Sin saber de electrones, ordenó por masa y por propiedades parecidas.'],
  };
  function poner(id) {
    const [hacer, t, a] = PARTES[id];
    parte = hacer(); titulo.textContent = t; ayuda.textContent = a;
    cuerpo.innerHTML = ''; cuerpo.append(parte.el);
  }
  app.panel.append(
    texto('La posición de un elemento en la tabla dice cómo están ordenados sus electrones, y eso explica sus propiedades.'),
    seccion('Juego', segmentado([['configuracion', 'Por configuración'], ['mendeleiev', 'Como Mendeléiev']], 'configuracion', poner)));
  poner('configuracion');
  const pegado = pegarSobreBarra(app, caja);
  return { actualizar() {}, caja: () => new THREE.Box3(new THREE.Vector3(-5, -3, 0), new THREE.Vector3(5, 3, 0)), salir() { pegado.quitar(); } };
}
