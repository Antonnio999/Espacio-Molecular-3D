// Mini-dioramas de 1.° medio (1.7.0), uno por escenario. M1 dice cuál (a1; b1 y d2 están en guion-m1-globo.mjs; c1 y c2, en guion-m1-cargas.mjs; b3 y d4, en guion-m1-balance.mjs; a2, a4 y evidencias, en guion-m1-hierro.mjs; d1, molar y d5, en guion-m1-mol.mjs). Con clics reales.
//
//   M1=a1 node tools/probar-clics.mjs --guion=m1 --tamanos=1366x768,844x390,390x844 --salida=m1
//   Por partes: M1_PARTES=entrada,perilla,capas,errores,calma,retos,teclado,enlaces,momentos,convive (b1 suma cierres y lamina; d2, botellas y lamina) · A pedido: capturas (los 6 temas), memoria (b1 y d2), mirar
import path from 'node:path';
import { ayudantes } from './guion-comun.mjs';
import { B1, D2 } from './guion-m1-globo.mjs';
import { C1, C2 } from './guion-m1-cargas.mjs';
import { B3, D4 } from './guion-m1-balance.mjs';
import { A2, A4, EV } from './guion-m1-hierro.mjs';
import { D1, MO, D5 } from './guion-m1-mol.mjs';

const PARTES = {}, A_PEDIDO = ['capturas', 'mirar', 'memoria'], SEC = { a1: 'cotidianas-combustion', b1: 'conservacion-abierto', d2: 'estequiometria-limitante', c1: 'nomenclatura-fabrica', c2: 'nomenclatura-pigmentos', b3: 'reacciones', d4: 'estequiometria-proporciones', a2: 'cotidianas-oxidacion', a4: 'cotidianas-rapidez', evidencias: 'cotidianas-evidencias', d1: 'estequiometria-mol', molar: 'estequiometria-molar', d5: 'estequiometria-limitante' }, DE = { a1: PARTES, b1: B1, d2: D2, c1: C1, c2: C2, b3: B3, d4: D4, a2: A2, a4: A4, evidencias: EV, d1: D1, molar: MO, d5: D5 }, V = '__em3d.extra.vida';
const CAPAS = `[...document.querySelectorAll('.capas-caja')].some((e) => e.getClientRects().length > 0)`;

export async function correr(h) {
  const pedidas = (process.env.M1_PARTES || '').split(',').filter(Boolean), [W, H] = h.tam, m = `${W}x${H}`;
  for (const cual of (process.env.M1 || 'a1').split(',')) { const s = SEC[cual]; if (!s) { h.falla(`no existe el escenario ${cual}`); continue; }
  for (const [n, f] of Object.entries(DE[cual])) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${cual} · ${n}`); h.donde(`m1:${cual}:${n}`); const antes = h.errores.length;
    await f({ ...h, ...ayudantes(h), W, H, m, s, bien: (v, t) => h.comprobar(v, `${m}: ${t}`), ...utiles(h, s) });
    h.comprobar(h.errores.length === antes, `${m}: ${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  } }
}
const GUARDADO = ['em3d-ajustes', 'em3d-accesibilidad', 'em3d-retos'];
const TECLAS = { ArrowLeft: 37, ArrowRight: 39, Home: 36, End: 35, Tab: 9, Enter: 13, Escape: 27, ' ': 32 };
function utiles(h, s) {
  const { js, c, clic, esperar } = h;
  const cierraCapas = async () => { if (await js(CAPAS)) await clic('.capas-b', '', { pausa: 250 }); };
  const tecla = async (key, { pausa = 120, mayus = false } = {}) => {
    const letra = key.length === 1 && key !== ' ', b = { key, code: letra ? `Key${key.toUpperCase()}` : key === ' ' ? 'Space' : key, windowsVirtualKeyCode: TECLAS[key] || key.toUpperCase().charCodeAt(0), modifiers: mayus ? 8 : 0 }, t = key === 'Enter' ? '\r' : key.length === 1 ? key : '';
    await c.enviar('Input.dispatchKeyEvent', { type: t ? 'keyDown' : 'rawKeyDown', ...b, ...(t ? { text: t } : {}) }); await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(pausa);
  };
  return {
    cierraCapas, tecla, visibles, reto: () => reto(h), krTexto: () => krTexto(h), cel: h.tam[0] < 760 || h.tam[1] < 520, // las de los retos sirven a los tres escenarios
    // la página recién abierta, con lo que se le pida guardado
    conGuardado: async (o = {}) => { await js(`(()=>{ ${JSON.stringify(GUARDADO)}.forEach((k) => localStorage.removeItem(k)); for (const [k, v] of Object.entries(${JSON.stringify(o)})) localStorage.setItem(k, JSON.stringify(v)); history.replaceState(null, '', location.pathname); })()`); await h.abrirPagina(); },
    entrar: async (panel = 'oculto') => { await js(`__em3d.irModo('materia','estados')`); await esperar(300); await h.ir(s, 1200); await h.panel(panel); await esperar(900); },
    // un control que en el celular puede estar guardado en «Capas»
    boton: async (sel, n, pausa = 300) => {
      const visto = await js(`[...document.querySelectorAll('${sel}')].some((e) => e.textContent.trim() === ${JSON.stringify(n)} && e.getClientRects().length > 0)`);
      if (!visto) await clic('.capas-b', '', { pausa: 300 });
      const r = await clic(sel, n, { pausa }); await cierraCapas(); return r;
    },
    est: () => js(`(()=>{ const v = ${V}, e = v.estado(), c = v.capas.ver(); return { aire: e.aire, co: e.medidas.co, hollin: e.medidas.hollin, tiempo: e.medidas.tiempo, ...v.foto(), lupa: c.lupa && v.lupa.g.visible, ec: c.ecuacion, todo: v.capas.todo, k: v.lupa.k, medidor: (document.querySelector('.km-n') || {}).textContent }; })()`),
  };
}

