// «Más información» del mapa de Chile (1.6.0): el botón al final de «Leer», la ventana de cada región, sus fuentes, la voz, la lectura
// cómoda, los 6 temas y la memoria.
//
//   REG=abrir,leer,teclado,voz,buscar,lectura,temas node tools/probar-clics.mjs --guion=region --tamanos=1920x1080,1366x768,390x844,844x390 --salida=reg
//   a pedido: REG=memoria · REG=capturas --salida=mapa-leer-mas
const PARTES = {}, A_PEDIDO = ['memoria', 'capturas'], Q = JSON.stringify;
const TECLA = { Escape: 27, Enter: 13, Tab: 9, PageDown: 34, PageUp: 33 }, TEMAS = ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo'];
const VISIBLE = '.dlg:not([hidden]) .dlg-caja';

export async function correr(h) {
  const pedidas = (process.env.REG || '').split(',').filter(Boolean), [W, H] = h.tam, u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`region:${n}`); await u.limpio(); const antes = h.errores.length;
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520 });
    u.bien(h.errores.length === antes, `${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  }
  await u.limpio();
}

// texto cortado, o fuera de su ventana o de la pantalla
const JS_CABE = `(() => {
  const mal = [];
  for (const e of document.querySelectorAll('#regionHoy, .reg-mas')) if (/\\bnull\\b|undefined|\\[object|\\bNaN\\b/.test(e.textContent)) mal.push('texto de programación a la vista');
  for (const R0 of document.querySelectorAll('${VISIBLE}')) {
    const R = R0.getBoundingClientRect(); if (!R.width) continue;
    if (R.left < -1 || R.right > innerWidth + 1 || R.top < -1 || R.bottom > innerHeight + 1) mal.push('fuera de la pantalla: ' + (R0.id || R0.className));
    for (const e of R0.querySelectorAll('*')) {
      const r = e.getBoundingClientRect(); if (!r.width || e.matches('option, optgroup, textarea, input') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
      if (r.left < R.left - 1 || r.right > R.right + 1) mal.push('se sale: ' + e.textContent.trim().slice(0, 40));
      const s = getComputedStyle(e); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && s.display !== 'inline' && s.textOverflow !== 'ellipsis') mal.push('cortado: ' + e.textContent.trim().slice(0, 40));
    }
  }
  return [...new Set(mal)].slice(0, 6);
})()`;
const JS_CONTRASTE = `(() => {
  const lz = document.createElement('canvas'); lz.width = lz.height = 1; const x = lz.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const fondo = (e) => { const pila = []; for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > 0) { pila.push(c); if (c[3] > .995) break; } } let f = [255, 255, 255]; for (const c of pila.reverse()) f = f.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); return f; };
  const mal = []; let peor = 99, n = 0;
  for (const e of document.querySelectorAll('#regionHoy *, .reg-mas *')) {
    if (!e.getClientRects().length || ![...e.childNodes].some((t) => t.nodeType === 3 && t.data.trim()) || e.matches('option, optgroup') || e.closest(':disabled')) continue;
    const f = fondo(e), t = rgb(getComputedStyle(e).color), a = t.slice(0, 3).map((v, i) => v * t[3] + f[i] * (1 - t[3])), [p, q] = [lum(a), lum(f)].sort((m, k) => k - m), k = (p + .05) / (q + .05); n++;
    peor = Math.min(peor, k); if (k < 4.5) mal.push(k.toFixed(2) + ' ' + e.textContent.trim().slice(0, 30));
  }
  return { n, peor: +peor.toFixed(2), mal: mal.slice(0, 5) };
})()`;

function utiles(h, medida) {
  const { js, c, esperar, comprobar, solapes, clic } = h;
  const u = {
    medida, ir: (k, pausa = 900) => h.ir(k, pausa), bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    tecla: async (key, { espera = 200, mods = 0 } = {}) => {
      const suelta = [...key].length === 1, b = { key, code: suelta ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0), modifiers: mods }, escribe = suelta || key === 'Enter';
      await c.enviar('Input.dispatchKeyEvent', { type: escribe ? 'keyDown' : 'rawKeyDown', ...b, ...(escribe ? { text: key === 'Enter' ? '\r' : key } : {}) }); await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(espera);
    },
    limpio: async () => { await js(`(() => { ['accesibilidad', 'ajustes', 'curso', 'lab', 'sonido', 'letreros', 'notas-docente', 'preset', 'preguntas', 'ruta-oa', 'secuencia', 'ultimo'].forEach((k) => localStorage.removeItem('em3d-' + k)); history.replaceState(null, '', location.pathname); if (window.__em3d) __em3d.ajustes.docente = false; })()`); await u.recargar(); },
    recargar: async () => { await h.abrirPagina(); await esperar(250); },
    sinSolapes: async (que) => { const s = await solapes(); u.bien(!s.length, `${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    cabe: async (que) => { const m = await js(JS_CABE); u.bien(!m.length, `${que}: nada cortado ni fuera${m.length ? `: ${m.join(' · ')}` : ''}`); },
    ve: (sel) => js(`[...document.querySelectorAll(${Q(sel)})].some((e) => e.getClientRects().length > 0)`), txt: (sel) => js(`(document.querySelector(${Q(sel)}) || {}).textContent || ''`),
    toca: async (sel, pausa = 200) => { const si = await js(`(() => { const e = document.querySelector(${Q(sel)}); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; })()`); if (!si) u.bien(false, `no está ${sel}`); await esperar(pausa); },
  };
  return u;
}

