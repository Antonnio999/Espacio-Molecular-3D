// Una hoja para imprimir: se arma aparte, el resto de la página se esconde solo al imprimir (@media print, en plantilla.html) y se quita al terminar.
import { h } from './ui.js';

let sale = null;
export async function imprimirHoja(contenido, { clase = '', alFallar } = {}) {
  if (sale) sale.remove();
  const hoja = sale = h('div', { id: 'hojaImprimir', class: clase }, contenido);
  document.body.append(hoja);
  const fin = () => { window.removeEventListener('afterprint', fin); hoja.remove(); if (sale === hoja) sale = null; };
  window.addEventListener('afterprint', fin);
  await Promise.all([...hoja.querySelectorAll('img')].map((i) => (i.decode ? i.decode().catch(() => {}) : null)));
  try { window.print(); } catch (_) { fin(); if (alFallar) alFallar(); }
}
