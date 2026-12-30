// Pizarra efímera sobre el 3D (1.6.0, tecla Y): rayar con mouse, con el dedo y con el teclado, girar sin dejar de rayar, enderezar, seguir al
// átomo, la tinta que se desvanece, el Modo docente, «Interrogar», la secuencia, la lámina, el tamaño de la ventana, los 6 temas y la memoria.
//
//   PIZ=rayar,gestos,figura,seleccionar,ctrl,barra,orden,modelo,efimera,teclas,sala,lamina,tamano,lectura,temas node tools/probar-clics.mjs --guion=pizarra --tamanos=1920x1080,1366x768,390x844,844x390 --salida=pizarra-lote
//   A pedido: PIZ=memoria · PIZ=capturas · PIZ=avanzada (capturas de la figura que se ajusta y de la barra ordenada)
import { tonos } from '../../src/pizarra_calc.js';

const PARTES = {}, A_PEDIDO = ['memoria', 'capturas', 'avanzada'], Q = JSON.stringify;
const TECLA = { Escape: 27, Enter: 13, ' ': 32, PageDown: 34, PageUp: 33, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Delete: 46, F8: 119 }, TEMAS = ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo'];

const SUELTAS = ['libre', 'enlace-formacion', 'fuerzas-puentes', 'experimentos-globo', 'tabla-tabla3d', 'atomo-armar'];

export async function correr(h) {
  const pedidas = (process.env.PIZ || '').split(',').filter(Boolean), [W, H] = h.tam, u = utiles(h, `${W}x${H}`, W, H);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`pizarra:${n}`); await u.limpio(); const antes = h.errores.length;
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520 });
    u.bien(h.errores.length === antes, `${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  }
  await u.limpio();
}

// texto cortado o fuera de la pantalla, en la barra y su menú; y botones más chicos de lo que pide WCAG 2.2 (24 px)
const JS_CABE = `(() => {
  const mal = [];
  for (const R0 of document.querySelectorAll('#pizBarra, #pizCaja:not([hidden]), #pizAjuste > button')) {
    const R = R0.getBoundingClientRect(); if (!R.width) continue;
    if (R.left < -1 || R.right > innerWidth + 1 || R.top < -1 || R.bottom > innerHeight + 1) mal.push('fuera de la pantalla: ' + R0.id + ' ' + [R.left, R.top, R.right, R.bottom].map(Math.round));
    for (const e of [R0, ...R0.querySelectorAll('*')]) { const r = e.getBoundingClientRect(); if (!r.width) continue; if (e.matches('button') && (r.width < 24 || r.height < 24)) mal.push('botón chico: ' + (e.title || e.textContent));
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue; if (R0.id === 'pizBarra' && e.closest('.ventanita')) continue;
      if (r.left < R.left - 1 || r.right > R.right + 1) mal.push('se sale: ' + e.textContent.trim().slice(0, 40)); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline') mal.push('cortado: ' + e.textContent.trim().slice(0, 40)); }
  }
  return [...new Set(mal)].slice(0, 6);
})()`;
const JS_CONTRASTE = `(() => {
  const lz = document.createElement('canvas'); lz.width = lz.height = 1; const x = lz.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const fondo = (e) => { const pila = []; for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > 0) { pila.push(c); if (c[3] > .995) break; } } let f = [255, 255, 255]; for (const c of pila.reverse()) f = f.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); return f; };
  const mal = []; let peor = 99, n = 0;
  for (const e of document.querySelectorAll('#pizBarra *, #pizAjuste button, #docRay')) {
    if (!e.getClientRects().length || e.closest(':disabled')) continue; const dib = e.matches('button') && e.querySelector('svg') && !e.textContent.trim(), txt = [...e.childNodes].some((t) => t.nodeType === 3 && t.data.trim()); if (!dib && !txt) continue;
    const f = fondo(e), t = rgb(getComputedStyle(e).color), a = t.slice(0, 3).map((v, i) => v * t[3] + f[i] * (1 - t[3])), [p, q] = [lum(a), lum(f)].sort((m, k) => k - m), k = (p + .05) / (q + .05); n++;
    peor = Math.min(peor, k); if (k < 4.5) mal.push(k.toFixed(2) + ' ' + (e.textContent.trim() || e.title).slice(0, 30));
  }
  return { n, peor: +peor.toFixed(2), mal: mal.slice(0, 5) };
})()`;

function utiles(h, medida, W, H) {
  const { js, c, esperar, comprobar, solapes } = h;
  const mouse = (type, x, y, extra = {}) => c.enviar('Input.dispatchMouseEvent', { type, x: Math.round(x), y: Math.round(y), ...extra });
  const toque = (type, l) => c.enviar('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x: Math.round(x), y: Math.round(y), id })) });
  const u = {
    medida, mouse, toque, ir: (k, pausa = 700) => h.ir(k, pausa), bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    tecla: async (key, { espera = 150, mods = 0, sube = true } = {}) => {
      const suelta = [...key].length === 1, b = { key, code: key === ' ' ? 'Space' : suelta ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0), modifiers: mods }, escribe = (suelta || key === 'Enter') && !mods;
      await c.enviar('Input.dispatchKeyEvent', { type: escribe ? 'keyDown' : 'rawKeyDown', ...b, ...(escribe ? { text: key === 'Enter' ? '\r' : key } : {}) }); if (sube) await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(espera);
    },
    sube: (key) => c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: TECLA[key] }),
    limpio: async () => { await js(`(() => { ['accesibilidad', 'ajustes', 'curso', 'sonido', 'letreros', 'preset', 'ruta-oa', 'secuencia', 'ultimo', 'pizarra-barra'].forEach((k) => localStorage.removeItem('em3d-' + k)); if (window.__em3d) __em3d.ajustes.docente = false; })()`); await h.abrirPagina(); await esperar(200); },
    recargar: async () => { await h.abrirPagina(); await esperar(250); },
    sinSolapes: async (que) => { const s = await solapes(); u.bien(!s.length, `${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    cabe: async (que) => { const m = await js(JS_CABE); u.bien(!m.length, `${que}: nada cortado, fuera ni chico${m.length ? `: ${m.join(' · ')}` : ''}`); },
    est: () => js(`({ ...__em3d.pizarra.estado(), cam: __em3d.camera.position.toArray().map((v) => +v.toFixed(3)).join(), sec: __em3d.modoId + '-' + (__em3d.subId || '') })`),
    prende: async () => { await js(`(__em3d.pizarra.encender(true), 1)`); await esperar(350); },
    // la cámara llegó y está quieta (algunas escenas se acomodan solas uno o dos segundos después de entrar)
    quieta: async () => { let antes = '', n = 0; for (let i = 0; i < 40 && n < 6; i++) { const e = await js(`__em3d.camera.position.toArray().map((v) => v.toFixed(4)).join() + __em3d.viajando`); n = e === antes ? n + 1 : 0; antes = e; await esperar(150); } },
    toca: async (sel, pausa = 200) => { const si = await js(`(() => { const e = document.querySelector(${Q(sel)}); if (!e) return false; e.click(); return true; })()`); if (!si) u.bien(false, `no está ${sel}`); await esperar(pausa); },
    todo: async () => { if (await js(`!!document.querySelector('#pizBarra [data-p="todo"]').offsetWidth`)) { await h.clic('#pizBarra [data-p="todo"]'); return; } await h.clic('#pizBarra [data-p="mas"]'); await h.clic('#pizCaja .piz-op', 'Borrar todo'); await js(`document.querySelector('#pizBarra [data-p="mas"]').click()`); await esperar(80); },
    // la figura que se está ajustando: su marco y sus botones, en la pantalla
    marco: () => js(`(() => { const a = __em3d.pizarra.estado().ajuste, E = document.getElementById('pizAjuste'); if (!a || !E) return null; const v = __em3d.vista.rect, r = { tipo: a.tipo, p: a.p, vx: v.left, vy: v.top }; for (const e of E.querySelectorAll('[data-aj]')) { const q = e.getBoundingClientRect(); r[e.dataset.aj] = [q.left + q.width / 2, q.top + q.height / 2, q.width, q.height]; } return r; })()`),
    listo: async () => { if (await js(`!!document.getElementById('pizAjuste')`)) await h.clic('#pizAjuste [data-aj="listo"]'); },
    barra: () => js(`(() => { const r = document.getElementById('pizBarra').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, ve: [...document.querySelectorAll('#pizBarra [data-p]')].filter((b) => b.offsetWidth && !b.closest('#pizCaja')).map((b) => b.dataset.p) }; })()`),
    herr: async (id) => { await js(`document.querySelector('#pizBarra [data-p="${id}"]').click()`); await esperar(80); },
    // un punto libre de la escena, como parte del área libre (0 a 1)
    en: (fx, fy) => js(`(() => { const a = __em3d.letreros.zona().area, b = __em3d.pizarra.rect() || { x: 0, w: 0, y: 1e4 }, v = __em3d.vista.rect, bajo = innerWidth <= 760 && innerHeight > innerWidth, x0 = bajo ? a.x0 : Math.max(a.x0, b.x + b.w + 8), y1 = bajo ? Math.min(a.y1, b.y - 8) : a.y1; return [Math.round(v.left + x0 + (a.x1 - x0) * ${fx}), Math.round(v.top + a.y0 + (y1 - a.y0) * ${fy})]; })()`),
    traza: async (l, { boton = 'left', quieto = 0, pausa = 200, pasos = 6 } = {}) => {
      const buttons = boton === 'right' ? 2 : 1; l = l.map(([x, y]) => [x, y]); await mouse('mouseMoved', ...l[0]); await mouse('mousePressed', ...l[0], { button: boton, buttons, clickCount: 1 });
      for (let i = 1; i < l.length; i++) for (let k = 1; k <= pasos; k++) { await mouse('mouseMoved', l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / pasos, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / pasos, { button: boton, buttons }); await esperar(8); }
      if (quieto) await esperar(quieto); await mouse('mouseReleased', ...l.at(-1), { button: boton, buttons: 0, clickCount: 1 }); await esperar(pausa);
    },
    // cuántos píxeles pintados hay en el lienzo de la pizarra
    pintado: () => js(`(() => { const c = document.querySelector('#pizarra canvas'); if (!c || !c.width) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; })()`),
  };
  void W; void H; return u;
}

