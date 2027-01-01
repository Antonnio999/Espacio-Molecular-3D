// Química OA 19 · Compuestos y nomenclatura: formar compuestos binarios y ternarios con iones, estados de oxidación,
// el árbol de formación, clasificar, practicar nombres y los compuestos de la casa. El motor está en
// escenas/nomenclatura_calc.js y las piezas comunes en escenas/nom_comun.js.
import { seccionDeEscenas } from './comun.js';
import { escenaFabrica } from './escenas/nom_fabrica.js';
import { escenaEstados } from './escenas/nom_estados.js';
import { escenaArbol } from './escenas/nom_arbol.js';
import { escenaClasificar } from './escenas/nom_clasificar.js';
import { escenaNombres } from './escenas/nom_nombres.js';
import { escenaCasa } from './escenas/nom_casa.js';
import { escenaPigmentos } from './escenas/nom_pigmentos.js';

const ESCENAS = {
  fabrica: escenaFabrica, estados: escenaEstados, formacion: escenaArbol,
  clasificar: escenaClasificar, nombres: escenaNombres, casa: escenaCasa, pigmentos: escenaPigmentos,
};
const PARTES = [
  ['fabrica', 'Fábrica', 'Iones hasta carga 0'], ['estados', 'Estados', 'De oxidación'], ['formacion', 'Árbol', 'Cómo se forman'],
  ['clasificar', '¿Binario?', 'O ternario'], ['nombres', 'Nombres', 'Practicar'], ['casa', 'En la casa', '12 compuestos'], ['pigmentos', 'Pigmentos', 'Colores y nombres'],
];
export const nomenclatura = seccionDeEscenas('nomenclatura', ESCENAS, PARTES);
