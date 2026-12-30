// El recuadro del foco (1.6.0): se ve al navegar con el teclado, nunca pegado a lo que se tocó con el mouse o el dedo.
// El navegador enciende :focus-visible en lo último que se tocó apenas se aprieta cualquier tecla: en el Laboratorio, donde W, A, S, D y E mueven
// la vista, «Ver ficha completa» quedaba con un borde amarillo hasta hacer clic en otra parte. Aquí se marca lo que tomó el foco con un toque, y
// la marca se quita apenas esa persona usa el teclado sobre eso mismo (Enter, Espacio) o el foco cambia de lugar.
const MARCA = 'data-foco-toque';

export function iniciarFoco(donde = window) {
  let toque = false, marcado = null;
  const soltar = () => { if (marcado) marcado.removeAttribute(MARCA); marcado = null; };
  donde.addEventListener('pointerdown', () => { toque = true; }, true);
  donde.addEventListener('keydown', (e) => { toque = false; if (marcado && (e.key === 'Tab' || e.key === 'Enter' || e.key === ' ') && !e.ctrlKey && !e.altKey && !e.metaKey) soltar(); }, true);
  donde.addEventListener('focusin', (e) => {
    const t = e.target; soltar(); // en una casilla o un deslizador el teclado es lo que sigue: su recuadro se queda
    if (toque && t.matches && !t.matches('input, textarea, select, [contenteditable]')) { marcado = t; t.setAttribute(MARCA, ''); }
  }, true);
  donde.addEventListener('focusout', soltar, true);
  // tocar otra vez lo que ya tenía el foco (llegó con Tab): no hay focusin nuevo
  donde.addEventListener('click', (e) => { const t = document.activeElement; if (e.detail && t && t !== document.body && t.contains(e.target) && !t.matches('input, textarea, select, [contenteditable]')) { soltar(); marcado = t; t.setAttribute(MARCA, ''); } }, true);
}
