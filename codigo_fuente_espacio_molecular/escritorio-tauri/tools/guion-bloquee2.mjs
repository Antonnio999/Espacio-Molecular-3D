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
    for (const s of (process.env.BE_SEC || 'vida-tierra,vida-recursos,enlace-formacion,vida-carbono,vida-nitrogeno').split(',')) {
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
      const t0 = (await tapados()).filter((t) => t.length > 2); /* el símbolo de un átomo que pasa detrás de otro sí se tapa */ comprobar(!t0.length, `${s}, de frente: ningún texto tapado${t0.length ? `: ${t0.join(' · ')}` : ''}`); await foto(`hermana-${s}-frente`);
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

  // E2.3 y E2.4 · los ciclos: vista general, de cerca, el agua al tocarla y cada parada del átomo
  const raton = (type, x, y, extra = {}) => h.c.enviar('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const enParada = async (n, ms) => { await h.clic(`#barra .rp-paso[data-paso="${n}"]`, '', { pausa: 120 }); await h.clic('#barra .baccion', '', { pausa: ms }); await h.clic('#barra .baccion', '', { pausa: 250 }); await h.mouseFuera(); await esperar(250); };
  const ver = (t) => PARTE.includes('todo') || PARTE.includes(t), PARTE = (process.env.BE_VER || 'todo').split(',');
  async function ciclo(s, corto, cercas, pasos) {
    for (const t of TEMAS) {
      await entrar(s, 500); await tema(t); await entrar(s, 1500);
      log(`${s}, ${t}: ${(await costo()).join(' llamadas, ')} triángulos`);
      if (process.env.BE_PESO) log(await js(`(()=>{const l=[]; __em3d.scene.traverseVisible((o)=>{ if (!o.isMesh) return; const g=o.geometry, n=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1); l.push([Math.round(n), (o.isInstancedMesh?'×'+o.count+' ':'')+g.type+' '+(o.parent&&o.parent.position?o.parent.position.toArray().map(x=>x.toFixed(1)).join():'')]); }); return l.sort((a,b)=>b[0]-a[0]).slice(0,22).map(a=>a.join(' ')).join('\\n');})()`));
      if (ver('general')) { await sinSolapes(`${corto}, ${t}`); await foto(`${corto}-general-${t}`); }
      if (ver('cerca')) for (const [n, ...q] of cercas) { if (t !== 'claro' && !process.env.BE_TODO) break; await cerca(...q); await foto(`${corto}-${n}-${t}`); }
      if (ver('pasos')) for (const n of process.env.BE_PASOS ? process.env.BE_PASOS.split(',').map(Number) : pasos) {
        await entrar(s, 700); await enParada(n, 2300); log(`    paso ${n}: ${(await costo()).join(' llamadas, ')} triángulos`);
        await sinSolapes(`${corto}, paso ${n}, ${t}`); await foto(`${corto}-paso${n}-${t}`);
      }
      if (ver('giro')) for (const g of [70, 180, -70]) { await entrar(s, 700); await mirar(g, 16); await foto(`${corto}-giro${g}-${t}`); }
    }
    await tema('claro');
  }
  async function carbono() {
    await ciclo('vida-carbono', 'carbono', [['vaca', -2.4, -0.7, -0.35, 6.2, 18, 10], ['vaca-atras', -2.4, -0.7, -0.35, 6.2, 200, 14], ['subsuelo', 3.4, -2.6, 0.5, 9, 0, 6], ['mar', 8.4, -1.9, -0.6, 8.5, -8, 22], ['arbol', -5.9, 0, -0.9, 9, 12, 10], ['suelo', 1.3, -1.2, 0, 5.4, 6, 14]], [1, 2, 3, 4, 5, 6, 7]);
    // de cerca, a mitad de cada parada
    if (ver('detalle')) for (const [n, ms, que, ...q] of [[1, 1500, 'luz', -6.4, 0.9, 0, 7.5], [2, 1750, 'pastando', -1.7, -1, -0.2, 4.6, 10, 8], [3, 1900, 'respira', -1.2, -0.1, 0, 5.5], [4, 1500, 'restos', 1.2, -1.6, 0.3, 4.4, 0, 8], [5, 1900, 'entierro', 2.8, -2.4, 0.5, 6], [6, 1900, 'combustion', 5, -0.6, 0, 8.5], [7, 2100, 'mar', 8.4, -1.2, 0, 7, 0, 18]]) {
      await entrar('vida-carbono', 700); await enParada(n, ms); if (n === 2) log(`    pose de la vaca al pastar: ${(await ex('__em3d.extra.vida.pose()')).map((v) => v.toFixed(2)).join(' ')}`);
      await cerca(...q); await foto(`carbono-detalle${n}-${que}`);
    }
    if (!ver('mar')) return;
    // el mar, al pasar por encima y al mantener presionado: nada crece ni sale hacia el frente
    await entrar('vida-carbono', 1400); const antes_ = await ex('__em3d.extra.vida.mar()'), [x, y] = await enPantalla(8.45, -2.5, 0.5);
    await foto('carbono-mar-sin-tocar'); await raton('mouseMoved', x, y); await esperar(900); const sobre = await ex('__em3d.extra.vida.mar()');
    await raton('mousePressed', x, y, { button: 'left', clickCount: 1, buttons: 1 }); await esperar(1200); const presion = await ex('__em3d.extra.vida.mar()'); await foto('carbono-mar-presionado');
    const igual = (a, b) => a.flat().every((v, i) => Math.abs(v - b.flat()[i]) < 0.02);
    comprobar(igual(antes_, sobre) && igual(antes_, presion), `el mar no crece al tocarlo (frente en z ${antes_[1][2].toFixed(2)} → ${presion[1][2].toFixed(2)})`);
    comprobar(presion[1][2] <= 0.551, 'el agua no pasa del frente de la maqueta');
    await raton('mouseReleased', x, y, { button: 'left', clickCount: 1, buttons: 0 }); await esperar(600);
    comprobar((await js(`document.getElementById('ficha').hidden ? '' : document.querySelector('#ficha h2').textContent`)) === 'Mar', 'al soltar sale la ficha del mar'); await foto('carbono-mar-ficha');
  }

  async function nitrogeno() {
    await ciclo('vida-nitrogeno', 'nitrogeno', [['planta', -4.6, -0.8, 0.2, 8, 8, 8], ['subsuelo', 0, -2.6, 0.2, 9, 0, 6], ['empapado', 6.6, -1.6, 0.2, 8, -6, 12], ['vaca', -0.4, -0.3, -0.6, 7, -14, 12], ['tormenta', -6.6, 0.8, 0, 8.5, 6, 8]], [1, 2, 3, 4, 5, 6]);
    if (ver('detalle')) for (const [n, ms, que, ...q] of [[1, 2000, 'nodulos', -5.2, -0.8, 0.2, 9], [2, 2000, 'bacterias', -0.2, -2.6, 0.3, 7, 0, 6], [3, 2000, 'raices', -2.8, -1.6, 0.2, 8.5, 0, 6], [4, 1900, 'comiendo', -1.2, -0.3, -0.5, 6, -8, 8], [5, 2000, 'restos', 3.2, -1.5, 0.2, 6, 0, 8], [6, 2000, 'vuelta', 5.8, -0.8, 0.2, 9.5, 0, 8]]) {
      await entrar('vida-nitrogeno', 700); await enParada(n, ms); if (n === 4) log(`    pose de la vaca al comer: ${(await ex('__em3d.extra.vida.pose()')).map((v) => v.toFixed(2)).join(' ')}`);
      await cerca(...q); await foto(`nitrogeno-detalle${n}-${que}`);
    }
    if (!ver('toque')) return;
    // cada lugar abre su ficha (en un celular vertical la nube flota 0,75 más arriba)
    for (const [t, ...p] of [['Rayos', -7.6, tam[1] > tam[0] ? 3.35 : 2.6, -0.3], ['Planta de poroto', -4.15, -0.7, 0], ['Nódulos de la raíz', -4.67, -2.0, 0.17], ['Animales', 0.7, 0.1, -0.5], ['Descomponedores', 3.2, -0.95, -0.4], ['Bacterias nitrificantes', -0.5, -2.72, 0.2], ['Bacterias desnitrificantes', 6.75, -2.95, 0.2]]) {
      await entrar('vida-nitrogeno', 900); const [x, y] = await enPantalla(...p);
      await raton('mouseMoved', x, y); await esperar(350); await raton('mousePressed', x, y, { button: 'left', clickCount: 1, buttons: 1 }); await raton('mouseReleased', x, y, { button: 'left', clickCount: 1, buttons: 0 }); await esperar(500);
      const salio = await js(`document.getElementById('ficha').hidden ? '' : document.querySelector('#ficha h2').textContent`); comprobar(salio === t, `al tocar sale la ficha «${t}» (${salio})`);
      if (t.startsWith('Nódulos')) await foto('nitrogeno-ficha-nodulos');
    }
  }

  // al salir de la escena no queda nada: se entra y se sale tres veces y la cuenta no sube (chequeo corto)
  async function salidas() {
    for (const s of (process.env.BE_SEC || 'vida-carbono,vida-nitrogeno').split(',')) {
      const cuenta = async () => { await ir('vida-traza', 900); return js(`(()=>{const m=__em3d.renderer.info.memory; return [m.geometries, m.textures];})()`); }, C = [];
      for (let i = 0; i < 4; i++) { await ir(s, 900); if (i === 1) { await h.clic('#barra .baccion', '', { pausa: 900 }); } C.push(await cuenta()); }
      comprobar(C[3][0] <= C[1][0] && C[3][1] <= C[1][1], `${s}: al salir se suelta todo (geometrías y texturas: ${C.map((x) => x.join('/')).join(' → ')})`);
    }
  }

  const HACER = { carbono, nitrogeno, salidas, antes, tabla, piso, estrados, tierra, hermanas, recursos, e21: async () => { await tierra(); await hermanas(); await recursos(); } };
  for (const p of PARTES) await HACER[p]();
}
