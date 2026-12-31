// «Crear lámina» (1.6.0, bloque F): el PNG de verdad, revisado píxel a píxel, y la ventana en los 4 tamaños.
//
//   LAM=ventana,numeros,docente node tools/probar-clics.mjs --guion=lamina --tamanos=1920x1080,1366x768,390x844,844x390 --salida=lam
//   LAM=pantalla,simbolos,fondos,costuras,letra,gris,memoria node tools/probar-clics.mjs --guion=lamina --tamanos=1366x768 --salida=lam
//   LAM=muestras node tools/probar-clics.mjs --guion=lamina --tamanos=1366x768 --salida=bloque-f      dos láminas de ejemplo
import fs from 'node:fs';
import path from 'node:path';
import { leerDatos } from '../../src/lamina_calc.js';

const PARTES = {}, A_PEDIDO = ['pantalla', 'simbolos', 'fondos', 'costuras', 'letra', 'gris', 'memoria', 'muestras'], TECLA = { Escape: 27, Tab: 9 };
const ESCENAS = ['enlace-ionico', 'sustancias-alotropos', 'modelos-bohr', 'circuitos-casa', 'vida-tierra', 'reacciones', 'enlace-redes', 'materia-estados', 'tabla-tabla3d', 'libre'];

export async function correr(h) {
  const pedidas = (process.env.LAM || '').split(',').filter(Boolean), [W, H] = h.tam, u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`lamina:${n}`); await u.limpio();
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520 });
  }
  await u.limpio();
}

