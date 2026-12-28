// Cuaderno de laboratorio (N): notas, imágenes de la vista, datos de gráficos y tablas, y tickets de salida.
// Todo queda en este computador: los textos en localStorage y las imágenes en IndexedDB.
import { h, boton, crearDialogo, abrirDialogo, cerrarDialogo } from './ui.js';
import { leer, escribir, borrar, guardarComo } from './almacen.js';
import { imagenDeVista, firmar } from './extras.js';
import { OAS, rotuloOA } from './curriculo.js';
import * as C from './cuaderno_calc.js';
import { textoReal } from './tapar_dom.js'; // con «Interrogar» el texto a la vista puede estar tapado: se guarda el de verdad

/* ---------- imágenes (IndexedDB; si no se puede, quedan en memoria hasta cerrar) ---------- */
const memoria = new Map();
let base = null, sinDisco = false;
function abrirBase() {
  return base || (base = new Promise((ok) => {
    try {
      const r = indexedDB.open('em3d-cuaderno', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('img');
      r.onsuccess = () => ok(r.result);
      r.onerror = r.onblocked = () => ok(null);
    } catch (_) { ok(null); }
  }));
}
export async function enBase(modo, hacer) {
  const d = await abrirBase();
  if (!d) return { ok: false };
  return new Promise((ok) => {
    try {
      const tx = d.transaction('img', modo), pedido = hacer(tx.objectStore('img'));
      tx.oncomplete = () => ok({ ok: true, valor: pedido && pedido.result });
      tx.onerror = tx.onabort = () => ok({ ok: false });
    } catch (_) { ok({ ok: false }); }
  });
}
export async function guardarImagen(id, blob) {
  memoria.set(id, blob);
  if (!(await enBase('readwrite', (s) => s.put(blob, id))).ok) sinDisco = true;
}
export async function leerImagen(id) {
  if (memoria.has(id)) return memoria.get(id);
  const r = await enBase('readonly', (s) => s.get(id));
  return r.ok ? r.valor || null : null;
}
export function borrarImagen(id) { memoria.delete(id); enBase('readwrite', (s) => s.delete(id)); }

/* ---------- dibujo ---------- */
const aBlob = (lienzo) => new Promise((ok) => lienzo.toBlob(ok, 'image/png'));
const cargar = (url) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
const LETRA = 'Nunito, "Segoe UI", sans-serif';
const color = (v, def) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || def;

// el gráfico en vivo va a la derecha de la imagen de la vista, en su propio recuadro
async function conGrafico(vista, graf) {
  const img = await cargar(graf.url);
  if (!img) return vista;
  const ancho = Math.round(Math.min(Math.max(vista.width * 0.38, 420), 620)), m = Math.round(ancho * 0.04);
  const alto = Math.round((ancho - 2 * m) * graf.alto / graf.ancho), tit = Math.round(ancho * 0.055);
  const c = document.createElement('canvas');
  c.width = vista.width + ancho; c.height = Math.max(vista.height, alto + tit * 3);
  const x = c.getContext('2d');
  x.fillStyle = color('--fondo', '#FFFFFF'); x.fillRect(0, 0, c.width, c.height);
  x.drawImage(vista, 0, Math.round((c.height - vista.height) / 2));
  const y0 = Math.round((c.height - alto - tit * 3) / 2);
  x.fillStyle = '#FFFFFF'; x.fillRect(vista.width, y0, ancho - m, alto + tit * 3);
  x.fillStyle = '#17202E'; x.font = `800 ${tit}px ${LETRA}`; x.textBaseline = 'top';
  x.fillText(graf.titulo, vista.width + m, y0 + tit * 0.7, ancho - 3 * m);
  x.drawImage(img, vista.width + m / 2, y0 + tit * 2.4, ancho - 2 * m, alto);
  return c;
}

// lámina: la imagen y, debajo, la sección, la fecha y la nota (para imprimir o pegar en un informe)
async function lamina(entrada, blob) {
  const url = URL.createObjectURL(blob), img = await cargar(url);
  URL.revokeObjectURL(url);
  if (!img) return null;
  const W = Math.max(img.width, 1000), m = Math.round(W * 0.03), t = Math.round(W * 0.022);
  const altoImg = Math.round(img.height * (W - 2 * m) / img.width);
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = W;
  const renglones = [];
  x.font = `600 ${t}px ${LETRA}`;
  for (const parrafo of (entrada.texto || '').split('\n')) {
    let linea = '';
    for (let palabra of parrafo.split(/\s+/)) {
      while (x.measureText(palabra).width > W - 2 * m) { let n = palabra.length - 1; while (n > 1 && x.measureText(palabra.slice(0, n)).width > W - 2 * m) n--; if (linea) { renglones.push(linea); linea = ''; } renglones.push(palabra.slice(0, n)); palabra = palabra.slice(n); }
      const prueba = linea ? `${linea} ${palabra}` : palabra;
      if (x.measureText(prueba).width > W - 2 * m && linea) { renglones.push(linea); linea = palabra; } else linea = prueba;
    }
    renglones.push(linea);
  }
  c.height = m + t * 4 + altoImg + (entrada.texto ? renglones.length * t * 1.45 + m : 0) + t * 3;
  x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, c.width, c.height);
  x.textBaseline = 'top'; x.fillStyle = '#17202E'; x.font = `900 ${Math.round(t * 1.4)}px ${LETRA}`;
  x.fillText(entrada.seccion || 'Espacio Molecular 3D', m, m, W - 2 * m);
  x.fillStyle = '#4A5568'; x.font = `700 ${Math.round(t * 0.85)}px ${LETRA}`;
  x.fillText([entrada.oa, `${C.fechaCorta(entrada.fecha)} ${C.horaCorta(entrada.fecha)}`].filter(Boolean).join(' · '), m, m + t * 2);
  x.drawImage(img, m, m + t * 4, W - 2 * m, altoImg);
  x.strokeStyle = '#C9D1DE'; x.lineWidth = 2; x.strokeRect(m, m + t * 4, W - 2 * m, altoImg);
  x.fillStyle = '#17202E'; x.font = `600 ${t}px ${LETRA}`;
  let y = m * 2 + t * 4 + altoImg;
  if (entrada.texto) for (const r of renglones) { x.fillText(r, m, y); y += t * 1.45; }
  x.fillStyle = '#8A93A3'; x.font = `700 ${Math.round(t * 0.75)}px ${LETRA}`;
  x.fillText('Espacio Molecular 3D · cuaderno de laboratorio', m, c.height - t * 2);
  return c;
}

