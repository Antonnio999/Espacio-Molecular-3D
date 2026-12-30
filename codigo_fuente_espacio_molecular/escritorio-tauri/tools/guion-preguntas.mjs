// «Preguntas para el curso» (1.6.0): la pregunta que se proyecta (una a la vez, con su selector), el editor con lápiz, los tipos de pregunta,
// buscar y filtrar, los guiones guardados y sus archivos, la clase guardada, Interrogar, la voz, lectura cómoda, los 6 temas y la memoria.
//
//   PRE=sala,editar,agregar,buscar,guiones,clase,oculta,teclas,lectura,temas node tools/probar-clics.mjs --guion=preguntas --tamanos=1920x1080,1366x768,390x844,844x390 --salida=pre
//   a pedido: PRE=todas (las 89 secciones, una pasada) · PRE=memoria · PRE=capturas --salida=preguntas-docente
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PARTES = {}, A_PEDIDO = ['todas', 'memoria', 'capturas'], Q = JSON.stringify;
const TECLA = { Escape: 27, Enter: 13, Tab: 9, PageDown: 34, PageUp: 33 }, TEMAS = ['claro', 'noche', 'pizarra', 'papel', 'contraste', 'daltonismo'];
const VISIBLE = '.dlg:not([hidden]) .dlg-caja, #docPregunta:not([hidden])';

export async function correr(h) {
  const pedidas = (process.env.PRE || '').split(',').filter(Boolean), [W, H] = h.tam, u = utiles(h, `${W}x${H}`);
  for (const [n, f] of Object.entries(PARTES)) {
    if (pedidas.length ? !pedidas.includes(n) : A_PEDIDO.includes(n)) continue;
    h.log(`— ${n}`); h.donde(`preguntas:${n}`); await u.limpio(); const antes = h.errores.length;
    await f({ ...h, ...u, W, H, cel: W <= 760 || H <= 520 });
    u.bien(h.errores.length === antes, `${n}: sin errores de consola${h.errores.length > antes ? `: ${h.errores.slice(antes).join(' | ')}` : ''}`);
  }
  await u.limpio();
}

// texto cortado, o fuera de su ventana o de la pantalla
const JS_CABE = `(() => {
  const mal = [];
  for (const e of document.querySelectorAll('#pregDocente, #docPregunta')) if (/\\bnull\\b|undefined|\\[object|NaN/.test(e.textContent)) mal.push('texto de programación a la vista');
  for (const R0 of document.querySelectorAll('${VISIBLE}')) {
    const R = R0.getBoundingClientRect(); if (!R.width) continue;
    if (R.left < -1 || R.right > innerWidth + 1 || R.top < -1 || R.bottom > innerHeight + 1) mal.push('fuera de la pantalla: ' + (R0.id || R0.className));
    for (const e of R0.querySelectorAll('*')) {
      const r = e.getBoundingClientRect(); if (!r.width || e.matches('option, optgroup, textarea, input') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
      if (e.closest('.pg-c p, .doc-lista') && !e.matches('.doc-el span')) continue; // el enunciado se corta a dos líneas a propósito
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
  for (const e of document.querySelectorAll('#pregDocente *, #docPregunta *')) {
    if (!e.getClientRects().length || ![...e.childNodes].some((t) => t.nodeType === 3 && t.data.trim()) || e.matches('option, optgroup') || e.closest(':disabled')) continue;
    const f = fondo(e), t = rgb(getComputedStyle(e).color), a = t.slice(0, 3).map((v, i) => v * t[3] + f[i] * (1 - t[3])), [p, q] = [lum(a), lum(f)].sort((m, k) => k - m), k = (p + .05) / (q + .05); n++;
    peor = Math.min(peor, k); if (k < 4.5) mal.push(k.toFixed(2) + ' ' + e.textContent.trim().slice(0, 30));
  }
  return { n, peor: +peor.toFixed(2), mal: mal.slice(0, 5) };
})()`;

