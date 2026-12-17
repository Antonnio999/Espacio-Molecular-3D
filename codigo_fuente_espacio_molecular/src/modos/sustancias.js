// Química OA 13 · Átomos y sustancias: del vaso al átomo, elemento/compuesto/mezcla y alótropos.
import { seccionDeEscenas } from './comun.js';
import { escenaZoom } from './escenas/zoom.js';
import { escenaClasificar } from './escenas/sustancias_clasificar.js';
import { escenaAlotropos } from './escenas/alotropos.js';

const ESCENAS = { zoom: escenaZoom, clasificar: escenaClasificar, alotropos: escenaAlotropos };
const PARTES = [['zoom', 'Del vaso al átomo', 'Acercarse'], ['clasificar', '¿Qué es?', 'Elemento, compuesto o mezcla'], ['alotropos', 'Alótropos', 'Oxígeno y carbono']];
export const sustancias = seccionDeEscenas('sustancias', ESCENAS, PARTES);
