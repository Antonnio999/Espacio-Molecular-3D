// Versión instalada y aviso de una versión oficial más nueva: botón "Actualizar a vX.Y.Z" en la pantalla de inicio.
// © 2026 Sebastián Ramírez · Todos los derechos reservados.
//
//   · Web (GitHub Pages): lee version.json del mismo sitio; el botón cambia a la versión nueva, que ya se guardó aparte
//     (sin_internet.js). Con el Modo docente encendido no se muestra: la clase no se interrumpe.
//   · Archivo suelto (.html): lee version.json del sitio publicado; el botón abre la página de descargas en otra pestaña.
//   · App de escritorio Tauri: la página no se conecta a internet (su CSP no lo permite). Busca Rust
//     (escritorio-tauri/src-tauri/src/actualizacion.rs) y avisa por el puente (`window.escritorio.novedad()` y el
//     evento 'em3d-novedad'). El botón abre la página de descargas en el navegador del sistema (el mismo camino de
//     cualquier enlace a internet) y, si ya se descargó una página más nueva, ofrece usarla de inmediato.
// Actualizar es siempre opcional y nunca bloquea nada. Sin internet, con la versión al día o ante cualquier problema,
// no se muestra nada: ni mensajes, ni ventanas, ni demoras al abrir.
import { h, aviso } from './ui.js';
import { alCambiarCopia, enEspera, usarNueva } from './sin_internet.js';
import { SITIO, DESCARGAS, MAXIMO_VERSION, esMasNueva, leerInfo, urlSegura } from './versiones.js';

const TAURI = window.__EM3D_ESCRITORIO__ === 'tauri';
// versión web publicada: la que trae el manifiesto (la variante de escritorio y el archivo suelto no lo traen)
const WEB = !TAURI && /^https?:$/.test(location.protocol) && !!document.querySelector('link[rel="manifest"]');
const ESPERA_INICIAL = 2500; // ms: primero abre la app; después, en segundo plano, se pregunta
const TIEMPO_MAXIMO = 6000;  // ms: si el sitio no responde en ese tiempo, se deja para la próxima vez

/** Versión de esta página: la pone tools/build.mjs al armar (la de tauri.conf.json); sin armar, la última conocida. */
export const VERSION_PAGINA = typeof EM3D_VERSION === 'string' ? EM3D_VERSION : '1.1.0'; // eslint-disable-line no-undef

/** Versión instalada, la que se muestra en la pantalla de inicio y en Ajustes.
 *  En Tauri es la del ejecutable (la entrega el puente): la página puede venir de una actualización más nueva.
 *  Tauri 1.1.0 es la única versión de escritorio Tauri cuyo puente no la entrega. */
export const VERSION = (() => {
  if (!TAURI) return VERSION_PAGINA;
  const v = window.escritorio && window.escritorio.version;
  return typeof v === 'string' && /^v?[0-9A-Za-z.+-]{1,40}$/.test(v) ? v.replace(/^v/, '') : '1.1.0';
})();

let nueva = null;           // versión oficial más nueva que la instalada ('1.2.0'), o null
let enlace = DESCARGAS;     // dónde se descarga
let descargada = false;     // solo Tauri: ya se descargó una página más nueva, lista para usar
let alCambiar = null;
let iniciada = false;

/** Botones de la pantalla de inicio (ocultos mientras no haya nada nuevo). */
export function botonesNovedad() {
  const b = h('button', { class: 'btn btn-novedad', type: 'button', hidden: true });
  b.addEventListener('click', actualizar);
  const d = h('button', { class: 'btn btn-novedad-aplicar', type: 'button', hidden: true,
    title: 'Vuelve a abrir la aplicación con la versión que ya se descargó. Lo construido y los ajustes se mantienen.' },
  '↻ Usar la versión descargada');
  d.addEventListener('click', usarDescargada);
  pintar(b, d);
  return [b, d];
}
function pintar(b, d) {
  if (b) {
    const lista = WEB ? enEspera() : null;
    b.hidden = !nueva && !lista;
    if (lista) {
      b.textContent = '↻ Hay una versión nueva. ¿Usarla ahora?';
      b.title = 'Ya está guardada en este equipo. Al usarla, la página se abre de nuevo; lo construido y los ajustes se mantienen.';
    } else if (nueva) {
      b.textContent = `${WEB ? '↻' : '⤓'} Actualizar a v${nueva}`;
      b.title = WEB
        ? 'Recarga la página con la versión más nueva. Lo construido y los ajustes se mantienen.'
        : 'Abre la página oficial de descargas en el navegador. Es opcional: esta versión sigue funcionando igual.';
    }
  }
  if (d) d.hidden = !descargada;
}
function refrescar() {
  document.querySelectorAll('.btn-novedad').forEach((b) => pintar(b, null));
  document.querySelectorAll('.btn-novedad-aplicar').forEach((d) => pintar(null, d));
  if (alCambiar) { try { alCambiar(); } catch (_) { /* nada */ } }
}