/* ---------- al entrar: dos capas, todo a la vista y controles del tamaño de un dedo ---------- */
const visibles = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')`;
// la perilla vive fuera de la barra: se revisa aparte que ninguna hoja, frase ni botón le caiga encima (y que ella no tape a nadie)
const PERILLA = `(()=>{ const k = document.querySelector('.kp'), a = k.getBoundingClientRect(), mal = [];
  for (const e of document.querySelectorAll('#panel, .panel-der, #hojaAtomos, #ficha, #barra, #pie, .consigna, #anuncio, .preguntas-caja, #arribaIzq > *')) { if (e.contains(k) || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const r = e.getBoundingClientRect(); if (Math.min(a.right, r.right) - Math.max(a.left, r.left) > 1 && Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > 1) mal.push(e.id || e.className); }
  const c = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2); if (!k.contains(c)) mal.push('algo encima'); return mal; })()`;
const perillaLibre = async (h, donde) => { const x = await h.js(PERILLA); h.bien(!x.length, `${donde}: la perilla y lo demás no se tapan ${x.join(' · ')}`); };
PARTES.entrada = async (h) => {
  const { entrar, est, bien, js, solapes, letreros, cel, W, H, conGuardado } = h;
  await conGuardado(); await entrar(); const e = await est();
  bien(e.aire === 110 && !e.lupa && !e.ec && e.co === 0 && e.hollin === 0, `abre con dos cosas: la cocina y sus medidas ${JSON.stringify(e)}`);
  const s = await solapes(); bien(!s.length, `sin solapes ${s.join(' · ')}`);
  const l = await letreros(); bien(!l.fuera.length && l.menor >= 12, `letreros dentro de la vista y desde 12 px (menor ${l.menor}) ${l.fuera.join(' · ')} ${l.chicos.join(' · ')}`);
  const chicos = await js(`${visibles('.kp button, .kp input, #barra .baccion, #barra .segb')}.map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim() || e.className || e.type, Math.round(r.width), Math.round(r.height)]; }).filter(([, w, t]) => Math.min(w, t) < ${cel ? 43.5 : 32})`);
  bien(!chicos.length, `controles de al menos ${cel ? 44 : 32} px ${JSON.stringify(chicos)}`);
  const p = await js(`(()=>{ const e = document.querySelector('.kp'), r = e.getBoundingClientRect(), i = e.querySelector('input').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, grueso: Math.min(i.width, i.height), dentro: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, botones: e.querySelectorAll('button').length }; })()`);
  bien(p.dentro && p.botones === 2 && p.grueso >= 47.5, `la perilla está a la vista, con − y +, y mide ${Math.round(p.grueso)} px de grueso`);
  await perillaLibre(h, 'al entrar');
  if (cel) bien(W < H ? p.w > W * 0.85 : p.h > p.w && p.x > W / 2, W < H ? 'de pie, la perilla va a lo ancho' : 'acostado, la perilla va al costado, de arriba abajo');
  if (cel) bien(await js(`${visibles('button')}.some((e) => e.textContent.trim() === 'Medir')`), 'el botón «Medir» está en la barra de abajo'); else bien(await js(`${visibles('.km')}.length === 3`), 'los tres medidores están arriba');
  if (cel && W < H) { const pie = await js(`${visibles('#pie .rb-t, #barra .capas-t')}.map((e) => [e.textContent, e.scrollWidth - e.clientWidth, parseFloat(getComputedStyle(e).fontSize)])`); bien(pie.length >= 5 && pie.every(([, falta, t]) => falta <= 0 && t >= 12), `los rótulos de la barra de abajo se leen enteros ${JSON.stringify(pie)}`); bien(await js(`/^Preguntas/.test(document.getElementById('preguntasBtn').getAttribute('aria-label'))`), 'y «Preg.» se sigue llamando «Preguntas» para el lector de pantalla'); }
  bien((await js(`__em3d.nombreSeccion('cotidianas', 'combustion')`)) === 'Combustión completa e incompleta', 'conserva su nombre');
};

