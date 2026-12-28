// Pizarra efímera (1.6.0, tecla Y): rayar sobre el 3D mientras se explica. Lápiz, resaltador, flecha, círculo y borrar, en tres colores que se
// adaptan al tema. Es de verdad efímera: al cambiar de momento, de ejemplo o de sección se borra, y no se guarda nada.
// Se dibuja en un lienzo 2D puesto encima, que existe solo mientras está encendida: la escena WebGL no se toca. Los toques los recibe el lienzo del
// 3D y aquí se decide, antes que nadie, si ese toque raya o mueve la vista. Las cuentas están en pizarra_calc.js.
import * as THREE from 'three';
import { h, IC, segmentado, interruptor, ventanita, cerrarVentanitas, escribiendo, hayDialogo, aviso } from './ui.js';
import { tema3D, temaActual } from './graficos.js';
import { esDeshacer, esRehacer } from './plataforma.js';
import { nivelMovimiento } from './accesibilidad.js';
import { EL } from './quimica.js';
import * as Z from './pizarra_calc.js';

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const DIB = {
  girar: svg('<path d="M12 3v18M3 12h18M9.5 5.5 12 3l2.5 2.5M9.5 18.5 12 21l2.5-2.5M5.5 9.5 3 12l2.5 2.5M18.5 9.5 21 12l-2.5 2.5"/>'),
  lapiz: svg('<path d="m4 20 1-4.2L16.4 4.4a2.2 2.2 0 0 1 3.1 3.1L8.2 19z"/><path d="m14.3 6.5 3.1 3.1"/>'),
  resaltador: svg('<path d="m9 13.5 7.6-9 4 3.6-8.4 8.4z"/><path d="m9 13.5-2.6 4L8 19l4.2-2.5M4 21.5h9"/>'),
  flecha: svg('<path d="M5 19 18.5 5.5M9.5 5.5h9v9"/>'),
  circulo: svg('<circle cx="12" cy="12" r="8"/>'),
  goma: svg('<path d="m4 15.5 8.6-8.6 6 6-6.1 6.1H7.5z"/><path d="m8.8 10.7 6 6M12.5 19H20"/>'),
  deshacer: svg('<path d="M8 5 4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11H9"/>'), rehacer: svg('<path d="m16 5 4 4-4 4"/><path d="M20 9H10a5.5 5.5 0 0 0 0 11h5"/>'),
  todo: svg('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5"/>'), puntos: svg('<path class="ic-p" d="M5.5 12h.01M12 12h.01M18.5 12h.01"/>'),
};
export const ICONO_RAYAR = DIB.lapiz;
const SOSTIENE = 500, TOQUE = 8, GOMA = 12; // ms quieto para enderezar; píxeles que todavía son un toque; alcance de la goma
const AYUDA = { girar: 'Arrastre para mover la vista', lapiz: 'Si sostiene al final, se endereza', resaltador: 'Para marcar una zona', flecha: 'Arrastre hacia lo que quiere mostrar', circulo: 'Parta en el centro y arrastre', goma: 'Toque un trazo' };

