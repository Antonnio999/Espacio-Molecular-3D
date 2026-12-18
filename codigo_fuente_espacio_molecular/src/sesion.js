// Fase 10B · Memoria de la sesión: dura mientras la app está abierta. No usa localStorage ni el progreso guardado.
// Se borra al cerrar la app, con “Empezar de nuevo” de la sección (borrar(clave)) o con “Borrar progreso” (borrarTodo()).
export function crearSesion() {
  const datos = new Map();
  const copia = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
  return {
    leer: (clave, defecto = null) => (datos.has(clave) ? copia(datos.get(clave)) : defecto),
    guardar: (clave, valor) => { datos.set(clave, copia(valor)); },
    borrar: (clave) => datos.delete(clave),
    borrarTodo: () => datos.clear(),
    claves: () => [...datos.keys()],
  };
}
export const sesion = crearSesion();