const REGION = { 1: 'Tarapacá', 2: 'Antofagasta', 6: 'O’Higgins' }, BOTON = (cod) => `.reg-mas [data-region="${cod}"]`, HOY = '#regionHoy:not([hidden])';
// la sección con un recurso puesto y «Leer» abierto completo
const entra = async ({ ir, js, esperar, c }, id = 'cobre') => { await ir('vida-recursos', 1300); void c; await js(`(__em3d.panelEn('completo'), 1)`); await esperar(300); for (let i = 0; i < 4 && await js(`__em3d.extra.vida.recurso()`) !== id; i++) { await js(`(document.querySelector('.carrusel [aria-label*="iguiente"]').click(), 1)`); await esperar(350); } return js(`__em3d.extra.vida.recurso()`); };
const botones = (js) => js(`[...document.querySelectorAll('.reg-mas button')].map((b) => +b.dataset.region).join()`);

/* ---------- el botón, al final del texto que ya estaba ---------- */
PARTES.abrir = async (u) => {
  const { js, bien, clic, ve, txt, cabe, sinSolapes, captura, medida, toca, esperar } = u;
  for (const [id, cods] of [['cobre', '2,6'], ['litio', '2'], ['salitre', '1'], ['yodo', '1,2']]) {
    bien(await entra(u, id) === id && await botones(js) === cods, `${id}: un botón por cada región pintada (${await botones(js)})`);
    bien(await js(`__em3d.extra.vida.pintadas().slice().sort((a, b) => a - b).join()`) === cods, `${id}: son las regiones pintadas del mapa`);
    bien(await js(`(() => { const p = [...document.querySelectorAll('#panelCuerpo .ptxt')].find((e) => /Dónde:/.test(e.textContent)), m = document.querySelector('.reg-mas'); return !!p && /Para qué:.*Cuidado:/s.test(p.textContent) && !!(p.compareDocumentPosition(m) & 4); })()`), `${id}: el texto de siempre sigue completo, y el botón va después`);
  }
  await entra(u, 'cobre'); await js(`(document.querySelector('.reg-mas').scrollIntoView({ block: 'center' }), 1)`); await esperar(200); await sinSolapes('el panel con sus botones'); await captura(`panel_${medida}`);
  await clic(BOTON(6)); await esperar(200); bien(await ve(HOY) && (await txt('#regionHoy h2')) === 'O’Higgins hoy', 'abre su región'); await cabe('la ventana'); await sinSolapes('la ventana'); await captura(`region_${medida}`);
  await clic('#regionHoy .dlg-x'); bien(!(await ve(HOY)) && await js(`document.activeElement.matches('.reg-mas [data-region="6"]')`), 'al cerrar, vuelve a su botón'); void toca;
};