/* ---------- rayar con el mouse ---------- */
PARTES.rayar = async ({ todo, quieta, js, ir, bien, est, clic, toca, herr, en, traza, tecla, esperar, pintado, sinSolapes, cabe, cel, captura, medida, mouse, sube }) => {
  await ir('enlace-ionico', 1500); bien(!(await js(`!!document.getElementById('pizarra')`)), 'apagada, no hay lienzo en la página');
  await clic('#btnMas'); await clic('#btnRayar'); await esperar(300); await quieta(); let e = await est();
  bien(e.activa && e.herr === 'lapiz' && await js(`!!document.getElementById('pizBarra').offsetWidth && document.getElementById('btnRayar').getAttribute('aria-pressed') === 'true' && document.getElementById('masCaja').hidden`), 'se enciende desde Más, con el lápiz');
  await cabe('la barra'); await sinSolapes('la barra'); const cam = e.cam;
  await traza([await en(0.3, 0.3), await en(0.5, 0.5), await en(0.7, 0.35)]); e = await est(); const p1 = await pintado(); bien(e.n === 1 && e.trazos[0].tipo === 'lapiz' && p1 > 300 && e.cam === cam, `el lápiz raya y la vista no se mueve (${p1} píxeles)`);
  if (!cel) { await clic('#pizBarra [data-p="flecha"]'); await clic('#pizBarra [data-p="rojo"]'); } else { await clic('#pizBarra [data-p="mas"]'); await cabe('el menú'); await sinSolapes('el menú'); await captura(`menu_${medida}`); await clic('#pizCaja .piz-op', 'Rojo'); await clic('#pizCaja .piz-op', 'Flecha'); }
  await traza([await en(0.2, 0.7), await en(0.5, 0.5)]); e = await est(); bien(e.n === 2 && e.trazos[1].tipo === 'flecha' && e.trazos[1].color === 'rojo', 'la flecha, en rojo');
  await herr('circulo'); await traza([await en(0.5, 0.5), await en(0.6, 0.5)]); await herr('resaltador'); await traza([await en(0.3, 0.8), await en(0.7, 0.8)]); e = await est(); bien(e.n === 4 && e.trazos[2].tipo === 'circulo' && e.trazos[3].tipo === 'resaltador' && e.cam === cam, `el círculo y el resaltador (${e.trazos.map((x) => x.tipo)}; ${e.cam === cam ? 'quieta' : `${cam} → ${e.cam}`})`);
  bien(await js(`document.getElementById('ficha') ? document.getElementById('ficha').hidden || !document.getElementById('ficha').offsetWidth : true`), 'rayar no elige nada de la escena'); await captura(`cuatro_${medida}`);
  const p4 = await pintado(); await clic('#pizBarra [data-p="des"]'); e = await est(); bien(e.n === 3 && await pintado() < p4, 'deshacer, con el botón'); await tecla('z', { mods: 2 }); bien((await est()).n === 2, 'deshacer, con Ctrl+Z'); await tecla('y', { mods: 2 }); bien((await est()).n === 3, 'rehacer, con Ctrl+Y');
  // cambiar entre rayar y girar
  await clic('#pizBarra [data-p="girar"]'); await traza([await en(0.4, 0.3), await en(0.65, 0.4)], { pausa: 500 }); e = await est(); bien(e.cam !== cam && e.n === 3, '«Mover la vista» gira el modelo y no raya'); let c2 = e.cam;
  await quieta(); c2 = (await est()).cam; await clic('#pizBarra [data-p="lapiz"]'); await tecla(' ', { sube: false }); await traza([await en(0.6, 0.3), await en(0.4, 0.35)], { pausa: 100 }); await sube(' '); await quieta(); e = await est(); bien(e.cam !== c2 && e.n === 3 && !e.espacio, 'con Espacio apretado se gira sin cambiar de herramienta'); c2 = e.cam;
  if (!cel) { await traza([await en(0.5, 0.3), await en(0.55, 0.4)], { boton: 'right', pausa: 500 }); e = await est(); bien(e.cam !== c2 && e.n === 3, 'el clic derecho mueve la vista'); c2 = e.cam; const p = await en(0.5, 0.5); await mouse('mouseWheel', ...p, { deltaX: 0, deltaY: -240 }); await quieta(); e = await est(); bien(e.cam !== c2 && e.n === 3, 'la rueda acerca'); c2 = e.cam; }
  await traza([await en(0.3, 0.25), await en(0.45, 0.25)]); e = await est(); bien(e.n === 4 && e.cam === c2, 'después de girar se sigue rayando');
  await herr('goma'); const m = await en(0.37, 0.25); await traza([m, [m[0] + 1, m[1]]]); bien((await est()).n === 3, 'la goma borra el trazo que se toca');
  await todo(); e = await est(); bien(e.n === 0 && await pintado() === 0, 'borrar todo deja limpio'); await clic('#pizBarra [data-p="des"]'); bien((await est()).n === 3, 'y se puede deshacer');
  // sostener al final endereza
  await toca('#pizBarra [data-p="todo"]'); await herr('lapiz'); const a = await en(0.3, 0.5), b = await en(0.6, 0.5); await traza([a, [(a[0] + b[0]) / 2, a[1] + 4], [(a[0] + b[0]) / 2 + 20, a[1] - 3], b], { quieto: 750 }); e = await est(); bien(e.n === 1 && e.trazos[0].p === 2, `sostener al final endereza una línea (${e.trazos[0] && e.trazos[0].p} puntos)`);
  await tecla('Enter'); // la flecha queda fija: si no, un trazo que parte dentro de su marco la mueve
  const k = await en(0.5, 0.45), r = Math.min(60, 0.12 * (await js('innerHeight'))); await traza(Array.from({ length: 25 }, (_, i) => [k[0] + r * Math.cos(i / 24 * 6.28) + (i % 3) - 1, k[1] + r * Math.sin(i / 24 * 6.28) + (i % 2)]), { quieto: 750, pasos: 2 }); e = await est(); bien(e.n === 2 && e.trazos[1].tipo === 'circulo', `y un redondel queda en círculo (${e.n}: ${e.trazos.map((x) => x.tipo)})`);
  await clic('#pizBarra [data-p="x"]'); await esperar(200); bien(!(await est()).activa && await js(`!document.getElementById('pizarra') && !document.getElementById('pizBarra') && !document.querySelector('.rayando')`), 'con la × se apaga y no queda nada en la página');
  const c3 = (await est()).cam; await traza([await en(0.06, 0.12), await en(0.2, 0.2)], { pausa: 500 }); bien((await est()).cam !== c3, 'apagada, arrastrar vuelve a girar el modelo');
};

