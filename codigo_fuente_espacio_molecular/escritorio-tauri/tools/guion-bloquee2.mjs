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

  // E2.2 · la tabla de la izquierda: cada símbolo cabe holgado en su casilla
  async function tabla() {
    for (const s of ['enlace-formacion', 'enlace-prediccion']) {
      await entrar(s, 1300); await h.panel('abierto'); await esperar(500);
      await js(`(()=>{ const p=document.querySelector('#panel .paleta'); if (p) { for (let d=p.closest('details'); d; d=d.parentElement.closest('details')) d.open=true; } const b=[...document.querySelectorAll('#panel button')].find(x=>/^Leer más/.test(x.textContent.trim())); if (b) b.click(); })()`); await esperar(500);
      const m = await js(`(()=>{ const L=[...document.querySelectorAll('#panel .pal-b')]; if (!L.length) return null; L[0].scrollIntoView({block:'start'});
        const r=document.createRange(), o=L.map((b)=>{ const q=b.getBoundingClientRect(), t=b.querySelector('b'), z=b.querySelector('small'); r.selectNodeContents(t); const a=r.getBoundingClientRect(); r.selectNodeContents(z); const n=r.getBoundingClientRect();
          return { s:t.textContent, ancho:a.width/q.width, arriba:(a.top+a.bottom)/2-0.36*parseFloat(getComputedStyle(t).fontSize)-(n.top+n.bottom)/2-0.36*13, abajo:q.bottom-6-(a.top+a.bottom)/2-0.36*parseFloat(getComputedStyle(t).fontSize), px:parseFloat(getComputedStyle(t).fontSize), w:q.width }; });
        const peor=o.reduce((x,y)=>y.ancho>x.ancho?y:x); return { n:o.length, peor:peor.s, ancho:+peor.ancho.toFixed(2), letra:o[0].px, casilla:+o[0].w.toFixed(1), junto:o.filter(x=>x.arriba<4||x.abajo<3).map(x=>x.s) }; })()`);
      if (!m) { comprobar(false, `${s}: no se encontró la tabla`); continue; }
      log(`    ${s}: ${m.n} casillas de ${m.casilla} px, letra de ${m.letra} px; la más ancha es ${m.peor} (${Math.round(m.ancho * 100)} % de su casilla)`);
      comprobar(m.ancho <= 0.74, `${s}: todos los símbolos caben holgados`);
      comprobar(!m.junto.length, `${s}: símbolo, número y franja no se tocan${m.junto.length ? `: ${m.junto.join(', ')}` : ''}`);
      await esperar(300); await foto(`tabla-${s.replace('enlace-', '')}`);
    }
  }
  // E2.2 · el estrado queda abajo y ningún átomo se hunde, ni al ponerlo ni al arrastrarlo ni al unirse
  const F = '__em3d.extra.formacion';
  const holgura = () => js(`(()=>{ const f=${F}, p=f.piso(); return +Math.min(...f.atomos().map((a)=>a.p.y-(a.rv+0.22)*1.05-p)).toFixed(2); })()`);
  const lugar = (i) => js(`(()=>{const a=__em3d, q=${F}.atomos()[${i}].p.clone().project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];})()`);
  const pon = async (s, x, y) => { await js(`document.querySelector('#panel .pal-b[data-s="${s}"]').click()`); await esperar(150); await h.clicEn(x, y); await esperar(500); };
  async function piso() {
    for (const t of TEMAS) {
      await entrar('enlace-formacion', 500); await tema(t); await entrar('enlace-formacion', 1300);
      const A = await js(`(()=>{const a=__em3d.areaLibre(); return [a.x0,a.x1,a.y0,a.y1];})()`), [x0, x1, y0, y1] = A, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      await sinSolapes(`formación, ${t}`); await foto(`formacion-inicio-${t}`);
      // el H se lleva hasta el fondo de la pantalla: se detiene sobre el estrado
      await h.arrastrar(await lugar(0), [cx, y1 - 4]); await esperar(500); const b1 = await holgura();
      comprobar(b1 > 0, `${t}: el H arrastrado hasta abajo queda sobre el piso (${b1})`); await foto(`formacion-abajo-${t}`);
      // y desde ahí se lleva al Cl: se unen
      const [mx, my] = await lugar(1); await h.arrastrar(await lugar(0), [mx - (movil ? 45 : 110), my + 15]); await esperar(2600);
      comprobar((await ex(`${F}.enlaces().length`)) >= 1, `${t}: el H y el Cl se unen`); comprobar((await holgura()) > 0, `${t}: unidos, sobre el piso`);
      // varios átomos puestos al centro y abajo
      await js(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Vaciar').click()`); await esperar(300);
      for (const [s, dx, dy] of [['C', 0, 0.3], ['H', -0.16, 0.42], ['H', 0.16, 0.42], ['H', -0.16, 0.1], ['H', 0.16, 0.1], ['Na', -0.36, 0.46], ['O', 0.36, 0.46]]) await pon(s, cx + dx * (x1 - x0), Math.min(y1 - 6, cy + dy * (y1 - y0)));
      await h.mouseFuera(); let peor = 9; for (let i = 0; i < 8; i++) { await esperar(350); peor = Math.min(peor, await holgura()); }
      comprobar(peor > 0, `${t}: siete átomos puestos al centro y abajo, ninguno toca el piso (${peor})`);
      log(`    ${await ex(`${F}.atomos().map(a=>a.s+' '+a.p.y.toFixed(1)).join(' · ')`)} · piso ${(await ex(`${F}.piso().toFixed(1)`))}`);
      await foto(`formacion-armado-${t}`);
    }
    // con la vista girada, un átomo puesto junto a otro queda a su misma profundidad y se unen
    await tema('claro'); await entrar('enlace-formacion', 1000); await mirar(50, 24);
    const [bx, by] = await lugar(1); await pon('H', bx + 60, by); await h.mouseFuera(); await esperar(2200);
    comprobar((await ex(`${F}.enlaces().length`)) === 1, 'con la vista girada, el H puesto junto al Cl se une'); comprobar((await holgura()) > 0, 'vista girada: sobre el piso'); await foto('formacion-girada');
  }
  async function estrados() {
    for (const s of (process.env.BE_SEC || 'enlace-octeto,enlace-prediccion,enlace-covalente,enlace-ionico,enlace-metalico,enlace-redes').split(',')) {
      await entrar(s, 1300); await js(`(()=>{const r=document.querySelector('.reproductor'); if (r && r.completar) r.completar();})()`); await esperar(1300);
      await sinSolapes(s); await foto(`estrado-${s.replace('enlace-', '')}`);
    }
  }

  const HACER = { antes, tabla, piso, estrados, tierra, hermanas, recursos, e21: async () => { await tierra(); await hermanas(); await recursos(); } };
  for (const p of PARTES) await HACER[p]();
}
