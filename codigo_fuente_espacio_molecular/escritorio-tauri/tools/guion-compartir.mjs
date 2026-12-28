// «Compartir esta vista» (1.5.0, bloque E): el QR se lee desde la pantalla, el enlace vuelve a la misma escena y uno dañado no rompe nada.
//
//   COM=ventana,lectura,enlaces,grupos node tools/probar-clics.mjs --guion=compartir --tamanos=1920x1080,1366x768,390x844,844x390 --salida=com
//   COM=vuelta node tools/probar-clics.mjs --guion=compartir --tamanos=1366x768 --salida=com                       20 escenas, con imagen
//   COM=todas COM_PARTE=1/6 node tools/probar-clics.mjs --guion=compartir --tamanos=1366x768 --salida=com          las 90 secciones, por partes
//   COM=celular (solo en 1366x768): lo que se comparte en el PC, abierto en un celular de pie y acostado
//   COM=laboratorio,labbordes node tools/probar-clics.mjs --guion=compartir --tamanos=1366x768,390x844 --salida=bloque-e-libre   lo armado a mano viaja (1.6.0)
//   COM=memoria · COM=capturas                                                                                    una pasada cada una
import fs from 'node:fs';
import path from 'node:path';
import { SECCIONES, parteDe } from './edge.mjs';
import { leer } from '../../tools/lector_qr.mjs';

const PARTES = {}, A_PEDIDO = ['todas', 'vuelta', 'celular', 'laboratorio', 'labbordes', 'memoria', 'capturas'], SITIO = 'https://antonnio999.github.io/Espacio-Molecular-3D/';
const TECLA = { Escape: 27, Enter: 13, Tab: 9 };

export async function correr(h) {
  const pedidas = (process.env.COM || '').split(',').filter(Boolean), [W, H] = h.tam, u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`compartir:${n}`);
    await u.limpio();
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520, pie: W <= 760, acostado: H <= 520 });
  }
  await u.limpio();
}

// una foto chica de la escena, en grises, sin la interfaz
const JS_FOTO = `(() => { const a = __em3d, r = a.renderer, c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * r.domElement.height / r.domElement.width); const x = c.getContext('2d', { willReadFrequently: true }); r.setClearColor(0xffffff, 1); r.render(a.scene, a.camera); x.drawImage(r.domElement, 0, 0, c.width, c.height); r.setClearColor(0, 0); a.despertar(); const d = x.getImageData(0, 0, c.width, c.height).data, l = []; for (let i = 0; i < d.length; i += 4) l.push((d[i] * 2 + d[i + 1] * 5 + d[i + 2]) >> 3); return l; })()`;
// Cuánto se diferencian dos fotos de 320 de ancho, en %. La app pone el modelo al centro de lo que dejan libre los recuadros, y ese centro puede
// cambiar si había un cartel o un gráfico a la vista: se busca primero el corrimiento con que calzan mejor y se informa. Ya corrida, un punto calza si
// coincide con el suyo o con un vecino (el corrimiento casi nunca es de píxeles enteros)
function distinto(a, b, tope = 44) {
  const W = 320, H = a.length / W; if (a.length !== b.length) return { d: 100, dx: 0, dy: 0 };
  const calza = (v, i) => Math.abs(v - b[i]) <= 24, medir = (dx, dy, salto, vecinos) => { let n = 0, de = 0; for (let y = Math.max(0, dy); y < H + Math.min(0, dy); y += salto) for (let x = Math.max(0, dx); x < W + Math.min(0, dx); x += salto) { de++; const v = a[(y - dy) * W + x - dx], i = y * W + x; if (!calza(v, i) && !(vecinos && [-1, 1, -W, W].some((k) => calza(v, i + k)))) n++; } return 100 * n / de; };
  let m = { d: medir(0, 0, 1), dx: 0, dy: 0 }; if (m.d < 2) return m;
  const l = []; for (let dy = -tope; dy <= tope; dy++) for (let dx = -tope; dx <= tope; dx++) l.push([medir(dx, dy, 2), dx, dy]);
  for (const [, dx, dy] of l.sort((p, q) => p[0] - q[0]).slice(0, 12)) { const d = medir(dx, dy, 1, true); if (d < m.d) m = { d, dx, dy }; }
  return m;
}
const GIRA_SOLA = ['tabla-historia', 'enlace-octeto']; // el cilindro de Chancourtois y los electrones dan vueltas por su cuenta: no hay dos fotos iguales
const JS_CAMARA = `(() => { const a = __em3d; return { p: a.camera.position.toArray(), t: a.controls.target.toArray(), l: a.camera.position.distanceTo(a.controls.target), gira: !!a.controls.autoRotate }; })()`;
// con «Girar sola» (Redes cristalinas) la cámara da vueltas mientras tanto: se comparan la distancia y la altura
const lejosDe = (a, b) => (a.gira && b.gira ? (Math.abs(a.l - b.l) + Math.abs(a.p[1] - b.p[1])) / a.l : Math.hypot(...a.p.map((x, i) => x - b.p[i])) / a.l + Math.hypot(...a.t.map((x, i) => x - b.t[i])) / a.l);

