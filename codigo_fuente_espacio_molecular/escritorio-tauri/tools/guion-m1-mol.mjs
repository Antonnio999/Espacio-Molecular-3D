// Tanda 6 de 1.° medio: d1 «Balanza de 1 mol, lado a lado» (estequiometria-mol, vista «En la balanza»), molar (la misma balanza en estequiometria-molar,
// con la suma junto al plato) y d5 «Del completo a las moléculas» (estequiometria-limitante, vista «Receta»). Los corre guion-m1.mjs, con clics reales.
//   M1=d1,molar,d5 node tools/probar-clics.mjs --guion=m1 --tamanos=1366x768,844x390,390x844 --salida=m1f
import { mesa } from '../../src/modos/escenas/completos_calc.js';
import { muestra } from '../../src/modos/escenas/mol_balanza_calc.js';
import { masaMolar } from '../../src/modos/escenas/estequio_calc.js';
import { abrirSec, enMedir, alFin, entrada, capas, calma, retos, convive, lamina, capturas, memoria, momentos, abreCodigo, est, nota, limpio, marcoParejo, hacerReto, teclas, reposo, frase } from './guion-m1-globo.mjs';
export const D1 = {}, MO = {}, D5 = {};
const V = '__em3d.extra.vida', KL = 'estequiometria-mol', KM = 'estequiometria-molar', KG = 'estequiometria-limitante';
const cerca = (a, b, m) => Math.abs(a - b) <= m, S = (x) => JSON.stringify(x);
const elige = (h, lado, f) => enMedir(h, () => h.js(`(()=>{ const s = document.querySelector('.sel[aria-label="En el plato ${lado}"]'); s.value = '${f}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`));
const seg = (h, t, pausa = 400) => enMedir(h, () => h.boton('.segb', t, pausa));
const MEDIR = (lista, montar) => `(async()=>{ const L = []; for (const x of ${S(lista)}) { ${V}.montar(${montar}); for (const k of [0, 0.5, 1]) { const r = document.querySelector('.reproductor'); r.fijar(k * r.estado().total); await new Promise((s) => setTimeout(s, 200)); const i = __em3d.renderer.info.render; L.push([JSON.stringify(x) + k, i.triangles, i.calls]); } } return L; })()`;
const dato = (f) => ({ M: masaMolar(f), d: muestra(f).d }), SIETE = ['H2O', 'NaCl', 'C', 'Al', 'Fe', 'Cu', 'C12H22O11'];

