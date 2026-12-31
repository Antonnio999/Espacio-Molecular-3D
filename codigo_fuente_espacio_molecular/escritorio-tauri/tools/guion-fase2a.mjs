// Fase 2A: usa los controles nuevos como lo haría una persona y anota lo que responde cada uno
//   node tools/verificar-v2.mjs --salida=fase2a-v2 --solo=libre --guion=fase2a
export const seccion = 'inicio-tarjetas';

export async function correr({ c, esperar, captura, log, marcar, tam }) {
  const js = (codigo) => c.eval(codigo);
  const ir = async (id, sub) => { await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub)})`); await esperar(1200); };
  // celular (desde la 1.4.0): lo que no cabe en la barra se guarda en «Capas», la ficha del átomo parte cerrada y, con una ficha
  // abierta, se esconde la fila del laboratorio. Primero se abre o se cierra lo que corresponda, como lo haría una persona
  const alcanzar = async (selector, texto) => {
    const paso = await js(`(()=>{const L=[...document.querySelectorAll(${JSON.stringify(selector)})].filter(x=>x.textContent.trim().includes(${JSON.stringify(texto || '')}));
      if(!L.length||L.some(e=>e.offsetParent!==null)) return ''; const e=L[0], v=e.closest('.ventanita[hidden]');
      if(v){v.parentElement.querySelector('.capas-b').click();return 'capas'}
      if(e.closest('.panel-der.oculto')){document.getElementById('btnHoja').click();return 'ficha'}
      const x=document.querySelector('#ficha:not([hidden]) .cerrar'); if(e.closest('.lab-fila')&&x){x.click();return 'fila'}
      return ''})()`);
    if (paso) await esperar(300);
    return paso;
  };
  const clic = async (selector, texto) => {
    if (selector.startsWith('.lab-fila') && await js('__em3d.compacto()')) selector = '#btnInfo', texto = ''; // en el celular (1.7.0) «¿Qué construí?» es el botón «Info»
    const paso = await alcanzar(selector, texto);
    const ok = await js(`(()=>{const L=[...document.querySelectorAll(${JSON.stringify(selector)})].filter(e=>e.offsetParent!==null);
      const e=${JSON.stringify(texto || '')}?L.find(x=>x.textContent.trim().includes(${JSON.stringify(texto || '')})):L[0]; if(e){if(e.click)e.click();else e.dispatchEvent(new MouseEvent('click',{bubbles:true}));return true}return false})()`);
    if (!ok) log(`FALLA: no se encontró ${selector} “${texto || ''}”`);
    if (paso === 'capas') await js(`document.querySelector('#barra .capas-b[aria-expanded="true"]')?.click()`);
    await esperar(500);
  };
  const escribir = async (selector, valor) => { await js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}); e.focus(); e.value=${JSON.stringify(valor)}; e.dispatchEvent(new Event('input',{bubbles:true}))})()`); await esperar(500); };
  const tecla = async (selector, key) => { await js(`document.querySelector(${JSON.stringify(selector)}).dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(key)},bubbles:true}))`); await esperar(900); };
  const texto = (selector) => js(`(document.querySelector(${JSON.stringify(selector)})||{}).innerText||''`);
  const visibles = () => js(`[...document.querySelectorAll('.tarjeta')].filter(e=>!e.hidden).map(e=>e.querySelector('b').textContent).join(' · ')`);

  /* ---------- inicio ---------- */
  marcar('inicio');
  await ir('inicio', 'tarjetas');
  await clic('.pt-cursos .segb', '1.° medio');
  log(`1.° medio → ${await visibles()}`);
  await captura('inicio-1medio');
  await clic('.pt-cursos .segb', '8.° básico');
  log(`8.° básico → ${await visibles()}`);
  await clic('.pt-cursos .segb', 'Todos');
  await escribir('.pt-buscar', 'oa 14');
  log(`buscar “oa 14” → ${await visibles()} | ${await texto('.pt-res')}`);
  await captura('inicio-oa14');
  await escribir('.pt-buscar', 'electricidad');
  log(`buscar “electricidad” → ${await visibles()}`);
  await escribir('.pt-buscar', '');
  await clic('.pt-bmapa');
  await clic('.mp-oa', 'OA 12');
  await captura('inicio-mapa-oa12');
  await clic('.mp-sec', 'Rutherford');
  log(`mapa → sección: ${await js('__em3d.modoId+"/"+__em3d.subId')}`);

  /* ---------- laboratorio libre ---------- */
  marcar('libre');
  await ir('libre', null);
  if (await js('__em3d.compacto()')) await clic('#btnAtomos'); // el buscador acompaña a la hoja «Átomos»
  await escribir('.lb-campo', 'glu');
  log(`buscar “glu” → ${(await texto('.lb-lista')).replace(/\n/g, ' ')}`);
  await captura('libre-buscar');
  const antes = await js('__em3d.extra.mundoLab.atomos.length');
  await tecla('.lb-campo', 'Enter');
  log(`Enter: átomos ${antes} → ${await js('__em3d.extra.mundoLab.atomos.length')}`);
  await clic('.lab-fila .btn', '¿Qué construí?');
  log(`¿Qué construí? → ${(await texto('#ficha')).replace(/\n+/g, ' | ')}`);
  await captura('libre-que-construi');
  await escribir('.lb-campo', 'etanol');
  await tecla('.lb-campo', 'Enter');
  await clic('.lab-fila .btn', '¿Qué construí?');
  log(`etanol → ${(await texto('#ficha')).replace(/\n+/g, ' | ').slice(0, 220)}`);
  await js(`(()=>{const m=__em3d.extra.mundoLab; m.seleccionar(null); __em3d.ficha.ocultar()})()`); await esperar(400); // en el celular la fila vuelve cuando se cierra la ficha
  await clic('.lab-fila .btn', '¿Qué construí?');
  log(`sin nada tocado → ${(await texto('#ficha')).replace(/\n+/g, ' | ').slice(0, 400)}`);
  await captura('libre-que-hay');
  await js(`__em3d.ficha.ocultar(); __em3d.extra.mundoLab.limpiar()`);

  /* ---------- materia: curva de calentamiento ---------- */
  marcar('materia-estados');
  await ir('materia', 'estados');
  await clic('#barra .dock .btn', 'Vapor');
  await esperar(1500);
  log(`curva a los 2 s → ${await texto('.cv-t')} | ${await texto('.cv-nota')}`);
  await esperar(4500);
  log(`curva hirviendo → ${await texto('.cv-t')} | ${await texto('.estado-n')} | ${await texto('.cv-nota')}`);
  await captura('materia-hirviendo');
  await esperar(5000);
  log(`curva al final → ${await texto('.cv-t')} | ${await texto('.estado-n')}`);
  await escribir('#temp', '-20');
  await esperar(3500);
  log(`enfriando → ${await texto('.cv-t')} | ${await texto('.cv-nota')}`);
  await captura('materia-enfriando');

  /* ---------- materia: clasificador ---------- */
  marcar('materia-mezclas');
  await ir('materia', 'mezclas');
  await clic('#barra .segb', 'Clasificar');
  await captura('materia-clasificar');
  // se arrastra la primera muestra a un grupo equivocado y luego cada una al correcto, con eventos de puntero
  const arrastrar = (ficha, grupo) => js(`(()=>{const f=${ficha}; const c=document.querySelector('.tb-cubo[data-g="${grupo}"]'); if(!f||!c) return false;
    const a=f.getBoundingClientRect(), b=c.getBoundingClientRect(); const ev=(el,t,x,y)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,button:0,pointerId:1}));
    ev(f,'pointerdown',a.x+30,a.y+30); ev(f,'pointermove',a.x+60,a.y+60); ev(f,'pointermove',b.x+b.width/2,b.y+b.height/2); ev(f,'pointerup',b.x+b.width/2,b.y+b.height/2); return true})()`);
  const primera = await js(`document.querySelector('.tb-bandeja .tb-ficha').dataset.g`);
  await arrastrar(`document.querySelector('.tb-bandeja .tb-ficha')`, primera === 'elemento' ? 'compuesto' : 'elemento');
  log(`arrastre equivocado → ${await texto('.tb-aviso')}`);
  for (let i = 0; i < 8; i++) {
    const g = await js(`(document.querySelector('.tb-bandeja .tb-ficha')||{dataset:{}}).dataset.g||''`);
    if (!g) break;
    // en el celular los grupos de abajo se alcanzan deslizando: ahí se toca la muestra y después el grupo
    if (Math.min(...tam) > 520) await arrastrar(`document.querySelector('.tb-bandeja .tb-ficha')`, g);
    else await js(`(()=>{document.querySelector('.tb-bandeja .tb-ficha').click(); document.querySelector('.tb-cubo[data-g="${g}"]').click()})()`);
    await esperar(150);
    if (i === 3) await captura('materia-clasificar-medio');
  }
  log(`clasificador → ${await texto('.tb-cuenta')} | ${await texto('.tb-aviso')}`);
  await captura('materia-clasificar-listo');

  /* ---------- entorno ---------- */
  marcar('entorno');
  await ir('entorno', 'universo');
  await captura('entorno-carrusel');
  await clic('#barra .cr-f[aria-label="Siguiente"]');
  await esperar(800);
  log(`carrusel siguiente → ${await js('__em3d.subId')} | ${await texto('.cr-c')}`);
  await clic('#barra .btn-comparar');
  await captura('entorno-comparar');
  await clic('.cp-chip', 'Oxígeno');
  log(`seguir oxígeno → ${await js(`document.querySelectorAll('.cp-fila.resalta').length`)} filas resaltadas | ${await texto('.cp-nota')}`);
  await captura('entorno-comparar-o');
  await clic('#barra .btn-comparar');
  log(`cerrar comparación → tableros: ${await js(`document.querySelectorAll('.tablero').length`)}`);
  await ir('entorno', 'chon');
  await esperar(500);
  await captura('entorno-chon');
  await ir('entorno', 'litio');
  const mes = () => texto('#barra .dk-v');
  await clic('#barra .rp-lit');
  await esperar(1200);
  const m1 = await mes();
  await clic('#barra .rp-lit');
  const m2 = await mes(); await esperar(1000);
  log(`litio: reproducir → ${m1}; en pausa → ${m2} y 1 s después ${await mes()}`);
  await clic('#barra .rp-vel'); await clic('#barra .rp-lit'); await esperar(1000);
  log(`litio a ${await texto('#barra .rp-vel')} → ${await mes()}`);
  await captura('entorno-litio-play');
  await clic('#barra .segb', 'Planta'); await clic('#barra .rp-lit'); await esperar(1500); await clic('#barra .rp-lit');
  log(`planta en pausa → botón “${await texto('#barra .rp-lit')}”`);
  await captura('entorno-litio-planta');


  /* ---------- modelos atómicos ---------- */
  marcar('modelos');
  const par = (t) => clic('.par-vista .segb', t);
  await ir('modelos', 'cuatro');
  await captura('modelos-cuatro-modelo');
  await par('Experimento'); await esperar(900);
  log(`cuatro experimento → ${await texto('#barra .cr-c')}`);
  await captura('modelos-cuatro-experimento');
  for (const m of ['democrito', 'dalton', 'thomson', 'rutherford', 'bohr', 'cuantico']) {
    await ir('modelos', m); await esperar(m === 'cuantico' ? 3500 : 1200);
    await captura(`modelos-${m}-experimento`);
    if (m === 'dalton') {
      await clic('#barra .btn', '+ 16 g'); await esperar(1500);
      log(`dalton equilibrio → ${await js(`document.querySelector('#panel .leyenda').textContent`)}`);
      await captura('modelos-dalton-equilibrio');
    }
    await par('Modelo'); await esperar(1200);
    await captura(`modelos-${m}-modelo`);
    if (m === 'bohr') {
      log(`bohr botones en barra → ${await js(`[...document.querySelectorAll('#barra .dock button')].map(b => b.textContent.trim()).join(' | ')`)}`);
      await clic('.diag-niveles [data-n="3"]'); await esperar(2600);
      log(`bohr diagrama n=3 → ${await js(`document.querySelector('.diag-niveles [aria-pressed="true"]')?.dataset.n`)} | ${await js(`document.querySelector('#panel .niveles + .nota').textContent`)}`);
      // clic en la órbita n=2 de la escena 3D
      const p = await js(`(() => { const a = __em3d, v = a.camera.position.clone().set(0, -3.8, 0).project(a.camera), r = a.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; })()`);
      // evento del navegador de prueba (CDP), no del mouse del PC
      for (const type of ['mousePressed', 'mouseReleased']) await c.enviar('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
      await esperar(1800);
      log(`bohr clic en órbita → nivel ${await js(`document.querySelector('.diag-niveles [aria-pressed="true"]')?.dataset.n`)}`);
      await captura('modelos-bohr-nivel');
    }
    if (m === 'cuantico') {
      await par('Experimento'); await esperar(600);
      await clic('#barra .interr', 'Mirar'); await esperar(3000);
      log(`rendija mirando → ${await js(`document.querySelector('#panel .leyenda b').textContent`)} electrones`);
      await captura('modelos-cuantico-mirando');
    }
  }
  await ir('modelos', 'comparar'); await esperar(600);
  await captura('modelos-comparar');
  await clic('.cp-chip', 'núcleo');
  log(`comparar núcleo → ${await texto('.cp-nota')}`);
  await captura('modelos-comparar-nucleo');
  await clic('.cm-col[data-id="bohr"] .btn'); await esperar(800);
  log(`comparar → Ver en 3D: ${await js('__em3d.subId')} | tableros ${await js(`document.querySelectorAll('.tablero').length`)}`);


  /* ---------- arma un átomo ---------- */
  marcar('atomo');
  await ir('atomo', 'armar'); await esperar(800);
  const ficha = () => js(`document.querySelector('.pda-ficha .ident-t').innerText.replace(/\\n/g, ' / ')`);
  log(`átomo: panel ${await js(`document.querySelector('.pd-atomo').classList.contains('oculto') ? 'cerrado' : 'abierto'`)} · ${await ficha()}`);
  await captura('atomo-plegado');
  // arrastre con eventos del navegador de prueba (CDP), no con el mouse del PC
  const centro = (sel) => js(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
  const raton = (type, x, y, buttons) => c.enviar('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 });
  const traer = async (k) => {
    const [x, y] = await centro(`.bd-${k} .bd-pila`);
    const [cx, cy] = [Math.round(tam[0] / 2), Math.round(tam[1] / 2)];
    await raton('mousePressed', x, y, 1);
    await raton('mouseMoved', x + 20, y - 40, 1);
    await raton('mouseMoved', cx, cy, 1);
    await esperar(200);
    if (k === 'p') await captura('atomo-arrastrando');
    await raton('mouseReleased', cx, cy, 0);
    await esperar(600);
  };
  await traer('p');
  log(`arrastrar protón → ${await ficha()}`);
  await traer('e');
  log(`arrastrar electrón → ${await ficha()}`);
  await clic('.pda-pest .segb', 'Resumen'); await captura('atomo-resumen');
  await clic('.pda-pest .segb', 'Möller'); await captura('atomo-moller');
  await clic('.pda-pest .segb', 'Cajas'); await captura('atomo-cajas');
  await clic('.pda-pest .segb', 'Cajas');
  log(`pestaña repetida → ${await js(`document.querySelector('.pd-atomo').classList.contains('oculto') ? 'cerrado' : 'abierto'`)}`);
  await js(`(() => { const s = document.querySelector('.pd-sel'); s.value = '20'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`); await esperar(900);
  log(`ir a un elemento 20 → ${await ficha()}`);
  await captura('atomo-calcio');

  await ir('atomo', 'particulas'); await esperar(900);
  const [mx, my] = await centro('#barra .sost .cnt-b:last-child');
  await raton('mousePressed', mx, my, 1); await esperar(1600);
  const medio = await texto('#barra .sost-v');
  await captura('atomo-particulas-sosteniendo');
  await esperar(7000);
  await raton('mouseReleased', mx, my, 0);
  log(`contador sostenido: a los 1,6 s ${medio}; al final ${await texto('#barra .sost-v')}`);
  await captura('atomo-particulas-equilibrio');

}
