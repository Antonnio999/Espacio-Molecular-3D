// La barra de abajo, siempre en una fila (1.4.0). Orden: ejemplo, acción principal, pasos y, al final, «Capas».
// Los interruptores sueltos y lo que no cabe se guardan en la ventanita «Capas»; en su lugar queda una marca (.dk-hueco) que
// recuerda el control (marca._de) para devolverlo cuando haya espacio. Nunca se guardan el ejemplo ni la acción principal.
import { h, ventanita, cerrarVentanitas, ACOSTADO, VERTICAL, IC } from './ui.js';

const FIJOS = '.capas, .carrusel, .ventanita, .baccion, .rp-pasos, .ec-fila, .ec-pista, .bandeja', EJEMPLO = '.carrusel, .baccion, .ec-fila, .bandeja';
const PIEZAS = '.interr, .btn, .seg, .chips, .contador, select, input[type="range"], .rp-b';
const seVe = (e) => e.getClientRects().length > 0;

export function soltarHuecos(d) {
  // un control que la sección ya quitó no vuelve
  for (const m of [...d.querySelectorAll('.dk-hueco')]) if (m._de.closest('.dk-guardado')) m.replaceWith(m._de); else m.remove();
  d.querySelectorAll('.dk-guardado').forEach((g) => g.remove());
  d.querySelectorAll('.dk-vacio').forEach((g) => g.classList.remove('dk-vacio'));
  d.querySelectorAll('.dk-rep').forEach((t) => t.classList.remove('dk-rep'));
  const propia = d.querySelector('.dk-capas');
  if (propia) propia.remove();
}

function cajaDe(d) {
  let c = d.querySelector('.capas:not(.capas *)');
  if (!c && d._capas) d.append(c = d._capas); // el mismo botón de antes: si se está apretando, el clic no se pierde
  if (!c) {
    const b = h('button', { class: 'btn capas-b', title: 'Más controles de esta sección', 'aria-label': 'Capas' }, h('span', { class: 'capas-i', html: IC.capas }), h('span', { class: 'capas-t' }, 'Capas'), h('span', { class: 'capas-f', html: IC.arriba }));
    const v = h('div', { class: 'ventanita capas-caja', role: 'group', 'aria-label': 'Capas', hidden: true });
    ventanita(b, v);
    c = d._capas = h('div', { class: 'capas dk-capas' }, b, v);
    d.append(c);
  }
  return c.querySelector('.capas-caja');
}
// el rótulo que nombra a un control («Vaso B», «Recipiente»): el último que hay antes de él dentro de su grupo
function rotuloDe(d, el) {
  for (let n = el; n && n !== d; n = n.parentElement) {
    for (let x = n.previousElementSibling; x; x = x.previousElementSibling) {
      if (x.matches('.dk-sep')) return null;
      const r = x._de || x;
      if (r.matches('.dk-t')) return r;
    }
  }
  return null;
}
// guarda en «Capas» un control, siempre con su rótulo: así nunca queda uno sin el otro
function guardar(d, el) {
  const caja = cajaDe(d), fila = h('div', { class: 'dk-guardado' }), rot = rotuloDe(d, el);
  // un botón de acción cierra «Capas» para que se vea lo que hace; un interruptor o un selector la dejan abierta
  if (el.matches('.btn')) fila.addEventListener('click', () => cerrarVentanitas());
  const mover = (x) => { const m = h('span', { class: 'dk-hueco', hidden: true }); m._de = x; x.replaceWith(m); fila.append(x); };
  // el rótulo se va con el último de sus controles; si todavía quedan otros en la barra, a «Capas» va una copia
  const solo = rot && !rot.closest('.dk-guardado') && rot === el.previousElementSibling && (!el.nextElementSibling || el.nextElementSibling.matches('.dk-sep, .dk-hueco, .dk-t, .capas'));
  if (solo) mover(rot); else if (rot) fila.append(h('span', { class: 'dk-t' }, rot.textContent));
  mover(el);
  // en el mismo orden en que estaban en la barra
  const lugar = (f) => { const u = f.lastElementChild; return [...d.querySelectorAll('.dk-hueco')].findIndex((m) => m._de === u); };
  const yo = lugar(fila), sigue = [...caja.querySelectorAll(':scope > .dk-guardado')].find((f) => lugar(f) > yo);
  if (sigue) sigue.before(fila); else caja.append(fila);
}
// dos controles seguidos del mismo grupo muestran el rótulo una sola vez
function juntarRotulos(d) {
  let previo = '';
  for (const f of d.querySelectorAll('.dk-guardado')) { const t = f.querySelector(':scope > .dk-t'), s = t ? t.textContent : ''; if (t) t.classList.toggle('dk-rep', s === previo); previo = s; }
}

