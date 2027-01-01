// Cola corta de los avisos pasajeros (el cartel de arriba), sin DOM para poder probarla en Node.
// Antes había un solo hueco: un aviso nuevo borraba al anterior aunque llevara una décima de segundo a la vista.
//   · cada aviso se ve MINIMO ms por lo menos; con otro esperando, se va apenas los cumple
//   · los de alerta pasan adelante de los demás que esperan
//   · un texto repetido no se encola: si es el que se ve, su tiempo parte de nuevo
//   · hay a lo más TOPE avisos, contando el que se ve: si sobran, se descarta el más antiguo de los que esperan
//   · Modo docente: los que explican lo que se está viendo (explica: true) se guardan (retener) y salen con «Mostrar
//     respuesta» (soltar). Los de error o seguridad, y los que dicen por qué un botón no hace nada, se muestran igual
//   · mientras un momento usa los controles por su cuenta (callar), las confirmaciones de rutina no salen: su nombre ya se ve
export const MINIMO = 1500, TOPE = 3;
const mismo = (a, b) => a.html === b.html;

export function crearCola({ minimo = MINIMO, tope = TOPE } = {}) {
  let actual = null, espera = [], reteniendo = false, callado = false, guardados = [];
  const mostrar = (av) => { actual = av ? { ...av, visto: 0, queda: av.dura } : null; };
  const siguiente = () => mostrar(espera.shift() || null);
  const cola = {
    actual: () => actual,
    enEspera: () => espera.map((a) => a.html),
    /** { html, nivel, dura } → true si cambió lo que se ve */
    poner(av) {
      if (reteniendo && av.explica) { guardados = [...guardados.filter((x) => !mismo(x, av)), av].slice(-tope); return false; }
      if (callado && !av.explica && av.nivel !== 'alerta') return false;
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
    vaciar() { actual = null; espera = []; guardados = []; },
    /** la persona abrió otra cosa: los pasajeros se van al tiro. Se quedan los de alerta y los guardados para «Mostrar respuesta» */
    despejar() { espera = espera.filter((x) => x.nivel === 'alerta'); if (actual && actual.nivel !== 'alerta') siguiente(); },
    /** Modo docente: desde ahora los avisos que explican se guardan; con false se vuelve a lo normal y lo guardado se olvida */
    retener(si) { reteniendo = !!si; guardados = []; },
    callar(si) { callado = !!si; },
    guardados: () => guardados.map((a) => a.html),
    /** muestra lo guardado y deja de guardar → true si cambió lo que se ve */
    soltar() { reteniendo = false; const l = guardados; guardados = []; return l.map((av) => cola.poner(av)).some(Boolean); },
  };
  return cola;
}
