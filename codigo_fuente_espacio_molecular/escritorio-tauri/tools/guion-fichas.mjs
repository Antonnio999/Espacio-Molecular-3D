// «Para docentes» (1.6.0): la ficha de cada sección, sus botones, lo que no se muestra sin preguntar, las notas propias y la hoja para imprimir.
//
//   FD=abrir,cambiar,acciones,sala,notas,breve,lectura,temas node tools/probar-clics.mjs --guion=fichas --tamanos=1920x1080,1366x768,390x844,844x390 --salida=panel-docentes-lote
//   FD=papel    (una pasada, en 1366x768): las 25 fichas en 45 y 90 minutos caben en una plana (PDF hecho por el propio Edge)
//   FD=memoria · FD=capturas                                                                                una pasada cada una
import fs from 'node:fs';
import path from 'node:path';
import { FICHAS } from '../../src/fichas_docente/index.js';
import { RETOS_M1 } from '../../src/modos/escenas/retos_m1.js';

const PARTES = {}, A_PEDIDO = ['papel', 'memoria', 'escenas', 'capturas'];
const TECLA = { Escape: 27, Enter: 13, Tab: 9 };
const CLAVES = Object.keys(FICHAS), Q = JSON.stringify;
const TEMAS = ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo'];

export async function correr(h) {
  const pedidas = (process.env.FD || '').split(',').filter(Boolean), [W, H] = h.tam, u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`fichas:${n}`);
    await u.limpio();
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520 });
  }
  await u.limpio();
}

// texto cortado o fuera de la ventana: se mira cada elemento con texto propio que esté dentro de la ficha
const JS_CABE = `(() => {
  const d = document.querySelector('#fichaDocente .dlg-cuerpo'), R = d.getBoundingClientRect(), mal = [];
  if (d.scrollWidth > d.clientWidth + 1) mal.push('la ficha se corre hacia el lado ' + (d.scrollWidth - d.clientWidth) + ' px');
  for (const e of document.querySelectorAll('#fichaDocente *')) {
    const r = e.getBoundingClientRect(); if (!r.width || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    if (e.matches('option, textarea')) continue;
    if (r.left < R.left - 1 && d.contains(e) || r.right > R.right + 1 && d.contains(e)) mal.push('se sale: ' + e.textContent.trim().slice(0, 40));
    if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline') mal.push('cortado: ' + e.textContent.trim().slice(0, 40));
  }
  return mal.slice(0, 6);
})()`;
// contraste de cada texto de la ficha con el fondo que tiene detrás
const JS_CONTRASTE = `(() => {
  const lz = document.createElement('canvas'); lz.width = lz.height = 1; const x = lz.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const fondo = (e) => { const pila = []; for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > 0) { pila.push(c); if (c[3] > .995) break; } } let f = [255, 255, 255]; for (const c of pila.reverse()) f = f.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); return f; };
  const mal = []; let peor = 99, n = 0;
  for (const e of document.querySelectorAll('#fichaDocente *')) {
    if (!e.getClientRects().length || ![...e.childNodes].some((t) => t.nodeType === 3 && t.data.trim()) || e.matches('option, optgroup')) continue;
    const f = fondo(e), t = rgb(getComputedStyle(e).color), a = t.slice(0, 3).map((v, i) => v * t[3] + f[i] * (1 - t[3])), [p, q] = [lum(a), lum(f)].sort((m, k) => k - m), k = (p + .05) / (q + .05); n++;
    peor = Math.min(peor, k); if (k < 4.5) mal.push(k.toFixed(2) + ' ' + e.textContent.trim().slice(0, 30));
  }
  return { n, peor: +peor.toFixed(2), mal: mal.slice(0, 5) };
})()`;

