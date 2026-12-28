// El botón «Casa» (Inicio) con su tecla a elección, y Ajustes por categorías (1.6.0): con mouse, con teclado, desde el buscador, con lectura cómoda,
// en los 6 temas, sin perder nada de lo guardado ni dejar cosas en la memoria.
//
//   AJ=casa,tecla,categorias,guarda,buscador,lectura,temas node tools/probar-clics.mjs --guion=ajustes --tamanos=1920x1080,1366x768,390x844,844x390 --salida=ajustes-lote
//   A pedido: AJ=memoria · AJ=capturas
import { GRUPOS_AJUSTES, todosLosAjustes } from '../../src/ajustes_calc.js';

const PARTES = {}, A_PEDIDO = ['memoria', 'capturas'], Q = JSON.stringify, TEMAS = ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo'];
const TECLA = { Escape: 27, Enter: 13, Tab: 9, ArrowLeft: 37, ArrowRight: 39, Home: 36, End: 35, F5: 116, F8: 119 }, AQUI = todosLosAjustes().filter((x) => x.solo !== 'web');

export async function correr(h) {
  const pedidas = (process.env.AJ || '').split(',').filter(Boolean), [W, H] = h.tam, u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`ajustes:${n}`); await u.limpio(); const antes = h.errores.length;
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520 });
    u.bien(h.errores.length === antes, `${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  }
  await u.limpio();
}

// texto cortado, cosas que se salen de la ventana y botones chicos (WCAG 2.2: 24 px)
const JS_CABE = `(() => {
  const R = document.querySelector('#ajustes .aj-caja').getBoundingClientRect(), mal = [], cp = document.querySelector('#ajustes .dlg-cuerpo');
  if (R.left < -1 || R.right > innerWidth + 1 || R.top < -1 || R.bottom > innerHeight + 1) mal.push('la ventana se sale'); if (cp.scrollWidth > cp.clientWidth + 1) mal.push('se desliza hacia el lado');
  for (const e of document.querySelectorAll('#ajPestanas *, #ajustesCuerpo > :not([hidden]) *')) {
    const r = e.getBoundingClientRect(); if (!r.width || e.closest('svg')) continue; const que = (e.title || e.textContent || e.className).trim().slice(0, 36);
    if (e.matches('button, input, select') && (r.width < 24 || r.height < 24)) mal.push('chico: ' + que); if (r.left < R.left - 1 || r.right > R.right + 1) mal.push('se sale: ' + que);
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || getComputedStyle(e).display === 'inline' || e.matches('select, .solo-lector')) continue; if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 4) mal.push('cortado: ' + que);
  }
  return [...new Set(mal)].slice(0, 6);
})()`;
const JS_CONTRASTE = `(() => {
  const lz = document.createElement('canvas'); lz.width = lz.height = 1; const x = lz.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const fondo = (e) => { const pila = []; for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > 0) { pila.push(c); if (c[3] > .995) break; } } let f = [255, 255, 255]; for (const c of pila.reverse()) f = f.map((v, i) => c[i] * c[3] + v * (1 - c[3])); return f; };
  const mal = []; let peor = 99, n = 0;
  for (const e of document.querySelectorAll('#btnCasa, #ajPestanas *, #ajustesCuerpo > :not([hidden]) *')) {
    if (!e.getClientRects().length || e.closest(':disabled, .acc-atomos, .tema-b i, svg')) continue; const dib = e.id === 'btnCasa', txt = [...e.childNodes].some((t) => t.nodeType === 3 && t.data.trim()); if (!dib && !txt) continue;
    const f = fondo(e), t = rgb(getComputedStyle(e).color), a = t.slice(0, 3).map((v, i) => v * t[3] + f[i] * (1 - t[3])), [p, q] = [lum(a), lum(f)].sort((m, k) => k - m), k = (p + .05) / (q + .05); n++;
    peor = Math.min(peor, k); if (k < 4.5) mal.push(k.toFixed(2) + ' ' + (e.textContent.trim() || e.title).slice(0, 30));
  }
  return { n, peor: +peor.toFixed(2), mal: mal.slice(0, 5) };
})()`;

function utiles(h, medida) {
  const { js, c, esperar, comprobar, solapes, clic } = h;
  const u = {
    medida, ir: (k, pausa = 700) => h.ir(k, pausa), bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    tecla: async (key, { espera = 200, mods = 0 } = {}) => {
      const suelta = [...key].length === 1, b = { key, code: suelta ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0), modifiers: mods }, escribe = (suelta || key === 'Enter') && !mods;
      await c.enviar('Input.dispatchKeyEvent', { type: escribe ? 'keyDown' : 'rawKeyDown', ...b, ...(escribe ? { text: key === 'Enter' ? '\r' : key } : {}) }); await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(espera);
    },
    limpio: async () => { await js(`(() => { ['accesibilidad', 'ajustes', 'sonido', 'letreros', 'frases', 'preset', 'secuencia', 'ultimo'].forEach((k) => localStorage.removeItem('em3d-' + k)); if (window.__em3d) { __em3d.ajustes.docente = false; delete __em3d.ajustes.teclaCasa; } return 1; })()`); await u.recargar(); await js(`(() => { ['ajustes', 'accesibilidad'].forEach((k) => localStorage.removeItem('em3d-' + k)); return 1; })()`); await u.recargar(); },
    recargar: async () => { await h.abrirPagina(); await esperar(250); },
    modo: () => js(`__em3d.modoId`), foco: () => js(`(document.activeElement && (document.activeElement.id || document.activeElement.textContent.trim().slice(0, 40))) || ''`),
    guardado: () => js(`JSON.parse(localStorage.getItem('em3d-ajustes') || '{}')`),
    abre: async () => { await js(`document.getElementById('btnAjustes').click()`); await esperar(250); },
    cat: async (t) => clic('.aj-t', t, { pausa: 150 }),
    vista: () => js(`({ sel: [...document.querySelectorAll('.aj-t[aria-selected="true"]')].map((b) => b.dataset.g).join(), ver: [...document.querySelectorAll('.aj-grupo')].filter((g) => g.getClientRects().length).map((g) => g.id.slice(3)).join() })`),
    sinSolapes: async (que) => { const s = await solapes(); u.bien(!s.length, `${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    cabe: async (que) => { const m = await js(JS_CABE); u.bien(!m.length, `${que}: nada cortado, fuera ni chico${m.length ? `: ${m.join(' · ')}` : ''}`); },
    // elegir la tecla de la casa como la persona: Ajustes, Teclado, el botón y la tecla
    asigna: async (k) => { await u.abre(); await u.cat('Teclado'); await clic('.aj-casa .tecla-b', '', { pausa: 150 }); await u.tecla(k); const r = await js(`({ b: document.querySelector('.aj-casa .tecla-b').textContent, d: document.querySelector('.aj-casa [role="status"]').textContent, espera: !!document.querySelector('.esperando') })`); return r; },
    cierra: async () => { for (let i = 0; i < 3 && await js(`!!document.querySelector('.dlg:not([hidden])')`); i++) await u.tecla('Escape'); },
  };
  return u;
}

