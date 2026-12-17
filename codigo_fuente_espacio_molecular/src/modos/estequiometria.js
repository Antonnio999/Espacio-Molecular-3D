// Química OA 20 · Estequiometría: el mol, la masa molar, las proporciones en mol y en gramos, el reactivo limitante,
// el rendimiento y la fotosíntesis con cálculo de masas. Las cuentas están en escenas/estequio_calc.js.
import { seccionDeEscenas } from './comun.js';
import { escenaMol } from './escenas/est_mol.js';
import { escenaMolar } from './escenas/est_molar.js';
import { escenaProporciones } from './escenas/est_proporciones.js';
import { escenaLimitante } from './escenas/est_limitante.js';
import { escenaRendimiento } from './escenas/est_rendimiento.js';
import { escenaFotosintesis } from './escenas/est_fotosintesis.js';

const ESCENAS = {
  mol: escenaMol, molar: escenaMolar, proporciones: escenaProporciones,
  limitante: escenaLimitante, rendimiento: escenaRendimiento, fotosintesis: escenaFotosintesis,
};
const PARTES = [
  ['mol', 'El mol', 'La docena química'], ['molar', 'Masa molar', 'Toque los elementos'], ['proporciones', 'Proporciones', 'En mol y en gramos'],
  ['limitante', 'Limitante', 'Lo que se acaba primero'], ['rendimiento', 'Rendimiento', 'Teórico y real'], ['fotosintesis', 'Fotosíntesis', 'Gramos de glucosa'],
];
export const estequiometria = seccionDeEscenas('estequiometria', ESCENAS, PARTES);