function utiles(h, medida) {
  const { js, c, esperar, comprobar, solapes } = h;
  const u = {
    medida, ir: (k, pausa = 450) => h.ir(k, pausa), // la ficha no depende de que la cámara llegue
    tecla: async (key, { espera = 200, alt = false, shift = false } = {}) => {
      const suelta = [...key].length === 1, code = suelta ? `Key${key.toUpperCase()}` : key, b = { key, code, modifiers: (alt ? 1 : 0) | (shift ? 8 : 0), windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0) }, escribe = (suelta && !alt) || key === 'Enter';
      await c.enviar('Input.dispatchKeyEvent', { type: escribe ? 'keyDown' : 'rawKeyDown', ...b, ...(escribe ? { text: key === 'Enter' ? '\r' : key } : {}) });
      await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(espera);
    },
    bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    limpio: async () => { await js(`(() => { ['em3d-accesibilidad', 'em3d-ajustes', 'em3d-curso', 'em3d-sonido', 'em3d-letreros', 'em3d-notas-docente', 'em3d-preset', 'em3d-ruta-oa'].forEach((k) => localStorage.removeItem(k)); history.replaceState(null, '', location.pathname); })()`); await h.abrirPagina(); await esperar(300); },
    sinSolapes: async (que) => { const s = await solapes(); comprobar(!s.length, `${medida}: ${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    abre: async (espera = 250) => { await js(`(__em3d.paraDocentes.abrir(document.getElementById('btnMas')), 1)`); await esperar(espera); },
    abierta: () => js(`!document.getElementById('fichaDocente')?.hidden && !!document.getElementById('fichaDocente')`),
    todoAbierto: () => js(`document.querySelectorAll('#fichaDocente details').forEach((d) => { d.open = true; })`),
    cabe: async (que) => { const m = await js(JS_CABE); u.bien(!m.length, `${que}: nada cortado ni fuera de la ventana${m.length ? `: ${m.join(' · ')}` : ''}`); },
    foco: () => js(`(() => { const e = document.activeElement; return (e.id ? '#' + e.id : e.tagName + '.' + e.className) + ' ' + (e.textContent || '').trim().slice(0, 30); })()`),
    recargar: async () => { await h.abrirPagina(); await esperar(200); },
    seccion: () => js(`__em3d.modoId + (__em3d.subId ? '-' + __em3d.subId : '')`),
  };
  return u;
}

/* ---------- abrir, recorrer con el teclado y cerrar ---------- */
PARTES.abrir = async ({ js, ir, recargar, tecla, clic, bien, abierta, foco, sinSolapes, cabe, esperar, todoAbierto, cel, errores }) => {
  const antes = errores.length;
  await ir('enlace-ionico');
  bien(!(await js(`!!document.getElementById('fichaDocente')`)), 'antes de pedirla, la ficha no está en la página');
  await clic('#btnClase'); await clic('#claseCaja .cl-op', 'Para docentes');
  bien(await abierta(), 'se abre desde Clase');
  bien((await js(`document.querySelector('.fd-seccion').textContent`)) === await js(`__em3d.nombreSeccion('enlace', 'ionico')`), 'dice la sección abierta');
  const n = await js(`(() => { const p = [...document.querySelectorAll('.fd-parte')]; return { t: p.map((e) => e.querySelector('h3').textContent), a: p.filter((e) => e.open).length }; })()`);
  bien(n.t.length === 8 && n.a === (cel ? 1 : 8), `8 partes, ${cel ? 'en acordeón' : 'todas a la vista'} (${n.a} abiertas): ${n.t.join(' | ')}`);
  await cabe('al abrir'); await sinSolapes('la ficha');
  // Tab da la vuelta completa sin salir de la ventana, y lo enfocado siempre se ve
  await todoAbierto(); const total = await js(`document.querySelectorAll('#fichaDocente :is(button, select, textarea, summary, a[href], [tabindex="0"])').length`);
  let fuera = 0, ocultos = 0; const vistos = new Set();
  for (let i = 0; i < total + 3; i++) {
    await tecla('Tab', { espera: 15 });
    const f = await js(`(() => { const e = document.activeElement, d = document.getElementById('fichaDocente'), r = e.getBoundingClientRect(), b = e.closest('.dlg-cuerpo'), R = (b || d).getBoundingClientRect(); e.dataset.v = e.dataset.v || Math.random(); return { d: d.contains(e), ve: r.bottom > R.top && r.top < R.bottom && r.width > 0, v: e.dataset.v }; })()`);
    if (!f.d) fuera++; if (!f.ve) ocultos++; vistos.add(f.v);
  }
  bien(!fuera && !ocultos && vistos.size === total, `Tab recorre ${vistos.size} de ${total} controles sin salir de la ventana (${fuera} fuera, ${ocultos} sin verse)`);
  await tecla('Escape'); bien(!(await abierta()) && /btnClase|btnMas/.test(await foco()), `Esc cierra y el foco vuelve: ${await foco()}`);
  bien((await js(`document.querySelector('#fichaDocente .dlg-cuerpo').childElementCount`)) === 0, 'al cerrar no queda contenido en la página');
  await tecla('o'); bien(await abierta(), 'la O la abre'); await tecla('o'); bien(!(await abierta()), 'la O la cierra');
  // atajos de una letra apagados, y con Alt
  await tecla('o'); await js(`(() => { const t = document.getElementById('fdNota'); t.closest('details').open = true; t.focus(); })()`); await tecla('o');
  bien(await abierta() && (await js(`document.getElementById('fdNota').value`)) === 'o', 'al escribir una nota, la O es una letra'); await js(`document.getElementById('fdNota').value = ''; document.getElementById('fdNota').dispatchEvent(new Event('change'))`); await tecla('Escape');
  for (const [modo, sola, conAlt] of [['no', false, false], ['alt', false, true]]) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, teclas: '${modo}' }))`); await recargar(); await ir('enlace-ionico');
    await tecla('o'); const a = await abierta(); if (a) await tecla('Escape'); await tecla('o', { alt: true }); const b = await abierta(); if (b) await tecla('Escape');
    bien(a === sola && b === conAlt, `atajos «${modo}»: la O sola ${a ? 'abre' : 'no abre'} y con Alt ${b ? 'abre' : 'no abre'}`);
  }
  await js(`localStorage.removeItem('em3d-accesibilidad')`); await recargar(); await ir('enlace-ionico');
  await js(`(__em3d.abrirBuscador ? __em3d.abrirBuscador() : document.getElementById('btnBuscar').click(), 1)`); await esperar(300);
  await js(`(() => { const i = document.activeElement; i.value = 'errores conceptuales'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`); await esperar(350);
  const op = await js(`(document.querySelector('.bus-op') || {}).textContent || ''`); await tecla('Enter', { espera: 400 }); bien(/Para docentes/.test(op) && await abierta(), `el buscador la encuentra y la abre: ${op.slice(0, 60)}`); await tecla('Escape');
  bien(errores.length === antes, `sin errores de consola${errores.length > antes ? `: ${errores.slice(antes).join(' | ')}` : ''}`);
};