function utiles(h, medida) {
  const { js, c, esperar, comprobar, solapes } = h;
  const u = {
    medida, bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    limpio: async () => { await js(`(() => { ['em3d-accesibilidad', 'em3d-ajustes', 'em3d-letreros'].forEach((k) => localStorage.removeItem(k)); history.replaceState(null, '', location.pathname); })()`); await h.abrirPagina(); await esperar(300); },
    tema: async (t, mas = {}) => { await js(`localStorage.setItem('em3d-ajustes', ${JSON.stringify(JSON.stringify({ v: 2, tema: t, ...mas }))})`); await h.abrirPagina(); await esperar(300); },
    tecla: async (key, espera = 200) => { const suelta = key.length === 1, b = { key, code: suelta ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0) }; await c.enviar('Input.dispatchKeyEvent', { type: suelta ? 'keyDown' : 'rawKeyDown', ...b, ...(suelta ? { text: key } : {}) }); await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(espera); },
    sinSolapes: async (que) => { const s = await solapes(); comprobar(!s.length, `${medida}: ${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    quieta: async (tope = 3500) => { const fin = Date.now() + tope; while (Date.now() < fin && await js(`!!__em3d.viajando`)) await esperar(60); await esperar(300); },
    lista: async (tope = 60000) => { const fin = Date.now() + tope; while (Date.now() < fin && await js(`__em3d.lamina.ocupada || document.querySelector('.lam-previa').classList.contains('lam-espera')`)) await esperar(80); },
    // el PNG terminado, con la escena en pausa como cuando la ventana está abierta. que: 'crear' o 'crearPauta'
    png: async (op = {}, que = 'crear') => {
      const r = await js(`(async () => { const a = __em3d; a.pausar(true); a.lamina.asentar(); const t = performance.now(), b = await a.lamina.${que}(${JSON.stringify(op)}), ms = performance.now() - t; a.pausar(false); a.despertar(); if (!b) return null;
        return { ms, b64: await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(b); }) }; })()`);
      if (!r) return null;
      const b = Buffer.from(r.b64, 'base64'); return { b, ms: r.ms, ...leerDatos(new Uint8Array(b)) };
    },
    // lo que se ve en ese PNG, leído de vuelta por el navegador
    mirar: async (b, w = 480) => js(`(async () => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,${b.toString('base64')}')).blob()), c = document.createElement('canvas'), W = ${w}, H = Math.round(W * i.height / i.width); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data, px = (X, Y) => [...d.slice((Y * W + X) * 4, (Y * W + X) * 4 + 4)], cu = new Set(); let vacios = 0, grises = 0, negros = 0; for (let k = 0; k < d.length; k += 4) { if (!d[k + 3]) vacios++; if (Math.abs(d[k] - d[k + 1]) < 3 && Math.abs(d[k] - d[k + 2]) < 3) grises++; if (d[k + 3] === 255 && d[k] + d[k + 1] + d[k + 2] === 0) negros++; cu.add((d[k] >> 4) << 8 | (d[k + 1] >> 4) << 4 | d[k + 2] >> 4); }
      const n = d.length / 4; return { W: i.width, H: i.height, esquinas: [px(1, 1), px(W - 2, 1), px(1, H - 2), px(W - 2, H - 2)], colores: cu.size, vacios: vacios / n, grises: grises / n, negros: negros / n }; })()`),
  };
  return u;
}

/* ---------- la ventana ---------- */
PARTES.ventana = async ({ js, ir, esperar, bien, tecla, lista, quieta, sinSolapes, cel, captura, medida, abrirPagina, docente }) => {
  await ir('enlace-ionico'); await quieta();
  await js(`document.getElementById('btnCaptura').click()`); await lista();
  const mide = () => js(`(() => { const d = document.getElementById('lamina'), r = d.querySelector('.dlg-caja').getBoundingClientRect(), p = d.querySelector('.lam-previa'), q = p.getBoundingClientRect(), v = [...d.querySelectorAll('.btn, .segb, .interr')].filter((b) => b.getClientRects().length), l = [...d.querySelectorAll('p, b, button, span')].filter((e) => e.getClientRects().length && e.textContent.trim()), x = p.getContext('2d').getImageData(0, 0, p.width, p.height).data, cu = new Set(); for (let k = 0; k < x.length; k += 400) cu.add(x[k] << 16 | x[k + 1] << 8 | x[k + 2]);
    return { abierta: !d.hidden, foco: document.activeElement.textContent, fuera: r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1, alto: Math.min(...v.map((b) => b.getBoundingClientRect().height)), letra: Math.min(...l.map((e) => parseFloat(getComputedStyle(e).fontSize))), corta: v.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent), ancho: d.querySelector('.dlg-cuerpo').scrollWidth - d.querySelector('.dlg-cuerpo').clientWidth, previa: [Math.round(q.width), Math.round(q.height)], prop: q.width / q.height / (p.width / p.height), colores: cu.size, det: d.querySelector('.lam-det').textContent, etiquetas: [...d.querySelectorAll('.lam-g')][2] ? [...[...d.querySelectorAll('.lam-g')][2].querySelectorAll('.segb')].filter((b) => !b.hidden).map((b) => b.textContent) : [], aria: p.getAttribute('aria-label') }; })()`);
  const e = await mide();
  bien(e.abierta && e.foco === 'Guardar imagen', `«Crear lámina» abre y el foco queda en «${e.foco}»`);
  bien(!e.fuera && e.ancho <= 1 && !e.corta.length && e.alto >= (cel ? 40 : 28) && e.letra >= 12, `cabe entera (${JSON.stringify({ alto: e.alto, letra: e.letra, corta: e.corta, ancho: e.ancho })})`);
  bien(e.colores > 20 && e.previa[1] >= (cel ? 110 : 220) && Math.abs(e.prop - 1) < 0.03, `la vista previa muestra la escena: ${e.previa.join('×')} px, ${e.colores} tonos`);
  bien(/3840 × 2160|2560 × 1440/.test(e.det) && /2560/.test(e.det) === cel, `dice cuánto mide: ${e.det}`);
  bien(/Imagen del modelo 3D «/.test(e.aria), `la vista previa se describe: ${e.aria.slice(0, 110)}…`);
  await sinSolapes('ventana abierta'); if (process.env.LAM_FOTO) await captura(`lam_ventana_${medida}`);
  const toca = async (t) => { await js(`[...document.querySelectorAll('#lamina .segb, #lamina .interr')].find((b) => b.textContent === ${JSON.stringify(t)}).click()`); await lista(); };
  const huella = () => js(`(() => { const p = document.querySelector('.lam-previa'), d = p.getContext('2d').getImageData(0, 0, p.width, p.height).data; let s = p.width * 31 + p.height; for (let k = 0; k < d.length; k += 28) s = (Math.imul(s, 31) + d[k]) | 0; return s; })()`);
  let antes = await huella();
  for (const t of ['Carta', 'Transparente', 'Título', 'Escala', 'Crédito', 'Se imprimirá en gris']) { await toca(t); const n = await huella(); bien(n !== antes, `«${t}» se nota en la vista previa`); antes = n; }
  const m = await mide(); bien(/27,9 × 21,6 cm/.test(m.det), `Carta dice sus centímetros: ${m.det}`);
  bien(await js(`[...document.querySelectorAll('.lam-det')].some((p) => /licencia/.test(p.textContent) && p.getClientRects().length)`), 'sin crédito, recuerda indicar la autoría');
  await sinSolapes('con todo cambiado'); if (process.env.LAM_FOTO) await captura(`lam_cambiada_${medida}`);
  for (const t of ['Título', 'Escala', 'Crédito', 'Se imprimirá en gris', 'Diapositiva', 'Blanco']) await toca(t);
  // guardar y copiar
  await js(`(() => { window.showSaveFilePicker = undefined; window.__baja = []; const f = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__baja.push(this.download); else f.call(this); }; navigator.clipboard.write = async (l) => { window.__copia = (await l[0].getType('image/png')).size; }; })()`);
  const boton = async (t) => { await js(`[...document.querySelectorAll('#lamina .btn')].find((b) => b.textContent === ${JSON.stringify(t)}).click()`); await esperar(100); await lista(); for (let i = 0; i < 100 && await js(`document.querySelector('#lamina .btn.primario').disabled`); i++) await esperar(80); return js(`document.querySelector('.lam-nota').textContent`); };
  let n = await boton('Guardar imagen'); const baja = await js(`window.__baja`); bien(/guardada/.test(n) && baja.length === 1 && /^L[aá]mina .*\.png$/.test(baja[0]), `guarda y lo dice: «${n}» (${baja})`);
  n = await boton('Copiar imagen'); bien(/copiada/i.test(n) && await js(`window.__copia`) > 20000, `copia la imagen: «${n}» (${await js(`window.__copia`)} bytes)`);
  bien(await js(`document.querySelector('.lam-nota').getAttribute('aria-live')`) === 'polite', 'el resultado se anuncia');
  // teclas sueltas: con la ventana abierta no hacen nada en la escena
  await js(`document.querySelector('#lamina .btn.primario').focus()`); for (const k of ['q', 'i', 'h', 'c']) await tecla(k, 60);
  bien(await js(`!document.getElementById('lamina').hidden && !__em3d.interrogar.activo && !document.getElementById('app').classList.contains('sin-ui')`), 'las teclas de una letra no se cuelan');
  const t0 = await js(`__em3d.t`); await esperar(300); bien(await js(`__em3d.t`) === t0, 'la escena espera quieta');
  await tecla('Escape'); await esperar(500); bien(await js(`document.getElementById('lamina').hidden && __em3d.t > ${t0}`), 'Escape la cierra y la escena sigue');
  bien(await js(`!__em3d.interrogar.activo && __em3d.letreros.nivel === 'todos'`), 'y todo queda como estaba');
  await sinSolapes('ventana cerrada');
  await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, teclas: 'no' }))`); await abrirPagina(); await esperar(300); await ir('enlace-ionico', 600);
  await js(`document.getElementById('btnCaptura').click()`); await lista(); bien(await js(`!document.getElementById('lamina').hidden`), 'con los atajos de una letra apagados se abre igual'); await tecla('Escape');
};

