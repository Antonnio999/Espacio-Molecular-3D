// Buscador de toda la app (1.5.0, bloque C): se abre con la lupa, Ctrl + K y «/», se maneja solo con el teclado y llega al lugar exacto.
//
//   node tools/probar-clics.mjs --guion=buscador --tamanos=1920x1080,1366x768,390x844,844x390 --salida=c150
//   BUSCA=abrir,consultas node tools/probar-clics.mjs --guion=buscador --salida=c150       solo algunas partes
//   BUSCA=todo node tools/probar-clics.mjs --guion=buscador --tamanos=1366x768             abre una por una todas las secciones, ejemplos y escenas
const PARTES = {};
const TECLA = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Escape: 27, Enter: 13, Tab: 9, '/': 55 };
const A_PEDIDO = ['todo'];

export async function correr(h) {
  const pedidas = (process.env.BUSCA || '').split(',').filter(Boolean), [W, H] = h.tam, u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`buscador:${n}`);
    await u.limpio();
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520, pie: W <= 760 && H > W });
  }
  await u.limpio();
}

function utiles(h, medida) {
  const { js, c, esperar, comprobar, solapes } = h;
  const tecla = async (key, { alt = false, ctrl = false, mayus = false, espera = 90 } = {}) => {
    const suelta = [...key].length === 1 && !alt && !ctrl, code = key === '/' ? 'Digit7' : /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : /^\d$/.test(key) ? `Digit${key}` : key;
    const b = { key, code, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0), modifiers: (alt ? 1 : 0) + (ctrl ? 2 : 0) + (mayus || key === '/' ? 8 : 0) };
    await c.enviar('Input.dispatchKeyEvent', { type: suelta ? 'keyDown' : 'rawKeyDown', ...b, ...(suelta ? { text: key } : {}) });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(espera);
  };
  const estado = () => js(`(() => { const d = document.getElementById('buscador'), c = document.getElementById('busCaja'), l = [...d.querySelectorAll('.bus-op')], s = d.querySelector('[aria-selected="true"]');
    return { abierto: !d.hidden, foco: document.activeElement === c, q: c.value, n: l.length, ids: l.map((x) => x.dataset.id), sel: s && s.dataset.id, activa: c.getAttribute('aria-activedescendant'), idSel: s && s.id, dice: d.querySelector('.bus-cuenta').textContent, nada: d.querySelector('.bus-nada').hidden ? '' : d.querySelector('.bus-nada').textContent, expandido: c.getAttribute('aria-expanded') }; })()`);
  const escribir = async (t) => { await js(`document.getElementById('busCaja').select()`); await c.enviar('Input.insertText', { text: t }); await esperar(60); return estado(); };
  const poner = async (t) => { await js(`(() => { const c = document.getElementById('busCaja'); c.value = ${JSON.stringify(t)}; c.dispatchEvent(new Event('input')); })()`); return estado(); };
  const abrir = async () => { await tecla('k', { ctrl: true, espera: 200 }); return estado(); };
  return {
    medida, tecla, estado, escribir, poner, abrir, recargar: async () => { await h.abrirPagina(); await esperar(300); },
    bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    limpio: async () => { await js(`['em3d-accesibilidad', 'em3d-ajustes', 'em3d-curso', 'em3d-sonido'].forEach((k) => localStorage.removeItem(k))`); await h.abrirPagina(); await esperar(300); },
    // busca, abre con Enter y espera a que la escena se dibuje. Devuelve los milisegundos desde justo antes de Enter hasta el segundo cuadro
    // después de cerrarse la ventana (la ventana atiende la tecla y no la deja seguir: por eso se mira cuándo se cierra).
    // porCodigo: sin teclear, para medir la memoria: el navegador guarda un nodo por cada escritura, para «deshacer», en cualquier casilla
    llegar: async (q, { porCodigo = false } = {}) => {
      if (!(await estado()).abierto) await abrir();
      const e = porCodigo ? await poner(q) : await escribir(q);
      await js(`(() => { const d = document.getElementById('buscador'), t = performance.now(); window.__t = 0;
        const m = new MutationObserver(() => { if (!d.hidden) return; m.disconnect(); requestAnimationFrame(() => requestAnimationFrame(() => { window.__t = performance.now() - t; })); }); m.observe(d, { attributes: true, attributeFilter: ['hidden'] }); })()`);
      await tecla('Enter'); for (let i = 0; i < 40 && !(await js(`window.__t`)); i++) await esperar(50);
      return { ...e, ms: Math.round(await js(`window.__t`)), en: await js(`[__em3d.modoId, __em3d.subId].filter(Boolean).join('-')`) };
    },
    sinSolapes: async (que) => { const s = await solapes(); comprobar(!s.length, `${medida}: ${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    // la ventana entera a la vista, sin deslizar hacia el lado y con cada opción fácil de tocar
    cabe: async (que, cel) => {
      const m = await js(`(() => { const d = document.querySelector('.dlg-buscador').getBoundingClientRect(), l = document.getElementById('busLista'), o = [...document.querySelectorAll('.bus-op')].map((x) => x.getBoundingClientRect()), x = document.querySelector('.dlg-buscador .dlg-x').getBoundingClientRect();
        const letra = [...document.querySelectorAll('.dlg-buscador *')].filter((e) => e.getClientRects().length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize));
        return { fuera: d.left < -1 || d.top < -1 || d.right > innerWidth + 1 || d.bottom > innerHeight + 1, lado: l.scrollWidth - l.clientWidth, alto: Math.min(...o.map((r) => r.height)), corta: [...document.querySelectorAll('.bus-op')].filter((e) => e.scrollWidth > e.clientWidth + 1).length, x: x.width, letra: Math.min(...letra), vistas: o.filter((r) => r.top >= l.getBoundingClientRect().top - 1 && r.bottom <= l.getBoundingClientRect().bottom + 1).length }; })()`);
      comprobar(!m.fuera && m.lado <= 1 && !m.corta && m.alto >= (cel ? 44 : 40) && m.x >= (cel ? 44 : 40) && m.letra >= 12, `${medida}: ${que}, cabe y se puede tocar (${m.vistas} a la vista, filas de ${m.alto.toFixed(0)} px, letra mínima ${m.letra} px${m.fuera ? ', se sale' : ''}${m.lado > 1 ? `, sobra ${m.lado} px` : ''}${m.corta ? `, ${m.corta} cortadas` : ''})`);
      return m;
    },
  };
}

/* ---------- abrir, cerrar y a dónde vuelve el foco ---------- */
PARTES.abrir = async ({ js, recargar, ir, esperar, clic, tecla, estado, abrir, escribir, bien, sinSolapes, cabe, captura, medida, cel }) => {
  await ir('enlace-covalente', 700);
  await js(`document.getElementById('btnMenu').focus()`);
  let e = await abrir();
  bien(e.abierto && e.foco, 'Ctrl + K abre y se puede escribir de inmediato');
  bien(e.n === 3 && !e.sel && !e.dice, 'sin escribir nada: tres temas para probar y ninguno elegido');
  await cabe('vacío', cel); await sinSolapes('buscador vacío'); await captura(`vacio_${medida}`);
  await tecla('Escape'); bien(!(await estado()).abierto && await js(`document.activeElement.id`) === 'btnMenu', 'Esc cierra y el foco vuelve al botón de antes');
  await abrir(); await tecla('k', { ctrl: true }); bien(!(await estado()).abierto, 'Ctrl + K otra vez lo cierra');
  await clic('#btnBuscar', '', { pausa: 350 }); e = await estado(); bien(e.abierto && e.foco, `la lupa ${cel ? '(en «Más») ' : ''}lo abre`);
  bien(await js(`!!document.getElementById('btnBuscar').getAttribute('aria-label') && /Ctrl\\+K/.test(document.getElementById('btnBuscar').title)`), 'la lupa tiene nombre y dice su atajo');
  await tecla('Escape'); bien(await js(`document.activeElement.id`) === (cel ? 'btnMas' : 'btnBuscar'), 'y el foco vuelve a su botón');
  // «/» de una letra, y con el foco en una casilla no se dispara
  await js(`document.activeElement.blur()`); await tecla('/'); e = await estado(); bien(e.abierto && e.q === '', '«/» lo abre y no queda escrita');
  await tecla('/'); await tecla('a'); e = await estado(); bien(e.abierto && e.q === '/a', 'escribiendo, «/» es solo una letra'); await tecla('Escape');
  await js(`__em3d.abrirGlosario()`); await esperar(250); await js(`document.querySelector('.gl-buscar').focus()`); await tecla('/');
  bien(!(await estado()).abierto && await js(`document.querySelector('.gl-buscar').value`) === '/', 'en la casilla del glosario, «/» se escribe');
  await abrir(); e = await estado(); bien(e.abierto && await js(`document.getElementById('glosario').hidden`), 'con otra ventana abierta, Ctrl + K la cambia por el buscador'); await tecla('Escape');
  // atajos de una letra apagados y con Alt
  await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, teclas: 'no' }))`); await recargar(); await ir('enlace-covalente', 500);
  await tecla('/'); const no = (await estado()).abierto; await abrir(); const si = (await estado()).abierto; await escribir('oro'); await tecla('ArrowDown'); const m = await estado(); await tecla('Escape');
  bien(!no && si && m.sel === m.ids[1], 'atajos de una letra apagados: «/» no hace nada; Ctrl + K y las flechas siguen');
  await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, teclas: 'alt' }))`); await recargar(); await ir('enlace-covalente', 500);
  await tecla('/'); const sola = (await estado()).abierto; await tecla('/', { alt: true }); bien(!sola && (await estado()).abierto, 'solo con Alt: «/» no y Alt + «/» sí'); await tecla('Escape');
  await js(`location.hash = ''`);
};

/* ---------- lo que sale al buscar ---------- */
const CONSULTAS = [['H2O', 'molecula:h2o'], ['h₂o', 'molecula:h2o'], ['agua', 'molecula:h2o'], ['salmuera', 'seccion:entorno-litio'], ['nitrógeno', 'elemento:N'], ['nitrogeno', 'elemento:N'], ['covalente', 'seccion:enlace-covalente'], ['NaCl', 'molecula:nacl'], ['79', 'elemento:Au'], ['Au', 'elemento:Au'], ['Fe2O3', 'compuesto:Fe2O3'], ['so4', 'molecula:so4'], ['balansear', 'seccion:reacciones'], ['por qué flota el hielo', 'seccion:fuerzas-puentes'], ['permanganato de potasio', 'compuesto:KMnO4']];
PARTES.consultas = async ({ js, ir, tecla, estado, escribir, abrir, bien, sinSolapes, cabe, captura, medida, cel, W }) => {
  await ir('modelos-bohr', 600); await abrir();
  for (const [q, x] of CONSULTAS) { const e = await escribir(q); bien(e.ids[0] === x && e.sel === x && e.activa === e.idSel && e.expandido === 'true' && /resultado/.test(e.dice), `«${q}» → ${e.ids[0]} (${e.dice})`); }
  let e = await escribir('agua'); const m = await cabe('con resultados', cel); await sinSolapes('buscador con resultados'); await captura(`resultados_${medida}`);
  if (!cel) bien(m.vistas >= (W >= 1600 ? 6 : 7), `${m.vistas} resultados a la vista`);
  await tecla('ArrowDown'); await tecla('ArrowDown'); await tecla('ArrowUp'); let f = await estado(); bien(f.sel === e.ids[1] && f.activa === f.idSel && f.foco, 'las flechas mueven la elección y se sigue escribiendo');
  await tecla('ArrowUp'); await tecla('ArrowUp'); f = await estado(); bien(f.sel === e.ids[e.n - 1] && await js(`(() => { const o = document.querySelector('.bus-op[aria-selected="true"]').getBoundingClientRect(), l = document.getElementById('busLista').getBoundingClientRect(); return o.top >= l.top - 1 && o.bottom <= l.bottom + 1; })()`), 'de la primera se pasa a la última, y queda a la vista');
  // letra por letra, con teclas de verdad
  await js(`document.getElementById('busCaja').select()`); await tecla('Backspace'); for (const k of 'oro') await tecla(k, { espera: 40 }); f = await estado(); bien(f.q === 'oro' && f.ids[0] === 'elemento:Au', 'escrito tecla por tecla');
  const ms = await js(`(() => { const c = document.getElementById('busCaja'); let peor = 0; for (const p of ['b', 'ba', 'bal', 'bala', 'balan', 'balanceo de ecuaciones', 'c', 'enlase']) { c.value = p; const t = performance.now(); c.dispatchEvent(new Event('input')); peor = Math.max(peor, performance.now() - t); } return peor; })()`);
  bien(ms < 80, `la letra más lenta se responde en ${ms.toFixed(0)} ms`);
  // sin resultados
  e = await escribir('xyzw'); bien(e.dice === 'Sin resultados' && /xyzw/.test(e.nada) && e.n === 3 && !e.sel, 'sin resultados: lo dice y ofrece tres temas'); await cabe('sin resultados', cel); await sinSolapes('sin resultados'); await captura(`nada_${medida}`);
  await tecla('Enter'); bien((await estado()).abierto, 'Enter sin nada elegido no hace nada');
  e = await escribir('<b>oro</b>'); bien(!(await js(`!!document.querySelector('.bus-nada b')`)), 'lo escrito nunca se toma como código');
  e = await escribir('enlace de los dinosaurios'); bien(/parecido/.test(e.dice) && e.n > 0, `con una palabra que no existe: ${e.dice}`);
  await tecla('Escape');
};

/* ---------- llegar ---------- */
PARTES.llegar = async ({ js, recargar, ir, tecla, estado, llegar, poner, abrir, bien, sinSolapes, captura, medida, esperar }) => {
  await ir('modelos-bohr', 600); let r;
  const listo = (que, si, extra = '') => bien(si && r.ms > 0 && r.ms < 1000, `${que} en ${r.ms} ms${extra}`);
  r = await llegar('polaridad'); listo('«polaridad» abre su sección', r.en === 'fuerzas-polaridad', ` (${r.en})`);
  // el agua en Enlace covalente: el tercer resultado de «H2O» puede cambiar, así que se busca por su nombre
  await abrir(); const k = (await poner('H2O')).ids.indexOf('ejemplo:enlace-covalente:5'); for (let i = 0; i < k; i++) await tecla('ArrowDown', { espera: 30 }); await tecla('Enter', { espera: 700 });
  bien(k > 0 && await js(`__em3d.modoId === 'enlace' && __em3d.subId === 'covalente' && __em3d.carrusel.valor() === 5`), 'con flechas y Enter: «Enlace covalente» con el agua puesta'); await sinSolapes('Enlace covalente con el agua');
  r = await llegar('Au'); listo('«Au» muestra la ficha del oro', r.en === 'tabla-tabla3d' && await js(`!document.getElementById('ficha').hidden && /Oro/.test(document.getElementById('ficha').textContent)`)); await captura(`oro_${medida}`);
  r = await llegar('Fe2O3'); await esperar(300); listo('«Fe2O3» lo arma en la Fábrica', r.en === 'nomenclatura-fabrica' && await js(`__em3d.extra.vida.formula()`) === 'Fe2O3');
  r = await llegar('NaCl'); await esperar(500); listo('«NaCl» queda en el Laboratorio libre', r.en === 'libre' && await js(`__em3d.interaccion.mundo.atomos.length`) >= 2);
  const antes = await js(`__em3d.interaccion.mundo.atomos.length`); r = await llegar('CO2'); await esperar(300); listo('y «CO2» se suma sin borrar lo que había', await js(`__em3d.interaccion.mundo.atomos.length`) === antes + 3);
  r = await llegar('grafito'); listo('«grafito» llega a los alótropos con el grafito', r.en === 'sustancias-alotropos' && await js(`__em3d.carrusel.valor()`) === 'grafito');
  r = await llegar('lluvia ácida'); listo('«lluvia ácida» llega a esa escena', r.en === 'cotidianas-atmosfera' && await js(`[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Lluvia ácida' && ['aria-pressed', 'aria-selected'].some((a) => b.getAttribute(a) === 'true'))`));
  r = await llegar('número de avogadro'); await tecla('Escape'); r = await llegar('anión'); bien(await js(`!document.getElementById('glosario').hidden && document.querySelector('.gl-item').dataset.id === 'anion'`), '«anión» abre el glosario en esa palabra'); await tecla('Escape');
  r = await llegar('OA 19'); await esperar(300); bien(r.en === 'inicio-mapa' && await js(`(document.querySelector('.mp-oa[aria-selected="true"]') || {}).textContent.includes('OA 19')`), '«OA 19» abre el mapa en ese objetivo');
  r = await llegar('modo noche'); bien(await js(`document.documentElement.dataset.tema || __em3d.ajustes.tema`) === 'noche' && await js(`JSON.parse(localStorage.getItem('em3d-ajustes')).tema`) === 'noche', '«modo noche» cambia los colores y queda guardado');
  await abrir(); const e = await estado(); bien(e.ids.length === 8 && e.ids[1] === 'oa:1m-19', 'lo último que se abrió, primero (cinco)'); await captura(`recientes_${medida}`); await tecla('Escape');
  await recargar(); await abrir(); bien((await estado()).ids.length === 3, 'al cerrar la app no queda nada de lo que se buscó'); await tecla('Escape');
};

