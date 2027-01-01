// «Interrogar al curso» / «Practicar sin nombres» (1.5.0, bloque D): ninguna respuesta queda a la vista, se muestran de a una y todo vuelve igual.
//
//   ITR=secciones ITR_PARTE=1/4 node tools/probar-clics.mjs --guion=interrogar --tamanos=1366x768 --salida=itr    las 93 secciones, por partes
//   ITR=mostrar,teclas,pagina,docente,temas node tools/probar-clics.mjs --guion=interrogar --tamanos=1366x768,390x844,844x390,1920x1080 --salida=itr
//   ITR=memoria · ITR=capturas                                                                                  una pasada cada una
//
// No se cuentan como respuesta (a propósito): los menús para moverse por la app, las ventanas, las cifras de las perillas y los avisos de seguridad.
import { SECCIONES, parteDe } from './edge.mjs';

const PARTES = {}, A_PEDIDO = ['secciones', 'memoria', 'capturas'];
const TECLA = { Escape: 27, Enter: 13, Tab: 9, PageDown: 34, PageUp: 33, ' ': 32 };

// Lo que delata, buscado de otra forma que la app: cada línea de cada ficha tapada (y el símbolo o el nombre del elemento, si lo es) en todo texto
// a la vista, en lo que lee un lector de pantalla y en los letreros que la cámara dibuja.
const JS_FUGAS = `(() => {
  const a = __em3d, e = a.interrogar.estado(), out = [], pon = (x) => { if (!out.includes(x)) out.push(x); };
  const FUERA = '.itr-ui, .dlg, #menu, #secciones, #arribaIzq, #vistaCtl, #portada, #pie, #docMasCaja, #docParadas, #docSalir, #docNegro, #carga, #verUI, #btnFigura, #filtroVista, .limites-modelo, .nom-seguridad, [data-tipo="alerta"], script, style';
  const EL = a.elementos || [], esc = (s) => s.replace(/[.*+?^$(){}|[\\]\\\\]/g, '\\\\$&'), busca = [];
  for (const f of e.fichas) {
    if (f.estado === 'visible') continue;
    for (const l of f.texto.split('\\n').map((x) => x.trim()).filter(Boolean)) {
      if (e.que === 'numeros') { const m = l.match(/\\d[\\d.,]*\\s?(%|°C|kJ|nm|km|mL|g|u)(?![\\p{L}])/u); if (m) busca.push([f.n, l, new RegExp('(?<![\\\\d.,\\\\p{L}])' + esc(m[0]) + '(?![\\\\p{L}\\\\d])', 'u'), true]); continue; }
      const letras = /^\\p{L}{4,}( |$)/u.test(l) && !/^[A-Z][a-z]?([A-Z₀-₉(]|$)/.test(l);
      if (letras && e.que === 'formulas') continue;
      if ((l.length < 2 && !/[A-Z]/.test(l)) || /^[\\d.,]+$/.test(l)) continue;
      busca.push([f.n, l, new RegExp('(?<![\\\\p{L}\\\\d₀-₉⁰-⁹])' + esc(l) + '(?![\\\\p{L}\\\\d₀-₉⁰-⁹⁺⁻])', letras ? 'iu' : 'u'), /^[+−–]\\d$/.test(l)]);
      const x = EL.find((y) => y.s === l || y.n.toLowerCase() === l.toLowerCase());
      if (x && x.n !== 'Radio' && x.n !== 'Indio') { if (e.que !== 'formulas') busca.push([f.n, x.n, new RegExp('(?<!\\\\p{L})' + x.n + '(?!\\\\p{L})', 'iu')]); }
    }
  }
  const mira = (t, donde, control) => { for (const [n, l, re, cifra] of busca) if (!(cifra && control) && re.test(t)) pon(n + ' «' + l + '» en ' + donde + ': ' + t.replace(/\\s+/g, ' ').trim().slice(0, 70)); };
  const seguro = (t) => /precauci|peligro|advertencia|cuidado|nunca |tóxic|no est[áa]n? a escala|fuera de escala/i.test(t);
  const w = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const p = w.currentNode.parentElement, t = w.currentNode.data;
    if (!t.trim() || p.closest(FUERA) || !p.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || seguro(p.closest('p, li, div').textContent)) continue;
    mira(t, 'el texto', !!p.closest('button, label, output, .dock, .dk-v, .desl'));
  }
  for (const el of document.querySelectorAll('#app [title], #app [aria-label], #app [aria-valuetext], #app [aria-description], #app [alt], #app [placeholder]')) {
    if (el.tagName === 'ITR-B' || el.closest(FUERA) || !el.checkVisibility({ visibilityProperty: true })) continue;
    for (const k of ['title', 'aria-label', 'aria-valuetext', 'aria-description', 'alt', 'placeholder']) { const t = el.getAttribute(k); if (t && !seguro(t)) mira(t, k, true); }
  }
  // 3D: letreros que la cámara dibuja, y texturas pintadas de las que nadie dijo qué dicen
  const raras = [];
  a.scene.traverseVisible((o) => {
    if (!(o.isSprite || o.isMesh) || !(o.layers.mask & 1)) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || (m.transparent && m.opacity < 0.12)) return;
    const d = o.userData.dice;
    if (typeof d === 'string' && d.trim()) { if (!seguro(d)) for (const l of d.split('\\n')) mira(l, 'un letrero 3D', false); } else if (m.map && m.map.isCanvasTexture && o.isMesh && !(m.map.image.width === m.map.image.height && [128, 1024].includes(m.map.image.width))) raras.push((o.name || o.userData.que || o.geometry.type) + ' ' + m.map.image.width + 'x' + m.map.image.height);
  });
  return { que: e.que, de: e.de, van: e.van, botones: e.botones.length, tapados: e.tapados, cubiertos: e.cubiertos, out, raras: [...new Set(raras)] };
})()`;

