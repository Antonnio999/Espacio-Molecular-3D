// Ficha fija de un vaso (Alcalinos en agua): nombre, cronómetro, barra de avance y lo que está pasando ahí, en un solo dibujo.
// Va con fondo propio y del ancho de su columna: su texto se parte en líneas adentro y nunca invade la ficha de al lado.
import * as THREE from 'three';
import { colorLetrero, tema3D } from '../../graficos.js';
import { LIVIANO } from '../../dispositivo.js';
import { enLineas, letraQueCabe, FORMAS, anchoFicha, TAMANOS, BARRA, RENGLON } from '../../alcalinos_calc.js';

const DENS = LIVIANO ? 84 : 128, MARGEN = 0.13; // píxeles por unidad de la escena y aire por dentro
const PESO = { nombre: 900, reloj: 900, pasa: 700, nota: 700 };
const letraDe = (px, parte) => `${PESO[parte]} ${px}px Nunito, "Segoe UI", system-ui, sans-serif`;

export function fichaVaso(guardar, padre, tono) {
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  const s = new THREE.Sprite(guardar(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })));
  s.center.set(0.5, 1); s.renderOrder = 20; s.userData.letrero = false; padre.add(s);
  const medir = (t, tam, parte) => { g.font = letraDe(100, parte); return g.measureText(t).width * tam / 100; };
  let forma = '', letra = 0, tex = null, antes = '';
  function pintar(f) {
    const clave = [f.reloj, f.pasa, f.nota, Math.round(f.avance * 60)].join('|');
    if (clave === antes) return;
    antes = clave;
    const t = tema3D(), W = cv.width, H = cv.height, m = MARGEN * DENS, vivo = colorLetrero({ color: tono }).color, tinta = colorLetrero({ color: '#17202E' }).color;
    g.clearRect(0, 0, W, H);
    g.beginPath(); g.roundRect(1.5, 1.5, W - 3, H - 3, 0.24 * DENS); g.fillStyle = t.halo; g.fill();
    g.lineWidth = f.fase === 'espera' ? 2 : 4; g.strokeStyle = f.fase === 'espera' ? t.guia : vivo; g.globalAlpha = f.fase === 'espera' ? 0.35 : 1; g.stroke(); g.globalAlpha = 1;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let y = m; const dicho = [];
    const parrafo = (parte, texto, color) => {
      const px = letra * TAMANOS[parte] * DENS, L = texto ? enLineas(texto, W - 3 * m, (x) => medir(x, px, parte)) : [];
      g.font = letraDe(px, parte); g.fillStyle = color;
      for (const l of L) { g.fillText(l, W / 2, y + px * RENGLON * 0.54); y += px * RENGLON; }
      if (texto) dicho.push(texto);
    };
    if (f.corta && f.reloj) { // el nombre a la izquierda y el reloj a la derecha
      const px = letra * TAMANOS.nombre * DENS, yy = y + px * RENGLON * 0.54;
      g.font = letraDe(px, 'nombre'); g.textAlign = 'left'; g.fillStyle = tinta; g.fillText(f.nombre, m * 1.4, yy);
      g.font = letraDe(letra * TAMANOS.reloj * DENS, 'reloj'); g.textAlign = 'right'; g.fillStyle = vivo; g.fillText(f.reloj, W - m * 1.4, yy);
      g.textAlign = 'center'; y += px * RENGLON; dicho.push(f.nombre, f.reloj);
    } else {
      parrafo('nombre', f.nombre, tinta);
      if (f.reloj) parrafo('reloj', f.reloj, vivo);
    }
    const hb = BARRA * letra * DENS, grueso = hb * 0.5, x0 = m * 1.6, largo = W - 2 * x0;
    g.beginPath(); g.roundRect(x0, y + (hb - grueso) / 2, largo, grueso, grueso / 2); g.fillStyle = t.guia; g.globalAlpha = 0.22; g.fill(); g.globalAlpha = 1;
    if (f.avance > 0) { g.beginPath(); g.roundRect(x0, y + (hb - grueso) / 2, Math.max(grueso, largo * f.avance), grueso, grueso / 2); g.fillStyle = vivo; g.fill(); }
    y += hb;
    parrafo('pasa', f.pasa, tinta);
    parrafo('nota', f.nota, vivo);
    s.userData.dice = s.userData.texto = dicho.join('\n');
    tex.needsUpdate = true;
  }
  return {
    s, pintar,
    get letra() { return letra; },
    // cada forma de la escena (fila, celular acostado o de pie) tiene su medida de ficha y su letra
    medida(nueva) {
      if (nueva === forma) return;
      forma = nueva; antes = '';
      const { alto, corta } = FORMAS[forma], ancho = anchoFicha(forma);
      cv.width = Math.round(ancho * DENS); cv.height = Math.round(alto * DENS);
      letra = letraQueCabe(ancho - 3 * MARGEN, alto - 2 * MARGEN, medir, corta, 0.8);
      s.scale.set(ancho, alto, 1);
      if (tex) tex.dispose(); // otro tamaño: la textura se pide de nuevo
      else { tex = guardar(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; s.material.map = tex; }
      tex.needsUpdate = true;
    },
  };
}