/* ---------- mover la perilla: todo cambia junto y al tiro ---------- */
PARTES.perilla = async (h) => {
  const { entrar, est, bien, js, clic, esperar, conGuardado } = h;
  await conGuardado(); await entrar();
  const ms = await js(`(async()=>{ const L = [], b = document.querySelectorAll('.kp button')[0], a = __em3d;
    for (let i = 0; i < 12; i++) { const n = document.querySelector('.km-n').textContent, t = performance.now(), f = a.renderer.info.render.frame, antes = a.extra.vida.estado().aire; b.click();
      while (a.renderer.info.render.frame === f && performance.now() - t < 2000) await new Promise(requestAnimationFrame);
      L.push(Math.round(performance.now() - t)); if (a.extra.vida.estado().aire !== antes - 5) return [9999]; await new Promise((ok) => setTimeout(ok, 60)); } return L; })()`);
  bien(Math.max(...ms) < 200, `responde en menos de 200 ms (de ${Math.min(...ms)} a ${Math.max(...ms)} ms, 12 veces)`);
  let e = await est(); bien(e.aire === 50 && e.co > 0 && e.hollin > 0 && e.tiempo > 1.5, `del 110 % al 50 % con el botón − ${JSON.stringify(e)}`);
  const dice = await js(`(()=>{ const v = __em3d.extra.vida, e = v.estado(), n = [...document.querySelectorAll('.km-n')].map((x) => +x.textContent.replace(',', '.')), i = document.querySelector('.kp input'); return { igual: Math.abs(n[0] - e.medidas.co) < 0.6 && Math.abs(n[1] - e.medidas.hollin) < 0.6 && Math.abs(n[2] - e.medidas.tiempo) < 0.06, voz: i.getAttribute('aria-valuetext'), valor: +i.value, sel: [...document.querySelectorAll('.segb[aria-pressed="true"]')].map((b) => b.textContent.trim()) }; })()`);
  bien(dice.igual && dice.valor === 50 && dice.voz === '50 %' && dice.sel.includes('Muy poco'), `números, perilla y atajo dicen lo mismo ${JSON.stringify(dice)}`);
  for (let i = 0; i < 3; i++) await clic('.kp button', '+', { pausa: 120 }); e = await est(); bien(e.aire === 65, `con clics de verdad en + llega a ${e.aire} %`);
  // arrastrar el tirador no gira la escena
  const cam = await js(`__em3d.camera.position.toArray().map((x) => +x.toFixed(2)).join()`), r = await js(`(()=>{ const r = document.querySelector('.kp input').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`), alto = r[3] > r[2];
  const en = (k) => (alto ? [r[0] + r[2] / 2, r[1] + r[3] * (1 - k)] : [r[0] + r[2] * k, r[1] + r[3] / 2]);
  const k0 = (65 - 40) / 90; await h.arrastrar(en(k0 * 0.9 + 0.05), en(0.97)); await esperar(300); e = await est();
  bien(e.aire >= 115, `arrastrando la perilla llega a ${e.aire} %`); bien(cam === await js(`__em3d.camera.position.toArray().map((x) => +x.toFixed(2)).join()`) || (await est()).lupa, 'arrastrarla no gira la escena');
};

