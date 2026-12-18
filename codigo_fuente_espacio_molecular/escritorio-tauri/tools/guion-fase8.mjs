// Fase 8A (herramientas transversales): botón «Clase», modo docente, cuaderno (imagen, datos, CSV, PNG), ticket de
// salida, glosario, teclado y nombres en el Laboratorio libre. Se corre con probar-clics.mjs:
//   node tools/probar-clics.mjs --guion=fase8 --salida=fase8 --tamanos=1366x768,1920x1080,844x390
import fs from 'node:fs';
import path from 'node:path';
import { ayudantes } from './guion-comun.mjs';
import { SECCIONES } from './edge.mjs';
import { OAS } from '../../src/curriculo.js';

export async function correr(h) {
  const { c, js, esperar, log, falla, comprobar, clic, mouseFuera, captura, solapes, ir } = h;
  const [W, H] = h.tam;
  const chico = H < 520;
  const { jugar } = ayudantes(h);
  const DIR = path.resolve(import.meta.dirname, '..', 'verificacion', 'fase8');
  const BAJADAS = path.join(DIR, `bajadas-${W}`);
  fs.rmSync(BAJADAS, { recursive: true, force: true });
  fs.mkdirSync(BAJADAS, { recursive: true });
  const foto = (n) => captura(`${n}_${W}`);

  const CODIGOS = { F2: 113, F4: 115, PageUp: 33, PageDown: 34, Tab: 9, Escape: 27, Delete: 46 };
  async function tecla(key, { modifiers = 0, pausa = 350 } = {}) {
    const letra = key.length === 1;
    const base = { key, modifiers, code: letra ? (/\d/.test(key) ? `Digit${key}` : key === ' ' ? 'Space' : `Key${key.toUpperCase()}`) : key, windowsVirtualKeyCode: letra ? key.toUpperCase().charCodeAt(0) : CODIGOS[key] };
    await c.enviar('Input.dispatchKeyEvent', { type: letra && !modifiers ? 'keyDown' : 'rawKeyDown', ...base, ...(letra && !modifiers ? { text: key } : {}) });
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
  comprobar(await visible('#btnClase'), 'el botón «Clase» está a la vista');
  await sinSolapes('sección con el botón «Clase»');
  await clic('#btnClase');
  comprobar((await cuantos('#claseCaja .cl-op')) === 4 && await visible('#claseCaja'), '«Clase» abre sus 4 herramientas');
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
    return;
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
    await mouseFuera();
  }
  await ir('sustancias-alotropos', 2000);
  await jugar(900);
  comprobar(await visible('#anuncio .preg'), 'alótropos: sale la pregunta de cierre');
  const primera = await js(`document.querySelector('#anuncio .preg > .btn').textContent`);
  await preguntaOculta('alótropos', '#anuncio', primera, '03-alotropos');

  await ir('conservacion-abierto', 2000);
  await jugar(900);
  comprobar(await visible('#anuncio .preg'), 'sistema abierto y cerrado: sale la pregunta de cierre');
  await preguntaOculta('conservación', '#anuncio', await js(`document.querySelector('#anuncio .preg > .btn').textContent`), '04-conservacion');

  await ir('modelos-cuatro', 2500);
  await jugar(1200);
  comprobar(await visible('#barra .preg'), 'cuatro elementos: sale la pregunta');
  await preguntaOculta('cuatro elementos', '#barra', 'No', '05-cuatro');

  await ir('tabla-propiedades', 2000);
  await clic('#app .segb', 'Predice y prueba', { pausa: 700 });
  await clic('#barra .baccion', '', { pausa: 700 });
  if (await visible('#barra .preg .btn')) {
    await clic('#barra .preg .btn', '', { pausa: 500 });
    let hay = false;
    for (let i = 0; i < 40 && !hay; i++) { await esperar(500); hay = await visible('#barra .preg .mostrar-resp'); }
    comprobar(hay, 'metales: al terminar la prueba ofrece «Mostrar respuesta»');
    comprobar(!/Acertaste|No fue así/.test(await texto('#barra')), 'metales: no dice si acertó antes de mostrar');
    await foto('06-metales-oculta');
    await clic('#barra .preg .mostrar-resp', '', { pausa: 700 });
    comprobar(/Acertaste|No fue así/.test(await texto('#barra')), 'metales: «Mostrar respuesta» dice si acertó');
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
  comprobar(!(await visible('#cuaderno')) && (await js(`document.activeElement?.id`)) === 'btnClase', 'Esc la cierra y el foco vuelve a «Clase»');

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
  for (const s of SECCIONES) {
    await ir(s, 1400);
    await mouseFuera();
    let x = await solapes();
    if (x.length) { await esperar(1200); x = await solapes(); }
    if (x.length) { conSolapes++; falla(`docente · ${s}: ${x.join(' · ')}`); await foto(`18-solape-${s}`); }
    if (s === 'modelos-comparar' || s === 'tabla-armar') await foto(`19-docente-${s}`);
  }
  comprobar(!conSolapes, `modo docente: ${SECCIONES.length} secciones sin solapes`);
  await tecla('F4', { pausa: 900 });
}
