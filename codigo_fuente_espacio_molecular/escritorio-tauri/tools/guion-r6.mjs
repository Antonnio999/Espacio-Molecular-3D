// Bloque R6 de AUDITORIA_REPARACION_111.md: Entorno, modelos atómicos y Arma un átomo, con clics reales.
//   node tools/probar-clics.mjs --guion=r6 --salida=r6        (antes: node ../tools/build.mjs)
//   R6=controles,toques,chon,bio,democrito,thomson,rutherford,bohr,cuantico,chadwick,atomo,vistas
//   (variable de entorno) para correr solo algunas partes

const PARTES = (process.env.R6 || 'controles,toques,chon,bio,democrito,thomson,rutherford,bohr,cuantico,chadwick,atomo,vistas').split(',');

export async function correr(h) {
  const { js, esperar, log, comprobar, falla, clic, clicEn, mouseFuera, panel: ponerPanel, girar, captura, solapes, ir, ponerTam, tam } = h;
  // en celular «Leer» es una hoja que tapa la escena: se prueba como se entra, con ella cerrada
  const movil = tam[0] <= 900, panel = (e) => ponerPanel(movil && e === 'abierto' ? 'oculto' : e);
  // lo que vive dentro de «Leer»: en celular se abre la hoja, se toca y se vuelve a cerrar para mirar la escena
  const hojaLeer = async (abierta) => { if (movil) { await ponerPanel(abierta ? 'abierto' : 'oculto'); await esperar(300); } };
  const rep = () => js(`(()=>{const b=document.querySelector('#barra .baccion'), p=document.querySelector('#barra .rp-paso[aria-current="step"]');
    return { estado: b?.dataset.estado, paso: p ? +p.dataset.paso : 0 };})()`);
  // puntos del escenario → píxeles de la pantalla
  const enPantalla = (x, y, z = 0) => js(`(()=>{const a=__em3d, q=a.camera.position.clone().set(${x},${y},${z}).project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];})()`);
  // todo lo que se ve de la escena (letreros incluidos) queda dentro de la zona libre
  const dentro = () => js(`(()=>{const a=__em3d, A=a.areaLibre(), R=a.renderer.domElement.getBoundingClientRect(), V=a.camera.position.constructor;
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    a.camera.updateMatrixWorld();
    for (const l of a.letreros.medir()) { if (l.op < 0.1) continue; x0=Math.min(x0,l.x); x1=Math.max(x1,l.x); y0=Math.min(y0,l.y); y1=Math.max(y1,l.y); }
    return { libre: [A.x0, A.x1, A.y0, A.y1].map(Math.round), letreros: [x0, x1, y0, y1].map(Math.round), ok: x0 >= A.x0 - 2 && x1 <= A.x1 + 2 && y0 >= A.y0 - 2 && y1 <= A.y1 + 2 };})()`);

  // en celular «Capas» abre una ventanita sobre la barra: para usar lo que queda debajo, primero se cierra (como lo haría la persona)
  const cerrarCapas = async (menos = '') => { if (movil && await js(`(()=>{const v=document.querySelector('.capas-caja'); return !!v && v.getClientRects().length>0 && !(${JSON.stringify(menos)} && v.querySelector('[data-r6="${menos}"]'));})()`)) await clic('.capas-b', '', { pausa: 300 }); };
  /* ---------- clic real en cada control de las secciones del bloque ---------- */
  async function controles() {
    const SECC = ['entorno-chon', 'entorno-bio', 'modelos-democrito', 'modelos-thomson', 'modelos-rutherford', 'modelos-bohr', 'modelos-cuantico', 'modelos-chadwick', 'atomo-armar', 'atomo-particulas'];
    const firma = () => js(`(()=>{const a=__em3d, o=[...document.querySelectorAll('#panel, #barra, #ficha, .panel-der, #anuncio')].map(e=>e.hidden?'':e.innerText).join('|');
      const c=[...document.querySelectorAll('#app button, #app input, #app select')].map(e=>[e.getAttribute('aria-pressed'), e.getAttribute('aria-selected'), e.checked, e.value, e.dataset.estado, e.offsetParent?1:0].join()).join(';');
      let n=0; a.scene.traverseVisible(()=>n++);
      return o + c + n + a.camera.position.toArray().map(v=>v.toFixed(0)).join();})()`);
    for (const s of SECC) {
      await ir(s, 1500); await panel('abierto'); await mouseFuera();
      const listar = () => js(`[...document.querySelectorAll('#barra button, .panel-der button')].filter(e => e.getBoundingClientRect().width > 0 && !e.disabled && !e.closest('.linea, .linea-env') && !e.classList.contains('hoja-x')).map((e) => { e.dataset.r6 = e.dataset.r6 || String(Math.random()).slice(2, 9);
        return { id: e.dataset.r6, t: (e.getAttribute('aria-label') || e.textContent).replace(/\\s+/g,' ').trim(), elegido: e.classList.contains('segb') && e.getAttribute('aria-pressed') === 'true', selector: e.classList.contains('segb') }; })`);
      const hechos = new Set(), muertos = [];
      let n = 0;
      for (let vuelta = 0; vuelta < 60; vuelta++) {
        // primero los botones sueltos de la vista a la vista; los selectores (que la cambian), después
        const L = (await listar()).filter((x) => !hechos.has(x.t) && !x.elegido);
        const k = L.find((x) => !x.selector) || L[0];
        if (!k) break;
        hechos.add(k.t);
        const antes = await firma();
        if (k.t !== 'Capas') await cerrarCapas(k.id);
        if (!(await clic(`[data-r6="${k.id}"]`, '', { pausa: 700 }))) continue;
        n++;
        if (antes === (await firma())) muertos.push(k.t);
        await mouseFuera();
      }
      log(`  · ${s}: ${n} controles pulsados (${[...hechos].join(', ')})${muertos.length ? ` · sin cambio visible: ${muertos.join(', ')}` : ''}`);
    }
  }

  /* ---------- toques en objetos 3D ---------- */
  // toca en la pantalla el primer objeto que cumpla la condición (se prueba su centro y puntos alrededor)
  const tocar3d = async (condicion) => {
    const p = await js(`(()=>{const a=__em3d, V=a.camera.position.constructor, R=a.renderer.domElement.getBoundingClientRect(); let o=null;
      a.scene.traverseVisible((x)=>{ if (!o && (${condicion})) o=x; });
      if (!o) return null;
      const q=new V().setFromMatrixPosition(o.matrixWorld).project(a.camera); return [R.left+(q.x+1)/2*R.width, R.top+(1-q.y)/2*R.height];})()`);
    if (!p) return false;
    await clicEn(p[0], p[1] + 9); await esperar(700);
    return true;
  };
  const ficha = () => js(`(()=>{const f=document.getElementById('ficha'); return f.hidden ? '' : f.querySelector('h2').textContent;})()`);
  async function toques() {
    log('\n== Toques en 3D ==');
    await ir('entorno-chon', 2000); await panel('abierto');
    for (const [s, n] of [['C', 'Carbono'], ['H', 'Hidrógeno'], ['O', 'Oxígeno'], ['N', 'Nitrógeno']]) {
      await tocar3d(`x.userData.chon === '${s}'`);
      comprobar((await ficha()).includes(n), `CHON: tocar la esfera ${s} abre “${await ficha()}”`);
    }
    await ir('entorno-bio', 2200);
    await tocar3d(`x.userData.atomo && x.userData.atomo.s === 'N'`);
    // los átomos de Biomoléculas van en lote: si no hay malla visible, se toca por su lugar
    let t = await ficha();
    if (!t) {
      const p = await js(`(()=>{const a=__em3d, R=a.renderer.domElement.getBoundingClientRect(); let m=null; a.scene.traverse((x)=>{ if (!m && x.userData.atomo && x.userData.atomo.s==='N') m=x; });
        const q=a.camera.position.clone().copy(m.userData.atomo.p).project(a.camera); return [R.left+(q.x+1)/2*R.width, R.top+(1-q.y)/2*R.height];})()`);
      await clicEn(p[0], p[1]); await esperar(700); t = await ficha();
    }
    comprobar(!!t, `Biomoléculas: tocar un átomo abre su ficha (“${t}”)`);
    await ir('modelos-democrito', 1500);
    await clic('#barra .segb', 'Modelo', { pausa: 1500 });
    const p = await js(`(()=>{const a=__em3d, V=a.camera.position.constructor, R=a.renderer.domElement.getBoundingClientRect(); let m=null;
      a.scene.traverseVisible((x)=>{ if (!m && x.isMesh && x.geometry.type==='SphereGeometry' && x.material.color && x.material.color.getHexString()==='4a90e2') m=x; });
      const q=new V().setFromMatrixPosition(m.matrixWorld).project(a.camera); return [R.left+(q.x+1)/2*R.width, R.top+(1-q.y)/2*R.height];})()`);
    await clicEn(p[0], p[1]); await esperar(500);
    comprobar(await js(`document.body.innerText.includes('Resbalan unos sobre otros')`), 'Demócrito → Modelo: tocar un átomo explica su forma');
    await mouseFuera();
    await captura(`democrito-modelo-${tam[0]}`);
  }

  /* ---------- CHON: 10 fotos en 5 s ---------- */
  async function chon() {
    log('\n== CHON ==');
    await ir('entorno-chon', 2000); await panel('abierto'); await mouseFuera();
    const medir = () => js(`(()=>{const a=__em3d, V=a.camera.position.constructor, out={};
      a.scene.traverse((m)=>{ if (!m.userData.chon) return;
        const c=new V().setFromMatrixPosition(m.matrixWorld), sim=m.children.find(x=>x.isSprite), g=m.parent;
        const et=g.children.find(x=>x.isSprite), brazo=g.children.find(x=>x.isMesh && x!==m);
        out[m.userData.chon]={ y: c.y, sim: new V().setFromMatrixPosition(sim.matrixWorld).distanceTo(c), et: new V().setFromMatrixPosition(et.matrixWorld).distanceTo(c), brazo: new V().setFromMatrixPosition(brazo.matrixWorld).distanceTo(c) };
      }); return out;})()`);
    const fotos = [];
    for (let i = 0; i < 10; i++) {
      fotos.push(await medir());
      await captura(`chon-${String(i + 1).padStart(2, '0')}-${tam[0]}`);
      await esperar(420);
    }
    for (const s of ['C', 'H', 'O', 'N']) {
      const rango = (k) => { const v = fotos.map((f) => f[s][k]); return [Math.min(...v), Math.max(...v)]; };
      const [y0, y1] = rango('y'), fijo = ['sim', 'et', 'brazo'].every((k) => rango(k)[1] - rango(k)[0] < 0.002);
      comprobar(fijo && y1 - y0 > 0.1, `${s}: la esfera sube y baja ${(y1 - y0).toFixed(2)}; símbolo a ${rango('sim').map((v) => v.toFixed(3)).join('–')}, letrero a ${rango('et')[0].toFixed(3)}, brazo a ${rango('brazo')[0].toFixed(3)}`);
    }
    for (const [g, nombre] of [[90, 90], [90, 180]]) { await girar(g); await captura(`chon-giro${nombre}-${tam[0]}`); }
  }

  /* ---------- biomoléculas ---------- */
  async function bio() {
    log('\n== Biomoléculas ==');
    await ir('entorno-bio', 2200); await panel('abierto'); await mouseFuera();
    const r = await js(`(()=>{const a=__em3d, V=a.camera.position.constructor, H=a.renderer.domElement.clientHeight, W=a.renderer.domElement.clientWidth;
      const nombres=[], atomos=[];
      a.scene.traverseVisible((o)=>{ if (o.isSprite && !o.material.sizeAttenuation) nombres.push(o); if (o.userData.atomo) atomos.push(o); });
      // componentes: átomos unidos por enlaces
      const comps=new Map(); for (const m of atomos) { const at=m.userData.atomo; if (!comps.has(at.comp)) comps.set(at.comp, []); comps.get(at.comp).push(at); }
      const cajas=[...comps.values()].map((L)=>{ const rad=(x)=>x.mesh.scale.x; return { x0: Math.min(...L.map(x=>x.p.x-rad(x))), x1: Math.max(...L.map(x=>x.p.x+rad(x))), y0: Math.min(...L.map(x=>x.p.y-rad(x))), y1: Math.max(...L.map(x=>x.p.y+rad(x))) }; });
      let hueco=1e9; for (let i=0;i<cajas.length;i++) for (let j=i+1;j<cajas.length;j++) { const A=cajas[i], B=cajas[j]; const dx=Math.max(B.x0-A.x1, A.x0-B.x1), dy=Math.max(B.y0-A.y1, A.y0-B.y1); hueco=Math.min(hueco, Math.max(dx, dy)); }
      // cada nombre: centrado y debajo de su molécula
      const lugar=nombres.map((s)=>{ const p=s.position; const c=cajas.reduce((m,k)=>Math.abs((k.x0+k.x1)/2-p.x)+Math.abs(k.y0-p.y)<Math.abs((m.x0+m.x1)/2-p.x)+Math.abs(m.y0-p.y)?k:m); return { t: s.userData.dice, dx: Math.abs((c.x0+c.x1)/2-p.x), bajo: c.y0-p.y, arriba: s.center.y }; });
      // en la pantalla: que no se pisen entre sí
      const rects=nombres.map((s)=>{ const q=new V().setFromMatrixPosition(s.matrixWorld).project(a.camera); const k=H/(2*Math.tan(a.camera.fov*Math.PI/360)); const w=s.scale.x*k, h=s.scale.y*k; const x=(q.x+1)/2*W, y=(1-q.y)/2*H; return { x0: x-s.center.x*w, x1: x+(1-s.center.x)*w, y0: y-(1-s.center.y)*h, y1: y+s.center.y*h, h }; });
      let pisan=0; for (let i=0;i<rects.length;i++) for (let j=i+1;j<rects.length;j++) { const A=rects[i], B=rects[j]; if (Math.min(A.x1,B.x1)-Math.max(A.x0,B.x0)>2 && Math.min(A.y1,B.y1)-Math.max(A.y0,B.y0)>2) pisan++; }
      const L=a.areaLibre();
      return { moleculas: cajas.length, nombres: nombres.length, hueco, lugar, pisan, alto: Math.min(...rects.map(x=>x.h)), fuera: rects.filter(x=>x.x0<L.x0-2||x.x1>L.x1+2||x.y0<L.y0-2||x.y1>L.y1+2).length };})()`);
    comprobar(r.moleculas === 6 && r.nombres === 6, `${r.moleculas} moléculas y ${r.nombres} nombres (uno por molécula)`);
    comprobar(r.hueco >= 5 - 0.01, `entre molécula y molécula quedan ${r.hueco.toFixed(2)} unidades o más`);
    comprobar(r.lugar.every((x) => x.dx < 0.05 && x.bajo > 0.1 && x.arriba === 1), `cada nombre va debajo y centrado (${r.lugar.map((x) => x.t.split(' · ')[0]).join(', ')})`);
    comprobar(r.pisan === 0 && r.fuera === 0 && r.alto >= 12, `nombres sin encimarse (${r.pisan}), dentro de la zona libre (${r.fuera} fuera), de ${r.alto.toFixed(0)} px de alto`);
    await captura(`bio-${tam[0]}`);
  }

  /* ---------- Demócrito ---------- */
  const escenaDem = () => js(`(()=>{let c=null, l=null, e=null; __em3d.scene.traverse((o)=>{ if (o.isInstancedMesh && o.userData.corte) l=o; else if (o.isInstancedMesh && o.geometry.type==='BoxGeometry') c=o; else if (o.isInstancedMesh && o.geometry.type==='SphereGeometry') e=o; });
    let cont=''; __em3d.scene.traverseVisible((o)=>{ const d=o.userData.dice||''; if (/^(Todavía sin|División)/.test(d)) cont=d; });
    const m=c.instanceMatrix.array; let x=0; for (let i=0;i<c.count;i++) x=Math.max(x, Math.abs(m[i*16+12]));
    return { cubos: c.count, esferas: e.count, lineas: l.visible ? l.count : 0, cont, ancho: x };})()`);
  async function democrito() {
    log('\n== Demócrito ==');
    await ir('modelos-democrito', 1800); await panel('abierto'); await mouseFuera();
    for (let n = 1; n <= 4; n++) {
      // anota cuánto dura el corte, mirando el contador (al terminar agrega “· …”)
      await js(`(()=>{ clearInterval(window.__cr); window.__corte=[]; let ini=0; window.__cr=setInterval(()=>{ let t=''; __em3d.scene.traverseVisible((o)=>{ const d=o.userData.dice||''; if (d.startsWith('División ${n} ')) t=d; });
        if (t && !ini) ini=performance.now(); if (t.includes('·')) { window.__corte=[(performance.now()-ini)/1000]; clearInterval(window.__cr); } }, 30); })()`);
      await clic('#barra .btn', 'Dividir', { pausa: 100 });
      await mouseFuera();
      await esperar(200);
      const a = await escenaDem();
      if (n === 1 || n === 3) await captura(`democrito-${n}-linea-${tam[0]}`);
      await esperar(900);
      const b = await escenaDem();
      if (n === 1 || n === 3) await captura(`democrito-${n}-parte-${tam[0]}`);
      await esperar(1900);
      const c = await escenaDem(), dur = await js(`window.__corte[0] || 0`);
      await captura(`democrito-${n}-fin-${tam[0]}`);
      comprobar(a.lineas > 0 && a.cubos === 8 ** (n - 1) && c.lineas === 0 && (n < 4 ? c.cubos === 8 ** n : c.esferas === 512) && c.ancho >= b.ancho - 0.01,
        `corte ${n}: línea en ${a.cubos} trozo(s) → ${n < 4 ? `${c.cubos} trozos` : `${c.esferas} átomos`} · “${c.cont}”`);
      comprobar(dur >= 2.45 && dur < 3.2, `corte ${n}: dura ${dur.toFixed(2)} s`);
    }
    await clic('#barra .btn', 'Dividir', { pausa: 600 });
    comprobar((await escenaDem()).esferas === 512, 'un quinto “Dividir” no rehace nada y avisa que ya son átomos');
    await clic('#barra .btn', 'Volver a empezar', { pausa: 700 });
    const d = await escenaDem();
    comprobar(d.cubos === 1 && d.esferas === 0 && d.cont === 'Todavía sin dividir', `vuelve al principio: “${d.cont}”`);
  }

  /* ---------- Thomson ---------- */
  async function thomson() {
    log('\n== Thomson → Modelo ==');
    await ir('modelos-thomson', 1800); await panel('abierto');
    await clic('#barra .segb', 'Modelo', { pausa: 1600 }); await mouseFuera();
    let antes = 0;
    for (const g of [0, 90, 180]) {
      await girar(g - antes); antes = g; await esperar(400);
      const L = await js(`(()=>{const a=__em3d, V=a.camera.position.constructor, H=a.renderer.domElement.clientHeight, out=[];
        a.scene.traverseVisible((s)=>{ if (!s.isSprite || s.userData.dice !== '−') return; const e=s.parent;
          const c=new V().setFromMatrixPosition(e.matrixWorld), p=new V().setFromMatrixPosition(s.matrixWorld);
          const haciaCam=a.camera.position.clone().sub(c).normalize();
          const d=-p.clone().applyMatrix4(a.camera.matrixWorldInverse).z;
          // el electrón está en la mitad de adelante del átomo
          out.push({ delante: e.position.dot(a.camera.position.clone().sub(a.controls.target).normalize()) > 0, fuera: p.distanceTo(c)/e.scale.x, mira: p.clone().sub(c).normalize().dot(haciaCam), px: s.getWorldScale(new V()).y*H/(2*d*Math.tan(a.camera.fov*Math.PI/360)) });
        }); return out;})()`);
      const delante = L.filter((x) => x.delante);
      comprobar(L.length === 14 && delante.length > 3 && delante.every((x) => x.fuera > 1.02 && x.mira > 0.99 && x.px >= (movil ? 11 : 12)),
        `a ${g}°: ${delante.length} electrones del frente con su “−” por fuera y mirando (el más chico ${Math.min(...delante.map((x) => x.px)).toFixed(0)} px)`);
      await captura(`thomson-${g}-${tam[0]}`);
    }
    const d = await dentro();
    comprobar(d.ok, `modelo encuadrado: letreros dentro de la zona libre ${JSON.stringify(d)}`);
  }

  /* ---------- Rutherford ---------- */
  async function rutherford() {
    log('\n== Rutherford: rebotes resaltados ==');
    await ir('modelos-rutherford', 1500); await panel('abierto'); await mouseFuera();
    // cuánto vive cada resalte
    const vidas = await js(`new Promise((ok)=>{ const vistos=new Map(), listos=[], previos=new Set(); const t0=performance.now();
      __em3d.scene.traverseVisible((o)=>{ if (o.userData.rebote) previos.add(o); }); // los que ya estaban no se miden
      const paso=()=>{ const ahora=performance.now(), hay=new Set();
        __em3d.scene.traverseVisible((o)=>{ if (o.userData.rebote && !previos.has(o)) { hay.add(o); if (!vistos.has(o)) vistos.set(o, ahora); } });
        for (const [o, ini] of vistos) if (!hay.has(o)) { listos.push((ahora-ini)/1000); vistos.delete(o); }
        if (ahora-t0 < 6000 && listos.length < 8) requestAnimationFrame(paso); else ok(listos); };
      requestAnimationFrame(paso); })`);
    comprobar(vidas.length >= 4 && vidas.every((v) => v > 0.9 && v < 1.15), `${vidas.length} rebotes resaltados, cada uno ${vidas.map((v) => v.toFixed(2)).join(' · ')} s`);
    await captura(`rutherford-${tam[0]}`);
    await clic('#barra .interr', 'Predicción con el modelo de Thomson', { pausa: 2500 });
    const n = await js(`(()=>{let n=0; __em3d.scene.traverseVisible((o)=>{ if (o.userData.rebote) n++; }); return n;})()`);
    comprobar(n === 0, 'con la predicción de Thomson no rebota ninguna');
  }

  /* ---------- Bohr ---------- */
  async function bohr() {
    log('\n== Bohr ==');
    await ir('modelos-bohr', 1500); await panel('abierto');
    await captura(`bohr-espectro-${tam[0]}`);
    const tope = await js(`(()=>{const c=__em3d.controls; return [c.minAzimuthAngle, c.maxAzimuthAngle].map(v=>Math.round(v*180/Math.PI));})()`);
    comprobar(!Number.isFinite(tope[0]) && !Number.isFinite(tope[1]), `Experimento: el giro es libre, sin tope horizontal (Fase 10A) (${tope.join('° a ')}°)`);
    await clic('#barra .segb', 'Modelo', { pausa: 1700 });
    await clic('#barra .segb', 'Salto ×1', { pausa: 300 }); await mouseFuera(); // la velocidad elegida se recuerda
    await captura(`bohr-modelo-${tam[0]}`);
    const d = await dentro();
    comprobar(d.ok, `encuadre hasta n = 5: letreros dentro de la zona libre ${JSON.stringify(d)}`);
    const orbitas = await js(`(()=>{const a=__em3d, A=a.areaLibre(), V=a.camera.position.constructor, R=a.renderer.domElement.getBoundingClientRect(); const r=1.3+5*1.25;
      const P=[[0,r],[0,-r],[r,0],[-r,0]].map(([x,y])=>{const q=new V(x,y,0).project(a.camera); return [(q.x+1)/2*R.width, (1-q.y)/2*R.height];}); return P.every(([x,y])=>x>=A.x0&&x<=A.x1&&y>=A.y0&&y<=A.y1);})()`);
    comprobar(orbitas, 'la órbita n = 5 entra entera');
    // salto completo, mirando lo que hay en la escena cada 25 ms
    const seguir = () => js(`(()=>{ clearInterval(window.__bs); window.__b=[]; const t0=performance.now();
      window.__bs=setInterval(()=>{ let e=null, f=false, r=''; __em3d.scene.traverse((o)=>{ if (o.userData.saltarin) e=o; if (o.userData.foton && o.visible) f=true; if (o.isSprite && o.visible && /un fotón$/.test(o.userData.dice||'')) r=o.userData.dice; });
        window.__b.push([(performance.now()-t0)/1000, Math.hypot(e.position.x, e.position.y), f, r, Math.atan2(e.position.y, e.position.x)]); }, 25); })()`);
    const tramo = (L, cond) => { const i = L.findIndex(cond); if (i < 0) return null; let j = i; while (j + 1 < L.length && cond(L[j + 1])) j++; return [L[i][0], L[j][0]]; };
    const salto = async (nivel, vel, nombreFoto) => {
      const [x, y] = await enPantalla(0, 1.3 + nivel * 1.25, 0);
      await seguir();
      const t0 = await js(`performance.now()`);
      await clicEn(x, y);
      await mouseFuera();
      if (nombreFoto) {
        await esperar(900 / vel); await captura(`bohr-${nombreFoto}-1-${tam[0]}`);
        await esperar(1200 / vel); await captura(`bohr-${nombreFoto}-2-${tam[0]}`);
        await esperar(1100 / vel); await captura(`bohr-${nombreFoto}-3-${tam[0]}`);
      }
      await js(`new Promise((ok)=>{ const t=()=>{ let r=false; __em3d.scene.traverse((o)=>{ if (o.userData.foton) r=true; }); if (!r && performance.now()-${t0} > 500) ok(); else setTimeout(t, 25); }; t(); })`);
      const total = (await js(`performance.now()`) - t0) / 1000;
      await esperar(150);
      const L = await js(`(()=>{clearInterval(window.__bs); return window.__b;})()`);
      const r1 = 1.3 + nivel * 1.25, r0 = L[0][1];
      const fot = tramo(L, (p) => p[2]), mov = tramo(L, (p) => Math.abs(p[1] - r0) > 0.02 && Math.abs(p[1] - r1) > 0.02), rot = L.find((p) => p[3]);
      const quieto = L.filter((p) => p[0] < total - 0.3 && p[3]).every((p, _, A) => Math.abs(p[4] - A[0][4]) < 0.01);
      return { total, foton: fot && fot[1] - fot[0], movimiento: mov && mov[1] - mov[0], inicioFoton: fot && fot[0], inicioSalto: mov && mov[0], rotulo: rot && rot[3], inicioRotulo: rot && rot[0], quieto, llega: Math.abs(L[L.length - 1][1] - r1) < 0.01 };
    };
    const s = await salto(3, 1, 'sube');
    comprobar(s.total >= 3.5 && s.llega, `salto de n = 1 a n = 3 completo: ${s.total.toFixed(2)} s`);
    comprobar(s.foton > 1.65 && s.foton < 1.95 && s.movimiento > 1.2 && s.inicioSalto - (s.inicioFoton + s.foton) > 0.75 && s.quieto,
      `primero el fotón (${s.foton.toFixed(2)} s), pausa y “${s.rotulo}”, después el salto (${s.movimiento.toFixed(2)} s visibles de 1,5); pausa de ${(s.inicioSalto - s.inicioFoton - s.foton).toFixed(2)} s`);
    const nivel = () => js(`document.querySelector('#panel .diag-niveles [aria-pressed="true"]')?.dataset.n`);
    comprobar((await nivel()) === '3', 'al llegar, el diagrama marca n = 3');
    const b = await salto(1, 1, 'baja');
    comprobar(b.total >= 3.5 && b.llega && b.inicioFoton - (b.inicioSalto + b.movimiento) > 0.75, `al bajar (${b.rotulo}): salto, pausa de ${(b.inicioFoton - b.inicioSalto - b.movimiento).toFixed(2)} s y fotón de ${b.foton.toFixed(2)} s; total ${b.total.toFixed(2)} s`);
    await clic('#barra .segb', 'Salto ×0,5', { pausa: 300 });
    const l = await salto(2, 0.5);
    comprobar(l.total / s.total > 1.85 && l.total / s.total < 2.15 && l.llega, `a ×0,5 dura ${l.total.toFixed(2)} s (${(l.total / s.total).toFixed(2)} veces)`);
    await clic('#barra .segb', 'Salto ×1', { pausa: 300 });
    // tocar otra órbita a medio salto avisa y no rompe el salto
    await hojaLeer(true);
    await clic('#panel .diag-niveles [data-n="4"]', '', { pausa: 500 });
    await clic('#panel .diag-niveles [data-n="1"]', '', { pausa: 200 });
    // los avisos hacen fila: este sale cuando ya se alcanzó a leer el anterior, siempre antes de que el salto termine
    const aviso = await js(`new Promise((ok)=>{const t0=performance.now(); const f=()=>{ if (document.body.innerText.includes('termine este salto')) ok(true); else if (performance.now()-t0>3000) ok(false); else setTimeout(f,100); }; f();})`);
    comprobar(aviso, 'tocar otro nivel a medio salto avisa “Espere a que termine este salto”');
    await hojaLeer(false);
    await esperar(4500);
    const r4 = await js(`(()=>{let e; __em3d.scene.traverse((o)=>{ if (o.userData.saltarin) e=o; }); return Math.hypot(e.position.x, e.position.y);})()`);
    comprobar(Math.abs(r4 - (1.3 + 4 * 1.25)) < 0.01, 'y el salto en curso llega a n = 4');
  }

  /* ---------- mecanocuántico ---------- */
  async function cuantico() {
    log('\n== Mecanocuántico ==');
    await ir('modelos-cuantico', 2500); await panel('abierto'); await mouseFuera();
    const cont = () => js(`+([...document.querySelectorAll('#panel .ley')].find(e=>e.textContent.includes('Electrones en la pantalla'))?.querySelector('b').textContent || -1)`);
    const a = await cont(); await esperar(700); const b = await cont();
    comprobar(a > 0 && b > a, `el contador avanza (${a} → ${b})`);
    await clic('#barra .btn', 'Limpiar pantalla', { pausa: 100 });
    const c = await cont();
    comprobar(c < 60, `“Limpiar pantalla” responde (contador en ${c})`);
    await clic('#barra .interr', 'Mirar por cuál rendija pasa', { pausa: 600 });
    comprobar(await js(`[...document.querySelectorAll('#barra .interr')].some(b=>b.getAttribute('aria-pressed')==='true')`), '“Mirar por cuál rendija pasa” responde');
    const tope = await js(`(()=>{const c=__em3d.controls; return [c.minAzimuthAngle, c.maxAzimuthAngle].map(v=>Math.round(v*180/Math.PI));})()`);
    comprobar(!Number.isFinite(tope[0]) && !Number.isFinite(tope[1]), `Experimento: giro libre, sin tope horizontal (Fase 10A) (${tope.join('° a ')}°)`);
    await captura(`cuantico-${tam[0]}`);
    await cerrarCapas(); await clic('#barra .segb', 'Modelo', { pausa: 1500 });
    const libre = await js(`__em3d.controls.minAzimuthAngle === -Infinity`);
    comprobar(libre, 'en Modelo el giro queda libre');
  }

  /* ---------- Chadwick ---------- */
  // dentro: completa en la pantalla y sin que la tape el panel (en un celular acostado la zona libre es más angosta que la pantalla:
  // esquiva el título y los botones de arriba, que están lejos de la ecuación)
  const ecu = () => js(`(()=>{const e=document.querySelector('.ecuacion-fija .ecf'); if (!e) return null; const r=e.getBoundingClientRect(), b=document.getElementById('barra').getBoundingClientRect(), A=__em3d.areaLibre(),
      p=document.getElementById('panel').getBoundingClientRect(), tapa=p.width>0 && p.height>0 && r.left<p.right-1 && r.right>p.left+1 && r.top<p.bottom-1 && r.bottom>p.top+1;
    return { texto: e.querySelector('.ecf-fila').innerText.replace(/\\s+/g,''), on: [...e.querySelectorAll('.ecf-p')].map((p,i)=>p.classList.contains('on')?i:-1).filter(i=>i>=0).join(), nota: e.querySelector('.ecf-nota').innerText, sobre: b.top - r.bottom, dentro: r.left >= -1 && r.right <= innerWidth + 1 && !tapa, libre: A.y1 <= r.top };})()`);
  async function chadwick() {
    log('\n== Chadwick ==');
    await ir('modelos-chadwick', 2000); await panel('abierto'); await mouseFuera();
    let e = await ecu();
    comprobar(e && e.sobre >= 0 && e.sobre < 20 && e.dentro && e.libre && e.on === '', `ecuación fija sobre la barra (a ${Math.round(e.sobre)} px), sin nada resaltado al partir: ${e.texto}`);
    const sueltos = await js(`(()=>{let n=0; __em3d.scene.traverseVisible((o)=>{ if (o.isSprite && ['+','→'].includes(o.userData.dice) && o.position.y > 2) n++; }); return n;})()`);
    comprobar(sueltos === 0, 'ya no quedan los letreros 3D de la ecuación');
    await clic('#barra .baccion', 'Lanzar', { pausa: 300 }); await mouseFuera();
    const vistos = [];
    for (const [paso, espera] of [[1, 900], [2, 900], [3, 1200]]) {
      const t0 = Date.now();
      while ((await rep()).paso !== paso && Date.now() - t0 < 15000) await esperar(80);
      await esperar(espera);
      e = await ecu(); vistos.push(e.on);
      comprobar(e.nota.length > 10, `paso ${paso}: resalta [${e.on}] · ${e.nota}`);
      await captura(`chadwick-paso${paso}-${tam[0]}`);
    }
    comprobar(vistos.join('|') === '2|0,2,4,6|6', 'el resaltado sigue los pasos: ⁴He → toda la reacción → ¹n');
    await panel('oculto'); await esperar(900);
    e = await ecu();
    comprobar(e.sobre >= 0 && e.sobre < 20 && e.dentro && e.libre, 'con el panel oculto sigue en su lugar');
    await captura(`chadwick-oculto-${tam[0]}`);
    await panel('abierto');
    await clic('#barra .rp-b', 'Volver al principio', { pausa: 500 });
    comprobar((await ecu()).on === '', '↺ quita el resaltado');
    await ir('modelos-millikan', 1200);
    comprobar((await ecu()) === null, 'al cambiar de sección la ecuación se va');
  }

  /* ---------- Arma un átomo y balanza ---------- */
  async function atomo() {
    log('\n== Arma un átomo ==');
    await ir('atomo-armar', 2000); await panel('abierto'); await mouseFuera();
    const mirar = async (nombre) => {
      await mouseFuera(); await esperar(1200);
      const r = await js(`(()=>{const a=__em3d, A=a.areaLibre(), L=a.letreros.medir(), t=L.find(l=>/p⁺ · .* e⁻$/.test(l.t)), pd=a.panelDer.getBoundingClientRect(), R=a.renderer.domElement.getBoundingClientRect(), V=a.camera.position.constructor;
        let s=null; a.scene.traverseVisible((o)=>{ if (o.userData.dice && /p⁺ · .* e⁻$/.test(o.userData.dice)) s=o; });
        a.camera.updateMatrixWorld();
        const k=R.height/(2*Math.tan(a.camera.fov*Math.PI/360)), p=new V().setFromMatrixPosition(s.matrixWorld), d=-p.clone().applyMatrix4(a.camera.matrixWorldInverse).z, q=p.clone().project(a.camera);
        const x=(q.x+1)/2*R.width, w=s.scale.x*k/d, hh=s.scale.y*k/d, y=(1-q.y)/2*R.height;
        const todo=L.filter(l=>l.op>0.1);
        return { titulo: [x-w/2, x+w/2, y-hh/2].map(Math.round), libre: [A.x0, A.x1, A.y0].map(Math.round), panel: Math.round(pd.left - R.left), capas: todo.filter(l=>/^n = /.test(l.t)).map(l=>Math.round(l.x)) };})()`);
      if (movil) comprobar(r.titulo[1] <= r.libre[1] + 2 && r.titulo[0] >= r.libre[0] - 2 && r.titulo[2] >= r.libre[2] - 2, `${nombre}: el título (${r.titulo.join(', ')}) queda dentro de la zona libre (${r.libre.join(', ')})`);
      else comprobar(r.titulo[1] <= r.panel - 4 && r.titulo[0] >= r.libre[0] - 2 && r.titulo[2] >= r.libre[2] - 2, `${nombre}: el título (${r.titulo.join(', ')}) queda al lado del panel derecho (empieza en ${r.panel}), no debajo`);
      const d = await dentro();
      comprobar(d.ok, `${nombre}: letreros de las capas dentro de la zona libre ${JSON.stringify(d)}`);
      await captura(`atomo-${nombre}-${tam[0]}`);
    };
    await mirar('carbono');
    if (!movil) await clic('.panel-der .pda-pest .segb', 'Resumen', { pausa: 900 }); // en celular ese panel es una hoja, cerrada
    await mirar('carbono-detalle');
    await js(`(()=>{const s=document.querySelector('.pd-sel'); s.value='36'; s.dispatchEvent(new Event('change'));})()`);
    await mirar('kripton-detalle');
    if (!movil) await clic('.panel-der .pda-pest .segb', 'Resumen', { pausa: 900 }); // en celular ese panel es una hoja, cerrada
    await mirar('kripton');
    log('\n== Partículas: la balanza ==');
    await ir('atomo-particulas', 2000); await panel('abierto'); await mouseFuera();
    const d = await dentro();
    const base = await enPantalla(0, -3.6, 1.2), A = await js(`__em3d.areaLibre()`);
    comprobar(d.ok && base[1] <= A.y1, `balanza encuadrada: base en y = ${Math.round(base[1])} px (zona libre hasta ${Math.round(A.y1)})`);
    await captura(`balanza-${tam[0]}`);
  }

  /* ---------- vistas en dos tamaños, con el panel abierto y oculto ---------- */
  async function vistas() {
    for (const t of [[1366, 768], [1920, 1080]]) {
      await ponerTam(t);
      for (const estado of ['abierto', 'oculto']) {
        log(`\n== Vistas ${t[0]}×${t[1]}, panel ${estado} ==`);
        const mirar = async (nombre) => {
          await mouseFuera(); await esperar(1100);
          const s = await solapes();
          comprobar(s.length === 0, `${nombre}: sin solapes${s.length ? ` (${s.join('; ')})` : ''}`);
          await captura(`v-${nombre}-${estado}-${t[0]}`);
        };
        for (const [sec, modelo] of [['entorno-chon'], ['entorno-bio'], ['modelos-democrito'], ['modelos-thomson', 1], ['modelos-rutherford'], ['modelos-bohr', 1], ['modelos-cuantico'], ['modelos-chadwick'], ['atomo-armar'], ['atomo-particulas']]) {
          await ir(sec, 1800); await panel(estado);
          if (modelo) await clic('#barra .segb', 'Modelo', { pausa: 1500 });
          await mirar(sec);
        }
      }
    }
    await ponerTam(tam);
    await panel('abierto');
  }

  const todo = { controles, toques, chon, bio, democrito, thomson, rutherford, bohr, cuantico, chadwick, atomo, vistas };
  for (const p of PARTES) {
    try { await todo[p](); } catch (e) { falla(`${p}: ${e.message}`); }
  }
}