/* ---------- regla de las capas ---------- */
PARTES.capas = async (h) => {
  const { entrar, est, bien, boton, jugar, js, solapes, letreros, conGuardado, mouseFuera, esperar } = h;
  await conGuardado(); await entrar();
  await boton('.segb', 'Poco', 900); let e = await est(); bien(e.lupa && !e.ec && e.aire === 70, `el primer cambio suma la lupa y nada más ${JSON.stringify(e)}`);
  await jugar(); e = await est(); bien(e.lupa && e.ec, 'al terminar la reacción se suma la ecuación');
  const pasos = await js(`${visibles('.rp-paso .rp-t')}.map((e) => e.textContent).join('|')`), dice = await js(`document.querySelector('#anuncio .fr-txt').textContent`); bien(['', 'Se forman enlaces nuevos', 'Se rompen enlaces|Los átomos se reordenan|Se forman enlaces nuevos'].includes(pasos) && /Se forman enlaces nuevos/.test(dice), `terminada, la tira de pasos no contradice a la frase: «${pasos}» y «${dice}»`); await mouseFuera(); await esperar(700);
  const s = await solapes(), l = await letreros(); bien(!s.length, `con las tres capas, sin solapes ${s.join(' · ')}`); bien(!l.fuera.length && l.menor >= 12, `letreros dentro y desde 12 px (menor ${l.menor}) ${l.fuera.join(' · ')} ${l.chicos.join(' · ')}`);
  const iguales = await js(`(()=>{ const v = __em3d.extra.vida, L = v.lupa.g; let n = 0; L.traverse((o) => { if (o.isInstancedMesh && o.userData.conSimbolo) n += o.count; }); return [n, v.lupa.moleculas, v.lupa.sobran]; })()`); bien(iguales[0] === 39 && iguales[2] === 0, `en la lupa están los 39 átomos (5 CH₄ y 7 O₂) ${iguales}`);
  await entrar(); bien(!(await est()).lupa, 'al volver a entrar parte otra vez con dos');
  await boton('.interr', 'Ver todo junto', 900); e = await est(); bien(e.lupa && e.ec && e.todo, '«Ver todo junto» muestra las tres');
  // lo que se dibuja, en todo el recorrido de la perilla y con las tres capas puestas: el tope de la ficha de A1 en PC (el del celular, 18.000, lo mide medir-dioramas con --tactil=si)
  const tri = await js(`(async()=>{ const L = []; for (const v of [40, 50, 60, 70, 85, 95, 110, 130]) { const r = document.querySelector('.kp input'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((s) => setTimeout(s, 180)); const i = __em3d.renderer.info.render; L.push([v, i.triangles, i.calls]); } return L; })()`), T = 34000, mas = Math.max(...tri.map((x) => x[1]));
  bien(mas <= T, `nunca pasa de ${T} triángulos (máximo ${mas}, con ${Math.max(...tri.map((x) => x[2]))} llamadas)`);
  await entrar(); e = await est(); bien(e.lupa && e.ec, 'y se recuerda mientras la app está abierta'); const t = await solapes(); bien(!t.length, `sin solapes ${t.join(' · ')}`);
  await boton('.interr', 'Ver todo junto', 600); bien(!(await est()).ec, 'otro toque la apaga'); await h.abrirPagina(); await entrar(); bien(!(await est()).todo, 'al abrir la app de nuevo está apagado');
};

/* ---------- dos errores que se ven ---------- */
PARTES.errores = async (h) => {
  const { entrar, est, bien, boton, js, conGuardado, captura, m, cel, panel, W, H } = h;
  await conGuardado(); await entrar(); const a = await est();
  // color medio de la llama y del costado de la olla, en la imagen
  const nota = () => js(`(()=>{ const e = document.querySelector('.ke'); return e && !e.hidden ? e.textContent : ''; })()`);
  bien(!(await nota()), 'con aire suficiente no hay aviso');
  await boton('.segb', 'Poco', 900); const p = await est(), n1 = await nota(); await captura(`error-1_${m}`);
  bien(p.llama > a.llama && p.alto > a.alto && p.aguja > 0 && /Falta oxígeno/.test(n1) && /CO/.test(n1) && /Suba el aire/.test(n1), `1 · falta oxígeno: la llama crece y cambia, la aguja sube y se explica ${JSON.stringify(p)}`);
  await boton('.segb', 'Muy poco', 900); const q = await est(), n2 = await nota(); await captura(`error-2_${m}`);
  bien(q.hollin > p.hollin && /hollín/.test(n2) && n2 !== n1, `2 · casi sin oxígeno: la olla se tizna y hay humo ${JSON.stringify(q)}`);
  const tizne = await js(`(()=>{ let r = null; __em3d.scene.traverse((o) => { if (o.isMesh && o.material && o.material.vertexColors && o.material.transparent && o.geometry.attributes.color && o.geometry.attributes.color.itemSize === 4) r = [o.visible, +o.material.opacity.toFixed(2)]; }); return r; })()`); bien(tizne && tizne[0] && tizne[1] > 0.6, `el tizne está dibujado en la olla ${tizne}`);
  if (cel) { await panel('oculto'); await h.clic('button', 'Medir', { pausa: 500 }); bien(await js(`${visibles('.ke')}.length === 1 && ${visibles('.km')}.length === 3`), 'en el celular, la hoja «Medir» trae los números y el aviso'); const hj = await js(`(()=>{ const e = document.getElementById('hojaAtomos'), x = e.querySelector('.hoja-x').getBoundingClientRect(); return [Math.round(100 * e.getBoundingClientRect().height / innerHeight), Math.round(x.width), Math.round(x.height)]; })()`); bien((H < W || hj[0] <= 42) && hj[1] >= 44 && hj[2] >= 44, `la hoja ocupa ${hj[0]} % del alto y su × mide ${hj[1]}×${hj[2]}`); await perillaLibre(h, 'con «Medir» abierto'); await captura(`medir_${m}`); await h.clic('button', 'Medir', { pausa: 400 }); }
  await boton('.segb', 'Mucho', 700); bien(!(await nota()) && (await est()).hollin === 0, 'al corregirlo, todo vuelve a como estaba');
};