/* ---------- las 25: la ficha sigue a la sección ---------- */
PARTES.cambiar = async ({ js, ir, bien, abre, seccion, esperar, todoAbierto, errores, solapes, tecla }) => {
  const antes = errores.length; await ir(CLAVES[0]); await abre();
  bien((await js(`document.querySelectorAll('#fdCual option').length`)) === 25, 'la lista trae las 25 fichas'); const mal = [];
  for (const k of [...CLAVES.slice(1), CLAVES[0]]) {
    await js(`(() => { const s = document.getElementById('fdCual'); s.value = ${Q(k)}; s.dispatchEvent(new Event('change', { bubbles: true })); })()`); await esperar(260); await todoAbierto(); await esperar(40);
    const f = FICHAS[k], v = await js(`(() => { const t = (s) => document.querySelector(s); return { sec: t('.fd-seccion').textContent === __em3d.nombreSeccion(__em3d.modoId, __em3d.subId), cual: t('#fdCual').value, foco: document.activeElement.id, filas: document.querySelectorAll('.fd-tabla tbody tr').length, oa: t('.fd-oa').textContent, dice: t('.fd-tabla td b').textContent, partes: document.querySelectorAll('.fd-parte').length, min: [...document.querySelectorAll('.fd-min')].map((e) => parseInt(e.textContent)), y: t('#fichaDocente .dlg-cuerpo').scrollTop }; })()`);
    if (await seccion() !== k || !v.sec || v.cual !== k || v.foco !== 'fdCual' || v.filas !== f.creen.length + (RETOS_M1[k] ? RETOS_M1[k].retos.length : 0) || !v.dice.includes(f.creen[0].dice) || v.partes !== (RETOS_M1[k] ? 9 : 8) || Q(v.min) !== Q(f.t[0]) || v.y !== 0) mal.push(`${k}: ${Q(v)}`);
    const m = await js(JS_CABE), s = await solapes(); if (m.length || s.length) mal.push(`${k}: ${[...m, ...s].join(' · ')}`);
  }
  bien(!mal.length, `en las 25, la ficha cambia con la sección y todo cabe${mal.length ? `: ${mal.join(' || ')}` : ''}`);
  await js(`[...document.querySelectorAll('.fd-dur .segb')][1].click()`); const t = await js(`[...document.querySelectorAll('.fd-min')].reduce((a, e) => a + parseInt(e.textContent), 0)`); bien(t === 90 && await js(`!!document.querySelector('.fd-mas')`), `con 90 minutos, los tiempos suman ${t} y aparece lo que se agrega`);
  // la sección también puede cambiar por fuera
  await js(`__em3d.irModo('circuitos', 'casa')`); await esperar(300); bien((await js(`document.getElementById('fdCual').value`)) === 'circuitos-casa', 'si la sección cambia por otro lado, la ficha también'); await tecla('Escape');
  bien(errores.length === antes, `sin errores de consola${errores.length > antes ? `: ${errores.slice(antes).join(' | ')}` : ''}`);
};