/* ---------- la figura recién hecha se ajusta antes de fijarla ---------- */
PARTES.figura = async ({ quieta, js, ir, bien, est, herr, en, traza, prende, marco, clic, cabe, sinSolapes, toque, esperar, cel, captura, medida, pintado }) => {
  await ir('enlace-ionico', 1500); await prende(); await quieta(); const cam = (await est()).cam; await herr('circulo'); { const o = await en(0.42, 0.45); await traza([o, [o[0] + 90, o[1] + 70]]); } let e = await est(), m = await marco();
  bien(e.n === 1 && m && m.tipo === 'circulo', 'al soltar el círculo aparece su marco'); if (!m) return;
  bien(m.mover[1] < m.caja[1] - m.caja[3] / 2 && Math.abs(m.mover[0] - m.caja[0]) < 2 && m.listo[0] > m.mover[0] + 20 && Math.abs(m.listo[1] - m.mover[1]) < 2, 'mover va arriba al medio y ✓ arriba a la derecha'); await cabe('el marco'); await sinSolapes('el marco'); await captura(`ajuste-circulo_${medida}`);
  const lleva = async (de, dx, dy) => { await traza([de, [de[0] + dx, de[1] + dy]]); e = await est(); m = await marco(); return e.trazos.at(-1); }, a0 = e.trazos[0];
  let t = await lleva(m.mover, 24, 18); bien(Math.abs(t.ini[0] - a0.ini[0] - 24) < 1.5 && Math.abs(t.ini[1] - a0.ini[1] - 18) < 1.5 && Math.abs(t.fin[0] - a0.fin[0]) < 0.1 && e.n === 1 && e.cam === cam, 'desde «mover» se lleva a otra parte, sin cambiar de tamaño');
  const a1 = t; t = await lleva([m.caja[0], m.caja[1]], -14, -10); bien(Math.abs(t.ini[0] - a1.ini[0] + 14) < 1.5 && e.n === 1, 'también arrastrando desde adentro');
  const a2 = t; t = await lleva([m.caja[0] - m.caja[2] / 2 + 1, m.caja[1]], -10, 0); bien(Math.abs(t.ini[0] - a2.ini[0] + 10) < 1.5, 'y desde su borde');
  const b0 = t; t = await lleva(m.ancho, 30, 5); bien(Math.abs(t.fin[0] - b0.fin[0] - 15) < 1.5 && Math.abs(t.fin[1] - b0.fin[1]) < 0.1, 'el punto del lado cambia solo el ancho'); const b1 = t; t = await lleva(m.alto, 5, -16); bien(Math.abs(t.fin[1] - b1.fin[1] + 8) < 1.5 && Math.abs(t.fin[0] - b1.fin[0]) < 0.1, 'el de abajo, solo el alto');
  const b2 = t; t = await lleva(m.tam, 20, 12); bien(t.fin[0] > b2.fin[0] + 4 && Math.abs(t.fin[0] / t.fin[1] - b2.fin[0] / b2.fin[1]) < 0.02, 'el de la esquina, los dos a la vez y sin deformarla');
  const p1 = await pintado(); await clic('#pizAjuste [data-aj="listo"]'); e = await est(); { const p2 = await pintado(), q = !(await js(`!!document.getElementById('pizAjuste')`)); bien(!e.ajuste && e.n === 1 && q && Math.abs(p2 - p1) < 60, `con ✓ queda fija, igual a como se veía, y el marco se va (${e.ajuste ? 'sigue ajustando' : 'fija'}; ${e.n}; ${p1} → ${p2} píxeles)`); }
  // la flecha
  await herr('flecha'); await traza([await en(0.25, 0.75), await en(0.45, 0.7)]); m = await marco(); const f0 = (await est()).trazos.at(-1); bien(m && m.tipo === 'flecha' && m.cola && m.punta, 'la flecha también se ajusta'); await captura(`ajuste-flecha_${medida}`); await cabe('la flecha');
  t = await lleva(m.punta, 20, -24); bien(Math.abs(t.fin[0] - f0.fin[0] - 20) < 1.5 && Math.abs(t.ini[0] - f0.ini[0]) < 0.1, 'su punta se lleva sola'); const f1 = t; t = await lleva(m.cola, 0, 16); bien(Math.abs(t.ini[1] - f1.ini[1] - 16) < 1.5 && Math.abs(t.fin[1] - f1.fin[1]) < 0.1, 'y su principio también');
  // tocar afuera la deja fija y no agrega nada; rayar afuera la deja fija y sigue
  const l = await en(0.8, 0.25); await traza([l, [l[0] + 1, l[1]]]); e = await est(); bien(e.n === 2 && !e.ajuste, 'un toque afuera la deja fija, sin poner otra'); await traza([await en(0.6, 0.25), await en(0.75, 0.3)]); await traza([await en(0.3, 0.25), await en(0.4, 0.3)]); e = await est(); bien(e.n === 4 && e.ajuste, 'dibujar otra afuera deja fija la anterior');
  await herr('lapiz'); e = await est(); bien(!e.ajuste && e.n === 4, 'cambiar de herramienta también la deja fija'); await herr('circulo'); await traza([await en(0.5, 0.4), await en(0.55, 0.4)]); await clic('#pizBarra [data-p="des"]'); e = await est(); bien(e.n === 4 && !e.ajuste, 'deshacer la quita');
  // pegada al borde de la pantalla, sus botones siguen a la vista
  for (const [x, y, q] of [[0.03, 0.03, 'arriba a la izquierda'], [0.97, 0.97, 'abajo a la derecha']]) { const c = await en(x, y); await traza([c, [c[0] + 1, c[1]]]); await cabe(`en la orilla, ${q}`); await sinSolapes(`en la orilla, ${q}`); await clic('#pizAjuste [data-aj="listo"]'); }
  if (cel) { // con el dedo
    await traza([await en(0.5, 0.5), await en(0.6, 0.5)]); m = await marco(); const g0 = (await est()).trazos.at(-1); await toque('touchStart', [m.mover]); for (let k = 1; k <= 6; k++) { await toque('touchMove', [[m.mover[0] + k * 5, m.mover[1] + k * 3]]); await esperar(14); } await toque('touchEnd', []); await esperar(150); t = (await est()).trazos.at(-1); bien(Math.abs(t.ini[0] - g0.ini[0] - 30) < 2 && (await est()).cam === cam, 'con el dedo se mueve igual');
  }
};

/* ---------- «Seleccionar»: volver a tomar un trazo ya hecho. Y el círculo nace donde se aprieta ---------- */
PARTES.seleccionar = async ({ quieta, js, ir, bien, est, herr, en, traza, prende, marco, clic, cabe, sinSolapes, toque, tecla, esperar, cel, captura, medida, listo }) => {
  await ir('enlace-ionico', 1500); await prende(); await quieta(); const cam = (await est()).cam; await herr('circulo');
  // la tinta en el lienzo, en píxeles de la pantalla
  const tinta = () => js(`(() => { const c = document.querySelector('#pizarra canvas'), v = __em3d.vista.rect, k = c.width / v.width, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let a = 1e9, b = 1e9, x = -1, y = -1; for (let i = 3, n = 0; i < d.length; i += 4, n++) if (d[i] > 120) { const p = n % c.width, q = (n - p) / c.width; if (p < a) a = p; if (p > x) x = p; if (q < b) b = q; if (q > y) y = q; } return [a / k + v.left, b / k + v.top, (x + 1) / k + v.left, (y + 1) / k + v.top]; })()`);
  const o = await en(0.5, 0.5), dx = Math.round(cel ? 80 : 130), dy = Math.round(cel ? 60 : 100), malos = [];
  for (const [n, sx, sy] of [['abajo-derecha', 1, 1], ['abajo-izquierda', -1, 1], ['arriba-derecha', 1, -1], ['arriba-izquierda', -1, -1]]) {
    const f = [o[0] + sx * dx, o[1] + sy * dy]; await traza([o, f]); const t = await tinta(), g = [Math.min(o[0], f[0]), Math.min(o[1], f[1]), Math.max(o[0], f[0]), Math.max(o[1], f[1])], dif = t.map((v, i) => v - g[i]);
    if (dif[0] > 1 || dif[1] > 1 || dif[2] < -1 || dif[3] < -1 || dif.some((v) => Math.abs(v) > 5)) malos.push(`${n}: ${dif.map((v) => v.toFixed(1))}`);
    if (n === 'abajo-derecha') { const m = await marco(); await captura(`circulo-nace-donde-se-aprieta_${medida}`); bien(m && Math.abs(m.caja[0] - (o[0] + f[0]) / 2) < 2 && Math.abs(m.caja[1] - (o[1] + f[1]) / 2) < 2, 'de arriba a la izquierda hacia abajo a la derecha, el centro queda a mitad del camino del cursor'); }
    await tecla('Escape');
  }
  bien(!malos.length, `en los cuatro cuadrantes el círculo encierra lo que recorrió el cursor (a menos de 5 px, lo que mide la línea)${malos.length ? `: ${malos.join(' · ')}` : ''}`);
  // tres trazos ya puestos
  const c0 = await en(0.3, 0.35), c1 = [c0[0] + dx, c0[1] + dy]; await traza([c0, c1]); await listo(); await herr('lapiz'); const p = [await en(0.3, 0.8), await en(0.45, 0.72), await en(0.6, 0.8)]; await traza(p); await herr('flecha'); const f0 = await en(0.85, 0.6), f1 = await en(0.65, 0.35); await traza([f0, f1]); await listo();
  let e = await est(); const foto = e.trazos; bien(e.n === 3 && !e.ajuste, `tres trazos ya fijos (${foto.map((t) => t.tipo)})`);
  await clic('#pizBarra [data-p="seleccionar"]'); e = await est(); bien(e.herr === 'seleccionar', 'la herramienta está en la barra');
  const borde = [c1[0], (c0[1] + c1[1]) / 2]; await traza([borde, borde]); e = await est(); let m = await marco(); bien(e.ajuste && e.ajuste.tipo === 'circulo' && !e.ajuste.nueva && e.n === 3 && e.atras === 3 + 0 * foto.length, 'tocar el círculo lo vuelve a seleccionar, sin cambiar nada'); if (!m) { bien(false, 'no apareció el marco'); return; }
  await cabe('el marco'); await sinSolapes('el marco'); await captura(`seleccionado_${medida}`);
  await traza([m.mover, [m.mover[0] + 30, m.mover[1] + 22]]); e = await est(); bien(Math.abs(e.trazos[0].ini[0] - foto[0].ini[0] - 30) < 1.5 && Math.abs(e.trazos[0].ini[1] - foto[0].ini[1] - 22) < 1.5 && JSON.stringify(e.trazos.slice(1)) === JSON.stringify(foto.slice(1)) && e.cam === cam, 'se mueve solo ese; los demás y la cámara, quietos');
  m = await marco(); await traza([m.tam, [m.tam[0] + 24, m.tam[1] + 18]]); e = await est(); bien(e.trazos[0].fin[0] > foto[0].fin[0] + 6, 'se agranda desde su esquina'); await captura(`seleccionado-movido_${medida}`);
  if (cel) { await clic('#pizBarra [data-p="mas"]'); await clic('#pizCaja .piz-op', 'Rojo'); await clic('#pizBarra [data-p="mas"]'); } else await clic('#pizBarra [data-p="rojo"]'); e = await est(); bien(e.trazos[0].color === 'rojo' && e.color === 'tinta' && e.ajuste, 'cambia de color, y el lápiz sigue con el suyo');
  for (let i = 0; i < 3; i++) await tecla('z', { mods: 2 }); e = await est(); bien(JSON.stringify(e.trazos) === JSON.stringify(foto) && !e.ajuste, 'Ctrl+Z tres veces: vuelve el color, el tamaño y el lugar, exactos');
  // arrastrar directo, en un solo gesto, un trazo a mano
  const q = [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], toca = await js(`__em3d.pizarra.estado().trazos[1].ini`); await traza([p[0], [p[0][0] + 20, p[0][1] - 30]]); e = await est(); bien(e.ajuste && e.ajuste.tipo === 'lapiz' && Math.abs(e.trazos[1].ini[0] - toca[0] - 20) < 1.5 && Math.abs(e.trazos[1].ini[1] - toca[1] + 30) < 1.5 && e.atras === 4, 'una línea a mano se toma y se lleva en el mismo arrastre, y es un solo paso'); void q;
  m = await marco(); const anchoDe = (t) => Math.max(...t.map((v) => v[0])) - Math.min(...t.map((v) => v[0])), w0 = anchoDe(e.ajuste.p); await traza([m.ancho, [m.ancho[0] - 40, m.ancho[1]]]); e = await est(); bien(Math.abs(anchoDe(e.ajuste.p) - w0 + 40) < 2, 'y se estira');
  // otro trazo, soltar tocando un lugar vacío, y borrar uno solo
  await traza([f1, f1]); e = await est(); bien(e.ajuste && e.ajuste.tipo === 'flecha', 'tocar otro cambia la selección'); const vacio = await en(0.95, 0.9); await traza([vacio, vacio]); e = await est(); bien(!e.ajuste && e.n === 3, 'tocar un lugar vacío la suelta, sin borrar nada');
  await tecla('Delete'); bien((await est()).n === 3, 'Supr sin nada elegido no borra todo'); await traza([f1, f1]); await tecla('Delete'); e = await est(); bien(e.n === 2 && !e.trazos.some((t) => t.tipo === 'flecha'), 'con Supr se borra solo el elegido'); await tecla('z', { mods: 2 }); bien((await est()).n === 3, 'y Ctrl+Z lo devuelve');
  await traza([f1, f1]); await clic('#pizAjuste [data-aj="quitar"]'); e = await est(); bien(e.n === 2 && !e.ajuste, 'el botón de borrar del marco hace lo mismo'); await tecla('z', { mods: 2 }); await traza([f1, f1]); await tecla('Backspace'); bien((await est()).n === 2, 'y Retroceso también'); await tecla('z', { mods: 2 });
  await traza([f1, f1]); await tecla('Escape'); e = await est(); bien(e.activa && !e.ajuste && e.n === 3, 'Escape la suelta, sin borrarla ni salir'); bien(e.cam === cam, 'la cámara no se movió en todo este rato');
  // con el teclado
  await js(`document.getElementById('pizarra').focus()`); const lugar = await js(`(() => { const v = __em3d.vista; return [v.rect.left + v.w / 2, v.rect.top + v.h / 2]; })()`), ir2 = [Math.round((f1[0] - lugar[0]) / 8), Math.round((f1[1] - lugar[1]) / 8)];
  for (let i = 0; i < Math.abs(ir2[0]); i++) await tecla(ir2[0] < 0 ? 'ArrowLeft' : 'ArrowRight', { espera: 4 }); for (let i = 0; i < Math.abs(ir2[1]); i++) await tecla(ir2[1] < 0 ? 'ArrowUp' : 'ArrowDown', { espera: 4 });
  await tecla('Enter'); e = await est(); bien(e.ajuste && e.ajuste.tipo === 'flecha' && await js(`document.activeElement.dataset.aj === 'mover'`), 'con el teclado: el cursor hasta el trazo y Enter lo toma'); const y0 = e.trazos.at(-1).ini[1]; await tecla('ArrowDown'); await tecla('ArrowDown'); await tecla('Enter'); e = await est(); bien(Math.abs(e.trazos.at(-1).ini[1] - y0 - 16) < 1 && !e.ajuste, 'las flechas lo mueven y Enter lo suelta');
  if (cel) { await toque('touchStart', [borde]); await esperar(40); await toque('touchEnd', []); await esperar(200); e = await est(); bien(e.ajuste && e.ajuste.tipo === 'circulo', 'con el dedo también se toma'); }
};