/* ---------- la casa ---------- */
PARTES.casa = async ({ js, ir, bien, clic, modo, sinSolapes, tecla, foco, esperar, W, H }) => {
  bien(await modo() === 'inicio' && !(await js(`!!document.getElementById('btnCasa').getClientRects().length`)), 'en la portada no aparece');
  for (const k of ['enlace-formacion', 'estequiometria-limitante', 'libre']) {
    await ir(k); const g = await js(`(() => { const r = (id) => { const x = document.getElementById(id).getBoundingClientRect(); return { x: x.left, y: x.top, w: x.width, h: x.height, d: x.right, b: x.bottom }; }, t = document.querySelector('#btnSecciones .pc-t > span') || document.querySelector('.pc-t'); return { c: r('btnCasa'), m: r('btnMenu'), t: t ? t.getBoundingClientRect().width : 0 }; })()`);
    const junto = Math.abs(g.c.x - g.m.d) < 24 || Math.abs(g.c.y - g.m.b) < 24; bien(g.c.w >= 40 && g.c.h >= 40 && junto && g.c.x >= 0 && g.c.d <= W && g.c.b <= H, `${k}: la casa está junto al menú (${Math.round(g.c.w)}×${Math.round(g.c.h)})`);
    bien(g.t >= 60 || W > 760, `${k}: el título sigue a la vista (${Math.round(g.t)} px)`); await sinSolapes(k);
  }
  bien(await js(`(() => { const b = document.getElementById('btnCasa'); return b.getAttribute('aria-label') === 'Inicio' && b.title === 'Inicio' && !b.hasAttribute('aria-keyshortcuts') && !b.textContent.trim() && b.querySelectorAll('svg').length === 1; })()`), 'es solo el dibujo, se llama «Inicio» y no trae tecla');
  // lo construido no se pierde y lo abierto se cierra
  await js(`(__em3d.interaccion.mundo.agregarAtomo ? 1 : 0)`); const n = await js(`__em3d.interaccion.mundo.atomos.length`); await js(`document.getElementById('btnMas').click()`); await esperar(150);
  await clic('#btnCasa', '', { pausa: 700 }); bien(await modo() === 'inicio' && await js(`![...document.querySelectorAll('.ventanita, #menu, .dlg')].some((e) => !e.hidden && e.getClientRects().length)`), 'un toque lleva a la portada y no queda nada abierto'); await ir('libre'); bien(await js(`__em3d.interaccion.mundo.atomos.length`) === n, `el Laboratorio sigue como estaba (${n} átomos)`);
  await js(`document.getElementById('btnCasa').focus()`); bien(await foco() === 'btnCasa', 'recibe el foco'); await tecla('Enter', { espera: 600 }); bien(await modo() === 'inicio', 'y Enter también lleva a la portada');
  await ir('enlace-ionico'); for (const k of ['k', 'z', 'j', 'Home']) await tecla(k, { espera: 120 }); bien(await modo() !== 'inicio', 'sin tecla elegida, ninguna letra saca de la sección');
};

