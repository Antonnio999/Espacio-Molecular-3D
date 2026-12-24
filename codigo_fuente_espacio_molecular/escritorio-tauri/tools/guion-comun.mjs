// Ayudas compartidas por los guiones de clics reales (guion-oa17.mjs y guion-oa20.mjs): tocar un punto de la escena,
// leer lo que la sección expone (app.extra.vida), correr una animación, responder la pregunta del cartel y revisar
// solapes y letreros con el panel abierto y oculto.
export function ayudantes(h) {
  const { js, esperar, comprobar, falla, clic, clicEn, mouseFuera, panel, captura, solapes, tam } = h;
  const W = tam[0];
  const foto = (n) => captura(`${n}_${W}`);
  const enPantalla = (x, y, z = 0) => js(`(()=>{const a=__em3d, q=a.camera.position.clone().set(${x},${y},${z}).project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];})()`);
  const tocar = async (x, y, z = 0, pausa = 500) => { await clicEn(...await enPantalla(x, y, z)); await esperar(pausa); await mouseFuera(); };
  const vida = (expr) => js(`__em3d.extra.vida.${expr}`);
  const seccion = () => js(`__em3d.modoId + '-' + __em3d.subId`);
  const anuncio = () => js(`(()=>{const e=document.getElementById('anuncio'); return !e || e.hidden ? '' : e.innerText.replace(/\\s+/g,' ').trim();})()`);
  const alFinal = () => js(`new Promise((ok)=>{const t0=performance.now(); const f=()=>{ const b=document.querySelector('#barra .baccion'); if (b && b.dataset.estado==='hecho') ok(true); else if (performance.now()-t0>60000) ok(false); else requestAnimationFrame(f); }; f();})`);
  const jugar = async (pausaFinal = 700) => {
    await clic('#barra .baccion', '', { pausa: 100 });
    await mouseFuera();
    if (!(await alFinal())) falla('la animación no llegó al final');
    await esperar(pausaFinal);
  };
  const rapido = () => clic('#barra .rp-vel', '', { pausa: 150 }); // ×2: la prueba no espera de más
  // Las preguntas de cierre viven en el botón «Preguntas» (Fase 10A), no en #anuncio: se abre la caja, se responde dentro y se cierra.
  const hayPregunta = () => js(`__em3d.anuncio.hayPregunta()`);
  const cajaAbierta = () => js(`!!document.querySelector('.preguntas-caja:not([hidden])')`);
  const abrirPreguntas = async () => { if (!(await cajaAbierta())) await clic('.preguntas-btn', '', { pausa: 350 }); };
  const cerrarPreguntas = async () => { if (await cajaAbierta()) await clic('.preguntas-btn', '', { pausa: 300 }); };
  const textoPregunta = () => js(`(()=>{const e=document.querySelector('.preguntas-caja:not([hidden])'); return e ? e.innerText.replace(/\\s+/g,' ').trim() : '';})()`);
  const responder = async (texto) => {
    await abrirPreguntas();
    await clic('.preguntas-caja .pq-cuerpo button', texto, { pausa: 500 });
    comprobar((await textoPregunta()).includes('✓'), `pregunta respondida: “${texto}”`);
    await cerrarPreguntas();
    await mouseFuera();
  };
  // letreros y símbolos a la vista: tamaño de letra en la pantalla y si quedan dentro de lo que no tapan los recuadros
  const letreros = () => js(`(()=>{
    const a = __em3d, H = a.renderer.domElement.clientHeight, Wc = a.renderer.domElement.clientWidth, k = Math.tan(a.camera.fov * Math.PI / 360);
    const libre = a.areaLibre(), chicos = [], fuera = []; let n = 0, menor = 99;
    const p = a.camera.position.clone(), s = a.camera.position.clone();
    a.camera.updateMatrixWorld();
    a.scene.traverseVisible((o) => {
      if (!o.isSprite || !(o.userData.letrero || o.userData.minPx) || o.material.opacity < 0.5) return;
      o.getWorldPosition(p); o.getWorldScale(s);
      const prof = -p.clone().applyMatrix4(a.camera.matrixWorldInverse).z; if (prof <= 0) return;
      const ppu = H / (2 * prof * k), img = o.material.map.image, tam = o.material.map.userData.tam || (img.height === 106 ? 72 : 46); // el tamaño de letra con que se dibujó la textura
      const px = s.y * ppu * tam / img.height, dice = (o.userData.dice || '').replace(/\\n/g, ' ');
      n++; menor = Math.min(menor, px);
      if (px < 12.9) chicos.push(dice + ' (' + px.toFixed(1) + ' px)');
      if (!o.userData.letrero) return;
      p.project(a.camera);
      const x = (p.x + 1) / 2 * Wc, y = (1 - p.y) / 2 * H, w = s.x * ppu, al = s.y * ppu;
      const x0 = x - o.center.x * w, y0 = y - (1 - o.center.y) * al;
      // margen: un letrero puede asomar un poco en el borde de la zona libre sin meterse bajo un recuadro
      if (x0 < libre.x0 - 10 || x0 + w > libre.x1 + 10 || y0 < libre.y0 - 30 || y0 + al > libre.y1 + 10) fuera.push(dice + ' [' + Math.round(x0) + ',' + Math.round(y0) + ' ' + Math.round(w) + '×' + Math.round(al) + ']');
    });
    return { n, menor: +menor.toFixed(1), chicos, fuera };
  })()`);
  // captura + solapes + letreros, con el panel abierto y oculto
  // en el Modo docente no hay recuadro que abrir ni ocultar: se revisa la sala, tal como se proyecta
  async function revisar(nombre) {
    const sala = await js(`!!__em3d.ajustes.docente`);
    for (const estado of sala ? ['sala'] : ['abierto', 'oculto']) {
      if (!sala) await panel(estado); await esperar(1300); await mouseFuera(); await esperar(300);
      const s = await solapes();
      comprobar(!s.length, `${nombre} [${estado}] sin solapes${s.length ? `: ${s.join(' · ')}` : ''}`);
      const L = await letreros();
      comprobar(!L.chicos.length, `${nombre} [${estado}] letreros de 13 px o más (${L.n}, el menor ${L.menor})${L.chicos.length ? `: ${[...new Set(L.chicos)].slice(0, 6).join(' · ')}` : ''}`);
      comprobar(!L.fuera.length, `${nombre} [${estado}] letreros dentro de la zona libre${L.fuera.length ? `: ${L.fuera.slice(0, 6).join(' · ')}` : ''}`);
      await foto(`${nombre}-${estado}`);
    }
    if (!sala) await panel('abierto'); await esperar(500);
  }
  return { W, foto, enPantalla, tocar, vida, seccion, anuncio, alFinal, jugar, rapido, responder, hayPregunta, abrirPreguntas, cerrarPreguntas, textoPregunta, letreros, revisar };
}
