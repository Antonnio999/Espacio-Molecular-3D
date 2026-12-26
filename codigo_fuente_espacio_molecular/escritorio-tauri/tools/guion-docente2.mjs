// Modo docente 2.0 (Fase 4 de la 1.4.0): las 92 secciones y la clase de ejemplo. Con probar-clics.mjs:
//   node tools/probar-clics.mjs --guion=docente2 --salida=doc2 --tamanos=1366x768,1920x1080,844x390,390x844
// Variables de entorno, para correrlo por partes (siempre un solo Edge a la vez):
//   D2=pantalla,directo,hojas,teclas,clase,respuestas   qué se revisa        D2_PARTE=2/6   un sexto de las secciones
//   D2_SOLO=enlace-ionico,libre              solo esas secciones
// Deja las medidas en verificacion/<salida>/docente2.json (se van sumando entre partes).
import fs from 'node:fs';
import path from 'node:path';
import { SECCIONES, JS_VISTA, JS_MEDIR, parteDe } from './edge.mjs';
import { OAS } from '../../src/curriculo.js';
import { MOMENTOS, SIN_MOMENTOS } from '../../src/momentos_datos.js';

const HACER = (process.env.D2 || 'pantalla,directo,hojas,teclas,clase,respuestas').split(',');
const TABLEROS = ['modelos-comparar', 'tabla-armar']; // el tablero es la actividad: ocupa la pantalla igual que en modo normal
const LIMITE = { '1366x768': 12, '1920x1080': 12, '844x390': 20, '390x844': 15 };
const NA = '8d58e3'; // color del sodio en la paleta de elementos
// Partes de la escena que cambian solas o al azar: ahí se compara lo demás (controles, valores y paso del reproductor)
const AZAR = {
  'entorno-litio': ['letreros'], 'experimentos-llama': ['letreros', 'panel'],
  'nomenclatura-nombres': ['letreros', 'panel'], // cada ejercicio sale al azar: se compara el nivel, el número y si está resuelto (vida)
};

// Los rayos de partículas siguen saliendo y se van contando, y las moléculas de agua se acomodan al azar cada vez que se entra:
// se compara todo menos esos números
const CUENTAN = ['modelos-rutherford', 'modelos-cuantico', 'fuerzas-puentes'];