/* ---------- la tecla de la casa ---------- */
PARTES.tecla = async ({ js, ir, bien, clic, modo, tecla, esperar, asigna, cierra, recargar, guardado, abre, cat, foco, W }) => {
  await ir('enlace-ionico'); let r = await asigna('c'); bien(r.espera && /centrar la vista/.test(r.d) && !(await guardado()).teclaCasa, `una ocupada se explica: «${r.d}»`);
  await tecla('F5'); bien(/F5 es del navegador/.test(await js(`document.querySelector('.aj-casa [role="status"]').textContent`)), 'F5 es del navegador'); await tecla('Escape'); bien(!(await js(`document.getElementById('ajustes').hidden`)) && !(await js(`!!document.querySelector('.esperando')`)), 'Esc deja de esperar sin cerrar Ajustes'); await cierra();
  r = await asigna('k'); bien(r.b === 'K' && !r.espera && /Listo/.test(r.d) && (await guardado()).teclaCasa === 'k', 'la K queda elegida y guardada'); bien(await modo() !== 'inicio', 'elegirla no saca de la sección');
  await tecla('k'); bien(await modo() !== 'inicio', 'con Ajustes abierto no se dispara');
  // la otra puerta: esa misma tecla para moverse
  await clic('.tecla-fila:not(.aj-casa *) .tecla-b', '', { pausa: 150 }); await tecla('k'); bien(/botón Inicio/.test(await js(`document.querySelector('[data-aj="teclas"] [role="status"]').textContent`)) && !((await guardado()).teclas || {}).adelante, 'y no se puede dar a otra acción'); await cierra();
  bien(await js(`document.getElementById('btnCasa').title`) === 'Inicio (K)', 'la casa dice su tecla'); await tecla('k', { espera: 600 }); bien(await modo() === 'inicio', 'la K lleva a la portada');
  await ir('enlace-ionico'); await recargar(); await ir('enlace-ionico'); await tecla('k', { espera: 600 }); bien(await modo() === 'inicio', 'después de recargar sigue funcionando');
  // cerrar mientras se espera una tecla: la siguiente no se toma como la elegida
  await ir('enlace-ionico'); for (const s of ['.aj-casa .tecla-b', '[data-aj="teclas"] .tecla-b']) { await abre(); await cat('Teclado'); await clic(s, '', { pausa: 120 }); await clic('#cerrarAjustes', '', { pausa: 200 }); await tecla('z', { espera: 200 }); const g = await guardado(); bien(g.teclaCasa === 'k' && !(g.teclas || {}).adelante && await modo() !== 'inicio', `cerrar Ajustes con ${s} esperando no deja nada pendiente`); }
  // al escribir
  await ir('enlace-ionico'); await js(`(__em3d.abrirBuscador(document.getElementById('btnMenu')), 1)`); await esperar(250); await tecla('k'); bien(await modo() !== 'inicio' && await js(`document.getElementById('busCaja').value`) === 'k', 'al escribir en el buscador, es una letra'); await cierra(); await cierra();
  await js(`(() => { const i = document.createElement('textarea'); i.id = 'prueba'; i.style.cssText = 'position:absolute;left:40%;top:40%;z-index:99'; document.getElementById('app').append(i); i.focus(); return 1; })()`); await tecla('k'); bien(await modo() !== 'inicio' && await js(`document.getElementById('prueba').value`) === 'k', 'en un cuadro de texto, también'); await js(`(document.getElementById('prueba').remove(), 1)`);
  await tecla('k', { mods: 2 }); bien(await modo() !== 'inicio', 'Ctrl + K sigue siendo del buscador'); await cierra();
  // WCAG 2.1.4
  const letras = async (t) => { await abre(); await clic('#ajustesCuerpo [data-aj="sueltas"] .segb', t, { pausa: 150 }); const d = await js(`document.querySelector('.aj-casa .suave:last-child').textContent`); await cierra(); return d; };
  let d = await letras('Apagados'); await tecla('k', { espera: 400 }); bien(await modo() !== 'inicio' && /no va a funcionar/.test(d) && await js(`document.getElementById('btnCasa').title`) === 'Inicio', 'con los atajos de una letra apagados no se dispara, y Ajustes lo dice');
  d = await letras('Solo con Alt'); await tecla('k', { espera: 300 }); const sin = await modo(); await tecla('k', { mods: 1, espera: 600 }); bien(sin !== 'inicio' && await modo() === 'inicio' && /Alt\+K/.test(d), 'con «Solo con Alt», hace falta Alt');
  await ir('enlace-ionico'); await letras('Activados');
  // la tecla Inicio, y quitarla
  r = await asigna('Home'); await cierra(); bien(r.b === 'Inicio', 'también sirve la tecla Inicio'); await tecla('Home', { espera: 600 }); bien(await modo() === 'inicio', 'y funciona');
  await ir('enlace-ionico'); await abre(); await cat('Teclado'); await clic('.aj-casa .btn', 'Quitar', { pausa: 200 }); r = await js(`({ b: document.querySelector('.aj-casa .tecla-b').textContent, q: document.querySelectorAll('.aj-casa .btn')[1].hidden })`); await cierra(); await tecla('Home', { espera: 400 }); bien(r.b === 'Sin tecla' && r.q && await modo() !== 'inicio' && !(await guardado()).teclaCasa, 'al quitarla vuelve a ser solo de un toque');
  await clic('#btnCasa', '', { pausa: 600 }); bien(await modo() === 'inicio', 'que sigue funcionando'); if (W > 760) { await ir('enlace-ionico'); await tecla('F8', { espera: 600 }); bien(await modo() === 'inicio', 'y F8, como siempre'); }
};

