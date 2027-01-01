// Bloque R7 de AUDITORIA_REPARACION_111.md: Tabla, enlaces, geometría, experimentos y reacciones, con clics reales y cronómetro.
//   node tools/probar-clics.mjs --guion=r7 --salida=r7        (antes: node ../tools/build.mjs)
//   R7=tabla,historia,metales,alcalinos,formacion,prediccion,covalente,ionico,redes,compuestos,geometria,electrica,llama,reacciones
//   (variable de entorno) para correr solo algunas partes

const TODAS = 'tabla,historia,metales,alcalinos,formacion,prediccion,covalente,ionico,redes,compuestos,geometria,electrica,llama,reacciones';
const PARTES = (process.env.R7 || TODAS).split(',');

export async function correr(h) {
  const { js, esperar, log, comprobar, falla, clic, clicEn, arrastrar, mouseFuera, panel: ponerPanel, girar, captura, solapes, ir, ponerTam, tam } = h;
  // en celular «Leer» es una hoja que tapa la escena: se prueba como se entra, con ella cerrada
  const movil = tam[0] <= 900, panel = (e) => ponerPanel(movil && e === 'abierto' ? 'oculto' : e);
  // lo que vive dentro de «Leer»: en celular se abre la hoja, se toca y se vuelve a cerrar para mirar la escena
  const hojaLeer = async (abierta) => { if (movil) { await ponerPanel(abierta ? 'abierto' : 'oculto'); await esperar(300); } };
  // puntos del escenario → píxeles de la pantalla
  const enPantalla = (x, y, z = 0) => js(`(()=>{const a=__em3d, q=a.camera.position.clone().set(${x},${y},${z}).project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];})()`);
  // giro horizontal de la cámara, en grados, medido desde el frente
  const azimut = () => js(`(()=>{const a=__em3d, v=a.camera.position.clone().sub(a.controls.target); return Math.round(Math.atan2(v.x, v.z)*180/Math.PI);})()`);
  // letreros 3D a la vista cuyo texto cumple la condición (se evalúa con `t`)
  const JS_LETREROS = (cond) => `(()=>{const L=[]; __em3d.scene.traverseVisible((o)=>{ if (!o.isSprite) return; const t=o.userData.dice||''; if (${cond}) L.push({ t, alto: o.userData.alto, op: +o.material.opacity.toFixed(2), y: o.position.y }); }); return L;})()`;
  const letreros = (cond) => js(JS_LETREROS(cond));
  // segundos hasta que se cumpla la condición (revisada en cada cuadro); -1 si no se cumple en 40 s
  const cronometro = (cond) => js(`new Promise((ok)=>{const t0=performance.now(); const f=()=>{ if (${cond}) ok(+((performance.now()-t0)/1000).toFixed(2)); else if (performance.now()-t0>40000) ok(-1); else requestAnimationFrame(f); }; f();})`);
  // cronómetro de la propia página: se parte justo antes del clic, así no cuentan las capturas ni la prueba
  const partir = () => js(`(window.__t0 = performance.now(), true)`);
  const desde = (cond) => js(`new Promise((ok)=>{const f=()=>{ const s=(performance.now()-window.__t0)/1000; if (${cond}) ok(+s.toFixed(2)); else if (s>40) ok(-1); else requestAnimationFrame(f); }; f();})`);
  const entre = (v, a, b, que) => comprobar(v >= a && v <= b, `${que}: ${String(v).replace('.', ',')} s`);
  const anuncio = () => js(`(()=>{const e=document.getElementById('anuncio'); return !e || e.hidden ? '' : e.innerText.replace(/\\s+/g,' ').trim();})()`);

  /* ---------- Tabla 3D ---------- */
  async function tabla() {
    log('\n== Tabla 3D ==');
    await ir('tabla-tabla3d', 2200); await panel('abierto');
    const L = await letreros(`t==='Grupo' || t==='Período'`);
    comprobar(L.length === 2 && L.every((x) => x.alto === 0.5), `letreros Grupo y Período de alto 0,5 (${L.map((x) => `${x.t} ${x.alto}`).join(', ')})`);
    await captura('tabla-frente');
    for (const g of [90, 180]) { await girar(g); const a = await azimut(); comprobar(Math.abs(Math.abs(a) - g) <= 8, `girar ${g}°: desde la Fase 10A la cámara gira libre y llega a ${a}° (la tabla se ve también por detrás)`); await captura(`tabla-giro${g}`); await ir('tabla-tabla3d', 1500); }
  }

  /* ---------- Historia ---------- */
  async function historia() {
    log('\n== Historia de la tabla ==');
    await ir('tabla-historia', 2200); await panel('abierto');
    const etapas = await js(`[...document.querySelectorAll('#panel .segb')].map(e=>e.textContent.trim())`);
    comprobar(etapas.length >= 4, `etapas de la historia: ${etapas.length}`);
    let i = 0;
    for (const t of etapas) {
      await hojaLeer(true); await clic('#panel .segb', t, { pausa: 1500 }); await hojaLeer(false); await mouseFuera();
      await captura(`historia-${++i}`);
      await girar(180); const a = await azimut(); comprobar(Math.abs(Math.abs(a) - 180) <= 8, `“${t}”: al girar, la cámara llega a ${a}° (giro libre de 360°)`);
      await captura(`historia-${i}-giro`);
    }
  }

  /* ---------- Metales y no metales ---------- */
  async function metales() {
    log('\n== Metales y no metales ==');
    await js(`__em3d.sesion.guardar('metales/prueba', null)`); // la última prueba se recuerda y corre sola: aquí se parte de cero en cada tamaño
    await ir('tabla-propiedades', 2200); await panel('abierto');
    const celda = (fila, col) => `document.querySelectorAll('#panel .tablita tbody tr')[${fila}]?.children[${col}]?.textContent !== '·'`;
    for (const [boton, col] of [['Brillo', 1], ['Electricidad', 2], ['Golpe', 4]]) {
      await clic('#barra .baccion', boton, { pausa: 0 });
      entre(await cronometro(celda(0, col)), 2.5, 3.9, `${boton}: resultado a los`);
      await esperar(300); await captura(`metales-${boton.toLowerCase()}`);
    }
    const escrito = async () => (await letreros(`/maleable|frágil|ampolleta|luz|Opaco|Brilla/.test(t)`)).map((x) => x.t);
    const antes = await escrito();
    comprobar(antes.length === 1, `el resultado queda escrito sobre la muestra: “${antes[0]}”`);
    // tocar otra muestra y volver: lo escrito en cada una sigue ahí
    const al = await enPantalla(-4.75, -1.55, -2.6); await clicEn(...al); await esperar(900);
    comprobar((await escrito()).length === 0, 'una muestra sin probar no muestra resultado de otra');
    const cu = await enPantalla(-6.65, -1.55, -2.6); await clicEn(...cu); await esperar(900);
    // en «Explorar» la prueba elegida corre sola otra vez sobre la muestra: el resultado se escribe al terminar
    let despues = await escrito();
    for (let k = 0; k < 24 && !despues.length; k++) { await esperar(250); despues = await escrito(); }
    comprobar(despues[0] === antes[0], `al volver al cobre sigue escrito: “${despues[0]}”`);
    await captura('metales-escrito');
    await clic('#barra .baccion', 'Brillo', { pausa: 500 });
    comprobar((await escrito()).length === 0, 'al empezar la prueba siguiente, el texto anterior se borra');
  }

  /* ---------- Alcalinos ---------- */
  async function alcalinos() {
    log('\n== Alcalinos ==');
    await ir('tabla-alcalinos', 2500); await panel('abierto');
    const filas = `document.querySelectorAll('#panel .tablita tr').length`;
    const camara = () => js(`__em3d.camera.position.toArray().map(v=>v.toFixed(2)).join()`);
    const antes = await camara();
    // en celular los vasos van en otros lugares: se toma dónde está cada trozo al entrar
    const trozos = movil ? await js(`(()=>{const L=[]; __em3d.scene.traverseVisible((o)=>{ if (o.isMesh && o.material.flatShading && Math.abs(o.scale.x-0.36)<1e-6) L.push(o.getWorldPosition(o.position.clone()).toArray()); }); return L;})()`) : [0, 1, 2, 3, 4].map((i) => [(i - 2) * 4.6, -2.8, 1.4]);
    comprobar(trozos.length === 5, `hay ${trozos.length} trozos de metal esperando`);
    // toque corrido 0,6 unidades hacia el lado del trozo: la esfera invisible igual lo toma
    for (const [i, lado] of [[0, 0.6], [1, -0.6], [2, 0.6]]) { const p = await enPantalla(trozos[i][0] + lado, trozos[i][1], trozos[i][2]); await clicEn(...p); await esperar(300); }
    comprobar((await camara()) === antes, 'tocar al lado del trozo no gira la cámara');
    entre(await cronometro(`${filas} >= 3`), 4, 11, 'Li, Na y K en el agua: las tres filas a los');
    await esperar(600);
    await js(`__em3d.anuncio.abrirPreguntas(true)`); await esperar(300); // Fase 10A: la predicción está en la caja «Preguntas»
    await clic('#preguntasCaja button', 'violento', { pausa: 600 });
    await js(`__em3d.anuncio.cerrarPreguntas()`); await esperar(2600);
    for (const [i, nombre, min, max] of [[3, 'Rubidio', 2.7, 3.8], [4, 'Cesio', 2.2, 3.3]]) {
      const n = await js(filas);
      const p = await enPantalla(trozos[i][0] + 0.5, trozos[i][1], trozos[i][2]); await partir(); await clicEn(...p);
      await esperar(1300); await captura(`alcalinos-${nombre.toLowerCase()}-lento`);
      entre(await desde(`${filas} > ${n}`), min, max, `${nombre} en cámara lenta: reacción completa en`);
    }
    const lento = await letreros(`t.includes('cámara lenta')`);
    comprobar(lento.length === 2, `queda escrito el tiempo real: ${lento.map((x) => x.t.replace('\n', ' · ')).join(' / ')}`);
    await captura('alcalinos-final');
  }

  /* ---------- Formación de enlaces ---------- */
  async function formacion() {
    log('\n== Formación de enlaces ==');
    await ir('enlace-formacion', 2000); await panel('abierto');
    const F = '__em3d.extra.formacion';
    comprobar((await js(`${F}.atomos().map(a=>a.s).join('+')`)) === 'H+Cl', 'parte con un H y un Cl ya puestos');
    comprobar((await anuncio()).includes('Elija dos átomos y acérquelos'), `guía de entrada: “${await anuncio()}”`);
    await esperar(2500);
    comprobar((await js(`${F}.enlaces().length`)) === 0, 'no se unen solos');
    await captura('formacion-entrada');
    const P = await js(`${F}.atomos().map(a=>a.p.toArray())`);
    const h1 = await enPantalla(...P[0]), c1 = await enPantalla(P[1][0] - 1.6, P[1][1], P[1][2]);
    await arrastrar(h1, c1, { pausa: 2500 });
    comprobar((await js(`${F}.enlaces().length`)) === 1, 'al arrastrar el H hacia el Cl se unen');
    await captura('formacion-unidos');
    // electrón: con el ejemplo NaCl se mide el viaje
    await clic('#barra .cr-c', '', { pausa: 500 }); // 1.4.1: los ejemplos están en la barra, por categoría
    await captura(`formacion-ejemplos-${tam[0]}`);
    await clic('#barra .cr-op[data-id="NaCl"]', '', { pausa: 0 });
    await cronometro(`${F}.enlaces().length===1 && !${F}.enlaces()[0].listo`);
    await partir();
    await esperar(1100); await captura('formacion-electron');
    entre(await desde(`${F}.enlaces().length===1 && ${F}.enlaces()[0].listo`), 2.2, 3, 'electrón del Na al Cl');
    // barra rápida a 1280×720, anotado en R1
    await ponerTam([1280, 720]); await ir('enlace-formacion', 1800);
    for (const e of ['abierto', 'plegado']) {
      await panel(e); await esperar(600);
      const s = await solapes();
      comprobar(!s.some((x) => x.includes('hotbar')), `1280×720, recuadro ${e}: la barra rápida no pisa nada (${s.join(' · ') || 'sin cruces'})`);
      await captura(`formacion-1280-${e}`);
    }
    await panel('abierto'); await ponerTam(tam);
  }

  /* ---------- ¿Qué enlace se forma? ---------- */
  async function prediccion() {
    log('\n== ¿Qué enlace se forma? ==');
    await ir('enlace-prediccion', 2500); await panel('abierto');
    const sel = () => js(`[...document.querySelectorAll('#panel .pal-b.sel')].map(e=>e.dataset.s).join('+')`);
    await hojaLeer(true);
    await clic('#panel .pal-b[data-s="O"]', '', { pausa: 500 });
    await clic('#panel .pal-b[data-s="H"]', '', { pausa: 500 });
    const cuatro = await sel();
    await clic('#panel .pal-b[data-s="Mg"]', '', { pausa: 120 });
    const tiembla = await js(`document.querySelector('#panel .pal-b[data-s="Mg"]').classList.contains('sacudir')`);
    await esperar(400);
    comprobar((await anuncio()).includes('Puede elegir hasta 4. Quite uno para cambiarlo') && tiembla && (await sel()) === cuatro, `quinto elemento: avisa, la ficha se sacude y siguen ${cuatro}`);
    await captura('prediccion-quinto');
    await hojaLeer(false);
  }

  /* ---------- Covalente ---------- */
  async function covalente() {
    log('\n== Covalente ==');
    await ir('enlace-covalente', 200); await panel('abierto');
    const donde = () => js(`(()=>{const b=document.querySelector('#barra .capas-b').getBoundingClientRect(), d=document.querySelector('#barra .dock').getBoundingClientRect(); return [b.left, d.width, d.left].map(Math.round).join('/');})()`);
    const vistos = new Set();
    for (let i = 0; i < 40; i++) { vistos.add(await donde()); await esperar(250); }
    comprobar(vistos.size === 1, `durante toda la película el botón Capas y la barra no se mueven (${[...vistos].join(', ')})`);
    await captura('covalente-final');
    await clic('#barra .rp-b, #barra .baccion', 'Animar', { pausa: 200 });
    await clic('#barra .capas-b', '', { pausa: 400 });
    comprobar(await js(`!!document.querySelector('.ventanita:not([hidden])')`), 'clic en Capas a media película: se abre');
    // acercamiento: dura el paso “Se acercan”
    await ir('enlace-covalente', 100);
    const paso = (n) => `document.querySelector('#barra .rp-paso[aria-current="step"]')?.dataset.paso === '${n}'`;
    await cronometro(paso(2));
    entre(await cronometro(`!(${paso(2)})`), 1.45, 30, '“Se acercan” dura');
  }

  /* ---------- Iónico ---------- */
  async function ionico() {
    log('\n== Iónico ==');
    await ir('enlace-ionico', 100); await panel('abierto');
    const hay = (cond) => `(()=>{let si=false; __em3d.scene.traverse((o)=>{ if (o.isSprite && (${cond})) si=true; }); return si;})()`;
    const vuelo = hay(`o.userData.dice === 'e⁻'`), ion = (t) => hay(`o.userData.texto === '${t}'`), unidos = hay(`o.userData.dice === 'iónico'`); // 1.4.0: la carga va en el símbolo de cada átomo
    await cronometro(vuelo);
    await partir();
    const txt = (await letreros(`t.startsWith('e⁻')`)).map((x) => x.t)[0];
    await esperar(1100); await captura('ionico-electron');
    const t1 = await desde(`!${vuelo}`);
    entre(t1, 2.2, 3, `electrón con estela y rótulo “${txt}”`);
    await partir();
    comprobar((await js(ion('Na⁺'))) && (await js(ion('Cl⁻'))), 'al llegar el electrón se ven los iones Na⁺ y Cl⁻');
    await captura('ionico-pausa');
    entre(await desde(unidos), 0.6, 1.6, 'los dos iones se ven sueltos antes de quedar unidos');
    await esperar(2500); await captura('ionico-final');
  }

  /* ---------- Redes ---------- */
  async function redes() {
    log('\n== Redes ==');
    await ir('enlace-redes', 2000); await panel('abierto');
    const hecho = `document.querySelector('#barra .baccion')?.dataset.estado === 'hecho'`;
    for (const [k, nombre, seg] of [['nacl', 'Cloruro de sodio', 5], ['diamante', 'Diamante', 3], ['grafito', 'Grafito', 4], ['cobre', 'Cobre', 4]]) {
      if (k !== 'nacl') await clic('#barra .cr-f', '', { n: 1, pausa: 900 });
      await clic('#barra .baccion', 'Golpear', { pausa: 0 });
      let ya = 0;
      if (k === 'nacl') {
        await esperar(2750); await captura('redes-nacl-flechas');
        const s = await letreros(`t==='+' || t==='−'`);
        comprobar(s.length === 27, `al golpear la sal se encienden los signos + y − (${s.length})`);
        const f = await js(`(()=>{let n=0; __em3d.scene.traverseVisible((o)=>{ if (o.isMesh && o.material.color && o.material.color.getHexString()==='e5484d') n++; }); return n/2;})()`);
        comprobar(f >= 2, `flechas de repulsión a la vista: ${f}`);
        ya = 2.8;
      } else { await esperar(1500); await captura(`redes-${k}-golpe`); ya = 1.55; }
      const t = +((await cronometro(hecho)) + ya).toFixed(2);
      entre(t, seg - 0.5, seg + 0.8, `${nombre}: el golpe completo dura`);
      await esperar(300);
      const c = await anuncio();
      comprobar(c.length > 10, `${nombre}, cartel: “${c}”`);
      await captura(`redes-${k}-final`);
      if (k === 'nacl') {
        await clic('#barra .baccion', 'Rearmar', { pausa: 800 });
        comprobar((await letreros(`t==='+' || t==='−'`)).length === 0, 'Rearmar borra los signos y las flechas');
      }
    }
  }

  /* ---------- Iónicos y covalentes ---------- */
  async function compuestos() {
    log('\n== Iónicos y covalentes ==');
    await ir('enlace-propiedades', 2500); await panel('abierto');
    await captura('compuestos-frente');
    await girar(90); await captura('compuestos-giro90'); await girar(90); await captura('compuestos-giro180');
    // la lupa del azúcar (1.4.1): al disolverse, cada molécula queda entera dentro del aro y ninguna se mete en otra
    await ir('enlace-propiedades', 2200);
    const f = await js(`(()=>{const a=__em3d, R=a.renderer.domElement.getBoundingClientRect(); let s=null; a.scene.traverseVisible((o)=>{ if (o.isSprite && o.userData.dice==='C₆H₁₂O₆') s=o; }); if (!s) return null; const q=s.getWorldPosition(s.position.clone()); q.y+=1.3; q.project(a.camera); return [R.left+(q.x+1)/2*R.width, R.top+(1-q.y)/2*R.height];})()`);
    comprobar(!!f, 'el frasco de glucosa está a la vista'); if (!f) return;
    await clicEn(...f); await esperar(500); await captura(`lupa-azucar-antes-${tam[0]}`);
    await clicEn(...await enPantalla(-5.2, 1.08)); await esperar(300); // la muestra, que espera sobre el vaso
    const m = await js(`new Promise((ok)=>{const a=__em3d, r={ n:0, afuera:-9, encima:0, cuadros:0 }, t0=performance.now(); let malla=null;
      a.scene.traverseVisible((o)=>{ if (o.isInstancedMesh && o.geometry.userData.bolas && o.geometry.userData.bolas.length===24) malla=o; });
      if (!malla) return ok(null);
      const M=malla.matrix.clone(), V=malla.position.clone(), f=()=>{ const L=[];
        for (let i=0;i<malla.count;i++) { malla.getMatrixAt(i,M); L.push(malla.geometry.userData.bolas.map(([x,y,z,k])=>{ V.set(x,y,z).applyMatrix4(M); return [V.x-5.2,V.y-1.6,V.z,k*Math.hypot(M.elements[0],M.elements[1],M.elements[2])]; })); }
        r.n=L.length; r.cuadros++;
        for (const b of L) for (const [x,y,,k] of b) r.afuera=Math.max(r.afuera, Math.hypot(x,y)+k-2.6);
        for (let i=0;i<L.length;i++) for (let j=i+1;j<L.length;j++) for (const p of L[i]) for (const q of L[j]) r.encima=Math.max(r.encima, p[3]+q[3]-Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]));
        if (performance.now()-t0<8000) requestAnimationFrame(f); else ok(r); }; f(); })`);
    comprobar(!!m && m.n === 6, `la lupa muestra 6 moléculas de glucosa (${m ? m.n : 'ninguna'})`); if (!m) return;
    comprobar(m.afuera <= 0.1, `ninguna se sale del aro en ${m.cuadros} cuadros (${m.afuera <= 0 ? 'siempre adentro' : `hasta ${m.afuera.toFixed(2)} sobre el aro`})`);
    comprobar(m.encima <= 0.06, `ninguna se mete en otra: lo más que se tocan es ${m.encima.toFixed(3)}`);
    await captura(`lupa-azucar-${tam[0]}`);
  }

  /* ---------- Geometría y Polaridad ---------- */
  async function geometria() {
    log('\n== Geometría y Polaridad ==');
    await ir('fuerzas-geometria', 2500); await panel('abierto');
    const a = (await letreros(`t==='180°'`))[0];
    const c = await js(`(()=>{const L=[]; __em3d.scene.traverseVisible((o)=>{ if (o.isSprite && o.userData.dice==='C') L.push(o.getWorldPosition(o.position.clone()).y); }); return Math.max(...L);})()`);
    comprobar(!!a && a.y < -0.6, `el rótulo 180° del CO₂ queda bajo la molécula (y = ${a ? a.y.toFixed(2) : '?'}; carbono en ${Number.isFinite(c) ? c.toFixed(2) : '0'})`);
    await captura('geometria-frente'); await girar(90); await captura('geometria-giro90');
    await ir('fuerzas-polaridad', 2500); await captura('polaridad-frente');
    const d = await letreros(`t.startsWith('δ')`);
    comprobar(d.length >= 2, `signos δ a la vista: ${d.length}`);
    await girar(180); await captura('polaridad-giro180');
  }

  /* ---------- Fuerzas eléctricas ---------- */
  async function electrica() {
    log('\n== Electricidad estática ==');
    await ir('experimentos-electrica', 2200); await panel('abierto');
    await clic('#barra .segb', 'Papelitos', { pausa: 800 });
    await partir();
    await clic('#barra .btn', 'Frotar y acercar', { pausa: 0 });
    entre(await desde(`${JS_LETREROS(`t.includes('(carga −6)')`)}.length > 0`), 2.1, 3.1, 'atajo de frotar: el sexto electrón pasa a los');
    await esperar(1500); await captura('electrica-papelitos');
  }

  /* ---------- Luz y color ---------- */
  async function llama() {
    log('\n== Luz y color ==');
    await ir('experimentos-llama', 2500); await panel('abierto');
    const n = await letreros(`t.startsWith('n = ')`);
    comprobar(n.length === 4 && n.every((x) => x.alto === 0.6), `letreros n = 1 a 4 de alto 0,6 (${n.length})`);
    const li = await js(`(()=>{const a=__em3d, R=a.renderer.domElement.getBoundingClientRect(); let s=null; a.scene.traverseVisible((o)=>{ if (o.isSprite && o.userData.dice==='Li') s=o; }); const q=s.getWorldPosition(s.position.clone()).project(a.camera); return [R.left+(q.x+1)/2*R.width, R.top+(1-q.y)/2*R.height];})()`);
    await clicEn(...li); await esperar(500);
    const dice = (x) => `${JS_LETREROS(`t.startsWith('${x}')`)}.length > 0`;
    await cronometro(dice('Vuelve'));
    await cronometro(dice('Absorbe'));
    await esperar(600); await captura('llama-absorbe');
    await cronometro(dice('Vuelve'));
    await captura('llama-emite');
    const t = await cronometro(dice('Absorbe'));
    const T = await cronometro(dice('Estado excitado'));
    entre(+(t + T).toFixed(2), 1, 3.5, 'del salto de vuelta al siguiente estado excitado');
    await cronometro(dice('Vuelve'));
    const a = await cronometro(`!(${dice('Vuelve')})`), b = await cronometro(dice('Vuelve'));
    entre(+(a + b).toFixed(2), 4.6, 5.5, 'ciclo completo del electrón');
    await girar(180); const g = await azimut(); comprobar(Math.abs(Math.abs(g) - 180) <= 8, `al girar, la cámara llega a ${g}° (giro libre de 360°)`);
    await captura('llama-giro');
  }

  /* ---------- Reacciones ---------- */
  async function reacciones() {
    log('\n== Reacciones ==');
    await ir('reacciones', 2500); await clic('#arribaCentro .segb', '1 · Armar', { pausa: 900 }); await panel('abierto');
    await esperar(1500); // Fase 10A: al abrirse el panel el motor de letreros reacomoda y el desvanecido tarda unos instantes
    const fant = await letreros(`t.startsWith('1 H₂O') || t==='Agua'`);
    comprobar(fant.length === 2 && fant.every((x) => x.op <= 0.76 && x.op >= 0.5), `letreros del producto que se formará con opacidad 0,75 (${fant.map((x) => x.op).join(', ')})`);
    await clic('.cb[aria-label="Subir coeficiente"]', '', { n: 0, pausa: 600 });
    await clic('.cb[aria-label="Subir coeficiente"]', '', { n: 2, pausa: 3500 });
    const fase = () => js(`document.querySelector('#arribaCentro .segb[aria-pressed="true"]').textContent`);
    comprobar((await fase()).startsWith('1'), `balanceada: no salta sola a la animación (sigue en “${await fase()}”)`);
    comprobar(await js(`!!document.querySelector('.ec-acc .btn.destacado')`), 'el botón “Ver la animación” queda destacado');
    await captura('reacciones-balanceada');
    await clic('.ec-acc .btn', 'Ver la animación', { pausa: 0 });
    const paso = (n) => `document.querySelector('#barra .rp-paso[aria-current="step"]')?.dataset.paso === '${n}'`;
    const nota = () => js(`document.querySelector('.ecf-nota')?.textContent + ' [' + [...document.querySelectorAll('.ecf-p.on')].map(e=>e.textContent).join(' ') + ']'`);
    await esperar(1200); log(`  · paso 1: ${await nota()}`); await captura('reacciones-paso1');
    const t1 = +((await cronometro(paso(2))) + 1.25).toFixed(2); entre(t1, 2.1, 3.1, 'se rompen los enlaces');
    await esperar(1400); log(`  · paso 2: ${await nota()}`); await captura('reacciones-paso2');
    const t2 = +((await cronometro(paso(3))) + 1.45).toFixed(2); entre(t2, 2.6, 3.6, 'los átomos se reordenan');
    await esperar(1000); log(`  · paso 3: ${await nota()}`); await captura('reacciones-paso3');
    const t3 = +((await cronometro(`document.querySelector('#barra .baccion')?.dataset.estado === 'hecho'`)) + 1.05).toFixed(2); entre(t3, 2.1, 3.1, 'se forman enlaces nuevos');
    await esperar(600); log(`  · fin: ${await nota()}`);
    const s = await solapes();
    const r = await js(`(()=>{const a=document.querySelector('.ecf').getBoundingClientRect(), b=document.getElementById('barra').getBoundingClientRect(); return { ecuacion: Math.round(a.bottom), barra: Math.round(b.top) };})()`);
    comprobar(r.ecuacion <= r.barra, `la ecuación queda sobre la barra (${r.ecuacion} ≤ ${r.barra}; cruces: ${s.join(' · ') || 'ninguno'})`);
    await captura('reacciones-fin');
    await girar(180); await captura('reacciones-giro180');
    for (const e of ['plegado', 'oculto']) { await panel(e); await esperar(900); await captura(`reacciones-${e}`); }
    if (movil) { // con la animación hecha, «Leer» se abre y se puede volver a cerrar
      await ponerPanel('abierto'); await esperar(700);
      const x = await js(`(()=>{const b=document.getElementById('btnOcultar'), r=b.getBoundingClientRect(), q=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return { libre: !!q && b.contains(q), tapa: q ? q.id || String(q.className) : 'nada' };})()`);
      comprobar(x.libre, `con «Leer» abierto se puede tocar su botón de cerrar${x.libre ? '' : ` (encima está ${x.tapa})`}`); await captura(`reacciones-leer-${tam[0]}`);
      if (x.libre) await ponerPanel('oculto'); else await js(`document.getElementById('btnOcultar').click()`);
      await esperar(600);
    }
    await panel('abierto');
    await clic('#arribaCentro .segb', '1 · Armar', { pausa: 900 });
    comprobar((await js(`document.querySelectorAll('.ecuacion-fija').length`)) === 0, 'al volver a armar, la ecuación fija se quita');
  }

  const RUTINAS = { tabla, historia, metales, alcalinos, formacion, prediccion, covalente, ionico, redes, compuestos, geometria, electrica, llama, reacciones };
  for (const p of PARTES) {
    try { await RUTINAS[p](); } catch (e) { falla(`${p}: ${e.message.split('\n')[0]}`); }
  }
}
