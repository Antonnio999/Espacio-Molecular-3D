// Armar la tabla periódica: 1) ubicar elementos por su configuración electrónica, 2) el rompecabezas de Mendeléiev
import * as THREE from 'three';
import { h, seccion, segmentado, boton } from '../../ui.js';
import { EL, porZ, configuracion, configTexto } from '../../quimica.js';
import { NIVELES, NOMBRE_FAMILIA, alcance, posicion, familia, capasDe, textoCapas, textoCarta, pistaTexto, claveCasilla } from '../../armar_tabla_textos.js';
import { PALETA, PALETA_SEGURA } from '../paleta_tabla.js';
import { definirHitos, hito } from '../../progreso.js';
import { respuestaOculta, botonMostrar } from '../../docente.js';
import { texto, pegarSobreBarra } from '../comun.js';
import { sonido } from '../../sonido.js';

const CLAVE = 'tabla/armar';
const CUANTOS = 10;
const revolver = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
// color de cada familia: los mismos de la Tabla periódica 3D (tinta oscura con contraste AA sobre todos)
const SERIE = NOMBRE_FAMILIA;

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

function porConfiguracion(app) {
  const S = app.sesion;
  const oscura = () => document.documentElement.dataset.tema === 'daltonismo';
  const colorFam = (z) => (oscura() ? PALETA_SEGURA : PALETA).serie[SERIE[familia(z)]];
  const ZDE = {}; alcance('completa').forEach((z) => { ZDE[claveCasilla(z)] = z; });
  const guardado = (n) => (S ? S.leer(`armar_tabla/${n}`, null) : null);
  let nivel = S ? S.leer('armar_tabla/nivel', 'base') : 'base';
  if (!NIVELES[nivel]) nivel = 'base';
  let est = null, pista = 0, verConf = false, guiado = false, ultimo = null;
  const carta = h('div', { class: 'at-carta' });
  const nota = h('p', { class: 'cp-nota', 'aria-live': 'polite', style: { whiteSpace: 'pre-line' } });
  const rejilla = h('div', { class: 'at-tabla', role: 'group', 'aria-label': 'Tabla periódica completa' });
  const el = h('div', { class: 'at-parte' }, carta, nota, h('div', { class: 'at-scroll' }, rejilla));
  const celdas = {};
  const total = () => alcance(nivel).length;
  const enNivel = (z) => z <= NIVELES[nivel].hasta;
  const actual = () => (est && est.ronda.k < est.ronda.lista.length ? est.ronda.lista[est.ronda.k] : null);
  const guardar = () => { if (S) S.guardar(`armar_tabla/${nivel}`, { parte: 'configuracion', puestos: est.puestos, ronda: est.ronda }); };
  function nuevaRonda() {
    const faltan = alcance(nivel).filter((z) => !est.puestos.includes(z));
    est.ronda = { lista: revolver(faltan).slice(0, CUANTOS), k: 0 };
    pista = 0;
  }
  // primera vez de la sesión: el hidrógeno ya puesto y tres líneas que explican el porqué
  function ejemplo() {
    est = { puestos: [1], ronda: { lista: [], k: 0 } };
    nuevaRonda();
    guiado = true;
    if (S) S.guardar('armar_tabla/ejemplo', true);
    nota.textContent = 'Ejemplo: el hidrógeno (H) ya quedó en el período 1, grupo 1.\nPor qué: Z = 1, tiene 1 capa y 1 electrón de valencia.\nAhora siga usted: lea la carta y toque su casillero.';
  }
  function cargar() {
    guiado = false;
    const g = guardado(nivel), validos = g && Array.isArray(g.puestos) && g.ronda && Array.isArray(g.ronda.lista);
    if (validos) { est = { puestos: g.puestos.filter((z) => enNivel(z)), ronda: g.ronda }; pista = 0; nota.textContent = 'Toque el casillero donde va el elemento.'; }
    else if (S && !S.leer('armar_tabla/ejemplo', false)) { ejemplo(); }
    else { est = { puestos: [], ronda: { lista: [], k: 0 } }; nuevaRonda(); nota.textContent = 'Toque el casillero donde va el elemento.'; }
    guardar(); construir(); pintar();
  }
  function construir() {
    rejilla.innerHTML = ''; Object.keys(celdas).forEach((k) => delete celdas[k]);
    rejilla.classList.toggle('base', nivel === 'base'); // en el celular vertical, el nivel base muestra solo los grupos que se usan
    const poner = (nodo, fila, col) => { nodo.style.gridRow = String(fila); nodo.style.gridColumn = String(col); rejilla.append(nodo); return nodo; };
    for (let g = 1; g <= 18; g++) poner(h('span', { class: 'at-cab' + (g > 2 && g < 13 ? ' at-medio' : '') }, String(g)), 1, g + 1);
    for (let p = 1; p <= 7; p++) {
      poner(h('span', { class: 'at-cab at-per' + (p > 4 ? ' at-medio' : '') }, `P${p}`), p + 1, 1);
      for (let g = 1; g <= 18; g++) {
        const clave = `${p}-${g}`, z = ZDE[clave];
        if (z == null) {
          if (g === 3 && (p === 6 || p === 7)) poner(h('button', { class: 'at-celda at-marca', type: 'button', 'aria-label': `Período ${p}, grupo 3: ${p === 6 ? 'lantánidos' : 'actínidos'}, en la fila de abajo`, style: { '--fam': colorFam(p === 6 ? 57 : 89) }, onclick: () => { nota.textContent = `Aquí empiezan los ${p === 6 ? 'lantánidos' : 'actínidos'}: van en su fila, bajo la tabla.`; } }, h('small', {}, p === 6 ? '57-71' : '89-103')), p + 1, g + 1);
          continue;
        }
        celdas[clave] = poner(celda(clave, z, `Período ${p}, grupo ${g}`), p + 1, g + 1);
      }
    }
    [['L', 'Lantánidos', 57, 9], ['A', 'Actínidos', 89, 10]].forEach(([c, nombre, z0, fila]) => {
      poner(h('span', { class: 'at-cab at-cab-f at-medio' }, nombre), fila, 1);
      for (let col = 1; col <= 15; col++) { const clave = `${c}${col}`; celdas[clave] = poner(celda(clave, z0 + col - 1, `${nombre}, columna ${col}`), fila, col + 3); }
    });
  }
  function celda(clave, z, etiqueta) {
    const c = h('button', { class: 'at-celda', type: 'button', 'data-z': String(z), 'aria-label': etiqueta, style: { '--fam': colorFam(z) }, onclick: () => intentar(clave) });
    return c;
  }
  function pintarCeldas() {
    Object.entries(celdas).forEach(([clave, c]) => {
      const z = ZDE[clave], puesto = est.puestos.includes(z), dentro = enNivel(z);
      c.classList.toggle('ok', puesto); c.classList.toggle('fuera', !dentro);
      c.disabled = puesto || !dentro;
      c.innerHTML = puesto ? `<b>${porZ(z).s}</b><small>${z}</small>` : '';
      if (puesto) c.setAttribute('aria-label', `${porZ(z).n}, número atómico ${z}`);
    });
  }
  function pintar() {
    pintarCeldas();
    carta.innerHTML = '';
    const z = actual();
    if (z == null) {
      const completo = est.puestos.length >= total();
      carta.append(h('b', {}, completo ? `✓ Completó el nivel: ${total()} elementos ubicados.` : `✓ Ubicó los ${est.ronda.lista.length} elementos de esta ronda.`),
        h('span', {}, 'El período es el número de capas; el grupo, los electrones del último nivel (en los de transición, la columna).'),
        completo ? h('span', {}, 'Para repetirlo, toque «Empezar de nuevo».') : boton('Otra ronda ›', () => { nuevaRonda(); guardar(); nota.textContent = 'Toque el casillero donde va el elemento.'; pintar(); }, 'primario'));
      return;
    }
    const t = textoCarta(est.ronda.k + 1, est.ronda.lista.length, z);
    carta.append(h('small', {}, t.avance), h('b', {}, t.dato));
    if (pista >= 1) carta.append(h('span', {}, pistaTexto(z, 1)));
    if (pista >= 2) {
      const capas = capasDe(z);
      if (capas) carta.append(h('span', { class: 'at-capas', 'aria-label': textoCapas(capas) }, ...capas.map((n, i) => h('i', { class: 'at-capa', title: `Capa ${i + 1}` }, h('small', {}, `Capa ${i + 1}`), String(n)))));
      else carta.append(h('span', {}, pistaTexto(z, 2)));
    }
    if (verConf && capasDe(z)) carta.append(h('span', { html: configTexto(configuracion(z)) }));
    if (pista < 2) carta.append(boton(pista ? 'Más pista' : 'Pista', () => { pista++; pintar(); }, 'mini'));
  }
  function mensaje(z, clave) {
    const p = posicion(z), c = clave.match(/^([LA])(\d+)$/), capas = capasDe(z);
    if (p.fila) {
      if (!c) return `${porZ(z).n} es ${p.fila === 'lantanidos' ? 'un lantánido' : 'un actínido'}: va en la fila aparte de abajo, no dentro de la tabla.`;
      if (c[1] !== (p.fila === 'lantanidos' ? 'L' : 'A')) return `Esa es la otra fila: ${porZ(z).n} es ${p.fila === 'lantanidos' ? 'un lantánido' : 'un actínido'}.`;
      return `Revise la columna: dentro de su fila, ${porZ(z).n} es el ${p.columna}.º, contando desde la izquierda.`;
    }
    if (c) return `Esa fila es de lantánidos y actínidos. Este elemento va en el período ${p.periodo}.`;
    const [pp, gg] = clave.split('-').map(Number);
    if (pp !== p.periodo) return capas ? `Revise el período: tiene ${capas.length} ${capas.length === 1 ? 'nivel' : 'niveles'} de energía.` : 'Revise el período. Toque «Pista» para ayudarse.';
    if (gg !== p.grupo) return z === 2 ? 'El helio tiene su único nivel completo: va con los gases nobles.' : capas && z <= 20 ? `Revise el grupo: en el último nivel hay ${capas[capas.length - 1]} ${capas[capas.length - 1] === 1 ? 'electrón' : 'electrones'}.` : 'Revise el grupo. Toque «Pista» para ayudarse.';
    return '';
  }
  function intentar(clave) {
    const z = actual();
    if (z == null) return;
    if (clave !== claveCasilla(z)) { sonido.tocar('aviso'); nota.textContent = mensaje(z, clave); return; }
    colocar(z);
  }
  function colocar(z) {
    est.puestos.push(z); est.ronda.k++; pista = 0; guiado = false;
    const p = posicion(z);
    nota.textContent = `✓ ${porZ(z).n}: ${p.fila ? `${p.fila === 'lantanidos' ? 'lantánidos' : 'actínidos'}, columna ${p.columna}` : `período ${p.periodo}, grupo ${p.grupo}`}.`;
    sonido.tocar('nota', { x: (z - 1) / 117 }); // el tono sube con el número atómico
    if (est.ronda.k >= est.ronda.lista.length) { sonido.tocar('acierto:logro'); hito(CLAVE, 'configuracion'); }
    guardar(); pintar();
  }
  function empezar() { // «Empezar de nuevo»: borra solo el nivel activo y vuelve a cero (sin el ejemplo)
    if (S) S.borrar(`armar_tabla/${nivel}`);
    est = { puestos: [], ronda: { lista: [], k: 0 } }; nuevaRonda(); guiado = false;
    nota.textContent = 'Toque el casillero donde va el elemento.';
    guardar(); construir(); pintar();
  }
  function cambiarNivel(n) {
    if (!NIVELES[n] || n === nivel) return nivel;
    nivel = n; if (S) S.guardar('armar_tabla/nivel', n);
    cargar(); return nivel;
  }
  // ganchos para las pruebas (guion-fase10b)
  const gancho = {
    nivel: (x) => (x ? cambiarNivel(x) : nivel), total, puestos: () => est.puestos.length,
    casillas: () => rejilla.querySelectorAll('.at-celda[data-z]:not(.fuera)').length,
    ponerPrueba: (n) => { empezar(); for (let i = 0; i < n; i++) { const z = alcance(nivel)[i]; est.puestos.push(z); } est.ronda.lista = est.ronda.lista.filter((z) => !est.puestos.includes(z)); est.ronda.k = 0; guardar(); pintar(); return est.puestos.length; },
    ponerCarta: (z) => { const n = est.ronda.lista.length; est.ronda.lista = [z, ...est.ronda.lista.filter((x) => x !== z && !est.puestos.includes(x))].slice(0, n); est.ronda.k = 0; pista = 0; guardar(); pintar(); },
    carta: () => actual(), nota: () => nota.textContent, pista: (n) => { pista = n; pintar(); },
    intentar, guiado: () => guiado, ronda: () => est.ronda.lista.length,
  };
  cargar();
  return { el, empezar, nivel: () => nivel, cambiarNivel, verConfiguracion: (v) => { verConf = v; pintar(); }, gancho };
}

