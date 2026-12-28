// Accesibilidad (1.5.0, bloque B): Ajustes, atajos de una letra, girar con el teclado, lectura cómoda, calma, colores de los átomos y voz.
// Todo se prueba con clics y teclas de verdad, y se recarga la página para ver que cada elección queda guardada.
//
//   node tools/probar-clics.mjs --guion=acceso --tamanos=1366x768,390x844 --salida=b150
//   ACCESO=atajos,lectura node tools/probar-clics.mjs --guion=acceso --salida=b150        solo algunas partes
const PARTES = {};
const TECLA = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Escape: 27, F1: 112, F2: 113, Pause: 19, Enter: 13 };

export async function correr(h) {
  const pedidas = (process.env.ACCESO || '').split(',').filter(Boolean), [W, H] = h.tam;
  const u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length && !pedidas.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`acceso:${n}`);
    await u.limpio();
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520 });
  }
  await u.limpio();
}

function utiles(h, medida) {
  const { js, c, esperar, comprobar, clic, solapes } = h;
  // una tecla de verdad, con sus modificadores
  const tecla = async (key, { alt = false, ctrl = false, codigo } = {}) => {
    const suelta = [...key].length === 1, code = codigo || (/^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : /^\d$/.test(key) ? `Digit${key}` : key);
    const b = { key, code, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0), modifiers: (alt ? 1 : 0) + (ctrl ? 2 : 0) };
    await c.enviar('Input.dispatchKeyEvent', { type: suelta && !alt && !ctrl ? 'keyDown' : 'rawKeyDown', ...b, ...(suelta && !alt && !ctrl ? { text: key } : {}) });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(120);
  };
  const recargar = async () => { await h.abrirPagina(); await esperar(300); };
  return {
    medida, tecla, recargar,
    bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    limpio: async () => { await js(`['em3d-accesibilidad'].forEach((k) => localStorage.removeItem(k))`); await recargar(); },
    guardado: () => js(`JSON.parse(localStorage.getItem('em3d-accesibilidad') || 'null')`),
    raiz: () => js(`({ ...document.documentElement.dataset })`),
    ajustes: async () => { await js(`document.activeElement && document.activeElement.blur()`); if (await js(`document.getElementById('ajustes').hidden`)) await tecla('Escape'); await esperar(250); },
    // elegir en un grupo de Accesibilidad
    elegir: async (grupo, texto) => clic(`#ajAcceso [aria-label="${grupo}"] :is(button, summary)`, texto, { pausa: 350 }),
    sinSolapes: async (que) => { const s = await solapes(); comprobar(!s.length, `${medida}: ${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    // la cámara, para saber si algo la movió
    camara: () => js(`(()=>{const a=__em3d,p=a.camera.position,t=a.controls.target;return { p:[p.x,p.y,p.z], t:[t.x,t.y,t.z], d:p.distanceTo(t), az:a.controls.getAzimuthalAngle()*180/Math.PI, po:a.controls.getPolarAngle()*180/Math.PI };})()`),
  };
}

/* ---------- atajos de una letra y girar con el teclado ---------- */
PARTES.atajos = async ({ js, ir, esperar, tecla, bien, ajustes, elegir, guardado, recargar, camara, raiz, captura, medida, sinSolapes, cel }) => {
  await ir('modelos-bohr', 700);
  const sonido = () => js(`document.getElementById('btnSonido').getAttribute('aria-pressed')`), oculta = () => js(`document.getElementById('app').classList.contains('sin-ui')`);
  const s0 = await sonido(); await tecla('u'); const s1 = await sonido(); await tecla('u');
  bien(s0 !== s1 && await sonido() === s0, 'de fábrica, U cambia el sonido');
  await ajustes(); await sinSolapes('Ajustes'); await elegir('Atajos de una letra', 'Apagados');
  bien((await guardado()).teclas === 'no', 'apagarlos queda guardado');
  await captura(`atajos_${medida}`);
  await recargar(); await ir('modelos-bohr', 700);
  await tecla('u'); await tecla('h');
  bien(await sonido() === s0 && !(await oculta()) && (await raiz()).teclas === 'no', 'apagados, y después de recargar, U y H no hacen nada');
  if (!cel) bien(await js(`[...document.querySelectorAll('.tecla-esq[data-suelta]')].length > 0 && [...document.querySelectorAll('.tecla-esq[data-suelta]')].every((e) => !e.getClientRects().length)`), 'apagados: los botones no anuncian esas letras');
  await tecla('F2'); await esperar(500); const doc = await js(`__em3d.ajustes.docente`); await tecla('Escape'); await tecla('F2'); // al entrar ofrece elegir la clase await esperar(500);
  bien(doc && !(await js(`__em3d.ajustes.docente`)), 'apagados: F2 sigue entrando y saliendo del Modo docente');
  // escribir en una casilla no cambia
  await js(`__em3d.abrirGlosario()`); await esperar(300);
  const casilla = await js(`(()=>{const i=document.querySelector('.dlg-glosario input'); if(!i) return false; i.focus(); return true;})()`);
  for (const k of 'sal') await tecla(k);
  bien(casilla && await js(`document.querySelector('.dlg-glosario input').value`) === 'sal', 'apagados: en una casilla se escribe igual');
  await tecla('Escape'); await tecla('Escape'); await js(`document.getElementById('ajustes').hidden || __em3d.antesDeVentana()`);
  await ajustes(); await elegir('Atajos de una letra', 'Solo con Alt'); await tecla('Escape'); await esperar(200);
  await tecla('u'); const sola = await sonido(); await tecla('u', { alt: true }); const conAlt = await sonido(); await tecla('u', { alt: true });
  bien(sola === s0 && conAlt !== s0, 'con Alt: U sola no hace nada y Alt + U cambia el sonido');
  // girar
  await esperar(900); const a = await camara(); await tecla('ArrowRight', { alt: true }); await esperar(700); const b = await camara(); await tecla('ArrowUp', { alt: true }); await esperar(700); const d = await camara();
  const giro = ((b.az - a.az + 540) % 360) - 180;
  bien(Math.abs(giro - 15) < 1.5 && Math.abs(b.d - a.d) < 0.02 * a.d, `Alt + → gira 15° sin acercarse (${giro.toFixed(1)}°)`);
  bien(Math.abs(b.po - d.po - 15) < 1.5 || d.po < 3, `Alt + ↑ mira desde más arriba (${(b.po - d.po).toFixed(1)}°)`);
  bien(await js(`location.href.includes('Espacio_Molecular_3D') && __em3d.modoId === 'modelos'`), 'Alt + flechas no cambia de página');
};
