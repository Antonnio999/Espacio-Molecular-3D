// Física OA 10 · Circuitos y la electricidad de la casa
import { seccionDeEscenas } from './comun.js';
import { escenaCircuito } from './escenas/circuito.js';
import { escenaCasa } from './escenas/casa.js';

const ESCENAS = { circuito: escenaCircuito, casa: escenaCasa };
const PARTES = [['circuito', 'Circuitos', 'Serie y paralelo'], ['casa', 'La casa', 'Tablero y boleta']];

export const circuitos = seccionDeEscenas('circuitos', ESCENAS, PARTES);