function comoMendeleiev(app) {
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
    mano.forEach(c => zonaMano.append(h('button', { class: 'jg-carta', 'aria-pressed': String(c === elegida), 'data-col': String(c.col), onclick: () => { elegida = c; sonido.tocar('agarrar'); pintar(); },
      html: `<b>${c.s} · ${EL[c.s].n}</b><span>Masa ${c.m} · óxido ${c.ox}</span>` })));
  }
  function poner(col, c) {
    if (!elegida) { nota.textContent = mano.length ? 'Primero toque una tarjeta de arriba.' : 'Esos casilleros quedaron vacíos.'; return; }
    if (elegida.col !== col) { sonido.tocar('aviso'); nota.textContent = `El óxido de ${EL[elegida.s].n.toLowerCase()} es ${elegida.ox}: no se parece a los de la columna ${ROMANOS[col]} (${OXIDOS[col]}).`; return; }
    c.innerHTML = `<b>${elegida.s}</b><small>${elegida.m} · ${elegida.ox}</small>`; c.classList.add('ok'); c.disabled = true;
    mano = mano.filter(x => x !== elegida); elegida = null; sonido.tocar('acierto');
    nota.textContent = mano.length ? `✓ Bien. Quedan ${mano.length}.` : 'Quedaron dos casilleros sin elemento.';
    pintar();
    if (!mano.length) preguntar();
  }
  function preguntar() {
    [2, 3].forEach(i => huecos[i].classList.add('hueco'));
    const res = h('p', { class: 'preg-res' });
    let marcada = null;
    const contestar = (bien, vista = false) => {
      if (bien || !vista) sonido.tocar(bien ? 'acierto' : 'aviso');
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
  const S = app.sesion;
  let parte = null, idParte = 'configuracion';
  const cuerpo = h('div', { class: 'at-cuerpo' });
  const titulo = h('h3', {});
  const ayuda = h('p', {});
  const caja = h('section', { class: 'tablero cp at', 'aria-label': 'Armar la tabla periódica' },
    h('div', { class: 'tb-cab' }, h('div', {}, titulo, ayuda), h('button', { class: 'btn mini', onclick: () => parte.empezar() }, 'Empezar de nuevo')),
    cuerpo);
  const PARTES = {
    configuracion: [porConfiguracion, 'Ubique cada elemento en la tabla', 'Lea la carta y toque el casillero donde va. Los colores muestran la familia de cada elemento.'],
    mendeleiev: [comoMendeleiev, 'El rompecabezas de Mendeléiev (1869)', 'Sin saber de electrones, ordenó por masa y por propiedades parecidas.'],
  };
  // panel: nivel y configuración electrónica solo en la parte «Por configuración»
  const nivelSel = segmentado(Object.entries(NIVELES).map(([k, v]) => [k, v.nombre]), S ? S.leer('armar_tabla/nivel', 'base') : 'base', (v) => { if (parte && parte.cambiarNivel) parte.cambiarNivel(v); });
  const chk = h('input', { type: 'checkbox', id: 'atConf' });
  chk.addEventListener('change', () => { if (parte && parte.verConfiguracion) parte.verConfiguracion(chk.checked); });
  const bloqueNivel = seccion('Nivel del desafío', nivelSel, h('label', { class: 'at-chk', for: 'atConf' }, chk, ' Mostrar configuración electrónica'));
  function poner(id) {
    idParte = id;
    const [hacer, t, a] = PARTES[id];
    parte = hacer(app); titulo.textContent = t; ayuda.textContent = a;
    cuerpo.innerHTML = ''; cuerpo.append(parte.el);
    bloqueNivel.hidden = id !== 'configuracion';
    if (id === 'configuracion') { chk.checked = false; app.extra.armarTabla = parte.gancho; }
  }
  app.panel.append(
    texto('La posición de un elemento en la tabla dice cómo están ordenados sus electrones, y eso explica sus propiedades.'),
    seccion('Juego', segmentado([['configuracion', 'Por configuración'], ['mendeleiev', 'Como Mendeléiev']], idParte, poner)),
    bloqueNivel);
  poner('configuracion');
  const pegado = pegarSobreBarra(app, caja);
  return { actualizar() {}, caja: () => new THREE.Box3(new THREE.Vector3(-5, -3, 0), new THREE.Vector3(5, 3, 0)), salir() { pegado.quitar(); } };
}
