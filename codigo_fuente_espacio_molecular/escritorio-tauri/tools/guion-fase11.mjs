// Fase 1 de la 1.4.0: contadores en su tope, Presentar que agranda el modelo, guía del docente completa, «Comparar modelos»
// alcanzable en el celular, un recuadro a la vez y autoría legible en las imágenes.
//   node tools/probar-clics.mjs --guion=fase11 --tamanos=1366x768,1920x1080,844x390,390x844 --salida=fase11
import fs from 'node:fs';
import path from 'node:path';
import { JS_VISTA, JS_ESPACIO } from './edge.mjs';

export async function correr({ js, esperar, log, comprobar, falla, captura, ir, tam, panel, donde }) {
  const T = `${tam[0]}x${tam[1]}`;
  const celular = tam[0] <= 760 || tam[1] <= 520;
  const quieta = async () => { for (let i = 0; i < 40 && await js('!!__em3d.viajando'); i++) await esperar(50); await esperar(250); };

  /* ---------- 1. los siete contadores: apagados en su tope, con aviso y sin perder el foco ---------- */
  // cada paso va con click() sobre el botón de verdad; que reciban el clic del mouse lo revisa el recorrido de probar-clics
  const avisoAhora = `(()=>[...document.querySelectorAll('#anuncio, #estadoPanel, .notaestado, [role=status]')].filter(e=>!e.hidden && e.getClientRects().length).map(e=>e.innerText.trim()).join(' | '))()`;
  const contador = async (seccion, preparar, nombre, buscar, veces, explica) => {
    donde(`${seccion} ${nombre}`);
    const b = `(${buscar})()`;
    if (!await js(`!!${b}`)) { falla(`${nombre}: no está el botón`); return; }
    await js(`(async()=>{ for (let i=0;i<${veces};i++) { const b=${b}; if (b.getAttribute('aria-disabled')==='true') break; b.focus(); if (b.closest('.sost')) b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0})); else b.click(); if (i%5===4) await new Promise(r=>setTimeout(r,16)); } })()`);
    await esperar(200);
    const antes = await js(`(()=>{const b=${b}; b.scrollIntoView({block:'nearest',inline:'nearest'}); b.focus(); return { dis: b.getAttribute('aria-disabled'), borde: getComputedStyle(b).borderTopStyle, foco: document.activeElement===b };})()`);
    // se vacían los avisos anteriores para no confundirlos con la explicación
    await js(`__em3d.anuncio.quitarAviso && __em3d.anuncio.quitarAviso()`); await esperar(60);
    await js(`(()=>{ window.__av=''; const o=new MutationObserver(()=>{ window.__av += ' ' + ${avisoAhora}; }); o.observe(document.getElementById('app'),{subtree:true,childList:true,characterData:true,attributes:true}); const b=${b}; b.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:0})); setTimeout(()=>o.disconnect(),450); })()`);
    await esperar(500);
    const texto = (await js('window.__av')) + ' ' + await js(avisoAhora);
    const foco = await js(`document.activeElement === ${b}`);
    comprobar(antes.dis === 'true' && antes.borde === 'dashed', `${T} ${nombre}: se ve apagado en su tope (aria-disabled=${antes.dis}, borde ${antes.borde})`);
    comprobar(explica.test(texto), `${T} ${nombre}: explica por qué no se puede`);
    comprobar(foco, `${T} ${nombre}: el teclado no pierde el foco`);
  };
  const porTexto = (sel, t) => `()=>[...document.querySelectorAll('${sel}')].find(e=>(e.getAttribute('aria-label')||e.textContent).includes(${JSON.stringify(t)}))`;

  await ir('atomo-armar'); if (celular) await panel('plegado');
  for (const [t, n, re] of [['protones', 80, /al menos un protón/], ['neutrones', 80, /no quedan neutrones/], ['electrones', 80, /no quedan electrones/]]) await contador('atomo-armar', '', `Arma un átomo «−» ${t}`, porTexto('.cnt-b', `Quitar ${t}`), n, re);
  await esperar(300); await captura(`contador-atomo-cero_${T}`);
  for (const [t, re] of [['protones', /hasta 36 protones/], ['neutrones', /hasta 50 neutrones/], ['electrones', /hasta 40 electrones/]]) await contador('atomo-armar', '', `Arma un átomo «+» ${t}`, porTexto('.cnt-b', `Agregar ${t}`), 80, re);

  await ir('modelos-dalton');
  await contador('modelos-dalton', '', 'Balanza de Dalton «Quitar»', `()=>[...document.querySelectorAll('#barra .btn, #panel .btn')].find(e=>e.textContent.trim()==='Quitar')`, 4, /no hay más que quitar/);
  await contador('modelos-dalton', '', 'Balanza de Dalton «+ 16 g»', porTexto('#barra .btn, #panel .btn', '+ 16 g'), 4, /hasta 48 g/);

  await ir('modelos-bohr'); // los botones están en la vista «Modelo», no en la del experimento
  await js(`[...document.querySelectorAll('[aria-label="Experimento o modelo"] button')].find(b=>b.textContent.trim()==='Modelo').click()`); await esperar(600);
  await contador('modelos-bohr', '', 'Bohr «Anterior»', `()=>document.querySelector('.btn[title="Elemento anterior"]')`, 25, /primer elemento/);
  await contador('modelos-bohr', '', 'Bohr «Siguiente»', `()=>document.querySelector('.btn[title="Elemento siguiente"]')`, 25, /hasta el calcio/);

  await ir('circuitos-circuito');
  await contador('circuitos-circuito', '', 'Circuito «− Ampolleta»', porTexto('.btn', '− Ampolleta'), 6, /al menos una ampolleta/);
  await contador('circuitos-circuito', '', 'Circuito «+ Ampolleta»', porTexto('.btn', '+ Ampolleta'), 6, /Caben \d ampolletas/);

  await ir('circuitos-casa'); await panel('abierto');
  await js(`document.querySelector('.bo').open = true`);
  await contador('circuitos-casa', '', 'Casa, horas «−»', `()=>document.querySelector('.bo-fila[data-id="estufa"] .horas .btn')`, 40, /0 horas/);
  await contador('circuitos-casa', '', 'Casa, horas «+»', `()=>document.querySelectorAll('.bo-fila[data-id="estufa"] .horas .btn')[1]`, 40, /24 horas/);
  if (celular) await panel('plegado');

  await ir('atomo-particulas');
  await contador('atomo-particulas', '', 'Partículas «−»', porTexto('.sost .cnt-b', 'Quitar electrones'), 5, /No quedan electrones/);
  await contador('atomo-particulas', '', 'Partículas «+»', porTexto('.sost .cnt-b', 'Agregar electrones'), 4005, /no admite más electrones/);

  /* ---------- 2. Presentar vuelve a encuadrar ---------- */
  await ir('enlace-ionico'); await js(`document.querySelector('.baccion[data-estado="corriendo"]')?.click()`); await quieta();
  const a = await js(JS_ESPACIO);
  await captura(`presentar-antes_${T}`);
  await js(`document.getElementById('btnPresentar').click()`); await esperar(120); await quieta();
  const b = await js(JS_ESPACIO), sube = (b.alto / a.alto - 1) * 100;
  await captura(`presentar-despues_${T}`);
  await js(`document.getElementById('salirPres').click()`); await esperar(120); await quieta();
  const d = await js(JS_ESPACIO);
  log(`  ${T} Enlace iónico: ${a.alto} → ${b.alto} px de alto (${sube.toFixed(0)} %) · al salir ${d.alto} px`);
  // la meta (35 % más grande que la vista normal de la 1.3.0) se mide en píxeles: desde la 1.4.0 la vista normal también creció
  const REF = { 1366: 318, 1920: 560 }[tam[0]];
  if (!celular) comprobar(sube >= 8, `${T} Presentar agranda el modelo de Enlace iónico (${sube.toFixed(0)} %)`);
  if (REF) comprobar(b.alto >= REF * 1.35, `${T} en Presentar el modelo mide ${Math.round((b.alto / REF - 1) * 100)} % más que en la vista normal de la 1.3.0 (35 % o más)`);
  comprobar(Math.abs(d.alto - a.alto) <= a.alto * 0.06, `${T} al salir de Presentar el modelo vuelve a su tamaño`);
  // con la animación terminada (los iones ya unidos), solo se informa
  await ir('enlace-ionico'); await esperar(9500); await quieta();
  const f0 = await js(JS_ESPACIO); await js(`document.getElementById('btnPresentar').click()`); await esperar(120); await quieta();
  const f1 = await js(JS_ESPACIO); await captura(`presentar-final_${T}`);
  log(`  ${T} Enlace iónico, animación terminada: ${f0.alto} → ${f1.alto} px de alto (${((f1.alto / f0.alto - 1) * 100).toFixed(0)} %)`);
  await ir('libre'); await quieta();
  await js(`document.getElementById('salirPres').click()`); await esperar(200); await quieta();
  if (!celular) {
    const l0 = await js(JS_ESPACIO); await js(`document.getElementById('btnPresentar').click()`); await esperar(120); await quieta(); const l1 = await js(JS_ESPACIO);
    await captura(`presentar-libre_${T}`);
    comprobar(l1.distancia <= l0.distancia + 0.05, `${T} Laboratorio libre: Presentar encuadra lo construido (distancia ${l0.distancia} → ${l1.distancia})`);
    await js(`document.getElementById('salirPres').click()`); await esperar(200);
  }

  /* ---------- 3. guía del docente ---------- */
  await js(`document.getElementById('btnAyuda').click(); document.getElementById('abrirGuia').click()`); await esperar(350);
  const filas = await js(`(()=>{const c=document.querySelector('#guia .ayuda-caja'), q=c.querySelector('.tabla-env'); let n=0; for (const tr of q.querySelectorAll('tbody tr')) { tr.scrollIntoView({block:'nearest'}); const r=tr.getBoundingClientRect(), e=q.getBoundingClientRect(), k=c.getBoundingClientRect(); if (r.height>0 && r.top>=e.top-1 && r.bottom<=e.bottom+1 && (r.height>k.height || (r.top>=k.top-1 && r.bottom<=k.bottom+1))) n++; } c.scrollTop=0; return n;})()`);
  comprobar(filas === 18, `${T} guía del docente: se alcanzan ${filas} de 18 filas`);
  await captura(`guia_${T}`);
  await js(`document.getElementById('cerrarGuia').click()`); await esperar(150);

  /* ---------- 4. «Comparar modelos»: lo de arriba se alcanza ---------- */
  await ir('modelos-comparar');
  const arriba = (await js(JS_VISTA)).filter((x) => x.tipo === 'inalcanzable');
  comprobar(!arriba.length, `${T} Comparar modelos: se alcanza todo deslizando${arriba.length ? ` (${arriba.map((x) => `${x.que} ${x.det}`).join('; ')})` : ''}`);
  await captura(`comparar_${T}`);

  /* ---------- 5. en el celular, un recuadro a la vez ---------- */
  if (celular) for (const [s, sel] of [['atomo-armar', '.panel-der'], ['cotidianas-rapidez', '#graficoVivo']]) {
    await ir(s); await panel('oculto'); await js(`document.getElementById('btnHoja').click()`); await esperar(350);
    const der = () => js(`document.querySelector('${sel}').offsetWidth ? 'abierto' : 'cerrado'`);
    comprobar(await der() === 'abierto', `${T} ${s}: la hoja derecha se abre con su botón`);
    await panel('abierto'); await esperar(200);
    comprobar(await der() === 'cerrado', `${T} ${s}: al abrir «Leer», la derecha se cierra`);
    await panel('oculto'); await esperar(200);
    comprobar(await js(`(()=>{const b=document.getElementById('btnHoja'); return !!b.offsetWidth && !b.disabled;})()`), `${T} ${s}: al cerrar «Leer», el botón de la hoja sigue a la vista`);
  }

  /* ---------- 6. autoría legible en las imágenes, en las 6 paletas ---------- */
  if (tam[0] === 1366) {
    await ir('enlace-ionico'); await quieta();
    await js(`(()=>{ window.showSaveFilePicker = undefined; window.__toBlob = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (f) { window.__img = this.toDataURL('image/png'); const x = this.getContext('2d'), t = Math.max(11, Math.round(this.height * 0.014)), w = Math.round(this.width * 0.4), h = Math.ceil(t * 1.8); const p = x.getImageData(this.width - w, this.height - Math.ceil(t * 2.2), w, h).data; const L = (i) => [0, 1, 2].map((k) => { const v = p[i + k] / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, k) => s + v * [0.2126, 0.7152, 0.0722][k], 0); const y = []; for (let i = 0; i < p.length; i += 4) y.push(L(i)); const orden = [...y].sort((a, b) => a - b), fondo = orden[orden.length >> 1]; const c = (q) => (Math.max(q, fondo) + 0.05) / (Math.min(q, fondo) + 0.05); window.__firma = Math.max(c(orden[Math.floor(orden.length * 0.01)]), c(orden[Math.floor(orden.length * 0.99)])); f(null); }; })()`);
    const temas = await js(`(()=>{document.getElementById('btnAjustes').click(); return document.querySelectorAll('#ajustes .tema-b').length;})()`);
    for (let i = 0; i < temas; i++) {
      const n = await js(`(()=>{const b=document.querySelectorAll('#ajustes .tema-b')[${i}]; b.click(); return b.querySelector('b').textContent;})()`);
      await esperar(500);
      await js(`__em3d.capturar('prueba')`); await esperar(150);
      const k = await js('window.__firma');
      comprobar(k >= 4.5, `imagen con paleta «${n}»: autoría con contraste ${k.toFixed(1)} a 1`);
      const img = await js('window.__img');
      if (img) fs.writeFileSync(path.join(import.meta.dirname, '..', 'verificacion', process.argv.find((x) => x.startsWith('--salida='))?.slice(9) || 'fase11', `firma-${i + 1}.png`), Buffer.from(img.split(',')[1], 'base64'));
    }
    await js(`document.querySelectorAll('#ajustes .tema-b')[0].click(); HTMLCanvasElement.prototype.toBlob = window.__toBlob; document.getElementById('cerrarAjustes').click()`);
  }
}
