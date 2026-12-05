// Experimentos para explorar con el mouse: electricidad estática, color de las llamas y transferencia de calor
import { seccionDeEscenas } from './comun.js';
import { escenaGlobo } from './escenas/globo.js';
import { escenaLlama } from './escenas/llama.js';
import { escenaCalor } from './escenas/calor.js';

const ESCENAS = { globo: escenaGlobo, llama: escenaLlama, calor: escenaCalor };
const PARTES = [
  ['globo', 'Electricidad estática', 'Globo, lana y papel'],
  ['llama', 'Luz y color', 'Ensayo a la llama'],
  ['calor', 'Transferencia de calor', 'Cucharas, reglas y clips'],
];
export const experimentos = seccionDeEscenas('experimentos', ESCENAS, PARTES);
