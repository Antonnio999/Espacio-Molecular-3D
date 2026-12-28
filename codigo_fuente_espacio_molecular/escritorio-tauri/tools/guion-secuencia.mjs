// «Secuencia de clase» (1.6.0): «Dar esta clase» desde las fichas, el reloj de la sala, armar y ordenar la clase propia, seguir otro día,
// lectura cómoda, los 6 temas, la hoja impresa y la memoria.
//
//   SEC=ficha,reloj,ventana,armar,seguir,convive,lectura,temas node tools/probar-clics.mjs --guion=secuencia --tamanos=1920x1080,1366x768,390x844,844x390 --salida=secuencia-lote
//   SEC=todas   (una pasada): las 24 fichas en 45 y 90 minutos, paso por paso con Av Pág · SEC=papel · SEC=memoria · SEC=capturas
import fs from 'node:fs';
import path from 'node:path';
import { FICHAS } from '../../src/fichas_docente/index.js';
import { deFicha } from '../../src/secuencia_calc.js';

const PARTES = {}, A_PEDIDO = ['todas', 'papel', 'memoria', 'capturas', 'sonda'], Q = JSON.stringify;
const TECLA = { Escape: 27, Enter: 13, Tab: 9, PageDown: 34, PageUp: 33 }, TEMAS = ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo'];
const VISIBLE = '.dlg:not([hidden]) .dlg-caja, #secCaja:not([hidden]), #docTitulo';

