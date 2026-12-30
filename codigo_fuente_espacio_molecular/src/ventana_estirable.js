// Una ventana que se puede estirar (1.6.0): se arrastra desde sus bordes o su esquina, o se agranda con un botón. Las cuentas están en
// ventana_calc.js y el dibujo en plantilla.html (.est-…). La medida elegida se recuerda en este computador.
import { h } from './ui.js';
import { leer, escribir, borrar } from './almacen.js';
import { limites, ajustar, estirar, conTecla, sanear } from './ventana_calc.js';

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC_MAS = svg('<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>'), IC_MENOS = svg('<path d="M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7"/>'), IC_ESQUINA = svg('<path d="M20 10 10 20M20 16l-4 4"/>');

/** d: lo que devuelve crearDialogo · clave: con qué nombre se guarda. Devuelve { acomodar(), teclas(e) }: el primero se llama al abrir y el segundo se le da a abrirDialogo */
export function hacerEstirable(d, clave) {
  const { el, caja } = d;
  let medida = sanear(leer(clave, null)), arrastre = null, pedido = 0;
  const boton = h('button', { class: 'btn est-boton', onclick: () => poner(medida ? null : { amplia: true }) });
  const esquina = h('button', { class: 'est-asa est-esquina', 'aria-label': 'Estirar la ventana: use las flechas', title: 'Arrastre para estirar la ventana', html: IC_ESQUINA });
  const asas = [[esquina, 1, 1], ...[['est-der', 1, 0], ['est-izq', -1, 0], ['est-abajo', 0, 1]].map(([c, x, y]) => [h('div', { class: `est-asa ${c}`, 'aria-hidden': 'true' }), x, y])];
  caja.classList.add('est'); caja.querySelector('.dlg-x').before(boton); caja.append(...asas.map((a) => a[0]));

  // lo que queda libre para la ventana: el fondo, sin su margen
  const lugar = () => { const s = getComputedStyle(el); return limites(el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), el.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)); };
  const mide = () => { const r = caja.getBoundingClientRect(); return { w: r.width, h: r.height }; };
  function acomodar() {
    const amplia = !!(medida && medida.amplia), propia = medida && !amplia ? ajustar(medida, lugar()) : null;
    caja.classList.toggle('est-amplia', amplia); el.classList.toggle('est-llena', amplia); caja.classList.toggle('est-propia', !!propia); caja.classList.toggle('est-angosta', !!propia && propia.w < 560); // angosta: el botón queda con su puro dibujo
    for (const k of ['w', 'h']) if (propia) caja.style.setProperty(`--est-${k}`, `${propia[k]}px`); else caja.style.removeProperty(`--est-${k}`);
    const t = medida ? 'Restablecer tamaño' : 'Ampliar';
    if (boton.dataset.t !== t) { boton.dataset.t = t; boton.setAttribute('aria-label', t); boton.title = medida ? 'Volver al tamaño de siempre' : 'Usar toda la pantalla'; boton.innerHTML = `${medida ? IC_MENOS : IC_MAS}<span>${t}</span>`; }
  }
  function poner(m, guarda = true) { medida = m; acomodar(); if (!guarda) return; if (m) escribir(clave, m); else borrar(clave); }

  /* ---------- arrastrar ---------- */
  const mover = () => { pedido = 0; if (arrastre) poner(estirar(arrastre.de, arrastre.x - arrastre.x0, arrastre.y - arrastre.y0, arrastre.lado, arrastre.L), false); };
  for (const [asa, x, y] of asas) {
    asa.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      arrastre = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, de: mide(), lado: { x, y }, L: lugar(), va: false };
      try { asa.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault(); if (asa === esquina) asa.focus({ preventScroll: true });
    });
    asa.addEventListener('pointermove', (e) => {
      if (!arrastre || e.pointerId !== arrastre.id) return;
      arrastre.x = e.clientX; arrastre.y = e.clientY;
      if (!arrastre.va && Math.hypot(e.clientX - arrastre.x0, e.clientY - arrastre.y0) < 3) return;
      arrastre.va = true; caja.classList.add('est-moviendo'); if (!pedido) pedido = requestAnimationFrame(mover);
    });
    const soltar = (e) => {
      if (!arrastre || e.pointerId !== arrastre.id) return;
      cancelAnimationFrame(pedido); const { va } = arrastre; if (va) mover(); pedido = 0; arrastre = null; caja.classList.remove('est-moviendo'); if (va) poner(medida);
    };
    asa.addEventListener('pointerup', soltar); asa.addEventListener('pointercancel', soltar);
    asa.addEventListener('dblclick', () => poner(null));
  }
  // las flechas, con el foco en la esquina. Una ventana abierta recibe todas las teclas: por eso se le pasan a ella (abrirDialogo)
  const teclas = (e) => {
    const m = document.activeElement === esquina && conTecla(mide(), e.key, lugar()); if (m) poner(m);
    return !!m;
  };
  window.addEventListener('resize', () => { if (!el.hidden) acomodar(); });
  acomodar();
  return { acomodar, teclas };
}
