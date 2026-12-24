// Fase 10A · Tarjeta fantasma, barrido global, botón «Preguntas», pausa al elegir paso, cámara libre, letreros con tope y memoria GPU.
// Uso (antes: node tools/build.mjs):
//   node tools/probar-clics.mjs --guion=fase10a --salida=fase10a --tamanos=1366x768,844x390
// Ids reales de sección (los de SECCIONES en edge.mjs): materia-mezclas, tabla-alcalinos, sustancias-alotropos, circuitos-casa.
import { ayudantes } from './guion-comun.mjs';

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, mouseFuera, captura, solapes, tam, girar } = h;
  const ay = ayudantes(h);
  const W = tam[0], ALTO = tam[1];
  const irA = async (id, sub = '') => { await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub)})`); await esperar(1100); };
  const raton = (type, x, y, extra = {}) => c.enviar('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const sueltos = () => js(`document.querySelectorAll('body > [data-em3d-efimero], body > .tb-sombra').length`);
  const huerfanos = () => js(`__em3d.efimerosHuerfanos`);
  const centro = (sel, n = 0) => js(`(()=>{const e=document.querySelectorAll(${JSON.stringify(sel)})[${n}]; if(!e) return null; const r=e.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2, r.left, r.top, r.width];})()`);
  const caja = () => js(`!!document.querySelector('.preguntas-caja:not([hidden])')`);
  const camara = () => js(`(()=>{const a=__em3d; return [...a.camera.position.toArray(), ...a.controls.target.toArray()].map(v=>+v.toFixed(3));})()`);
  const tecla = async (key, code, vk) => {
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
  };
  // en pantallas angostas el recuadro de explicación empieza plegado en la app real; la prueba lo pliega para llegar a las fichas
  const plegar = async () => { if (W <= 760) await h.panel('plegado'); };
  const entrarClasificar = async () => { await irA('materia', 'mezclas'); await clic('button', 'Clasificar (arrastrar)', { pausa: 700 }); await plegar(); await esperar(300); };
  const arrastrarSinSoltar = async (f, pasos = 5, dx = 10, dy = 0) => {
    await raton('mouseMoved', f[0], f[1]);
    await raton('mousePressed', f[0], f[1], { button: 'left', buttons: 1, clickCount: 1 });
    for (let i = 1; i <= pasos; i++) { await raton('mouseMoved', f[0] + i * dx, f[1] + i * dy, { button: 'left', buttons: 1 }); await esperar(30); }
  };
  const soltarFuera = () => raton('mouseReleased', 2, 2, { button: 'left', buttons: 0, clickCount: 1 });

  log(`— 10A · ${W}×${ALTO} —`);

  /* 1. Tarjeta fantasma «Muestra 1» (H1) */
  await entrarClasificar();
  // en un celular de 667 px de alto las fichas de abajo quedan tapadas por las cajas de los grupos (ya pasaba en la 1.1.7): no se pueden arrastrar con el mouse
  const tapadas = await js(`[...document.querySelectorAll('.tb-ficha')].slice(0, 2).some(f=>{const r=f.getBoundingClientRect(), e=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !(e===f||f.contains(e));})`);
  if (tapadas) log('  (omitido: en este tamaño las fichas quedan tapadas por las cajas de los grupos, igual que en la 1.1.7)');
  else {
  const f1 = await centro('.tb-ficha', 0), f2 = await centro('.tb-ficha', 1);
  comprobar(f1 && f2, 'clasificar: hay fichas para arrastrar');
  if (f1 && f2) {
    // 1a. el clon queda bajo el puntero, con el mismo ancho que la ficha (sin saltar a la esquina)
    await arrastrarSinSoltar(f1, 6, 8, -6);
    const cur = [f1[0] + 48, f1[1] - 36];
    const pos = await js(`(()=>{const s=document.querySelector('body > .tb-sombra'); if(!s) return null; const r=s.getBoundingClientRect(); return [r.left, r.top, r.width, s.className, s.getAttribute('aria-hidden')];})()`);
    comprobar(pos && Math.abs(pos[0] - (cur[0] - (f1[0] - f1[2]))) < 3 && Math.abs(pos[1] - (cur[1] - (f1[1] - f1[3]))) < 3, `el clon queda bajo el puntero, a la misma distancia del borde que la ficha (${pos && pos.slice(0, 2).map(Math.round)})`);
    comprobar(pos && Math.abs(pos[2] - f1[4]) < 2, `el clon mide lo mismo que la ficha (${pos && Math.round(pos[2])} px frente a ${Math.round(f1[4])} px)`);
    comprobar(pos && pos[3] === 'tb-sombra' && pos[4] === 'true', 'el clon no hereda las clases de la ficha y se oculta a los lectores de pantalla');
    // 1b. un segundo toque, sin soltar el primero, cierra el primer arrastre y borra su clon
    await raton('mousePressed', f2[0], f2[1], { button: 'left', buttons: 1, clickCount: 1 });
    await raton('mouseReleased', f2[0], f2[1], { button: 'left', buttons: 0, clickCount: 1 });
    await esperar(200);
    comprobar((await js(`document.querySelectorAll('.tb-sombra').length`)) === 0, 'tras el segundo toque no queda ningún clon');
  }
  // 1c. ficha recién marcada con error (clase «no», sacudida): el clon no salta
  await entrarClasificar();
  const g1 = await centro('.tb-ficha', 0);
  await js(`(()=>{const f=document.querySelectorAll('.tb-ficha')[0]; f.classList.remove('no'); void f.offsetWidth; f.classList.add('no');})()`);
  await arrastrarSinSoltar(g1, 2, 20, 10);
  const pno = await js(`(()=>{const s=document.querySelector('body > .tb-sombra'); if(!s) return null; const r=s.getBoundingClientRect(); return [r.left, r.top];})()`);
  comprobar(pno && Math.abs(pno[0] - (g1[0] + 40 - (g1[0] - g1[2]))) < 3 && Math.abs(pno[1] - (g1[1] + 20 - (g1[1] - g1[3]))) < 3, `con la ficha en «no» el clon tampoco salta (${pno && pno.map(Math.round)})`);
  await soltarFuera();
  // 1d. cambiar de sección a mitad de arrastre
  await entrarClasificar();
  const h1 = await centro('.tb-ficha', 0);
  await arrastrarSinSoltar(h1, 4, 10, 0);
  comprobar((await sueltos()) === 1, 'a mitad de arrastre hay un clon registrado');
  await irA('tabla', 'alcalinos');
  comprobar((await sueltos()) === 0, 'irModo barre el clon al cambiar de sección');
  await soltarFuera();
  // 1e. Escape cancela el arrastre y no abre Ajustes en esa pulsación
  await entrarClasificar();
  const e1 = await centro('.tb-ficha', 0);
  await arrastrarSinSoltar(e1, 4, 10, 0);
  await tecla('Escape', 'Escape', 27); await esperar(200);
  comprobar((await sueltos()) === 0, 'Escape cancela el arrastre y borra el clon');
  comprobar(await js(`document.getElementById('ajustes').hidden`), 'esa pulsación de Escape no abre Ajustes');
  await soltarFuera();
  // 1f. perder el foco de la ventana
  const b1 = await centro('.tb-ficha', 0);
  await arrastrarSinSoltar(b1, 4, 10, 0);
  await js(`window.dispatchEvent(new Event('blur'))`); await esperar(100);
  comprobar((await sueltos()) === 0, 'blur de la ventana borra el clon');
  await soltarFuera();
  // 1g. cualquier nodo registrado en app.efimeros se barre; uno sin registrar lo atrapa la red de seguridad
  await js(`(()=>{const a=__em3d, n=document.createElement('div'); document.body.append(n); a.efimeros.poner(n); const m=document.createElement('div'); m.setAttribute('data-em3d-efimero',''); document.body.append(m);})()`);
  await irA('tabla', 'alcalinos');
  comprobar((await sueltos()) === 0, 'el barrido y la red de seguridad dejan <body> limpio');
  comprobar((await huerfanos()) === 1, 'la red de seguridad cuenta lo que nadie registró (1 de la prueba)');
  await js(`__em3d.efimerosHuerfanos = 0`);
  // 1h. tras el cambio de sección la cámara no queda bloqueada
  comprobar(await js(`__em3d.controls.enabled`), 'los controles de la cámara siguen activos');
  }

  /* 2. Botón «Preguntas»: cerrado, sin reservar lugar, sin mover la cámara */
  await irA('tabla', 'alcalinos');
  await plegar();
  await esperar(1200);
  comprobar(await js(`!!document.querySelector('.preguntas-btn:not([hidden])')`), 'alcalinos: el botón Preguntas está a la vista desde que entra la sección');
  comprobar(!(await caja()), 'la caja de Preguntas empieza cerrada');
  const antes = await camara();
  // D13: la predicción ya no bloquea los vasos; vive en la lista de Preguntas desde que entra la sección
  const bloqueados = await js(`(()=>{let n=0; __em3d.scene.traverseVisible(o=>{ if(o.isSprite && o.userData.texto==='? Primero prediga') n++; }); return n;})()`);
  comprobar(bloqueados === 0, 'alcalinos: ningún vaso está bloqueado (la predicción es opcional, D13)');
  const est = await js(`__em3d.anuncio.estadoPreguntas()`);
  comprobar(est.total >= 1 && est.pendientes >= 1, `la pregunta de predicción espera en la lista sin abrirse (${est.pendientes} pendiente)`);
  // se puede echar el metal más pesado sin haber contestado: no se abre nada ni se mueve la cámara
  await js(`__em3d.extra.alcalinos.echar(__em3d.extra.alcalinos.cuantos() - 1)`);
  await esperar(400);
  comprobar(await js(`__em3d.extra.alcalinos.corriendo()[__em3d.extra.alcalinos.cuantos() - 1]`), 'se puede echar el último metal sin contestar antes');
  comprobar(!(await caja()), 'la pregunta no se abre sola');
  comprobar((await js(`document.querySelectorAll('#arribaCentro [data-reserva]').length`)) === 0, 'la pregunta no reserva lugar arriba (sin data-reserva)');
  comprobar(JSON.stringify(await camara()) === JSON.stringify(antes), 'la cámara no se mueve');
  comprobar((await js(`document.querySelector('.preguntas-n').textContent`)) === String(est.pendientes), 'la insignia muestra cuántas faltan');
  await clic('.preguntas-btn', '', { pausa: 400 });
  comprobar(await caja(), 'Preguntas se abre al tocar el botón');
  comprobar(await js(`(()=>{const b=document.querySelector('.preguntas-btn'), k=document.querySelector('.preguntas-caja'); return b.getAttribute('aria-expanded')==='true' && k.getAttribute('role')==='dialog' && k.getAttribute('aria-modal')==='false' && !!document.getElementById(k.getAttribute('aria-labelledby'));})()`), 'la caja es un diálogo no modal con título y el botón sabe que está abierta');
  comprobar(JSON.stringify(await camara()) === JSON.stringify(antes), 'abrir Preguntas no mueve la cámara');
  // dónde queda la caja: al lado del riel y sobre la barra, sin pisar «Leer»; en el celular, una hoja sobre la barra (vertical) o al costado (acostado)
  const geo = await js(`(()=>{const k=document.querySelector('.preguntas-caja').getBoundingClientRect(), v=document.getElementById('panel').getBoundingClientRect(), b=document.getElementById('barra').getBoundingClientRect(); return { k:[k.left,k.top,k.right,k.bottom], vb:v.bottom, bt:b.height ? b.top : null, H: innerHeight, W: innerWidth };})()`);
  if (geo.W <= 760 || geo.H <= 520) {
    if (geo.H > 520) comprobar(geo.k[3] - geo.k[1] <= geo.H * 0.6 + 2, `hoja inferior de 60 % de alto o menos (${Math.round(geo.k[3] - geo.k[1])} px de ${geo.H})`);
    else comprobar(geo.k[2] - geo.k[0] <= geo.W * 0.44 + 2, `hoja lateral de 44 % de ancho o menos (${Math.round(geo.k[2] - geo.k[0])} px de ${geo.W})`);
    comprobar(geo.bt === null || geo.k[3] <= geo.bt + 1, 'la hoja no tapa la barra de abajo');
  } else {
    comprobar(geo.k[1] >= geo.vb && geo.k[3] <= geo.bt && geo.k[0] >= 0 && geo.k[2] <= geo.W, 'la caja queda bajo «Leer», sobre la barra y dentro de la pantalla');
  }
  await ay.letreros().then((L) => comprobar(!L.fuera.length, `con Preguntas abierta ningún letrero queda fuera de la zona libre${L.fuera.length ? ': ' + L.fuera.slice(0, 3).join(' · ') : ''}`));
  await captura(`preguntas_abierta_${W}`);
  // contestar dentro de la caja
  const op = await js(`(()=>{const b=document.querySelector('.preguntas-caja .pq-cuerpo .preg > button'); return b ? b.textContent : null;})()`);
  if (op) {
    await clic('.preguntas-caja .pq-cuerpo .preg > button', op, { pausa: 500 });
    comprobar((await js(`document.querySelector('.preguntas-caja .preg-res') !== null`)), 'se puede responder dentro de la caja');
  }
  // Escape la cierra (el foco está en el botón, fuera de la caja)
  await tecla('Escape', 'Escape', 27); await esperar(200);
  comprobar(!(await caja()), 'Escape cierra la caja de Preguntas');
  comprobar(await js(`document.getElementById('ajustes').hidden`), 'y no abre Ajustes en esa pulsación');
  await clic('.preguntas-btn', '', { pausa: 300 });
  await clic('.preguntas-btn', '', { pausa: 300 });
  comprobar(!(await caja()), 'tocar otra vez el botón la cierra');
  comprobar((await solapes()).length === 0, `con Preguntas cerrada no hay solapes${(await solapes()).length ? ': ' + (await solapes()).join(' · ') : ''}`);
  await mouseFuera();

  /* 3. Elegir un paso pausa */
  await irA('sustancias', 'alotropos');
  await esperar(1200);
  await clic('#barra .rp-paso[data-paso="2"]', '', { pausa: 700 });
  const e1p = await js(`document.querySelector('#barra .reproductor').estado()`);
  comprobar(e1p && e1p.andando === false && e1p.paso === 1, `elegir el paso 2 deja la escena en pausa en el paso 2 (paso ${e1p && e1p.paso + 1}, andando=${e1p && e1p.andando})`);
  await esperar(900);
  const e2p = await js(`document.querySelector('#barra .reproductor').estado().t`);
  comprobar(e1p && Math.abs(e2p - e1p.t) < 1e-6, 'en pausa el tiempo no avanza');
  await clic('#barra .baccion', '', { pausa: 600 });
  comprobar((await js(`document.querySelector('#barra .reproductor').estado().t`)) > e1p.t, '▶ sigue desde ese paso');
  await clic('#barra .baccion', '', { pausa: 200 });

  /* 4. Cámara libre de 360° */
  await esperar(900);
  const giro = await js(`(()=>{const a=__em3d; return { hay: !!a.giro, estricto: !!(a.giro && a.giro.estricto), min: a.controls.minAzimuthAngle, max: a.controls.maxAzimuthAngle };})()`);
  comprobar(giro.min === -Infinity || giro.min === null || !isFinite(giro.min), `alótropos recuerda su frente pero no lo impone (giro ${giro.hay ? 'sí' : 'no'}, estricto ${giro.estricto})`);
  const az0 = await js(`__em3d.controls.getAzimuthalAngle()`);
  await girar(180);
  await esperar(500);
  const az1 = await js(`__em3d.controls.getAzimuthalAngle()`);
  const dif = Math.abs(Math.atan2(Math.sin(az1 - az0), Math.cos(az1 - az0)));
  comprobar(Math.abs(dif - Math.PI) < 0.35, `la cámara llega 180° hacia atrás (${(dif * 180 / Math.PI).toFixed(0)}°)`);
  await captura(`alotropos_atras_${W}`);
  await girar(90); await captura(`alotropos_lado_${W}`);
  await girar(90);
  await js(`document.getElementById('btnCentrar').click()`); await esperar(1200);
  const azC = await js(`__em3d.controls.getAzimuthalAngle()`);
  comprobar(Math.abs(Math.atan2(Math.sin(azC - az0), Math.cos(azC - az0))) < 0.5, 'Centrar vuelve al frente sugerido de la escena');
  // piso con sombras: no se puede mirar desde abajo
  await js(`__em3d.ponerPiso(true)`);
  const polar = await js(`__em3d.controls.maxPolarAngle`);
  comprobar(Math.abs(polar - (Math.PI / 2 - 0.04)) < 1e-6, 'con el piso a la vista, tope polar justo sobre el horizonte');
  await js(`__em3d.ponerPiso(false)`);
  comprobar((await js(`__em3d.controls.maxPolarAngle`)) === Math.PI, 'sin piso no hay tope polar');
  // el pellizco sigue haciendo zoom aunque no haya tope de giro
  const d0 = await js(`__em3d.camera.position.distanceTo(__em3d.controls.target)`);
  await js(`document.getElementById('btnAcercar').click()`); await esperar(800);
  comprobar((await js(`__em3d.camera.position.distanceTo(__em3d.controls.target)`)) < d0 - 0.2, 'acercar sigue funcionando');

  /* 5. Letreros: tope de tamaño (con la cámara muy cerca) */
  const objetivo = await js(`__em3d.controls.target.toArray()`);
  await js(`(()=>{const a=__em3d; a.irA(new a.THREE.Vector3(...${JSON.stringify(objetivo)}), 2.2, null, 0.3);})()`);
  await esperar(1800);
  const med = await js(`(()=>{const m=__em3d.letreros.medir(); return { n: m.length, max: m.reduce((a,x)=>Math.max(a,x.h),0) };})()`);
  comprobar(med.max <= 64 * 1.35, `con la cámara muy cerca ningún letrero pasa de ~64 px por línea (máximo ${med.max.toFixed(1)} px de ${med.n})`);
  await captura(`alotropos_cerca_${W}`);
  await js(`document.getElementById('btnCentrar').click()`); await esperar(1000);
  const L = await ay.letreros();
  comprobar(!L.fuera.length, `alótropos: letreros dentro de la zona libre${L.fuera.length ? ': ' + L.fuera.slice(0, 4).join(' · ') : ''}`);

  /* 6. La casa: el letrero de la derecha ya no queda bajo el panel */
  await irA('circuitos', 'casa');
  await esperar(1500);
  const Lc = await ay.letreros();
  comprobar(!Lc.fuera.length, `la casa: letreros dentro de la zona libre${Lc.fuera.length ? ': ' + Lc.fuera.slice(0, 4).join(' · ') : ''}`);
  const sp = (await solapes()).filter((x) => /preguntas/.test(x));
  comprobar(sp.length === 0, `la casa: ningún solape con el botón Preguntas${sp.length ? ': ' + sp.join(' · ') : ''}`);
  await captura(`casa_${W}`);

  comprobar((await huerfanos()) === 0, 'nada se coló a la red de seguridad: todo nodo suelto estaba registrado');

  /* 7. Memoria GPU tras 20 cambios de sección (solo una vez por corrida) */
  if (!globalThis.__gpu10a) { globalThis.__gpu10a = true; await memoriaGPU(h, [['materia', 'mezclas'], ['tabla', 'alcalinos'], ['sustancias', 'alotropos'], ['circuitos', 'casa'], ['modelos', 'bohr'], ['enlace', 'covalente'], ['fuerzas', 'geometria'], ['experimentos', 'globo']]); }
}

// Memoria GPU: la primera vuelta llena la caché de textos (hasta 320 texturas, igual que antes de la 10A); la segunda no debe crecer.
export async function memoriaGPU(h, secciones) {
  const { js, esperar, comprobar, log } = h;
  const leer = () => js(`(()=>{const m=__em3d.renderer.info.memory; return [m.geometries, m.textures];})()`);
  const vuelta = async () => { for (let i = 0; i < 20; i++) { const [id, sub] = secciones[i % secciones.length]; await js(`__em3d.irModo(${JSON.stringify(id)}, ${JSON.stringify(sub || '')})`); await esperar(500); } await js(`__em3d.irModo('inicio')`); await esperar(800); };
  await js(`__em3d.irModo('inicio')`); await esperar(800);
  const a = await leer(); await vuelta(); const b = await leer(); await vuelta(); const c = await leer();
  log(`memoria GPU · 1.ª vuelta: geometrías ${a[0]}→${b[0]}, texturas ${a[1]}→${b[1]}`);
  comprobar(Math.abs(c[0] - b[0]) <= 2 && Math.abs(c[1] - b[1]) <= 2, `memoria GPU estable en la 2.ª vuelta de 20 cambios: geometrías ${b[0]}→${c[0]}, texturas ${b[1]}→${c[1]}`);
  return { a, b, c };
}
export async function fps(h, segundos = 3) {
  return h.js(`new Promise(ok=>{let n=0; const t0=performance.now(); __em3d.despertar && __em3d.despertar(); const f=()=>{ n++; if(performance.now()-t0<${segundos * 1000}) requestAnimationFrame(f); else ok(n/${segundos}); }; requestAnimationFrame(f);})`);
}
