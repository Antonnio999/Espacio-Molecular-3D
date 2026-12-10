// Guardado local (en el navegador del equipo). Todo va con try/catch: si no se puede guardar, la app sigue igual.
const PREFIJO = 'em3d-';
export function leer(clave, defecto = null) {
  try {
    const v = localStorage.getItem(PREFIJO + clave);
    return v === null ? defecto : JSON.parse(v);
  } catch (_) { return defecto; }
}
export function escribir(clave, valor) {
  try { localStorage.setItem(PREFIJO + clave, JSON.stringify(valor)); return true; } catch (_) { return false; }
}
export function borrar(clave) {
  try { localStorage.removeItem(PREFIJO + clave); } catch (_) {}
}

// Nombre de archivo válido en Windows (sin tildes: Chromium cambia por "download" los nombres con tildes en descargas)
export function nombreSeguro(n, ascii) {
  let s = String(n).replace(/[<>:"/\\|?*¿¡]/g, '').replace(/\s+/g, ' ').trim();
  if (ascii) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/·/g, '-').replace(/°/g, '').replace(/[^\x20-\x7E]/g, '');
  return s || 'Espacio Molecular 3D';
}

// Descarga un archivo (funciona en la app del .exe y en el navegador)
export function descargar(nombre, contenido, tipo = 'application/json') {
  nombre = nombreSeguro(nombre, true);
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function fechaArchivo() {
  const d = new Date();
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}.${z(d.getMinutes())}`;
}

// Cuando la app se abre como página publicada en claude.ai, las descargas pasan por el permiso "downloads" de esa página.
let promesaDescargas = null;
function descargasArtefacto() {
  if (!promesaDescargas) {
    promesaDescargas = (window.claude && typeof window.claude.use === 'function')
      ? Promise.resolve(window.claude.use('downloads')).catch(() => null)
      : Promise.resolve(null);
  }
  return promesaDescargas;
}
descargasArtefacto();

// "Guardar como": usa el diálogo del sistema si existe (Edge y Chrome); si no, descarga a Descargas.
// Devuelve 'dialogo', 'descarga' o null si la persona canceló.
export async function guardarComo(nombre, contenido, tipo, ext, descripcion) {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const dl = await descargasArtefacto();
  if (dl) {
    try { await dl.save({ filename: nombreSeguro(nombre, true), data: blob }); return 'dialogo'; }
    catch (e) { if (!e || e.code !== 'declined') console.warn('No se pudo guardar el archivo:', e && e.code); return null; }
  }
  // App de escritorio (Tauri): el "Guardar como" de Windows. Solo existe ahí; la web y Electron siguen igual.
  const esc = window.escritorio;
  if (esc && typeof esc.guardarArchivo === 'function') {
    try { return (await esc.guardarArchivo(nombreSeguro(nombre, false), blob, descripcion, ext)) === 'dialogo' ? 'dialogo' : null; }
    catch (e) { console.warn('No se pudo guardar el archivo:', e); }
  }
  if (window.showSaveFilePicker) {
    try {
      const fh = await window.showSaveFilePicker({ suggestedName: nombreSeguro(nombre, false), types: [{ description: descripcion, accept: { [tipo]: [ext] } }] });
      const w = await fh.createWritable();
      await w.write(blob); await w.close();
      return 'dialogo';
    } catch (e) {
      if (e && e.name === 'AbortError') return null;
    }
  }
  descargar(nombre, blob);
  return 'descarga';
}