/* ---------- cada botón lleva donde dice ---------- */
PARTES.acciones = async ({ js, ir, bien, abre, abierta, seccion, esperar, todoAbierto, tecla, docente, errores }) => {
  const antes = errores.length, toca = async (sel, i = 0, pausa = 700) => { await js(`document.querySelectorAll(${Q(sel)})[${i}].click()`); await esperar(pausa); };
  await ir('enlace-ionico'); await abre(); await todoAbierto(); const rot = await js(`document.querySelector('.fd-tabla .fd-ver').textContent`); await toca('.fd-tabla .fd-ver'); bien(!(await abierta()) && await seccion() === 'enlace-ionico', `«${rot}» cierra la ficha y deja la escena`);
  await abre(); bien(await js(`document.querySelectorAll('.fd-parte[open]').length`) === 8, 'al volver, la ficha sigue como estaba'); await toca('.fd-antes .fd-ir', 0); const f = FICHAS['enlace-ionico'].antes[0][1]; bien(await seccion() === f && !(await abierta()), `«Repasar» lleva a ${f}`);
  // las herramientas
  await ir('enlace-ionico'); await abre(); await todoAbierto(); const hay = await js(`[...document.querySelectorAll('.fd-herr')].map((e) => e.dataset.h)`);
  if (hay.includes('interrogar')) { await toca('.fd-herr[data-h="interrogar"]', 0, 900); bien(await js(`__em3d.interrogar.activo`) && !(await abierta()), 'Interrogar tapa los nombres'); await js(`(__em3d.interrogar.alternar(), 1)`); }
  for (const [h, sel] of [['compartir', '#compartir'], ['ticket', '#ticket']]) { const k = CLAVES.find((x) => FICHAS[x].c5.some((e) => e[2] === h)); await ir(k); await abre(); await todoAbierto(); await toca(`.fd-herr[data-h="${h}"]`); bien(!(await abierta()) && await js(`!!document.querySelector('.dlg:not([hidden])')`), `${h}: se abre desde ${k} (${await js(`(document.querySelector('.dlg:not([hidden])') || {}).id`)})`); await tecla('Escape'); }
  await ir('enlace-ionico'); await abre(); await todoAbierto(); await toca('[data-parte="apoyo"] .btn'); bien(await js(`!!document.querySelector('.dlg:not([hidden])') && document.querySelector('.dlg:not([hidden])').id !== 'fichaDocente'`), 'la lámina se abre desde la ficha'); await tecla('Escape');
  // todos los momentos de todas las fichas, en la misma escena y en la sala
  const mal = []; let n = 0;
  for (const k of ['enlace-ionico', 'atomo-armar', 'circuitos-casa', 'estequiometria-limitante']) { await ir(k); await docente(true); for (const j of [...new Set(FICHAS[k].c5.map((e) => e[1]).filter(Boolean))]) { await js(`(() => { __em3d.paraDocentes.abrir(); [...document.querySelectorAll('.fd-tapa .btn')].pop().click(); })()`); await todoAbierto(); const i = FICHAS[k].c5.filter((e) => e[1]).findIndex((e) => e[1] === j); await toca('.fd-5e .fd-ver', i, 500); n++; const a = await js(`__em3d.momentos.estado().i`); if (a !== j - 1) mal.push(`${k} ${j}: quedó en ${a + 1}`); } await docente(false); }
  bien(!mal.length, `en la sala, los ${n} botones llevan a su momento${mal.length ? `: ${mal.join(' · ')}` : ''}`);
  // «Dar esta clase»
  await ir('reacciones'); await abre(); await todoAbierto(); await toca('.fd-dar .btn.primario', 0, 1200);
  const d = await js(`({ d: !!__em3d.ajustes.docente, id: __em3d.clase.actual().id, n: (__em3d.clase.actual().paradas || []).length, s: __em3d.secuencia.estado() })`); bien(d.d && await seccion() === 'reacciones' && d.id === 'ficha' && d.n === 5 && d.s.i === 0 && d.s.anda && !(await abierta()), `«Dar esta clase» entra al Modo docente con los cinco pasos de la ficha y el reloj andando (${Q(d)})`); await docente(false);
  bien(errores.length === antes, `sin errores de consola${errores.length > antes ? `: ${errores.slice(antes).join(' | ')}` : ''}`);
};