export async function correr(h) {
  const pedidas = (process.env.SEC || '').split(',').filter(Boolean), [W, H] = h.tam, u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`secuencia:${n}`); await u.limpio(); const antes = h.errores.length;
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520 });
    u.bien(h.errores.length === antes, `${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  }
  await u.limpio();
}

// texto cortado, o fuera de su ventana o de la pantalla
const JS_CABE = `(() => {
  const mal = [];
  for (const e of document.querySelectorAll('#secuencia, #docTitulo')) if (/\\bnull\\b|undefined|\\[object|NaN/.test(e.textContent)) mal.push('texto de programación a la vista');
  for (const R0 of document.querySelectorAll('${VISIBLE}')) {
    const R = R0.getBoundingClientRect(); if (!R.width) continue;
    if (R.left < -1 || R.right > innerWidth + 1 || R.top < -1 || R.bottom > innerHeight + 1) mal.push('fuera de la pantalla: ' + (R0.id || R0.className));
    for (const e of R0.querySelectorAll('*')) {
      const r = e.getBoundingClientRect(); if (!r.width || e.matches('option, optgroup, textarea, input') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
      if (R0.id === 'docTitulo' && e.closest('.ventanita')) continue; // su menú cuelga debajo del título: se mira aparte
      if (r.left < R.left - 1 || r.right > R.right + 1) mal.push('se sale: ' + e.textContent.trim().slice(0, 40));
      const s = getComputedStyle(e); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && s.display !== 'inline' && s.textOverflow !== 'ellipsis') mal.push('cortado: ' + e.textContent.trim().slice(0, 40));
    }
  }
  return [...new Set(mal)].slice(0, 6);
})()`;
const JS_CONTRASTE = `(() => {
  const lz = document.createElement('canvas'); lz.width = lz.height = 1; const x = lz.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const fondo = (e) => { const pila = []; for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c[3] > 0) { pila.push(c); if (c[3] > .995) break; } } let f = [255, 255, 255]; for (const c of pila.reverse()) f = f.map((v, i) => v * (1 - c[3]) + c[i] * c[3]); return f; };
  const mal = []; let peor = 99, n = 0;
  for (const e of document.querySelectorAll('#secuencia *, #docTitulo *, #docTitulo')) {
    if (!e.getClientRects().length || ![...e.childNodes].some((t) => t.nodeType === 3 && t.data.trim()) || e.matches('option, optgroup') || e.closest(':disabled')) continue;
    const f = fondo(e), t = rgb(getComputedStyle(e).color), a = t.slice(0, 3).map((v, i) => v * t[3] + f[i] * (1 - t[3])), [p, q] = [lum(a), lum(f)].sort((m, k) => k - m), k = (p + .05) / (q + .05); n++;
    peor = Math.min(peor, k); if (k < 4.5) mal.push(k.toFixed(2) + ' ' + e.textContent.trim().slice(0, 30));
  }
  return { n, peor: +peor.toFixed(2), mal: mal.slice(0, 5) };
})()`;

function utiles(h, medida) {
  const { js, c, esperar, comprobar, solapes } = h;
  const u = {
    medida, ir: (k, pausa = 450) => h.ir(k, pausa),
    tecla: async (key, { espera = 200 } = {}) => {
      const suelta = [...key].length === 1, b = { key, code: suelta ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0) }, escribe = suelta || key === 'Enter';
      await c.enviar('Input.dispatchKeyEvent', { type: escribe ? 'keyDown' : 'rawKeyDown', ...b, ...(escribe ? { text: key === 'Enter' ? '\r' : key } : {}) });
      await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(espera);
    },
    bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    limpio: async () => { await js(`(() => { ['accesibilidad', 'ajustes', 'curso', 'sonido', 'letreros', 'notas-docente', 'preset', 'ruta-oa', 'secuencia', 'ultimo'].forEach((k) => localStorage.removeItem('em3d-' + k)); history.replaceState(null, '', location.pathname); if (window.__em3d) __em3d.ajustes.docente = false; })()`); await u.recargar(); },
    // al recargar, la app guarda al salir: lo que se borró o cambió a mano se pone después de ese guardado
    recargar: async () => { await h.abrirPagina(); await esperar(250); },
    sinSolapes: async (que) => { const s = await solapes(); u.bien(!s.length, `${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    cabe: async (que) => { const m = await js(JS_CABE); u.bien(!m.length, `${que}: nada cortado ni fuera${m.length ? `: ${m.join(' · ')}` : ''}`); },
    est: () => js(`({ ...__em3d.secuencia.estado(), id: __em3d.clase.actual().id, pos: __em3d.clase.actual().pos, m: __em3d.momentos.estado().i, docente: !!__em3d.ajustes.docente, sec: __em3d.modoId + (__em3d.subId ? '-' + __em3d.subId : ''), itr: __em3d.interrogar.activo, chip: document.getElementById('secReloj').hidden ? null : document.getElementById('secReloj').textContent })`),
    toca: async (sel, i = 0, pausa = 300) => { const si = await js(`(() => { const e = document.querySelectorAll(${Q(sel)})[${i}]; if (!e) return false; e.click(); return true; })()`); if (!si) u.bien(false, `no está ${sel} (${i})`); await esperar(pausa); },
    abre: async () => { await js(`(__em3d.secuencia.abrir(document.getElementById('btnMas')), 1)`); await esperar(250); },
    abierta: () => js(`!!document.getElementById('secuencia') && !document.getElementById('secuencia').hidden`),
    guardada: () => js(`(JSON.parse(localStorage.getItem('em3d-preset') || 'null') || {}).preset?.aula?.paradas || null`),
    darFicha: async (k, dur) => { await js(`(__em3d.paraDocentes.abrir(document.getElementById('btnMas')), 1)`); await esperar(250); await js(`document.querySelectorAll('#fichaDocente details').forEach((d) => { d.open = true; }); [...document.querySelectorAll('.fd-dur .segb')][${dur === 90 ? 1 : 0}].click()`); await u.toca('.fd-dar .btn.primario', 0, 900); },
    pasoDeTecla: async (key = 'PageDown') => { const a = (await u.est()).pos; for (let i = 0; i < 6 && (await u.est()).pos === a; i++) await u.tecla(key, { espera: 220 }); await esperar(300); },
    escribe: (sel, v, ev = 'input') => js(`(() => { const e = document.querySelector(${Q(sel)}); e.value = ${Q(v)}; e.dispatchEvent(new Event('${ev}', { bubbles: true })); })()`),
  };
  return u;
}

