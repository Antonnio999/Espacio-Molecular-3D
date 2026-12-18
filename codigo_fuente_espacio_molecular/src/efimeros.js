// Fase 10A · Registro de nodos sueltos en <body> (sombras de arrastre, fichitas): se barren al cambiar de sección,
// al perder el foco la ventana, con Escape y cuando la pestaña se oculta. Sin DOM propio: recibe los nodos.
export function crearEfimeros() {
  const vivos = new Map(); // nodo → al quitar (función opcional que además cancela el arrastre dueño)
  return {
    poner(nodo, alQuitar = null) { vivos.set(nodo, alQuitar); if (nodo && nodo.setAttribute) nodo.setAttribute('data-em3d-efimero', ''); return nodo; },
    soltar(nodo) { vivos.delete(nodo); }, // el dueño ya lo quitó bien
    barrer(motivo = '') {
      let n = 0;
      for (const [nodo, alQuitar] of [...vivos]) {
        vivos.delete(nodo);
        try { if (alQuitar) alQuitar(motivo); } catch (_) { /* el barrido sigue con los demás */ }
        if (nodo && nodo.remove) nodo.remove();
        n++;
      }
      return n;
    },
    cuantos: () => vivos.size,
  };
}
export const efimeros = crearEfimeros();