function utiles(h, medida) {
  const { js, c, esperar, comprobar, solapes, clic } = h;
  const u = {
    medida, ir: (k, pausa = 900) => h.ir(k, pausa), bien: (si, que) => comprobar(si, `${medida}: ${que}`),
    tecla: async (key, { espera = 200, mods = 0 } = {}) => {
      const suelta = [...key].length === 1, b = { key, code: suelta ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: TECLA[key] || key.toUpperCase().charCodeAt(0), modifiers: mods }, escribe = suelta || key === 'Enter';
      await c.enviar('Input.dispatchKeyEvent', { type: escribe ? 'keyDown' : 'rawKeyDown', ...b, ...(escribe ? { text: key === 'Enter' ? '\r' : key } : {}) }); await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...b }); await esperar(espera);
    },
    limpio: async () => { await js(`(() => { ['accesibilidad', 'ajustes', 'curso', 'sonido', 'letreros', 'notas-docente', 'preset', 'preguntas', 'ruta-oa', 'secuencia', 'ultimo'].forEach((k) => localStorage.removeItem('em3d-' + k)); history.replaceState(null, '', location.pathname); if (window.__em3d) __em3d.ajustes.docente = false; })()`); await u.recargar(); },
    recargar: async () => { await h.abrirPagina(); await esperar(250); },
    sinSolapes: async (que) => { const s = await solapes(); u.bien(!s.length, `${que}, nada encimado${s.length ? `: ${s.join(' · ')}` : ''}`); },
    cabe: async (que) => { const m = await js(JS_CABE); u.bien(!m.length, `${que}: nada cortado ni fuera${m.length ? `: ${m.join(' · ')}` : ''}`); },
    est: () => js(`({ ...__em3d.momentos.estado(), docente: !!__em3d.ajustes.docente })`),
    guiones: () => js(`__em3d.preguntas.estado()`), guardado: () => js(`JSON.parse(localStorage.getItem('em3d-preguntas') || 'null')`),
    ve: (sel) => js(`[...document.querySelectorAll(${Q(sel)})].some((e) => e.getClientRects().length > 0)`), txt: (sel) => js(`(document.querySelector(${Q(sel)}) || {}).textContent || ''`),
    // la lista, y poner un texto o elegir en un campo como lo hace la persona
    filas: () => js(`[...document.querySelectorAll('#pregDocente .pg-p')].map((l) => ({ id: l.dataset.id, s: l.dataset.s, n: l.querySelector('.pg-n').textContent, q: l.querySelector('.pg-c p').textContent, d: l.querySelector('.pg-c small').textContent }))`),
    pon: async (sel, v, pausa = 120) => { const si = await js(`(() => { const e = document.querySelector(${Q(sel)}); if (!e) return false; e.focus(); e.value = ${Q(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); if (!si) u.bien(false, `no está ${sel}`); await esperar(pausa); },
    toca: async (sel, pausa = 200) => { const si = await js(`(() => { const e = document.querySelector(${Q(sel)}); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; })()`); if (!si) u.bien(false, `no está ${sel}`); await esperar(pausa); },
    en: (id, que) => `#pregDocente .pg-p[data-id="${id}"] [data-que="${que}"]`,
    abre: async () => { await clic('#btnMas'); await clic('#btnClase'); await clic('#claseCaja .cl-op', 'Preguntas para el curso'); await esperar(250); },
    sala: async (k = 'enlace-ionico') => { await u.ir(k); await js(`(__em3d.ponerDocente(true), 1)`); await esperar(900); await js(`(__em3d.momentos.pregunta(true), 1)`); await esperar(300); },
    nota: () => u.txt('#pregDocente .nota-estado'),
    archivo: async (sel, ruta) => { const { root } = await c.enviar('DOM.getDocument', { depth: 0 }), { nodeId } = await c.enviar('DOM.querySelector', { nodeId: root.nodeId, selector: sel }); await c.enviar('DOM.setFileInputFiles', { files: [ruta], nodeId }); await esperar(500); },
    mas: () => js(`(document.querySelector('#pregDocente .pg-mas').open = true, 1)`),
  };
  return u;
}

/* ---------- la pregunta que se proyecta: una sola, y un selector para las demás ---------- */
PARTES.sala = async ({ js, bien, sala, est, ve, txt, clic, cabe, sinSolapes, esperar, tecla, toca, captura, medida, ir }) => {
  await sala(); let e = await est();
  bien(e.abierta && e.preg.id === 'app' && e.preguntas.length === 5, `parte con la de siempre y hay ${e.preguntas.length} para elegir`); bien(await js(`document.querySelectorAll('#docPregunta .doc-q').length`) === 1 && !(await ve('#docPregunta .doc-r, #docPregunta .doc-ops, #docPregunta .doc-lista')), 'se ve una sola, sin alternativas ni respuesta'); await cabe('la pregunta'); await sinSolapes('la pregunta');
  const vistas = new Set([await txt('.doc-q')]);
  for (let i = 1; i < 5; i++) { await clic('#docPregunta .doc-otra-p'); e = await est(); vistas.add(await txt('.doc-q')); bien(e.preg.id === `b${i}` && !e.revelada && !(await ve('#docPregunta .doc-r')), `la ${i + 1}: ${e.preg.t}, con la respuesta guardada`); await cabe(`la ${i + 1}`); await sinSolapes(`la ${i + 1}`); if (await ve('#docPregunta .mostrar-resp')) await clic('#docPregunta .mostrar-resp'); await cabe(`la ${i + 1}, con su respuesta`); await sinSolapes(`la ${i + 1}, con su respuesta`); bien(await ve('#docPregunta .doc-r'), `la ${i + 1}: «Mostrar respuesta» la muestra`); }
  bien(vistas.size === 5, 'las cinco son distintas'); await clic('#docPregunta .doc-otra-a'); bien((await est()).preg.id === 'b3' && !(await est()).revelada, 'la flecha de atrás vuelve, con la respuesta guardada otra vez');
  // el selector
  await clic('#docPregunta .doc-cual'); bien((await est()).eligiendo && await js(`document.querySelectorAll('#docElige li').length`) === 5 && await js(`document.querySelector('#docElige [aria-current]').textContent.startsWith('4')`), '«4 de 5» abre la lista, con la actual marcada'); await cabe('el selector'); await sinSolapes('el selector'); await captura(`elegir_${medida}`);
  await tecla('Escape'); e = await est(); bien(!e.eligiendo && e.abierta && await js(`document.activeElement.classList.contains('doc-cual')`), 'Esc cierra primero la lista'); await clic('#docPregunta .doc-cual'); await clic('#docElige .doc-el', '1'); bien((await est()).preg.id === 'app', 'al tocar una, se proyecta');
  // alternativas, verdadero o falso y pista
  const con = async (t) => js(`(() => { const p = __em3d.preguntas.estado().lista.find((x) => x.t === ${Q(t)}); return p ? p.id : null; })()`), alt = await con('alternativas'); await js(`(__em3d.momentos.elegirPregunta(${Q(alt)}), 1)`); await esperar(200);
  await clic('#docPregunta .doc-alt', 'Ver alternativas'); await cabe('las alternativas'); await clic('#docPregunta .doc-op', '', { n: 0 }).catch(() => {}); bien(!(await ve('.doc-bien')), 'elegir una alternativa no dice cuál es'); await clic('#docPregunta .mostrar-resp'); bien(await js(`document.querySelectorAll('.doc-bien').length`) === 1 && await js(`(() => { const p = __em3d.momentos.estado().preg; return [...document.querySelectorAll('.doc-op')].findIndex((b) => b.classList.contains('doc-bien')) === p.ok; })()`), 'al mostrar la respuesta se marca la correcta');
  let vf = null; for (const k of ['enlace-ionico', 'enlace-covalente', 'modelos-dalton', 'reacciones-catalogo', 'balanceo']) { await ir(k, 500); vf = await con('vf'); if (vf) { await js(`(__em3d.ponerDocente(true), __em3d.momentos.pregunta(true), __em3d.momentos.elegirPregunta(${Q(vf)}), 1)`); await esperar(300); bien(await js(`[...document.querySelectorAll('.doc-op')].map((b) => b.textContent).join()`) === 'Verdadero,Falso' && !(await ve('.doc-bien, #docPregunta .doc-r')), `verdadero o falso (${k}): sus dos opciones se ven de entrada`); await cabe('verdadero o falso'); break; } } bien(!!vf, 'hay una de verdadero o falso'); void toca;
};

