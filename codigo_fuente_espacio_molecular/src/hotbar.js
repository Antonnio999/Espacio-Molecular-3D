// Barra rápida: 10 casillas abajo de la pantalla con elementos para colocar con las teclas 1 a 0.
// Los elementos se arrastran desde la tabla periódica a una casilla (la tabla sigue funcionando igual).
import { h, aviso, escribiendo } from './ui.js';
import { EL, colorDe, tintaSobre } from './quimica.js';
import { leer, escribir } from './almacen.js';
import { accionDe, teclas, nombreTecla } from './controles.js';

const N = 10;
const ROT = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
let ultimoTipo = 'mouse';
let app = null, raizBar = null, casillas = [], slots = [], activa = null, visible = true, arr = null, suprimirClic = 0, marcada = -1;

function guardar() { escribir('hotbar', { slots, visible }); }
function pintar() {
  casillas.forEach((c, i) => {
    const s = slots[i];
    c.classList.toggle('vacia', !s);
    c.classList.toggle('marcada', i === marcada);
    c.querySelector('.hb-el').innerHTML = s ? `<span class="hb-sim" style="background:${colorDe(s)};color:${tintaSobre(colorDe(s))}">${s}</span>` : '<span class="hb-mas">+</span>';
    c.title = s ? `${EL[s].n} · tecla ${ROT[i]} · clic o arrastrar al espacio para colocarlo · clic derecho para quitar` : `Casilla ${ROT[i]} vacía: arrastre aquí un elemento de la tabla`;
  });
  if (raizBar) raizBar.querySelector('.hb-ayuda').textContent = `${nombreTecla(teclas(app).barra)} oculta`;
}
export function repintarHotbar() { pintar(); } // cambió la paleta de los átomos
export function marcar(i) { marcada = i; pintar(); }

