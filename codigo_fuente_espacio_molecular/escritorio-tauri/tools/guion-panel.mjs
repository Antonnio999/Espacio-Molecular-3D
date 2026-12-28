// Borde arrastrable del panel «Leer» (1.4.1, bloque A): ancho mínimo, mitad de la ventana, cierre a la izquierda, pestaña para
// traerlo de vuelta, teclado, gráfico que se rehace, texto a la izquierda y nada de esto en el celular ni en el Modo docente.
//
//   node tools/probar-clics.mjs --guion=panel --tamanos=1366x768,390x844,844x390 --salida=panel
const TEXTO = ['modelos-leyes', 'vida-tierra', 'generacion-matriz']; // secciones con harto texto corrido

const ESTADO = `(()=>{
  const p = document.getElementById('panel'), c = document.getElementById('panelCuerpo'), t = document.getElementById('panelTirador'), q = document.getElementById('panelPestana'), r = p.getBoundingClientRect();
  const ve = (e) => e.getClientRects().length > 0, medio = (e) => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const s = document.querySelector('#panelCuerpo .curva svg'), v = __em3d.camera.view;
  return { ancho: Math.round(r.width), izq: Math.round(r.left), tam: __em3d.panelTamano(), tirador: ve(t) ? medio(t) : null, pestana: ve(q) ? medio(q) : null,
    sobraX: c.scrollWidth - c.clientWidth, letra: parseFloat(getComputedStyle(c.querySelector('.ptxt') || c).fontSize), W: innerWidth,
    curva: s ? { w: Math.round(s.getBoundingClientRect().width), vb: +s.getAttribute('viewBox').split(' ')[2],
      fuera: [...s.querySelectorAll('text')].filter((x) => { const a = x.getBBox(), b = s.viewBox.baseVal; return a.x < -0.5 || a.x + a.width > b.width + 0.5 || a.y < -0.5 || a.y + a.height > b.height + 0.5; }).map((x) => x.textContent),
      pisados: (()=>{ const L = [...s.querySelectorAll('text')].map((x) => [x.textContent, x.getBBox()]), o = []; L.forEach(([n, a], i) => L.slice(i + 1).forEach(([m, b]) => { if (Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 3) o.push(n + ' / ' + m); })); return o; })() } : null,
    desfase: v && v.enabled ? Math.round(-v.offsetX) : 0 };
})()`;
// texto parejo a la izquierda, sin cortar palabras y con renglones que no se hacen eternos (1.5.0)
const IZQUIERDA = `(()=>{ const L = [...document.querySelectorAll('#panelCuerpo p.ptxt')].filter((e) => e.getClientRects().length), s = (e) => getComputedStyle(e);
  const largo = (e) => { const r = document.createRange(), w = document.createTreeWalker(e, 4); let max = 0, n = 0, y = null; for (let t = w.nextNode(); t; t = w.nextNode()) for (let i = 0; i < t.length; i++) { r.setStart(t, i); r.setEnd(t, i + 1); const b = r.getBoundingClientRect(); if (!b.width) continue; if (y !== null && b.top > y + 3) n = 0; if (y === null || b.top > y + 3 || n === 0) y = b.bottom - 3; max = Math.max(max, ++n); } return max; }; // letras del renglón más largo
  return { parrafos: L.length, si: L.filter((e) => s(e).textAlign !== 'justify' && s(e).hyphens !== 'auto').length, letras: Math.max(0, ...L.map(largo)) }; })()`;