/* ================= D1 y la misma balanza en «Masa molar» ================= */
const balanza = (P, que, clave) => {
  P.entrada = async (h) => { await entrada(h, que); await reposo(h, 'al entrar'); };
  P.capas = (h) => capas(h, que, () => seg(h, '½ mol', 700), async () => 0, [MEDIR([['H2O', 'C12H22O11'], ['Fe', 'Cu'], ['H2O', 'NaCl']], '{ f: x, mol: 2 }'), 30000] /* piezas del PC; las del celular (16.000) las mide medir-dioramas con --tactil=si */);
  P.calma = (h) => calma(h, que, [['antes', async () => {}], ['puestas', () => h.clic('#barra .baccion')]]);
  P.teclado = (h) => teclas(h, que, 'Gramos en el plato izquierdo', 'g[0]', [0.1, 1, Math.ceil(20 * masaMolar(que === 'd1' ? 'Fe' : 'H2O')) / 10]);
  P.convive = (h) => convive(h, que, async () => { const otras = que === 'd1' ? [['Docena química', 0], ['Convertir', 0]] : [['La suma', 0]]; for (const [n, p] of [...otras, ['En la balanza', 2]]) { await h.boton('.segb', n, 900); const k = await h.js(`document.querySelectorAll('.kp').length`), s = await h.solapes(); h.bien(k === p && !s.length, `«${n}»: ${k} perillas ${s.join(' · ')}`); } });
  P.lamina = (h) => lamina(h, que);
  P.memoria = (h) => memoria(h, que, async () => { for (const id of ['pesa-igual', 'igual-masa', 'mas-grande']) { await h.js(`${V}.errar('${id}')`); await h.esperar(350); } });
  P.retos = async (h) => { await retos(h, que, clave, async (v) => { const e = await est(h), q = v.ver; return (S(e.f) === S(q.f) && (q.g ? q.g.every((x, i) => cerca(e.g[i], x, 0.06)) : e.g.every((x, i) => cerca(x, q.mol * dato(q.f[i]).M, 0.06))) && e.lupa && e.ec) || [e.f, e.g, e.lupa, e.ec]; }, '77'); await hacerReto(h, que, (v) => S({ f: v.ver.f, mol: v.ver.mol === 2 ? 1 : 2 }) /* otra cantidad que la pedida: a veces el reto pide justo 2 mol */); };
  P.enlaces = async (h) => {
    const { bien, js, conGuardado } = h; await conGuardado(); await abrirSec(h, que); await elige(h, 'izquierdo', 'Cu'); await seg(h, '2 mol'); await h.esperar(300); const e = await js(`__em3d.estado.enlace()`), a = await abreCodigo(h, clave, e.split('.').pop()), f = await js(`${V}.foto ? ${V}.foto() : {}`);
    bien(a.parte === 'balanza' && !a.mal && f.f && f.f[0] === 'Cu' && cerca(f.g[0], 127.1, 0.1), `un enlace nuevo lleva la sustancia y los gramos: ${e} ${S(f).slice(0, 110)}`); await h.ir(clave, 900); bien((await js(`(${V} || {}).parte`)) !== 'balanza', 'sin enlace, la sección abre como siempre'); await js(`history.replaceState(null, '', location.pathname)`);
  };
  P.capturas = (h) => capturas(h, que, [['1-entrada', async () => {}, false], ['2-un-mol', () => h.js(`${V}.errar('pesa-igual')`), true], ['3-igual-masa', () => h.js(`${V}.errar('igual-masa')`), false]]);
  P.mirar = async (h) => {
    const { bien, js, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, que); await captura(`${que}-1-entrada_${m}`); await limpio(h, 'al entrar');
    for (const [n, s] of [['2-par', `{ mol: 1 }`], ['3-igual-masa', `{ masa: true }`], ['4-agua-sal', `{ f: ['H2O', 'NaCl'], mol: 2 }`], ['5-al-cu', `{ f: ['Al', 'Cu'], mol: 1, predijo: '0' }`]]) { await js(`${V}.montar(${s})`); await esperar(1500); await captura(`${que}-${n}_${m}`); await limpio(h, n); bien(true, S(await js(`[${V}.foto(), __em3d.renderer.info.render.triangles, __em3d.renderer.info.render.calls]`))); }
    if (h.cel) { await h.clic('#btnAtomos', '', { pausa: 600 }); await captura(`${que}-6-medir_${m}`); }
  };
};
balanza(D1, 'd1', KL); balanza(MO, 'molar', KM);
D1.siete = async (h) => { // las siete muestras: gramos, cm³, número igual y los cubos a escala
  const { bien, js, conGuardado, captura, m } = h; await conGuardado(); await abrirSec(h, 'd1'); const L = [];
  for (const f of SIETE) { await js(`${V}.montar({ f: ['${f === 'H2O' ? 'Fe' : 'H2O'}', '${f}'], mol: 1 })`); await h.esperar(350); const e = await est(h); L.push([f, e.g[1], await js(`${V}.lados()[1]`), e.bolas[1], e.bolas[0]]); }
  const agua = L[0]; for (const [f, g, lado, n, n2] of L) { const M = dato(f), real = (M.M / M.d) / (dato('H2O').M / dato('H2O').d), visto = (lado / agua[2]) ** 3; bien(cerca(g, M.M, 0.01) && cerca(visto / real, 1, 0.01) && n === 125 && n2 === 125, `${f}: ${g} g, su cubo es ${visto.toFixed(2)} veces el del agua (real ${real.toFixed(2)}) y hay 125 de 125 partículas`); }
  await js(`${V}.montar({ f: ['C12H22O11', 'NaCl'], mol: 2 })`); await h.esperar(900); await limpio(h, 'con los dos cubos más grandes'); await captura(`d1-grandes_${m}`);
};
D1.errores = async (h) => {
  const { bien, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, 'd1'); await h.boton('.segb', 'Ninguno', 300); await h.jugar(); await esperar(4600); let e = await est(h), n = await nota(h);
  bien(Math.abs(e.giro) > 0.2 && /misma cantidad de partículas/.test(n) && /Usted predijo que no bajaría ninguno/.test(await frase(h)), `1 · predecir «Ninguno»: la balanza se inclina ${e.giro} · ${n.slice(0, 90)}`); await limpio(h, 'con el error 1'); await captura(`d1-error-1_${m}`);
  await seg(h, 'Igual masa', 1200); e = await est(h); n = await nota(h); bien(cerca(e.g[0], e.g[1], 0.05) && Math.abs(e.giro) < 0.01 && e.bolas[0] !== e.bolas[1] && /juntar los mismos gramos/.test(n), `2 · igualar las masas: pareja, pero ${e.bolas.join(' y ')} partículas · ${n.slice(0, 90)}`); await limpio(h, 'con el error 2'); await captura(`d1-error-2_${m}`);
  await seg(h, '1 mol', 900); bien(!(await nota(h)) || (await est(h)).bolas.join() === '125,125', 'al volver a 1 mol hay otra vez el mismo número');
};
D1.contraste = async (h) => { const { bien, js, conGuardado, captura, m, letreros } = h; await conGuardado({ 'em3d-ajustes': { v: 2, tema: 'contraste' } }); await abrirSec(h, 'd1'); await alFin(h, 1100); const t = (await js(`(()=>{ const L = []; __em3d.scene.traverse((o) => { if (o.isSprite && o.userData.texto && o.visible) L.push(o.userData.texto); }); return L; })()`)).filter((x) => /alto/.test(x)); bien(t.length === 2, `en Alto contraste cada cubo dice su alto: ${t.join(' · ')}`); void letreros; await limpio(h, 'en Alto contraste'); await captura(`d1-contraste_${m}`); await conGuardado(); };
D1.momentos = (h) => momentos(h, KL, [...Array(4).fill('true'), `(()=>{ const f = ${V}.parte === 'balanza' ? ${V}.foto() : {}; return (Math.abs(f.giro) > 0.1) || [${V}.parte, f]; })()`]);
MO.suma = async (h) => { const { bien, js, conGuardado, captura, m } = h; await conGuardado(); await abrirSec(h, 'molar'); await alFin(h, 1200); const t = await js(`(()=>{ const L = []; __em3d.scene.traverse((o) => { if (o.isSprite && /g\\/mol/.test(o.userData.texto || '') && o.visible) L.push(o.userData.texto.replace(/\\n/g, ' ')); }); return L; })()`); bien(t.length === 2 && /18,0/.test(t[0]) && /58,4/.test(t[1]), `la suma de masas queda junto a su plato: ${t.join(' · ')}`); await limpio(h, 'con la suma'); await captura(`molar-suma_${m}`); };
MO.errores = D1.errores && (async (h) => { const { bien, js, conGuardado } = h; await conGuardado(); await abrirSec(h, 'molar'); for (const id of ['pesa-igual', 'igual-masa', 'mas-grande']) { await js(`${V}.errar('${id}')`); await h.esperar(900); bien((await nota(h)).length > 80, `${id}: ${(await nota(h)).slice(0, 80)}`); await limpio(h, id); } });
MO.momentos = (h) => momentos(h, KM, [...Array(4).fill('true'), `(()=>{ const f = ${V}.parte === 'balanza' ? ${V}.foto() : {}; return (Math.abs(f.giro) > 0.05) || [${V}.parte, f]; })()`]);