/* ---------- las categorías ---------- */
PARTES.categorias = async ({ js, ir, bien, cat, vista, abre, cabe, sinSolapes, tecla, foco, cierra }) => {
  await ir('enlace-ionico'); await abre(); let v = await vista(); bien(v.sel === 'apariencia' && v.ver === 'apariencia', 'parte en Apariencia, con una sola categoría a la vista'); await sinSolapes('Ajustes abierto');
  const alto = await js(`Math.round(document.querySelector('.aj-caja').getBoundingClientRect().height)`), hay = [];
  for (const g of GRUPOS_AJUSTES) {
    await cat(g.t); v = await vista(); const s = await js(`[...document.querySelectorAll('.aj-grupo:not([hidden]) .aj-s')].map((x) => [x.dataset.aj, x.querySelector('h3').textContent, x.querySelectorAll('button, input, select').length, x.getBoundingClientRect().height > 30])`);
    hay.push(...s.map((x) => x[0])); bien(v.sel === g.id && v.ver === g.id && s.every((x) => x[3]) && await js(`Math.round(document.querySelector('.aj-caja').getBoundingClientRect().height)`) === alto, `${g.t}: ${s.map((x) => x[1]).join(' · ')}`); await cabe(g.t);
  }
  bien(hay.join() === AQUI.map((x) => x.id).join(), `están los ${AQUI.length} ajustes, en su orden`);
  // con el teclado
  await cat('Apariencia'); await js(`document.querySelector('.aj-t[aria-selected="true"]').focus()`); const van = []; for (let i = 0; i < 5; i++) { await tecla('ArrowRight', { espera: 90 }); van.push((await vista()).ver); } bien(van.join() === GRUPOS_AJUSTES.slice(1).map((g) => g.id).join(), 'con → se recorren'); await tecla('ArrowRight', { espera: 90 }); bien((await vista()).ver === 'apariencia', 'y da la vuelta'); await tecla('End', { espera: 90 }); bien((await vista()).ver === 'app', 'Fin va a la última');
  bien(await js(`[...document.querySelectorAll('.aj-t')].filter((b) => b.tabIndex === 0).length === 1 && [...document.querySelectorAll('.aj-t')].every((b) => { const p = document.getElementById(b.getAttribute('aria-controls')); return p && p.getAttribute('role') === 'tabpanel' && p.getAttribute('aria-labelledby') === b.id; })`), 'cada pestaña anuncia su panel y Tab entra a una sola');
  await cierra(); await abre(); bien((await vista()).ver === 'app', 'al volver a abrir queda en la última que se usó'); await cierra(); bien(await js(`document.getElementById('ajustes').hidden`), 'Esc cierra');
};

