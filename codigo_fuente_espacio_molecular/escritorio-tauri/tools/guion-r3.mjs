// Bloque R3 de AUDITORIA_REPARACION_111.md: equilibrio térmico, gráfico en vivo y Transferencia de calor, con clics reales.
//   node tools/probar-clics.mjs --guion=r3 --salida=r3          (antes: node ../tools/build.mjs)
//   R3=combos,grafico,giros,mapa,partes,vistas  (variable de entorno) para correr solo algunas partes
import { estado, duracion } from '../../src/modos/escenas/calor_calc.js';

const PARTES = (process.env.R3 || 'combos,grafico,giros,mapa,partes,vistas').split(',');

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, clicEn, arrastrar, mouseFuera, panel, girar, captura, solapes, ir, ponerTam } = h;
  const dec = (x) => x.toFixed(1).replace('.', ',');
  const letreros = () => js(`(()=>{const o=[]; __em3d.scene.traverseVisible(x=>{ if (x.userData.texto) o.push(x.userData.texto); }); return o;})()`);
  const grados = async () => (await letreros()).filter((t) => /^-?\d+,\d °C$/.test(t)).map((t) => parseFloat(t.replace(',', '.')));
  // Fase 10A: la pregunta de cierre vive en la caja del botón «Preguntas» (cartelP); el cartel de arriba (cartel) es solo guía o aviso
  const cartel = () => js(`(()=>{const a=document.getElementById('anuncio'); if (!a || a.hidden || !a.getBoundingClientRect().width) return {visible:false, texto:''};
    return { visible:true, tipo:a.dataset.tipo, texto:a.textContent.replace(/\\s+/g,' ') };})()`);
  const cartelP = () => js(`(()=>{const c=document.getElementById('preguntasCaja'); const abierta=c && !c.hidden && c.getBoundingClientRect().width>0;
    if (!abierta && !__em3d.anuncio.hayPregunta()) return { visible:false, tipo:null, texto:'' };
    if (!abierta) __em3d.anuncio.abrirPreguntas(true); const t=c.textContent.replace(/\\s+/g,' '); if (!abierta) __em3d.anuncio.cerrarPreguntas();
    return { visible:true, tipo:'pregunta', texto:t };})()`);
  const respCaja = async (texto, sel = '.btn') => { await js(`__em3d.anuncio.abrirPreguntas(true)`); await esperar(300); await clic(`#preguntasCaja ${sel}`, texto, { pausa: 700 }); };
  const cerrarCaja = () => js(`__em3d.anuncio.cerrarPreguntas()`);
  const grafico = () => js(`(()=>{const g=document.getElementById('graficoVivo'); if (!g) return null; const r=g.getBoundingClientRect(), s=g.querySelector('.gv-svg').getBoundingClientRect();
    const t=(q)=>[...g.querySelectorAll(q)].filter(e=>!e.closest('[display="none"]') && e.getAttribute('display')!=='none').map(e=>e.textContent);
    const larga=(g.querySelector('.gv-curva:not(.gv-ref)').getAttribute('d')||'').length;
    return { x:Math.round(r.left), y:Math.round(r.top), w:Math.round(r.width), h:Math.round(r.height), visible: r.width>0 && getComputedStyle(g).visibility!=='hidden' && getComputedStyle(g).display!=='none',
      svg:[s.left, s.top, s.width, s.height], puntas:t('text.gv-rot:not(.gv-rot-final):not(.gv-rot-pred)'), pred:t('.gv-rot-pred')[0]||'', final:t('.gv-rot-final')[0]||'',
      dif:g.querySelector('.gv-dif').hidden?'':g.querySelector('.gv-dif').textContent, frase:g.querySelector('.gv-frase').textContent, curva:larga };})()`);
  const rotulos = async () => (await js(`__em3d.letreros.medir()`)).map((l) => l.t);
  const opcion = async (grupo, texto) => {
    const hay = await js(`[...document.querySelectorAll('#barra .segb')].some(b => b.textContent.trim() === ${JSON.stringify(grupo)} && b.getAttribute('aria-pressed') === 'true')`);
    if (!hay) await clic('#barra .segb', grupo, { pausa: 1100 });
    return texto;
  };

  /* ---------- 2. las 16 combinaciones de masa y temperatura ---------- */
  async function combos() {
    log('\n== Las 16 combinaciones con clics reales ==');
    await ir('experimentos-temperatura', 2500);
    // la primera, a velocidad normal: debe durar cerca de 14 s
    await clic('#barra .baccion', 'Juntar', { pausa: 0 });
    let t0 = Date.now();
    while ((await js(`document.querySelector('#barra .baccion').dataset.estado`)) !== 'hecho' && Date.now() - t0 < 25000) await esperar(200);
    const dura = (Date.now() - t0) / 1000;
    comprobar(dura > 12.5 && dura < 17, `a ×1 dura ${dura.toFixed(1)} s (debe ser cerca de 14)`);
    await clic('#barra .rp-vel', '', { pausa: 300 });
    comprobar((await js(`document.querySelector('#barra .rp-vel').textContent`)) === '×2', 'velocidad ×2 para el resto');
    let bien = 0, n = 0;
    for (const mA of [100, 300]) for (const mB of [100, 300]) for (const TA of [80, 60]) for (const TB of [20, 5]) {
      n++;
      await clic('#barra .segb', `${mA} g`, { pausa: 150 });
      await clic('#barra .segb', `${mB} g`, { n: 1, pausa: 150 });
      await clic('#barra .segb', `${TA} °C`, { pausa: 150 });
      await clic('#barra .segb', `${TB} °C`, { pausa: 400 });
      const partida = await grados();
      await clic('#barra .baccion', 'Juntar', { pausa: 0 });
      t0 = Date.now();
      while ((await js(`document.querySelector('#barra .baccion').dataset.estado`)) !== 'hecho' && Date.now() - t0 < 15000) await esperar(200);
      await esperar(500);
      const [A, B] = await grados(), q = await cartelP(), fin = estado(duracion(mA, mB), mA, TA, mB, TB);
      const pregunta = mA === mB ? '¿Por qué terminan los dos vasos' : 'Con masas distintas';
      const ok = partida[0] === TA && partida[1] === TB && Math.abs(A - B) < 0.6 && Math.abs(A - fin.A) < 0.11 && q.tipo === 'pregunta' && q.texto.includes(pregunta);
      if (ok) bien++;
      comprobar(ok, `${mA} g a ${TA} °C + ${mB} g a ${TB} °C → ${dec(A)} y ${dec(B)} °C (dif. ${dec(Math.abs(A - B))}) · ${q.tipo === 'pregunta' ? 'pregunta final' : 'SIN pregunta'}`);
      if (n === 11) await captura('combo-final');
    }
    log(`  combinaciones correctas: ${bien} de 16`);
  }

  /* ---------- 3. predicción y lectura en pausa ---------- */
  async function lineaYPausa() {
    log('\n== Línea de predicción y lectura con el gráfico en pausa ==');
    await ir('experimentos-temperatura', 2500);
    await clic('#barra button', '', { n: await js(`[...document.querySelectorAll('#barra button')].filter(e=>e.getBoundingClientRect().width>0).findIndex(e=>e.classList.contains('rp-b'))`), pausa: 700 });
    let g = await grafico();
    comprobar(g.visible && /Su predicción|su predicción/.test(g.pred) && g.puntas.length === 2, `antes de juntar: “${g.pred}” y ${g.puntas.join(' · ')}`);
    await captura('prediccion-antes');
    const asa = () => js(`(()=>{const r=document.querySelector('#graficoVivo .gv-asa circle').getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2];})()`);
    const [x, y] = await asa();
    // el 45 °C queda en esta altura del área de dibujo (márgenes de grafico_vivo.js: 27 arriba y 36 abajo)
    const meta = (v) => g.svg[1] + g.svg[3] - 36 - v / 100 * (g.svg[3] - 63);
    await arrastrar([x, y], [x - 60, meta(45)]);
    g = await grafico();
    comprobar(/(Su predicción:|Usted) 4[456] °C/.test(g.pred), `al arrastrar la línea: “${g.pred}”`);
    await captura('prediccion-puesta');
    // partir y pausar a mitad de camino
    await clic('#barra .baccion', 'Juntar', { pausa: 6000 });
    await clic('#barra .baccion', 'Juntar', { pausa: 900 });
    const pausado = await grados();
    g = await grafico();
    comprobar(g.dif.startsWith('Diferencia:') && /predicción|Usted 4/.test(g.pred), `en pausa: ${pausado.join(' y ')} °C · ${g.dif} · la predicción sigue (“${g.pred}”)`);
    await captura('pausa');
    // el mouse sobre un instante anterior: la escena muestra ese instante
    const [sx, sy, sw, sh] = g.svg;
    await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: sx + 36 + (sw - 46) * 0.06, y: sy + sh * 0.5 });
    await esperar(900);
    const antes = await grados();
    g = await grafico();
    const enGrafico = g.puntas.map((t) => parseFloat(t.replace(/^\S+ /, '').replace(',', '.')));
    comprobar(antes[0] > pausado[0] + 3 && antes[1] < pausado[1] - 3, `al pasar el mouse por un instante anterior los vasos muestran ${antes.join(' y ')} °C`);
    comprobar(enGrafico.length === 2 && Math.abs(enGrafico[0] - antes[0]) < 0.6 && Math.abs(enGrafico[1] - antes[1]) < 0.6, `el gráfico dice lo mismo que la escena: ${g.puntas.join(' · ')}`);
    await captura('pausa-mirando');
    await mouseFuera();
    await esperar(900);
    const vuelta = await grados();
    comprobar(Math.abs(vuelta[0] - pausado[0]) < 0.2 && Math.abs(vuelta[1] - pausado[1]) < 0.2, `al sacar el mouse vuelve a donde estaba: ${vuelta.join(' y ')} °C`);
    await clic('#barra .baccion', 'Juntar', { pausa: 9500 });
    g = await grafico();
    comprobar(/^(Equilibrio:|Final) 50,\d °C$/.test(g.final) && /Usted predijo 4[456] °C/.test(g.frase), `al terminar: “${g.final}” · “${g.frase}”`);
    await captura('prediccion-final');
    // aislantes: lo mismo con tres curvas
    await opcion('Aislantes');
    await clic('#barra .baccion', 'Dejar enfriar', { pausa: 4000 });
    await clic('#barra .baccion', 'Dejar enfriar', { pausa: 600 });
    const tres = await grados();
    g = await grafico();
    const [ax, ay, aw, ah] = g.svg;
    await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: ax + 36 + (aw - 46) * 0.05, y: ay + ah * 0.5 });
    await esperar(700);
    const tresAntes = await grados();
    comprobar(g.puntas.length === 3 && tresAntes.every((t, i) => t > tres[i]), `Aislantes en pausa: ${tres.join(', ')} → mirando antes: ${tresAntes.join(', ')} °C`);
    await mouseFuera();
  }

  /* ---------- 4. girar 180° en todas las partes: el gráfico no se mueve ni desaparece ---------- */
  const TODAS = [
    ['experimentos-temperatura', 'Equilibrio', true], ['experimentos-temperatura', 'Escalas', false], ['experimentos-temperatura', 'Aislantes', true],
    ['experimentos-calor', 'Conducción', false], ['experimentos-calor', 'Convección', false], ['experimentos-calor', 'Radiación', true], ['experimentos-calor', 'Comparar', false],
  ];
  async function preparar(parte) {
    if (parte === 'Equilibrio') await clic('#barra .baccion', 'Juntar', { pausa: 4000 });
    if (parte === 'Aislantes') await clic('#barra .baccion', 'Dejar enfriar', { pausa: 4000 });
    if (parte === 'Conducción') await clic('#barra button', 'Meter todos a la taza', { pausa: 6000 });
    if (parte === 'Convección') await clic('#barra button', 'Echar colorante', { pausa: 5000 });
    if (parte === 'Radiación') await clic('#barra .interr', 'Lámpara', { pausa: 5000 });
    if (parte === 'Comparar') await clic('#barra .segb', 'La cuchara', { pausa: 1500 });
  }
  async function entrarA(seccion, parte) {
    await ir('tabla-tabla3d', 300);
    await ir(seccion, 1800);
    await opcion(parte);
    await esperar(800);
  }
  async function giros() {
    log('\n== Giro de 180° en todas las partes ==');
    for (const [s, parte, conGrafico] of TODAS) {
      await entrarA(s, parte);
      await preparar(parte);
      await mouseFuera();
      const a = await grafico();
      await captura(`giro-${parte}-0`);
      await girar(90); await girar(90);
      const b = await grafico();
      await captura(`giro-${parte}-180`);
      if (conGrafico) comprobar(a && b && b.visible && b.curva > 0 && a.x === b.x && a.y === b.y && a.w === b.w, `${parte}: el gráfico sigue en su lugar (${b.x}, ${b.y}, ${b.w}×${b.h}) y con sus curvas`);
      else comprobar(!a && !b, `${parte}: sin gráfico`);
    }
  }

  /* ---------- 5. Convección desde el mapa del currículum ---------- */
  async function mapa() {
    log('\n== Acceso a Convección desde el mapa del currículum ==');
    await ir('inicio-mapa', 2000);
    await clic('.mp-oa', 'Calor y temperatura', { pausa: 900 });
    await captura('mapa');
    await clic('.mp-sec', 'Convección y radiación', { pausa: 2000 });
    const e = await js(`({ sub: __em3d.subId, titulo: document.getElementById('modoTitulo').textContent,
      parte: [...document.querySelectorAll('#barra .segb[aria-pressed="true"]')].map(b => b.textContent),
      pestana: [...document.querySelectorAll('#secciones .hito[aria-selected="true"] b')].map(b => b.textContent) })`);
    comprobar(e.sub === 'conveccion' && e.parte.includes('Convección') && e.titulo === 'Transferencia de calor' && e.pestana[0] === 'Transferencia de calor',
      `abre “${e.titulo}” en la parte ${e.parte.join()} con la pestaña ${e.pestana.join()}`);
    comprobar((await letreros()).includes('caliente: menos densa, sube'), 'se ve el agua con sus flechas');
    await captura('mapa-conveccion');
    // los logros guardados con la clave antigua se siguen viendo
    await js(`localStorage.setItem('em3d-progreso', JSON.stringify({ 'experimentos/conveccion': { v: 1, h: { sube: 1, vacio: 1 }, n: 2 } }))`);
    await h.abrirPagina();
    await ir('experimentos-calor', 1500);
    const marca = await js(`document.getElementById('modoAvance').hidden ? '' : document.getElementById('modoAvance').textContent`);
    comprobar(marca === '2 de 6', `con 2 logros guardados de antes, la pestaña dice “${marca}”`);
    await js(`localStorage.removeItem('em3d-progreso')`);
    await h.abrirPagina();
  }

  /* ---------- cada parte nueva con clics reales ---------- */
  async function partes() {
    log('\n== Las cuatro partes de Transferencia de calor ==');
    await entrarA('experimentos-calor', 'Conducción');
    comprobar(/prediga/.test((await cartel()).texto), 'Conducción: guía de entrada');
    await clic('#barra button', 'Meter todos a la taza', { pausa: 33000 });
    const filas = await js(`[...document.querySelectorAll('#panel .tablita tbody tr')].map(tr => [...tr.cells].map(td => td.textContent).join(' · '))`);
    comprobar(filas.length === 7 && filas[0].startsWith('Alambre de cobre · conductor') && filas[3].startsWith('Cuchara de metal · conductor') && filas.slice(4).every((f) => f.includes('· aislante · no se derrite')),
      `al terminar, ordenados y clasificados:\n      ${filas.join('\n      ')}`);
    comprobar((await rotulos()).some((t) => /Cuchara de palo: no se derritió · aislante/.test(t)), 'el orden también queda escrito en la escena');
    await captura('conduccion-final');

    await opcion('Convección');
    await esperar(5000);
    await esperar(2000);
    let q = await cartelP();
    comprobar(q.tipo === 'pregunta' && q.texto.includes('sube el agua'), 'Convección: sale su pregunta');
    await respCaja('Al calentarse se expande');
    comprobar(/✓/.test((await cartelP()).texto), 'Convección: respuesta correcta');
    await cerrarCaja();
    await captura('conveccion');

    await opcion('Radiación');
    await clic('#barra .interr', 'Lámpara', { pausa: 9500 });
    const dos = await grados();
    comprobar(dos.length === 2 && dos[0] > dos[1] + 10, `Radiación: la negra sube más (${dos.join(' y ')} °C)`);
    q = await cartelP();
    comprobar(q.tipo === 'pregunta' && q.texto.includes('campana'), 'Radiación: sale su pregunta');
    await respCaja('Por radiación');
    await cerrarCaja();
    await captura('radiacion');
    await clic('#barra .interr', 'Lámpara', { pausa: 500 });
    await clic('#barra button', 'Enfriar y borrar el gráfico', { pausa: 500 });
    comprobar((await grafico()).curva === 0, 'Radiación: “Enfriar y borrar” deja el gráfico limpio');

    await opcion('Comparar');
    for (const [boton, tipo] of [['La cuchara', 'Conducción'], ['El agua', 'Convección'], ['La mano', 'Radiación']]) {
      await clic('#barra .segb', boton, { pausa: 900 });
      comprobar((await cartel()).texto.includes(tipo) && (await letreros()).some((t) => t.startsWith(`${tipo}:`)), `Comparar: “${boton}” resalta ${tipo.toLowerCase()}`);
      await captura(`comparar-${tipo}`);
    }
    await clic('#barra button', 'Clasificar 4 casos', { pausa: 900 });
    for (const [n, resp] of [[1, 'Conducción'], [2, 'Convección'], [3, 'Radiación'], [4, 'Convección']]) {
      q = await cartelP();
      comprobar(q.tipo === 'pregunta' && q.texto.includes(`${n} de 4`), `Comparar: caso ${n} de 4`);
      await respCaja(resp, '.preg > .btn');
      comprobar(/✓/.test((await cartelP()).texto), `Comparar: caso ${n} → ${resp}`);
      await cerrarCaja();
      if (n === 2) await captura('comparar-caso');
      await esperar(3600);
    }
    comprobar((await js(`document.getElementById('modoAvance').textContent`)).includes('6 de 6'), 'los 6 logros quedan contados');
  }

  /* ---------- capturas y solapes: dos tamaños, con el recuadro abierto y oculto ---------- */
  async function vistas() {
    log('\n== Vistas a 1366×768 y 1920×1080, recuadro abierto y oculto ==');
    for (const tam of [[1366, 768], [1920, 1080]]) {
      await ponerTam(tam);
      for (const [s, parte] of TODAS) {
        await entrarA(s, parte);
        await preparar(parte);
        for (const estadoPanel of ['abierto', 'oculto']) {
          await panel(estadoPanel);
          await mouseFuera();
          await esperar(1200);
          const sol = await solapes();
          const L = await js(`__em3d.letreros.medir()`);
          const vis = L.filter((l) => l.op > 0.1 && l.x > 0 && l.x < tam[0] && l.y > 0 && l.y < tam[1]);
          const chicos = vis.filter((l) => l.h < 11.95);
          // lo dibujado no debe quedar debajo del gráfico
          const tapados = await js(`(()=>{const g=document.getElementById('graficoVivo'); if (!g) return []; const r=g.getBoundingClientRect(); return __em3d.letreros.medir().filter(l => l.op > 0.1 && l.x > r.left && l.x < r.right && l.y > r.top && l.y < r.bottom).map(l => l.t);})()`);
          comprobar(!sol.length && !chicos.length && !tapados.length, `${tam[0]} ${parte} · ${estadoPanel}: ${sol.length ? sol.join(' | ') : '0 solapes'}${chicos.length ? ` · ${chicos.length} letreros bajo 12 px` : ''}${tapados.length ? ` · bajo el gráfico: ${tapados.join(', ')}` : ''}`);
          await captura(`vista-${tam[0]}-${parte}-${estadoPanel}`);
        }
        await panel('abierto');
      }
    }
    await ponerTam([1366, 768]);
  }

  const TAREAS = { combos, grafico: lineaYPausa, giros, mapa, partes, vistas };
  for (const p of PARTES) await TAREAS[p]();
}
