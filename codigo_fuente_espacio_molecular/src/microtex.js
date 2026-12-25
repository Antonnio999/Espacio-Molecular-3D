// Micro-texturas procedurales (Fase 9B): se dibujan en un Canvas chico (64 a 128 px) con un azar fijo, así que salen
// siempre iguales, no pesan nada en el .html (cero imágenes) y se guardan en una caché. Dan "tacto" a las piezas:
// grano de metal, óxido, vetas de madera, vidrio esmerilado y la sombra de contacto.
import * as THREE from 'three';
import { azar } from './arte3d.js'; // repetible: la misma textura en todos los equipos

const cache = new Map();

function hacer(clave, n, pintar, { repetir = true, color = true } = {}) {
  if (cache.has(clave)) return cache.get(clave);
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  pintar(cv.getContext('2d'), n, azar(clave.length * 2654435761));
  const t = new THREE.CanvasTexture(cv);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 2;
  cache.set(clave, t);
  return t;
}
const gris = (g, a = 1) => `rgba(${g}, ${g}, ${g}, ${a})`;

export const microtex = {
  // metal con grano fino: casi blanco con rayitas y puntos grises (se multiplica por el color del material)
  grano() {
    return hacer('grano', 128, (g, n, r) => {
      g.fillStyle = gris(236); g.fillRect(0, 0, n, n);
      for (let i = 0; i < 900; i++) { g.fillStyle = gris(200 + Math.floor(r() * 50), 0.55); g.fillRect(r() * n, r() * n, 1 + r() * 2, 1); }
      for (let i = 0; i < 60; i++) { g.fillStyle = gris(150 + Math.floor(r() * 40), 0.35); g.fillRect(r() * n, r() * n, 2 + r() * 5, 1); }
    });
  },
  // óxido: manchas pardas y naranjas sobre un fondo claro (también se multiplica por el color)
  oxido() {
    return hacer('oxido', 128, (g, n, r) => {
      g.fillStyle = 'rgb(236, 214, 190)'; g.fillRect(0, 0, n, n);
      for (let i = 0; i < 70; i++) {
        const x = r() * n, y = r() * n, rad = 4 + r() * 16;
        const c = r() < 0.5 ? '176, 92, 40' : '120, 58, 28';
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, `rgba(${c}, 0.55)`); gr.addColorStop(1, `rgba(${c}, 0)`);
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(90, 44, 20, ${0.15 + r() * 0.2})`; g.fillRect(r() * n, r() * n, 1, 1); }
    });
  },
  // vetas de madera: líneas onduladas en el sentido del largo
  vetas() {
    return hacer('vetas', 128, (g, n, r) => {
      g.fillStyle = 'rgb(240, 222, 196)'; g.fillRect(0, 0, n, n);
      for (let i = 0; i < 26; i++) {
        const y0 = r() * n, amp = 1 + r() * 3, fase = r() * 6, ancho = 0.6 + r() * 1.6;
        g.strokeStyle = `rgba(120, 78, 40, ${0.12 + r() * 0.22})`; g.lineWidth = ancho;
        g.beginPath();
        for (let x = 0; x <= n; x += 4) { const y = y0 + Math.sin(x / n * 6.28 + fase) * amp; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
      }
    });
  },
  // vidrio esmerilado: puntitos claros y oscuros muy suaves (para el mapa de rugosidad o como color)
  esmerilado() {
    return hacer('esmerilado', 64, (g, n, r) => {
      g.fillStyle = gris(215); g.fillRect(0, 0, n, n);
      for (let i = 0; i < 700; i++) { g.fillStyle = gris(190 + Math.floor(r() * 65), 0.5); g.fillRect(r() * n, r() * n, 1, 1); }
    });
  },
  // costra de un salar: placas de varios lados con el borde levantado y una grieta de tierra entre ellas. La placa de la esquina
  // (0, 0) tiene el centro liso: de ahí toman su tono las partes del terreno que van sin dibujo
  salar() {
    return hacer('salar', 256, (g, n, r) => {
      const S = [[0, 0]];
      for (let i = 0; S.length < 24 && i < 4000; i++) { const p = [r(), r()]; if (S.every((q) => Math.hypot(...p.map((v, k) => { const d = Math.abs(v - q[k]); return Math.min(d, 1 - d); })) > 0.155)) S.push(p); }
      const claro = S.map((_, i) => (i ? 238 + r() * 17 : 255)), im = g.createImageData(n, n);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let a = 9, b = 9, cual = 0;
        for (let k = 0; k < S.length; k++) {
          let dx = Math.abs(x / n - S[k][0]), dy = Math.abs(y / n - S[k][1]); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy);
          const d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; cual = k; } else if (d < b) b = d;
        }
        const e = b - a, j = (y * n + x) * 4, grieta = Math.min(1, Math.max(0, (e - 0.006) / 0.012)), borde = Math.max(0, 1 - Math.abs(e - 0.03) / 0.022);
        const v = claro[cual] - 14 * Math.min(1, a * 5) + 20 * borde;
        im.data[j] = Math.min(255, 200 + (v - 200) * grieta); im.data[j + 1] = Math.min(255, 186 + (v - 186) * grieta); im.data[j + 2] = Math.min(255, 164 + (v - 164) * grieta); im.data[j + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    });
  },
  // sombra de contacto: mancha oscura que se desvanece hacia los bordes (sin repetir, sin color)
  contacto() {
    return hacer('contacto', 128, (g, n) => {
      const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      gr.addColorStop(0, 'rgba(20, 28, 42, 0.55)'); gr.addColorStop(0.55, 'rgba(20, 28, 42, 0.22)'); gr.addColorStop(1, 'rgba(20, 28, 42, 0)');
      g.fillStyle = gr; g.fillRect(0, 0, n, n);
    }, { repetir: false });
  },
};

// Para las pruebas: cuántas micro-texturas hay guardadas (son pocas y no crecen)
export const microtexGuardadas = () => cache.size;
// Libera todas (solo si algún día hiciera falta; normalmente se quedan para toda la sesión)
export function liberarMicrotex() { cache.forEach((t) => t.dispose()); cache.clear(); }