function utiles(h, medida) {
  const { js, c, esperar, comprobar, solapes } = h;
  const u = {
    medida,
    tecla: async (key, { espera = 200 } = {}) => {
      const suelta = [...key].length === 1, code = suelta ? `Key${key.toUpperCase()}` : key, b = { key, code, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0) };
      await c.enviar('Input.dispatchKeyEvent', { type: suelta || key === 'Enter' ? 'keyDown' : 'rawKeyDown', ...b, ...(suelta || key === 'Enter' ? { text: key === 'Enter' ? '\r' : key } : {}) });
      await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(espera);
    },
    bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    limpio: async () => { await js(`(() => { ['em3d-accesibilidad', 'em3d-ajustes', 'em3d-curso', 'em3d-sonido', 'em3d-letreros'].forEach((k) => localStorage.removeItem(k)); history.replaceState(null, '', location.pathname); })()`); await h.abrirPagina(); await esperar(300); },
    sinSolapes: async (que) => { const s = await solapes(); comprobar(!s.length, `${medida}: ${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    quieta: async (tope = 2600) => { const fin = Date.now() + tope; while (Date.now() < fin && await js(`!!__em3d.viajando || !__em3d.vista.casa`)) await esperar(50); },
    estado: () => js(`__em3d.estado.leer()`),
    // el QR que se ve, leído de los píxeles de la pantalla (una captura de verdad, no del dibujo)
    leerPantalla: async (sel) => {
      const r = await js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(), n = +document.querySelector(${JSON.stringify(sel)}).getAttribute('viewBox').split(' ')[2]; return { x: r.left, y: r.top, w: r.width, h: r.height, n }; })()`);
      const k = 2, { data } = await c.enviar('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: k } });
      const m = await js(`(async () => { const i = new Image(); i.src = 'data:image/png;base64,${data}'; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data, n = ${r.n}, l = [];
        for (let f = 0; f < n; f++) { let s = ''; for (let q = 0; q < n; q++) { const px = Math.floor((q + 0.5) * c.width / n), py = Math.floor((f + 0.5) * c.height / n), o = (py * c.width + px) * 4, v = (d[o] + d[o + 1] + d[o + 2]) / 3; s += v < 40 ? '1' : v > 215 ? '0' : '?'; } l.push(s); } return l; })()`);
      const N = r.n - 8, borde = m.every((f, y) => [...f].every((v, x) => (x >= 4 && y >= 4 && x < r.n - 4 && y < r.n - 4) || v === '0'));
      return { ...leer((x, y) => m[y + 4][x + 4] === '1', N), borde, raro: m.join('').includes('?'), px: r.w / r.n, lado: r.w, N };
    },
    // toca algo de cada tipo, como haría la persona
    revolver: () => js(`(async () => {
      const a = __em3d, hecho = [], pausa = (n) => new Promise((k) => setTimeout(k, n)), NO = '#arribaIzq, #menu, #secciones, #pie, .doc-ui, .itr-ui, .dlg, .preguntas-caja, .preg, .hoja-x, .an-x, .cr-rejilla, .reproductor, #btnFigura, [data-personal]';
      const ver = (e) => { if (e.disabled || e.closest(NO)) return false; for (let n = e; n && n.id !== 'app'; n = n.parentElement) if ((n.hidden && !n.matches('.ventanita, #barra, .psec')) || n.style.display === 'none') return false; return true; };
      if (a.carrusel && a.carrusel.items.length > 1) { a.carrusel.paso(1); hecho.push('ejemplo'); await pausa(500); }
      const b = [...document.querySelectorAll('#app .interr, #app [role="switch"], #app .segb[aria-pressed="false"]')].filter(ver); if (b[0]) { b[0].click(); hecho.push('botón ' + b[0].textContent.trim().slice(0, 20)); await pausa(350); }
      const s = [...document.querySelectorAll('#app select')].filter(ver)[0]; if (s && s.options.length > 1) { s.selectedIndex = (s.selectedIndex + 1) % s.options.length; s.dispatchEvent(new Event('change', { bubbles: true })); hecho.push('lista'); await pausa(350); }
      const p = [...document.querySelectorAll('#app input[type=range]')].filter(ver)[0]; if (p) { const q = +p.min || 0, m = p.max === '' ? 100 : +p.max; p.value = q + (m - q) * 0.7; for (const e of ['input', 'change']) p.dispatchEvent(new Event(e, { bubbles: true })); hecho.push('perilla'); await pausa(350); }
      const r = document.querySelector('#app .reproductor'); if (r && r.fijar && r.cuantos()) { r.ir(Math.min(1, r.cuantos() - 1)); hecho.push('paso'); await pausa(200); }
      return hecho; })()`),
    girar: () => js(`(() => { const a = __em3d; if (!a.controls.enabled && a.controls.enabled !== undefined) return false; a.girarVista(1, 0.4); return true; })()`),
    abrirEnlace: async (url) => { await js(`history.replaceState(null, '', location.pathname + ${JSON.stringify(url.slice(url.indexOf('#')))})`); await c.enviar('Page.reload'); await esperar(600); for (let i = 0; i < 100 && !(await js(`!!(window.__em3d && __em3d.compartir && __em3d.modoId && !document.getElementById('carga'))`).catch(() => false)); i++) await esperar(60); await esperar(1200); await u.quieta(); await esperar(250); },
  };
  return u;
}