export function barraEnUnaFila(app) {
  const barra = app.barra;
  let pedido = 0, nid = 0, apretado = false;
  let vistos = new WeakMap(); // fila → la última cuenta que se acomodó
  // lo que ocupan los controles puestos en una sola fila, y lo que hay para ellos
  const medida = (d) => {
    d.classList.add('mide');
    let a = Infinity, b = -Infinity;
    const ver = (e) => {
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.position === 'absolute' || s.position === 'fixed') return;
      if (s.display === 'contents') { [...e.children].forEach(ver); return; }
      const r = e.getBoundingClientRect(); if (r.width) { a = Math.min(a, r.left); b = Math.max(b, r.right); }
    };
    [...d.children].forEach(ver);
    d.classList.remove('mide');
    return b > a ? b - a : 0;
  };
  const lugarPara = (d) => {
    const s = getComputedStyle(barra), q = getComputedStyle(d);
    return barra.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - parseFloat(q.paddingLeft) - parseFloat(q.paddingRight) - parseFloat(q.borderLeftWidth) - parseFloat(q.borderRightWidth);
  };
  const cabe = (d) => medida(d) <= lugarPara(d) + 0.5;
  // lo que mide un selector puesto en una sola línea
  const anchoDe = (d, e) => { d.classList.add('mide'); const w = e.getBoundingClientRect().width; d.classList.remove('mide'); return w; };
  const piezas = (d) => {
    // una pregunta con sus respuestas (data-junto) no se separa. Un deslizador va siempre con su nombre, su número y sus botones: es una sola pieza
    const entera = (e) => { const j = e.closest('[data-junto]'); if (j) return j; const g = e.closest('.term-barra, [data-dock]'); return g && d.contains(g) && g.querySelector('input[type="range"]') && !g.querySelector(EJEMPLO) ? g : e; };
    const L = [...new Set([...d.querySelectorAll(PIEZAS)].filter((e) => !e.closest(FIJOS) && seVe(e)).map(entera))];
    return L.filter((e) => !L.some((o) => o !== e && o.contains(e)));
  };
  function acomodar(d) {
    const foco = d.contains(document.activeElement) ? document.activeElement : null;
    const abierta = d.querySelector('.capas-caja:not([hidden])');
    if (abierta) cerrarVentanitas();
    // el selector de las vistas de la sección («Invernadero · Lluvia ácida · Esmog») es lo último que se guarda: si se va, no se
    // ve cómo volver a otra vista. Si no cabe con lo demás, en el celular vertical ocupa una fila propia; cuando ni así, se
    // parte de nuevo y cada cosa se guarda en su turno
    const vistas = d.querySelector('.seg[data-vistas]');
    if (vistas) vistas.classList.remove('fila-propia');
    achicar(d, vistas);
    if (vistas && !cabe(d) && VERTICAL.matches && anchoDe(d, vistas) <= lugarPara(d)) { vistas.classList.add('fila-propia'); achicar(d, vistas); }
    if (vistas && !cabe(d)) { vistas.classList.remove('fila-propia'); achicar(d, null); }
    // en el celular vertical, ↺ no ocupa una fila para él solo
    if (VERTICAL.matches) {
      const alto = (e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; };
      for (const e of piezas(d).filter((p) => p.matches('.rp-b:not(.rp-vel)'))) {
        const y = alto(e), otros = [...d.querySelectorAll('.baccion, .carrusel, .rp-paso, ' + PIEZAS)].filter((o) => o !== e && !o.closest('.capas') && seVe(o));
        if (!otros.some((o) => Math.abs(alto(o) - y) < 20)) guardar(d, e);
      }
    }
    // con cinco pasos en el celular vertical el nombre quedaba en «Áto…»: mejor solo los números (la frase de la escena dice qué pasa)
    if (VERTICAL.matches && [...d.querySelectorAll('.rp-t')].some((t) => seVe(t) && t.scrollWidth > t.clientWidth)) d.classList.add('solo-n');
    // un grupo que se quedó sin nada a la vista no deja su hueco
    for (const g of d.children) g.classList.toggle('dk-vacio', !g.matches('.dk-sep, .capas') && !!g.querySelector('.dk-hueco') && ![...g.querySelectorAll('*')].some(seVe));
    ordenarSeparadores(d); juntarRotulos(d);
    if (foco && foco.isConnected && document.activeElement !== foco && seVe(foco)) foco.focus({ preventScroll: true });
  }
  // guarda en «Capas», de lo menos a lo más importante, hasta que el resto quepa. «fijo» no se guarda, y con él tampoco una
  // pregunta con sus respuestas
  function achicar(d, fijo) {
    soltarHuecos(d); d.classList.remove('corta', 'solo-n');
    const hay = () => !!d.querySelector('.capas');
    const P = piezas(d), sueltos = P.filter((e) => e.matches('.interr')), otros = !!d.querySelector(EJEMPLO) || sueltos.length < P.length;
    if (otros && (sueltos.length > 1 || (sueltos.length && (hay() || (app.compacto() && sueltos[0].closest('[data-guarda]')))))) /* data-guarda: en el celular va siempre en «Capas» */ sueltos.forEach((e) => guardar(d, e));
    // la primera pieza de una barra sin ejemplo ni acción principal es la que da sentido a la sección: se queda
    // (salvo acostado y con la barra rápida al lado: ahí no queda lugar para las dos)
    const rapida = ACOSTADO.matches && document.querySelector('#inferior > #hotbar:not([hidden])');
    const primera = d.querySelector(EJEMPLO) || (rapida && seVe(rapida)) ? null : piezas(d)[0];
    const tomar = (sel) => piezas(d).filter((e) => e !== primera && e !== fijo && e.matches(sel)).reverse().map((e) => () => guardar(d, e));
    // en el celular la velocidad siempre va en «Capas»
    if (app.compacto()) tomar('.rp-vel').forEach((f) => f());
    const cola = [...tomar('.rp-vel'), ...tomar('.interr'), () => d.classList.add('corta'), ...tomar('.btn:not(.primario)'), ...tomar('.contador, .chips, select, input, .term-barra, [data-dock]:not([data-junto])'), ...tomar('.seg'), ...tomar('.rp-b:not(.rp-vel)'), () => d.classList.add('solo-n'), ...(fijo ? [] : tomar('[data-junto]')), ...tomar('.ec-ver')];
    for (const f of cola) { if (cabe(d)) break; f(); }
  }
  // sin separadores al principio, al final ni dos seguidos
  function ordenarSeparadores(d) {
    let previo = null;
    const ver = [...d.children].filter((e) => e.classList.contains('dk-sep') || (!e.matches('.dk-hueco, .dk-capas') && seVe(e) && [...e.querySelectorAll('*'), e].some((x) => seVe(x) && !x.children.length)));
    for (const e of ver) {
      if (!e.classList.contains('dk-sep')) { previo = e; continue; }
      e.hidden = !previo || previo.classList.contains('dk-sep');
      if (!e.hidden) previo = e;
    }
    if (previo && previo.classList.contains('dk-sep')) previo.hidden = true;
  }
  function mirar() {
    pedido = 0;
    if (apretado) return; // al soltar se vuelve a pedir
    if (barra.hidden || !barra.clientWidth) return;
    for (const d of barra.querySelectorAll(':scope > .dock, :scope > .ecuacion')) {
      if (!seVe(d)) continue;
      const todos = [...d.querySelectorAll(PIEZAS)].filter((e) => !e.closest('.carrusel, .ec-fila') && !e.matches('.capas-b'));
      const k = `${barra.clientWidth}|${app.raiz.className.replace(/girando|hoja-abierta|centro-abajo|con-atomos/g, '')}|${todos.map((e) => (e._id = e._id || ++nid) + (e.hidden || e.closest('[hidden]:not(.ventanita)') ? 'x' : '')).sort().join()}|${[...d.querySelectorAll('.rp-t')].map((e) => e.textContent).join()}`; // otra vista puede tener otros pasos (solo sus nombres: el número pasa a ✓ y eso no es otra vista)
      const v = vistos.get(d);
      // si nada cambió, solo se rehace cuando un texto creció y ya no cabe; con «Capas» abierta no se mueve nada
      if (v && v.k === k && (v.tope || cabe(d) || d.querySelector('.capas-caja:not([hidden])'))) continue;
      acomodar(d);
      vistos.set(d, { k, tope: !cabe(d) }); // tope: ya no queda qué guardar
    }
  }
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mirar); };
  // la barra no se reordena con un botón apretado: se correría bajo el dedo y el toque se perdería (pasaba al apretar
  // «Animar» con «Capas» abierta). Se espera un instante después de soltar porque el clic llega después
  // (una lista desplegable no cuenta: el navegador no avisa cuando se suelta)
  let espera = 0;
  const soltar = () => { clearTimeout(espera); espera = setTimeout(() => { apretado = false; pedir(); }, 60); };
  window.addEventListener('pointerdown', (e) => { clearTimeout(espera); apretado = e.button === 0 && !(e.target.closest && e.target.closest('select')); }, true);
  for (const k of ['pointerup', 'pointercancel']) window.addEventListener(k, soltar, true);
  window.addEventListener('blur', soltar); // sin captura: solo cuando se va de la ventana, no cuando un botón pierde el foco
  new ResizeObserver(pedir).observe(barra);
  new MutationObserver(pedir).observe(barra, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'aria-current'] });
  // las letras propias llegan un poco después de la página: se vuelve a medir con ellas
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { vistos = new WeakMap(); pedir(); });
  app.acomodarBarra = mirar;
}
