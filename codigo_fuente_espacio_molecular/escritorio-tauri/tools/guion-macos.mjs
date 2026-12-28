// Fase 9D (macOS prioritario) con teclas y rueda reales en Edge sin pantalla. Con probar-clics.mjs:
//   node tools/probar-clics.mjs --guion=macos --salida=macos --tamanos=1366x768,1920x1080
// Sin Mac a mano, se SIMULA uno: Emulation.setUserAgentOverride cambia navigator.platform ("MacIntel") y userAgentData
// ("macOS"), que es lo que lee plataforma.js. Revisa:
//   1. Windows como siempre: rótulos con Ctrl y F1 a F11, Ctrl+Z / Ctrl+Y, ⌥R sin efecto, dos dedos = zoom.
//   2. Mac: rótulos ⌘ ⌥ ⌃ ⇧ ⌫ en Ayuda, botones, menú Clase y menú propio (⌃ + clic).
//   3. Deshacer y rehacer en Laboratorio libre y en Formación de enlaces (agregar, enlazar, borrar con Retroceso).
//   4. Que Retroceso, ⌥←, ⌘Z y ⌥R dentro de un <input> no toquen la escena.
//   5. ⌥R, ⌥T, ⌥I, ⌘?, ⌃⌘F, ⌥← y ⌥→, y la opción de dos dedos en Ajustes.
//   6. Gestos: pellizco, dos dedos orbitando, ⌥ + arrastrar, gestos de Safari, Retina y pérdida del contexto WebGL.
//   7. Guardar (⌘S): que la extensión que recibe guardarArchivo pase la validación de archivo.rs.
import fs from 'node:fs';
import path from 'node:path';