/* ---------- la ventana: se abre con Q, cabe, se maneja con el teclado y copia ---------- */
PARTES.ventana = async ({ js, ir, esperar, bien, tecla, cel, acostado, sinSolapes, abrirPagina, captura, medida, docente, H }) => {
  await ir('enlace-ionico'); await js(`document.activeElement.blur()`); await tecla('q');
  const e = await js(`(() => { const d = document.getElementById('compartir'), r = d.querySelector('.dlg-caja').getBoundingClientRect(), q = d.querySelector('svg.qr').getBoundingClientRect(), bs = [...d.querySelectorAll('.btn, .segb')].filter((b) => b.getClientRects().length), cu = d.querySelector('.dlg-cuerpo'), da = d.querySelector('.cmp-datos').getBoundingClientRect(), v = [...d.querySelectorAll('.dlg-cuerpo *')].filter((x) => x.getClientRects().length && [...x.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((x) => parseFloat(getComputedStyle(x).fontSize));
    return { abierto: !d.hidden, foco: document.activeElement.textContent, r: [r.left, r.top, r.right, r.bottom].map(Math.round), fuera: r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1, qr: q.width, alto: Math.min(...bs.map((b) => b.getBoundingClientRect().height)), corta: bs.some((b) => b.scrollWidth > b.clientWidth + 1), lado: cu.scrollWidth - cu.clientWidth, alLado: da.left >= q.right - 1, enlace: document.getElementById('cmpEnlace').value, letra: Math.min(...v), btn: bs.map((b) => b.textContent) }; })()`);
  bien(e.abierto && e.foco === 'Copiar enlace', `la Q la abre y el foco queda en «${e.foco}»`);
  bien(!e.fuera && e.lado <= 1 && !e.corta && e.alto >= (cel ? 40 : 32) && e.letra >= 12, `cabe entera (${JSON.stringify({ r: e.r, alto: e.alto, letra: e.letra, corta: e.corta, lado: e.lado })})`);
  bien(e.qr >= (acostado ? 190 : cel ? 240 : 300), `el código mide ${Math.round(e.qr)} px`); if (acostado || !cel) bien(e.alLado, 'el código a la izquierda y los botones a la derecha');
  bien(e.enlace === `${SITIO}#enlace-ionico`, `sin cambios, el enlace es el corto de siempre: ${e.enlace}`);
  await sinSolapes('ventana abierta'); if (process.env.COM_FOTO) await captura(`com_ventana_${medida}`);
  // copiar: con portapapeles, con el respaldo y sin ninguno de los dos
  const copiar = async (antes) => { await js(`${antes}; [...document.querySelectorAll('#compartir .btn')].find((b) => b.textContent === 'Copiar enlace').click()`); await esperar(180); return js(`({ nota: document.querySelector('.cmp-nota').textContent, dio: window.__copia, sel: document.activeElement.id })`); };
  let r = await copiar(`window.__copia = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copia = t; } } })`); bien(r.dio === e.enlace && /copiado/i.test(r.nota), `copia y lo dice: «${r.nota}»`);
  r = await copiar(`window.__copia = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('no'); } } }); document.execCommand = () => { window.__copia = document.activeElement.value; return true; }`); bien(r.dio === e.enlace && /copiado/i.test(r.nota), 'sin permiso para el portapapeles usa el respaldo');
  r = await copiar(`window.__copia = ''; document.execCommand = () => false`); bien(/No se pudo/.test(r.nota) && r.sel === 'cmpEnlace', 'y si nada funciona, deja el enlace marcado y explica cómo');
  bien(await js(`document.querySelector('.cmp-nota').getAttribute('aria-live')`) === 'polite', 'el resultado se anuncia');
  await tecla('q'); bien(await js(`!document.getElementById('compartir').hidden`), 'con el foco en la casilla, la Q no la cierra');
  await tecla('Escape'); bien(await js(`document.getElementById('compartir').hidden`), 'Escape la cierra');
  await js(`document.getElementById('btnCompartir').click()`); await esperar(200); bien(await js(`!document.getElementById('compartir').hidden`), 'el botón de «Más» también la abre');
  await js(`document.querySelector('#compartir .btn.primario').focus()`); await tecla('q'); bien(await js(`document.getElementById('compartir').hidden`), 'otra Q la cierra');
  // pantalla completa
  await tecla('q'); await js(`[...document.querySelectorAll('#compartir .btn')].find((b) => /Ampliar/.test(b.textContent)).click()`); await esperar(250);
  const g = await js(`(() => { const q = document.querySelector('#compartirGrande svg.qr').getBoundingClientRect(), t = document.querySelector('.cmpg-txt').getBoundingClientRect(); return { lado: q.width, dentro: q.left >= 0 && q.top >= 0 && q.right <= innerWidth + 1 && q.bottom <= innerHeight + 1 && t.bottom <= innerHeight + 1 && t.right <= innerWidth + 1, pisa: !(t.top >= q.bottom - 1 || t.left >= q.right - 1), fondo: getComputedStyle(document.getElementById('compartirGrande')).backgroundColor }; })()`);
  bien(g.dentro && !g.pisa && g.lado >= (cel ? 0.8 * Math.min(H, 390) : 0.78 * H), `ampliado mide ${Math.round(g.lado)} px y cabe con su texto`); bien(/255, 255, 255/.test(g.fondo), 'sobre blanco');
  if (process.env.COM_FOTO) await captura(`com_grande_${medida}`); await tecla('Escape');
  // en la sala se abre grande de una vez
  await docente(true); await js(`document.activeElement.blur()`); await tecla('q'); bien(await js(`!!document.getElementById('compartirGrande') && !document.getElementById('compartirGrande').hidden`), 'en Modo docente se abre grande'); await tecla('Escape'); await docente(false);
  // atajos de una letra apagados
  await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, teclas: 'no' }))`); await abrirPagina(); await esperar(300); await ir('enlace-ionico', 600); await js(`document.activeElement.blur()`); await tecla('q'); bien(!(await js(`!!document.querySelector('#compartir:not([hidden])')`)), 'con los atajos de una letra apagados, la Q no hace nada');
};

/* ---------- el QR se lee desde los píxeles de la pantalla, en los 6 temas ---------- */
PARTES.lectura = async ({ js, ir, esperar, bien, tecla, abrirPagina, leerPantalla, revolver, girar, quieta }) => {
  for (const t of ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo']) {
    await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ v: 2, tema: '${t}' }))`); await abrirPagina(); await esperar(200); await ir('sustancias-alotropos', 900);
    await revolver(); await quieta(); await girar(); await esperar(700); await js(`document.activeElement.blur()`); await tecla('q');
    const url = await js(`document.getElementById('cmpEnlace').value`), r = await leerPantalla('#compartir svg.qr');
    bien(r.texto === url && !r.malos && r.borde && !r.raro, `tema ${t}: se lee (${r.N} cuadros de ${r.px.toFixed(1)} px, ${url.length} caracteres)${r.texto === url ? '' : ` ${JSON.stringify(r)}`}`);
    await js(`[...document.querySelectorAll('#compartir .btn')].find((b) => /Ampliar/.test(b.textContent)).click()`); await esperar(200);
    const g = await leerPantalla('#compartirGrande svg.qr'); bien(g.texto === url && g.borde && !g.raro, `tema ${t}: ampliado también (${g.px.toFixed(1)} px por cuadro)`); await tecla('Escape');
  }
};

/* ---------- enlaces de afuera: antiguos, dañados, pegados y con la app abierta ---------- */
PARTES.enlaces = async ({ js, ir, esperar, bien, tecla, abrirEnlace, quieta }) => {
  const donde = () => js(`__em3d.modoId + (__em3d.subId ? '-' + __em3d.subId : '')`), avisos = () => js(`[...document.querySelectorAll('.aviso, #anuncio, [role="status"]')].filter((x) => x.checkVisibility()).map((x) => x.textContent).join(' ')`);
  await abrirEnlace('#sustancias-zoom'); bien(await donde() === 'sustancias-zoom', 'un enlace antiguo sigue abriendo');
  await abrirEnlace('#nada-de-nada'); bien(await donde() === 'inicio', 'uno que no existe abre la portada');
  await abrirEnlace('#e1.enlace-ionico.AAAA'); bien(await donde() === 'enlace-ionico' && /incompleto/.test(await avisos()), 'uno dañado abre la sección y avisa');
  await abrirEnlace('#e1.enlace-ionico.<img src=x onerror=window.__malo=1>'); bien(await donde() === 'enlace-ionico' && !(await js(`window.__malo`)), 'uno con código adentro no ejecuta nada');
  await js(`location.hash = '#enlace-metalico'`); await esperar(900); bien(await donde() === 'enlace-metalico', 'pegar otro con la app abierta también sirve');
  await js(`location.hash = '#cualquier-cosa'`); await esperar(400); bien(await donde() === 'enlace-metalico', 'y uno malo no mueve nada');
  // letreros prestados: no cambian lo que eligió quien abre
  await ir('enlace-ionico'); await js(`__em3d.ponerLetreros('ninguno')`); const u = await js(`__em3d.compartir.url()`); await js(`__em3d.ponerLetreros('todos')`);
  await abrirEnlace(u); bien(await js(`__em3d.letreros.nivel`) === 'ninguno' && await js(`localStorage.getItem('em3d-letreros')`) !== '"ninguno"', 'trae los letreros de quien comparte, sin guardarlos'); await ir('enlace-metalico'); bien(await js(`__em3d.letreros.nivel`) === 'todos', 'y al cambiar de sección vuelven los propios');
  // «Abrir un enlace que me dieron»
  await js(`document.activeElement.blur()`); await tecla('q'); await js(`document.querySelector('.cmp-pegar').open = true; document.getElementById('cmpPegar').value = 'hola'; document.getElementById('cmpPegar').focus()`); await tecla('Enter');
  bien(/no es un enlace/.test(await js(`document.querySelector('.cmp-nota').textContent`)), 'un texto cualquiera se rechaza con su explicación');
  await js(`document.getElementById('cmpPegar').value = '  ${SITIO}#vida-carbono '`); await tecla('Enter', { espera: 900 }); await quieta(); bien(await donde() === 'vida-carbono' && await js(`document.getElementById('compartir').hidden`), 'y uno bueno abre su vista');
  // desde la portada no hay nada que compartir
  await js(`__em3d.irModo('inicio')`); await esperar(400); await js(`document.activeElement.blur()`); await tecla('q'); bien(!(await js(`!!document.querySelector('#compartir:not([hidden])')`)), 'en la portada no se abre');
};