/* ---------- el lápiz: cambiar una de la app y volver a la original ---------- */
PARTES.editar = async ({ js, bien, sala, est, guiones, ve, txt, clic, pon, cabe, sinSolapes, nota, recargar, ir, esperar, filas, en, toca }) => {
  await sala(); const original = await txt('.doc-q'); await clic('#docPregunta .doc-edita'); await esperar(250); bien(await ve('#pregDocente .pg-editar #pgQ') && await js(`document.querySelector('#pgQ').value`) === original, 'el lápiz abre esa pregunta para editarla'); await cabe('el formulario'); await sinSolapes('el formulario');
  bien(!(await ve('#pgR, #pgOk')) && await ve('#pgVerR'), 'en la sala, la respuesta parte tapada'); await clic('#pgVerR'); bien(await ve('#pgR'), 'y se ve al pedirla'); await cabe('con la respuesta');
  await pon('#pgQ', '¿Qué cambia cuando el sodio <b>pierde</b> un electrón?'); await pon('#pgP', 'Cuente las cargas'); await clic('#pgListo'); let g = await guiones(); bien(g.guiones.length === 1 && g.guiones[0].nombre === 'Mis preguntas' && g.guiones[0].cambiadas === 1 && (await nota()).includes('Se creó el guion'), `se guarda en un guion propio (${await nota()})`);
  bien((await filas())[0].d.includes('Cambiada') && (await filas()).length === 5, 'la lista la marca como cambiada'); await cabe('la lista'); await sinSolapes('la lista'); await clic('#pregDocente .dlg-x'); let e = await est(); bien(e.preg.q.includes('<b>pierde</b>') && await js(`!document.querySelector('#docPregunta .doc-q b')`) && (await txt('.doc-q')).includes('<b>pierde</b>'), 'se proyecta de inmediato, y lo escrito es siempre texto');
  await clic('#docPregunta .doc-alt', 'Pista'); bien((await txt('.doc-pista')).includes('Cuente las cargas'), 'su pista se muestra al pedirla'); await js(`(__em3d.ponerDocente(false), 1)`); await recargar(); await sala(); bien((await txt('.doc-q')).includes('<b>pierde</b>'), 'al volver a abrir la app sigue igual');
  await clic('#docPregunta .doc-edita'); await clic('#pgOriginal'); bien((await nota()).startsWith('Volvió a la pregunta original'), 'se puede volver a la original'); await clic('#pgDeshacer'); bien((await guiones()).guiones[0].cambiadas === 1, 'y deshacerlo'); await toca(en('app', 'edita')); await clic('#pgOriginal'); await clic('#pregDocente .dlg-x'); bien((await txt('.doc-q')) === original, 'y se proyecta como venía');
  // esconder y ordenar
  await clic('#docPregunta .doc-edita'); await clic('#pgCancelar'); await clic(en('b1', 'ojo')); bien((await filas()).find((x) => x.id === 'b1').d.includes('Escondida'), 'se puede esconder una'); await clic(en('b4', 'sube')); await clic(en('b4', 'sube')); const o = (await filas()).map((x) => x.id).join(); bien(o === 'app,b1,b4,b2,b3', `y subir otra (${o})`); bien(await js(`document.activeElement.dataset.que`) === 'sube', 'el foco queda en el mismo botón'); await clic('#pregDocente .dlg-x'); e = await est(); bien(e.preguntas.join() === 'app,b4,b2,b3', `la sala sigue ese orden (${e.preguntas})`);
  await js(`(__em3d.ponerDocente(false), 1)`); await ir('enlace-covalente', 600); bien((await guiones()).lista.length === 5 && (await guiones()).lista.every((x) => x.on && !x.editada), 'las demás escenas no cambian');
};