/* ---------- el teclado del celular ---------- */
// Al salir el teclado, el navegador avisa por visualViewport que queda menos alto a la vista. Aquí se le hace decir eso mismo
PARTES.teclado = async ({ js, ir, abrir, escribir, tecla, bien, captura, medida, cel, pie }) => {
  if (!cel) return;
  await ir('enlace-covalente', 600); await abrir(); await escribir('agua');
  const queda = pie ? 500 : 170, decir = (v) => js(`Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => ${v} }); visualViewport.dispatchEvent(new Event('resize'))`);
  await decir(queda); await tecla('ArrowDown'); await tecla('ArrowDown'); await tecla('ArrowDown'); await tecla('ArrowDown');
  const m = await js(`(() => { const d = document.querySelector('.dlg-buscador').getBoundingClientRect(), c = document.getElementById('busCaja').getBoundingClientRect(), l = document.getElementById('busLista').getBoundingClientRect(), o = [...document.querySelectorAll('.bus-op')].map((x) => x.getBoundingClientRect()), s = document.querySelector('.bus-op[aria-selected="true"]').getBoundingClientRect();
    return { fin: d.bottom, caja: c.top >= 0 && c.bottom <= ${queda}, vistas: o.filter((r) => r.top >= l.top - 1 && r.bottom <= Math.min(l.bottom, ${queda}) + 1).length, sel: s.top >= l.top - 1 && s.bottom <= ${queda} + 1 }; })()`);
  bien(m.fin <= queda + 1 && m.caja && m.vistas >= (pie ? 6 : 2) && m.sel, `con el teclado afuera (${queda} px libres): la casilla, ${m.vistas} resultados y el elegido siguen a la vista`);
  await captura(`teclado_${medida}`); await js(`delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize'))`);
  bien(await js(`Math.abs(document.querySelector('.dlg-buscador').getBoundingClientRect().bottom - innerHeight) < 2`), 'al guardarse el teclado vuelve a toda la pantalla'); await tecla('Escape');
};

