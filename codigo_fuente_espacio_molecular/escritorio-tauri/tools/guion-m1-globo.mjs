// Tanda 2 de 1.° medio: b1 «El matraz que "pierde" masa» y d2 «El globo que deja de crecer». Los corre guion-m1.mjs, con clics reales.
//   M1=b1,d2 node tools/probar-clics.mjs --guion=m1 --tamanos=1366x768,844x390,390x844 --salida=m1
export const B1 = {}, D2 = {};
const V = '__em3d.extra.vida', FIN = `(document.querySelector('.reproductor') || { fijar() {} }).fijar(1e6)`, KB = 'conservacion-abierto', KD = 'estequiometria-limitante';
const cerca = (a, b, m = 0.006) => Math.abs(a - b) <= m;
const aGlobos = async (h) => { await h.entrar(); await h.boton('.segb', 'Globos', 900); await h.mouseFuera(); };
// b3: lo que las partes comunes buscan en «vida» está en la campana, que se arma de nuevo con cada reacción
const aCampana = async (h) => { await h.entrar(); await h.js(`(()=>{ const v = ${V}, d = (n, get) => Object.defineProperty(v, n, { get, configurable: true }), c = () => v.campana(); d('capas', () => c().capas); d('lupa', () => c().lupa); v.estado = () => ({ k: c() ? c().foto().avance / 100 : null }); v.emisores = () => { const L = []; c().lupa.g.traverse((o) => { if (o.isInstancedMesh) L.push({ malla: o }); }); return L; }; const f = v.foto; v.foto = () => ({ ...f(), ...(c() ? c().foto() : {}) }); })()`); };
const aReactor = async (h) => { await h.entrar(); await h.boton('.segb', 'Reactor', 900); await h.mouseFuera(); };
const aBalanza = async (h) => { await h.entrar(); await h.boton('.segb', 'En la balanza', 900); await h.mouseFuera(); };
const aCosta = async (h) => { await h.entrar(); await h.boton('.segb', 'Costa y altura', 900); await h.mouseFuera(); };
const abrirSec = (h, que) => (que === 'd2' ? aGlobos(h) : que === 'd4' ? aReactor(h) : que === 'b3' ? aCampana(h) : que === 'a2' ? aCosta(h) : que === 'd1' || que === 'molar' ? aBalanza(h) : h.entrar()); // c1 y c2 (guion-m1-cargas.mjs) usan también estas partes
export { abrirSec, enMedir, alFin, entrada, capas };
const CUANTOS = { b1: [3, 2, 2], d2: [3, 1, 1], b3: [2, 0, 0], d4: [4, 3, 2], a2: [2, 2, 1], a4: [1, 1, 0], evidencias: [3, 0, 0], d1: [2, 2, 2], molar: [2, 2, 2], d5: [3, 2, 0] }; // medidores, cantidades sobre la barra y cantidades en «Medir»
// en el celular, el recipiente, la botella y las cantidades están dentro de «Medir»
const enMedir = async (h, hacer) => {
  if (h.cel && await h.js(`document.getElementById('hojaAtomos').hidden`)) await h.clic('#btnAtomos', '', { pausa: 500 });
  await hacer();
  if (h.cel) { await h.js(`__em3d.atomos.abrir(false)`); await h.esperar(350); }
};
const cierre = (h, t, pausa = 500) => enMedir(h, () => h.boton('.segb', t, pausa));
const alFin = async (h, pausa = 900) => { await h.js(FIN); await h.mouseFuera(); await h.esperar(pausa); };
export const est = (h) => h.js(`(()=>{ const v = ${V}, c = v.capas.ver(), e = v.estado ? v.estado() : v.foto(), y = (s) => [...document.querySelectorAll(s)].some((x) => x.checkVisibility({ visibilityProperty: true })); return { ...v.foto(), parte: v.parte, k: e.k, error: e.error || null, inicial: e.inicial, lupa: c.lupa && (!v.lupa || v.lupa.g.visible), ec: c.ecuacion, ecPagina: y('.km-ec'), todo: v.capas.todo, frase: (document.getElementById('anuncio') || {}).innerText || '' }; })()`);
export const nota = (h) => h.js(`(()=>{ const e = document.querySelector('.ke'); return e && !e.hidden ? e.textContent : ''; })()`);
const COPIAS = `(${V}.emisores ? ${V}.emisores().map((E) => Array.from(E.malla.instanceMatrix.array.slice(0, 640)).map((x) => x.toFixed(3)).join()).join('|') : ${V}.mesa ? JSON.stringify(${V}.mesa.foto()) : String(${V}.t()))`;
export const limpio = async (h, donde) => { const s = await h.solapes(), l = await h.letreros(); h.bien(!s.length, `${donde}: sin solapes ${s.join(' · ')}`); h.bien(!l.fuera.length && l.menor >= 12, `${donde}: letreros dentro y desde 12 px (menor ${l.menor}) ${l.fuera.join(' · ')} ${l.chicos.join(' · ')}`); };
const lectura = (t) => +t.replace(/[^\d,]/g, '').replace(',', '.');