/* ---------- proyectando o interrogando no se muestra sin preguntar ---------- */
PARTES.sala = async ({ js, ir, bien, abierta, tecla, clic, docente, esperar, sinSolapes, cabe, captura, medida }) => {
  const filtra = () => js(`(() => { const t = document.getElementById('fichaDocente').textContent; return { tapa: !!document.querySelector('.fd-tapa'), partes: document.querySelectorAll('.fd-parte').length, dice: ${Q(FICHAS['enlace-ionico'].creen[0].dice)}.length && t.includes(${Q(FICHAS['enlace-ionico'].creen[0].dice)}), r: t.includes(${Q(FICHAS['enlace-ionico'].preg[0][1])}), foco: document.activeElement.textContent }; })()`);
  await ir('enlace-ionico'); await docente(true); await tecla('o'); let f = await filtra();
  bien(await abierta() && f.tapa && !f.partes && !f.dice && !f.r && f.foco === 'Volver a la escena', `en Modo docente pregunta primero y la ficha no está en la página (${Q(f)})`);
  await cabe('la pregunta'); await sinSolapes('la pregunta'); await captura(`sala-pregunta_${medida}`);
  await tecla('Enter'); bien(!(await abierta()) && await js(`!!__em3d.ajustes.docente`), 'Enter vuelve a la escena sin mostrar nada');
  await tecla('o'); await clic('.fd-tapa .btn', 'Mostrar la ficha'); f = await filtra(); bien(!f.tapa && f.partes === 8 && f.dice, 'al confirmar, se muestra'); await cabe('en la sala'); await sinSolapes('en la sala'); await captura(`sala-ficha_${medida}`);
  await tecla('Escape'); await tecla('o'); f = await filtra(); bien(f.tapa && !f.partes, 'la próxima vez vuelve a preguntar'); await tecla('Escape');
  // por el menú «⋯» de la sala
  await js(`[...document.querySelectorAll('.doc-ui button')].find((b) => /⋯|Más/.test(b.textContent + (b.getAttribute('aria-label') || ''))).click()`); await esperar(300); await clic('.doc-ui .cl-op', 'Ficha para docentes'); bien(await abierta() && (await filtra()).tapa, 'desde «⋯» también pregunta'); await tecla('Escape'); await docente(false);
  // desde la portada, con el Modo docente encendido: la lista no trae respuestas, y al elegir una sección pregunta
  await docente(true); await js(`__em3d.irModo('inicio')`); await esperar(500); await tecla('o'); f = await filtra(); const lista = await js(`document.querySelectorAll('.fd-indice .btn').length`), sigue = await js(`!!__em3d.ajustes.docente`);
  await js(`[...document.querySelectorAll('.fd-indice .btn')].find((b) => b.textContent === __em3d.nombreSeccion('enlace', 'ionico')).click()`); await esperar(500); f = await filtra(); bien(lista === 25 && (f.tapa === sigue) && !(sigue && (f.dice || f.r || f.partes)) && await abierta(), `de la portada a una sección, en Modo docente, también pregunta (docente ${sigue}, ${Q(f)})`); await tecla('Escape'); await docente(false); await ir('enlace-ionico');
  await js(`(__em3d.interrogar.alternar(), 1)`); await esperar(500); await tecla('o'); f = await filtra(); bien(f.tapa && !f.partes && !f.dice && /Está interrogando/.test(await js(`document.querySelector('.fd-tapa').textContent`)), 'interrogando también pregunta');
  await tecla('Escape'); bien(await js(`__em3d.interrogar.activo`), 'y al volver los nombres siguen tapados'); await js(`(__em3d.interrogar.alternar(), 1)`);
};