export async function correr(h) {
  const { js, comprobar, arrastrar, clicEn, panel, captura, solapes, ir, tam, esperar, docente, c } = h;
  const [W, H] = tam, medida = `${W}x${H}`, estado = () => js(ESTADO);
  const sinSolapes = async (que) => { const s = await solapes(); comprobar(!s.length, `${medida}: ${que}, sin recuadros encimados${s.length ? `: ${s.join(' · ')}` : ''}`); };
  const llevar = async (x, pasos = 14) => { const e = await estado(), de = e.tirador || e.pestana; await arrastrar(de, [x, de[1]], { pasos, pausa: 700 }); return estado(); };

  if (W <= 760 || H <= 520) {
    await ir('materia-estados', 700); await panel('abierto'); await esperar(500);
    const e = await estado();
    comprobar(!e.tirador && !e.pestana, `${medida}: en el celular no hay borde ni pestaña`);
    comprobar(!e.curva.fuera.length && !e.curva.pisados.length, `${medida}: la curva cabe entera (${e.curva.fuera.concat(e.curva.pisados).join(', ') || 'bien'})`);
    await sinSolapes('Leer abierto'); await captura(`panel-celular_${medida}`);
    await panel('oculto'); comprobar(!(await estado()).pestana, `${medida}: cerrado tampoco aparece la pestaña`);
    return;
  }
  const dentro = (e, que) => { comprobar(e.sobraX <= 1, `${medida}: ${que}, nada se sale a lo ancho (${e.sobraX})`); if (e.curva) comprobar(!e.curva.fuera.length && !e.curva.pisados.length && Math.abs(e.curva.w - 2 - e.curva.vb) <= 1, `${medida}: ${que}, la curva se rehízo a ${e.curva.vb} px${e.curva.fuera.concat(e.curva.pisados).map((t) => ` · «${t}»`).join('')}`); };

  await js(`localStorage.removeItem('em3d-panel-ancho')`);
  await ir('materia-estados', 900); await panel('abierto'); await esperar(800);
  const e0 = await estado();
  comprobar(!!e0.tirador, `${medida}: el borde se puede tomar (panel de ${e0.ancho} px)`);

  // más allá de la mitad: se detiene en la mitad, y la escena acompaña mientras se arrastra
  await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: e0.tirador[0], y: e0.tirador[1] });
  await c.enviar('Input.dispatchMouseEvent', { type: 'mousePressed', x: e0.tirador[0], y: e0.tirador[1], button: 'left', buttons: 1, clickCount: 1 });
  const paso = [];
  for (let i = 1; i <= 16; i++) { await c.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x: e0.tirador[0] + (W * 0.9 - e0.tirador[0]) * i / 16, y: e0.tirador[1], button: 'left', buttons: 1 }); await esperar(35); paso.push(await estado()); }
  await c.enviar('Input.dispatchMouseEvent', { type: 'mouseReleased', x: W * 0.9, y: e0.tirador[1], button: 'left', buttons: 0, clickCount: 1 });
  await esperar(700);
  const ancho = await estado();
  comprobar(Math.abs(ancho.ancho - W / 2) <= 1, `${medida}: a lo ancho llega a la mitad de la ventana (${ancho.ancho} de ${W})`);
  comprobar(paso.every((p, i) => !i || p.ancho >= paso[i - 1].ancho) && new Set(paso.map((p) => p.ancho)).size > 4, `${medida}: el ancho crece seguido (${[...new Set(paso.map((p) => p.ancho))].join(', ')})`);
  comprobar(new Set(paso.map((p) => p.desfase)).size > 4 && Math.abs(ancho.desfase - e0.desfase) > 60, `${medida}: la escena se corre mientras se arrastra (${e0.desfase} → ${ancho.desfase} px)`);
  comprobar(ancho.letra > e0.letra && ancho.letra <= e0.letra * 1.2, `${medida}: la letra crece un poco (${e0.letra} → ${ancho.letra} px)`);
  dentro(ancho, 'a la mitad'); await sinSolapes('a la mitad'); await captura(`a1-estados-mitad_${medida}`);

  const min = await llevar(250);
  comprobar(min.ancho >= 290 && min.ancho <= 310 && min.tam === 'completo', `${medida}: entre el cierre y el mínimo se queda en el mínimo (${min.ancho})`);
  dentro(min, 'en el mínimo'); await sinSolapes('en el mínimo'); await captura(`a1-estados-minimo_${medida}`);

  const cerrado = await llevar(80);
  comprobar(cerrado.tam === 'cerrado' && !!cerrado.pestana, `${medida}: llevado a la izquierda se cierra y queda la pestaña`);
  await sinSolapes('cerrado'); await captura(`a1-estados-cerrado_${medida}`);
  await clicEn(...cerrado.pestana); await esperar(800);
  const vuelve = await estado();
  comprobar(vuelve.tam === 'completo' && vuelve.ancho === min.ancho, `${medida}: la pestaña lo abre como estaba (${vuelve.tam}, ${vuelve.ancho})`);
  await llevar(70);
  const traido = await llevar(520);
  comprobar(traido.tam === 'completo' && traido.ancho > 400, `${medida}: y también se trae de vuelta arrastrando (${traido.ancho})`);

  // teclado y doble clic
  const tecla = async (key) => { await js(`document.getElementById('panelTirador').dispatchEvent(new KeyboardEvent('keydown', { key: '${key}', bubbles: true }))`); await esperar(250); return (await estado()).ancho; };
  const [fin, menos, ini] = [await tecla('End'), await tecla('ArrowLeft'), await tecla('Home')];
  comprobar(fin === Math.floor(W / 2) && menos === fin - 24 && ini === min.ancho, `${medida}: teclado: Fin ${fin}, ← ${menos}, Inicio ${ini}`);

  // el ancho elegido se mantiene en las demás secciones, y el texto va a la izquierda con renglones de largo cómodo
  for (const [i, ancho2] of [['Home', 'mínimo'], ['End', 'mitad']].entries()) for (const s of TEXTO) {
    await ir(s, 350); await panel('abierto'); await tecla(ancho2[0]); await esperar(350);
    const e = await estado(), p = await js(IZQUIERDA);
    comprobar(e.sobraX <= 1, `${medida}: ${s} (${ancho2[1]}), nada se sale a lo ancho (${e.sobraX})`);
    comprobar(p.parrafos > 0 && p.si === p.parrafos && p.letras <= 80, `${medida}: ${s}, párrafos a la izquierda ${p.si}/${p.parrafos}, renglones de hasta ${p.letras} letras`);
    await sinSolapes(`${s} (${ancho2[1]})`); await captura(`a1-${s}-${i ? 'mitad' : 'minimo'}_${medida}`);
  }
  // en el Modo docente no va; al salir vuelve el ancho elegido
  await docente(true); const d = await estado(); comprobar(!d.tirador && !d.pestana, `${medida}: sin borde ni pestaña en el Modo docente`);
  await docente(false); await panel('abierto'); await esperar(400); comprobar((await estado()).ancho === Math.floor(W / 2), `${medida}: al salir de la sala vuelve su ancho`);
  const b = (await estado()).tirador;
  for (const n of [1, 2]) for (const type of ['mousePressed', 'mouseReleased']) await c.enviar('Input.dispatchMouseEvent', { type, x: b[0], y: b[1], button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: n });
  await esperar(700);
  comprobar((await estado()).ancho === e0.ancho, `${medida}: doble clic: el ancho de siempre (${(await estado()).ancho})`);
}