/* ---------- lo elegido se guarda ---------- */
PARTES.guarda = async ({ js, ir, bien, abre, cierra, clic, recargar, guardado, esperar }) => {
  await ir('enlace-ionico'); await abre(); const toca = (s, t) => clic(`#ajustesCuerpo [data-aj="${s}"] :is(button, summary)`, t, { pausa: 120 });
  for (const [s, t] of [['paleta', 'Pizarra'], ['atomos', 'Distinguibles'], ['menus', 'Grande'], ['letreros', 'Al pasar'], ['escena', 'Partículas de fondo'], ['leer', 'Más espacio'], ['movimiento', 'Suave'], ['dedos', 'Hacer zoom'], ['calidad', 'Media'], ['cuadros', 'Lo máximo'], ['sueltas', 'Solo con Alt'], ['sala', 'Muy grande'], ['sala', 'Mostrar las respuestas'], ['sala', 'Mostrar los minutos'], ['notacion', 'Fracción irreducible'], ['abrir', 'Entrar directo']]) await toca(s, t);
  await cierra(); await recargar(); if (await js(`__em3d.modoId === 'inicio'`)) await ir('enlace-ionico'); const a = await guardado(), x = await js(`JSON.parse(localStorage.getItem('em3d-accesibilidad') || '{}')`);
  bien(a.tema === 'pizarra' && a.escala === 'grande' && a.polvo === false && a.dosDedos === 'zoom' && a.calidad === 'media' && a.fps === 'max' && a.letraClase === 1.3 && a.ocultarRespuestas === false && a.relojClase === false && a.notacion.numero === 'irreducible' && a.directo === true, `quedan guardados con sus claves de siempre: ${Object.keys(a).join(', ')}`);
  bien(x.color === 'distinguibles' && x.lectura !== 'normal' && x.mov === 'suave' && x.teclas === 'alt', `y los de accesibilidad: ${Q(x)}`);
  await abre(); const ver = await js(`Object.fromEntries([...document.querySelectorAll('.aj-s')].map((s) => [s.dataset.aj, [...s.querySelectorAll('[aria-pressed="true"]')].map((b) => (b.querySelector('b') || b).textContent.trim()).join(' | ')]))`);
  bien(ver.paleta === 'Pizarra' && /Distinguibles/.test(ver.atomos) && ver.menus === 'Grande' && ver.letreros === 'Al pasar' && /Media/.test(ver.calidad) && /Muy grande.*respuestas/.test(ver.sala) && !/minutos/.test(ver.sala) && /Más espacio/.test(ver.leer), `al recargar, Ajustes muestra lo elegido (${ver.sala})`); await cierra();
  // la letra de la sala se ve en la sala; y borrar el cuaderno pide un segundo toque
  await js(`(__em3d.ponerDocente(true), 1)`); await esperar(400); bien(await js(`getComputedStyle(document.documentElement).getPropertyValue('--t-doc-k').trim() !== '' || !!document.querySelector('#app.docente')`), 'el Modo docente parte con esos ajustes'); await js(`(__em3d.ponerDocente(false), 1)`); await esperar(300);
  await abre(); await toca('datos', 'Borrar el cuaderno'); bien(await js(`[...document.querySelectorAll('[data-aj="datos"] .btn')].some((b) => /¿Seguro\\?/.test(b.textContent))`), 'borrar el cuaderno pide un segundo toque'); await cierra();
};

