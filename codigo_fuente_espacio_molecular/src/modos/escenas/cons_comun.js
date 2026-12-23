// Piezas compartidas por las escenas de “Conservación de la masa” (OA 18): la balanza y el matraz con su tapón o globo.
import * as THREE from 'three';
import { vidrio, agua } from './util.js';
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
  const g = new THREE.Group(); g.position.set(x, y, 0); g.scale.setScalar(escala); padre.add(g);
  const vid = tl.guardar(vidrio());
  const borde = tl.mat({ color: '#8FA6C0', roughness: 0.2, metalness: 0.3 });
  const cuerpo = tl.cil(0.45, 1.9, vid, 0, 0.95, 0, g, { rb: 1.45, abierto: true }); cuerpo.renderOrder = 4;
  const cuello = tl.cil(0.45, 0.9, vid, 0, 2.35, 0, g, { abierto: true }); cuello.renderOrder = 4;
  for (const [r, alt] of [[0.45, 2.8], [1.45, 0.02], [0.45, 1.9]]) { const a = tl.toro(r, 0.035, borde, 0, alt, 0, g); a.rotation.x = Math.PI / 2; }
  let liq = null, matL = null;
  if (liquido) {
    matL = tl.guardar(agua(liquido, 0.5));
    const r = 1.45 - nivel / 1.9;
    liq = tl.cil(r, nivel, matL, 0, nivel / 2 + 0.03, 0, g, { rb: 1.4 }); liq.renderOrder = 2;
  }
  const corcho = tl.cil(0.5, 0.42, tl.mat({ color: '#B98A55', roughness: 0.9 }), 0, 2.86, 0, g);
  const goma = tl.mat({ color: '#E5484D', roughness: 0.35, transparent: true, opacity: 0.62, depthWrite: false });
  const globo = new THREE.Group(); globo.position.set(0, 2.82, 0); g.add(globo);
  const bola = tl.bola(1, goma, 0, 0, 0, globo); bola.renderOrder = 5;
  const nudo = tl.cil(0.5, 0.18, tl.mat({ color: '#C8323C', roughness: 0.5 }), 0, 0.02, 0, globo);
  const poner = (m, inflado = 0) => {
    corcho.visible = m === 'tapon' || m === 'flojo';
    corcho.position.set(m === 'flojo' ? 0.14 : 0, m === 'flojo' ? 2.98 : 2.86, 0);
    corcho.rotation.z = m === 'flojo' ? -0.22 : 0;
    globo.visible = m === 'globo';
    const k = Math.min(1, Math.max(0, inflado));
    const rx = 0.3 + 0.62 * k, ry = 0.16 + 0.82 * k;
    bola.scale.set(rx, ry, rx); bola.position.set(0, ry * 0.95, 0); nudo.visible = true;
  };
  poner(montaje);
  return { g, poner, liq, matL, boca: v3(x, y + 2.8 * escala, 0) };
}
