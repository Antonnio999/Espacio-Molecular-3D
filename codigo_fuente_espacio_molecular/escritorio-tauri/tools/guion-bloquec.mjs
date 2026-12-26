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

  const TAREAS = { antes, c1 };
  for (const p of PARTES) { log(`\n== ${p} · ${W}×${tam[1]} ==`); await TAREAS[p](); }
}
