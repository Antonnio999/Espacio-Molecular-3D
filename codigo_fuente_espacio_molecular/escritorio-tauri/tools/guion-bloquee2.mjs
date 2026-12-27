// Bloque E2 del pulido 1.4.1: textos que lo sólido tapa de verdad, mapa sin ciudades fijas, tabla y piso de Enlace y los dos ciclos.
//   BE=e21 node tools/probar-clics.mjs --guion=bloquee2 --salida=pulido-bloque-e2/e21 --tamanos=1366x768,390x844
//   BE=antes: solo una captura de cada escena, sin comprobar
const PARTES = (process.env.BE || 'e21').split(',');
const TEMAS = (process.env.BE_TEMAS || 'claro,noche').split(',');
const NOMBRE = { claro: 'Laboratorio claro', noche: 'Noche', pizarra: 'Pizarra', papel: 'Papel', contraste: 'Alto contraste', daltonismo: 'Colores seguros' };

export async function correr(h) {
  const { js, esperar, ir, tam, captura, comprobar, log, solapes } = h;
  const W = tam[0], movil = W <= 900;
  const ex = (ruta) => js(`(()=>{ try { return ${ruta}; } catch (e) { return 'ERROR ' + e.message; } })()`);
  const entrar = async (s, pausa = 1600) => { await ir(s, pausa); if (movil) await h.panel('oculto'); await h.mouseFuera(); await esperar(700); };
  const costo = () => js(`(()=>{const a=__em3d, r=a.renderer; r.render(a.scene, a.camera); const i=r.info.render; return [i.calls, i.triangles];})()`);
  const foto = (n) => captura(`${n}_${W}`);
  const sinSolapes = async (que) => { const s = await solapes(); comprobar(!s.length, `sin solapes: ${que}${s.length ? ` → ${s.slice(0, 5).join(' · ')}` : ''}`); };
  const tema = async (id) => {
    const ok = await js(`(()=>{ document.getElementById('btnAjustes').click(); const b=[...document.querySelectorAll('#ajustes .tema-b')].find(e=>e.querySelector('b').textContent.trim()===${JSON.stringify(NOMBRE[id])}); if (b) b.click(); document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); return !!b; })()`);
    if (ok !== true) comprobar(false, `no se pudo poner la paleta ${id}: ${ok}`);
    await esperar(500);
  };
  // la cámara da la vuelta alrededor de lo que mira (grados desde el frente) y sube o baja (grados sobre el horizonte)
  const mirar = async (giro, alza = 7, lejos = 1) => {
    await js(`(()=>{ const a=__em3d, t=a.controls.target, d=a.camera.position.distanceTo(t)*${lejos}, g=${giro}*Math.PI/180, e=${alza}*Math.PI/180;
      a.controls.enableDamping=false; a.camera.position.set(t.x+d*Math.sin(g)*Math.cos(e), t.y+d*Math.sin(e), t.z+d*Math.cos(g)*Math.cos(e)); a.controls.update(); a.despertar(1500); })()`);
    await esperar(1100);
  };
  // acercarse a un punto de la escena
  const cerca = async (x, y, z, lejos, giro = 0, alza = 10) => { await js(`(()=>{ const a=__em3d; a.controls.target.set(${x},${y},${z}); a.camera.position.set(${x},${y},${z}+${lejos}); a.controls.minDistance=1; a.controls.update(); })()`); await mirar(giro, alza); };
  const enPantalla = (x, y, z = 0) => js(`(()=>{const a=__em3d, q=a.camera.position.clone().set(${x},${y},${z}).project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];})()`);
  const tapados = () => js(`__em3d.letreros.tapados`);
  const aLaVista = () => js(`(()=>{const o=[]; __em3d.scene.traverseVisible((s)=>{ if (s.isSprite && s.userData.dice && s.material.opacity>0.5) o.push(s.userData.dice.replace(/\\n/g,' ')); }); return o;})()`);

  async function antes() {
    for (const s of ['vida-tierra', 'vida-recursos', 'enlace-formacion', 'vida-carbono', 'vida-nitrogeno']) {
      await entrar(s); log(`${s}: ${(await costo()).join(' llamadas, ')} triángulos`); await foto(`antes-${s}`);
    }
  }

  // E2.1 · La Tierra y los seres vivos: de frente se lee todo; de lado y desde atrás, lo sólido tapa los números
  async function tierra() {
    for (const lugar of (process.env.BE_LUGAR || "Corteza,Agua,Aire").split(",")) {
      await entrar('vida-tierra', 1400); if (movil) await h.panel('abierto');
      await h.clic('.segb', lugar, { pausa: 1600 }); if (movil) await h.panel('oculto'); await h.mouseFuera(); await esperar(800);
      const t0 = await tapados(); comprobar(!t0.length, `${lugar}, de frente: ningún texto tapado${t0.length ? `: ${t0.join(' · ')}` : ''}`);
      await sinSolapes(`tierra ${lugar}, de frente`); await foto(`tierra-${lugar}-frente`);
      if (lugar !== 'Corteza' && !process.env.BE_TODO) continue;
      for (const [n, g] of [['lado-derecho', 82], ['lado-izquierdo', -82], ['tres-cuartos', 55], ['atras', 180], ['atras-persona', 212], ['atras-pieza', 148]]) {
        await mirar(g); const t = await tapados(); log(`    ${n}: ${t.length} textos tapados`);
        if (n.startsWith('lado')) comprobar(t.length >= 8, `${n}: lo sólido tapa los números de atrás (${t.length})`);
        await foto(`tierra-${lugar}-${n}`);
      }
    }
    log(`tierra: ${(await costo()).join(' llamadas, ')} triángulos`);
  }
  async function hermanas() {
    for (const s of ['generacion-matriz', 'entorno-corteza', 'estequiometria-limitante', 'conservacion-asado']) {
      await entrar(s, 1500); if (!String(await ex('__em3d.modoId + "-" + __em3d.subId')).includes(s)) { log(`(no existe ${s}: ${await ex('__em3d.modoId + "-" + __em3d.subId')})`); continue; }
      const t0 = await tapados(); comprobar(!t0.length, `${s}, de frente: ningún texto tapado${t0.length ? `: ${t0.join(' · ')}` : ''}`);
      await sinSolapes(`${s}, de frente`); await mirar(80); log(`    ${s} de lado: ${(await tapados()).length} tapados`); await foto(`hermana-${s}-lado`);
    }
  }
  async function recursos() {
    for (const t of TEMAS) {
      await entrar('vida-recursos', 600); await tema(t);
      for (const [id, n] of [['cobre', 'Cobre'], ['litio', 'Litio'], ['salitre', 'Salitre'], ['yodo', 'Yodo']]) {
        await entrar('vida-recursos', 900);
        await h.clic('#barra .cr-c', '', { pausa: 500 }); await h.clic('#barra .cr-op', n, { pausa: 1300 }); await h.mouseFuera(); await esperar(700);
        comprobar((await ex('__em3d.extra.vida.recurso()')) === id, `se elige ${n}`);
        const v = (await aLaVista()).join(' | ');
        comprobar(!/Santiago|\bArica\b(?! y)/.test(v), `${n}: el mapa no nombra ciudades fijas`);
        log(`    ${n}: ${v}`);
        await sinSolapes(`recursos ${n}, ${t}`); await foto(`recursos-${id}-${t}`);
      }
    }
    await tema('claro');
  }

  const HACER = { antes, tierra, hermanas, recursos, e21: async () => { await tierra(); await hermanas(); await recursos(); } };
  for (const p of PARTES) await HACER[p]();
}