/* ---------- «Dar esta clase», 45 y 90 minutos ---------- */
PARTES.ficha = async ({ js, ir, bien, est, darFicha, pasoDeTecla, sinSolapes, cabe, tecla, esperar, guardada }) => {
  for (const [k, dur] of [['enlace-ionico', 45], ['estequiometria-limitante', 90]]) {
    const l = deFicha(k, dur); await ir(k); await darFicha(k, dur); let e = await est();
    bien(e.docente && e.sec === k && e.id === 'ficha' && e.i === 0 && e.anda && e.chip.includes(`${l[0].min} min`), `${k}, ${dur} min: entra a la sala en el paso 1 con el reloj andando («${e.chip}»)`);
    await cabe(`${k} al partir`); await sinSolapes(`${k} al partir`); const mal = [];
    for (let i = 1; i < 5; i++) {
      await pasoDeTecla(); await esperar(300); e = await est();
      if (e.pos !== i || e.i !== i || e.m !== l[i].m - 1 || e.sec !== k || e.itr !== !!l[i].itr || !e.chip.includes(`${l[i].min} min`)) mal.push(`paso ${i + 1}: ${Q(e)} y se esperaba el momento ${l[i].m}`);
    }
    bien(!mal.length, `${k}, ${dur} min: Av Pág recorre los cinco pasos, cada uno en su momento${mal.length ? `: ${mal.join(' · ')}` : ''}`);
    await sinSolapes(`${k} en el último paso`); await pasoDeTecla(); bien((await est()).pos === 4, 'en el último paso no sigue de largo'); await pasoDeTecla('PageUp'); bien((await est()).pos === 3, 'Re Pág vuelve un paso');
    await js(`(__em3d.ponerDocente(false), 1)`); await esperar(300); e = await est(); bien(!e.docente && e.chip === null && !e.anda, 'al salir del Modo docente el reloj se detiene y no se ve');
  }
  bien(await guardada() === null, 'dar la clase de una ficha no guarda nada en la clase propia');
  await tecla('Escape');
};

/* ---------- el reloj ---------- */
PARTES.reloj = async ({ js, ir, bien, est, darFicha, toca, tecla, esperar, sinSolapes, cabe, medida, captura }) => {
  await ir('enlace-ionico'); await darFicha('enlace-ionico', 45); const g = async () => (await est()).gasto;
  await esperar(1500); const a = (await g())[0]; bien(a > 0.5, `cuenta (${a.toFixed(1)} s)`);
  await toca('#secReloj'); bien(await js(`!document.getElementById('secCaja').hidden && document.getElementById('secPausa').textContent === 'Pausar el reloj' && /Lleva \\d+ de 5 min/.test(document.getElementById('secCaja').textContent)`), 'al tocarlo se abre su menú, con el tiempo escrito'); await cabe('el menú del reloj'); await sinSolapes('el menú del reloj'); await captura(`reloj_${medida}`);
  await toca('#secPausa'); const b = (await g())[0]; await esperar(2200); const d = (await g())[0], t = await js(`({ t: document.querySelector('#secPausa b').textContent, l: document.getElementById('secReloj').title })`); bien(Math.abs(b - d) < 0.01 && /Seguir/.test(t.t) && /pausa/.test(t.l), `en pausa no cuenta y lo dice (${t.t})`);
  await toca('#secPausa'); await esperar(2200); bien((await g())[0] > d + 1, 'al reanudar sigue desde donde iba');
  await toca('#secSig'); let e = await est(); bien(e.i === 1 && e.pos === 1, 'el menú pasa al paso siguiente'); await toca('#secReloj'); await toca('#secAnt'); e = await est(); bien(e.i === 0, 'y vuelve al anterior');
  await toca('#secReloj'); bien(!(await js(`!!document.querySelector('.sec-nota')`)), 'la nota no se muestra sola'); await toca('#secNotaB'); bien(await js(`!!document.querySelector('.sec-nota')`), 'se muestra solo si se pide'); await cabe('con la nota'); await tecla('Escape');
  await toca('#secReloj'); await js(`document.querySelector('#secCaja .interr').click()`); await esperar(150); e = await est(); bien(e.chip === '' && await js(`document.querySelector('.sec-linea').hidden`), 'los minutos se pueden esconder de la sala'); await js(`document.querySelector('#secCaja .interr').click()`); await tecla('Escape');
  // no suena, no avisa ni avanza al cumplirse el tiempo
  await js(`(() => { const s = JSON.parse(localStorage.getItem('em3d-secuencia')); const k = s.activa; window.__k = k; })()`); const n = await js(`document.querySelectorAll('.aviso:not([hidden])').length`); await js(`(() => { const D = Date.now; let x = 0; Date.now = () => D() + x; window.__salta = (s) => { x += s * 1000; }; })()`); for (let i = 0; i < 9; i++) { await js(`window.__salta(80)`); await esperar(1100); }
  e = await est(); bien(e.i === 0 && Number.parseInt(e.chip, 10) >= 5 && await js(`document.querySelectorAll('.aviso:not([hidden])').length`) <= n && await js(`document.querySelector('.sec-linea > span').style.width`) === '100%', `cumplido el tiempo no avanza ni avisa: solo sigue contando («${e.chip}»)`); await cabe('pasado el tiempo');
};