/* ---------- lo vi en mi curso ---------- */
PARTES.notas = async ({ js, ir, recargar, bien, abre, esperar, tecla, todoAbierto, clic, docente, cabe }) => {
  const lee = () => js(`JSON.parse(localStorage.getItem('em3d-notas-docente') || 'null')`), pon = (t) => js(`(() => { const e = document.getElementById('fdNota'); e.closest('details').open = true; e.value = ${Q(t)}; e.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await ir('enlace-ionico'); await abre(); await pon('<b>creen</b> que la sal es una molécula'); await tecla('Escape'); bien((await lee())['enlace-ionico'] === '<b>creen</b> que la sal es una molécula', 'se guarda sola aunque se cierre enseguida');
  await abre(); await pon('otra'); await js(`__em3d.irModo('reacciones')`); await esperar(300); const n = await lee(); bien(n['enlace-ionico'] === 'otra' && !n.reacciones && (await js(`document.getElementById('fdNota').value`)) === '', 'al cambiar de sección, cada nota queda en la suya');
  await recargar(); await ir('enlace-ionico'); await abre(); bien((await js(`document.getElementById('fdNota').value`)) === 'otra', 'sigue ahí al volver a abrir la app'); await tecla('Escape');
  // en el archivo de la clase va solo si se marca
  const guarda = async (marca) => { await js(`(__em3d.abrirPreset(), 1)`); await esperar(200); await js(`[...document.querySelectorAll('#preset .btn')].find((b) => /^(Crear una nueva|Editar)$/.test(b.textContent.trim())).click()`); await esperar(200);
    await js(`(() => { const t = document.getElementById('prTitulo'); t.value = 'Clase de prueba'; t.dispatchEvent(new Event('input')); const c = document.getElementById('prNotas'); if (c.checked !== ${marca}) c.click(); })()`); await clic('#preset .btn', 'Guardar y activar'); await tecla('Escape'); return js(`__em3d.presetActivo().aula.notas || null`); };
  bien((await guarda(false)) === null, 'sin marcarla, la clase guardada no lleva notas'); const v = await guarda(true); bien(v && v['enlace-ionico'] === 'otra', `marcada, las lleva: ${Q(v)}`);
  await js(`localStorage.removeItem('em3d-notas-docente')`); await recargar(); await ir('enlace-ionico'); await abre(); await todoAbierto();
  bien(/En la clase guardada: otra/.test(await js(`(document.querySelector('.fd-traida') || {}).textContent || ''`)), 'en otro equipo, la ficha muestra la nota que trae la clase'); await cabe('con la nota traída'); await js(`document.querySelector('.fd-traida .btn').click()`); await esperar(100); bien((await lee())['enlace-ionico'] === 'otra', 'y se puede copiar a las propias');
  await pon(''); await tecla('Escape'); bien((await lee()) === null, 'al borrar la última, no queda nada guardado');
};

/* ---------- secciones sin ficha completa y la portada ---------- */
PARTES.breve = async ({ js, ir, bien, abre, abierta, todoAbierto, cabe, sinSolapes, tecla, seccion, esperar, clic, captura, medida }) => {
  for (const k of ['enlace-metalico', 'libre', 'desafios', 'enlace-geometria', 'tabla-historia']) {
    await ir(k).catch(() => {}); const s = await seccion(); if (s !== k) continue; await abre(); await todoAbierto(); const t = await js(`document.getElementById('fichaDocente').textContent`);
    bien(/todavía no tiene una ficha completa/.test(t) && !/undefined|null|\[object/.test(t) && !/Suelen pensar/.test(t), `${k}: lo dice y muestra solo lo que ya hay (${await js(`[...document.querySelectorAll('.fd-parte h3')].map((e) => e.textContent).join(' | ')`)})`); await cabe(k); await sinSolapes(k); if (k === 'enlace-metalico') await captura(`breve_${medida}`); await tecla('Escape');
  }
  await js(`__em3d.irModo('inicio')`); await esperar(500); await tecla('o'); bien(await abierta() && (await js(`document.querySelectorAll('.fd-indice .btn').length`)) === 25, 'en la portada ofrece las 25 fichas'); await cabe('la portada'); await sinSolapes('la portada'); await captura(`indice_${medida}`);
  await clic('.fd-indice .btn', '', { n: 5, pausa: 800 }); bien(await abierta() && CLAVES.includes(await seccion()) && (await js(`document.querySelectorAll('.fd-parte').length`)) === 8, `al elegir una, entra a la sección y muestra su ficha (${await seccion()})`); await tecla('Escape');
};

/* ---------- lectura cómoda ---------- */
PARTES.lectura = async ({ js, ir, recargar, bien, abre, todoAbierto, cabe, sinSolapes, esperar, tecla, captura, medida }) => {
  for (const [perfil, legible] of [['comoda', false], ['espacio', true], ['grande', true]]) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, lectura: '${perfil}' }))`); await recargar();
    for (const k of ['enlace-ionico', 'estequiometria-limitante', 'circuitos-casa']) {
      await ir(k); await abre(); await todoAbierto(); await esperar(150); const e = await js(`(() => { const p = document.querySelector('.fd-5e .ptxt'), s = getComputedStyle(p); return { f: s.fontFamily, sep: s.letterSpacing, t: parseFloat(s.fontSize) }; })()`);
      bien(e.f.includes('Atkinson') === legible && e.sep !== 'normal', `${perfil}, ${k}: usa la letra elegida (${e.t} px, ${e.sep})`); await cabe(`${perfil}, ${k}`); await sinSolapes(`${perfil}, ${k}`); if (k === 'enlace-ionico') await captura(`lectura-${perfil}_${medida}`); await tecla('Escape');
    }
  }
};

