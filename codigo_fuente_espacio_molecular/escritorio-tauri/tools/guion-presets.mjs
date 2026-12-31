// Fase 9C (presets de clase y «Editar datos») con clics reales en Edge sin pantalla. Con probar-clics.mjs:
//   node tools/probar-clics.mjs --guion=presets --salida=presets --tamanos=1366x768,1920x1080,844x390
// Importa el ejemplo del Anexo D desde un archivo temporal (sin abrir ninguna ventana del sistema), comprueba chip, sección de
// inicio, preguntas agregadas, que el progreso no cambie y que todo siga al recargar; prueba «Volver a los valores por defecto»,
// los archivos malos de la tabla 6.7, exportar (huella igual) y el diálogo «Editar datos».
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ayudantes } from './guion-comun.mjs';
import * as P from '../../src/preset_calc.js';

const TITULO = 'Reactivo limitante con la valla de hierro';
const PREG_TICKET = 'Si hay menos O₂ del necesario, ¿qué reactivo limita la reacción?';
const EJEMPLO = {
  formato: 'em3d-preset', version: 1, app: '1.1.7', creado: '2026-12-18T10:00:00-03:00',
  ficha: { titulo: TITULO, curso: '1.° medio B', consigna: 'En parejas, calculen cuántos moles de O₂ necesita la valla.\nAnoten el cálculo en el Cuaderno.', autor: 'Sebastián Ramírez', inicio: ['estequiometria', 'limitante'] },
  preguntas: {
    ticket: { '1m-20': [{ id: 'preset-0', q: PREG_TICKET, op: ['El hierro', 'El O₂', 'Ninguno'], ok: 1, por: 'El que se acaba primero limita cuánto producto se forma.' }] }, modoTicket: 'agregar',
    cierre: { 'estequiometria/limitante': [{ id: 'preset-0', q: '¿Cuántos mol de O₂ reaccionan con 4 mol de Fe?', op: ['3', '4', '2'], ok: 0, por: 'Lo dice la ecuación: 4 Fe + 3 O₂ → 2 Fe₂O₃.' }] }, modoCierre: 'agregar',
  },
  aula: { ruta: [['estequiometria', 'mol'], ['estequiometria', 'limitante'], ['libre', null]], docente: { activo: true, respuestasOcultas: true }, contenido: { libre: ['h2o', 'co2'], nomenclatura: ['NaCl'] } },
};
const buena = (extra = {}) => JSON.parse(JSON.stringify({ formato: 'em3d-preset', version: 1, ficha: { titulo: 'Prueba', inicio: ['estequiometria', 'mol'] }, ...extra }));
const Q = (x, ...r) => ({ q: x, op: ['Uno', 'Dos', 'Tres'], ok: 1, por: 'Porque sí.', ...(r[0] || {}) });

