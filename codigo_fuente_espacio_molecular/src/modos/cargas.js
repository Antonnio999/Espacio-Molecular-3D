// Física OA 8 · Electrizar y riesgos: el electroscopio (contacto e inducción) y los riesgos de la vida diaria.
import { seccionDeEscenas } from './comun.js';
import { escenaElectroscopio } from './escenas/electroscopio.js';
import { escenaRiesgos } from './escenas/riesgos.js';

const ESCENAS = { electroscopio: escenaElectroscopio, riesgos: escenaRiesgos };
const PARTES = [['electroscopio', 'Electroscopio', 'Contacto e inducción'], ['riesgos', 'Riesgos', 'Rayo, auto y bencinera']];

export const cargas = seccionDeEscenas('cargas', ESCENAS, PARTES);
