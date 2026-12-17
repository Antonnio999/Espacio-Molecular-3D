// Química OA 18 · Conservación de la masa: abierto o cerrado, el carbón del asado y las mediciones de cuatro grupos.
// Las cuentas están en escenas/conservacion_calc.js.
import { seccionDeEscenas } from './comun.js';
import { escenaBalanza } from './escenas/cons_balanza.js';
import { escenaAsado } from './escenas/cons_asado.js';
import { escenaDatos } from './escenas/cons_datos.js';

const ESCENAS = { abierto: escenaBalanza, asado: escenaAsado, datos: escenaDatos };
const PARTES = [['abierto', 'Abierto o cerrado', 'En la balanza'], ['asado', '¿Adónde fue la masa?', 'El carbón del asado'], ['datos', 'Datos de laboratorio', 'Cuatro grupos']];
export const conservacion = seccionDeEscenas('conservacion', ESCENAS, PARTES);
