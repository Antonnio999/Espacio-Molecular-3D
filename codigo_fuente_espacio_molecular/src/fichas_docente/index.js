// Fichas de «Para docentes» (1.6.0): datos puros, un archivo por módulo. La vista está en ficha_docente.js y los cálculos en ficha_calc.js.
//   clave = 'modo-sub' (la misma de momentos_datos.js). Las secciones sin ficha muestran lo que la app ya sabe de ellas (OA, momentos, límites).
//   oa: el OA principal (los demás salen de curriculo.js) · hab: letra de HABILIDADES_OA
//   antes: [idea, sección que la repasa]
//   creen: dice · porque · muestra (en el momento m; 0: sin momento) · q y r (la pregunta que lo detecta) · f (clave de FUENTES)
//   preg: observar, explicar y aplicar, cada una [pregunta, respuesta]
//   c5: las 5 etapas [qué se hace, momento o 0, herramienta] · t: minutos de cada etapa para 45 y para 90 · mas: qué se agrega con 90
//   niveles: lo que se ve, las partículas, cómo se escribe · apoyo y desafio
// Redacción propia. Todo lo cruza tools/pruebas/fichas.mjs con el resto de la app.
import materia from './materia.js';
import experimentos from './experimentos.js';
import cargas from './cargas.js';
import generacion from './generacion.js';
import circuitos from './circuitos.js';
import modelos from './modelos.js';
import atomo from './atomo.js';
import tabla from './tabla.js';
import sustancias from './sustancias.js';
import enlace from './enlace.js';
import vida from './vida.js';
import cotidianas from './cotidianas.js';
import reacciones from './reacciones.js';
import conservacion from './conservacion.js';
import nomenclatura from './nomenclatura.js';
import estequiometria from './estequiometria.js';

export const FICHAS = { ...materia, ...experimentos, ...cargas, ...generacion, ...circuitos, ...modelos, ...atomo, ...tabla, ...sustancias, ...enlace, ...vida, ...cotidianas, ...reacciones, ...conservacion, ...nomenclatura, ...estequiometria };
