// La vista quieta del Laboratorio (1.6.0): cuándo un cambio de la pantalla debe mover la cámara y cuándo no. Puro: se prueba en Node.

/** ¿La ficha abierta le quita lugar al modelo? La quieta va encima: los letreros la esquivan, pero la cámara no se corre por ella */
export const quitaLugar = ({ abierta, quieta, camara }) => abierta && !(camara && quieta);

/**
 * En el celular, abrir la ficha cierra «Leer» y la zona libre crece: la vista igual se queda donde está, hasta que la zona cambie por
 * otra cosa (girar el teléfono, abrir un panel). zonaDe(): la zona libre de ahora, como texto.
 */
export function crearRetencion(zonaDe) {
  let retenida = null, enMarcha = false;
  return {
    retener(hacer) {
      const antes = retenida === null ? zonaDe() : null; enMarcha = true;
      try { hacer(); } finally { enMarcha = false; }
      const ahora = zonaDe(); retenida = ahora === antes ? null : ahora;
    },
    /** ¿Hay que dejar la vista como está ante este aviso de cambio? */
    aguanta() {
      if (enMarcha) return true;
      if (retenida === null) return false;
      if (zonaDe() === retenida) return true;
      retenida = null; return false;
    },
  };
}
