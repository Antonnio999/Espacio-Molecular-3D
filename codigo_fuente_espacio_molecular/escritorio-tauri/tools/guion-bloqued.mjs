// Bloque D del pulido 1.4.1: tablas periódicas y unidad de Enlace químico, con clics reales y capturas cortas.
//   BD=d1 node tools/probar-clics.mjs --guion=bloqued --salida=pulido-bloque-d/d1 --tamanos=1366x768,390x844
//   BD=antes: solo una captura de cada escena, sin comprobar
const PARTES = (process.env.BD || 'd1').split(',');

export async function correr(h) {
  const { js, esperar, ir, tam, captura, comprobar, log, solapes } = h;
  const W = tam[0], movil = W <= 900;
  const ex = (ruta) => js(`(()=>{ try { return ${ruta}; } catch (e) { return 'ERROR ' + e.message; } })()`);
  const entrar = async (s, pausa = 1600) => { await ir(s, pausa); if (movil) await h.panel('oculto'); await h.mouseFuera(); await esperar(700); };
  const costo = () => js(`(()=>{const a=__em3d, r=a.renderer; r.render(a.scene, a.camera); const i=r.info.render; return [i.calls, i.triangles];})()`);
  const foto = (n) => captura(`${n}_${W}`);

  async function antes() {
    for (const s of ['tabla-tabla3d', 'tabla-armar', 'tabla-historia', 'enlace-formacion', 'enlace-octeto', 'enlace-prediccion', 'enlace-covalente', 'enlace-ionico', 'enlace-metalico', 'enlace-redes', 'enlace-propiedades']) {
      await entrar(s);
      log(`${s}: ${(await costo()).join(' llamadas, ')} triángulos`);
      await foto(`antes-${s}`);
    }
  }

  const NOMBRE = { claro: 'Laboratorio claro', noche: 'Noche', pizarra: 'Pizarra', papel: 'Papel', contraste: 'Alto contraste', daltonismo: 'Colores seguros' };
  const tema = async (id) => {
    const ok = await js(`(()=>{ document.getElementById('btnAjustes').click(); const b=[...document.querySelectorAll('#ajustes .tema-b')].find(e=>e.querySelector('b').textContent.trim()===${JSON.stringify(NOMBRE[id])}); if (b) b.click(); document.getElementById('cerrarAjustes').click(); document.activeElement.blur(); return !!b; })()`);
    if (ok !== true) comprobar(false, `no se pudo poner la paleta ${id}: ${ok}`);
    await esperar(500);
  };
  const sinSolapes = async (que) => { const s = await solapes(); comprobar(!s.length, `sin solapes: ${que}${s.length ? ` → ${s.slice(0, 5).join(' · ')}` : ''}`); };
  const TEMAS = (process.env.BD_TEMAS || 'claro,noche').split(',');

  // D1 · la tabla periódica y la vista base de cada sección de Enlace
  async function tablas() {
    for (const t of TEMAS) {
      await entrar('tabla-tabla3d', 900); await tema(t); await entrar('tabla-tabla3d', 1500);
      log(`tabla (${t}): ${(await costo()).join(' llamadas, ')} triángulos`);
      await sinSolapes(`tabla, ${t}`); await foto(`tabla-${t}`);
      if (t === TEMAS[0]) {
        await js(`(()=>{const b=document.getElementById('buscarEl'); b.value='O'; b.dispatchEvent(new Event('input'));})()`); await esperar(1500);
        comprobar(await js(`!document.getElementById('ficha').hidden`), 'al buscar «O» se abre su ficha'); await foto('tabla-elegido');
        await entrar('tabla-tabla3d', 700); await h.clic('#barra .segb', 'Propiedad', { pausa: 1800 }); await foto('tabla-relieve');
        await h.clic('#barra .segb', 'Familia', { pausa: 300 });
      }
      await entrar('tabla-armar', 1000); await sinSolapes(`arma la tabla, ${t}`); await foto(`armar-${t}`);
    }
    await tema('claro');
  }
  async function base() {
    for (const t of TEMAS) {
      await entrar('tabla-historia', 500); await tema(t);
      for (const s of (process.env.BD_SEC || 'enlace-formacion,enlace-prediccion,enlace-covalente,enlace-ionico,enlace-metalico,enlace-redes').split(',')) {
        await entrar(s, 1500);
        await js(`(()=>{const r=document.querySelector('.reproductor'); if (r && r.completar) r.completar();})()`); await esperar(1500);
        log(`${s} (${t}): ${(await costo()).join(' llamadas, ')} triángulos`);
        await sinSolapes(`${s}, ${t}`); await foto(`base-${s.replace('enlace-', '')}-${t}`);
      }
    }
    await tema('claro');
  }
  // D2 · octeto y dueto: se elige tocando la tabla de la escena
  const tocar = async (s) => {
    const p = await js(`(()=>{const a=__em3d, V=a.camera.position.constructor, v=new V(...a.extra.octeto.punto(${JSON.stringify(s)})).project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return {x:r.left+(v.x+1)/2*r.width, y:r.top+(1-v.y)/2*r.height};})()`);
    await h.clicEn(p.x, p.y); await esperar(700); await h.mouseFuera(); await esperar(500);
    comprobar((await ex('__em3d.extra.octeto.elemento()')) === s, `al tocar la casilla ${s} queda elegida`);
  };
  async function octeto() {
    const LISTA = (process.env.BD_EL || 'Li,O,Na,Ne').split(',');
    for (const t of TEMAS) {
      await entrar('tabla-historia', 400); await tema(t); await entrar('enlace-octeto', 1500);
      log(`octeto (${t}), forma ${await ex('__em3d.extra.octeto.forma()')}: ${(await costo()).join(' llamadas, ')} triángulos`);
      for (const s of LISTA) {
        await tocar(s); log(`    ${await ex('__em3d.extra.octeto.lectura()')}`);
        await sinSolapes(`octeto ${s}, ${t}`); await foto(`octeto-${s}-${t}`);
      }
      if (t !== TEMAS[0] || process.env.BD_CORTO) continue;
      await h.clic('#barra .cr-c', '', { pausa: 500 }); await foto('octeto-lista'); await h.clic('#barra .cr-op', 'O', { pausa: 900 });
      comprobar((await ex('__em3d.extra.octeto.elemento()')) === 'O', 'también se elige desde la lista de la barra');
      for (const i of [0, 1, 2, 3]) {
        await js(`document.querySelector('.reproductor').tramo(${i}, ${i})`); await esperar(i === 1 ? 5200 : 2600);
        await sinSolapes(`octeto O, paso ${i + 1}`); await foto(`octeto-O-paso${i + 1}`);
      }
      comprobar((await ex('__em3d.extra.octeto.enTabla()')) === false, 'al terminar quedan a la vista el átomo y su gas noble');
      await js(`[...document.querySelectorAll('#barra .btn')].find((b)=>b.textContent==='Ver la tabla').click()`); await esperar(1200);
      comprobar((await ex('__em3d.extra.octeto.enTabla()')) === true, '«Ver la tabla» la trae de vuelta'); await sinSolapes('octeto, de vuelta en la tabla');
    }
    await tema('claro');
  }
  const TAREAS = { antes, tablas, base, octeto };
  for (const p of PARTES) { log(`\n== ${p} · ${W}×${tam[1]} ==`); await TAREAS[p](); }
}