/* ---------- «Necesito calma» y movimiento ---------- */
const COPIAS = `(()=>{ const v = __em3d.extra.vida; return v.emisores().map((E) => Array.from(E.malla.instanceMatrix.array.slice(0, 480)).map((x) => x.toFixed(3)).join()).join('|') + v.llamas.mat.uniforms.uT.value.toFixed(3); })()`;
PARTES.calma = async (h) => {
  const { entrar, est, bien, boton, js, esperar, clic, conGuardado, captura, m } = h;
  await conGuardado(); await entrar(); const a = await js(COPIAS); await esperar(500); bien(a !== await js(COPIAS), 'de fábrica, la llama y el vapor se mueven');
  await conGuardado({ 'em3d-accesibilidad': { v: 1, calma: { sonido: false } } }); await entrar(); const F = [];
  for (const [n, s] of [['Mucho', 'mucho'], ['Poco', 'poco'], ['Muy poco', 'casi']]) { await boton('.segb', n, 700); const x = await js(COPIAS); await esperar(700); bien(x === await js(COPIAS), `en calma, «${n}» queda fijo`); F.push(x); await captura(`calma-${s}_${m}`); }
  bien(new Set(F).size === 3, 'y son tres cuadros distintos'); const n = await js(`__em3d.extra.vida.emisores().map((E) => E.n).join()`);
  await clic('#barra .baccion'); await clic('#barra .baccion'); await clic('#barra .baccion', '', { pausa: 500 }); const e = await est(); bien(e.ec && await js(`document.querySelector('#barra .baccion').dataset.estado`) === 'hecho', 'en calma, la reacción va paso a paso y termina');
  await conGuardado(); await entrar(); bien(n === await js(`__em3d.extra.vida.emisores().map((E) => E.n).join()`), 'en calma hay la misma cantidad de partículas');
};