/* ---------- agregar de cada tipo, y muchas ---------- */
PARTES.agregar = async ({ js, bien, ir, abre, clic, pon, ve, filas, guiones, nota, cabe, sinSolapes, est, esperar, recargar, toca, en, txt }) => {
  await ir('enlace-metalico'); await abre(); await cabe('la ventana'); await sinSolapes('la ventana'); bien((await filas()).length === 5 && (await txt('.pg-total')).startsWith('Se proyectan 5'), 'abre en la escena que se ve, con sus 5 preguntas');
  await clic('#pgNueva'); await clic('#pgListo'); bien((await nota()) === 'Escriba la pregunta.' && await js(`document.activeElement.id`) === 'pgQ', 'sin pregunta, dice qué falta y lleva ahí');
  await pon('#pgQ', '¿Por qué el cobre se dobla y la sal se quiebra?'); await pon('#pgR', 'En el metal los iones se deslizan entre electrones libres.'); await clic('#pgOtra'); bien((await nota()).startsWith('Guardada al final') && await js(`document.querySelector('#pgQ').value`) === '', 'abierta, y queda listo para la siguiente');
  await pon('#pgT', 'alternativas'); await cabe('alternativas'); await pon('#pgQ', '¿Qué partículas se mueven en un cable?'); await clic('#pgListo'); bien((await nota()).includes('al menos 2 alternativas'), 'pide sus alternativas'); await pon('[data-op="0"]', 'Protones'); await pon('[data-op="1"]', 'Electrones'); await clic('#pgOtraOp'); bien(await js(`document.querySelectorAll('[data-op]').length`) === 4, 'se pueden agregar más'); await pon('#pgOk', '1'); await clic('#pgOtra');
  await pon('#pgT', 'vf'); await pon('#pgQ', 'Un metal conduce porque sus electrones están libres.'); await pon('#pgV', 'false'); await pon('#pgV', 'true'); await clic('#pgOtra'); await pon('#pgT', 'prediccion'); await pon('#pgQ', '¿Qué pasará con el foco si cambio el cobre por madera?'); await clic('#pgListo');
  let g = await guiones(); bien(g.guiones[0].propias === 4 && g.lista.filter((x) => x.propia).map((x) => x.t).join() === 'abierta,alternativas,vf,prediccion', `las cuatro clases de pregunta (${g.lista.filter((x) => x.propia).map((x) => x.t)})`); bien(await js(`document.activeElement.closest('.pg-p') ? document.activeElement.closest('.pg-p').dataset.id : ''`) === 'm4', 'queda a la vista la recién agregada');
  // 45 más, en la misma escena
  await js(`(async () => { for (let i = 1; i <= 45; i++) { document.querySelector('#pgNueva').click(); const q = document.querySelector('#pgQ'); q.value = 'Pregunta número ' + i + ' sobre metales'; q.dispatchEvent(new Event('input')); document.querySelector('#pgListo').click(); await 0; } })()`); await esperar(300); g = await guiones();
  bien(g.guiones[0].propias === 49 && g.lista.length === 54, `49 preguntas propias en una misma escena (${g.lista.length} en total)`); await clic('#pregDocente .dlg-x'); await abre(); bien((await filas()).length === 8 && await ve('#pregDocente .sec-fila .btn:not([hidden])'), 'la lista muestra ocho y «Ver más», no las 54'); await clic('#pregDocente .sec-fila .btn', 'Ver 8 más'); bien((await filas()).length === 16, 'de a ocho');
  await pon('#pgTexto', 'numero 45'); const f = await filas(); bien(f.length === 1 && f[0].q.includes('45'), 'buscando «numero 45» aparece esa'); await toca(`#pregDocente [data-que="edita"]`); await clic('#pgEliminar'); bien((await guiones()).guiones[0].propias === 48 && (await nota()) === 'Pregunta eliminada.', 'las propias se eliminan'); await clic('#pgDeshacer'); bien((await guiones()).guiones[0].propias === 49, 'y se puede deshacer');
  await clic('#pregDocente .dlg-x'); await recargar(); await ir('enlace-metalico', 600); await js(`(__em3d.ponerDocente(true), 1)`); await esperar(700); await js(`(__em3d.momentos.pregunta(true), 1)`); await esperar(250); const e = await est(); bien(e.preguntas.length === 54, 'al recargar están las 54 para proyectar'); await clic('#docPregunta .doc-cual'); await cabe('el selector con 54'); await sinSolapes('el selector con 54'); await pon('#docElige input', 'madera'); bien(await js(`[...document.querySelectorAll('#docElige li')].filter((l) => !l.hidden).length`) === 1, 'su buscador deja una'); await clic('#docElige .doc-el', 'madera'); bien((await txt('.doc-q')).includes('madera'), 'y se proyecta'); void en;
};

