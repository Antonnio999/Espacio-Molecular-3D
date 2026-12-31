// Retos de 1.° medio (1.7.0): los datos de cada escenario. Sin página ni gráficos: los revisa tools/pruebas/retos.mjs y también los lee la ficha del
// docente (tabla de especificaciones). El motor está en src/retos_calc.js y lo que se ve, en kit_retos.js.
// Indicadores: Programa de Estudio Ciencias Naturales 1° medio, Mineduc 2016, Unidad 1 de Química, copiados de la fuente con su página.
import { revisarNumero } from '../../retos_calc.js';
import { estado } from './quemador_calc.js';

const S = 'cotidianas-combustion', OA = '1m-17';
const IND = {
  cambios: { t: 'Caracterizan cambios del sistema (temperatura, color, precipitado, acidez, entre otros) para diversas reacciones químicas del medio.', p: 346 },
  ecuacion: { t: 'Identifican la reacción química como un proceso de reorganización atómica que genera productos y se representa mediante una ecuación química.', p: 346 },
  balance: { t: 'Explican una reacción química a partir del balance de cantidades de reactantes y productos.', p: 346 },
};
const lista = (e) => Object.fromEntries(e.particulas.despues);

/* ---------- A1 · El quemador de la cocina ---------- */
// N1: dejar la llama como se pide y reconocer qué cambia. entre: tramo de aire que cumple; ver: el que muestra «Verlo en la escena»
const N1 = {
  id: 'quemador-1', seccion: S, oa: OA, indicador: IND.cambios, habilidad: 'f', nivel: 1,
  demuestra: 'Que la llama cambia con el oxígeno, y que para saber si hay CO hay que medirlo.',
  modosRespuesta: ['hacer', 'elegir'], lleva: S,
  variantes: [
    { quien: 'Millaray cocina en una hostería de Puerto Natales y su llama salió amarilla.', tarea: 'Deje la llama azul.', entre: [100, 130], ver: 100, q: '¿Qué gas deja de formarse cuando la llama queda azul?', ops: [['El monóxido de carbono (CO)', 'bien'], ['El dióxido de carbono (CO₂)', 'sin-co2'], ['El vapor de agua (H₂O)', 'sin-co2']], si: 'Con oxígeno suficiente cada carbono termina en CO₂: la sonda de CO marca 0.' },
    { quien: 'Ramiro es gasfíter en Punta Arenas y revisa una cocina que deja las ollas negras.', tarea: 'Baje el aire hasta que la olla se tizne.', entre: [40, 70], ver: 60, q: '¿Qué es ese polvo negro?', ops: [['Carbono del gas que no se quemó', 'bien'], ['Metal de la olla que se quemó', 'otra-materia'], ['Polvo que venía en el aire', 'otra-materia']], si: 'Es hollín: carbono del metano que no encontró oxígeno.' },
    { quien: 'Yasna es inspectora y encuentra una llama amarilla, con la olla todavía limpia.', tarea: 'Haga que la sonda marque CO sin que la olla se tizne.', entre: [75, 95], ver: 85, q: '¿Cómo puede saber si hay CO?', ops: [['Midiéndolo con la sonda', 'bien'], ['Por el olor que deja', 'se-nota'], ['Mirando si la olla está negra', 'se-nota']], si: 'El CO no se ve ni se huele, y puede haberlo aunque la olla esté limpia. El color avisa; la sonda confirma.' },
    { quien: 'Tomás, estudiante de Talca, abre mucho la entrada de aire.', tarea: 'Haga que sobre oxígeno.', entre: [105, 130], ver: 120, q: '¿Qué le pasa al oxígeno que sobra?', ops: [['Sale igual que como entró', 'bien'], ['Desaparece dentro de la llama', 'consume'], ['Se convierte en más CO₂', 'sin-co2']], si: 'Ya no queda metano con quien reaccionar: ese oxígeno sale sin cambiar.' },
    { quien: 'Elba, jubilada de Coyhaique, espera el agua del mate y no hierve nunca.', tarea: 'Baje el aire hasta que quede gas sin quemar.', entre: [40, 50], ver: 45, q: '¿Por qué demora tanto el agua?', ops: [['Se quema menos gas y se libera menos energía', 'bien'], ['El hollín enfría la olla desde abajo', 'otra-materia'], ['La energía se gasta en dar color a la llama', 'consume']], si: 'Sin oxígeno suficiente parte del gas no se quema, y el CO y el hollín se quedan con energía sin entregar.' },
    { quien: 'Ignacio cocina para sus dos hijos y quiere la llama justa.', tarea: 'Busque el aire justo: sin CO y sin que sobre oxígeno.', entre: [100, 100], ver: 100, q: '¿Qué sale de la llama con el aire justo?', ops: [['CO₂ y vapor de agua', 'bien'], ['Nada: el gas se consume entero', 'consume'], ['Solamente calor y luz', 'consume']], si: 'Los átomos del metano y del oxígeno salen reordenados como CO₂ y agua. No se pierde ninguno.' },
  ],
  enunciado: (v, modo) => (modo === 'elegir' ? `${v.quien} ${v.q}` : v.quien), tarea: (v) => v.tarea,
  opciones: (v) => v.ops.map(([t, id]) => ({ t, id })),
  solucion: (v) => ({ aire: v.entre[0] }),
  revisar(r, v, modo) {
    if (modo === 'elegir') return r;
    if (!r || !Number.isFinite(r.aire)) return 'otro';
    return r.aire < v.entre[0] ? 'falta-aire' : r.aire > v.entre[1] ? 'sobra-aire' : 'bien';
  },
  trampas: [
    { id: 'falta-aire', nombre: 'Entra poco aire', mensaje: 'Con ese aire la llama todavía no hace lo que se pide.', pista: 'Suba la perilla de a poco y mire la sonda.', lleva: S },
    { id: 'sobra-aire', nombre: 'Entra demasiado aire', mensaje: 'Con ese aire ya se pasó de lo que se pide.', pista: 'Baje la perilla de a poco y mire la llama.', lleva: S },
    { id: 'sin-co2', nombre: 'La llama azul también forma CO₂', mensaje: 'La llama azul forma CO₂ y agua, siempre en la misma cantidad por cada metano.', pista: 'Ponga 100 % de aire y cuente las moléculas de la lupa.', lleva: S },
    { id: 'consume', nombre: 'La materia no desaparece', mensaje: 'El fuego no gasta la materia: los mismos átomos salen en otras moléculas.', pista: 'Apriete «Reaccionar» y siga un carbono en la lupa.', lleva: 'conservacion-abierto' },
    { id: 'se-nota', nombre: 'El CO no se nota', mensaje: 'El CO no tiene olor ni color, y aparece antes que el hollín.', pista: 'Ponga 85 % de aire: la olla sigue limpia. ¿Qué marca la sonda?', lleva: S },
    { id: 'otra-materia', nombre: 'Mire de dónde sale', mensaje: 'Todo lo que aparece viene del gas y del oxígeno que entraron.', pista: 'Busque en la lupa los átomos de carbono que quedan solos.', lleva: S },
  ],
  senal: () => 'Señal: el color de la llama y el número de CO cambian juntos.',
  pistas: () => ['Mueva la perilla de 5 en 5 y mire la llama.', 'Con 100 % de aire o más, la sonda de CO marca 0.', 'Bajo 100 % aparece CO; bajo 75 %, también hollín; bajo 55 %, queda gas sin quemar.'],
  porque: (v) => v.si,
};