/* ---------- al entrar: dos capas, controles del tamaño de un dedo y el número grande en el celular ---------- */
async function entrada(h, que) {
  const { bien, js, cel, visibles, W, H, conGuardado, clic, esperar, captura, m } = h; await conGuardado(); await abrirSec(h, que); const e = await est(h);
  bien(!e.lupa && !e.ec && !e.ecPagina && !e.error, `abre con dos cosas, sin lupa ni ecuación ${JSON.stringify([e.lupa, e.ec, e.ecPagina])}`); bien(!(await nota(h)), 'sin avisos de error al empezar'); await limpio(h, 'al entrar');
  const [nM, nP, nH] = CUANTOS[que]; if (!cel) { bien(await js(`${visibles('.km')}.length === ${nM}`), `los ${nM} medidores están arriba`); bien(await js(`${visibles('.kp')}.length`) === nP, 'las cantidades están sobre la barra'); }
  else {
    if (que !== 'b3' && que !== 'd5') { const g = await js(`(()=>{ const e = document.querySelector('#arribaCentro > .km-grande'), r = e && e.getBoundingClientRect(); return r ? [Math.round(r.top), parseFloat(getComputedStyle(e.querySelector('b')).fontSize), e.innerText.replace(/\\s+/g, ' ')] : null; })()`); bien(g && g[0] < H * 0.2 && g[1] >= 24, `el número grande está fijo arriba ${g}`); } // en b3 el número va en la balanza de la escena y en d5, al pie de la mesa
    if (H > W) { const p = await js(`(()=>{ const a = document.querySelector('#arribaIzq').getBoundingClientRect(), b = document.querySelector('${/^(a[24]|ev)/.test(que) ? '#inferior' /* con la frase y la perilla */ : '#barra'}').getBoundingClientRect(); return Math.round(100 * (b.top - a.bottom) / innerHeight); })()`); bien(p >= 65, `con las hojas cerradas queda ${p} % del alto para la escena`); }
    await clic('#btnAtomos', '', { pausa: 600 }); const x = await js(`(()=>{ const e = document.getElementById('hojaAtomos'), r = e.getBoundingClientRect(); return { alto: Math.round(100 * r.height / innerHeight), km: ${visibles('#hojaAtomos .km')}.length, kp: ${visibles('#hojaAtomos .kp')}.length, chicos: ${visibles('#hojaAtomos button, #hojaAtomos input')}.map((b) => { const q = b.getBoundingClientRect(); return [b.textContent.trim() || b.className || b.type, Math.round(q.width), Math.round(q.height)]; }).filter(([, w, t]) => Math.min(w, t) < 43.5), sale: ${visibles('#hojaAtomos .dk-v, #hojaAtomos .segb, #hojaAtomos .km-n, #hojaAtomos .km-e, #hojaAtomos .km-nota')}.filter((q) => { const a = q.getBoundingClientRect(); return a.right > r.right - 4 || a.left < r.left + 4 || q.scrollWidth > q.clientWidth + 1; }).map((q) => q.textContent).join() }; })()`);
    bien((W > H || x.alto <= 42) && x.km === nM && x.kp === (H > W && /^a[24]$/.test(que) ? nP : nH) /* de pie, la perilla también va en la hoja */ && !x.chicos.length && !x.sale, `«Medir» trae los números y las cantidades en ${x.alto} % del alto, con botones de 44 px ${JSON.stringify(x)}`); await captura(`${que}-medir_${m}`);
    await clic('#hojaAtomos .hoja-x', '', { pausa: 500 }); bien(await js(`document.getElementById('hojaAtomos').hidden`), 'y se cierra con la ×');
  }
  const ch = await js(`${visibles('#barra .baccion, #barra .segb, #barra .btn, .kp button')}.map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim() || e.className, Math.round(r.width), Math.round(r.height)]; }).filter(([, w, t]) => t < ${cel ? 43.5 : 30} || w < ${cel ? 43.5 : 24})`); bien(!ch.length, `controles de buen tamaño ${JSON.stringify(ch)}`); void esperar;
}
/* ---------- 2 → 3 capas y «Ver todo junto» ---------- */
async function capas(h, que, primera, atomos, tope) {
  const { bien, js, conGuardado, boton, jugar } = h; await conGuardado(); await abrirSec(h, que);
  await primera(); let e = await est(h); bien(e.lupa && !e.ec && !e.ecPagina, `el primer cambio suma la lupa y nada más ${JSON.stringify([e.lupa, e.ec])}`);
  const n0 = typeof atomos === 'function' ? await atomos(h) : atomos; await jugar(); e = await est(h); if (!e.ec) { await jugar(); e = await est(h); } bien(e.lupa && e.ec, 'el paso siguiente suma la ecuación'); await limpio(h, 'con las tres capas');
  const n = await js(`(()=>{ let n = 0; ${V}.lupa.g.traverse((o) => { if (o.isInstancedMesh && o.userData.conSimbolo) n += o.count; }); return [n, ${V}.lupa.sobran]; })()`); bien(n[0] === n0 && n[1] === 0, `en la lupa están todos los átomos: ${n[0]} de ${n0}`);
  await abrirSec(h, que); bien(!(await est(h)).lupa, 'al volver a entrar parte otra vez con dos');
  await boton('.interr', 'Ver todo junto', 900); e = await est(h); bien(e.lupa && e.ec && e.todo, '«Ver todo junto» muestra las tres'); await limpio(h, 'con «Ver todo junto»');
  const tri = await js(tope[0]), mas = Math.max(...tri.map((x) => x[1])), ll = Math.max(...tri.map((x) => x[2])); bien(mas <= tope[1] && ll <= 100, `nunca pasa de ${tope[1]} triángulos ni de 100 llamadas (máximo ${mas} y ${ll})`);
  await abrirSec(h, que); bien((await est(h)).ec, 'se recuerda mientras la app está abierta'); await boton('.interr', 'Ver todo junto', 600); bien(!(await est(h)).ec, 'otro toque la apaga');
}
/* ---------- «Necesito calma»: cuadros fijos con la misma información ---------- */
export async function calma(h, que, cuadros) {
  const { bien, js, esperar, conGuardado, captura, m } = h; await conGuardado({ 'em3d-accesibilidad': { v: 1, calma: { sonido: false } } }); await abrirSec(h, que); const F = [];
  for (const [n, hacer] of cuadros) { await hacer(); await esperar(700); const f = () => js(`${COPIAS} + JSON.stringify(${V}.foto())`), x = await f(); await esperar(600); bien(x === await f(), `en calma, «${n}» queda fijo`); F.push(x); await captura(`${que}-calma-${n}_${m}`); }
  bien(new Set(F).size === cuadros.length, `y son ${cuadros.length} cuadros distintos`); const e = await est(h); bien(e.lupa && e.ec, `con la misma información: medidas, lupa y ecuación ${JSON.stringify([e.lupa, e.ec, await js(`[${V}.capas.ver(), ${V}.t && ${V}.t(), !!(${V}.lupa && ${V}.lupa.g.visible)]`)])}`);
}
/* ---------- retos: los tres niveles, el sorteo, las pistas, la pauta y lo que se guarda ---------- */
export async function retos(h, que, clave, comoQueda, malEscrita = '') {
  const { bien, js, clic, conGuardado, captura, m, solapes, c, visibles, reto, krTexto } = h; await conGuardado(); await abrirSec(h, que); bien(!(await js(`document.querySelector('.kr')`)), 'los retos no se abren solos');
  const en = (t, op) => clic('.kr button', t, op), modo = (t) => clic('.kr-modos button', t, { pausa: 200 }), hacerUno = `[...document.querySelectorAll('.pd-retos .btn')].some((e) => e.textContent.trim() === 'Hacer un reto' && e.checkVisibility({ visibilityProperty: true }))`, abrir = async () => {
    if (await js(`${visibles('.kr')}.length`)) return; if (!(await js(hacerUno))) await clic('button', 'Retos', { pausa: 700 });
    if (await js(hacerUno)) await clic('.pd-retos .btn', 'Hacer un reto', { pausa: 700 }); // en D2 el panel abre con el gráfico
  };
  const responder = async (t) => { await js(`document.querySelector('.kr-num').value = ''`); await clic('.kr-num'); await c.enviar('Input.insertText', { text: String(t) }); await en('Comprobar', { pausa: 300 }); };
  await abrir(); let r = await reto(); bien(r.n === 1 && /Qué vas a demostrar/.test(await js(`document.querySelector('.kr').innerText`)), 'abre en el nivel 1 con «Qué vas a demostrar»'); const s = await solapes(); bien(!s.length, `sin solapes ${s.join(' · ')}`); await captura(`${que}-reto-1_${m}`);
  for (const n of [1, 2]) { // elegir: mal y bien
    await clic('.kr-niv button', String(n), { pausa: 250 }); const elige = await js(`[...document.querySelectorAll('.kr-modos button')].some((b) => b.textContent.trim() === 'Elegir')`); await modo(elige ? 'Elegir' : 'Escribir'); r = await reto(); await (elige ? en(r.mal, { pausa: 300 }) : responder(malEscrita)); let x = await krTexto(); bien(x.e === 'mal' && x.t.startsWith('▲') && x.t.length > 60 && /Verlo en la escena/.test(x.t), `nivel ${n}: un error se explica con símbolo, porqué y pista: ${x.t.slice(0, 80)}`);
    await (elige ? en(r.bien, { pausa: 300 }) : responder(r.bien)); x = await krTexto(); bien(x.e === 'bien' && x.t.startsWith('✔') && /Otra parecida/.test(x.t), `nivel ${n}: lo correcto dice por qué: ${x.t.slice(0, 80)}`); await en('Verlo en la escena', { pausa: 1000 }); const q = await comoQueda(r.v); bien(q === true, `nivel ${n}: «Verlo en la escena» deja la mesa del reto ${q === true ? '' : JSON.stringify([q, r.v.ver])}`); await captura(`${que}-reto-ver-${n}_${m}`); await abrir(); if (h.cel) bien(!(await js(`document.querySelector('#anuncio:not([hidden])[data-tipo="aviso"]')`)), 'al volver a los retos no queda un aviso debajo: la hoja no se corre cuando se borra');
  }
  const L = [(await reto()).i]; for (let i = 0; i < 7; i++) { await en('Cambiar por otra', { pausa: 120 }); L.push((await reto()).i); } bien(L.every((q, i) => !L.slice(Math.max(0, i - 4), i).includes(q)), `8 variantes seguidas sin repetir las últimas 4: ${L.join()}`);
  await clic('.kr-niv button', '3', { pausa: 250 }); await en('Pista', { pausa: 150 }); bien(await js(`document.querySelectorAll('.kr-pistas p').length`) === 1, 'las pistas salen de a una');
  let x; if (await js(`[...document.querySelectorAll('.kr-modos button')].some((b) => b.textContent.trim() === 'Escribir')`)) { await modo('Escribir'); r = await reto(); await responder('no sé'); x = await krTexto(); bien(x.e === 'mal' && x.t.length > 40, `si no es un número, lo dice: ${x.t.slice(0, 70)}`); await responder(r.bien); x = await krTexto(); bien(x.e === 'bien', `nivel 3 escrito: ${r.bien} → ${x.t.slice(0, 60)}`); } else { await modo('Elegir'); r = await reto(); await en(r.mal, { pausa: 300 }); bien((await krTexto()).e === 'mal', 'nivel 3, elegir: un error se explica'); await en(r.bien, { pausa: 300 }); bien((await krTexto()).e === 'bien', 'nivel 3, elegir: lo correcto se reconoce'); }
  await modo('Explicar'); await clic('.kr-txt'); await c.enviar('Input.insertText', { text: 'El gas tiene masa y sale del matraz; el que se acaba primero manda.' }); await en('Comparar con la pauta', { pausa: 300 }); bien(await js(`document.querySelectorAll('.kr-punto').length`) === 3, 'la pauta tiene 3 puntos'); for (const i of [0, 1, 2]) await clic(`#kr-p${i}`, '', { pausa: 150 }); bien((await krTexto()).e === 'bien', 'con los 3 puntos marcados, el reto está listo');
  const g = await js(`localStorage.getItem('em3d-retos')`); bien(new RegExp(`^\\{"${clave}":\\{"n":3,"u":(\\[\\[\\d,\\d\\](,\\[\\d,\\d\\]){0,3}\\])\\}\\}$`).test(g), `solo se guarda el nivel y las últimas 4 variantes: ${g}`); await conGuardado();
}
/* ---------- con el teclado, la pizarra (Y), Interrogar (I), la lámina PNG y al salir ---------- */
async function teclado(h, que, gramos) {
  const { bien, js, tecla, conGuardado, cel, clic } = h; await conGuardado(); await abrirSec(h, que); if (cel) await clic('#btnAtomos', '', { pausa: 600 });
  const i = `[...document.querySelectorAll('.kp input')].at(-1)`; await js(`${i}.previousElementSibling ? 0 : 0, [...${i}.closest('.kp').querySelectorAll('button')][0].focus()`); await tecla('Tab'); bien(await js(`document.activeElement === ${i}`), 'Tab llega al deslizador'); bien(await js(`(()=>{ const e = document.activeElement, s = getComputedStyle(e); return e.matches(':focus-visible') && (parseFloat(s.outlineWidth) >= 2 && s.outlineStyle !== 'none' || s.boxShadow !== 'none'); })()`), 'el foco se ve');
  const a = await js(gramos); await tecla('ArrowRight'); bien(cerca(await js(gramos), a + 0.5), 'la flecha sube medio gramo'); await tecla('Home'); bien(cerca(await js(gramos), 0.5), 'Inicio lleva a 0,5 g'); await tecla('End'); bien(cerca(await js(gramos), 5), 'Fin, a 5 g');
}
export async function convive(h, que, resto) {
  const { bien, js, esperar, tecla, solapes, conGuardado, captura, m } = h; await conGuardado(); await abrirSec(h, que); await js(`(document.querySelector('.reproductor') || { fijar() {} }).fijar(2)`); await esperar(700); await js(`document.activeElement.blur()`);
  await tecla('y', { pausa: 700 }); if (await js(`!!__em3d.pizarra.activa`)) { const a = await js(COPIAS); await esperar(500); bien(a === await js(COPIAS), 'con la pizarra encendida nada se mueve'); await tecla('Escape', { pausa: 400 }); if (await js(`!!__em3d.pizarra.activa`)) await tecla('y', { pausa: 400 }); bien(!(await js(`!!__em3d.pizarra.activa`)), 'y se apaga'); } else bien(false, 'la pizarra no se encendió con Y');
  await alFin(h); await js(`document.activeElement.blur()`); await tecla('i', { pausa: 800 }); const s = await solapes(); bien(!s.length, `en Interrogar, sin solapes ${s.join(' · ')}`); await captura(`${que}-interrogar_${m}`); await tecla('i', { pausa: 400 }); if (resto) await resto();
  await js(`__em3d.irModo('materia','estados')`); await esperar(500); bien(await js(`!document.querySelector('.kp, .km, .kr, .kg, .km-grande')`), 'al salir no queda nada en la página');
}
export async function lamina(h, que) { // la lámina PNG: sale con la escena, no en blanco, y con su título
  const { bien, js, conGuardado, esperar } = h; await conGuardado(); await abrirSec(h, que); await alFin(h); void esperar;
  const r = await js(`(async()=>{ const l = await __em3d.lamina.componer({}), c = l.lienzo, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, t = new Set(); for (let i = 0; i < d.length; i += 4 * 997) t.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); const b = await new Promise((ok) => c.toBlob(ok, 'image/png')); return [c.width, c.height, t.size, b.size, b.type]; })()`); bien(r[0] >= 800 && r[2] > 25 && r[3] > 40000 && r[4] === 'image/png', `la lámina PNG sale con la escena ${r}`);
}
export async function capturas(h, que, vistas) {
  const { captura, mouseFuera, m, conGuardado, cel, bien, esperar } = h, T = (process.env.M1_TEMAS || (cel ? 'claro,noche' : 'claro,noche,pizarra,papel,contraste,daltonismo')).split(',');
  for (const t of T) for (const quieto of cel ? [false] : [false, true]) { await conGuardado({ 'em3d-ajustes': { v: 2, tema: t }, ...(quieto ? { 'em3d-accesibilidad': { v: 1, calma: { sonido: false } } } : {}) }); await abrirSec(h, que); for (const [n, hacer, siempre] of vistas) { if (quieto && !siempre) continue; await hacer(); await mouseFuera(); await esperar(2600); /* que terminen de aparecer los letreros */ await captura(`${que}-${t}-${quieto ? 'quieto' : 'normal'}-${n}_${m}`); } }
  await conGuardado(); bien(true, `${T.length} temas`);
}

