// El banco completo de preguntas del Modo docente, por sección ('modo-sub'). Va dentro de la app: no se descarga nada.
import materia from './materia.js';
import atomo from './atomo.js';
import enlace from './enlace.js';
import reaccion from './reaccion.js';
export const PREGUNTAS = { ...materia, ...atomo, ...enlace, ...reaccion };