/* ---------- los 6 temas ---------- */
PARTES.temas = async ({ js, ir, recargar, bien, abre, todoAbierto, tecla, docente, esperar, sinSolapes }) => {
  for (const t of TEMAS) {
    await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ ...JSON.parse(localStorage.getItem('em3d-ajustes') || '{}'), tema: '${t}' }))`); await recargar();
    await ir('enlace-ionico'); await abre(); await todoAbierto(); await js(`[...document.querySelectorAll('.fd-dur .segb')][1].click()`); await js(`(() => { const e = document.getElementById('fdNota'); e.value = 'x'; e.dispatchEvent(new Event('change')); })()`); const es = await js(`document.documentElement.dataset.tema || document.getElementById('app').dataset.tema || __em3d.ajustes.tema`);
    await esperar(300); const k = await js(JS_CONTRASTE); bien(es === t && k.n > 60 && !k.mal.length, `${es}: ${k.n} textos, el peor con ${k.peor} a 1${k.mal.length ? `: ${k.mal.join(' · ')}` : ''}`); await sinSolapes(t); await tecla('Escape');
  }
};

/* ---------- en papel ---------- */
PARTES.papel = async ({ js, c, ir, bien, abre, esperar, tecla }) => {
  const carpeta = path.resolve('verificacion', 'panel-docentes-papel'); fs.mkdirSync(carpeta, { recursive: true }); const mal = []; let n = 0;
  await js(`(() => { window.__pide = 0; window.print = () => { window.__pide++; }; })()`);
  const pdf = async () => { const { data } = await c.enviar('Page.printToPDF', { preferCSSPageSize: true, printBackground: false }); const b = Buffer.from(data, 'base64'); return { b, hojas: (b.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length }; };
  for (const k of [...CLAVES, 'enlace-metalico']) {
    await ir(k); await abre(150); await js(`(() => { const e = document.getElementById('fdNota'); e.value = ${Q('Nota del curso. '.repeat(37).slice(0, 590))}; e.dispatchEvent(new Event('change')); })()`);
    for (const i of k === 'enlace-metalico' ? [0] : [0, 1]) {
      await js(`(() => { const s = document.querySelectorAll('.fd-dur .segb')[${i}]; if (s) s.click(); [...document.querySelectorAll('#fichaDocente .dlg-pie .btn')].find((b) => b.textContent === 'Imprimir').click(); })()`); await esperar(120);
      const alto = await js(`document.querySelector('#hojaImprimir .hf').textContent.length`), p = await pdf(); n++; if (p.hojas !== (RETOS_M1[k] ? 2 : 1)) mal.push(`${k} (${i ? 90 : 45}): ${p.hojas} hojas, ${alto} letras`);
      if (['cotidianas-combustion', 'enlace-ionico', 'estequiometria-limitante', 'enlace-metalico'].includes(k)) fs.writeFileSync(path.join(carpeta, `${k}-${i ? 90 : 45}.pdf`), p.b);
      if (await js(`!!document.getElementById('hojaImprimir')`)) mal.push(`${k}: la hoja quedó en la página`); // Edge avisa que terminó y la hoja se retira sola
    }
    await tecla('Escape');
  }
  bien(!mal.length, `${n} impresiones de una plana, aun con una nota larga (con retos, su tabla va en el reverso)${mal.length ? `: ${mal.join(' · ')}` : ''}`); bien(await js(`window.__pide`) === n, 'cada una pidió imprimir una vez');
  await js(`(() => { window.__txt = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__txt = t; } } }); })()`); await ir('enlace-ionico'); await abre(); await js(`[...document.querySelectorAll('#fichaDocente .dlg-pie .btn')].find((b) => b.textContent === 'Copiar texto').click()`); await esperar(200);
  bien((await js(`window.__txt`)).startsWith(`${await js(`__em3d.nombreSeccion('enlace', 'ionico')`)} · Para docentes`) && /copiada/.test(await js(`document.querySelector('.fd-nota').textContent`)), 'se copia como texto y lo dice'); await tecla('Escape');
};

/* ---------- abrir, cambiar y cerrar muchas veces ---------- */
PARTES.memoria = async ({ js, ir, esperar, bien, c }) => {
  const medir = async () => { await c.enviar('HeapProfiler.collectGarbage'); await esperar(300); const m = await js(`({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures })`), d = await c.enviar('Memory.getDOMCounters'); return { ...m, n: d.nodes, o: d.jsEventListeners }; };
  await ir('tabla-tabla3d'); await esperar(1500);
  const veces = (n) => js(`(async () => { for (let i = 0; i < ${n}; i++) { __em3d.paraDocentes.abrir(); document.querySelectorAll('#fichaDocente details').forEach((d) => { d.open = true; }); await new Promise(requestAnimationFrame); document.querySelector('#fichaDocente .dlg-x').click(); } })()`);
  await veces(5); const a = await medir(); await veces(40); const b = await medir(); bien(a.g === b.g && a.t === b.t && b.n - a.n < 120 && b.o - a.o < 10, `40 veces abrir y cerrar no deja nada (${Q(a)} → ${Q(b)})`);
  // cambiando de sección con la ficha abierta: se compara con dar las mismas vueltas sin ella
  const RUTA = ['enlace-ionico', 'atomo-armar', 'circuitos-casa', 'tabla-tabla3d'], vuelta = (n, con) => js(`(async () => { const p = (t) => new Promise((k) => setTimeout(k, t)); if (${con}) __em3d.paraDocentes.abrir(); for (let i = 0; i < ${n}; i++) for (const k of ${Q(RUTA)}) { const [m, s] = k.split('-'); __em3d.irModo(m, s); await p(450); } if (${con}) document.querySelector('#fichaDocente .dlg-x').click(); await p(1200); })()`);
  await vuelta(2, false); const s0 = await medir(); await vuelta(3, false); const s1 = await medir(); await vuelta(3, true); const s2 = await medir(); const sin = { g: s1.g - s0.g, t: s1.t - s0.t, n: s1.n - s0.n, o: s1.o - s0.o }, con = { g: s2.g - s1.g, t: s2.t - s1.t, n: s2.n - s1.n, o: s2.o - s1.o };
  bien(con.g <= sin.g && con.t <= sin.t + 1 && con.n - sin.n < 150 && con.o - sin.o < 20, `12 cambios de sección con la ficha abierta no suman nada (sin ficha ${Q(sin)}, con ficha ${Q(con)})`);
};

PARTES.capturas = async ({ js, ir, recargar, esperar, captura, medida, abre, cel }) => {
  await ir('enlace-ionico'); await esperar(900); await abre(500); await captura(`ficha-claro_${medida}`);
  if (cel) { await js(`document.querySelectorAll('.fd-parte').forEach((e) => { e.open = e.dataset.parte === 'creen'; }); document.querySelector('[data-parte="creen"]').scrollIntoView()`); await esperar(300); await captura(`ficha-celular-errores_${medida}`); return; }
  await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ ...JSON.parse(localStorage.getItem('em3d-ajustes') || '{}'), tema: 'noche' }))`); await recargar(); await ir('estequiometria-limitante'); await esperar(900); await abre(500); await js(`document.querySelector('[data-parte="preg"]').scrollIntoView()`); await esperar(300); await captura(`ficha-noche_${medida}`);
};