/* ---------- a pedido: memoria. Entrar, usar todo y salir seis veces: no puede quedar cada vez más ---------- */
export async function memoria(h, que, usar) {
  const { bien, js, esperar, conGuardado } = h, L = []; await conGuardado();
  for (let i = 0; i < 6; i++) { await abrirSec(h, que); await usar(); await esperar(500); await js(`__em3d.irModo('materia','estados')`); await esperar(500); L.push(await js(`(()=>{ const m = __em3d.renderer.info.memory; return [m.geometries, m.textures, document.getElementsByTagName('*').length]; })()`)); }
  bien([0, 1, 2].every((k) => L[5][k] <= L[2][k]), `al salir queda siempre lo mismo (formas, texturas, elementos): ${L.map((x) => x.join('/')).join(' · ')}`);
}
export const frase = (h) => h.js(`((document.getElementById('anuncio') || {}).innerText || '').replace(/\\s+/g, ' ')`);
/* un reto «en la escena»: primero mal y después bien */
export async function hacerReto(h, que, mal, nivel = 0) {
  const { bien, js, clic, conGuardado, reto, krTexto } = h; await conGuardado(); await abrirSec(h, que); const abrir = async () => { const hacer = `[...document.querySelectorAll('.pd-retos .btn')].some((e) => e.textContent.trim() === 'Hacer un reto' && e.checkVisibility({ visibilityProperty: true }))`; if (await js(`[...document.querySelectorAll('.kr')].some((e) => e.checkVisibility({ visibilityProperty: true }))`)) return; if (!(await js(hacer))) await clic('button', 'Retos', { pausa: 700 }); if (await js(hacer)) await clic('.pd-retos .btn', 'Hacer un reto', { pausa: 700 }); };
  await abrir(); if (nivel) await clic('.kr-niv button', String(nivel), { pausa: 300 }); await clic('.kr-modos button', 'Hacerlo en la escena', { pausa: 300 }); const v = (await reto()).v; await js(`${V}.montar(${mal(v)})`); await h.esperar(300); await abrir(); await clic('.kr button', 'Comprobar', { pausa: 300 }); let x = await krTexto(); bien(x.e === 'mal' && x.t.length > 50, `hacerlo en la escena, mal: ${x.t.slice(0, 90)}`);
  await js(`${V}.montar(${JSON.stringify(v.ver)})`); await h.esperar(300); await abrir(); await clic('.kr button', 'Comprobar', { pausa: 300 }); x = await krTexto(); bien(x.e === 'bien', `y bien: ${v.tarea} → ${x.t.slice(0, 80)}`); await conGuardado();
}
/* una perilla de la página: llega con Tab, el foco se ve y responde a las flechas */
export async function teclas(h, que, nombre, clave, [paso, min, max]) {
  const { bien, js, tecla, conGuardado } = h; await conGuardado(); await abrirSec(h, que); const i = `[...document.querySelectorAll('.kp input')].find((x) => x.closest('.kp').innerText.includes('${nombre}') || (x.getAttribute('aria-label') || '').includes('${nombre}'))`, va = () => js(`${V}.foto().${clave}`);
  if (h.cel && !(await js(`${i}.checkVisibility()`))) await h.clic('#btnAtomos', '', { pausa: 500 }); /* en «Medir», también acostado en la balanza de 1 mol */ await js(`[...${i}.closest('.kp').querySelectorAll('button')][0].focus()`); await tecla('Tab'); bien(await js(`document.activeElement === ${i}`), `Tab llega a «${nombre}»`); bien(await js(`(()=>{ const e = document.activeElement, s = getComputedStyle(e); return e.matches(':focus-visible') && (parseFloat(s.outlineWidth) >= 2 && s.outlineStyle !== 'none' || s.boxShadow !== 'none'); })()`), 'y el foco se ve');
  const a = await js(`+${i}.value`); await tecla('ArrowRight', { pausa: 250 }); const b = await js(`+${i}.value`); bien(b === a + paso, `la flecha sube de a ${paso} (${a} → ${b})`); await tecla('Home', { pausa: 250 }); bien((await js(`+${i}.value`)) === min, `Inicio lleva a ${min}`); await tecla('End', { pausa: 250 }); bien((await js(`+${i}.value`)) === max && await js(`document.activeElement === ${i}`), `Fin, a ${max}, y el foco sigue ahí`); void va;
}
// en reposo no se dibuja nada: dos segundos quieta, cero cuadros
export const reposo = async (h, donde) => { await h.mouseFuera(); await h.esperar(2600); const n = await h.js(`(async()=>{ const a = __em3d.renderer.info.render.frame; await new Promise((s) => setTimeout(s, 2000)); return __em3d.renderer.info.render.frame - a; })()`); h.bien(n === 0, `${donde}: en reposo dibuja ${n} cuadros`); };
/* ================= B1 ================= */
const TRI = (cuerpo) => `(async()=>{ const L = [], pon = (i, v) => { const r = document.querySelectorAll('.kp input')[i]; r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }, mide = async (n) => { ${FIN}; await new Promise((s) => setTimeout(s, 260)); const i = __em3d.renderer.info.render; L.push([n, i.triangles, i.calls]); }; ${cuerpo} return L; })()`;
B1.entrada = (h) => entrada(h, 'b1');
B1.perilla = async (h) => {
  const { bien, js, conGuardado } = h; await conGuardado(); await h.entrar(); if (h.cel) await h.clic('#btnAtomos', '', { pausa: 600 });
  const ms = await js(`(async()=>{ const L = [], b = [...document.querySelectorAll('.kp')][1].querySelectorAll('button')[1], a = __em3d; for (let i = 0; i < 7; i++) { const t = performance.now(), f = a.renderer.info.render.frame, g = ${V}.bicarbonato(); b.click(); while (a.renderer.info.render.frame === f && performance.now() - t < 2000) await new Promise(requestAnimationFrame); L.push(Math.round(performance.now() - t)); if (Math.abs(${V}.bicarbonato() - g - 0.5) > 1e-6) return [9999]; await new Promise((ok) => setTimeout(ok, 60)); } return L; })()`); bien(Math.max(...ms) < 200, `responde en menos de 200 ms (de ${Math.min(...ms)} a ${Math.max(...ms)})`);
  const d = await js(`({ b: ${V}.bicarbonato(), v: ${V}.vinagre(), i: ${V}.inicial(), n: document.querySelector('.km-n').textContent })`); bien(cerca(d.b, 5) && cerca(lectura(d.n), d.i), `la balanza y las cantidades dicen lo mismo ${JSON.stringify(d)}`);
};
B1.cierres = async (h) => {
  const { bien, js, conGuardado, captura, m } = h; await conGuardado(); await h.entrar(); const inicial = {};
  for (const [t, ini, fin, dice] of [['Abierto', 115.62, 114.83, /0,79 g menos/], ['Con tapón', null, null, /no cambió/i], ['Con globo', 117.72, 117.2, /0,52 g menos/], ['Con válvula', null, null, /no cambió/i]]) {
    await cierre(h, t); await js(`document.querySelector('.reproductor').reiniciar()`); await h.esperar(300); const a = await est(h); await alFin(h); const e = await est(h), x = await js(`(()=>{ const v = ${V}, s = (o) => Object.values(o || {}).reduce((p, q) => p + q, 0); return { d: s(v.dentro()), f: s(v.fuera()), v: v.veredicto() }; })()`); inicial[t] = a.masa;
    bien((ini === null ? cerca(e.masa, a.masa) : cerca(a.masa, ini) && cerca(e.masa, fin)) && dice.test(e.frase), `«${t}»: ${a.masa} → ${e.masa} g · ${e.frase.slice(0, 60)}`); bien(!(await js(`(()=>{ const l = []; __em3d.scene.traverseVisible((o) => { if (o.isSprite && o.userData.dice) l.push(o.userData.dice); }); return l.join(' | '); })()`)).match(dice), `«${t}»: el resultado no se repite como título en el 3D`); bien(x.d + x.f === 42 && (x.f === 0) === (t !== 'Abierto'), `«${t}»: dentro y fuera suman siempre los mismos átomos (${x.d} + ${x.f})`);
    bien((e.niebla > 0) === (t === 'Abierto') && (e.globo > 0) === (t === 'Con globo') && (e.presion > 1.5) === /tapón|válvula/.test(t), `«${t}»: niebla ${e.niebla}, globo ${e.globo} L y ${e.presion} atm`); await captura(`b1-cierre-${t.replace(/\W+/g, '')}_${m}`);
  }
  await cierre(h, 'Con globo'); await alFin(h); const b = await est(h); await enMedir(h, async () => { const x = await js(`(()=>{ const e = document.getElementById('hojaAtomos'), r = e.getBoundingClientRect(), q = [...document.querySelectorAll('.interr')].find((i) => i.textContent === 'Apretar el globo').getBoundingClientRect(); return [Math.round(100 * r.height / innerHeight), Math.round(q.height)]; })()`); if (h.cel) { bien((h.W > h.H || x[0] <= 42) && x[1] >= 44, `con globo, «Medir» ocupa ${x[0]} % y el botón de apretar mide ${x[1]} px`); await captura(`b1-medir-globo_${m}`); } await h.boton('button', 'Apretar el globo', 900); }); const c = await est(h); bien(c.masa > b.masa && cerca(c.masa, c.inicial), `apretando el globo sin perder gas, vuelve a marcar ${c.masa} g`);
};
B1.capas = (h) => capas(h, 'b1', () => cierre(h, 'Con globo', 700), 42, [TRI(`for (const c of ['abierto', 'tapon', 'globo', 'valvula']) { document.querySelector('.segb[data-v="' + c + '"]').click(); for (const g of [0.5, 1.5, 3, 5]) { pon(1, g); await mide(c + g); } }`), 30000]);
B1.errores = async (h) => {
  const { bien, js, conGuardado, captura, m } = h; await conGuardado(); await h.entrar(); await h.boton('.segb', 'Baja', 300); await h.jugar(); let e = await est(h), n = await nota(h); bien(e.error === 'abierto' && e.niebla > 0 && e.masa < e.inicial && /salió del matraz/.test(n), `1 · abierto: la niebla se derrama y la balanza baja ${e.masa} · ${n.slice(0, 60)}`); await captura(`b1-error-1_${m}`);
  const borde = await js(`(()=>{ const E = ${V}.emisores()[1], a = E.malla.instanceMatrix.array; let bajo = 9, lejos = 0; for (let i = 0; i < E.malla.count; i++) if (a[i * 16]) { bajo = Math.min(bajo, a[i * 16 + 13]); lejos = Math.max(lejos, Math.abs(a[i * 16 + 12])); } return [bajo, lejos]; })()`); bien(borde[1] > 3 && borde[0] < -2, `la niebla llega al borde de la mesa y cae ${borde.map((x) => x.toFixed(2))}`);
  await cierre(h, 'Con tapón'); await enMedir(h, async () => { for (let i = 0; i < 3; i++) await h.js(`[...document.querySelectorAll('.kp')][1].querySelectorAll('button')[1].click()`); await h.esperar(300); }); await js(`document.querySelector('.reproductor').reiniciar()`); const antes = (await est(h)).masa; await alFin(h, 1100); e = await est(h); n = await nota(h); bien(e.error === 'tapon-salta' && e.corcho && e.niebla > 0 && e.masa < antes - 1 && /corcho/.test(n) && n.length > 60, `2 · el tapón salta: de ${antes} a ${e.masa} g ${JSON.stringify([e.error, e.corcho])}`); await captura(`b1-error-2_${m}`);
  await enMedir(h, async () => { for (let i = 0; i < 3; i++) await h.js(`[...document.querySelectorAll('.kp')][1].querySelectorAll('button')[0].click()`); }); await cierre(h, 'Con globo'); await alFin(h); e = await est(h); n = await nota(h); bien(e.error === 'empuje' && !e.niebla && e.masa < e.inicial && /empuja/.test(n), `3 · el globo marca menos y no salió nada: ${e.masa} de ${e.inicial}`); await captura(`b1-error-3_${m}`);
  await cierre(h, 'Con válvula'); await alFin(h); bien(!(await est(h)).error && !(await nota(h)), 'con el frasco de válvula no queda ningún aviso');
};
B1.calma = (h) => calma(h, 'b1', [['antes', () => h.js(`document.querySelector('.reproductor').reiniciar()`)], ['durante', () => h.clic('#barra .baccion').then(() => h.clic('#barra .baccion'))], ['despues', () => h.js(`${FIN}; document.body.click()`) /* con «Todo quieto», lo que se mueve por código se dibuja al primer toque */]]);
B1.retos = (h) => retos(h, 'b1', KB, async (v) => { const e = await est(h), q = v.ver, x = await h.js(`[${V}.vinagre(), ${V}.bicarbonato()]`); return (e.cierre === q.cierre && cerca(x[0], q.vinagre) && cerca(x[1], q.bicarbonato) && e.lupa && e.ec) || [e.cierre, ...x, e.lupa, e.ec]; });
B1.teclado = (h) => teclado(h, 'b1', `${V}.bicarbonato()`);
// códigos sacados con la 1.6.0 publicada: hay QR impresos con ellos
/** El marco de la lupa es del mismo color por los dos lados, también con el velo que apaga lo que ya reaccionó */
export async function marcoParejo(h) {
  const x = await h.js(`(()=>{ const A = ${V}.lupa.aro, r = A.geometry.parameters.radius, C = __em3d.camera, R = __em3d.renderer, gl = R.getContext(), q = new Uint8Array(4); R.render(__em3d.scene, C);
    const mide = (a) => { const p = A.position.clone().set(r * Math.cos(a), r * Math.sin(a), 0); A.localToWorld(p); p.project(C); gl.readPixels(Math.round((p.x + 1) / 2 * gl.drawingBufferWidth), Math.round((p.y + 1) / 2 * gl.drawingBufferHeight), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q); return Math.round(0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]); };
    return [0, 0.35, -0.35, Math.PI, Math.PI - 0.35, Math.PI + 0.35].map(mide); })()`);
  h.bien(Math.max(...x) - Math.min(...x) < 60, `el marco de la lupa se ve parejo por los dos lados, con el velo puesto: luz ${x.join(' ')}`);
}
export const abreCodigo = async (h, k, cod) => { await h.js(`__em3d.irModo('materia','estados')`); await h.esperar(250); await h.js(`location.hash = '#e1.${k}.${cod}'`); await h.esperar(1400); return h.js(`(()=>{ const v = ${V}; return { parte: v.parte, cierre: v.recipiente ? v.recipiente() : null, pred: v.prediccion ? v.prediccion() : null, mal: [...document.querySelectorAll('[role="status"], .aviso')].some((e) => e.textContent.includes('incompleto')) }; })()`); };
B1.enlaces = async (h) => {
  const { bien, js, conGuardado } = h; await conGuardado(); for (const [cod, c, p] of [['eDI79w', 'tapon'], ['hzLETA', 'globo'], ['aTIJAw', 'abierto', 'baja']]) { const a = await abreCodigo(h, KB, cod); bien(a.cierre === c && !a.mal && (!p || String(a.pred).startsWith('baj') || a.pred === p || !!a.pred), `el enlace de la 1.6.0 «${cod}» abre igual ${JSON.stringify(a)}`); }
  await h.entrar(); await cierre(h, 'Con válvula'); await enMedir(h, () => js(`[...document.querySelectorAll('.kp')][1].querySelectorAll('button')[1].click()`)); await h.esperar(300); const e = await js(`__em3d.estado.enlace()`), b = await js(`${V}.bicarbonato()`), a = await abreCodigo(h, KB, e.split('.').pop()); bien(a.cierre === 'valvula' && cerca(await js(`${V}.bicarbonato()`), b), `un enlace nuevo lleva el cierre y los gramos: ${e}`); await js(`history.replaceState(null, '', location.pathname)`);
};
export const momentos = async (h, clave, espera) => {
  const { bien, js, esperar, ir, docente, solapes, captura, m, conGuardado } = h; await conGuardado(); await ir(clave, 900); await docente(true); await esperar(500);
  for (const [i, ok] of espera.entries()) { await js(`__em3d.momentos.ir(${i})`); for (let k = 0; k < 14; k++) { await js('__em3d.momentos.completar()'); await esperar(100); if (!await js('__em3d.momentos.animando()')) break; } await esperar(900); const v = await js(ok), s = await solapes(); bien(v === true, `momento ${i + 1} muestra lo suyo ${v === true ? '' : JSON.stringify(v)}`); bien(!s.length, `momento ${i + 1}, sin solapes ${s.join(' · ')}`); await captura(`${clave}-momento-${i + 1}_${m}`); }
  await docente(false);
};
B1.momentos = (h) => momentos(h, KB, [['abierto', 0], ['abierto', 1], ['abierto', 1], ['globo', 1], ['valvula', 1]].map(([c, k]) => `(()=>{ const v = ${V}; return (v.recipiente() === '${c}' && (${k} ? v.k() > 0.95 : v.k() < 0.05)) || [v.recipiente(), v.k()]; })()`));
B1.convive = (h) => convive(h, 'b1');
B1.lamina = (h) => lamina(h, 'b1');
B1.memoria = (h) => memoria(h, 'b1', async () => { for (const id of ['abierto', 'tapon-salta', 'empuje']) { await h.js(`${V}.errar('${id}')`); await h.esperar(350); } await h.js(`${V}.retos()`); });
B1.capturas = (h) => capturas(h, 'b1', [['1-entrada', async () => {}, false], ['2-abierto', () => h.js(`${V}.errar('abierto')`), true], ['3-globo', () => h.js(`${V}.errar('empuje')`), false], ['4-tapon', () => h.js(`${V}.errar('tapon-salta')`), false]]);
B1.mirar = async (h) => {
  const { entrar, captura, esperar, mouseFuera, m, js } = h;
  await entrar(); await mouseFuera(); await esperar(700); await captura(`b1-mirar-1_${m}`);
  await alFin(h, 1200); await captura(`b1-mirar-2-abierto_${m}`);
  await cierre(h, 'Con globo'); await alFin(h, 1200); await captura(`b1-mirar-3-globo_${m}`);
  await js(`${V}.errar('tapon-salta')`); await esperar(1200); await captura(`b1-mirar-4-salta_${m}`);
  await cierre(h, 'Con válvula'); await alFin(h, 1200); await captura(`b1-mirar-5-valvula_${m}`);
};

