// Física OA 9 · Generar electricidad: pilas, panel fotovoltaico, generador de las centrales y la matriz de Chile.
import { seccionDeEscenas } from './comun.js';
import { escenaPila } from './escenas/pila.js';
import { escenaPanel } from './escenas/panel_solar.js';
import { escenaGenerador } from './escenas/generador.js';
import { escenaMatriz } from './escenas/matriz.js';

const ESCENAS = { pila: escenaPila, panel: escenaPanel, generador: escenaGenerador, matriz: escenaMatriz };
const PARTES = [['pila', 'Pilas', 'Química a eléctrica'], ['panel', 'Panel solar', 'Luz a eléctrica'], ['generador', 'Centrales', 'El generador'], ['matriz', 'Chile', 'La matriz']];

export const generacion = seccionDeEscenas('generacion', ESCENAS, PARTES);
