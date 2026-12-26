// Bloque C del pulido 1.4.1: alcalinos, geometría y polaridad, globos, La casa y Calor, con clics reales y capturas cortas.
//   BC=c1 node tools/probar-clics.mjs --guion=bloquec --salida=pulido-bloque-c/c1 --tamanos=1366x768,390x844
//   BC=antes: solo una captura de cada escena, sin comprobar
const PARTES = (process.env.BC || 'c1').split(',');

export async function correr(h) {
  const { js, esperar, ir, tam, captura, comprobar, log, solapes } = h;
  const W = tam[0], movil = W <= 900;
  const ex = (ruta) => js(`(()=>{ try { return ${ruta}; } catch (e) { return 'ERROR ' + e.message; } })()`);
  const entrar = async (s, pausa = 1600) => { await ir(s, pausa); if (movil) await h.panel('oculto'); await h.mouseFuera(); await esperar(700); };
  const costo = () => js(`(()=>{const a=__em3d, r=a.renderer; r.render(a.scene, a.camera); const i=r.info.render; return [i.calls, i.triangles];})()`);
  const sinSolapes = async (que) => { const s = await solapes(); comprobar(!s.length, `${que}: 0 solapes${s.length ? `: ${s.join(' · ')}` : ''}`); };
  const foto = (n) => captura(`${n}_${W}`);

  async function antes() {
    for (const s of ['tabla-alcalinos', 'fuerzas-geometria', 'fuerzas-polaridad', 'experimentos-electrica', 'experimentos-globo', 'circuitos-casa', 'experimentos-calor']) {
      await entrar(s);
      log(`${s}: ${(await costo()).join(' llamadas, ')} triángulos`);
      await foto(`antes-${s}`);
    }
  }

  /* ---------- C1: cada vaso por su cuenta ---------- */
  async function c1() {
    const A = '__em3d.extra.alcalinos';
    // ninguna ficha toca a otra, todas quedan dentro de la zona libre y su letra se lee
    const fichas = async (que) => {
      const F = await ex(`${A}.fichas()`), libre = await js('__em3d.areaLibre()'), pares = [];
      F.forEach((a, i) => F.slice(i + 1).forEach((b) => { if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5) pares.push(`${a.dice.split('\n')[0]} ∩ ${b.dice.split('\n')[0]}`); }));
      const letra = Math.min(...F.map((f) => f.letra)), fuera = F.filter((f) => f.x0 < libre.x0 - 4 || f.x1 > libre.x1 + 4 || f.y0 < libre.y0 - 4 || f.y1 > libre.y1 + 4).length;
      comprobar(!pares.length && !fuera && letra >= 12, `${que}: 5 fichas, ${pares.length ? pares.join(', ') : 'ninguna se toca'}, ${fuera} fuera de la zona libre, letra de ${letra.toFixed(1)} px`);
      return F.map((f) => f.dice.replace(/\n/g, ' | '));
    };
    await entrar('tabla-alcalinos');
    log(`  ${(await costo()).join(' llamadas, ')} triángulos · forma ${await ex(`${A}.forma()`)}`);
    await fichas('al entrar'); await foto('c1-alcalinos-inicio');
    await js(`${A}.echar(0); ${A}.echar(4)`); await esperar(1500);
    let d = await fichas('Li y Cs a la vez');
    comprobar(/Burbujea/.test(d[0]) && /Explota/.test(d[4]) && [1, 2, 3].every((i) => /Sin probar/.test(d[i])), `cada ficha cuenta lo suyo: ${d[0]} · ${d[4]}`);
    await foto('c1-litio-y-cesio'); await sinSolapes('Li y Cs');
    await js(`${A}.reiniciar(); for (let i = 0; i < 5; i++) ${A}.echar(i)`); await esperar(1700);
    d = await fichas('los cinco a la vez'); await foto('c1-los-cinco'); await sinSolapes('los cinco');
    comprobar(d.every((t) => / s \|/.test(t) && !/Sin probar/.test(t)), 'los cinco cronómetros corren juntos');
    await js('__em3d.ganchos.completar()'); await esperar(500); d = await fichas('todos listos'); await foto('c1-todos-listos');
    comprobar(d.every((t, i) => t.includes(`${['9,0', '6,0', '3,6', '1,6', '1,1'][i]} s`)) && (await js(`[...document.querySelectorAll('#panel .tablita td:first-child')].map(e=>e.textContent).join()`)) === 'Litio,Sodio,Potasio,Rubidio,Cesio', 'terminan todos y «Lo observado» queda en el orden del grupo');
  }

  // la paleta se cambia como la persona: Ajustes → color
  const tema = async (nombre) => {
    const ok = await js(`(()=>{ if (!__em3d.modoId) return 'portada'; document.getElementById('btnAjustes').click(); const b=[...document.querySelectorAll('#ajustes .tema-b')].find(e=>e.querySelector('b').textContent.trim()===${JSON.stringify(nombre)}); if (b) b.click(); document.getElementById('cerrarAjustes').click(); document.activeElement.blur(); return !!b; })()`);
    if (ok !== true) comprobar(false, `no se pudo poner la paleta ${nombre}: ${ok}`);
    await esperar(500);
  };
  // interruptor (en la barra, el panel o «Capas») por su texto
  const pon = (texto, v) => js(`(()=>{const e=[...document.querySelectorAll('.interr')].find(x=>x.textContent.includes(${JSON.stringify(texto)})); const i=e.matches('input')?e:e.querySelector('input')||e, si=()=>'checked' in i ? i.checked : (i.getAttribute('aria-checked')||i.getAttribute('aria-pressed'))==='true'; if (si()!==${v}) i.click(); return si();})()`);
  // gira la cámara 9° en cada cuadro y anota, en cada uno, lo que diga `medir` (el peor)
  const girando = (medir, cuadros = 40) => js(`new Promise((ok)=>{ const a=__em3d; let n=0, peor=0; const f=()=>{ peor=Math.max(peor, ${medir}); if (++n>${cuadros}) return ok(peor); const v=a.camera.position.clone().sub(a.controls.target).applyAxisAngle(a.camera.up.clone().set(0,1,0), 9*Math.PI/180); a.camera.position.copy(a.controls.target).add(v); a.controls.update(); a.despertar(300); requestAnimationFrame(f); }; f(); })`);

  /* ---------- C2: ángulos sin retraso, electrones quietos y flechas del dipolo por fuera ---------- */
  async function c2() {
    const G = '__em3d.extra.geometria';
    await ir('fuerzas-geometria', 900);
    for (const t of ['Laboratorio claro', 'Noche']) {
      const k = t === 'Noche' ? 'noche' : 'claro';
      await tema(t); await entrar('fuerzas-geometria');
      await pon('Electrones de valencia', true); await esperar(500);
      const e0 = await ex(`${G}.electrones()`);
      await foto(`c2-geometria-lewis-${k}`);
      const peor = await girando(`${G}.desfase()`, 14);
      await foto(`c2-geometria-girando-${k}`);
      await girando(`${G}.desfase()`, 24); await esperar(300);
      const e1 = await ex(`${G}.electrones()`);
      comprobar(peor < 1e-6, `${k}: girando 9° por cuadro los ángulos no se separan de su arco (${peor})`);
      comprobar(e0.length === 32 && JSON.stringify(e0) === JSON.stringify(e1), `${k}: los ${e0.length} electrones quedan exactamente en el mismo lugar al girar`);
      await js('document.querySelectorAll("table.tablita tr.tocable")[4].click()'); await esperar(1300); await foto(`c2-agua-lewis-${k}`);
      await sinSolapes(`geometría ${k}`);
      await entrar('fuerzas-polaridad'); await foto(`c2-polaridad-${k}`);
      const aire = await ex('__em3d.extra.polaridad.aire()');
      comprobar(aire.length === 3 && aire.every((x) => x.aire > 0.05), `${k}: flechas por fuera de los átomos: ${aire.map((x) => `${x.nombre} ${x.aire.toFixed(2)}`).join(' · ')}`);
      const min = -(await girando('-Math.min(9, ...__em3d.extra.polaridad.aire().map(x=>x.aire))+10', 39)) + 10;
      comprobar(min > 0.02, `${k}: en una vuelta completa la flecha nunca entra en un átomo (mínimo ${min.toFixed(2)})`);
      await h.girar(130); await foto(`c2-polaridad-girada-${k}`);
      await pon('Compacto', true); await esperar(600); await foto(`c2-polaridad-compacto-${k}`);
      await sinSolapes(`polaridad ${k}`);
    }
    await tema('Laboratorio claro');
    // las otras secciones que usan las mismas moléculas, para mirarlas
    if (!movil) for (const s of ['enlace-prediccion', 'fuerzas-dipolo']) { await entrar(s, 2600); await foto(`c2-${s}`); }
  }

  const TAREAS = { antes, c1, c2 };
  for (const p of PARTES) { log(`\n== ${p} · ${W}×${tam[1]} ==`); await TAREAS[p](); }
}
