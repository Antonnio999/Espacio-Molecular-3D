// Bloque R5 de AUDITORIA_REPARACION_111.md: Enlace metálico y “Octeto y dueto”, con clics reales.
//   node tools/probar-clics.mjs --guion=r5 --salida=r5        (antes: node ../tools/build.mjs)
//   R5=metalico,golpe,controles,octeto,vistas  (variable de entorno) para correr solo algunas partes
//   R5_EL=Na,Cl  para probar en “octeto” solo algunos elementos

const PARTES = (process.env.R5 || 'metalico,golpe,controles,octeto,vistas').split(',');
const ELEMENTOS = (process.env.R5_EL || 'Na,Mg,Al,O,N,Cl,C,H,B,Ne').split(',');
const NOMBRE = { Na: 'Sodio', Mg: 'Magnesio', Al: 'Aluminio', O: 'Oxígeno', N: 'Nitrógeno', Cl: 'Cloro', C: 'Carbono', H: 'Hidrógeno', B: 'Boro', Ne: 'Neón', K: 'Potasio', Li: 'Litio', Ca: 'Calcio' };

export async function correr(h) {
  const { js, esperar, log, comprobar, clic, mouseFuera, panel, girar, captura, solapes, ir, ponerTam, tam } = h;

  // anota cuándo empieza cada paso del reproductor (para cronometrar lo que de verdad se ve)
  const cronometrar = () => js(`(()=>{ clearInterval(window.__crono); window.__pasos = [];
    let antes = '';
    window.__crono = setInterval(() => {
      const b = document.querySelector('#barra .rp-paso[aria-current="step"]'), e = document.querySelector('#barra .baccion');
      const k = (b ? b.dataset.paso : '-') + '|' + (e ? e.dataset.estado : '');
      if (k !== antes) { antes = k; window.__pasos.push([b ? +b.dataset.paso : 0, e ? e.dataset.estado : '', performance.now()]); }
    }, 40); })()`);
  // duración (s) de cada paso que se vio completo, con el reproductor en marcha
  const duraciones = async () => {
    await esperar(200); // que el cronómetro alcance a anotar el último cambio
    const L = await js(`window.__pasos`);
    const out = [];
    for (let i = 0; i + 1 < L.length; i++) if (L[i][0] && L[i][1] === 'corriendo') out.push({ paso: L[i][0], s: (L[i + 1][2] - L[i][2]) / 1000 });
    return out;
  };
  const estadoRep = () => js(`(()=>{const b=document.querySelector('#barra .baccion'), p=document.querySelector('#barra .rp-paso[aria-current="step"]'), r=b.querySelector('.ba-rel').style.transform.match(/scaleX\\(([^)]+)\\)/);
    return { estado: b.dataset.estado, paso: p ? +p.dataset.paso : 0, avance: r ? +r[1] : 0, vel: document.querySelector('#barra .rp-vel').textContent };})()`);
  const esperarEstado = async (quiero, tope = 60000) => {
    const t0 = Date.now();
    while ((await estadoRep()).estado !== quiero && Date.now() - t0 < tope) await esperar(100);
  };
  const cartel = () => js(`(()=>{const a=document.getElementById('anuncio'); return !a || a.hidden || !a.getBoundingClientRect().width ? '' : a.innerText.replace(/\\s+/g,' ');})()`);

  /* ---------- enlace metálico: etiquetas al girar ---------- */
  const iones = () => js(`(()=>{const a=__em3d, H=a.renderer.domElement.clientHeight, V=a.camera.position.constructor, out=[];
    a.scene.traverseVisible((m)=>{ if (m.userData.capa === undefined) return;
      const s=m.children.find(c=>c.isSprite); if (!s) { out.push({ sin: true }); return; }
      const p=new V().setFromMatrixPosition(s.matrixWorld), c=new V().setFromMatrixPosition(m.matrixWorld);
      const d=-p.clone().applyMatrix4(a.camera.matrixWorldInverse).z;
      const px=s.getWorldScale(new V()).y * H / (2 * d * Math.tan(a.camera.fov * Math.PI / 360));
      const haciaCam=a.camera.position.clone().sub(c).normalize();
      out.push({ px, frente: p.clone().sub(c).normalize().dot(haciaCam), radio: p.distanceTo(c) / m.scale.x, op: s.material.opacity, texto: s.userData.dice });
    }); return out;})()`);
  async function metalico() {
    log('\n== Enlace metálico: etiquetas (R5.1) ==');
    await ir('enlace-metalico', 2000);
    await panel('abierto'); await mouseFuera();
    let antes = 0;
    for (const g of [0, 45, 90, 180]) {
      await girar(g - antes); antes = g;
      await esperar(400);
      const L = await iones();
      const bien = L.filter((i) => !i.sin && i.frente > 0.99 && i.radio > 1.02 && i.op > 0.9 && i.px >= 12);
      comprobar(L.length === 45 && bien.length === 45, `a ${g}°: ${bien.length} de ${L.length} iones con su símbolo al frente y de 12 px o más (el más chico ${Math.min(...L.map((i) => i.px)).toFixed(1)} px)`);
      await captura(`metalico-${g}-${tam[0]}`);
    }
    for (const metal of ['Cobre', 'Aluminio', 'Hierro', 'Sodio']) {
      await clic('#barra .segb', metal, { pausa: 900 });
      const nota = await js(`[...document.querySelectorAll('#panel .ptxt.suave')].map(e=>e.textContent).find(t=>t.includes('red real')) || ''`);
      comprobar(nota.includes(metal.toLowerCase()) && /cúbica centrada en (el cuerpo|las caras)/.test(nota), `${metal}: ${nota.split('. ').pop()}`);
    }
    await clic('#barra .interr', 'Conectar a una pila', { pausa: 1600 });
    await captura(`metalico-pila-${tam[0]}`);
    const amp = await js(`(()=>{const a=__em3d; const q=a.camera.position.clone().set(0, ${3.5 + 5.25 + 1.1 + 0.55}, 0).project(a.camera); const r=a.renderer.domElement.getBoundingClientRect(); const y=r.top+(1-q.y)/2*r.height; return [y, a.areaLibre().y0];})()`);
    comprobar(amp[0] > amp[1], `con la pila, la ampolleta entra completa (borde de arriba en ${Math.round(amp[0])} px, zona libre desde ${Math.round(amp[1])} px)`);
  }

  /* ---------- golpear el metal ---------- */
  // cuántos electrones hay dentro de la capa de arriba, medida donde están sus iones
  const enCapa = () => js(`(()=>{const a=__em3d, io=[]; let mar=null;
    a.scene.traverseVisible((m)=>{ if (m.userData.capa === 2) io.push(m.position); if (m.userData.mar) mar=m; });
    const x0=Math.min(...io.map(p=>p.x)), x1=Math.max(...io.map(p=>p.x)), y=io[0].y, e=mar.instanceMatrix.array;
    let n=0; for (let i=0;i<mar.count;i++){ const x=e[i*16+12], yy=e[i*16+13]; if (Math.abs(yy-y)<=1.05 && x>=x0-1.6 && x<=x1+1.6) n++; }
    return { n, x0, x1, total: mar.count };})()`);
  async function golpe() {
    log('\n== Golpear el metal (R5.2) ==');
    await ir('enlace-metalico', 2000);
    await panel('abierto'); await mouseFuera();
    for (const metal of ['Sodio', 'Aluminio']) {
      await clic('#barra .segb', metal, { pausa: 900 });
      const a = await enCapa();
      await cronometrar();
      await clic('#barra .baccion', 'Golpear el metal', { pausa: 300 });
      await mouseFuera();
      for (let paso = 1; paso <= 5; paso++) {
        const t0 = Date.now();
        while ((await estadoRep()).paso !== paso && Date.now() - t0 < 20000) await esperar(80);
        await esperar([1600, 1900, 2800, 2000, 5200][paso - 1]);
        if (metal === 'Sodio') await captura(`golpe-paso${paso}-${tam[0]}`);
        const texto = await cartel();
        if (metal === 'Sodio') comprobar(texto.length > 20, `paso ${paso}: ${texto.slice(0, 110)}`);
      }
      await esperarEstado('hecho');
      const b = await enCapa();
      const dif = Math.abs(b.n - a.n) / a.n;
      comprobar(dif < 0.1 && b.x0 - a.x0 > 4, `${metal}: la capa de arriba avanzó ${(b.x0 - a.x0).toFixed(1)} y tiene ${a.n} electrones antes y ${b.n} después (${(dif * 100).toFixed(0)} % de diferencia)`);
      const d = await duraciones();
      comprobar(d.length >= 4 && d.every((x) => x.s >= 2.45), `${metal}: pasos de ${d.map((x) => x.s.toFixed(1)).join(' · ')} s`);
    }
  }

  /* ---------- pausa, retroceso y velocidad ---------- */
  async function controles() {
    for (const [seccion, preparar, boton] of [['enlace-metalico', null, 'Golpear el metal'], ['enlace-octeto', null, 'Animar']]) {
      log(`\n== Pausa, retroceso y velocidad: ${seccion} ==`);
      await ir(seccion, 2000);
      await panel('abierto');
      if (preparar) await preparar();
      await clic('#barra .baccion', boton, { pausa: 4200 });
      await clic('#barra .baccion', boton, { pausa: 400 }); // mismo botón: ahora pausa
      const foto = () => js(`(()=>{const o=[]; __em3d.scene.traverseVisible((m)=>{ if (m.userData.capa !== undefined) o.push(m.position.x); if (m.userData.viaja) o.push(m.position.x, m.position.y); }); return o;})()`);
      const a = await estadoRep(), fa = await foto(); await esperar(1500);
      const b = await estadoRep(), fb = await foto();
      comprobar(a.estado === 'pausado' && a.avance === b.avance && fa.length === fb.length && fa.every((v, i) => Math.abs(v - fb[i]) < 0.07), `en pausa todo queda quieto (avance ${a.avance.toFixed(2)} → ${b.avance.toFixed(2)})`);
      await clic('#barra .rp-paso[data-paso="1"]', '', { pausa: 300 });
      const c = await estadoRep();
      comprobar(c.paso === 1 && c.avance < a.avance, `el botón 1 retrocede al primer paso (avance ${c.avance.toFixed(2)})`);
      const medir = async () => { const x = (await estadoRep()).avance; const t0 = Date.now(); await esperar(2000); return ((await estadoRep()).avance - x) / ((Date.now() - t0) / 1000); };
      await clic('#barra .baccion', boton, { pausa: 200 }); // Fase 10A: elegir un paso deja en pausa; se echa a andar para medir la velocidad
      const v1 = await medir();
      await clic('#barra .rp-vel', '', { pausa: 100 });
      await clic('#barra .rp-vel', '', { pausa: 100 });
      const vel = (await estadoRep()).vel;
      await clic('#barra .rp-paso[data-paso="1"]', '', { pausa: 300 });
      await clic('#barra .baccion', boton, { pausa: 200 });
      const v05 = await medir();
      comprobar(vel === '×0,5' && v05 / v1 > 0.35 && v05 / v1 < 0.65, `${vel}: avanza a ${(v05 / v1).toFixed(2)} veces la velocidad normal`);
      await clic('#barra .rp-b', 'Volver al principio', { pausa: 900 });
      const d = await estadoRep();
      comprobar(d.estado === 'listo' && d.avance < 0.01, '↺ vuelve al principio');
    }
  }

  /* ---------- octeto y dueto ---------- */
  // electrones dibujados alrededor de cada átomo, por capa (las posiciones son las del momento)
  const atomos = () => js(`(()=>{const a=__em3d, V=a.camera.position.constructor, at=[], el=[];
    a.scene.traverseVisible((o)=>{ if (o.userData.atomo) at.push(o); if (o.userData.e) el.push(o); });
    const info = at.map((g)=>({ rol: g.userData.atomo.rol, s: g.userData.atomo.s, c: new V().setFromMatrixPosition(g.matrixWorld), k: g.getWorldScale(new V()).x, radios: g.userData.atomo.radios, capas: g.userData.atomo.radios.map(()=>0) }));
    let sueltos = 0;
    for (const m of el) { const p = new V().setFromMatrixPosition(m.matrixWorld); let ok = 0;
      for (const g of info) g.radios.forEach((r, i)=>{ if (Math.abs(Math.hypot(p.x - g.c.x, p.y - g.c.y) - r * g.k) < 0.09) { g.capas[i]++; ok++; } });
      if (!ok) sueltos++; }
    return { sueltos, atomos: info.map((g)=>({ rol: g.rol, s: g.s, capas: g.capas.filter((n, i)=>n > 0 || i < 1) })) };})()`);
  const tabla = () => js(`[...document.querySelectorAll('#panel .oct-cuenta tbody tr')].map(tr => [...tr.cells].map(td => td.textContent))`);
  async function elegir(s) {
    // se elige tocando su casilla en la tabla de la escena (1.4.1)
    if (!(await js(`__em3d.extra.octeto.enTabla()`))) { await js(`document.querySelector('.reproductor').reiniciar()`); await esperar(1500); }
    const p = await js(`(()=>{const a=__em3d, V=a.camera.position.constructor, v=new V(...a.extra.octeto.punto(${JSON.stringify(s)})).project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return {x:r.left+(v.x+1)/2*r.width, y:r.top+(1-v.y)/2*r.height};})()`);
    await h.clicEn(p.x, p.y); await esperar(1100);
  }
  async function octeto() {
    log('\n== Octeto y dueto (R5.3) ==');
    await ir('enlace-octeto', 2000);
    await panel('abierto'); await mouseFuera();
    for (const s of ELEMENTOS) {
      log(`— ${NOMBRE[s] || s}`);
      if (s === 'Na') await elegir('Cl');
      await elegir(s);
      await mouseFuera();
      if (s === 'Ne') {
        const apagado = await js(`document.querySelector('#barra .baccion').disabled`);
        comprobar(apagado, 'gas noble: no hay nada que animar (botón apagado)');
        await captura(`octeto-${s}-${tam[0]}`);
        continue;
      }
      await cronometrar();
      if (s === 'Na' || s === 'C') await captura(`octeto-${s}-vista-${tam[0]}`);
      await clic('#barra .baccion', 'Animar', { pausa: 200 });
      await mouseFuera();
      let previo = 0, junto = null, fin3 = null;
      const fotos = {};
      const t0 = Date.now();
      for (;;) {
        const e = await estadoRep();
        if (e.estado === 'hecho' || Date.now() - t0 > 90000) break;
        if (e.paso === 2 && !fotos[2]) { fotos[2] = 1; await esperar(1500); if (['Na', 'Al', 'O', 'C'].includes(s)) await captura(`octeto-${s}-paso2-${tam[0]}`); }
        if (e.paso === 3 && !fotos[3]) { fotos[3] = 1; await esperar(2600); fin3 = await atomos(); if (['Na', 'C'].includes(s)) await captura(`octeto-${s}-paso3-${tam[0]}`); }
        if (e.paso === 4 && !fotos[4]) { fotos[4] = 1; await esperar(3000); junto = { texto: await cartel(), tabla: await tabla(), porque: await js(`document.querySelector('#panel .oct-porque')?.innerText.replace(/\\s+/g,' ') || ''`) }; if (['Na', 'Al', 'O', 'C'].includes(s)) await captura(`octeto-${s}-paso4-${tam[0]}`); }
        previo = e.paso;
        await esperar(150);
      }
      const d = await duraciones();
      comprobar(d.length === 4 && d.every((x) => x.s >= 2.45), `4 pasos de ${d.map((x) => x.s.toFixed(1)).join(' · ')} s`);
      comprobar(fin3 && fin3.sueltos === 0, `todos los electrones terminan en la capa de algún átomo (sueltos: ${fin3 ? fin3.sueltos : '—'})`);
      // la tabla “Antes y después” contra lo dibujado
      const el = fin3.atomos.find((a) => a.rol === 'elegido'), fila = junto.tabla[1], valencia = el.capas[el.capas.length - 1];
      const comparte = fila[2].includes('compart');
      const cuadra = comparte ? fila[3].startsWith(String(valencia)) : el.capas.join(', ') === fila[3];
      comprobar(cuadra, `dibujado ${el.capas.join(', ')} · tabla: ${fila.join(' | ')}`);
      const comp = fin3.atomos.filter((a) => a.rol === 'companero');
      if (comp.length) log(`    compañeros: ${comp.map((a) => `${a.s} (${a.capas.join(', ')})`).join(' · ')}`);
      log(`    cartel: ${junto.texto.slice(0, 140)}`);
      if (['Na', 'Li', 'K', 'Mg', 'Ca', 'Al'].includes(s)) comprobar(/kJ\/mol/.test(junto.porque), `barras de ionización: ${junto.porque.match(/[\d ]+ kJ\/mol/g)?.join(' y ')}`);
      comprobar((await js(`__em3d.extra.octeto.enTabla()`)) === false, 'al terminar quedan a la vista el átomo y su gas noble');
    }
  }

  /* ---------- vistas en dos tamaños, con el panel abierto y oculto ---------- */
  async function vistas() {
    for (const t of [[1366, 768], [1920, 1080]]) {
      await ponerTam(t);
      for (const estado of ['abierto', 'oculto']) {
        log(`\n== Vistas ${t[0]}×${t[1]}, panel ${estado} ==`);
        const mirar = async (nombre) => {
          await mouseFuera(); await esperar(900);
          const s = await solapes();
          comprobar(s.length === 0, `${nombre}: sin solapes${s.length ? ` (${s.join('; ')})` : ''}`);
          await captura(`v-${nombre}-${estado}-${t[0]}`);
        };
        await ir('enlace-metalico', 2000); await panel(estado);
        await mirar('metalico');
        await clic('#barra .rp-paso[data-paso="3"]', '', { pausa: 100 }); await clic('#barra .baccion', '', { pausa: 3300 }); await clic('#barra .baccion', '', { pausa: 300 });
        await mirar('metalico-paso3');
        await clic('#barra .rp-paso[data-paso="5"]', '', { pausa: 100 }); await clic('#barra .baccion', '', { pausa: 5600 }); // Fase 10A: elegir un paso deja en pausa
        await mirar('metalico-comparar');
        await clic('#barra .interr', 'Conectar a una pila', { pausa: 1200 });
        await mirar('metalico-pila');
        await ir('enlace-octeto', 2000); await panel(estado);
        await mirar('octeto');
        await clic('#barra .rp-paso[data-paso="2"]', '', { pausa: 100 }); await clic('#barra .baccion', '', { pausa: 1500 }); await clic('#barra .baccion', '', { pausa: 300 });
        await mirar('octeto-paso2');
        await clic('#barra .rp-paso[data-paso="4"]', '', { pausa: 100 }); await clic('#barra .baccion', '', { pausa: 2500 }); await clic('#barra .baccion', '', { pausa: 300 });
        await mirar('octeto-paso4');
      }
    }
    await ponerTam(tam);
    await panel('abierto');
  }

  const todo = { metalico, golpe, controles, octeto, vistas };
  for (const p of PARTES) await todo[p]();
}