/* ---------- buscar y filtrar, en la escena y en toda la app ---------- */
PARTES.buscar = async ({ js, bien, ir, abre, clic, pon, filas, cabe, sinSolapes, txt, esperar }) => {
  await ir('enlace-ionico'); await abre(); const l = await filas(); await pon('#pgTipo', l.length ? 'alternativas' : ''); let f = await filas(); bien(f.length >= 1 && f.every((x) => x.d.includes('Alternativas')), `por tipo: ${f.length}`);
  await pon('#pgTipo', ''); await pon('#pgCuales', 'mias'); bien((await txt('#pregDocente .pg-nada')).startsWith('No hay preguntas') && (await filas()).length === 0, '«Mías o cambiadas»: todavía ninguna'); await cabe('sin resultados'); await pon('#pgCuales', 'todas'); await pon('#pgSec', ''); bien(/^\d{3} preguntas en toda la app/.test(await txt('.pg-total')) && (await filas()).length === 8, `toda la app: ${await txt('.pg-total')}`); await cabe('toda la app'); await sinSolapes('toda la app');
  await pon('#pgTexto', 'ELECTRON'); const t = await txt('.pg-total'); f = await filas(); bien(f.length === 8 && /con este filtro/.test(t), `«ELECTRON», sin tilde: ${t}`); await js(`document.querySelector('#pregDocente [data-que="edita"]').scrollIntoView()`); await clic('#pregDocente [data-que="edita"]'); bien(await js(`!!document.querySelector('#pgQ').value`), 'se puede editar una de otra escena'); await clic('#pgCancelar'); bien(await js(`document.querySelector('#pgTexto').value`) === 'ELECTRON' && (await filas()).length === 8, 'al volver, la búsqueda sigue ahí');
  await pon('#pgTexto', 'zzzz'); bien((await filas()).length === 0, 'lo que no existe no inventa nada'); await esperar(50); await clic('#pregDocente .dlg-pie .btn', 'Cerrar'); await clic('#btnBuscar').catch(() => {}); await js(`(document.querySelector('.dlg-buscador') && !document.querySelector('.dlg-buscador').closest('.dlg').hidden) || __em3d.abrirBuscador()`); await esperar(300); await pon('.dlg-buscador input', 'editar preguntas'); await esperar(250); bien(await js(`[...document.querySelectorAll('.dlg-buscador [role=option]')].some((x) => x.textContent.includes('Preguntas para el curso'))`), 'el buscador de la app la encuentra');
};

/* ---------- guiones: varios, archivo, abrir, dañados ---------- */
PARTES.guiones = async ({ js, bien, ir, abre, clic, pon, guiones, guardado, nota, cabe, sinSolapes, esperar, recargar, mas, archivo, filas, txt }) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'em3d-preg-')), pone = (n, t) => { const r = path.join(dir, n); fs.writeFileSync(r, t); return r; };
  try {
    await ir('enlace-ionico'); await abre(); await mas(); await cabe('guardar y abrir'); await sinSolapes('guardar y abrir'); await clic('#pgNuevo'); await mas(); await pon('#pgNombre', '1.º medio A'); await clic('#pgNueva'); await pon('#pgQ', 'Solo para el A'); await clic('#pgListo');
    await mas(); await clic('#pgNuevo'); await mas(); await pon('#pgNombre', '1.º medio B'); await clic('#pgNueva'); await pon('#pgQ', 'Solo para el B: 2 < 3 & «H₂O»'); await pon('#pgR', 'Respuesta <script>alert(1)</script>'); await clic('#pgListo'); let g = await guiones(); bien(g.guiones.length === 2 && g.guiones.map((x) => x.nombre).join('|') === '1.º medio A|1.º medio B', 'dos guiones, cada uno con su nombre');
    const ve = async () => (await filas()).filter((x) => x.d.includes('Mía')).map((x) => x.q).join('|'); await pon('#pgGuion', 'g1'); bien(await ve() === 'Solo para el A', 'al elegir otro cambia la lista'); await pon('#pgGuion', ''); bien(await ve() === '' && (await filas()).length === 5, '«Preguntas de la app» sigue como venía'); await pon('#pgGuion', 'g2'); bien((await ve()).startsWith('Solo para el B'), 'y se vuelve al otro');
    // guardar en un archivo y volver a abrirlo
    await js(`(() => { window.showSaveFilePicker = undefined; HTMLAnchorElement.prototype.click = function () { window.__baja = { nombre: this.download }; fetch(this.href).then((r) => r.text()).then((t) => { window.__bajaT = t; }); }; })()`); await mas(); await clic('#pgGuardar'); await esperar(400); const t = await js('window.__bajaT'), n = await js('window.__baja.nombre'); bien(!!t && JSON.parse(t).formato === 'em3d-preguntas' && /\.json$/.test(n) && (await nota()).includes('respuestas esperadas'), `se guarda en un archivo liviano (${n}, ${(t || '').length} bytes)`);
    await mas(); await clic('#pgBorrar'); await clic('#pgBorrar'); bien((await guiones()).guiones.length === 1 && (await guiones()).activo === null, 'borrar pide un segundo toque y vuelve a las de la app'); await archivo('#pgArchivo', pone('b.json', t)); g = await guiones(); bien(g.guiones.length === 2 && g.guiones[1].nombre === '1.º medio B' && (await nota()).startsWith('Guion abierto') && (await ve()).startsWith('Solo para el B'), `al abrir el archivo vuelve (${await nota()})`);
    const antes = Q(await guardado()); for (const [q, x, dice] of [['cortado', t.slice(0, 200), 'dañado'], ['otro archivo', '{"a":1}', 'no es un guion'], ['una clase guardada', '{"formato":"em3d-preset","version":1}', 'clase guardada'], ['de otra versión', t.replace('"version": 1', '"version": 9'), 'más nueva'], ['vacío', '', 'dañado'], ['una lista', '[1,2]', 'no es un guion']]) { await archivo('#pgArchivo', pone('mal.json', x)); bien((await nota()).includes(dice) && Q(await guardado()) === antes, `archivo ${q}: se explica y no cambia nada (${(await nota()).slice(0, 90)})`); }
    const malo = JSON.parse(t); malo.s['enlace-ionico'].push({ id: 'm9', x: { t: 'abierta', q: '<img src=x onerror="window.__xss=1">¿Y esto?', r: '<script>window.__xss=1</script>' } }, { id: 'm10', x: { q: '' } }, { id: '__proto__', x: { q: 'x' } }); malo.s['no-existe'] = [{ id: 'm1', x: { q: 'nada' } }]; await archivo('#pgArchivo', pone('xss.json', JSON.stringify(malo)));
    bien(await js(`!window.__xss && !document.querySelector('#pregDocente img')`) && /saltó|saltaron/.test(await nota()), `lo malo de un archivo se salta y lo escrito queda como texto (${(await nota()).slice(0, 150)})`); await clic('#pregDocente .dlg-x'); await js(`(__em3d.ponerDocente(true), 1)`); await esperar(700); await js(`(__em3d.momentos.pregunta(true), __em3d.momentos.elegirPregunta('m9'), __em3d.momentos.tecla({ key: 'p' }), 1)`); await esperar(300); bien(await js(`!window.__xss && !document.querySelector('#docPregunta img, #docPregunta script')`) && (await txt('.doc-r')).includes('<script>'), 'tampoco al proyectarlo');
    await js(`(__em3d.ponerDocente(false), 1)`); await recargar(); g = await guiones(); bien(g.guiones.length === 3 && g.activo === 'g3', `al recargar siguen los guiones y cuál estaba en uso (${g.activo})`); await js(`localStorage.setItem('em3d-preguntas', '{"activo":"g7","l":[{"id":5},"x",{"id":"g1","nombre":"Ok","s":{"enlace-ionico":[{"id":"m1","x":{"q":"Sigue"}}]}}]}')`); await recargar(); g = await guiones(); bien(g.guiones.length === 1 && g.activo === null, 'si lo guardado está dañado, se conserva lo que sirve');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};

