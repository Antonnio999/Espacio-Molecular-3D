// Panel «Leer»: resumen, completo y cerrado con ×, y que los tableros no queden tapados. También el buscador del inicio.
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
  // cada cambio tiene un estado esperado y el tablero nunca queda debajo
  const debe = async (q, que) => { const e = await estado(); log(`${e.startsWith(q) && !e.includes('TAPADO') ? 'BIEN ' : 'FALLA'} ${que} → ${e}`); };
  const cel = await js('__em3d.compacto()');
  if (cel) {
    await debe('oculto', 'al entrar, cerrado');
    await clic('#btnVolver'); log(`${(await estado()).startsWith('abierto') ? 'BIEN ' : 'FALLA'} Leer abre la hoja, que sube por encima del tablero → ${await estado()}`); await captura('hoja');
    await clic('#btnOcultar'); await debe('oculto', '× la cierra');
    return;
  }
  if (!(await js(`document.getElementById('panel').classList.contains('plegado')`))) await clic('#btnPanel');
  await debe('achicado', 'resumen'); await captura('achicado');
  await clic('#btnPanel'); await debe('abierto', 'Leer más'); await captura('abierto');
  await clic('#btnPanel'); await debe('achicado', 'Leer menos');
  await clic('#btnOcultar'); await debe('oculto', '× lo cierra'); await captura('oculto');
  await clic('#btnVolver'); await debe('achicado', 'Leer lo vuelve a abrir en resumen');
  await clic('#btnPanel'); await clic('#btnOcultar'); await debe('oculto', '× estando completo');
  await ir('modelos', 'comparar'); await debe('oculto', 'otra sección, sigue cerrado');
  await clic('#btnVolver'); await debe('achicado', 'y vuelve con Leer'); await captura('comparar-achicado');
  // la hoja de la derecha: un solo ×, y su botón del riel la trae de vuelta
  await ir('atomo', 'armar');
  const hoja = () => js(`(()=>{const e=document.querySelector('.panel-der'), b=document.getElementById('btnHoja'); return (e.offsetWidth ? 'abierta' : 'cerrada') + ' · botón ' + b.textContent + ' ' + b.getAttribute('aria-expanded');})()`);
  await clic('.panel-der .hoja-x'); log(`${(await hoja()) === 'cerrada · botón Ficha false' ? 'BIEN ' : 'FALLA'} ficha del átomo con × → ${await hoja()}`); await captura('ficha-cerrada');
  await clic('#btnHoja'); log(`${(await hoja()) === 'abierta · botón Ficha true' ? 'BIEN ' : 'FALLA'} ficha con su botón del riel → ${await hoja()}`); await captura('ficha-vuelta');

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
