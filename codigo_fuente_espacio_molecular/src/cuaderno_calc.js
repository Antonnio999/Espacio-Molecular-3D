// Cuaderno de laboratorio: funciones puras (CSV, nombres de archivo, topes y tablas). No usan la página:
// las revisa tools/pruebas/cuaderno.mjs.

export const MAX_CAPTURAS = 40;
export const MAX_ENTRADAS = 300;
export const MAX_NOTA = 2000;
export const MAX_FILAS = 500;
export const TIPOS = { nota: 'Nota', captura: 'Imagen', datos: 'Datos', ticket: 'Ticket de salida' };

// ¿cabe una entrada más? Nunca se borra nada solo: al llegar al tope se avisa.
export function puedeAgregar(entradas, tipo) {
  if (entradas.length >= MAX_ENTRADAS) return { ok: false, motivo: `El cuaderno llegó a ${MAX_ENTRADAS} entradas. Exporte lo que quiera conservar y borre algunas.` };
  if (tipo === 'captura' && entradas.filter((e) => e.tipo === 'captura').length >= MAX_CAPTURAS) return { ok: false, motivo: `El cuaderno llegó a ${MAX_CAPTURAS} imágenes. Exporte lo que quiera conservar y borre algunas.` };
  return { ok: true };
}

/* ---------- CSV que abre bien con doble clic en el Excel en español de Chile ----------
   UTF-8 con BOM, separador “;”, coma decimal, líneas CRLF. */
const SOLO_NUMERO = /^[+-]?\d{1,3}(\.\d{3})*(,\d+)?$|^[+-]?\d+([.,]\d+)?$/;
export function celdaCSV(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v).replace('.', ',') : '';
  let t = String(v);
  // el signo menos tipográfico haría que Excel lea un número como texto
  if (/^\s*−\s*\d/.test(t)) t = t.replace(/^\s*−\s*/, '-');
  // un texto que empieza como fórmula (=, +, -, @) y no es un número se marca como texto con un apóstrofo
  if (/^[\s]*[=+\-@\t\r]/.test(t) && !SOLO_NUMERO.test(t.trim())) t = `'${t}`;
  return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}
export const armarCSV = (filas) => '﻿' + filas.map((f) => f.map(celdaCSV).join(';')).join('\r\n') + '\r\n';

/* ---------- fechas y nombres ---------- */
const z = (n) => String(n).padStart(2, '0');
export function fechaCorta(ms) {
  const d = new Date(ms);
  return `${z(d.getDate())}-${z(d.getMonth() + 1)}-${d.getFullYear()}`;
}
export function horaCorta(ms) {
  const d = new Date(ms);
  return `${z(d.getHours())}:${z(d.getMinutes())}`;
}
// “Cuaderno · Enlace iónico 2026-12-17 10.42.png” (guardarComo quita después lo que el sistema no admita)
export function nombreArchivo(titulo, ext, ms = Date.now()) {
  const d = new Date(ms);
  const fecha = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}.${z(d.getMinutes())}`;
  const limpio = String(titulo || '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return `Cuaderno${limpio ? ` · ${limpio}` : ''} ${fecha}.${ext}`;
}

/* ---------- tablas ---------- */
const limpia = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
// si hay más filas que el tope, se toman repartidas (siempre la primera y la última)
export function limitarFilas(filas, max = MAX_FILAS) {
  if (filas.length <= max) return filas;
  return Array.from({ length: max }, (_, i) => filas[Math.round((i * (filas.length - 1)) / (max - 1))]);
}
// todas las filas con el mismo número de columnas y sin las columnas que quedaron vacías (botones, íconos)
export function normalizarTabla(titulo, columnas, filas) {
  const n = Math.max(columnas.length, ...filas.map((f) => f.length), 0);
  const pad = (f) => Array.from({ length: n }, (_, i) => (typeof f[i] === 'number' ? f[i] : limpia(f[i])));
  const cab = pad(columnas), cuerpo = filas.map(pad).filter((f) => f.some((c) => c !== ''));
  const usadas = cab.map((_, i) => i).filter((i) => cuerpo.some((f) => f[i] !== ''));
  return { titulo: limpia(titulo), columnas: usadas.map((i) => cab[i] || `Columna ${i + 1}`), filas: limitarFilas(cuerpo.map((f) => usadas.map((i) => f[i]))) };
}
// Lee una tabla de la app (.tablita): la fila de encabezado es la de <thead> o, si no hay, la primera que solo tiene <th>.
export function tablaDeElemento(tabla, titulo = '', leer = (celda) => celda.textContent) {
  const filas = [...tabla.querySelectorAll('tr')].map((tr) => {
    const celdas = [...tr.querySelectorAll('th, td')];
    const textos = [];
    for (const c of celdas) { textos.push(limpia(leer(c))); for (let i = 1; i < (c.colSpan || 1); i++) textos.push(''); }
    return { textos, cabecera: celdas.length > 0 && celdas.every((c) => c.tagName === 'TH'), enThead: !!(tr.closest && tr.closest('thead')) };
  }).filter((f) => f.textos.length);
  let i = filas.findIndex((f) => f.enThead);
  if (i < 0 && filas[0] && filas[0].cabecera) i = 0;
  const cab = i >= 0 ? filas[i].textos : [];
  return normalizarTabla(titulo, cab, filas.filter((f, k) => k !== i && !(f.enThead && i >= 0)).map((f) => f.textos));
}
// El gráfico en vivo: el eje horizontal y una columna por curva, con su unidad
export function tablaDeGrafico({ titulo, ejeX = '', unidad = '', decimales = 1, series, hist }) {
  const k = Math.pow(10, Math.max(decimales, 1)), r = (v) => (Number.isFinite(v) ? Math.round(v * k) / k : '');
  const columnas = [ejeX || 'Instante', ...series.map((s) => (unidad ? `${s.nombre} (${unidad})` : s.nombre))];
  const filas = hist.map((p) => [Math.round(p.t * 100) / 100, ...p.v.map(r)]);
  return { titulo, columnas, filas: limitarFilas(filas) };
}

/* ---------- el cuaderno completo ---------- */
// entradas: [{ tipo, fecha (ms), seccion, oa, titulo, texto, tabla? }]
export function filasDelCuaderno(entradas) {
  const filas = [['Fecha', 'Hora', 'Sección', 'OA', 'Tipo', 'Título', 'Texto']];
  for (const e of entradas) filas.push([fechaCorta(e.fecha), horaCorta(e.fecha), e.seccion || '', e.oa || '', TIPOS[e.tipo] || e.tipo, e.titulo || '', e.texto || '']);
  for (const e of entradas) {
    if (!e.tabla) continue;
    filas.push([], [`Datos: ${e.tabla.titulo || e.titulo || ''}`, e.seccion || '', `${fechaCorta(e.fecha)} ${horaCorta(e.fecha)}`], e.tabla.columnas, ...e.tabla.filas);
  }
  return filas;
}
export const csvDelCuaderno = (entradas) => armarCSV(filasDelCuaderno(entradas));
export const csvDeTabla = (tabla) => armarCSV([tabla.columnas, ...tabla.filas]);