export function iniciarHotbar(a) {
  app = a;
  const g = leer('hotbar', null);
  slots = g && Array.isArray(g.slots) && g.slots.length === N ? g.slots.map(s => (s && EL[s] ? s : null)) : ['H', 'C', 'N', 'O', 'Na', 'Cl', null, null, null, null];
  visible = g ? g.visible !== false : true;
  raizBar = h('div', { class: 'hotbar', id: 'hotbar', hidden: true, role: 'toolbar', 'aria-label': 'Barra rápida de elementos' });
  casillas = ROT.map((r, i) => {
    const c = h('button', { class: 'hb-slot', 'data-i': i }, h('span', { class: 'hb-n' }, r), h('span', { class: 'hb-el' }));
    c.addEventListener('click', () => elegir(i));
    c.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      // con el dedo, mantener apretado abre el menú contextual: eso no debe vaciar la casilla
      if (ultimoTipo !== 'mouse') return;
      if (slots[i]) { slots[i] = null; guardar(); pintar(); }
    });
    return c;
  });
  raizBar.append(...casillas, h('span', { class: 'hb-ayuda' }));
  document.getElementById('barra').before(raizBar);
  app.refrescarHotbar = () => mostrar(visible, false, true);
  pintar();
  window.addEventListener('pointerdown', (e) => { ultimoTipo = e.pointerType || 'mouse'; }, true);

  // arrastrar un elemento de la tabla (o de otra casilla) hasta una casilla o al espacio.
  // Con el mouse el arrastre empieza al mover. Con el dedo: en la barra empieza al mover; en la tabla
  // (que está en un panel que se desplaza) hay que mantener el dedo apretado un momento, para no confundirlo con desplazar.
  const limpiar = () => {
    if (!arr) return;
    clearTimeout(arr.t);
    if (arr.chip) { app.efimeros.soltar(arr.chip); arr.chip.remove(); suprimirClic = performance.now(); }
    // se quita después de que el modo revise dónde se soltó (sus oyentes van después de este)
    setTimeout(() => { if (!arr || !arr.chip) app.raiz.classList.remove('arrastrando-el'); }, 0);
    casillas.forEach(x => x.classList.remove('destino'));
    arr = null;
  };
  const mostrarChip = (x, y) => {
    arr.chip = h('div', { class: 'hb-arrastre' + (arr.tactil ? ' tactil' : ''), html: `<span class="hb-sim" style="background:${colorDe(arr.s)};color:${tintaSobre(colorDe(arr.s))}">${arr.s}</span>` });
    document.body.append(arr.chip);
    { const chip = arr.chip; app.efimeros.poner(chip, () => { if (arr && arr.chip === chip) limpiar(); }); } // lo barre app.barrer (cambio de sección, blur, Escape)
    // con el dedo, los paneles se vuelven transparentes mientras se arrastra para poder soltar en el espacio que tapan
    if (arr.tactil) app.raiz.classList.add('arrastrando-el');
    moverChip(x, y);
    if (activa && !visible && !enHoja()) mostrar(true, false); // al arrastrar, la barra aparece para poder soltar en ella
    // el modo muestra la vista previa real del átomo en el espacio; al soltar ahí, lo coloca
    if (activa && activa.alArrastrar) activa.alArrastrar(arr.s);
  };
  const moverChip = (x, y) => {
    // con el dedo, la fichita va un poco más arriba para que el dedo no la tape
    arr.chip.style.transform = arr.tactil ? `translate(${x - 26}px, ${y - 92}px)` : `translate(${x - 22}px, ${y - 22}px)`;
    const sobre = document.elementFromPoint(x, y);
    const c = sobre && sobre.closest && sobre.closest('.hb-slot');
    casillas.forEach(z => z.classList.toggle('destino', z === c));
    // con el mouse, sobre el espacio 3D se ve el átomo en vista previa, así que la fichita se esconde
    arr.chip.hidden = !arr.tactil && !!(activa && activa.alArrastrar && sobre === app.renderer.domElement);
  };
  window.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    limpiar(); // si quedó un arrastre a medias (por ejemplo, un toque interrumpido), se descarta
    const b = e.target.closest && e.target.closest('.pal-b, .hb-slot');
    if (!b) return;
    const s = b.classList.contains('pal-b') ? b.dataset.s : slots[+b.dataset.i];
    if (!s) return;
    const tactil = e.pointerType !== 'mouse';
    const enBarra = b.classList.contains('hb-slot');
    arr = { s, desde: enBarra ? +b.dataset.i : -1, x: e.clientX, y: e.clientY, chip: null, id: e.pointerId, tactil, listo: !tactil || enBarra, t: 0 };
    if (!arr.listo) {
      const yo = arr;
      arr.t = setTimeout(() => {
        if (arr !== yo || yo.chip) return;
        yo.listo = true;
        try { navigator.vibrate && navigator.vibrate(12); } catch (_) {}
        mostrarChip(yo.x, yo.y);
      }, 300);
    }
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!arr || e.pointerId !== arr.id) return;
    if (!arr.chip) {
      const d = Math.hypot(e.clientX - arr.x, e.clientY - arr.y);
      if (!arr.listo) { if (d > 10) limpiar(); else { arr.x = e.clientX; arr.y = e.clientY; } return; } // el dedo se movió antes: es desplazar el panel
      if (d > 7) mostrarChip(e.clientX, e.clientY);
      return;
    }
    moverChip(e.clientX, e.clientY);
  }, true);
  // mientras se arrastra con el dedo, la página no debe desplazarse
  window.addEventListener('touchmove', (e) => { if (arr && (arr.chip || (arr.listo && arr.tactil))) e.preventDefault(); }, { passive: false, capture: true });
  window.addEventListener('pointerup', (e) => {
    if (!arr || e.pointerId !== arr.id) return;
    const a2 = arr;
    if (!a2.chip) { limpiar(); return; }
    limpiar();
    const sobre = document.elementFromPoint(e.clientX, e.clientY);
    const c = sobre && sobre.closest && sobre.closest('.hb-slot');
    if (c) {
      const i = +c.dataset.i;
      if (a2.desde >= 0) { const t = slots[i]; slots[i] = a2.s; slots[a2.desde] = t; } // de casilla a casilla: se intercambian
      else slots[i] = a2.s;
      guardar(); pintar();
      aviso(`${EL[a2.s].n} quedó en la casilla ${ROT[i]}: apriete ${ROT[i]}, toque la casilla o arrástrela al espacio para colocarlo.`, 'ok');
    }
  }, true);
  // si el navegador interrumpe el toque, la fichita no queda pegada en la pantalla
  window.addEventListener('pointercancel', (e) => {
    if (!arr || e.pointerId !== arr.id) return;
    const tenia = !!arr.chip;
    limpiar();
    if (tenia && activa && activa.alCancelar) activa.alCancelar();
  }, true);
  window.addEventListener('blur', () => limpiar());
  // el clic que termina un arrastre no debe colocar el elemento
  window.addEventListener('click', (e) => {
    if (performance.now() - suprimirClic < 350 && e.target.closest && e.target.closest('.pal-b, .hb-slot')) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  // números y tecla para ocultar
  window.addEventListener('keydown', (e) => {
    if (!activa || app.ajustes.docente) return; // en el Modo docente la barra está guardada y 1 a 5 son los momentos
    if (escribiendo(e)) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (accionDe(app, e) === 'barra') { e.preventDefault(); e.stopPropagation(); if (enHoja()) app.atomos.abrir(!app.atomos.abierta()); else mostrar(!visible); return; }
    const m = /^(Digit|Numpad)(\d)$/.exec(e.code);
    if (m) { e.preventDefault(); e.stopPropagation(); elegir((+m[2] + 9) % 10); }
  }, true);
}
function elegir(i) {
  if (!activa) return;
  const s = slots[i];
  if (!s) { aviso(`La casilla ${ROT[i]} está vacía. Arrastre un elemento desde la tabla periódica hasta ella.`, 'info'); return; }
  marcar(i);
  activa.alElegir(s, i);
}
// Mostrarla u ocultarla no mueve la cámara: la zona libre crece o se achica, pero la vista se queda donde está (retenerVista, en main.js).
// Solo al entrar a la sección cuenta para el encuadre.
export function mostrar(v, guardarlo = true, alEntrar = false) {
  const poner = () => { visible = v; if (raizBar) raizBar.hidden = !activa || !(visible || enHoja()); app.raiz.classList.toggle('con-hotbar', !!activa && visible && !enHoja()); };
  if (alEntrar || !activa) poner(); else app.retenerVista(poner);
  if (guardarlo) guardar();
}
// en el celular la barra rápida vive en la hoja «Átomos» (hoja_atomos.js): ahí siempre está, aunque en el computador se haya escondido
const enHoja = () => !!raizBar && !!raizBar.closest('#hojaAtomos');
// los modos que colocan átomos activan la barra; al salir se desactiva
export function activarHotbar(opc) { activa = opc; marcada = -1; pintar(); mostrar(visible, false, true); }
export function desactivarHotbar() { activa = null; marcada = -1; if (raizBar) raizBar.hidden = true; if (app) app.raiz.classList.remove('con-hotbar'); }