/* ---------- lo que la ficha dice que se ve, se ve ---------- */
PARTES.escenas = async ({ js, ir, esperar, bien, tecla, captura, medida, panel }) => {
  const zona = () => js(`document.getElementById('app').innerText.replace(/\\s+/g, ' ')`);
  await ir('tabla-tabla3d', 900); await js(`(__em3d.abrirBuscador ? __em3d.abrirBuscador() : document.getElementById('btnBuscar').click(), 1)`); await esperar(250);
  await js(`(() => { const i = document.activeElement; i.value = 'cloro'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`); await esperar(300); await js(`[...document.querySelectorAll('.bus-op')].find((e) => /Cloro/.test(e.textContent) && /Tabla|elemento|Elemento/.test(e.textContent + e.closest('[role], section, div').textContent)).click()`); await esperar(1200);
  const t = await zona(); bien(/35,45/.test(t), `el cloro muestra 35,45 (${(t.match(/.{25}35,45.{12}/) || ['no está'])[0]})`); await captura(`escena-cloro_${medida}`);
  await ir('experimentos-globo', 900); await js(`(__em3d.ganchos.momento(2), 1)`); await esperar(2500); await captura(`escena-globo_${medida}`);
  await ir('conservacion-abierto', 900); const c = await js(`__em3d.carrusel ? __em3d.carrusel.items.map((i) => i.t) : [...document.querySelectorAll('#app .segb, #app option')].map((e) => e.textContent)`); bien(JSON.stringify(c).includes('Dos disoluciones claras'), `el ejemplo existe: ${c.join(' | ').slice(0, 160)}`);
  await js(`(() => { const c = __em3d.carrusel, i = c && c.items.find((x) => x.t === 'Dos disoluciones claras'); if (i) c.elegir(i.id); })()`); await esperar(900); await captura(`escena-disoluciones_${medida}`);
};