/* ---------- la ventana para el docente, en otra pantalla ---------- */
PARTES.ventana = async ({ js, ir, bien, darFicha, clic, toca, esperar, cel }) => {
  await ir('enlace-ionico'); await darFicha('enlace-ionico', 45); await toca('#secReloj'); const hay = await js(`[...document.querySelectorAll('#secCaja .cl-op')].some((b) => /Ventana para el docente/.test(b.textContent))`);
  if (cel) { bien(!hay, 'en un celular no se ofrece'); return; }
  await clic('#secCaja .cl-op', 'Ventana para el docente', { pausa: 700 }); const lee = () => js(`(() => { const w = __em3d.secuencia.ventana; return w ? { t: w.document.body.innerText.replace(/\\s+/g, ' '), n: w.document.querySelectorAll('button').length, c: w.document.documentElement.scrollWidth <= w.innerWidth + 1 } : null; })()`);
  let v = await lee(); const l = deFicha('enlace-ionico', 45); bien(!!v && v.t.includes(l[0].nota.slice(0, 40)) && /Sigue: Explorar/.test(v.t) && v.n === 3, `muestra la nota y lo que viene: ${v ? v.t.slice(0, 120) : 'no se abrió'}`); if (!v) return;
  await js(`__em3d.secuencia.ventana.document.querySelectorAll('button')[2].click()`); await esperar(900); v = await lee(); const e = await js(`__em3d.secuencia.estado().i`); bien(e === 1 && v.t.includes(l[1].nota.slice(0, 40)), 'desde ella se pasa al paso siguiente, y su nota cambia');
  await js(`__em3d.secuencia.ventana.document.querySelectorAll('button')[1].click()`); await esperar(200); bien(!(await js(`__em3d.secuencia.estado().anda`)) && /pausa/.test((await lee()).t), 'y se pausa el reloj'); await js(`(__em3d.ponerDocente(false), 1)`); await esperar(300); bien(await js(`!__em3d.secuencia.ventana`), 'al salir del Modo docente se cierra');
};

/* ---------- armar la propia ---------- */
PARTES.armar = async ({ js, ir, bien, est, abre, abierta, toca, tecla, esperar, sinSolapes, cabe, guardada, escribe, recargar, clic, medida, captura, foco }) => {
  await ir('enlace-ionico'); await clic('#btnClase'); await clic('#claseCaja .cl-op', 'Secuencia de clase'); bien(await abierta(), 'se abre desde Clase'); await cabe('vacía'); await sinSolapes('vacía'); await captura(`armar-vacia_${medida}`);
  bien(await guardada() === null, 'abrir no guarda nada');
  await tecla('Escape'); await js(`(__em3d.ganchos.momento ? __em3d.ganchos.momento(2) : 0, __em3d.camera.position.multiplyScalar(0.8), __em3d.controls.update(), __em3d.vista.movida = true, 1)`); await esperar(900); await abre();
  await toca('#secAhora'); bien((await js(`document.querySelectorAll('.sec-p').length`)) === 1 && (await guardada())?.[0].e?.startsWith('e1.'), 'agrega lo que se ve, con su vista exacta');
  await escribe('#secCual', 'atomo/armar', 'change'); await toca('#secOtra'); await escribe('#secCual', 'circuitos/casa', 'change'); await toca('#secOtra'); let l = await guardada(); bien(l.length === 3 && l[1].s[0] === 'atomo' && l[2].s[1] === 'casa', 'agrega otras secciones');
  await cabe('con tres pasos'); await sinSolapes('con tres pasos');
  await js(`document.querySelectorAll('.sec-p')[2].querySelector('[data-que="sube"]').click()`); await esperar(150); l = await guardada(); const f = await js(`(() => { const e = document.activeElement; return [e.dataset.que, e.closest('li')?.dataset.i]; })()`); bien(l[1].s[0] === 'circuitos' && f[0] === 'sube' && f[1] === '1', `subir lo cambia de lugar y el foco lo sigue (${f})`);
  await js(`(() => { const p = document.querySelectorAll('.sec-p')[1], m = p.querySelector('input[type="number"]'), t = p.querySelector('input[type="text"]'), n = p.querySelector('textarea'), s = p.querySelector('select'), v = (e, x, k = 'input') => { e.value = x; e.dispatchEvent(new Event(k, { bubbles: true })); }; p.querySelector('details').open = true; v(m, '25'); v(t, '<b>Casa</b>'); v(n, 'Traer una ampolleta'); v(s, '2', 'change'); })()`); await esperar(650); l = await guardada(); bien(l[1].min === 25 && l[1].t === '<b>Casa</b>' && l[1].nota === 'Traer una ampolleta' && l[1].tipo === 2, `título, minutos, etapa y nota se guardan solos (${Q(l[1])})`); await cabe('con la nota abierta');
  bien(/3 pasos · 45 min/.test(await js(`document.querySelector('.sec-total').textContent`)), `suma los minutos: ${await js(`document.querySelector('.sec-total').textContent`)}`);
  await js(`document.querySelectorAll('.sec-p')[0].querySelector('[data-que="quita"]').click()`); await esperar(150); const q = (await guardada()).length; await toca('#secDeshacer'); bien(q === 2 && (await guardada()).length === 3 && (await guardada())[0].s[0] === 'enlace', `quitar se puede deshacer (${q})`);
  await js(`(() => { const t = document.getElementById('secTitulo'); t.value = 'Clase del jueves'; t.dispatchEvent(new Event('input')); })()`); await tecla('Escape'); bien(!(await abierta()) && (await js(`JSON.parse(localStorage.getItem('em3d-preset')).preset.ficha.titulo`)) === 'Clase del jueves', 'cerrar enseguida no pierde el último cambio');
  await recargar(); await ir('enlace-ionico'); await abre(); bien((await js(`document.querySelectorAll('.sec-p').length`)) === 3 && (await js(`document.getElementById('secTitulo').value`)) === 'Clase del jueves', 'sigue ahí al volver a abrir la app');
  await captura(`armar_${medida}`); await toca('#secDar', 0, 1200); let e = await est(); bien(e.docente && e.id === 'preset' && e.i === 0 && e.sec === 'enlace-ionico', 'se da en el Modo docente'); bien(!(await js(`document.getElementById('docTitulo').innerHTML`)).includes('<b>Casa'), 'un título con signos no se vuelve código');
  await js(`(__em3d.pasoRuta(1), 1)`); await esperar(700); e = await est(); bien(e.sec === 'circuitos-casa' && e.i === 1 && (await js(`document.getElementById('docTitulo').textContent`)).includes('<b>Casa</b>'), 'el paso 2 lleva a su sección y muestra su título'); await cabe('el paso 2'); await sinSolapes('el paso 2');
  await js(`(__em3d.secuencia.agregar(), 1)`); await esperar(200); bien((await guardada()).length === 4, 'desde «⋯» se agrega la vista a la clase'); e = await est(); bien(e.gasto.length === 4 && e.i === 1, 'y la clase que se está dando sigue en su paso');
};