/* ================= D5 ================= */
const ATOMOS = (h) => h.js(`(()=>{ let n = 0; ${V}.lupa.g.traverse((o) => { if (o.isInstancedMesh && o.userData.conSimbolo) n += o.count; }); return n; })()`);
const cuanto = async (h, que, v) => { for (let i = 0; i < 14; i++) { const x = await h.js(`${V}.foto().${que}`); if (x === v) return; await h.js(`[...document.querySelectorAll('.kp')].find((k) => /${que === 'pan' ? 'pan' : 'vienesa'}/i.test(k.getAttribute('aria-label') || k.innerText)).querySelectorAll('button')[${v > x ? 1 : 0}].click()`); await h.esperar(60); } };
D5.entrada = async (h) => { await entrada(h, 'd5'); const { bien, js, cel, W, H } = h; if (cel) { const k = await js(`[...document.querySelectorAll('.kp-fija .kp button')].filter((b) => b.checkVisibility()).map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(r.left), Math.round(r.top)]; })`); bien(k.length === 4 && k.every(([a, b]) => a >= 47.5 && b >= 47.5), `− y + siempre a la vista, de 48 px ${S(k)}`); bien(W < H || k.every(([, , x]) => x > W / 2), 'acostado, al costado derecho'); } await reposo(h, 'al entrar'); };
D5.cuentas = async (h) => { // la mesa y las moléculas dan lo mismo, y la vienesa vegetal no cambia nada
  const { bien, js, conGuardado, captura, m } = h; await conGuardado(); await abrirSec(h, 'd5');
  for (const [p, v] of [[4, 6], [1, 12], [3, 9], [4, 11], [2, 2]]) for (const mol of [false, true]) { await js(`${V}.montar({ pan: ${p}, vienesa: ${v}, mol: ${mol} })`); await h.esperar(300); const e = await est(h), q = mesa(p, v); bien(e.completos === q.completos && e.sobra.pan === q.sobra.pan && e.sobra.vienesa === q.sobra.vienesa && (await ATOMOS(h)) === 2 * p + 2 * v, `${p} y ${v}${mol ? ', con moléculas' : ''}: ${q.completos} y sobran ${q.sobra.pan} y ${q.sobra.vienesa}; en la lupa están los ${2 * p + 2 * v} átomos`); }
  await js(`${V}.montar({ pan: 4, vienesa: 6 })`); await h.boton('.segb', 'Vegetales', 500); bien((await js(`${V}.vegetal()`)) && (await est(h)).completos === 4, 'con vienesas vegetales la cuenta es la misma'); await alFin(h, 700); await captura(`d5-vegetal_${m}`);
};
D5.transforma = async (h) => {
  const { bien, js, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, 'd5'); bien((await js(`${V}.hilos()`)) === 0, 'al entrar no hay líneas'); await h.boton('.segb', 'Con moléculas', 1900); const e = await est(h);
  bien(e.mol && e.lupa && !e.ec && (await js(`${V}.hilos()`)) >= 45, `«Con moléculas» trae la segunda mesa y las líneas que unen cada par (${await js(`${V}.hilos()`)} puntos)`); await limpio(h, 'con las dos mesas'); await marcoParejo(h); await captura(`d5-moleculas_${m}`);
  await js(`document.querySelector('.reproductor').fijar(1.6)`); await js(`document.body.click()`); await esperar(500); await captura(`d5-a-medias_${m}`); await limpio(h, 'a media reacción'); await alFin(h, 1200); const z = await est(h); bien(z.ec && z.completos === 4 && /Limita el H₂/.test(await frase(h)), `al terminar, la ecuación y quién limita: ${(await frase(h)).slice(0, 120)}`); await limpio(h, 'al terminar'); await captura(`d5-listo_${m}`);
  await h.clic('#preguntasBtn', '', { pausa: 500 }); bien(/falla la comparación/.test(await js(`document.getElementById('preguntasCaja').innerText`)), 'y en «Preguntas» pregunta en qué falla la comparación'); await limpio(h, 'con la pregunta abierta');
};
D5.capas = (h) => capas(h, 'd5', () => h.boton('.segb', 'Con moléculas', 900), ATOMOS, [MEDIR([[4, 12], [4, 11], [3, 9], [1, 12], [4, 6]], '{ pan: x[0], vienesa: x[1], mol: true }'), 28000]);
D5.errores = async (h) => {
  const { bien, js, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, 'd5'); await h.boton('.segb', 'El pan', 300); await h.jugar(); await esperar(3600); let e = await est(h), n = await nota(h);
  bien(e.sobra.pan === 2 && /no siempre limita/.test(n) && /Usted predijo/.test(await frase(h)), `1 · «lo que hay menos»: sobran ${e.sobra.pan} panes · ${n.slice(0, 90)} · ${(await frase(h)).slice(0, 200)}`); await limpio(h, 'con el error 1'); await captura(`d5-error-1_${m}`);
  await js(`${V}.errar('se-pegan')`); await esperar(1200); e = await est(h); n = await nota(h); bien(e.van > 0 && e.van < 1 && /se rompen/.test(n), `2 · «se pegan»: la lupa muestra los enlaces cortados (${e.van}) · ${n.slice(0, 90)}`); await limpio(h, 'con el error 2'); await captura(`d5-error-2_${m}`);
};
D5.calma = async (h) => { await calma(h, 'd5', [['antes', async () => {}], ['listo', async () => { for (let i = 0; i < 4 && (await h.js(`${V}.t()`)) < 2.49; i++) await h.clic('#barra .baccion', '', { pausa: 300 }); }]]);
  h.bien(/^Salen 4 NH₃ y sobran 2 N₂/.test(await frase(h)), `en calma y con clics, al terminar la frase dice el resultado: «${(await frase(h)).slice(0, 60)}»`); // las dos mesas van juntas
};
D5.retos = async (h) => { await retos(h, 'd5', KG, async (v) => { const e = await est(h), q = v.ver; return (e.pan === q.pan && e.vienesa === q.vienesa && e.mol === !!q.mol) || [e.pan, e.vienesa, e.mol]; }, '77'); await hacerReto(h, 'd5', (v) => S({ pan: v.ver.pan === 1 ? 2 : 1, vienesa: v.ver.vienesa, mol: true }), 2); };
D5.teclado = async (h) => { // en el celular los deslizadores no se ven: se llega a − y +
  if (!h.cel) return teclas(h, 'd5', 'Cuántas vienesas', 'vienesa', [1, 1, 12]); const { bien, js, tecla, conGuardado } = h; await conGuardado(); await abrirSec(h, 'd5'); await js(`document.querySelectorAll('.kp-fija .kp button')[0].focus()`); await tecla('Tab'); await tecla('Enter', { pausa: 300 }); bien((await est(h)).vienesa === 5 && await js(`document.activeElement.matches('.kp-b')`), 'con Tab y Enter se quita una vienesa y el foco sigue ahí');
};
// códigos sacados de la 1.6.0 publicada: panes y láminas de queso. 8 y 2 son ahora 4 y 6
const VIEJOS = [['bzJ69jKhBw', 4, 6], ['6zJoIjJW7Q', 2, 3], ['FDJctDLosw', 1, 12], ['QDJreDJbAw', 3, 9], ['jDJ69jLosw', 4, 12], ['LTJreDJW7Q', 3, 3]];
D5.enlaces = async (h) => {
  const { bien, js, conGuardado } = h; await conGuardado(); for (const [cod, p, v] of VIEJOS) { const a = await abreCodigo(h, KG, cod), f = await js(`${V}.foto()`); bien(a.parte === 'receta' && !a.mal && f.pan === +p && f.vienesa === +v, `el enlace del sándwich «${cod}» abre ${p} panes y ${v} vienesas ${S([a.parte, f.pan, f.vienesa])}`); }
  await abrirSec(h, 'd5'); await cuanto(h, 'pan', 3); await cuanto(h, 'vienesa', 7); await h.boton('.segb', 'Con moléculas', 600); const e = await js(`__em3d.estado.enlace()`), a = await abreCodigo(h, KG, e.split('.').pop()), f = await js(`${V}.foto()`); bien(a.parte === 'receta' && !a.mal && f.pan === 3 && f.vienesa === 7 && f.mol, `un enlace nuevo lleva la mesa: ${e} ${S(f)}`); await js(`history.replaceState(null, '', location.pathname)`);
};
D5.momentos = (h) => momentos(h, KG, [`(()=>{ const v = ${V}; return (v.parte === 'receta' && v.foto().completos === 4) || [v.parte, v.foto && v.foto()]; })()`, ...Array(4).fill('true')]);
D5.convive = (h) => convive(h, 'd5', async () => { for (const [n, p] of [['Globos', 1], ['En gramos', 0], ['Receta', 2]]) { await h.boton('.segb', n, 900); const k = await h.js(`document.querySelectorAll('.kp').length`), s = await h.solapes(); h.bien(k === p && !s.length, `«${n}»: ${k} perillas ${s.join(' · ')}`); } });
D5.lamina = (h) => lamina(h, 'd5');
D5.angosta = async (h) => { // ventana chica (1000x640) con «Leer» y «Retos» abiertos: «Tomates» quedaba debajo del panel. Corre también en los tamaños de siempre
  const { bien, js, conGuardado, captura, m, esperar, cel } = h; await conGuardado(); await abrirSec(h, 'd5'); if (cel) { bien(!(await js(`__em3d.raiz.classList.contains('centro-angosto')`)), 'en el celular los medidores siguen en «Medir»'); return; }
  const MIDE = `(()=>{ const R = (e) => e.getBoundingClientRect(), d = document.querySelector('.panel-der:not(.oculto)'), c = document.querySelector('.km-casa'), D = d ? R(d) : { left: innerWidth, bottom: 0 }, C = R(c); return [document.querySelectorAll('.km').length, [...c.querySelectorAll('.km, .km > *, .km-nota')].filter((e) => { const r = R(e); return r.right > C.right + 1 || r.bottom > C.bottom + 1 || (r.right > D.left && r.top < D.bottom); }).map((e) => e.innerText.replace(/\\s+/g, ' ')), __em3d.raiz.classList.contains('centro-angosto')]; })()`;
  const revisa = async (que) => { const [n, mal, chica] = await js(MIDE); bien(n === 3 && !mal.length && chica === (h.W < 1200), `${que}: los 3 medidores se ven enteros, ${chica ? 'en renglones' : 'lado a lado'} ${mal.join(' · ')}`); await limpio(h, que); };
  const alto = () => js(`document.getElementById('panel').getBoundingClientRect().height`); if ((await alto()) < 100) { await js(`[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Leer' && b.checkVisibility()).click()`); await esperar(900); } bien((await alto()) > 100, '«Leer» está abierto');
  await revisa('con «Retos» abierto'); await js(`[...document.querySelectorAll('.pd-retos button')].find((b) => /^Hacer un reto/.test(b.innerText.trim())).click()`); await esperar(1300); await revisa('con un reto abierto'); await captura(`d5-reto-${m}`);
  if (h.W < 1200) { const r = await js(`(()=>{ const c = __em3d.camera, q = __em3d.libreCfg.caja, d = document.querySelector('.panel-der:not(.oculto)').getBoundingClientRect(); return [Math.round(Math.max(...[q.min.y, q.max.y].map((y) => { const v = c.position.clone().set(q.max.x, y, 0).project(c); return (v.x + 1) / 2 * innerWidth; }))), Math.round(d.left)]; })()`); bien(r[0] <= r[1] + 2, `el reto no tapa la mesa (llega a ${r[0]} y el panel parte en ${r[1]})`); }
};
D5.memoria = (h) => memoria(h, 'd5', async () => { for (const id of ['hay-menos', 'se-pegan']) { await h.js(`${V}.errar('${id}')`); await h.esperar(350); } await h.js(`${V}.montar({ pan: 3, vienesa: 9, mol: true })`); await h.esperar(300); });
D5.capturas = (h) => capturas(h, 'd5', [['1-entrada', async () => {}, false], ['2-moleculas', () => h.js(`${V}.montar({ pan: 4, vienesa: 6, mol: true })`).then(() => h.esperar(400)).then(() => h.js('document.body.click()')) /* en calma, un toque la pone al día */, true], ['3-hay-menos', () => h.js(`${V}.errar('hay-menos')`), false], ['4-se-pegan', () => h.js(`${V}.errar('se-pegan')`), false]]);
D5.mirar = async (h) => {
  const { bien, js, conGuardado, captura, m, esperar } = h; await conGuardado(); await abrirSec(h, 'd5'); await captura(`d5-1-entrada_${m}`); await limpio(h, 'al entrar');
  for (const [n, s] of [['2-armado', '{}'], ['3-mol', '{ mol: true }'], ['4-medio', '{ pan: 4, vienesa: 12, mol: true, van: 1.5 }'], ['5-lleno', '{ pan: 4, vienesa: 12, mol: true }'], ['6-se-pegan', "{ pan: 2, vienesa: 6, mol: true, van: 0.3, error: 'se-pegan' }"]]) { await js(`${V}.montar(${s})`); await esperar(1900); await captura(`d5-${n}_${m}`); await limpio(h, n); bien(true, S(await js(`[${V}.foto(), __em3d.renderer.info.render.triangles, __em3d.renderer.info.render.calls]`))); }
  if (h.cel) { await h.clic('#btnAtomos', '', { pausa: 600 }); await captura(`d5-7-medir_${m}`); }
};