/* ---------- Ctrl, al rayar, no baja la cámara ---------- */
PARTES.ctrl = async ({ quieta, js, c, ir, bien, prende, traza, en, est, esperar, cel }) => {
  if (cel) return; const ctrl = (type) => c.enviar('Input.dispatchKeyEvent', { type, key: 'Control', code: 'ControlLeft', windowsVirtualKeyCode: 17, modifiers: type === 'keyUp' ? 0 : 2 }), z = async (key) => { for (const type of ['rawKeyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key, code: `Key${key.toUpperCase()}`, windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0), modifiers: 2 }); };
  const pos = () => js(`JSON.stringify([__em3d.camera.position.toArray(), __em3d.controls.target.toArray()])`), alto = () => js(`__em3d.camera.position.y`);
  for (const s of ['libre', 'enlace-formacion']) {
    await ir(s, 1200); await quieta(); await prende(); await quieta(); await traza([await en(0.3, 0.3), await en(0.5, 0.4)]); await traza([await en(0.3, 0.5), await en(0.5, 0.6)]); const p0 = await pos();
    await ctrl('rawKeyDown'); await esperar(500); await z('z'); await esperar(150); await z('z'); await z('y'); await esperar(300); const p1 = await pos(); await ctrl('keyUp'); await esperar(300); const p2 = await pos(), e = await est();
    bien(p0 === p1 && p1 === p2, `${s}: Ctrl apretada un segundo, con Ctrl+Z dos veces y Ctrl+Y: la cámara queda exactamente igual`); bien(e.n === 1, `${s}: y los atajos hicieron lo suyo (${e.n} trazo)`);
    await js(`(__em3d.pizarra.encender(false), 1)`); await esperar(300); const y0 = await alto(); await ctrl('rawKeyDown'); await esperar(500); const y1 = await alto(); bien(y0 - y1 > 0.3, `${s}: al salir de la pizarra, Ctrl vuelve a bajar (${y0.toFixed(2)} → ${y1.toFixed(2)})`);
    // encenderla con la tecla todavía apretada: se detiene ahí mismo
    await js(`(__em3d.pizarra.encender(true), 1)`); await esperar(120); const y2 = await alto(); await esperar(500); bien(Math.abs(await alto() - y2) < 1e-6, `${s}: si se enciende con Ctrl apretada, la cámara se detiene`); await ctrl('keyUp'); await js(`(__em3d.pizarra.encender(false), 1)`);
  }
};

/* ---------- la barra: a cualquier lugar y de a una sección ---------- */
PARTES.barra = async ({ quieta, js, c, ir, bien, est, prende, barra, clic, cabe, sinSolapes, traza, tecla, esperar, recargar, W, H, cel, herr, captura, medida, en }) => {
  await ir('enlace-ionico', 1500); await prende(); await quieta(); let b = await barra(); const lleno = cel ? 1 : 4; bien((await est()).nivel === lleno, `parte ${cel ? 'con lo esencial' : 'completa'} (${b.ve.length} botones)`); await cabe('de entrada'); await sinSolapes('de entrada');
  const enteros = (q) => js(`(() => { const R = document.getElementById('pizBarra').getBoundingClientRect(), mal = [...document.querySelectorAll('#pizBarra [data-p]')].filter((x) => x.offsetWidth && !x.closest('#pizCaja')).filter((x) => { const r = x.getBoundingClientRect(); return r.left < R.left || r.right > R.right || r.top < R.top || r.bottom > R.bottom || r.width < 24 || r.height < 24; }); return mal.map((x) => x.dataset.p).join(); })()`).then((m) => bien(!m, `${q}: ningún botón cortado${m ? `: ${m}` : ''}`));
  const cuenta = {}; for (let n = lleno; n < 4; n++) await clic('#pizBarra [data-p="agranda"]'); b = await barra(); const arriba = b.y;
  for (const n of [4, 3, 2, 1]) { b = await barra(); cuenta[n] = b.ve.filter((x) => !['asa', 'menos', 'agranda', 'des', 'mas', 'x'].includes(x)).length; bien((await est()).nivel === n, `sección ${n}: ${b.ve.length} botones`); await enteros(`sección ${n}`); await cabe(`sección ${n}`); await sinSolapes(`sección ${n}`); if (!cel) bien(Math.abs(b.y - arriba) < 2, `sección ${n}: su borde de arriba no se mueve`); if (n > 1) await clic('#pizBarra [data-p="menos"]'); }
  bien(cuenta[4] === 12 && cuenta[3] === 10 && cuenta[2] === 7 && cuenta[1] === 3, `de más a menos: ${[4, 3, 2, 1].map((n) => cuenta[n]).join(', ')} herramientas`); bien(await js(`document.querySelector('#pizBarra [data-p="menos"]').disabled`), 'en lo más chico ya no se achica más');
  await clic('#pizBarra [data-p="mas"]'); bien(await js(`['Flecha', 'Círculo', 'Borrar un trazo', 'Rojo', 'Rehacer', 'Borrar todo'].every((t) => [...document.querySelectorAll('#pizCaja .piz-op')].some((b) => b.textContent.trim() === t))`), 'lo guardado sigue en ⋯'); await cabe('⋯ con todo'); await clic('#pizCaja .piz-op', 'Flecha'); b = await barra(); bien(b.ve.includes('flecha'), 'la herramienta en uso se ve igual');
  // moverla
  const asa = async () => js(`(() => { const r = document.querySelector('#pizBarra [data-p="asa"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`), a = await asa(), destino = [a[0] + (cel ? 0 : 240), a[1] - (cel && H > W ? 260 : -20)];
  const b0 = await barra(), cam = (await est()).cam; await traza([a, destino]); b = await barra(); bien(Math.abs(b.x - b0.x - (destino[0] - a[0])) < 3 && Math.abs(b.y - b0.y - (destino[1] - a[1])) < 3 && (await est()).cam === cam, `se arrastra desde su orilla (${Math.round(b0.x)},${Math.round(b0.y)} → ${Math.round(b.x)},${Math.round(b.y)})`); await cabe('movida'); await sinSolapes('movida');
  for (const [x, y, q] of [[-500, -500, 'arriba a la izquierda'], [W + 500, H + 500, 'abajo a la derecha'], [W + 500, -500, 'arriba a la derecha']]) { await traza([await asa(), [Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(H - 1, y))]]); await esperar(150); await cabe(`llevada ${q}`); await sinSolapes(`llevada ${q}`); await clic('#pizBarra [data-p="mas"]'); await cabe(`⋯ ${q}`); await clic('#pizBarra [data-p="mas"]'); }
  await traza([await asa(), await en(0.6, 0.35)]); b = await barra(); const e1 = await est(); await captura(`barra-movida_${medida}`);
  // girar o achicar la pantalla
  const pon = async (w, h) => { await c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, screenWidth: w, screenHeight: h, deviceScaleFactor: 1, mobile: cel }); await esperar(1200); };
  await pon(...(cel ? [H, W] : [1000, 640])); await cabe('con otra pantalla'); await sinSolapes('con otra pantalla'); await enteros('con otra pantalla'); await pon(W, H); const b2 = await barra(); bien(Math.abs(b2.x - b.x) < 3 && Math.abs(b2.y - b.y) < 3, `de vuelta, en el mismo lugar (${Math.round(b.x)},${Math.round(b.y)} → ${Math.round(b2.x)},${Math.round(b2.y)})`);
  await js(`document.querySelector('#pizBarra [data-p="asa"]').focus()`); const sube = b2.y > 90 ? -1 : 1; await tecla(sube < 0 ? 'ArrowUp' : 'ArrowDown'); const b3 = await barra(); bien(Math.abs(b3.y - b2.y - 16 * sube) < 3 && (await est()).cam === e1.cam, 'con las flechas del teclado también se mueve');
  await recargar(); await ir('enlace-ionico', 1200); await prende(); await esperar(300); const b4 = await barra(), e4 = await est(); bien(e4.nivel === 1 && Math.abs(b4.x - b3.x) < 3, `al volver a abrir la app sigue ahí y del mismo tamaño (${Math.round(b3.x)} → ${Math.round(b4.x)})`);
  await js(`document.querySelector('#pizBarra [data-p="asa"]').focus()`); await tecla('Home'); b = await barra(); bien(!(await est()).sitio, 'con Inicio vuelve a su lugar'); await herr('lapiz'); await traza([await en(0.3, 0.4), await en(0.6, 0.5)]); bien((await est()).n === 1, 'y se sigue rayando');
};