function actualizar() {
  if (WEB && (nueva || enEspera())) { usarNueva(); return; }
  if (!nueva) return;
  // Tauri y Electron: el pedido de ventana nueva se abre en el navegador del sistema. Archivo suelto: otra pestaña.
  try { window.open(enlace, '_blank', 'noopener,noreferrer'); } catch (_) { /* nada */ }
}

// Tauri: Rust cambia la página que entrega por la descargada y la página se recarga (al salir guarda el laboratorio)
async function usarDescargada() {
  let ok = false;
  try { ok = (await window.escritorio.aplicarActualizacion()) === true; } catch (_) { ok = false; }
  if (ok) { location.reload(); return; }
  descargada = false;
  refrescar();
  aviso('La versión descargada se usará la próxima vez que abra la aplicación.', 'info', 5000);
}

// Lo que avisa Rust: { app: '1.2.0' | null, url: '…' | null, descargada: true | false }
function desdeEscritorio(d) {
  if (!d || typeof d !== 'object') return;
  nueva = typeof d.app === 'string' && esMasNueva(d.app, VERSION) ? d.app.replace(/^v/, '') : null;
  if (urlSegura(d.url)) enlace = d.url;
  descargada = d.descargada === true;
  refrescar();
}

/** Busca una versión oficial más nueva, en segundo plano. `fn` se llama cuando cambia lo que hay que mostrar. */
export function buscarNovedades(fn) {
  alCambiar = fn || null;
  if (iniciada) return;
  iniciada = true;
  if (TAURI) {
    const esc = window.escritorio;
    if (esc && typeof esc.novedad === 'function') {
      window.addEventListener('em3d-novedad', (e) => desdeEscritorio(e.detail));
      try { desdeEscritorio(esc.novedad()); } catch (_) { /* nada */ }
    } else if (esMasNueva(VERSION_PAGINA, VERSION)) {
      // Tauri 1.1.0 (sin búsqueda propia) con una página más nueva que ya descargó solo: hay una app más nueva
      nueva = VERSION_PAGINA;
      refrescar();
    }
    return;
  }
  if (WEB) alCambiarCopia(refrescar);
  if (navigator.onLine === false) return;
  setTimeout(() => { consultar().catch(() => {}); }, ESPERA_INICIAL);
}

async function consultar() {
  const url = WEB ? new URL('version.json', location.href).href : SITIO + 'version.json';
  // solo HTTPS (la web en GitHub Pages y el archivo suelto); http solo para el servidor local de pruebas
  if (!url.startsWith('https://') && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(url)) return;
  const control = typeof AbortController === 'function' ? new AbortController() : null;
  const reloj = setTimeout(() => { if (control) control.abort(); }, TIEMPO_MAXIMO);
  try {
    const r = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: control ? control.signal : undefined });
    if (!r.ok || (r.url && !r.url.startsWith(url.slice(0, url.indexOf('/', 8))))) return; // sin redirecciones a otro sitio
    const texto = await textoConLimite(r, MAXIMO_VERSION);
    const info = texto === null ? null : leerInfo(texto);
    if (!info || !esMasNueva(info.app, VERSION)) return;
    nueva = info.app;
    if (info.url) enlace = info.url;
    refrescar();
  } catch (_) {
    // sin internet, bloqueado por la red del colegio o lento: no se muestra nada
  } finally {
    clearTimeout(reloj);
  }
}

// Lee la respuesta, pero la descarta (null) apenas pasa de `maximo` bytes
async function textoConLimite(r, maximo) {
  const largo = Number(r.headers.get('content-length'));
  if (largo > maximo) return null;
  if (!r.body || typeof r.body.getReader !== 'function') {
    const t = await r.text();
    return t.length <= maximo ? t : null;
  }
  const lector = r.body.getReader();
  const partes = [];
  let n = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    n += value.byteLength;
    if (n > maximo) { lector.cancel().catch(() => {}); return null; }
    partes.push(value);
  }
  const todo = new Uint8Array(n);
  let i = 0;
  for (const p of partes) { todo.set(p, i); i += p.byteLength; }
  return new TextDecoder().decode(todo);
}