/* ---------- el cuaderno ---------- */
export function iniciarCuaderno(app) {
  const $ = (id) => document.getElementById(id);
  let entradas = leer('cuaderno', []);
  if (!Array.isArray(entradas)) entradas = [];
  const d = crearDialogo('cuaderno', 'Cuaderno de laboratorio', 'dlg-cuaderno');
  const estado = h('p', { class: 'dlg-estado', role: 'status', 'aria-live': 'polite' });
  const nueva = h('textarea', { class: 'cu-nueva', rows: '3', maxlength: String(C.MAX_NOTA), placeholder: 'Anote su predicción, lo que observó o una conclusión…', 'aria-label': 'Nota nueva' });
  const zonaDatos = h('div', { class: 'cu-datos acciones' });
  const lista = h('div', { class: 'cu-lista' });
  const avisoImg = h('p', { class: 'ptxt suave', hidden: true });
  let urls = [];

  const decir = (t, tipo = 'ok') => { estado.textContent = t; estado.dataset.tipo = tipo; };
  const guardado = (res) => { if (res === 'dialogo') decir('Archivo guardado.'); else if (res === 'descarga') decir('Archivo guardado en la carpeta Descargas.'); };

  function guardar() {
    if (!escribir('cuaderno', entradas)) { decir('No se pudo guardar en este computador (falta espacio o el navegador no lo permite). Exporte el cuaderno antes de cerrar.', 'alerta'); return false; }
    return true;
  }
  // dónde se está: sirve para rotular cada entrada
  function lugar() {
    if (app.modoId === 'inicio') return { seccion: 'Pantalla de inicio', oa: '' };
    const oa = OAS.find((o) => o.secciones.some(([m, s]) => m === app.modoId && (s === null || s === app.subId)));
    return { seccion: textoReal($('modoTitulo')), oa: oa ? rotuloOA(oa) : '' };
  }
  function agregar(datos) {
    const p = C.puedeAgregar(entradas, datos.tipo);
    if (!p.ok) { decir(p.motivo, 'alerta'); return null; }
    const e = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, fecha: Date.now(), texto: '', ...lugar(), ...datos };
    entradas.push(e);
    guardar();
    return e;
  }

  // gráficos en vivo a la vista y tablas de datos de la sección
  function fuentes() {
    const l = [];
    for (const f of app.fuentes || []) if (f.el.isConnected && f.tabla()) l.push({ titulo: f.titulo, tabla: () => f.tabla() });
    for (const t of app.raiz.querySelectorAll('table.tablita')) {
      if (t.closest('.dlg, #ayuda, #guia, #ajustes, #portada, [hidden]')) continue;
      const sec = t.closest('.psec, .panel-der, .tablero');
      const rotulo = sec && sec.querySelector('.ptit, .pd-tit, h3');
      const titulo = textoReal(rotulo || $('modoTitulo'));
      const tabla = C.tablaDeElemento(t, titulo, textoReal);
      if (tabla.filas.length) l.push({ titulo, tabla: () => tabla });
    }
    return l;
  }

  async function agregarImagen() {
    const p = C.puedeAgregar(entradas, 'captura');
    if (!p.ok) { decir(p.motivo, 'alerta'); return; }
    // primero se copia la vista (en el mismo instante en que se dibuja) y recién después se arma el resto
    const vista = imagenDeVista(app, { anchoMax: 1600 });
    const fuente = [...(app.fuentes || [])].find((f) => f.el.isConnected && !f.el.hidden);
    const graf = fuente && fuente.dibujo();
    const lienzo = firmar(graf ? await conGrafico(vista, graf) : vista);
    const blob = await aBlob(lienzo);
    if (!blob) { decir('No se pudo crear la imagen.', 'alerta'); return; }
    const e = agregar({ tipo: 'captura', titulo: graf ? `Vista y gráfico: ${graf.titulo}` : 'Imagen de la vista', w: lienzo.width, h: lienzo.height });
    if (!e) return;
    await guardarImagen(e.id, blob);
    pintar();
    decir(graf ? 'Imagen guardada en el cuaderno, con el gráfico.' : 'Imagen guardada en el cuaderno.');
  }

  function agregarDatos(f) {
    const tabla = f.tabla();
    if (!tabla) return;
    if (agregar({ tipo: 'datos', titulo: tabla.titulo, tabla })) { pintar(); decir(`Datos guardados: ${tabla.filas.length} filas.`); }
  }

  async function exportarImagen(e, conLamina) {
    const blob = await leerImagen(e.id);
    if (!blob) { decir('Esa imagen ya no está guardada en este computador.', 'alerta'); return; }
    let salida = blob;
    if (conLamina) { const c = await lamina(e, blob); salida = c && await aBlob(c); }
    if (!salida) { decir('No se pudo crear la imagen.', 'alerta'); return; }
    guardado(await guardarComo(C.nombreArchivo(conLamina ? `Lámina ${e.seccion}` : e.seccion, 'png', e.fecha), salida, 'image/png', '.png', 'Imagen PNG'));
  }
  const exportarCSV = async (nombre, texto) => guardado(await guardarComo(nombre, texto, 'text/csv', '.csv', 'Hoja de cálculo CSV'));

  function eliminar(e, b) {
    if (b.dataset.seguro !== '1') { b.dataset.seguro = '1'; b.textContent = '¿Borrar? Toque otra vez'; b.classList.add('peligro'); return; }
    entradas = entradas.filter((x) => x !== e);
    if (e.tipo === 'captura') borrarImagen(e.id);
    guardar(); pintar(); decir('Entrada borrada.');
  }
  function editar(e, caja) {
    if (caja.querySelector('textarea')) return;
    const t = h('textarea', { rows: '3', maxlength: String(C.MAX_NOTA), 'aria-label': 'Texto de la nota' });
    t.value = e.texto || '';
    const listo = boton('Guardar el texto', () => { e.texto = t.value.trim(); guardar(); pintar(); decir('Texto guardado.'); }, 'primario mini');
    caja.append(t, listo);
    t.focus();
  }

  function tarjeta(e) {
    const caja = h('article', { class: 'cu-ent', 'data-tipo': e.tipo, 'data-id': e.id },
      h('header', {}, h('b', {}, e.titulo || C.TIPOS[e.tipo]), h('small', {}, [e.seccion, e.oa, `${C.fechaCorta(e.fecha)} ${C.horaCorta(e.fecha)}`].filter(Boolean).join(' · '))));
    const acciones = h('div', { class: 'acciones cu-acc' });
    if (e.tipo === 'captura') {
      const img = h('img', { class: 'cu-img', alt: `Imagen de ${e.seccion}`, width: e.w, height: e.h });
      caja.append(img);
      leerImagen(e.id).then((blob) => {
        if (!blob) { img.replaceWith(h('p', { class: 'ptxt suave' }, 'La imagen ya no está guardada en este computador.')); return; }
        const u = URL.createObjectURL(blob); urls.push(u); img.src = u;
      });
      acciones.append(boton('Guardar PNG', () => exportarImagen(e, false), 'mini cu-png'), boton('Lámina para imprimir', () => exportarImagen(e, true), 'mini cu-lamina'));
    }
    if (e.texto) caja.append(h('p', { class: 'cu-texto' }, e.texto));
    if (e.tabla) {
      const ver = e.tabla.filas.slice(0, 5);
      caja.append(h('div', { class: 'cu-tabla' }, h('table', { class: 'tablita' },
        h('tr', {}, ...e.tabla.columnas.map((c) => h('th', {}, c))),
        ...ver.map((f) => h('tr', {}, ...f.map((c) => h('td', {}, typeof c === 'number' ? String(c).replace('.', ',') : c)))))));
      if (e.tabla.filas.length > ver.length) caja.append(h('p', { class: 'ptxt suave' }, `… y ${e.tabla.filas.length - ver.length} filas más.`));
      acciones.append(boton('CSV de esta tabla', () => exportarCSV(C.nombreArchivo(e.tabla.titulo, 'csv', e.fecha), C.csvDeTabla(e.tabla)), 'mini cu-csv'));
    }
    if (e.tipo !== 'datos') acciones.append(boton(e.texto ? 'Editar el texto' : 'Escribir un texto', () => editar(e, caja), 'mini'));
    const x = boton('Borrar', () => eliminar(e, x), 'mini cu-borrar');
    acciones.append(x);
    caja.append(acciones);
    return caja;
  }

  function pintar() {
    urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
    lista.replaceChildren(...(entradas.length ? [...entradas].reverse().map(tarjeta) : [h('p', { class: 'cu-vacio' }, 'El cuaderno está vacío. Escriba una nota o guarde una imagen de lo que está viendo.')]));
    btnCSV.disabled = !entradas.length;
    avisoImg.hidden = !sinDisco;
    avisoImg.textContent = 'Las imágenes no se pueden guardar en este navegador: expórtelas antes de cerrar.';
  }

  const btnNota = boton('Guardar la nota', () => {
    const t = nueva.value.trim();
    if (!t) { decir('Escriba algo antes de guardar la nota.', 'alerta'); nueva.focus(); return; }
    if (agregar({ tipo: 'nota', titulo: 'Nota', texto: t })) { nueva.value = ''; pintar(); decir('Nota guardada.'); }
  }, 'primario cu-guardar-nota');
  const btnImagen = boton('Guardar una imagen de la vista', () => agregarImagen(), 'cu-imagen');
  const btnCSV = boton('Exportar todo (CSV)', () => exportarCSV(C.nombreArchivo('', 'csv'), C.csvDelCuaderno(entradas)), 'cu-exportar');
  const pistaTablero = h('p', { class: 'ptxt suave', hidden: true }, 'La imagen muestra el espacio 3D, no el tablero que está encima.');
  const enSeccion = h('div', { class: 'cu-seccion' }, h('div', { class: 'acciones' }, btnImagen), pistaTablero, zonaDatos);
  d.cuerpo.append(enSeccion, h('div', { class: 'cu-nota' }, nueva, h('div', { class: 'acciones' }, btnNota)), estado, avisoImg, lista);
  d.pie.append(btnCSV, boton('Cerrar', () => cerrarDialogo(), 'primario'));

  app.abrirCuaderno = (origen) => {
    app.antesDeVentana();
    const enInicio = app.modoId === 'inicio';
    enSeccion.hidden = enInicio;
    decir('');
    if (!enInicio) {
      pistaTablero.hidden = !app.raiz.querySelector('.tablero:not([hidden])');
      const l = fuentes();
      zonaDatos.replaceChildren(...l.map((f) => boton(l.length === 1 ? 'Agregar los datos de esta sección' : `Agregar datos: ${f.titulo}`, () => agregarDatos(f), 'cu-agregar-datos')));
    }
    pintar();
    abrirDialogo(d.el, { origen: origen || document.activeElement, foco: nueva, alCerrar: () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; lista.replaceChildren(); } });
  };
  app.agregarAlCuaderno = (datos) => { const e = agregar(datos); return !!e; };
  app.borrarCuaderno = () => {
    entradas = []; borrar('cuaderno'); memoria.clear();
    enBase('readwrite', (s) => s.clear());
  };
}