export function iniciarPizarra(app) {
  const $ = (id) => document.getElementById(id), raiz = app.raiz, lienzo = app.renderer.domElement, btn = $('btnRayar');
  let activa = false, herr = 'lapiz', color = 'tinta', seVa = false, enModelo = false, plegada = false; // se recuerda mientras la app esté abierta; no se guarda
  let z = Z.pizarraNueva(), zona = null, cv = null, cx = null, barra = null, dicho = null, viva = null;
  let W = 0, H = 0, k = 1, donde = '', tema = '', mueve = false, espacio = false, conLapiz = false, giraba = false, dosDedos = null, tVa = 0, cursor = null, retomar = null; // retomar: cómo retomar el ensayo que se detuvo al encender
  const dedos = new Map(); // toques sobre el lienzo: id → último evento

  /* ---------- dónde estamos ---------- */
  const seccion = () => `${app.modoId}/${app.subId || ''}`;
  const escena = () => `${seccion()}/${app.carrusel && app.carrusel.valor ? app.carrusel.valor() : ''}/${app.ajustes.docente ? app.momentos.estado().i : 'no'}`;
  const sala = () => !!app.ajustes.docente && raiz.clientWidth >= 1300, grueso = () => Z.grosores(sala());
  const colores = () => { const t = tema3D(); return Z.tonos(!!t.oscuro, t.tinta); };
  const punto = (e) => { const r = app.vista.rect; return [e.clientX - r.left, e.clientY - r.top]; };
  const decir = (t) => { if (dicho) dicho.textContent = t; };

  /* ---------- pegado al modelo ---------- */
  const rayo = new THREE.Raycaster(), _p = new THREE.Vector3(), _q = new THREE.Vector3(), _m = new THREE.Matrix4();
  const enPantalla = (p) => { _q.copy(p).applyMatrix4(app.camera.matrixWorldInverse); const prof = -_q.z; _q.copy(p).project(app.camera); return { x: (_q.x + 1) / 2 * W, y: (1 - _q.y) / 2 * H, prof }; };
  // qué hay en ese punto de la escena: la malla, el lugar y, si es un átomo, su nombre
  function tocado([x, y]) {
    app.camera.updateMatrixWorld();
    rayo.setFromCamera(_p.set(x / W * 2 - 1, 1 - y / H * 2, 0), app.camera);
    const l = []; app.scene.traverseVisible((o) => { if (o.isMesh && !o.userData.telon && !o.userData.derivado && !(o.parent && o.parent.userData.derivado) && o.material && !Array.isArray(o.material) && o.material.opacity > 0.12 && o.layers.mask & 1) l.push(o); });
    return rayo.intersectObjects(l, false)[0] || null;
  }
  const nombre = (t) => { const s = t && t.object.material.userData.elemento; return s && EL[s] && !app.interrogar.activo ? EL[s].n.toLowerCase() : ''; }; // sin nombres no se dice la respuesta
  function anclar(q, t) {
    const a = { o: null, p: new THREE.Vector3(), de: null };
    if (t) {
      a.o = t.object;
      if (t.instanceId !== undefined) { t.object.getMatrixAt(t.instanceId, _m); a.p.setFromMatrixPosition(_m); } else if (/Sphere|Icosa/.test(t.object.geometry.type)) a.p.set(0, 0, 0); else a.p.copy(t.object.worldToLocal(t.point.clone()));
    } else { // al lado del modelo: el punto queda a la profundidad de lo que se mira
      const n = app.camera.getWorldDirection(new THREE.Vector3()); rayo.setFromCamera(_p.set(q[0] / W * 2 - 1, 1 - q[1] / H * 2, 0), app.camera);
      if (!rayo.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, app.controls.target), a.p)) return null;
    }
    a.de = enPantalla(lugar(a)); return a.de.prof > 0 ? a : null;
  }
  const _l = new THREE.Vector3();
  function lugar(a) { if (a.o && a.o.parent) { a.o.updateWorldMatrix(true, false); a.ult = _l.copy(a.p).applyMatrix4(a.o.matrixWorld).clone(); } return a.ult || a.p; }

  /* ---------- dibujar ---------- */
  function camino(c, t) {
    c.beginPath();
    if (t.tipo === 'circulo') { const [[x, y], [a, b]] = t.p; c.ellipse(x, y, Math.max(0.1, a), Math.max(0.1, b), 0, 0, Math.PI * 2); return; }
    const p = t.p; c.moveTo(p[0][0], p[0][1]);
    if (t.tipo === 'flecha') { const [a, b] = Z.punta(p[0], p[1], t.g); c.lineTo(p[1][0], p[1][1]); c.moveTo(a[0], a[1]); c.lineTo(p[1][0], p[1][1]); c.lineTo(b[0], b[1]); return; }
    if (p.length === 1) c.lineTo(p[0][0] + 0.01, p[0][1]); else for (const q of Z.curva(p)) c.bezierCurveTo(...q);
  }
  function trazar(c, t, tonos) {
    camino(c, t); c.lineCap = c.lineJoin = 'round';
    if (t.tipo !== 'resaltador') { c.strokeStyle = tonos.borde; c.lineWidth = t.g + 2 * Z.BORDE; c.stroke(); c.strokeStyle = tonos[t.color]; c.lineWidth = t.g; c.stroke(); return; }
    // el resaltador deja ver lo que hay debajo: la orilla entera y el centro casi transparente
    const a = c.globalAlpha; c.strokeStyle = tonos[t.color]; c.lineWidth = t.g; c.stroke();
    c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 0.68; c.lineWidth = t.g - 2 * Z.BORDE; c.stroke(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = a;
  }
  const orden = (l) => [...l.filter((t) => t.tipo === 'resaltador'), ...l.filter((t) => t.tipo !== 'resaltador')]; // el resaltador va debajo: vaciar su centro no toca a los demás
  /** Todos los trazos en un contexto. Los de la pantalla se atenúan mientras se mueve la vista; los del modelo la siguen */
  function todos(c, tonos, { tenue = false, ahora = performance.now() } = {}) {
    for (const t of orden(viva && viva.t ? [...z.lista, viva.t] : z.lista)) {
      let a = Z.vivo(t, ahora); if (a > 0 && !nivelMovimiento()) a = 1; // sin movimiento: está o no está
      if (tenue && !t.ancla) a *= 0.25;
      if (a <= 0) continue;
      c.save(); c.globalAlpha = a;
      if (t.ancla) { const y = enPantalla(lugar(t.ancla)); if (y.prof <= app.camera.near) { c.restore(); continue; } const v = Z.llevar(t.ancla.de, y); c.translate(v.x, v.y); c.scale(v.k, v.k); }
      trazar(c, t, tonos); c.restore();
    }
  }
  function pintar(r = null) { // r: solo esa parte { x0, y0, x1, y1 }
    if (!cx) return;
    cx.setTransform(k, 0, 0, k, 0, 0); cx.save();
    if (r) { const m = 6; cx.beginPath(); cx.rect(r.x0 - m, r.y0 - m, r.x1 - r.x0 + 2 * m, r.y1 - r.y0 + 2 * m); cx.clip(); }
    cx.clearRect(0, 0, W, H); todos(cx, colores(), { tenue: mueve });
    if (cursor && document.activeElement === zona) { const [x, y] = cursor, t = colores(); for (const [c, g] of [[t.borde, 5], [t.tinta, 2]]) { cx.strokeStyle = c; cx.lineWidth = g; cx.beginPath(); cx.moveTo(x - 13, y); cx.lineTo(x - 4, y); cx.moveTo(x + 4, y); cx.lineTo(x + 13, y); cx.moveTo(x, y - 13); cx.lineTo(x, y - 4); cx.moveTo(x, y + 4); cx.lineTo(x, y + 13); cx.stroke(); } }
    cx.restore();
  }
  function medir() {
    const v = app.vista, d = Math.min(2, app.renderer.getPixelRatio() || 1);
    if (v.w === W && v.h === H && d === k) return false;
    if (W && z.lista.length) { const de = { w: W, h: H }, a = { w: v.w, h: v.h }, ya = new Map(), f = (t) => { if (!ya.has(t)) ya.set(t, t.ancla ? t : Object.assign(Z.reubicar(t, de, a), t.nace == null ? {} : { nace: t.nace })); return ya.get(t); }; z.lista = z.lista.map(f); z.atras = z.atras.map((l) => l.map(f)); z.adelante = z.adelante.map((l) => l.map(f)); }
    if (W && viva) soltar(false);
    W = v.w; H = v.h; k = d; cv.width = Math.round(W * k); cv.height = Math.round(H * k); cursor = cursor && [Math.min(W - 8, cursor[0]), Math.min(H - 8, cursor[1])];
    return true;
  }
  // la tinta que se desvanece: un solo reloj, y solo mientras quede alguna
  function desvanecer() {
    clearTimeout(tVa); tVa = 0; if (!activa) return;
    if (hayDialogo()) { for (const t of z.lista) if (t.nace != null) t.nace += 200; tVa = setTimeout(desvanecer, 200); return; } // con una ventana abierta (la lámina, por ejemplo) la tinta espera
    const l = z.lista.filter((t) => t.nace != null); if (!l.length) return;
    const ahora = performance.now(), idos = l.filter((t) => Z.vivo(t, ahora) <= 0); if (idos.length) { Z.olvidar(z, idos); alDia(); }
    pintar();
    const falta = Math.min(...z.lista.filter((t) => t.nace != null).map((t) => t.nace + Z.DURA - (nivelMovimiento() ? Z.SE_VA : 0) - ahora));
    if (Number.isFinite(falta)) tVa = setTimeout(desvanecer, falta > 30 ? falta : 33);
  }

  /* ---------- el trazo que se está haciendo ---------- */
  const redondo = (p) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
  function empezar(q, id, enFicha = false) {
    if (herr === 'goma') { viva = { id, goma: true, ini: q }; borrarEn(q); return; }
    const t = { tipo: herr, g: grueso()[herr], color, p: herr === 'flecha' ? [q, q] : herr === 'circulo' ? [q, [0, 0]] : [q] };
    viva = { id, t, ini: q, ult: q, enFicha, movio: 0, listo: false, tem: 0 }; sostener(q); pintar(Z.caja(t));
  }
  // medio segundo quieto al final: el garabato se endereza
  function sostener(q) {
    if (!viva || !viva.t || viva.t.tipo !== 'lapiz') return;
    clearTimeout(viva.tem); viva.quieto = q;
    viva.tem = setTimeout(() => { if (!viva || !viva.t) return; const r = Z.reconocer(viva.t.p); if (!r) return; Object.assign(viva.t, r); viva.listo = true; if (navigator.vibrate && nivelMovimiento()) navigator.vibrate(12); pintar(); }, SOSTIENE);
  }
  function seguir(l) {
    if (viva.goma) { for (const q of l) borrarEn(q); return; }
    const t = viva.t, q = l.at(-1); viva.movio = Math.max(viva.movio, Math.hypot(q[0] - viva.ini[0], q[1] - viva.ini[1]));
    if (viva.listo) return;
    const antes = t.tipo === 'lapiz' || t.tipo === 'resaltador' ? { ...t, p: t.p.slice(-4) } : { ...t, p: t.p.slice() };
    if (t.tipo === 'flecha') t.p[1] = q; else if (t.tipo === 'circulo') { const r = Math.hypot(q[0] - viva.ini[0], q[1] - viva.ini[1]); t.p[1] = [r, r]; } else for (const s of l) if (Math.hypot(s[0] - viva.ult[0], s[1] - viva.ult[1]) > 0.7) { t.p.push(s); viva.ult = s; }
    if (viva.quieto && Math.hypot(q[0] - viva.quieto[0], q[1] - viva.quieto[1]) > 3) sostener(q);
    const a = Z.caja(antes), b = Z.caja(t.tipo === 'lapiz' || t.tipo === 'resaltador' ? { ...t, p: t.p.slice(-Math.max(4, l.length + 3)) } : t), m = t.g / 2 + 2;
    pintar({ x0: Math.min(a.x0, b.x0) - m, y0: Math.min(a.y0, b.y0) - m, x1: Math.max(a.x1, b.x1) + m, y1: Math.max(a.y1, b.y1) + m });
  }
  function soltar(queda = true) {
    const v = viva; if (!v) return; viva = null; clearTimeout(v.tem);
    if (v.goma) { alDia(); return; }
    if (!queda || (v.enFicha && v.movio < TOQUE)) { pintar(); return; } // el toque era de una ficha numerada
    poner(v.t, v.movio < TOQUE);
  }
  // deja el trazo en la pizarra. Un toque sin arrastrar pone un círculo o una flecha de tamaño normal
  function poner(t, toque) {
    const g = grueso(), q = t.p[0];
    if (toque && t.tipo === 'circulo') t.p = [q, [g.minimo, g.minimo]];
    if (toque && t.tipo === 'flecha') { const l = g.minimo * 1.7, s = [q[0] > l + 20 ? -1 : 1, q[1] > l + 20 ? -1 : 1]; t.p = [[q[0] + s[0] * l, q[1] + s[1] * l], q]; }
    if (t.tipo === 'lapiz' || t.tipo === 'resaltador') t.p = Z.simplificar(t.p, 1);
    const que = t.tipo === 'flecha' ? t.p[1] : t.tipo === 'circulo' ? t.p[0] : redondo(t.p), toca = tocado(que), n = nombre(toca);
    if (enModelo) t.ancla = anclar(que, toca || (t.tipo === 'lapiz' && tocado(t.p[0])) || null);
    if (seVa) t.nace = performance.now();
    Z.agregar(z, t); alDia(); pintar(); desvanecer();
    if (t.tipo === 'flecha' || t.tipo === 'circulo') decir(n ? `Se marcó: ${n}.` : 'Se marcó un lugar de la escena.');
  }
  function borrarEn(q) {
    for (const t of z.lista.slice().reverse()) {
      let p = q, e = 1; if (t.ancla) { const v = Z.llevar(t.ancla.de, enPantalla(lugar(t.ancla))); p = [(q[0] - v.x) / v.k, (q[1] - v.y) / v.k]; e = v.k; }
      if (Z.distancia(t, p) * e <= GOMA) { Z.quitar(z, t); alDia(); pintar(); decir('Trazo borrado.'); return; }
    }
  }
  const des = () => { if (Z.deshacer(z)) { alDia(); pintar(); desvanecer(); decir('Deshecho.'); } }, reh = () => { if (Z.rehacer(z)) { alDia(); pintar(); desvanecer(); decir('Rehecho.'); } };
  const borrarTodo = () => { if (z.lista.length) { Z.limpiar(z); alDia(); pintar(); decir('Pizarra limpia.'); } };
  function vaciar() { if (viva) soltar(false); z = Z.pizarraNueva(); alDia(); pintar(); } // otro momento u otro ejemplo: no queda ni para deshacer

  /* ---------- el puntero: antes que la escena ---------- */
  let cediendo = false;
  const mia = (e) => activa && !cediendo && e.target === lienzo && !hayDialogo();
  const raya = () => activa && herr !== 'girar' && !espacio;
  // el primer dedo ya estaba rayando y llegó otro: la cámara recibe los dos, como si nunca se hubiera rayado
  function ceder(e) {
    cediendo = true;
    try { lienzo.dispatchEvent(new PointerEvent('pointerdown', { pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary, clientX: e.clientX, clientY: e.clientY, button: 0, buttons: 1, bubbles: true, cancelable: true })); } finally { cediendo = false; }
  }
  const abajo = (e) => {
    if (!mia(e)) return;
    cerrarVentanitas();
    if (e.pointerType === 'pen') conLapiz = true;
    if (e.pointerType === 'touch') dedos.set(e.pointerId, e);
    const que = Z.quien({ tipo: e.pointerType, boton: e.button, dedos: dedos.size }, { herramienta: herr, espacio, lapiz: conLapiz });
    if (que === 'vista') { if (viva) { const v = viva; soltar(false); const p = dedos.get(v.id); if (p && dedos.size > 1) ceder(p); } return; }
    if (viva) return;
    e.stopPropagation();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    empezar(punto(e), e.pointerId, app.interrogar.activo && app.interrogar.toma(e));
  };
  const mover = (e) => {
    if (dedos.has(e.pointerId)) dedos.set(e.pointerId, e);
    if (!viva || e.pointerId !== viva.id) return;
    e.stopPropagation();
    const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; seguir((l.length ? l : [e]).map(punto));
  };
  const arriba = (e) => { dedos.delete(e.pointerId); if (!viva || e.pointerId !== viva.id) return; e.stopPropagation(); soltar(e.type === 'pointerup'); };
  const nada = (e) => { if (mia(e) && raya()) e.stopPropagation(); }; // un clic que era un trazo no elige nada de la escena
  const OYE = [['pointerdown', abajo], ['pointermove', mover], ['pointerup', arriba], ['pointercancel', arriba], ['click', nada], ['dblclick', nada]];
  const suelta = () => { espacio = false; dedos.clear(); if (viva) soltar(false); marcar(); };

  /* ---------- la barra ---------- */
  const B = {}; let caja = null, bMas = null, sitio = { x: 0, y: 0, w: 0, h: 0 }; let alto1 = 0;
  const boton = (id, dib, rot, f, clase = '') => (B[id] = h('button', { class: `piz-b ${clase}`.trim(), 'data-p': id, title: rot, 'aria-label': rot, html: dib, onclick: (e) => { f(e); if (e.detail) e.currentTarget.blur(); } })); // con el mouse, el foco vuelve a la escena: así Espacio y las flechas sirven
  const TITULO = (id, t) => `${t}: ${AYUDA[id].charAt(0).toLowerCase()}${AYUDA[id].slice(1)}`;
  function elegir(id, conTeclado) {
    herr = id; if (viva) soltar(false); marcar(); decir(`${Z.HERRAMIENTAS.find(([x]) => x === id)[1]}.`);
    if (conTeclado && id !== 'girar') { cursor = cursor || [W / 2, H / 2]; zona.focus({ preventScroll: true }); pintar(); }
  }
  function pintarMas() {
    const t = colores();
    caja.replaceChildren(h('div', { class: 'piz-g piz-solo-cel', role: 'group', 'aria-label': 'Herramientas' }, ...Z.HERRAMIENTAS.map(([id, n]) => h('button', { class: 'piz-op', 'aria-pressed': String(herr === id), onclick: (e) => { cerrarVentanitas(); elegir(id, !e.detail); } }, h('span', { class: 'piz-i', html: DIB[id] }), n))),
      h('div', { class: 'piz-g piz-solo-cel', role: 'group', 'aria-label': 'Color' }, ...Z.COLORES.map(([id, n]) => h('button', { class: 'piz-op', 'aria-pressed': String(color === id), onclick: () => { color = id; marcar(); pintarMas(); } }, h('span', { class: 'piz-punto', style: `background:${t[id]};border-color:${t.borde}` }), n))),
      interruptor('Tinta que se desvanece', seVa, (v) => { seVa = v; }, 'Cada trazo se borra solo a los 6 segundos'),
      h('div', { class: 'piz-ancla' }, h('b', {}, 'Los trazos quedan'), segmentado([['pantalla', 'En la pantalla'], ['modelo', 'En el modelo']], enModelo ? 'modelo' : 'pantalla', (v) => { enModelo = v === 'modelo'; })),
      h('p', { class: 'ptxt suave' }, app.compacto() ? 'En el modelo, la marca gira con el átomo. Con dos dedos se mueve la vista.' : 'En el modelo, la marca gira con el átomo. Para mover la vista sin cambiar de herramienta: Espacio, clic derecho o dos dedos.'),
      h('button', { class: 'piz-op', disabled: !z.adelante.length, onclick: () => { reh(); pintarMas(); } }, h('span', { class: 'piz-i', html: DIB.rehacer }), 'Rehacer'));
  }
  function armar() {
    zona = h('div', { id: 'pizarra', tabindex: '0', role: 'application', 'aria-label': 'Pizarra sobre el modelo. Las flechas mueven el cursor, Enter pone la marca y Escape sale' }, cv = h('canvas', { 'aria-hidden': 'true' }));
    cx = cv.getContext('2d'); dicho = h('p', { class: 'piz-voz', role: 'status', 'aria-live': 'polite' });
    zona.addEventListener('focus', () => { cursor = cursor || [W / 2, H / 2]; pintar(); }); zona.addEventListener('blur', () => pintar());
    bMas = boton('mas', DIB.puntos, 'Opciones de la pizarra', () => pintarMas()); caja = h('div', { id: 'pizCaja', class: 'ventanita', role: 'group', 'aria-label': 'Opciones de la pizarra', hidden: true });
    barra = h('div', { id: 'pizBarra', role: 'toolbar', 'aria-label': 'Pizarra' }, ...Z.HERRAMIENTAS.map(([id, n]) => boton(id, DIB[id], TITULO(id, n), (e) => elegir(id, !e.detail), 'piz-h')),
      ...Z.COLORES.map(([id, n]) => boton(id, '<span class="piz-punto"></span>', n, () => { color = id; marcar(); }, 'piz-c')),
      boton('des', DIB.deshacer, 'Deshacer (Ctrl+Z)', des), boton('todo', DIB.todo, 'Borrar todo (Supr)', borrarTodo), h('div', { class: 'piz-z' }, bMas, caja),
      boton('pliega', IC.arriba, 'Plegar la barra', () => { plegada = !plegada; marcar(); }), boton('x', IC.x, 'Dejar de rayar (Esc)', () => encender(false)));
    ventanita(bMas, caja);
    ($('itrFichas') || $('lienzo')).after(zona); raiz.append(barra, dicho);
  }
  function marcar() {
    if (!barra) return;
    const t = colores();
    for (const [id] of Z.HERRAMIENTAS) B[id].setAttribute('aria-pressed', String(id === herr));
    for (const [id] of Z.COLORES) { B[id].setAttribute('aria-pressed', String(id === color)); Object.assign(B[id].firstChild.style, { background: t[id], borderColor: t.borde }); }
    barra.classList.toggle('piz-plegada', plegada); B.pliega.innerHTML = plegada ? IC.abajo : IC.arriba; const r = plegada ? 'Desplegar la barra' : 'Plegar la barra'; B.pliega.title = r; B.pliega.setAttribute('aria-label', r);
    raiz.classList.toggle('rayando', raya()); barra.classList.remove('piz-dos'); sitio.w = 0;
  }
  const alDia = () => { if (barra) { B.des.disabled = !z.atras.length; B.todo.disabled = !z.lista.length; } };
  // a la izquierda de lo que queda libre; en un celular de pie, abajo, sobre lo que haya
  function ubicar() {
    const zl = app.letreros.zona(), a = zl.area; if (!a) return;
    // si no cabe en una columna, va en dos
    const libre = Math.min(a.y1, raiz.clientHeight) - a.y0 - 8, dos = barra.classList.contains('piz-dos'); if (!dos) alto1 = barra.offsetHeight; if (dos !== alto1 > libre) barra.classList.toggle('piz-dos', alto1 > libre);
    const w = barra.offsetWidth, al = barra.offsetHeight, pie = raiz.clientWidth <= 760 && raiz.clientHeight > raiz.clientWidth, itr = app.interrogar.rect(), tapas = itr ? [...zl.tapas, itr] : zl.tapas;
    let x, y;
    if (pie) { x = Math.round((raiz.clientWidth - w) / 2); y = Math.round(a.y1 - al - 6); for (let v = 0; v < 3; v++) for (const t of tapas) if (t.x < x + w && t.x + t.w > x && t.y < y + al && t.y + t.h > y) y = Math.round(t.y - al - 6); } else {
      x = Math.round(a.x0 + 8); y = Math.round(Math.min(Math.max((a.y0 + a.y1 - al) / 2, a.y0 + 4), raiz.clientHeight - al - 6));
      for (let v = 0; v < 2; v++) for (const t of tapas) if (t.x < x + w && t.x + t.w > x && t.y < y + al && t.y + t.h > y) { if (t.y + t.h + 6 + al < a.y1) y = Math.round(t.y + t.h + 6); else if (t.y - al - 6 > a.y0) y = Math.round(t.y - al - 6); else x = Math.round(t.x + t.w + 6); }
    }
    x = Math.max(6, Math.min(x, raiz.clientWidth - w - 6)); y = Math.max(6, y);
    if (sitio.x !== x || sitio.y !== y || sitio.w !== w || sitio.h !== al) { sitio = { x, y, w, h: al }; barra.style.transform = `translate(${x}px, ${y}px)`; caja.classList.toggle('piz-sube', pie); }
  }

  /* ---------- encender y apagar ---------- */
  function encender(v) {
    v = !!v && app.modoId !== 'inicio'; if (v === activa) return;
    activa = v; cerrarVentanitas();
    if (v) {
      armar(); W = H = 0; medir(); donde = escena(); tema = temaActual(); if (herr === 'girar') herr = 'lapiz';
      giraba = app.controls.autoRotate ? seccion() : ''; app.controls.autoRotate = false; dosDedos = app.controls.touches.TWO; app.controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE; // con dos dedos también se gira
      for (const [e, f] of OYE) window.addEventListener(e, f, true); window.addEventListener('blur', suelta); window.addEventListener('keyup', alSubir, true);
      app.aquietar(); const r = [...raiz.querySelectorAll('.reproductor')].find((x) => x.estado && x.estado().andando); retomar = r ? r.esperar() : null; marcar(); alDia(); ubicar(); decir('Pizarra encendida: raye sobre el modelo. Escape para salir.');
    } else {
      clearTimeout(tVa); tVa = 0; if (viva) { clearTimeout(viva.tem); viva = null; }
      for (const [e, f] of OYE) window.removeEventListener(e, f, true); window.removeEventListener('blur', suelta); window.removeEventListener('keyup', alSubir, true);
      app.controls.touches.TWO = dosDedos; if (giraba && giraba === seccion() && nivelMovimiento()) app.controls.autoRotate = true;
      const conFoco = zona.contains(document.activeElement) || barra.contains(document.activeElement);
      z = Z.pizarraNueva(); cv.width = cv.height = 0; zona.remove(); barra.remove(); dicho.remove(); zona = cv = cx = barra = dicho = caja = bMas = cursor = null; for (const i of Object.keys(B)) delete B[i];
      if (retomar) retomar(); retomar = null; espacio = mueve = conLapiz = false; dedos.clear(); raiz.classList.remove('rayando');
      if (conFoco) { const o = app.ajustes.docente ? $('docRay') : $('btnMas'); if (o && o.offsetWidth) o.focus({ preventScroll: true }); }
    }
    btn.setAttribute('aria-pressed', String(v)); app.momentos.repintar(); app.despertar();
  }
  btn.addEventListener('click', () => { cerrarVentanitas(); encender(!activa); });
  app.alEntrar.push(() => { if (activa) encender(false); }); // otra sección: no queda encendida por olvido

  /* ---------- teclas ---------- */
  function alSubir(e) { if (e.key === ' ' && espacio) { espacio = false; marcar(); } }
  const FLECHA = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function tecla(e) {
    if (!activa || escribiendo(e) || hayDialogo() || app.momentos.estado().negro) return false;
    if (esDeshacer(e)) { des(); return true; } if (esRehacer(e)) { reh(); return true; }
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    const enBoton = e.target.closest && e.target.closest('button, a, summary, select, input');
    if (e.key === ' ' && !enBoton) { if (!e.repeat && !espacio) { if (viva) soltar(false); espacio = true; marcar(); } return true; }
    if (enBoton || espacio || herr === 'girar') return false;
    if (FLECHA[e.key]) {
      const [x, y] = FLECHA[e.key], n = e.shiftKey ? 40 : 8, c = cursor || [W / 2, H / 2]; cursor = [Math.max(6, Math.min(W - 6, c[0] + x * n)), Math.max(6, Math.min(H - 6, c[1] + y * n))];
      if (document.activeElement !== zona) zona.focus({ preventScroll: true }); pintar(); return true;
    }
    if (e.key === 'Enter' && cursor && document.activeElement === zona) { if (!e.repeat) { if (herr === 'goma') borrarEn(cursor); else poner({ tipo: herr === 'flecha' ? 'flecha' : 'circulo', g: grueso().circulo, color, p: [cursor.slice(), cursor.slice()] }, true); } return true; }
    if (e.key === 'Delete' || e.key === 'Backspace') { borrarTodo(); return true; }
    return false;
  }

  let antes = '';
  app.pizarra = {
    get activa() { return activa; }, get raya() { return raya(); }, encender,
    alternar: () => { if (app.modoId === 'inicio') { aviso('Entre primero a una sección: se raya sobre su modelo.', 'info', 3600); return; } encender(!activa); },
    tecla, escape: () => { if (!activa || app.momentos.estado().negro) return false; encender(false); return true; },
    rect: () => (activa && sitio.w ? sitio : null),
    /** Cada cuadro. Apagada no cuesta nada; encendida y sin cambios, tampoco dibuja */
    actualizar() {
      if (!activa) return;
      const d = escena(); let todo = false; if (d !== donde) { donde = d; vaciar(); }
      if (tema !== temaActual()) { tema = temaActual(); marcar(); todo = true; }
      if (medir()) todo = true;
      const m = z.lista.length > 0 && (app.viajando || app.vista.quieta < 0.2); if (m !== mueve) { mueve = m; todo = true; }
      if (z.lista.some((t) => t.ancla)) { const c = z.lista.map((t) => { if (!t.ancla) return ''; const p = enPantalla(lugar(t.ancla)); return `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.prof.toFixed(2)}`; }).join('|'); if (c !== antes) { antes = c; todo = true; } }
      if (todo) pintar(); ubicar();
    },
    hay: () => activa && z.lista.length > 0,
    /** Los trazos en una imagen (lámina o cuaderno), del ancho de la vista. claro: va sobre papel */
    pintarEn(c, w, hh, { claro = false, gris = false } = {}) {
      if (!activa || !z.lista.length) return;
      const t = claro ? Z.tonos(false) : colores(); if (gris) t.rojo = t.azul = t.tinta;
      const capa = z.lista.some((q) => q.tipo === 'resaltador') ? document.createElement('canvas') : null; // el resaltador vacía su centro: en su propia capa, para no agujerear la imagen
      if (capa) { capa.width = c.canvas.width; capa.height = c.canvas.height; }
      const x = capa ? capa.getContext('2d') : c; if (!x) return;
      c.save(); if (capa) x.setTransform(c.getTransform()); x.scale(w / W, hh / H); todos(x, t, { ahora: 0 });
      if (capa) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(capa, 0, 0); capa.width = capa.height = 0; }
      c.restore();
    },
    /** Hasta dónde llega lo rayado, en píxeles de la vista: la lámina no lo corta */
    lleno: () => z.lista.map((t) => { const b = Z.caja(t), v = t.ancla ? Z.llevar(t.ancla.de, enPantalla(lugar(t.ancla))) : { x: 0, y: 0, k: 1 }, m = t.g * v.k; return { x0: b.x0 * v.k + v.x - m, y0: b.y0 * v.k + v.y - m, x1: b.x1 * v.k + v.x + m, y1: b.y1 * v.k + v.y + m }; }),
    estado: () => ({ activa, herr, color, seVa, enModelo, plegada, espacio, mueve, n: z.lista.length, atras: z.atras.length, adelante: z.adelante.length, trazos: z.lista.map((t) => ({ tipo: t.tipo, p: t.p.length, ini: t.p[0], fin: t.p.at(-1), ancla: t.ancla ? enPantalla(lugar(t.ancla)) : null, color: t.color })), rayando: !!viva, w: cv ? cv.width : 0 }),
  };
  return app.pizarra;
}
