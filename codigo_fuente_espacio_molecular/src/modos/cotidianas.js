// Química OA 17 · Reacciones químicas en la vida diaria: evidencias, fermentación, combustión, oxidación,
// rapidez, tipos de reacción, neutralización y atmósfera. (Balancear ecuaciones sigue en “Reacciones y ecuaciones”.)
import { seccionDeEscenas } from './comun.js';
import { escenaEvidencias } from './escenas/evidencias.js';
import { escenaFermentacion } from './escenas/fermentacion.js';
import { escenaCombustion } from './escenas/combustion.js';
import { escenaOxidacion } from './escenas/oxidacion.js';
import { escenaChoques } from './escenas/choques.js';
import { escenaTipos } from './escenas/tipos.js';
import { escenaNeutralizacion } from './escenas/neutralizacion.js';
import { escenaAtmosfera } from './escenas/atmosfera.js';

const ESCENAS = {
  evidencias: escenaEvidencias, fermentacion: escenaFermentacion, combustion: escenaCombustion, oxidacion: escenaOxidacion,
  rapidez: escenaChoques, tipos: escenaTipos, neutralizacion: escenaNeutralizacion, atmosfera: escenaAtmosfera,
};
const PARTES = [
  ['evidencias', 'Evidencias', '¿Reacción o no?'],
  ['fermentacion', 'Fermentación', 'Globo y pan'],
  ['combustion', 'Combustión', 'Motor y calefactor'],
  ['oxidacion', 'Oxidación', 'Los 3 clavos'],
  ['rapidez', 'Rapidez', 'Factores y choques'],
  ['tipos', 'Tipos', '4 moldes'],
  ['neutralizacion', 'Ácidos y bases', 'Repollo morado'],
  ['atmosfera', 'Atmósfera', 'Lluvia ácida y esmog'],
];
export const cotidianas = seccionDeEscenas('cotidianas', ESCENAS, PARTES);