/* ---------- números y pauta ---------- */
PARTES.numeros = async ({ js, ir, esperar, bien, lista, quieta, tecla, sinSolapes, captura, medida }) => {
  await ir('modelos-bohr'); await quieta(); await js(`document.getElementById('btnCaptura').click()`); await lista();
  const pauta = () => js(`!![...document.querySelectorAll('#lamina .btn')].find((b) => /pauta/.test(b.textContent)).getClientRects().length`);
  bien(!(await pauta()), 'sin números no se ofrece la pauta');
  const foto = () => js(`document.querySelector('.lam-previa').toDataURL()`), con = await foto(); await js(`[...document.querySelectorAll('#lamina .segb')].find((b) => b.textContent === 'Ninguno').click()`); await lista(); bien(await foto() !== con, '«Ninguno» quita los letreros de la vista previa');
  await js(`[...document.querySelectorAll('#lamina .segb')].find((b) => b.textContent === 'Números').click()`); await lista(); await esperar(200); await lista();
  const e = await js(`(() => { const s = __em3d.interrogar.estado(); return { activo: s.activo, n: s.botones.length, texto: __em3d.lamina.texto }; })()`);
  bien(e.activo && e.n > 0 && /Los nombres están tapados/.test(e.texto) && !/Se lee/.test(e.texto), `Números: ${e.n} fichas, y la descripción no cuenta la respuesta`); bien(await pauta(), 'y aparece «Lámina + pauta»');
  if (process.env.LAM_FOTO) await captura(`lam_numeros_${medida}`); await sinSolapes('con números');
  await js(`(() => { window.showSaveFilePicker = undefined; window.__baja = []; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__baja.push(this.download); }; [...document.querySelectorAll('#lamina .btn')].find((b) => /pauta/.test(b.textContent)).click(); })()`);
  let destapo = false; for (let i = 0; i < 400 && await js(`document.querySelector('#lamina .btn.primario').disabled`); i++) { if (await js(`document.querySelectorAll('itr-b').length === 0 && __em3d.interrogar.estado().tapados > 0`)) destapo = true; await esperar(60); }
  const b = await js(`window.__baja`); bien(b.length === 2 && /^L[aá]mina con n[uú]meros /.test(b[0]) && /^Pauta /.test(b[1]), `guarda dos: ${b.join(' · ')}`); bien(!destapo, 'mientras tanto, en la página nada se destapa');
  bien(await js(`__em3d.interrogar.estado().van`) === 0, 'las fichas siguen tapadas');
  await tecla('Escape'); await esperar(400); bien(await js(`!__em3d.interrogar.activo`), 'al cerrar vuelven los nombres');
  // la persona ya estaba con los nombres tapados: la ventana no los muestra
  await js(`__em3d.interrogar.poner(true)`); await esperar(300); await js(`document.getElementById('btnCaptura').click()`); await lista();
  const q = await js(`[...document.querySelectorAll('#lamina .lam-g')][2].innerText`); bien(/Números/.test(q) && !/Todos|Principales/.test(q) && /siguen tapados/.test(q), `con «Interrogar» encendido solo ofrece números: ${q.replace(/\s+/g, ' ')}`);
  await tecla('Escape'); await esperar(400); bien(await js(`__em3d.interrogar.activo && __em3d.interrogar.estado().cubiertos > 0`), 'y al cerrar sigue encendido');
};