export async function correr(h) {
  const pedidas = (process.env.ITR || '').split(',').filter(Boolean), [W, H] = h.tam, u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`interrogar:${n}`);
    await u.limpio();
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520, acostado: H <= 520 });
  }
  await u.limpio();
}

function utiles(h, medida) {
  const { js, c, esperar, comprobar, solapes } = h;
  return {
    medida,
    tecla: async (key, { mayus = false, espera = 160 } = {}) => {
      const suelta = [...key].length === 1, code = key === ' ' ? 'Space' : suelta ? `Key${key.toUpperCase()}` : key;
      const b = { key, code, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0), modifiers: mayus ? 8 : 0 };
      await c.enviar('Input.dispatchKeyEvent', { type: suelta || key === 'Enter' ? 'keyDown' : 'rawKeyDown', ...b, ...(suelta || key === 'Enter' ? { text: key === 'Enter' ? '\r' : key } : {}) });
      await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(espera);
    },
    bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    est: () => js(`(() => { const e = __em3d.interrogar.estado(); return { ...e, voz: document.getElementById('itrVoz').textContent, camara: __em3d.camera.position.toArray().map((v) => +v.toFixed(3)).join() }; })()`),
    fugas: () => js(JS_FUGAS),
    limpio: async () => { await js(`['em3d-accesibilidad', 'em3d-ajustes', 'em3d-curso', 'em3d-sonido', 'em3d-tema'].forEach((k) => localStorage.removeItem(k))`); await h.abrirPagina(); await esperar(300); },
    sinSolapes: async (que) => { const s = await solapes(); comprobar(!s.length, `${medida}: ${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    // la barra entera a la vista y con botones fáciles de tocar; ninguna ficha encima de otra ni de la barra
    cabe: async (que, cel) => {
      const m = await js(`(() => { const b = document.getElementById('itrBarra'), r = b.getBoundingClientRect(), bs = [...b.querySelectorAll(':scope > .btn, .itr-z > .btn')].map((x) => x.getBoundingClientRect());
        const f = [...document.querySelectorAll('.itr-f:not([hidden]):not(.itr-vista)')].map((x) => ({ n: x.dataset.n, r: x.getBoundingClientRect() })), pisa = [];
        const corte = (p, q) => Math.max(0, Math.min(p.right, q.right) - Math.max(p.left, q.left)) * Math.max(0, Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top));
        for (let i = 0; i < f.length; i++) { for (let k = i + 1; k < f.length; k++) if (corte(f[i].r, f[k].r) > 0.25 * f[i].r.width * f[i].r.height) pisa.push(f[i].n + '/' + f[k].n); if (corte(f[i].r, r) > 60) pisa.push(f[i].n + '/barra'); }
        return { fuera: r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1, alto: Math.min(...bs.map((x) => x.height)), corta: [...b.querySelectorAll('.btn')].some((x) => x.scrollWidth > x.clientWidth + 1), pisa, n: f.length, lado: f.length ? Math.min(...f.map((x) => x.r.height)) : 0 }; })()`);
      comprobar(!m.fuera && !m.corta && m.alto >= (cel ? 34 : 38), `${medida}: ${que}, la barra cabe entera (${JSON.stringify(m)})`);
      comprobar(!m.pisa.length, `${medida}: ${que}, ${m.n} fichas sin pisarse${m.pisa.length ? `: ${m.pisa.join(' ')}` : ''}`);
      return m;
    },
  };
}

/* ---------- las 93 secciones: 0 respuestas a la vista ---------- */
PARTES.secciones = async ({ js, ir, esperar, comprobar, solapes, log, fugas, medida, cel }) => {
  const lista = parteDe((process.env.ITR_SOLO || '').split(',').filter(Boolean).length ? process.env.ITR_SOLO.split(',') : SECCIONES.filter((s) => !s.startsWith('inicio')), process.env.ITR_PARTE || '');
  for (const s of lista) {
    await ir(s, 900);
    await js(`__em3d.interrogar.poner(false)`);
    for (let i = 0; i < 20 && await js(`!!__em3d.viajando`); i++) await esperar(60);
    const antes = await solapes();
    const r = await js(`(async () => { const a = __em3d, cam = a.camera.position.clone(), t = performance.now(); a.interrogar.poner(true); const ms = performance.now() - t; await new Promise((k) => setTimeout(k, 450)); return { ms, mueve: a.controls && a.controls.autoRotate ? 0 : cam.distanceTo(a.camera.position) }; })()`);
    const f = await fugas(), des = (await solapes()).filter((x) => !antes.includes(x));
    let g = f;
    if (!cel) { await js(`__em3d.panelEn('completo')`); await esperar(420); g = await fugas(); }
    const out = [...new Set([...f.out, ...g.out])];
    comprobar(!out.length, `${medida} ${s}: ${f.de} fichas (${f.que}), ${f.botones} a la vista, ${r.ms.toFixed(0)} ms${out.length ? ` · SE ESCAPA ${out.length}: ${out.slice(0, 6).join(' | ')}` : ''}`);
    if (r.ms > 150) log(`  lento: ${r.ms.toFixed(0)} ms`);
    // encender no mueve la cámara. Si se movió, se repite con la escena ya quieta: puede que recién viniera llegando
    if (r.mueve > 0.05) {
      const otra = await js(`(async () => { const a = __em3d, p = (n) => new Promise((k) => setTimeout(k, n)); a.interrogar.poner(false); await p(2500); const cam = a.camera.position.clone(); a.interrogar.poner(true); await p(1200); return cam.distanceTo(a.camera.position); })()`);
      comprobar(otra < 0.05, `${medida} ${s}: la cámara no se mueve al encender (${otra.toFixed(2)})`);
    }
    if (des.length) comprobar(false, `${medida} ${s}: algo quedó encimado: ${des.join(' · ')}`);
    if (g.raras.length) log(`  texturas sin declarar: ${g.raras.join(', ')}`);
    const v = await js(`(() => { const a = __em3d; a.interrogar.poner(false); let mal = 0; a.scene.traverse((o) => { if ((o.isSprite || o.isMesh) && !o.layers.mask) mal++; }); return { mal, bandas: [...document.querySelectorAll('itr-t')].map((e) => { const p = e.parentElement; return (p.closest('[id]') || p).id + ' > ' + p.tagName + '.' + p.className + ': ' + p.textContent.slice(0, 60); }).join(' ¦ '), sin: /\\u25ac|\\ue000/.test(document.getElementById('app').innerText) }; })()`);
    comprobar(!v.mal && !v.bandas && !v.sin, `${medida} ${s}: al salir todo vuelve${v.mal || v.bandas || v.sin ? ` (${JSON.stringify(v)})` : ''}`);
  }
};

/* ---------- mostrar de a una, tapar de nuevo, pista y todo de golpe, con toques de verdad ---------- */
PARTES.mostrar = async ({ js, ir, esperar, bien, est, clicEn, c, cabe, cel, acostado, sinSolapes, medida, captura }) => {
  await ir('atomo-isotopos');
  await js(`__em3d.interrogar.poner(true)`); await esperar(500);
  let e = await est(); const cam = e.camara;
  bien(e.activo && e.de >= 5 && e.van === 0, `parte todo tapado (${e.van} de ${e.de})`);
  bien(e.botones.length <= (acostado ? 8 : cel ? 14 : 48), `no llena la pantalla: ${e.botones.length} fichas a la vista`);
  bien(/Sin nombres: \d+ elementos/.test(e.voz), `avisa por voz: «${e.voz}»`);
  await cabe('al entrar', cel); await sinSolapes('al entrar');
  const punto = async (n) => { const b = (await est()).botones.find((x) => x.n === n); const r = await js(`(() => { const q = document.getElementById('lienzo').getBoundingClientRect(); return { x: q.left, y: q.top }; })()`); return b && { x: r.x + b.x + b.w / 2, y: r.y + b.y + b.h / 2 }; };
  const n = e.botones[0].n, p = await punto(n);
  await clicEn(p.x, p.y); await esperar(200); e = await est();
  bien(e.van === 1 && e.fichas.find((f) => f.n === n).estado === 'visible', `un toque en el ${n} muestra solo ese («${e.fichas.find((f) => f.n === n).texto.replace('\n', ' ')}»)`);
  bien(e.voz.startsWith(`Elemento ${n}: `), `y lo dice: «${e.voz}»`);
  bien(e.camara === cam, 'la cámara no se movió');
  const p2 = await punto(n); await clicEn(p2.x, p2.y); await esperar(200); e = await est();
  bien(e.van === 0, 'otro toque lo vuelve a tapar');
  // mantener apretado: la primera letra
  const p3 = await punto(n);
  await c.enviar('Input.dispatchMouseEvent', { type: 'mousePressed', x: p3.x, y: p3.y, button: 'left', buttons: 1, clickCount: 1 }); await esperar(620);
  await c.enviar('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p3.x, y: p3.y, button: 'left', clickCount: 1 }); await esperar(150); e = await est();
  const f = e.fichas.find((x) => x.n === n);
  bien(f.estado === 'pista' && e.van === 0 && /empieza con/.test(e.voz), `apretar da la pista: «${e.voz}»`);
  bien(await js(`document.querySelector('.itr-f[data-n="${n}"] span')?.textContent === ${JSON.stringify([...f.texto.trim()].find((x) => /[\p{L}\d]/u.test(x)).toUpperCase() + '…')}`), 'la pista se lee en la ficha');
  // arrastrar desde una ficha gira la vista y no la muestra
  const p4 = await punto(n);
  await c.enviar('Input.dispatchMouseEvent', { type: 'mousePressed', x: p4.x, y: p4.y, button: 'left', buttons: 1, clickCount: 1 });
  for (let k = 1; k <= 6; k++) await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p4.x + k * 9, y: p4.y + k * 3, button: 'left', buttons: 1 });
  await c.enviar('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p4.x + 54, y: p4.y + 18, button: 'left', clickCount: 1 }); await esperar(500); e = await est();
  bien(e.van === 0, 'arrastrar desde una ficha no la muestra');
  // los botones de la barra
  const boton = async (id) => { const r = await js(`(() => { const q = document.getElementById('${id}').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`); await clicEn(r.x, r.y); await esperar(220); return est(); };
  e = await boton('itrSig'); bien(e.van === 1 && e.fichas[0].estado === 'visible', 'el botón «Mostrar el siguiente» parte por el 1');
  e = await boton('itrSig'); bien(e.van === 2 && e.fichas[1].estado === 'visible', 'y sigue con el 2');
  e = await boton('itrTodo'); bien(e.completo && e.van === e.de && e.cubiertos === 0 && e.tapados === 0, `«Mostrar todo» deja ver todo (${e.van} de ${e.de})`);
  bien(await js(`document.getElementById('itrTodo').textContent`) === 'Tapar todo', 'el botón pasa a «Tapar todo»'); await cabe('con todo a la vista', cel); await sinSolapes('con todo a la vista');
  e = await boton('itrTodo'); bien(!e.completo && e.van === 0 && e.cubiertos > 0, 'y vuelve a tapar todo');
  // la lista y «Qué se tapa»
  await boton('itrVer'); const li = await js(`({ n: document.querySelectorAll('.itr-op').length, abierta: !document.getElementById('itrCaja').hidden, r: (({ left, top, right, bottom }) => ({ left, top, right, bottom }))(document.getElementById('itrCaja').getBoundingClientRect()), W: innerWidth, H: innerHeight, alto: Math.min(...[...document.querySelectorAll('.itr-op')].map((x) => x.offsetHeight)) })`);
  bien(li.abierta && li.n === e.de && li.r.left >= 0 && li.r.top >= 0 && li.r.right <= li.W + 1 && li.r.bottom <= li.H + 1 && li.alto >= 40, `la lista cabe y se puede tocar (${JSON.stringify(li)})`);
  if (process.env.ITR_FOTO) await captura(`itr_lista_${medida}`);
  await js(`document.querySelector('.itr-op[data-n="3"]').click()`); await esperar(150); e = await est(); bien(e.fichas.find((x) => x.n === 3).estado === 'visible', 'desde la lista también se muestra');
  for (const [q, nom] of [['nombres', 'Nombres'], ['formulas', 'Fórmulas'], ['numeros', 'Números'], ['todo', 'Todo']]) { await js(`[...document.querySelectorAll('.itr-que .segb')].find((x) => x.textContent === '${nom}').click()`); await esperar(180); e = await est(); bien(e.que === q && e.van === 0, `«${nom}»: ${e.de} fichas`); }
  await js(`document.getElementById('itrVer').click()`); await esperar(120);
  bien(await js(`document.getElementById('anuncio').hidden || document.getElementById('anuncio').dataset.tipo !== 'aviso'`), 'tapar no cuenta como respuesta de la sección: no sale ningún aviso');
  e = await boton('itrX'); bien(!e.activo && !e.cubiertos && !(await js(`document.querySelectorAll('itr-b, .itr-f').length`)), 'la ✕ devuelve los nombres');
};

/* ---------- solo con el teclado, y con los atajos de una letra apagados o con Alt ---------- */
PARTES.teclas = async ({ js, ir, esperar, bien, est, tecla, abrirPagina, cel }) => {
  await ir('enlace-ionico'); await js(`document.activeElement.blur()`);
  await tecla('i'); let e = await est(); bien(e.activo, 'la I lo enciende');
  await tecla('PageDown'); e = await est(); bien(e.van === 1, 'Av Pág muestra el siguiente');
  await tecla(' '); e = await est(); bien(e.van === 2 || e.van === e.de, 'Espacio también');
  await tecla('PageUp'); e = await est(); bien(e.van === e.de - 1 || e.van === 1, 'Re Pág vuelve a tapar el último');
  await tecla('Escape'); e = await est(); bien(!e.activo, 'Escape sale');
  await tecla('i'); await tecla('i'); e = await est(); bien(!e.activo, 'la I también lo apaga');
  await tecla('i'); await js(`document.querySelector('.itr-f:not([hidden])').focus()`);
  await tecla('Enter'); e = await est(); bien(e.van === 1, 'Enter en una ficha la muestra'); await tecla('Enter'); e = await est(); bien(e.van === 0, 'y la vuelve a tapar');
  await tecla('Enter', { mayus: true }); e = await est(); bien(e.fichas.some((f) => f.estado === 'pista'), 'Mayús + Enter da la pista');
  const nom = await js(`[...document.querySelectorAll('.itr-f:not([hidden])')].map((x) => x.getAttribute('aria-label'))`);
  bien(nom.every((x) => /^Elemento \d+/.test(x)), `las fichas tienen nombre para el lector: ${nom.slice(0, 3).join(' · ')}`);
  bien(await js(`(() => { const l = [...document.querySelectorAll('.itr-f:not([hidden])')].map((x) => +x.dataset.n); return l.every((x, i) => !i || x >= l[i - 1]); })()`), 'con Tab se recorren en orden');
  await js(`__em3d.interrogar.poner(false)`);
  // escribiendo en una casilla, la I es una letra
  if (!cel) { await ir('tabla-tabla3d'); await js(`__em3d.panelEn('completo')`); await esperar(300); await js(`document.querySelector('#panel input[type="search"], #panel input:not([type]), #panel input[type="text"]').focus()`); await tecla('i'); e = await est(); bien(!e.activo, 'escribiendo en una casilla no se enciende'); }
  // interruptor de atajos de una letra (WCAG 2.1.4)
  for (const [v, que, alt] of [['no', 'apagados', false], ['alt', 'con Alt', true]]) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, teclas: '${v}' }))`); await abrirPagina(); await esperar(300); await ir('enlace-ionico', 700);
    await js(`document.activeElement.blur()`); await tecla('i'); e = await est(); bien(!e.activo, `atajos ${que}: la I sola no hace nada`);
    await js(`__em3d.interrogar.poner(true)`); await tecla('PageDown'); e = await est(); bien(e.van === 1, `atajos ${que}: Av Pág sigue sirviendo (no es una letra)`); void alt;
  }
};

/* ---------- lo que se escribe en la página mientras está encendido, y los cambios de ejemplo ---------- */
PARTES.pagina = async ({ js, ir, esperar, bien, est, fugas, cel }) => {
  // lo que se guarda lleva los nombres de verdad, aunque en la pantalla estén tapados
  await ir('entorno-universo'); await js(`__em3d.interrogar.poner(true)`); await esperar(400);
  const guardado = await js(`(() => { const a = __em3d; a.agregarAlCuaderno({ tipo: 'nota', titulo: 'Nota', texto: 'prueba' }); const l = JSON.parse(localStorage.getItem('em3d-cuaderno') || '[]'), e = l[l.length - 1] || {}; a.abrirTicket(); [...document.querySelectorAll('.dlg:not([hidden]) button')].find((x) => x.textContent === 'Guardar en el cuaderno').click(); const t = JSON.parse(localStorage.getItem('em3d-cuaderno')).pop(); a.antesDeVentana(); return { vista: document.getElementById('modoTitulo').textContent, nota: e.seccion, ticket: t.tipo === 'ticket' && t.seccion }; })()`);
  bien((cel || guardado.vista !== 'Universo') && guardado.nota === 'Universo' && guardado.ticket === 'Universo', `el Cuaderno y el Ticket guardan el nombre de la sección (${JSON.stringify(guardado)})`);
  await ir('sustancias-alotropos'); await js(`__em3d.panelEn('completo'); __em3d.interrogar.poner(true); __em3d.interrogar.tapar('todo')`); await esperar(700);
  const datos = await js(`(async () => { const a = __em3d, tapadas = [...document.querySelectorAll('table.tablita td, table.tablita th')].filter((x) => x.querySelector('itr-b')).length; a.abrirCuaderno(); await new Promise((k) => setTimeout(k, 300)); const b = [...document.querySelectorAll('.dlg:not([hidden]) button')].filter((x) => /^Agregar los datos/.test(x.textContent)); b.forEach((x) => x.click()); const l = JSON.parse(localStorage.getItem('em3d-cuaderno') || '[]').filter((e) => e.tabla); a.antesDeVentana(); return { tapadas, tablas: l.length, mal: l.filter((e) => /…|▬/.test(JSON.stringify(e.tabla))).length, ej: l[0] && JSON.stringify(l[0].tabla).slice(0, 160) }; })()`);
  bien(datos.tapadas > 0 && datos.tablas > 0 && !datos.mal, `y las tablas de datos se guardan completas (${JSON.stringify(datos)})`);
  await ir('sustancias-zoom'); await js(`__em3d.interrogar.poner(true)`); await esperar(400);
  const e1 = await est();
  await js(`(() => { const p = document.createElement('p'); p.id = 'prueba'; p.className = 'ptxt'; p.innerHTML = 'El <b>sodio</b> y H<sub>2</sub>O'; document.getElementById('panelCuerpo').append(p); })()`); await esperar(120);
  bien(!(await js(`/sodio|H2O/i.test(document.getElementById('prueba').textContent)`)), 'un texto nuevo se tapa antes de verse');
  await js(`document.getElementById('prueba').firstChild; document.getElementById('prueba').innerHTML = 'Ahora, cloro'`); await esperar(120);
  bien(!(await js(`/cloro/i.test(document.getElementById('prueba').textContent)`)), 'y si cambia, también');
  await js(`__em3d.interrogar.poner(false)`); bien(await js(`document.getElementById('prueba').innerHTML`) === 'Ahora, cloro', 'al salir vuelve tal cual'); await js(`document.getElementById('prueba').remove()`);
  // otro ejemplo del carrusel: empieza de nuevo, sin mostrar lo anterior
  await js(`__em3d.interrogar.poner(true)`); await esperar(200); await js(`__em3d.interrogar.todo(true)`);
  const cambio = await js(`(() => { const c = __em3d.carrusel; if (!c || !c.items || c.items.length < 2) return false; c.paso(1); return true; })()`); await esperar(1500);
  if (cambio) { const e = await est(); bien(!e.completo && e.van === 0, `otro ejemplo parte tapado (${e.van} de ${e.de})`); const f = await fugas(); bien(!f.out.length, `sin respuestas a la vista: ${f.out.slice(0, 3).join(' | ')}`); }
  // otra sección: sigue encendido y parte tapado; la portada lo apaga
  await ir('enlace-ionico'); let e = await est(); bien(e.activo && e.van === 0 && e.de > 0, `en otra sección sigue, desde cero (${e.de})`);
  await js(`__em3d.irModo('inicio')`); await esperar(500); e = await est(); bien(!e.activo && !(await js(`document.getElementById('itrBarra').checkVisibility()`)), 'en la portada se apaga');
  // el botón de «Más» y el buscador
  await ir('enlace-ionico'); await js(`document.getElementById('btnInterrogar').click()`); await esperar(200); e = await est(); bien(e.activo && await js(`document.getElementById('btnInterrogar').getAttribute('aria-pressed')`) === 'true', 'el botón de «Más» lo enciende');
  await js(`document.getElementById('btnInterrogar').click()`); await esperar(150); e = await est(); bien(!e.activo, 'y lo apaga');
  void e1;
};

/* ---------- Modo docente: el botón de la franja, la pantalla en pausa y los momentos ---------- */
PARTES.docente = async ({ js, ir, esperar, bien, est, tecla, docente, cabe, cel, sinSolapes, fugas, W }) => {
  await ir('enlace-ionico'); await docente(true); await esperar(400);
  const enFranja = await js(`document.getElementById('docItr').checkVisibility()`);
  bien(cel ? !enFranja : enFranja, cel ? 'en el celular va en «⋯»' : 'el botón «Interrogar» está en la franja');
  if (cel) { await js(`document.getElementById('docMas').click()`); await esperar(250); await js(`[...document.querySelectorAll('#docMasCaja button')].find((b) => /Interrogar/.test(b.textContent)).click()`); } else await js(`document.getElementById('docItr').click()`);
  await esperar(450); let e = await est(); bien(e.activo, 'lo enciende'); bien(cel || await js(`document.getElementById('docItr').getAttribute('aria-pressed')`) === 'true', 'y queda marcado');
  await cabe('Modo docente', cel); await sinSolapes('Modo docente, tapado');
  bien(!e.botones.length || e.botones.every((b) => b.h >= (W >= 1100 ? 44 : 30)), `fichas de ${W >= 1100 ? 44 : 30} px para la sala`);
  const f = await fugas(); bien(!f.out.length, `sin respuestas a la vista${f.out.length ? `: ${f.out.slice(0, 4).join(' | ')}` : ''}`);
  const antes = await js(`JSON.stringify(__em3d.momentos.estado())`);
  await tecla('PageDown'); e = await est(); bien(e.van === 1 && await js(`JSON.stringify(__em3d.momentos.estado())`) === antes, 'Av Pág muestra el siguiente y no cambia de momento');
  await js(`document.activeElement.blur()`); await tecla('b'); await tecla('PageDown'); await tecla('b'); e = await est(); bien(e.van === 1, 'con la pantalla en pausa no se muestra nada');
  await js(`__em3d.interrogar.todo(true)`); await esperar(150); await sinSolapes('Modo docente, todo a la vista');
  await docente(false); await esperar(300); e = await est(); bien(!e.activo, 'al salir del Modo docente se apaga');
};

/* ---------- los 6 temas, la letra de «Lectura», los átomos accesibles y «Necesito calma» ---------- */
PARTES.temas = async ({ js, ir, esperar, bien, est, cabe, cel, abrirPagina, captura, medida, sinSolapes }) => {
  const temas = ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo'];
  await ir('atomo-isotopos'); await js(`__em3d.interrogar.poner(true)`); await esperar(300);
  for (const t of temas) {
    await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ v: 2, tema: ${JSON.stringify(t)} }))`); await abrirPagina(); await esperar(200); await ir('atomo-isotopos'); await js(`__em3d.interrogar.poner(true)`); await esperar(450);
    bien((await js(`document.documentElement.dataset.tema || 'claro'`)) === t, `tema ${t} puesto`);
    const m = await js(`(() => { const lum = (c) => { const [r, g, b] = c.match(/[\\d.]+/g).map(Number).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, raz = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const f = document.querySelector('.itr-f:not([hidden]):not(.itr-vista)'), s = getComputedStyle(f), b = document.querySelector('itr-b[data-n]'), t = b && getComputedStyle(b, '::before'); return { ficha: raz(s.color, s.backgroundColor), borde: raz(s.borderTopColor, s.backgroundColor), de: __em3d.interrogar.estado().de }; })()`);
    bien(m.ficha >= 7 && m.borde >= 3 && m.de >= 5, `tema ${t}: número ${m.ficha.toFixed(1)}:1, borde ${m.borde.toFixed(1)}:1`);
    if (process.env.ITR_FOTO) await captura(`itr_${t}_${medida}`);
  }
  for (const [nom, a] of [['Más espacio', { lectura: 'espacio' }], ['Letra grande', { lectura: 'grande' }], ['átomos accesibles', { color: 'distinguibles' }], ['Necesito calma', { calma: true }]]) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify(${JSON.stringify({ v: 1, ...a })}))`); await abrirPagina(); await esperar(300); await ir('atomo-isotopos'); await js(`__em3d.interrogar.poner(true)`); await esperar(450);
    await cabe(nom, cel); await sinSolapes(nom); const e = await est(); bien(e.de >= 5 && !e.van, `${nom}: ${e.de} fichas`);
    if (process.env.ITR_FOTO) await captura(`itr_${nom.replace(/ /g, '-')}_${medida}`);
  }
};