// N2: ordenar y contar los productos con un aire dado (en la lupa, con 6 de metano)
const QUE = { h2o: 'agua', co: 'CO', co2: 'CO₂', C: 'carbono (hollín)' };
const orden = (l) => l.map((k) => QUE[k]).join(' > ');
const N2 = {
  id: 'quemador-2', seccion: S, oa: OA, indicador: IND.ecuacion, habilidad: 'h', nivel: 2,
  demuestra: 'Que la cantidad de oxígeno decide qué productos salen y cuántos.',
  modosRespuesta: ['elegir', 'escribir'], lleva: S, unidad: 'moléculas',
  variantes: [
    [85, 'Kevin hornea pizzas en Iquique'], [90, 'Rosa calienta leche para su nieta en Chiloé'], [70, 'Camilo, enfermero de turno, calienta su almuerzo'],
    [60, 'Antonia prueba una cocinilla de camping en el Cajón del Maipo'], [80, 'Nelson atiende un carrito de sopaipillas en Rancagua'], [95, 'Francisca, ingeniera, prueba un quemador nuevo'], [65, 'Lautaro, cocinero de una escuela de Temuco, revisa su quemador'],
  ].map(([aire, quien]) => { const n = lista(estado(aire)), l = Object.keys(n).sort((a, b) => n[b] - n[a]); return { aire, quien, n, l, ver: aire }; }),
  enunciado: (v, modo) => `${v.quien} con ${v.aire} % de aire. ${modo === 'escribir' ? 'Mida en la lupa: ¿cuántas moléculas de CO salen por cada 6 de metano?' : '¿Cómo quedan los productos, de más a menos moléculas?'}`,
  opciones: ({ l: [a, b, c] }) => [{ t: orden([a, b, c]), id: 'bien' }, { t: orden([a, c, b]), id: 'cambiados' }, { t: orden([b, c, a]), id: 'sin-agua' }, { t: orden([c, a, b]), id: 'sin-agua' }],
  solucion: (v) => String(v.n.co),
  revisar(r, v, modo) {
    if (modo === 'elegir') return r;
    const otro = v.n.co2 || v.n.C, x = revisarNumero(r, v.n.co, [{ valor: v.n.h2o, id: 'cuenta-agua' }, { valor: otro, id: 'cambiados' }, { valor: 6, id: 'todo-co' }]);
    if (x !== 'otro' && x !== 'casi') return x;
    return Number(String(r).replace(',', '.')) < v.n.co ? 'faltan' : 'de-mas';
  },
  trampas: [
    { id: 'sin-agua', nombre: 'Falta contar el agua', mensaje: 'El agua es siempre el producto con más moléculas: cada metano trae 4 hidrógenos y forma 2 aguas.', pista: 'Cuente las moléculas con dos hidrógenos en la lupa.', lleva: S },
    { id: 'cambiados', nombre: 'Están cambiados', mensaje: 'Confundió los dos productos que llevan el carbono.', pista: 'El CO tiene un oxígeno; el CO₂, dos; el hollín, ninguno.', lleva: 'nomenclatura-nombres' },
    { id: 'cuenta-agua', nombre: 'Contó el agua', mensaje: 'Ese es el número de moléculas de agua, no de CO.', pista: 'El CO tiene un solo carbono y un solo oxígeno, sin hidrógeno.', lleva: S },
    { id: 'todo-co', nombre: 'No todo el carbono sale como CO', mensaje: 'Contó los 6 carbonos, pero algunos salen en otro producto.', pista: 'Reste los carbonos que salen como CO₂ o como hollín.', lleva: 'reacciones' },
    { id: 'faltan', nombre: 'Son más', mensaje: 'En la lupa hay más moléculas de CO que esas.', pista: 'Espere a que termine la reacción y cuente de nuevo.', lleva: S },
    { id: 'de-mas', nombre: 'Son menos', mensaje: 'En la lupa hay menos moléculas de CO que esas.', pista: 'No puede salir más CO que carbonos entraron: 6.', lleva: S },
    { id: 'ilegible', nombre: 'Escriba un número', mensaje: 'La respuesta tiene que ser un número, por ejemplo 3.', pista: 'También sirve escribirlo con letras.', lleva: S },
  ],
  pistas: (v) => [`Ponga la perilla en ${v.aire} % y apriete «Reaccionar».`, 'Mire el recuento bajo la lupa: dice cuántas moléculas salen de cada una.', `De los 6 carbonos, ${v.n.co} ${v.n.co === 1 ? 'sale' : 'salen'} como CO.`],
  porque: (v) => `Salen ${v.l.map((k) => `${v.n[k]} de ${QUE[k]}`).join(', ')}. Los 6 carbonos y los 24 hidrógenos que entraron siguen ahí.`,
};