/* ---------- un ejemplo por grupo ---------- */
PARTES.grupos = async ({ js, ir, esperar, bien, tecla, leerPantalla, cel, captura, medida, sinSolapes }) => {
  await ir('enlace-ionico'); await js(`document.activeElement.blur()`); await tecla('q'); await js(`[...document.querySelectorAll('#compartir .btn')].find((b) => /por grupo/.test(b.textContent)).click()`); await esperar(250);
  const m = await js(`(() => { const d = document.getElementById('compartir'), c = d.querySelector('.dlg-caja').getBoundingClientRect(), cu = d.querySelector('.dlg-cuerpo'); return { n: d.querySelectorAll('.cmp-ficha').length, hay: __em3d.carrusel.items.length, fuera: c.left < 0 || c.top < 0 || c.right > innerWidth + 1 || c.bottom > innerHeight + 1, lado: cu.scrollWidth - cu.clientWidth, foco: document.activeElement.textContent }; })()`);
  bien(m.n === Math.min(6, m.hay) && !m.fuera && m.lado <= 1, `${m.n} códigos y cabe (${JSON.stringify(m)})`); await sinSolapes('grupos'); if (process.env.COM_FOTO) await captura(`com_grupos_${medida}`);
  if (!cel) { const l = []; for (let i = 1; i <= m.n; i++) { await js(`document.querySelector('.cmp-ficha:nth-child(${i})').scrollIntoView({ block: 'center' })`); l.push((await leerPantalla(`.cmp-ficha:nth-child(${i}) svg.qr`)).texto); } bien(new Set(l).size === m.n && l.every((x) => x && x.startsWith(`${SITIO}#`)), `los ${m.n} se leen y son distintos`); }
  await js(`document.querySelector('.cmp-chips .chip[aria-pressed="true"]').click()`); await esperar(120); bien(await js(`document.querySelectorAll('.cmp-ficha').length`) === m.n - 1, 'se puede quitar uno');
  await js(`window.print = () => { window.__hoja = { hay: !!document.getElementById('hojaImprimir'), w: document.querySelector('#hojaImprimir img').naturalWidth }; }; [...document.querySelectorAll('.cmp-grupos .btn')].find((b) => b.textContent === 'Imprimir').click()`); await esperar(500);
  const p = await js(`window.__hoja`); bien(p && p.hay && p.w === 1240, 'la hoja para imprimir se arma'); await js(`window.dispatchEvent(new Event('afterprint'))`); bien(!(await js(`document.getElementById('hojaImprimir')`)), 'y después se retira');
};

