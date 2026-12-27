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
  // todos los controles de la barra se pueden tocar (como en guion-bloque5)
  const nadaTapado = async (que) => {
    const t = await js(`(()=>[...document.querySelectorAll('#barra button, #hotbar button')].filter((e) => {
      if (!e.getBoundingClientRect().width || e.closest('.ventanita')) return false;
      e.scrollIntoView({ inline: 'center', block: 'nearest' });
      const q = e.getBoundingClientRect(), a = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
      return !(a && (a === e || e.contains(a)));
    }).map((e) => e.getAttribute('aria-label') || e.textContent.trim()))()`);
    comprobar(!t.length, `${que}: ningún control de la barra queda tapado${t.length ? `: ${t.join(', ')}` : ''}`);
    await js(`document.querySelectorAll('#barra .dock').forEach((e) => { e.scrollLeft = 0; })`);
  };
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
  // D3 · moléculas por categoría: se eligen en la barra, se ve cada paso y al final todos completan su octeto o dueto
  const girar = async (dx, dy) => { const c = await js(`(()=>{const r=__em3d.renderer.domElement.getBoundingClientRect(); return {x:r.left+r.width*0.5, y:r.top+r.height*(${movil ? 0.24 : 0.2})};})()`); await h.arrastrar([c.x, c.y], [c.x + dx, c.y + dy], { pausa: 900 }); await h.mouseFuera(); };
  const armada = () => ex(`(()=>{const L=__em3d.extra.enlace.atomos(); return L.every((a)=>a.libres===0) && L.reduce((k,a)=>k+a.q,0)===0;})()`);
  async function enlaces() {
    const COV = (process.env.BD_COV || 'O₂,H₂O,HCN,CH₃OH,H₂CO₃').split(',').filter(Boolean), ION = (process.env.BD_ION || 'NaCl,NaOH').split(',').filter(Boolean);
    for (const t of TEMAS) {
      await entrar('tabla-historia', 400); await tema(t);
      for (const [s, L] of [['enlace-covalente', COV], ['enlace-ionico', ION]]) {
        if (!L.length) continue;
        await entrar(s, 900);
        if (t === TEMAS[0] && !process.env.BD_CORTO) { await h.clic('#barra .cr-c', '', { pausa: 500 }); await foto(`${s.replace('enlace-', '')}-lista`); await js(`document.body.click()`); await js(`document.querySelector('.cr-rejilla').hidden=true`); }
        for (const f of L) {
          comprobar(await js(`(()=>{const c=__em3d.carrusel, i=c.items.find((x)=>x.t===${JSON.stringify(f)}); if (!i) return false; if (c.valor()!==i.id) c.elegir(i.id); return true;})()`), `${f} está en ${s}`);
          await esperar(300);
          const n = await js(`document.querySelectorAll('.reproductor .rp-paso').length`);
          for (let i = 0; i < n && t === TEMAS[0] && !process.env.BD_CORTO; i++) {
            await js(`document.querySelector('.reproductor').tramo(${i}, ${i}, ${i ? 0.6 : 1})`);
            for (let k = 0; k < 40 && await js(`document.querySelector('.reproductor').estado().andando`); k++) await esperar(300);
            await esperar(500); log(`    ${f} ${i + 1}/${n}: ${await ex('__em3d.extra.enlace.frase()')}`);
            await sinSolapes(`${f}, paso ${i + 1}`); await foto(`${f}-paso${i + 1}`);
          }
          await js(`document.querySelector('.reproductor').fijar(1e6)`); await esperar(1800);
          log(`    ${f} final (${t}): ${await ex('__em3d.extra.enlace.frase()')} · ${(await costo()).join(' llamadas, ')} triángulos`);
          comprobar((await armada()) === true, `${f}: todos los átomos completan su octeto o dueto y la carga total es 0`);
          await sinSolapes(`${f} terminada, ${t}`); if (t === TEMAS[0]) await nadaTapado(f); await foto(`${f}-${t}`);
          if (t === TEMAS[0]) for (const [dx, dy] of [[90, 10], [60, 40]]) { await girar(dx, dy); await sinSolapes(`${f} girada`); }
          if (t === TEMAS[0]) await foto(`${f}-girada`);
        }
      }
    }
    await tema('claro');
  }
  // las ternarias se terminan con la mano: se arrastra el grupo que falta hasta el átomo central
  async function armar() {
    const T = TEMAS[0], con = T === 'claro' ? '' : `-${T}`;
    if (con) { await entrar('tabla-historia', 400); await tema(T); }
    const F = '__em3d.extra.formacion';
    const donde = (i) => js(`(()=>{const a=__em3d, v=${F}.atomos()[${i}].p.clone().project(a.camera), r=a.renderer.domElement.getBoundingClientRect(); return {x:r.left+(v.x+1)/2*r.width, y:r.top+(1-v.y)/2*r.height};})()`);
    for (const [f, mueve, meta] of [['H₂O', [], 2], ['CO₂', [], 2], ['HCN', [], 2], ['CH₃OH', [[1, 0]], 5], ['H₂CO₃', [[2, 0], [3, 0]], 5], ['NaOH', [[2, 0]], 2], ['Gas noble', [], 0]].filter(([f]) => !process.env.BD_ARMA || process.env.BD_ARMA.split(',').includes(f))) {
      await entrar('enlace-formacion', 900);
      await js(`__em3d.carrusel.elegir(${JSON.stringify(f)})`); await esperar(3200);
      await sinSolapes(`armar ${f}, al empezar`); await foto(`armar-${f}-0${con}`);
      for (const [de, a] of mueve) {
        const p = await donde(de), q = await donde(a);
        const cerca = f === 'NaOH' ? 0.5 : 0.42; // se suelta cerca, no encima
        await h.arrastrar([p.x, p.y], [q.x + (p.x - q.x) * cerca, q.y + (p.y - q.y) * cerca], { pausa: 3600 });
      }
      await h.mouseFuera(); await esperar(700);
      const r = await js(`(()=>{const F=${F}, A=F.atomos(); return {n:F.enlaces().filter((e)=>e.listo).length, ok:A.every((a)=>{const c=F.cuentas(a); return c.libres===0 && c.dar===0;}), car:document.querySelector('#barra .cr-c').textContent, o:F.enlaces().map((e)=>e.a.s+e.b.s+(e.o||e.n)).join(' ')};})()`);
      comprobar(r.n === meta && (f === 'Gas noble' || r.ok), `${f}: quedan ${r.n} enlaces (${r.o}) y todos completos`); comprobar(r.car.includes(f), `${f}: sigue elegida en la barra (${r.car})`);
      await sinSolapes(`armar ${f}, terminada`); await foto(`armar-${f}-1${con}`);
    }
    await entrar('enlace-formacion', 900); await nadaTapado('enlace-formacion'); await h.clic('#barra .cr-c', '', { pausa: 500 }); await foto(`armar-lista${con}`);
    if (con) await tema('claro');
  }
  // los textos de «Leer», abiertos enteros: se listan para revisarlos y se mira que ninguno mande a tocar algo que no está
  async function leer() {
    const S = (process.env.BD_SEC || 'enlace-formacion,enlace-octeto,enlace-prediccion,enlace-covalente,enlace-ionico,enlace-metalico,enlace-redes,enlace-propiedades,tabla-tabla3d,tabla-armar,tabla-historia').split(',');
    for (const s of S) {
      await ir(s, 1300); await h.panel('abierto'); await esperar(500);
      const r = await js(`(()=>{const p=document.getElementById('panelCuerpo'); const J=[...p.querySelectorAll('p')].filter((e)=>e.getClientRects().length && e.textContent.trim().length>90);
        return { t: p.innerText.replace(/\\n+/g,' ¶ '), sin: J.filter((e)=>getComputedStyle(e).textAlign!=='justify').map((e)=>e.textContent.trim().slice(0,60)), largo: J.map((e)=>e.textContent.trim().length) };})()`);
      log(`\n[${s}] ${r.t}`);
      log(`  párrafos largos: ${r.largo.join(', ') || 'ninguno'}${r.sin.length ? ` · sin justificar: ${r.sin.join(' | ')}` : ''}`);
      const corte = await js(`(()=>{const r=document.createRange(), an=(e)=>{r.selectNodeContents(e); return r.getBoundingClientRect().width-e.getBoundingClientRect().width;}; return [...document.querySelectorAll('#barra .rp-t')].filter((e)=>e.getClientRects().length && an(e)>0.1).map((e)=>e.textContent+' (le faltan '+an(e).toFixed(1)+' px)');})()`);
      comprobar(!corte.length, `${s}: los nombres de los pasos no quedan cortados${corte.length ? `: ${corte.join(', ')}` : ''}`);
      await foto(`leer-${s}`);
    }
  }
  // «Arma la tabla» de verdad: una ronda completa tocando los casilleros, un error a propósito, la pista y «Otra ronda»
  async function tabla() {
    const G = '__em3d.extra.armarTabla', nota = () => ex(`${G}.nota()`);
    await entrar('tabla-armar', 1000); await h.clic('.tb-cab .btn', 'Empezar de nuevo', { pausa: 500 });
    const n = await ex(`${G}.ronda()`), z0 = await ex(`${G}.carta()`);
    const otra = await js(`(()=>[...document.querySelectorAll('.at-celda[data-z]:not(:disabled)')].map((c)=>+c.dataset.z).find((z)=>z!==${z0}))()`);
    await h.clic(`.at-celda[data-z="${otra}"]`, '', { pausa: 400 });
    comprobar(/^(Revise|El helio|Esa fila|Esa es)/.test(await nota()) && await ex(`${G}.carta()`) === z0, `un casillero equivocado explica por qué y no avanza: “${await nota()}”`);
    await h.clic('.at-carta .btn', 'Pista', { pausa: 400 });
    comprobar(await js(`document.querySelectorAll('.at-carta span').length > 0`), 'la pista aparece en la carta'); await sinSolapes('arma la tabla con pista');
    for (let i = 0; i < n; i++) if (!(await h.clic(`.at-celda[data-z="${await ex(`${G}.carta()`)}"]`, '', { pausa: 260 }))) break;
    comprobar(await ex(`${G}.puestos()`) === n && await ex(`${G}.carta()`) === null, `ronda completa con toques reales: ${await ex(`${G}.puestos()`)} de ${n} elementos en su lugar`);
    await sinSolapes('arma la tabla, ronda completa'); await foto('armar-ronda');
    await h.clic('.at-carta .btn', 'Otra ronda', { pausa: 500 });
    comprobar(await ex(`${G}.carta()`) !== null, '«Otra ronda» trae una carta nueva');
    await h.clic('#barra .segb', 'Como Mendeléiev', { pausa: 700 }); await sinSolapes('arma la tabla, como Mendeléiev'); await foto('armar-mendeleiev');
    for (let i = 0; i < 5; i++) { const col = await js(`(()=>{const k=document.querySelector('.at-mano .jg-carta'); return k ? +k.dataset.col : -1;})()`); if (col < 0) break;
      await h.clic('.at-mano .jg-carta', '', { pausa: 200 }); await h.clic(`.at-celda[aria-label="Fila 3, columna ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][col]}"]`, '', { pausa: 260 }); }
    comprobar(await js(`!document.querySelector('.at-mano .jg-carta')`), 'Mendeléiev: las cinco tarjetas quedan en su columna con toques reales');
    await sinSolapes('arma la tabla, Mendeléiev terminada'); await foto('armar-mendeleiev-fin');
    await h.clic('#barra .segb', 'Por configuración', { pausa: 500 });
  }
  const TAREAS = { leer, antes, tabla, tablas, base, octeto, enlaces, armar };
  for (const p of PARTES) { log(`\n== ${p} · ${W}×${tam[1]} ==`); await TAREAS[p](); }
}
