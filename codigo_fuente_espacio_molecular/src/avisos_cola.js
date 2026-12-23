// Cola corta de los avisos pasajeros (el cartel de arriba), sin DOM para poder probarla en Node.
// Antes había un solo hueco: un aviso nuevo borraba al anterior aunque llevara una décima de segundo a la vista.
//   · cada aviso se ve MINIMO ms por lo menos; con otro esperando, se va apenas los cumple
//   · los de alerta pasan adelante de los demás que esperan
//   · un texto repetido no se encola: si es el que se ve, su tiempo parte de nuevo
//   · hay a lo más TOPE avisos, contando el que se ve: si sobran, se descarta el más antiguo de los que esperan
export const MINIMO = 1500, TOPE = 3;
const mismo = (a, b) => a.html === b.html;

export function crearCola({ minimo = MINIMO, tope = TOPE } = {}) {
  let actual = null, espera = [];
  const mostrar = (av) => { actual = av ? { ...av, visto: 0, queda: av.dura } : null; };
  const siguiente = () => mostrar(espera.shift() || null);
  return {
    actual: () => actual,
    enEspera: () => espera.map((a) => a.html),
    /** { html, nivel, dura } → true si cambió lo que se ve */
    poner(av) {
      if (!actual) { mostrar(av); return true; }
      if (mismo(actual, av)) { Object.assign(actual, { nivel: av.nivel, queda: av.dura, visto: 0 }); espera = []; return true; } // volvió a pasar: lo que esperaba ya es viejo
      espera = espera.filter((x) => !mismo(x, av));
      if (av.nivel === 'alerta') { const i = espera.findIndex((x) => x.nivel !== 'alerta'); espera.splice(i < 0 ? espera.length : i, 0, av); } else espera.push(av);
      while (espera.length > tope - 1) { const i = espera.findIndex((x) => x.nivel !== 'alerta' && x !== av); espera.splice(i < 0 ? 0 : i, 1); }
      if (actual.visto < minimo) return false;
      siguiente();
      return true;
    },
    /** pasa el tiempo → true si cambió lo que se ve */
    pasar(ms) {
      if (!actual) return false;
      actual.visto += ms; actual.queda -= ms;
      if (actual.queda > 0 && !(espera.length && actual.visto >= minimo)) return false;
      siguiente();
      return true;
    },
    cerrar: siguiente, // la × cierra el que se ve
    vaciar() { actual = null; espera = []; },
  };
}
