// Clasificar muestras mirando sus partículas: se arrastran (o se tocan) hasta el grupo que les corresponde
import { h, boton } from '../../ui.js';
import { colorDe, radioCov } from '../../quimica.js';
import { definirHitos, hito } from '../../progreso.js';
import { rnd } from '../comun.js';
import { sinPista } from '../../docente.js';

const GRUPOS = [
  { id: 'elemento', t: 'Elemento', d: 'Un solo tipo de átomo', clase: 'pura' },
  { id: 'compuesto', t: 'Compuesto', d: 'Átomos distintos unidos en proporción fija', clase: 'pura' },
  { id: 'homogenea', t: 'Mezcla homogénea', d: 'Varias sustancias repartidas de forma pareja', clase: 'mezcla' },
  { id: 'heterogenea', t: 'Mezcla heterogénea', d: 'Varias sustancias que quedan en zonas separadas', clase: 'mezcla' },
];

// Partículas dibujadas en 2D: átomos [símbolo, x, y] en unidades de 1 = radio de un átomo de oxígeno
const R = (s) => 7.2 * (0.35 + 0.9 * radioCov(s));
const MOLDES = {
  He: [['He', 0, 0]], Ar: [['Ar', 0, 0]], Na: [['Na', 0, 0]], Cl: [['Cl', 0, 0]], Fe: [['Fe', 0, 0]],
  O2: [['O', -5.5, 0], ['O', 5.5, 0]], N2: [['N', -5, 0], ['N', 5, 0]],
  H2O: [['O', 0, -2], ['H', -7, 4], ['H', 7, 4]], CO2: [['O', -11, 0], ['C', 0, 0], ['O', 11, 0]],
  aceite: [['C', -12, 2], ['C', -6, -3], ['C', 0, 2], ['C', 6, -3], ['C', 12, 2]],
  S8: Array.from({ length: 8 }, (_, i) => ['S', 10 * Math.cos(i * Math.PI / 4), 10 * Math.sin(i * Math.PI / 4)]),
};

// reparte las moléculas en una cuadrícula con un poco de azar para que no se amontonen
function repartir(lista, x0, y0, ancho, alto, cols, giro = true) {
  const filas = Math.ceil(lista.length / cols), cw = ancho / cols, ch = alto / filas;
  return lista.map((tipo, i) => ({ tipo, x: x0 + cw * (i % cols + 0.5) + rnd(-2, 2), y: y0 + ch * (Math.floor(i / cols) + 0.5) + rnd(-2, 2), a: giro ? rnd(0, 360) : 0 }));
}
const mezclar = (L) => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const veces = (...pares) => mezclar(pares.flatMap(([t, n]) => Array(n).fill(t)));

const MUESTRAS = [
  { id: 'he', g: 'elemento', n: 'Helio', arma: () => repartir(veces(['He', 12]), 0, 0, 150, 110, 4), p: 'Todas las partículas son átomos sueltos del mismo tipo.' },
  { id: 'o2', g: 'elemento', n: 'Oxígeno (O₂)', arma: () => repartir(veces(['O2', 9]), 0, 0, 150, 110, 3), p: 'Hay moléculas, pero cada una tiene átomos de un solo tipo: sigue siendo un elemento.' },
  { id: 'agua', g: 'compuesto', n: 'Agua (H₂O)', arma: () => repartir(veces(['H2O', 9]), 0, 0, 150, 110, 3), p: 'Todas las moléculas son iguales y cada una une H y O en proporción 2 a 1.' },
  { id: 'co2', g: 'compuesto', n: 'Dióxido de carbono', arma: () => repartir(veces(['CO2', 8]), 0, 0, 150, 110, 2), p: 'Una sola clase de molécula, formada por dos elementos distintos (C y O).' },
  { id: 'aire', g: 'homogenea', n: 'Aire', arma: () => repartir(veces(['N2', 8], ['O2', 3], ['Ar', 1]), 0, 0, 150, 110, 4), p: 'Son varias sustancias (N₂, O₂, Ar) sin unirse entre sí y repartidas de forma pareja.' },
  { id: 'salmuera', g: 'homogenea', n: 'Agua con sal', arma: () => repartir(veces(['H2O', 8], ['Na', 2], ['Cl', 2]), 0, 0, 150, 110, 4), p: 'La sal se separa en iones que quedan repartidos entre las moléculas de agua: no se distinguen sus partes.' },
  { id: 'aceite', g: 'heterogenea', n: 'Agua y aceite', arma: () => [...repartir(veces(['aceite', 4]), 0, 2, 150, 42, 2, false), ...repartir(veces(['H2O', 8]), 0, 52, 150, 56, 4)], p: 'El aceite queda arriba y el agua abajo: se distinguen dos partes.' },
  { id: 'feS', g: 'heterogenea', n: 'Hierro y azufre en polvo', arma: () => [...repartir(veces(['Fe', 12]), 0, 6, 66, 100, 3, false), ...repartir(veces(['S8', 4]), 74, 6, 76, 100, 2)], p: 'Quedan zonas de hierro y zonas de azufre, sin unirse: un imán podría separarlas.' },
];