/* ---------- las tres regiones enteras ---------- */
PARTES.leer = async (u) => {
  const { js, bien, clic, cabe, sinSolapes, esperar, txt, ve, ir } = u; await entra(u, 'cobre'); await js(`(document.querySelector('.reg-mas').scrollIntoView({ block: 'center' }), 1)`); await clic(BOTON(2));
  for (const cod of [1, 6, 2]) {
    await clic(`#regionHoy .segb[data-v="${cod}"]`); await esperar(150); const r = await js(`(() => { const c = document.querySelector('#regionHoy .reg-cont'); return { p: c.querySelectorAll('.reg-p:not(.reg-q)').length, q: c.querySelectorAll('.reg-q').length, de: [...c.querySelectorAll('.reg-p .reg-de')].every((e) => /^Basado en: .+\\)\\.$/.test(e.textContent)), f: c.querySelectorAll('.reg-fuentes li').length, i: c.querySelectorAll('.reg-fuentes i').length, h: [...c.querySelectorAll('h3')].map((e) => e.textContent).join('|'), arriba: document.querySelector('#regionHoy .dlg-cuerpo').scrollTop, carga: c.querySelectorAll('img, iframe, a[href], link, script').length }; })()`);
    bien((await txt('#regionHoy h2')) === `${REGION[cod]} hoy` && r.p >= 4 && r.q === 3 && r.de && r.f >= 3 && r.i >= r.f && r.h === 'Qué pasa en la región|¿Qué hacer con esta información?|Fuentes' && r.arriba === 0 && !r.carga, `${REGION[cod]}: ${r.p} temas, ${r.q} preguntas y ${r.f} fuentes`);
    // se recorre entera: nada cortado ni hacia el lado
    const d = await js(`(() => { const c = document.querySelector('#regionHoy .dlg-cuerpo'); return { lado: c.scrollWidth - c.clientWidth, alto: c.scrollHeight, ve: c.clientHeight }; })()`); bien(d.lado <= 1 && d.ve > 120, `${REGION[cod]}: se desplaza solo hacia abajo (${d.ve} de ${d.alto} px a la vista)`);
    for (const k of [0, 0.35, 0.7, 1]) { await js(`(() => { const c = document.querySelector('#regionHoy .dlg-cuerpo'); c.scrollTop = c.scrollHeight * ${k}; })()`); await esperar(60); await cabe(`${REGION[cod]}, al ${k * 100} %`); } await sinSolapes(`${REGION[cod]}, al final`);
    const chica = await js(`Math.min(...[...document.querySelectorAll('#regionHoy .reg-cont *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize)))`); bien(chica >= 12, `${REGION[cod]}: la letra más chica mide ${chica} px`);
  }
  // los botones que llevan al modelo
  await js(`(document.querySelector('#regionHoy .reg-ir').scrollIntoView({ block: 'center' }), 1)`); await clic('#regionHoy .reg-ir'); await esperar(900); bien(!(await ve(HOY)) && await js(`__em3d.modoId`) === 'entorno', 'desde Antofagasta se va al litio');
  await entra(u, 'cobre'); await js(`(__em3d.leerRegion(6), document.querySelector('#regionHoy .reg-ir').scrollIntoView({ block: 'center' }), 1)`); await clic('#regionHoy .reg-ir'); await esperar(1500); bien(await js(`__em3d.modoId`) === 'libre' && await js(`__em3d.interaccion.mundo.atomos.filter((a) => a.s === 'S').length`) === 1, 'desde O’Higgins se ve el SO₂ en 3D'); void ir;
};