/* ---------- ida y vuelta: 20 escenas, comparando la imagen ---------- */
const VEINTE = ['enlace-ionico', 'enlace-covalente', 'enlace-metalico', 'enlace-redes', 'enlace-octeto', 'sustancias-alotropos', 'sustancias-clasificar', 'fuerzas-geometria', 'fuerzas-polaridad', 'tabla-tabla3d', 'tabla-propiedades', 'tabla-historia', 'atomo-isotopos', 'vida-tierra', 'vida-carbono', 'modelos-bohr', 'modelos-cuatro', 'nomenclatura-estados', 'estequiometria-molar', 'generacion-matriz'];
PARTES.vuelta = async ({ js, ir, esperar, bien, revolver, girar, quieta, estado, abrirEnlace, captura }) => {
  await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, calma: true }))`); // lo que se mueve solo no deja comparar
  for (const s of process.env.COM_SOLO ? process.env.COM_SOLO.split(',') : parteDe(VEINTE, process.env.COM_PARTE || '')) {
    await h_abrir(js, esperar); await ir(s, 900); await quieta(); const hecho = await revolver(); await quieta(); await girar(); await esperar(900); await quieta();
    const e1 = await estado(), url = await js(`__em3d.compartir.url()`), c1 = await js(JS_CAMARA), f1 = await js(JS_FOTO);
    if (process.env.COM_FOTO) await captura(`vuelta_${s}_antes`);
    await abrirEnlace(url); if (process.env.COM_FOTO) await captura(`vuelta_${s}_despues`); const e2 = await estado(), c2 = await js(JS_CAMARA), f2 = await js(JS_FOTO), m = distinto(f1, f2), d = m.d, l = lejosDe(c1, c2);
    // hay escenas con piezas al azar (los 100 átomos, los núcleos): el mismo enlace abierto dos veces tampoco da la misma imagen
    let propia = 0; if (d >= 2) { await abrirEnlace(url); propia = distinto(f2, await js(JS_FOTO)).d; }
    bien(JSON.stringify(sinCamara(e1)) === JSON.stringify(sinCamara(e2)) && l < 0.01 && (d < 2 || propia > d * 0.6 || GIRA_SOLA.includes(s)), `${s}: ${hecho.join(', ')} · ${url.length} caracteres · cámara a ${(100 * l).toFixed(2)} % · imagen ${d.toFixed(2)} % distinta${m.dx || m.dy ? `, corrida ${m.dx * 4},${m.dy * 4} px` : ''}${propia ? ` (abierto dos veces: ${propia.toFixed(2)} %)` : ''}${JSON.stringify(sinCamara(e1)) === JSON.stringify(sinCamara(e2)) ? '' : `\n     fue ${JSON.stringify(e1)}\n     es  ${JSON.stringify(e2)}`}`);
  }
};
const h_abrir = async (js, esperar) => { await js(`history.replaceState(null, '', location.pathname)`); await esperar(10); };
const orden = (l) => [...(l || [])].sort((a, b) => a[1] - b[1]).map(([q, k, v]) => [q, k, typeof v === 'number' ? +v.toFixed(3) : v]);
const sinCamara = (e) => ({ ejemplo: e.ejemplo, paso: e.paso && { n: e.paso.n, t: +e.paso.t.toFixed(1) }, controles: orden(e.controles), letreros: e.letreros, sinNombres: e.sinNombres, camara: !!e.camara });

/* ---------- las 90 secciones: lo que se cambió vuelve ---------- */
PARTES.todas = async ({ js, ir, bien, revolver, quieta, girar, estado, abrirEnlace, esperar }) => {
  const lista = process.env.COM_SOLO ? process.env.COM_SOLO.split(',') : parteDe(SECCIONES.filter((s) => !s.startsWith('inicio')), process.env.COM_PARTE || '');
  for (const s of lista) {
    await h_abrir(js, esperar); await ir(s, 700); await quieta(1500); const hecho = await revolver(); await quieta(1500); await girar(); await esperar(400); await quieta(900);
    const donde = () => js(`__em3d.modoId + (__em3d.subId ? '-' + __em3d.subId : '')`), en = await donde(); // en «entorno», pasar de ejemplo es pasar de sección
    const e1 = await estado(), url = await js(`__em3d.compartir.url()`), c1 = await js(JS_CAMARA); await abrirEnlace(url);
    const e2 = await estado(), c2 = await js(JS_CAMARA), a = JSON.stringify(sinCamara(e1)), b = JSON.stringify(sinCamara(e2)), l = lejosDe(c1, c2);
    bien(a === b && l < 0.02 && await donde() === en, `${s}: ${hecho.join(', ') || 'solo la cámara'} · ${url.length} caracteres · cámara a ${(100 * l).toFixed(2)} %${a === b ? '' : `\n     fue ${a}\n     es  ${b}`}`);
  }
};

/* ---------- del PC al celular: la misma escena, igual de cerca respecto del encuadre de esa pantalla ---------- */
PARTES.celular = async ({ js, c, ir, esperar, bien, revolver, quieta, girar, estado, abrirEnlace, captura, W, H }) => {
  const pantalla = (w, h_) => c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h_, deviceScaleFactor: 1, mobile: false });
  for (const s of ['enlace-ionico', 'tabla-tabla3d', 'vida-tierra', 'fuerzas-geometria', 'modelos-bohr']) {
    await pantalla(W, H); await h_abrir(js, esperar); await ir(s, 900); await quieta(); await revolver(); await quieta(); await girar(); await esperar(700);
    const e1 = await estado(), url = await js(`__em3d.compartir.url()`);
    for (const [w, h_] of [[390, 844], [844, 390]]) {
      await pantalla(w, h_); await abrirEnlace(url); await captura(`celular_${s}_${w}x${h_}`);
      const e2 = await estado(), r = e2.camara && e1.camara ? e2.camara.razon / e1.camara.razon : 0;
      bien(JSON.stringify(sinCamara(e1)) === JSON.stringify(sinCamara(e2)) && Math.abs(r - 1) < 0.04, `${s} en ${w}×${h_}: mismos controles y ${r.toFixed(2)} veces la cercanía${JSON.stringify(sinCamara(e1)) === JSON.stringify(sinCamara(e2)) ? '' : `\n     fue ${JSON.stringify(sinCamara(e1))}\n     es  ${JSON.stringify(sinCamara(e2))}`}`);
    }
  }
  await pantalla(W, H);
};

/* ---------- el Laboratorio (1.6.0): lo que se arma a mano viaja en el QR ---------- */
const JS_ARMADO = `(() => { const m = __em3d.extra.mundoLab; if (!m || !m.atomos.length) return { n: 0, comps: [] }; m.compDe(m.atomos[0]);
  return { n: m.atomos.length, rep: m.rep, ver: { ...m.ver }, quieto: m.comps.every((c) => c.dormido || !m.ver.auto), atomos: m.atomos.map((a) => ({ s: a.s, p: a.p.toArray(), q: a.q })), enlaces: m.enlaces.map((e) => [m.atomos.indexOf(e.a), m.atomos.indexOf(e.b), e.o, e.t]),
    comps: m.comps.map((c) => { const i = m.infoComp(c); return [i.formulaVis, i.nombre, i.geometria || '', JSON.stringify(i.enlaces), i.incompleta, i.polar].join(' · '); }).sort() }; })()`;
// la distancia más grande entre cada átomo y el que ocupa su lugar, o el motivo por el que no es lo mismo
function compararArmado(a, b) {
  if (a.n !== b.n || JSON.stringify(a.comps) !== JSON.stringify(b.comps)) return { mal: `${JSON.stringify(a.comps)} ≠ ${JSON.stringify(b.comps)}` };
  const libres = new Set(b.atomos.keys()), par = []; let lejos = 0;
  for (const x of a.atomos) { let m = -1, dm = 99; for (const j of libres) { const y = b.atomos[j], d = Math.hypot(...x.p.map((v, c) => v - y.p[c])); if (y.s === x.s && y.q === x.q && d < dm) { dm = d; m = j; } } if (m < 0) return { mal: `falta un ${x.s}` }; libres.delete(m); par.push(m); lejos = Math.max(lejos, dm); }
  const clave = (i, j, o, t) => `${Math.min(i, j)}-${Math.max(i, j)} ${o}${t}`, B = b.enlaces.map((e) => clave(...e)).sort().join(), A = a.enlaces.map(([i, j, o, t]) => clave(par[i], par[j], o, t)).sort().join();
  return A === B ? { lejos } : { mal: `enlaces ${A} ≠ ${B}` };
}
function utilesLab(h) {
  const { js, c, esperar, clic, clicEn, panel, ir, tecla, arrastrar, abrirPagina, quieta } = h;
  const l = {
    armado: () => js(JS_ARMADO),
    asentado: async () => { for (let i = 0; i < 60 && !(await js(JS_ARMADO)).quieto; i++) await esperar(80); await quieta(); await esperar(250); },
    // sin nada guardado, como un celular que abre la app por primera vez
    deCero: async () => { await js(`__em3d.irModo('inicio')`); await esperar(150); await js(`(() => { ['em3d-lab', 'em3d-ajustes', 'em3d-accesibilidad', 'em3d-letreros'].forEach((k) => localStorage.removeItem(k)); history.replaceState(null, '', location.pathname); })()`); await abrirPagina(); await esperar(300); },
    vaciar: async () => { await ir('libre', 900); await panel('abierto'); await clic('#lib-cuerpo, .tabs button', 'Acciones'); await clic('#lib-cuerpo .btn', 'Limpiar todo'); await clic('.tabs button', 'Elementos'); },
    // toca los elementos en la tabla, uno tras otro, como la persona: cada uno se une al átomo elegido
    // (en el celular la ficha del átomo ocupa el lugar de la tabla: se cierra y se vuelve a abrir «Leer» cada vez)
    elementos: async (...s) => { for (const e of s) { if (h.pie) { await l.sinFicha(); await panel('abierto'); } await clic(`#lib-cuerpo .pal-b[data-s="${e}"]`, '', { pausa: 500 }); } },
    sinFicha: async () => { await js(`document.querySelector('#ficha:not([hidden]) .hoja-x, #ficha:not([hidden]) button[aria-label^="Cerrar"]')?.click()`); await esperar(150); },
    // con «Enlazar», un toque en medio de un enlace lo hace doble
    masOrden: async (k) => { const p = await js(`(() => { const a = __em3d, e = a.extra.mundoLab.enlaces[${k}], v = e.a.p.clone().add(e.b.p).multiplyScalar(0.5).project(a.camera), r = a.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; })()`); await clicEn(...p); await esperar(500); },
    mover: async () => { const [x, y] = h.pie ? [60, 520] : [430, 560]; await arrastrar([x, y], [x + 95, y - 60]); await js(`document.getElementById('btnAcercar').click()`); await quieta(); await esperar(300); },
    foto: async (quien) => { const { data } = await c.enviar('Page.captureScreenshot', { format: 'png' }); l.fotos[quien] = data; }, fotos: {},
    // la original y la que salió del QR, una al lado de la otra
    comparativa: async (nombre, titulos) => { const { antes, despues } = l.fotos; const d = await js(`(async () => { const l = []; for (const t of ${JSON.stringify([antes, despues])}) { const i = new Image(); i.src = 'data:image/png;base64,' + t; await i.decode(); l.push(i); } const c = document.createElement('canvas'), g = 16, y = 44; c.width = l[0].width * 2 + g; c.height = l[0].height + y; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#17202E'; x.font = '800 ${h.pie ? 17 : 24}px Nunito, sans-serif'; x.textBaseline = 'middle'; ${JSON.stringify(titulos)}.forEach((t, k) => { x.fillText(t, k * (l[0].width + g) + 12, y / 2); x.drawImage(l[k], k * (l[0].width + g), y); }); return c.toDataURL('image/png').split(',')[1]; })()`);
      fs.writeFileSync(path.join(import.meta.dirname, '..', 'verificacion', (process.argv.find((a) => a.startsWith('--salida=')) || '--salida=compartir').slice(9), `${nombre}.png`), Buffer.from(d, 'base64')); },
  };
  return l;
}
const errorDeCamara = (a, b) => `cámara a ${(100 * lejosDe(a, b)).toFixed(2)} %`;