/* ---------- seguir otro día, y una ficha como punto de partida ---------- */
PARTES.seguir = async ({ js, ir, bien, est, darFicha, toca, tecla, esperar, recargar, guardada, abierta, cabe, sinSolapes }) => {
  await ir('enlace-ionico'); await darFicha('enlace-ionico', 45); await js(`(__em3d.pasoRuta(1), 1)`); await esperar(500); await js(`(__em3d.pasoRuta(1), 1)`); await esperar(1500);
  await recargar(); let e = await est(); bien(e.docente && e.i === 2 && e.pos === 2 && e.id === 'ficha' && !e.anda, `si la app se recarga en plena clase, vuelve al paso 3 con el reloj en pausa (${Q(e)})`); await sinSolapes('al volver');
  await js(`(__em3d.ponerDocente(false), 1)`); await esperar(200); await recargar(); e = await est(); bien(!e.docente && e.chip === null, 'si se salió del Modo docente, al volver no hay clase andando');
  await ir('reacciones'); await js(`(__em3d.alternarDocente(document.getElementById('btnMas')), 1)`); await esperar(300); const t = await js(`(document.querySelector('.ec-seguir') || {}).textContent || ''`); bien(/paso 3 de 5/.test(t), `«Elegir la clase» ofrece seguirla: ${t}`); await cabe('elegir la clase'); await toca('.ec-seguir', 0, 900); e = await est(); bien(e.i === 2 && e.anda && e.sec === 'enlace-ionico' && e.m === deFicha('enlace-ionico', 45)[2].m - 1, 'y vuelve a su paso'); await js(`(__em3d.ponerDocente(false), 1)`); await esperar(200);
  // cambiarla antes de darla
  await js(`(__em3d.paraDocentes.abrir(document.getElementById('btnMas')), 1)`); await esperar(250); await js(`document.querySelectorAll('#fichaDocente details').forEach((d) => { d.open = true; })`); await toca('.fd-cambiar'); bien(await abierta() && (await js(`document.querySelectorAll('.sec-p').length`)) === 5 && await guardada() === null, '«Cambiarla antes» muestra los cinco pasos sin guardar nada'); await cabe('la clase de la ficha'); await sinSolapes('la clase de la ficha');
  await toca('#secMia'); bien((await guardada())?.length === 5, 'se guarda como propia'); await tecla('Escape');
  await js(`(__em3d.secuencia.abrir(null, { ficha: { clave: 'reacciones', dur: 90 } }), 1)`); await esperar(250); await toca('#secMia'); const p = await js(`document.getElementById('secMia').textContent`); bien(/Reemplazar/.test(p) && (await guardada())[0].s[0] === 'enlace', `reemplazar la propia pide un segundo toque: ${p}`); await cabe('la pregunta'); await toca('#secMia'); bien((await guardada())[0].s[0] === 'reacciones', 'y con el segundo, la cambia'); await tecla('Escape');
};