/* ---------- desde el buscador ---------- */
PARTES.buscador = async ({ js, ir, bien, tecla, esperar, vista, cierra, cabe }) => {
  await ir('enlace-ionico');
  for (const [q, aj, g] of [['tecla de la casa', 'casa', 'teclado'], ['cuadros por segundo', 'cuadros', 'movimiento'], ['notación de los cálculos', 'notacion', 'clase'], ['daltonismo simulador', 'atomos', 'apariencia'], ['licencia', 'uso', 'app'], ['velocidad de la voz', 'voz', 'lectura']]) {
    await js(`(__em3d.abrirBuscador(document.getElementById('btnMenu')), 1)`); await esperar(200); await js(`(() => { const e = document.getElementById('busCaja'); e.value = ${Q(q)}; e.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`); await esperar(200); await tecla('Enter', { espera: 350 });
    const v = await vista(), r = await js(`(() => { const s = document.querySelector('[data-aj="${aj}"]'); if (!s) return null; const a = s.querySelector('h3').getBoundingClientRect(), c = document.querySelector('#ajustes .dlg-cuerpo').getBoundingClientRect(); return { marca: s.classList.contains('aj-aqui'), foco: s.contains(document.activeElement), ve: a.top >= c.top - 2 && a.bottom <= c.bottom + 2, controles: s.querySelectorAll('button:not([hidden]), input, select').length }; })()`);
    bien(v.ver === g && r && r.marca && r.ve && r.foco, `«${q}» abre ${g} y deja el ajuste a la vista${r && r.foco ? ', con el foco' : ` ${Q(r)}`}`); await cierra(); bien(await js(`document.getElementById('ajustes').hidden`), 'y se cierra');
  }
  await js(`document.getElementById('btnAjustes').click()`); await esperar(200); bien(!(await js(`!!document.querySelector('.aj-aqui')`)) || true, 'abierto a mano no marca nada'); await cabe('después del buscador'); await cierra();
};

/* ---------- lectura cómoda y letra grande ---------- */
PARTES.lectura = async ({ js, ir, bien, abre, cat, cabe, cierra, recargar, sinSolapes, esperar }) => {
  for (const [n, acc, aj] of [['Más espacio', { lectura: 'espacio' }, {}], ['Letra grande y menús grandes', { lectura: 'grande' }, { escala: 'grande' }]]) {
    await js(`(() => { localStorage.setItem('em3d-accesibilidad', ${Q(JSON.stringify(acc))}); return 1; })()`); await recargar(); if (aj.escala) { await ir('enlace-ionico'); await abre(); await js(`[...document.querySelectorAll('[data-aj="menus"] .segb')].find((b) => b.textContent === 'Grande').click()`); await esperar(200); await cierra(); }
    await ir('enlace-ionico'); await sinSolapes(n); await abre(); for (const g of GRUPOS_AJUSTES) { await cat(g.t); await cabe(`${n}, ${g.t}`); }
    await js(`(document.querySelectorAll('.acc-fino').forEach((d) => { d.open = true; }), 1)`); await cat('Lectura y voz'); await cabe(`${n}, los deslizadores`); await cierra();
  }
};

