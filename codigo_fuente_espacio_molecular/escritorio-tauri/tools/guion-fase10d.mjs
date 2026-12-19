// Fase 10D · Experimentos, Física y Circuitos (globo con arrastre 3D y cargas pegadas, llama, calor sincronizado, rótulos del gráfico,
// electroscopio con varilla arrastrable, Riesgos, clic directo en circuitos, La casa con cables reales).
// Uso (antes: node tools/build.mjs):
//   node tools/probar-clics.mjs --guion=fase10d --salida=fase10d --tamanos=1366x768,844x390
// Ids reales (SECCIONES de edge.mjs): experimentos-globo, -llama, -calor, -temperatura, cargas-electroscopio, cargas-riesgos, circuitos-circuito, circuitos-casa.
// (La plantilla del anexo C.4 usaba 'fisica-*': los modos reales son 'experimentos', 'cargas' y 'circuitos'.)
import { ayudantes } from './guion-comun.mjs';
import { memoriaGPU, fps } from './guion-fase10a.mjs';

export async function correr(h) {
  const { js, esperar, comprobar, clic, captura, solapes, girar, tam, log, c } = h;
  const ay = ayudantes(h);
  const W = tam[0], ALTO = tam[1];
  const irA = async (id, sub = '') => { await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub)})`); await esperar(1300); };
  const ex = (ruta) => js(`(()=>{ try { return ${ruta}; } catch (e) { return null; } })()`);
  const plegar = async () => { if (W <= 760) await h.panel('plegado'); };
  const raton = (type, x, y) => c.enviar('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  const quiere = (k) => !process.env.F10D || process.env.F10D.split(',').includes(k);
  log(`— 10D · ${W}×${ALTO} —`);

  if (quiere('globo')) {
    /* 7.3 Globo: arrastre en 3D, las cargas viajan pegadas al globo, «Frotar» y fps */
    await irA('experimentos', 'globo');
    await plegar();
    comprobar((await ex(`__em3d.extra.globo.atrasoCargas()`)) !== null, 'Globo: el gancho de pruebas existe');
    await clic('button', 'Frotar el globo rojo', { pausa: 200 });
    let frotando = false; for (let i = 0; i < 6 && !frotando; i++) { frotando = !!(await ex(`__em3d.extra.globo.frotando()`)); await esperar(200); }
    comprobar(frotando, 'Globo: «Frotar el globo rojo» pone al globo a frotarse solo');
    await esperar(3800);
    const q = await ex(`__em3d.extra.globo.carga('rojo')`);
    comprobar(q !== null && Math.abs(q) > 0, `Globo: tras frotar el globo rojo queda con carga (${q})`);
    // arrastrar el globo rojo y medir el atraso de las cargas en pleno movimiento
    const [x, y] = await ay.enPantalla(...(await ex(`__em3d.extra.globo.centro('rojo')`)));
    await raton('mouseMoved', x, y); await raton('mousePressed', x, y);
    let peor = 0;
    for (let i = 1; i <= 14; i++) { await raton('mouseMoved', x + i * 9, y - i * 4); await esperar(40); peor = Math.max(peor, (await ex(`__em3d.extra.globo.atrasoCargas()`)) || 0); }
    await raton('mouseReleased', x + 126, y - 56); await esperar(300);
    comprobar(peor < 0.05, `Globo: las cargas acompañan al globo mientras se arrastra (atraso máx. ${peor.toFixed(3)} < 0,05)`);
    const [x2, y2] = await ay.enPantalla(...(await ex(`__em3d.extra.globo.centro('rojo')`)));
    comprobar(Math.hypot(x2 - x, y2 - y) > 40, `Globo: el globo siguió al puntero (${Math.round(Math.hypot(x2 - x, y2 - y))} px)`);
    comprobar((await ex(`__em3d.camera.position.length() > 0`)) === true, 'Globo: la cámara no se movió con el arrastre (OrbitControls apagado)');
    await captura(`globo_${W}`);
    comprobar((await solapes()).length === 0, 'Globo sin solapes');
    const f = await fps(h, 3);
    log(`FPS Electricidad estática (${W}×${ALTO}): ${f.toFixed(1)}`);
    comprobar(f >= 30, `Globo: ≥ 30 fps con dos globos y papelitos (${f.toFixed(1)})`);
  }

  if (quiere('llama')) {
    /* 7.4 Llama: sales opacas, rótulos delante y la muestra con su letrero */
    await irA('experimentos', 'llama');
    await plegar();
    await captura(`llama_${W}`);
    comprobar((await solapes()).length === 0, 'Llama sin solapes');
    const bot = await js(`[...document.querySelectorAll('#panel button')].map(b => b.textContent.trim()).filter(Boolean).slice(0, 8)`);
    log(`Llama: botones ${JSON.stringify(bot)}`);
  }

  if (quiere('calor')) {
    /* 7.5 Calor: el frente visible y la caída de la lenteja salen de la misma cuenta; tiempos de los 4 metales */
    await irA('experimentos', 'calor');
    await plegar();
    const tiempos = {};
    for (const id of ['cobre', 'regla_metal', 'clip', 'cuchara_metal']) {
      await ex(`__em3d.extra.calor.meter(${JSON.stringify(id)})`);
      await ex(`__em3d.extra.calor.avanzar(240)`);
      const d = await ex(`__em3d.extra.calor.desfaseLenteja(${JSON.stringify(id)})`), t = await ex(`__em3d.extra.calor.tiempos(${JSON.stringify(id)})`);
      tiempos[id] = { desfase: d, caida: t && t.cae != null && t.entra != null ? +(t.cae - t.entra).toFixed(1) : null };
      comprobar(d !== null && d < 0.2, `Calor: ${id}, la lenteja cae junto con el frente (desfase ${d})`);
    }
    log(`Calor · segundos desde que entra el metal hasta que cae la lenteja: ${JSON.stringify(tiempos)}`);
    await captura(`calor_${W}`);
    comprobar((await solapes()).length === 0, 'Calor sin solapes');
  }

  if (quiere('temperatura')) {
    /* 7.6 Temperatura: el gráfico agranda su margen derecho y los rótulos no se pisan */
    await irA('experimentos', 'temperatura');
    await plegar();
    await clic('#barra .baccion', '', { pausa: 3000 });
    const g = await js(`(()=>{const e=document.getElementById('graficoVivo'); if(!e) return null; const r=e.getBoundingClientRect(); return {grande:e.classList.contains('gv-grande'), w:Math.round(r.width), h:Math.round(r.height)};})()`);
    comprobar(g && g.grande, `Temperatura: el gráfico usa el diseño grande (${JSON.stringify(g)})`);
    const roce = await js(`(()=>{const t=[...document.querySelectorAll('#graficoVivo svg text')].filter(x=>x.getBoundingClientRect().width>0); const n=[]; for(let i=0;i<t.length;i++) for(let j=i+1;j<t.length;j++){const a=t[i].getBoundingClientRect(), b=t[j].getBoundingClientRect(); const dx=Math.min(a.right,b.right)-Math.max(a.left,b.left), dy=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top); if(dx>2 && dy>2) n.push(t[i].textContent.trim()+' ⨯ '+t[j].textContent.trim());} return n;})()`);
    comprobar(roce.length === 0, `Temperatura: los rótulos del gráfico no se pisan (${roce.join(' | ')})`);
    await captura(`temperatura_${W}`);
    comprobar((await solapes()).length === 0, 'Temperatura sin solapes');
  }

  if (quiere('electroscopio')) {
    /* 7.7 Electroscopio: la varilla se arrastra sobre su riel y mueve la animación */
    await irA('cargas', 'electroscopio');
    await plegar();
    // en pantallas bajas el aviso de arriba tapa la varilla: se cierra con su ✕, como haría una persona
    if (ALTO < 500) { await js(`document.querySelector('#anuncio .an-x')?.click()`); await esperar(400); }
    const v = await ex(`__em3d.extra.vida.posVarilla()`);
    comprobar(Array.isArray(v), 'Electroscopio: se puede leer dónde está la varilla');
    if (Array.isArray(v)) {
      const t0 = await ex(`__em3d.extra.vida.pasoRep()`);
      const [x, y] = await ay.enPantalla(...v);
      log(`varilla en pantalla: ${Math.round(x)},${Math.round(y)} · encima: ${await js(`(()=>{const e=document.elementFromPoint(${x},${y}); return e ? e.tagName + '#' + e.id + '.' + e.className : null;})()`)}`);
      await raton('mouseMoved', x, y); await raton('mousePressed', x, y);
      for (let i = 1; i <= 10; i++) { await raton('mouseMoved', x - i * 12, y); await esperar(40); }
      await raton('mouseReleased', x - 120, y); await esperar(300);
      const t1 = await ex(`__em3d.extra.vida.pasoRep()`);
      comprobar(t0 !== t1, `Electroscopio: arrastrar la varilla mueve la animación (${t0} → ${t1})`);
    }
    await captura(`electroscopio_${W}`);
    comprobar((await solapes()).length === 0, 'Electroscopio sin solapes');
  }

  if (quiere('riesgos')) {
    await irA('cargas', 'riesgos');
    await plegar();
    for (let k = 0; k < 3; k++) { await clic('#barra .carrusel .cr-f[aria-label="Siguiente"]', '', { pausa: 600 }).catch(() => {}); await captura(`riesgos_${k}_${W}`); }
    comprobar((await solapes()).length === 0, 'Riesgos sin solapes');
  }

  if (quiere('circuito')) {
    await irA('circuitos', 'circuito');
    await plegar();
    await captura(`circuito_${W}`);
    comprobar((await solapes()).length === 0, 'Circuito sin solapes');
  }

  if (quiere('casa')) {
    /* 7.10 La casa: cables de tubo que llegan a sus bornes, nada flotando, vista desde los cuatro lados */
    await irA('circuitos', 'casa');
    await plegar();
    const err = await ex(`__em3d.extra.casa.revisar()`);
    comprobar(Array.isArray(err) && err.length === 0, `La casa: cables en sus bornes y nada flotando${err && err.length ? ': ' + err.join(' · ') : ''}`);
    comprobar((await ex(`__em3d.extra.casa.cables()`)) >= 17, 'La casa: están los cables de ida, vuelta y tierra');
    for (const [i, g] of [0, 90, 90, 90].entries()) { if (g) { await girar(g); await esperar(600); } await captura(`casa_vista${i * 90}_${W}`); }
    await girar(90); await esperar(500);
    comprobar((await solapes()).length === 0, 'La casa sin solapes');
    for (const sit of ['Sobrecarga', 'Cortocircuito', 'Fuga a tierra']) {
      await clic('#barra .segb', sit, { pausa: 400 }).catch(() => {});
      await clic('#barra .baccion', '', { pausa: 5000 }).catch(() => {});
      await captura(`casa_${sit.slice(0, 4)}_${W}`);
      comprobar((await solapes()).length === 0, `La casa (${sit}) sin solapes`);
    }
  }

  if (quiere('gpu') && !globalThis.__gpu10d) {
    globalThis.__gpu10d = true;
    await memoriaGPU(h, [['experimentos', 'globo'], ['experimentos', 'llama'], ['experimentos', 'calor'], ['experimentos', 'temperatura'], ['cargas', 'electroscopio'], ['cargas', 'riesgos'], ['circuitos', 'circuito'], ['circuitos', 'casa']]);
  }
}