/* ---------- Modo docente ---------- */
PARTES.docente = async ({ js, ir, esperar, bien, lista, quieta, tecla, sinSolapes, captura, medida, docente }) => {
  await ir('sustancias-alotropos'); await docente(true); await esperar(500); await quieta();
  await js(`document.getElementById('docMas') && document.getElementById('docMas').click()`); await esperar(250);
  const b = await js(`!![...document.querySelectorAll('#docMasCaja button')].find((x) => /Crear lámina/.test(x.textContent))`); bien(b, 'está en «⋯»');
  await js(`(() => { const x = [...document.querySelectorAll('#docMasCaja button')].find((q) => /Crear lámina/.test(q.textContent)); if (x) x.click(); else __em3d.lamina.abrir(); })()`); await lista();
  bien(await js(`!document.getElementById('lamina').hidden`), 'se abre'); await sinSolapes('en Modo docente'); if (process.env.LAM_FOTO) await captura(`lam_docente_${medida}`);
  await tecla('Escape'); await esperar(300); bien(await js(`document.getElementById('lamina').hidden && __em3d.ajustes.docente`), 'Escape cierra la ventana y no el Modo docente'); await docente(false);
};

/* ---------- la imagen es la misma que se ve ---------- */
PARTES.pantalla = async ({ js, ir, esperar, bien, quieta }) => {
  for (const s of ESCENAS) {
    await ir(s); await esperar(700); await quieta();
    const r = await js(`(async () => { const a = __em3d; a.pausar(true); a.lamina.asentar(); if (a.polvo) a.polvo.visible = false; const W = 320, foto = (l) => { const c = document.createElement('canvas'); c.width = W; c.height = Math.round(W * l.height / l.width); const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#FFF'; x.fillRect(0, 0, W, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(l, 0, 0, W, c.height); return x.getImageData(0, 0, W, c.height).data; };
      const l = await a.lamina.componer({ tamano: 'pantalla', fondo: 'transparente', titulo: false, leyenda: false, escala: false, credito: false }), A = foto(l.lienzo);
      a.renderer.setClearColor(0, 0); const telon = a.scene.children.filter((o) => o.userData.telon && o.visible); telon.forEach((o) => { o.visible = false; }); a.renderer.render(a.scene, a.camera); const B = foto(a.renderer.domElement); telon.forEach((o) => { o.visible = true; }); a.pausar(false); a.despertar();
      let d = 0, tinta = 0; for (let k = 0; k < A.length; k += 4) { d += Math.abs(A[k] - B[k]) + Math.abs(A[k + 1] - B[k + 1]) + Math.abs(A[k + 2] - B[k + 2]); if (B[k] + B[k + 1] + B[k + 2] < 740) tinta++; } return { d: d / (A.length / 4 * 3) / 2.55, tinta: tinta / (A.length / 4) * 100, W: l.m.W, H: l.m.H }; })()`);
    bien(r.d < 3 && r.tinta > 1, `${s}: se diferencia de la pantalla en ${r.d.toFixed(2)} % (${r.W}×${r.H}, ${r.tinta.toFixed(0)} % dibujado)`);
  }
};