/* ---------- el orden de las herramientas ---------- */
PARTES.orden = async ({ js, ir, bien, est, prende, barra, clic, cabe, sinSolapes, recargar, captura, medida, esperar, cel, tecla, temaListo }) => {
  void temaListo; await ir('enlace-ionico', 1200); await prende(); const abre = async () => { await clic('#pizBarra [data-p="mas"]'); await clic('#pizCaja .piz-op', 'Ordenar la barra'); await esperar(100); }; await abre(); await cabe('el orden'); await sinSolapes('el orden');
  for (const [id, n] of [['goma', 6], ['circulo', 5], ['lapiz', 4]]) for (let i = 0; i < n; i++) { await js(`document.querySelector('[data-mueve="${id}-1"]').scrollIntoView({ block: 'nearest' })`); await clic(`#pizCaja [data-mueve="${id}-1"]`); }
  let e = await est(); bien(e.orden.slice(0, 3).join() === 'lapiz,goma,circulo', `lápiz, goma y círculo primero (${e.orden})`); await captura(`orden_${medida}`); await js(`document.querySelector('[data-mueve="flecha-1"]').focus()`); await tecla('Enter'); await tecla('Enter'); await tecla('Enter'); e = await est(); bien(e.orden.indexOf('flecha') === 3 && e.orden.slice(0, 3).join() === 'lapiz,goma,circulo', `con el teclado también (${e.orden})`);
  await clic('#pizBarra [data-p="mas"]'); for (let i = e.nivel; i > 1; i--) await clic('#pizBarra [data-p="menos"]'); let b = await barra(); bien(b.ve.filter((x) => ['girar', 'seleccionar', 'lapiz', 'resaltador', 'flecha', 'circulo', 'goma'].includes(x)).join() === 'lapiz,goma,circulo', `en lo más chico quedan esas tres (${b.ve})`); await captura(`orden-chica_${medida}`);
  await recargar(); await ir('enlace-ionico', 1000); await prende(); e = await est(); b = await barra(); bien(e.orden.slice(0, 3).join() === 'lapiz,goma,circulo' && e.nivel === 1 && b.ve.slice(0, 6).includes('goma'), 'al volver a abrir la app sigue igual');
  // algo dañado en lo guardado no rompe nada
  await js(`localStorage.setItem('em3d-pizarra-barra', '{"orden":["<img src=x onerror=alert(1)>",3],"grande":{"nivel":77},"chica":[]')`); await recargar(); await ir('enlace-ionico', 1000); await prende(); e = await est(); bien(e.orden.length === 7 && e.nivel === (cel ? 1 : 4), 'si lo guardado está dañado, la barra viene como de fábrica');
  await abre(); await clic('#pizCaja [data-mueve="girar1"]'); await js(`document.querySelector('[data-orden="fabrica"]').scrollIntoView({ block: 'nearest' })`); await clic('#pizCaja [data-orden="fabrica"]'); e = await est(); bien(e.orden[0] === 'girar' && await js(`localStorage.getItem('em3d-pizarra-barra')`) === null, '«Dejar la barra como venía» la restablece y no deja nada guardado');
};

/* ---------- con el dedo: uno raya, dos mueven ---------- */
PARTES.gestos = async ({ quieta, js, c, ir, bien, est, en, toque, esperar, prende, cel }) => {
  if (!cel) return;
  await ir('enlace-ionico', 1500); await prende(); await quieta(); const cam = (await est()).cam, a = await en(0.3, 0.4), b = await en(0.65, 0.5), medio = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  await toque('touchStart', [a]); for (let k = 1; k <= 8; k++) { await toque('touchMove', [medio(k / 8)]); await esperar(12); } await toque('touchEnd', []); await esperar(250); let e = await est(); bien(e.n === 1 && e.cam === cam, 'un dedo raya y la vista no se mueve');
  // el primer dedo empieza a rayar y llega el segundo: se deja el trazo y se mueve la vista
  await toque('touchStart', [a]); await toque('touchMove', [medio(0.1)]); await esperar(20); const s = [b[0], b[1] + 60]; await toque('touchStart', [medio(0.1), s]); await esperar(20);
  for (let k = 1; k <= 8; k++) { await toque('touchMove', [[medio(0.1)[0] - k * 5, medio(0.1)[1] - k * 4], [s[0] + k * 5, s[1] + k * 4]]); await esperar(16); } await toque('touchEnd', []); await quieta(); e = await est(); bien(e.n === 1 && e.cam !== cam && !e.rayando, 'con dos dedos se mueve la vista y no queda ningún trazo a medias');
  const c2 = e.cam; await toque('touchStart', [a]); for (let k = 1; k <= 6; k++) { await toque('touchMove', [medio(k / 6)]); await esperar(12); } await toque('touchEnd', []); await esperar(250); e = await est(); bien(e.n === 2 && e.cam === c2, `después, un dedo vuelve a rayar (${e.n}; ${e.cam === c2 ? 'quieta' : `${c2} → ${e.cam}`})`); void js; void c;
};

/* ---------- las secciones donde se toman cosas con el mouse: al rayar no se agarra ni se elige nada ---------- */
PARTES.escenas = async ({ js, ir, bien, est, en, traza, prende, quieta, esperar, herr }) => {
  const mal = [], foto = () => js(`(() => { const m = __em3d.interaccion.mundo, f = document.getElementById('ficha'); return JSON.stringify({ at: m ? m.atomos.map((a) => a.p.toArray().map((v) => +v.toFixed(2))) : 0, sel: !!(m && m.sel), ficha: !!(f && f.offsetWidth), libre: __em3d.controls.enabled, cam: __em3d.camera.position.toArray().map((v) => +v.toFixed(2)) }); })()`);
  for (const k of SUELTAS) {
    await ir(k, 900); if (k === 'libre') { await js(`(() => { const b = document.querySelector('.plantilla, [data-mol], .mol-b'); if (b) b.click(); })()`); await esperar(500); } await prende(); await quieta(); const a = await foto();
    await traza([await en(0.35, 0.5), await en(0.5, 0.5), await en(0.65, 0.5)], { pausa: 120 }); await herr('circulo'); await traza([await en(0.5, 0.5), await en(0.58, 0.5)], { pausa: 250 }); const b = await foto(), n = (await est()).n; if (n !== 2 || a !== b) mal.push(`${k}: ${n} trazos${a !== b ? `, cambió ${a.slice(0, 160)} → ${b.slice(0, 160)}` : ''}`);
    await js(`(__em3d.pizarra.encender(false), 1)`);
  }
  bien(!mal.length, `en ${SUELTAS.length} secciones con cosas que se toman, rayar no agarra ni elige nada${mal.length ? `: ${mal.join(' || ')}` : ''}`);
};

