// «Editar datos» (Fase 9C): lectura y validación de lo que escribe el estudiante o el profesor en un campo numérico.
// Puro: sin página. Lo revisa tools/pruebas/presets.mjs.
//   campo: { etiqueta, unidad, min, max, decimales, alias? }  →  { ok: true, valor } | { ok: false, mensaje }
const fmt = (n) => String(n).replace('.', ',');
const sinEspacios = (t) => String(t).toLowerCase().replace(/[\s·.]/g, '');

export function leerCampo(texto, campo) {
  const { etiqueta, unidad = '', min, max, decimales = 2, alias = [] } = campo;
  const rango = `«${etiqueta}» va entre ${fmt(min)} y ${fmt(max)}${unidad ? ` ${unidad}` : ''}.`;
  const t = String(texto ?? '').trim().replace(/−/g, '-');
  if (!t) return { ok: false, mensaje: `Escriba un número para «${etiqueta}». ${rango}` };
  const m = /^(-?\d+(?:[.,]\d+)?)\s*(.*)$/.exec(t);
  if (!m) return { ok: false, mensaje: `«${etiqueta}» debe ser un número, por ejemplo 2,5. ${rango}` };
  // 1.234,5 sería ambiguo (¿mil doscientos o uno coma dos?): se pide sin separador de miles
  if (/^-?\d{1,3}(\.\d{3})+,\d/.test(t)) return { ok: false, mensaje: 'Escriba el número sin separador de miles (por ejemplo 1234,5).' };
  const resto = m[2].trim();
  if (resto) {
    const valida = [unidad, ...alias].filter(Boolean).map(sinEspacios);
    if (!unidad) return { ok: false, mensaje: `«${etiqueta}» no lleva unidad: escriba solo el número.` };
    if (!valida.includes(sinEspacios(resto))) return { ok: false, mensaje: `La unidad de «${etiqueta}» es ${unidad}, no «${resto.slice(0, 12)}».` };
  }
  const numero = m[1].replace(',', '.');
  const dec = (numero.split('.')[1] || '').length;
  if (dec > decimales) return { ok: false, mensaje: `«${etiqueta}» admite como máximo ${decimales} decimal${decimales === 1 ? '' : 'es'}.` };
  const valor = Number(numero);
  if (!Number.isFinite(valor)) return { ok: false, mensaje: `«${etiqueta}» debe ser un número. ${rango}` };
  if (valor < min || valor > max) return { ok: false, mensaje: rango };
  return { ok: true, valor };
}

// todos los campos a la vez: { ok, valores: {id: n}, errores: {id: mensaje} }
export function leerCampos(textos, campos) {
  const valores = {}, errores = {};
  for (const c of campos) { const r = leerCampo(textos[c.id], c); if (r.ok) valores[c.id] = r.valor; else errores[c.id] = r.mensaje; }
  return { ok: Object.keys(errores).length === 0, valores, errores };
}