/* ---------- retos ---------- */
const KR = `__em3d.extra.vida.retos()`, reto = (h) => h.js(`(()=>{ const a = ${KR}.actual(), r = a.reto, v = a.v; return { n: a.nivel, modo: a.modo, id: r.id, i: r.variantes.indexOf(v), v: { ...v }, bien: a.modo === 'elegir' ? r.opciones(v).find((o) => o.id === 'bien').t : r.solucion(v, a.modo), mal: r.opciones ? (r.opciones(v).find((o) => o.id !== 'bien') || {}).t : null }; })()`);
const krTexto = (h) => h.js(`(()=>{ const e = document.querySelector('.kr-res'); return { t: e.innerText.replace(/\\s+/g, ' ').trim(), e: e.dataset.estado || '' }; })()`);
const abrirRetos = async (h) => { if (!(await h.js(`${visibles('.kr')}.length`))) await h.clic('button', 'Retos', { pausa: 700 }); };
PARTES.retos = async (h) => {
  const { entrar, bien, js, clic, clicEn, conGuardado, captura, m, est, esperar, solapes, c } = h;
  await conGuardado(); await entrar(); bien(!(await js(`document.querySelector('.kr')`)), 'los retos no se abren solos');
  const en = (t, op) => clic('.kr button', t, op), modo = (t) => clic('.kr-modos button', t, { pausa: 200 });
  const responder = async (t) => { await js(`document.querySelector('.kr-num').value = ''`); await clic('.kr-num'); await c.enviar('Input.insertText', { text: String(t) }); await en('Comprobar', { pausa: 300 }); };
  await abrirRetos(h); let r = await reto(h);
  bien(r.n === 1 && /Qué vas a demostrar/.test(await js(`document.querySelector('.kr').innerText`)), 'abre en el nivel 1 con «Qué vas a demostrar»'); const s = await solapes(); bien(!s.length, `sin solapes ${s.join(' · ')}`); await perillaLibre(h, 'con «Retos» abierto'); await captura(`reto-1_${m}`);
  // nivel 1: elegir mal y bien
  await modo('Elegir'); r = await reto(h); await en(r.mal, { pausa: 300 }); let x = await krTexto(h); bien(await js(`(()=>{ const r = document.querySelector('.kr-res .kr-m').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + 12); return !!e && !!e.closest('.kr-res'); })()`), 'la corrección queda a la vista sin buscarla'); bien(x.e === 'mal' && x.t.startsWith('▲') && x.t.length > 60 && /Verlo en la escena/.test(x.t), `un error se explica con símbolo, porqué y pista: ${x.t.slice(0, 90)}`); await captura(`reto-mal_${m}`);
  await en(r.bien, { pausa: 300 }); x = await krTexto(h); bien(x.e === 'bien' && x.t.startsWith('✔') && /Otra parecida/.test(x.t), `lo correcto dice por qué: ${x.t.slice(0, 80)}`); await captura(`reto-bien_${m}`);
  await en('Verlo en la escena', { pausa: 900 }); let e = await est(); bien(e.aire === r.v.ver && e.lupa && e.ec, `«Verlo en la escena» lleva a ${r.v.ver} % con la lupa y la ecuación`); await captura(`reto-ver_${m}`);
  await abrirRetos(h);
  // sorteo: ninguna de las últimas 4 se repite
  const L = []; await clic('.kr-niv button', '2', { pausa: 200 }); L.push((await reto(h)).i); for (let i = 0; i < 9; i++) { await en('Cambiar por otra', { pausa: 120 }); L.push((await reto(h)).i); } bien(L.every((q, i) => !L.slice(Math.max(0, i - 4), i).includes(q)), `10 variantes seguidas sin repetir las últimas 4: ${L.join()}`);
  // nivel 2: escribir
  await modo('Escribir'); r = await reto(h); await responder('no sé'); x = await krTexto(h); bien(x.e === 'mal' && x.t.length > 40, `si no es un número, lo dice: ${x.t.slice(0, 80)}`); await responder(r.bien); x = await krTexto(h); bien(x.e === 'bien', `nivel 2 escrito: ${r.bien} → ${x.t.slice(0, 60)}`);
  // pistas, de a una
  await clic('.kr-niv button', '3', { pausa: 200 }); await en('Pista', { pausa: 150 }); bien(await js(`document.querySelectorAll('.kr-pistas p').length`) === 1, 'las pistas salen de a una'); await en('Otra pista', { pausa: 150 }); bien(await js(`document.querySelectorAll('.kr-pistas p').length`) === 2, 'la segunda se agrega a la primera');
  // nivel 3: escribir y explicar con pauta
  await modo('Escribir'); r = await reto(h); await responder(r.bien); bien((await krTexto(h)).e === 'bien', 'nivel 3 escrito'); await modo('Explicar'); await clic('.kr-txt'); await c.enviar('Input.insertText', { text: 'La llama azul se ve pareja y la sonda no marca CO porque alcanza el oxígeno.' }); await en('Comparar con la pauta', { pausa: 300 });
  bien(await js(`document.querySelectorAll('.kr-punto').length`) === 3 && await js(`document.activeElement.id`) === 'kr-p0', 'la pauta tiene 3 puntos y el foco pasa a ella'); for (const i of [0, 1, 2]) await clic(`#kr-p${i}`, '', { pausa: 150 }); bien((await krTexto(h)).e === 'bien', 'con los 3 puntos marcados, el reto está listo'); await captura(`reto-pauta_${m}`);
  // lo que queda guardado: nivel y últimas 4, nada de lo escrito
  const g = await js(`localStorage.getItem('em3d-retos')`); bien(/^\{"cotidianas-combustion":\{"n":3,"u":(\[\[\d,\d\](,\[\d,\d\]){0,3}\])\}\}$/.test(g), `solo se guarda el nivel y las últimas 4 variantes: ${g}`);
  await h.abrirPagina(); await entrar(); await abrirRetos(h); bien((await reto(h)).n === 3, 'al volver, parte en su nivel');
  await js(`localStorage.setItem('em3d-retos', '{"cotidianas-combustion":{"n":"x","u":[[9,9],"a"]}}')`); await h.abrirPagina(); await entrar(); await abrirRetos(h); bien((await reto(h)).n === 1, 'un dato dañado no la rompe');
  await js(`localStorage.removeItem('em3d-retos')`); void clicEn; void esperar;
};

