import { alAncho } from '../../ui.js';
// Curva de calentamiento del agua: la muestra avanza o retrocede por la curva según el calor que gana o pierde.
// La posición u recorre un esquema (los tramos no están a escala de energía):
// hielo 0–1 · fusión 1–3,2 · agua líquida 3,2–5,2 · ebullición 5,2–9 · vapor 9–9,8
export const U = { fus0: 1, fus1: 3.2, eb0: 5.2, eb1: 9, fin: 9.8 };
export const VEL_U = 0.7; // cuánto avanza la muestra por segundo

// hasta dónde llega la muestra si se la lleva a la temperatura T
export const uDe = (T) => (T < 0 ? (T + 40) / 40 : T < 100 ? U.fus1 + (T / 100) * (U.eb0 - U.fus1) : U.eb1 + ((T - 100) / 40) * (U.fin - U.eb1));

// temperatura de la muestra y reparto sólido (h), líquido (l) y gas (v) en la posición u
export function muestraEn(u) {
  const lim = (k) => Math.min(1, Math.max(0, k));
  if (u < U.fus0) return { T: -40 + 40 * u, h: 1, l: 0, v: 0, tramo: 'hielo' };
  if (u < U.fus1) { const k = lim((u - U.fus0) / (U.fus1 - U.fus0)); return { T: 0, h: 1 - k, l: k, v: 0, tramo: 'fusion' }; }
  if (u <= U.eb0) return { T: 100 * lim((u - U.fus1) / (U.eb0 - U.fus1)), h: 0, l: 1, v: 0, tramo: 'agua' };
  if (u < U.eb1) { const k = lim((u - U.eb0) / (U.eb1 - U.eb0)); return { T: 100, h: 0, l: 1 - k, v: k, tramo: 'ebullicion' }; }
  return { T: 100 + 40 * lim((u - U.eb1) / (U.fin - U.eb1)), h: 0, l: 0, v: 1, tramo: 'vapor' };
}

const PTS = [[0, -40], [U.fus0, 0], [U.fus1, 0], [U.eb0, 100], [U.eb1, 100], [U.fin, 140]];
const NS = 'http://www.w3.org/2000/svg';

// { el, poner(u, sentido) }: sentido +1 calentando, −1 enfriando, 0 estable
export function graficoCurva() {
  const el = document.createElement('div');
  el.className = 'curva';
  // el dibujo se hace a la medida del panel: X e Y salen del ancho y de la letra de ahora
  let W = 0, H = 0, f = 13, uAhora = null;
  const izq = () => 3.7 * f, X = (u) => izq() + (u / U.fin) * (W - izq() - 10), Y = (T) => H - 2.1 * f - ((T + 40) / 180) * (H - 3.9 * f);
  const trazar = () => {
    const ruta = PTS.map(([u, T], i) => `${i ? 'L' : 'M'}${X(u).toFixed(1)} ${Y(T).toFixed(1)}`).join(' ');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.setProperty('--cv-f', `${f}px`);
    svg.innerHTML = `<path d="M${izq()} ${0.8 * f}V${Y(-40)}H${W - 6}" class="cv-eje"/>
    ${[-40, 0, 100].map(T => `<path d="M${izq() - 3} ${Y(T)}H${W - 6}" class="cv-guia"/><text x="${izq() - 6}" y="${Y(T) + 0.35 * f}" class="cv-num" text-anchor="end">${T < 0 ? '−40' : T} °C</text>`).join('')}
    <path d="${ruta}" class="cv-linea"/>
    <path class="cv-rastro"/>
    <text x="${Math.max(X(U.fus0) + 4, X(0.35) + 10 + 2.6 * f)}" y="${Y(0) + 1.15 * f}" class="cv-meseta">Fusión (0 °C)</text>
    <text x="${X(U.eb1)}" y="${Y(100) - 0.55 * f}" class="cv-meseta" text-anchor="end">Ebullición (100 °C)</text>
    <text x="${X(0.35) + 7}" y="${Y(-40) - 0.4 * f}" class="cv-fase">hielo</text>
    <text x="${X(4.3) + 6}" y="${Y(40)}" class="cv-fase">agua</text>
    <text x="${X(U.fin) - 6}" y="${Y(140) + 0.2 * f}" class="cv-fase" text-anchor="end">vapor</text>
    <text x="${(izq() + W - 6) / 2}" y="${H - 0.6 * f}" class="cv-num" text-anchor="middle">Calor entregado a la muestra →</text>
    <circle r="6" class="cv-punto"/>`;
    rastro = svg.querySelector('.cv-rastro'); punto = svg.querySelector('.cv-punto');
  };
  el.innerHTML = `<svg role="img" aria-label="Curva de calentamiento del agua con dos mesetas: fusión a 0 grados y ebullición a 100 grados"></svg><p class="cv-nota"></p><p class="cv-escala">Esquema: los tramos no están a escala. Hervir 1 g de agua pide 2260 J; derretirlo, 334 J.</p>`;
  const svg = el.querySelector('svg'), nota = el.querySelector('.cv-nota');
  let rastro = null, punto = null;
  let desde = null, antes = 0, ultimo = '';
  const NOTAS = {
    fusion: ['Se derrite: la temperatura se queda en 0 °C. El calor se usa en separar las moléculas del hielo.', 'Se congela: la temperatura se queda en 0 °C mientras las moléculas se ordenan y entregan calor.'],
    ebullicion: ['Hierve: la temperatura se queda en 100 °C. El calor se usa en separar del todo las moléculas.', 'Se condensa: la temperatura se queda en 100 °C mientras las moléculas se juntan y entregan calor.'],
  };
  function poner(u, sentido) {
    // el rastro marca el tramo recorrido desde la última vez que cambió el sentido
    if (sentido && sentido !== antes) { desde = u; antes = sentido; }
    uAhora = [u, sentido];
    const m = muestraEn(u);
    if (desde !== null) {
      const a = Math.min(desde, u), b = Math.max(desde, u);
      const pts = [a, ...PTS.map(p => p[0]).filter(x => x > a && x < b), b];
      rastro.setAttribute('d', pts.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(muestraEn(x).T).toFixed(1)}`).join(' '));
    }
    rastro.classList.toggle('frio', antes < 0);
    punto.setAttribute('cx', X(u)); punto.setAttribute('cy', Y(m.T));
    punto.classList.toggle('frio', antes < 0 && !!sentido);
    const t = NOTAS[m.tramo] && (sentido || m.h * m.l + m.l * m.v > 0)
      ? NOTAS[m.tramo][antes < 0 ? 1 : 0]
      : sentido > 0 ? 'Calentando: las moléculas se mueven más rápido y la temperatura sube.' : sentido < 0 ? 'Enfriando: las moléculas se mueven más lento y la temperatura baja.' : 'Mueva el termómetro de abajo para calentar o enfriar.';
    if (t !== ultimo) { ultimo = t; nota.textContent = t; }
  }
  alAncho(el, (ancho, letra) => { W = ancho - 2; f = letra; H = Math.round(Math.min(Math.max(W * 0.62, 14.5 * f), 330)); trazar(); if (uAhora) poner(...uAhora); });
  return { el, poner };
}
