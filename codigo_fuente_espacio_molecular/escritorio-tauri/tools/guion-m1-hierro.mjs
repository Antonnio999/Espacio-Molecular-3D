// Tanda 5 de 1.° medio: a2 «Hierro en la costa y en la altura» (cotidianas-oxidacion), a4 «Agua oxigenada y una papa» (cotidianas-rapidez) y el refuerzo
// de evidencias (cotidianas-evidencias). Los corre guion-m1.mjs, con clics reales.
//   M1=a2,a4,evidencias node tools/probar-clics.mjs --guion=m1 --tamanos=1366x768,844x390,390x844 --salida=m1e
import { DATOS } from '../../src/modos/escenas/evidencias_calc.js';
import { PLACA_G } from '../../src/modos/escenas/corrosion_calc.js';
import { abrirSec, enMedir, alFin, entrada, capas, calma, retos, convive, lamina, capturas, memoria, momentos, abreCodigo, est, nota, limpio } from './guion-m1-globo.mjs';
export const A2 = {}, A4 = {}, EV = {};
const V = '__em3d.extra.vida', KO = 'cotidianas-oxidacion', KX = 'cotidianas-rapidez', KE = 'cotidianas-evidencias';
const ATOMOS = (h) => h.js(`(()=>{ let n = 0; ${V}.lupa.g.traverse((o) => { if (o.isInstancedMesh && o.userData.conSimbolo) n += o.count; }); return n; })()`); // los que se ven, sin creerle al código
const frase = (h) => h.js(`((document.getElementById('anuncio') || {}).innerText || '').replace(/\\s+/g, ' ')`);
const seg = (h, t, pausa = 400) => enMedir(h, () => h.boton('.segb', t, pausa)), muestra = (h, v) => enMedir(h, () => h.js(`(()=>{ const s = document.querySelector('.sel[aria-label="Muestra"]'); s.value = '${v}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`));
const numeros = (h) => h.js(`[...document.querySelectorAll('.km-n')].map((x) => x.textContent.trim())`), lee = (t) => +String(t).replace('−', '-').replace(/[^\d,-]/g, '').replace(',', '.');
const tramo = (h, ms) => h.js(`(async()=>{ for (let t = 0; t < ${ms} && document.querySelector('.reproductor').estado().andando; t += 100) await new Promise((s) => setTimeout(s, 100)); })()`);
/* un reto «en la escena»: primero mal y después bien */
async function hacerReto(h, que, mal) {
  const { bien, js, clic, conGuardado, reto, krTexto } = h; await conGuardado(); await abrirSec(h, que); const abrir = async () => { const hacer = `[...document.querySelectorAll('.pd-retos .btn')].some((e) => e.textContent.trim() === 'Hacer un reto' && e.checkVisibility({ visibilityProperty: true }))`; if (await js(`[...document.querySelectorAll('.kr')].some((e) => e.checkVisibility({ visibilityProperty: true }))`)) return; if (!(await js(hacer))) await clic('button', 'Retos', { pausa: 700 }); if (await js(hacer)) await clic('.pd-retos .btn', 'Hacer un reto', { pausa: 700 }); };
  await abrir(); await clic('.kr-modos button', 'Hacerlo en la escena', { pausa: 300 }); const v = (await reto()).v; await js(`${V}.montar(${mal(v)})`); await h.esperar(300); await abrir(); await clic('.kr button', 'Comprobar', { pausa: 300 }); let x = await krTexto(); bien(x.e === 'mal' && x.t.length > 50, `hacerlo en la escena, mal: ${x.t.slice(0, 90)}`);
  await js(`${V}.montar(${JSON.stringify(v.ver)})`); await h.esperar(300); await abrir(); await clic('.kr button', 'Comprobar', { pausa: 300 }); x = await krTexto(); bien(x.e === 'bien', `y bien: ${v.tarea} → ${x.t.slice(0, 80)}`); await conGuardado();
}
/* una perilla de la página: llega con Tab, el foco se ve y responde a las flechas */
async function teclas(h, que, nombre, clave, [paso, min, max]) {
  const { bien, js, tecla, conGuardado } = h; await conGuardado(); await abrirSec(h, que); const i = `[...document.querySelectorAll('.kp input')].find((x) => x.closest('.kp').innerText.includes('${nombre}') || (x.getAttribute('aria-label') || '').includes('${nombre}'))`, va = () => js(`${V}.foto().${clave}`);
  if (h.cel && h.H > h.W) await h.clic('#btnAtomos', '', { pausa: 500 }); await js(`[...${i}.closest('.kp').querySelectorAll('button')][0].focus()`); await tecla('Tab'); bien(await js(`document.activeElement === ${i}`), `Tab llega a «${nombre}»`); bien(await js(`(()=>{ const e = document.activeElement, s = getComputedStyle(e); return e.matches(':focus-visible') && (parseFloat(s.outlineWidth) >= 2 && s.outlineStyle !== 'none' || s.boxShadow !== 'none'); })()`), 'y el foco se ve');
  const a = await js(`+${i}.value`); await tecla('ArrowRight', { pausa: 250 }); const b = await js(`+${i}.value`); bien(b === a + paso, `la flecha sube de a ${paso} (${a} → ${b})`); await tecla('Home', { pausa: 250 }); bien((await js(`+${i}.value`)) === min, `Inicio lleva a ${min}`); await tecla('End', { pausa: 250 }); bien((await js(`+${i}.value`)) === max && await js(`document.activeElement === ${i}`), `Fin, a ${max}, y el foco sigue ahí`); void va;
}
const rapidez = (h, nombre) => h.js(`(async()=>{ const L = [], b = [...document.querySelectorAll('.kp')].find((k) => k.getAttribute('aria-label').startsWith('${nombre}')).querySelectorAll('button')[1], a = __em3d; for (let i = 0; i < 6; i++) { const t = performance.now(), f = a.renderer.info.render.frame; b.click(); while (a.renderer.info.render.frame === f && performance.now() - t < 2000) await new Promise(requestAnimationFrame); L.push(Math.round(performance.now() - t)); await new Promise((ok) => setTimeout(ok, 60)); } return L; })()`);
const ENTRAR_Y_MEDIR = (lista, montar) => `(async()=>{ const L = []; for (const x of ${lista}) { ${V}.montar(${montar}); await new Promise((s) => setTimeout(s, 320)); const i = __em3d.renderer.info.render; L.push([JSON.stringify(x), i.triangles, i.calls]); } return L; })()`;
// en reposo no se dibuja nada: dos segundos quieta, cero cuadros
const reposo = async (h, donde) => { await h.mouseFuera(); await h.esperar(2600); const n = await h.js(`(async()=>{ const a = __em3d.renderer.info.render.frame; await new Promise((s) => setTimeout(s, 2000)); return __em3d.renderer.info.render.frame - a; })()`); h.bien(n === 0, `${donde}: en reposo dibuja ${n} cuadros`); };

