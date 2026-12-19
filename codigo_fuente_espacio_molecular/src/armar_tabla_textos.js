// Fase 10B · Textos de “Arma la tabla” sin el punto medio, que se lee como multiplicación (10 · 4, 2 · 2).
export const textoCapas = (niveles) => niveles.map((n, i) => `Capa ${i + 1}: ${n}`).join(', ');
export const textoCarta = (n, total, z) => ({ avance: `Elemento ${n} de ${total}`, dato: `${z} ${z === 1 ? 'electrón' : 'electrones'} (Z = ${z})` });

// D12 · Niveles del desafío. Base es lo que pide 1° medio; Ampliado suma el período 4 completo (con los de transición);
// Tabla completa recorre los 118. El fondo siempre es la tabla completa de 18 grupos × 7 períodos.
export const NIVELES = { base: { nombre: 'Base (Z = 1 a 20)', hasta: 20 }, ampliado: { nombre: 'Ampliado (Z = 1 a 36)', hasta: 36 }, completa: { nombre: 'Tabla completa (Z = 1 a 118)', hasta: 118 } };
export const alcance = (nivel) => Array.from({ length: (NIVELES[nivel] || NIVELES.base).hasta }, (_, i) => i + 1);

// Casilla de cada Z en la grilla. Lantánidos (57 a 71) y actínidos (89 a 103) van en dos filas aparte bajo la tabla
// (columna 1 a 15); su casilla del grupo 3 en los períodos 6 y 7 queda como marca que apunta a esas filas.
const FIN = [2, 10, 18, 36, 54, 86, 118];
export function posicion(z) {
  if (!(z >= 1 && z <= 118 && Number.isInteger(z))) return null;
  const periodo = FIN.findIndex((f) => z <= f) + 1, ini = periodo === 1 ? 1 : FIN[periodo - 2] + 1, k = z - ini;
  if (periodo === 1) return { periodo, grupo: z === 1 ? 1 : 18 };
  if (periodo <= 3) return { periodo, grupo: k < 2 ? k + 1 : k + 11 };
  if (periodo <= 5) return { periodo, grupo: k + 1 };
  if (k < 2) return { periodo, grupo: k + 1 };
  if (k <= 16) return { periodo, fila: periodo === 6 ? 'lantanidos' : 'actinidos', columna: k - 1 };
  return { periodo, grupo: k - 13 };
}

// Familia para el color de fondo. Metaloides y no metales siguen la división escolar (B, Si, Ge, As, Sb, Te).
const METALOIDES = [5, 14, 32, 33, 51, 52], NO_METALES = [1, 6, 7, 8, 15, 16, 34];
// nombre de cada familia en la paleta de la Tabla periódica 3D (PALETA.serie): lo usan Arma la tabla y Estabilidad (octeto)
export const NOMBRE_FAMILIA = { alcalino: 'Metal alcalino', alcalinoterreo: 'Metal alcalinotérreo', transicion: 'Metal de transición', otro_metal: 'Metal del bloque p', metaloide: 'Metaloide', no_metal: 'No metal', halogeno: 'Halógeno', gas_noble: 'Gas noble', lantanido: 'Lantánido', actinido: 'Actínido' };
export function familia(z) {
  const p = posicion(z);
  if (!p) return null;
  if (p.fila) return p.fila === 'lantanidos' ? 'lantanido' : 'actinido';
  if (NO_METALES.includes(z)) return 'no_metal';
  if (METALOIDES.includes(z)) return 'metaloide';
  if (p.grupo === 1) return 'alcalino';
  if (p.grupo === 2) return 'alcalinoterreo';
  if (p.grupo >= 3 && p.grupo <= 12) return 'transicion';
  if (p.grupo === 17) return 'halogeno';
  if (p.grupo === 18) return 'gas_noble';
  return 'otro_metal';
}

// Electrones por capa, solo hasta Z = 36 (lo que se muestra en las pistas). Más allá devuelve null y la pista
// da período y grupo en vez de capas. Excepciones verificadas del período 4: Cr (Z = 24) y Cu (Z = 29).
const ORDEN = [[1, 2], [2, 2], [2, 6], [3, 2], [3, 6], [4, 2], [3, 10], [4, 6]];
export function capasDe(z) {
  if (!(z >= 1 && z <= 36 && Number.isInteger(z))) return null;
  if (z === 24) return [2, 8, 13, 1];
  if (z === 29) return [2, 8, 18, 1];
  const capas = [];
  let resto = z;
  for (const [n, cupo] of ORDEN) { if (!resto) break; const e = Math.min(cupo, resto); capas[n - 1] = (capas[n - 1] || 0) + e; resto -= e; }
  return capas;
}

// Pista en dos toques. 1.º: Z y electrones de valencia (último nivel). 2.º: las capas (hasta Z = 36) o el período y el grupo
// (sobre Z = 36, porque capasDe no los cubre). El 2.º toque de un lantánido o actínido da su fila y su columna.
export function pistaTexto(z, toque) {
  const p = posicion(z);
  if (!p) return '';
  const capas = capasDe(z), plural = (n) => (n === 1 ? 'electrón' : 'electrones');
  if (toque <= 1) {
    if (!capas) return `Z = ${z}`;
    const v = capas[capas.length - 1];
    return `Z = ${z}: ${v} ${plural(v)} de valencia`;
  }
  if (capas) return textoCapas(capas);
  if (p.fila) return `${p.fila === 'lantanidos' ? 'Lantánido' : 'Actínido'}: va en su fila aparte, columna ${p.columna}`;
  return `Período ${p.periodo}, grupo ${p.grupo}`;
}
// Clave de la casilla de un Z en la grilla: "periodo-grupo", o "L<columna>" / "A<columna>" en las filas aparte.
export const claveCasilla = (z) => { const p = posicion(z); return !p ? null : p.fila ? `${p.fila === 'lantanidos' ? 'L' : 'A'}${p.columna}` : `${p.periodo}-${p.grupo}`; };