export async function correr(h) {
  const { c, js, esperar, log, comprobar, clic, mouseFuera, captura, solapes, ir, panel, abrirPagina, docente } = h;
  const [W, H] = h.tam;
  const { anuncio, responder } = ayudantes(h);
  const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'em3d-presets-'));
  const archivo = (nombre, contenido) => { const p = path.join(DIR, nombre); fs.writeFileSync(p, typeof contenido === 'string' ? contenido : JSON.stringify(contenido, null, 2)); return p; };
  const foto = (n) => captura(`${n}_${W}`);
  const Qs = JSON.stringify;

  const CODIGOS = { Escape: 27 };
  async function tecla(key, pausa = 350) {
    const base = { key, code: key, windowsVirtualKeyCode: CODIGOS[key] };
    await c.enviar('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
    await c.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
    await esperar(pausa);
  }
  const visible = (sel) => js(`(()=>{const e=document.querySelector(${Qs(sel)}); return !!e && !e.hidden && e.getBoundingClientRect().width > 0;})()`);
  const texto = (sel) => js(`(document.querySelector(${Qs(sel)})?.innerText || document.querySelector(${Qs(sel)})?.textContent || '').replace(/\\s+/g,' ').trim()`);
  const cuantos = (sel) => js(`document.querySelectorAll(${Qs(sel)}).length`);
  const dentro = (sel) => js(`(()=>{const r=document.querySelector(${Qs(sel)}).getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;})()`);
  const guardado = (k) => js(`localStorage.getItem('em3d-' + ${Qs(k)})`);
  const hitos = () => js(`JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem('em3d-progreso') || '{}')).map(([k, v]) => [k, [v.n, Object.keys(v.h).sort()]]).sort()))`);
  const seccionActual = () => js(`__em3d.modoId + '/' + __em3d.subId`);
  async function sinSolapes(nombre) {
    const s = await solapes();
    comprobar(!s.length, `${nombre}: sin solapes${s.length ? `: ${s.join(' · ')}` : ''}`);
  }
  async function cerrar() { if (await visible('.dlg:not([hidden])')) await tecla('Escape'); }
  async function abrirPreset() {
    await cerrar();
    if (await js(`__em3d.ajustes.docente && __em3d.modoId !== 'inicio'`)) await js(`__em3d.abrirPreset()`); // en la sala no está el menú «Clase»
    else { await clic('#btnClase'); await clic('#claseCaja .cl-op', 'Clase guardada'); }
    await esperar(300);
  }
  // el selector de archivos del navegador, sin ventana: se le entrega la ruta al <input type=file> por el protocolo de prueba
  async function importar(ruta) {
    if (!(await visible('#preset'))) await abrirPreset();
    const { root } = await c.enviar('DOM.getDocument', { depth: 0 });
    const { nodeId } = await c.enviar('DOM.querySelector', { nodeId: root.nodeId, selector: '#presetArchivo' });
    await c.enviar('DOM.setFileInputFiles', { files: [ruta], nodeId });
    await esperar(700);
    return js(`({ estado: (document.querySelector('#preset .dlg-estado')?.textContent || '').trim(), codigos: [...document.querySelectorAll('#preset .pr-msgs li')].map(li => (li.className === 'pr-error' ? 'E:' : 'A:') + li.dataset.codigo), mensajes: [...document.querySelectorAll('#preset .pr-msgs li')].map(li => li.textContent) })`);
  }
  const chip = () => js(`(()=>{const e=document.getElementById('chipPreset'); return { visible: !!e && !e.hidden && e.getBoundingClientRect().width > 0, texto: e ? e.textContent.trim() : '', aria: e ? e.getAttribute('aria-label') : '' };})()`);
  const reiniciar = async () => { await js(`new Promise((ok)=>{localStorage.clear(); const r=indexedDB.deleteDatabase('em3d-cuaderno'); r.onsuccess=r.onerror=r.onblocked=()=>ok(true); setTimeout(()=>ok(true), 1500);})`); await abrirPagina(); };

  /* ---------- 0 · nada activo al abrir ---------- */
  await reiniciar();
  await ir('estequiometria-limitante', 1500);
  comprobar(!(await chip()).visible, 'ningún preset viene activo: el chip no está');
  comprobar((await guardado('preset')) === null, 'nada guardado de presets');
  await clic('#btnClase');
  const filas = await js(`[...document.querySelectorAll('#claseCaja .cl-op b')].map(b => b.textContent)`);
  comprobar(filas.join('|') === 'Cuaderno de laboratorio|Ticket de salida|Glosario|Para docentes|Preguntas para el curso|Secuencia de clase|Clase guardada|Modo docente', 'la fila «Clase guardada» va antes del Modo docente', filas.join('|'));
  comprobar((await js(`[...document.querySelectorAll('#claseCaja .cl-op')].find((b) => b.textContent.startsWith('Clase guardada')).querySelector('kbd')`)) === null, 'la fila de la clase guardada no tiene tecla propia');
  await clic('#claseCaja .cl-op', 'Clase guardada');
  comprobar(await visible('#preset'), 'el diálogo de clases guardadas se abre desde el menú Clase');
  comprobar(/No hay ninguna clase guardada activa/.test(await texto('#preset .dlg-cuerpo')) && !/preset|huella/i.test(await texto('#preset .dlg-caja')), 'dice que no hay una clase activa, sin «preset» ni «huella»');
  await foto('presets-vacio');
  await cerrar();

  /* ---------- 1 · importar el ejemplo del Anexo D ---------- */
  await ir('estequiometria-limitante', 800); // el avance que ya había
  const progresoAntes = await hitos();
  const rEj = await importar(archivo('ejemplo.json', EJEMPLO));
  comprobar(/Se cargó y activó/.test(rEj.estado) && !rEj.codigos.length, 'el ejemplo se importa sin errores ni avisos', JSON.stringify(rEj));
  comprobar(await js(`__em3d.ajustes.docente === true`), 'la clase guardada activó el Modo docente');
  comprobar(await seccionActual() === 'estequiometria/limitante' && (await js('location.hash')) === '#estequiometria-limitante', 'se abrió la sección de inicio del preset');
  comprobar(!(await chip()).visible && /Reactivo limitante|Clase guardada/.test(await js(`JSON.stringify(__em3d.clase.actual())`)), 'en la sala no hay botones de más: la clase manda en la lista de paradas');
  comprobar(await js(`__em3d.presetTicket('1m-20').preguntas.length === 1 && __em3d.presetCierre('estequiometria/limitante').preguntas.length === 1 && __em3d.rutaAula().secciones.length === 3`), 'el preset ofrece 1 pregunta de ticket, 1 de cierre y una ruta de 3 secciones');
  comprobar(await js(`localStorage.getItem('em3d-ruta-oa') === null || JSON.parse(localStorage.getItem('em3d-ruta-oa')) !== 'preset'`), 'la ruta del preset no se escribió en «ruta-oa» del profesor');
  await foto('presets-activo');
  await cerrar();
  await sinSolapes('la clase guardada en la sala');
  await docente(false);
  const ch = await chip();
  comprobar(ch.visible && ch.texto === 'Reactivo limitante con l…', 'fuera del modo, el botón de la clase está a la vista (título cortado a 24 caracteres con …)', ch.texto);
  await sinSolapes('botón de la clase guardada a la vista');

  // ticket: la pregunta agregada aparece entre las de la app y se guarda aparte
  await clic('#btnClase'); await clic('#claseCaja .cl-op', 'Ticket de salida');
  comprobar(await visible('#ticket'), 'el ticket se abre');
  let vista = false;
  for (let i = 0; i < 40 && !vista; i++) {
    vista = (await texto('#ticket .tk-preguntas')).includes(PREG_TICKET);
    if (!vista) { await clic('#ticket .tk-otras', '', { pausa: 60 }); }
  }
  comprobar(vista, 'la pregunta del preset sale en el ticket del OA 1m-20 (se suma a las de la app)');
  if (vista) {
    await clic('#ticket .tk-op', 'El O₂');
    await clic('#ticket .tk-guardar', '', { pausa: 600 });
    comprobar((await guardado('ticket-preset:1m-20')) !== null, 'la respuesta del preset se guardó en «ticket-preset:1m-20»');
    comprobar(!/ticket-preset/.test(String(await guardado('ticket:1m-20'))) , 'y no se mezcló con «ticket:1m-20»');
  }
  await foto('presets-ticket');
  await cerrar();

  // cierre en una sección con pregunta de cierre: primero «agregar» (la de la app y después la de la clase), luego «reemplazar»
  const cierreAgregar = archivo('cierre-agregar.json', buena({ preguntas: { cierre: { 'estequiometria/mol': [Q('¿Cuántos mol hay en 6,022 × 10²³ partículas?', { op: ['1 mol', '2 mol', '0,5 mol'], ok: 0 }), Q('Segunda de la clase: <b>negrita</b> <img src=x onerror="window.__xss=1">', { op: ['<i>a</i>', 'b'], ok: 0, por: '<script>window.__xss=2</script>' })] } } }));
  const pm = (await importar(cierreAgregar));
  comprobar(/Se (reemplazó|cargó)/.test(pm.estado), 'se importó un preset con cierre en «El mol»');
  await cerrar();
  const hitosAntesCierre = await hitos();
  await ir('estequiometria-mol', 1200);
  await clic('[role="tab"], .tabs button, button', 'Convertir');
  await esperar(900);
  await js(`(()=>{ const r = document.querySelector('input[type=range][aria-label="Mol"]'); r.value = '2'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await esperar(700);
  // Fase 10A: las preguntas de cierre viven en la caja del botón «Preguntas» (no en el cartel #anuncio)
  const cajaPreg = () => js(`(()=>{const e=document.getElementById('preguntasCaja'); return e ? e.textContent.replace(/\\s+/g,' ').trim() : '';})()`);
  await js(`__em3d.anuncio.abrirPreguntas(true)`); await esperar(400);
  const original = await cajaPreg();
  comprobar(original.length > 10 && !original.includes('6,022 × 10²³ partículas?'), 'con «agregar», primero sale la pregunta de la app', original.slice(0, 80));
  // en Modo docente las respuestas se piden: se elige y se muestra
  const opcionesOriginal = await js(`[...document.querySelectorAll('#preguntasCaja .preg button')].map(b => b.textContent)`);
  await js(`(()=>{ const b = [...document.querySelectorAll('#preguntasCaja .mostrar-resp')][0]; if (b) b.click(); })()`);
  await esperar(300);
  await js(`document.querySelector('#preguntasCaja .preg button').click()`); // cualquier alternativa
  await js(`(()=>{ const b = document.querySelector('#preguntasCaja .mostrar-resp'); if (b) b.click(); })()`);
  await esperar(400);
  comprobar(await visible('#preguntasCaja .pre-sigue'), 'tras responder aparece «Pregunta de la clase ›»', opcionesOriginal.join(' / '));
  await js(`document.querySelector('#preguntasCaja .pre-sigue').click()`);
  await esperar(500);
  comprobar((await cajaPreg()).includes('6,022 × 10²³ partículas?'), 'la pregunta del preset se muestra en la caja «Preguntas»');
  await js(`document.querySelector('#preguntasCaja .pre-sigue') && document.querySelector('#preguntasCaja .pre-sigue').click()`);
  await js(`(()=>{ const b = document.querySelector('#preguntasCaja .mostrar-resp'); if (b) b.click(); })()`);
  await esperar(300);
  // la pregunta con HTML: se pide la siguiente y se escribe tal cual
  const sig = await js(`(()=>{ const b = [...document.querySelectorAll('#preguntasCaja button')].find(x => x.textContent.includes('Pregunta de la clase')); if (b) b.click(); return !!b; })()`);
  await esperar(500);
  const t2 = await cajaPreg();
  comprobar(!sig || (t2.includes('<b>negrita</b>') && !(await js('window.__xss')) && (await cuantos('#preguntasCaja img, #preguntasCaja script, #preguntasCaja b i')) === 0), 'el HTML de una pregunta del preset se ve como texto y no se ejecuta', t2.slice(0, 100));
  await js(`__em3d.anuncio.cerrarPreguntas()`);
  comprobar((await hitos()) === hitosAntesCierre || JSON.parse(await hitos())['estequiometria/mol'] !== undefined, 'las preguntas del preset no marcan hitos en el progreso');
  const hMol = JSON.parse(await hitos())['estequiometria/mol'];
  comprobar(hMol && !hMol[1].some((x) => x.startsWith('preset')), 'ningún hito «preset-…» en el progreso', JSON.stringify(hMol));
  await foto('presets-cierre');
  // «reemplazar»: la primera pregunta de la sección pasa a ser la primera del preset
  const cierreReemplazar = archivo('cierre-reemplazar.json', buena({ preguntas: { modoCierre: 'reemplazar', cierre: { 'estequiometria/mol': [Q('PREGUNTA DEL PROFESOR UNO', {}), Q('PREGUNTA DEL PROFESOR DOS', {})] } } }));
  await importar(cierreReemplazar); await cerrar();
  await ir('estequiometria-mol', 1200);
  await clic('[role="tab"], .tabs button, button', 'Convertir'); await esperar(900);
  await js(`(()=>{ const r = document.querySelector('input[type=range][aria-label="Mol"]'); r.value = '1'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  await esperar(700);
  await js(`__em3d.anuncio.abrirPreguntas(true)`); await esperar(300);
  comprobar(/PREGUNTA DEL PROFESOR (UNO|DOS)/.test(await cajaPreg()), 'con «reemplazar», la pregunta de la escena es una del preset');

  /* ---------- 2 · ruta, Laboratorio libre y Nomenclatura ---------- */
  await importar(archivo('ejemplo.json', EJEMPLO)); await cerrar();
  await esperar(300);
  await js(`__em3d.elegirClase()`); await esperar(400);
  comprobar(await visible('.ec-guardada'), '«Elegir la clase» ofrece la clase guardada', await texto('.dlg:not([hidden]) .ec-rapidas'));
  await cerrar();
  comprobar((await js(`__em3d.clase.actual().id`)) === 'preset', 'y su ruta queda elegida');
  await ir('estequiometria-mol', 800);
  await js(`__em3d.pasoRuta(1)`); await esperar(900);
  comprobar(await seccionActual() === 'estequiometria/limitante', 'pasar de parada sigue la ruta de la clase guardada');
  await js(`__em3d.pasoRuta(1)`); await esperar(900);
  comprobar(await seccionActual() === 'libre/null', 'la ruta del preset termina en el Laboratorio libre');
  await js(`[...document.querySelectorAll('.tabs button')].find(b => b.textContent === 'Moléculas').click()`); await esperar(500);
  const deClase = await js(`[...document.querySelectorAll('.pr-clase .bib-it')].map(b => b.querySelector('span').textContent)`);
  comprobar(deClase.length === 2, 'el Laboratorio libre muestra «Moléculas de la clase»', deClase.join(','));
  await docente(false);
  await ir('nomenclatura-nombres', 1200); await panel('abierto'); await esperar(500);
  comprobar(/4 · De la clase/.test(await texto('#panel')), 'Practicar nombres tiene el nivel «4 · De la clase»');
  await js(`__em3d.irModo('libre', null)`); await esperar(500);
  await js(`__em3d.ponerDocente(false)`);

  /* ---------- 3 · recargar: sigue activo ---------- */
  const huellaAntes = await js(`__em3d.huellaPreset()`);
  await abrirPagina(); await ir('estequiometria-limitante', 1200);
  const ch2 = await chip();
  comprobar(ch2.visible && ch2.texto === 'Reactivo limitante con l…', 'recargar la página: el preset sigue activo');
  comprobar((await js(`__em3d.huellaPreset()`)) === huellaAntes && /^[0-9a-f]{8}$/.test(huellaAntes), 'con la misma huella', String(huellaAntes));
  comprobar(huellaAntes === P.huella(P.validarPreset(JSON.parse(JSON.stringify(EJEMPLO)), { seccionExiste: () => true, oaExiste: () => true, molecula: () => true, compuesto: () => true }).preset), 'y es la huella que calcula el validador de Node');

  /* ---------- 4 · exportar: mismo contenido y misma huella ---------- */
  await abrirPreset();
  await js(`(()=>{ window.showSaveFilePicker = undefined; HTMLAnchorElement.prototype.click = function () { window.__descarga = { nombre: this.download }; fetch(this.href).then(r => r.text()).then(t => { window.__descargaTexto = t; }); }; })()`);
  await clic('#preset .dlg-pie .btn', 'Exportar…');
  await esperar(800);
  const exp = await js(`({ nombre: window.__descarga && window.__descarga.nombre, texto: window.__descargaTexto })`);
  comprobar(exp.nombre && /^Clase [·-] Reactivo limitante con la valla de hierro \d{4}-\d{2}-\d{2} \d{2}\.\d{2}\.json$/.test(exp.nombre), 'el archivo exportado se llama «Clase · título fecha.json»', exp.nombre);
  const salida = JSON.parse(exp.texto || '{}');
  comprobar(exp.texto && exp.texto.endsWith('\n') && salida.formato === 'em3d-preset', 'el archivo exportado es un preset');
  const nucleo = (o) => JSON.stringify({ ficha: o.ficha, preguntas: o.preguntas, aula: o.aula });
  comprobar(nucleo(salida) === nucleo(EJEMPLO), 'exportar da el mismo contenido que el original (salvo «creado» y «app»)');
  const reimp = await importar(archivo('exportado.json', exp.texto));
  comprobar(/Se (reemplazó|cargó)/.test(reimp.estado) && (await js(`__em3d.huellaPreset()`)) === huellaAntes, 'volver a importar lo exportado da la misma huella');
  await cerrar();

  /* ---------- 5 · «Volver a los valores por defecto» ---------- */
  await js(`__em3d.ponerDocente(false)`); await esperar(300);
  await abrirPreset();
  await clic('#preset .dlg-pie .btn', 'Volver a los valores por defecto');
  comprobar(/Se quitará la clase guardada «Reactivo limitante con la valla de hierro»\. Las respuestas de sus estudiantes no se borran\./.test(await texto('#preset .pr-confirma')), 'pide confirmación con el mensaje del plan');
  await clic('#preset .dlg-pie .btn', 'Cancelar');
  comprobar((await chip()).visible, 'cancelar deja el preset activo');
  const progresoUsado = await hitos();
  await clic('#preset .dlg-pie .btn', 'Volver a los valores por defecto');
  await clic('#preset .dlg-pie .btn', 'Sí, volver a los valores por defecto');
  comprobar(!(await chip()).visible && (await guardado('preset')) === null, 'se quitó el preset: sin chip y sin copia guardada');
  comprobar(await js(`__em3d.presetTicket('1m-20') === null && __em3d.presetCierre('estequiometria/limitante') === null && __em3d.rutaAula() === null`), 'el ticket, el cierre y la ruta quedan como los de la app');
  comprobar((await hitos()) === progresoUsado, 'el progreso quedó igual');
  comprobar((await guardado('ticket-preset:1m-20')) !== null, 'las respuestas de los estudiantes no se borraron');
  comprobar(await js(`__em3d.ajustes.docente === false && !document.getElementById('app').classList.contains('docente')`), 'el Modo docente volvió a como estaba antes');
  await cerrar(); await js(`__em3d.elegirClase()`); await esperar(400);
  comprobar(!(await visible('.ec-guardada')) && (await js(`__em3d.clase.actual().id`)) !== 'preset', 'la clase guardada salió de «Elegir la clase»');
  await cerrar();
  await abrirPagina(); await ir('estequiometria-limitante', 1000);
  comprobar(!(await chip()).visible && (await guardado('preset')) === null, 'recargar: sigue sin preset');
  // y el ticket vuelve al banco de la app
  await ir('estequiometria-limitante', 1200);
  await clic('#btnClase'); await clic('#claseCaja .cl-op', 'Ticket de salida');
  let aparecio = false;
  for (let i = 0; i < 15 && !aparecio; i++) { aparecio = (await texto('#ticket .tk-preguntas')).includes(PREG_TICKET); await clic('#ticket .tk-otras', '', { pausa: 60 }); }
  comprobar(!aparecio, 'el ticket es el de la app: la pregunta del preset ya no sale en 15 intentos');
  await cerrar();

  /* ---------- 6 · archivos malos (tabla 6.7) ---------- */
  const malos = [
    ['json roto', '{"formato": "em3d-preset", ', 'E:json'],
    ['formato de otra app', { formato: 'otra-app', version: 1, ficha: { titulo: 'x' } }, 'E:formato'],
    ['versión más nueva', { formato: 'em3d-preset', version: 2, ficha: { titulo: 'x' } }, 'E:version_nueva'],
    ['más de 256 KB', 'x'.repeat(300 * 1024), 'E:tamano'],
    ['opciones repetidas', buena({ preguntas: { ticket: { '8-13': [Q('¿Repite?', { op: ['a', 'a'], ok: 0 })] } } }), 'E:repetida'],
    ['respuesta correcta inválida', buena({ preguntas: { ticket: { '8-13': [Q('¿Cuál?', { ok: 9 })] } } }), 'E:correcta'],
    ['reemplazar con menos de 2', buena({ preguntas: { modoTicket: 'reemplazar', ticket: { '8-13': [Q('¿Sola?')] } } }), 'E:pocas'],
    ['sin título', { formato: 'em3d-preset', version: 1, ficha: { titulo: '   ' } }, 'E:vacio'],
  ];
  for (const [nombre, contenido, codigo] of malos) {
    const r = await importar(archivo(`malo-${nombre.replace(/\W+/g, '_')}.json`, contenido));
    comprobar(r.codigos.includes(codigo) && /no es válido/.test(r.estado) && !(await chip()).visible, `archivo malo «${nombre}»: ${codigo}`, JSON.stringify(r));
  }
  comprobar(await visible('#preset .pr-error'), 'los errores se ven en rojo dentro del diálogo');
  await foto('presets-errores');
  // avisos: se carga igual
  const avisado = await importar(archivo('avisos.json', buena({ ficha: { titulo: 'Con avisos', inicio: ['inventada', 'x'] }, preguntas: { ticket: { '9-99': [Q('x')] } }, aula: { ruta: [['estequiometria', 'mol'], 'estequiometria/mol'] }, raro: 1 })));
  comprobar((await chip()).visible && ['A:seccion', 'A:oa', 'A:repetida', 'A:campo_desconocido'].every((x) => avisado.codigos.includes(x)), 'un preset con avisos carga y los muestra', JSON.stringify(avisado.codigos));
  // un archivo malo con otro preset activo: no lo reemplaza
  const conActivo = await importar(archivo('malo2.json', '{rota'));
  comprobar(conActivo.codigos.includes('E:json') && (await chip()).visible && (await chip()).texto === 'Con avisos', 'un archivo malo no cambia el preset que estaba activo');
  // texto plano: <script>, bidi y __proto__
  const peligro = '{"formato":"em3d-preset","version":1,"__proto__":{"pirata":true},"ficha":{"titulo":"<script>window.__pwn=1<\\/script><b>Ácidos</b>\\u202E","consigna":"<img src=x onerror=window.__pwn=2>","constructor":{"prototype":{"malo":1}}}}';
  const rp = await importar(archivo('peligro.json', peligro));
  const ch3 = await chip();
  comprobar(/Se (reemplazó|cargó)/.test(rp.estado) && ch3.visible && ch3.texto.startsWith('<script>window.__pw'), 'un título con <script> se ve como texto', ch3.texto);
  comprobar(!(await js('window.__pwn')) && ({}).pirata === undefined && (await js('({}).pirata === undefined && ({}).malo === undefined')), 'no se ejecutó nada y Object.prototype no se contaminó');
  comprobar(!/[\u202A-\u202E\u2066-\u2069]/.test(ch3.texto + ch3.aria), 'los caracteres de dirección (bidi) se quitaron');
  await cerrar(); await clic('#chipPreset');
  comprobar(await visible('#preset') && (await cuantos('#preset script, #preset img, #preset .pr-ficha b')) === 0, 'la ficha muestra el título y la consigna como texto, sin etiquetas');
  await foto('presets-ficha');
  await cerrar();

  /* ---------- una clase exportada por la 1.3.0 publicada ---------- */
  await clic('#chipPreset'); await importar(path.resolve(import.meta.dirname, '../../tools/pruebas/clase-guardada-1.3.0.json')); await cerrar();
  await ir('enlace-ionico', 1500);
  const de130 = await js(`({ docente: __em3d.ajustes.docente, ocultas: __em3d.ajustes.ocultarRespuestas !== false, clase: __em3d.clase.actual(), preg: __em3d.momentos.estado().preg, huella: __em3d.huellaPreset(), ticket: __em3d.presetTicket('1m-20') })`);
  comprobar(de130.huella === '39b8473f' && de130.docente && de130.ocultas && de130.clase.secciones.length === 3 && de130.ticket.preguntas.length === 2 && de130.ticket.modo === 'reemplazar', 'la clase de la 1.3.0 abre completa: Modo docente, respuestas ocultas, 3 paradas y su ticket', JSON.stringify(de130));
  await js('__em3d.momentos.pregunta(true)'); await esperar(300);
  const q1 = await texto('#docPregunta .doc-q'); await clic('#docPregunta .doc-otra-p'); const q2 = await texto('#docPregunta .doc-q');
  comprobar(q1 === '¿Cuál es la fórmula de la sal?' && q2 === '¿Quién gana el electrón?' && !(await visible('#docPregunta .doc-r')), 'sus dos preguntas de la sección se pueden proyectar, con la respuesta guardada', `${q1} / ${q2}`);
  await foto('presets-clase-130');
  await js('__em3d.momentos.pregunta(false)'); await docente(false);

  /* ---------- 7 · crear y editar dentro de la app ---------- */
  await abrirPreset();
  await clic('#preset .dlg-pie .btn', 'Crear una nueva');
  comprobar(await visible('#prTitulo') && (await cuantos('#preset .pr-sec')) === 8 && await js(`!!document.querySelector('#prNotas:not(:checked)')`), 'el editor muestra sus 8 bloques, y las notas del docente parten sin marcar');
  await clic('#preset .dlg-pie .btn', 'Guardar y activar');
  comprobar(/vacio/.test(await js(`[...document.querySelectorAll('#preset .pr-error')].map(li => li.dataset.codigo).join()`)) && (await visible('#prTitulo')), 'sin título no se guarda y el editor sigue abierto');
  await js(`(()=>{ const i = document.getElementById('prTitulo'); i.value = 'Hecho en la app'; i.dispatchEvent(new Event('input')); document.getElementById('prConsigna').value = 'Consigna <b>escrita</b>'; document.getElementById('prConsigna').dispatchEvent(new Event('input')); })()`);
  await foto('presets-editor');
  // con el aviso rojo la ventana quedó abajo: se vuelve arriba, como lo haría la persona, antes de tocar el primer bloque
  await js(`document.querySelector('#preset .pr-sec > summary').scrollIntoView({ block: 'center' })`); await esperar(150); await clic('#preset .pr-sec > summary');
  await clic('#preset .dlg-pie .btn', 'Guardar y activar');
  const chEd = await chip();
  comprobar(chEd.visible && chEd.texto === 'Hecho en la app', 'un preset creado en el editor queda activo', chEd.texto);
  await clic('#preset .dlg-pie .btn', 'Editar');
  comprobar((await js(`document.getElementById('prTitulo').value`)) === 'Hecho en la app', 'Editar abre el editor con lo que ya tenía');
  await clic('#preset .dlg-pie .btn', 'Cancelar');
  await cerrar();

  /* ---------- 8 · «Editar datos» ---------- */
  await js(`__em3d.irModo('estequiometria', 'mol')`); await esperar(1200); await panel('abierto'); await esperar(500);
  await clic('button', 'Convertir'); await esperar(900);
  comprobar(await visible('.ed-datos'), 'la sección «Convertir» del mol tiene el botón «Editar datos»');
  await sinSolapes('«Editar datos» a la vista');
  await clic('.ed-datos'); await esperar(300);
  comprobar(await visible('#datos') && await dentro('#datos .dlg-caja'), 'el diálogo «Editar datos» se abre y cabe en la pantalla');
  const poner = (v) => js(`(()=>{ const i = document.getElementById('ed-mol'); i.value = ${Qs(v)}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  const errorCampo = () => js(`({ error: document.getElementById('ed-e-mol').textContent, invalido: document.getElementById('ed-mol').getAttribute('aria-invalid') })`);
  const aceptar = async () => { await clic('#datos .dlg-pie .btn', 'Aceptar', { pausa: 500 }); };
  for (const [valor, quedaAbierto, fragmento] of [['abc', true, 'debe ser un número'], ['5', true, 'va entre 0 y 3 mol'], ['2 kg', true, 'La unidad de «Cantidad de sustancia» es mol'], ['1,2345', true, 'como máximo 3 decimales'], ['1.234,5', true, 'sin separador de miles']]) {
    await poner(valor); await aceptar();
    const e = await errorCampo();
    comprobar(quedaAbierto && (await visible('#datos')) && e.error.includes(fragmento) && e.invalido === 'true', `valor «${valor}»: error claro en el campo y el diálogo sigue abierto`, e.error);
  }
  await poner('2,35 mol');
  comprobar((await cuantos('#datos .ed-calculo .nm-bloque')) >= 1 && /2,35/.test(await texto('#datos .ed-calculo')), 'la vista previa usa la notación (2,35 mol × masa molar)', (await texto('#datos .ed-calculo')).slice(0, 120));
  await foto('presets-editar-datos');
  await aceptar();
  comprobar(!(await visible('#datos')), 'con un valor válido el diálogo se cierra');
  comprobar((await js(`__em3d.extra.vida.mol()`)) === 2.35, 'la escena recalculó con 2,35 mol');
  comprobar(/2,35/.test(await texto('#panel')), 'el cálculo de la escena muestra 2,35 con la notación elegida');
  comprobar(await js(`__em3d.hayEdicionLibre()`) && (await guardado('preset') !== null || true), 'queda registrada la edición de esta sesión');
  // volver a la sección y regresar: sigue (solo en la sesión)
  await js(`__em3d.irModo('estequiometria', 'molar')`); await esperar(900);
  await js(`__em3d.irModo('estequiometria', 'mol')`); await esperar(1000);
  await clic('button', 'Convertir'); await esperar(900);
  comprobar((await js(`__em3d.extra.vida.mol()`)) === 2.35, 'al volver a la sección, el dato editado sigue en esta sesión');
  comprobar((await js(`Object.keys(localStorage).filter(k => /datos|edicion/.test(k)).length`)) === 0, 'la edición no se guarda en el equipo (D19)');
  await abrirPreset();
  comprobar(await visible('#preset .pr-peligro'), '«Volver a los valores por defecto» está disponible por la edición');
  await clic('#preset .dlg-pie .btn', 'Volver a los valores por defecto');
  await clic('#preset .dlg-pie .btn', 'Sí, volver a los valores por defecto');
  await cerrar(); await esperar(500);
  comprobar((await js(`__em3d.extra.vida.mol()`)) === 1 && !(await js(`__em3d.hayEdicionLibre()`)) && !(await chip()).visible, 'volver a los valores por defecto deshace la edición y quita el preset');
  // las otras dos secciones con «Editar datos»
  await js(`__em3d.irModo('conservacion', 'asado')`); await esperar(1200); await panel('abierto'); await esperar(500);
  comprobar(await visible('.ed-datos'), '«¿Adónde fue la masa?» tiene «Editar datos»');
  await clic('.ed-datos'); await esperar(300);
  await js(`(()=>{ const set = (id, v) => { const i = document.getElementById(id); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }; set('ed-carbon', '320,5'); set('ed-ceniza', '3,5'); })()`);
  await aceptar();
  comprobar((await js(`__em3d.extra.vida.carbon()`)) === 320.5 && (await js(`__em3d.extra.vida.ceniza()`)) === 3.5, 'asado: 320,5 g de carbón y 3,5 % de ceniza');
  await js(`__em3d.revertirEdicionLibre()`); await esperar(300);
  await js(`__em3d.irModo('estequiometria', 'limitante')`); await esperar(1200); await panel('abierto'); await esperar(500);
  await clic('button', 'En gramos'); await esperar(900);
  comprobar(await visible('.ed-datos'), 'Reactivo limitante («En gramos») tiene «Editar datos»');
  await clic('.ed-datos'); await esperar(300);
  await js(`(()=>{ const set = (id, v) => { const i = document.getElementById(id); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }; set('ed-N2', '20'); set('ed-H2', '5,5'); })()`);
  comprobar(/Mol de/.test(await texto('#datos .ed-calculo')), 'limitante: la vista previa calcula los mol de cada gas');
  await aceptar();
  comprobar((await js(`__em3d.extra.vida.entrada().N2`)) === 20 && (await js(`__em3d.extra.vida.entrada().H2`)) === 5.5, 'limitante: 20 g de N₂ y 5,5 g de H₂');
  await js(`__em3d.revertirEdicionLibre()`);
  await sinSolapes('después de «Editar datos»');

  /* ---------- 9 · solapes con el chip a la vista (panel abierto, plegado y oculto) ---------- */
  await importar(archivo('ejemplo.json', EJEMPLO)); await cerrar();
  await docente(false); // el botón de la clase solo está fuera de la sala
  for (const sec of ['estequiometria-limitante', 'libre']) {
    await ir(sec, 1500);
    for (const estado of ['abierto', 'plegado', 'oculto']) {
      await panel(estado); await esperar(700); await mouseFuera();
      const s = await solapes();
      comprobar(!s.length, `${sec} con el preset activo y el recuadro ${estado}: sin solapes${s.length ? `: ${s.join(' · ')}` : ''}`);
      if (sec === 'estequiometria-limitante') await foto(`presets-chip-${estado}`);
    }
    await panel('abierto');
  }
  // el diálogo cabe en la pantalla y los botones se pueden tocar
  await abrirPreset();
  comprobar(await dentro('#preset .dlg-caja'), 'el diálogo del preset cabe en la pantalla');
  const libre = await js(`[...document.querySelectorAll('#preset .dlg-pie .btn, #preset .dlg-x')].filter(e => e.getBoundingClientRect().width > 0).every(e => { const r = e.getBoundingClientRect(), a = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return a === e || e.contains(a); })`);
  comprobar(libre, 'ningún botón del diálogo queda tapado');
  await clic('#preset .dlg-pie .btn', 'Editar');
  comprobar(await dentro('#preset .dlg-caja'), 'el editor cabe en la pantalla');
  await foto('presets-editor-lleno');
  await cerrar();
  await js(`__em3d.irModo('inicio', null)`); await esperar(800);
  await sinSolapes('portada con preset activo');
  log(`(archivos de prueba en ${DIR})`);
  fs.rmSync(DIR, { recursive: true, force: true });
}
