// Retos de 1.° medio (1.7.0): los datos de cada escenario. Sin página ni gráficos: los revisa tools/pruebas/retos.mjs y también los lee la ficha del
// docente (tabla de especificaciones). El motor está en src/retos_calc.js y lo que se ve, en kit_retos.js.
// Indicadores: Programa de Estudio Ciencias Naturales 1° medio, Mineduc 2016, Unidad 1 de Química, copiados de la fuente con su página.
import { revisarNumero } from '../../retos_calc.js';
import { estado } from './quemador_calc.js';
import { cifra } from './estequio_calc.js';
import { matrazCon, botella, QUIEBRE } from './globo_calc.js';

// una trampa: su id, el nombre corto, qué pasó, una pista y la sección que conviene repasar
const T = (id, nombre, mensaje, pista, lleva) => ({ id, nombre, mensaje, pista, lleva });
const ILEGIBLE = (ejemplo, pista, lleva) => T('ilegible', 'Escriba un número', `La respuesta tiene que ser un número, por ejemplo ${ejemplo}.`, pista, lleva);
// un número escrito: ¿es uno de los errores conocidos? Si no, dice si se quedó corto o se pasó
const numero = (r, c, sabidos, minimo, menos = 'faltan', mas = 'de-mas') => { const x = revisarNumero(r, c, sabidos, minimo); return x !== 'otro' && x !== 'casi' ? x : Number(String(r).replace(',', '.')) < c ? menos : mas; };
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
    T('falta-aire', 'Entra poco aire', 'Con ese aire la llama todavía no hace lo que se pide.', 'Suba la perilla de a poco y mire la sonda.', S),
    T('sobra-aire', 'Entra demasiado aire', 'Con ese aire ya se pasó de lo que se pide.', 'Baje la perilla de a poco y mire la llama.', S),
    T('sin-co2', 'La llama azul también forma CO₂', 'La llama azul forma CO₂ y agua, siempre en la misma cantidad por cada metano.', 'Ponga 100 % de aire y cuente las moléculas de la lupa.', S),
    T('consume', 'La materia no desaparece', 'El fuego no gasta la materia: los mismos átomos salen en otras moléculas.', 'Apriete «Reaccionar» y siga un carbono en la lupa.', 'conservacion-abierto'),
    T('se-nota', 'El CO no se nota', 'El CO no tiene olor ni color, y aparece antes que el hollín.', 'Ponga 85 % de aire: la olla sigue limpia. ¿Qué marca la sonda?', S),
    T('otra-materia', 'Mire de dónde sale', 'Todo lo que aparece viene del gas y del oxígeno que entraron.', 'Busque en la lupa los átomos de carbono que quedan solos.', S),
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
    return numero(r, v.n.co, [{ valor: v.n.h2o, id: 'cuenta-agua' }, { valor: v.n.co2 || v.n.C, id: 'cambiados' }, { valor: 6, id: 'todo-co' }]);
  },
  trampas: [
    T('sin-agua', 'Falta contar el agua', 'El agua es siempre el producto con más moléculas: cada metano trae 4 hidrógenos y forma 2 aguas.', 'Cuente las moléculas con dos hidrógenos en la lupa.', S),
    T('cambiados', 'Están cambiados', 'Confundió los dos productos que llevan el carbono.', 'El CO tiene un oxígeno; el CO₂, dos; el hollín, ninguno.', 'nomenclatura-nombres'),
    T('cuenta-agua', 'Contó el agua', 'Ese es el número de moléculas de agua, no de CO.', 'El CO tiene un solo carbono y un solo oxígeno, sin hidrógeno.', S),
    T('todo-co', 'No todo el carbono sale como CO', 'Contó los 6 carbonos, pero algunos salen en otro producto.', 'Reste los carbonos que salen como CO₂ o como hollín.', 'reacciones'),
    T('faltan', 'Son más', 'En la lupa hay más moléculas de CO que esas.', 'Espere a que termine la reacción y cuente de nuevo.', S),
    T('de-mas', 'Son menos', 'En la lupa hay menos moléculas de CO que esas.', 'No puede salir más CO que carbonos entraron: 6.', S),
    ILEGIBLE('3', 'También sirve escribirlo con letras.', S),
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
    const c = 2 * v.n - v.o;
    return numero(r, c, [{ valor: 2 * v.n, id: 'total' }, { valor: Math.abs(v.o - v.n), id: 'uno-a-uno' }, { valor: 2 * c, id: 'atomos' }]);
  },
  trampas: [
    T('uno-a-uno', 'No es una con una', 'Calculó como si cada metano usara una sola molécula de oxígeno.', 'Mire el número que va delante del O₂ en CH₄ + 2 O₂ → CO₂ + 2 H₂O.', 'reacciones'),
    T('total', 'Ese es el total', 'Esas son todas las que se necesitan, pero algunas ya llegaron.', 'Reste las moléculas de oxígeno que ya hay.', 'estequiometria-limitante'),
    T('atomos', 'Contó átomos', 'Contó átomos de oxígeno. La pregunta es por moléculas.', 'Cada molécula O₂ tiene dos átomos: divida por 2.', 'materia-estados'),
    T('faltan', 'Son más', 'Con esas todavía saldría algo de CO.', 'Multiplique las de metano por 2 y reste las de oxígeno que ya hay.', 'estequiometria-limitante'),
    T('de-mas', 'Son menos', 'Con esas ya sobraría oxígeno.', 'Multiplique las de metano por 2 y reste las de oxígeno que ya hay.', 'estequiometria-limitante'),
    ILEGIBLE('3', 'También sirve escribirlo con letras.', S),
  ],
  pistas: (v) => ['Escriba la ecuación completa: CH₄ + 2 O₂ → CO₂ + 2 H₂O.', `Procedimiento: metano × 2 = oxígeno necesario. Son ${v.n} × 2.`, `Del oxígeno necesario reste el que ya hay: ${v.o}.`],
  porque: (v) => `Cada CH₄ necesita 2 O₂, así que ${v.n} necesitan ${2 * v.n}. Hay ${v.o}: ${2 * v.n - v.o === 1 ? 'falta' : 'faltan'} ${2 * v.n - v.o}.`,
};

