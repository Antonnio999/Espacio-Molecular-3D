// Fase 10D · La casa: cada cable tiene que empezar y terminar en un borne real, en 3D (no solo vistos de frente).
// cables: [{ id, de, a, puntos: [[x,y,z], ...] }]; bornes: { idBorne: [x,y,z] }. Devuelve la lista de errores.
export function revisarCables(cables, bornes, tol = 0.05) {
  const err = [], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  for (const c of cables) {
    const ini = c.puntos[0], fin = c.puntos[c.puntos.length - 1];
    if (!bornes[c.de]) err.push(`${c.id}: no existe el borne ${c.de}`);
    else if (d(ini, bornes[c.de]) > tol) err.push(`${c.id}: no llega a ${c.de} (${d(ini, bornes[c.de]).toFixed(2)})`);
    if (!bornes[c.a]) err.push(`${c.id}: no existe el borne ${c.a}`);
    else if (d(fin, bornes[c.a]) > tol) err.push(`${c.id}: no llega a ${c.a} (${d(fin, bornes[c.a]).toFixed(2)})`);
  }
  return err;
}
// Algo “flota” si no toca su apoyo. Tres casos, según `anclaje` del objeto:
//  · sin anclaje (o 'piso'): la parte de abajo (y mínima) tiene que quedar sobre el piso o el mueble más alto que tenga debajo.
//    objeto { id, abajo, x, z }; apoyo { id, arriba, x0, x1, z0, z1 } (sin `tipo` o tipo 'piso').
//  · anclaje 'techo' (lámpara colgada, soquete): la parte de arriba toca un techo que la cubre.
//    objeto { id, anclaje: 'techo', arriba, x, z }; apoyo { id, tipo: 'techo', abajo, x0, x1, z0, z1 }.
//  · anclaje 'pared' (enchufe, interruptor, LED de muro): su cara de atrás toca una pared en el tramo que la contiene.
//    objeto { id, anclaje: 'pared', eje: 'x' | 'z', cara, x, y, z }; apoyo { id, tipo: 'pared', eje, valor, y0, y1, a0, a1 }
//    (`valor` = coordenada del muro en `eje`; a0..a1 = tramo en el otro eje horizontal).
// Devuelve los id de los que flotan.
export function flotantes(objetos, apoyos, tol = 0.03) {
  const piso = apoyos.filter((s) => !s.tipo || s.tipo === 'piso');
  return objetos.filter((o) => {
    if (o.anclaje === 'techo') {
      return !apoyos.some((s) => s.tipo === 'techo' && o.x >= s.x0 && o.x <= s.x1 && o.z >= s.z0 && o.z <= s.z1 && Math.abs(o.arriba - s.abajo) <= tol);
    }
    if (o.anclaje === 'pared') {
      const otro = o.eje === 'x' ? o.z : o.x;
      return !apoyos.some((s) => s.tipo === 'pared' && s.eje === o.eje && Math.abs(o.cara - s.valor) <= tol && o.y >= s.y0 && o.y <= s.y1 && otro >= s.a0 && otro <= s.a1);
    }
    const bajo = piso.filter((s) => o.x >= s.x0 && o.x <= s.x1 && o.z >= s.z0 && o.z <= s.z1 && s.arriba <= o.abajo + tol);
    const altura = bajo.length ? Math.max(...bajo.map((s) => s.arriba)) : 0;
    return o.abajo - altura > tol;
  }).map((o) => o.id);
}
