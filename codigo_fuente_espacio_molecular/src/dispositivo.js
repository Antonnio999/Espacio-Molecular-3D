// Qué tipo de equipo abre la aplicación: se usa para ajustar el dibujo 3D y los controles táctiles
import { esIOS, esModesto } from './nitidez_calc.js';
const mm = (q) => { try { return window.matchMedia(q).matches; } catch (_) { return false; } };
// pantalla táctil como entrada principal (celulares y tabletas)
export const TACTIL = mm('(pointer: coarse)') || ((navigator.maxTouchPoints || 0) > 0 && mm('(hover: none)'));
// celular o tableta: pantalla táctil y no demasiado grande
export const MOVIL = TACTIL && Math.min(screen.width || 0, screen.height || 0) < 900;
// iPhone o iPad (un iPad se presenta como un Mac) y teléfono de poca memoria: para no pedirles más nitidez de la que aguantan (nitidez_calc.js)
export const IOS = esIOS({ ua: navigator.userAgent, plataforma: navigator.platform, toques: navigator.maxTouchPoints });
export const POCA_MEMORIA = esModesto({ memoria: navigator.deviceMemory, nucleos: navigator.hardwareConcurrency });
// equipo modesto: pocos núcleos o poca memoria
export const MODESTO = MOVIL || (navigator.hardwareConcurrency || 8) <= 4 || ((navigator.deviceMemory || 8) <= 4);
// Qué tarjeta de video usa el navegador: se pregunta con un lienzo de prueba antes de crear el espacio 3D.
// "Microsoft Basic Render Driver", "SwiftShader" o "llvmpipe" significan que el navegador dibuja con el
// procesador (sin tarjeta de video): pasa cuando su aceleración por hardware está apagada o bloqueada.
export const GPU = (() => {
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2') || cv.getContext('webgl');
    if (!gl) return '';
    const x = gl.getExtension('WEBGL_debug_renderer_info');
    const r = String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    const p = gl.getExtension('WEBGL_lose_context'); if (p) p.loseContext();
    return r;
  } catch (_) { return ''; }
})();
export const SOFTWARE = /swiftshader|basic render|llvmpipe|software|warp/i.test(GPU);
// modo liviano: celulares y navegadores sin tarjeta de video
export const LIVIANO = MOVIL || SOFTWARE;
export const ES_ESCRITORIO = /Electron\//.test(navigator.userAgent) || window.__EM3D_ESCRITORIO__ === 'tauri';
export const NAVEGADOR = /Edg\//.test(navigator.userAgent) ? 'edge' : /OPR\//.test(navigator.userAgent) ? 'opera' : /Chrome\//.test(navigator.userAgent) ? 'chrome' : /Firefox\//.test(navigator.userAgent) ? 'firefox' : 'otro';
export const NOMBRE_GPU = GPU.replace(/^ANGLE \((.*)\)$/, '$1').replace(/\s*\(0x[0-9a-f]+\)/i, '').replace(/ Direct3D.*$/, '').replace(/,\s*$/, '').replace(/^Google Inc\. \(([^)]*)\),?\s*/, '').replace(/^([^,]+),\s*(.*\1.*)$/, '$2');
