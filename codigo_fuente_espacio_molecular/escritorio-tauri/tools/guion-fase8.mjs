// Fase 8 (herramientas transversales): botón «Clase», modo docente, cuaderno (imagen, datos, CSV, PNG), ticket de
// salida, glosario, teclado y nombres en el Laboratorio libre (8A); flechas en las pestañas, Ayuda/Guía/Ajustes,
// movimiento reducido, celular acostado, portada en celular chico y preguntas plegables (8B). Con probar-clics.mjs:
//   node tools/probar-clics.mjs --guion=fase8 --salida=fase8 --tamanos=1366x768,1920x1080,844x390
import fs from 'node:fs';
import path from 'node:path';
import { ayudantes } from './guion-comun.mjs';
import { SECCIONES } from './edge.mjs';
import { OAS } from '../../src/curriculo.js';

export async function correr(h) {
  const { c, js, esperar, log, falla, comprobar, clic, mouseFuera, captura, solapes, ir, panel, ponerTam } = h;
  const [W, H] = h.tam;
  const chico = H < 520;
  const { jugar } = ayudantes(h);
  const DIR = path.resolve(import.meta.dirname, '..', 'verificacion', 'fase8');
  const BAJADAS = path.join(DIR, `bajadas-${W}`);
  fs.rmSync(BAJADAS, { recursive: true, force: true });
  fs.mkdirSync(BAJADAS, { recursive: true });
  const foto = (n) => captura(`${n}_${W}`);

  const CODIGOS = { F1: 112, F2: 113, F4: 115, PageUp: 33, PageDown: 34, Tab: 9, Escape: 27, Delete: 46, ArrowLeft: 37, ArrowRight: 39, Home: 36, End: 35 };
  async function tecla(key, { modifiers = 0, pausa = 350 } = {}) {
    const letra = key.length === 1;
    const base = { key, modifiers, code: letra ? (/\d/.test(key) ? `Digit${key}` : key === ' ' ? 'Space' : `Key${key.toUpperCase()}`) : key, windowsVirtualKeyCode: letra ? key.toUpperCase().charCodeAt(0) : CODIGOS[key] };
    const escribe = !modifiers && (letra ? key : key === 'Enter' ? '\r' : ''); // Enter aprieta el botón que tiene el foco
    await c.enviar('Input.dispatchKeyEvent', { type: escribe ? 'keyDown' : 'rawKeyDown', ...base, ...(escribe ? { text: escribe } : {}) });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await esperar(pausa);
  }
  const visible = (sel) => js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); return !!e && !e.hidden && e.getBoundingClientRect().width > 0;})()`);
  const texto = (sel) => js(`(document.querySelector(${JSON.stringify(sel)})?.innerText || '').replace(/\\s+/g,' ').trim()`);
  const cuantos = (sel) => js(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
  const dentro = (sel) => js(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;})()`);
  const entradas = () => js(`JSON.parse(localStorage.getItem('em3d-cuaderno') || '[]')`);
  const avance = () => js(`(document.getElementById('modoAvance').hidden ? '' : document.getElementById('modoAvance').textContent)`);
  const cerrar = () => tecla('Escape');
  async function sinSolapes(nombre) {
    const s = await solapes();
    comprobar(!s.length, `${nombre}: sin solapes${s.length ? `: ${s.join(' · ')}` : ''}`);
  }
  async function ventana(id, nombre) {
    comprobar(await visible(`#${id}`), `${nombre}: la ventana está abierta`);
    comprobar(await dentro(`#${id} .dlg-caja`), `${nombre}: la ventana cabe en la pantalla`);
    // nada queda tapando los botones de abajo ni la ×
    for (const sel of [`#${id} .dlg-x`, `#${id} .dlg-pie .btn`]) {
      const libre = await js(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find((x)=>x.getBoundingClientRect().width>0); const r=e.getBoundingClientRect(), a=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !!a && (a===e || e.contains(a));})()`);
      comprobar(libre, `${nombre}: “${sel.split(' ')[1]}” se puede tocar`);
    }
  }

  // cada tamaño parte sin nada guardado
  await js(`new Promise((ok)=>{localStorage.clear(); const r=indexedDB.deleteDatabase('em3d-cuaderno'); r.onsuccess=r.onerror=r.onblocked=()=>ok(true); setTimeout(()=>ok(true), 1500);})`);
  await h.abrirPagina();

  /* ---------- botón «Clase» ---------- */
  await ir('enlace-ionico', 1800);
  comprobar(await visible('#btnMas'), 'el botón «Más», donde está «Clase», está a la vista');
  await sinSolapes('sección con el botón «Clase»');
  await clic('#btnClase');
  comprobar((await cuantos('#claseCaja .cl-op')) === 5 && await visible('#claseCaja'), '«Clase» abre sus 5 herramientas (cuaderno, ticket, glosario, preset y modo docente)');
  comprobar(await dentro('#claseCaja'), 'la ventanita de «Clase» cabe en la pantalla');
  await foto('01-clase');
  await cerrar();
  comprobar(!(await visible('#claseCaja')), 'Esc cierra la ventanita de «Clase»');

  if (chico) {
    // pantalla acostada de celular: solo que las ventanas se vean y se puedan usar
    for (const [k, id, nombre] of [['n', 'cuaderno', 'Cuaderno'], ['t', 'ticket', 'Ticket'], ['g', 'glosario', 'Glosario']]) {
      await tecla(k, { pausa: 700 });
      await ventana(id, nombre);
      await foto(`chico-${id}`);
      await cerrar();
    }
    await tecla('F4', { pausa: 1200 });
    comprobar(await js(`document.getElementById('app').classList.contains('docente')`), 'F4 activa el modo docente');
    comprobar(await visible('#chipDocente'), 'el aviso «Docente» está a la vista');
    comprobar(await dentro('#vistaCtl'), 'los botones de arriba caben en la pantalla');
    await foto('chico-docente');
    await tecla('F4', { pausa: 800 });
    await celularAcostado();
    return;
  }

  /* ---------- celular acostado (8B) ---------- */
  async function celularAcostado() {
    // las 5 pantallas que tenían cruces (y la de temperatura), con el panel abierto, plegado y oculto
    for (const s of ['libre', 'enlace-formacion', 'modelos-comparar', 'tabla-armar', 'circuitos-casa', 'experimentos-temperatura']) {
      await ir(s, 2200);
      for (const p of ['abierto', 'plegado', 'oculto']) {
        await panel(p); await mouseFuera(); await esperar(700);
        await sinSolapes(`celular ${s} [${p}]`);
        await foto(`chico-${s}-${p}`);
      }
      await panel('abierto');
    }
    // la ficha de una molécula no tapa «Geometría real»
    await ir('libre', 2000);
    await js(`(()=>{const m=__em3d.extra.mundoLab; m.limpiar(); __em3d.ficha.ocultar(); m.agregarMolecula('h2o');})()`);
    await esperar(1200);
    await clic('#arribaCentro button', '¿Qué construí?', { pausa: 900 });
    comprobar(await visible('#ficha'), 'laboratorio: se abre la ficha de la molécula');
    comprobar(await js(`(()=>{const e=document.querySelector('.geo-flotante .interr'); const r=e.getBoundingClientRect(), a=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return !!a && (a===e || e.contains(a));})()`), 'con la ficha abierta, «Geometría real» se puede tocar');
    await sinSolapes('laboratorio con ficha');
    await foto('chico-libre-ficha');
    // Fase 10A: la pregunta ya no es un cartel que se pliega: vive en el botón «Preguntas». Abierta no pasa del 50 % del alto y no deja cruces
    const caja = () => js(`(()=>{const e=document.querySelector('.preguntas-caja:not([hidden])'); return e ? Math.round(e.getBoundingClientRect().height) : 0;})()`);
    for (const s of ['sustancias-alotropos', 'conservacion-abierto', 'nomenclatura-formacion']) {
      await ir(s, 2000);
      await jugar(900);
      if (!(await js(`__em3d.anuncio.hayPregunta()`))) { falla(`${s}: no salió la pregunta`); continue; }
      comprobar(await visible('.preguntas-btn'), `${s}: el botón «Preguntas» está a la vista`);
      comprobar(!(await visible('#anuncio .preg')), `${s}: la pregunta ya no tapa la escena (está dentro del botón)`);
      await sinSolapes(`${s} con la pregunta cerrada`);
      await clic('.preguntas-btn', '', { pausa: 900 });
      const a1 = await caja();
      comprobar(a1 > 0 && a1 <= H * 0.72 + 1, `${s}: la caja abierta mide ${a1} px (a lo más ${Math.round(H * 0.72)})`);
      await sinSolapes(`${s} con la caja de preguntas abierta`);
      await foto(`chico-preg-${s}`);
      await clic('.preguntas-btn', '', { pausa: 700 });
      comprobar((await caja()) === 0, `${s}: se vuelve a cerrar`);
    }
    // la pizarra de nombres ocupa una sola fila: la fórmula, el sistema elegido y su nombre
    await ir('nomenclatura-formacion', 2500);
    await jugar(900); // con un compuesto formado, la pizarra trae sus nombres
    if (await visible('#anuncio .an-x')) await clic('#anuncio .an-x', '', { pausa: 600 });
    const tablon = () => js(`Math.round(document.querySelector('.nom-tablon').getBoundingClientRect().height)`);
    comprobar((await tablon()) <= 48, `la pizarra de nombres cabe en una fila: ${await tablon()} px`);
    await clic('.nom-pb', 'Stock', { pausa: 400 });
    comprobar(await visible('.nom-col[data-sis="stock"] .nom-nombre') && !(await visible('.nom-col[data-sis="tradicional"] .nom-nombre')), 'cada pestaña muestra su nombre');
    await sinSolapes('pizarra de nombres');
    await foto('chico-pizarra');
  }

  /* ---------- portada ---------- */
  await ir('inicio-tarjetas', 1200);
  comprobar(await visible('.pt-docente') && (await texto('.pt-pie')).includes('Glosario'), 'la portada tiene «Glosario» y «Modo docente»');
  await sinSolapes('portada');
  await foto('02-portada');

  /* ---------- modo docente ---------- */
  // alto en pantalla de cada línea del letrero más chico (el mínimo legible: 15 px normal, 22 px en modo docente)
  async function letraMenor() {
    await esperar(1500);
    return js(`(()=>{const a=__em3d, H=a.renderer.domElement.clientHeight, k=Math.tan(a.camera.fov*Math.PI/360); let menor=999; const p=a.camera.position.clone(), s=p.clone(); a.camera.updateMatrixWorld();
      a.scene.traverseVisible((o)=>{ if(!o.isSprite||!o.userData.letrero||o.material.opacity<0.5) return; o.getWorldPosition(p); o.getWorldScale(s); const prof=-p.applyMatrix4(a.camera.matrixWorldInverse).z; if(prof<=0) return; menor=Math.min(menor, s.y*H/(2*prof*k)/(o.userData.lineas||1)); });
      return +menor.toFixed(1);})()`);
  }
  const PARA_LETRAS = ['entorno-universo', 'enlace-redes', 'modelos-leyes', 'sustancias-alotropos'];
  const normales = [];
  for (const s of PARA_LETRAS) { await ir(s, 2000); normales.push(await letraMenor()); }
  await tecla('F4', { pausa: 1500 });
  comprobar(await js(`document.getElementById('app').classList.contains('docente')`), 'F4 activa el modo docente');
  comprobar(await visible('#chipDocente') && await visible('#guionOA'), 'se ven el aviso «Docente» y la ruta por objetivo');
  for (let i = 0; i < PARA_LETRAS.length; i++) {
    await ir(PARA_LETRAS[i], 2000);
    const n = await letraMenor();
    comprobar(n >= 21.5, `${PARA_LETRAS[i]}: el letrero más chico mide ${n} px por línea (normal: ${normales[i]})`);
  }

  // una pregunta de cierre: tocar solo marca, “Mostrar respuesta” la corrige y recién ahí se guarda el avance
  async function preguntaOculta(nombre, caja, correcta, alFinal) {
    const antes = await avance();
    if (caja === '.preguntas-caja') await clic('.preguntas-btn', '', { pausa: 600 });
    await clic(`${caja} .preg > .btn`, correcta, { pausa: 700 });
    const t = await texto(`${caja} .preg`);
    comprobar(!/[✓✗]|Todavía no/.test(t), `${nombre}: al tocar no dice si está bien`);
    comprobar((await cuantos(`${caja} .preg .btn[data-elegida]`)) === 1, `${nombre}: la alternativa queda marcada`);
    comprobar(await visible(`${caja} .preg .mostrar-resp`), `${nombre}: aparece «Mostrar respuesta»`);
    comprobar((await avance()) === antes, `${nombre}: el avance no delata la respuesta (${antes})`);
    await sinSolapes(`${nombre} antes de mostrar`);
    await foto(`${alFinal}-oculta`);
    await clic(`${caja} .preg .mostrar-resp`, '', { pausa: 900 });
    comprobar((await texto(`${caja} .preg`)).includes('✓'), `${nombre}: «Mostrar respuesta» la corrige`);
    comprobar((await avance()) !== antes, `${nombre}: el avance se guarda (${antes} → ${await avance()})`);
    await foto(`${alFinal}-revelada`);
    if (caja === '.preguntas-caja') await clic('.preguntas-btn', '', { pausa: 400 });
    await mouseFuera();
  }
  await ir('sustancias-alotropos', 2000);
  await jugar(900);
  comprobar(await js(`__em3d.anuncio.hayPregunta()`), 'alótropos: sale la pregunta de cierre');
  await clic('.preguntas-btn', '', { pausa: 600 });
  const primera = await js(`document.querySelector('.preguntas-caja .preg > .btn').textContent`);
  await clic('.preguntas-btn', '', { pausa: 400 });
  await preguntaOculta('alótropos', '.preguntas-caja', primera, '03-alotropos');

  await ir('conservacion-abierto', 2000);
  await jugar(900);
  comprobar(await js(`__em3d.anuncio.hayPregunta()`), 'sistema abierto y cerrado: sale la pregunta de cierre');
  await clic('.preguntas-btn', '', { pausa: 600 });
  const prim2 = await js(`document.querySelector('.preguntas-caja .preg > .btn').textContent`);
  await clic('.preguntas-btn', '', { pausa: 400 });
  await preguntaOculta('conservación', '.preguntas-caja', prim2, '04-conservacion');

  await ir('modelos-cuatro', 2500);
  await jugar(1200);
  comprobar(await visible('#fraseCaja .preg'), 'cuatro elementos: sale la pregunta');
  await preguntaOculta('cuatro elementos', '#fraseCaja', 'No', '05-cuatro');

  await ir('tabla-propiedades', 2000);
  await clic('#app .segb', 'Predice y prueba', { pausa: 700 });
  await clic('#barra .baccion', '', { pausa: 700 });
  if (await visible('#fraseCaja .preg .btn')) {
    await clic('#fraseCaja .preg .btn', '', { pausa: 500 });
    let hay = false;
    for (let i = 0; i < 40 && !hay; i++) { await esperar(500); hay = await visible('#fraseCaja .preg .mostrar-resp'); }
    comprobar(hay, 'metales: al terminar la prueba ofrece «Mostrar respuesta»');
    comprobar(!/Acertaste|No fue así/.test(await texto('#fraseCaja')), 'metales: no dice si acertó antes de mostrar');
    await foto('06-metales-oculta');
    await clic('#fraseCaja .preg .mostrar-resp', '', { pausa: 700 });
    comprobar(/Acertaste|No fue así/.test(await texto('#fraseCaja')), 'metales: «Mostrar respuesta» dice si acertó');
  } else falla('metales: no salió la predicción');

  /* ---------- ruta por objetivo ---------- */
  await ir('sustancias-zoom', 1800);
  const ruta = OAS.find((o) => o.id === '8-13').secciones;
  const aqui = () => js(`[__em3d.modoId, __em3d.subId]`);
  comprobar((await texto('#guionOA .go-cnt')) === `1 de ${ruta.length}`, `la ruta parte en 1 de ${ruta.length}`);
  for (let i = 1; i <= 3; i++) {
    await tecla('PageDown', { pausa: 1500 });
    const [m, s] = await aqui();
    comprobar(m === ruta[i][0] && (ruta[i][1] === null || s === ruta[i][1]) && (await texto('#guionOA .go-cnt')) === `${i + 1} de ${ruta.length}`, `Av Pág va a la parada ${i + 1}: ${m}/${s}`);
  }
  await tecla('PageUp', { pausa: 1500 });
  comprobar((await aqui())[1] === ruta[2][1], 'Re Pág vuelve a la parada anterior');
  await clic('#guionOA .go-sig', '', { pausa: 1500 });
  comprobar((await aqui())[1] === ruta[3][1], 'el botón «Siguiente» avanza en la ruta');

  for (const s of ['enlace-ionico', 'experimentos-temperatura', 'conservacion-datos', 'nomenclatura-fabrica', 'estequiometria-mol', 'libre', 'tabla-tabla3d']) {
    await ir(s, 2200);
    await mouseFuera();
    await sinSolapes(`docente en ${s}`);
    await foto(`07-docente-${s}`);
  }
  await ir('enlace-ionico', 1500);
  await tecla('F2', { pausa: 900 });
  comprobar(await visible('#chipDocente') && !(await visible('#btnAjustes')), 'en presentación queda solo el aviso «Docente»');
  await foto('08-docente-presentacion');
  await tecla('F2', { pausa: 900 });
  await clic('#chipDocente', '', { pausa: 900 });
  comprobar(!(await js(`document.getElementById('app').classList.contains('docente')`)) && !(await visible('#guionOA')), 'el aviso «Docente» sale del modo');

  /* ---------- cuaderno: imágenes ---------- */
  // Decodifica la última imagen guardada: cuánto difiere del fondo y cuánto es negro en la parte de la vista 3D
  const revisarImagen = () => js(`(async()=>{
    const l = JSON.parse(localStorage.getItem('em3d-cuaderno')); const e = l[l.length - 1];
    const db = await new Promise((o)=>{const r=indexedDB.open('em3d-cuaderno',1); r.onsuccess=()=>o(r.result);});
    const blob = await new Promise((o)=>{const q=db.transaction('img').objectStore('img').get(e.id); q.onsuccess=()=>o(q.result);});
    db.close();
    const bm = await createImageBitmap(blob), cv = new OffscreenCanvas(bm.width, bm.height), x = cv.getContext('2d');
    x.drawImage(bm, 0, 0);
    const vw = Math.min(bm.width, 1600, __em3d.renderer.domElement.width);
    const d = x.getImageData(0, 0, vw, bm.height).data, fondo = [d[0], d[1], d[2]];
    let distinto = 0, negro = 0; const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - fondo[0]) + Math.abs(d[i + 1] - fondo[1]) + Math.abs(d[i + 2] - fondo[2]) > 30) distinto++;
      if (d[i] < 10 && d[i + 1] < 10 && d[i + 2] < 10) negro++;
    }
    const url = await new Promise((o)=>{const f=new FileReader(); f.onload=()=>o(f.result); f.readAsDataURL(blob);});
    return { ancho: bm.width, alto: bm.height, distinto: distinto / n, negro: negro / n, fondo, titulo: e.titulo, url };
  })()`);
  for (const s of ['enlace-ionico', 'enlace-redes', 'experimentos-temperatura']) {
    await ir(s, 2500);
    if (s === 'experimentos-temperatura') { await jugar(800); }
    await tecla('n', { pausa: 700 });
    const n0 = (await entradas()).length;
    await clic('#cuaderno .cu-imagen', '', { pausa: 1800 });
    comprobar((await entradas()).length === n0 + 1, `${s}: se guardó una imagen`);
    const i = await revisarImagen();
    comprobar(i.distinto > 0.02 && i.negro < 0.2 && i.fondo.some((v) => v > 20), `${s}: la imagen NO sale negra (${i.ancho}×${i.alto}, ${(i.distinto * 100).toFixed(1)} % distinto del fondo, ${(i.negro * 100).toFixed(2)} % negro)`);
    if (s === 'experimentos-temperatura') comprobar(i.titulo.startsWith('Vista y gráfico'), `${s}: el gráfico va junto a la imagen`);
    fs.writeFileSync(path.join(DIR, `imagen-${s}_${W}.png`), Buffer.from(i.url.split(',')[1], 'base64'));
    if (s !== 'experimentos-temperatura') await cerrar();
  }

  /* ---------- cuaderno: datos, notas y archivos ---------- */
  await clic('#cuaderno .cu-agregar-datos', '', { pausa: 700 });
  let ult = (await entradas()).at(-1);
  const puntos = await js(`[...__em3d.fuentes].find((f)=>f.el.isConnected).tabla().filas.length`);
  comprobar(ult.tipo === 'datos' && ult.tabla.columnas.some((x) => x.includes('(°C)')) && ult.tabla.filas.length === puntos && puntos > 5, `gráfico de temperatura: ${ult.tabla?.filas.length} filas y columnas ${ult.tabla?.columnas.join(' · ')}`);
  await c.eval(`(()=>{const t=document.querySelector('#cuaderno .cu-nueva'); t.value='Predicción: el agua caliente baja y la fría sube; =sin fórmulas; "comillas"'; })()`);
  await clic('#cuaderno .cu-guardar-nota', '', { pausa: 600 });
  await ventana('cuaderno', 'Cuaderno');
  await foto('09-cuaderno');
  await cerrar();
  await ir('conservacion-datos', 2000);
  await tecla('n', { pausa: 700 });
  await clic('#cuaderno .cu-agregar-datos', '', { pausa: 700 });
  ult = (await entradas()).at(-1);
  comprobar(ult.tipo === 'datos' && ult.tabla.columnas[0] === 'Grupo' && ult.tabla.filas.length === 4, `datos de laboratorio: ${ult.tabla?.columnas.join(' · ')} (${ult.tabla?.filas.length} filas)`);

  // descargas en una carpeta de prueba (sin el diálogo “Guardar como”, que en un Edge sin ventana no se puede usar)
  try { await c.enviar('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: BAJADAS }); }
  catch { await c.enviar('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: BAJADAS }); }
  await js(`window.showSaveFilePicker = undefined`);
  async function bajar(selector, ext) {
    const antes = new Set(fs.readdirSync(BAJADAS));
    await clic(selector, '', { pausa: 500 });
    for (let i = 0; i < 40; i++) {
      const nuevo = fs.readdirSync(BAJADAS).find((f) => !antes.has(f) && f.endsWith(`.${ext}`));
      if (nuevo) { await esperar(300); return { nombre: nuevo, bytes: fs.readFileSync(path.join(BAJADAS, nuevo)) }; }
      await esperar(200);
    }
    falla(`no se descargó el archivo .${ext} de ${selector}`);
    return null;
  }
  const csv = await bajar('#cuaderno .cu-exportar', 'csv');
  if (csv) {
    const t = csv.bytes.toString('utf8');
    comprobar(csv.bytes[0] === 0xEF && csv.bytes[1] === 0xBB && csv.bytes[2] === 0xBF, `CSV “${csv.nombre}” parte con la marca UTF-8 (EF BB BF)`);
    comprobar(t.slice(1).startsWith('Fecha;Hora;Sección;OA;Tipo;Título;Texto\r\n'), 'CSV: encabezado con “;” y líneas CRLF');
    comprobar(t.includes('""comillas""') && t.includes('Predicción'), 'CSV: tildes y comillas bien escritas');
    comprobar(/\r\n0;/.test(t) || /;\d+,\d+/.test(t), 'CSV: coma decimal');
    log(`  (CSV de ${csv.bytes.length} bytes, ${t.split('\r\n').length - 1} líneas)`);
  }
  const PNG = (a) => a && a.bytes.slice(1, 4).toString() === 'PNG';
  const png = await bajar('#cuaderno .cu-png', 'png');
  comprobar(PNG(png), `PNG de una imagen (${png?.nombre}, ${png?.bytes.length} bytes)`);
  const lam = await bajar('#cuaderno .cu-lamina', 'png');
  comprobar(PNG(lam), `lámina para imprimir (${lam?.nombre}, ${lam?.bytes.length} bytes)`);
  comprobar(PNG(lam) && lam.bytes.length !== png.bytes.length, 'la lámina es distinta de la imagen sola');
  const csv1 = await bajar('#cuaderno .cu-csv', 'csv');
  comprobar(!!csv1 && csv1.bytes[0] === 0xEF && csv1.bytes.toString('utf8').includes('Grupo;'), 'CSV de una sola tabla');
  await cerrar();

  /* ---------- persistencia ---------- */
  const antes = (await entradas()).length;
  await h.abrirPagina();
  await ir('enlace-ionico', 1500);
  await tecla('n', { pausa: 1500 });
  comprobar((await entradas()).length === antes && (await cuantos('#cuaderno .cu-ent')) === antes, `después de recargar siguen las ${antes} entradas`);
  comprobar(await js(`(()=>{const l=[...document.querySelectorAll('#cuaderno .cu-img')]; return l.length === 3 && l.every((i)=>i.complete && i.naturalWidth > 100);})()`), 'y las 3 imágenes');
  await foto('10-cuaderno-recargado');
  await cerrar();

  /* ---------- ticket de salida ---------- */
  await ir('nomenclatura-nombres', 2000);
  const av = await avance();
  await tecla('t', { pausa: 700 });
  await ventana('ticket', 'Ticket');
  comprobar((await cuantos('#ticket .tk-preg')) === 2 && (await texto('#ticket .tk-cabeza')).includes('OA 19'), 'ticket: 2 preguntas del OA 19');
  await clic('#ticket .tk-preg:nth-of-type(1) .tk-op', '', { pausa: 300 });
  await clic('#ticket .tk-preg:nth-of-type(2) .tk-op', '', { pausa: 300 });
  comprobar((await cuantos('#ticket .preg-res')) === 2, 'ticket: corrige cada respuesta');
  await clic('#ticket .tk-semaforo .btn', 'a medias', { pausa: 300 });
  await c.eval(`(()=>{const t=document.querySelector('#ticket .tk-texto'); t.value='Los estados de oxidación'; t.dispatchEvent(new Event('input'));})()`);
  await foto('11-ticket');
  try { await c.enviar('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] }); } catch { /* en una página local puede no dejar */ }
  await clic('#ticket .tk-copiar', '', { pausa: 900 });
  comprobar(/copiado|Ctrl \+ C/.test(await texto('#ticket .dlg-estado')), `ticket: copiar avisa («${await texto('#ticket .dlg-estado')}»)`);
  const n1 = (await entradas()).length;
  await clic('#ticket .tk-guardar', '', { pausa: 600 });
  const tk = (await entradas()).at(-1);
  comprobar((await entradas()).length === n1 + 1 && tk.tipo === 'ticket' && tk.texto.includes('OA 19') && tk.texto.includes('oxidación'), 'ticket: queda en el cuaderno');
  comprobar(await js(`!!localStorage.getItem('em3d-ticket:1m-19')`), 'ticket: guardado aparte (ticket:1m-19)');
  comprobar((await avance()) === av, `ticket: no cambia el avance de la sección (${av || 'sin contador'})`);
  await cerrar();
  await ir('inicio-mapa', 1200);
  comprobar((await cuantos('.mp-ticket')) === 1, 'el mapa marca el objetivo con ticket');
  await foto('12-mapa-ticket');

  await ir('tabla-tabla3d', 1800);
  await tecla('F4', { pausa: 1200 });
  await tecla('t', { pausa: 700 });
  await clic('#ticket .tk-preg:nth-of-type(1) .tk-op', '', { pausa: 300 });
  comprobar((await cuantos('#ticket .preg-res')) === 0 && (await cuantos('#ticket .mostrar-resp')) === 2, 'ticket en modo docente: respuestas ocultas');
  await ventana('ticket', 'Ticket en modo docente');
  await clic('#ticket .tk-proyectar', '', { pausa: 500 });
  comprobar(!(await visible('#ticket .tk-final')) && !(await visible('#ticket .mostrar-resp')), 'ticket proyectado: solo las preguntas');
  await ventana('ticket', 'Ticket proyectado');
  await foto('13-ticket-proyectado');
  await cerrar();
  await tecla('F4', { pausa: 900 });

  /* ---------- glosario ---------- */
  const escribir = async (t) => {
    await js(`(()=>{const i=document.querySelector('#glosario .gl-buscar'); i.focus(); i.select();})()`);
    await c.enviar('Input.insertText', { text: t });
    await esperar(500);
  };
  const ids = () => js(`[...document.querySelectorAll('#glosario .gl-item')].map((e)=>e.dataset.id)`);
  await ir('enlace-covalente', 1500);
  await tecla('g', { pausa: 900 });
  await ventana('glosario', 'Glosario');
  await foto('14-glosario');
  await escribir('enlace ionico');
  comprobar((await ids())[0] === 'enlace-ionico', `“enlace ionico” → ${(await ids()).slice(0, 3).join(', ')}`);
  await escribir('clor');
  comprobar((await ids()).slice(0, 6).includes('calor'), `“clor” encuentra calor: ${(await ids()).slice(0, 6).join(', ')}`);
  await escribir('');
  await js(`(()=>{const i=document.querySelector('#glosario .gl-buscar'); i.value=''; i.dispatchEvent(new Event('input'));})()`);
  await clic('#glosario .gl-curso .segb', '1.° medio', { pausa: 500 });
  comprobar((await ids()).includes('mol') && !(await ids()).includes('pararrayos'), 'filtro 1.° medio');
  await clic('#glosario .gl-eje .segb', 'Habilidades', { pausa: 500 });
  comprobar((await ids()).length === 21, `21 habilidades científicas (${(await ids()).length})`);
  await foto('15-glosario-habilidades');
  await clic('#glosario .gl-eje .segb', 'Todo', { pausa: 500 });
  await escribir('enlace ionico');
  await clic('#glosario .gl-item[data-id="enlace-ionico"] .gl-ir', '', { pausa: 1500 });
  comprobar((await js(`location.hash`)) === '#enlace-ionico' && !(await visible('#glosario')), '«Ver en la app» abre Enlace iónico y cierra el glosario');

  /* ---------- teclado dentro de las ventanas ---------- */
  await clic('#btnClase');
  await clic('#claseCaja .cl-op', 'Cuaderno', { pausa: 700 });
  comprobar(await visible('#cuaderno'), 'desde «Clase» se abre el cuaderno');
  let fuera = 0;
  for (let i = 0; i < 25; i++) { await tecla('Tab', { pausa: 30 }); if (!(await js(`!!document.activeElement.closest('#cuaderno')`))) fuera++; }
  comprobar(fuera === 0, 'Tab no sale de la ventana');
  await cerrar();
  comprobar(!(await visible('#cuaderno')) && (await js(`document.activeElement?.id`)) === 'btnMas', 'Esc la cierra y el foco vuelve a «Más»');

  /* ---------- escribir no mueve la escena ---------- */
  await ir('enlace-formacion', 2500);
  const escena = () => js(`(()=>{const a=__em3d; let n=0; a.scene.traverseVisible((o)=>{if(o.isMesh) n++;}); return { camara: a.camera.position.toArray().map((v)=>v.toFixed(2)).join(), mallas: n, seccion: a.modoId + '/' + a.subId };})()`);
  await tecla('n', { pausa: 900 });
  const e0 = await escena();
  for (const k of 'wasd 1 2 e gt') await tecla(k, { pausa: 60 });
  const escrito = await js(`document.querySelector('#cuaderno .cu-nueva').value`);
  await tecla('z', { modifiers: 2, pausa: 200 });
  await tecla('Delete', { pausa: 200 });
  await esperar(900);
  const e1 = await escena();
  comprobar(escrito === 'wasd 1 2 e gt', `lo escrito queda en la nota (“${escrito}”)`);
  comprobar(e0.camara === e1.camara && e0.mallas === e1.mallas && e0.seccion === e1.seccion, `la cámara y los átomos no cambian (${e0.mallas} piezas)`);
  comprobar(!(await visible('#ticket')) && !(await visible('#glosario')), '“g” y “t” dentro de una nota no abren nada');
  await cerrar();

  /* ---------- 8B: flechas en las barras de pestañas ---------- */
  const foco = () => js(`(()=>{const e=document.activeElement; return e ? (e.getAttribute('role') || e.tagName) + ':' + (e.innerText || e.id || '').replace(/\\s+/g,' ').trim() : '';})()`);
  const enfocar = (sel) => js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); e.focus(); return true;})()`);
  const paradas = (sel) => js(`document.querySelectorAll(${JSON.stringify(sel)} + ' [role=tab][tabindex="0"]').length`);
  const controlados = (sel) => js(`[...document.querySelectorAll(${JSON.stringify(sel)} + ' [role=tab]')].every((t)=>document.getElementById(t.getAttribute('aria-controls')))`);
  // con confirma, las flechas recorren la lista y Enter elige (las secciones del título)
  async function flechas(nombre, barra, lee, confirma = false) {
    if (confirma) { await enfocar('#btnSecciones'); await tecla('Enter', { pausa: 300 }); }
    await enfocar(`${barra} [role=tab][tabindex="0"]`);
    const a = await lee(), camara = await js(`__em3d.camera.position.toArray().map((v)=>v.toFixed(1)).join()`);
    comprobar((await paradas(barra)) === 1, `${nombre}: una sola parada de Tab`);
    comprobar(await controlados(barra), `${nombre}: cada pestaña dice qué controla (aria-controls)`);
    if (confirma) {
      await tecla('ArrowDown', { pausa: 200 });
      comprobar((await lee()) === a && (await foco()).startsWith('tab:'), `${nombre}: ↓ recorre la lista sin cambiar de sección (${await foco()})`);
      await tecla('Enter', { pausa: 1500 });
      comprobar((await lee()) !== a && !(await visible('#secciones')) && (await js(`document.activeElement?.id`)) === 'btnSecciones', `${nombre}: Enter elige, cierra la lista y el foco vuelve al título`);
      return camara;
    }
    await tecla('ArrowRight', { pausa: 1500 });
    const b = await lee();
    comprobar(b !== a && (await foco()).startsWith('tab:'), `${nombre}: → cambia de pestaña y el foco la sigue (${await foco()})`);
    await tecla('ArrowLeft', { pausa: 1500 });
    comprobar((await lee()) === a, `${nombre}: ← vuelve`);
    await tecla('End', { pausa: 1500 });
    const fin = await lee();
    await tecla('Home', { pausa: 1500 });
    comprobar(fin !== (await lee()), `${nombre}: Inicio y Fin van a la primera y a la última`);
    return camara;
  }
  await ir('nomenclatura-fabrica', 2000);
  await flechas('secciones del módulo', '#secciones .linea', () => js(`__em3d.subId`), true);
  await ir('modelos-dalton', 2500);
  await flechas('línea de tiempo', '#secciones .linea', () => js(`__em3d.subId`), true);
  await ir('libre', 2000);
  const cam0 = await flechas('laboratorio', '#panel [role=tablist]', () => texto('#panel [role=tab][aria-selected=true]'));
  comprobar(cam0 === (await js(`__em3d.camera.position.toArray().map((v)=>v.toFixed(1)).join()`)), 'las flechas en las pestañas no mueven la vista');

  /* ---------- 8B: Cómo se usa, Guía y Ajustes como ventanas ---------- */
  await ir('enlace-ionico', 1500);
  const inerte = () => js(`document.getElementById('arribaIzq').inert && document.getElementById('lienzo').inert`);
  async function ventanaApp(boton, id, nombre) {
    await enfocar(boton);
    await clic(boton, '', { pausa: 700 });
    comprobar(await visible(`#${id}`), `${nombre}: se abre`);
    comprobar(await js(`!!document.activeElement.closest('#${id}')`), `${nombre}: el foco entra a la ventana`);
    comprobar(await inerte(), `${nombre}: lo de atrás queda inactivo (inert)`);
    let sale = 0;
    for (let i = 0; i < 12; i++) { await tecla('Tab', { pausa: 25 }); if (!(await js(`!!document.activeElement.closest('#${id}')`))) sale++; }
    comprobar(sale === 0, `${nombre}: Tab no sale de la ventana`);
    await foto(`20-${id}`);
  }
  async function cierraYVuelve(id, vuelta, nombre) {
    await cerrar();
    comprobar(!(await visible(`#${id}`)) && !(await inerte()) && (await js(`document.activeElement?.id`)) === vuelta, `${nombre}: Esc la cierra y el foco vuelve a su botón`);
  }
  await ventanaApp('#btnAyuda', 'ayuda', 'Cómo se usa');
  await clic('#abrirGuia', '', { pausa: 700 });
  comprobar(await visible('#guia') && !(await visible('#ayuda')), 'de «Cómo se usa» se pasa a la Guía');
  await cierraYVuelve('guia', 'btnMas', 'Guía');
  await ventanaApp('#btnAjustes', 'ajustes', 'Ajustes');
  await cierraYVuelve('ajustes', 'btnMas', 'Ajustes');
  await tecla('F1', { pausa: 500 });
  comprobar(await visible('#ayuda'), 'F1 abre «Cómo se usa»');
  await tecla('F1', { pausa: 500 });
  comprobar(!(await visible('#ayuda')), 'F1 la cierra');

  /* ---------- 8B: movimiento reducido ---------- */
  await c.enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await ir('enlace-redes', 2200);
  comprobar((await js(`__em3d.controls.autoRotate`)) === false, 'con movimiento reducido, las redes no giran solas');
  await c.enviar('Emulation.setEmulatedMedia', { features: [] });
  await ir('enlace-covalente', 800); await ir('enlace-redes', 2200);
  comprobar((await js(`__em3d.controls.autoRotate`)) === true, 'sin esa preferencia, giran como siempre');

  /* ---------- 8B: portada en celular chico: la firma va al final y no cruza las tarjetas ---------- */
  if (W === 1366) {
    for (const [w, a] of [[360, 740], [375, 667]]) {
      await ponerTam([w, a]);
      await ir('inicio-tarjetas', 1500);
      const cruces = () => js(`(()=>{const p=document.getElementById('portada'), e=p.querySelector('.pt-esquina').getBoundingClientRect(); return [...p.querySelectorAll('.tarjeta, .pt-pie .btn, .pt-marca, .pt-filtro')].filter((t)=>{const r=t.getBoundingClientRect(); return r.width && Math.min(r.right,e.right)-Math.max(r.left,e.left) > 2 && Math.min(r.bottom,e.bottom)-Math.max(r.top,e.top) > 2;}).length;})()`);
      const alto = await js(`document.getElementById('portada').scrollHeight - document.getElementById('portada').clientHeight`);
      let malos = 0;
      for (let i = 0; i <= 5; i++) {
        await js(`document.getElementById('portada').scrollTop = ${Math.round((alto * i) / 5)}`);
        await esperar(200);
        malos += await cruces();
        if (i === 0 || i === 5) await captura(`21-portada-${w}x${a}-${i ? 'fin' : 'inicio'}`);
      }
      comprobar(malos === 0, `portada ${w}×${a}: la firma y la versión no cruzan nada al deslizar (${alto} px de deslizamiento)`);
      comprobar(await js(`getComputedStyle(document.querySelector('#portada .pt-esquina')).position`) === (alto > 0 ? 'static' : 'fixed'), `portada ${w}×${a}: firma ${alto > 0 ? 'al final' : 'fija abajo'}`);
      await js(`document.getElementById('portada').scrollTop = 0`);
      await esperar(300);
      await sinSolapes(`portada ${w}×${a}`);
    }
    await ponerTam([W, H]);
  }

  /* ---------- Laboratorio libre: nombres ---------- */
  await ir('libre', 2000);
  for (const [k, nombre, archivo] of [['h2so4', 'ácido sulfúrico', '16-lab-h2so4'], ['nacl', 'cloruro de sodio', '17-lab-nacl']]) {
    await js(`(()=>{const m=__em3d.extra.mundoLab; m.limpiar(); __em3d.ficha.ocultar(); m.agregarMolecula(${JSON.stringify(k)});})()`);
    await esperar(1500);
    await clic('#arribaCentro button', '¿Qué construí?', { pausa: 800 });
    const t = await texto('#ficha');
    comprobar(/Nombres \(OA 19\)/i.test(t) && t.toLowerCase().includes(nombre), `«¿Qué construí?» nombra ${k}: ${nombre}`);
    await foto(archivo);
  }
  await clic('#ficha .ficha-acc .btn', 'Practicar', { pausa: 1500 });
  comprobar((await js(`__em3d.modoId + '/' + __em3d.subId`)) === 'nomenclatura/nombres', 'el enlace lleva a practicar nombres');

  /* ---------- las 92 secciones con el modo docente encendido (solo a 1366×768, el proyector más justo) ---------- */
  if (W !== 1366) return;
  await tecla('F4', { pausa: 1200 });
  let conSolapes = 0;
  const sinNombre = new Set();
  for (const s of SECCIONES) {
    await ir(s, 1400);
    await mouseFuera();
    // todo botón que solo tiene un dibujo lleva nombre (aria-label o title)
    for (const x of await js(`[...document.querySelectorAll('#app button')].filter((b)=>b.getClientRects().length && !b.textContent.trim() && !b.getAttribute('aria-label') && !b.title && !b.getAttribute('aria-labelledby')).map((b)=>b.className || b.id)`)) sinNombre.add(`${s}: ${x}`);
    let x = await solapes();
    if (x.length) { await esperar(1200); x = await solapes(); }
    if (x.length) { conSolapes++; falla(`docente · ${s}: ${x.join(' · ')}`); await foto(`18-solape-${s}`); }
    if (s === 'modelos-comparar' || s === 'tabla-armar') await foto(`19-docente-${s}`);
  }
  comprobar(!conSolapes, `modo docente: ${SECCIONES.length} secciones sin solapes`);
  comprobar(!sinNombre.size, `todos los botones con dibujo tienen nombre${sinNombre.size ? `: ${[...sinNombre].slice(0, 12).join(' · ')}` : ''}`);
  await tecla('F4', { pausa: 900 });
}