/* ---------- con lo demás: Interrogar, Compartir, buscador, atajos de una letra ---------- */
PARTES.convive = async ({ js, ir, bien, est, tecla, esperar, darFicha, toca, recargar, abierta, sinSolapes }) => {
  await ir('enlace-ionico'); await darFicha('enlace-ionico', 45); await tecla('i'); bien((await est()).itr && (await est()).anda, 'interrogar en plena clase no detiene el reloj'); await sinSolapes('interrogando'); await js(`(__em3d.pasoRuta(1), 1)`); await esperar(600); let e = await est(); bien(e.i === 1 && e.itr === !!deFicha('enlace-ionico', 45)[1].itr, 'al cambiar de paso, los nombres quedan como dice el paso');
  if (e.itr) { await tecla('i'); }
  await tecla('q', { espera: 500 }); bien(await js(`!!document.querySelector('.dlg:not([hidden])')`), 'Compartir se abre en plena clase'); await tecla('Escape'); e = await est(); bien(e.i === 1 && e.docente, 'y al cerrarlo la clase sigue');
  await js(`(__em3d.irModo('circuitos', 'casa'), 1)`); await esperar(500); e = await est(); bien(e.i === 1 && e.chip !== null, 'mirar otra sección no pierde el paso'); await js(`(__em3d.pasoRuta(1), 1)`); await esperar(700); e = await est(); bien(e.i === 2 && e.sec === 'enlace-ionico', 'y el siguiente vuelve a la clase');
  await js(`(__em3d.ponerDocente(false), 1)`); await esperar(200);
  await js(`(__em3d.abrirBuscador ? __em3d.abrirBuscador() : document.getElementById('btnBuscar').click(), 1)`); await esperar(300); await js(`(() => { const i = document.activeElement; i.value = 'temporizador'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`); await esperar(350); const op = await js(`(document.querySelector('.bus-op') || {}).textContent || ''`); await tecla('Enter', { espera: 400 }); bien(/Secuencia de clase/.test(op) && await abierta(), `el buscador la encuentra: ${op.slice(0, 60)}`); await tecla('Escape');
  await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, teclas: 'no' }))`); await recargar(); await ir('enlace-ionico'); await darFicha('enlace-ionico', 45); await tecla('i'); bien(!(await est()).itr, 'con los atajos de una letra apagados, la I no hace nada'); await tecla('PageDown', { espera: 500 }); await tecla('PageDown', { espera: 500 }); bien((await est()).i === 1, 'y Av Pág sigue sirviendo');
};

/* ---------- lectura cómoda y calma ---------- */
PARTES.lectura = async ({ js, ir, bien, recargar, darFicha, toca, cabe, sinSolapes, esperar, tecla, est, abre }) => {
  for (const [n, a] of [['Atkinson', { lectura: 'espacio' }], ['letra grande', { lectura: 'grande' }], ['calma', { calma: true }]]) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, ...${Q(a)} }))`); await recargar(); await ir('estequiometria-limitante'); await darFicha('estequiometria-limitante', 90);
    await cabe(`${n}, en la sala`); await sinSolapes(`${n}, en la sala`); await toca('#secReloj'); await cabe(`${n}, el menú`); await sinSolapes(`${n}, el menú`); await tecla('Escape'); await js(`(__em3d.pasoRuta(1), 1)`); await esperar(700); bien((await est()).i === 1, `${n}: cambia de paso`);
    await js(`(__em3d.ponerDocente(false), 1)`); await esperar(150); await js(`(__em3d.secuencia.abrir(null, { ficha: { clave: 'enlace-ionico', dur: 45 } }), 1)`); await esperar(300); await js(`document.querySelectorAll('.sec-mas')[1].open = true`); await cabe(`${n}, el armador`); await sinSolapes(`${n}, el armador`); await tecla('Escape');
  }
  void abre;
};