const NS = 'http://www.w3.org/2000/svg';
function dibujo(muestra) {
  let s = '';
  for (const m of muestra.arma()) {
    const molde = MOLDES[m.tipo];
    s += `<g transform="translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${m.a.toFixed(0)})">`;
    // enlaces primero y átomos encima
    for (let i = 1; i < molde.length; i++) {
      const de = m.tipo === 'H2O' ? molde[0] : molde[i - 1];
      s += `<line x1="${de[1]}" y1="${de[2]}" x2="${molde[i][1]}" y2="${molde[i][2]}" class="tb-enl"/>`;
    }
    if (m.tipo === 'S8') s += `<line x1="${molde[7][1]}" y1="${molde[7][2]}" x2="${molde[0][1]}" y2="${molde[0][2]}" class="tb-enl"/>`;
    for (const [sim, x, y] of molde) s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(R(sim) * (m.tipo === 'S8' ? 0.55 : 0.98)).toFixed(1)}" fill="${colorDe(sim)}" class="tb-at"/>`;
    s += '</g>';
  }
  return `<svg viewBox="-6 -6 162 122" aria-hidden="true">${s}</svg>`;
}
const leyenda = (muestra) => {
  const sims = [...new Set(muestra.arma().flatMap(m => MOLDES[m.tipo].map(a => a[0])))];
  return h('span', { class: 'tb-ley' }, ...sims.map(x => h('span', {}, h('i', { style: { background: colorDe(x) } }), x)));
};