const FUENTE = path.resolve(import.meta.dirname, '..', '..');
const MOD = { alt: 1, ctrl: 2, meta: 4, shift: 8 };

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, mouseFuera, captura, solapes, ir, abrirPagina, ponerTam } = h;
  const [W, H] = h.tam;
  const Qs = JSON.stringify;
  const foto = (n) => captura(`${n}_${W}`);

  /* ---------- ayudantes ---------- */
  const VK = { Backspace: 8, ArrowLeft: 37, ArrowRight: 39, Escape: 27, Delete: 46 };
  async function tecla(key, { code, mod = 0, pausa = 250 } = {}) {
    const letra = key.length === 1 && /[a-z]/i.test(key);
    code = code || (letra ? `Key${key.toUpperCase()}` : key);
    const base = { key, code, modifiers: mod, windowsVirtualKeyCode: VK[key] || (letra ? key.toUpperCase().charCodeAt(0) : 0) };
    await c.enviar('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await esperar(pausa);
  }
  const rueda = (x, y, deltaX, deltaY, mod = 0) => c.enviar('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX, deltaY, modifiers: mod });
  const visible = (sel) => js(`(()=>{const e=document.querySelector(${Qs(sel)}); return !!e && !e.hidden && e.getBoundingClientRect().width > 0;})()`);
  const texto = (sel) => js(`(document.querySelector(${Qs(sel)})?.innerText || document.querySelector(${Qs(sel)})?.textContent || '').replace(/\\s+/g,' ').trim()`);
  const titulo = (sel) => js(`document.querySelector(${Qs(sel)})?.getAttribute('title') || ''`);
  const cuenta = () => js(`(()=>{const m=__em3d.extra.mundoLab; return m ? [m.atomos.length, m.enlaces.length, m.historial.length, m.futuro.length] : null;})()`);
  const camara = () => js(`(()=>{const a=__em3d, p=a.camera.position, t=a.controls.target; return { p: p.toArray(), t: t.toArray(), d: p.distanceTo(t), polar: Math.acos((p.y-t.y)/p.distanceTo(t)) };})()`);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  async function cerrarDialogos() { for (let i = 0; i < 3; i++) if (await js(`!!document.querySelector('.dlg:not([hidden]), #ayuda:not([hidden]), #ajustes:not([hidden])')`)) await tecla('Escape'); }
  const libreVacio = async () => {
    await ir('libre', 1500);
    await js(`(()=>{const m=__em3d.extra.mundoLab; m.limpiar(); m.historial=[]; m.futuro=[]; __em3d.ficha.ocultar();})()`);
    await esperar(300);
  };
  // lo mismo que hace la interfaz al agregar un átomo: guarda el paso y lo coloca
  const agregar = (s, x, y, z = 0) => js(`(()=>{const m=__em3d.extra.mundoLab; m.guardar(); const a=m.agregarAtomo(${Qs(s)}, new (__em3d.camera.position.constructor)(${x},${y},${z})); return m.atomos.indexOf(a);})()`);
  const uaOriginal = await js('navigator.userAgent');
  const simularMac = (v) => c.enviar('Emulation.setUserAgentOverride', v
    ? { userAgent: uaOriginal.replace(/\(Windows NT [^)]*\)/, '(Macintosh; Intel Mac OS X 10_15_7)'), platform: 'MacIntel', userAgentMetadata: { platform: 'macOS', platformVersion: '13.0.0', architecture: 'x86', model: '', mobile: false } }
    : { userAgent: uaOriginal, platform: 'Win32', userAgentMetadata: { platform: 'Windows', platformVersion: '10.0.0', architecture: 'x86', model: '', mobile: false } });
  const recargar = async () => { await abrirPagina(); await esperar(800); };

  await js('localStorage.clear()');

  /* ================= 1. Windows como siempre ================= */
  log('\n=== 1. Windows (sin cambios) ===');
  await simularMac(false);
  await recargar();
  comprobar(await js('navigator.platform') === 'Win32', 'la prueba parte como Windows (Win32)');
  comprobar((await titulo('#btnInicio')).endsWith('(F8)') && (await titulo('#btnPresentar')).endsWith('(F2)') && (await titulo('#btnAyuda')).endsWith('(F1)'), `títulos con F8, F2 y F1: ${await titulo('#btnInicio')}`);
  comprobar(await texto('#btnInicio .tecla-esq') === 'F8' && await texto('#btnCompleta .tecla-esq') === 'F11', 'los rótulos de los botones son F8 y F11');
  await ir('libre', 1500);
  await clic('#btnAyuda');
  const ayudaWin = await texto('#ayuda');
  comprobar(/Ctrl/.test(ayudaWin) && /F8/.test(ayudaWin) && !/[⌘⌥⌃⇧⌫]/.test(ayudaWin), 'la Ayuda usa Ctrl y F1 a F11, sin símbolos de Mac');
  comprobar(!/Pellizcar|⌥ \+ arrastrar/.test(ayudaWin), 'las filas de trackpad (solo Mac) no aparecen en Windows');
  await cerrarDialogos();
  await libreVacio();
  // deshacer y rehacer con Ctrl
  await agregar('H', -3, 0); await agregar('O', 0, 0); await agregar('H', 3, 0);
  comprobar((await cuenta())[0] === 3, 'tres átomos agregados');
  await tecla('z', { mod: MOD.ctrl });
  comprobar((await cuenta())[0] === 2, 'Ctrl+Z deshace');
  await tecla('y', { mod: MOD.ctrl });
  comprobar((await cuenta())[0] === 3, 'Ctrl+Y rehace');
  await tecla('z', { mod: MOD.ctrl });
  await tecla('Z', { code: 'KeyZ', mod: MOD.ctrl | MOD.shift });
  comprobar((await cuenta())[0] === 3, 'Ctrl+Mayús+Z rehace');
  await tecla('z', { mod: MOD.meta });
  comprobar((await cuenta())[0] === 3, 'la tecla Windows + Z no deshace');
  // teclas de Mac sin efecto en Windows
  const claseP = () => js(`document.getElementById('app').classList.contains('docente')`); // 1.4.0: ⌥R (Presentar) y ⌥T son el mismo Modo docente
  await tecla('r', { code: 'KeyR', mod: MOD.alt });
  comprobar(!(await claseP()), '⌥R no hace nada en Windows');
  // dos dedos en Windows: sigue siendo zoom (no orbita) y el pellizco no se toca
  await js(`__em3d.ficha.ocultar()`);
  const px = Math.round(W * 0.62), py = Math.round(H * 0.4);
  let a0 = await camara();
  await rueda(px, py, 0, 8);
  await esperar(500);
  let a1 = await camara();
  comprobar(Math.abs(a1.d - a0.d) > 1e-3 && Math.abs(a1.polar - a0.polar) < 1e-3, `Windows: dos dedos hacen zoom (${a0.d.toFixed(2)} → ${a1.d.toFixed(2)}) y no orbitan`);
  foto('1-windows');

  /* ================= 2. Mac simulado ================= */
  log('\n=== 2. macOS simulado ===');
  await simularMac(true);
  await recargar();
  comprobar(await js('navigator.platform') === 'MacIntel' && await js('navigator.userAgentData && navigator.userAgentData.platform') === 'macOS', 'la prueba ahora es un Mac (MacIntel / macOS)');
  comprobar((await titulo('#btnInicio')).endsWith('(⌥I)') && (await titulo('#btnPresentar')).endsWith('(⌥R)') && (await titulo('#btnAyuda')).endsWith('(⌘?)'), `títulos con ⌥I, ⌥R y ⌘?: ${await titulo('#btnInicio')} · ${await titulo('#btnPresentar')} · ${await titulo('#btnAyuda')}`);
  comprobar(await texto('#btnInicio .tecla-esq') === '⌥I' && await texto('#btnCompleta .tecla-esq') === '⌃⌘F' && await texto('#btnAyuda .tecla-esq') === '⌘?', 'los rótulos de los botones: ⌥I, ⌃⌘F y ⌘?');
  await ir('libre', 1500);
  await clic('#btnAyuda');
  const ayudaMac = await texto('#ayuda');
  for (const s of ['⌘', '⌥', '⌃', '⇧', '⌫']) comprobar(ayudaMac.includes(s), `la Ayuda muestra ${s}`);
  comprobar(!/\bCtrl\b/.test(ayudaMac), 'la Ayuda ya no dice Ctrl');
  comprobar(/Pellizcar/.test(ayudaMac) && /arrastrar/.test(ayudaMac), 'la Ayuda explica el trackpad, ⌥ + arrastrar y ⌃ + clic');
  await foto('2-ayuda-mac');
  // ⌘? cierra la Ayuda abierta (la misma tecla que la abre)
  await tecla('?', { code: 'Slash', mod: MOD.meta | MOD.shift });
  comprobar(!(await visible('#ayuda')), '⌘? cierra la Ayuda cuando está abierta');
  await tecla('?', { code: 'Slash', mod: MOD.meta | MOD.shift });
  comprobar(await visible('#ayuda'), '⌘? abre la Ayuda');
  await tecla('Escape');
  comprobar(!(await visible('#ayuda')), 'Esc cierra la Ayuda');
  await cerrarDialogos();
  await clic('#btnClase');
  comprobar(await texto('#claseCaja .cl-docente kbd') === '⌥T', `el menú Clase rotula el Modo docente como ⌥T (${await texto('#claseCaja .cl-docente kbd')})`);
  await foto('2-clase-mac');
  await tecla('Escape');
  await cerrarDialogos();
  // ⌃ + clic sobre el espacio abre el menú propio (en Mac no llega button 2)
  await js(`(()=>{const r=__em3d.renderer.domElement.getBoundingClientRect(); __em3d.renderer.domElement.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,ctrlKey:true,clientX:r.left+r.width*0.6,clientY:r.top+r.height*0.4}));})()`);
  await esperar(300);
  comprobar(await visible('.menu-propio'), '⌃ + clic abre el menú propio');
  const menuMac = await texto('.menu-propio');
  comprobar(/⌥I/.test(menuMac) && /⌥R/.test(menuMac) && /⌃⌘F/.test(menuMac) && /⌘\?/.test(menuMac) && !/F11/.test(menuMac), `el menú propio rotula ⌥I, ⌥R, ⌃⌘F y ⌘? (${menuMac})`);
  await foto('2-menu-mac');
  await tecla('Escape');
  comprobar(!(await visible('.menu-propio')), 'Esc cierra el menú propio');
  // la tecla "bajar" se llama ⌃ Control
  comprobar(await js(`document.body.textContent.length > 0`), 'la página sigue viva');
  const sol = await solapes();
  comprobar(!sol.length, `Mac simulado: sin solapes${sol.length ? `: ${sol.join(' · ')}` : ''}`);

  /* ================= 3. Deshacer y rehacer: Laboratorio libre ================= */
  log('\n=== 3. Deshacer y rehacer (Laboratorio libre) ===');
  await libreVacio();
  const i0 = await agregar('H', -3, 0), i1 = await agregar('O', 0, 0), i2 = await agregar('H', 3, 0);
  let n = await cuenta();
  comprobar(n[0] === 3 && n[1] === 0, `3 átomos y 0 enlaces (${n})`);
  await js(`(()=>{const m=__em3d.extra.mundoLab; const r = m.enlazar(m.atomos[${i0}], m.atomos[${i1}]); window.__enl = r.ok !== false;})()`);
  n = await cuenta();
  comprobar(n[0] === 3 && n[1] === 1, `enlazar H–O: 3 átomos y 1 enlace (${n})`);
  // borrar con Retroceso el átomo seleccionado (el tercero, sin enlace)
  await js(`(()=>{const m=__em3d.extra.mundoLab; m.seleccionar(m.atomos[${i2}]);})()`);
  await tecla('Backspace');
  n = await cuenta();
  comprobar(n[0] === 2 && n[1] === 1, `Retroceso (⌫) borra el átomo seleccionado: 2 átomos y 1 enlace (${n})`);
  // en Mac, Ctrl+Z no deshace; ⌘Z sí
  await tecla('z', { mod: MOD.ctrl });
  comprobar((await cuenta())[0] === 2, 'en Mac, Ctrl+Z no deshace');
  await tecla('z', { mod: MOD.meta });
  n = await cuenta();
  comprobar(n[0] === 3 && n[1] === 1, `⌘Z (1.ª): vuelve el átomo borrado → 3 átomos y 1 enlace (${n})`);
  await tecla('z', { mod: MOD.meta });
  n = await cuenta();
  comprobar(n[0] === 3 && n[1] === 0, `⌘Z (2.ª): se deshace el enlace → 3 átomos y 0 enlaces (${n})`);
  await tecla('Z', { code: 'KeyZ', mod: MOD.meta | MOD.shift });
  n = await cuenta();
  comprobar(n[0] === 3 && n[1] === 1, `⇧⌘Z: se rehace el enlace → 3 átomos y 1 enlace (${n})`);
  await tecla('y', { mod: MOD.meta });
  comprobar((await cuenta())[1] === 1, '⌘Y no rehace en Mac');
  // un cambio nuevo cierra el camino de “rehacer”
  await agregar('H', 6, 0);
  n = await cuenta();
  comprobar(n[3] === 0, `un cambio nuevo vacía la pila de rehacer (${n})`);
  await tecla('Z', { code: 'KeyZ', mod: MOD.meta | MOD.shift });
  comprobar((await cuenta())[0] === 4, '⇧⌘Z sin nada que rehacer no cambia nada');
  // los botones del panel (están en la pestaña «Acciones»)
  await clic('#panel [role=tab]', 'Acciones');
  comprobar(await js(`[...document.querySelectorAll('#panel button')].some(b => /^Rehacer/.test(b.textContent))`), 'el panel tiene el botón Rehacer');
  comprobar(/⌘Z/.test(await js(`[...document.querySelectorAll('#panel button')].find(b => /^Deshacer/.test(b.textContent))?.textContent || ''`)), 'el botón Deshacer rotula ⌘Z');
  await clic('#panel button', 'Deshacer');
  n = await cuenta();
  comprobar(n[0] === 3 && n[3] === 1, `botón Deshacer: 3 átomos y 1 paso para rehacer (${n})`);
  await clic('#panel button', 'Rehacer');
  n = await cuenta();
  comprobar(n[0] === 4 && n[3] === 0, `botón Rehacer: vuelve a 4 átomos (${n})`);
  // pila de 50 pasos
  await libreVacio();
  for (let i = 0; i < 60; i++) await js(`(()=>{const m=__em3d.extra.mundoLab; m.guardar();})()`);
  comprobar((await cuenta())[2] === 50, `la pila de deshacer no pasa de 50 pasos (${(await cuenta())[2]})`);
  // al cambiar de sección se vacía
  await ir('enlace-formacion', 1500);
  await ir('libre', 1500);
  n = await cuenta();
  comprobar(n[2] === 0 && n[3] === 0, `al volver a la sección, la pila de deshacer y rehacer está vacía (${n})`);

  /* ================= 3b. Formación de enlaces ================= */
  log('\n=== 3b. Deshacer y rehacer (Formación de enlaces) ===');
  await ir('enlace-formacion', 1500);
  const nat = () => js(`__em3d.extra.formacion.atomos().length`);
  comprobar(await nat() === 2, `parte con el H y el Cl de ejemplo (${await nat()})`);
  // desde la 1.4.1 los ejemplos se eligen en el carrusel de la barra
  await js(`(__em3d.carrusel.elegir('H₂O'), 1)`); await esperar(500);
  await js(`(__em3d.carrusel.elegir('CH₄'), 1)`); await esperar(500);
  comprobar(await nat() === 5, `ejemplo CH₄: 5 átomos (${await nat()})`);
  await tecla('z', { mod: MOD.meta });
  comprobar(await nat() === 3, `⌘Z: vuelve el H₂O, 3 átomos (${await nat()})`);
  await tecla('z', { mod: MOD.meta });
  comprobar(await nat() === 2, `⌘Z: vuelven el H y el Cl de ejemplo, 2 átomos (${await nat()})`);
  await tecla('Z', { code: 'KeyZ', mod: MOD.meta | MOD.shift });
  comprobar(await nat() === 3, `⇧⌘Z: se rehace el H₂O, 3 átomos (${await nat()})`);
  await tecla('Z', { code: 'KeyZ', mod: MOD.meta | MOD.shift });
  comprobar(await nat() === 5, `⇧⌘Z: se rehace el CH₄, 5 átomos (${await nat()})`);
  await clic('.acciones button', 'Deshacer');
  comprobar(await nat() === 3, `botón Deshacer: 3 átomos (${await nat()})`);
  await clic('.acciones button', 'Rehacer');
  comprobar(await nat() === 5, `botón Rehacer: 5 átomos (${await nat()})`);
  // borrar con Retroceso el átomo bajo el cursor
  const pos = await js(`(()=>{const a=__em3d.extra.formacion.atomos()[1], q=a.g.getWorldPosition(a.g.position.clone()).project(__em3d.camera), r=__em3d.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];})()`);
  await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pos[0], y: pos[1] });
  await esperar(250);
  await tecla('Backspace');
  comprobar(await nat() === 4, `Retroceso (⌫) borra el átomo bajo el cursor: 4 átomos (${await nat()})`);
  await tecla('z', { mod: MOD.meta });
  comprobar(await nat() === 5, `⌘Z deshace el borrado: 5 átomos (${await nat()})`);
  await mouseFuera();

  /* ================= 4. Nada de esto toca la escena dentro de un campo de texto ================= */
  log('\n=== 4. Dentro de un campo de texto ===');
  await libreVacio();
  await agregar('H', -3, 0); await agregar('O', 0, 0);
  await js(`(()=>{const m=__em3d.extra.mundoLab; m.seleccionar(m.atomos[1]); __em3d.ponerDocente(true);})()`);
  await js(`window.__pasos = 0; const pm = __em3d.momentos.paso; __em3d.momentos.paso = (d) => { window.__pasos++; return pm(d); };`);
  await js(`(()=>{const i=document.createElement('input'); i.id='prueba-campo'; i.type='text'; i.style.cssText='position:fixed;left:8px;bottom:8px;z-index:9999'; document.body.append(i); i.focus();})()`);
  const antes = await cuenta(), modoAntes = await js(`__em3d.modoId`);
  await tecla('Backspace');
  await tecla('ArrowLeft', { mod: MOD.alt });
  await tecla('ArrowRight', { mod: MOD.alt });
  await tecla('z', { mod: MOD.meta });
  await tecla('Z', { code: 'KeyZ', mod: MOD.meta | MOD.shift });
  await tecla('r', { code: 'KeyR', mod: MOD.alt });
  await tecla('t', { code: 'KeyT', mod: MOD.alt });
  await tecla('i', { code: 'KeyI', mod: MOD.alt });
  const despues = await cuenta();
  comprobar(JSON.stringify(antes) === JSON.stringify(despues), `Retroceso, ⌥←, ⌥→, ⌘Z, ⇧⌘Z, ⌥R, ⌥T y ⌥I dentro de un <input> no tocan la escena (${antes} → ${despues})`);
  comprobar(await js(`window.__pasos`) === 0, '⌥← y ⌥→ dentro del campo no cambian de momento');
  comprobar(await js(`__em3d.modoId`) === modoAntes && await claseP() && await js(`!!__em3d.ajustes.docente`), 'ni cambian de sección ni salen del Modo docente');
  await js(`document.getElementById('prueba-campo').blur()`);
  // ya fuera del campo, las mismas teclas sí valen
  await tecla('ArrowRight', { mod: MOD.alt });
  await tecla('ArrowLeft', { mod: MOD.alt });
  comprobar(await js(`window.__pasos`) === 2, '⌥← y ⌥→ fuera del campo pasan los momentos en Modo docente');
  await js(`document.getElementById('prueba-campo').remove(); __em3d.ponerDocente(false); __em3d.pasoRuta && 0;`);

  /* ================= 5. Teclas alternativas ================= */
  log('\n=== 5. ⌥R, ⌥T, ⌥I, ⌘?, ⌃⌘F ===');
  await tecla('r', { code: 'KeyR', mod: MOD.alt });
  await cerrarDialogos(); // al entrar ofrece «Elegir la clase»
  comprobar(await claseP(), '⌥R activa el Modo docente');
  await tecla('r', { code: 'KeyR', mod: MOD.alt });
  comprobar(!(await claseP()), '⌥R lo desactiva');
  await tecla('t', { code: 'KeyT', mod: MOD.alt });
  await cerrarDialogos();
  comprobar(await js(`!!__em3d.ajustes.docente`), '⌥T activa el Modo docente');
  await tecla('t', { code: 'KeyT', mod: MOD.alt });
  comprobar(!(await js(`!!__em3d.ajustes.docente`)), '⌥T lo desactiva');
  // con ® (lo que escribe ⌥R en Mac) y con la letra normal
  await tecla('®', { code: 'KeyR', mod: MOD.alt });
  await cerrarDialogos();
  comprobar(await claseP(), '⌥R vale aunque la tecla escriba ® (se lee e.code)');
  await tecla('r', { code: 'KeyR', mod: MOD.alt });
  await js(`window.__pc = 0; __em3d.pantallaCompleta = () => { window.__pc++; };`);
  await tecla('f', { code: 'KeyF', mod: MOD.meta | MOD.ctrl });
  comprobar(await js(`window.__pc`) === 1, '⌃⌘F pide la pantalla completa');
  await tecla('?', { code: 'Minus', mod: MOD.meta | MOD.shift });
  comprobar(await visible('#ayuda'), '⌘? abre la Ayuda también en un teclado en español latino (el ? está en otra tecla)');
  await tecla('Escape');
  await tecla('i', { code: 'KeyI', mod: MOD.alt, pausa: 900 });
  comprobar(await js(`__em3d.modoId`) === 'inicio', '⌥I vuelve a la pantalla de inicio');
  // las teclas reservadas de macOS no hacen nada en la app
  for (const [k, cd] of [['h', 'KeyH'], ['q', 'KeyQ'], ['w', 'KeyW'], ['m', 'KeyM']]) {
    await tecla(k, { code: cd, mod: MOD.meta });
  }
  comprobar(await js(`__em3d.modoId`) === 'inicio' && !(await claseP()), '⌘H, ⌘Q, ⌘W y ⌘M no los usa la página');
  // opción de dos dedos en Ajustes
  await ir('libre', 1500);
  await tecla('Escape');
  await esperar(300);
  await js(`document.getElementById('ajt-movimiento').click()`); await esperar(200); // ahí está «Dos dedos en el trackpad»
  const ajTxt = await texto('#ajustes');
  comprobar(/Dos dedos en el trackpad/i.test(ajTxt) && /Orbitar/i.test(ajTxt) && /Hacer zoom/i.test(ajTxt), 'Ajustes tiene «Dos dedos en el trackpad: Orbitar / Hacer zoom»');
  comprobar(await js(`[...document.querySelectorAll('#ajustes .segb')].find(b => b.textContent.startsWith('Orbitar'))?.getAttribute('aria-pressed')`) === 'true', 'en Mac, “Orbitar” viene elegido');
  comprobar(/⌥ Opción/.test(ajTxt), 'Ajustes explica ⌥ + arrastrar');
  await foto('5-ajustes-mac');
  await tecla('Escape');

  /* ================= 6. Trackpad, Magic Mouse y gestos ================= */
  log('\n=== 6. Trackpad y Magic Mouse ===');
  await libreVacio();
  await cerrarDialogos();
  a0 = await camara();
  // dos dedos (deltas chicos, con movimiento de lado): orbitan
  for (let i = 0; i < 6; i++) { await rueda(px, py, 30, 4); await esperar(30); }
  await esperar(400);
  a1 = await camara();
  comprobar(dist(a0.p, a1.p) > 0.2 && Math.abs(a1.d - a0.d) < 0.02 && dist(a0.t, a1.t) < 1e-6, `dos dedos orbitan: la cámara se movió ${dist(a0.p, a1.p).toFixed(2)} sin cambiar la distancia (${a0.d.toFixed(2)} → ${a1.d.toFixed(2)})`);
  // ... sin pasarse de los polos
  for (let i = 0; i < 80; i++) await rueda(px, py, 0, -40);
  a1 = await camara();
  comprobar(a1.polar > 0.0 && a1.polar < Math.PI, `orbitar no cruza los polos (ángulo polar ${a1.polar.toFixed(3)})`);
  // la rueda clásica (saltos de 100) sigue haciendo zoom
  a0 = await camara();
  await rueda(px, py, 0, 100);
  await esperar(500);
  a1 = await camara();
  comprobar(a1.d > a0.d + 0.05, `la rueda clásica sigue haciendo zoom (${a0.d.toFixed(2)} → ${a1.d.toFixed(2)})`);
  // pellizco: zoom suave y dentro de los límites
  a0 = await camara();
  await rueda(px, py, 0, -6, MOD.ctrl);
  await esperar(400);
  a1 = await camara();
  const razon = a1.d / a0.d;
  comprobar(razon < 1 && razon > 0.9, `un evento de pellizco acerca poco (×${razon.toFixed(3)}): zoom suave`);
  for (let i = 0; i < 150; i++) await rueda(px, py, 0, -40, MOD.ctrl);
  await esperar(500);
  a1 = await camara();
  const lim = await js(`[__em3d.controls.minDistance, __em3d.controls.maxDistance]`);
  comprobar(a1.d >= lim[0] - 1e-3, `el pellizco muy rápido no pasa el límite de la cámara (${a1.d.toFixed(2)} ≥ ${lim[0]})`);
  for (let i = 0; i < 400; i++) await rueda(px, py, 0, 40, MOD.ctrl);
  await esperar(500);
  a1 = await camara();
  comprobar(a1.d <= lim[1] + 1e-3, `ni al alejar (${a1.d.toFixed(2)} ≤ ${lim[1]})`);
  comprobar(await js(`window.visualViewport.scale`) === 1, 'el pellizco no agranda toda la página');
  // Ajustes: dos dedos = zoom
  await js(`__em3d.ajustes.dosDedos = 'zoom'`);
  await js(`__em3d.irA(__em3d.controls.target.clone(), 20, undefined, 0)`); await esperar(400);
  a0 = await camara();
  await rueda(px, py, 0, 8);
  await esperar(500);
  a1 = await camara();
  comprobar(Math.abs(a1.d - a0.d) > 1e-3 && Math.abs(a1.polar - a0.polar) < 1e-3, `con “Hacer zoom”, dos dedos hacen zoom y no orbitan (${a0.d.toFixed(2)} → ${a1.d.toFixed(2)})`);
  await js(`delete __em3d.ajustes.dosDedos`);
  // ⌥ + arrastrar: desplaza la vista (pan) en vez de girar
  // la cámara venía casi en el polo (por la prueba de órbita): a media altura, girar y desplazar se notan bien
  const vista = () => js(`(()=>{const V = __em3d.camera.position.constructor; __em3d.irA(new V(0,0,0), 20, new V(0.3,0.45,1), 0);})()`);
  await vista(); await esperar(500);
  const mouse = (type, x, y, extra = {}) => c.enviar('Input.dispatchMouseEvent', { type, x, y, ...extra });
  async function arrastre(mod) {
    const x0 = Math.round(W * 0.6), y0 = Math.round(H * 0.5);
    await mouse('mouseMoved', x0, y0, { modifiers: mod });
    await mouse('mousePressed', x0, y0, { button: 'left', buttons: 1, clickCount: 1, modifiers: mod });
    for (let i = 1; i <= 8; i++) { await mouse('mouseMoved', x0 + 14 * i, y0 + 5 * i, { button: 'left', buttons: 1, modifiers: mod }); await esperar(30); }
    await mouse('mouseReleased', x0 + 112, y0 + 40, { button: 'left', buttons: 0, clickCount: 1, modifiers: mod });
    await esperar(600);
  }
  a0 = await camara();
  await arrastre(MOD.alt);
  a1 = await camara();
  const off0 = [a0.p[0] - a0.t[0], a0.p[1] - a0.t[1], a0.p[2] - a0.t[2]], off1 = [a1.p[0] - a1.t[0], a1.p[1] - a1.t[1], a1.p[2] - a1.t[2]];
  comprobar(dist(a0.t, a1.t) > 0.3 && dist(off0, off1) < 0.05, `⌥ + arrastrar desplaza la vista: el punto que mira se movió ${dist(a0.t, a1.t).toFixed(2)} y el ángulo no cambió`);
  comprobar(await js(`__em3d.controls.mouseButtons.LEFT`) === 0, 'al soltar, el botón izquierdo vuelve a girar');
  a0 = await camara();
  await vista(); await esperar(500);
  a0 = await camara();
  await arrastre(0);
  a1 = await camara();
  comprobar(dist(a0.t, a1.t) < 0.05 && dist(a0.p, a1.p) > 0.3, `arrastrar sin ⌥ sigue girando la vista (se movió ${dist(a0.p, a1.p).toFixed(2)}; el punto que mira, ${dist(a0.t, a1.t).toFixed(4)})`);
  // gestos de Safari: no hacen zoom a toda la página, y sirven de respaldo del pellizco
  await js(`__em3d.irA(__em3d.controls.target.clone(), 20, undefined, 0)`); await esperar(400);
  a0 = await camara();
  const gesto = await js(`(()=>{
    const el = __em3d.renderer.domElement, ev = (t, s) => { const e = new Event(t, { bubbles: true, cancelable: true }); e.scale = s; el.dispatchEvent(e); return e.defaultPrevented; };
    return [ev('gesturestart', 1), ev('gesturechange', 1.1), ev('gesturechange', 1.2), ev('gestureend', 1.2)];
  })()`);
  await esperar(500);
  a1 = await camara();
  comprobar(gesto.every(Boolean), 'gesturestart, gesturechange y gestureend se frenan (sin zoom de la página)');
  comprobar(a1.d < a0.d - 0.2, `el gesto de Safari acerca la escena cuando no llegó la rueda (${a0.d.toFixed(2)} → ${a1.d.toFixed(2)})`);
  await js(`__em3d.irA(__em3d.controls.target.clone(), 20, undefined, 0)`);

  /* ================= 7. Guardar (⌘S) y la extensión de archivo.rs ================= */
  log('\n=== 7. Guardar ===');
  await libreVacio();
  await agregar('H', -2, 0); await agregar('O', 1, 0);
  await js(`window.__g = null; window.escritorio = { guardarArchivo: async (nombre, blob, descripcion, ext) => { window.__g = { nombre, ext, descripcion, esBlob: blob instanceof Blob, bytes: blob.size }; return 'dialogo'; } };`);
  await tecla('s', { mod: MOD.ctrl });
  comprobar(await js(`window.__g`) === null, 'en Mac, Ctrl+S no guarda');
  await tecla('s', { mod: MOD.meta, pausa: 600 });
  const g = await js(`window.__g`);
  comprobar(!!g && g.esBlob && g.bytes > 20, `⌘S guarda la construcción (${g ? g.nombre : 'nada'}, ${g ? g.bytes : 0} bytes)`);
  // la misma validación que hace archivo.rs: sin el punto inicial, de 1 a 10 letras o números
  const extValida = (e) => { const x = String(e).trim().replace(/^\.+/, '').toLowerCase(); return x.length > 0 && x.length <= 10 && /^[a-z0-9]+$/.test(x); };
  comprobar(!!g && g.ext === '.json' && extValida(g.ext), `la extensión “${g && g.ext}” pasa la validación de archivo.rs (el punto inicial se quita allí)`);
  comprobar(!!g && /\.em3d\.json$/.test(g.nombre), `el nombre termina en .em3d.json (${g && g.nombre})`);
  // todas las extensiones que la página le manda a guardarArchivo (png, csv, json)
  const exts = new Set();
  const barrer = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) barrer(p); else if (p.endsWith('.js')) for (const m of fs.readFileSync(p, 'utf8').matchAll(/guardarComo\([^;]*?,\s*'([^']+)',\s*'(\.?[a-z0-9]+)',\s*'[^']*'\)/g)) exts.add(m[2]); } };
  barrer(path.join(FUENTE, 'src'));
  comprobar(exts.size >= 3 && [...exts].every(extValida), `todas las extensiones que se mandan a guardar son válidas para archivo.rs: ${[...exts].join(' ')}`);
  await js(`delete window.escritorio`);

  /* ================= 8. Retina y pérdida del contexto WebGL ================= */
  log('\n=== 8. Retina y WebGL ===');
  await c.enviar('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 2, mobile: false });
  await recargar();
  const dpr = await js(`({ dpr: devicePixelRatio, max: __em3d.calidad.max, actual: __em3d.renderer.getPixelRatio() })`);
  comprobar(dpr.dpr === 2 && dpr.max === 2 && dpr.actual <= 2, `Retina en Mac: nitidez hasta 2 (pantalla ${dpr.dpr}, tope ${dpr.max}, ahora ${dpr.actual})`);
  await js(`__em3d.calidad.poner('media')`);
  comprobar(await js(`__em3d.calidad.max`) <= 1.25, 'la calidad “Media” sigue limitando la nitidez');
  await js(`__em3d.calidad.poner('auto')`);
  await ir('libre', 1500);
  const lleno = () => js(`(()=>{
    const a = __em3d, r = a.renderer; r.setClearColor(0xffffff, 1); r.render(a.scene, a.camera);
    const c2 = document.createElement('canvas'); c2.width = r.domElement.width; c2.height = r.domElement.height;
    const cx = c2.getContext('2d'); cx.drawImage(r.domElement, 0, 0);
    const d = cx.getImageData(0, 0, c2.width, c2.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) n++;
    r.setClearColor(0x000000, 0); a.despertar(); return n;
  })()`);
  const antesPix = await lleno();
  comprobar(antesPix > 500, `la escena se dibuja antes de perder el contexto (${antesPix} píxeles con color)`);
  const errAntes = h.errores.length;
  await js(`(()=>{const e = __em3d.renderer.getContext().getExtension('WEBGL_lose_context'); window.__perdido = false; window.__ext = e; __em3d.renderer.domElement.addEventListener('webglcontextlost', () => { window.__perdido = true; }); e.loseContext();})()`);
  await esperar(500);
  comprobar(await js(`window.__perdido && __em3d.renderer.getContext().isContextLost()`), 'el contexto WebGL se perdió');
  await js(`window.__ext.restoreContext()`);
  await esperar(1800);
  comprobar(await js(`!__em3d.renderer.getContext().isContextLost()`), 'el contexto WebGL volvió sin recargar la página');
  const despuesPix = await lleno();
  comprobar(despuesPix > antesPix * 0.5, `la escena vuelve a dibujarse (${antesPix} → ${despuesPix} píxeles con color)`);
  comprobar(h.errores.length === errAntes, `perder y recuperar el contexto no dejó errores nuevos (${h.errores.slice(errAntes).join(' | ')})`);
  await foto('8-despues-del-contexto');

  /* ================= 9. Vuelta a Windows ================= */
  log('\n=== 9. Vuelta a Windows ===');
  await simularMac(false);
  await js('localStorage.clear()');
  await ponerTam(h.tam);
  await recargar();
  comprobar(await js('navigator.platform') === 'Win32' && (await titulo('#btnInicio')).endsWith('(F8)'), 'de vuelta a Windows: rótulos F8, F2, F11 y Ctrl como siempre');
  await mouseFuera();
}
