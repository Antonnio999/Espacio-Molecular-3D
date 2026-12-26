// Borde arrastrable del panel «Leer» (solo en computador): cambia su ancho, lo cierra al llevarlo a la izquierda y lo trae de
// vuelta desde la pestaña que queda en la orilla. El cálculo está en ancho_calc.js y el dibujo en plantilla.html.
import { SALA } from './ui.js';
import { leer, escribir } from './almacen.js';
import { limitesPanel, alArrastrar, escalaLetra } from './ancho_calc.js';

const CLAVE = 'panel-ancho'; // { escritorio, sala }: píxeles; sin valor, el ancho de siempre
const PASO = 24;             // con las flechas del teclado

export function iniciarAnchoPanel(app, { trabajo, recordar }) {
  const raiz = app.raiz, panel = document.getElementById('panel'), tirador = document.getElementById('panelTirador'), pestana = document.getElementById('panelPestana');
  const lugar = () => (SALA.matches ? 'sala' : 'escritorio');
  const libre = () => !app.compacto() && !raiz.classList.contains('docente');
  let propio = null, abierto = 'resumen', arrastre = null, pedido = 0, toque = 0;

  function limites() {
    const A = raiz.getBoundingClientRect(), izq = document.getElementById('arribaIzq').getBoundingClientRect().right - A.left;
    // las hojas de la derecha no se tapan: siempre queda una franja de la escena entre medio
    const hojas = [...raiz.querySelectorAll('.panel-der, #graficoVivo, #ficha, #desLista')].filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect().left - A.left);
    return limitesPanel({ ventana: A.width, trabajo: trabajo() ? (SALA.matches ? 412 : 352) : 0, hasta: Math.min(Infinity, ...hojas) - izq - 40 });
  }
  // escribe el ancho elegido (o vuelve al de siempre) y la letra que le corresponde
  function pintar() {
    const usa = propio !== null && libre();
    raiz.classList.toggle('panel-propio', usa);
    if (!usa) return;
    const { min, max } = limites(), w = Math.min(Math.max(propio, min), max);
    raiz.style.setProperty('--w-propio', `${w}px`);
    panel.style.setProperty('--k-leer', String(escalaLetra(w)));
    for (const [k, v] of [['valuenow', w], ['valuemin', min], ['valuemax', max]]) tirador.setAttribute(`aria-${k}`, String(v));
  }
  const acomodar = () => { pintar(); app.medirMarco(); app.encuadrarVivo(); };
  const guardar = () => { const g = { ...leer(CLAVE, {}) }; if (propio === null) delete g[lugar()]; else g[lugar()] = propio; escribir(CLAVE, g); recordar(); };

  /* ---------- arrastrar ---------- */
  function mover(x) {
    const r = alArrastrar(x - arrastre.izq, limites()), ahora = app.panelTamano();
    if (r.cerrado) { if (ahora !== 'cerrado') app.panelEn('cerrado'); return; }
    propio = r.ancho;
    if (ahora === 'cerrado') app.panelEn(abierto);
    acomodar();
  }
  // un solo cambio por cuadro, con la última posición del puntero
  const pedir = (x) => { arrastre.x = x; if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; if (arrastre && arrastre.va) mover(arrastre.x); }); };
  function empezar(e) {
    if (e.button || !libre()) return;
    const cerrado = app.panelTamano() === 'cerrado', borde = panel.getBoundingClientRect();
    if (!cerrado) abierto = app.panelTamano();
    // el borde sigue al puntero desde donde se lo tomó
    arrastre = { id: e.pointerId, x0: e.clientX, x: e.clientX, va: false, cerrado, antes: propio, izq: cerrado ? pestana.getBoundingClientRect().left : borde.left + (e.clientX - borde.right) };
    try { raiz.setPointerCapture(e.pointerId); } catch (_) {}
    e.preventDefault();
  }
  window.addEventListener('pointermove', (e) => {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    if (!arrastre.va) { if (Math.abs(e.clientX - arrastre.x0) < 4) return; arrastre.va = app.anchoEnMarcha = true; raiz.classList.add('ajustando-panel'); }
    pedir(e.clientX);
  });
  function soltar(e) {
    if (!arrastre || e.pointerId !== arrastre.id) return;
    const a = arrastre;
    if (a.va && e.type === 'pointerup') mover(e.clientX);
    if (a.va && app.panelTamano() === 'cerrado') propio = a.antes; // al volver a abrirlo tiene el ancho que tenía
    arrastre = null; app.anchoEnMarcha = false; raiz.classList.remove('ajustando-panel');
    if (a.va) { guardar(); acomodar(); return; }
    if (a.cerrado) { abrir(); return; }
    // dos toques seguidos, sin moverlo: el ancho de siempre
    if (e.timeStamp - toque < 400) deSiempre();
    toque = e.timeStamp;
  }
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);
  tirador.addEventListener('pointerdown', empezar);
  pestana.addEventListener('pointerdown', empezar);

  /* ---------- sin arrastrar: clic en la pestaña, doble toque y teclado ---------- */
  const abrir = () => { app.panelEn(abierto); recordar(); tirador.focus({ preventScroll: true }); };
  pestana.addEventListener('click', (e) => { if (!e.detail) abrir(); }); // con el mouse ya lo hizo soltar()
  const deSiempre = () => { propio = null; guardar(); acomodar(); };
  tirador.addEventListener('keydown', (e) => {
    const { min, max } = limites(), w = panel.getBoundingClientRect().width;
    const a = { ArrowLeft: w - PASO, ArrowRight: w + PASO, Home: min, End: max }[e.key];
    if (a === undefined) return;
    e.preventDefault(); e.stopPropagation();
    // en el mínimo, una flecha más a la izquierda lo cierra
    if (e.key === 'ArrowLeft' && w <= min + 1) { abierto = app.panelTamano(); app.panelEn('cerrado'); recordar(); pestana.focus({ preventScroll: true }); return; }
    propio = Math.round(Math.min(Math.max(a, min), max)); guardar(); acomodar();
  });

  return {
    pintar, // cada vez que se mide el marco: el ancho elegido, dentro de los límites de ahora
    leer() { if (!arrastre) propio = leer(CLAVE, {})[lugar()] ?? null; }, // al entrar a una sección o cambiar de pantalla
    alAbrir(t) { abierto = t; },
  };
}
