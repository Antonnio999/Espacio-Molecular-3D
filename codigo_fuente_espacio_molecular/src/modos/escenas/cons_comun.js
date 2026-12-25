// Piezas compartidas por las escenas de “Conservación de la masa” (OA 18): la balanza y el matraz con su tapón o globo.
import * as THREE from 'three';
import { erlenmeyer, corcho, globoDeGoma } from '../../piezas.js';
import { v3 } from './taller.js';

export const COLOR_OK = { color: '#FFFFFF', fondo: '#1F8A4C', borde: '#1F8A4C' };
export const PANTALLA = { color: '#0F5132', fondo: '#E7F7EC', cara: true }; // la pantalla de la balanza es parte del objeto: conserva su fondo

// balanza: su plato queda en y = alto del cuerpo + 0,12. El letrero de la pantalla va delante
export function balanza(tl, x, y, { ancho = 3.6, padre = tl.raiz, plato: rp = 1.45 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, 0); padre.add(g);
  tl.caja(ancho, 0.7, 2.2, tl.mat({ color: '#3A4558', roughness: 0.5 }), 0, 0.35, 0, g);
  const plato = tl.mat({ color: '#D5D9DE', metalness: 0.8, roughness: 0.25 });
  tl.cil(rp, 0.12, plato, 0, 0.76, 0, g);
  return { g, plato, arriba: y + 0.82 };
}

// matraz Erlenmeyer con su boca. montaje: 'abierto' | 'tapon' | 'flojo' | 'globo'. Medidas a escala 1; y = base
export function matraz(tl, x, y, { escala = 1, montaje = 'abierto', padre = tl.raiz, liquido = null, nivel = 0.75 } = {}) {
  const { g, liq, cuello } = erlenmeyer(tl, { x, y, escala, padre, color: liquido, nivel: nivel + 0.03 });
  const tapon = corcho(tl, cuello, g), globo = globoDeGoma(tl, cuello, g);
  globo.g.position.y = 2.8;
  const poner = (m, inflado = 0) => {
    tapon.visible = m === 'tapon' || m === 'flojo';
    tapon.position.set(m === 'flojo' ? 0.13 : 0, m === 'flojo' ? 2.98 : 2.8, 0);
    tapon.rotation.z = m === 'flojo' ? -0.24 : 0;
    globo.g.visible = m === 'globo';
    const k = Math.min(1, Math.max(0, inflado));
    globo.medir(0.3 + 0.62 * k, 0.16 + 0.82 * k);
  };
  poner(montaje);
  return { g, poner, liq: liq && liq.malla, matL: liq && liq.mat, boca: v3(x, y + 2.8 * escala, 0) };
}