export const QUEMADOR = [N1, N2, N3];

/* ---------- B1 · El matraz que «pierde» masa (OA 18: Unidad 2, página 366) ---------- */
const SB = 'conservacion-abierto', OB = '1m-18';
const IB = {
  comprueban: { t: 'Comprueban, cuantitativamente, que la masa se conserva en las reacciones químicas mediante la ley de conservación de la materia.', p: 366 },
  evaluan: { t: 'Evalúan la ley de conservación de la materia con evidencia teórica y experimental.', p: 366 },
  molar: { t: 'Aplican el concepto de masa molar en compuestos presentes en una reacción.', p: 366 },
};
const g1 = (x) => cifra(x, 1), g2 = (x) => cifra(x, 2);
const FALTAN = [
  T('sin-reaccionar', 'Falta la reacción', 'Todavía no se ha pesado después de reaccionar.', 'Apriete «Hacer reaccionar» y espere hasta «Pesar después».', SB),
  T('otra-cantidad', 'Son otras cantidades', 'La mesa no tiene los gramos que se piden.', 'Ajuste el vinagre y el bicarbonato con − y +.', SB),
];
// lo que hay en la mesa: ¿son esos gramos y ya reaccionó? → null si está en orden
const mesa = (r, v) => (!r || r.reaccion !== 'bicarbonato' || r.vinagre !== v.ver.vinagre || r.bicarbonato !== v.ver.bicarbonato ? 'otra-cantidad' : !r.hecho ? 'sin-reaccionar' : null);
const LO_DE = { abierto: 'gas-sale', 'tapon-salta': 'salta', empuje: 'empuja' }; // del error de la mesa a la trampa que le toca
const enMesa = (ver) => ({ reaccion: 'bicarbonato', ...ver, hecho: true, e: matrazCon(ver) });
const M1 = {
  id: 'matraz-1', seccion: SB, oa: OB, indicador: IB.comprueban, habilidad: 'c', nivel: 1,
  demuestra: 'Que se puede predecir la balanza si se sabe qué sale del matraz.',
  modosRespuesta: ['elegir', 'hacer'], lleva: SB,
  variantes: [
    ['Amalia, estudiante de Ancud, mezcla 1,5 g de bicarbonato con vinagre en un matraz abierto.', 'abierto', 1.5], ['Ramiro, gásfiter de Osorno, mezcla 1,5 g de bicarbonato con vinagre en un matraz con tapón.', 'tapon', 1.5],
    ['Yasna trabaja en una viña de Curicó. Pone un globo en la boca del matraz y usa 1,5 g de bicarbonato.', 'globo', 1.5], ['Emilio, apicultor de Paine, usa el frasco con válvula y 2,0 g de bicarbonato.', 'valvula', 2],
    ['Sofía y su abuelo tapan el matraz con un corcho y usan 3,0 g de bicarbonato.', 'tapon', 3], ['Karina, panadera de Arica, deja el matraz abierto y usa 4,0 g de bicarbonato.', 'abierto', 4],
    ['Matías, bombero de Linares, usa el frasco con válvula y 5,0 g de bicarbonato.', 'valvula', 5],
  ].map(([quien, cierre, bicarbonato]) => { const ver = { cierre, bicarbonato, vinagre: 80 }, e = matrazCon(ver); return { quien, ver, e, error: e.error, baja: e.medidas.masa < e.inicial - 0.005 }; }),
  enunciado: (v) => `${v.quien} ¿Qué marcará la balanza al terminar?`,
  tarea: 'Arme lo mismo en la mesa, hágalo reaccionar y compare la balanza.',
  opciones: ({ baja, error }) => [
    { t: 'Menos que al empezar', id: baja ? 'bien' : 'gas-sin-masa' }, { t: 'Lo mismo que al empezar', id: baja ? LO_DE[error] : 'bien' }, { t: 'Más que al empezar', id: 'aparece' }],
  solucion: (v) => enMesa(v.ver),
  revisar(r, v, modo) { return modo === 'elegir' ? r : mesa(r, v) || (r.cierre === v.ver.cierre ? 'bien' : 'otro-cierre'); },
  trampas: [
    T('gas-sin-masa', 'El gas también tiene masa', 'Si el gas no sale, la balanza lo sigue pesando.', 'Cuente en la lupa los átomos que quedan dentro.', SB),
    T('gas-sale', 'Por la boca sale gas', 'El matraz está abierto: el CO₂ sale y se lleva su masa.', 'Siga la niebla desde la boca hasta el borde de la mesa.', SB),
    T('salta', 'El corcho no aguanta', 'Con tanto bicarbonato la presión sube hasta que el corcho salta.', 'Mire la aguja del manómetro.', SB),
    T('empuja', 'Falta contar el aire', 'No sale nada, pero el globo inflado ocupa lugar y el aire lo empuja hacia arriba.', 'Apriete el globo y mire la balanza.', SB),
    T('aparece', 'No entró nada', 'Para marcar más tendría que entrar materia, y no entró nada.', 'Compare el total de átomos antes y después.', 'modelos-leyes'),
    T('otro-cierre', 'Es otro recipiente', 'Las cantidades están bien, pero el recipiente no es el de la historia.', 'Cámbielo en «Recipiente».', SB), ...FALTAN,
  ],
  senal: () => 'Señal: fíjese si algo puede salir por la boca.',
  pistas: () => ['Pregúntese primero si el gas puede salir.', 'El gas tiene masa: si sale, la balanza marca menos.', 'Un globo inflado no deja salir el gas, pero el aire lo empuja hacia arriba.'],
  porque: ({ e, error }) => `De ${g2(e.inicial)} g ${e.medidas.masa < e.inicial - 0.005 ? `baja a ${g2(e.medidas.masa)} g. ` : 'no se mueve. '}${error === 'empuje' ? 'No salió nada: es el empuje del aire.' : e.afuera ? `Salieron ${g2(e.afuera)} g de CO₂${error === 'tapon-salta' ? ' cuando saltó el corcho' : ''}.` : 'El gas quedó dentro y se pesa igual que antes.'}`,
};
const CON = { abierto: ['El matraz abierto', 'gas-sale'], tapon: ['El tapón de corcho', 'salta'], globo: ['El globo inflado', 'empuja'], valvula: ['El frasco con válvula', 'bien'], apretado: ['El globo, apretado al pesar', 'bien'] };
const M2 = {
  id: 'matraz-2', seccion: SB, oa: OB, indicador: IB.evaluan, habilidad: 'd', nivel: 2,
  demuestra: 'Que para poner a prueba la ley hay que elegir un montaje del que no salga nada.',
  modosRespuesta: ['elegir', 'hacer'], lleva: SB,
  variantes: [
    ['Rayén prepara la feria científica de Villarrica', 3, 'valvula', ['abierto', 'globo', 'tapon']], ['Gonzalo, profesor en Tocopilla, no tiene frascos con válvula', 1, 'tapon', ['abierto', 'globo']], ['Edith, enfermera de Lota, solo tiene globos y un matraz', 2, 'apretado', ['abierto', 'globo']],
    ['Cristóbal estudia en un liceo técnico de Quilpué', 4.5, 'valvula', ['abierto', 'globo', 'tapon']], ['Noelia, veterinaria de Aysén, dejó sus frascos con válvula en casa', 0.5, 'tapon', ['abierto', 'globo']], ['Pedro, jubilado de Vallenar, ayuda a su nieta', 2.5, 'valvula', ['abierto', 'globo', 'tapon']], ['Antü, cocinero de Pucón, perdió los corchos y los frascos', 3.5, 'apretado', ['abierto', 'globo']],
  ].map(([quien, bicarbonato, sirve, otros]) => ({ quien, sirve, otros, error: { valvula: 'tapon-salta', tapon: 'abierto', apretado: 'empuje' }[sirve], ver: { cierre: sirve === 'apretado' ? 'globo' : sirve, apretado: sirve === 'apretado', bicarbonato, vinagre: 80 } })),
  enunciado: (v, modo) => `${v.quien}. Quiere que ${g1(v.ver.bicarbonato)} g de bicarbonato reaccionen y la balanza marque lo mismo al final. ${modo === 'elegir' ? '¿Qué montaje le sirve?' : '¿Cómo lo logra?'}`,
  tarea: (v) => `Ponga ${g1(v.ver.bicarbonato)} g de bicarbonato y 80 g de vinagre, y logre que la balanza no cambie.`,
  opciones: (v) => [v.sirve, ...v.otros].map((k) => ({ t: CON[k][0], id: k === v.sirve ? 'bien' : CON[k][1] })),
  solucion: (v) => enMesa(v.ver),
  revisar(r, v, modo) { return modo === 'elegir' ? r : mesa(r, v) || (Math.abs(r.e.medidas.masa - r.e.inicial) < 0.005 ? 'bien' : LO_DE[r.e.error]); },
  trampas: M1.trampas.filter((t) => ['gas-sale', 'salta', 'empuja', 'sin-reaccionar', 'otra-cantidad'].includes(t.id)),
  pistas: (v) => ['Descarte los montajes que dejan salir el gas.', 'De los que quedan, piense si el aire lo empuja o si aguanta la presión.', { valvula: 'Con esa cantidad el corcho salta: hace falta un frasco que aguante.', tapon: 'Con tan poco gas, el corcho aguanta.', apretado: 'Un globo sin inflar no ocupa lugar en el aire.' }[v.sirve]],
  porque: (v) => ({ valvula: 'El frasco aguanta la presión, no deja salir gas y no se infla: la balanza marca lo mismo.', tapon: 'Se junta poco gas, el corcho aguanta y no sale nada: la balanza marca lo mismo.', apretado: 'Al apretarlo, el gas vuelve al matraz: no sale nada y el aire ya no empuja.' }[v.sirve]),
};
const M3 = {
  id: 'matraz-3', seccion: SB, oa: OB, indicador: IB.molar, habilidad: 'j', nivel: 3,
  demuestra: 'Que lo que baja la balanza es justo la masa del CO₂ que se formó.',
  modosRespuesta: ['escribir', 'explicar'], lleva: 'estequiometria-proporciones', unidad: 'g',
  variantes: [
    [5, 'Javiera hace un volcán para la feria de su escuela'], [4, 'Luis, pastelero de Melipilla, prueba polvos de hornear'], [3, 'Constanza, farmacéutica, revisa un antiácido'], [2.5, 'Eliseo cuida la huerta de un hogar de adultos mayores'],
    [3.5, 'Daniela, buza de Caldera, estudia cómo se forma un gas'], [4.5, 'Waldo limpia cañerías en un hotel de Iquique'], [2, 'Isidora repite el experimento con su hermano chico'],
  ].map(([b, quien]) => { const ver = { cierre: 'abierto', bicarbonato: b, vinagre: 120 }; return { quien, b, ver, g: matrazCon(ver).afuera, error: 'abierto' }; }),
  enunciado: (v) => `${v.quien}. Echa ${g1(v.b)} g de bicarbonato en un matraz abierto con vinagre de sobra. ¿Cuántos gramos baja la balanza?`,
  explica: () => 'Explique por qué baja y por qué eso no contradice la ley de conservación.',
  pauta: (v) => ['Qué se vio: salió un gas, dibujado como niebla, que cayó por el borde de la mesa.', `Qué se midió: la balanza bajó ${g1(v.g)} g, lo mismo que pesa el CO₂.`, 'Qué pasó con las partículas: los átomos de carbono y oxígeno del CO₂ quedaron fuera; el total no cambió.'],
  solucion: (v) => g1(v.g),
  revisar(r, v, modo) {
    if (modo === 'explicar') return r === 'pauta' ? 'bien' : 'otro';
    return numero(r, v.g, [{ valor: v.b, id: 'todo' }, { valor: v.b / 84.006, id: 'en-mol' }, { valor: (v.b * 84.006) / 44.009, id: 'al-reves' }], 0.051);
  },
  trampas: [
    T('todo', 'No se va todo', 'Esa es la masa del bicarbonato. Solo una parte de sus átomos sale como CO₂.', 'Mire qué queda en el matraz: agua y acetato de sodio.', SB),
    T('en-mol', 'Eso son mol', 'Calculó los mol de bicarbonato. Falta pasar a gramos de CO₂.', 'Multiplique los mol por 44 g/mol.', 'estequiometria-molar'),
    T('al-reves', 'La razón está al revés', 'Multiplicó por 84 y dividió por 44: el CO₂ no puede pesar más que el bicarbonato.', 'Divida por 84 y multiplique por 44.', 'estequiometria-proporciones'),
    T('faltan', 'Baja más', 'Con esos gramos de bicarbonato se forma más CO₂.', 'Divida los gramos por 84 y multiplique por 44.', 'estequiometria-proporciones'),
    T('de-mas', 'Baja menos', 'Con esos gramos de bicarbonato se forma menos CO₂.', 'Divida los gramos por 84 y multiplique por 44.', 'estequiometria-proporciones'),
    ILEGIBLE('1,5', 'Escriba los gramos con un decimal.', SB),
  ],
  pistas: (v) => ['Por cada NaHCO₃ que reacciona sale un CO₂.', 'Procedimiento: gramos de bicarbonato ÷ 84 = mol. Mol × 44 = gramos de CO₂.', `${g1(v.b)} ÷ 84 = ${cifra(v.b / 84.006, 4)} mol.`],
  porque: (v) => `${g1(v.b)} g de bicarbonato son ${cifra(v.b / 84.006, 4)} mol, y dan los mismos mol de CO₂: ${g2(v.g)} g que salen del matraz.`,
};
export const MATRAZ = [M1, M2, M3];

