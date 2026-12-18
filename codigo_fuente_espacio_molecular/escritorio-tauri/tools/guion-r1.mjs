// Las 6 verificaciones del bloque R1 de AUDITORIA_REPARACION_111.md, con clics reales.
//   node tools/probar-clics.mjs --guion=r1        (antes: node ../tools/build.mjs)
export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, mouseFuera, panel, captura, solapes, menuLibre, ir, ponerTam } = h;

  const letreros = () => js(`(()=>{const o=[]; __em3d.scene.traverseVisible(x=>{ if (x.userData.texto) o.push(x.userData.texto); }); return o;})()`);
  const grados = async () => (await letreros()).filter((t) => /^-?\d+,\d °C$/.test(t)).map((t) => parseFloat(t.replace(',', '.')));
  const cartel = () => js(`(()=>{const a=document.getElementById('anuncio'); if (!a || a.hidden || !a.getBoundingClientRect().width) return {visible:false};
    return { visible:true, tipo:a.dataset.tipo, texto:a.textContent.replace(/\\s+/g,' ') };})()`);
  const oprimido = (texto) => js(`[...document.querySelectorAll('#barra button, #arribaCentro button')].some(b => b.textContent.trim() === ${JSON.stringify(texto)} && b.getAttribute('aria-pressed') === 'true')`);
  const panelDice = (texto) => js(`document.getElementById('panelCuerpo').textContent.includes(${JSON.stringify(texto)})`);

  /* ---------- 1. Temperatura ---------- */
  log('\n1) Temperatura: controles con clic real y barra quieta');
  await ir('experimentos-temperatura', 2500);
  await js(`(()=>{ window.__reins = 0; new MutationObserver((l) => { for (const m of l) window.__reins += [...m.addedNodes].filter(n => n.nodeType === 1).length; }).observe(document.querySelector('#barra .dock'), { childList: true }); })()`);
  await esperar(3000);
  const porSeg = (await js('window.__reins')) / 3;
  comprobar(porSeg === 0, `reinserciones en la barra: ${porSeg} por segundo`);
  comprobar(await js(`['Vaso A', 'Vaso B'].every(t => [...document.querySelectorAll('#barra .dk-t')].some(e => e.textContent === t))`), 'la barra rotula “Vaso A” y “Vaso B”');
  await clic('#barra .segb', '300 g');
  comprobar((await letreros()).includes('A: 300 g de agua'), '300 g (Vaso A): el vaso A pasó a 300 g');
  await clic('#barra .segb', '5 °C');
  comprobar((await grados()).includes(5), '5 °C: el vaso B partió en 5 °C');
  await captura('1-temperatura-antes');
  await clic('#barra button', 'Juntar', { pausa: 2500 });
  const mezcla = await grados();
  comprobar(mezcla.length === 2 && mezcla[0] < 79 && mezcla[1] > 6, `Juntar: las temperaturas se acercan (${mezcla.join(' y ')} °C)`);
  await captura('1-temperatura-juntos');
  await clic('#barra .segb', 'Escalas', { pausa: 900 });
  comprobar((await letreros()).includes('20 °C · 293 K · 68 °F'), 'Escalas: aparece el termómetro con las tres escalas');
  await clic('#barra .segb', 'Aislantes', { pausa: 900 });
  comprobar((await letreros()).includes('Lata de metal'), 'Aislantes: aparecen los tres vasos');
  await clic('#barra .baccion', 'Dejar enfriar', { pausa: 2500 });
  const frios = await grados();
  comprobar(frios.length === 3 && frios.every((t) => t < 79), `Dejar enfriar: bajan (${frios.join(', ')} °C)`);
  await captura('1-temperatura-aislantes');

  /* ---------- 2. Mecanocuántico y Rutherford ---------- */
  const contador = () => js(`Number([...document.querySelectorAll('#panel .ley')].find(e => e.textContent.includes('Electrones en la pantalla'))?.querySelector('b').textContent ?? -1)`);
  const cuatroBotones = async (desde) => {
    await esperar(1800);
    const antes = await contador();
    await clic('#barra button', 'Limpiar pantalla', { pausa: 120 });
    const despues = await contador();
    comprobar(antes > 100 && despues >= 0 && despues < 60, `${desde}: “Limpiar pantalla” baja el contador de ${antes} a ${despues}`);
    await clic('#barra button', 'Mirar por cuál rendija pasa');
    comprobar(await oprimido('Mirar por cuál rendija pasa'), `${desde}: “Mirar por cuál rendija pasa” queda activado`);
    await clic('#barra .segb', 'Modelo', { pausa: 900 });
    comprobar(await panelDice('Números cuánticos'), `${desde}: “Modelo” muestra los números cuánticos`);
    await clic('#barra .segb', 'Experimento', { pausa: 900 });
    comprobar((await contador()) >= 0, `${desde}: “Experimento” vuelve a la doble rendija`);
  };
  log('\n2) Mecanocuántico y Rutherford');
  await ir('modelos-cuantico', 1500);
  await cuatroBotones('Mecanocuántico');
  await captura('2-cuantico');
  await ir('modelos-comparar', 2000);
  const vers = await js(`[...document.querySelectorAll('.tablero .btn.mini')].filter(b => b.textContent.trim() === 'Ver en 3D').length`);
  await clic('.tablero .btn.mini', 'Ver en 3D', { n: vers - 1, pausa: 2000 });
  comprobar((await js(`__em3d.subId`)) === 'cuantico', 'Comparar modelos → “Ver en 3D” del último modelo llega al Mecanocuántico');
  await cuatroBotones('desde Comparar modelos');
  await ir('modelos-rutherford', 2500);
  let aciertos = 0;
  for (let i = 0; i < 20; i++) {
    const v = i % 2 ? 'Experimento' : 'Modelo';
    const llego = await clic('#barra .segb', v, { pausa: 350 });
    if (llego && (await oprimido(v)) && (await panelDice(v === 'Modelo' ? 'estadio' : 'Resultados'))) aciertos++;
  }
  comprobar(aciertos === 20, `Rutherford: ${aciertos} de 20 cambios Experimento/Modelo`);
  await esperar(1500);
  const cuentas = await js(`[...document.querySelectorAll('#panel .contadores b')].map(b => +b.textContent)`);
  comprobar(cuentas.length === 3 && cuentas[0] > 0, `Rutherford: los tres contadores avanzan (${cuentas.join(' · ')})`);
  await captura('2-rutherford');

  /* ---------- 3. Circuitos: nada se pisa y el menú queda libre ---------- */
  log('\n3) Circuitos: 3 estados del recuadro × 3 tamaños');
  let combos = 0, limpias = 0;
  for (const tam of [[1280, 720], [1366, 768], [1920, 1080]]) {
    await ponerTam(tam);
    const revisar = async (estado, cual) => {
      await panel(estado);
      await mouseFuera();
      await esperar(500);
      // Fase 10A: la pregunta ya no es un cartel: se revisa con la caja del botón «Preguntas» abierta
      if (cual === 'pregunta') { await js(`__em3d.anuncio.abrirPreguntas(true)`); await esperar(400); }
      const s = await solapes(), libre = await menuLibre();
      const a = cual === 'pregunta' ? { visible: await js(`!!document.querySelector('#preguntasCaja:not([hidden])')`) } : await cartel();
      if (cual === 'pregunta') await js(`__em3d.anuncio.cerrarPreguntas()`);
      combos++;
      if (!s.length && libre && a.visible) limpias++;
      comprobar(!s.length && libre && a.visible, `${tam[0]} px · recuadro ${estado} · ${cual}: ${s.length ? s.join(' | ') : '0 solapes'}${libre ? '' : ' · MENÚ TAPADO'}${a.visible ? '' : ' · sin cartel'}`);
      await captura(`3-circuito-${tam[0]}-${estado}-${cual}`);
    };
    await ir('tabla-tabla3d', 400); await ir('circuitos-circuito', 2000);
    comprobar((await cartel()).tipo === 'guia', `${tam[0]} px: al entrar sale la guía`);
    await revisar('abierto', 'guia');
    for (let i = 0; i < 3 && !(await js(`__em3d.anuncio.hayPregunta()`)); i++) await clic('#barra button', '+ Ampolleta', { pausa: 700 });
    comprobar(await js(`__em3d.anuncio.hayPregunta()`), `${tam[0]} px: con 3 ampolletas en serie sale la pregunta`);
    for (const estado of ['abierto', 'plegado', 'oculto']) await revisar(estado, 'pregunta');
    for (let i = 0; i < 3 && (await cartel()).tipo !== 'aviso'; i++) await clic('#barra button', '+ Ampolleta', { pausa: 600 });
    comprobar(/Caben 4/.test((await cartel()).texto || ''), `${tam[0]} px: al pasar de 4 sale el aviso “Caben 4 ampolletas”`);
    await revisar('oculto', 'aviso');
    await panel('abierto');
  }
  log(`  combinaciones sin solapes: ${limpias} de ${combos}`);
  await ponerTam([1366, 768]);

  /* ---------- 4. El cartel se cierra, vuelve, se va solo y se puede desactivar ---------- */
  log('\n4) Cartel: ×, botón del globo, 10 segundos, Esc y ayudas desactivadas');
  const S = 'experimentos-llama';
  const entrar = async (pausa = 900) => { await ir('tabla-tabla3d', 500); await ir(S, pausa); await mouseFuera(); };
  await entrar();
  let a = await cartel();
  comprobar(a.visible && a.tipo === 'guia', 'al entrar se ve la guía');
  await captura('4-guia');
  await clic('#anuncio .an-x');
  comprobar(!(await cartel()).visible, 'se cierra con ×');
  comprobar(await js(`document.getElementById('btnGuia').classList.contains('guardado')`), 'el botón del globo queda con el punto azul');
  await clic('#btnGuia');
  comprobar((await cartel()).visible, 'vuelve con el botón del globo');
  await clic('#btnGuia');
  comprobar(!(await cartel()).visible, 'el mismo botón lo vuelve a esconder');
  await entrar(100);
  let t0 = Date.now();
  while ((await cartel()).visible && Date.now() - t0 < 15000) await esperar(200);
  const dura = (Date.now() - t0) / 1000;
  comprobar(dura > 8.5 && dura < 12, `se va solo a los ${dura.toFixed(1)} s (debe ser cerca de 10)`);
  await entrar(100);
  const centro = await js(`(()=>{const r=document.querySelector('#anuncio .fr-txt').getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2];})()`);
  await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: centro[0], y: centro[1] });
  await esperar(11500);
  comprobar((await cartel()).visible, 'con el mouse encima no se va (11,5 s después sigue)');
  await mouseFuera();
  await js(`document.querySelector('#anuncio .an-x').focus()`);
  for (const type of ['keyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await esperar(300);
  comprobar(!(await cartel()).visible && (await js(`document.getElementById('ajustes').hidden`)), 'con el foco adentro, Esc lo cierra (y no abre Ajustes)');
  await entrar();
  await clic('#btnPresentar', '', { pausa: 900 });
  comprobar(!(await cartel()).visible, 'en modo presentación no salen guías');
  await clic('#salirPres', '', { pausa: 900 });
  await clic('#btnAjustes', '', { pausa: 700 });
  await clic('#ajustes .interr', 'Mostrar carteles de ayuda');
  await captura('4-ajustes');
  await clic('#cerrarAjustes');
  comprobar(!(await cartel()).visible, 'al desactivar las ayudas se quita la guía');
  await entrar();
  comprobar(!(await cartel()).visible, 'desactivadas: no sale al volver a la sección');
  await h.abrirPagina();
  await ir(S, 1500);
  comprobar(!(await cartel()).visible, 'desactivadas: no sale ni después de recargar la página');
  await panel('oculto');
  await clic('#btnLetreros', '', { pausa: 500 });
  a = await cartel();
  comprobar(a.visible && a.tipo === 'aviso', `desactivadas: los avisos salen igual (“${(a.texto || '').slice(0, 40)}…”)`);
  await clic('#btnLetreros'); await clic('#btnLetreros'); // vuelven los letreros a como estaban
  await panel('abierto');
  await clic('#btnAjustes', '', { pausa: 700 });
  await clic('#ajustes .interr', 'Mostrar carteles de ayuda');
  await clic('#cerrarAjustes');

  /* ---------- 5. Con el recuadro oculto, los botones explican qué pasa ---------- */
  log('\n5) Recuadro oculto: Reacciones y La casa');
  await ir('reacciones', 2500);
  await panel('oculto');
  await clic('#arribaCentro .segb', '2 · Ver la animación', { pausa: 800 });
  a = await cartel();
  comprobar(a.visible && /no puede ocurrir/.test(a.texto), `Reacciones sin balancear muestra el motivo: “${(a.texto || '').slice(0, 70)}…”`);
  comprobar(!(await solapes()).length, `Reacciones: ${(await solapes()).join(' | ') || '0 solapes'}`);
  await captura('5-reacciones');
  await ir('circuitos-casa', 2500);
  await panel('oculto');
  // desde R4 la fuga es una situación guiada: con el recuadro oculto, el corte igual se anuncia
  await clic('#barra .segb', 'Fuga a tierra', { pausa: 900 });
  await clic('#barra .baccion', 'Ver la fuga', { pausa: 8500 });
  a = await cartel();
  comprobar(a.visible && /diferencial cortó/.test(a.texto), `La casa avisa el corte: “${(a.texto || '').slice(0, 60)}”`);
  comprobar(!(await solapes()).length, `La casa: ${(await solapes()).join(' | ') || '0 solapes'}`);
  await captura('5-casa');
  await panel('abierto');

  /* ---------- 6. ¿Qué enlace se forma?: el aviso no empuja el panel ---------- */
  log('\n6) ¿Qué enlace se forma?: el recuadro no salta');
  await ir('enlace-prediccion', 2000);
  const elegidos = () => js(`document.querySelectorAll('#panel .pal-b.sel').length`);
  const libreSimbolo = () => js(`[...document.querySelectorAll('#panel .pal-b:not(.sel):not(:disabled)')][0].dataset.s`);
  for (let i = 0; i < 4 && (await elegidos()) < 4; i++) await clic(`#panel .pal-b[data-s="${await libreSimbolo()}"]`, '', { pausa: 600 });
  comprobar((await elegidos()) === 4, 'quedan 4 elementos elegidos');
  const quinto = await libreSimbolo();
  await js(`document.querySelector('#panel .pal-b[data-s="${quinto}"]').scrollIntoView({ block: 'nearest' })`);
  await esperar(1500);
  const sitios = () => js(`JSON.stringify([...document.querySelectorAll('#panel, #panel .psec, #panel .pal-b, #panel .ptit, #panel p')].filter(e => e.getBoundingClientRect().height > 0).map(e => { const r = e.getBoundingClientRect(); return [e.tagName, Math.round(r.top), Math.round(r.left), Math.round(r.height)]; }))`);
  await mouseFuera(); // los botones suben 1 px bajo el mouse: se mide con el puntero lejos, antes y después
  await esperar(500);
  const antes = JSON.parse(await sitios());
  await clic(`#panel .pal-b[data-s="${quinto}"]`);
  a = await cartel();
  await mouseFuera();
  await esperar(500);
  const despues = JSON.parse(await sitios());
  const movidos = antes.length !== despues.length ? [`cambió la cantidad de elementos: ${antes.length} → ${despues.length}`]
    : antes.map((r, i) => (r.some((v, j) => v !== despues[i][j]) ? `${r.join(',')} → ${despues[i].join(',')}` : null)).filter(Boolean);
  comprobar(a.visible && /hasta 4/.test(a.texto), 'al tocar un quinto elemento sale el aviso');
  comprobar(!movidos.length, movidos.length ? `el recuadro se movió: ${movidos.slice(0, 5).join(' | ')}` : `el recuadro se mueve 0 px (${antes.length} elementos medidos)`);
  comprobar(!(await solapes()).length, `¿Qué enlace se forma?: ${(await solapes()).join(' | ') || '0 solapes'}`);
  await captura('6-prediccion');

  /* ---------- Extra (R1.5): las pestañas que no caben se anuncian ---------- */
  log('\nExtra) Pestañas de abajo');
  for (const [tam, chicas] of [[[1366, 768], false], [[1920, 1080], true]]) {
    await ponerTam(tam);
    await ir('tabla-tabla3d', 400); await ir('modelos-democrito', 2000);
    await js(`document.querySelector('#barra .linea').scrollLeft = 0`);
    await esperar(300);
    const m = await js(`(()=>{const l=document.querySelector('#barra .linea'); return { sobra: l.scrollWidth - l.clientWidth, flecha: !document.querySelector('.linea-mas.der').hidden, chica: !!document.querySelector('#barra .hito small').offsetWidth };})()`);
    comprobar(m.flecha === m.sobra > 4 && m.chica === chicas, `${tam[0]} px: ${m.sobra > 4 ? `sobran ${m.sobra} px y se ve la flecha` : 'caben todas, sin flecha'}; año ${m.chica ? 'visible' : 'oculto'}`);
    await captura(`7-pestanas-${tam[0]}`);
    if (m.flecha) {
      await clic('.linea-mas.der', '', { pausa: 900 });
      comprobar(await js(`document.querySelector('#barra .linea').scrollLeft > 0 && !document.querySelector('.linea-mas.izq').hidden`), `${tam[0]} px: la flecha corre las pestañas y aparece la de volver`);
    }
  }
  await ponerTam([1366, 768]);
}