/* ================= A2 ================= */
A2.entrada = async (h) => { await entrada(h, 'a2'); await reposo(h, 'al entrar'); };
A2.lugares = async (h) => { // los cuatro lugares, lo medido y el modelo, y la balanza que sube
  const { bien, js, conGuardado, captura, m, cel } = h; await conGuardado(); await abrirSec(h, 'a2');
  for (const [t, um, medido] of [['Putre', 10, true], ['Huasco', 67, true], ['Isla de Pascua', 52, true], ['Taller', 0, false]]) {
    await seg(h, t); await alFin(h, 900); const e = await est(h), n = (await numeros(h)).map(lee), d = await js(`document.getElementById('app').innerText`); bien(Math.round(e.um) === um || (um === 0 && e.um < 0.5), `${t}: ${e.um} µm al mes 12`); bien((e.origen === 'medido') === medido, `${t}: dice ${e.origen}`);
    bien(um === 0 ? Math.abs(n[1] - PLACA_G) < 0.06 : e.masa > PLACA_G && Math.abs(n[1] - e.masa) < 0.06, `${t}: la balanza marca ${n[1]} g y nunca baja`); void d; await captura(`a2-lugar-${t.replace(/\W+/g, '')}_${m}`);
  }
  await seg(h, 'Huasco'); const ms = await (cel ? rapidez(h, 'Humedad') : rapidez(h, 'Sal')); bien(Math.max(...ms) < 200, `la perilla responde en menos de 200 ms (hasta ${Math.max(...ms)})`); await alFin(h, 500); const e = await est(h); bien(e.origen !== 'medido' && !/medido/i.test((await h.letreros()).textos ? '' : ''), `fuera de los cuatro lugares es un modelo: ${e.origen}`);
  await seg(h, 'Huasco'); await js(`document.querySelector('.reproductor').fijar(3)`); await h.esperar(300); bien((await est(h)).origen === 'modelo', 'a mitad de año también es modelo: solo el mes 12 está medido');
  await muestra(h, 'azufre'); await alFin(h, 900); const z = await est(h), zn = (await numeros(h)).map(lee); bien(z.muestra === 'azufre' && /FeS/.test(await frase(h)) && await js(`[...document.querySelectorAll('.kp input')].filter((i) => /Humedad|Sal/.test(i.closest('.kp').innerText)).every((i) => i.disabled)`), `sin oxígeno: ${(await frase(h)).slice(0, 90)} · la balanza marca ${zn[1]}`); await limpio(h, 'con el azufre');
  await seg(h, 'Putre'); bien((await est(h)).muestra === 'placa' && await js(`[...document.querySelectorAll('.kp input')].every((i) => !i.disabled)`), 'al elegir un lugar vuelve la placa y las perillas se pueden mover');
};
A2.capas = (h) => capas(h, 'a2', () => seg(h, 'Huasco', 700), ATOMOS, [ENTRAR_Y_MEDIR(`[[0, 0, 'placa'], [5, 3, 'placa'], [8, 8, 'placa'], [10, 10, 'placa'], [8, 8, 'limpia'], [8, 8, 'sucia'], [10, 10, 'sucia'], [8, 8, 'azufre']]`, '{ h: x[0], s: x[1], muestra: x[2] }'), 28000]);
A2.errores = async (h) => {
  const { bien, js, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, 'a2'); await seg(h, 'Huasco'); await muestra(h, 'sucia'); await alFin(h, 1200); let e = await est(h), n = await nota(h); bien(e.levanta > 0.4 && /poroso/.test(n) && n.length > 80, `1 · pintar sobre el óxido levanta la pintura (${e.levanta}): ${n.slice(0, 90)}`); await limpio(h, 'con la pintura saltada'); await captura(`a2-error-1_${m}`);
  await muestra(h, 'limpia'); await alFin(h, 900); bien(!(await nota(h)) && (await est(h)).um < 0.5, 'limpia y pintada no se oxida ni queda aviso');
  await muestra(h, 'placa'); await h.boton('.segb', 'Menos', 300); await h.jugar(); await tramo(h, 9000); await esperar(900); e = await est(h); n = await nota(h); bien(e.masa > PLACA_G && /oxígeno/.test(n) && /Usted predijo que pesaría menos/.test(await frase(h)), `2 · predecir «Menos»: la balanza sube a ${e.masa} g · ${n.slice(0, 90)}`); await captura(`a2-error-2_${m}`);
  await js(`document.querySelector('.reproductor').reiniciar()`); await h.boton('.segb', 'Más', 300); await h.jugar(); await tramo(h, 9000); await esperar(700); bien(/Acertó/.test(await frase(h)) && !(await nota(h)), 'predecir «Más» acierta y no deja aviso');
};
A2.calma = (h) => calma(h, 'a2', [['mes-0', async () => {}], ...['mes-3', 'mes-6', 'mes-12'].map((n) => [n, () => h.clic('#barra .baccion')])]);
A2.retos = async (h) => { await retos(h, 'a2', KO, async (v) => { const e = await est(h), q = v.ver; return (e.h === q.h && e.s === q.s && e.muestra === (q.muestra || 'placa') && e.lupa && e.ec) || [e.h, e.s, e.muestra, e.lupa, e.ec]; }, '77'); await hacerReto(h, 'a2', (v) => JSON.stringify({ h: v.ver.h === 3 ? 8 : 3, s: 0, muestra: v.ver.muestra === 'limpia' ? 'sucia' : 'limpia' })); };
A2.teclado = (h) => teclas(h, 'a2', 'Humedad', 'h', [1, 0, 10]);
A2.enlaces = async (h) => {
  const { bien, js, conGuardado } = h; await conGuardado(); const a = await abreCodigo(h, KO, 'ojIkvQ'); bien(a.parte === 'proteger' && !a.mal, `el enlace de la 1.6.0 abre «Cómo protegerlo» (${a.parte})`); await h.ir(KO, 900); bien((await js(`${V}.parte`)) === 'clavos', 'sin enlace, la sección abre en los tres clavos, como siempre');
  await abrirSec(h, 'a2'); await seg(h, 'Isla de Pascua'); await muestra(h, 'sucia'); await h.esperar(300); const e = await js(`__em3d.estado.enlace()`), b = await abreCodigo(h, KO, e.split('.').pop()), f = await js(`${V}.foto ? ${V}.foto() : {}`); bien(b.parte === 'costa' && !b.mal && f.h >= 7 && f.muestra === 'sucia', `un enlace nuevo lleva el lugar y la muestra: ${e} ${JSON.stringify(f).slice(0, 90)}`); await js(`history.replaceState(null, '', location.pathname)`);
};
A2.momentos = (h) => momentos(h, KO, [...['clavos', 'clavos', 'clavos', 'proteger'].map((p) => `${V}.parte === '${p}' || ${V}.parte`), `(()=>{ const f = ${V}.parte === 'costa' ? ${V}.foto() : {}; return (f.mes > 11.9 && Math.round(f.um) === 67) || [${V}.parte, f]; })()`]);
A2.convive = (h) => convive(h, 'a2', async () => { for (const [n, p] of [['Los 3 clavos', 0], ['Cómo protegerlo', 0], ['Costa y altura', 2]]) { await h.boton('.segb', n, 900); const k = await h.js(`document.querySelectorAll('.kp').length`), s = await h.solapes(); h.bien(k === p && !s.length, `«${n}»: ${k} perillas ${s.join(' · ')}`); } });
A2.lamina = (h) => lamina(h, 'a2');
A2.memoria = (h) => memoria(h, 'a2', async () => { for (const id of ['pintar-sucio', 'pesa-menos']) { await h.js(`${V}.errar('${id}')`); await h.esperar(350); } await h.js(`${V}.montar({ muestra: 'azufre' })`); await h.esperar(300); });
A2.capturas = (h) => capturas(h, 'a2', [['1-entrada', async () => {}, false], ['2-huasco', () => h.js(`${V}.montar({ h: 8, s: 8 })`), true], ['3-pintar-sucio', () => h.js(`${V}.errar('pintar-sucio')`), false], ['4-azufre', () => h.js(`${V}.montar({ muestra: 'azufre' })`), false]]);
// a pedido, para mirar el diseño: M1_PARTES=mirar
A2.mirar = async (h) => {
  const { bien, js, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, 'a2'); await captura(`a2-1-entrada_${m}`); await limpio(h, 'al entrar');
  for (const [n, s] of [['2-huasco', "{ h: 8, s: 8, muestra: 'placa' }"], ['3-sucia', "{ h: 8, s: 8, muestra: 'sucia' }"], ['4-azufre', "{ h: 8, s: 8, muestra: 'azufre' }"]]) { await js(`${V}.montar(${s})`); await esperar(1500); await captura(`a2-${n}_${m}`); await limpio(h, n); bien(true, JSON.stringify(await js(`[${V}.foto(), __em3d.renderer.info.render.triangles, __em3d.renderer.info.render.calls]`))); }
  if (h.cel) { await h.clic('#btnAtomos', '', { pausa: 600 }); await captura(`a2-5-medir_${m}`); }
};

