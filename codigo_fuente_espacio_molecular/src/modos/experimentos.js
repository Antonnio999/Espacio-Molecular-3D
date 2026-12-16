// Experimentos para explorar con el mouse: fuerzas eléctricas, electricidad estática, color de las llamas y calor
import { seccionDeEscenas } from './comun.js';
import { escenaGlobo } from './escenas/globo.js';
import { escenaLlama } from './escenas/llama.js';
import { escenaCalor } from './escenas/calor.js';
import { escenaElectrica } from './escenas/electrica.js';

import { escenaTransporte } from './escenas/transporte.js';
import { escenaTemperatura } from './escenas/temperatura.js';

const ESCENAS = { conveccion: escenaTransporte, temperatura: escenaTemperatura,  electrica: escenaElectrica, globo: escenaGlobo, llama: escenaLlama, calor: escenaCalor };
const PARTES = [
  ['electrica', 'Fuerzas eléctricas', 'Electrizar: OA 8 de Física'],
  ['globo', 'Electricidad estática', 'Globo, lana y papel'],
  ['llama', 'Luz y color', 'Ensayo a la llama'],
  ['calor', 'Transferencia de calor', 'Cucharas, reglas y clips'], ['conveccion', 'Convección y radiación', 'Cómo viaja el calor'], ['temperatura', 'Temperatura y equilibrio', '°C, K y aislantes'],
];
export const experimentos = seccionDeEscenas('experimentos', ESCENAS, PARTES);
