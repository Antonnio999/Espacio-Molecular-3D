// Fase 2B: usa los controles nuevos como lo haría una persona (clics de ratón reales) y anota lo que responde cada uno
//   node tools/verificar-v2.mjs --salida=fase2b-v2 --guion=fase2b
export const seccion = 'inicio-tarjetas';

export async function correr({ c, esperar, captura, log, marcar }) {
  const js = (codigo) => c.eval(codigo);
  const ir = async (id, sub) => { await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub ?? null)})`); await esperar(1400); };
  // desde la 1.4.0 lo que no cabe en la barra se guarda en «Capas»: primero se abre, como lo haría una persona
  const alcanzar = async (selector, texto) => {
    const v = await js(`(()=>{const L=[...document.querySelectorAll(${JSON.stringify(selector)})].filter(x=>x.textContent.includes(${JSON.stringify(texto || '')}));
      if(!L.length||L.some(e=>e.offsetParent!==null)) return false; const v=L[0].closest('.ventanita[hidden]'); if(!v) return false; v.parentElement.querySelector('.capas-b').click(); return true})()`);
    if (v) await esperar(300);
    return v;
  };
  const clic = async (selector, texto, pausa = 500) => {
    const capas = await alcanzar(selector, texto);
    const ok = await js(`(()=>{const L=[...document.querySelectorAll(${JSON.stringify(selector)})].filter(e=>e.offsetParent!==null);
      const e=${JSON.stringify(texto || '')}?L.find(x=>x.textContent.trim().includes(${JSON.stringify(texto || '')})):L[0]; if(e){e.click();return true}return false})()`);
    if (!ok) log(`FALLA: no se encontró ${selector} “${texto || ''}”`);
    if (capas) await js(`document.querySelector('#barra .capas-b[aria-expanded="true"]')?.click()`);
    await esperar(pausa);
  };
  // «Leer» parte en resumen o cerrado (1.4.0): lo que está adentro se lee igual
  const texto = (selector) => js(`[...document.querySelectorAll(${JSON.stringify(selector)})].filter(e=>e.offsetParent!==null||(e.closest('#panel')&&!e.closest('[hidden]'))).map(e=>e.innerText.replace(/\\s+/g,' ').trim()).join(' | ')`);
  // punto de la pantalla donde se ve un punto del mundo 3D
  const enPantalla = (x, y, z) => js(`(()=>{const q=__em3d.camera.position.clone().set(${x},${y},${z}).project(__em3d.camera); const r=__em3d.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height]})()`);
  const clic3d = async (x, y, z, pausa = 1000) => {
    const [px, py] = await enPantalla(x, y, z);
    const encima = await js(`document.elementFromPoint(${px},${py})?.tagName`);
    if (encima !== 'CANVAS') log(`OJO: el punto (${x}, ${y}, ${z}) está tapado por ${encima}`);
    const base = { x: px, y: py, button: 'left', clickCount: 1 };
    await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: px, y: py });
    await c.enviar('Input.dispatchMouseEvent', { type: 'mousePressed', buttons: 1, ...base });
    await c.enviar('Input.dispatchMouseEvent', { type: 'mouseReleased', buttons: 0, ...base });
    await esperar(pausa);
  };

  /* ---------- geometría: molécula en foco ---------- */
  marcar('fuerzas-geometria');
  await ir('fuerzas', 'geometria');
  await clic3d(4.3, 0, 0); // la cuarta: amoníaco
  log(`geometría, clic en NH₃ → carrusel: ${await texto('#barra .cr-t')} | fila marcada: ${await texto('.tablita tr.sel')} | botón: ${await texto('#arribaCentro .btn-centro')}`);
  await captura('geometria-foco-nh3');
  await clic('#barra .cr-f[aria-label="Siguiente"]', '', 1200);
  log(`siguiente → ${await texto('#barra .cr-t')}`);
  await captura('geometria-foco-agua');
  await clic3d(0, 0, 0, 600); // clic en el átomo central: ficha
  log(`clic en el átomo central → ficha: ${(await texto('#ficha h2')) || '(sin ficha)'}`);
  await clic('#arribaCentro .btn-centro', '', 1200);
  log(`volver → carrusel: ${await texto('#barra .cr-t')} · botón visible: ${await js(`!document.querySelector('#arribaCentro .btn-centro').hidden`)}`);

  /* ---------- ensayo a la llama: la sal se elige en el mesón ---------- */
  marcar('experimentos-llama');
  await ir('experimentos', 'llama');
  await clic3d(0.4 + 4 * 1.36, -2.58, 1.4, 400); // el quinto vidrio: estroncio
  await esperar(5000);
  log(`llama, clic en el vidrio de Sr → ${(await texto('.resultado')).slice(0, 90)} · fichas de sal en la barra: ${await js(`document.querySelectorAll('#barra .chip').length`)}`);
  await captura('llama-estroncio');

  /* ---------- reacciones: armar la ecuación, balanza, estados y animación por pasos ---------- */
  marcar('reacciones');
  await ir('reacciones'); await clic('#arribaCentro .segb', 'Armar la ecuación', 900); // desde la 1.7.0 abre en «Qué pasa»
  log(`reacciones, al entrar → ${await texto('.ec-fila')} · balanza: ${await js('__em3d.extra && 1') ? '' : ''}${await texto('.tabla-env + p')}`);
  await captura('reacciones-1-armar-sin-balancear');
  await clic('#arribaCentro .segb', 'Ver la animación', 600);
  log(`sin balancear, “2 · Ver la animación” → pasa a: ${await texto('#arribaCentro .segb[aria-pressed="true"]')}`); // desde la 1.7.0 también se puede reaccionar sin balancear
  await clic('#arribaCentro .segb', 'Armar la ecuación', 900); await js('__em3d.ganchos.resolver()'); await esperar(500);
  await clic('.ec-acc .btn', 'Ver la animación', 1800); // desde la 1.7.0 la solución espera a las tres pistas: aquí se pide directo. Solo pone los coeficientes: a la animación pasa quien mira
  log(`Solución → fase: ${await texto('#arribaCentro .segb[aria-pressed="true"]')} · ecuación: ${await texto('.ecuacion-fija .ecf-fila')}`);
  await clic('.reproductor .rp-b[title="Volver al principio"]', '', 300);
  await clic('.reproductor .rp-paso[data-paso="2"]', '', 500);
  // desde la 1.4.0 tocar un paso deja la escena quieta en ese paso; ▶ sigue desde ahí
  await captura('reacciones-2-a-medio-camino');
  await clic('.reproductor .baccion', '', 7000);
  log(`animación terminada → ${await texto('#panelCuerpo .etapas + p')}`);
  await captura('reacciones-3-productos');
  await clic('.reproductor .rp-b[title="Volver al principio"]', '', 600);
  log(`volver al principio → etapas marcadas: ${await js(`document.querySelectorAll('.etapa.ok').length`)}`);
  await clic('#arribaCentro .segb', 'Armar la ecuación', 900);
  await js(`(()=>{const s=document.querySelector('.ecuacion select.sel'); s.value='fotosintesis'; s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await esperar(400); // la barra se acomoda: con una ecuación larga, parte pasa a «Capas»
  await js('__em3d.ganchos.resolver()'); await esperar(500);
  await clic('.ec-acc .btn', 'Ver la animación', 7500);
  log(`fotosíntesis → ${await texto('.ecuacion-fija .ecf-fila')}`);
  await captura('reacciones-fotosintesis');

  /* ---------- desafíos por OA ---------- */
  marcar('desafios');
  await ir('desafios');
  log(`desafíos, grupos → ${await js(`[...document.querySelectorAll('#panelCuerpo .psec .ptit')].map(e=>e.textContent.trim()).join(' | ')`)}`);
  await captura('desafios-por-oa');
  await clic('#panelCuerpo .des', 'combustión del metano', 1500);
  log(`desafío del metano → modo ${await js('__em3d.modoId')} · ${await texto('.ecuacion select')}`.slice(0, 120));
  await js('__em3d.ganchos.resolver()'); await esperar(500);
  await clic('.ec-acc .btn', 'Ver la animación', 7500);
  await clic('#desafio .btn', 'Comprobar', 900);
  log(`Comprobar → ${await texto('#desafio .des-msg')}`);
  log(`lista flotante → ${await js(`[...document.querySelectorAll('#desLista .dl-g')].map(e=>e.textContent.trim()).join(' | ')`)}`);
  await captura('desafios-logrado');
  await clic('#desafio .btn', 'Salir', 600);

  /* ---------- mapa de OA: texto oficial del OA 18 ---------- */
  marcar('inicio-mapa');
  await ir('inicio', 'mapa');
  await clic('.mp-oa', 'OA 18', 700);
  log(`mapa OA 18 → ${await js(`(document.body.innerText.match(/Desarrollar un modelo[^\\n]*/)||['(no aparece)'])[0]`)}`);
  await captura('inicio-mapa-oa18');
  await js(`localStorage.removeItem('em3d-desafios')`);

  /* ---------- metales y no metales: muestra elegida en la mesa y “Prediga y pruebe” ---------- */
  marcar('tabla-propiedades');
  await ir('tabla', 'propiedades');
  await clic3d(-6.65 + 4 * 1.9, -1.64, -2.6, 700); // la quinta muestra: azufre
  log(`metales, clic en la quinta muestra → fila elegida: ${await texto('.tablita tr.sel')}`);
  log(`barra → ${await js(`[...document.querySelectorAll('#barra .dock button')].map(b=>b.textContent.trim()).join(' · ')`)}`);
  await clic('#arribaCentro .segb', 'Prediga y pruebe', 600);
  await clic('#barra .baccion', 'Golpe', 600);
  log(`predice → pregunta: ${await texto('#fraseCaja .relato')}`);
  await captura('metales-predice-pregunta');
  await clic('#fraseCaja .relato .btn', 'quiebra', 5000);
  log(`predice → resultado: ${await texto('#fraseCaja .relato')} | ${await texto('#panelCuerpo .progreso')}`);
  await captura('metales-predice-resultado');

  /* ---------- enlace: carrusel, reproductor, Lewis y redes ---------- */
  marcar('enlace-covalente');
  await ir('enlace', 'covalente');
  const antesEj = await texto('#barra .cr-t');
  await clic('#barra .cr-f[aria-label="Siguiente"]', '', 900);
  log(`covalente: ${antesEj} → ${await texto('#barra .cr-t')}`);
  await clic('#barra .reproductor .baccion', '', 600);
  log(`reproductor en pausa → ${await js(`document.querySelector('#barra .reproductor .baccion').getAttribute('aria-label')`)} · Lewis visible: ${await js(`!!document.querySelector('.pd-lewis') && !document.querySelector('.pd-lewis').hidden`)}`);
  await clic('#barra .reproductor .rp-paso[data-paso="3"]', '', 700); // queda quieto en ese paso
  await clic('#barra .reproductor .baccion', '', 9000);
  log(`paso 3 → ${await js(`document.querySelector('#barra .reproductor .baccion').getAttribute('aria-label')`)} · Lewis visible: ${await js(`!!document.querySelector('.pd-lewis') && !document.querySelector('.pd-lewis').hidden`)}`);
  await captura('covalente-terminado');
  marcar('enlace-redes');
  await ir('enlace', 'redes');
  await clic('#barra .baccion', 'Golpear', 500);
  await captura('redes-golpeando');
  await esperar(4000);
  log(`redes, Golpear → ${await js(`document.querySelector('#barra .baccion').getAttribute('aria-label')`)}`);
  await clic('#barra .baccion', '', 600);
  log(`otra vez → ${await js(`document.querySelector('#barra .baccion').getAttribute('aria-label')`)}`);
  await clic('#barra .capas-b', '', 400);
  log(`Capas → ${await texto('.capas-caja')}`);
  await captura('redes-capas');
}