/* ---------- 30 veces encender y apagar: nada queda en la memoria ---------- */
PARTES.memoria = async ({ js, ir, esperar, bien, c }) => {
  for (const s of ['enlace-octeto', 'tabla-tabla3d', 'entorno-litio']) {
    await ir(s); const veces = (n) => js(`(async () => { const a = __em3d.interrogar; for (let i = 0; i < ${n}; i++) { a.poner(true); await new Promise(requestAnimationFrame); a.siguiente(); a.todo(true); await new Promise(requestAnimationFrame); a.poner(false); await new Promise(requestAnimationFrame); } })()`);
    const medir = async () => { await c.enviar('HeapProfiler.collectGarbage'); await esperar(200); const m = await js(`({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures, p: __em3d.renderer.info.programs.length })`), d = await c.enviar('Memory.getDOMCounters'); return { ...m, n: d.nodes, o: d.jsEventListeners }; };
    await veces(5); const a = await medir(); await veces(30); const b = await medir();
    bien(a.g === b.g && a.t === b.t && a.p === b.p, `${s}: 30 veces y la memoria de video queda igual (${JSON.stringify(a)} → ${JSON.stringify(b)})`);
    bien(b.n - a.n < 200 && b.o - a.o < 20, `${s}: tampoco quedan nodos ni oyentes`);
  }
};

/* ---------- las dos imágenes del informe ---------- */
PARTES.capturas = async ({ js, ir, esperar, captura, docente, medida }) => {
  await ir('atomo-isotopos'); await docente(true); await esperar(500); await js(`__em3d.interrogar.poner(true)`); await esperar(500); await js(`__em3d.interrogar.siguiente(); __em3d.interrogar.siguiente()`); await esperar(500); await captura(`interrogar-docente_${medida}`);
  await docente(false); await ir('vida-carbono'); await js(`__em3d.panelEn('completo'); __em3d.interrogar.poner(true)`); await esperar(700); await js(`__em3d.interrogar.siguiente()`); await esperar(500); await captura(`practicar_${medida}`);
};