/* ---------- teclado ---------- */
PARTES.teclado = async (u) => {
  const { js, bien, tecla, ve, txt } = u; await entra(u, 'yodo'); await js(`(document.querySelector('${BOTON(1)}').focus(), 1)`); await tecla('Enter', { espera: 400 }); bien(await ve(HOY) && (await txt('#regionHoy h2')) === 'Tarapacá hoy', 'con Enter se abre');
  const visto = new Set(); for (let i = 0; i < 14; i++) { visto.add(await js(`(() => { const e = document.activeElement; return e.closest('#regionHoy') ? (e.className || e.tagName) + (e.dataset.v || '') : 'fuera'; })()`)); await tecla('Tab', { espera: 30 }); } bien(!visto.has('fuera') && [...visto].some((x) => x.startsWith('segb')) && [...visto].some((x) => x.includes('reg-cont')) && [...visto].some((x) => x.includes('voz-ir')), `el foco recorre la ventana y no se escapa (${visto.size} paradas)`);
  await tecla('Escape', { espera: 300 }); bien(!(await ve(HOY)) && await js(`document.activeElement.matches('${BOTON(1)}')`), 'Escape la cierra y vuelve al botón');
  bien(await js(`(() => { const e = document.getElementById('regionHoy'); return e.getAttribute('role') === 'dialog' && e.getAttribute('aria-label') === 'Tarapacá hoy'; })()`), 'los lectores de pantalla la nombran');
};

/* ---------- la voz lee el texto y no las referencias ---------- */
PARTES.voz = async (u) => {
  const { js, bien, clic, esperar, ve } = u; await js(`(() => { window.__dice = []; const v = [{ name: 'Prueba', lang: 'es-CL', voiceURI: 'p', localService: true, default: true }]; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => v, speak: (u) => { __dice.push(u.text); setTimeout(() => { u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), window.__dura || 45); }, 1); }, cancel() {}, pause() {}, resume() {}, paused: false, addEventListener() {}, removeEventListener() {} } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; })()`);
  await entra(u, 'cobre'); await js(`(__em3d.leerRegion(6), 1)`); await esperar(200); await clic('#regionHoy .voz-ir'); await esperar(300); bien(await ve('#regionHoy .voz'), 'aparece la barra de la voz'); await u.cabe('con la barra de la voz'); await esperar(4500); const d = (await js('__dice')).join(' ');
  bien(d.includes('Sewell') && /capturar/.test(d) && !/https|Basado en|codelco\.com|doi/i.test(d), `lee los temas y las preguntas, no las direcciones (${d.length} letras)`);
  await js(`(window.__dura = 1500, __em3d.leerRegion(1), 1)`); await esperar(150); await clic('#regionHoy .voz-ir'); await esperar(300); /* frases de un largo real: la lectura va moviendo el texto */ await clic('#regionHoy .segb[data-v="2"]'); await esperar(200); const n = await js('__dice.length'); await esperar(400); bien(await js('__dice.length') === n && !(await js('__em3d.voz.activa()')), 'al cambiar de región se calla'); await clic('#regionHoy .dlg-x');
};

/* ---------- desde el buscador ---------- */
PARTES.buscar = async (u) => {
  const { js, bien, ir, ve, txt, esperar, tecla } = u; await ir('enlace-ionico', 900);
  for (const [q, n] of [['salar del huasco', 'Tarapacá hoy'], ['flamencos', 'Antofagasta hoy'], ['sewell', 'O’Higgins hoy']]) { await js(`(__em3d.buscador.abrir(__em3d.buscador.entradas().find((e) => e.t === ${Q(n)})), 1)`); await esperar(250); bien(await ve(HOY) && (await txt('#regionHoy h2')) === n && await js(`__em3d.modoId`) === 'enlace', `«${q}» lleva a ${n} sin salir de la sección`); await tecla('Escape'); }
};