/* ---------- D2 · El globo que deja de crecer (OA 20: Unidad 4, página 396) ---------- */
const SG = 'estequiometria-limitante', OG = '1m-20';
const IG = {
  ecuacion: { t: 'Representan reacciones químicas en una ecuación de reactantes y productos de acuerdo a la ley de conservación de la materia.', p: 396 },
  mol: { t: 'Relacionan el mol como unidad de cantidad de sustancia con otras unidades estequiométricas equivalentes.', p: 396 },
  analizan: { t: 'Analizan reacciones químicas conocidas en industria y ambiente (por ejemplo, lluvia ácida y formación de amoníaco) desde las leyes ponderales y cálculos estequiométricos.', p: 396 },
};
const ACIDO5 = (ml) => ml * 0.05, L = (g) => botella(g).litros;
const G1 = {
  id: 'globos-1', seccion: SG, oa: OG, indicador: IG.analizan, habilidad: 'c', nivel: 1,
  demuestra: 'Que el globo crece con el bicarbonato solo mientras quede ácido.',
  modosRespuesta: ['elegir', 'hacer'], lleva: SG,
  variantes: [
    ['Fresia llena globos para el cumpleaños de su hija', 1, 2], ['Tomás, paramédico de Los Ángeles, compara dos botellas', 4, 5], ['Ingrid, minera de El Salvador, prueba dos cantidades', 2, 4], ['Nicolás hace la tarea con su mamá en Chillán', 3.5, 5],
    ['Berta, artesana de Pomaire, compara dos botellas', 1.5, 3], ['Alonso, pescador de Dichato, prueba dos cantidades', 4, 4.5], ['Marisol dirige un taller de ciencias en Putre', 2.5, 3.5],
  ].map(([quien, a, b]) => ({ quien, a, b, iguales: L(b) - L(a) < 0.005, ver: { gramos: [a, b] }, error: L(b) - L(a) < 0.005 ? 'mas-es-mas' : null })),
  enunciado: (v) => `${v.quien}: ${g1(v.a)} g y ${g1(v.b)} g de bicarbonato, cada una con 50 mL de vinagre. ¿Cuál globo queda más grande?`,
  tarea: (v) => `Prepare una botella con ${g1(v.a)} g y otra con ${g1(v.b)} g, vuélquelas y mida los globos.`,
  opciones: (v) => [{ t: `El de ${g1(v.a)} g`, id: 'al-reves' }, { t: `El de ${g1(v.b)} g`, id: v.iguales ? 'mas-es-mas' : 'bien' }, { t: 'Quedan iguales', id: v.iguales ? 'bien' : 'aun-crece' }],
  solucion: (v) => ({ botellas: v.ver.gramos.map((g) => ({ g, hecha: true })) }),
  revisar(r, v, modo) { if (modo === 'elegir') return r; const B = (r && r.botellas) || [], hay = v.ver.gramos.map((g) => B.find((b) => b.g === g)); return hay.some((b) => !b) ? 'otros-gramos' : hay.some((b) => !b.hecha) ? 'sin-volcar' : 'bien'; },
  trampas: [
    T('mas-es-mas', 'Más no siempre da más', 'Desde cierta cantidad ya no queda ácido: el bicarbonato de más no forma gas.', 'Busque el polvo blanco en el fondo de la botella.', SG),
    T('aun-crece', 'Todavía queda ácido', 'Con esas cantidades sobra ácido: con más bicarbonato se forma más gas.', 'Mida el volumen de los dos globos.', SG),
    T('al-reves', 'Con menos no sale más', 'Menos bicarbonato nunca forma más gas con el mismo vinagre.', 'Vuelque las dos botellas y compare.', SG),
    T('otros-gramos', 'Faltan esas cantidades', 'Todavía no hay una botella con cada una de esas cantidades.', 'Elija una botella y ajuste sus gramos con − y +.', SG),
    T('sin-volcar', 'Falta volcar', 'Las cantidades están bien, pero no se han volcado las dos.', 'Elija cada botella y apriete «Volcar».', SG),
  ],
  senal: () => 'Señal: si queda polvo blanco en el fondo, se acabó el ácido.',
  pistas: () => ['El gas sale de los dos reactivos, no solo del bicarbonato.', 'Las botellas tienen la misma cantidad de ácido.', `Hasta ${g1(QUIEBRE)} g el globo crece; después ya no.`],
  porque: (v) => `Miden ${g2(L(v.a))} L y ${g2(L(v.b))} L. ${v.iguales ? 'En las dos se acabó el ácido: se forma el mismo gas.' : 'Todavía quedaba ácido, así que más bicarbonato formó más gas.'}`,
};
const G2 = {
  id: 'globos-2', seccion: SG, oa: OG, indicador: IG.mol, habilidad: 'h', nivel: 2,
  demuestra: 'Que el quiebre del gráfico dice cuándo se acaba el ácido.',
  modosRespuesta: ['hacer', 'elegir', 'escribir'], lleva: SG, unidad: 'g',
  variantes: [
    ['Camila, dueña de una lavandería en Talcahuano', 100, 2], ['Esteban, chofer de bus en Copiapó', 25, 5], ['Lientur, guardaparque de Conguillío', 75, 3], ['Olga, jubilada de San Antonio', 150, 4.5],
    ['Vicente, estudiante de Rengo', 200, 1.5], ['Paola, ingeniera de una planta de Los Andes', 40, 4], ['Rubén, conserje de un edificio de Ñuñoa', 120, 2.5],
  ].map(([quien, ml, g]) => ({ quien, ml, g, c: (QUIEBRE * ml) / 50, b: botella(g), ver: { gramos: [g, QUIEBRE] }, error: null })),
  enunciado: (v, modo) => `${v.quien}, ${modo === 'hacer' ? 'no quiere que sobre ácido ni bicarbonato. ¿En cuántos gramos deja de crecer el globo?' : modo === 'elegir' ? `vuelca ${g1(v.g)} g de bicarbonato en 50 mL de vinagre. ¿Qué sobra al final?` : `usa ${v.ml} mL del mismo vinagre. ¿Desde cuántos gramos de bicarbonato el globo ya no crece?`}`,
  tarea: 'Ajuste los gramos de una botella, marque en «Predigo que sobra» lo que espera y vuélquela.',
  opciones: (v) => [{ t: 'Bicarbonato', id: v.b.estado === 'bicarbonato' ? 'bien' : 'cambiado' }, { t: 'Ácido acético', id: v.b.estado === 'acido' ? 'bien' : 'cambiado' }, { t: 'Nada: se acaban los dos', id: 'los-dos' }],
  solucion: (v, modo) => (modo === 'escribir' ? cifra(v.c, 2) : { botellas: [{ g: QUIEBRE, hecha: true, predijo: 'justo' }], activa: 0 }),
  revisar(r, v, modo) {
    if (modo === 'elegir') return r;
    if (modo === 'hacer') { const b = r && r.botellas && r.botellas[r.activa]; return !b ? 'sin-volcar' : !b.hecha ? 'sin-volcar' : b.g < QUIEBRE ? 'corto' : b.g > QUIEBRE ? 'pasado' : b.predijo ? 'bien' : 'sin-predecir'; }
    return numero(r, v.c, [{ valor: QUIEBRE, id: 'el-de-siempre' }, { valor: ACIDO5(v.ml), id: 'gramo-a-gramo' }], undefined, 'corto', 'pasado');
  },
  trampas: [
    T('los-dos', 'No se acaban los dos', 'Solo se acaban juntos con la cantidad justa. En las demás, uno sobra.', 'Toque en la lupa una partícula con aro.', SG),
    T('cambiado', 'Sobra el otro', `Con menos de ${g1(QUIEBRE)} g sobra ácido; con más, sobra bicarbonato.`, 'Compare con la cantidad donde el gráfico se quiebra.', SG),
    T('corto', 'Todavía crece', 'Con esos gramos aún sobra ácido: el globo puede crecer más.', 'Suba de a medio gramo y mire el gráfico.', SG),
    T('pasado', 'Ya se pasó', 'Con esos gramos ya queda bicarbonato sin reaccionar.', 'Baje de a medio gramo hasta que no quede polvo.', SG),
    T('sin-volcar', 'Falta volcar', 'La botella elegida todavía no reacciona.', 'Apriete «Volcar» y espere a que el globo se infle.', SG),
    T('sin-predecir', 'Falta su predicción', 'Esa es la cantidad justa, pero no marcó antes qué iba a sobrar.', 'Vuelva al principio con ↺, marque «Predigo que sobra» y vuelque otra vez.', SG),
    T('el-de-siempre', 'Es para 50 mL', 'Esos gramos valen para 50 mL de vinagre. Aquí hay otra cantidad.', 'Si hay el doble de vinagre, hace falta el doble de bicarbonato.', 'estequiometria-proporciones'),
    T('gramo-a-gramo', 'No es gramo a gramo', 'Igualó los gramos de bicarbonato con los de ácido, pero sus partículas no pesan lo mismo.', 'Compare moles, no gramos.', 'estequiometria-molar'),
    ILEGIBLE('3,5', 'Escriba los gramos con un decimal.', SG),
  ],
  pistas: (v) => ['Mida varias botellas y busque dónde el gráfico deja de subir.', `Con 50 mL de vinagre, el quiebre está en ${g1(QUIEBRE)} g.`, `La cantidad justa crece igual que el vinagre: ${v.ml} mL son ${cifra(v.ml / 50, 1)} veces 50 mL.`],
  porque: (v) => `Con 50 mL el quiebre está en ${g1(QUIEBRE)} g: ahí no sobra casi nada. Con ${g1(v.g)} g ${v.b.estado === 'acido' ? 'sobra ácido' : 'sobra bicarbonato'}, y con ${v.ml} mL harían falta ${g2(v.c)} g.`,
};
const G3 = {
  id: 'globos-3', seccion: SG, oa: OG, indicador: IG.ecuacion, habilidad: 'j', nivel: 3,
  demuestra: 'Que el reactivo que se acaba primero decide cuánto producto se forma.',
  modosRespuesta: ['escribir', 'elegir', 'explicar'], lleva: SG, unidad: 'g',
  variantes: [
    [4.2, 2.4, 'Millaray, química de una planta de Quillota'], [2.1, 2.4, 'Germán, profesor de Porvenir'], [5, 3, 'Trinidad, estudiante de Colina'], [3, 3, 'Orlando, panadero de Castro'], [1.7, 0.9, 'Julieta, nutricionista de Angol'], [6.3, 5.4, 'Hernán, agricultor de Ovalle'], [8.4, 4.8, 'Ayún, técnica de un laboratorio de Temuco'],
  ].map(([b, a, quien]) => { const e = botella(b, a), acido = e.estado === 'bicarbonato'; return { quien, b, a, e, acido, ver: { gramos: [acido ? 5 : 2] }, error: 'se-acabaron' }; }),
  enunciado: (v, modo) => `${v.quien}, mezcla ${g1(v.b)} g de bicarbonato con ${g1(v.a)} g de ácido acético. ${modo === 'elegir' ? '¿Cuál se acaba primero?' : '¿Cuántos gramos de CO₂ se forman?'}`,
  opciones: (v) => [{ t: 'El ácido acético', id: v.acido ? 'bien' : 'por-gramos' }, { t: 'El bicarbonato', id: v.acido ? 'por-gramos' : 'bien' }, { t: 'Se acaban los dos', id: 'los-dos' }],
  explica: () => 'Explique cuál limita, cuál sobra y cómo lo supo.',
  pauta: (v) => [`Qué se vio: ${v.acido ? 'quedó polvo blanco en el fondo' : 'no quedó polvo en el fondo'} y el globo dejó de crecer.`, `Qué se midió: se forman ${g2(v.e.co2)} g de CO₂ y sobran ${g1(v.e.sobra.g)} g de ${v.acido ? 'bicarbonato' : 'ácido'}.`, `Qué pasó con las partículas: reaccionan una con una; hay menos de ${v.acido ? 'ácido' : 'bicarbonato'}, así que ese limita.`],
  solucion: (v, modo) => (modo === 'elegir' ? 'bien' : g2(v.e.co2)),
  revisar(r, v, modo) {
    if (modo === 'elegir') return r;
    if (modo === 'explicar') return r === 'pauta' ? 'bien' : 'otro';
    const c = v.e.co2;
    return numero(r, c, [{ valor: ((v.acido ? v.b / 84.006 : v.a / 60.052)) * 44.009, id: 'del-que-sobra' }, { valor: v.b + v.a, id: 'suma' }, { valor: c / 44.009, id: 'en-mol' }], 0.012);
  },
  trampas: [
    T('por-gramos', 'Compare moles', 'Los gramos engañan: una partícula de bicarbonato pesa más que una de ácido.', 'Divida cada masa por su masa molar: 84 y 60 g/mol.', 'estequiometria-molar'),
    T('los-dos', 'Uno sobra', 'Al pasar a moles no dan lo mismo: uno se acaba y el otro queda sin reaccionar.', 'Divida cada masa por su masa molar: 84 y 60 g/mol.', SG),
    T('del-que-sobra', 'Usó el que sobra', 'Calculó con el reactivo que sobra. Ese no llega a reaccionar entero.', 'Calcule con el que da menos moles.', SG),
    T('suma', 'Sumó los reactivos', 'Sumó las dos masas, pero también se forman agua y acetato de sodio, y algo sobra.', 'Pase a moles y multiplique por 44 g/mol.', 'conservacion-abierto'),
    T('en-mol', 'Eso son mol', 'Encontró los mol de CO₂. Falta pasarlos a gramos.', 'Multiplique por 44 g/mol.', 'estequiometria-molar'),
    T('faltan', 'Se forma más', 'Con esas masas se forma más CO₂.', 'Tome los moles del que limita y multiplique por 44.', SG),
    T('de-mas', 'Se forma menos', 'Con esas masas se forma menos CO₂.', 'Tome los moles del que limita y multiplique por 44.', SG),
    ILEGIBLE('1,25', 'Escriba los gramos con dos decimales.', SG),
  ],
  pistas: (v) => ['Reaccionan una partícula con una: compare moles.', `Bicarbonato: ${g1(v.b)} ÷ 84 = ${cifra(v.b / 84.006, 3)} mol. Ácido: ${g1(v.a)} ÷ 60 = ${cifra(v.a / 60.052, 3)} mol.`, 'El menor de esos dos números, por 44, da los gramos de CO₂.'],
  porque: (v) => `Limita el ${v.acido ? 'ácido' : 'bicarbonato'}, que da menos moles (${cifra(v.e.co2 / 44.009, 3)}). Por 44 g/mol son ${g2(v.e.co2)} g de CO₂, y sobran ${g1(v.e.sobra.g)} g de ${v.acido ? 'bicarbonato' : 'ácido'}.`,
};
export const GLOBOS = [G1, G2, G3];

/** Por sección: los tres retos de cada escenario y los indicadores que declara */
export const RETOS_M1 = {
  [S]: { retos: QUEMADOR, indicadores: [IND.cambios, IND.ecuacion, IND.balance] },
  [SB]: { retos: MATRAZ, indicadores: Object.values(IB) },
  [SG]: { retos: GLOBOS, indicadores: Object.values(IG) },
};
