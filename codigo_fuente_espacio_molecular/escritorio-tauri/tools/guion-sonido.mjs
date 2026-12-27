// Sonido (1.4.1): el botón del parlante no aprieta la barra, recuerda la elección y cada cosa pide el sonido que dice
// src/sonido_mapa.js. No escucha nada: lee qué pidió la app (sonido.registro y sonido.capasPedidas). Con probar-clics.mjs:
//   node tools/probar-clics.mjs --guion=sonido --salida=sonido --tamanos=1366x768,390x844,844x390
export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, clicEn, captura, solapes, ir, tam } = h;
  const [W, H] = tam, vertical = W < H && W <= 760;
  const NOMBRE = { claro: 'Laboratorio claro', noche: 'Noche' };
  const tema = async (t) => { await js(`document.getElementById('btnAjustes').click()`); await esperar(250); await js(`[...document.querySelectorAll('#ajustesCuerpo .temas button')].find((b) => b.textContent.includes(${JSON.stringify(NOMBRE[t])}))?.click()`); await esperar(250); await js(`document.querySelector('#ajustes .dlg-x')?.click()`); await esperar(300); };
  const registro = () => js(`__em3d.sonido.registro()`);
  const desde = async (hacer, pausa = 500) => { const n = await js(`__em3d.sonido.pedidos`); await hacer(); await esperar(pausa); const m = await js(`__em3d.sonido.pedidos`); return m > n ? (await registro()).slice(-(m - n)) : []; };
  // espera a que se pidan todos esos sonidos (o a que se acabe el tiempo) y devuelve lo que se oyó desde que partió
  const hasta = async (hacer, quiere, tope = 9000) => {
    const n = await js(`__em3d.sonido.pedidos`); await hacer();
    for (const fin = Date.now() + tope; ;) {
      await esperar(200); const m = await js(`__em3d.sonido.pedidos`), r = m > n ? (await registro()).slice(-Math.min(60, m - n)) : [];
      if (quiere.every((q) => r.includes(q)) || Date.now() > fin) return r;
    }
  };
  // aprieta el botón grande solo si la animación no partió sola al entrar
  const andar = async () => { if ((await js(`document.querySelector('#barra .baccion')?.dataset.estado`)) !== 'corriendo') await clic('#barra .baccion', '', { pausa: 50 }); };
  const capas = () => js(`__em3d.sonido.capasPedidas(300)`);
  const estado = () => js(`__em3d.sonido.estado()`);
  const cerrarMas = () => js(`(()=>{const c=document.getElementById('masCaja'); if (!c.hidden) document.getElementById('btnMas').click(); return true;})()`);
  const poner = (texto, v) => js(`(()=>{const d=[...document.querySelectorAll('input[type=range]')].find((r)=>(r.getAttribute('aria-label')||r.closest('label,.desl,.deslizador')?.textContent||'').includes(${JSON.stringify(texto)})); if(!d) return false; d.value=${v}; d.dispatchEvent(new Event('input',{bubbles:true})); d.dispatchEvent(new Event('change',{bubbles:true})); return true;})()`);

  // aquí se activa el sonido de verdad: el navegador tiene que estar en silencio (--mute-audio) antes de tocar nada
  comprobar(h.silencio, 'el Edge de prueba va con --mute-audio: nada sale por los parlantes'); if (!h.silencio) return;

  /* ---------- parte apagado ---------- */
  await js(`localStorage.clear()`); await h.abrirPagina();
  let e = await estado();
  comprobar(!e.activo && !e.abierto, 'la primera vez el sonido parte apagado y sin abrir el audio');

  /* ---------- el botón en las vistas, claro y noche ---------- */
  const VISTAS = ['enlace-ionico', 'tabla-tabla3d', 'generacion-generador', 'circuitos-casa', 'materia-mezclas', 'experimentos-llama', 'libre', 'tabla-alcalinos'];
  for (const t of ['claro', 'noche']) {
    await ir('enlace-ionico', 700); await tema(t);
    for (const s of VISTAS) {
      await ir(s, 600);
      const L = await solapes();
      comprobar(!L.length, `${s} (${t}): sin solapes${L.length ? `: ${L.join(' · ')}` : ''}`);
      if (vertical) await clic('#btnMas', '', { pausa: 250 });
      const b = await js(`(()=>{const b=document.getElementById('btnSonido'), r=b.getBoundingClientRect(), q=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
        const L=[...b.parentElement.querySelectorAll(':scope > .vbtn')].filter((x)=>x!==b&&x.getBoundingClientRect().width>0).map((x)=>[x.id,x.getBoundingClientRect()]);
        return { ancho:r.width, alto:r.height, dentro:r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1, libre:!!q&&b.contains(q), choca:L.filter(([,o])=>o.left<r.right-1&&o.right>r.left+1&&o.top<r.bottom-1&&o.bottom>r.top+1).map(([id])=>id), presionado:b.getAttribute('aria-pressed'), nombre:b.getAttribute('aria-label') };})()`);
      comprobar(b.dentro && b.libre && !b.choca.length && b.ancho >= 32 && b.alto >= 32 && b.presionado === 'false' && !!b.nombre, `${s} (${t}): el botón de sonido se ve entero y se puede tocar (${Math.round(b.ancho)}×${Math.round(b.alto)}${b.choca.length ? `, choca con ${b.choca}` : ''})`);
      if (s === 'enlace-ionico' || s === 'generacion-generador') await captura(`${s}-${t}_${W}`);
      if (vertical) await cerrarMas();
    }
  }
  await tema('claro');

  /* ---------- activar, recordar y apagar ---------- */
  await ir('enlace-ionico', 900);
  await clic('#btnSonido', '', { pausa: 500 }); if (vertical) { await captura(`activado_${W}`); await cerrarMas(); } else await captura(`activado_${W}`);
  e = await estado();
  comprobar(e.activo && e.abierto && await js(`document.getElementById('btnSonido').getAttribute('aria-pressed') === 'true' && localStorage.getItem('em3d-sonido') === 'true'`), 'un clic lo activa, abre el audio y se guarda');
  await h.abrirPagina(); e = await estado();
  comprobar(e.activo && !e.abierto && await js(`document.getElementById('btnSonido').getAttribute('aria-pressed') === 'true'`), 'al volver a abrir sigue activado, y el audio espera el primer toque');

  /* ---------- la interfaz ---------- */
  await ir('enlace-ionico', 900);
  let r = await desde(() => clic('#btnMenu', '', { pausa: 200 }));
  comprobar(r.includes('panel:abrir'), `abrir el menú suena a panel (${r})`); comprobar((await estado()).abierto, 'el primer toque abre el audio');
  r = await desde(() => js(`document.getElementById('btnMenu').click()`), 200);
  comprobar(!r.length, 'lo que la app aprieta sola no suena');
  r = await desde(() => ir('tabla-tabla3d', 900), 0);
  comprobar(r.join() === 'seccion', `cambiar de módulo: solo el soplo de sección (${r})`);
  r = await desde(() => ir('tabla-historia', 900), 0);
  comprobar(r.join() === 'pestana', `cambiar de pestaña del mismo módulo: solo la pestaña (${r})`);
  await js(`__em3d.sonido.mantener('agua', 0.5)`);
  await js(`__em3d.irModo('enlace','octeto')`); e = await estado();
  comprobar(!e.capas.length, 'al cambiar de sección no queda nada sonando');
  await js(`__em3d.alternarSonido()`); e = await estado();
  comprobar(!e.activo && !e.voces && !e.capas.length, 'al apagarlo queda todo en silencio');
  await js(`__em3d.alternarSonido()`);
  // la tecla U hace lo mismo que el botón; dejarla apretada no lo prende y apaga
  const U = async (veces = 1) => { for (let i = 0; i < veces; i++) await c.enviar('Input.dispatchKeyEvent', { type: 'keyDown', key: 'u', code: 'KeyU', windowsVirtualKeyCode: 85, autoRepeat: i > 0 }); await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', key: 'u', code: 'KeyU', windowsVirtualKeyCode: 85 }); await esperar(250); return js(`({ activo: __em3d.sonido.estado().activo, boton: document.getElementById('btnSonido').getAttribute('aria-pressed') })`); };
  let u = await U(); comprobar(!u.activo && u.boton === 'false', 'la tecla U lo apaga, y el botón lo muestra');
  u = await U(4); comprobar(u.activo && u.boton === 'true', 'la tecla U lo enciende, y mantenerla apretada no lo cambia más de una vez');

  /* ---------- rigor: el generador ---------- */
  await ir('generacion-generador', 1200);
  comprobar(!(await capas()).length, 'generador al entrar: silencio');
  await clic('#barra .baccion', '', { pausa: 900 });
  r = await capas(); comprobar(r.includes('turbina') && r.includes('agua'), `generador en marcha: turbina y agua (${r})`);
  await clic('#barra .baccion', '', { pausa: 600 });
  comprobar(!(await capas()).length && !(await estado()).capas.length, 'en pausa: silencio');
  comprobar(await poner('Vueltas', 0), 'hay un deslizador de rapidez'); await clic('#barra .baccion', '', { pausa: 900 });
  comprobar(!(await capas()).length && !(await estado()).capas.length, 'imán quieto (rapidez 0): silencio total');

  /* ---------- silencio al entrar ---------- */
  for (const s of ['cotidianas-oxidacion', 'cotidianas-fermentacion', 'tabla-alcalinos', 'enlace-propiedades']) {
    await ir(s, 600); const p = await js(`__em3d.sonido.pedidos`); await esperar(900);
    comprobar(await js(`__em3d.sonido.pedidos`) === p && !(await capas()).length, `${s}: silencio hasta que algo pasa`);
  }

  /* ---------- fenómenos ---------- */
  await ir('materia-mezclas', 900);
  r = await hasta(() => js(`[...document.querySelectorAll('#barra .segb, #panel .segb')].find((b)=>/Disolver/.test(b.textContent))?.click()`), ['cristal', 'gota', 'vidrio']);
  comprobar(r.includes('cristal') && r.includes('gota') && !(await js(`__em3d.sonido.capasPedidas(7000)`)).includes('burbujas'), `disolver: cristal y agua, sin burbujas (${[...new Set(r)]})`);
  r = await hasta(async () => { await ir('enlace-ionico', 900); await andar(); }, ['foton:electron', 'enlace:ion'], 14000);
  comprobar(r.includes('foton:electron') && r.some((x) => x.startsWith('enlace')), `enlace iónico: electrón y encaje (${[...new Set(r)]})`);
  r = await hasta(async () => { await ir('enlace-covalente', 900); await andar(); }, ['enlace', 'enlace:completa'], 14000);
  comprobar(r.some((x) => x === 'enlace'), `enlace covalente: encaje (${[...new Set(r)]})`); log(`  acorde final: ${r.includes('enlace:completa') ? 'sí' : 'todavía no'}`);
  await ir('circuitos-casa', 1200);
  comprobar((await js(`__em3d.sonido.registro()`)).length > 0, 'hay registro de lo pedido');

  /* ---------- reposo y pestaña oculta ---------- */
  await js(`__em3d.sonido.mantener('viento', 0.6); __em3d.sonido.ocultar(true)`); e = await estado();
  comprobar(!e.capas.length && !e.voces, 'con la pestaña oculta: silencio');
  await js(`__em3d.sonido.ocultar(false)`);
  await js(`localStorage.clear()`);
}
