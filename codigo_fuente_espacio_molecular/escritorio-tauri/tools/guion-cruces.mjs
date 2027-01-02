// Situaciones cruzadas en las doce secciones de 1.° medio (1.7.0): lo que hace un curso de verdad, todo a la vez. Cambiar de pestaña a media animación, salir
// al tiro, encender la pizarra (Y) o Interrogar (I) y cambiar de escena, abrir dos enlaces seguidos y girar el teléfono con una hoja abierta.
// Después de cada cosa: sin errores, sin restos en la página, y la escena quieta vuelve a descansar.
//
//   node tools/probar-clics.mjs --guion=cruces --tamanos=1366x768,390x844 --salida=cruces
//   CRUCES=salir,vistas,herramientas,enlaces,girar,lamina,reposo (variable de entorno)   CRUCES_SOLO=cotidianas/rapidez
const SECS = ['cotidianas/combustion', 'conservacion/abierto', 'estequiometria/limitante', 'nomenclatura/fabrica', 'nomenclatura/pigmentos', 'reacciones/', 'estequiometria/proporciones', 'cotidianas/oxidacion', 'cotidianas/rapidez', 'cotidianas/evidencias', 'estequiometria/mol', 'estequiometria/molar'];
const RESTOS = '.kp, .km, .kr, .kg, .ke, .km-grande, .kp-casa, .km-casa, .pig-dos, .pig-aviso, .pd-retos, .ev-reg, .ev-car, .rx-p, .gv';
const VISTAS = `[...document.querySelectorAll('[data-v]')].filter((b) => b.closest('.seg, .segmentado, [data-vistas], [role="group"], [role="radiogroup"]'))`;
export async function correr(h) {
  const { js, esperar, errores, c } = h, [W, H] = h.tam, m = `${W}x${H}`, cel = W < 760 || H < 520, bien = (v, t) => h.comprobar(v, `${m}: ${t}`);
  const PARTES = (process.env.CRUCES || 'salir,vistas,herramientas,enlaces,girar,lamina,reposo').split(','), L = SECS.filter((s) => !process.env.CRUCES_SOLO || process.env.CRUCES_SOLO.split(',').includes(s));
  const vigilar = () => js(`if (!window.__cruce) { window.__cruce = []; window.addEventListener('error', (e) => { if (!/^ResizeObserver loop/.test(e.message)) window.__cruce.push(e.message); }); window.addEventListener('unhandledrejection', (e) => window.__cruce.push(String(e.reason))); } 1`);
  const limpio = async (que, pausa = 400) => { await esperar(pausa); const e = await js('window.__cruce.splice(0)'), k = errores.splice(0); bien(!e.length && !k.length, `${que}: sin errores ${[...e, ...k].join(' | ').slice(0, 320)}`); };
  const ir = (s, pausa = 900) => js(`__em3d.irModo('${s.split('/')[0]}', ${s.split('/')[1] ? `'${s.split('/')[1]}'` : 'undefined'})`).then(() => esperar(pausa)), fuera = (pausa = 500) => ir('materia/estados', pausa);
  const jugar = () => js(`(()=>{ const b = document.querySelector('.reproductor .baccion, #barra .baccion'); if (!b || b.disabled) return false; b.click(); return true; })()`);
  const vistas = () => js(`${VISTAS}.filter((b) => b.closest('[data-vistas]')).map((b) => b.dataset.v)`), vista = (v) => js(`${VISTAS}.find((b) => b.closest('[data-vistas]') && b.dataset.v === '${v}').click()`);
  const restos = async (que) => { const r = await js(`[[...document.querySelectorAll('${RESTOS}')].map((e) => e.className), __em3d.raiz.classList.contains('con-perilla'), !!__em3d.pizarra.activa]`); bien(!r[0].length && !r[1], `${que}: no queda nada en la página ${JSON.stringify(r)}`); };
  const letra = async (k, pausa = 500) => { const b = { key: k, code: `Key${k.toUpperCase()}`, windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0) }; await js('document.activeElement && document.activeElement.blur()'); await c.enviar('Input.dispatchKeyEvent', { type: 'keyDown', ...b, text: k }); await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(pausa); };
  const tamano = (w, a) => c.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: a, deviceScaleFactor: 1, mobile: cel });
  await js(`localStorage.removeItem('em3d-ajustes'), localStorage.removeItem('em3d-accesibilidad')`); await h.abrirPagina(); await vigilar();

  for (const s of L) {
    h.log(`— ${s}`); h.donde(`cruces:${s}`);
    if (PARTES.includes('salir')) { // entrar y salir en el mismo instante, y salir con la animación andando
      await js(`__em3d.irModo('${s.split('/')[0]}', ${s.split('/')[1] ? `'${s.split('/')[1]}'` : 'undefined'}), __em3d.irModo('materia', 'estados')`); await limpio(`${s}: entrar y salir al tiro`);
      for (const t of [60, 700]) { await ir(s, 500); await jugar(); await esperar(t); await fuera(0); await limpio(`${s}: salir a los ${t} ms de empezar`, 500); }
      await restos(s);
    }
    if (PARTES.includes('vistas')) { // cada pestaña, a media animación de la anterior, de ida y de vuelta
      await ir(s); const V = await vistas(); if (V.length) { for (const v of [...V, ...V.slice().reverse()]) { await jugar(); await esperar(220); await vista(v); await esperar(160); } await limpio(`${s}: ${V.join(' → ')} a media animación`); bien((await js(`document.querySelectorAll('.kp-casa').length`)) <= 2, `${s}: los controles no se repiten`); }
      await fuera(); await restos(`${s}, tras sus pestañas`);
    }
    if (PARTES.includes('herramientas')) { // pizarra e Interrogar encendidos mientras cambia la escena
      for (const k of ['y', 'i']) {
        await ir(s); await jugar(); await esperar(300); await letra(k); const V = await vistas(); if (V.length > 1) { await vista(V[1]); await esperar(350); await vista(V[0]); await esperar(350); } await fuera(600); await limpio(`${s}: «${k.toUpperCase()}» encendida al cambiar`);
        const q = await js(`[!!__em3d.pizarra.activa, !!(__em3d.interrogar && __em3d.interrogar.activo)]`); if (q[0]) await letra('y'); if (q[1]) await letra('i'); await restos(`${s}, con «${k.toUpperCase()}»`);
      }
    }
    if (PARTES.includes('enlaces')) { // el enlace de la escena, abierto dos veces seguidas y dejado a medias
      await ir(s); await jugar(); await esperar(400); const cod = `#${await js(`__em3d.estado.enlace()`)}`; await fuera();
      await js(`location.hash = ${JSON.stringify(cod)}`); await esperar(120); await js(`history.replaceState(null, '', location.pathname); location.hash = ${JSON.stringify(cod)}`); await esperar(1500); await limpio(`${s}: su enlace, dos veces seguidas`);
      const en = await js(`[__em3d.modoId, __em3d.subId || '']`); bien(en[0] === s.split('/')[0] && (!s.split('/')[1] || en[1] === s.split('/')[1]), `${s}: el enlace abre su sección (${en.join('/')})`);
      await js(`history.replaceState(null, '', location.pathname); location.hash = ${JSON.stringify(cod)}`); await esperar(90); await js(`history.replaceState(null, '', location.pathname)`); await fuera(700); await limpio(`${s}: abrir su enlace y salir al tiro`); await restos(`${s}, tras su enlace`);
    }
    if (PARTES.includes('girar') && cel) { // girar el teléfono, con y sin la hoja «Medir»
      await ir(s); for (const hoja of [false, true]) {
        if (hoja) { await js(`(()=>{ const b = document.querySelector('#btnAtomos'); if (b && b.checkVisibility()) b.click(); })()`); await esperar(400); }
        await jugar(); for (const [w, a] of [[H, W], [W, H]]) { await tamano(w, a); await esperar(900); }
        await limpio(`${s}: girar ${hoja ? 'con la hoja abierta' : 'a media animación'}`); const q = await h.solapes(); bien(!q.length, `${s}: tras girar${hoja ? ' con la hoja' : ''}, sin solapes ${q.join(' · ')}`); await js('__em3d.cerrarHojas()'); await esperar(250);
      }
      await fuera(); await restos(`${s}, tras girar`);
    }
    if (PARTES.includes('lamina')) { // la lámina PNG a media animación y justo después de cambiar de pestaña
      await ir(s); await jugar(); await esperar(300); const V = await vistas(); if (V.length > 1) await vista(V[1]);
      const r = await js(`(async()=>{ const l = await __em3d.lamina.componer({}), q = l.lienzo, d = q.getContext('2d').getImageData(0, 0, q.width, q.height).data, t = new Set(); for (let i = 0; i < d.length; i += 4 * 997) t.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return [q.width, q.height, t.size]; })()`); bien(r[0] >= 800 && r[2] > 15, `${s}: la lámina sale con la escena ${r}`); await limpio(`${s}: lámina`); await fuera();
    }
    if (PARTES.includes('reposo')) { // terminada y quieta, cada pestaña deja de dibujar
      await ir(s); const V = await vistas(); await js('__em3d.calma && __em3d.calma(true)');
      for (const v of V.length ? V : ['']) { if (v) await vista(v); await js(`(document.querySelector('.reproductor') || { fijar() {} }).fijar(1e6)`); const q = () => js('__em3d.renderer.info.render.frame'); let n = 1, t = 0, quieta = 0; for (; quieta < 3 && t < 18; t++) { const a = await q(); await esperar(1000); n = (await q()) - a; quieta = n ? 0 : quieta + 1; } // tres segundos seguidos: la pregunta aparece cerca del quinto y despierta la escena un momento
        bien(quieta === 3, `${s}${v ? ` · ${v}` : ''}: terminada, deja de dibujar (${quieta === 3 ? `desde el segundo ${t - 3}` : `sigue a los ${t} s: ${n} cuadros por segundo`})`); }
      await js('__em3d.calma && __em3d.calma(false)'); await limpio(`${s}: en reposo`); await fuera();
    }
  }
}