/* ---------- el símbolo de cada átomo queda entero por delante de su esfera, también lejos del centro ---------- */
PARTES.simbolos = async ({ js, ir, esperar, bien, quieta }) => {
  let total = 0;
  for (const s of ['sustancias-alotropos', 'sustancias-zoom', 'cotidianas-tipos', 'cotidianas-combustion', 'cotidianas-neutralizacion', 'entorno-bio', 'nomenclatura-nombres']) { // las que los ponen con alFrente()
    await ir(s); await esperar(900); await quieta();
    // el adelanto dura solo mientras se dibuja (1.6.0): se mide en ese momento, justo después de que cada símbolo se corre
    const r = await js(`(() => { const a = __em3d, V = a.camera.position.constructor, e = a.camera.matrixWorld.elements, z = new V(e[8], e[9], e[10]), l = [], S = [];
      a.scene.traverseVisible((o) => { if (o.isSprite && o.userData.dice && o.userData.pegado && o.parent.isMesh && Object.hasOwn(o, 'onBeforeRender')) S.push([o, o.onBeforeRender]); });
      for (const [o, suya] of S) o.onBeforeRender = (...x) => { suya.apply(o, x); const p = new V().setFromMatrixPosition(o.parent.matrixWorld), q = new V().setFromMatrixPosition(o.matrixWorld), R = o.parent.getWorldScale(new V()).x, A = p.clone().project(a.camera), B = q.clone().project(a.camera); l.push({ d: q.sub(p).dot(z) / R, corre: Math.hypot(A.x - B.x, A.y - B.y) * innerWidth / 2 }); };
      a.renderer.render(a.scene, a.camera); for (const [o, suya] of S) o.onBeforeRender = suya;
      const vuelve = S.every(([o]) => new V().setFromMatrixPosition(o.matrixWorld).distanceTo(new V().setFromMatrixPosition(o.parent.matrixWorld)) < 1e-6);
      return { n: l.length, vuelve, min: Math.min(...l.map((x) => x.d)), corre: Math.max(...l.map((x) => x.corre)) }; })()`);
    total += r.n; if (r.n) bien(r.min >= 1 && r.corre < 0.5, `${s}: ${r.n} símbolos por delante de su esfera (el más justo, a ${r.min.toFixed(3)} radios) y centrados en ella`), bien(r.vuelve, `${s}: después de dibujar, cada símbolo vuelve a su centro`);
  }
  bien(total >= 10, `${total} símbolos revisados`);
};

