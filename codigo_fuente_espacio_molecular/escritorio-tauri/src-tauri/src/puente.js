// Espacio Molecular 3D · puente de la app de escritorio (Tauri)
// © 2026 Sebastián Ramírez · Todos los derechos reservados.
//
// Se inyecta desde Rust ANTES de que corra cualquier script de la página (initialization_script).
// Hace lo mismo que escritorio/preload.js y que las partes de escritorio/main.js (Electron) que la página no controla:
//   · window.escritorio con la misma forma: pantallaCompleta(), estado(), alCambiar(fn), cerrar()
//     y, solo aquí, guardarArchivo(): el diálogo "Guardar como" del sistema (el de WebView2 se titula con una
//     advertencia; Electron muestra "Guardar como"; WKWebView y WebKitGTK no tienen showSaveFilePicker).
//     src/almacen.js lo usa solo si existe.
//     Además: version (la de este ejecutable), novedad() y aplicarActualizacion() para el botón "Actualizar" de la
//     pantalla de inicio (src/novedad.js). Rust busca la versión nueva y avisa con __em3dNovedad (evento 'em3d-novedad').
//   · window.__EM3D_ESCRITORIO__ = 'tauri' (la página sabe que está en la app de escritorio)
//   · los botones atrás/adelante del mouse y Alt + ← / → no hacen nada (Electron: 'app-command');
//     en macOS tampoco ⌘R, ⌘P, ⌘F, ⌘[ / ⌘] ni ⌘ + ← / → (estos dos, solo fuera de los campos de texto)
//   · nunca aparece el menú del navegador al hacer clic derecho (Electron no muestra ninguno)
//   · cerrar nunca queda bloqueado por la pregunta "¿salir del sitio?" (Electron: 'will-prevent-unload')
//   · si algo pidiera la pantalla completa "de página", se usa la de la ventana (Electron: 'enter-html-full-screen')
//   · sin corrector ortográfico (Electron: spellcheck:false)
// No da acceso al computador: solo llama a los cinco comandos propios que permite capabilities/principal.json.
// Es el mismo en Windows, macOS y Linux.
(() => {
  'use strict';
  // solo en la página propia y en el documento principal:
  // http://em3d.localhost en Windows (WebView2) y em3d://localhost en macOS (WKWebView) y Linux (WebKitGTK)
  const propia = (location.protocol === 'http:' && location.hostname === 'em3d.localhost')
    || (location.protocol === 'em3d:' && location.hostname === 'localhost');
  if (window.top !== window || !propia) return;
  const MAC = /Mac/.test(navigator.platform || '');
  const editable = (el) => !!(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"], .permitir-texto'));

  // canal interno de Tauri hacia los comandos de Rust (se busca al momento de usarlo, nunca antes)
  const invocar = (comando, datos, opciones) => {
    const ipc = window.__TAURI_INTERNALS__;
    if (!ipc || typeof ipc.invoke !== 'function') return Promise.reject(new Error('IPC no disponible'));
    return ipc.invoke(comando, datos, opciones);
  };

  // ---- window.escritorio (misma forma que el preload de Electron) ----
  const oyentes = [];
  const avisarPantalla = (v) => { for (const fn of oyentes.slice()) { try { fn(!!v); } catch (_) { /* un oyente con error no afecta a los demás */ } } };
  const fijo = (nombre, valor, enumerable) => Object.defineProperty(window, nombre, { value: valor, enumerable, configurable: false, writable: false });
  // Rust llama a esta función al entrar o salir de pantalla completa (como 'em3d:pantalla' en Electron)
  fijo('__em3dPantalla', avisarPantalla, false);
  fijo('__EM3D_ESCRITORIO__', 'tauri', false);

  // ---- versión nueva (actualizacion.rs): Rust avisa aquí; la pantalla de inicio la lee y escucha 'em3d-novedad' ----
  const VERSION_APP = '__EM3D_VERSION_APP__'; // la pone Rust al crear la ventana (tauri.conf.json)
  let novedad = null;
  const copia = () => (novedad ? { app: novedad.app, url: novedad.url, descargada: novedad.descargada } : null);
  fijo('__em3dNovedad', (d) => {
    if (!d || typeof d !== 'object') return;
    novedad = { app: typeof d.app === 'string' ? d.app : null, url: typeof d.url === 'string' ? d.url : null, descargada: d.descargada === true };
    try { window.dispatchEvent(new CustomEvent('em3d-novedad', { detail: copia() })); } catch (_) { /* nada */ }
  }, false);

  fijo('escritorio', Object.freeze({
    // pantalla completa de la ventana: la tecla Esc no la quita (Esc abre los Ajustes de la app)
    pantallaCompleta: () => invocar('pantalla_completa'),
    estado: () => invocar('estado'),
    alCambiar: (fn) => { if (typeof fn === 'function') oyentes.push(fn); },
    cerrar: () => {
      // en Electron, al cerrar la página recibe 'pagehide' y el laboratorio se guarda: aquí se avisa antes de cerrar
      try { window.dispatchEvent(new Event('pagehide')); } catch (_) { /* nada */ }
      invocar('cerrar').catch(() => {});
    },
    // "Guardar como" con el diálogo del sistema: devuelve 'dialogo' (guardado) o 'cancelado'.
    // Los bytes van tal cual; el nombre, la descripción y la extensión, en encabezados (solo letras sin tilde).
    guardarArchivo: async (nombre, contenido, descripcion, ext) => {
      const blob = contenido instanceof Blob ? contenido : new Blob([contenido]);
      const datos = new Uint8Array(await blob.arrayBuffer());
      const c = (v) => encodeURIComponent(String(v == null ? '' : v));
      return invocar('guardar_archivo', datos, { headers: { 'em3d-nombre': c(nombre), 'em3d-descripcion': c(descripcion), 'em3d-ext': c(ext) } });
    },
    // versión de este ejecutable (la página puede ser más nueva si se descargó una actualización)
    version: VERSION_APP,
    // lo último que avisó Rust: { app: '1.2.0' | null, url, descargada } o null si todavía no se sabe nada
    novedad: () => copia(),
    // empieza a usar la página más nueva que ya se descargó; devuelve true si hay que recargar
    aplicarActualizacion: () => invocar('aplicar_actualizacion'),
  }), true);

  // ---- atrás / adelante: nunca (la app usa el # de la dirección para saber en qué sección está) ----
  const sinHistorial = (e) => { if (e.button === 3 || e.button === 4) e.preventDefault(); };
  for (const tipo of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'auxclick']) window.addEventListener(tipo, sinHistorial, true);
  window.addEventListener('keydown', (e) => {
    const flecha = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
    // en macOS, Opción + ← / → mueve el cursor por palabras dentro de un campo de texto: ahí se deja
    if ((e.altKey && flecha && !(MAC && editable(e.target))) || e.key === 'BrowserBack' || e.key === 'BrowserForward') e.preventDefault();
    // macOS: recargar, imprimir, buscar y atrás/adelante con ⌘ (⌘ + ← / → en un campo de texto va al inicio o al final)
    if (MAC && e.metaKey && !e.ctrlKey) {
      const k = (e.key || '').toLowerCase();
      if (['r', 'p', 'f', '[', ']'].includes(k) || (flecha && !editable(e.target))) e.preventDefault();
    }
  }, true);

  // ---- clic derecho: nunca el menú del navegador (el menú propio de la app sigue funcionando igual) ----
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---- cerrar siempre cierra: la confirmación de "¿salir?" es solo para el navegador ----
  window.addEventListener('beforeunload', (e) => { e.stopImmediatePropagation(); }, true);

  // ---- pantalla completa "de página" → pantalla completa de la ventana ----
  const pedirPantallaCompleta = function () {
    return invocar('estado').then((v) => (v ? undefined : invocar('pantalla_completa'))).then(() => undefined);
  };
  try {
    Element.prototype.requestFullscreen = pedirPantallaCompleta;
    if (Element.prototype.webkitRequestFullscreen) Element.prototype.webkitRequestFullscreen = pedirPantallaCompleta;
  } catch (_) { /* nada */ }

  // ---- sin corrector ortográfico en los buscadores ----
  document.addEventListener('DOMContentLoaded', () => { document.documentElement.spellcheck = false; }, { once: true });
})();
