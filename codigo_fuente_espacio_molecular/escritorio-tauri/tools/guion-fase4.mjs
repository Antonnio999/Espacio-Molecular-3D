// Fase 4: usa las pantallas nuevas de 8.° básico como lo haría un alumno y anota lo que responde cada una
//   node tools/verificar-v2.mjs --salida=fase4-v2 --guion=fase4
// --partes=oa12,oa14 corre solo esos bloques
export const seccion = 'inicio-tarjetas';

export async function correr({ c, esperar, captura, log }) {
  const js = (codigo) => c.eval(codigo);
  const pedidas = (process.argv.find(a => a.startsWith('--partes=')) || '').slice(9);
  const toca = (p) => !pedidas || pedidas.split(',').includes(p);
  const ir = async (id, sub) => { await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub ?? null)})`); await esperar(1400); };
  const clic = async (selector, texto = '', pausa = 400) => {
    const ok = await js(`(()=>{const L=[...document.querySelectorAll(${JSON.stringify(selector)})].filter(e=>e.offsetParent!==null);
      const q=${JSON.stringify(texto)}; const e=q?(L.find(x=>x.textContent.trim()===q)||L.find(x=>x.textContent.includes(q))):L[0]; if(e){e.click();return true}return false})()`);
    if (!ok) log(`FALLA: no se encontró ${selector} “${texto}”`);
    await esperar(pausa);
    return ok;
  };
  const texto = (selector) => js(`[...document.querySelectorAll(${JSON.stringify(selector)})].filter(e=>e.offsetParent!==null).map(e=>e.innerText.replace(/\\s+/g,' ').trim()).join(' | ')`);
  const deslizar = (selector, v) => js(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}); e.value=${v}; e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  const avance = (k) => js(`(()=>{const d=JSON.parse(localStorage.getItem('em3d-progreso')||'{}'); const x=d[${JSON.stringify(k)}]; return x?Object.keys(x.h).length+'/'+x.n:'sin datos'})()`);
  // punto de la pantalla donde se ve un punto del mundo 3D
  const enPantalla = (x, y, z = 0) => js(`(()=>{const q=__em3d.camera.position.clone().set(${x},${y},${z}).project(__em3d.camera); const r=__em3d.renderer.domElement.getBoundingClientRect(); return [Math.round(r.left+(q.x+1)/2*r.width), Math.round(r.top+(1-q.y)/2*r.height)]})()`);
  const raton = (type, x, y, extra = {}) => c.enviar('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...extra });
  const arrastrar = async (de, a, pausa = 700) => {
    const [x0, y0] = await enPantalla(...de), [x1, y1] = await enPantalla(...a);
    const encima = await js(`document.elementFromPoint(${x0},${y0})?.tagName`);
    if (encima !== 'CANVAS') log(`OJO: (${de}) está tapado por ${encima}`);
    await raton('mouseMoved', x0, y0);
    await raton('mousePressed', x0, y0, { buttons: 1 });
    for (let i = 1; i <= 10; i++) { await raton('mouseMoved', Math.round(x0 + (x1 - x0) * i / 10), Math.round(y0 + (y1 - y0) * i / 10), { buttons: 1 }); await esperar(30); }
    await raton('mouseReleased', x1, y1, { buttons: 0 });
    await esperar(pausa);
  };
  const clic3d = (x, y, z, pausa) => arrastrar([x, y, z], [x, y, z], pausa);
  const rapido = async () => { await clic('.reproductor .rp-vel', '', 100); }; // ×1 → ×2
  const pregunta = () => texto('#arribaCentro .franja');
  const responder = async (opcion) => { await clic('#arribaCentro .preg .btn', opcion, 300); log(`  responde “${opcion}” → ${await texto('.preg-res')}`); };

  if (toca('oa12')) {
    log('— OA 12: Lavoisier y Proust');
    await ir('modelos', 'leyes');
    await rapido();
    await clic('.reproductor .baccion', '', 6000);
    log(`  Lavoisier cerrado → ${await pregunta()}`);
    await responder('No, se conservó');
    await captura('oa12-lavoisier');
    await clic('.segb', 'Abierto', 300);
    await clic('.reproductor .baccion', '', 6000);
    log(`  Lavoisier abierto → ${await pregunta()}`);
    await captura('oa12-lavoisier-abierto');
    await clic('.segb', 'Proust', 1400);
    await clic('.reproductor .baccion', '', 8500);
    log(`  Proust → ${await pregunta()}`);
    await responder('No, es la misma');
    await captura('oa12-proust');
    log(`  avance: ${await avance('modelos/leyes')}`);

    log('— Millikan');
    await ir('modelos', 'millikan');
    await captura('oa12-millikan-inicio');
    await arrastrar([5, -2.2, 0], [5, 0, 0]);
    log(`  arrastrar la perilla → ${await texto('.dk-v')}`);
    for (let g = 0; g < 3; g++) {
      const antes = await js(`document.querySelectorAll('.tablita tbody tr').length`);
      for (const v of [1011, 505, 337, 253, 202, 168]) {
        await deslizar('input[type=range]', v);
        await js(`[...document.querySelectorAll('.btn')].find(b=>b.textContent==='Anotar carga').click()`);
        if (await js(`document.querySelectorAll('.tablita tbody tr').length`) > antes) { await esperar(500); break; }
      }
      if (g === 0) await captura('oa12-millikan-flota');
      if (g < 2) await clic('.btn', 'Otra gota', 500);
    }
    log(`  cargas → ${await js(`[...document.querySelectorAll('.tablita tbody tr')].map(r=>[...r.cells].map(x=>x.textContent).join(' / ')).join(' ; ')`)}`);
    await responder('Todas son múltiplos');
    await captura('oa12-millikan-tabla');
    log(`  avance: ${await avance('modelos/millikan')}`);

    log('— Chadwick');
    await ir('modelos', 'chadwick');
    await rapido();
    await clic('.reproductor .baccion', '', 6500);
    log(`  con parafina → ${await pregunta()}`);
    await responder('Algo sin carga');
    await captura('oa12-chadwick');
    await arrastrar([2.8, 0, 0.75], [2.8, -3.1, 0.75]);
    log(`  arrastrar la parafina fuera → interruptor: ${await js(`[...document.querySelectorAll('.interr')].find(b=>b.textContent.includes('parafina')).getAttribute('aria-pressed')`)} · ${await pregunta()}`);
    await clic('.reproductor .baccion', '', 6500);
    log(`  sin parafina → ${await pregunta()}`);
    await captura('oa12-chadwick-sin-parafina');
    await clic('.interr', 'Placas cargadas', 300);
    await clic('.reproductor .baccion', '', 6500);
    log(`  con placas → ${await pregunta()}`);
    await responder('Porque no tiene carga');
    await captura('oa12-chadwick-placas');
    log(`  avance: ${await avance('modelos/chadwick')}`);

    log('— Comparar modelos: juego');
    await ir('modelos', 'comparar');
    await clic('.segb', 'Ordenar tarjetas', 800);
    await captura('oa12-tarjetas-inicio');
    // una equivocada primero
    await clic('.jg-carta', '', 200);
    const mal = await js(`(()=>{const m=document.querySelector('.jg-carta[aria-pressed=true]').dataset.m; const ids=['dalton','thomson','rutherford','bohr','cuantico']; const k=ids.findIndex(x=>x!==m); document.querySelectorAll('.jg-col')[k].click(); return document.querySelector('.tablero.jg .cp-nota').textContent})()`);
    log(`  equivocada → ${mal}`);
    for (let i = 0; i < 15; i++) {
      await js(`(()=>{const k=document.querySelector('.jg-carta'); const m=k.dataset.m; k.click(); document.querySelectorAll('.jg-col')[['dalton','thomson','rutherford','bohr','cuantico'].indexOf(m)].click()})()`);
      if (i === 7) await captura('oa12-tarjetas-medio');
    }
    await esperar(400);
    log(`  completo → ${await texto('.jg-fin')} · avance ${await avance('modelos/comparar')}`);
    await captura('oa12-tarjetas-completo');
  }

  if (toca('oa14')) {
    log('— OA 14: alcalinos en agua');
    await ir('tabla', 'alcalinos');
    await captura('oa14-alcalinos-inicio');
    await clic3d(-9.2, -2.8, 1.4, 300); // toca el litio
    await arrastrar([-4.6, -2.8, 1.4], [-4.6, 0.5, 1.4], 300); // arrastra el sodio al agua
    await clic3d(0, -2.8, 1.4, 1500); // potasio
    await captura('oa14-alcalinos-reaccionando');
    await esperar(9000);
    log(`  observado → ${await texto('#panelCuerpo .tablita')}`);
    log(`  pregunta → ${await pregunta()}`);
    await responder('todavía más violento');
    await clic3d(4.6, -2.8, 1.4, 200); await clic3d(9.2, -2.8, 1.4, 900);
    await captura('oa14-alcalinos-rb-cs');
    await esperar(2500);
    log(`  después de Rb y Cs → ${await pregunta()}`);
    await responder('más lejos del núcleo');
    await captura('oa14-alcalinos-final');
    log(`  avance: ${await avance('tabla/alcalinos')}`);

    log('— Arma la tabla');
    await ir('tabla', 'armar');
    await captura('oa14-config-inicio');
    await js(`document.querySelector('.at-celda[aria-label="Período 4, grupo 17"]').click()`);
    log(`  casillero equivocado → ${await texto('.tablero.at .cp-nota')}`);
    for (let i = 0; i < 10; i++) {
      await js(`(()=>{const t=document.querySelector('.at-carta b').textContent; const n=t.replace('Capas:','').split('·').map(Number); const z=n.reduce((a,b)=>a+b,0); const u=n[n.length-1]; const g=z===2?18:u<=2?u:u+10; document.querySelector('.at-celda[aria-label="Período '+n.length+', grupo '+g+'"]').click()})()`);
    }
    await esperar(300);
    log(`  completo → ${await texto('.at-carta')} · avance ${await avance('tabla/armar')}`);
    await captura('oa14-config-completo');
    await clic('.segb', 'Como Mendeléiev', 800);
    await captura('oa14-mendeleiev-inicio');
    await js(`document.querySelector('.at-mano .jg-carta[data-col="4"]').click(); document.querySelector('.at-celda[aria-label="Fila 3, columna III"]').click()`);
    log(`  As en la columna III → ${await texto('.tablero.at .cp-nota')}`);
    for (let i = 0; i < 5; i++) await js(`(()=>{const k=document.querySelector('.at-mano .jg-carta'); const col=+k.dataset.col; k.click(); document.querySelector('.at-celda[aria-label="Fila 3, columna '+['I','II','III','IV','V','VI','VII'][col]+'"]').click()})()`);
    await esperar(300);
    await clic('.tablero.at .preg .btn', 'faltaban elementos', 500);
    log(`  huecos → ${await texto('.tablero.at .preg-res')} · avance ${await avance('tabla/armar')}`);
    await captura('oa14-mendeleiev-completo');
  }

  if (toca('oa10')) {
    log('— OA 10: circuitos');
    await ir('circuitos', 'circuito');
    await captura('oa10-serie');
    const resumen = () => texto('#panelCuerpo .leyenda');
    log(`  serie, 2 ampolletas → ${await resumen()}`);
    await clic3d(-2, 3.4, 0.15, 700); // desatornilla la primera
    log(`  desatornillar en serie → ${await resumen()}`);
    await captura('oa10-serie-suelta');
    await responder('Se apagaron todas');
    await clic3d(-2, 4.1, 0.15, 500); // la vuelve a poner
    await arrastrar([6.9, -2.55, 0.4], [0, 0, 0.4], 800);
    log(`  arrastrar el repuesto al circuito → ${await resumen()}`);
    await responder('Menos');
    await captura('oa10-serie-tres');
    await clic('.segb', 'Paralelo', 900);
    log(`  paralelo, 3 ampolletas → ${await resumen()}`);
    await captura('oa10-paralelo');
    await clic3d(-2.7, 0.1, 0.15, 800);
    log(`  desatornillar en paralelo → ${await resumen()}`);
    await responder('Siguen encendidas');
    await captura('oa10-paralelo-suelta');
    await clic('.segb', 'V', 200); await clic3d(-0.4, 0.1, 0.15, 400);
    log(`  voltímetro en A2 → ${await texto('#panelCuerpo p.ptxt:not(.suave):last-of-type')}`);
    await clic('.segb', 'A', 200); await clic3d(-6.4, 0, 0, 400);
    await captura('oa10-amperimetro');
    await clic3d(-4.6, -2.6, 0, 600); // interruptor
    log(`  abrir el interruptor → ${await resumen()}`);
    log(`  avance: ${await avance('circuitos/circuito')}`);

    log('— La casa');
    await ir('circuitos', 'casa');
    await captura('oa10-casa-inicio');
    await clic3d(-2.6, 2.4, 0, 300); await clic3d(1, 2.4, 0, 500);
    log(`  dos ampolletas → ${await texto('#panelCuerpo .leyenda')}`);
    log(`  pregunta → ${await pregunta()}`);
    await responder('La LED');
    await clic3d(0.3, -1.2, 0, 300); await clic3d(4.2, -2.5, 0, 300);
    await captura('oa10-casa-encendidos');
    await clic3d(2.3, -1.15, 0, 700);
    log(`  hervidor + estufa + lavadora → ${await texto('#panelCuerpo .leyenda')}`);
    await responder('demasiada corriente');
    await captura('oa10-casa-automatico');
    await clic('.btn', 'Apagar todo', 300);
    await clic3d(-6.85, -0.4, -0.75, 500);
    await clic('.btn', 'Simular una fuga', 600);
    await responder('fuga');
    await captura('oa10-casa-diferencial');
    await clic3d(-5.75, -0.4, -0.75, 500);
    log(`  avance: ${await avance('circuitos/casa')}`);
    await js(`(()=>{const e=document.querySelector('input[type=number]'); e.value=300; e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
    await clic('button[aria-label="Más horas: Televisor"]', '', 300);
    log(`  boleta a $300 → ${await texto('#panelCuerpo tr[data-id="tv"]')} · ${await js(`[...document.querySelectorAll('#panelCuerpo .leyenda')].pop().innerText.replace(/\\s+/g,' ')`)}`);
    await js(`document.querySelector('#panelCuerpo tr[data-id="tv"]').scrollIntoView({block:'center'})`);
    await captura('oa10-casa-boleta');
  }

  if (toca('oa11')) {
    log('— OA 11: convección y radiación');
    await ir('experimentos', 'conveccion');
    await esperar(5000);
    await clic('.btn', 'Echar colorante', 2500);
    await captura('oa11-conveccion');
    log(`  pregunta → ${await pregunta()}`);
    await responder('queda menos densa');
    await arrastrar([0, -3.5, 0], [2.6, -3.5, 0], 3000);
    await captura('oa11-conveccion-mechero-movido');
    await clic('.segb', 'Radiación', 1200);
    await clic('.interr', 'Lámpara', 9500);
    log(`  radiación → ${await pregunta()}`);
    await responder('Por radiación');
    await captura('oa11-radiacion');
    log(`  avance: ${await avance('experimentos/conveccion')}`);

    log('— Temperatura y equilibrio');
    await ir('experimentos', 'temperatura');
    await captura('oa11-equilibrio-inicio');
    await clic('.baccion', 'Juntar', 15000);
    log(`  masas iguales → ${await pregunta()}`);
    await responder('del caliente al frío');
    await captura('oa11-equilibrio');
    await clic('.segb', '300 g', 400);
    await clic('.baccion', 'Juntar', 16500);
    log(`  A con 300 g → ${await pregunta()} · ${await texto('#panelCuerpo .leyenda')}`);
    await responder('más agua');
    await captura('oa11-equilibrio-masas');
    await clic('.segb', 'Escalas', 1200);
    await arrastrar([-3, 0, 0], [-3, 1.5, 0], 500);
    log(`  arrastrar el termómetro → ${await texto('#panelCuerpo .leyenda')}`);
    await captura('oa11-escalas');
    await clic('.btn', '0 K', 600);
    log(`  0 K → ${await texto('#panelCuerpo .leyenda')}`);
    await responder('más baja posible');
    await captura('oa11-escalas-cero');
    await clic('.segb', 'Aislantes', 1200);
    await clic('.reproductor .baccion', '', 10500);
    log(`  aislantes → ${await pregunta()}`);
    await responder('Dificulta');
    await captura('oa11-aislantes');
    log(`  avance: ${await avance('experimentos/temperatura')}`);
  }
}
