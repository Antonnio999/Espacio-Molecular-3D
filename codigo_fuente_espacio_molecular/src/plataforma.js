// Plataforma y teclado (Fase 9D): ¿es un Mac?, cómo se escriben los atajos allí y qué hace cada tecla alternativa.
// Puro: no toca la página. La única lectura del entorno (navigator) se inyecta para poder probarlo en Node
// (tools/pruebas/plataforma.mjs). Los rótulos visibles se generan siempre desde aquí, nunca escritos a mano.

// Mac de verdad. navigator.userAgentData no existe en Safari ni en WKWebView; navigator.platform da "MacIntel" en un
// Mac y también en un iPad en modo escritorio, que se distingue porque tiene pantalla táctil (maxTouchPoints > 1).
export function esMac(nav = globalThis.navigator) {
  if (!nav) return false;
  const p = String((nav.userAgentData && nav.userAgentData.platform) || nav.platform || '').toLowerCase();
  const ipad = p.startsWith('mac') && (nav.maxTouchPoints || 0) > 1;
  return p.startsWith('mac') && !ipad;
}
export const MAC = esMac();

export const tecla = (mac) => (mac
  ? { mod: '⌘', alt: '⌥', ctrl: '⌃', shift: '⇧', borrar: '⌫', supr: '⌦', izq: '←', der: '→', sep: '' }
  : { mod: 'Ctrl', alt: 'Alt', ctrl: 'Ctrl', shift: 'Mayús', borrar: 'Retroceso', supr: 'Supr', izq: '←', der: '→', sep: '+' });

// En Mac los modificadores siguen el orden de Apple: ⌃ ⌥ ⇧ ⌘ y al final la tecla. En Windows y Linux, el orden que se dé.
const ORDEN_APPLE = ['ctrl', 'alt', 'shift', 'mod'];
export function atajo(partes, mac = MAC) {
  const t = tecla(mac);
  let lista = partes;
  if (mac) {
    const mods = ORDEN_APPLE.filter((m) => partes.includes(m));
    lista = [...mods, ...partes.filter((x) => !ORDEN_APPLE.includes(x))];
  }
  return lista.map((x) => t[x] ?? x).join(t.sep);
}

// Cómo se muestra cada atajo de la app (Ayuda, title de los botones, menús). En Mac se muestra la alternativa
// que no choca con las teclas de brillo, volumen y Launchpad (F1 a F11 hacen otra cosa sin la tecla fn).
const ROTULOS = {
  inicio: { win: ['F8'], mac: ['alt', 'I'] },
  presentar: { win: ['F2'], mac: ['alt', 'R'] },
  docente: { win: ['F4'], mac: ['alt', 'T'] },
  completa: { win: ['F11'], mac: ['ctrl', 'mod', 'F'] },
  ayuda: { win: ['F1'], mac: ['mod', 'shift', '?'] },
  deshacer: { win: ['mod', 'Z'], mac: ['mod', 'Z'] },
  rehacer: { win: ['mod', 'shift', 'Z'], mac: ['mod', 'shift', 'Z'] },
  guardar: { win: ['mod', 'S'], mac: ['mod', 'S'] },
  buscar: { win: ['mod', 'K'], mac: ['mod', 'K'] },
  anterior: { win: ['Re Pág'], mac: ['alt', 'izq'] },
  siguiente: { win: ['Av Pág'], mac: ['alt', 'der'] },
};
// ⌘⇧/ en el teclado estadounidense es ⌘? para quien lo lee: se muestra como el usuario lo piensa
export function rotulo(id, mac = MAC) {
  const r = ROTULOS[id];
  if (!r) return '';
  const partes = mac ? r.mac : r.win;
  return id === 'ayuda' && mac ? `${tecla(true).mod}?` : atajo(partes, mac);
}
// borrar (Mac: ⌫ y fn+⌫; Windows: Supr y Retroceso)
export function rotuloBorrar(mac = MAC) { const t = tecla(mac); return mac ? t.borrar : `${t.supr} o ${t.borrar}`; }