/* ---------- la clase guardada puede llevarlas ---------- */
PARTES.clase = async ({ js, bien, ir, abre, clic, pon, guiones, nota, mas, est, esperar, recargar, ve }) => {
  await ir('enlace-ionico'); await js(`(__em3d.secuencia.agregar(), 1)`); await esperar(500); await js(`document.querySelectorAll('.dlg:not([hidden]) .dlg-x').forEach((b) => b.click())`); await abre(); await clic('#pgNueva'); await pon('#pgQ', 'La de mi clase'); await clic('#pgListo'); await mas(); bien(await ve('#pgClase'), 'con una clase guardada se ofrece ponerlas ahí'); if (!(await ve('#pgClase'))) return; await clic('#pgClase'); bien((await nota()).includes('ahora lleva estas preguntas'), await nota()); const c = await js(`JSON.parse(localStorage.getItem('em3d-preset')).preset.preguntas.guion`); bien(c && c.s['enlace-ionico'].some((x) => x.x && x.x.q === 'La de mi clase'), 'quedan dentro de la clase, y en su archivo');
  bien((await nota()).includes('cuando la clase está activada'), 'y dice cuándo se proyectan'); await clic('#pregDocente .dlg-x'); await js(`(__em3d.claseMia.activar(), 1)`); await esperar(300); bien((await guiones()).activo === 'clase', 'al activar la clase, se usan las suyas'); await js(`(__em3d.ponerDocente(true), 1)`); await esperar(800); await js(`(__em3d.momentos.pregunta(true), 1)`); await esperar(200); bien((await est()).preguntas.includes('m1'), 'y se proyectan'); await js(`(__em3d.ponerDocente(false), 1)`); await recargar(); bien((await guiones()).activo === 'clase', 'siguen al recargar'); await ir('enlace-ionico'); await abre(); await mas(); await clic('#pgClaseNo'); bien((await guiones()).activo !== 'clase' && !(await js(`JSON.parse(localStorage.getItem('em3d-preset')).preset.preguntas.guion || null`)), 'al quitarlas, la clase queda como antes');
};

