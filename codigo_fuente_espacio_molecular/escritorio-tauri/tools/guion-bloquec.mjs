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

  /* ---------- C3: globos que se toman con la mano y globo que cuelga de verdad ---------- */
  const enPantalla = (x, y, z = 0) => js(`(()=>{const a=__em3d, q=a.camera.position.clone().set(${x},${y},${z}).project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return [r.left+(q.x+1)/2*r.width, r.top+(1-q.y)/2*r.height];})()`);
  const raton = (type, x, y, buttons = 1) => h.c.enviar('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: 1 });
  const dedo = (type, x, y) => h.c.enviar('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  // toma algo en `desde` y lo lleva por los lugares `camino` (puntos de la escena); en cada paso anota lo que diga `medir`
  async function llevar(desde, camino, { medir = null, pasos = 8, soltar = true, conDedo = movil } = {}) {
    let [x, y] = await enPantalla(...desde), peor = Infinity;
    await (conDedo ? dedo('touchStart', x, y) : raton('mousePressed', x, y));
    for (const p of camino) {
      const [x1, y1] = await enPantalla(...p), x0 = x, y0 = y;
      for (let i = 1; i <= pasos; i++) { x = x0 + (x1 - x0) * i / pasos; y = y0 + (y1 - y0) * i / pasos; await (conDedo ? dedo('touchMove', x, y) : raton('mouseMoved', x, y)); await esperar(25); if (medir) peor = Math.min(peor, await ex(medir)); }
    }
    const fin = async () => { await (conDedo ? dedo('touchEnd', x, y) : raton('mouseReleased', x, y, 0)); };
    if (soltar) await fin();
    return { peor, fin };
  }
  const camara = () => js('__em3d.camera.position.toArray().map(v=>+v.toFixed(3)).join()');

  async function c3a() { // Fuerzas eléctricas
    const E = '__em3d.extra.electrica';
    await tema('Laboratorio claro'); await entrar('experimentos-electrica'); await foto('c3-electrica');
    log(`costo eléctrica ${(await costo()).join(' / ')}`); await sinSolapes('eléctrica');
    const c0 = await camara();
    let d = await llevar(await ex(`${E}.centro()`), [[1.2, -0.1, 0.1], [-1.2, -0.1, 0.1], [1.2, -0.1, 0.1], [-1.2, -0.1, 0.1], [1.1, -0.1, 0.1]], { soltar: false, pasos: 12, medir: `${E}.aire()` });
    comprobar(await ex(`${E}.tomado()`), 'el globo se toma con ' + (movil ? 'el dedo' : 'el mouse'));
    await foto('c3-electrica-frotar-a-mano');
    comprobar((await ex(`${E}.carga()`)) <= -2 && d.peor >= 0, `frotado a mano: carga ${await ex(`${E}.carga()`)}, sin meterse en la lana`);
    await d.fin(); await esperar(1500);
    comprobar((await camara()) === c0, 'la cámara no se movió mientras se llevaba el globo');
    const [cx, cy] = await enPantalla(-3.6, 3.2); const g0 = await camara(); await h.arrastrar([cx, cy], [cx + 90, cy + 10]);
    comprobar((await camara()) !== g0, 'al soltarlo, la cámara vuelve a girar');
    await entrar('experimentos-electrica');
    for (const [boton, b2, n] of [['Papelitos', 'Frotar y acercar', 'papelitos'], ['Dos globos', 'Frotar los dos globos', 'dos-globos'], ['Globo y lana', 'Frotar', 'globo-y-lana']]) {
      await js(`(()=>{const q=(t)=>[...document.querySelectorAll('#barra button, #panel button')].find(b=>b.textContent.trim()===t); q(${JSON.stringify(boton)}).click(); q(${JSON.stringify(b2)})?.click();})()`);
      await esperar(boton === 'Papelitos' ? 5200 : 3800); await foto(`c3-electrica-${n}`); await sinSolapes(`eléctrica, ${boton}`);
      if (boton === 'Papelitos') comprobar((await ex(`${E}.papeles()`)) > 5, 'los papelitos saltan al globo');
      if (boton === 'Dos globos') {
        const p = await ex(`${E}.centro(0)`), q = await ex(`${E}.centro(1)`);
        d = await llevar(p, [[q[0], q[1], 0], [4, 1.5, 0]], { soltar: false, medir: `${E}.aire()` }); await foto('c3-electrica-dos-globos-empuje');
        const [a, b] = [await ex(`${E}.centro(0)`), await ex(`${E}.centro(1)`)];
        comprobar(d.peor >= 0 && a[0] < b[0], `empujando uno contra otro no se cruzan (aire ${d.peor.toFixed(3)})`);
        await d.fin(); await esperar(2500);
      }
    }
  }

  async function c3b() { // Electricidad estática
    const G = '__em3d.extra.globo';
    await tema('Laboratorio claro'); await entrar('experimentos-globo'); await foto('c3-estatica');
    log(`costo estática ${(await costo()).join(' / ')}`); await sinSolapes('estática');
    const lejos = async () => { const p = await ex(`${G}.centro('azul')`); return Math.hypot(p[0] - 3, p[1] - 1.3); };
    // el rojo sube al extremo de arriba a la derecha empujando al azul: antes lo atravesaba
    let d = await llevar(await ex(`${G}.centro('rojo')`), [[1, 2, 0], [2.4, 4.4, 0], [6.4, 4.6, 0]], { soltar: false, pasos: 12, medir: `${G}.aire()` });
    await esperar(300); await foto('c3-estatica-choque-arriba');
    const [r, a] = [await ex(`${G}.centro('rojo')`), await ex(`${G}.centro('azul')`)];
    comprobar(d.peor >= 0 && a[0] > r[0], `al extremo de arriba no se atraviesan ni se cruzan (aire ${d.peor.toFixed(3)}; rojo x ${r[0].toFixed(1)}, azul x ${a[0].toFixed(1)})`);
    comprobar((await lejos()) > 1, 'el rojo empuja al azul');
    comprobar((await ex(`${G}.atrasoCargas()`)) < 0.05, 'las cargas van pegadas a su globo');
    // y al lado contrario
    await d.fin(); await llevar(await ex(`${G}.centro('rojo')`), [[-2, 4, 0], [-6, 3, 0]]); await esperar(6500);
    comprobar((await lejos()) < 0.3, `al alejarse, el azul vuelve por su peso (${(await lejos()).toFixed(2)})`);
    if (!movil) {
      d = await llevar(await ex(`${G}.centro('azul')`), [[1, 3.4, 0], [1.6, 4, 0]], { soltar: false, medir: `${G}.aire()` }); await esperar(200); await foto('c3-estatica-hilo-flojo');
      comprobar(d.peor >= 0, 'el azul tomado con la mano tampoco atraviesa nada'); await d.fin();
      for (const t of ['Noche', 'Pizarra', 'Papel', 'Alto contraste', 'Colores seguros']) { await tema(t); await entrar('experimentos-globo', 900); await js(`(__em3d.ganchos.momento(3), 1)`); await esperar(1300); await foto(`c3-estatica-${t.split(' ')[0].toLowerCase()}`); }
      await tema('Laboratorio claro');
    }
    await entrar('experimentos-globo', 900); await js('(__em3d.ganchos.momento(3), 1)'); await esperar(2600); await foto('c3-estatica-se-repelen'); await sinSolapes('estática con carga');
  }

  /* ---------- C4: La casa más grande, limpia y liviana ---------- */
  async function c4a() {
    const C = '__em3d.extra.casa', nombres = () => js('__em3d.letreros.medir().filter(l=>l.op>0.1).map(l=>l.t)');
    const boton = (t) => js(`(()=>{const b=[...document.querySelectorAll('#barra button, #panel button, .capas button')].find(b=>b.textContent.trim()===${JSON.stringify(t)}); if (!b) return false; b.click(); return true;})()`);
    const mirar = async (que, n) => { const [a, t] = await costo(); log(`  ${que}: ${a} llamadas, ${t} triángulos`); comprobar(a <= 100 && t <= 60000, `${que}: ${a} llamadas y ${t} triángulos (tope 100 y 60.000)`); await foto(n); await sinSolapes(que); };
    await tema('Laboratorio claro'); await entrar('circuitos-casa', 2200);
    comprobar((await ex(`${C}.revisar()`)).length === 0, `nada flota y los cables llegan: ${JSON.stringify(await ex(`${C}.revisar()`))}`);
    const [p, q, b, t] = [await enPantalla(-7.4, 0, 0), await enPantalla(8.6, 0, 0), await enPantalla(0, -3.4, 0), await enPantalla(0, 3.78, 0)], libre = await js('__em3d.areaLibre()');
    log(`  la casa mide ${Math.round(q[0] - p[0])} × ${Math.round(b[1] - t[1])} px; ${((q[0] - p[0]) / 16).toFixed(1)} px por unidad; zona libre ${Math.round(libre.x1 - libre.x0)} × ${Math.round(libre.y1 - libre.y0)}`);
    let L = await nombres(); comprobar(L.length <= 3, `al entrar, vista limpia: ${L.join(' · ')}`);
    await mirar('vista limpia', 'c4-casa-limpia');
    if (movil) {
      const [x, y] = await enPantalla(5, 1.5, 0.6); await dedo('touchStart', x, y); await dedo('touchEnd', x, y); await esperar(700);
      L = await nombres(); comprobar(L.includes('● Lavadora'), `al tocar la lavadora sale su nombre: ${L.join(' · ')}`); await foto('c4-casa-toque');
      await dedo('touchStart', x, y); await dedo('touchEnd', x, y); await esperar(700); L = await nombres(); comprobar(L.includes('○ Lavadora'), 'al apagarla, el nombre queda un momento'); await esperar(3600);
      comprobar(!(await nombres()).some((s) => /Lavadora/.test(s)), 'y después se va');
    } else {
      const pasar = async (x, y, z) => { const [a, c] = await enPantalla(x, y, z); await raton('mouseMoved', a, c, 0); await esperar(500); return nombres(); };
      L = await pasar(5, 1.5, 0.6); comprobar(L.includes('○ Lavadora'), `al pasar por la lavadora sale su nombre: ${L.join(' · ')}`); await foto('c4-casa-pasar');
      L = await pasar(-6.85, -2.1, -0.6); comprobar(['Cocina 16 A', '○ Hervidor', '○ Microondas', '○ Lavadora'].every((n) => L.includes(n)), `al pasar por una palanca sale su nombre y lo que alimenta: ${L.join(' · ')}`); await foto('c4-casa-pasar-palanca'); await sinSolapes('palanca');
      await h.mouseFuera(); await esperar(400);
    }
    for (const [x, y] of [[0.2, -0.45], [-1.4, 2.4], [-2.55, -2.15], [2.7, -1.6]]) { const [a, c] = await enPantalla(x, y, 0.6); await h.clicEn(a, c); await esperar(200); }
    await h.mouseFuera(); await esperar(4200); L = await nombres();
    comprobar(['● LED', '● Incandescente', '● Televisor', '● Hervidor', '● Refrigerador'].every((n) => L.includes(n)) && L.length <= 7, `encendidos con su nombre: ${L.join(' · ')}`);
    await mirar('cinco encendidos', 'c4-casa-encendidos');
    comprobar(await boton('Mostrar nombres'), 'está el botón «Mostrar nombres»'); await esperar(900);
    L = await nombres(); comprobar(L.length >= 20, `con «Mostrar nombres» se ven ${L.length}`); await mirar('todos los nombres', 'c4-casa-nombres');
    comprobar(await boton('Ocultar nombres'), 'y el mismo botón los quita'); await esperar(600);
  }
  async function c4s() { // las tres situaciones, paso a paso, y dos paletas más
    const boton = (t) => js(`(()=>{const b=[...document.querySelectorAll('#barra button, #panel button, .capas button')].find(b=>b.textContent.trim()===${JSON.stringify(t)}); if (!b) return false; b.click(); return true;})()`);
    await entrar('circuitos-casa', 1500);
    for (const s of ['Sobrecarga', 'Cortocircuito', 'Fuga a tierra']) {
      await boton(s); await esperar(400); const n = s === 'Fuga a tierra' ? 4 : 3;
      for (let i = 1; i <= n; i++) { await js(`document.querySelector('#barra .rp-paso[data-paso="${i}"]')?.click()`); await esperar(500); await sinSolapes(`${s}, paso ${i}`); if (i > 1) await foto(`c4-casa-${s.slice(0, 4).toLowerCase()}-${i}`); }
    }
    if (!movil) for (const t of ['Noche', 'Alto contraste']) { await tema(t); await entrar('circuitos-casa', 1500); await boton('Mostrar nombres'); await esperar(700); await foto(`c4-casa-${t.slice(0, 5).toLowerCase()}`); }
    await tema('Laboratorio claro');
  }
  async function c4b() { // Calor: la escala de la lupa, despejada con los objetos en la taza
    // qué mallas caen, en la pantalla, sobre el letrero
    const encima = () => js(`(()=>{const a=__em3d, l=a.letreros.medir().find(l=>/más frío/.test(l.t)); if (!l) return ['no está']; const V=a.camera.position.clone(), r=a.renderer.domElement.getBoundingClientRect(), w=l.w||130, o=[];
      a.scene.traverseVisible(m=>{ if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.position) return; let e=m, dec=false; while (e) { if (e===a.fondo||e.userData.decorado) dec=true; e=e.parent; } if (dec) return;
        const P=m.geometry.attributes.position, paso=Math.max(1, Math.floor(P.count/300)); for (let i=0;i<P.count;i+=paso) { V.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld).project(a.camera); const x=(V.x+1)/2*r.width, y=(1-V.y)/2*r.height; if (Math.abs(x-l.x)<w/2 && Math.abs(y-l.y)<l.h/2) { o.push(m.geometry.type+' '+Math.round(x)+','+Math.round(y)); break; } } });
      return o;})()`);
    await tema('Laboratorio claro'); await entrar('experimentos-calor'); await foto('c4-calor'); await sinSolapes('calor');
    log('  letrero: ' + JSON.stringify(await js("__em3d.letreros.medir().find(l=>/más frío/.test(l.t))")));
    let e = await encima(); comprobar(!movil || !e.length, `nada cruza la escala de la lupa al entrar: ${e.join(' · ') || 'despejada'}`);
    await js("[...document.querySelectorAll('#barra button, #panel button')].find(b=>b.textContent.trim()==='Meter todos a la taza').click()"); await esperar(3200);
    await foto('c4-calor-taza'); await sinSolapes('calor, todos en la taza');
    e = await encima(); comprobar(!movil || !e.length, `con todos en la taza tampoco: ${e.join(' · ') || 'despejada'}`);
  }

  const TAREAS = { antes, c1, c2, c3a, c3b, c4a, c4s, c4b };
  for (const p of PARTES) { log(`\n== ${p} · ${W}×${tam[1]} ==`); await TAREAS[p](); }
}
