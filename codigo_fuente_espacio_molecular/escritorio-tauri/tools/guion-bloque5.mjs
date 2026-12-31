// Pulido 1.3.0, bloque 5 · Los cinco botones que no respondían, los avisos en cola y el celular acostado.
// Uso (antes: node tools/build.mjs):
//   node tools/probar-clics.mjs --guion=bloque5 --salida=bloque5 --tamanos=1366x768,1920x1080,844x390
import { ayudantes } from './guion-comun.mjs';

export async function correr(h) {
  const { js, esperar, comprobar, clic, captura, solapes, panel, tam, log } = h;
  const ay = ayudantes(h);
  const [W, ALTO] = tam, acostado = ALTO <= 520 && W > ALTO;
  const irA = async (id, sub) => { await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub)})`); await esperar(1500); };
  const boton = (t) => `[...document.querySelectorAll('#panel button, #barra button')].find((e) => e.textContent.trim() === ${JSON.stringify(t)})`;
  const apagado = (t) => js(`(()=>{const e=${boton(t)}; return e ? e.disabled : null;})()`);
  const sinSolapes = async (n) => { const s = await solapes(); comprobar(!s.length, `${n}: sin solapes${s.length ? `: ${s.join(' · ')}` : ''}`); };
  const estadoPanel = () => js(`(()=>{const p=document.getElementById('panel').classList; return p.contains('oculto') ? 'oculto' : p.contains('plegado') ? 'plegado' : 'abierto';})()`);
  log(`— Bloque 5 · ${W}×${ALTO} —`);

  if (acostado) comprobar((await estadoPanel()) === 'oculto', 'celular acostado: «Leer» parte cerrado');

  await irA('nomenclatura', 'nombres');
  await clic('#barra button', 'Comprobar', { pausa: 500 });
  comprobar(/Escriba su respuesta/.test(await js(`document.getElementById('app').innerText`)), 'Comprobar vacío: pide escribir la respuesta');
  comprobar(await js(`document.activeElement.classList.contains('nom-resp')`), 'Comprobar vacío: el cursor queda en el campo');
  if (acostado) comprobar(/Escriba su respuesta/.test(await ay.anuncio()), 'Comprobar vacío con el panel plegado: se avisa arriba');
  await captura(`comprobar_${W}`); await sinSolapes('Comprobar');

  await irA('enlace', 'formacion');
  if (acostado) await panel('abierto');
  const BOTON = '#panel button, #barra button, #hojaAtomos button'; // en el celular (1.7.0) están en la hoja «Átomos»
  if (await js('__em3d.compacto() && !__em3d.atomos.abierta()')) await clic('#btnAtomos', '', { pausa: 400 });
  await clic(BOTON, 'Vaciar', { pausa: 600 });
  const pos = () => js(`__em3d.camera.position.toArray()`);
  await js(`(()=>{const c=__em3d.camera; c.position.x += 6; c.position.y += 5; })()`); await esperar(500);
  const antes = await pos();
  await clic(BOTON, 'Centrar', { pausa: 1500 });
  const luego = await pos();
  comprobar(Math.hypot(...antes.map((v, i) => v - luego[i])) > 1, 'Centrar sin átomos: vuelve a la vista inicial');
  await sinSolapes('Formación');

  await irA('modelos', 'millikan');
  const fijar = (v) => js(`(()=>{const e=document.querySelector('#barra input[type=range], #panel input[type=range]'); e.value=${v === 'max' ? 'e.max' : v}; e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await fijar(0); comprobar((await apagado('−1')) === true && (await apagado('+1')) === false, 'Millikan en 0 V: −1 apagado y +1 encendido');
  await clic('#barra button', '+1', { pausa: 300 }); comprobar((await apagado('−1')) === false, 'Millikan: con 1 V se enciende −1');
  await fijar('max'); comprobar((await apagado('+1')) === true && (await apagado('−1')) === false, 'Millikan en el máximo: +1 apagado');

  await irA('enlace', 'propiedades');
  comprobar((await apagado('Repetir con esta sustancia')) === true && (await apagado('Borrar resultados')) === true, 'Compuestos: Repetir y Borrar parten apagados');

  await irA('tabla', 'alcalinos');
  comprobar((await apagado('Volver a empezar')) === true, 'Alcalinos: Volver a empezar parte apagado');
  await js(`__em3d.extra.alcalinos.echar(0)`); await esperar(400);
  comprobar((await apagado('Volver a empezar')) === false, 'Alcalinos: se enciende al echar un metal');
  await panel('abierto');
  await clic('#panel button, #barra button', 'Volver a empezar', { pausa: 500 });
  comprobar((await apagado('Volver a empezar')) === true, 'Alcalinos: al reiniciar se vuelve a apagar');

  if (!acostado) return;
  /* con el panel plegado, lo que contesta una sección se ve arriba */
  await irA('sustancias', 'clasificar'); await panel('plegado');
  await js(`document.querySelector('#anuncio .an-x')?.click()`); await esperar(400);
  await clic('#barra .acciones button', 'Elemento', { pausa: 700 });
  const dice = await js(`(document.querySelector('#panel .nota-estado[role=status] .ne-txt')?.textContent || '').trim()`);
  comprobar(dice && (await ay.anuncio()).includes(dice.slice(0, 40)), `Clasificar con el panel plegado: la respuesta sale arriba (“${dice.slice(0, 60)}”)`);
  await sinSolapes('Clasificar'); await captura(`clasificar_${W}`);
  await irA('enlace', 'formacion'); await panel('plegado');
  comprobar(!(await ay.anuncio()).includes(dice.slice(0, 40)), 'al cambiar de sección no queda la respuesta de la anterior');
  await clic('#barra button', 'Deshacer', { pausa: 500 });
  comprobar((await ay.anuncio()).includes('No hay nada que deshacer'), 'Deshacer sin nada que deshacer: se avisa arriba');
  /* celular acostado: un recuadro abierto a la vez y ningún control tapado */
  for (const [id, sub] of [['circuitos', 'casa'], ['enlace', 'covalente'], ['enlace', 'formacion'], ['experimentos', 'temperatura']]) {
    await irA(id, sub);
    for (const caso of ['plegado', 'abierto', 'derecha']) {
      if (caso === 'derecha') {
        const hay = await js(`(()=>{const b=document.getElementById('btnHoja'); return !b.hidden && !b.disabled && b.getAttribute('aria-expanded') === 'false';})()`);
        if (!hay) continue;
        await clic('#btnHoja', '', { pausa: 1200 });
        comprobar((await estadoPanel()) === 'oculto', `${id}-${sub}: al abrir la hoja derecha se cierra «Leer»`);
      } else { await panel(caso); await esperar(1200); }
      await sinSolapes(`${id}-${sub} [${caso}]`);
      const tapados = await js(`(()=>[...document.querySelectorAll('#barra button, #barra select, #barra input')].filter((e) => {
        if (!e.getBoundingClientRect().width || e.closest('.ventanita')) return false;
        e.scrollIntoView({ inline: 'center', block: 'nearest' });
        const q = e.getBoundingClientRect(), a = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        return !(a && (a === e || e.contains(a) || (a.closest('label') && a.closest('label').contains(e))));
      }).map((e) => e.getAttribute('aria-label') || e.textContent.trim()))()`);
      comprobar(!tapados.length, `${id}-${sub} [${caso}]: ningún control de la barra queda tapado${tapados.length ? `: ${tapados.join(', ')}` : ''}`);
      await js(`document.querySelectorAll('#barra .dock').forEach((e) => { e.scrollLeft = 0; })`); await esperar(200);
      await captura(`${id}-${sub}-${caso}_${W}`);
    }
  }
}