/* ---------- todo con el teclado ---------- */
PARTES.teclado = async (h) => {
  const { entrar, est, bien, js, tecla, conGuardado, captura, m } = h;
  await conGuardado(); await entrar();
  await js(`document.querySelectorAll('.kp button')[0].focus()`); await tecla('Tab'); bien(await js(`document.activeElement === document.querySelector('.kp input')`), 'Tab llega a la perilla');
  const aro = () => js(`(()=>{ const e = document.activeElement, s = getComputedStyle(e); return e.matches(':focus-visible') && (parseFloat(s.outlineWidth) >= 2 && s.outlineStyle !== 'none' || s.boxShadow !== 'none'); })()`); bien(await aro(), 'el foco se ve'); await captura(`foco_${m}`);
  await tecla('ArrowLeft'); await tecla('ArrowLeft'); bien((await est()).aire === 100, `las flechas la mueven: ${(await est()).aire} %`); await tecla('Home'); bien((await est()).aire === 40, 'Inicio la lleva al mínimo'); await tecla('End'); bien((await est()).aire === 130, 'Fin, al máximo');
  await abrirRetos(h); await js(`document.querySelector('.kr-niv button').focus()`); await tecla('Tab', { pausa: 60 }); await tecla('Tab', { pausa: 60, mayus: true }); const vistos = [], sinAro = [];
  for (let i = 0; i < 14; i++) { const q = await js(`(()=>{ const e = document.activeElement; return e.closest('.kr') ? (e.textContent.trim() || e.className).slice(0, 24) : ''; })()`); if (!q) break; vistos.push(q); if (!(await aro())) sinAro.push(q); await tecla('Tab', { pausa: 60 }); }
  bien(vistos.length >= 7 && !sinAro.length, `Tab recorre los retos con el foco a la vista: ${vistos.join(' · ')}${sinAro.length ? ` — sin foco visible: ${sinAro.join(' · ')}` : ''}`);
  await js(`[...document.querySelectorAll('.kr-modos button')].find((b) => b.textContent === 'Elegir').focus()`); await tecla('Enter'); const r = await reto(h); await js(`[...document.querySelectorAll('.kr-ops button')].find((b) => b.textContent === ${JSON.stringify(r.bien)}).focus()`); await tecla(' ', { pausa: 250 }); bien((await krTexto(h)).e === 'bien', 'se responde con la barra espaciadora');
  await js(`[...document.querySelectorAll('.kr button')].find((b) => b.textContent === 'Otra parecida').focus()`); await tecla('Enter', { pausa: 250 }); bien(await js(`document.activeElement.classList.contains('kr-q')`), 'el foco pasa al enunciado nuevo');
};

/* ---------- enlaces y QR de la 1.6.0 ---------- */
PARTES.enlaces = async (h) => {
  const { bien, js, esperar, seccion, conGuardado } = h; await conGuardado();
  const aqui = () => js(`(()=>{ const v = __em3d.extra.vida; return { parte: v.parte, aire: v.aire ? v.aire() : null, sel: [...document.querySelectorAll('.segb[aria-pressed="true"]')].map((b) => b.textContent.trim()).join('|'), aviso: [...document.querySelectorAll('[role="status"], .aviso')].map((e) => e.textContent).join(' ').includes('incompleto') }; })()`);
  for (const [q, cod, parte, aire] of [['poco', 'iTKGVA', 'mechero', 'poco'], ['muy poco', 'dDJ8QQ', 'mechero', 'casi'], ['mucho', 'cDKN9Q', 'mechero', 'mucho'], ['motor', 'LTIdEw', 'motor'], ['calefactor', 'szIw4g', 'calefactor']]) {
    await js(`__em3d.irModo('materia','estados')`); await esperar(250); await js(`location.hash = '#e1.cotidianas-combustion.${cod}'`); await esperar(1300); const a = await aqui();
    bien(await seccion() === 'cotidianas-combustion' && a.parte === parte && (!aire || a.aire === aire) && !a.aviso, `el enlace de la 1.6.0 «${q}» abre igual ${JSON.stringify(a)}`);
  }
  await js(`history.replaceState(null, '', location.pathname)`);
};

