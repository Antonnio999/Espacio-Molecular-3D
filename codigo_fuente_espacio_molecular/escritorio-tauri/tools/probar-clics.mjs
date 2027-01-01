// Prueba con clics REALES (Input.dispatchMouseEvent) en Edge sin pantalla: no abre ventanas ni usa el mouse del PC.
// element.click() funciona aunque el botón esté tapado o se vuelva a insertar en cada cuadro; un clic de verdad, no.
//
//   node tools/probar-clics.mjs                          (antes: node ../tools/build.mjs)
//        recorre las 93 secciones y pulsa cada control de la barra de abajo, de la zona de arriba, del tablero y, con el
//        recuadro izquierdo abierto, los de adentro
//   node tools/probar-clics.mjs --zonas=panel            (solo barra, tablero o panel; separadas por comas)
//   node tools/probar-clics.mjs --solo=reacciones,libre --tamanos=1366x768,844x390,390x844
//   node tools/probar-clics.mjs --parte=1/3 --puerto=9341 --salida=p1   un tercio del recorrido (para repartirlo en copias)
//   node tools/probar-clics.mjs --guion=r1 --salida=r1   corre guion-r1.mjs con estas mismas herramientas
//
// Informe y capturas en verificacion\<salida>\ (fuera de git). Sale con código 1 si algo falla.
import fs from 'node:fs';
import path from 'node:path';
import { esperar } from './cdp.mjs';
import { abrirEdge, SECCIONES, JS_SOLAPES, parteDe } from './edge.mjs';

const AQUI = path.resolve(import.meta.dirname, '..');            // escritorio-tauri
const FUENTE = path.resolve(AQUI, '..');                         // codigo_fuente_espacio_molecular
const arg = (n, d) => { const a = process.argv.find(x => x.startsWith(`--${n}=`)); return a ? a.slice(n.length + 3) : d; };
const GUION = arg('guion', '');
const SOLO = arg('solo', '');
const SALIDA = path.join(AQUI, 'verificacion', arg('salida', GUION || 'clics'));
const SUELTO = path.resolve(FUENTE, arg('archivo', 'dist/Espacio_Molecular_3D.html'));
const TAMANOS = arg('tamanos', '1366x768').split(',').map((t) => t.split('x').map(Number));

fs.mkdirSync(SALIDA, { recursive: true });
const informe = [];
let fallas = 0;
const log = (s) => { console.log(s); informe.push(s); };
const falla = (s) => { fallas++; log(`FALLA: ${s}`); };
const comprobar = (ok, s) => { if (ok) log(`  ✓ ${s}`); else falla(s); return !!ok; };

const nav = await abrirEdge({ aqui: AQUI, pagina: SUELTO, url: arg('url', ''), puerto: Number(arg('puerto', '9337')), prefijo: 'clics' });
const { c, errores, tam, ir, terminar } = nav;
const js = (codigo) => c.eval(codigo);
const Q = (x) => JSON.stringify(x);

