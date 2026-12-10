// Números de versión y lectura segura de version.json (sin pantalla: lo prueba tools/pruebas/versiones.mjs).
// © 2026 Sebastián Ramírez · Todos los derechos reservados.
//
// version.json (lo arma tools/build.mjs y se publica en GitHub Pages):
//   version       fecha y hora del armado de la página. Las apps de escritorio YA instaladas (Electron 1.0.x y
//                 Tauri 1.1.0) lo comparan como texto para descargar la página nueva: NUNCA cambiar su formato.
//   version_app   versión oficial de la app (mayor.menor.parche, ej. "1.2.0"): la que usa el botón "Actualizar".
//   fecha         día del armado (AAAA-MM-DD), solo informativo.
//   url_descarga  página oficial de descargas (Releases de GitHub).

/** El sitio publicado (GitHub Pages): de ahí sale version.json para el archivo suelto. */
export const SITIO = 'https://antonnio999.github.io/Espacio-Molecular-3D/';
/** Página oficial de descargas: el último Release publicado. */
export const DESCARGAS = 'https://github.com/antonnio999/Espacio-Molecular-3D/releases/latest';
/** version.json pesa unos pocos bytes: una respuesta más grande no es la de la app y se descarta. */
export const MAXIMO_VERSION = 64 * 1024;

/** "1.2.0" o "v1.2.0" → [1, 2, 0]. Cualquier otra cosa (letras, partes de más o de menos, espacios) → null. */
export function leerVersion(texto) {
  if (typeof texto !== 'string') return null;
  const m = /^v?(\d{1,9})\.(\d{1,9})\.(\d{1,9})$/.exec(texto);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** ¿`remota` es mayor que `actual`? Compara mayor, después menor y después parche (1.10.0 > 1.9.0). */
export function esMasNueva(remota, actual) {
  const a = leerVersion(remota), b = leerVersion(actual);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

/** Solo se abren enlaces de descarga del repositorio oficial, con caracteres simples (nada que pueda engañar). */
export function urlSegura(url) {
  return typeof url === 'string' && url.length <= 300
    && /^https:\/\/github\.com\/antonnio999\/Espacio-Molecular-3D\/[A-Za-z0-9._~/-]*$/.test(url);
}

/** Lee version.json. Devuelve { app, url } (cada uno null si falta o no sirve) o null si no es un objeto JSON. */
export function leerInfo(texto) {
  if (typeof texto !== 'string' || texto.length > MAXIMO_VERSION) return null;
  let o;
  try { o = JSON.parse(texto); } catch (_) { return null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const app = leerVersion(o.version_app) ? o.version_app.replace(/^v/, '') : null;
  return { app, url: urlSegura(o.url_descarga) ? o.url_descarga : null };
}