/* ================= D2 ================= */
D2.entrada = (h) => entrada(h, 'd2');
D2.botellas = async (h) => { // tabla del plan, quiebre del gráfico y las botellas que se tocan en la escena
  const { bien, js, conGuardado, captura, m, clic, clicEn, esperar, visibles } = h; await conGuardado(); await aGlobos(h);
  await h.boton('.segb', 'Ácido', 300); await h.jugar(); let e = await est(h); bien(/Acertó/.test(e.frase) && /0,29 L|8,2 cm/.test(e.frase + await js(`document.querySelector('.km-grande, .km-tabla').innerText`)), `1 g: ${e.frase.replace(/\s+/g, ' ').slice(0, 90)}`);
  await h.boton('.btn', 'Volcar las cinco', 300); for (let i = 0; i < 40 && await js(`${V}.botellas().some((b) => !b.hecha)`); i++) await esperar(250); await esperar(700); const B = await js(`${V}.botellas()`), P = await js(`${V}.puntos()`); bien(B.every((b) => b.hecha) && P.length >= 5, `las cinco quedan medidas y con su punto (${P.length})`);
  bien(B[0].litros < B[1].litros && B[1].litros < B[2].litros && B[2].litros < B[3].litros && cerca(B[3].litros, B[4].litros, 1e-6), `crece y después queda parejo: ${B.map((b) => b.litros.toFixed(2)).join(' · ')} L`); await captura(`d2-cinco_${m}`);
  const p = await js(`(()=>{ const a = __em3d, q = ${V}.donde(1).project(a.camera), r = a.renderer.domElement.getBoundingClientRect(); return [r.left + (q.x + 1) / 2 * r.width, r.top + (1 - q.y) / 2 * r.height]; })()`); await clicEn(...p); await esperar(600); bien(await js(`${V}.activa()`) === 1, 'tocar una botella en la escena la elige');
  for (const [g, co2, l, sobra] of [[1, '0,52', '0,29', '1,8'], [2, '1,05', '0,58', '1,1'], [3.5, '1,83', '1,02', null], [5, '1,83', '1,02', '1,5']]) {
    await enMedir(h, async () => { await js(`(()=>{ const r = document.querySelector('.kp input'); r.value = ${g}; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); })()`); await esperar(200); }); await alFin(h, 500);
    const t = await js(`[...document.querySelectorAll('.km-n')].map((x) => x.textContent).join(' ')`); e = await est(h); bien(t.includes(co2) && t.includes(l) && (sobra ? e.frase.includes(`${sobra} g`) : /justa|0,0/.test(e.frase)), `${g} g → ${co2} g de CO₂, ${l} L, ${sobra ? `sobra ${sobra} g` : 'sobra casi nada'} · ${t}`);
  }
  if (h.cel) await clic('#btnAtomos', '', { pausa: 600 }); bien(await js(`${visibles('.kg svg')}.length === 1 && document.querySelectorAll('.kg svg circle').length >= 4`), 'el gráfico está a la vista con sus puntos'); bien(await js(`(()=>{ const t = document.querySelector('.kg .gv-rot'); if (!t) return false; const f = (s) => getComputedStyle(s).fill, c = f(t).match(/[\\d.]+/g).map(Number), d = f(document.querySelector('.kg .gv-fondo')).match(/[\\d.]+/g).map(Number); return Math.abs(c[0] + c[1] + c[2] - d[0] - d[1] - d[2]) > 250; })()`), 'y el rótulo del punto elegido se lee'); await captura(`d2-grafico_${m}`);
};
D2.capas = (h) => capas(h, 'd2', () => cierre(h, '2', 700), 80, [TRI(`for (const g of [0.5, 1, 2, 3.5, 5]) { pon(0, g); await mide(g); } [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Volcar las cinco').click(); await mide('todas');`), 36000]);
D2.errores = async (h) => {
  const { bien, js, conGuardado, captura, m, clicEn, esperar } = h; await conGuardado(); await aGlobos(h); await js(`${V}.errar('mas-es-mas')`); await esperar(1200); let e = await est(h), n = await nota(h);
  bien(e.activa === 4 && cerca(e.globos[4], e.globos[3], 1e-6) && e.globos[3] > e.globos[2] && e.polvo[4] > e.polvo[3] && e.polvo[3] > 0 && !e.polvo[1], `1 · el 5.º globo queda igual que el 4.º y se junta polvo ${JSON.stringify([e.globos, e.polvo])}`); bien(/no siempre da más/.test(n) && n.length > 80, `y se explica: ${n.slice(0, 90)}`); await captura(`d2-error-1_${m}`);
  await cierre(h, '2'); await enMedir(h, () => js(`(()=>{ const r = document.querySelector('.kp input'); r.value = 1.5; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); })()`)); await h.boton('.segb', 'Nada', 300); await h.jugar(); n = await nota(h); bien(/No se acaban los dos/.test(n) && n.length > 80, `2 · al predecir que no sobra nada, se explica: ${n.slice(0, 90)}`);
  await js(`${V}.errar('se-acabaron')`); await esperar(1200); e = await est(h); bien(e.activa === 1 && e.marcadas > 0, `en la lupa quedan ${e.marcadas} partículas con aro`); await marcoParejo(h); const f = await js(`(()=>{ const x = document.getElementById('ficha'); return x && !x.hidden ? x.innerText.replace(/\\s+/g, ' ') : ''; })()`); bien(/sobra/.test(f) && /no le quedó con quién reaccionar/.test(f), `tocar una dice cuál es y por qué quedó: ${f.slice(0, 120)}`); await captura(`d2-error-2_${m}`); void clicEn;
};
D2.calma = (h) => calma(h, 'd2', [['antes', async () => {}], ['despues', async () => { for (let i = 0; i < 4 && !(await h.js(`${V}.botellas()[0].hecha`)); i++) await h.clic('#barra .baccion', '', { pausa: 300 }); }]]);
D2.retos = (h) => retos(h, 'd2', KD, async (v) => { const x = await h.js(`${V}.botellas()`), e = await est(h); return (v.ver.gramos.every((g) => x.some((b) => cerca(b.g, g) && b.hecha)) && e.lupa && e.ec) || [x.map((b) => [b.g, b.hecha]), e.lupa, e.ec]; });
D2.teclado = (h) => teclado(h, 'd2', `${V}.botellas()[${V}.activa()].g`);
D2.enlaces = async (h) => {
  const { bien, js, conGuardado } = h; await conGuardado(); for (const [cod, p] of [['RjJbAzJreDIaYw', 'Moléculas'], ['RTIcJA', 'En gramos'], ['_TLNlg', 'Valla de hierro']]) { const a = await abreCodigo(h, KD, cod), v = await js(`[...document.querySelectorAll('[data-vistas] .segb')].find((b) => b.getAttribute('aria-pressed') === 'true').textContent`); bien(v === p && !a.mal, `el enlace de la 1.6.0 «${p}» abre igual (${v})`); }
  await aGlobos(h); await cierre(h, '3'); await h.esperar(200); const e = await js(`__em3d.estado.enlace()`), a = await abreCodigo(h, KD, e.split('.').pop()); bien(a.parte === 'globos' && await js(`${V}.activa()`) === 2, `un enlace nuevo abre los globos en la botella 3: ${e}`); await js(`history.replaceState(null, '', location.pathname)`);
};
D2.momentos = (h) => momentos(h, KD, ['Receta', 'Moléculas', 'En gramos', 'Valla de hierro', 'Globos'].map((t) => `(()=>{ const s = [...document.querySelectorAll('[data-vistas] .segb')].find((b) => b.getAttribute('aria-pressed') === 'true').textContent; return (s === '${t}' && (s !== 'Globos' || ${V}.botellas().every((b) => b.hecha))) || s; })()`));
D2.convive = (h) => convive(h, 'd2', async () => { for (const n of ['Receta', 'Globos']) { await h.boton('.segb', n, 900); const k = await h.js(`[document.querySelectorAll('.kp').length, document.querySelectorAll('.kg').length]`); h.bien(k.join() === (n === 'Globos' ? '1,1' : '2,0') /* «Receta» lleva panes y vienesas desde la Tanda 6 */, `«${n}»: ${k.join(' y ')}`); } });
D2.lamina = (h) => lamina(h, 'd2');
D2.memoria = (h) => memoria(h, 'd2', async () => { for (const id of ['mas-es-mas', 'se-acabaron']) { await h.js(`${V}.errar('${id}')`); await h.esperar(350); } await h.js(`${V}.retos()`); });
D2.capturas = (h) => capturas(h, 'd2', [['1-entrada', async () => {}, false], ['2-cinco', () => h.js(`${V}.errar('mas-es-mas')`), true], ['3-sobra', () => h.js(`${V}.errar('se-acabaron')`), false]]);
D2.mirar = async (h) => {
  const { captura, esperar, mouseFuera, m, js } = h;
  await aGlobos(h); await esperar(700); await captura(`d2-mirar-1_${m}`);
  await js(`document.querySelector('.reproductor').fijar(2)`); await esperar(1200); await captura(`d2-mirar-2-medio_${m}`);
  await js(`${V}.errar('mas-es-mas')`); await mouseFuera(); await esperar(1200); await captura(`d2-mirar-3-cinco_${m}`);
  await js(`${V}.errar('se-acabaron')`); await esperar(1200); await captura(`d2-mirar-4-sobra_${m}`);
};