/* ---------- mouse de verdad ---------- */
const raton = (type, x, y, extra = {}) => c.enviar('Input.dispatchMouseEvent', { type, x, y, ...extra });
async function clicEn(x, y) {
  await raton('mouseMoved', x, y);
  await raton('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 });
  await esperar(40); // en esta espera aparecen los botones que se sacan y se vuelven a poner
  await raton('mouseReleased', x, y, { button: 'left', buttons: 0, clickCount: 1 });
}
async function arrastrar(de, a, { pasos = 12, pausa = 500 } = {}) {
  await raton('mouseMoved', ...de);
  await raton('mousePressed', ...de, { button: 'left', buttons: 1, clickCount: 1 });
  for (let i = 1; i <= pasos; i++) {
    await raton('mouseMoved', de[0] + (a[0] - de[0]) * i / pasos, de[1] + (a[1] - de[1]) * i / pasos, { button: 'left', buttons: 1 });
    await esperar(30);
  }
  await raton('mouseReleased', ...a, { button: 'left', buttons: 0, clickCount: 1 });
  await esperar(pausa);
}
// el puntero a la orilla izquierda: ningún cartel queda "con el mouse encima"
const mouseFuera = async () => raton('mouseMoved', 2, Math.round(await js('innerHeight / 2')));

// busca un control visible (por texto exacto, luego por parte del texto), lo marca y dice si algo lo tapa
let marca = 0;
async function punto(selector, texto = '', n = 0) {
  return js(`(()=>{
    if (!window.__clics) { window.__clics = []; addEventListener('click', (e) => { const m = e.target.closest && e.target.closest('[data-prueba]'); if (m) window.__clics.push(m.dataset.prueba); }, true); }
    const nombre = (e) => (e.textContent || '').replace(/\\s+/g, ' ').trim();
    const q = ${Q(texto)};
    // en Ajustes se ve una categoría a la vez: si lo que se busca está en otra, primero se elige su pestaña
    if (document.querySelector('#ajustes:not([hidden])')) { const T = [...document.querySelectorAll(${Q(selector)})].filter((e) => e.closest('.aj-grupo') && (!q || nombre(e).includes(q) || e.getAttribute('aria-label') === q)), a = T.find((e) => nombre(e) === q) || T[0]; if (a && a.closest('.aj-grupo').hidden) document.querySelector('.aj-t[aria-controls="' + a.closest('.aj-grupo').id + '"]').click(); }
    const L = [...document.querySelectorAll(${Q(selector)})].filter(e => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden');
    let c = L;
    if (q) { c = L.filter(e => nombre(e) === q || e.getAttribute('aria-label') === q); if (!c.length) c = L.filter(e => nombre(e).includes(q)); }
    const e = c[${n}];
    if (!e) return null;
    if (e.closest('.panel-cuerpo, .linea, .dock, .ecuacion, .pd-cuerpo, .tablero, #menu, .ayuda-caja, #portada, .ventanita, #barra')) e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const arriba = document.elementFromPoint(x, y);
    const libre = !!arriba && (arriba === e || e.contains(arriba));
    const id = String(${++marca});
    e.dataset.prueba = id;
    return { x, y, libre, id, texto: nombre(e) || e.title || e.className,
      tapa: libre || !arriba ? (arriba ? '' : 'nada (fuera de la pantalla)') : (arriba.id || arriba.closest('[id]')?.id || arriba.className || arriba.tagName).toString() };
  })()`);
}
// Lo que vive en una ventanita cerrada («Más», las secciones del título, «Capas») se busca como lo haría la persona:
// primero un clic en el botón que la abre
const abridor = (selector, texto) => js(`(()=>{
  const nombre = (e) => (e.textContent || '').replace(/\\s+/g, ' ').trim(), q = ${Q(texto)};
  const L = [...document.querySelectorAll(${Q(selector)})].filter((e) => !q || nombre(e).includes(q) || (e.getAttribute('aria-label') || '').includes(q));
  if (!L.length || L.some((e) => e.getBoundingClientRect().width > 0)) return null;
  const v = L[0].closest('.ventanita[hidden]');
  return !v ? null : v.id === 'masCaja' ? '#btnMas' : v.id === 'secciones' ? '#btnSecciones' : v.matches('.capas-caja') ? '.capas-b' : null;
})()`);
/** Clic de verdad en el centro de un control. Devuelve true solo si el control recibió el clic. */
async function clic(selector, texto = '', { n = 0, pausa = 400 } = {}) {
  const nombre = `${selector}${texto ? ` “${texto}”` : ''}${n ? ` [${n}]` : ''}`;
  const abre = await abridor(selector, texto);
  if (abre) await clic(abre, '', { pausa: 200 });
  const p = await punto(selector, texto, n);
  if (!p) { falla(`no está a la vista: ${nombre}`); return false; }
  if (!p.libre) { falla(`TAPADO: ${nombre} (encima está ${p.tapa})`); return false; }
  await clicEn(p.x, p.y);
  await esperar(pausa);
  const llego = await js(`window.__clics.includes(${Q(p.id)})`);
  if (!llego) falla(`sin respuesta: el clic no llegó a ${nombre}`);
  return llego;
}

/* ---------- estados de la vista ---------- */
const clasesPanel = () => js(`(()=>{const p=document.getElementById('panel'); return p.classList.contains('oculto') ? 'oculto' : p.classList.contains('plegado') ? 'plegado' : 'abierto';})()`);
async function panel(estado) {
  let ahora = await clasesPanel();
  if (ahora === estado) return;
  if (estado === 'plegado' && await js('__em3d.compacto()')) estado = 'oculto'; // en el celular «Leer» es una hoja: abierta o cerrada
  if (ahora === estado) return;
  if (estado === 'oculto') await clic('#btnOcultar');
  else {
    if (ahora === 'oculto') { await clic('#btnVolver'); ahora = await clasesPanel(); }
    if (ahora !== estado) await clic('#btnPanel');
  }
  if ((await clasesPanel()) !== estado) falla(`el recuadro no quedó ${estado}`);
}
async function girar(grados) {
  for (let i = 0; i < 20 && await js('!!__em3d.viajando'); i++) await esperar(100); // abrir el recuadro mueve la cámara: se gira cuando ya llegó
  await js(`(()=>{const a=__em3d, v=a.camera.position.clone().sub(a.controls.target); v.applyAxisAngle(a.camera.up.clone().set(0,1,0), ${grados} * Math.PI / 180); a.camera.position.copy(a.controls.target).add(v); a.controls.update(); a.despertar(600);})()`);
  await esperar(500);
}
const captura = (nombre) => c.captura(path.join(SALIDA, `${nombre}.png`));
const solapes = () => js(JS_SOLAPES);
// ¿el botón del menú está a la vista y sin nada encima?
const menuLibre = () => js(`(()=>{const b=document.getElementById('btnMenu'), r=b.getBoundingClientRect(); const e=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !!e && (e===b || b.contains(e));})()`);

// Modo docente: entrar o salir, y abrir ahí los controles de la sección (los de «⋯»)
const docente = nav.docente;
const controlesSala = async (si = true) => { await js(`(()=>{const m=__em3d.momentos; if ((m.estado().muestra==='controles')!==${!!si}) m.ver('controles');})()`); await esperar(350); };

export const herramientas = {
  docente, controlesSala,
  c, js, esperar, log, falla, comprobar, clic, clicEn, punto, arrastrar, mouseFuera, panel, girar, captura, solapes, menuLibre, ir, tam,
  errores, silencio: nav.silencio, donde: nav.donde, abrirPagina: nav.abrirPagina,
};

/* ---------- recorrido: cada control de arriba y de abajo en cada sección ---------- */
// Nombre de un control. En los botones de acción es solo su rótulo: el nombre accesible lleva también el estado («Golpe: en
// marcha…») y cambiaba entre que se anotaba y se volvía a buscar.
const NOMBRE = `((e) => { const ba = e.querySelector('.ba-txt'); return ((ba && ba.textContent) || e.getAttribute('aria-label') || e.textContent || e.title || e.className || '').replace(/\\s+/g, ' ').trim().slice(0, 60); })`;
// lo que muestra el propio botón: si cambia, el clic sirvió aunque la escena se esté moviendo sola
const ESTADO = `((e) => [e.dataset.estado, e.getAttribute('aria-pressed'), e.getAttribute('aria-expanded'), e.disabled, e.value, e.textContent].join('|'))`;
const ZONAS = {
  barra: '#barra button, #barra input[type=range], #barra input[type=checkbox], #arribaCentro button, #btnFigura',
  tablero: '.tablero button',
  // sin los tres botones que abren, achican u ocultan el recuadro (los prueba el guion «recuadro»)
  panel: '#panel button:not(#btnPanel):not(#btnOcultar):not(#btnSecciones)',
};
const PEDIDAS = arg('zonas', 'barra,tablero,panel').split(',');
const listar = (CONTROLES) => js(`(()=>{
  const nombre = ${NOMBRE};
  const vistos = {};
  return [...document.querySelectorAll(${Q(CONTROLES)})]
    .filter(e => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.disabled)
    .map((e) => { const t = nombre(e); const k = t; vistos[k] = (vistos[k] || 0) + 1;
      return { t, n: vistos[k] - 1,
        // apretar la opción ya elegida no cambia nada: no se cuenta
        elegido: (e.classList.contains('segb') && e.getAttribute('aria-pressed') === 'true') || e.getAttribute('aria-selected') === 'true',
        dudoso: e.classList.contains('linea-f') || !!e.closest('details:not([open])') }; });
})()`);
// el mismo filtro que listar(), para volver a encontrar el n-ésimo control con ese nombre
async function clicControl(t, n, CONTROLES) {
  const p = await js(`(()=>{
    if (!window.__clics) { window.__clics = []; addEventListener('click', (e) => { const m = e.target.closest && e.target.closest('[data-prueba]'); if (m) window.__clics.push(m.dataset.prueba); }, true); }
    const nombre = ${NOMBRE};
    const e = [...document.querySelectorAll(${Q(CONTROLES)})].filter(e => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.disabled && nombre(e) === ${Q(t)})[${n}];
    if (!e) return null;
    for (let d = e.closest('details:not([open])'); d; d = e.closest('details:not([open])')) d.open = true; // en una lista cerrada: se abre antes, como haría la persona
    if (e.closest('.linea, .tablero, .dock, .ecuacion, #panel')) e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, a = document.elementFromPoint(x, y);
    const id = String(${++marca}); e.dataset.prueba = id;
    return { x, y, id, antes: ${ESTADO}(e), libre: !!a && (a === e || e.contains(a)), tapa: a ? (a.id || a.closest('[id]')?.id || a.className || a.tagName).toString() : 'nada' };
  })()`);
  if (!p) return null;
  if (!p.libre) return { falla: `TAPADO por ${p.tapa}` };
  await clicEn(p.x, p.y);
  await esperar(450);
  return (await js(`window.__clics.includes(${Q(p.id)})`)) ? { cambio: await js(`(()=>{const e=document.querySelector('[data-prueba="${p.id}"]'); return !!e && ${ESTADO}(e) !== ${Q(p.antes)};})()`) } : { falla: 'el clic no llegó (botón muerto)' };
}
// foto del estado: textos y estado de los controles, letreros y objetos de la escena, cámara y sección
const foto = () => js(`(()=>{
  const a = __em3d, h = (s) => { let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return x; };
  const texto = [...document.querySelectorAll('#panel, #barra, #arribaCentro, .panel-der, .tablero, #ficha')].map(e => e.hidden ? '' : e.innerText).join('|');
  const ctl = [...document.querySelectorAll('#app button, #app input, #app select')].map(e => [e.getAttribute('aria-pressed'), e.getAttribute('aria-selected'), e.getAttribute('aria-expanded'), e.disabled, e.value, e.dataset.estado, e.className, e.offsetParent ? 1 : 0].join()).join(';');
  const pos = [], let_ = [];
  a.scene.traverseVisible((o) => { if (o.isMesh || o.isSprite || o.isPoints) pos.push(o.position.x.toFixed(2), o.position.y.toFixed(2), o.scale.x.toFixed(2)); if (o.userData.texto) let_.push(o.userData.texto); });
  return { texto: h(texto), controles: h(ctl), escena: h(pos.join()), letreros: h(let_.join()), camara: a.camera.position.toArray().map(v => v.toFixed(1)).join(), seccion: a.modoId + '/' + a.subId, memoria: a.renderer.info.memory.geometries + '/' + a.renderer.info.memory.textures };
})()`);

async function recorrer(lista) {
  // guardar o abrir un archivo no debe dejar una ventana del sistema esperando
  await c.enviar('Page.setInterceptFileChooserDialog', { enabled: true });
  await c.enviar('Browser.setDownloadBehavior', { behavior: 'deny' }).catch(() => {});
  await js('window.showSaveFilePicker = undefined');
  const sospechosos = [];
  let pulsados = 0;
  // cualquier ventana que un botón haya dejado abierta (menú, ayuda, «Límites del modelo»…)
  const VENTANAS = `[...document.querySelectorAll('[role="dialog"], #menu')].filter((d) => !d.hidden && d.getClientRects().length > 0)`;
  for (const s of lista) {
    await ir(s);
    const entrar = async () => {
      for (let i = 0; i < 3 && await js(`${VENTANAS}.length > 0`); i++) {
        for (const type of ['rawKeyDown', 'keyUp']) await c.enviar('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
        await esperar(200);
      }
      await js(`${VENTANAS}.forEach((d) => { d.hidden = true; })`);
      await ir(s, 1100);
    };
    const actual = () => js(`__em3d.modoId + (__em3d.subId ? '-' + __em3d.subId : '')`);
    // en el celular se entra con el recuadro plegado: lo de abajo y el tablero se prueban así, y lo de adentro, abriéndolo
    const inicial = s.startsWith('inicio') ? null : await clasesPanel();
    const antesFallas = fallas;
    let total = 0;
    for (const zona of PEDIDAS) {
      const CONTROLES = ZONAS[zona], abrir = zona === 'panel' && inicial !== 'abierto';
      if (zona === 'panel' && !inicial) continue; // la portada no tiene recuadro
      if (abrir) await panel('abierto');
      const controles = await listar(CONTROLES);
      total += controles.length;
      for (const k of controles) {
        if (k.elegido) continue;
        if ((await actual()) !== s && !s.startsWith('inicio')) await entrar();
        if (abrir && (await clasesPanel()) !== 'abierto') await panel('abierto');
        const a = await foto(); await esperar(200); const b = await foto(); // lo que cambia solo no sirve para juzgar
        let r = await clicControl(k.t, k.n, CONTROLES);
        if (!r) { await entrar(); if (abrir) await panel('abierto'); r = await clicControl(k.t, k.n, CONTROLES); }
        if (!r) { log(`  (${s}) no volvió a aparecer: “${k.t}”`); continue; }
        pulsados++;
        if (r.falla) { falla(`${s} · “${k.t}”${k.n ? ` [${k.n}]` : ''}: ${r.falla}`); continue; }
        const d = await foto();
        const cambio = r.cambio || Object.keys(d).some((campo) => a[campo] === b[campo] && d[campo] !== b[campo]);
        if (!cambio && !k.dudoso) sospechosos.push(`${s} · “${k.t}”${k.n ? ` [${k.n}]` : ''}`);
        // si quedó algo abierto encima, se vuelve a entrar para que no tape lo siguiente
        if (await js(`!!document.querySelector('.ventanita:not([hidden])') || ${VENTANAS}.length > 0`)) await entrar();
      }
      if (abrir) { await entrar(); await panel(inicial); }
    }
    log(`${s}: ${total} controles${fallas > antesFallas ? ` · ${fallas - antesFallas} fallas` : ''}`);
  }
  log(`\nControles pulsados con clic real: ${pulsados}`);
  log(`Sin cambios visibles (revisar a mano; no es falla): ${sospechosos.length}`);
  sospechosos.forEach((x) => log(`  - ${x}`));
}

for (const t of TAMANOS) {
  await tam(t);
  log(`— ${t[0]}×${t[1]}`);
  if (GUION) {
    const guion = await import(`./guion-${GUION}.mjs`);
    await guion.correr({ ...herramientas, tam: t, ponerTam: tam });
  } else await recorrer(parteDe(SOLO ? SOLO.split(',') : SECCIONES, arg('parte', '')));
}

log(`\nFallas: ${fallas} · errores y advertencias de consola: ${errores.length}`);
errores.slice(0, 40).forEach(log);
fs.writeFileSync(path.join(SALIDA, 'informe.txt'), informe.join('\n') + '\n');
terminar(fallas || errores.length ? 1 : 0);
