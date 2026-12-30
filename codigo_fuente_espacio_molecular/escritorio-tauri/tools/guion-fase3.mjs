// Fase 3: con las piezas instanciadas y la pausa en reposo, todo debe responder igual. Se usan eventos de mouse reales y
// se cuenta cuántos cuadros dibuja la app. Cada línea “FALLA” es algo que no respondió como se esperaba.
//   node tools/verificar-v2.mjs --salida=fase3-v2/recorrido --guion=fase3
export const seccion = 'inicio-tarjetas';

export async function correr({ c, esperar, captura, log, marcar, tam }) {
  const js = (codigo) => c.eval(codigo);
  let fallas = 0;
  const comprobar = (ok, que) => { if (!ok) fallas++; log(`${ok ? '  ok  ' : '  FALLA '} ${que}`); };
  const ir = async (id, sub) => { await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub ?? null)})`); await esperar(1800); };
  const clic = async (selector, texto, pausa = 500) => {
    // en el celular algunos controles están guardados en «Capas»: valen igual
    const ok = await js(`(()=>{const T=[...document.querySelectorAll(${JSON.stringify(selector)}), ...document.querySelectorAll('.capas-caja button, .capas-caja .interr')], t=${JSON.stringify(texto || '')};
      const V=T.filter(e=>e.offsetParent!==null), e=t?(V.find(x=>x.textContent.trim().includes(t))||T.find(x=>x.closest('.capas-caja')&&x.textContent.trim().includes(t))):V[0]; if(e){e.click();return true}return false})()`);
    if (!ok) comprobar(false, `no se encontró ${selector} “${texto || ''}”`);
    await esperar(pausa);
  };
  const texto = (selector) => js(`[...document.querySelectorAll(${JSON.stringify(selector)})].filter(e=>e.offsetParent!==null).map(e=>e.innerText.replace(/\\s+/g,' ').trim()).join(' | ')`);
  // lo que dice «Leer» aunque esté en resumen
  const enLeer = (selector) => js(`(document.querySelector('#panelCuerpo ' + ${JSON.stringify(selector)})?.textContent || '').replace(/\\s+/g,' ').trim()`);
  // espera a que algo se cumpla, hasta un máximo (sin tarjeta de video la animación va más lenta que el reloj)
  const hasta = async (fn, max = 12000) => { for (let t = 0; t < max; t += 300) { if (await fn()) return true; await esperar(300); } return false; };
  const mouse = (type, x, y, extra = {}) => c.enviar('Input.dispatchMouseEvent', { type, x, y, button: 'none', ...extra });
  const tocar = async ([x, y], pausa = 600) => {
    await mouse('mouseMoved', x, y);
    await mouse('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 });
    await mouse('mouseReleased', x, y, { button: 'left', clickCount: 1 });
    await esperar(pausa);
  };
  const arrastrar = async ([x, y], dx, dy, pausa = 600) => {
    await mouse('mouseMoved', x, y);
    await mouse('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 });
    for (let i = 1; i <= 10; i++) await mouse('mouseMoved', x + dx * i / 10, y + dy * i / 10, { button: 'left', buttons: 1 });
    await mouse('mouseReleased', x + dx, y + dy, { button: 'left', clickCount: 1 });
    await esperar(pausa);
  };
  // cuántos cuadros se dibujan durante un rato
  const dibujados = async (ms) => { const a = await js('__em3d.renderer.info.render.frame'); await esperar(ms); return (await js('__em3d.renderer.info.render.frame')) - a; };
  // puntos de la pantalla donde se ven átomos (los más cercanos primero y sin nada de la interfaz encima)
  const atomos = () => js(`(()=>{const a=__em3d, r=a.renderer.domElement.getBoundingClientRect(), L=[];
    a.scene.traverse(o=>{ if(!o.userData.atomo) return; const p=o.getWorldPosition(a.camera.position.clone()), d=p.distanceTo(a.camera.position); p.project(a.camera);
      const x=r.left+(p.x+1)/2*r.width, y=r.top+(1-p.y)/2*r.height; if(document.elementFromPoint(x,y)?.tagName==='CANVAS') L.push([x,y,d,o.userData.atomo.s]); });
    return L.sort((u,v)=>u[2]-v[2]);})()`);
  const instancias = () => js(`__em3d.scene.children.filter(o=>o.userData.derivado).reduce((s,g)=>s+g.children.reduce((t,m)=>t+(m.visible&&g.visible?m.count:0),0),0)`);
  const cursor = () => js('__em3d.renderer.domElement.style.cursor');
  const vacio = [Math.round(tam[0] * 0.82), Math.round(tam[1] * 0.45)]; // un lugar sin moléculas

  /* ---------- puentes de hidrógeno: reposo, despertar y mouse ---------- */
  marcar('fuerzas-puentes');
  await ir('fuerzas', 'puentes');
  await mouse('mouseMoved', 5, tam[1] - 5);
  await esperar(1500);
  comprobar(await dibujados(1200) === 0, 'puentes quieto: no se redibuja');
  await captura('fase3-puentes-reposo');
  const n0 = await instancias();
  comprobar(n0 > 100, `puentes: ${n0} piezas instanciadas`);
  let antes = await js('__em3d.renderer.info.render.frame');
  await mouse('mouseMoved', ...vacio);
  await esperar(150);
  comprobar(await js('__em3d.renderer.info.render.frame') > antes, 'mover el mouse despierta el dibujo');
  let A = await atomos();
  const oxigeno = A.find((p) => p[3] === 'O');
  await mouse('mouseMoved', oxigeno[0], oxigeno[1]);
  await esperar(150);
  comprobar(await cursor() === 'grab', `cursor sobre un átomo: “${await cursor()}”`);
  await tocar(oxigeno, 1200); // la vista se corre para dejar lugar a la ficha
  comprobar(/Ox/i.test(await texto('#ficha h2')) || (await texto('#ficha h2')).length > 0, `clic en un átomo: ficha “${await texto('#ficha h2')}”`);
  const h0 = await enLeer('.contadores');
  const sitio = () => js(`(()=>{let s=0; __em3d.scene.traverse(o=>{ if(o.userData.atomo){ const p=o.getWorldPosition(__em3d.camera.position.clone()); s+=p.x+2*p.y+3*p.z; } }); return s; })()`);
  const s0 = await sitio();
  A = await atomos(); // al abrirse la ficha, la vista se vuelve a encuadrar
  await arrastrar(A.find((p) => p[3] === 'O'), 170, -90, 900);
  comprobar(Math.abs(await sitio() - s0) > 0.5, `arrastrar una molécula la mueve: ${h0} → ${await enLeer('.contadores')}`);
  await captura('fase3-puentes-arrastrada');
  await mouse('mouseMoved', ...vacio);
  await esperar(900);
  // zoom con la rueda e inercia al girar (sin la ficha, que tapa el lado derecho)
  await js(`__em3d.ficha.ocultar()`); for (let i = 0; i < 40 && (i < 3 || await js('!!__em3d.viajando')); i++) await esperar(100); // la vista se vuelve a encuadrar: mientras viaja no atiende la rueda
  const dist = () => js('__em3d.camera.position.distanceTo(__em3d.controls.target)');
  const d0 = await dist();
  antes = await js('__em3d.renderer.info.render.frame');
  await mouse('mouseWheel', vacio[0], vacio[1], { deltaX: 0, deltaY: -240 });
  await esperar(1500);
  comprobar(Math.abs(await dist() - d0) > 0.3 && await js('__em3d.renderer.info.render.frame') - antes > 5, 'la rueda acerca y redibuja');
  await arrastrar(vacio, -220, 30, 0);
  const inercia = await dibujados(500);
  comprobar(inercia > 10, `inercia de la cámara: ${inercia} cuadros en el medio segundo después de soltar`);
  await esperar(3500);
  comprobar(await dibujados(1000) === 0, 'cuando la cámara se detiene, vuelve al reposo');
  // medir
  await js(`__em3d.interaccion.poner('medir')`);
  await js(`document.getElementById('btnCentrar').click()`);
  await esperar(1500);
  A = await atomos();
  await tocar(A[0], 600);
  { const B = await atomos(); log(`       al tocar el primero la vista se corre ${Math.hypot(B[0][0] - A[0][0], B[0][1] - A[0][1]).toFixed(1)} px; dice “${await js('__em3d.interaccion.etiMed.userData.t')}”`); await tocar(B.find((p) => Math.hypot(p[0] - B[0][0], p[1] - B[0][1]) > 80), 600); }
  comprobar(await js('__em3d.interaccion.etiMed.visible && /pm/.test(__em3d.interaccion.etiMed.userData.t)'), `medir distancia: ${await js('__em3d.interaccion.etiMed.userData.t')}`);
  await captura('fase3-puentes-medir');
  await js(`__em3d.interaccion.poner('mover')`);
  // agitar y volver
  await clic('#barra .interr', 'Agitar', 800);
  comprobar(await dibujados(1000) > 40, 'agitar: se dibuja seguido');
  await clic('#barra .interr', 'Agitar', 2000);
  await mouse('mouseMoved', 5, tam[1] - 5);
  await esperar(1500);
  comprobar(await dibujados(1000) === 0, 'sin agitar vuelve al reposo');
  // ajustes en reposo
  await js(`(document.getElementById('btnAjustes').click(), document.getElementById('ajt-movimiento')?.click())`); // el rendimiento está en «Movimiento y 3D»
  await hasta(async () => /en reposo/.test(await texto('#ajustes .rend')));
  comprobar(/en reposo/.test(await texto('#ajustes .rend')), `Ajustes → ${(await texto('#ajustes .rend')).slice(0, 90)}`);
  await captura('fase3-ajustes-reposo');
  await js(`document.getElementById('cerrarAjustes').click()`); // cerrar de verdad: así el fondo vuelve a responder
  // cambiar el tamaño de la ventana en reposo: se vuelve a dibujar
  await esperar(800);
  antes = await js('__em3d.renderer.info.render.frame');
  await c.enviar('Emulation.setDeviceMetricsOverride', { width: tam[0] - 100, height: tam[1], deviceScaleFactor: 1, mobile: false });
  await esperar(900);
  comprobar(await js('__em3d.renderer.info.render.frame') > antes, 'cambiar el tamaño de la ventana redibuja');
  await captura('fase3-puentes-redimensionada');
  await c.enviar('Emulation.setDeviceMetricsOverride', { width: tam[0], height: tam[1], deviceScaleFactor: 1, mobile: false });
  await esperar(600);
  // cambio de paleta sin tocar nada más (solo el código): los colores llegan a las piezas instanciadas
  antes = await js('__em3d.renderer.info.render.frame');
  await js(`(()=>{const m=__em3d.scene; let mat; m.traverse(o=>{if(o.userData.atomo&&o.userData.atomo.s==='O') mat=o.material}); window.__mat=mat; window.__col=mat.color.getHex(); mat.color.set('#00AA55');})()`);
  await esperar(500);
  comprobar(await js('__em3d.renderer.info.render.frame') > antes, 'cambiar un color redibuja sin que nadie toque nada');
  await captura('fase3-puentes-color');
  await js(`window.__mat.color.setHex(window.__col)`);

  /* ---------- redes: golpear, tocar y reposo ---------- */
  marcar('enlace-redes');
  await ir('enlace', 'redes');
  for (const [i, esperado] of ['Se quebró', 'Resistió', 'se deslizaron', 'Se deformó'].entries()) {
    if (i) await clic('#barra .cr-f[aria-label="Siguiente"]', '', 1500);
    await clic('#barra .baccion', 'Golpear', 700);
    await captura(`fase3-redes-${i}-golpe`);
    await hasta(async () => (await enLeer('.resultado.t-ionico:not([hidden])')).includes(esperado));
    comprobar((await enLeer('.resultado.t-ionico')).includes(esperado), `golpear la red ${i + 1}: ${(await enLeer('.resultado.t-ionico')).slice(0, 40)}`);
    await captura(`fase3-redes-${i}-resultado`);
  }
  await clic('#barra .baccion', '', 1000);
  comprobar(await js(`document.querySelector('#barra .baccion').getAttribute('aria-label')`).then((x) => x.startsWith('Golpear')), 'rearmar');
  await clic('#barra .capas-b', '', 300);
  await clic('.capas-caja .interr', 'Girar sola', 300);
  await clic('#barra .capas-b', '', 300);
  await esperar(2000);
  A = await atomos();
  if (!A.length) log('       sin átomos a la vista; encima está ' + await js(`(()=>{const e=document.elementFromPoint(${tam[0] / 2},${tam[1] / 2}); return e.tagName+'#'+e.id+'.'+e.className+' · '+__em3d.camera.position.toArray()})()`));
  await mouse('mouseMoved', A[0][0], A[0][1]);
  await esperar(150);
  comprobar(/grab|pointer/.test(await cursor()), `redes: cursor sobre una partícula “${await cursor()}”`);
  await tocar(A[0], 1200);
  comprobar((await texto('#ficha h2')).length > 0, `redes: ficha “${await texto('#ficha h2')}”`);
  await mouse('mouseMoved', 5, tam[1] - 5);
  await esperar(1500);
  comprobar(await dibujados(1000) === 0, 'redes sin “Girar sola”: en reposo');

  /* ---------- biomoléculas ---------- */
  marcar('entorno-bio');
  await ir('entorno', 'bio');
  A = await atomos();
  await mouse('mouseMoved', A[0][0], A[0][1]);
  await esperar(150);
  comprobar(await cursor() === 'grab', `biomoléculas: cursor “${await cursor()}”`);
  await tocar(A[0], 1200);
  comprobar(/laboratorio/i.test(await texto('#ficha')), `biomoléculas: ficha “${await texto('#ficha h2')}” con botón al laboratorio`);
  const posiciones = () => js(`(()=>{const o=[]; __em3d.scene.traverse(x=>{if(x.userData.atomo) o.push(x.position.toArray().map(v=>v.toFixed(2)).join())}); return o.join(' ')})()`);
  const antesBio = await posiciones();
  A = await atomos(); // la ficha corrió la vista
  await arrastrar(A[0], 90, 60);
  comprobar(await posiciones() !== antesBio, 'biomoléculas: arrastrar una molécula la mueve');
  await captura('fase3-bio-arrastrada');
  const conSimbolos = await instancias();
  await clic('.interr', 'Símbolos', 600);
  await captura('fase3-bio-simbolos');
  comprobar(await instancias() === conSimbolos, `biomoléculas: ${conSimbolos} piezas instanciadas`);
  await mouse('mouseMoved', 5, tam[1] - 5);
  await esperar(1500);
  comprobar(await dibujados(1000) === 0, 'biomoléculas quietas: en reposo');
  await clic('#ficha button', 'laboratorio', 1500);
  comprobar(await js('__em3d.modoId') === 'libre', 'abrir en el laboratorio');
  // (el grupo de las señas de los átomos es fijo: vacío no dibuja nada y no cuenta)
  comprobar(await js(`__em3d.scene.children.filter(o=>o.userData.derivado && (o.isMesh || o.children.length)).length`) === 0, 'al salir no quedan piezas instanciadas');

  /* ---------- mezclas ---------- */
  marcar('materia-mezclas');
  await ir('materia', 'mezclas');
  const total = await instancias();
  const caja = await js(`(()=>{const a=__em3d, r=a.renderer.domElement.getBoundingClientRect(); const p=a.camera.position.clone().set(0,3.4,2.1).project(a.camera); return [r.left+(p.x+1)/2*r.width, r.top+(1-p.y)/2*r.height]})()`);
  await tocar(caja);
  comprobar((await texto('#ficha h2')).length > 0, `mezclas: tocar una caja → “${await texto('#ficha h2')}”`);
  comprobar(await dibujados(1000) > 40, 'mezclas: las partículas se siguen moviendo');
  await clic('#barra .segb', 'Clasificar', 900);
  comprobar(await instancias() === 0, 'clasificar: las cajas se ocultan');
  await captura('fase3-mezclas-clasificar');
  await clic('#barra .segb', 'Ver las cajas', 900);
  comprobar(await instancias() === total, `mezclas: vuelven las ${total} piezas`);

  /* ---------- estados y aire ---------- */
  marcar('materia-estados');
  await ir('materia', 'estados');
  await clic('#barra button', 'Vapor', 9000);
  comprobar(/°C/.test(await enLeer('.temp-v')), `estados → ${await enLeer('.temp-v')} ${await enLeer('.estado-n')}`);
  await captura('fase3-estados-vapor');
  await clic('#barra button', 'Hielo', 12000);
  comprobar(/Sólido|Líquido/.test(await enLeer('.estado-n')), `estados → ${await enLeer('.temp-v')} ${await enLeer('.estado-n')}`);
  await captura('fase3-estados-hielo');
  marcar('entorno-aire');
  await ir('entorno', 'aire');
  const cien = await instancias();
  await clic('.interr', 'Ordenar para contar', 3500);
  comprobar(await instancias() === cien && cien > 200, `aire ordenado: ${cien} piezas`);
  await captura('fase3-aire-tabla');

  /* ---------- letreros lejanos ---------- */
  marcar('materia-mezclas');
  await ir('materia', 'mezclas');
  comprobar(await js('__em3d.letreros.lejanos') === 0, 'mezclas, vista normal: ningún letrero apagado por lejano');
  // mirando las cajas de costado y de cerca. «Lejos» se mide contra 0,6 veces la distancia de entrada: acercarse no apaga lo de atrás
  const deCostado = async (entrada) => {
    await js(`(()=>{const a=__em3d; if (${entrada}) a.vista.lejos=${entrada}; a.controls.target.set(-5.7,3.4,0); a.camera.position.set(-13,4.2,1);})()`);
    await esperar(1800);
    return js(`(()=>{const a=__em3d, L=[], foco=Math.max(1, a.camera.position.distanceTo(a.controls.target), 0.6*a.vista.lejos); a.scene.traverseVisible(o=>{ if(o.isSprite&&o.userData.letrero&&!o.userData.prio&&o.userData.lt&&o.userData.lt.lejos!==undefined) L.push([o.getWorldPosition(a.camera.position.clone()).distanceTo(a.camera.position)/foco, o.material.opacity, o.userData.lt.lejos])}); return L})()`);
  };
  const normal = await deCostado(0);
  comprobar(normal.length > 3 && normal.filter((o) => o[0] < 1.3).every((o) => o[2] > 0.99), `de costado: los ${normal.length} letreros de atrás conservan su nombre`);
  // como si la vista de entrada hubiera sido muy de cerca: las del otro extremo quedan a más del doble de distancia y se apagan
  const opacidades = await deCostado(1), cerca = opacidades.filter((o) => o[0] < 1.3), lejos = opacidades.filter((o) => o[0] > 2.3);
  comprobar(lejos.length > 0 && lejos.every((o) => o[1] < 0.05), `de costado: ${lejos.length} letreros lejanos apagados`);
  comprobar(cerca.length > 0 && cerca.some((o) => o[1] > 0.9) && cerca.every((o) => o[2] > 0.99), `de costado: los ${cerca.length} letreros en foco siguen enteros`);
  await captura('fase3-letreros-de-costado');

  log(`guion fase 3: ${fallas} fallas`);
}
