// Recuadros: ocultar hacia el lado, volver achicado, y que los tableros no queden tapados. También el buscador del inicio.
//   node tools/verificar-v2.mjs --salida=recuadro --solo=materia-mezclas --guion=recuadro
export const seccion = 'materia-mezclas';

export async function correr({ c, esperar, captura, log, tam }) {
  const js = (codigo) => c.eval(codigo);
  const clic = async (selector, texto = '', pausa = 500) => {
    const ok = await js(`(()=>{const L=[...document.querySelectorAll(${JSON.stringify(selector)})].filter(e=>e.offsetParent!==null);
      const q=${JSON.stringify(texto)}; const e=q?L.find(x=>x.textContent.includes(q)):L[0]; if(e){e.click();return true}return false})()`);
    if (!ok) log(`FALLA: no se encontró ${selector} “${texto}”`);
    await esperar(pausa);
  };
  const ir = async (id, sub) => { await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub ?? null)})`); await esperar(1600); };
  const estado = () => js(`(()=>{const p=document.getElementById('panel'); const r=p.getBoundingClientRect();
    const t=[...document.querySelectorAll('.tablero')].find(e=>e.offsetParent!==null); const q=t&&t.getBoundingClientRect();
    const tapa=q&&!(r.right<=q.left||r.left>=q.right||r.bottom<=q.top||r.top>=q.bottom);
    return (p.classList.contains('oculto')?'oculto':p.classList.contains('plegado')?'achicado':'abierto')+' · recuadro '+Math.round(r.width)+'×'+Math.round(r.height)+(q?' · tablero '+Math.round(q.left)+','+Math.round(q.top)+(tapa?' · TAPADO':' · libre'):'')})()`);

  await clic('#barra .segb', 'Clasificar');
  if (await js(`document.getElementById('panel').classList.contains('plegado')`)) await clic('#btnPanel');
  log(`  abierto → ${await estado()}`);
  await clic('#btnPanel'); log(`  achicado → ${await estado()}`); await captura('achicado');
  await clic('#btnOcultar'); log(`  oculto → ${await estado()}`); await captura('oculto');
  await clic('#btnVolver'); log(`  volver → ${await estado()}`);
  await clic('#btnPanel'); log(`  abrir → ${await estado()}`);
  await clic('#btnOcultar'); log(`  ocultar estando abierto → ${await estado()}`);
  await ir('modelos', 'comparar'); log(`  otra sección, sigue oculto → ${await estado()}`);
  await clic('#btnVolver'); log(`  volver → ${await estado()}`); await captura('comparar-achicado');
  await ir('atomo', 'armar');
  await clic('.panel-der .btn-ocultar'); await captura('ficha-oculta');
  log(`  ficha del átomo → ${await js(`(()=>{const e=document.querySelector('.panel-der'); const r=e.getBoundingClientRect(); return (e.classList.contains('oculto')?'oculta':'a la vista')+' '+Math.round(r.width)+' px de ancho, borde derecho '+Math.round(innerWidth-r.right)})()`)}`);
  await clic('.panel-der .pestana-volver');
  log(`  ficha al volver → ${await js(`(()=>{const e=document.querySelector('.panel-der'); return (e.classList.contains('oculto')?'oculta':'a la vista')+(e.classList.contains('plegado')?', achicada':', abierta')})()`)}`);
  await captura('ficha-vuelta');

  // buscador del inicio: escribir mal (falta una letra) y sin tildes
  await ir('inicio');
  for (const q of ['clor', 'tabal periodica', 'calor', '']) {
    await js(`(()=>{const e=document.querySelector('.pt-buscar'); e.value=${JSON.stringify(q)}; e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
    await esperar(500);
    log(`  buscar “${q}” → ${await js(`[...document.querySelectorAll('.pt-res .chip')].map(e=>e.innerText.replace(/\\s+/g,' ')).join(' | ')+' · tarjetas visibles: '+[...document.querySelectorAll('.tarjeta')].filter(e=>e.offsetParent!==null).length`)}`);
    if (q === 'clor') await captura('buscar-clor');
    if (q === '') await captura('inicio');
  }
}