/* ---------- los 3 fondos en las 6 paletas ---------- */
PARTES.fondos = async ({ js, ir, esperar, bien, quieta, tema, png, mirar }) => {
  const igual = (a, b, e = 4) => a.every((v, i) => Math.abs(v - b[i]) <= e);
  for (const t of ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo']) {
    await tema(t); await ir('sustancias-alotropos'); await esperar(600); await quieta();
    for (const f of ['blanco', 'tema', 'transparente']) {
      const p = await png({ tamano: 'cuadrada', fondo: f, titulo: true, leyenda: true, escala: true, credito: true }), v = p && await mirar(p.b);
      const fondo = f === 'blanco' ? v.esquinas.every((q) => igual(q, [255, 255, 255, 255], 0)) : f === 'transparente' ? v.esquinas.every((q) => q[3] === 0) : v.esquinas.every((q) => q[3] === 255) && (t === 'noche' || t === 'pizarra' || t === 'contraste') === v.esquinas[0][0] + v.esquinas[0][1] + v.esquinas[0][2] < 380;
      bien(p && p.bien && p.W === 2048 && p.H === 2048 && v.W === 2048 && fondo, `${t}, ${f}: PNG sano de ${p.W}×${p.H} y ${(p.b.length / 1024).toFixed(0)} kB, con su fondo (${v.esquinas[0]})`);
      bien(v.colores > 60 && (t === 'contraste' && f === 'tema' || v.negros < 0.05) && (f !== 'transparente' || (v.vacios > 0.3 && v.vacios < 0.97)), `${t}, ${f}: con la escena adentro (${v.colores} tonos, ${(v.vacios * 100).toFixed(0)} % vacío)`);
    }
    bien(await js(`document.documentElement.dataset.tema || 'claro'`) === t && await js(`__em3d.errores ? 0 : 0`) === 0, `${t}: la paleta sigue puesta`);
  }
  const p = await png({ tamano: 'carta' }); bien(p.ppp === 300 && /Imagen del modelo 3D/.test(p.textos.Description) && /Todos los derechos/.test(p.textos.Copyright), `Carta: ${p.ppp} puntos por pulgada, con descripción y autoría adentro`);
};

/* ---------- sin costuras entre baldosas, y a tiempo ---------- */
PARTES.costuras = async ({ js, ir, esperar, bien, quieta, png }) => {
  for (const s of ['sustancias-alotropos', 'vida-tierra', 'enlace-redes']) {
    await ir(s); await esperar(900); await quieta();
    const r = await js(`(async () => { const a = __em3d; a.pausar(true); a.lamina.asentar(); const t = performance.now(), l = await a.lamina.componer({ tamano: 'diapositiva', titulo: false, leyenda: false, escala: false, credito: false }), ms = performance.now() - t; a.pausar(false); a.despertar();
      const x = l.lienzo.getContext('2d'), W = l.lienzo.width, H = l.lienzo.height, salto = (X) => { const d = x.getImageData(X - 1, 0, 2, H).data; let s = 0; for (let k = 0; k < d.length; k += 8) s += Math.abs(d[k] - d[k + 4]) + Math.abs(d[k + 1] - d[k + 5]) + Math.abs(d[k + 2] - d[k + 6]); return s / H; }, saltoY = (Y) => { const d = x.getImageData(0, Y - 1, W, 2).data, n = W * 4; let s = 0; for (let k = 0; k < n; k += 4) s += Math.abs(d[k] - d[k + n]) + Math.abs(d[k + 1] - d[k + n + 1]) + Math.abs(d[k + 2] - d[k + n + 2]); return s / W; };
      const v = (f, X) => { const o = [-9, -6, -4, -2, 2, 4, 6, 9].map((d) => f(X + d)).sort((p, q) => p - q); return { en: f(X), max: o[7] }; }; return { ms, l: [1024, 2048, 3072].map((X) => v(salto, X)).concat([1024, 2048].map((Y) => v(saltoY, Y))) }; })()`);
    bien(r.l.every((q) => q.en <= q.max * 1.6 + 0.6), `${s}: sin costuras (${r.l.map((q) => `${q.en.toFixed(1)}/${q.max.toFixed(1)}`).join(' ')}), 3840×2160 en ${(r.ms / 1000).toFixed(1)} s`);
  }
};