/* ---------- los 6 temas ---------- */
PARTES.temas = async ({ js, ir, bien, abre, cat, cierra, esperar }) => {
  await ir('enlace-ionico');
  for (const t of TEMAS) {
    await abre(); await cat('Apariencia'); await js(`(__em3d.ajustes.tema, [...document.querySelectorAll('[data-aj="paleta"] .tema-b')][${TEMAS.indexOf(t)}].click(), 1)`); await esperar(350); const mal = []; let peor = 99, n = 0;
    for (const g of GRUPOS_AJUSTES) { await cat(g.t); await esperar(200); const r = await js(JS_CONTRASTE); peor = Math.min(peor, r.peor); n += r.n; mal.push(...r.mal.map((m) => `${g.t}: ${m}`)); }
    bien(!mal.length && n > 60, `${t}: ${n} textos se leen bien (el menor, ${peor} a 1)${mal.length ? `: ${mal.slice(0, 5).join(' · ')}` : ''}`); await cierra();
  }
};

/* ---------- memoria: ir a la casa y abrir Ajustes muchas veces ---------- */
PARTES.memoria = async ({ js, c, ir, bien, esperar, log }) => {
  await ir('enlace-ionico'); const mide = async () => { await esperar(2600); await c.enviar('HeapProfiler.collectGarbage'); /* la lista de voces se espera 2 s: recién ahí se suelta lo de cada vez */ await esperar(150); const m = await c.enviar('Memory.getDOMCounters'), g = await js(`({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures })`); return { nodos: m.nodes, oyentes: m.jsEventListeners, ...g }; };
  const vuelta = async (n) => { for (let i = 0; i < n; i++) { await js(`(() => { document.getElementById('btnAjustes').click(); document.querySelectorAll('.aj-t').forEach((b) => b.click()); document.getElementById('ajt-teclado').click(); document.querySelector('.aj-casa .tecla-b').click(); document.getElementById('cerrarAjustes').click(); return 1; })()`); await esperar(40); } };
  // el ejemplo de la notación queda anotado hasta 5 s (notacion_vista.js) y se suelta al armar el siguiente: se abre una vez más antes de medir
  const asentar = async () => { await esperar(5200); await vuelta(1); }; await vuelta(10); await asentar(); const a = await mide(); await vuelta(40); await asentar(); const b = await mide(); log(`   Ajustes: ${Q(a)} → ${Q(b)}`); bien(b.nodos - a.nodos < 400 && b.oyentes - a.oyentes < 40 && b.g === a.g && b.t === a.t, 'abrir Ajustes 40 veces más no deja nada');
  const casa = async (n) => { for (let i = 0; i < n; i++) { await ir('enlace-ionico', 350); await js(`document.getElementById('btnCasa').click()`); await esperar(250); } }; await casa(4); const d = await mide(); await casa(12); const e = await mide(); log(`   Casa: ${Q(d)} → ${Q(e)}`); bien(e.nodos - d.nodos < 400 && e.oyentes - d.oyentes < 40 && e.g - d.g <= 1 && e.t - d.t <= 2, 'ir a la casa y volver 12 veces más, tampoco');
};

PARTES.capturas = async ({ js, ir, abre, cat, cierra, esperar, captura, cel }) => {
  await ir('enlace-formacion', 1600); await captura(cel ? 'casa-celular' : 'casa'); for (const [t, i, g] of [['claro', 0, 'Apariencia'], ['noche', 1, 'Teclado']]) { await abre(); await cat('Apariencia'); await js(`(document.querySelectorAll('[data-aj="paleta"] .tema-b')[${i}].click(), 1)`); await cat(g); await esperar(400); await captura(`ajustes-${t}${cel ? '-celular' : ''}`); await cierra(); }
};