/* ---------- los 6 temas ---------- */
PARTES.temas = async ({ js, ir, bien, recargar, darFicha, toca, esperar, tecla }) => {
  for (const t of TEMAS) {
    await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: '${t}' }))`); await recargar(); await ir('enlace-ionico'); await darFicha('enlace-ionico', 45); await toca('#secReloj'); await toca('#secNotaB'); await esperar(250); const a = await js(JS_CONTRASTE); await tecla('Escape'); await js(`(__em3d.ponerDocente(false), 1)`);
    await js(`(__em3d.secuencia.abrir(null, { ficha: { clave: 'enlace-ionico', dur: 45 } }), 1)`); await esperar(300); await js(`document.querySelectorAll('.sec-mas')[1].open = true`); await esperar(200); const b = await js(JS_CONTRASTE); await tecla('Escape');
    bien(!a.mal.length && !b.mal.length && a.n > 6 && b.n > 30, `${t}: ${a.n + b.n} textos, el peor con ${Math.min(a.peor, b.peor)} a 1${a.mal.length + b.mal.length ? `: ${[...a.mal, ...b.mal].join(' · ')}` : ''}`);
  }
};

/* ---------- las 24 fichas, 45 y 90 minutos ---------- */
PARTES.todas = async ({ js, bien, est, esperar }) => {
  const mal = []; let n = 0;
  for (const k of Object.keys(FICHAS)) for (const dur of [45, 90]) {
    const l = deFicha(k, dur); await js(`(__em3d.secuencia.dar('ficha:${k}:${dur}'), 1)`); await esperar(500);
    for (let i = 0; i < 5; i++) {
      if (i) { await js(`(__em3d.pasoRuta(1), 1)`); await esperar(260); } n++; const e = await est();
      if (e.sec !== k || e.i !== i || e.pos !== i || !e.anda || !(e.m === l[i].m - 1 || (e.m === -1 && l[i].m === 1)) || !e.chip.includes(`${l[i].min}`) || e.itr !== !!l[i].itr) mal.push(`${k} ${dur}, paso ${i + 1}: ${Q({ sec: e.sec, i: e.i, m: e.m, chip: e.chip, itr: e.itr })}, se esperaba ${l[i].m - 1}`);
    }
  }
  bien(!mal.length, `las 24 fichas en 45 y 90 min: ${n} pasos en su sección, su momento y con sus minutos${mal.length ? `: ${mal.slice(0, 8).join(' || ')} (${mal.length})` : ''}`); await js(`(__em3d.ponerDocente(false), 1)`);
};

/* ---------- en papel ---------- */
PARTES.papel = async ({ js, c, ir, bien, esperar, tecla }) => {
  const carpeta = path.resolve('verificacion', 'secuencia-clase'); fs.mkdirSync(carpeta, { recursive: true }); await js(`(() => { window.__pide = 0; window.print = () => { window.__pide++; }; })()`);
  await ir('enlace-ionico');
  for (const [k, dur] of [['enlace-ionico', 45], ['estequiometria-limitante', 90]]) {
    await js(`(__em3d.secuencia.abrir(null, { ficha: { clave: '${k}', dur: ${dur} } }), 1)`); await esperar(300); await js(`[...document.querySelectorAll('#secuencia .dlg-pie .btn')].find((b) => b.textContent === 'Imprimir').click()`); await esperar(500);
    const v = await js(`({ f: document.querySelectorAll('#hojaImprimir .hs tr').length, q: document.querySelectorAll('#hojaImprimir .hs-q svg').length })`), { data } = await c.enviar('Page.printToPDF', { preferCSSPageSize: true, printBackground: false }), b = Buffer.from(data, 'base64'), hojas = (b.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
    fs.writeFileSync(path.join(carpeta, `hoja-${k}-${dur}.pdf`), b); await esperar(200); bien(v.f === 5 && v.q === 1 && hojas === 1, `${k}, ${dur} min: cinco pasos y un código (es una sola escena), en ${hojas} hoja(s)`); bien(!(await js(`!!document.getElementById('hojaImprimir')`)), 'la hoja se retira sola'); await tecla('Escape');
  }
  bien(await js(`window.__pide`) === 2, 'cada una pidió imprimir una vez');
};

/* ---------- memoria ---------- */
PARTES.memoria = async ({ js, ir, esperar, bien, c }) => {
  const medir = async () => { for (let i = 0; i < 3; i++) { await c.enviar('HeapProfiler.collectGarbage'); await esperar(300); } const m = await js(`({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures })`), d = await c.enviar('Memory.getDOMCounters'); return { ...m, n: d.nodes, o: d.jsEventListeners }; };
  await ir('tabla-tabla3d'); await esperar(1500); // una escena quieta: lo que cambie es de la ventana
  const abre = (n) => js(`(async () => { for (let i = 0; i < ${n}; i++) { __em3d.secuencia.abrir(null, { ficha: { clave: 'enlace-ionico', dur: 45 } }); await new Promise(requestAnimationFrame); document.querySelector('#secuencia .dlg-x').click(); } })()`);
  const m = []; await abre(20); for (let i = 0; i < 4; i++) { m.push(await medir()); if (i < 3) await abre(30); } const sube = (l, k) => l.at(-1)[k] - Math.min(...l.slice(0, -1).map((x) => x[k]));
  bien(sube(m.slice(1), 'g') <= 0 && sube(m.slice(1), 't') <= 0 && sube(m, 'n') < 500 && sube(m, 'o') < 70 && !m.every((x, i) => !i || x.n > m[i - 1].n + 40), `90 veces abrir y cerrar el armador no se acumulan (nodos ${m.map((x) => x.n).join(' → ')}; oyentes ${m.map((x) => x.o).join(' → ')}; texturas ${m.map((x) => x.t).join(' → ')})`);
  const clase = (n) => js(`(async () => { const p = (t) => new Promise((k) => setTimeout(k, t)); for (let i = 0; i < ${n}; i++) { __em3d.secuencia.dar('ficha:enlace-ionico:45'); await p(300); for (let j = 0; j < 4; j++) { __em3d.pasoRuta(1); await p(250); } __em3d.ponerDocente(false); await p(200); } __em3d.irModo('enlace', 'ionico'); await p(900); })()`);
  const k = []; await clase(3); for (let i = 0; i < 3; i++) { k.push(await medir()); if (i < 2) await clase(4); }
  bien(sube(k.slice(1), 'g') <= 0 && sube(k.slice(1), 't') <= 0 && sube(k, 'n') < 200 && sube(k, 'o') < 20, `8 clases completas no se acumulan (nodos ${k.map((x) => x.n).join(' → ')}; oyentes ${k.map((x) => x.o).join(' → ')}; geometrías ${k.map((x) => x.g).join(' → ')}; texturas ${k.map((x) => x.t).join(' → ')})`);
};

PARTES.sonda = async ({ js, ir, est, darFicha, tecla, log }) => {
  for (const [k, dur, hasta] of [['estequiometria-limitante', 90, 1], ['enlace-ionico', 45, 5]]) {
    await ir(k); await darFicha(k, dur); for (let i = 0; i < hasta - 1; i++) { await js(`(__em3d.pasoRuta(1), 1)`); await h_(700); }
    for (const key of hasta > 1 ? ['PageUp', 'PageUp', 'PageUp', 'PageUp'] : ['PageDown', 'PageDown', 'PageDown', 'PageDown', 'PageDown']) { await tecla(key, { espera: 350 }); const e = await est(); log(`${k} ${key}: pos ${e.pos} m ${e.m} fija ${await js('__em3d.clase.fija()')} foco ${await js('document.activeElement.id || document.activeElement.className')} aviso ${await js(`[...document.querySelectorAll('.aviso')].map((x) => x.textContent).join('|')`)} dlg ${await js(`(document.querySelector('.dlg:not([hidden])') || {}).id`)}`); }
    await js(`(__em3d.ponerDocente(false), 1)`);
  }
};
const h_ = (t) => new Promise((k) => setTimeout(k, t));

PARTES.capturas = async ({ js, ir, recargar, darFicha, esperar, captura, medida, toca, cel }) => {
  await ir('enlace-ionico'); await esperar(900); await darFicha('enlace-ionico', 45); await js(`(__em3d.pasoRuta(1), 1)`); await esperar(1500); if (!cel) await toca('#secReloj'); await esperar(300); await captura(`sala_${medida}`); await js(`(__em3d.ponerDocente(false), 1)`);
  await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: 'noche' }))`); await recargar(); await ir('enlace-ionico'); await esperar(900); await js(`(__em3d.secuencia.abrir(null, { ficha: { clave: 'enlace-ionico', dur: 45 } }), 1)`); await esperar(500); await captura(`armador_${medida}`);
};