/* ---------- pegado al modelo ---------- */
PARTES.modelo = async ({ listo, quieta, js, ir, bien, est, herr, prende, traza, esperar, toca, clic, sinSolapes, cabe }) => {
  await ir('enlace-ionico', 1500); await prende(); await toca('#pizBarra [data-p="mas"]'); await cabe('el menú'); await sinSolapes('el menú'); await clic('#pizCaja .segb', 'En el modelo'); await toca('#pizBarra [data-p="mas"]'); await herr('circulo'); await quieta();
  // el átomo más grande a la vista, en píxeles
  const atomo = `(() => { const A = __em3d, V = A.camera.position.constructor; let m = null; A.camera.updateMatrixWorld(); A.scene.traverseVisible((o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.type.startsWith('Sphere') || !o.material.userData || !o.material.userData.elemento) return; o.updateWorldMatrix(true, false); const p = new V().setFromMatrixPosition(o.matrixWorld).project(A.camera), r = o.geometry.parameters.radius * o.matrixWorld.getMaxScaleOnAxis(); if (Math.abs(p.x) < 0.6 && Math.abs(p.y) < 0.6 && (!m || r > m.r)) m = { r, x: (p.x + 1) / 2 * A.vista.w, y: (1 - p.y) / 2 * A.vista.h, s: o.material.userData.elemento, id: o.uuid }; }); return m; })()`;
  const a = await js(atomo); if (!a) { bien(false, 'no se encontró un átomo'); return; }
  const v = await js(`({ x: __em3d.vista.rect.left, y: __em3d.vista.rect.top })`); await traza([[a.x + v.x, a.y + v.y], [a.x + v.x + 1, a.y + v.y]]); bien(!(await est()).trazos[0].ancla, 'mientras se ajusta, todavía no se pega'); await listo(); let e = await est(); bien(e.n === 1 && e.trazos[0].ancla && Math.hypot(e.trazos[0].ancla.x - a.x, e.trazos[0].ancla.y - a.y) < 4, `el círculo queda en el átomo (${a.s})`);
  const dice = await js(`document.querySelector('.piz-voz').textContent`); bien(/^Se marcó: [a-záéíóúñ]+\.$/.test(dice), `el lector de pantalla dice qué se marcó: «${dice}»`);
  await js(`(__em3d.girarVista(2, 0), 1)`); await quieta(); e = await est(); const b = await js(`(() => { const A = __em3d, V = A.camera.position.constructor, o = A.scene.getObjectByProperty('uuid', '${a.id}'); if (!o) return null; const p = new V().setFromMatrixPosition(o.matrixWorld).project(A.camera); return { x: (p.x + 1) / 2 * A.vista.w, y: (1 - p.y) / 2 * A.vista.h }; })()`);
  bien(e.n === 1 && b && Math.hypot(b.x - a.x, b.y - a.y) > 10 && Math.hypot(e.trazos[0].ancla.x - b.x, e.trazos[0].ancla.y - b.y) < 3, `al girar 30°, la marca sigue al átomo (se corrió ${b && Math.round(Math.hypot(b.x - a.x, b.y - a.y))} px)`);
};

/* ---------- es efímera ---------- */
PARTES.efimera = async ({ js, ir, bien, est, en, traza, esperar, prende, clic, toca, herr }) => {
  await ir('enlace-ionico', 1200); const claves = await js(`Object.keys(localStorage).sort().join()`); await prende(); const l = [await en(0.3, 0.4), await en(0.6, 0.5)];
  await toca('#pizBarra [data-p="mas"]'); await clic('#pizCaja .interr', 'Tinta que se desvanece'); await toca('#pizBarra [data-p="mas"]'); await traza(l); bien((await est()).n === 1, 'la tinta que se desvanece raya igual'); await esperar(6500); let e = await est(); bien(e.n === 0, 'y a los 6 segundos se fue sola');
  await js(`document.querySelector('#pizBarra [data-p="mas"]').click()`); await clic('#pizCaja .interr', 'Tinta que se desvanece'); await toca('#pizBarra [data-p="mas"]'); await traza(l); await esperar(300);
  bien(await js(`Object.keys(localStorage).filter((k) => /piz|raya/i.test(k)).length`) === 0 && !!claves, 'no se guarda nada en el equipo');
  await js(`(__em3d.ponerDocente(true), 1)`); await esperar(600); bien(!(await est()).activa, 'al entrar al Modo docente parte limpia'); await js(`(__em3d.momentos.ir(0), 1)`); await esperar(700); await prende(); await traza(l); bien((await est()).n === 1, 'en la sala se raya'); await js(`(__em3d.momentos.ir(1), 1)`); await esperar(700); e = await est(); bien(e.activa && e.n === 0 && e.atras === 0, 'al cambiar de momento se borra y sigue encendida');
  await herr('lapiz'); await traza(l); await js(`(__em3d.ponerDocente(false), 1)`); await esperar(300); await prende(); await traza(l); await ir('enlace-covalente'); e = await est(); bien(!e.activa && e.n === 0 && !(await js(`!!document.getElementById('pizarra')`)), 'al cambiar de sección se apaga'); 
  await prende(); await js(`(__em3d.irModo('inicio'), 1)`); await esperar(500); bien(!(await est()).activa, 'en la portada no queda encendida'); await js(`(__em3d.pizarra.alternar(), 1)`); await esperar(100); bien(!(await est()).activa, 'ni se enciende ahí');
};