PARTES.laboratorio = async (h) => {
  const { js, c, esperar, bien, tecla, clic, panel, leerPantalla, abrirEnlace, quieta, sinSolapes, medida, pie, errores, W, H } = h, l = utilesLab(h), antesErr = errores.length;
  const ventana = () => js(`({ abre: document.querySelector('.cmp-abre').textContent, dir: document.querySelector('.cmp-dir').textContent, url: document.getElementById('cmpEnlace').value })`);
  const casos = [
    { k: 'agua', formula: /H₂O|H2O/, n: 3, tope: 41, arma: () => l.elementos('O', 'H', 'H') },
    { k: 'co2', formula: /CO₂|CO2/, n: 3, tope: 41, arma: async () => { await l.elementos('C', 'O', 'O'); await l.sinFicha(); await panel('plegado'); await l.asentado(); await clic('#barra .herr', 'Enlazar'); await l.masOrden(0); await l.masOrden(1); } },
  ];
  for (const x of casos) {
    await l.deCero(); await l.vaciar(); bien((await l.armado()).n === 0, `${x.k}: parte con el espacio vacío`);
    await x.arma(); await l.sinFicha(); await panel('plegado'); await l.asentado(); await l.mover();
    const a = await l.armado(); bien(a.n === x.n && a.comps.length === 1 && x.formula.test(a.comps[0]) && !/true · /.test(a.comps[0]), `${x.k}: armada a mano (${a.comps.join(' | ')})`);
    if (x.k === 'co2') bien(a.enlaces.every((e) => e[2] === 2), 'co2: con sus dos enlaces dobles');
    const cam = await js(JS_CAMARA), f1 = await js(JS_FOTO); await js(`document.activeElement.blur()`); await h.mouseFuera(); await esperar(200); await l.foto('antes'); await tecla('q');
    const v = await ventana(), q = await leerPantalla('#compartir svg.qr');
    bien(q.texto === v.url && !q.malos && q.borde && !q.raro, `${x.k}: el código se lee desde la pantalla`);
    bien(q.N <= x.tope && q.px >= (pie ? 5 : 6), `${x.k}: código liviano: versión ${(q.N - 17) / 4} (${q.N} × ${q.N} cuadros de ${q.px.toFixed(1)} px), enlace de ${v.url.length} caracteres`);
    bien(/los 3 átomos que hay en el espacio y la cámara/.test(v.abre) && /Lleva lo que hay armado/.test(v.dir) && !/armado a mano/.test(v.dir) && !/control/.test(v.abre), `${x.k}: la ventana dice lo que va: «${v.abre} ${v.dir}»`);
    await sinSolapes(`${x.k}, ventana abierta`); if (process.env.COM_FOTO) await h.captura(`lab_ventana_${x.k}_${medida}`); await tecla('Escape');
    // en otro equipo: sin nada guardado, desde la dirección que trae el QR
    await l.deCero(); await abrirEnlace(q.texto); await l.asentado(); const b = await l.armado(), r = compararArmado(a, b), cam2 = await js(JS_CAMARA), f2 = await js(JS_FOTO), d = distinto(f1, f2);
    bien(!r.mal && r.lejos < 0.016, `${x.k}: vuelve igual desde el QR: ${b.comps.join(' | ')}${r.mal ? ` ${r.mal}` : `, cada átomo a menos de ${r.lejos.toFixed(3)} Å`}`);
    bien(lejosDe(cam, cam2) < 0.01 && d.d < 2, `${x.k}: mismo ángulo: ${errorDeCamara(cam, cam2)}, imagen ${d.d.toFixed(2)} % distinta`);
    bien(await js(`__em3d.modoId`) === 'libre' && !(await js(`__em3d.ganchos.armado.prestado()`)), `${x.k}: en un equipo nuevo queda como propia`); await sinSolapes(`${x.k} restaurada`);
    await h.mouseFuera(); await esperar(200); await l.foto('despues'); await l.comparativa(`comparativa_${x.k}_${medida}`, ['Armada a mano', 'Abierta desde el código QR']);
    await tecla('q'); bien((await ventana()).url === q.texto, `${x.k}: compartirla otra vez da el mismo enlace`); await tecla('Escape');
  }
  // en Modo docente se abre grande y también se lee
  await h.docente(true); await js(`document.activeElement.blur()`); await tecla('q'); await esperar(200); const g = await leerPantalla('#compartirGrande svg.qr'); bien(/#e1\.libre\./.test(g.texto || '') && g.borde && !g.raro, `en Modo docente, grande: ${g.px.toFixed(1)} px por cuadro`); await tecla('Escape'); await h.docente(false);
  // del computador al celular: igual de cerca respecto del encuadre de esa pantalla
  if (!pie) {
    await abrirEnlace((await js(`__em3d.compartir.url()`))); await l.asentado(); const e1 = await js(`__em3d.estado.leer()`), url = await js(`__em3d.compartir.url()`), a = await l.armado(); await l.deCero();
    await c.enviar('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false }); await abrirEnlace(url); await l.asentado();
    const e2 = await js(`__em3d.estado.leer()`), r = compararArmado(a, await l.armado()); bien(!r.mal && Math.abs(e2.camara.razon / e1.camara.razon - 1) < 0.04 && Math.abs(e2.camara.giro - e1.camara.giro) < 0.01, `del computador al celular: lo mismo, a ${(e2.camara.razon / e1.camara.razon).toFixed(2)} veces la cercanía${r.mal || ''}`);
    if (process.env.COM_FOTO) await h.captura('lab_en_celular'); await c.enviar('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false }); await esperar(300);
  }
  bien(errores.length === antesErr, `sin errores de consola${errores.length > antesErr ? `: ${errores.slice(antesErr).join(' | ')}` : ''}`);
};

/* ---------- el Laboratorio: enlaces viejos, dañados y enormes; lo propio no se pierde; nada queda en la memoria ---------- */
PARTES.labbordes = async (h) => {
  const { js, c, ir, esperar, bien, tecla, abrirEnlace, quieta, sinSolapes, medida, errores } = h, l = utilesLab(h), antesErr = errores.length;
  const avisos = () => js(`[...document.querySelectorAll('.nota-estado, .aviso, #anuncio, [role="status"]')].filter((x) => x.checkVisibility()).map((x) => x.textContent).join(' ')`), guardado = () => js(`localStorage.getItem('em3d-lab')`);
  const arma = (k) => js(`(() => { const m = __em3d.extra.mundoLab; m.guardar(); m.limpiar(); m.agregarMolecula('${k}'); __em3d.encuadrar(m.caja()); })()`);
  const VIEJO = '#e1.libre.-J2SunjOj-IPJsV45HDI';
  // el enlace de verdad de la 1.5.0
  await l.deCero(); await abrirEnlace(VIEJO); let a = await l.armado(); const v = await js(`(() => { const e = __em3d.estado.leerEnlace('${VIEJO}'), k = __em3d.camera.position, t = __em3d.controls.target, d = k.clone().sub(t), c = e.estado.camara; return { sec: __em3d.modoId, inc: e.incompleto, giro: Math.abs(Math.atan2(d.x, d.z) - (c.giro > Math.PI ? c.giro - 2 * Math.PI : c.giro)), alto: Math.abs(Math.acos(d.y / d.length()) - c.alto), mira: Math.hypot(t.x - c.mira[0], t.y - c.mira[1], t.z - c.mira[2]), forma: Math.abs(Math.log2(innerWidth / innerHeight / c.forma)) < 0.06, lejos: d.length() / c.lejos }; })()`);
  bien(v.sec === 'libre' && !v.inc && v.giro < 0.003 && v.alto < 0.003 && v.mira < 0.01 && (!v.forma || Math.abs(v.lejos - 1) < 0.003) && a.n === 15 && !/incompleto/.test(await avisos()), `el enlace de la 1.5.0 abre con su cámara (${JSON.stringify(v)}) y la escena de siempre`);
  // lo propio no se pierde
  await l.deCero(); await ir('libre', 700); await arma('ch4'); const agua = await js(`__em3d.compartir.url()`); await arma('nh3'); await l.asentado(); const mio = await l.armado(); await js(`__em3d.irModo('inicio')`); await esperar(200); const antes = await guardado();
  await js(`history.replaceState(null, '', location.pathname)`); await abrirEnlace(agua); bien(/CH₄|CH4/.test((await l.armado()).comps[0]) && await js(`__em3d.ganchos.armado.prestado()`) && /vuelve al salir/.test(await avisos()), 'con algo propio guardado, muestra lo compartido y avisa que lo propio vuelve'); await sinSolapes('con el aviso');
  await esperar(4600); bien(await guardado() === antes, 'y no pisa lo guardado');
  await js(`(() => { const m = __em3d.extra.mundoLab; m.guardar(); m.agregarAtomo('Na', m.atomos[0].p.clone().addScalar(3)); })()`); await ir('enlace-ionico', 500); await ir('libre', 900);
  a = await l.armado(); bien(!compararArmado(mio, a).mal && /Volvió lo que usted tenía/.test(await avisos()), `al salir y volver está lo propio: ${a.comps.join(' | ')}`);
  await js(`__em3d.extra.mundoLab.deshacer()`); a = await l.armado(); bien(a.n === 6, `y con «Deshacer» se recupera lo que cambió en lo compartido: ${a.comps.join(' | ')}`);
  // otra representación, geometría libre
  await l.deCero(); await ir('libre', 700); await arma('etanol'); await js(`(() => { const a = __em3d, m = a.extra.mundoLab; document.querySelector('.geo-flotante .interr').click(); [...document.querySelectorAll('.tabs button')].find((b) => b.textContent === 'Vista').click(); [...document.querySelectorAll('#lib-cuerpo .segb')].find((b) => b.textContent === 'Lewis 3D').click(); [...document.querySelectorAll('#lib-cuerpo .interr')].find((b) => /Nombres/.test(b.textContent)).click(); m.atomos[3].p.x -= 0.8; })()`); await esperar(300);
  const e = await js(`__em3d.estado.leer()`), u = await js(`__em3d.compartir.url()`), x = await l.armado(); await l.deCero(); await abrirEnlace(u); await esperar(800); a = await l.armado(); const r = compararArmado(x, a);
  bien(!e.controles.length && !r.mal && r.lejos < 0.016 && a.rep === 'lewis' && a.ver.nombres && !a.ver.auto && await js(`document.querySelector('.geo-flotante .interr').getAttribute('aria-pressed')`) === 'false', `Lewis 3D, nombres y geometría libre con un átomo corrido vuelven igual (${u.length} caracteres)${r.mal || ''}`);
  // vacío
  await js(`(() => { const m = __em3d.extra.mundoLab; m.guardar(); m.limpiar(); })()`); await ir('enlace-ionico', 300); await ir('libre', 900); bien(await js(`__em3d.compartir.url()`) === `${SITIO}#libre`, 'con el espacio vacío, el enlace corto de siempre'); await tecla('q'); bien(/armado a mano/.test(await js(`document.querySelector('.cmp-dir').textContent`)), 'y la ventana no promete átomos'); await tecla('Escape');
  // dañados
  const malo = agua.slice(agua.indexOf('#')); for (const [n, t] of [['cortado', malo.slice(0, -9)], ['con una letra cambiada', malo.slice(0, 40) + (malo[40] === 'A' ? 'B' : 'A') + malo.slice(41)], ['con basura', `${malo.slice(0, 14)}AAAAAAAAAAAAAAAAAAAA`], ['con código adentro', '#e1.libre.<img src=x onerror=window.__malo=1>']]) { await l.deCero(); await abrirEnlace(t); a = await l.armado(); bien(await js(`__em3d.modoId`) === 'libre' && a.n === 15 && /incompleto/.test(await avisos()) && !(await js(`window.__malo`)), `${n}: abre el Laboratorio y avisa`); }
  // demasiados para el código, y demasiados para el enlace
  const cadena = (n) => js(`(() => { const m = __em3d.extra.mundoLab, V = m.atomos[0] ? m.atomos[0].p.constructor : __em3d.camera.position.constructor; m.guardar(); m.limpiar(); let antes = null; for (let i = 0; i < ${n}; i++) { const a = m.agregarAtomo('C', new V((i % 12) * 1.3 - 7, Math.floor(i / 12) * 1.5 - 4, 0)); if (antes) m.crearEnlace(antes, a, 1, 'cov'); antes = a; } m.comps.forEach((k) => { k.dormido = true; }); __em3d.encuadrar(m.caja()); })()`);
  const mira = () => js(`(() => { const d = document.getElementById('compartir'), b = (t) => [...d.querySelectorAll('.btn')].find((y) => y.textContent === t); return { qr: !!d.querySelector('svg.qr'), dice: d.querySelector('.cmp-qr').textContent, url: document.getElementById('cmpEnlace').value, amplia: b('Ampliar para la sala').disabled, guarda: b('Guardar imagen').disabled, copia: b('Copiar enlace').disabled, abre: d.querySelector('.cmp-abre').textContent }; })()`);
  await l.deCero(); await ir('libre', 700); await cadena(50); await esperar(500); await js(`document.activeElement.blur()`); await tecla('q'); let q = await mira();
  bien(!q.qr && /Hay 50 átomos/.test(q.dice) && /Copie el enlace/.test(q.dice) && q.amplia && q.guarda && !q.copia && await js(`__em3d.estado.leerEnlace(${JSON.stringify(q.url)}).estado.armado.atomos.length`) === 50, `50 átomos: sin código roto: «${q.dice}» (enlace de ${q.url.length})`); await sinSolapes('muchos átomos'); if (process.env.COM_FOTO) await h.captura(`lab_muchos_${medida}`); await tecla('Escape');
  await cadena(150); await esperar(500); await tecla('q'); q = await mira(); bien(!q.qr && /demasiados para un enlace/.test(q.dice) && q.url === `${SITIO}#libre` && !/átomos/.test(q.abre), `150 átomos: «${q.dice}»`); await tecla('Escape');
  // memoria: el mismo enlace, abierto una y otra vez
  await l.deCero(); await abrirEnlace(agua); const medir = async () => { await c.enviar('HeapProfiler.collectGarbage'); await esperar(300); const m = await js(`({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures, p: __em3d.renderer.info.programs.length })`), d = await c.enviar('Memory.getDOMCounters'); return { ...m, n: d.nodes, o: d.jsEventListeners }; };
  const veces = async (n) => { for (let i = 0; i < n; i++) { await js(`__em3d.compartir.abrirEnlace(${JSON.stringify(agua)}).then(() => 1)`); await quieta(); } await esperar(400); };
  await veces(4); const m1 = await medir(); await veces(12); const m2 = await medir(); bien(m2.g <= m1.g && m2.t <= m1.t + 1 && m2.p <= m1.p && m2.n - m1.n < 200 && m2.o - m1.o < 20, `12 veces el mismo enlace y no queda nada (${JSON.stringify(m1)} → ${JSON.stringify(m2)})`);
  bien(errores.length === antesErr, `sin errores de consola${errores.length > antesErr ? `: ${errores.slice(antesErr).join(' | ')}` : ''}`);
};

/* ---------- 30 veces abrir y cerrar ---------- */
PARTES.memoria = async ({ js, ir, esperar, bien, c }) => {
  await ir('tabla-tabla3d'); // una escena quieta: las que se animan solas van cargando sus letreros mientras se mide
  const veces = (n) => js(`(async () => { for (let i = 0; i < ${n}; i++) { __em3d.compartir.abrir({ sala: false }); await new Promise(requestAnimationFrame); document.querySelector('#compartir .dlg-x').click(); __em3d.compartir.abrir({ sala: true }); await new Promise(requestAnimationFrame); document.querySelector('#compartirGrande .dlg-x').click(); } })()`);
  const medir = async () => { await c.enviar('HeapProfiler.collectGarbage'); await esperar(250); const m = await js(`({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures })`), d = await c.enviar('Memory.getDOMCounters'); return { ...m, n: d.nodes, o: d.jsEventListeners }; };
  await veces(5); const a = await medir(); await veces(30); const b = await medir();
  bien(a.g === b.g && a.t === b.t && b.n - a.n < 120 && b.o - a.o < 10, `30 veces y no queda nada (${JSON.stringify(a)} → ${JSON.stringify(b)})`);
  const ms = await js(`(() => { const t = performance.now(); for (let i = 0; i < 10; i++) { __em3d.compartir.abrir({ sala: false }); } const x = (performance.now() - t) / 10; document.querySelector('#compartir .dlg-x').click(); return x; })()`); bien(ms < 60, `abrir la ventana, con su QR, toma ${ms.toFixed(1)} ms`);
};

PARTES.capturas = async ({ js, ir, esperar, captura, medida, quieta, docente }) => {
  await ir('enlace-ionico'); await quieta(); await js(`__em3d.girarVista(1, 0)`); await esperar(700); await js(`__em3d.compartir.abrir({ sala: false })`); await esperar(400); await captura(`compartir_${medida}`); await js(`document.querySelector('#compartir .dlg-x').click()`);
  await docente(true); await js(`__em3d.compartir.abrir()`); await esperar(400); await captura(`compartir-sala_${medida}`);
};