// Los atajos de la Fase 9D que existen solo en Mac. Leen e.code (no e.key): con ⌥ las letras cambian de carácter
// (⌥E escribe ´) y en un teclado en español latino la tecla del “?” no es la misma que en el estadounidense.
// Devuelve 'presentar', 'docente', 'inicio', 'completa', 'ayuda', 'anterior', 'siguiente' o null.
export function accionMac(e) {
  if (!e) return null;
  const code = e.code || '';
  const sinOtros = !e.ctrlKey && !e.metaKey && !e.shiftKey;
  if (e.altKey && sinOtros) {
    if (code === 'KeyR') return 'presentar';
    if (code === 'KeyT') return 'docente';
    if (code === 'KeyI') return 'inicio';
    if (code === 'ArrowLeft') return 'anterior';
    if (code === 'ArrowRight') return 'siguiente';
    return null;
  }
  // ⌃⌘F: pantalla completa estándar de macOS
  if (e.metaKey && e.ctrlKey && !e.altKey && !e.shiftKey && code === 'KeyF') return 'completa';
  // ⌘? (⌘⇧/): en español latino el “?” sale con Mayús en otra tecla; se acepta por carácter o por código
  if (e.metaKey && !e.ctrlKey && !e.altKey && (e.key === '?' || (e.shiftKey && code === 'Slash'))) return 'ayuda';
  return null;
}

// Deshacer y rehacer. El modificador es ⌘ en Mac y Ctrl en Windows y Linux (ctrlKey sin metaKey no vale en Mac).
// Se lee e.key (la letra que escribe la persona), como se hace con todo atajo de ⌘ + letra.
const modPrincipal = (e, mac) => (mac ? !!e.metaKey && !e.ctrlKey : !!e.ctrlKey && !e.metaKey);
const esLetra = (e, l) => String(e.key || '').toLowerCase() === l;
export function esDeshacer(e, mac = MAC) { return modPrincipal(e, mac) && !e.altKey && !e.shiftKey && esLetra(e, 'z'); }
export function esRehacer(e, mac = MAC) {
  if (!modPrincipal(e, mac) || e.altKey) return false;
  if (esLetra(e, 'z') && e.shiftKey) return true;
  return !mac && esLetra(e, 'y') && !e.shiftKey;    // Ctrl+Y no se usa en Mac
}
export function esGuardar(e, mac = MAC) { return modPrincipal(e, mac) && !e.altKey && !e.shiftKey && esLetra(e, 's'); }
export function esBuscar(e, mac = MAC) { return modPrincipal(e, mac) && !e.altKey && !e.shiftKey && esLetra(e, 'k'); }

// Trackpad, Magic Mouse y rueda: el navegador no dice qué dispositivo mandó el evento "wheel", se deduce.
//   · pellizco: wheel con ctrlKey (WebKit y Chromium lo mandan así)
//   · rueda clásica: deltaMode 1 o 2, o saltos grandes (50 o más)
//   · trackpad / Magic Mouse: deltas pequeños y continuos, o con movimiento de lado (deltaX ≠ 0)
// No es perfecto: por eso Ajustes deja elegir qué hacen dos dedos (orbitar o hacer zoom).
export function clasificarRueda(e) {
  if (e.ctrlKey) return 'pellizco';
  if (e.deltaMode && e.deltaMode !== 0) return 'rueda';
  if (Math.abs(e.deltaX || 0) > 0) return 'trackpad';
  return Math.abs(e.deltaY || 0) >= 50 ? 'rueda' : 'trackpad';
}
// Pellizco → el delta que entiende OrbitControls (que lo convierte en 0,95^(zoomSpeed·|delta|/100) por evento).
// Se limita lo que puede hacer un solo evento para que un pellizco muy rápido no atraviese la escena.
export const PELLIZCO_MAX = 40;
export function deltaPellizco(deltaY) {
  const d = Math.max(-PELLIZCO_MAX, Math.min(PELLIZCO_MAX, Number(deltaY) || 0));
  return d * 8;
}
// Gesto de Safari (gesturechange): el cambio de escala entre dos eventos se vuelve el mismo delta de rueda.
export function deltaGesto(escalaAhora, escalaAntes, zoomSpeed = 0.8) {
  if (!(escalaAhora > 0) || !(escalaAntes > 0)) return 0;
  const k = Math.log(escalaAhora / escalaAntes);           // > 0 al separar los dedos (acercar)
  const x = k / -Math.log(0.95);                           // cuántas "potencias de 0,95"
  const d = -(x / zoomSpeed) / 0.01;                       // deltaY negativo = acercar
  return Math.max(-PELLIZCO_MAX * 8, Math.min(PELLIZCO_MAX * 8, d));
}
// Dos dedos orbitando: píxeles de desplazamiento → radianes
export const RAD_POR_PX = 0.005;