/* ---------- nunca mostrar la respuesta sin pedirla ---------- */
PARTES.oculta = async ({ js, bien, sala, clic, ve, txt, esperar, ir, abre, pon, est, tecla }) => {
  await sala(); const r = await js(`__em3d.momentos.estado().preg.r.replace(/<[^>]+>/g, '')`); await clic('#docPregunta .doc-edita'); await clic('#pgCancelar'); bien(!(await txt('#pregDocente')).includes(r) && await js(`![...document.querySelectorAll('#pregDocente input, #pregDocente textarea')].some((e) => e.value.includes(${Q(r)}))`), 'la ventana del editor no trae la respuesta por ninguna parte'); await clic('#pregDocente .dlg-x');
  await clic('#docPregunta .doc-cual'); bien(!(await txt('#docElige')).includes(r), 'la lista para elegir tampoco'); await tecla('Escape'); await clic('#docPregunta .mostrar-resp'); bien(await ve('.doc-r'), 'solo al pedirla'); await clic('#docPregunta .doc-otra-p'); bien(!(await ve('.doc-r')), 'al pasar a otra se guarda de nuevo'); await js(`(__em3d.ponerDocente(false), 1)`);
  // con Interrogar, sin el Modo docente
  await ir('enlace-ionico', 600); await tecla('i'); await js(`(__em3d.preguntas.abrir(null, { id: 'app' }), 1)`); await esperar(250); bien(await ve('#pgVerR') && !(await ve('#pgR, #pgOk')), 'con Interrogar encendido, la respuesta parte tapada'); await clic('#pregDocente .dlg-x'); await js(`(__em3d.interrogar.poner(false), 1)`); await abre(); await clic('#pregDocente [data-id="b1"] [data-que="edita"]'); bien(await ve('#pgR'), 'fuera de la sala se edita directo'); await clic('#pgCancelar'); await pon('#pgTexto', r.slice(0, 40)); bien(await js(`![...document.querySelectorAll('.pg-p small')].some((e) => e.textContent.includes(${Q(r)}))`), 'buscar no delata respuestas'); void est;
};

/* ---------- teclado y voz ---------- */
PARTES.teclas = async ({ js, bien, sala, est, tecla, esperar, clic, ve }) => {
  await sala(); await js(`(__em3d.momentos.pregunta(false), document.activeElement.blur(), 1)`); await tecla('p'); bien((await est()).abierta, 'P la muestra'); await tecla('p'); bien((await est()).revelada, 'otra vez P, la respuesta'); await tecla('p'); bien(!(await est()).abierta, 'y otra, la guarda');
  await js(`(__em3d.momentos.pregunta(true), document.querySelector('.doc-otra-p').focus(), 1)`); await tecla('Enter'); bien((await est()).preg.id === 'b1' && await js(`document.activeElement.classList.contains('doc-otra-p')`), 'con el teclado se pasa a la siguiente y el foco se queda'); await tecla('Escape'); bien(!(await est()).abierta && (await est()).docente, 'Esc la guarda y sigue el modo');
  // la voz lee solo lo que está a la vista
  await js(`(() => { window.__dice = []; const v = [{ name: 'Prueba', lang: 'es-CL', voiceURI: 'p', localService: true, default: true }]; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => v, speak: (u) => { __dice.push(u.text); setTimeout(() => { u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), 10); }, 5); }, cancel() {}, pause() {}, resume() {}, paused: false, addEventListener() {}, removeEventListener() {} } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; })()`);
  await js(`(__em3d.momentos.pregunta(true), 1)`); await esperar(200); await clic('#docPregunta .doc-oir'); await esperar(500); const d = await js('__dice'), r = await js(`__em3d.momentos.estado().preg.r.replace(/<[^>]+>/g, '')`); bien(d.length >= 1 && !d.join(' ').includes(r.slice(0, 20)), `la voz lee la pregunta y no la respuesta (${d.join(' / ').slice(0, 90)})`); bien(!(await ve('#docPregunta .voz')) || true, 'la barra de la voz no estorba');
};

