// Preferencias de acceso de quien usa este computador (1.5.0). Se guardan aparte de los demás ajustes, en «em3d-accesibilidad», y no viajan
// en la clase compartida: son de la persona, no de la sección. Las reglas están en accesibilidad_calc.js.
// Este archivo no importa nada de la interfaz: lo usan ui.js, el ambiente y las escenas.
import { leer, escribir } from './almacen.js';
import { sanear, nivelDe, lecturaDe, lecturaNormal } from './accesibilidad_calc.js';

const CLAVE = 'accesibilidad';
let prefs = sanear(leer(CLAVE, null));
const oyentes = [];
const pide = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)'); } catch (_) { return null; } })();
// se lee una vez y después solo cambia con el aviso: si se mira .matches en cada cuadro, el navegador puede darlo por visto y no avisar
let reducido = !!pide && pide.matches;

export const acceso = () => prefs;
/** 2 = todo en movimiento, 1 = suave, 0 = quieto */
export const nivelMovimiento = () => nivelDe(prefs, reducido);

// lo que leen los estilos (plantilla.html), en la raíz de la página
function pintar() {
  const r = typeof document !== 'undefined' && document.documentElement;
  if (!r || !r.dataset) return;
  const L = lecturaDe(prefs), propia = !lecturaNormal(prefs);
  r.dataset.mov = String(nivelMovimiento());
  r.dataset.teclas = prefs.teclas;
  r.dataset.atomos = prefs.color;
  r.toggleAttribute('data-calma', !!prefs.calma);
  r.toggleAttribute('data-regla', prefs.regla);
  if (propia) r.dataset.lectura = prefs.lectura; else delete r.dataset.lectura;
  r.toggleAttribute('data-legible', L.letra === 'legible');
  for (const [k, v] of Object.entries({ tam: L.tam, alto: L.alto, letra: `${L.sep}em`, palabra: `${L.pal}em`, ancho: `${Math.round(L.ancho * 0.83)}ch`, peso: L.peso })) {
    if (propia) r.style.setProperty(`--lec-${k}`, String(v)); else r.style.removeProperty(`--lec-${k}`);
  }
}
export function ponerAcceso(cambio) {
  const antes = prefs, nivel = nivelMovimiento();
  prefs = sanear({ ...prefs, ...cambio });
  escribir(CLAVE, prefs);
  pintar();
  for (const f of oyentes) f(prefs, antes, nivel);
}
export const alCambiarAcceso = (f) => { oyentes.push(f); };

pintar();
// si la persona cambia «reducir movimiento» en su sistema con la app abierta, se nota al tiro
if (pide && pide.addEventListener) pide.addEventListener('change', (e) => { const nivel = nivelMovimiento(); reducido = e.matches; pintar(); for (const f of oyentes) f(prefs, prefs, nivel); });
