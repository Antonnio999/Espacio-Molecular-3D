// Barra rápida: 10 casillas abajo de la pantalla con elementos para colocar con las teclas 1 a 0.
// Los elementos se arrastran desde la tabla periódica a una casilla (la tabla sigue funcionando igual).
import { h, aviso } from './ui.js';
import { EL, colorDe, tintaSobre } from './quimica.js';
import { leer, escribir } from './almacen.js';
import { accionDe, teclas, nombreTecla } from './controles.js';

const N = 10;
const ROT = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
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
    c.addEventListener('contextmenu', (e) => { e.preventDefault(); if (slots[i]) { slots[i] = null; guardar(); pintar(); } });
    return c;
  });
  raizBar.append(...casillas, h('span', { class: 'hb-ayuda' }));
  app.raiz.append(raizBar);
  pintar();

  // arrastrar un elemento de la tabla (o de otra casilla) hasta una casilla
  window.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    const b = e.target.closest && e.target.closest('.pal-b, .hb-slot');
    if (!b) return;
    const s = b.classList.contains('pal-b') ? b.dataset.s : slots[+b.dataset.i];
    if (!s) return;
    arr = { s, desde: b.classList.contains('hb-slot') ? +b.dataset.i : -1, x: e.clientX, y: e.clientY, chip: null };
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!arr) return;
    if (!arr.chip && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) > 7) {
      arr.chip = h('div', { class: 'hb-arrastre', html: `<span class="hb-sim" style="background:${colorDe(arr.s)};color:${tintaSobre(colorDe(arr.s))}">${arr.s}</span>` });
      document.body.append(arr.chip);
      if (activa && !visible) mostrar(true, false); // al arrastrar, la barra aparece para poder soltar en ella
      // el modo muestra la vista previa real del átomo en el espacio; al soltar ahí, lo coloca
      if (activa && activa.alArrastrar) activa.alArrastrar(arr.s);
    }
    if (arr.chip) {
      arr.chip.style.transform = `translate(${e.clientX - 22}px, ${e.clientY - 22}px)`;
      const sobre = document.elementFromPoint(e.clientX, e.clientY);
      const c = sobre && sobre.closest && sobre.closest('.hb-slot');
      casillas.forEach(x => x.classList.toggle('destino', x === c));
      // sobre el espacio 3D se ve el átomo en vista previa, así que la fichita se esconde
      arr.chip.hidden = !!(activa && activa.alArrastrar && sobre === app.renderer.domElement);
    }
  }, true);
  window.addEventListener('pointerup', (e) => {
    if (!arr) return;
    const a2 = arr; arr = null;
    if (!a2.chip) return;
    a2.chip.remove();
    suprimirClic = performance.now(); // soltar después de arrastrar nunca cuenta como clic en un botón
    casillas.forEach(x => x.classList.remove('destino'));
    const sobre = document.elementFromPoint(e.clientX, e.clientY);
    const c = sobre && sobre.closest && sobre.closest('.hb-slot');
    if (c) {
      const i = +c.dataset.i;
      if (a2.desde >= 0) { const t = slots[i]; slots[i] = a2.s; slots[a2.desde] = t; } // de casilla a casilla: se intercambian
      else slots[i] = a2.s;
      guardar(); pintar();
      aviso(`${EL[a2.s].n} quedó en la casilla ${ROT[i]}: apriete ${ROT[i]}, haga clic en la casilla o arrástrela al espacio para colocarlo.`, 'ok');
    }
  }, true);
  // el clic que termina un arrastre no debe colocar el elemento
  window.addEventListener('click', (e) => {
    if (performance.now() - suprimirClic < 350 && e.target.closest && e.target.closest('.pal-b, .hb-slot')) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  // números y tecla para ocultar
  window.addEventListener('keydown', (e) => {
    if (!activa) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (accionDe(app, e) === 'barra') { e.preventDefault(); e.stopPropagation(); mostrar(!visible); return; }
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
export function mostrar(v, guardarlo = true) {
  visible = v;
  if (raizBar) raizBar.hidden = !activa || !visible;
  app.raiz.classList.toggle('con-hotbar', !!activa && visible);
  if (guardarlo) guardar();
}
// los modos que colocan átomos activan la barra; al salir se desactiva
export function activarHotbar(opc) { activa = opc; marcada = -1; pintar(); mostrar(visible, false); }
export function desactivarHotbar() { activa = null; marcada = -1; if (raizBar) raizBar.hidden = true; if (app) app.raiz.classList.remove('con-hotbar'); }