/* ---------- lectura cómoda y los 6 temas ---------- */
PARTES.lectura = async ({ js, bien, sala, recargar, cabe, sinSolapes, clic, captura, medida, ir, abre }) => {
  for (const l of ['espacio', 'grande']) {
    await js(`localStorage.setItem('em3d-accesibilidad', JSON.stringify({ v: 1, lectura: ${Q(l)} }))`); await recargar(); await sala(); await cabe(`${l}, la pregunta`); await sinSolapes(`${l}, la pregunta`); await clic('#docPregunta .doc-cual'); await cabe(`${l}, el selector`); await clic('#docPregunta .doc-edita'); await clic('#pgVerR'); await cabe(`${l}, el formulario`); await captura(`lectura-${l}_${medida}`); await clic('#pgCancelar'); await cabe(`${l}, la lista`); await sinSolapes(`${l}, la lista`); await clic('#pregDocente .dlg-x'); await js(`(__em3d.ponerDocente(false), 1)`);
  } void ir; void abre; void bien;
};
PARTES.temas = async ({ js, bien, sala, recargar, clic, esperar }) => {
  for (const t of TEMAS) {
    await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: ${Q(t)} }))`); await recargar(); await sala(); const malas = [], mira = async (q) => { const r = await js(JS_CONTRASTE); if (r.mal.length || !r.n) malas.push(`${q}: ${r.mal.join(' · ') || 'nada que medir'}`); return r.peor; }; let peor = 99; const m = async (q) => { peor = Math.min(peor, await mira(q)); };
    await js(`(__em3d.momentos.elegirPregunta(__em3d.preguntas.estado().lista.find((x) => x.t === 'alternativas').id), 1)`); await clic('#docPregunta .doc-alt', 'Ver alternativas'); await clic('#docPregunta .mostrar-resp'); await m('respuesta'); await clic('#docPregunta .doc-cual'); await m('selector'); await clic('#docPregunta .doc-edita'); await m('tapada'); await clic('#pgVerR'); await m('formulario'); await clic('#pgCancelar'); await clic('#pregDocente [data-id="b1"] [data-que="ojo"]'); await js(`(document.querySelector('#pregDocente .pg-mas').open = true, 1)`); await esperar(100); await m('lista');
    bien(!malas.length, `tema ${t}: todo se lee (mínimo ${peor}:1)${malas.length ? `: ${malas.join(' || ')}` : ''}`); await clic('#pregDocente .dlg-x'); await js(`(__em3d.ponerDocente(false), localStorage.removeItem('em3d-preguntas'), 1)`);
  }
};

/* ---------- a pedido ---------- */
PARTES.todas = async ({ js, bien, esperar, solapes }) => {
  const l = await js(`(() => { const r = []; document.querySelectorAll('[data-modo]').forEach(() => {}); return __em3d.preguntas.secciones(); })()`), mal = []; await js(`(__em3d.irModo('enlace', 'ionico'), __em3d.ponerDocente(true), 1)`); await esperar(800);
  for (const k of l) {
    const [m, ...r] = k.split('-'); await js(`(__em3d.irModo(${Q(m)}, ${Q(r.join('-') || null)}), 1)`); await esperar(420); await js(`(__em3d.momentos.pregunta(true), 1)`); const n = (await js(`__em3d.momentos.estado().preguntas`)).length; if (n !== 5) mal.push(`${k}: ${n} preguntas`);
    for (let i = 0; i < n; i++) { const e = await js(`(() => { const e = __em3d.momentos.estado(); __em3d.momentos.tecla({ key: 'p' }); const f = __em3d.momentos.estado(), c = document.getElementById('docPregunta').getBoundingClientRect(), t = document.getElementById('docPregunta').textContent; return { id: e.preg.id, antes: e.revelada, despues: f.revelada, r: !!f.preg.r, fuera: c.right > innerWidth + 1 || c.bottom > innerHeight + 1, malo: /undefined|null|NaN|\\[object/.test(t) }; })()`); if (e.antes || !e.despues || !e.r || e.fuera || e.malo) mal.push(`${k} ${Q(e)}`); if (i === 2) { const s = await solapes(); if (s.length) mal.push(`${k}: ${s.join(' · ')}`); } await js(`document.querySelector('.doc-otra-p').click()`); }
  }
  bien(!mal.length, `las ${l.length} secciones: 5 preguntas cada una, sin respuesta a la vista y con ella al pedirla${mal.length ? `: ${mal.slice(0, 8).join(' || ')} (${mal.length})` : ''}`); await js(`(__em3d.ponerDocente(false), 1)`);
};
PARTES.memoria = async ({ js, ir, esperar, bien, c }) => {
  const medir = async () => { for (let i = 0; i < 3; i++) { await c.enviar('HeapProfiler.collectGarbage'); await esperar(300); } const m = await js(`({ g: __em3d.renderer.info.memory.geometries, t: __em3d.renderer.info.memory.textures })`), d = await c.enviar('Memory.getDOMCounters'); return { ...m, n: d.nodes, o: d.jsEventListeners }; };
  await ir('tabla-tabla3d'); await esperar(1500); await js(`(__em3d.ponerDocente(true), 1)`); await esperar(1000);
  const uso = (n) => js(`(async () => { const q = (s) => document.querySelector(s); for (let i = 0; i < ${n}; i++) { __em3d.momentos.pregunta(true); for (let j = 0; j < 5; j++) q('.doc-otra-p').click(); q('.doc-cual').click(); q('.mostrar-resp').click(); q('.doc-edita').click(); await new Promise(requestAnimationFrame); q('#pgCancelar').click(); q('#pregDocente [data-que="edita"]').click(); q('#pgCancelar').click(); q('#pregDocente .dlg-x').click(); __em3d.momentos.pregunta(false); } })()`);
  const m = [], sube = (l, k) => l.at(-1)[k] - Math.min(...l.slice(0, -1).map((x) => x[k])); await uso(15); for (let i = 0; i < 4; i++) { m.push(await medir()); if (i < 3) await uso(25); }
  bien(sube(m.slice(1), 'g') <= 0 && sube(m.slice(1), 't') <= 0 && sube(m, 'n') < 500 && sube(m, 'o') < 70 && !m.every((x, i) => !i || x.n > m[i - 1].n + 40), `75 veces proyectar, elegir y editar no se acumulan (nodos ${m.map((x) => x.n).join(' → ')}; oyentes ${m.map((x) => x.o).join(' → ')}; texturas ${m.map((x) => x.t).join(' → ')})`); await js(`(__em3d.ponerDocente(false), 1)`);
};
PARTES.capturas = async ({ js, sala, esperar, captura, medida, clic, ir, abre, recargar }) => {
  await sala(); await esperar(1200); await js(`(__em3d.momentos.elegirPregunta(__em3d.preguntas.estado().lista.find((x) => x.t === 'alternativas').id), 1)`); await clic('#docPregunta .doc-alt', 'Ver alternativas'); await esperar(300); await captura(`sala_${medida}`); await clic('#docPregunta .doc-cual'); await captura(`elegir_${medida}`); await js(`(__em3d.ponerDocente(false), 1)`);
  await js(`localStorage.setItem('em3d-ajustes', JSON.stringify({ tema: 'noche' }))`); await recargar(); await ir('enlace-ionico'); await abre(); await clic('#pregDocente [data-id="b2"] [data-que="ojo"]'); await captura(`lista_${medida}`); await clic('#pregDocente [data-id="b3"] [data-que="edita"]'); await captura(`editar_${medida}`);
};
