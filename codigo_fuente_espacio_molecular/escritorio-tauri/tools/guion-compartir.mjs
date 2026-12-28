// «Compartir esta vista» (1.5.0, bloque E): el QR se lee desde la pantalla, el enlace vuelve a la misma escena y uno dañado no rompe nada.
//
//   COM=ventana,lectura,enlaces,grupos node tools/probar-clics.mjs --guion=compartir --tamanos=1920x1080,1366x768,390x844,844x390 --salida=com
//   COM=vuelta node tools/probar-clics.mjs --guion=compartir --tamanos=1366x768 --salida=com                       20 escenas, con imagen
//   COM=todas COM_PARTE=1/6 node tools/probar-clics.mjs --guion=compartir --tamanos=1366x768 --salida=com          las 90 secciones, por partes
//   COM=celular (solo en 1366x768): lo que se comparte en el PC, abierto en un celular de pie y acostado
//   COM=memoria · COM=capturas                                                                                    una pasada cada una
import { SECCIONES, parteDe } from './edge.mjs';
import { leer } from '../../tools/lector_qr.mjs';

const PARTES = {}, A_PEDIDO = ['todas', 'vuelta', 'celular', 'memoria', 'capturas'], SITIO = 'https://antonnio999.github.io/Espacio-Molecular-3D/';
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
