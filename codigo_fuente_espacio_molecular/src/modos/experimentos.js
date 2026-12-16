// Experimentos para explorar con el mouse: fuerzas eléctricas, electricidad estática, color de las llamas y calor
import { seccionDeEscenas } from './comun.js';
import { escenaGlobo } from './escenas/globo.js';
import { escenaLlama } from './escenas/llama.js';
import { escenaElectrica } from './escenas/electrica.js';

import { escenaTransferencia } from './escenas/transporte.js';
import { escenaTemperatura } from './escenas/temperatura.js';

// “Transferencia de calor” es una sola pestaña; la ruta experimentos/conveccion la abre en la parte de convección
const ESCENAS = {
  electrica: escenaElectrica, globo: escenaGlobo, llama: escenaLlama, temperatura: escenaTemperatura,
  calor: (app, grupo) => escenaTransferencia(app, grupo, 'conduccion'),
  conveccion: (app, grupo) => escenaTransferencia(app, grupo, 'conveccion'),
};
const PARTES = [
  ['electrica', 'Fuerzas eléctricas', 'Electrizar: OA 8 de Física'],
  ['globo', 'Electricidad estática', 'Globo, lana y papel'],
  ['llama', 'Luz y color', 'Ensayo a la llama'],
  ['calor', 'Transferencia de calor', 'Conducción, convección y radiación'], ['temperatura', 'Temperatura y equilibrio', '°C, K y aislantes'],
];
export const experimentos = seccionDeEscenas('experimentos', ESCENAS, PARTES, { conveccion: 'calor' });