/* ---------- los 5 momentos, con su sala ---------- */
PARTES.momentos = async (h) => {
  const { bien, js, esperar, ir, docente, solapes, captura, m, conGuardado, seccion } = h; await conGuardado(); await ir('cotidianas-combustion', 900); await docente(true); await esperar(500);
  const ESPERA = [['mechero', 'mucho'], ['mechero', 'poco'], ['mechero', 'casi'], ['motor'], ['calefactor']];
  for (const [i, [parte, aire]] of ESPERA.entries()) {
    await js(`__em3d.momentos.ir(${i})`); for (let k = 0; k < 14; k++) { await js('__em3d.momentos.completar()'); await esperar(100); if (!await js('__em3d.momentos.animando()')) break; } await esperar(900);
    const v = await js(`(()=>{ const v = __em3d.extra.vida; return [v.parte, v.aire ? v.aire() : null]; })()`), s = await solapes(); bien(v[0] === parte && (!aire || v[1] === aire), `momento ${i + 1}: ${v.join(' · ')}`); bien(!s.length, `momento ${i + 1}, sin solapes ${s.join(' · ')}`); await captura(`momento-${i + 1}_${m}`);
  }
  bien(await js(`${visibles('.kp')}.length === 0`), 'en la sala la perilla no tapa la escena'); await docente(false); bien(await seccion() === 'cotidianas-combustion', 'al salir sigue en la misma sección');
};

/* ---------- convive con la pizarra, Interrogar y salir de la sección ---------- */
PARTES.convive = async (h) => {
  const { entrar, boton, bien, js, esperar, tecla, solapes, conGuardado, captura, m, est, cel } = h; await conGuardado(); await entrar(); await boton('.segb', 'Poco', 900); await js(`document.activeElement.blur()`);
  await tecla('y', { pausa: 700 }); if (await js(`!!__em3d.pizarra.activa`)) { const a = await js(COPIAS); await esperar(600); bien(a === await js(COPIAS), 'con la pizarra encendida nada se mueve'); await tecla('Escape', { pausa: 400 }); if (await js(`!!__em3d.pizarra.activa`)) await tecla('y', { pausa: 400 }); bien(!(await js(`!!__em3d.pizarra.activa`)), 'y se apaga'); } else bien(false, 'la pizarra no se encendió con Y');
  await js(`document.activeElement.blur()`); await tecla('i', { pausa: 700 }); const tapados = await js(`document.querySelectorAll('.tapado, [data-tapado], .itr-b, .tapa').length`); const s = await solapes(); bien(!s.length, `en Interrogar, sin solapes (${tapados} bandas) ${s.join(' · ')}`); await captura(`interrogar_${m}`); await tecla('i', { pausa: 400 });
  await js(`__em3d.irModo('materia','estados')`); await esperar(500); bien(await js(`!document.querySelector('.kp, .km, .kr') && !document.getElementById('app').classList.contains('con-perilla')`), 'al salir no queda nada de la cocina en la página');
  await entrar(); for (const n of ['El motor', 'El calefactor', 'La cocina']) { await boton('.segb', n, 900); const k = await js(`[document.querySelectorAll('.kp').length, document.querySelectorAll('.km-tabla').length]`); bien(n === 'La cocina' ? k.join() === '1,1' : k[0] === 0 && k[1] === 0, `«${n}»: ${k.join(' y ')}`); }
  void est; void cel;
};

/* ---------- capturas para mirar: 6 temas en el computador (normal y en calma), 2 en el celular ---------- */
PARTES.capturas = async (h) => {
  const { entrar, boton, captura, mouseFuera, m, js, conGuardado, esperar, cel, bien } = h, T = (process.env.M1_TEMAS || (cel ? 'claro,noche' : 'claro,noche,pizarra,papel,contraste,daltonismo')).split(',');
  for (const t of T) for (const quieto of cel ? [false] : [false, true]) {
    await conGuardado({ 'em3d-ajustes': { v: 2, tema: t }, ...(quieto ? { 'em3d-accesibilidad': { v: 1, calma: { sonido: false } } } : {}) }); await entrar(); const n = (x) => `${t}-${quieto ? 'quieto' : 'normal'}-${x}_${m}`;
    await mouseFuera(); if (!quieto) await captura(n('1-entrada'));
    await boton('.segb', 'Poco', 700); await js(`document.querySelector('.reproductor').fijar(1e6)`); await mouseFuera(); await esperar(900); await captura(n('2-poco'));
  }
  await conGuardado(); bien(true, `${T.length} temas`);
};

PARTES.mirar = async (h) => {
  const { entrar, boton, captura, esperar, mouseFuera, m, js, jugar } = h;
  await entrar(); await mouseFuera(); await esperar(800); await captura(`mirar-1-entrada_${m}`);
  await boton('.segb', 'Poco', 900); await mouseFuera(); await esperar(900); await captura(`mirar-2-poco_${m}`);
  await js(`document.querySelector('.reproductor').fijar(1e6)`); await esperar(900); await captura(`mirar-3-poco-fin_${m}`);
  await boton('.segb', 'Muy poco', 900); await mouseFuera(); await esperar(900); await captura(`mirar-4-muypoco_${m}`);
};