export function crearClasificador(app) {
  definirHitos('materia/mezclas', 1);
  let elegida = null, hechas = 0, arrastre = null;
  const aviso = h('p', { class: 'tb-aviso', role: 'status', 'aria-live': 'polite' });
  const cuenta = h('b', { class: 'tb-cuenta' });
  const bandeja = h('div', { class: 'tb-bandeja' });
  const cubos = {};
  const columna = (clase, titulo) => h('div', { class: 'tb-clase tb-' + clase }, h('h4', {}, titulo),
    h('div', { class: 'tb-cubos' }, ...GRUPOS.filter(g => g.clase === clase).map(g => {
      const dentro = h('div', { class: 'tb-dentro' });
      const cubo = h('div', { class: 'tb-cubo', role: 'button', tabindex: '0', onclick: () => { if (elegida) soltar(elegida, g.id); }, onkeydown: (e) => { if ((e.key === 'Enter' || e.key === ' ') && elegida) { e.preventDefault(); soltar(elegida, g.id); } } },
        h('b', {}, g.t), h('small', {}, g.d), dentro);
      cubo.dataset.g = g.id; cubos[g.id] = { cubo, dentro };
      return cubo;
    })));

  const el = h('section', { class: 'tablero', 'aria-label': 'Clasificar muestras' },
    h('div', { class: 'tb-cab' }, h('div', {}, h('h3', {}, 'Mire las partículas y lleve cada muestra a su grupo'), h('p', {}, 'Arrástrela, o tóquela y luego toque el grupo.')), cuenta, boton('Otra vez', () => empezar())),
    bandeja, aviso, h('div', { class: 'tb-grupos' }, columna('pura', 'Sustancias puras'), columna('mezcla', 'Mezclas')));

  const decir = (t, tipo) => { aviso.textContent = t; aviso.className = 'tb-aviso' + (tipo ? ' ' + tipo : ''); };
  const elegir = (ficha) => {
    elegida = elegida === ficha ? null : ficha;
    bandeja.querySelectorAll('.tb-ficha').forEach(x => x.setAttribute('aria-pressed', String(x === elegida)));
  };

  function soltar(ficha, grupo) {
    const m = ficha.muestra;
    elegida = null; ficha.setAttribute('aria-pressed', 'false');
    if (m.g !== grupo) {
      ficha.classList.remove('no'); void ficha.offsetWidth; ficha.classList.add('no');
      decir(sinPista(app, `Todavía no. Pista: ${m.p}`), 'mal');
      return;
    }
    hechas++;
    ficha.classList.add('lista'); ficha.disabled = true;
    ficha.querySelector('.tb-nom').textContent = m.n;
    cubos[grupo].dentro.append(ficha);
    cuenta.textContent = `${hechas} de ${MUESTRAS.length}`;
    decir(`Correcto: ${m.n}. ${m.p}`, 'bien');
    if (hechas === MUESTRAS.length) { hito('materia/mezclas', 'clasificar'); decir('¡Clasificó las 8 muestras! Elementos y compuestos son sustancias puras; en las mezclas hay más de una sustancia.', 'bien'); }
  }

  const sobre = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('.tb-cubo') : null; };
  const marcar = (cubo) => Object.values(cubos).forEach(c => c.cubo.classList.toggle('encima', c.cubo === cubo));
  // Un solo arrastre a la vez (Fase 10A): el puntero queda capturado por la ficha y todo se escucha ahí, no en window.
  // El clon es un nodo suelto de <body>: se registra en app.efimeros para que lo barran irModo, blur, Escape y pagehide.
  const suyo = (e) => !!arrastre && e.pointerId === arrastre.pid;
  function mover(e) {
    if (!suyo(e)) return;
    if (!arrastre.sombra) {
      if (Math.hypot(e.clientX - arrastre.x, e.clientY - arrastre.y) < 6) return;
      const { ficha } = arrastre;
      const sombra = ficha.cloneNode(true);
      sombra.className = 'tb-sombra'; // sin las clases de la ficha (lejos, no…) ni su animación
      sombra.removeAttribute('aria-pressed'); sombra.removeAttribute('aria-label');
      sombra.setAttribute('aria-hidden', 'true'); sombra.tabIndex = -1;
      sombra.style.width = `${arrastre.w}px`;
      sombra.style.transform = `translate(${e.clientX - arrastre.dx}px, ${e.clientY - arrastre.dy}px)`; // antes de entrar a la página
      arrastre.sombra = sombra;
      document.body.append(sombra);
      app.efimeros.poner(sombra, () => fin(null, true));
      ficha.classList.add('lejos');
    }
    arrastre.sombra.style.transform = `translate(${e.clientX - arrastre.dx}px, ${e.clientY - arrastre.dy}px)`;
    marcar(sobre(e.clientX, e.clientY));
  }
  // e puede ser null (barrido global, Escape, cambio de sección): se cancela el arrastre y se borra el clon
  function fin(e, cancelado) {
    if (!arrastre) return;
    const { ficha, sombra, pid } = arrastre;
    arrastre = null; marcar(null);
    for (const [t, f] of [['pointermove', mover], ['pointerup', subir], ['pointercancel', cortar], ['lostpointercapture', cortar]]) ficha.removeEventListener(t, f);
    try { if (ficha.hasPointerCapture(pid)) ficha.releasePointerCapture(pid); } catch (_) { /* ya se soltó */ }
    ficha.classList.remove('lejos');
    if (!sombra) return; // fue un toque: lo atiende el clic
    app.efimeros.soltar(sombra);
    sombra.remove();
    ficha.recienArrastrada = true; setTimeout(() => { ficha.recienArrastrada = false; }, 0);
    const cubo = cancelado || !e ? null : sobre(e.clientX, e.clientY);
    if (cubo) soltar(ficha, cubo.dataset.g);
  }
  const subir = (e) => { if (suyo(e)) fin(e, false); };
  const cortar = (e) => { if (suyo(e)) fin(e, true); };

  function empezar() {
    hechas = 0; elegida = null;
    bandeja.innerHTML = ''; Object.values(cubos).forEach(c => { c.dentro.innerHTML = ''; });
    cuenta.textContent = `0 de ${MUESTRAS.length}`;
    decir('');
    mezclar([...MUESTRAS]).forEach((m, i) => {
      const ficha = h('button', {
        class: 'tb-ficha', 'aria-pressed': 'false', 'aria-label': `Muestra ${i + 1}`,
        onclick: (e) => { e.stopPropagation(); if (!ficha.recienArrastrada) elegir(ficha); },
        onpointerdown: (e) => {
          if (e.button > 0 || ficha.disabled) return;
          if (arrastre) fin(null, true); // un segundo toque cierra el primer arrastre (y borra su clon) antes de empezar
          const r = ficha.getBoundingClientRect(); // desfase y ancho reales: valen también con el Modo docente
          arrastre = { ficha, pid: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, sombra: null };
          try { ficha.setPointerCapture(e.pointerId); } catch (_) { /* sin captura: igual funciona con lo demás */ }
          ficha.addEventListener('pointermove', mover); ficha.addEventListener('pointerup', subir);
          ficha.addEventListener('pointercancel', cortar); ficha.addEventListener('lostpointercapture', cortar);
        },
      }, h('span', { class: 'tb-dib', html: dibujo(m) }), h('span', { class: 'tb-nom' }, `Muestra ${i + 1}`), leyenda(m));
      ficha.muestra = m; ficha.dataset.g = m.g;
      bandeja.append(ficha);
    });
  }

  // el tablero ocupa lo que dejan libre el panel de la izquierda y la barra de abajo
  const ajustar = () => {
    const A = app.raiz.getBoundingClientRect(), b = app.barra.getBoundingClientRect();
    el.style.bottom = b.height ? `${Math.max(8, A.bottom - b.top + 8)}px` : '12px';
  };
  const ro = new ResizeObserver(ajustar); ro.observe(app.barra); ro.observe(app.raiz);
  app.raiz.append(el);
  empezar();
  requestAnimationFrame(ajustar);

  return {
    el,
    quitar() { fin(null, true); ro.disconnect(); el.remove(); },
  };
}
