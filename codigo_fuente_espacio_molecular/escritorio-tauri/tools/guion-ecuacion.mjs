// Reacciones (1.6.0): con + y − la barra es siempre la misma. Cambian el número, el estado, la balanza y las moléculas, sin que nada desaparezca ni un
// instante, aunque se aprieten muchos clics seguidos, y sin que el teclado pierda su lugar.
//
//   ECU=rapidos,teclado,moleculas,botones node tools/probar-clics.mjs --guion=ecuacion --tamanos=1366x768,390x844,844x390 --salida=ecu
//   A pedido: ECU=capturas
const PARTES = {}, A_PEDIDO = ['capturas'], EST = '__em3d.modoActivo.estado()';
export async function correr(h) {
  const pedidas = (process.env.ECU || '').split(',').filter(Boolean), [W, H] = h.tam, m = `${W}x${H}`, { js } = h;
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`ecuacion:${n}`); const antes = h.errores.length;
    await f({ ...h, m, bien: (v, t) => h.comprobar(v, `${m}: ${t}`),
      entrar: async () => { await js(`__em3d.irModo('materia','estados')`); await h.esperar(300); await h.ir('reacciones', 1200); await h.clic('#arribaCentro .segb', '1 · Armar', { pausa: 600 }); await h.panel('oculto'); await h.esperar(1100); /* los letreros terminan de aparecer */ },
      coef: () => js(`[...document.querySelectorAll('.ecuacion .coef')].map((b) => +b.textContent)`), dice: () => js(`document.querySelector('.estado-ec').textContent`),
      apretar: async (que, n, veces, cada = 45) => { const p = await js(`(()=>{ const b = document.querySelectorAll('.cb[aria-label="${que} coeficiente"]')[${n}]; b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
        for (let i = 0; i < veces; i++) { for (const type of ['mousePressed', 'mouseReleased']) await h.c.enviar('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 }); await h.esperar(cada); } },
      tecla: async (key, code, n) => { for (const type of ['rawKeyDown', 'keyUp']) await h.c.enviar('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: n }); if (key === ' ') await h.esperar(20); } });
    h.comprobar(h.errores.length === antes, `${m}: ${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  }
}
// vigila cuadro a cuadro: la barra (la misma, en su lugar) y los letreros y moléculas que explican la escena
const VIGILAR = `(()=>{ const ec = document.querySelector('.ecuacion'), r0 = ec.getBoundingClientRect(), V = window.__vigia = { n: 0, otra: 0, chica: 0, corrida: 0, cambios: 0, apagado: 1, vacio: 0, sigue: true };
  const nodos = [...ec.querySelectorAll('*')]; new MutationObserver((L) => { for (const m of L) if (m.type === 'childList' && [...m.removedNodes, ...m.addedNodes].some((x) => x.nodeType === 1)) V.cambios++; }).observe(document.getElementById('barra'), { childList: true, subtree: true });
  V.mismos = () => nodos.every((x) => x.isConnected);
  const mirar = () => { if (!V.sigue) return; V.n++; const e = document.querySelector('.ecuacion'), r = e && e.getBoundingClientRect(); if (e !== ec) V.otra++; if (!r || r.height < 20 || getComputedStyle(e).visibility === 'hidden' || +getComputedStyle(e).opacity < 1) V.chica++; else if (Math.abs(r.top - r0.top) > 1 || Math.abs(r.left - r0.left) > 1 || Math.abs(r.width - r0.width) > 1) V.corrida++;
    const E = ${EST}; if (!E.etq.children.length || !E.fant.children.length) V.vacio++; E.etq.children.forEach((s) => { if (s.isSprite && s.userData.prio && s.material.opacity < V.apagado) { V.apagado = s.material.opacity; V.cual = \`\${s.userData.dice.replace('\\n', ' ')}, cuadro \${V.n}, \${[...document.querySelectorAll('.ecuacion .coef')].map((b) => b.textContent).join(' ')}\`; } }); requestAnimationFrame(mirar); };
  requestAnimationFrame(mirar); })()`;
const FIN = `(()=>{ const V = window.__vigia; V.sigue = false; return { ...V, mismos: V.mismos() }; })()`;
// acostado y con 9 filas de moléculas, un rótulo que no cabe queda tenue: es lo que hace siempre el motor de letreros
const revisar = (bien, v, que, acostado = false) => {
  bien(v.n > 5 && !v.otra && v.mismos, `${que}: es la misma barra, con los mismos controles (${v.n} cuadros mirados)`);
  bien(!v.chica && !v.corrida, `${que}: en ningún cuadro desaparece ni se corre${v.chica || v.corrida ? ` (${v.chica} sin barra, ${v.corrida} corrida)` : ''}`);
  bien(v.apagado > (acostado ? 0.15 : 0.6) && !v.vacio, `${que}: los letreros de la escena no se apagan (mínimo ${v.apagado.toFixed(2)}${v.cual ? `: ${v.cual}` : ''})`);
};
// lo que hay en la escena, para comparar dos caminos que llegan a los mismos coeficientes
const HUELLA = `(()=>{ const E = ${EST}, f = (v) => v.toFixed(2), m = __em3d.interaccion.mundo || null, at = []; const L = []; __em3d.scene.traverse((o) => { if (o.isMesh && o.userData.atomo) at.push(o.userData.atomo.s + [o.userData.atomo.p.x, o.userData.atomo.p.y].map(f).join()); });
  E.fant.children.forEach((g) => L.push('f' + [g.position.x, g.position.y].map(f).join() + g.children.length)); E.etq.children.forEach((s) => { if (s.isSprite) L.push(s.userData.dice + [s.position.x, s.position.y, s.userData.alto].map(f).join()); });
  const b = E.bal; L.push(b.platos[0].t.userData.dice, b.platos[1].t.userData.dice, b.veredicto.userData.dice, f(b.meta), f(b.g.position.y)); return JSON.stringify([at.sort(), L.sort()]); })()`;

PARTES.rapidos = async ({ js, entrar, apretar, coef, dice, bien, esperar }) => {
  await entrar(); bien((await dice()) === 'Sin balancear', 'parte sin balancear'); await js(VIGILAR);
  await apretar('Subir', 0, 12); bien((await coef())[0] === 9, `12 clics seguidos en +: llega a 9 y ahí se queda (${(await coef()).join(' ')})`);
  await apretar('Bajar', 0, 7); bien((await coef()).join() === '2,1,1', '7 clics seguidos en −: baja a 2'); await apretar('Subir', 2, 1); bien((await dice()) === 'Balanceada', '2 H₂ + O₂ → 2 H₂O: balanceada');
  bien(await js(`document.querySelector('.ec-acc .btn.primario').classList.contains('destacado')`), '«Ver la animación» se destaca'); await apretar('Subir', 1, 1); bien((await dice()) === 'Sin balancear', 'con otro O₂, ya no'); await esperar(300); bien(!(await js(`(()=>{ const a = document.getElementById('anuncio'); return a.hidden ? '' : a.innerText; })()`)).includes('¡Balanceada!'), 'y el aviso de que estaba balanceada se va');
  revisar(bien, await js(FIN), 'clics rápidos', await js('innerHeight < 520'));
};
PARTES.teclado = async ({ js, entrar, tecla, coef, bien, esperar }) => {
  await entrar(); await js(`document.querySelectorAll('.cb[aria-label="Subir coeficiente"]')[0].focus()`); await js(VIGILAR); const foco = () => js(`(()=>{ const a = document.activeElement; return [...document.querySelectorAll('.cb')].indexOf(a); })()`);
  const F = []; for (let i = 0; i < 10; i++) { await tecla('Enter', 'Enter', 13); await js(`document.activeElement.click()`); await esperar(60); F.push(await foco()); }
  bien(F.every((i) => i === 0), `el teclado sigue en el mismo botón, también en el tope (${F.join(' ')})`); bien((await coef())[0] === 9 && await js(`document.activeElement.getAttribute('aria-disabled') === 'true'`), 'en 9 el botón avisa que no sube más');
  await js(`document.querySelectorAll('.cb[aria-label="Bajar coeficiente"]')[0].focus()`); for (let i = 0; i < 10; i++) { await js(`document.activeElement.click()`); await esperar(40); } bien((await foco()) === 1 && (await coef())[0] === 1, 'y al bajar hasta 1 tampoco se pierde');
  revisar(bien, await js(FIN), 'teclado', await js('innerHeight < 520'));
};
PARTES.moleculas = async ({ js, entrar, apretar, coef, bien, esperar }) => {
  await entrar(); const cuantas = () => js(`(()=>{ const E = ${EST}; return [...E.mol.r, ...E.mol.p].map((l) => l.length); })()`);
  await js(`(()=>{ const l = []; __em3d.scene.traverse((o) => { if (o.isMesh && o.userData.atomo) l.push(o); }); window.__eran = l; })()`);
  await apretar('Subir', 0, 4); await apretar('Subir', 1, 2); await apretar('Subir', 2, 5); bien((await cuantas()).join() === (await coef()).join() && (await coef()).join() === '5,3,6', `hay tantas moléculas como dice cada coeficiente (${(await cuantas()).join(' ')})`);
  bien(await js(`window.__eran.every((o) => !!o.parent)`), 'las que ya estaban son las mismas: no se volvieron a crear');
  await apretar('Bajar', 0, 2); await apretar('Bajar', 2, 2); await esperar(300); const por = await js(HUELLA);
  await js(`[...document.querySelectorAll('.ec-acc .btn, .capas-caja .btn')].find((b) => b.textContent.includes('Reiniciar')).click()`); bien((await coef()).join() === '1,1,1', 'Reiniciar: todo en 1');
  await apretar('Subir', 1, 2); await apretar('Subir', 2, 3); await apretar('Subir', 0, 2); await esperar(300); bien((await coef()).join() === '3,3,4' && por === await js(HUELLA), 'por otro camino se llega a la misma escena');
  await js(`__em3d.modoActivo.elegirPorId(__em3d, 'agua')`); await esperar(200); await apretar('Subir', 0, 2); await apretar('Subir', 1, 2); await apretar('Subir', 2, 3); await esperar(300); bien(por === await js(HUELLA), 'y también partiendo de cero');
  await esperar(500); const g = () => js(`[__em3d.renderer.info.memory.geometries, __em3d.renderer.info.memory.textures]`), a = await g(); for (let i = 0; i < 6; i++) { await apretar('Subir', 0, 5, 25); await apretar('Bajar', 0, 5, 25); } await esperar(500); const b = await g(); bien(b[0] <= a[0] + 2 && b[1] <= a[1] + 12, `60 clics no dejan memoria tomada (formas ${a[0]} → ${b[0]}, texturas ${a[1]} → ${b[1]})`);
};
PARTES.botones = async ({ js, entrar, coef, dice, bien, esperar, clic, apretar }) => {
  await entrar(); await js(VIGILAR); const boton = async (t) => { if (!await js(`[...document.querySelectorAll('.ec-acc .btn')].some((b) => b.textContent.includes('${t}') && b.getClientRects().length)`)) await clic('.capas-b', '', { pausa: 250 }); await clic('.ec-acc .btn, .capas-caja .btn', t, { pausa: 400 }); };
  for (const t of ['Pista 1 de 3', 'Pista 2 de 3', 'Pista 3 de 3', 'Ver una solución']) await boton(t); bien((await coef()).join() === '2,1,2' && (await dice()) === 'Balanceada', 'tres pistas y «Ver una solución»: 2, 1 y 2');
  const v = await js(FIN); bien(!v.otra && v.mismos && !v.chica, 'las pistas y la solución no rehacen la barra');
  if (await js(`!!document.querySelector('.ec-acc .primario').getClientRects().length`)) await boton('Ver la animación'); else await clic('#arribaCentro .segb', '2 · Ver', { pausa: 400 }); /* acostado, arriba está el paso 2 */ await esperar(900); bien(await js(`${EST}.fase === 'ver' && !document.querySelector('.ecuacion')`), 'pasa a la animación'); await clic('#arribaCentro .segb', '1 · Armar', { pausa: 900 });
  bien((await coef()).join() === '2,1,2' && await js(`(()=>{ const E = ${EST}; return [...E.mol.r, ...E.mol.p].map((l) => l.length).join() === '2,1,2'; })()`), 'al volver sigue la ecuación armada'); await apretar('Subir', 0, 1); bien((await coef()).join() === '3,1,2' && (await dice()) === 'Sin balancear', 'y se puede seguir cambiando');
  if (await js(`!document.querySelector('.ecuacion .sel')?.getClientRects().length`)) return; // en el celular, la lista vive en una hoja
  await js(`(()=>{ const s = document.querySelector('.ecuacion .sel'); s.focus(); s.value = 'hcl'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`); await esperar(700); bien((await coef()).join() === '1,1,1' && await js(`document.activeElement === document.querySelector('.ecuacion .sel')`), 'al elegir otra reacción, el teclado sigue en la lista');
};
PARTES.capturas = async ({ entrar, apretar, captura, esperar, m, mouseFuera }) => {
  const n = process.env.ECU_NOMBRE || 'ecuacion'; await entrar(); await mouseFuera(); await captura(`${n}-1-inicio_${m}`); await apretar('Subir', 0, 1, 0); await captura(`${n}-2-recien-apretado_${m}`); await apretar('Subir', 2, 1); await mouseFuera(); await esperar(700); await captura(`${n}-3-balanceada_${m}`); await apretar('Subir', 0, 7); await apretar('Subir', 1, 4); await mouseFuera(); await esperar(700); await captura(`${n}-4-muchas_${m}`);
};
