// Fase 10C · Tema 4 (Del vaso al átomo con lupa, O₂ como sustancia simple, ozono con enlaces bien dibujados, Estabilidad con carbono y fichas
// con volumen, «¿Qué enlace se forma?» sin saltos y con 16 ejemplos, ángulos con profundidad en Geometría y Polaridad).
// Uso (antes: node tools/build.mjs):
//   node tools/probar-clics.mjs --guion=fase10c --salida=fase10c --tamanos=1366x768,844x390
// Ids reales (SECCIONES de edge.mjs): sustancias-zoom, sustancias-clasificar, sustancias-alotropos, enlace-octeto, enlace-prediccion,
// fuerzas-geometria, fuerzas-polaridad. (La plantilla del anexo C.3 usaba 'atomos' y 'enlaces': los modos reales son 'sustancias', 'enlace' y 'fuerzas'.)
import { ayudantes } from './guion-comun.mjs';
import { memoriaGPU } from './guion-fase10a.mjs';

export async function correr(h) {
  const { js, esperar, comprobar, clic, captura, solapes, girar, tam, log } = h;
  const ay = ayudantes(h);
  const W = tam[0], ALTO = tam[1];
  const grande = W >= 1000;
  const irA = async (id, sub = '') => { await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub)})`); await esperar(1300); };
  const ex = (ruta) => js(`(()=>{ try { return ${ruta}; } catch (e) { return null; } })()`);
  // 0°, 90°, 180° y 270°: se revisan a ojo
  const vistas = async (nombre) => { for (const g of [0, 90, 180, 270]) { if (g) { await girar(90); await esperar(500); } await captura(`${nombre}_${g}_${W}`); } await girar(90); await esperar(300); };
  const plegar = async () => { if (W <= 760) await h.panel('plegado'); };
  // F10C=zoom,clasificar,alotropos,octeto,pred,geo,gpu → solo esas partes (por defecto, todas)
  const quiere = (k) => !process.env.F10C || process.env.F10C.split(',').includes(k);
  log(`— 10C · ${W}×${ALTO} —`);

  if (quiere('zoom')) {
  /* 6.3 Del vaso al átomo: la lupa aparece al final del paso, la H va a un lado y las letras son nítidas */
  await irA('sustancias', 'zoom');
  await ex(`__em3d.extra.vida.lupa()`);
  await clic('#barra .rp-vel', '', { pausa: 150 }); // ×2
  await clic('#barra .rp-paso[aria-label="Paso 1"]', '', { pausa: 200 });
  await clic('#barra .baccion', '', { pausa: 100 });
  let vioLupa = false, maxR = 0, vioEntra = false;
  for (let i = 0; i < 70 && !vioLupa; i++) { await esperar(250); const l = await ex(`__em3d.extra.vida.lupa()`); if (l && l.visible) { vioLupa = true; maxR = Math.max(maxR, l.radio); if (l.entra > 0 && l.entra < 1) vioEntra = true; } }
  comprobar(vioLupa, 'Del vaso al átomo: aparece la lupa al pasar de un paso al siguiente');
  if (vioLupa) { await captura(`zoom_lupa_${W}`); }
  await clic('#barra .baccion', '', { pausa: 200 });
  await clic('#barra .rp-paso[aria-label="Paso 3"]', '', { pausa: 600 });
  const hRot = await ex(`__em3d.extra.vida.hRotulos()`);
  comprobar(Array.isArray(hRot) && hRot.length >= 2, `Del vaso al átomo: los rótulos del H van a un lado y son ocluibles (${hRot && hRot.length})`);
  const nitidos = await ex(`(()=>{let n=0; __em3d.scene.traverse(o=>{ if (o.isSprite && o.material.map && o.material.map.anisotropy>=16) n++; }); return n;})()`);
  comprobar(nitidos >= 3, `Del vaso al átomo: las letras de los átomos usan textura nítida (${nitidos} con anisotropía 16)`);
  await clic('#barra .baccion', '', { pausa: 1800 }); await clic('#barra .baccion', '', { pausa: 300 }); // un rato dentro del paso 3: ya se ven los rótulos de los H
  await plegar();
  comprobar((await solapes()).length === 0, 'Del vaso al átomo sin solapes');
  await captura(`zoom_agua_${W}`);

  }

  if (quiere('clasificar')) {
  /* 6.4 ¿Elemento, compuesto o mezcla?: el O₂ es una sustancia pura simple y hay una pregunta nueva */
  await irA('sustancias', 'clasificar');
  await plegar();
  for (let k = 0; k < 12 && (await ex(`__em3d.extra.vida.muestra()`)) !== 'oxigeno'; k++) await clic('#barra .carrusel .cr-f[aria-label="Siguiente"]', '', { pausa: 500 });
  comprobar((await ex(`__em3d.extra.vida.muestra()`)) === 'oxigeno', 'Clasificar: se llega a la muestra de oxígeno');
  await clic('#barra .acciones button', 'Elemento', { pausa: 500 });
  await clic('#barra .acciones button', 'Moléculas', { pausa: 2000 }); // (el aviso anterior se ve 1,5 s antes de dar paso a este)
  const txtO2 = await ex(`document.body.innerText`);
  comprobar(/sustancia pura simple|sustancias puras simples/i.test(txtO2 || ''), 'Clasificar: el oxígeno se describe como sustancia pura simple');
  await ay.abrirPreguntas();
  const q = await ay.textoPregunta();
  comprobar(/El O₂ tiene dos átomos unidos\. ¿Es un compuesto\?/.test(q), `Clasificar: pregunta de cierre del O₂ (${q.slice(0, 60)})`);
  await clic('.preguntas-caja .pq-cuerpo button', 'No: los dos átomos son de oxígeno', { pausa: 500 });
  comprobar((await ay.textoPregunta()).includes('✓'), 'Clasificar: la respuesta correcta del O₂ se marca ✓');
  await ay.cerrarPreguntas();
  await captura(`clasificar_oxigeno_${W}`);

  }

  if (quiere('alotropos')) {
  /* 6.5 Alótropos: ozono con un enlace entero y uno punteado por lado, sin extremos dentro de las esferas */
  await irA('sustancias', 'alotropos');
  await plegar();
  await clic('#barra .rp-paso[aria-label="Paso 1"]', '', { pausa: 200 });
  await clic('#barra .rp-vel', '', { pausa: 100 });
  await clic('#barra .baccion', '', { pausa: 100 });
  let dentroMax = 0, cilMax = 0;
  for (let i = 0; i < 40; i++) {
    await esperar(300);
    const d = await ex(`__em3d.extra.alotropos.enlacesDentro()`), n = await ex(`__em3d.extra.alotropos.cilindros()`);
    if (d != null) dentroMax = Math.max(dentroMax, d);
    if (n != null) cilMax = Math.max(cilMax, n);
    const e = await js(`document.querySelector('#barra .reproductor').estado()`);
    if (e && e.fin) break;
  }
  comprobar(cilMax >= 6, `Alótropos: se dibujan los enlaces (${cilMax} cilindros a la vez)`);
  comprobar(dentroMax === 0, `Alótropos: ningún extremo de enlace queda dentro de una esfera (máximo ${dentroMax})`);
  const sep = await ex(`__em3d.extra.alotropos.separacion()`);
  comprobar(sep && sep.hueco >= sep.diametro * 0.5, `Alótropos: O₂ y O₃ bien separados (hueco ${sep && sep.hueco.toFixed(2)}, diámetro de O₂ ${sep && sep.diametro.toFixed(2)})`);
  const L = await ay.letreros();
  comprobar(!L.fuera.length, `Alótropos: letreros dentro de la zona libre${L.fuera.length ? ': ' + L.fuera.slice(0, 4).join(' · ') : ''}`);
  comprobar((await solapes()).length === 0, 'Alótropos sin solapes');
  await vistas('ozono');

  }

  if (quiere('octeto')) {
  /* 6.6 Estabilidad (octeto): ejemplos del carbono y fichas con volumen */
  await irA('enlace', 'octeto');
  await plegar();
  const caja = await ex(`__em3d.extra.octeto.caja()`);
  comprobar(Array.isArray(caja) && caja.some((t) => /Box/.test(t)), `Octeto: las fichas son cajas finas (${caja && caja.join(',')})`);
  comprobar((await ex(`__em3d.extra.octeto.fichas()`)) >= 18, `Octeto: la tabla de fondo tiene ${await ex(`__em3d.extra.octeto.fichas()`)} fichas`);
  const EJ = [['ch4', 4, 4], ['c2h6', 4, 4], ['co2', 2, 4], ['ccl4', 4, 4]];
  for (const [id, socios, electrones] of EJ) {
    await js(`__em3d.extra.octeto.elegir('C', 'comparte', ${JSON.stringify(id)})`); await esperar(900);
    comprobar((await ex(`__em3d.extra.octeto.ejemplo()`)) === id, `Octeto: ejemplo ${id}`);
    comprobar((await ex(`__em3d.extra.octeto.socios()`)) === socios && (await ex(`__em3d.extra.octeto.electrones()`)) === electrones, `Octeto ${id}: ${socios} socios y ${electrones} electrones (hay ${await ex(`__em3d.extra.octeto.socios()`)} y ${await ex(`__em3d.extra.octeto.electrones()`)})`);
    await clic('#barra .baccion', '', { pausa: 100 }).catch(() => {});
    await esperar(2500);
    await captura(`octeto_${id}_${W}`);
    comprobar((await solapes()).length === 0, `Octeto ${id} sin solapes`);
  }
  await js(`__em3d.extra.octeto.elegir('C', 'comparte', 'co2')`); await esperar(1500);
  await vistas('octeto');
  await js(`__em3d.extra.octeto.elegir('Na', 'pierde')`); await esperar(1200);
  comprobar((await solapes()).length === 0, 'Octeto (sodio) sin solapes');
  await captura(`octeto_sodio_${W}`);

  }

  if (quiere('pred')) {
  /* 6.7 ¿Qué enlace se forma?: 16 ejemplos, sin saltos de orientación */
  await irA('enlace', 'prediccion');
  await plegar();
  const ejs = await ex(`__em3d.extra.enlace.ejemplos()`);
  comprobar(ejs && ejs.length === 16, `Predicción: 16 ejemplos (${ejs && ejs.length})`);
  await clic('#barra .rp-vel', '', { pausa: 100 }); // ×2: la prueba no espera de más
  const probar = grande ? (ejs || []) : (ejs || []).filter((_, i) => [0, 1, 2, 5, 9, 13, 14].includes(i));
  const TIPO_CLASE = { ionico: 't-ionico', polar: 't-polar', apolar: 't-apolar' };
  let peor = 0, peorNombre = '';
  for (const e of probar) {
    await js(`__em3d.extra.enlace.elegir(${JSON.stringify(e.nombre)})`); await esperar(500);
    if (e.elementos.length === 2) {
      const clase = await js(`(document.querySelector('#panelCuerpo .resultado')||{className:''}).className`);
      comprobar(clase.includes(TIPO_CLASE[e.tipo]), `Predicción ${e.nombre}: el recuadro dice ${e.tipo} (${clase})`);
    }
    // la película arranca sola al elegir el ejemplo (elegir ya reinició la medida del giro)
    if (!(await ay.alFinal())) { comprobar(false, `Predicción ${e.nombre}: la animación no terminó`); continue; }
    const giro = await ex(`__em3d.extra.enlace.mayorGiroEntreCuadros()`);
    if (giro > peor) { peor = giro; peorNombre = e.nombre; }
    if (giro > 20) comprobar(false, `Predicción ${e.nombre}: giro de ${giro && giro.toFixed(1)}° entre dos cuadros`);
    await esperar(400);
    if (['NaCl', 'H₂O', 'CO₂', 'N₂'].includes(e.nombre)) await captura(`prediccion_${e.nombre.replace(/[^\w]/g, '')}_${W}`);
  }
  comprobar(peor < 20, `Predicción: el mayor giro del eje entre dos cuadros es ${peor.toFixed(2)}° (${peorNombre}); debe ser menos de 20°`);
  await esperar(3800); // el aviso del último enlace (3,2 s) pasa por encima del recuadro de Lewis en pantallas angostas, igual que en la 1.1.7
  { const so = await solapes(); comprobar(so.length === 0, `Predicción sin solapes${so.length ? ': ' + so.slice(0, 4).join(' · ') : ''}`); }
  await js(`__em3d.extra.enlace.elegir('H₂O')`); await esperar(500);
  await ay.alFinal(); await esperar(800);
  await vistas('prediccion-h2o');

  }

  if (quiere('geo')) {
  /* 6.8 Geometría y Polaridad: ángulos dibujados = ángulos reales, con profundidad y sin rehacerse cada 0,12 s */
  await irA('fuerzas', 'geometria');
  await plegar();
  const filas = await js(`document.querySelectorAll('table.tablita tr.tocable').length`);
  comprobar(filas === 5, `Geometría: 5 moléculas en la tabla (${filas})`);
  await captura(`geometria_todas_${W}`);
  for (let i = 0; i < 5; i++) {
    await js(`document.querySelectorAll('table.tablita tr.tocable')[${i}].click()`); await esperar(900);
    const arcos = await ex(`__em3d.extra.geometria.angulosArcos()`);
    const a = arcos && arcos[0];
    comprobar(!!a && Math.abs(a.dibujado - a.real) < 0.5, `Geometría ${i + 1}: arco dibujado ${a && a.dibujado.toFixed(1)}° = real ${a && a.real.toFixed(1)}°`);
    comprobar(!!a && Math.abs(parseFloat(a.texto.replace(',', '.')) - a.real) < 0.06, `Geometría ${i + 1}: el letrero dice ${a && a.texto}`);
    comprobar(!!a && a.profundidad === true, `Geometría ${i + 1}: el arco usa prueba de profundidad`);
    const r0 = await ex(`__em3d.extra.geometria.reconstrucciones()`);
    await esperar(1000);
    comprobar((await ex(`__em3d.extra.geometria.reconstrucciones()`)) === r0, `Geometría ${i + 1}: sin moverse no se vuelven a calcular los arcos`);
    if (i === 4 || i === 2) { await vistas(`geometria-${i === 4 ? 'agua' : 'metano'}`); }
    comprobar((await solapes()).length === 0, `Geometría ${i + 1} sin solapes`);
  }
  await irA('fuerzas', 'polaridad');
  await plegar();
  comprobar((await solapes()).length === 0, 'Polaridad sin solapes');
  await vistas('polaridad');

  }

  if (quiere('gpu')) {
  /* Memoria de la tarjeta de video: no debe crecer al recorrer las secciones tocadas */
  await memoriaGPU(h, [['sustancias', 'zoom'], ['sustancias', 'clasificar'], ['sustancias', 'alotropos'], ['enlace', 'octeto'], ['enlace', 'prediccion'], ['fuerzas', 'geometria'], ['fuerzas', 'polaridad']]);
  }
}