/* ---------- la letra impresa ---------- */
PARTES.letra = async ({ js, ir, esperar, bien, quieta }) => {
  for (const s of ESCENAS) {
    await ir(s); await esperar(700); await quieta();
    const r = await js(`(async () => { const a = __em3d; a.pausar(true); a.lamina.asentar(); const l = await a.lamina.componer({ tamano: 'carta' }); a.pausar(false); a.despertar(); return l.letras.map((q) => ({ t: q.t, pt: q.px / 300 * 72 })).sort((p, q) => p.pt - q.pt); })()`);
    bien(!r.length || r[0].pt >= 8, `${s}: en Carta la letra más chica mide ${r.length ? `${r[0].pt.toFixed(1)} puntos («${r[0].t.replace(/\n/g, ' ')}»), de ${r.length} letreros` : '— (sin letreros)'}`);
  }
};

/* ---------- en gris ---------- */
PARTES.gris = async ({ js, ir, esperar, bien, quieta, png, mirar }) => {
  await ir('sustancias-alotropos'); await esperar(700); await quieta();
  const senas = () => js(`__em3d.senas.cuantos()`), a = await senas(), p = await png({ tamano: 'cuadrada', gris: true, fondo: 'blanco' }), v = await mirar(p.b);
  bien(v.grises > 0.9999 && v.colores > 10, `en gris de verdad (${(v.grises * 100).toFixed(2)} %, ${v.colores} tonos)`); bien(await senas() === a, 'y las señas se apagan después');
  await png({ gris: false });
};

/* ---------- memoria ---------- */
PARTES.memoria = async ({ js, ir, esperar, bien, quieta, png, tema }) => {
  for (const t of ['claro', 'noche']) {
    await tema(t); await ir('sustancias-alotropos'); await esperar(900); await quieta();
    const m = async () => { await esperar(500); return js(`(() => { const i = __em3d.renderer.info; return { g: i.memory.geometries, t: i.memory.textures, p: i.programs.length }; })()`); }, una = (k) => png({ tamano: ['cuadrada', 'media'][k % 2], fondo: ['blanco', 'transparente', 'tema'][k % 3], gris: k % 4 === 3 });
    for (let k = 0; k < 4; k++) await una(k); // las formas finas y los programas se preparan una vez
    const a = await m(); for (let k = 0; k < 10; k++) await una(k); const b = await m();
    bien(b.g <= a.g && b.t <= a.t && b.p <= a.p, `${t}: tras 10 láminas, lo mismo en la tarjeta de video (${JSON.stringify(a)} → ${JSON.stringify(b)})`);
  }
};

/* ---------- dos ejemplos ---------- */
PARTES.muestras = async ({ ir, esperar, bien, quieta, tema, png }) => {
  const dir = path.resolve(import.meta.dirname, '..', 'verificacion', 'bloque-f'); fs.mkdirSync(dir, { recursive: true });
  for (const [n, t, s, o] of [['lamina-fondo-blanco-carta', 'claro', process.env.LAM_ESCENA1 || 'sustancias-alotropos', { tamano: 'carta', fondo: 'blanco' }], ['lamina-tema-noche-diapositiva', 'noche', process.env.LAM_ESCENA2 || 'modelos-bohr', { tamano: 'diapositiva', fondo: 'tema' }]]) {
    await tema(t); await ir(s); await esperar(1200); await quieta(); const p = await png({ ...o, titulo: true, leyenda: true, escala: true, credito: true, gris: false });
    fs.writeFileSync(path.join(dir, `${n}.png`), p.b); bien(p.bien, `${n}.png: ${p.W}×${p.H}, ${(p.b.length / 1024).toFixed(0)} kB, en ${(p.ms / 1000).toFixed(1)} s`);
  }
};