/* ---------- teclado, y el interruptor de los atajos de una letra ---------- */
PARTES.teclas = async ({ quieta, js, ir, bien, est, tecla, esperar, recargar }) => {
  await ir('enlace-ionico', 1200); await tecla('y', { espera: 350 }); await quieta(); let e = await est(); bien(e.activa, 'la tecla Y enciende'); const cam = e.cam;
  await tecla('ArrowRight'); await tecla('ArrowRight', { mods: 8 }); await tecla('ArrowUp'); await tecla('Enter'); e = await est(); bien(e.n === 1 && e.trazos[0].tipo === 'circulo' && e.cam === cam, 'las flechas mueven el cursor y Enter pone un círculo'); bien(await js(`document.activeElement.dataset.aj`) === 'mover' && e.ajuste, 'queda lista para ajustarla, con el foco en «mover»');
  const x0 = e.trazos[0].ini[0], y0 = e.trazos[0].ini[1], r0 = e.trazos[0].fin[0]; await tecla('ArrowDown', { mods: 8 }); await tecla('ArrowLeft'); e = await est(); bien(Math.abs(e.trazos[0].ini[1] - y0 - 40) < 1 && Math.abs(e.trazos[0].ini[0] - x0 + 8) < 1, 'las flechas la mueven');
  await tecla('Tab'); bien(await js(`document.activeElement.dataset.aj`) === 'ancho', 'con Tab se llega a sus puntos'); await tecla('ArrowRight', { mods: 8 }); e = await est(); bien(Math.abs(e.trazos[0].fin[0] - r0 - 20) < 1 && Math.abs(e.trazos[0].fin[1] - r0) < 1 && e.cam === cam, 'y las flechas la ensanchan');
  await tecla('Enter'); e = await est(); bien(e.n === 1 && !e.ajuste && await js(`document.activeElement.id`) === 'pizarra', 'Enter la deja fija y el foco vuelve a la pizarra, con su nombre');
  await tecla('Enter'); bien((await est()).n === 2, 'otra más'); await tecla('Escape'); e = await est(); bien(e.activa && e.n === 1 && !e.ajuste, 'Esc quita la que se está ajustando y la pizarra sigue'); await tecla('Enter'); await tecla('Delete'); e = await est(); bien(e.n === 1 && !e.ajuste, 'Supr también quita solo esa'); await tecla('ArrowRight', { mods: 8 }); await tecla('ArrowRight', { mods: 8 }); await js(`(() => { const b = document.querySelector('#pizBarra [data-p="flecha"]'); b.focus(); b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 })); })()`); await esperar(100); await tecla('Enter'); e = await est(); await tecla('Enter'); bien(e.n === 2 && e.trazos[1].tipo === 'flecha' && Math.abs(e.trazos[1].fin[0] - x0 - 80) < 2, 'con la flecha elegida, Enter pone una que apunta al cursor');
  await tecla('Delete'); bien((await est()).n === 0, 'Supr borra todo'); await tecla('z', { mods: 2 }); bien((await est()).n === 2, 'y Ctrl+Z lo devuelve'); await tecla('Escape'); bien(!(await est()).activa && !(await js(`!!document.querySelector('.dlg:not([hidden])')`)), 'Esc la apaga y no abre Ajustes');
  await js(`(__em3d.abrirCuaderno(), 1)`); await esperar(400); await js(`(() => { const t = document.querySelector('.dlg:not([hidden]) textarea, .dlg:not([hidden]) input[type="text"], .dlg:not([hidden]) input:not([type])'); if (t) t.focus(); })()`); await tecla('y'); bien(!(await est()).activa, 'en una casilla de texto, la y se escribe'); await tecla('Escape'); await tecla('Escape');
  for (const [modo, que] of [['no', 'apagados'], ['alt', 'con Alt']]) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, teclas: '${modo}' }))`); await recargar(); await ir('enlace-ionico', 900); await tecla('y', { espera: 300 }); bien(!(await est()).activa, `atajos de una letra ${que}: la Y sola no hace nada`); await tecla('y', { mods: 1, espera: 300 }); bien((await est()).activa === (modo === 'alt'), `atajos de una letra ${que}: Alt+Y ${modo === 'alt' ? 'enciende' : 'tampoco'}`);
    if (modo === 'no') { await js(`document.getElementById('btnRayar').click()`); await esperar(300); await tecla('Enter'); await tecla('ArrowLeft'); await tecla('Enter'); bien((await est()).n === 1, 'encendida con el botón, las flechas y Enter siguen sirviendo'); }
  }
};

/* ---------- la sala: Modo docente, «Interrogar» y la secuencia ---------- */
PARTES.sala = async ({ js, ir, bien, est, en, traza, tecla, esperar, clic, sinSolapes, cabe, cel, captura, medida, herr }) => {
  await ir('enlace-ionico', 1200); await js(`(__em3d.secuencia.dar('ficha:enlace-ionico:45'), 1)`); await esperar(1200); await js(`(__em3d.pasoRuta(1), 1)`); await esperar(1300);
  if (cel) { await clic('#docMas'); await clic('#docMasCaja .cl-op', 'Rayar sobre el modelo'); } else await clic('#docRay'); await esperar(400); let e = await est(); bien(e.activa, 'se enciende desde la franja'); if (!cel) bien(await js(`document.getElementById('docRay').getAttribute('aria-pressed') === 'true' && getComputedStyle(document.getElementById('docRay')).backgroundColor === getComputedStyle(document.querySelector('.piz-h[aria-pressed="true"]')).backgroundColor`), 'y su botón queda marcado'); await cabe('en la sala'); await sinSolapes('en la sala');
  await traza([await en(0.3, 0.3), await en(0.6, 0.4)]); await captura(`sala_${medida}`); bien((await est()).n === 1 && await js(`__em3d.secuencia.estado().anda`), 'se raya y el reloj de la clase sigue'); const p0 = await js(`__em3d.momentos.estado().i + '/' + __em3d.clase.actual().pos`); const van1 = () => js(`__em3d.momentos.estado().i + '/' + __em3d.clase.actual().pos`); for (let i = 0; i < 6 && await van1() === p0; i++) await tecla('PageDown', { espera: 900 }); e = await est(); bien(e.n === 0 && e.activa && await van1() !== p0, 'Av Pág avanza la clase y limpia la pizarra');
  await tecla('Escape'); bien(!(await est()).activa && await js(`!!__em3d.ajustes.docente`), 'Esc apaga la pizarra y no sale del Modo docente'); await js(`(__em3d.ponerDocente(false), 1)`); await esperar(300);
  // sin nombres: un toque en una ficha la muestra; un arrastre raya
  await ir('enlace-ionico', 1200); await js(`(__em3d.interrogar.poner(true), 1)`); await esperar(700); await js(`(__em3d.pizarra.encender(true), 1)`); await esperar(500); await sinSolapes('con los nombres tapados'); await cabe('con los nombres tapados');
  bien(await js(`(() => { const a = document.getElementById('pizBarra').getBoundingClientRect(), b = document.getElementById('itrBarra').getBoundingClientRect(); return Math.min(a.right, b.right) - Math.max(a.left, b.left) < 2 || Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) < 2; })()`), 'su barra y la de Interrogar no se pisan');
  const f = await js(`(() => { const b = [...document.querySelectorAll('.itr-f:not([hidden])')].filter((x) => { const r = x.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width && t && t.tagName === 'CANVAS'; })[0]; if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`), van = () => js(`__em3d.interrogar.estado().vistos ?? document.querySelectorAll('.itr-f.itr-vista:not([hidden])').length`);
  if (!f) bien(false, 'no hay fichas a la vista'); else { const v0 = await van(); await traza([f, f], { pasos: 1, pausa: 500 }); bien((await est()).n === 0 && JSON.stringify(await van()) !== JSON.stringify(v0), 'un toque en una ficha la muestra y no deja un punto'); }
  await herr('lapiz'); await traza([await en(0.2, 0.25), await en(0.5, 0.3)]); bien((await est()).n === 1, 'y arrastrando se raya'); await tecla('Escape'); bien(!(await est()).activa && await js(`__em3d.interrogar.activo`), 'Esc apaga primero la pizarra; los nombres siguen tapados');
};

/* ---------- la lámina y el cuaderno la llevan ---------- */
PARTES.lamina = async ({ js, ir, bien, en, traza, esperar, prende, herr, est, tecla, cabe }) => {
  await ir('enlace-ionico', 1500); await js(`document.getElementById('btnCaptura').click()`); await esperar(1500); bien(await js(`[...document.querySelectorAll('#lamina .interr')].find((b) => /Lo rayado/.test(b.textContent)).hidden`), 'sin trazos, la lámina no ofrece «Lo rayado»'); await tecla('Escape'); await esperar(400);
  await prende(); await herr('resaltador'); await traza([await en(0.3, 0.5), await en(0.7, 0.5)]); await herr('circulo'); await traza([await en(0.5, 0.45), await en(0.62, 0.45)]); bien((await est()).n === 2, 'dos trazos');
  const cuenta = (o) => js(`(async () => { const l = await __em3d.lamina.componer(${Q(o)}); const c = l.lienzo, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s = (s * 31 + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7 + d[i + 3]) % 1000000007; window.__lam = window.__lam || []; window.__lam.push(d); const n = window.__lam.length; let dif = 0; if (n % 2 === 0) { const a = window.__lam[n - 2]; for (let i = 0; i < d.length; i += 4) if (Math.abs(a[i] - d[i]) + Math.abs(a[i + 1] - d[i + 1]) + Math.abs(a[i + 2] - d[i + 2]) + Math.abs(a[i + 3] - d[i + 3]) > 40) dif++; window.__lam = []; } const r = { w: c.width, h: c.height, dif }; c.width = 0; return r; })()`);
  for (const [n, o] of [['pantalla, con el fondo del tema', { tamano: 'pantalla', fondo: 'tema' }], ['diapositiva, transparente', { tamano: 'pantalla', fondo: 'transparente' }], ['en gris', { tamano: 'pantalla', gris: true }]]) { await cuenta({ ...o, rayado: true }); const b = await cuenta({ ...o, rayado: false }); bien(b.dif > 800, `${n}: la lámina lleva lo rayado, y sin él si no se quiere (${b.dif} píxeles)`); }
  await js(`document.getElementById('btnCaptura').click()`); await esperar(1500); bien(await js(`(() => { const b = [...document.querySelectorAll('#lamina .interr')].find((x) => /Lo rayado/.test(x.textContent)); return !b.hidden && b.getAttribute('aria-pressed') === 'true'; })()`), 'con trazos, la lámina ofrece «Lo rayado»'); await cabe('con la lámina abierta'); await tecla('Escape'); await esperar(500); bien((await est()).n === 2 && (await est()).activa, 'al cerrar la lámina, los trazos siguen');
};

/* ---------- cambiar el tamaño o dar vuelta el celular ---------- */
PARTES.tamano = async ({ js, c, ir, bien, est, en, traza, esperar, prende, sinSolapes, cabe, W, H, cel, pintado, herr }) => {
  await ir('enlace-ionico', 1200); await prende(); await herr('circulo'); await traza([await en(0.5, 0.5), await en(0.6, 0.5)]); const a = (await est()).trazos[0], v = await js(`[__em3d.vista.w, __em3d.vista.h]`), [w2, h2] = cel ? [H, W] : [1100, 700];
  const pon = async (w, h) => { await c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, screenWidth: w, screenHeight: h, deviceScaleFactor: 1, mobile: cel }); await esperar(1300); };
  await pon(w2, h2); const e = await est(), b = e.trazos[0], v2 = await js(`[__em3d.vista.w, __em3d.vista.h]`); bien(e.n === 1 && v2[0] !== v[0] && e.w === Math.round(v2[0] * await js(`Math.min(2, __em3d.renderer.getPixelRatio())`)) && b.ini[0] > 0 && b.ini[0] < v2[0] && b.ini[1] > 0 && b.ini[1] < v2[1] && await pintado() > 100, `de ${v} a ${v2}: el trazo sigue a la vista y el lienzo cambió de tamaño`);
  bien(Math.abs((b.ini[0] - v2[0] / 2) / v2[1] - (a.ini[0] - v[0] / 2) / v[1]) < 0.02, 'y en su lugar respecto del modelo'); await cabe('después'); await sinSolapes('después'); await pon(W, H); await cabe('de vuelta'); bien((await est()).n === 1, 'de vuelta, sigue ahí');
};

/* ---------- lectura cómoda y calma ---------- */
PARTES.lectura = async ({ js, ir, bien, recargar, prende, toca, cabe, sinSolapes, est, en, traza, esperar }) => {
  for (const [n, a] of [['Atkinson', { lectura: 'espacio' }], ['letra grande', { lectura: 'grande' }], ['calma', { calma: true }]]) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, ...${Q(a)} }))`); await recargar(); await ir('enlace-ionico', 900); await prende(); await cabe(`${n}, la barra`); await sinSolapes(`${n}, la barra`); await traza([await en(0.3, 0.4), await en(0.6, 0.5)]); bien((await est()).n === 1, `${n}: se raya`); await toca('#pizBarra [data-p="mas"]'); await cabe(`${n}, el menú`); await sinSolapes(`${n}, el menú`);
    if (a.calma) { await js(`(() => { document.querySelector('#pizCaja .interr').click(); document.querySelector('#pizBarra [data-p="mas"]').click(); })()`); await traza([await en(0.3, 0.6), await en(0.6, 0.6)]); await esperar(6300); bien((await est()).n === 1, 'calma: la tinta que se desvanece también se va, sin animación'); }
  }
};

