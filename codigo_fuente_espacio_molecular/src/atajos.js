// Rótulos de las teclas en lo que está escrito a mano en la página (plantilla.html): en Mac se reescriben con ⌘ ⌥ ⌃ ⇧ ⌫.
// En Windows y Linux no se toca nada: el texto de la plantilla ya está en su forma de siempre.
//   data-atajo="inicio"          el texto del elemento pasa a ser el rótulo (F8 → ⌥I)
//   data-titulo-atajo="inicio"   el “(F8)” del final del title pasa a ser el rótulo
//   data-solo="mac"              filas que existen solo en Mac (en otros equipos se quitan)
//   data-mac="<html>"            el contenido del elemento en Mac (cuando no basta con un rótulo)
import { MAC, rotulo } from './plataforma.js';

export function rotularAtajos(raiz = document) {
  if (!MAC) { raiz.querySelectorAll('[data-solo="mac"]').forEach((e) => e.remove()); return; }
  raiz.querySelectorAll('[data-solo="mac"]').forEach((e) => e.removeAttribute('data-solo'));
  raiz.querySelectorAll('[data-atajo]').forEach((e) => { e.textContent = rotulo(e.dataset.atajo); });
  raiz.querySelectorAll('[data-titulo-atajo]').forEach((e) => {
    const t = e.getAttribute('title') || '';
    e.setAttribute('title', t.replace(/\([^)]*\)\s*$/, `(${rotulo(e.dataset.tituloAtajo)})`));
  });
  raiz.querySelectorAll('[data-mac]').forEach((e) => { e.innerHTML = e.dataset.mac; });
}