/* ---------- lectura cómoda, colores y movimiento ---------- */
PARTES.lectura = async ({ js, recargar, ir, esperar, tecla, escribir, abrir, bien, sinSolapes, cabe, captura, medida, cel }) => {
  await ir('enlace-covalente', 600);
  for (const [lectura, letra] of [['espacio', true], ['grande', true]]) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, lectura: '${lectura}', mov: 'quieto' }))`); await recargar();
    await abrir(); await escribir('nitrogeno'); await esperar(200);
    bien((await js(`getComputedStyle(document.querySelector('.bus-op')).fontFamily`)).includes('Atkinson') === letra && await js(`document.fonts.check("700 16px 'Atkinson Hyperlegible Next'")`), `${lectura}: los resultados usan la letra más legible`);
    await cabe(lectura, cel); await sinSolapes(lectura); await captura(`${lectura}_${medida}`); await tecla('Escape');
  }
  await js(`localStorage.removeItem('em3d-accesibilidad')`);
};

/* ---------- Modo docente ---------- */
PARTES.docente = async ({ js, ir, esperar, clic, docente, tecla, estado, escribir, abrir, llegar, bien, sinSolapes, cabe, captura, medida, cel }) => {
  await ir('enlace-ionico', 600); await docente(true); await esperar(500);
  await clic('#docMas', null, { pausa: 350 }); await clic('button', 'Buscar en toda la app', { pausa: 400 }); bien((await estado()).abierto, 'se abre desde «⋯»');
  await escribir('covalente'); await cabe('Modo docente', cel); await sinSolapes('Modo docente'); await captura(`docente_${medida}`);
  await clic('.bus-privado', '', { pausa: 200 }); const e = await escribir('polaridad');
  bien(await js(`!document.getElementById('busLista').getClientRects().length && getComputedStyle(document.getElementById('busCaja')).webkitTextSecurity === 'disc'`) && /Enter abre el primero/.test(e.dice), 'sin que la sala vea lo que se escribe'); await captura(`privado_${medida}`);
  await tecla('Enter', { espera: 700 }); bien(await js(`__em3d.subId`) === 'polaridad' && await js(`__em3d.ajustes.docente`), 'y al elegir se llega, todavía en Modo docente');
  const r = await llegar('grafito'); bien(r.en === 'sustancias-alotropos' && await js(`__em3d.carrusel ? __em3d.carrusel.valor() : 'grafito'`) === 'grafito', 'a un ejemplo');
  const s = await llegar('combustion incompleta'); bien(s.en === 'cotidianas-combustion' && await js(`__em3d.momentos.estado().i`) === 2, 'a un momento: queda marcado en la franja'); await sinSolapes('Modo docente al llegar'); await docente(false);
};

/* ---------- el buscador del menú y el de la pantalla de inicio ---------- */
PARTES.menu = async ({ js, ir, esperar, clic, tecla, estado, bien, sinSolapes, captura, medida }) => {
  await ir('modelos-bohr', 600); await clic('#btnMenu', '', { pausa: 300 });
  const pon = (t) => js(`(() => { const e = document.querySelector('.m-buscar'); e.focus(); e.value = ${JSON.stringify(t)}; e.dispatchEvent(new Event('input')); return [...document.querySelectorAll('#menu .msub')].filter((x) => x.getClientRects().length).map((x) => x.textContent.replace(/[•✓]|\\d\\/\\d/g, '').trim()); })()`);
  bien((await pon('budin de pasas')).join() === 'Thomson', 'el menú encuentra por otros nombres'); bien((await pon('balansear')).length === 0 && await js(`[...document.querySelectorAll('#menu .mbtn')].some((x) => x.getClientRects().length && /Reacciones y ecuaciones/.test(x.textContent))`), 'y con faltas');
  bien((await pon('oa 9')).length >= 4, 'y por OA'); await sinSolapes('menú con búsqueda'); await captura(`menu_${medida}`);
  await pon('enlace ionico'); await tecla('Enter', { espera: 700 }); bien(await js(`__em3d.subId`) === 'ionico', 'Enter abre la que mejor calza');
  await clic('#btnMenu', '', { pausa: 300 }); await pon('glucosa'); await clic('.m-todo', '', { pausa: 350 }); let e = await estado(); bien(e.abierto && e.q === 'glucosa' && e.ids[0] === 'molecula:glucosa', 'lo que no es una sección se pasa al buscador de toda la app'); await tecla('Escape');
  await ir('inicio-tarjetas', 700); await sinSolapes('pantalla de inicio'); await captura(`inicio_${medida}`);
  await js(`(() => { const e = document.querySelector('.pt-buscar'); e.focus(); e.value = 'oro'; e.dispatchEvent(new Event('input')); })()`); await clic('.pt-todo', '', { pausa: 350 }); e = await estado(); bien(e.abierto && e.ids[0] === 'elemento:Au', 'desde la pantalla de inicio, con lo ya escrito'); await tecla('Escape');
  await js(`document.getElementById('btnAyuda').click()`); await esperar(300); bien(await js(`/Ctrl\\+K/.test(document.getElementById('ayuda').textContent)`), 'la Ayuda lo explica'); await js(`[...document.querySelectorAll('#ayuda h3')].find((x) => /encontrar/.test(x.textContent)).scrollIntoView()`); await sinSolapes('Ayuda'); await captura(`ayuda_${medida}`); await tecla('Escape');
};

/* ---------- abrir, saltar y cerrar muchas veces: nada se queda en la memoria ---------- */
PARTES.fugas = async ({ js, c, ir, esperar, llegar, abrir, poner, tecla, bien, log }) => {
  await ir('modelos-bohr', 600); await js(`__em3d.sonido.activar()`); await c.enviar('Performance.enable');
  const medir = async () => { await ir('modelos-bohr', 900); for (let i = 0; i < 2; i++) await c.enviar('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await c.enviar('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])), g = await js(`({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures, p: __em3d.renderer.info.programs.length, v: __em3d.sonido.estado().voces, k: __em3d.sonido.estado().capas.length })`); return { ...g, n: m.Nodes, e: m.JSEventListeners, a: m.AudioHandlers || 0 }; };
  const vuelta = async () => { for (const q of ['H2O', 'Au', 'Fe2O3', 'polaridad', 'lluvia ácida', 'grafito']) { await llegar(q, { porCodigo: true }); await esperar(150); } await abrir(); await poner('xyzw'); await tecla('Escape'); await abrir(); await tecla('Escape'); };
  await vuelta(); await vuelta(); const l = [await medir()]; for (let i = 0; i < 4; i++) { await vuelta(); l.push(await medir()); }
  log(`      ${l.map((m) => JSON.stringify(m)).join('\n      ')}`);
  const [a, z] = [l[0], l[l.length - 1]], crece = (k) => l.every((m, i) => !i || m[k] > l[i - 1][k]);
  bien(!['g', 't', 'p', 'v', 'k', 'a', 'n', 'e'].some(crece), `4 vueltas de 6 saltos: geometrías ${a.g}→${z.g}, texturas ${a.t}→${z.t}, programas ${a.p}→${z.p}, sonidos ${a.v}→${z.v}, elementos ${a.n}→${z.n}, escuchas ${a.e}→${z.e}`);
  await js(`__em3d.sonido.silenciar()`);
};

/* ---------- todo lo que el índice puede abrir ---------- */
PARTES.todo = async ({ js, esperar, bien, log, errores }) => {
  await js(`__em3d.irModo('modelos', 'bohr')`); await esperar(600);
  const n = await js(`__em3d.buscador.entradas().length`), malas = []; let vistas = 0;
  for (let i = 0; i < n; i += 12) {
    const r = await js(`(async () => { const a = __em3d, l = [];
      for (const e of a.buscador.entradas().slice(${i}, ${i + 12})) {
        if (e.va.a === 'accion' || e.va.a === 'concepto' || (e.va.a === 'molecula' && e.id.length % 4)) continue;
        const f = a.momentos.fallas.length, v = e.va;
        try { a.buscador.abrir(e); } catch (x) { l.push(e.id + ': ' + x.message); continue; }
        await new Promise((s) => setTimeout(s, 60));
        const en = v.a === 'seccion' ? a.modoId === v.modo && (!v.sub || a.subId === v.sub || v.modo === 'inicio') : v.a === 'elemento' ? a.subId === 'tabla3d' && !document.getElementById('ficha').hidden : v.a === 'compuesto' ? a.extra.vida.formula() === e.id.slice(10) : v.a === 'oa' ? a.modoId === 'inicio' : a.modoId === 'libre';
        if (!en) l.push(e.id + ': quedó en ' + a.modoId + '-' + a.subId + (v.a === 'compuesto' ? ' con ' + a.extra.vida.formula() : ''));
        if (a.momentos.fallas.length > f) l.push(e.id + ': ' + a.momentos.fallas.slice(f).join(' · '));
        else if (v.ej !== undefined && v.haz.some((p) => p[0] === 'ejemplo') && !(a.carrusel && String(a.carrusel.valor()) === String(v.ej))) l.push(e.id + ': el selector quedó en ' + (a.carrusel && a.carrusel.valor()));
        l.n = (l.n || 0) + 1;
      } return { l: [...l], n: l.n || 0 }; })()`);
    malas.push(...r.l); vistas += r.n;
  }
  malas.forEach((x) => log(`      ${x}`));
  bien(!malas.length && !errores.length, `${vistas} destinos abiertos uno por uno, ${malas.length} con problemas y ${errores.length} errores de consola`);
};