/* ---------- los 6 temas: la barra y los trazos sobre su fondo ---------- */
PARTES.temas = async ({ quieta, js, ir, bien, recargar, prende, toca, est, en, traza, esperar, herr }) => {
  const lum = (x) => { const c = [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }, k = (a, b) => { const [p, q] = [lum(a), lum(b)].sort((m, n) => n - m); return (p + 0.05) / (q + 0.05); };
  for (const t of TEMAS) {
    await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: '${t}' }))`); await recargar(); await ir('enlace-ionico', 900); await prende(); await quieta(); await toca('#pizBarra [data-p="mas"]'); const a = await js(JS_CONTRASTE); await toca('#pizBarra [data-p="mas"]'); await herr('circulo'); await traza([await en(0.6, 0.6), await en(0.68, 0.6)]); const aj = await js(JS_CONTRASTE); a.n = Math.max(a.n, aj.n); a.peor = Math.min(a.peor, aj.peor); a.mal.push(...aj.mal); await toca('#pizAjuste [data-aj="listo"]'); await toca('#pizBarra [data-p="todo"]');
    // el color que de verdad quedó en el lienzo, y el fondo que de verdad hay debajo
    const vistos = []; for (const color of ['tinta', 'rojo', 'azul']) { await js(`document.querySelector('#pizBarra [data-p="${color}"]').click()`); await herr('lapiz'); const p = await en(0.2, 0.2), q = await en(0.35, 0.2); await traza([p, q]); vistos.push(await js(`(() => { const A = __em3d, c = document.querySelector('#pizarra canvas'), k = c.width / A.vista.w, d = c.getContext('2d').getImageData(Math.round((${(p[0] + q[0]) / 2} - A.vista.rect.left) * k), Math.round((${p[1]} - A.vista.rect.top) * k), 1, 1).data; return '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase(); })()`)); await toca('#pizBarra [data-p="todo"]', 60); }
    const fondo = await js(`(() => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--fondo').trim(); return x.fillStyle.toUpperCase(); })()`), peor = Math.min(...vistos.map((v) => k(v, fondo)));
    bien(!a.mal.length && a.n > 8 && peor >= 4.5, `${t}: ${a.n} textos y botones, el peor con ${a.peor} a 1; los trazos (${vistos.join(', ')}), ${peor.toFixed(2)} a 1 con el fondo${a.mal.length ? `: ${a.mal.join(' · ')}` : ''}`);
    if (t === 'noche') { await traza([await en(0.3, 0.4), await en(0.6, 0.5)]); await js(`(__em3d.ponerTema ? __em3d.ponerTema('claro') : 0, 1)`); await esperar(300); bien((await est()).n === 1, 'al cambiar de tema los trazos quedan'); }
  }
  void tonos;
};

/* ---------- memoria ---------- */
PARTES.memoria = async ({ js, c, ir, esperar, bien }) => {
  const medir = async () => { for (let i = 0; i < 3; i++) { await c.enviar('HeapProfiler.collectGarbage'); await esperar(300); } const m = await js(`({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures, l: document.querySelectorAll('canvas').length })`), d = await c.enviar('Memory.getDOMCounters'); return { ...m, n: d.nodes, o: d.jsEventListeners }; };
  await ir('tabla-tabla3d'); await esperar(1500);
  const abre = (n) => js(`(async () => { const P = __em3d.pizarra, L = __em3d.renderer.domElement, ev = (t, x, y) => L.dispatchEvent(new PointerEvent(t, { pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: t === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true })); let r = 0; for (let i = 0; i < ${n}; i++) { P.encender(true); for (let k = 0; k < 4; k++) { ev('pointerdown', 300, 200 + k * 20); for (let j = 1; j < 12; j++) ev('pointermove', 300 + j * 9, 200 + k * 20 + (j % 3) * 4); ev('pointerup', 408, 200 + k * 20); } r += P.estado().n; await new Promise(requestAnimationFrame); P.encender(false); await new Promise(requestAnimationFrame); } return r; })()`);
  const m = []; const r = await abre(30); for (let i = 0; i < 4; i++) { m.push(await medir()); if (i < 3) await abre(30); } const sube = (k) => m.at(-1)[k] - Math.min(...m.slice(0, -1).map((x) => x[k])), t = (k) => m.map((x) => x[k]).join(' → ');
  bien(r === 120 && sube('l') === 0 && sube('g') <= 0 && sube('t') <= 0 && sube('o') < 10 && sube('n') < 60, `120 veces encender, rayar 4 trazos y apagar no se acumulan (lienzos ${t('l')}; nodos ${t('n')}; oyentes ${t('o')}; geometrías ${t('g')}; texturas ${t('t')})`);
};

PARTES.avanzada = async ({ js, ir, prende, quieta, herr, traza, captura, medida, clic, esperar, marco, cel }) => {
  await ir('enlace-ionico', 1800); await prende(); await quieta();
  const at = await js(`(() => { const A = __em3d, V = A.camera.position.constructor, r = {}; A.camera.updateMatrixWorld(); A.scene.traverseVisible((o) => { const s = o.isMesh && !o.isInstancedMesh && o.geometry.type.startsWith('Sphere') && o.material.userData && o.material.userData.elemento; if (!s) return; o.geometry.computeBoundingSphere(); const p = new V().setFromMatrixPosition(o.matrixWorld), g = o.getWorldScale(new V()).x * o.geometry.boundingSphere.radius, q = p.clone().project(A.camera), u = p.clone().add(new V(0, 1, 0).applyQuaternion(A.camera.quaternion).multiplyScalar(g)).project(A.camera), v = A.vista.rect; if (!r[s] || r[s][2] < Math.abs(u.y - q.y) / 2 * v.height) r[s] = [v.left + (q.x + 1) / 2 * v.width, v.top + (1 - q.y) / 2 * v.height, Math.abs(u.y - q.y) / 2 * v.height]; }); return r; })()`);
  const k = at.Na || Object.values(at)[0]; await js(`document.querySelector('#pizBarra [data-p="rojo"]').click()`); await herr('circulo'); await traza([[k[0], k[1]], [k[0] + k[2] * 1.1, k[1]]]); const m = await marco(); await traza([m.ancho, [m.ancho[0] + (cel ? 10 : 26), m.ancho[1]]]); await captura(`pizarra-ajuste_${medida}`);
  await clic('#pizAjuste [data-aj="listo"]'); await clic('#pizBarra [data-p="mas"]'); await clic('#pizCaja .piz-op', 'Ordenar la barra'); await esperar(150); await js(`(() => { for (const [id, n] of [['goma', 6], ['circulo', 5], ['lapiz', 4]]) for (let i = 0; i < n; i++) document.querySelector('[data-mueve="' + id + '-1"]').click(); })()`); await captura(`pizarra-orden_${medida}`);
  await clic('#pizBarra [data-p="mas"]'); for (let i = (await js(`__em3d.pizarra.estado().nivel`)); i > 1; i--) await clic('#pizBarra [data-p="menos"]'); const a = await js(`(() => { const r = document.querySelector('#pizBarra [data-p="asa"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); await traza([a, cel ? [a[0], a[1] - 300] : [a[0] + 560, a[1] - 60]]); await captura(`pizarra-compacta_${medida}`);
};

PARTES.capturas = async ({ listo, js, ir, recargar, esperar, captura, medida, prende, quieta, traza, clic, cel, mouse }) => {
  const esferas = () => js(`(() => { const A = __em3d, V = A.camera.position.constructor, r = {}; A.camera.updateMatrixWorld(); A.scene.traverseVisible((o) => { const s = o.isMesh && !o.isInstancedMesh && o.geometry.type.startsWith('Sphere') && o.material.userData && o.material.userData.elemento; if (!s) return; o.updateWorldMatrix(true, false); const p = new V().setFromMatrixPosition(o.matrixWorld), prof = p.distanceTo(A.camera.position), R = o.geometry.parameters.radius * o.matrixWorld.getMaxScaleOnAxis(); p.project(A.camera); const px = R * A.vista.h / (2 * prof * Math.tan(A.camera.fov * Math.PI / 360)); if (!r[s] || px > r[s][2]) r[s] = [(p.x + 1) / 2 * A.vista.w + A.vista.rect.left, (1 - p.y) / 2 * A.vista.h + A.vista.rect.top, px]; }); return r; })()`);
  const herr = async (id, t) => { if (cel) { await clic('#pizBarra [data-p="mas"]'); await clic('#pizCaja .piz-op', t); } else await clic(`#pizBarra [data-p="${id}"]`); }, color = async (id, t) => { if (cel) { await clic('#pizBarra [data-p="mas"]'); await clic('#pizCaja .piz-op', t); await clic('#pizBarra [data-p="mas"]'); } else await clic(`#pizBarra [data-p="${id}"]`); };
  const dibuja = async () => { await quieta(); const { Na, Cl } = await esferas(); await color('rojo', 'Rojo'); await herr('circulo', 'Círculo'); await traza([[Na[0], Na[1]], [Na[0] + Na[2] * 1.14, Na[1]]]); await color('azul', 'Azul'); await herr('flecha', 'Flecha'); await traza([[Cl[0] - Cl[2] * 1.5, Cl[1] + Cl[2] * 2.1], [Cl[0] - Cl[2] * 0.62, Cl[1] + Cl[2] * 0.98]]); await color('tinta', 'Tinta'); await herr('lapiz', 'Lápiz'); await mouse('mouseMoved', 2, 300); await esperar(500); };
  await ir('enlace-ionico'); await js(`(__em3d.secuencia.dar('ficha:enlace-ionico:45'), 1)`); await esperar(1000); await js(`(__em3d.pasoRuta(1), 1)`); await esperar(2500); await prende(); await dibuja(); await captura(`final-sala_${medida}`); await js(`(__em3d.ponerDocente(false), 1)`);
  await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: 'noche' }))`); await recargar(); await ir('enlace-ionico', 1800); await prende(); await dibuja(); await captura(`final-noche_${medida}`);
};
