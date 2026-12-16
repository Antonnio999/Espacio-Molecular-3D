// Gráfico de líneas en vivo, dibujado en una textura (se ve dentro del espacio 3D)
import * as THREE from 'three';
import { conEspalda } from './util.js';

const W = 800, H = 500, IZQ = 84, DER = 22, ARR = 62, ABA = 66;

export function grafico(tl, { ancho = 7, x = [0, 60], y = [0, 100], ejeX = '', ejeY = '', series, padre = tl.raiz }) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const tex = tl.guardar(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const geo = tl.guardar(new THREE.PlaneGeometry(ancho, ancho * H / W));
  // con espalda: al mirar la escena desde atrás el gráfico no desaparece ni se lee al revés
  const m = conEspalda(tl.malla(geo, tl.basico({ map: tex, transparent: true, toneMapped: false }), 0, 0, 0, padre));
  const datos = series.map(() => []);
  const px = (v) => IZQ + (v - x[0]) / (x[1] - x[0]) * (W - IZQ - DER);
  const py = (v) => H - ABA - (v - y[0]) / (y[1] - y[0]) * (H - ABA - ARR);
  const fuente = (t) => { g.font = `800 ${t}px Nunito, system-ui, sans-serif`; };

  function pintar() {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#FFFFFF'; g.beginPath(); if (g.roundRect) g.roundRect(2, 2, W - 4, H - 4, 22); else g.rect(2, 2, W - 4, H - 4); g.fill();
    g.strokeStyle = '#D5DBE5'; g.lineWidth = 4; g.stroke();
    g.lineWidth = 2; fuente(22); g.fillStyle = '#5B667A';
    for (let i = 0; i <= 5; i++) {
      const vy = y[0] + (y[1] - y[0]) * i / 5, vx = x[0] + (x[1] - x[0]) * i / 5;
      g.strokeStyle = '#E8ECF3'; g.beginPath(); g.moveTo(IZQ, py(vy)); g.lineTo(W - DER, py(vy)); g.stroke();
      g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(String(Math.round(vy)), IZQ - 10, py(vy));
      g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(String(Math.round(vx)), px(vx), H - ABA + 8);
    }
    g.strokeStyle = '#8C9BB8'; g.lineWidth = 3; g.beginPath(); g.moveTo(IZQ, ARR); g.lineTo(IZQ, H - ABA); g.lineTo(W - DER, H - ABA); g.stroke();
    g.fillStyle = '#3A4558'; g.textBaseline = 'alphabetic';
    g.textAlign = 'right'; g.fillText(ejeX, W - DER, H - 14);
    g.textAlign = 'left'; g.fillText(ejeY, 18, 30);
    // leyenda arriba a la derecha
    let lx = W - DER; fuente(23);
    for (let i = series.length - 1; i >= 0; i--) {
      const t = series[i].nombre, w = g.measureText(t).width;
      g.fillStyle = '#17202E'; g.textAlign = 'right'; g.fillText(t, lx, 30);
      g.fillStyle = series[i].color; g.fillRect(lx - w - 34, 17, 26, 12);
      lx -= w + 56;
    }
    datos.forEach((d, i) => {
      if (!d.length) return;
      g.strokeStyle = series[i].color; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath();
      d.forEach(([a, b], k) => { const X = px(Math.min(a, x[1])), Y = py(Math.max(y[0], Math.min(b, y[1]))); if (k) g.lineTo(X, Y); else g.moveTo(X, Y); });
      g.stroke();
      const [a, b] = d[d.length - 1];
      g.fillStyle = series[i].color; g.beginPath(); g.arc(px(Math.min(a, x[1])), py(Math.max(y[0], Math.min(b, y[1]))), 9, 0, 7); g.fill();
    });
    tex.needsUpdate = true;
  }
  pintar();
  return {
    malla: m,
    punto(i, a, b) { if (a <= x[1]) datos[i].push([a, b]); },
    limpiar() { datos.forEach(d => { d.length = 0; }); pintar(); },
    pintar,
  };
}