/* ================= A4 ================= */
A4.entrada = async (h) => { await entrada(h, 'a4'); h.bien(/modelo/.test(await h.js(`[...document.querySelectorAll('.km-nota')].map((e) => e.textContent).join()`)), 'dice que las unidades de espuma son de un modelo'); await reposo(h, 'al entrar'); };
A4.orden = async (h) => { // el orden de la RSC a toda temperatura y la misma altura final
  const { bien, js, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, 'a4'); const mide = (q, T, t) => js(`(()=>{ ${V}.montar({ ahora: { que: '${q}', temp: ${T}, trozos: 'trozos' } }); document.querySelector('.reproductor').fijar(${t}); return new Promise((s) => setTimeout(() => s(+${V}.foto().altura), 120)); })()`), R = [];
  for (const T of [5, 20, 40]) { const l = []; for (const q of ['mn', 'cruda', 'fe', 'cocida']) l.push(await mide(q, T, 1)); R.push([T, l]); } bien(R.every(([, l]) => l[0] > l[1] && l[1] > l[2] && l[2] >= l[3] && l[3] < 3), `a los 10 s: MnO₂ > papa cruda > Fe₂O₃ ≥ papa cocida, a toda temperatura ${JSON.stringify(R)}`);
  const f = [await mide('mn', 20, 1e6), await mide('cruda', 40, 1e6)]; bien(Math.abs(f[0] - f[1]) < 8, `con uno o con otro la espuma termina casi a la misma altura: ${f.join(' y ')}`);
  await js(`${V}.montar({ antes: { que: 'mn', temp: 20, trozos: 'trozos' }, ahora: { que: 'cruda', temp: 20, trozos: 'molido' } })`); await esperar(900); if (h.cel) await h.clic('#btnAtomos', '', { pausa: 2200 }); bien(await js(`[...document.querySelectorAll('.kg svg')].filter((e) => e.getClientRects().length).length === 1`), 'el gráfico compara las dos pruebas'); await captura(`a4-grafico_${m}`); if (h.cel) await js(`__em3d.atomos.abrir(false)`);
  const ms = await rapidez(h, 'Temperatura'); bien(Math.max(...ms) < 200, `la perilla responde en menos de 200 ms (hasta ${Math.max(...ms)})`);
};
A4.capas = (h) => capas(h, 'a4', () => seg(h, 'Nada', 700), ATOMOS, [ENTRAR_Y_MEDIR(`['mn', 'cruda', 'fe', 'cocida', 'nada'].flatMap((q) => ['entero', 'trozos', 'molido'].map((z) => ({ que: q, temp: 20, trozos: z })))`, `{ antes: { que: 'mn', temp: 30, trozos: 'molido' }, ahora: x }`), 32000]);
A4.errores = async (h) => {
  const { bien, js, conGuardado, captura, m } = h; await conGuardado(); await abrirSec(h, 'a4'); await seg(h, 'Papa cocida'); await alFin(h, 1100); let n = await nota(h), e = await est(h); bien(e.altura < 5 && /catalasa|enzima/.test(n), `1 · papa cocida: ${e.altura} unidades · ${n.slice(0, 90)}`); await limpio(h, 'con la papa cocida'); await captura(`a4-error-1_${m}`);
  await seg(h, 'Fe₂O₃'); await alFin(h, 1100); n = await nota(h); bien((await est(h)).altura < 30 && /catalizador/i.test(n), `2 · otro óxido casi no ayuda: ${(await est(h)).altura} · ${n.slice(0, 90)}`); await captura(`a4-error-2_${m}`);
  await js(`${V}.montar({ antes: { que: 'cruda', temp: 20, trozos: 'trozos' }, ahora: { que: 'mn', temp: 35, trozos: 'trozos' } })`); await h.esperar(1100); n = await nota(h); bien(/dos|ambas|cuál/i.test(n) && n.length > 60, `3 · dos cambios a la vez: ${n.slice(0, 100)}`); await captura(`a4-error-3_${m}`);
  await js(`${V}.montar({ antes: { que: 'cruda', temp: 20, trozos: 'trozos' }, ahora: { que: 'cruda', temp: 35, trozos: 'trozos' } })`); await h.esperar(600); bien(!(await nota(h)), `un solo cambio no deja aviso: ${(await frase(h)).slice(0, 120)}`);
};
A4.calma = (h) => calma(h, 'a4', [['0-segundos', async () => {}], ...['30-segundos', '60-segundos'].map((n) => [n, () => h.clic('#barra .baccion')])]);
A4.retos = async (h) => { await retos(h, 'a4', KX, async (v) => { const f = await h.js(`${V}.foto()`), e = await est(h), q = v.ver; return (JSON.stringify(f.ahora) === JSON.stringify(q.ahora) && (!q.antes || JSON.stringify(f.antes) === JSON.stringify(q.antes)) && e.lupa && e.ec) || [f, e.lupa, e.ec]; }); await hacerReto(h, 'a4', (v) => JSON.stringify({ ahora: { ...v.ver.ahora, que: v.ver.ahora.que === 'nada' ? 'mn' : 'nada' } })); };
A4.teclado = (h) => teclas(h, 'a4', 'Temperatura', 'temp', [5, 5, 40]);
A4.enlaces = async (h) => {
  const { bien, js, conGuardado } = h; await conGuardado(); for (const [cod, p, x] of [['XjIGbg', 'gas', 'caliente'], ['jTIGbjL9GQ', 'gas', 'caliente y con catalizador'], ['ljKaKA', 'solido', 'Superficie']]) { const a = await abreCodigo(h, KX, cod); bien(a.parte === p && !a.mal, `el enlace de la 1.6.0 «${cod}» (${x}) abre en «${a.parte}»`); if (p === 'gas') bien(await js(`[...document.querySelectorAll('.segb[aria-pressed="true"]')].some((b) => b.textContent === 'Caliente')`), 'con la temperatura que traía'); }
  await h.ir(KX, 900); bien((await js(`${V}.parte`)) === 'espuma', 'sin enlace, la sección abre en la papa');
  await abrirSec(h, 'a4'); await seg(h, 'MnO₂'); await h.esperar(300); const e = await js(`__em3d.estado.enlace()`), b = await abreCodigo(h, KX, e.split('.').pop()), f = await js(`${V}.foto ? ${V}.foto() : {}`); bien(b.parte === 'espuma' && !b.mal && f.ahora && f.ahora.que === 'mn', `un enlace nuevo lleva lo que se echa: ${e} ${JSON.stringify(f).slice(0, 110)}`);
  await js(`__em3d.irModo('materia','estados')`); await h.esperar(250); await js(`location.hash = '#e1.${KX}'`); await h.esperar(1400); bien(['gas', 'espuma'].includes(await js(`${V}.parte`)), `un enlace sin detalle abre la sección (${await js(`${V}.parte`)})`); await js(`history.replaceState(null, '', location.pathname)`);
};
A4.momentos = (h) => momentos(h, KX, [...Array(4).fill('gas'), 'solido'].map((p) => `${V}.parte === '${p}' || ${V}.parte`));
A4.convive = (h) => convive(h, 'a4', async () => { for (const [n, p] of [['Ver el modelo', 0], ['Superficie', 0], ['Papa y espuma', 1]]) { await h.boton('.segb', n, 900); const k = await h.js(`document.querySelectorAll('.kp').length`), s = await h.solapes(); h.bien(k === p && !s.length, `«${n}»: ${k} perillas ${s.join(' · ')}`); } });
A4.lamina = (h) => lamina(h, 'a4');
A4.memoria = (h) => memoria(h, 'a4', async () => { for (const id of ['papa-cocida', 'cualquier-oxido', 'dos-cambios']) { await h.js(`${V}.errar('${id}')`); await h.esperar(350); } });
A4.capturas = (h) => capturas(h, 'a4', [['1-entrada', async () => {}, false], ['2-dos', () => h.js(`${V}.montar({ antes: { que: 'mn', temp: 20, trozos: 'trozos' }, ahora: { que: 'cruda', temp: 20, trozos: 'molido' } })`), true], ['3-papa-cocida', () => h.js(`${V}.errar('papa-cocida')`), false], ['4-dos-cambios', () => h.js(`${V}.errar('dos-cambios')`), false]]);
A4.mirar = async (h) => {
  const { bien, js, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, 'a4'); await captura(`a4-1-entrada_${m}`); await limpio(h, 'al entrar');
  const C = (que, temp = 20, trozos = 'trozos') => JSON.stringify({ que, temp, trozos });
  for (const [n, s] of [['2-cruda', `{ ahora: ${C('cruda')} }`], ['3-dos', `{ antes: ${C('mn')}, ahora: ${C('cruda', 20, 'molido')} }`], ['4-cocida', `{ antes: ${C('cruda')}, ahora: ${C('cocida')} }`]]) { await js(`${V}.montar(${s})`); await esperar(1500); await captura(`a4-${n}_${m}`); await limpio(h, n); bien(true, JSON.stringify(await js(`[${V}.foto(), __em3d.renderer.info.render.triangles, __em3d.renderer.info.render.calls]`))); }
  await js(`document.querySelector('.reproductor').fijar(1.2)`); await js(`${V}.poner({ que: 'mn' })`); await js(`document.querySelector('.reproductor').fijar(0.4)`); await esperar(900); await captura(`a4-5-medio_${m}`);
  if (h.cel) { await h.clic('#btnAtomos', '', { pausa: 2200 }); await captura(`a4-6-medir_${m}`); await limpio(h, 'con «Medir» abierto'); }
};