/* ---------- lectura cómoda y los 6 temas ---------- */
PARTES.lectura = async (u) => {
  const { js, bien, recargar, cabe, sinSolapes, captura, medida, esperar } = u;
  for (const l of ['comoda', 'espacio', 'grande']) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, lectura: ${Q(l)} }))`); await recargar(); await entra(u, 'cobre'); await sinSolapes(`${l}, el panel`); await js(`(__em3d.leerRegion(2), 1)`); await esperar(250);
    for (const k of [0, 0.5, 1]) { await js(`(() => { const c = document.querySelector('#regionHoy .dlg-cuerpo'); c.scrollTop = c.scrollHeight * ${k}; })()`); await cabe(`${l}, al ${k * 100} %`); } await sinSolapes(`${l}, la ventana`); if (l === 'espacio') await captura(`lectura-${l}_${medida}`);
    const f = await js(`(() => { const s = getComputedStyle(document.querySelector('#regionHoy .reg-p p')); return [s.fontFamily.includes('Atkinson'), parseFloat(s.fontSize), s.lineHeight]; })()`); bien(f[1] > 15 && (l === 'comoda' || f[0]), `${l}: la ventana usa la letra elegida (${f.join(', ')})`);
  }
};
PARTES.temas = async (u) => {
  const { js, bien, recargar, esperar, captura, medida } = u;
  for (const t of TEMAS) { await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: ${Q(t)} }))`); await recargar(); await entra(u, 'cobre'); await js(`(__em3d.leerRegion(2), 1)`); await esperar(300); const r = await js(JS_CONTRASTE); bien(r.n > 40 && !r.mal.length, `tema ${t}: todo se lee (${r.n} textos, mínimo ${r.peor}:1)${r.mal.length ? `: ${r.mal.join(' | ')}` : ''}`); if (t === 'noche') await captura(`noche_${medida}`); }
};

/* ---------- a pedido ---------- */
PARTES.memoria = async (u) => {
  const { js, bien, esperar, c } = u, medir = async () => { for (let i = 0; i < 3; i++) { await c.enviar('HeapProfiler.collectGarbage'); await esperar(300); } const m = await js(`({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures })`), d = await c.enviar('Memory.getDOMCounters'); return { ...m, n: d.nodes, o: d.jsEventListeners }; };
  await entra(u, 'cobre'); await esperar(800); const uso = (n) => js(`(async () => { for (let i = 0; i < ${n}; i++) { __em3d.leerRegion([1, 2, 6][i % 3]); document.querySelector('#regionHoy .segb[data-v="' + [2, 6, 1][i % 3] + '"]').click(); await new Promise(requestAnimationFrame); document.querySelector('#regionHoy .dlg-x').click(); } })()`), m = []; await uso(15); for (let i = 0; i < 4; i++) { m.push(await medir()); if (i < 3) await uso(30); }
  const s = (k) => m.at(-1)[k] - Math.min(...m.slice(0, -1).map((x) => x[k])); bien(s('g') <= 0 && s('t') <= 0 && s('n') < 500 && s('o') < 70, `90 veces abrir y cambiar de región no se acumulan (nodos ${m.map((x) => x.n).join(' → ')}; oyentes ${m.map((x) => x.o).join(' → ')})`);
};
PARTES.capturas = async (u) => {
  const { js, esperar, captura, medida, recargar } = u; await entra(u, 'cobre'); await js(`(document.querySelector('.reg-mas').scrollIntoView({ block: 'center' }), 1)`); await esperar(1200); await captura(`mapa-boton_${medida}`); await js(`(__em3d.leerRegion(2), 1)`); await esperar(400); await captura(`antofagasta_${medida}`);
  await js(`(() => { const c = document.querySelector('#regionHoy .dlg-cuerpo'); c.scrollTop = c.scrollHeight; })()`); await esperar(200); await captura(`fuentes_${medida}`); await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: 'noche' }))`); await recargar(); await entra(u, 'yodo'); await js(`(__em3d.leerRegion(1), (() => { const q = document.querySelectorAll('#regionHoy h3')[1]; q.scrollIntoView(); })(), 1)`); await esperar(400); await captura(`preguntas-noche_${medida}`);
};