// N3: cuánto oxígeno falta. No está en la escena tal cual: hay que calcularlo
const N3 = {
  id: 'quemador-3', seccion: S, oa: OA, indicador: IND.balance, habilidad: 'j', nivel: 3,
  demuestra: 'Que con la ecuación se puede calcular cuánto oxígeno falta para que no se forme CO.',
  modosRespuesta: ['escribir', 'explicar'], lleva: S, unidad: 'moléculas',
  variantes: [
    [6, 10, 'Pía diseña un calefón en Concepción'], [5, 7, 'Hugo arregla cocinas en Arica'], [8, 11, 'Danae, bombera de Valdivia, estudia un caso'], [4, 5, 'Bastián prueba un quemador en su liceo técnico'],
    [7, 9, 'Marta tiene una panadería en Ovalle'], [10, 14, 'Joaquín ventila la cocina de un casino minero'], [9, 13, 'Ayelén revisa la estufa de su abuela'], [3, 4, 'Óscar, profesor en Quellón, arma una demostración'],
  ].map(([n, o, quien]) => ({ n, o, quien, ver: Math.min(100, Math.max(40, Math.round((50 * o) / n / 5) * 5)) })),
  enunciado: (v) => `${v.quien}. A la llama llegan ${v.n} moléculas de metano y ${v.o} de oxígeno. ¿Cuántas de oxígeno faltan para que la combustión sea completa?`,
  explica: () => 'Explique por qué faltan y qué se forma mientras falten.',
  pauta: (v) => ['Qué se vio: con oxígeno insuficiente la llama se pone amarilla.', 'Qué se midió: la sonda marca CO, y baja a 0 al llegar a 100 % de aire.', `Qué pasó con las partículas: cada CH₄ necesita 2 O₂ para que su carbono salga como CO₂. Para ${v.n} hacen falta ${2 * v.n}.`],
  solucion: (v) => String(2 * v.n - v.o),
  revisar(r, v, modo) {
    if (modo === 'explicar') return r === 'pauta' ? 'bien' : 'otro';
    const c = 2 * v.n - v.o, x = revisarNumero(r, c, [{ valor: 2 * v.n, id: 'total' }, { valor: Math.abs(v.o - v.n), id: 'uno-a-uno' }, { valor: 2 * c, id: 'atomos' }]);
    if (x !== 'otro' && x !== 'casi') return x;
    return Number(String(r).replace(',', '.')) < c ? 'faltan' : 'de-mas';
  },
  trampas: [
    { id: 'uno-a-uno', nombre: 'No es una con una', mensaje: 'Calculó como si cada metano usara una sola molécula de oxígeno.', pista: 'Mire el número que va delante del O₂ en CH₄ + 2 O₂ → CO₂ + 2 H₂O.', lleva: 'reacciones' },
    { id: 'total', nombre: 'Ese es el total', mensaje: 'Esas son todas las que se necesitan, pero algunas ya llegaron.', pista: 'Reste las moléculas de oxígeno que ya hay.', lleva: 'estequiometria-limitante' },
    { id: 'atomos', nombre: 'Contó átomos', mensaje: 'Contó átomos de oxígeno. La pregunta es por moléculas.', pista: 'Cada molécula O₂ tiene dos átomos: divida por 2.', lleva: 'materia-estados' },
    { id: 'faltan', nombre: 'Son más', mensaje: 'Con esas todavía saldría algo de CO.', pista: 'Multiplique las de metano por 2 y reste las de oxígeno que ya hay.', lleva: 'estequiometria-limitante' },
    { id: 'de-mas', nombre: 'Son menos', mensaje: 'Con esas ya sobraría oxígeno.', pista: 'Multiplique las de metano por 2 y reste las de oxígeno que ya hay.', lleva: 'estequiometria-limitante' },
    { id: 'ilegible', nombre: 'Escriba un número', mensaje: 'La respuesta tiene que ser un número, por ejemplo 3.', pista: 'También sirve escribirlo con letras.', lleva: S },
  ],
  pistas: (v) => ['Escriba la ecuación completa: CH₄ + 2 O₂ → CO₂ + 2 H₂O.', `Procedimiento: metano × 2 = oxígeno necesario. Son ${v.n} × 2.`, `Del oxígeno necesario reste el que ya hay: ${v.o}.`],
  porque: (v) => `Cada CH₄ necesita 2 O₂, así que ${v.n} necesitan ${2 * v.n}. Hay ${v.o}: ${2 * v.n - v.o === 1 ? 'falta' : 'faltan'} ${2 * v.n - v.o}.`,
};

export const QUEMADOR = [N1, N2, N3];
/** Por sección: los tres retos de cada escenario y los indicadores que declara */
export const RETOS_M1 = { [S]: { retos: QUEMADOR, indicadores: [IND.cambios, IND.ecuacion, IND.balance] } };