export async function correr(h) {
  const { c, js, esperar, log, falla, comprobar, clic, captura, solapes, ir, tam, docente, donde } = h;
  const T = `${tam[0]}x${tam[1]}`, sala = tam[0] >= 1300;
  const SAL = path.resolve(import.meta.dirname, '..', 'verificacion', (process.argv.find((a) => a.startsWith('--salida=')) || '--salida=docente2').slice(9));
  const F = path.join(SAL, 'docente2.json');
  const med = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {};
  const guardar = () => fs.writeFileSync(F, JSON.stringify(med, null, 1));
  const lista = process.env.D2_SOLO ? process.env.D2_SOLO.split(',') : parteDe(SECCIONES, process.env.D2_PARTE || '');
  const conMomentos = lista.filter((s) => MOMENTOS[s]);

  const quieta = async (ms = 5000) => { for (let t = 0; t < ms && await js('!!__em3d.viajando'); t += 50) await esperar(50); await esperar(180); };
  const est = () => js('__em3d.momentos.estado()');
  // va a un momento y espera a que termine lo que mueve
  const alMomento = async (k) => {
    await js(`__em3d.momentos.ir(${k})`);
    for (let i = 0; i < 14; i++) { await js('__em3d.momentos.completar()'); await esperar(100); if (!await js('__em3d.momentos.animando()')) break; }
    await quieta(4000); await esperar(200);
  };
  const CODIGOS = { PageDown: 34, PageUp: 33, Escape: 27, F2: 113, F4: 115 };
  const tecla = async (key, pausa = 250) => {
    const letra = key.length === 1, base = { key, code: letra ? (/\d/.test(key) ? `Digit${key}` : key === '.' ? 'Period' : `Key${key.toUpperCase()}`) : key, windowsVirtualKeyCode: CODIGOS[key] || (key === '.' ? 190 : key.toUpperCase().charCodeAt(0)) };
    await c.enviar('Input.dispatchKeyEvent', { type: letra ? 'keyDown' : 'rawKeyDown', ...base, ...(letra ? { text: key } : {}) });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...base }); await esperar(pausa);
  };
  const ve = (sel) => js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); return !!e && e.checkVisibility({visibilityProperty:true,opacityProperty:true}) && e.getBoundingClientRect().width>1;})()`);
  const aqui = () => js('__em3d.modoId + (__em3d.subId ? "-" + __em3d.subId : "")');
  const enModo = () => js(`document.getElementById('app').classList.contains('docente')`);

  // letra más chica que se lee (sin subíndices ni la notación de los iones) y letreros 3D, botones chicos
  const JS_LETRA = `(()=>{const L=${sala ? 22 : 16}-0.5,o=[];
    for(const e of document.querySelectorAll('#app *')){ if(e.closest('.ventanita, [hidden], sub, sup, .nuc, svg')) continue; if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())) continue;
      if(!e.checkVisibility({visibilityProperty:true,opacityProperty:true})) continue; const r=e.getBoundingClientRect(); if(r.width<2||r.height<2||r.bottom<0||r.top>innerHeight) continue;
      const z=parseFloat(getComputedStyle(e).fontSize); if(z<L) o.push(Math.round(z)+' '+e.textContent.trim().slice(0,24)); }
    let l=[]; try{ l=__em3d.letreros.medir().filter(Boolean).filter(x=>x.op>0.4&&x.h<(${sala ? 21.5 : 13.5})).map(x=>Math.round(x.h)+' '+x.t.replace(/\\n/g,' ').slice(0,24)); }catch(_){}
    const b=[...document.querySelectorAll('#app button, #app .interr, #app select, #app summary')].filter(e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})).filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1&&(r.width<43.5||r.height<43.5)&&!(e.matches('.at-celda')&&(r.width>35||r.height>43.5));}).map(e=>(e.id||e.getAttribute('aria-label')||e.textContent).trim().slice(0,20)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height));
    return {dom:[...new Set(o)].slice(0,6), letreros:[...new Set(l)].slice(0,6), chicos:[...new Set(b)].slice(0,6)};})()`;

  // en un tablero (comparar modelos, armar la tabla) la tabla es la escena: para compararlo con el modo normal se le descuenta
  const SIN_TABLERO = `(()=>{const t=[...document.querySelectorAll('.tablero')].find(e=>e.checkVisibility()); if(!t)return 0; const r=t.getBoundingClientRect(); return Math.round(1000*r.width*r.height/innerWidth/innerHeight)/10;})()`;

  /* ---------- 1. pantalla: tapado, solapes, letra y botones, sin y con pregunta ---------- */
  async function pantalla() {
    log(`\n== Pantalla de sala ${T} (${lista.length} secciones) ==`);
    const M = med[T] ||= {};
    for (const s of lista) {
      donde(`docente2 ${s}`);
      await docente(false); await ir(s, 200); await quieta(3000);
      const normal = (await js(JS_MEDIR())).tapado, tabN = await js(SIN_TABLERO), fuera = (await solapes()).filter((x) => x.includes('Modo docente'));
      if (fuera.length) falla(`${T} ${s}, fuera del modo: ${fuera.join(' · ')}`);
      if (s.startsWith('inicio')) { M[s] = { normal, inicio: true }; continue; }
      await docente(true); await ir(s, 200); await quieta(3000);
      const x = await est(), D = MOMENTOS[s];
      if (!D) { if (!SIN_MOMENTOS[s]) falla(`${s}: sin momentos ni motivo`); }
      else { if (x.n !== D.m.length) falla(`${s}: ${x.n} momentos en pantalla y ${D.m.length} en los datos`); await alMomento(0); }
      const a = await js(JS_MEDIR()), tabD = await js(SIN_TABLERO), l = await js(JS_LETRA), so = (await solapes()).concat((await js(JS_VISTA)).map((v) => `${v.tipo} ${v.que}`));
      const y = M[s] = { normal, sin: a.tapado, marco: a.marco, letra: l.dom, letreros: l.letreros, chicos: l.chicos, solapes: so, ...(tabD ? { tablero: [tabN, tabD], fuera: [+(normal - tabN).toFixed(1), +(a.tapado - tabD).toFixed(1)] } : {}) };
      if ((await est()).preg) {
        await js('__em3d.momentos.pregunta(true)'); await esperar(350); await quieta(3000);
        y.con = (await js(JS_MEDIR())).tapado; const so2 = (await solapes()).concat((await js(JS_VISTA)).map((v) => `${v.tipo} ${v.que}`)), l2 = await js(JS_LETRA);
        if (await ve('#docPregunta .doc-r') || await ve('#docPregunta .doc-ops')) falla(`${T} ${s}: la pregunta parte con alternativas o respuesta a la vista`);
        if (so2.length) falla(`${T} ${s} con la pregunta: ${so2.join(' · ')}`);
        y.letra = [...new Set([...y.letra, ...l2.dom])]; y.chicos = [...new Set([...y.chicos, ...l2.chicos])];
        await js('__em3d.momentos.pregunta(false)'); await esperar(120);
      }
      const tope = LIMITE[T], pasa = !tope || y.sin <= tope;
      log(`  ${pasa ? '·' : '›'} ${s}: tapa ${y.sin} % (piezas del modo ${y.marco} %)${y.con ? ` · con pregunta ${y.con} %` : ''} · normal ${normal} %${y.letra.length ? ` · letra ${y.letra.join(' | ')}` : ''}${y.letreros.length ? ` · letreros ${y.letreros.join(' | ')}` : ''}`);
      if (so.length) falla(`${T} ${s}: ${so.join(' · ')}`);
      if (y.chicos.length) falla(`${T} ${s}: botones de menos de 44 px: ${y.chicos.join(', ')}`);
      // (la meta se fijó a 1366; en el celular el modo normal parte con todo plegado y ahí solo se anota)
      if (y.fuera) log(`    tablero: alrededor queda tapado ${y.fuera[1]} % (normal ${y.fuera[0]} %)`);
      if ((y.fuera ? y.fuera[1] > y.fuera[0] : y.sin > normal + 0.05) && D) (sala ? falla : log)(`${sala ? '' : '    nota: '}${T} ${s}: tapa más que en modo normal (${y.sin} > ${normal})`);
      if (!pasa) await captura(`tapado-${s}_${T}`);
    }
    guardar();
  }

  /* ---------- 2. salto directo = paso a paso (también hacia atrás y repetido) ---------- */
  // (sin «Últimos cambios», que es justamente la lista de lo que se fue haciendo)
  const FIRMA = `(()=>{const o={}, vis=(m)=>{for(let p=m;p;p=p.parent)if(!p.visible)return false;return true}, t=[];
    __em3d.scene.traverse(m=>{if(m.isSprite&&m.userData&&(m.userData.dice||m.userData.texto)&&vis(m)&&m.material.opacity>0.05)t.push(String(m.userData.dice||m.userData.texto).replace(/^Tiempo: .*/,'Tiempo'))}); o.letreros=t.sort().join(' | ');
    o.controles=[...document.querySelectorAll('#panel [aria-pressed],#panel [aria-selected],.panel-der [aria-pressed],.dock [aria-pressed],.dock [aria-selected],.fila-centro [aria-pressed]')].filter(b=>!b.closest('.doc-ui')&&!b.classList.contains('rp-play')).map(b=>(b.textContent.trim().slice(0,30)||b.dataset.id||b.title)+'='+(b.getAttribute('aria-pressed')||b.getAttribute('aria-selected'))).join(' ; ');
    o.entradas=[...document.querySelectorAll('#panel input,#panel select,.dock input,.dock select')].map(b=>b.type==='checkbox'?b.checked:b.value).join(',');
    const vida=__em3d.extra.vida||{}; o.vida=['nivel','i','resuelto'].filter(k=>typeof vida[k]==='function').map(k=>k+'='+vida[k]()).join(' ');
    o.panel=[...document.querySelectorAll('#panel *, .panel-der *')].filter(e=>!e.closest('[hidden]')&&!e.closest('.hitos,.progreso,summary,.fe-log')).flatMap(e=>[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim())).filter(t=>t&&!/^\\d+ de \\d+$/.test(t)).join(' ').slice(0,6000);
    const r=[...document.querySelectorAll('.reproductor')].find(x=>x.estado&&!x.hidden);o.rep=r?(e=>e.paso+'/'+(e.t!=null?e.t.toFixed(1):''))(r.estado()):'';
    return o;})()`;
  // las barras que crecen o los letreros que se acomodan toman un momento: se lee cuando ya no cambia
  const leerFirma = async (s) => {
    let a = await js(FIRMA);
    for (let i = 0; i < 12; i++) { await esperar(220); const b = await js(FIRMA); if (!distinto(s, a, b).length) return b; a = b; }
    return a;
  };
  const distinto = (s, a0, b0) => { const sin = (o) => (CUENTAN.includes(s) ? { ...o, panel: o.panel.replace(/\d+/g, 'n') } : s === 'experimentos-conveccion' ? { ...o, letreros: o.letreros.replace(/\d+(,\d)? °C/g, 'n °C') }
    : s === 'tabla-propiedades' ? { ...o, letreros: o.letreros.split(' | ').filter((t) => !/cera|^Tiempo/.test(t)).join(' | ') } : o); // (la barra sigue caliente y la gota de cera cae un poco después)
    // (el agua se sigue calentando: sin la cifra)
    return distintoDe(s, sin(a0), sin(b0)); };
  const distintoDe = (s, a, b) => Object.keys(a).filter((q) => !(AZAR[s] || []).includes(q) && a[q] !== b[q]).map((q) => { let j = 0; while (a[q][j] === b[q][j]) j++; return `${q}: «${a[q].slice(Math.max(0, j - 20), j + 40)}» en vez de «${b[q].slice(Math.max(0, j - 20), j + 40)}»`; });
  // un letrero que ya no cabe se desvanece en cerca de 0,7 s: si algo difiere, se espera a que termine y se lee otra vez (el estado final tiene que ser el mismo)
  const difiere = async (s, debe) => { let d = distinto(s, await leerFirma(s), debe); if (d.length) { await esperar(1500); d = distinto(s, await leerFirma(s), debe); } return d; };
  async function directo() {
    log(`\n== Salto directo = paso a paso ${T} (${conMomentos.length} secciones) ==`);
    await docente(true);
    const D = med.directo ||= {};
    for (const s of conMomentos) {
      donde(`docente2 directo ${s}`);
      await ir('inicio-tarjetas', 40); await ir(s, 220);
      const n = MOMENTOS[s].m.length, sec = [], mal = [];
      await js('__em3d.momentos.fallas.length = 0');
      const na = [], tapa = [];
      for (let k = 0; k < n; k++) {
        await alMomento(k); sec.push(await leerFirma(s)); tapa.push((await js(JS_MEDIR())).tapado);
        if (s === 'enlace-ionico' && sala) na.push(await js(DIAMETRO));
      }
      // hacia atrás, desde el último: el 1 y el del medio; y repetir el mismo
      for (const k of [...new Set([0, n >> 1])]) { if (k === n - 1) continue; await alMomento(k); mal.push(...(await difiere(s, sec[k])).map((x) => `de ${n} a ${k + 1} · ${x}`)); }
      { const k = n >> 1; await alMomento(k); mal.push(...(await difiere(s, sec[k])).map((x) => `${k + 1} repetido · ${x}`)); }
      // directo, recién entrando
      for (let k = 1; k < n; k++) { await ir('inicio-tarjetas', 40); await ir(s, 180); await alMomento(k); mal.push(...(await difiere(s, sec[k])).map((x) => `directo a ${k + 1} · ${x}`)); }
      // apretando teclas seguidas, sin esperar a que la escena termine nada
      await ir('inicio-tarjetas', 40); await ir(s, 60);
      for (const k of [n - 1, 0, n >> 1, n - 1]) { await js(`__em3d.momentos.ir(${k})`); await esperar(30); }
      await alMomento(n - 1); mal.push(...(await difiere(s, sec[n - 1])).map((x) => `sin esperar, a ${n} · ${x}`));
      const f = [...new Set(await js('__em3d.momentos.fallas'))];
      D[s] = { n, mal, fallas: f, [`tapa_${T}`]: tapa };
      comprobar(!mal.length && !f.length, `${s}: ${n} momentos (tapan ${tapa.join(' · ')} %)${mal.length ? ` · ${mal.slice(0, 4).join(' ‖ ')}` : ''}${f.length ? ` · controles que faltan: ${f.join(', ')}` : ''}`);
      if (na.length) { med.sodio = na; comprobar(na.slice(0, 4).every((x) => x >= 155), `sodio en Enlace iónico: ${na.join(', ')} px (meta 155 en los momentos 1 a 4; el 5 es la red)`); }
    }
    guardar();
  }
  const DIAMETRO = `(()=>{const a=__em3d,H=a.renderer.domElement.clientHeight;let m=0;a.scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry||o.geometry.type!=='SphereGeometry'||o.scale.x<0.3||!o.material.color||o.material.color.getHexString()!=='${NA}')return;const p=o.getWorldPosition(o.position.clone()),s=o.getWorldScale(o.scale.clone()).x,d=p.distanceTo(a.camera.position);m=Math.max(m,2*Math.asin(Math.min(1,s/d))/(a.camera.fov*Math.PI/180)*H);});return Math.round(m);})()`;

  /* ---------- 3. lo que se abre desde «⋯»: controles, explicación y gráfico, sin cruces ---------- */
  async function hojas() {
    log(`\n== Controles, explicación y gráfico ${T} ==`);
    await docente(true);
    for (const s of lista.filter((x) => !x.startsWith('inicio'))) {
      donde(`docente2 hojas ${s}`);
      await ir(s, 200); await quieta(2500);
      const mal = [];
      for (const que of ['controles', 'leer', 'hoja']) {
        if (que === 'hoja' && !(await js(`(()=>{const b=document.getElementById('btnHoja'); return !!b && !b.hidden && !b.disabled;})()`))) continue;
        await js(`__em3d.momentos.ver('${que}')`); await esperar(330); await quieta(2000);
        const so = (await solapes()).concat((await js(JS_VISTA)).map((v) => `${v.tipo} ${v.que} ${v.det || ''}`));
        if (so.length) { mal.push(`${que}: ${so.join(' · ')}`); await captura(`hoja-${que}-${s}_${T}`); }
        await js(`(()=>{const m=__em3d.momentos; if (m.estado().muestra) m.ver(m.estado().muestra);})()`); await esperar(80);
      }
      comprobar(!mal.length, `${T} ${s}${mal.length ? ` · ${mal.join(' ‖ ')}` : ''}`);
    }
  }

  /* ---------- 4. teclas, Esc de a un paso y Av Pág ---------- */
  async function teclas() {
    log(`\n== Teclas ${T} ==`);
    await docente(false); await js('__em3d.abrirPreset && __em3d.antesDeVentana()'); await ir('enlace-ionico', 500);
    await tecla('F4', 600); comprobar(await enModo() && await ve('.ec-lista'), 'F4 entra y ofrece «Elegir la clase»');
    await tecla('Escape', 400); comprobar(await enModo() && !(await ve('.ec-lista')), 'Esc cierra la ventana y deja el modo');
    comprobar(!(await ve('#arribaIzq')) && !(await ve('#pie')) && !(await ve('#barra')) && !(await ve('#panel')), 'sin riel, barra ni panel');
    await alMomento(0); await tecla('PageDown'); comprobar((await est()).i === 1, 'Av Pág avanza un momento');
    await tecla('PageDown'); { const x = await est(); comprobar(x.i === 1 && !x.animando, 'con la animación andando, Av Pág la completa'); }
    await tecla('PageUp'); comprobar((await est()).i === 0, 'Re Pág retrocede');
    await tecla('5'); comprobar((await est()).i === 4, 'el 5 salta al quinto');
    // en todas las secciones con momentos, desde el último: una pulsación no cambia de sección
    let mal = [];
    for (const s of conMomentos.filter((_, i) => i % (process.env.D2_PARTE ? 1 : 6) === 0)) {
      await ir(s, 150); await js(`(()=>{const m=__em3d.momentos; m.ir(m.estado().n-1); for(let i=0;i<8&&m.animando();i++) m.completar();})()`); await esperar(120);
      for (let i = 0; i < 6 && await js('__em3d.momentos.animando()'); i++) { await js('__em3d.momentos.completar()'); await esperar(100); }
      const antes = await aqui(); await tecla('PageDown', 160);
      if (await aqui() !== antes) mal.push(s);
    }
    comprobar(!mal.length, `Av Pág no cambia de sección con una sola pulsación${mal.length ? `: ${mal.join(', ')}` : ''}`);
    await js(`__em3d.darClase('1m-17')`); await esperar(500); await ir('enlace-ionico', 400); await alMomento(4);
    const a = await aqui(); await tecla('PageDown'); if (!(await est()).anunciado) await tecla('PageDown'); comprobar(await aqui() === a && (await est()).anunciado === 1, 'en el último avisa qué sigue');
    await tecla('PageDown', 800); comprobar(await aqui() !== a, `la segunda pulsación cambia de sección (${await aqui()})`);
    await tecla('PageUp'); await tecla('PageUp', 800); comprobar(await aqui() === a, 'Re Pág dos veces vuelve');
    // Esc: de lo último abierto hacia atrás
    await tecla('p'); await js(`__em3d.momentos.ver('controles')`); await esperar(300); await js(`document.getElementById('docMas').click()`); await esperar(250);
    const orden = [];
    for (let i = 0; i < 4; i++) { const antes = [await ve('#docMasCaja'), await ve('#barra'), await ve('#docPregunta'), await enModo()].map(Number).join(''); await tecla('Escape', 350); orden.push(antes); }
    comprobar(orden.join(' ') === '1111 0111 0011 0001', `Esc cierra de a uno: menú, controles, pregunta y modo (${orden.join(' ')})`);
    comprobar(!(await enModo()) && await ve('#arribaIzq') && !(await ve('#docSalir')) && !(await ve('#docTitulo')) && !(await ve('#docFranja')), 'al salir vuelve el riel y no queda ninguna pieza del modo');
    await tecla('F2', 600); await tecla('Escape', 300); comprobar(await enModo(), 'F2 entra al mismo modo');
    await tecla('b'); comprobar(await ve('#docNegro'), 'B oscurece la pantalla'); await tecla('b'); comprobar(!(await ve('#docNegro')), 'B la devuelve');
    await tecla('.'); comprobar(await ve('#docNegro'), '«.» también'); await tecla('Escape'); comprobar(!(await ve('#docNegro')) && await enModo(), 'Esc la devuelve y sigue el modo');
    await tecla('h', 300); comprobar(!(await ve('#docTitulo')) && !(await ve('#docFranja')) && !(await ve('#docSalir')), 'H esconde todo, también el botón de salir'); await tecla('h', 300); comprobar(await ve('#docFranja') && await ve('#docSalir'), 'H lo devuelve');
    await tecla('F2', 500); comprobar(!(await enModo()) && !(await ve('#docSalir')), 'F2 sale');
    await ir('inicio-tarjetas', 500); comprobar(!(await ve('#docSalir')) && !(await ve('#docFranja')), 'la portada no muestra piezas del modo');
  }

  /* ---------- 5. la clase de ejemplo del plan, con clics de verdad ---------- */
  async function clase() {
    log(`\n== Clase de ejemplo ${T} ==`);
    await docente(false); await ir('inicio-tarjetas', 900); await js('__em3d.reiniciarTicket()'); // en la misma sección el ticket conserva lo ya mostrado: cada tamaño parte con uno nuevo
    let n = 0; const toca = async (sel, txt = '', pausa = 700) => { n++; await clic(sel, txt, { pausa }); };
    // cuántas opciones se VEN verdes en cada pregunta (el fondo pintado, no solo la clase)
    const marcadas = () => js(`(()=>{const p=document.createElement('i');p.style.background='var(--ok-suave)';document.getElementById('app').append(p);const v=getComputedStyle(p).backgroundColor;p.remove();return [...document.querySelectorAll('#ticket .tk-preg')].map(f=>[...f.querySelectorAll('.tk-op')].filter(b=>getComputedStyle(b).backgroundColor===v).length).join();})()`);
    const avPag = async (pausa = 700) => { n++; await tecla('PageDown', pausa); };
    const fin = async () => { for (let i = 0; i < 12 && await js('__em3d.momentos.animando()'); i++) { await js('__em3d.momentos.completar()'); await esperar(100); } };
    await toca('.pt-docente'); comprobar(await ve('.ec-lista'), 'la portada abre «Elegir la clase»');
    const oa = OAS.find((o) => o.secciones.some(([m, s]) => m === 'enlace' && s === 'ionico') && o.secciones.some(([m, s]) => m === 'enlace' && s === 'redes') && o.secciones.some(([m, s]) => m === 'enlace' && s === 'propiedades'));
    await toca(`.ec-op[data-oa="${oa.id}"]`); await toca('.ec-parada', 'Enlace iónico', 1500);
    comprobar(await aqui() === 'enlace-ionico' && (await est()).i === 0, `3 clics: ${oa.id}, Enlace iónico, en «Antes»`);
    const ido = []; for (let i = 0; i < 4; i++) { await avPag(); await fin(); ido.push((await est()).i + 1); }
    comprobar(ido.join() === '2,3,4,5', `Av Pág cuatro veces: momentos ${ido.join(', ')}`); await captura(`clase-1-red_${T}`);
    await toca('#docParada'); await toca('#docParadas .doc-parada', 'Redes', 1500); comprobar(await aqui() === 'enlace-redes', 'lista de paradas y Redes');
    await avPag(); await fin(); await avPag(); await fin(); comprobar((await est()).i === 2, 'golpe a la sal y golpe al cobre'); await captura(`clase-2-redes_${T}`);
    await toca('#docSigue', '', 1500); comprobar(await aqui() === 'enlace-propiedades', 'parada siguiente: iónicos y covalentes en la práctica');
    for (let i = 0; i < 3; i++) { await avPag(); await fin(); } comprobar((await est()).i === 3, 'echar al agua, ¿conduce?, calentar'); await captura(`clase-3-propiedades_${T}`);
    await toca('#docMas'); await toca('#docMasCaja .cl-op', 'Ticket de salida', 800);
    comprobar(await js(`!!document.querySelector('#ticket .proyectado')`) && await ve('#ticket .mostrar-resp'), 'el ticket abre ya proyectado y con «Mostrar respuesta»');
    await toca('#ticket .mostrar-resp', '', 400); await toca('#ticket .mostrar-resp', '', 400);
    comprobar((await js(`document.querySelectorAll('#ticket .preg-res').length`)) === 2, 'las dos respuestas'); comprobar(await marcadas() === '1,1', 'cada pregunta deja una sola opción pintada de verde'); await captura(`clase-4-ticket_${T}`);
    await toca('#ticket .dlg-x', '', 400);
    (med.clase ||= {})[T] = n; guardar();
    comprobar(n <= 20 && await enModo(), `la clase completa toma ${n} clics (meta: 20 o menos; en la 1.3.0, 31)`);
    await docente(false);
  }

  /* ---------- 6. la respuesta no se adelanta: ni en la escena, ni al cambiar de ejemplo, ni con varias preguntas ---------- */
  async function respuestas() {
    log(`\n== Respuestas guardadas ${T} ==`);
    const dice = () => js(`(()=>{const t=[];__em3d.scene.traverseVisible(o=>{if(o.isSprite&&o.userData&&(o.userData.dice||o.userData.texto))t.push(String(o.userData.dice||o.userData.texto))});return t.join(' | ');})()`);
    const mostrar = async () => { await js('__em3d.momentos.pregunta(true)'); await esperar(250); await js(`document.querySelector('#docPregunta .mostrar-resp').click()`); await esperar(350); };
    for (const [s, k, delata] of [['modelos-dalton', 0, 'CO₂: 44 g'], ['entorno-chon', 0, '4 enlaces'], ['experimentos-electrica', 2, 'se repelen']]) {
      await docente(false); await ir(s, 900); if (k < 2) comprobar((await dice()).includes(delata), `${s}: fuera del modo dice «${delata}»`);
      await docente(true); await ir('inicio-tarjetas', 60); await ir(s, 400); await alMomento(k); await esperar(500);
      comprobar(!(await dice()).includes(delata), `${s}: con la pregunta pendiente no dice «${delata}»`); await captura(`guarda-${s}_${T}`);
      await mostrar(); comprobar((await dice()).includes(delata), `${s}: con «Mostrar respuesta» vuelve`);
    }
    await ir('nomenclatura-formacion', 500); comprobar((await js('__em3d.carrusel.valor()')) === 'Cl', 'Formación de compuestos parte con el cloro, que tiene los dos ácidos de la pregunta');
    // la misma pregunta con otra respuesta: se vuelve a guardar
    await ir('tabla-propiedades', 500); await alMomento(1); await mostrar();
    for (let v = 0; v < 3; v++) {
      const r0 = (await est()).preg.r; await js(`document.getElementById('docEjemplo').click()`); await esperar(150);
      const otro = await js(`(()=>{const l=[...document.querySelectorAll('#docEjemplos .cl-op')], b=l[(l.findIndex(b=>b.hasAttribute('aria-current'))+1)%l.length], t=b.textContent; b.click(); return t;})()`); await esperar(300);
      const x = await est(), igual = x.preg.r === r0;
      comprobar(x.revelada === igual && (await ve('#docPregunta .doc-r')) === igual, `otro ejemplo (${otro}): ${igual ? 'la misma respuesta sigue a la vista' : 'respuesta nueva, guardada hasta pedirla'}`);
      if (!x.revelada) { await js(`document.querySelector('#docPregunta .mostrar-resp').click()`); await esperar(150); }
    }
    // salir desde «Elegir la clase»
    await docente(true); await ir('inicio-tarjetas', 400); await js('__em3d.alternarDocente()'); await esperar(400);
    await clic('.dlg-clase .dlg-pie .btn', 'Salir del Modo docente'); comprobar(!(await enModo()) && !(await ve('.ec-lista')), 'desde la portada también se puede salir del modo');
  }

  const RUTINAS = { pantalla, directo, hojas, teclas, clase, respuestas };
  for (const r of HACER) { try { await RUTINAS[r](); } catch (e) { falla(`${r}: ${e.message.split('\n').slice(0, 6).join(' ')}`); } }
}
