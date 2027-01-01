// Piezas compartidas por las escenas de “Conservación de la masa” (OA 18): la balanza y el matraz con su tapón o globo.
import { erlenmeyer, corcho, globoDeGoma, balanzaDigital } from '../../piezas.js';
import { v3 } from './taller.js';

export const COLOR_OK = { color: '#FFFFFF', fondo: '#1F8A4C', borde: '#1F8A4C' };
export const PANTALLA = { color: '#0F5132', fondo: '#E7F7EC', cara: true }; // la pantalla de la balanza es parte del objeto: conserva su fondo

// balanza (src/piezas.js): su plato queda en y = alto del cuerpo + 0,12. El letrero de la pantalla va delante, en el visor
export function balanza(tl, x, y, { ancho = 3.6, padre = tl.raiz, plato: rp = 1.45 } = {}) {
  return balanzaDigital(tl, { x, y, ancho, padre, plato: rp });
}

// matraz Erlenmeyer con su boca. montaje: 'abierto' | 'tapon' | 'flojo' | 'globo'. Medidas a escala 1; y = base
export function matraz(tl, x, y, { escala = 1, montaje = 'abierto', padre = tl.raiz, liquido = null, nivel = 0.75 } = {}) {
  const { g, liq, cuello } = erlenmeyer(tl, { x, y, escala, padre, color: liquido, nivel: nivel + 0.03 });
  const tapon = corcho(tl, cuello, g), globo = globoDeGoma(tl, cuello, g);
  globo.g.position.y = 2.8;
  // porte: el tamaño del globo según su volumen (1: el de siempre). Sin él vale inflado, de 0 a 1
  const poner = (m, inflado = 0, porte = null) => {
    tapon.visible = m === 'tapon' || m === 'flojo';
    tapon.position.set(m === 'flojo' ? 0.13 : 0, m === 'flojo' ? 2.98 : 2.8, 0);
    tapon.rotation.z = m === 'flojo' ? -0.24 : 0;
    globo.g.visible = m === 'globo';
    const k = Math.min(1, Math.max(0, inflado));
    if (porte === null) globo.medir(0.3 + 0.62 * k, 0.16 + 0.82 * k); else globo.medir(Math.max(0.3, 0.92 * porte), Math.max(0.16, 0.98 * porte));
  };
  poner(montaje);
  return { g, poner, liq: liq && liq.malla, nivel: liq && liq.nivel, matL: liq && liq.mat, boca: v3(x, y + 2.8 * escala, 0) };
}