/* ================= Evidencias ================= */
const CASOS = ['bicarbonato', 'cobre', 'cal', 'papel', 'hervir', 'hielo'];
EV.entrada = async (h) => { await entrada(h, 'evidencias'); await reposo(h, 'al entrar'); };
EV.casos = async (h) => { // los seis: medidores, lupa, registro y pregunta, todo del mismo estado
  const { bien, js, conGuardado, esperar, captura, m } = h; await conGuardado(); await abrirSec(h, 'evidencias');
  for (const [i, c] of CASOS.entries()) {
    if (i) await js(`[...document.querySelectorAll('.ev-car button')].find((b) => /siguiente/i.test(b.getAttribute('aria-label') || '')).click()`); await esperar(500); const f0 = await est(h), n0 = (await numeros(h)).map(lee), a0 = await ATOMOS(h); bien(f0.caso === c && !(await nota(h)), `${c}: parte limpio`);
    await alFin(h, 1100); const n1 = (await numeros(h)).map(lee), a1 = await ATOMOS(h), D = DATOS[c], r = await js(`document.querySelector('.ev-reg').innerText.replace(/\\s+/g, ' ')`), ok = ['masa', 'temp', 'gas'].every((k, j) => Math.abs(n0[j] - D[k](0)) < 0.51 && Math.abs(n1[j] - D[k](1)) < 0.51);
    bien(ok, `${c}: masa, temperatura y gas ${n0.join(' / ')} → ${n1.join(' / ')}`); bien(a0 === a1 && a0 > 0, `${c}: en la lupa hay los mismos átomos antes y después (${a0})`); bien(/A favor/.test(r) && /En contra/.test(r) && D.favor.every((x) => r.includes(x.slice(0, 20))) && D.contra.length > 0, `${c}: el registro trae a favor y en contra`); bien(await js(`document.querySelectorAll('.preguntas button, .preguntas-caja button, #preguntas button').length >= 2 || /reacción química/.test(document.getElementById('app').innerText)`), `${c}: pregunta si hubo una reacción`); await captura(`ev-caso-${c}_${m}`);
  }
};
EV.tarjetas = async (h) => { // tocar una tarjeta de la escena la marca, en cualquier pantalla
  const { bien, js, conGuardado, clicEn, esperar } = h; await conGuardado(); await abrirSec(h, 'evidencias');
  const donde = () => js(`(()=>{ const L = [], a = __em3d, r = a.renderer.domElement.getBoundingClientRect(); a.scene.traverse((o) => { if (!o.isMesh || !o.geometry.parameters && !o.geometry.boundingBox) { if (!o.isMesh) return; } o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (Math.abs(b.max.x - b.min.x - 2.85) > 0.03 || Math.abs(b.max.y - b.min.y - 0.86) > 0.03) return; const p = o.getWorldPosition(a.camera.position.clone()), x = b.max.clone().multiplyScalar(0).add(p).project(a.camera); const e = b.max.clone().setX(b.max.x * o.scale.x).add(p).project(a.camera); L.push([r.left + (x.x + 1) / 2 * r.width, r.top + (1 - x.y) / 2 * r.height, (e.x - x.x) * r.width, (x.y - e.y) * -r.height]); }); return L; })()`);
  const P = await donde(); bien(P.length === 5, `hay ${P.length} tarjetas`); if (h.cel) bien(P.every((p) => p[2] >= 44 && p[3] >= 24), `se pueden tocar con el dedo ${JSON.stringify(P.map((p) => [Math.round(p[2]), Math.round(p[3])]))}`);
  for (const i of [0, 3]) { await clicEn(P[i][0], P[i][1]); await esperar(500); } const k = await js(`${V}.marcadas()`); bien(k.length === 2, `tocar dos tarjetas marca dos pistas: ${k}`); await clicEn(P[0][0], P[0][1]); await esperar(400); bien((await js(`${V}.marcadas()`)).length === 1, 'otro toque la desmarca');
  await alFin(h, 900); bien((await js(`${V}.estados()`)).some((x) => /bien|mal|falto/.test(x)), `al terminar se revisan: ${await js(`${V}.estados()`)}`); await limpio(h, 'con las tarjetas revisadas');
};
EV.capas = (h) => capas(h, 'evidencias', async () => { await h.clic('#barra .baccion', '', { pausa: 700 }); await h.clic('#barra .baccion', '', { pausa: 400 }); /* y en pausa */ }, ATOMOS, [`(async()=>{ const L = []; for (const c of ${JSON.stringify(CASOS)}) for (const t of [0, 3, 4.5, 1e6]) { ${V}.montar({ caso: c }); document.querySelector('.reproductor').fijar(t); await new Promise((s) => setTimeout(s, 300)); const i = __em3d.renderer.info.render; L.push([c + t, i.triangles, i.calls]); } return L; })()`, 34000]);
EV.errores = async (h) => {
  const { bien, js, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, 'evidencias');
  for (const [id, caso, dice] of [['toda-burbuja', 'hervir', /agua en estado gaseoso/], ['papel-perdido', 'papel', /CO₂ y vapor de agua/]]) { await js(`${V}.errar('${id}')`); await esperar(1200); const e = await est(h), n = await nota(h); bien(e.caso === caso && dice.test(n) && n.length > 80 && e.lupa, `${id}: ${n.slice(0, 110)}`); await limpio(h, id); await captura(`ev-error-${caso}_${m}`); }
};
EV.calma = (h) => calma(h, 'evidencias', [['antes', async () => {}], ...['algo-ocurre', 'ya-ocurrio', 'resultado'].map((n) => [n, () => h.clic('#barra .baccion')])]);
EV.retos = async (h) => { await retos(h, 'evidencias', KE, async (v) => { const e = await est(h); return (e.caso === v.ver.caso && e.lupa && e.ec) || [e.caso, e.lupa, e.ec]; }, '77'); await hacerReto(h, 'evidencias', (v) => JSON.stringify({ caso: v.ver.caso === 'cal' ? 'papel' : 'cal' })); };
EV.enlaces = async (h) => {
  const { bien, js, conGuardado } = h; await conGuardado(); const a = await abreCodigo(h, KE, '0BIQHg'); bien((await js(`${V}.caso()`)) === 'cobre' && !a.mal, `el enlace de la 1.6.0 abre el clavo (${await js(`${V}.caso()`)})`);
  await abrirSec(h, 'evidencias'); await js(`[...document.querySelectorAll('.ev-car button')].find((b) => /anterior/i.test(b.getAttribute('aria-label') || '')).click()`); await h.esperar(500); const c = await js(`${V}.caso()`), e = await js(`__em3d.estado.enlace()`); await abreCodigo(h, KE, e.split('.').pop()); bien((await js(`${V}.caso()`)) === c, `un enlace nuevo lleva el caso: ${e} (${c})`); await js(`history.replaceState(null, '', location.pathname)`);
};
EV.momentos = (h) => momentos(h, KE, [...[0, 1, 2].map((i) => `(()=>{ const e = document.querySelector('.reproductor').estado(); return (${V}.caso() === 'bicarbonato' && e.paso >= ${i}) || [${V}.caso(), e.paso]; })()`), `${V}.caso() === 'hervir' && document.querySelector('.reproductor').estado().fin || ${V}.caso()`, `${V}.caso() === 'hielo' && document.querySelector('.reproductor').estado().nuevo || ${V}.caso()`]);
EV.convive = (h) => convive(h, 'evidencias');
EV.lamina = (h) => lamina(h, 'evidencias');
EV.memoria = (h) => memoria(h, 'evidencias', async () => { for (const c of CASOS) { await h.js(`${V}.montar({ caso: '${c}' })`); await h.esperar(300); } await h.js(`${V}.montar({ caso: 'bicarbonato' })`); await h.esperar(300); });
EV.capturas = (h) => capturas(h, 'evidencias', [['1-entrada', async () => {}, false], ['2-vinagre', () => h.js(`${V}.montar({ caso: 'bicarbonato' })`), true], ['3-hervir', () => h.js(`${V}.errar('toda-burbuja')`), false], ['4-papel', () => h.js(`${V}.errar('papel-perdido')`), false], ['5-cal', () => h.js(`${V}.montar({ caso: 'cal' })`), false]]);
EV.mirar = async (h) => {
  const { bien, js, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, 'evidencias'); await captura(`ev-1-entrada_${m}`); await limpio(h, 'al entrar');
  for (const [i, c] of ['bicarbonato', 'cobre', 'cal', 'papel', 'hervir', 'hielo'].entries()) { await js(`${V}.montar({ caso: '${c}' })`); await esperar(1500); await captura(`ev-${i + 2}-${c}_${m}`); await limpio(h, c); bien(true, JSON.stringify(await js(`[${V}.foto(), __em3d.renderer.info.render.triangles, __em3d.renderer.info.render.calls]`))); }
  if (h.cel) { await h.clic('#btnAtomos', '', { pausa: 2200 }); await captura(`ev-8-medir_${m}`); await limpio(h, 'con «Medir» abierto'); }
};
