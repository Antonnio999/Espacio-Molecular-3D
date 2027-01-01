// Retos de 1.° medio (1.7.0): los datos de cada escenario. Sin página ni gráficos: los revisa tools/pruebas/retos.mjs y también los lee la ficha del
// docente (tabla de especificaciones). El motor y la plantilla (escenario) están en src/retos_calc.js; lo que se ve, en kit_retos.js.
// Indicadores: Programa de Estudio Ciencias Naturales 1° medio, Mineduc 2016, Unidad 1 de Química, copiados de la fuente con su página.
import { escenario, numero, cifras } from '../../retos_calc.js';
import { estado } from './quemador_calc.js';
import { cifra, txFormula, masaDeMol } from './estequio_calc.js';
import { matrazCon, botella, QUIEBRE } from './globo_calc.js';
import { mesa as mesaDe, proporcion, leerEscrita, bajar } from './mesa_calc.js';
import { ionCation, ionAnion, revisarNombre } from './nomenclatura_calc.js';
import { PIGMENTOS, pigmento, eoDe, textoEO, cuentaEO } from './pigmentos_calc.js';
import { reaccionDe, solucion, balanceada, veces, atomosEn, ELEMENTO, tx } from './pistas_calc.js';
import { FABRICA, fabricar, ecuacionDe } from './reactor_calc.js';

const S = 'cotidianas-combustion', A1 = escenario(S, '1m-17');
const IND = {
  cambios: ['Caracterizan cambios del sistema (temperatura, color, precipitado, acidez, entre otros) para diversas reacciones químicas del medio.', 346],
  ecuacion: ['Identifican la reacción química como un proceso de reorganización atómica que genera productos y se representa mediante una ecuación química.', 346],
  balance: ['Explican una reacción química a partir del balance de cantidades de reactantes y productos.', 346],
};

/* ---------- A1 · El quemador de la cocina ---------- */
// N1: dejar la llama como se pide y reconocer qué cambia. entre: tramo de aire que cumple; ver: el que muestra «Verlo en la escena»
const N1 = A1('quemador-1', 1, IND.cambios, 'f', 'he', 'Que la llama cambia con el oxígeno, y que para saber si hay CO hay que medirlo.', {
  filas: [
    ['Millaray cocina en una hostería de Puerto Natales y su llama salió amarilla.', 'Deje la llama azul.', [100, 130], 100, '¿Qué gas deja de formarse cuando la llama queda azul?', ['El monóxido de carbono (CO)', ['El dióxido de carbono (CO₂)', 'sin-co2'], ['El vapor de agua (H₂O)', 'sin-co2']], 'Con oxígeno suficiente cada carbono termina en CO₂: la sonda de CO marca 0.'],
    ['Ramiro es gasfíter en Punta Arenas y revisa una cocina que deja las ollas negras.', 'Baje el aire hasta que la olla se tizne.', [40, 70], 60, '¿Qué es ese polvo negro?', ['Carbono del gas que no se quemó', ['Metal de la olla que se quemó', 'otra-materia'], ['Polvo que venía en el aire', 'otra-materia']], 'Es hollín: carbono del metano que no encontró oxígeno.'],
    ['Yasna es inspectora y encuentra una llama amarilla, con la olla todavía limpia.', 'Haga que la sonda marque CO sin que la olla se tizne.', [75, 95], 85, '¿Cómo puede saber si hay CO?', ['Midiéndolo con la sonda', ['Por el olor que deja', 'se-nota'], ['Mirando si la olla está negra', 'se-nota']], 'El CO no se ve ni se huele, y puede haberlo aunque la olla esté limpia. El color avisa; la sonda confirma.'],
    ['Tomás, estudiante de Talca, abre mucho la entrada de aire.', 'Haga que sobre oxígeno.', [105, 130], 120, '¿Qué le pasa al oxígeno que sobra?', ['Sale igual que como entró', ['Desaparece dentro de la llama', 'consume'], ['Se convierte en más CO₂', 'sin-co2']], 'Ya no queda metano con quien reaccionar: ese oxígeno sale sin cambiar.'],
    ['Elba, jubilada de Coyhaique, espera el agua del mate y no hierve nunca.', 'Baje el aire hasta que quede gas sin quemar.', [40, 50], 45, '¿Por qué demora tanto el agua?', ['Se quema menos gas y se libera menos energía', ['El hollín enfría la olla desde abajo', 'otra-materia'], ['La energía se gasta en dar color a la llama', 'consume']], 'Sin oxígeno suficiente parte del gas no se quema, y el CO y el hollín se quedan con energía sin entregar.'],
    ['Ignacio cocina para sus dos hijos y quiere la llama justa.', 'Busque el aire justo: sin CO y sin que sobre oxígeno.', [100, 100], 100, '¿Qué sale de la llama con el aire justo?', ['CO₂ y vapor de agua', ['Nada: el gas se consume entero', 'consume'], ['Solamente calor y luz', 'consume']], 'Los átomos del metano y del oxígeno salen reordenados como CO₂ y agua. No se pierde ninguno.'],
  ],
  de: (tarea, entre, ver, q, ops, si) => ({ tarea, entre, ver, q, ops, si }),
  enunciado: (v, modo) => (modo === 'elegir' ? `${v.quien} ${v.q}` : v.quien), tarea: (v) => v.tarea, opciones: (v) => v.ops,
  solucion: (v) => ({ aire: v.entre[0] }),
  revisar: (r, v) => (!r || !Number.isFinite(r.aire) ? 'otro' : r.aire < v.entre[0] ? 'falta-aire' : r.aire > v.entre[1] ? 'sobra-aire' : 'bien'),
  trampas: [
    ['falta-aire', 'Entra poco aire', 'Con ese aire la llama todavía no hace lo que se pide.', 'Suba la perilla de a poco y mire la sonda.'],
    ['sobra-aire', 'Entra demasiado aire', 'Con ese aire ya se pasó de lo que se pide.', 'Baje la perilla de a poco y mire la llama.'],
    ['sin-co2', 'La llama azul también forma CO₂', 'La llama azul forma CO₂ y agua, siempre en la misma cantidad por cada metano.', 'Ponga 100 % de aire y cuente las moléculas de la lupa.'],
    ['consume', 'La materia no desaparece', 'El fuego no gasta la materia: los mismos átomos salen en otras moléculas.', 'Apriete «Reaccionar» y siga un carbono en la lupa.', 'conservacion-abierto'],
    ['se-nota', 'El CO no se nota', 'El CO no tiene olor ni color, y aparece antes que el hollín.', 'Ponga 85 % de aire: la olla sigue limpia. ¿Qué marca la sonda?'],
    ['otra-materia', 'Mire de dónde sale', 'Todo lo que aparece viene del gas y del oxígeno que entraron.', 'Busque en la lupa los átomos de carbono que quedan solos.'],
  ],
  senal: 'Señal: el color de la llama y el número de CO cambian juntos.',
  pistas: ['Mueva la perilla de 5 en 5 y mire la llama.', 'Con 100 % de aire o más, la sonda de CO marca 0.', 'Bajo 100 % aparece CO; bajo 75 %, también hollín; bajo 55 %, queda gas sin quemar.'],
  porque: (v) => v.si,
});

// N2: ordenar y contar los productos con un aire dado. m: las moléculas de metano que muestra la lupa con ese aire (5 o 10)
const QUE = { h2o: 'agua', co: 'CO', co2: 'CO₂', C: 'carbono (hollín)' };
const orden = (...l) => l.map((k) => QUE[k]).join(' > ');
const N2 = A1('quemador-2', 2, IND.ecuacion, 'h', 'es', 'Que la cantidad de oxígeno decide qué productos salen y cuántos.', {
  unidad: 'moléculas', gente: 0, filas: [85, 90, 70, 60, 80, 95, 65],
  de(aire) { const { antes, despues } = estado(aire).particulas, n = Object.fromEntries(despues); return { aire, n, m: antes[0][1], l: Object.keys(n).sort((a, b) => n[b] - n[a]), ver: aire }; },
  enunciado: (v, modo) => `${v.quien}, cocina con ${v.aire} % de aire. ${modo === 'escribir' ? `Mida en la lupa: ¿cuántas moléculas de CO salen por cada ${v.m} de metano?` : '¿Cómo quedan los productos, de más a menos moléculas?'}`,
  opciones: ({ l: [a, b, c] }) => [orden(a, b, c), [orden(a, c, b), 'cambiados'], [orden(b, c, a), 'sin-agua'], [orden(c, a, b), 'sin-agua']],
  solucion: (v) => String(v.n.co),
  revisar: (r, v) => numero(r, v.n.co, [{ valor: v.n.h2o, id: 'cuenta-agua' }, { valor: v.n.co2 || v.n.C, id: 'cambiados' }, { valor: v.m, id: 'todo-co' }]),
  trampas: [
    ['sin-agua', 'Falta contar el agua', 'El agua es siempre el producto con más moléculas: cada metano trae 4 hidrógenos y forma 2 aguas.', 'Cuente las moléculas con dos hidrógenos en la lupa.'],
    ['cambiados', 'Están cambiados', 'Confundió los dos productos que llevan el carbono.', 'El CO tiene un oxígeno; el CO₂, dos; el hollín, ninguno.', 'nomenclatura-nombres'],
    ['cuenta-agua', 'Contó el agua', 'Ese es el número de moléculas de agua, no de CO.', 'El CO tiene un solo carbono y un solo oxígeno, sin hidrógeno.'],
    ['todo-co', 'No todo el carbono sale como CO', 'Contó todos los carbonos, pero algunos salen en otro producto.', 'Reste los carbonos que salen como CO₂ o como hollín.', 'reacciones'],
    ...cifras(3, 'En la lupa hay más moléculas de CO que esas.', 'En la lupa hay menos moléculas de CO que esas.', 'Espere a que termine la reacción y cuente de nuevo.'),
  ],
  pistas: (v) => [`Ponga la perilla en ${v.aire} % y apriete «Reaccionar».`, 'Mire el recuento bajo la lupa: dice cuántas moléculas salen de cada una.', `De los ${v.m} carbonos, ${v.n.co} ${v.n.co === 1 ? 'sale' : 'salen'} como CO.`],
  porque: (v) => `Salen ${v.l.map((k) => `${v.n[k]} de ${QUE[k]}`).join(', ')}. Los ${v.m} carbonos y los ${4 * v.m} hidrógenos que entraron siguen ahí.`,
});

// N3: cuánto oxígeno falta. No está en la escena tal cual: hay que calcularlo
const RESTE = 'Multiplique las de metano por 2 y reste las de oxígeno que ya hay.';
const N3 = A1('quemador-3', 3, IND.balance, 'j', 'sx', 'Que con la ecuación se puede calcular cuánto oxígeno falta para que no se forme CO.', {
  unidad: 'moléculas', gente: 7, filas: [[6, 10], [5, 7], [8, 11], [4, 5], [7, 9], [10, 14], [9, 13], [3, 4]],
  de: (n, o) => ({ n, o, c: 2 * n - o, ver: Math.min(100, Math.max(40, Math.round((50 * o) / n / 5) * 5)) }),
  enunciado: (v) => `${v.quien}, revisa su cocina. A la llama llegan ${v.n} moléculas de metano y ${v.o} de oxígeno. ¿Cuántas de oxígeno faltan para que la combustión sea completa?`,
  explica: 'Explique por qué faltan y qué se forma mientras falten.',
  pauta: (v) => ['con oxígeno insuficiente la llama se pone amarilla.', 'la sonda marca CO, y baja a 0 al llegar a 100 % de aire.', `cada CH₄ necesita 2 O₂ para que su carbono salga como CO₂. Para ${v.n} hacen falta ${2 * v.n}.`],
  solucion: (v) => String(v.c),
  revisar: (r, v) => numero(r, v.c, [{ valor: 2 * v.n, id: 'total' }, { valor: Math.abs(v.o - v.n), id: 'uno-a-uno' }, { valor: 2 * v.c, id: 'atomos' }]),
  trampas: [
    ['uno-a-uno', 'No es una con una', 'Calculó como si cada metano usara una sola molécula de oxígeno.', 'Mire el número que va delante del O₂ en CH₄ + 2 O₂ → CO₂ + 2 H₂O.', 'reacciones'],
    ['total', 'Ese es el total', 'Esas son todas las que se necesitan, pero algunas ya llegaron.', 'Reste las moléculas de oxígeno que ya hay.', 'estequiometria-limitante'],
    ['atomos', 'Contó átomos', 'Contó átomos de oxígeno. La pregunta es por moléculas.', 'Cada molécula O₂ tiene dos átomos: divida por 2.', 'materia-estados'],
    ...cifras(3, 'Con esas todavía saldría algo de CO.', 'Con esas ya sobraría oxígeno.', RESTE, 'estequiometria-limitante'),
  ],
  pistas: (v) => ['Escriba la ecuación completa: CH₄ + 2 O₂ → CO₂ + 2 H₂O.', `Procedimiento: metano × 2 = oxígeno necesario. Son ${v.n} × 2.`, `Del oxígeno necesario reste el que ya hay: ${v.o}.`],
  porque: (v) => `Cada CH₄ necesita 2 O₂, así que ${v.n} necesitan ${2 * v.n}. Hay ${v.o}: ${v.c === 1 ? 'falta' : 'faltan'} ${v.c}.`,
});
export const QUEMADOR = [N1, N2, N3];

/* ---------- B1 · El matraz que «pierde» masa (OA 18: Unidad 2, página 366) ---------- */
const SB = 'conservacion-abierto', BB = escenario(SB, '1m-18');
const IB = [
  ['Comprueban, cuantitativamente, que la masa se conserva en las reacciones químicas mediante la ley de conservación de la materia.', 366],
  ['Evalúan la ley de conservación de la materia con evidencia teórica y experimental.', 366],
  ['Aplican el concepto de masa molar en compuestos presentes en una reacción.', 366],
];
const g1 = (x) => cifra(x, 1), g2 = (x) => cifra(x, 2);
// lo que hay en la mesa: ¿son esos gramos y ya reaccionó? → null si está en orden
const mesa = (r, v) => (!r || r.reaccion !== 'bicarbonato' || r.vinagre !== v.ver.vinagre || r.bicarbonato !== v.ver.bicarbonato ? 'otra-cantidad' : !r.hecho ? 'sin-reaccionar' : null);
const LO_DE = { abierto: 'gas-sale', 'tapon-salta': 'salta', empuje: 'empuja' }; // del error de la mesa a la trampa que le toca
const enMesa = (v) => ({ reaccion: 'bicarbonato', ...v.ver, hecho: true, e: matrazCon(v.ver) });
const DEL_MATRAZ = [
  ['gas-sale', 'Por la boca sale gas', 'El matraz está abierto: el CO₂ sale y se lleva su masa.', 'Siga la niebla desde la boca hasta el borde de la mesa.'],
  ['salta', 'El corcho no aguanta', 'Con tanto bicarbonato la presión sube hasta que el corcho salta.', 'Mire la aguja del manómetro.'],
  ['empuja', 'Falta contar el aire', 'No sale nada, pero el globo inflado ocupa lugar y el aire lo empuja hacia arriba.', 'Apriete el globo y mire la balanza.'],
  ['sin-reaccionar', 'Falta la reacción', 'Todavía no se ha pesado después de reaccionar.', 'Apriete «Hacer reaccionar» y espere hasta «Pesar después».'],
  ['otra-cantidad', 'Son otras cantidades', 'La mesa no tiene los gramos que se piden.', 'Ajuste el vinagre y el bicarbonato con − y +.'],
];
const EN = { abierto: 'un matraz abierto', tapon: 'un matraz con tapón de corcho', globo: 'un matraz con un globo en la boca', valvula: 'el frasco con válvula' };
const M1 = BB('matraz-1', 1, IB[0], 'c', 'eh', 'Que se puede predecir la balanza si se sabe qué sale del matraz.', {
  gente: 14, filas: [['abierto', 1.5], ['tapon', 1.5], ['globo', 1.5], ['valvula', 2], ['tapon', 3], ['abierto', 4], ['valvula', 5]],
  de(cierre, bicarbonato) { const ver = { cierre, bicarbonato, vinagre: 80 }, e = matrazCon(ver); return { ver, e, error: e.error, baja: e.medidas.masa < e.inicial - 0.005 }; },
  enunciado: (v) => `${v.quien}, mezcla ${g1(v.ver.bicarbonato)} g de bicarbonato con vinagre en ${EN[v.ver.cierre]}. ¿Qué marcará la balanza al terminar?`,
  tarea: 'Arme lo mismo en la mesa, hágalo reaccionar y compare la balanza.',
  opciones: ({ baja, error }) => [['Menos que al empezar', baja ? 'bien' : 'gas-sin-masa'], ['Lo mismo que al empezar', baja ? LO_DE[error] : 'bien'], ['Más que al empezar', 'aparece']],
  solucion: enMesa, revisar: (r, v) => mesa(r, v) || (r.cierre === v.ver.cierre ? 'bien' : 'otro-cierre'),
  trampas: [
    ['gas-sin-masa', 'El gas también tiene masa', 'Si el gas no sale, la balanza lo sigue pesando.', 'Cuente en la lupa los átomos que quedan dentro.'],
    ['aparece', 'No entró nada', 'Para marcar más tendría que entrar materia, y no entró nada.', 'Compare el total de átomos antes y después.', 'modelos-leyes'],
    ['otro-cierre', 'Es otro recipiente', 'Las cantidades están bien, pero el recipiente no es el de la historia.', 'Cámbielo en «Recipiente».'], ...DEL_MATRAZ,
  ],
  senal: 'Señal: fíjese si algo puede salir por la boca.',
  pistas: ['Pregúntese primero si el gas puede salir.', 'El gas tiene masa: si sale, la balanza marca menos.', 'Un globo inflado no deja salir el gas, pero el aire lo empuja hacia arriba.'],
  porque: ({ e, error }) => `De ${g2(e.inicial)} g ${e.medidas.masa < e.inicial - 0.005 ? `baja a ${g2(e.medidas.masa)} g. ` : 'no se mueve. '}${error === 'empuje' ? 'No salió nada: es el empuje del aire.' : e.afuera ? `Salieron ${g2(e.afuera)} g de CO₂${error === 'tapon-salta' ? ' cuando saltó el corcho' : ''}.` : 'El gas quedó dentro y se pesa igual que antes.'}`,
});
const CON = { abierto: ['El matraz abierto', 'gas-sale'], tapon: ['El tapón de corcho', 'salta'], globo: ['El globo inflado', 'empuja'], valvula: ['El frasco con válvula'], apretado: ['El globo, apretado al pesar'] };
// por montaje que sirve: [qué se evita, tercera pista, por qué, los otros que se ofrecen]
const SIRVE = {
  valvula: ['tapon-salta', 'Con esa cantidad el corcho salta: hace falta un frasco que aguante.', 'El frasco aguanta la presión, no deja salir gas y no se infla: la balanza marca lo mismo.', ['abierto', 'globo', 'tapon']],
  tapon: ['abierto', 'Con tan poco gas, el corcho aguanta.', 'Se junta poco gas, el corcho aguanta y no sale nada: la balanza marca lo mismo.', ['abierto', 'globo']],
  apretado: ['empuje', 'Un globo sin inflar no ocupa lugar en el aire.', 'Al apretarlo, el gas vuelve al matraz: no sale nada y el aire ya no empuja.', ['abierto', 'globo']],
};
const M2 = BB('matraz-2', 2, IB[1], 'd', 'eh', 'Que para poner a prueba la ley hay que elegir un montaje del que no salga nada.', {
  gente: 7, filas: [[3, 'valvula'], [1, 'tapon'], [2, 'apretado'], [4.5, 'valvula'], [0.5, 'tapon'], [2.5, 'valvula'], [3.5, 'apretado']],
  de: (bicarbonato, sirve) => ({ sirve, error: SIRVE[sirve][0], ver: { cierre: sirve === 'apretado' ? 'globo' : sirve, apretado: sirve === 'apretado', bicarbonato, vinagre: 80 } }),
  enunciado: (v, modo) => `${v.quien}, quiere que ${g1(v.ver.bicarbonato)} g de bicarbonato reaccionen y la balanza marque lo mismo al final. ${modo === 'elegir' ? '¿Qué montaje le sirve?' : '¿Cómo lo logra?'}`,
  tarea: (v) => `Ponga ${g1(v.ver.bicarbonato)} g de bicarbonato y 80 g de vinagre, y logre que la balanza no cambie.`,
  opciones: (v) => [CON[v.sirve][0], ...SIRVE[v.sirve][3].map((k) => CON[k])],
  solucion: enMesa, revisar: (r, v) => mesa(r, v) || (Math.abs(r.e.medidas.masa - r.e.inicial) < 0.005 ? 'bien' : LO_DE[r.e.error]), trampas: DEL_MATRAZ,
  pistas: (v) => ['Descarte los montajes que dejan salir el gas.', 'De los que quedan, piense si el aire lo empuja o si aguanta la presión.', SIRVE[v.sirve][1]],
  porque: (v) => SIRVE[v.sirve][2],
});
const PASE = 'Divida los gramos por 84 y multiplique por 44.';
const M3 = BB('matraz-3', 3, IB[2], 'j', 'sx', 'Que lo que baja la balanza es justo la masa del CO₂ que se formó.', {
  lleva: 'estequiometria-proporciones', unidad: 'g', gente: 0, filas: [5, 4, 3, 2.5, 3.5, 4.5, 2],
  de(b) { const ver = { cierre: 'abierto', bicarbonato: b, vinagre: 120 }; return { b, ver, g: matrazCon(ver).afuera, error: 'abierto' }; },
  enunciado: (v) => `${v.quien}, echa ${g1(v.b)} g de bicarbonato en un matraz abierto con vinagre de sobra. ¿Cuántos gramos baja la balanza?`,
  explica: 'Explique por qué baja y por qué eso no contradice la ley de conservación.',
  pauta: (v) => ['salió un gas, dibujado como niebla, que cayó por el borde de la mesa.', `la balanza bajó ${g1(v.g)} g, lo mismo que pesa el CO₂.`, 'los átomos de carbono y oxígeno del CO₂ quedaron fuera; el total no cambió.'],
  solucion: (v) => g1(v.g),
  revisar: (r, v) => numero(r, v.g, [{ valor: v.b, id: 'todo' }, { valor: v.b / 84.006, id: 'en-mol' }, { valor: (v.b * 84.006) / 44.009, id: 'al-reves' }], 0.051),
  trampas: [
    ['todo', 'No se va todo', 'Esa es la masa del bicarbonato. Solo una parte de sus átomos sale como CO₂.', 'Mire qué queda en el matraz: agua y acetato de sodio.'],
    ['en-mol', 'Eso son mol', 'Calculó los mol de bicarbonato. Falta pasar a gramos de CO₂.', 'Multiplique los mol por 44 g/mol.', 'estequiometria-molar'],
    ['al-reves', 'La razón está al revés', 'Multiplicó por 84 y dividió por 44: el CO₂ no puede pesar más que el bicarbonato.', PASE, 'estequiometria-proporciones'],
    ...cifras('1,5', 'Con esos gramos de bicarbonato se forma más CO₂.', 'Con esos gramos de bicarbonato se forma menos CO₂.', PASE, 'estequiometria-proporciones'),
  ],
  pistas: (v) => ['Por cada NaHCO₃ que reacciona sale un CO₂.', 'Procedimiento: gramos de bicarbonato ÷ 84 = mol. Mol × 44 = gramos de CO₂.', `${g1(v.b)} ÷ 84 = ${cifra(v.b / 84.006, 4)} mol.`],
  porque: (v) => `${g1(v.b)} g de bicarbonato son ${cifra(v.b / 84.006, 4)} mol, y dan los mismos mol de CO₂: ${g2(v.g)} g que salen del matraz.`,
});
export const MATRAZ = [M1, M2, M3];

/* ---------- D2 · El globo que deja de crecer (OA 20: Unidad 4, página 396) ---------- */
const SG = 'estequiometria-limitante', DD = escenario(SG, '1m-20');
const IG = [
  ['Analizan reacciones químicas conocidas en industria y ambiente (por ejemplo, lluvia ácida y formación de amoníaco) desde las leyes ponderales y cálculos estequiométricos.', 396],
  ['Relacionan el mol como unidad de cantidad de sustancia con otras unidades estequiométricas equivalentes.', 396],
  ['Representan reacciones químicas en una ecuación de reactantes y productos de acuerdo a la ley de conservación de la materia.', 396],
];
const ACIDO5 = (ml) => ml * 0.05, L = (g) => botella(g).litros, QB = g1(QUIEBRE);
const G1 = DD('globos-1', 1, IG[0], 'c', 'eh', 'Que el globo crece con el bicarbonato solo mientras quede ácido.', {
  gente: 14, filas: [[1, 2], [4, 5], [2, 4], [3.5, 5], [1.5, 3], [4, 4.5], [2.5, 3.5]],
  de(a, b) { const iguales = L(b) - L(a) < 0.005; return { a, b, iguales, ver: { gramos: [a, b] }, error: iguales ? 'mas-es-mas' : null }; },
  enunciado: (v) => `${v.quien}, prepara dos botellas con 50 mL de vinagre: una con ${g1(v.a)} g de bicarbonato y otra con ${g1(v.b)} g. ¿Cuál globo queda más grande?`,
  tarea: (v) => `Prepare una botella con ${g1(v.a)} g y otra con ${g1(v.b)} g, vuélquelas y mida los globos.`,
  opciones: (v) => [[`El de ${g1(v.a)} g`, 'al-reves'], [`El de ${g1(v.b)} g`, v.iguales ? 'mas-es-mas' : 'bien'], ['Quedan iguales', v.iguales ? 'bien' : 'aun-crece']],
  solucion: (v) => ({ botellas: v.ver.gramos.map((g) => ({ g, hecha: true })) }),
  revisar(r, v) { const B = (r && r.botellas) || [], hay = v.ver.gramos.map((g) => B.find((b) => b.g === g)); return hay.some((b) => !b) ? 'otros-gramos' : hay.some((b) => !b.hecha) ? 'sin-volcar' : 'bien'; },
  trampas: [
    ['mas-es-mas', 'Más no siempre da más', 'Desde cierta cantidad ya no queda ácido: el bicarbonato de más no forma gas.', 'Busque el polvo blanco en el fondo de la botella.'],
    ['aun-crece', 'Todavía queda ácido', 'Con esas cantidades sobra ácido: con más bicarbonato se forma más gas.', 'Mida el volumen de los dos globos.'],
    ['al-reves', 'Con menos no sale más', 'Menos bicarbonato nunca forma más gas con el mismo vinagre.', 'Vuelque las dos botellas y compare.'],
    ['otros-gramos', 'Faltan esas cantidades', 'Todavía no hay una botella con cada una de esas cantidades.', 'Elija una botella y ajuste sus gramos con − y +.'],
    ['sin-volcar', 'Falta volcar', 'Las cantidades están bien, pero no se han volcado las dos.', 'Elija cada botella y apriete «Volcar».'],
  ],
  senal: 'Señal: si queda polvo blanco en el fondo, se acabó el ácido.',
  pistas: ['El gas sale de los dos reactivos, no solo del bicarbonato.', 'Las botellas tienen la misma cantidad de ácido.', `Hasta ${QB} g el globo crece; después ya no.`],
  porque: (v) => `Miden ${g2(L(v.a))} L y ${g2(L(v.b))} L. ${v.iguales ? 'En las dos se acabó el ácido: se forma el mismo gas.' : 'Todavía quedaba ácido, así que más bicarbonato formó más gas.'}`,
});
const G2 = DD('globos-2', 2, IG[1], 'h', 'hes', 'Que el quiebre del gráfico dice cuándo se acaba el ácido.', {
  unidad: 'g', gente: 0, filas: [[100, 2], [25, 5], [75, 3], [150, 4.5], [200, 1.5], [40, 4], [120, 2.5]],
  de: (ml, g) => ({ ml, g, c: (QUIEBRE * ml) / 50, b: botella(g), ver: { gramos: [g, QUIEBRE] }, error: null }),
  enunciado: (v, modo) => `${v.quien}, ${modo === 'hacer' ? 'no quiere que sobre ácido ni bicarbonato. ¿En cuántos gramos deja de crecer el globo?' : modo === 'elegir' ? `vuelca ${g1(v.g)} g de bicarbonato en 50 mL de vinagre. ¿Qué sobra al final?` : `usa ${v.ml} mL del mismo vinagre. ¿Desde cuántos gramos de bicarbonato el globo ya no crece?`}`,
  tarea: 'Ajuste los gramos de una botella, marque en «Predigo que sobra» lo que espera y vuélquela.',
  opciones: ({ b }) => [['Bicarbonato', b.estado === 'bicarbonato' ? 'bien' : 'cambiado'], ['Ácido acético', b.estado === 'acido' ? 'bien' : 'cambiado'], ['Nada: se acaban los dos', 'los-dos']],
  solucion: (v, modo) => (modo === 'escribir' ? cifra(v.c, 2) : { botellas: [{ g: QUIEBRE, hecha: true, predijo: 'justo' }], activa: 0 }),
  revisar(r, v, modo) {
    if (modo === 'hacer') { const b = r && r.botellas && r.botellas[r.activa]; return !b || !b.hecha ? 'sin-volcar' : b.g < QUIEBRE ? 'corto' : b.g > QUIEBRE ? 'pasado' : b.predijo ? 'bien' : 'sin-predecir'; }
    return numero(r, v.c, [{ valor: QUIEBRE, id: 'el-de-siempre' }, { valor: ACIDO5(v.ml), id: 'gramo-a-gramo' }], undefined, 'corto', 'pasado');
  },
  trampas: [
    ['los-dos', 'No se acaban los dos', 'Solo se acaban juntos con la cantidad justa. En las demás, uno sobra.', 'Toque en la lupa una partícula con aro.'],
    ['cambiado', 'Sobra el otro', `Con menos de ${QB} g sobra ácido; con más, sobra bicarbonato.`, 'Compare con la cantidad donde el gráfico se quiebra.'],
    ['corto', 'Todavía crece', 'Con esos gramos aún sobra ácido: el globo puede crecer más.', 'Suba de a medio gramo y mire el gráfico.'],
    ['pasado', 'Ya se pasó', 'Con esos gramos ya queda bicarbonato sin reaccionar.', 'Baje de a medio gramo hasta que no quede polvo.'],
    ['sin-volcar', 'Falta volcar', 'La botella elegida todavía no reacciona.', 'Apriete «Volcar» y espere a que el globo se infle.'],
    ['sin-predecir', 'Falta su predicción', 'Esa es la cantidad justa, pero no marcó antes qué iba a sobrar.', 'Vuelva al principio con ↺, marque «Predigo que sobra» y vuelque otra vez.'],
    ['el-de-siempre', 'Es para 50 mL', 'Esos gramos valen para 50 mL de vinagre. Aquí hay otra cantidad.', 'Si hay el doble de vinagre, hace falta el doble de bicarbonato.', 'estequiometria-proporciones'],
    ['gramo-a-gramo', 'No es gramo a gramo', 'Igualó los gramos de bicarbonato con los de ácido, pero sus partículas no pesan lo mismo.', 'Compare moles, no gramos.', 'estequiometria-molar'],
    cifras('3,5')[2],
  ],
  pistas: (v) => ['Mida varias botellas y busque dónde el gráfico deja de subir.', `Con 50 mL de vinagre, el quiebre está en ${QB} g.`, `La cantidad justa crece igual que el vinagre: ${v.ml} mL son ${cifra(v.ml / 50, 1)} veces 50 mL.`],
  porque: (v) => `Con 50 mL el quiebre está en ${QB} g: ahí no sobra casi nada. Con ${g1(v.g)} g ${v.b.estado === 'acido' ? 'sobra ácido' : 'sobra bicarbonato'}, y con ${v.ml} mL harían falta ${g2(v.c)} g.`,
});
const MOLAR = 'Divida cada masa por su masa molar: 84 y 60 g/mol.';
const G3 = DD('globos-3', 3, IG[2], 'j', 'sex', 'Que el reactivo que se acaba primero decide cuánto producto se forma.', {
  unidad: 'g', gente: 7, filas: [[4.2, 2.4], [2.1, 2.4], [5, 3], [3, 3], [1.7, 0.9], [6.3, 5.4], [8.4, 4.8]],
  de(b, a) { const e = botella(b, a), acido = e.estado === 'bicarbonato'; return { b, a, e, acido, limita: acido ? 'ácido' : 'bicarbonato', sobra: acido ? 'bicarbonato' : 'ácido', ver: { gramos: [acido ? 5 : 2] }, error: 'se-acabaron' }; },
  enunciado: (v, modo) => `${v.quien}, mezcla ${g1(v.b)} g de bicarbonato con ${g1(v.a)} g de ácido acético. ${modo === 'elegir' ? '¿Cuál se acaba primero?' : '¿Cuántos gramos de CO₂ se forman?'}`,
  opciones: (v) => [['El ácido acético', v.acido ? 'bien' : 'por-gramos'], ['El bicarbonato', v.acido ? 'por-gramos' : 'bien'], ['Se acaban los dos', 'los-dos']],
  explica: 'Explique cuál limita, cuál sobra y cómo lo supo.',
  pauta: (v) => [`${v.acido ? 'quedó polvo blanco en el fondo' : 'no quedó polvo en el fondo'} y el globo dejó de crecer.`, `se forman ${g2(v.e.co2)} g de CO₂ y sobran ${g1(v.e.sobra.g)} g de ${v.sobra}.`, `reaccionan una con una; hay menos de ${v.limita}, así que ese limita.`],
  solucion: (v, modo) => (modo === 'elegir' ? 'bien' : g2(v.e.co2)),
  revisar: (r, v) => numero(r, v.e.co2, [{ valor: (v.acido ? v.b / 84.006 : v.a / 60.052) * 44.009, id: 'del-que-sobra' }, { valor: v.b + v.a, id: 'suma' }, { valor: v.e.co2 / 44.009, id: 'en-mol' }], 0.012),
  trampas: [
    ['por-gramos', 'Compare moles', 'Los gramos engañan: una partícula de bicarbonato pesa más que una de ácido.', MOLAR, 'estequiometria-molar'],
    ['los-dos', 'Uno sobra', 'Al pasar a moles no dan lo mismo: uno se acaba y el otro queda sin reaccionar.', MOLAR],
    ['del-que-sobra', 'Usó el que sobra', 'Calculó con el reactivo que sobra. Ese no llega a reaccionar entero.', 'Calcule con el que da menos moles.'],
    ['suma', 'Sumó los reactivos', 'Sumó las dos masas, pero también se forman agua y acetato de sodio, y algo sobra.', 'Pase a moles y multiplique por 44 g/mol.', 'conservacion-abierto'],
    ['en-mol', 'Eso son mol', 'Encontró los mol de CO₂. Falta pasarlos a gramos.', 'Multiplique por 44 g/mol.', 'estequiometria-molar'],
    ...cifras('1,25', 'Con esas masas se forma más CO₂.', 'Con esas masas se forma menos CO₂.', 'Tome los moles del que limita y multiplique por 44.'),
  ],
  pistas: (v) => ['Reaccionan una partícula con una: compare moles.', `Bicarbonato: ${g1(v.b)} ÷ 84 = ${cifra(v.b / 84.006, 3)} mol. Ácido: ${g1(v.a)} ÷ 60 = ${cifra(v.a / 60.052, 3)} mol.`, 'El menor de esos dos números, por 44, da los gramos de CO₂.'],
  porque: (v) => `Limita el ${v.limita}, que da menos moles (${cifra(v.e.co2 / 44.009, 3)}). Por 44 g/mol son ${g2(v.e.co2)} g de CO₂, y sobran ${g1(v.e.sobra.g)} g de ${v.sobra}.`,
});
export const GLOBOS = [G1, G2, G3];

/* ---------- C1 · La mesa de equilibrio de cargas (OA 19: Unidad 3, página 382) ---------- */
const SF = 'nomenclatura-fabrica', CC = escenario(SF, '1m-19');
const IC = [
  ['Identifican características químicas de los elementos que explican sus posibles combinaciones y denominación.', 382],
  ['Aplican el modelo de nomenclatura en compuestos binarios y ternarios teniendo presente las fuerzas que interactúan en el interior de cada molécula.', 382],
  ['Definen el uso de las nomenclaturas inorgánicas (IUPAC y Stock) como modelo de caracterización de moléculas.', 382],
];
// cada variante es una pareja de iones: todo lo demás sale de la mesa
const pareja = (cat, an) => { const [nC, nA] = proporcion(ionCation(cat), ionAnion(an)), e = mesaDe(cat, an, nC, nA), f = e.simbolos.formula; return { cat, an, nC, nA, f, e, tx: bajar(f), c: e.cat.tx, a: e.an.tx, mal: bajar(f.replace(/[()]/g, '')), ver: { cat, an, nC, nA } }; };
// lo que hay sobre la mesa: ¿es esa pareja y quedó neutra?
const enLaMesa = (r, v, otra = 'otros-iones') => {
  if (!r || r.an !== v.an || r.cat !== v.cat) return r && r.an === v.an && ionCation(r.cat).s === ionCation(v.cat).s ? otra : 'otros-iones';
  const e = mesaDe(r.cat, r.an, r.nC, r.nA); return e.lista ? 'bien' : !r.nC || !r.nA ? 'falta-un-ion' : e.error === 'sin-simplificar' ? 'sin-simplificar' : 'carga-sin-sumar';
};
const bloque = (v) => { const [ion, otro] = v.e.an.poli && v.nA > 1 || !v.e.cat.poli ? [v.e.an, v.e.cat] : [v.e.cat, v.e.an]; return { ion, otro, primero: { O: 'oxígeno', N: 'nitrógeno', S: 'azufre', C: 'carbono' }[ion.s === 'NH4' ? 'N' : ion.X || 'O'] }; };
const DE_LA_MESA = [
  ['otros-iones', 'Son otros iones', (v) => `Aquí hacen falta ${v.c} y ${v.a}.`, 'Elija los dos iones en las bandejas.'],
  ['falta-un-ion', 'Falta un lado', 'Los iones de un solo signo se repelen: hacen falta de los dos.', 'Agregue iones en la bandeja vacía.'],
  ['carga-sin-sumar', 'La carga no suma 0', (v) => `Con esa cantidad, ${v.c} y ${v.a} no suman 0: la mesa queda inclinada.`, 'Cuente los bloques rojos y los azules: tienen que ser iguales.'],
  ['sin-simplificar', 'Se puede con menos', 'La carga suma 0, pero la fórmula usa los números más chicos.', 'Divida los dos números por el mismo valor.'],
  ['parentesis-de-mas', 'Ese paréntesis sobra', 'El paréntesis solo hace falta cuando un ion de varios átomos va dos veces o más.', 'Mire el marco: con un solo bloque se borra.'],
];
const C1 = CC('mesa-1', 1, IC[0], 'i', 'he', 'Que dos iones forman un compuesto cuando sus cargas suman 0.', {
  gente: 0, filas: [['Na1', 'Cl'], ['Na1', 'OH'], ['Ca2', 'CO3'], ['Na1', 'NO3'], ['Cu2', 'SO4'], ['NH4', 'Cl'], ['Ca2', 'O'], ['Cd2', 'S']], de: pareja,
  enunciado: (v, modo) => `${v.quien}, tiene ${v.c} y ${v.a}. ${modo === 'elegir' ? '¿Qué fórmula forman?' : '¿Cuántos de cada uno nivelan la mesa?'}`,
  tarea: (v) => `Ponga ${v.c} y ${v.a} hasta que la mesa quede nivelada.`,
  opciones(v) {
    const { cat, an } = v.e, p = (i, n) => (i.poli ? `(${bajar(i.s === 'NH4' ? 'NH4' : Object.entries(i.conteo).map(([s, c]) => s + (c > 1 ? c : '')).join(''))})${bajar(n)}` : `${i.s}${bajar(n)}`), s = (i) => p(i, '').replace(/[()]/g, '');
    return [v.tx, [`${s(cat)}${p(an, 2)}`, 'carga-sin-sumar'], cat.carga > 1 ? [`${p(cat, 2)}${p(an, 2)}`, 'sin-simplificar'] : [`${p(cat, 2)}${s(an)}`, 'carga-sin-sumar'], ...(an.poli ? [[`${s(cat)}${p(an, '')}`, 'parentesis-de-mas']] : [])];
  },
  solucion: (v) => v.ver, revisar: (r, v) => enLaMesa(r, v), trampas: DE_LA_MESA,
  senal: 'Señal: cada bloque es una carga. La mesa se nivela con igual cantidad de los dos lados.',
  pistas: (v) => ['Mire el número y el signo que lleva cada ion.', 'Sume las cargas de los dos: si da 0, basta con uno de cada uno.', `${v.c} con ${v.a}: uno y uno.`],
  porque: (v) => `Un ${v.c} y un ${v.a} suman 0 y forman ${v.tx}.${v.e.an.poli || v.e.cat.poli ? ' Como hay un solo bloque de varios átomos, no lleva paréntesis.' : ''}`,
});
const C2 = CC('mesa-2', 2, IC[1], 'i', 'sh', 'Que el número de abajo dice cuántos iones hay, y que el paréntesis encierra al ion completo cuando se repite.', {
  gente: 8, letras: true, filas: [['Al3', 'O'], ['Ca2', 'OH'], ['Ca2', 'NO3'], ['Mg2', 'OH'], ['NH4', 'SO4'], ['Na1', 'CO3'], ['Al3', 'OH'], ['Mg2', 'Cl']], de: pareja,
  enunciado: (v, modo) => `${v.quien}, junta ${v.c} con ${v.a}. ${modo === 'hacer' ? '¿Cuántos de cada uno hacen falta?' : '¿Cómo se escribe la fórmula?'}`,
  tarea: (v) => `Nivele la mesa con ${v.c} y ${v.a}, usando los números más chicos.`,
  solucion: (v, modo) => (modo === 'escribir' ? v.f : v.ver), revisar: (r, v, modo) => (modo === 'escribir' ? leerEscrita(r, v.cat, v.an).id : enLaMesa(r, v)),
  trampas: [...DE_LA_MESA,
    ['sin-parentesis', 'Falta el paréntesis', (v) => { const b = bloque(v); return `Así escrito hay un solo ${b.primero}. ¿Cuántos ${b.ion.tx} necesita el ${b.otro.tx}?`; }, 'Encierre el ion completo en un paréntesis y deje el número afuera.'],
    ['ilegible', 'No se entiende la fórmula', 'Escriba los símbolos y los números, por ejemplo Ca(OH)2.', 'Primero va el ion positivo y después el negativo.'],
  ],
  pistas: (v) => ['Busque cuántos de cada uno hacen que la carga sume 0.', `Sirven ${v.nC} de ${v.c} y ${v.nA} de ${v.a}.`, v.f.includes('(') ? 'El ion de varios átomos se repite: va entre paréntesis.' : 'Aquí no se repite ningún ion de varios átomos: no lleva paréntesis.'],
  porque: (v) => `${v.nC} × ${v.c} con ${v.nA} × ${v.a} suman 0: ${v.tx}. ${v.f.includes('(') ? `El paréntesis encierra al ${bloque(v).ion.tx} completo.` : 'No lleva paréntesis.'}`,
});
const METAL = { Cu: 'cobre', Fe: 'hierro', Al: 'aluminio', Pb: 'plomo' };
const C3 = CC('mesa-3', 3, IC[2], 'j', 'shx', 'Que la carga del metal se puede calcular desde la fórmula.', {
  lleva: 'nomenclatura-estados', gente: 16, filas: [['Cu1', 'O'], ['Fe3', 'OH'], ['Al3', 'SO4'], ['Cu2', 'O'], ['Fe2', 'SO4'], ['Cu2', 'NO3'], ['Fe3', 'SO4'], ['Pb4', 'O']],
  de(cat, an) { const v = pareja(cat, an), s = v.e.cat.s; return { ...v, s, metal: METAL[s], q: v.e.cat.carga, qa: -v.e.an.carga }; },
  enunciado: (v, modo) => `${v.quien}, encuentra un frasco que dice ${v.tx}. ${modo === 'hacer' ? `¿Qué ion de ${v.metal} tiene?` : `¿Qué carga tiene cada ${v.s}?`}`,
  tarea: (v) => `Arme ${v.tx} en la mesa: elija bien el ion de ${v.metal}.`, explica: (v) => `Explique cómo se sabe la carga del ${v.metal} sin que la etiqueta la diga.`,
  pauta: (v) => [`la mesa queda nivelada con ${v.nC} de ${v.metal} y ${v.nA} de ${v.a}.`, `los ${v.a} suman −${v.qa * v.nA}, así que el ${v.metal} tiene que sumar +${v.qa * v.nA}.`, `esa carga se reparte entre ${v.nC === 1 ? 'un solo ion' : `${v.nC} iones`}: +${v.q} cada uno.`],
  solucion: (v, modo) => (modo === 'escribir' ? `+${v.q}` : v.ver),
  revisar: (r, v, modo) => (modo === 'hacer' ? enLaMesa(r, v, 'otra-carga') : numero(String(r).replace(/[+⁺]/g, ''), v.q, [{ valor: v.nC, id: 'cuenta-iones' }, { valor: v.qa * v.nA, id: 'carga-total' }, { valor: v.nA, id: 'cuenta-iones' }].filter((x) => x.valor !== v.q))),
  trampas: [...DE_LA_MESA.slice(0, 4),
    ['otra-carga', 'Es otro ion de ese metal', (v) => `Con ese ion de ${v.metal} se forma otra fórmula, no ${v.tx}.`, 'Algunos metales tienen más de una carga: pruebe con la otra.'],
    ['cuenta-iones', 'Ese número cuenta iones', 'El número de abajo dice cuántos iones hay, no cuánta carga tienen.', 'Sume primero la carga de los aniones.'],
    ['carga-total', 'Esa es la carga de todos', 'Calculó la carga total. Falta repartirla entre los iones del metal.', 'Divida por el número que va debajo del metal.'],
    ...cifras('+2', 'Cada ion del metal tiene más carga que esa.', 'Cada ion del metal tiene menos carga que esa.', 'La carga del metal tiene que igualar a la de los aniones.'),
  ],
  pistas: (v) => [`Cada ${v.a} tiene carga −${v.qa}.`, 'Procedimiento: carga del anión × cuántos hay. Después divida por cuántos iones de metal hay.', `${v.nA} × (−${v.qa}) = −${v.qa * v.nA}, y hay ${v.nC} de ${v.metal}.`],
  porque: (v) => `${v.nA} × (−${v.qa}) = −${v.qa * v.nA}. Para llegar a 0, ${v.nC === 1 ? 'el' : `los ${v.nC} de`} ${v.metal} ${v.nC === 1 ? 'aporta' : 'aportan'} +${v.qa * v.nA}: +${v.q} cada uno.`,
});
export const MESA = [C1, C2, C3];

/* ---------- C2 · La caja de pigmentos ---------- */
const SIMBOLO = { Cd: 'cadmio', S: 'azufre', Fe: 'hierro', O: 'oxígeno', Mn: 'manganeso', Ca: 'calcio', C: 'carbono', Cu: 'cobre' };
const hechoDe = (f) => Object.keys(eoDe(f)).map((s) => SIMBOLO[s]).join(', ').replace(/, ([^,]+)$/, ' y $1');
const SP = 'nomenclatura-pigmentos', PP = escenario(SP, '1m-19');
const IP = [
  ['Interpretan características de los compuestos binarios y ternarios mediante sus propiedades fisicoquímicas.', 382],
  IC[2], IC[1],
];
const otroPolvo = (r, v) => (r.pig === v.pig ? (r.pintado ? 'bien' : 'sin-pintar') : v.p.f.endsWith('O') || /^(Fe2O3|MnO2)$/.test(v.p.f) ? (['fe2o3', 'mno2', 'cu2o'].includes(r.pig) ? 'otro-oxido' : 'otro-polvo') : 'otro-polvo');
const P1 = PP('pigmentos-1', 1, IP[0], 'i', 'he', 'Que cada compuesto tiene un color propio, y que su fórmula permite reconocerlo.', {
  gente: 3, filas: [['cds', 0], ['fe2o3', 1], ['mno2', 0], ['caco3', 1], ['cu2o', 0], ['mno2', 1], ['cds', 1], ['cu2o', 1]],
  de: (pig, porFormula) => { const p = pigmento(pig); return { pig, p, porFormula, ver: { pig } }; },
  enunciado: (v, modo) => (modo === 'hacer' ? `${v.quien}, tiene una lista que pide ${v.porFormula ? v.p.r.c.nombres.stock : `un polvo de color ${v.p.color}`}. ¿Qué polvo de la caja es?` : `${v.quien}, ${v.porFormula ? `lee ${txFormula(v.p.f)} en un frasco. ¿De qué color es ese polvo?` : `busca el polvo de color ${v.p.color}. ¿Qué fórmula tiene?`}`),
  tarea: 'Elija el polvo y prepare la pintura hasta que quede en el cuadro.',
  opciones(v) { const q = (p) => (v.porFormula ? p.color : txFormula(p.f)), i = PIGMENTOS.indexOf(v.p); return [q(v.p), ...[1, 2, 3].map((k) => { const o = PIGMENTOS[(i + k) % 5]; return [q(o), otroPolvo({ pig: o.id }, v)]; })]; },
  solucion: (v) => ({ pig: v.pig, pintado: true }), revisar: (r, v) => (r && r.pig ? otroPolvo(r, v) : 'otro'),
  trampas: [
    ['otro-polvo', 'Es otro compuesto', (v) => `Aquí se busca el que tiene ${hechoDe(v.p.f)}.`, 'Compare los elementos del nombre con los símbolos de la fórmula.'],
    ['otro-oxido', 'También es un óxido, pero de otro metal', (v) => `Los óxidos tienen oxígeno con un metal. Aquí el metal es ${SIMBOLO[v.p.r.c.formula.match(/^[A-Z][a-z]?/)[0]]}.`, 'Mire el primer símbolo de la fórmula: es el metal.'],
    ['sin-pintar', 'El polvo es ese, falta pintar', 'Eligió bien. Ahora hay que molerlo, mezclarlo con aceite y pintar.', 'Apriete «Preparar pintura» y espere a que termine.'],
  ],
  senal: 'Señal: cada hueco de la caja tiene un polvo, y el botón muestra su fórmula.',
  pistas: (v) => ['Busque en la fórmula qué elementos tiene.', `Este polvo tiene ${hechoDe(v.p.f)}.`, `Es ${v.p.nombre}: pinta ${v.p.zona.toLowerCase()} del cuadro.`],
  porque: (v) => `${txFormula(v.p.f)} es ${v.p.r.c.nombres.stock}: un polvo de color ${v.p.color}.`,
});
// los nombres, en el sistema que se pide. El MnO₂ no tiene nombre tradicional con -oso o -ico
const SIS = { tradicional: 'tradicional', stock: 'de Stock', sistematica: 'sistemático' };
const P2 = PP('pigmentos-2', 2, IP[1], 'i', 'se', 'Que un mismo compuesto tiene un nombre en cada sistema, y que el número romano va solo si hace falta.', {
  gente: 11, letras: true, lleva: 'nomenclatura-nombres',
  filas: [['fe2o3', 'stock'], ['cu2o', 'sistematica'], ['mno2', 'stock'], ['caco3', 'tradicional'], ['cds', 'stock'], ['fe2o3', 'tradicional'], ['cu2o', 'stock'], ['mno2', 'sistematica'], ['fe2o3', 'sistematica'], ['cu2o', 'tradicional']],
  de: (pig, sis) => { const p = pigmento(pig); return { pig, p, sis, c: p.r.c, n: p.r.c.nombres[sis], ver: { pig } }; },
  enunciado: (v) => `${v.quien}, ordena una caja de pinturas y encuentra ${txFormula(v.p.f)}. ¿Cuál es su nombre ${SIS[v.sis]}?`,
  opciones(v) {
    const otros = ['tradicional', 'stock', 'sistematica'].map((s) => v.c.nombres[s]).filter((n) => n && n !== v.n), l = [...new Set(otros)].map((n) => [n, 'otro-sistema']);
    const mal = { fe2o3: ['óxido de hierro(II)', 'numero-mal'], cu2o: ['óxido de cobre(II)', 'numero-mal'], mno2: ['óxido de manganeso(II)', 'numero-mal'], caco3: ['carburo de calcio', 'otro-compuesto'], cds: ['sulfato de cadmio', 'otro-compuesto'] }[v.pig];
    return [v.n, mal, ...l, ...({ cds: [['sulfuro de cadmio(II)', 'numero-sobra']], mno2: [['óxido de magnesio', 'otro-compuesto']] }[v.pig] || [])].slice(0, 4);
  },
  solucion: (v) => v.n,
  revisar: (r, v) => ({ bien: 'bien', otroSistema: 'otro-sistema', numeroMal: 'numero-mal', faltaNumero: 'falta-numero', numeroSobra: 'numero-sobra', prefijoMal: 'prefijo-mal' }[revisarNombre(String(r), v.c, v.sis)] || (/[a-zñáéíóú]{4}/i.test(r) ? 'otro-compuesto' : 'ilegible')),
  trampas: [
    ['otro-sistema', 'Ese nombre es de otro sistema', (v) => `El nombre es de este compuesto, pero se pide el ${SIS[v.sis]}.`, 'Con -oso o -ico es tradicional; con número romano, de Stock; con di o tri, sistemático.'],
    ['numero-mal', 'El número romano es otro', 'El romano dice el estado de oxidación del metal, no cuántos átomos hay.', 'Cada oxígeno vale −2: calcule cuánto le toca a cada metal.', 'nomenclatura-estados'],
    ['falta-numero', 'Falta el número romano', 'Ese metal tiene más de un estado de oxidación: hay que decir cuál.', 'Escríbalo entre paréntesis y sin espacio, como en cobre(II).'],
    ['numero-sobra', 'Aquí el número sobra', 'Ese metal tiene un solo estado de oxidación: no se escribe.', 'El cadmio siempre es +2 y el calcio también.'],
    ['prefijo-mal', 'El prefijo no calza', 'Los prefijos dicen cuántos átomos hay de cada uno.', 'Cuente los números de abajo: 2 es di y 3 es tri.'],
    ['otro-compuesto', 'Ese nombre es de otra sustancia', (v) => `${txFormula(v.p.f)} tiene ${hechoDe(v.p.f)}.`, 'Diga primero el no metal, terminado en -uro u óxido, y después el metal.'],
    ['ilegible', 'No se entiende el nombre', 'Escriba el nombre completo, por ejemplo: óxido de cobre(II).', 'Empiece por «óxido de», «sulfuro de» o «carbonato de».'],
  ],
  pistas: (v) => ['Mire los elementos: el segundo de la fórmula se nombra primero.', { tradicional: 'Con un solo estado no lleva terminación. Con dos: -oso el menor, -ico el mayor.', stock: 'Calcule el estado del metal. Se escribe en romano solo si tiene más de uno.', sistematica: 'Cuente los átomos: di es 2 y tri es 3. Un solo metal no lleva prefijo.' }[v.sis], `En los otros sistemas se llama ${[...new Set(['tradicional', 'stock', 'sistematica'].map((s) => v.c.nombres[s]).filter((n) => n && n !== v.n))].join(' o ') || 'igual'}.`],
  porque: (v) => `${txFormula(v.p.f)} es ${v.n}. ${textoEO(v.p.f)}.`,
});
const P3 = PP('pigmentos-3', 3, IP[2], 'j', 'sx', 'Que el estado de oxidación se calcula desde la fórmula, aunque el nombre no lo diga.', {
  gente: 1, lleva: 'nomenclatura-estados', filas: [['MnO2', 'Mn'], ['Cu2O', 'Cu'], ['Fe2O3', 'Fe'], ['CaCO3', 'C'], ['CdSO4', 'S'], ['CdS', 'Cd']],
  de(f, el) { const { eo, n, resto } = cuentaEO(f, el), p = PIGMENTOS.find((x) => x.f === f); return { f, el, eo, n, resto: -resto, tx: txFormula(f), nombre: SIMBOLO[el], ver: p ? { pig: p.id } : { pig: 'cds', anios: 100 } }; },
  enunciado: (v) => `${v.quien}, lee ${v.tx} en la ficha de un cuadro. ¿Qué estado de oxidación tiene ${v.nombre === 'azufre' ? 'el azufre' : `el ${v.nombre}`}?`,
  explica: (v) => `Explique cómo se calcula el estado del ${v.nombre} en ${v.tx}.`,
  pauta: (v) => [`la lupa o la fórmula muestra ${v.n === 1 ? 'un solo átomo' : `${v.n} átomos`} de ${v.nombre}.`, `los demás elementos suman −${v.resto}: cada ${v.f === 'CdS' ? 'azufre vale −2' : 'oxígeno vale −2'}${/^C[ad].O/.test(v.f) ? ` y el ${v.f[1] === 'a' ? 'calcio' : 'cadmio'}, +2` : ''}.`, `el compuesto es neutro, así que al ${v.nombre} le toca +${v.eo}${v.n > 1 ? ' por átomo' : ''}.`],
  solucion: (v) => `+${v.eo}`,
  revisar: (r, v) => { const t = String(r).replace(/[⁺−–]/g, (c) => (c === '⁺' ? '+' : '-')); return /^\s*-\s*\d/.test(t) && +t.replace(/[^\d]/g, '') ? 'signo' : numero(t.replace('+', ''), v.eo, [{ valor: v.resto, id: 'suma-total' }, { valor: +(v.f.match(/(\d)$/) || [0, 1])[1], id: 'cuenta-atomos' }, { valor: 2, id: 'copia-oxigeno' }].filter((x) => x.valor !== v.eo)); },
  trampas: [
    ['signo', 'El signo es el contrario', 'El oxígeno y el azufre atraen más los electrones y llevan el signo menos.', 'Si el oxígeno es −2, el resto tiene que compensar con más.'],
    ['suma-total', 'Eso suman todos juntos', 'Calculó bien la suma. Falta repartirla entre los átomos que hay.', 'Divida por el número que va debajo de ese símbolo.'],
    ['cuenta-atomos', 'Ese número cuenta átomos', 'El número de abajo dice cuántos átomos hay, no su estado.', 'Multiplique: cada oxígeno vale −2.'],
    ['copia-oxigeno', 'El 2 es del oxígeno', 'Cada oxígeno vale −2, pero aquí la cuenta es distinta.', 'Sume todos los oxígenos antes de igualar a 0.'],
    ...cifras('+4', 'Con ese número el compuesto queda negativo.', 'Con ese número el compuesto queda positivo.', 'La suma de todos tiene que dar 0.'),
  ],
  pistas: (v) => ['En un compuesto neutro, todo suma 0.', v.f === 'CdS' ? 'El azufre vale −2 en este compuesto.' : 'Procedimiento: cada oxígeno vale −2. Multiplique por cuántos hay y busque lo que falta para 0.', `Los demás suman −${v.resto} y hay ${v.n} de ${v.nombre}.`],
  porque: (v) => `Los demás suman −${v.resto}. ${v.n > 1 ? `Repartido entre ${v.n}, a` : 'A'} cada ${v.nombre} le toca +${v.eo}.`,
});
export const PIGMENTO = [P1, P2, P3];

/** Por sección: los tres retos de cada escenario. Sus indicadores son los que esos retos miden */
const de = (retos, declara) => ({ retos, indicadores: declara.map(([t, p]) => ({ t, p })) });
/* ---------- B3 · Balanceo vivo (OA 17, página 346, y OA 18, página 366) ---------- */
const SR = 'reacciones', R17 = escenario(SR, '1m-17'), R18 = escenario(SR, '1m-18');
const escrita = (r, c) => ['r', 'p'].map((l) => r[l].map(([k], i) => `${c[l][i] > 1 ? `${c[l][i]} ` : ''}${tx(k)}`).join(' + ')).join(' → ');
const reac = (id) => { const r = reaccionDe(id), s = solucion(r); return { id, r, s, n: r.n.charAt(0).toLowerCase() + r.n.slice(1), bien: escrita(r, s), unos: escrita(r, { r: r.r.map(() => 1), p: r.p.map(() => 1) }), ver: { id } }; };
// lo que está armado en la barra: ¿es esa reacción, está balanceada y con los números más chicos?
const enLaBarra = (q, v) => { if (!q || q.id !== v.id) return 'otra-reaccion'; const n = v.r.r.length, c = { r: q.coef.slice(0, n), p: q.coef.slice(n) }; return !balanceada(v.r, c) ? (q.coef.every((x) => x === 1) ? 'sin-igualar' : 'a-medias') : veces(c) > 1 ? 'al-doble' : 'bien'; };
const DE_LA_BARRA = [
  ['otra-reaccion', 'Es otra reacción', (v) => `Aquí se pide la ${v.n}.`, 'Elija la reacción en la lista y abra «1 · Armar la ecuación».'],
  ['sin-igualar', 'Falta contar átomos', 'Con un 1 en cada sustancia, algún elemento no queda igual a los dos lados.', 'Mire las barras: la parte roja es lo que falta.'],
  ['a-medias', 'Queda uno sin igualar', 'Un elemento ya calza, pero otro no.', 'Después de cambiar un número, vuelva a contar los demás elementos.'],
  ['al-doble', 'Se puede con menos', 'Está balanceada, pero con todos los números multiplicados.', 'Divida todos los números por el mismo valor.'],
];
const E1 = R17('ecuacion-1', 1, IND.ecuacion, 'i', 'he', 'Que balancear es igualar átomos sin cambiar las sustancias.', {
  gente: 3, filas: [['agua', 'H₂ + O₂ → H₂O₂', '2 H₂ + O₂ → H₂O'], ['hcl', 'H₂ + Cl₂ → H₂Cl₂', 'H₂ + 2 Cl₂ → 2 HCl'], ['nacl', 'Na + Cl₂ → NaCl₂', 'Na + Cl₂ → 2 NaCl'], ['peroxido', 'H₂O₂ → H₂ + O₂', '2 H₂O₂ → H₂O + O₂'], ['metano', 'CH₄ + O₂ → CO₂ + H₄', 'CH₄ + 2 O₂ → CO₂ + H₂O'], ['amoniaco', 'N₂ + H₂ → N₂H₂', 'N₂ + 3 H₂ → NH₃']],
  de: (id, otra, medias) => ({ ...reac(id), otra, medias, error: 'subindice' }),
  enunciado: (v, modo) => `${v.quien}, escribe la ${v.n}. ${modo === 'elegir' ? '¿Cuál ecuación la representa bien?' : '¿Qué números hacen falta?'}`,
  tarea: (v) => `Elija «${v.r.n}» y cambie los números con + y − hasta balancearla.`,
  opciones: (v) => [v.bien, [v.unos, 'sin-igualar'], [v.otra, 'subindice'], [v.medias, 'a-medias']],
  solucion: (v) => ({ id: v.id, coef: [...v.s.r, ...v.s.p] }), revisar: enLaBarra,
  trampas: [...DE_LA_BARRA, ['subindice', 'Cambió la sustancia', 'Ahí cambió una fórmula. Con otro número abajo es otra sustancia, aunque la cuenta calce.', 'Toque una fórmula en la barra y mire en qué se transforma.', 'nomenclatura-casa']],
  senal: 'Señal: el número de adelante dice cuántas moléculas hay; el de abajo, cuántos átomos tiene cada una.',
  pistas: (v) => ['Cuente cada elemento a los dos lados de la flecha.', 'Cambie solo los números de adelante.', `Queda ${v.bien}.`],
  porque: (v) => `En ${v.bien} hay los mismos átomos a los dos lados, y las sustancias siguen siendo las mismas.`,
});
const E2 = R18('ecuacion-2', 2, IB[0], 'h', 'sh', 'Que para igualar un elemento a veces hay que cambiar números a los dos lados.', {
  gente: 9, filas: [['hierro', 'r', 1], ['hierro', 'r', 0], ['amoniaco', 'r', 1], ['propano', 'r', 1], ['propano', 'p', 1], ['metano', 'r', 1], ['fotosintesis', 'r', 0]],
  de(id, lado, i) { const q = reac(id), k = q.r[lado][i][0]; return { ...q, k, f: tx(k), c: q.s[lado][i], otros: [...q.s.r, ...q.s.p], error: 'sin-balancear' }; },
  enunciado: (v, modo) => `${v.quien}, balancea ${v.unos}. ${modo === 'hacer' ? '¿Qué números faltan?' : `¿Qué número entero va delante de ${v.f}?`}`,
  tarea: (v) => `Elija «${v.r.n}» y balancéela con los números más chicos.`, unidad: '',
  solucion: (v, modo) => (modo === 'escribir' ? String(v.c) : { id: v.id, coef: v.otros }),
  revisar: (r, v, modo) => (modo === 'hacer' ? enLaBarra(r, v) : numero(r, v.c, [{ valor: 1, id: 'sin-igualar' }, ...v.otros.map((n) => ({ valor: n, id: 'otro-numero' })), { valor: 2 * v.c, id: 'al-doble' }].filter((x) => x.valor !== v.c))),
  trampas: [...DE_LA_BARRA, ['otro-numero', 'Ese va en otra', (v) => `Ese número va delante de otra sustancia, no de ${v.f}.`, 'Escriba la ecuación completa y cuente de nuevo.'], ...cifras(2, 'Con ese número faltan átomos a ese lado.', 'Con ese número sobran átomos a ese lado.', 'Cuente cada elemento en «Conteo de átomos».')],
  pistas: (v) => ['Empiece por el elemento que está en una sola sustancia a cada lado.', 'Deje para el final la sustancia hecha de un solo elemento, como el O₂.', `La ecuación queda ${v.bien}.`],
  porque: (v) => `Con ${v.bien} cada elemento tiene los mismos átomos a los dos lados, y por eso la masa no cambia.`,
});
const E3 = R18('ecuacion-3', 3, IB[1], 'j', 'sx', 'Que la ecuación sirve para cualquier cantidad, y que medio O₂ se evita duplicando.', {
  unidad: 'moléculas', gente: 15, filas: [['butano', 2], ['propano', 2], ['butano', 4], ['propano', 3], ['butano', 6], ['propano', 4], ['butano', 8]],
  de(id, m) { const q = reac(id), a = atomosEn(q.r.r[0][0]), o = a.C + a.H / 4; return { ...q, m, f: tx(q.r.r[0][0]), C: a.C, H: a.H, o, c: o * m, error: 'sin-balancear' }; },
  enunciado: (v) => `${v.quien}, calcula el aire de un calefón. Se queman por completo ${v.m} moléculas de ${v.n.split('del ')[1]} (${v.f}). ¿Cuántas moléculas de O₂ hacen falta?`,
  explica: 'Explique cómo contó el oxígeno y cómo evitó escribir media molécula.',
  pauta: (v) => [`con el oxígeno justo no queda ${v.f} ni O₂ sin usar.`, `salen ${v.C * v.m} de CO₂ y ${(v.H / 2) * v.m} de H₂O: ${2 * v.c} átomos de oxígeno, igual que en ${v.c} O₂.`, `cada ${v.f} necesita ${cifra(v.o, v.o % 1 ? 1 : 0)} O₂.${v.o % 1 ? ' Como no hay media molécula, se duplica: 2 con 13.' : ' Los átomos solo cambian de compañero.'}`],
  solucion: (v) => String(v.c),
  revisar: (r, v) => numero(r, v.c, [{ valor: v.s.r[1], id: 'la-receta' }, { valor: v.o, id: 'por-una' }, { valor: 2 * v.c, id: 'cuenta-atomos' }, { valor: v.C * v.m, id: 'sin-agua' }, { valor: v.m, id: 'uno-a-uno' }].filter((x) => x.valor !== v.c)),
  trampas: [
    ['la-receta', 'Es para otra cantidad', (v) => `Ese es el número de la ecuación, que es para ${v.s.r[0]} de ${v.f}.`, 'Multiplique la ecuación completa.', 'estequiometria-proporciones'],
    ['por-una', 'Eso es para una sola', (v) => `Eso necesita una molécula de ${v.f}.`, 'Multiplique por las que se queman.', 'estequiometria-proporciones'],
    ['cuenta-atomos', 'Contó átomos', 'Esos son los átomos de oxígeno. Cada O₂ lleva dos.', 'Divida por 2.'],
    ['sin-agua', 'Falta el oxígeno del agua', 'Contó solo el oxígeno que se va en el CO₂.', 'Sume también un átomo por cada H₂O.'],
    ['uno-a-uno', 'No es una con una', 'Cada molécula de gas necesita varias de O₂.', 'Mire el número que va delante del O₂.'],
    ...cifras(10, 'Con esas faltaría oxígeno.', 'Con esas sobraría oxígeno.', 'Cuente el oxígeno del CO₂ y el del agua.'),
  ],
  pistas: (v) => [`Primero los carbonos: cada ${v.f} da ${v.C} CO₂. Después los hidrógenos: da ${v.H / 2} H₂O.`, `Por cada ${v.f} salen ${2 * v.o} átomos de oxígeno: son ${cifra(v.o, v.o % 1 ? 1 : 0)} moléculas de O₂.`, `Multiplique por ${v.m}.`],
  porque: (v) => `Cada ${v.f} usa ${cifra(v.o, v.o % 1 ? 1 : 0)} O₂, y ${v.m} usan ${v.c}. La ecuación ${v.bien} dice lo mismo con números enteros.`,
});
export const ECUACIONES = [E1, E2, E3];

/* ---------- D4 · Fábrica de agua y amoníaco (OA 20, página 396) ---------- */
const SX = 'estequiometria-proporciones', D4 = escenario(SX, '1m-20'), fX = (id, i) => txFormula(FABRICA[id].f[i]), GASES = { N2: 'nitrógeno', H2: 'hidrógeno', O2: 'oxígeno' }, gasX = (id, i) => GASES[FABRICA[id].f[i]], QUE_X = { amoniaco: 'amoníaco', agua: 'agua' };
const X1 = D4('reactor-1', 1, IG[2], 'c', 'eh', 'Que los coeficientes dicen cuánto poner de cada uno para que no sobre nada.', {
  gente: 21, filas: [['amoniaco', 0, 2], ['amoniaco', 1, 3], ['agua', 1, 3], ['agua', 0, 4], ['amoniaco', 0, 5], ['agua', 1, 5], ['amoniaco', 1, 4]],
  de(id, i, n) { const { c } = FABRICA[id], ver = { id, a: c[0] * n, b: c[1] * n }; return { id, i, n, hay: c[i] * n, c: c[1 - i] * n, uno: c[1 - i], f: fX(id, i), g: fX(id, 1 - i), ver, error: 'mitad-y-mitad' }; },
  enunciado: (v) => `${v.quien}, fabrica ${QUE_X[v.id]} y ya puso ${v.hay} moléculas de ${v.f}. ¿Cuántas de ${v.g} faltan para que no sobre nada?`,
  tarea: (v) => `Elija «${FABRICA[v.id].n}», deje ${v.hay} ${v.f} y ajuste el otro gas.`,
  opciones: (v) => [[`${v.c} ${v.g}`, 'bien'], [`${v.hay} ${v.g}`, 'mitad-y-mitad'], [`${v.uno} ${v.g}`, 'la-receta']],
  solucion: (v) => v.ver,
  revisar(r, v) { if (!r || r.id !== v.id) return 'otra-fabrica'; const q = [r.a, r.b]; return q[v.i] !== v.hay ? 'otra-cantidad' : q[1 - v.i] === v.c ? 'bien' : q[1 - v.i] === v.hay ? 'mitad-y-mitad' : q[1 - v.i] < v.c ? 'falta' : 'pasa'; },
  trampas: [
    ['mitad-y-mitad', 'Mitad y mitad no es la receta', 'Puso lo mismo de cada uno, pero no reaccionan una con una.', 'Mire los números de la ecuación.'],
    ['la-receta', 'Eso es para una sola vez', (v) => `La ecuación usa ${v.uno} ${v.g}, pero aquí la reacción ocurre ${v.n} veces.`, 'Multiplique toda la ecuación.'],
    ['falta', 'Todavía falta', (v) => `Con eso sobra ${v.f}.`, 'Agregue del otro gas de a una receta.'],
    ['pasa', 'Se pasó', (v) => `Con eso sobra ${v.g}.`, 'Quite de ese gas hasta que no sobre.'],
    ['otra-fabrica', 'Es la otra fábrica', (v) => `Aquí se fabrica ${QUE_X[v.id]}.`, 'Cámbiela en «Fabricar».'],
    ['otra-cantidad', 'Cambió lo que ya estaba', (v) => `Tienen que entrar ${v.hay} ${v.f}.`, 'Vuelva a esa cantidad y mueva solo el otro gas.'],
  ],
  pistas: (v) => ['El número delante de cada fórmula dice cuántas reaccionan cada vez.', `La ecuación es ${ecuacionDe(v.id)}.`, `Con ${v.hay} ${v.f}, la reacción ocurre ${v.n} veces.`],
  porque: (v) => `La reacción ocurre ${v.n} veces y cada vez usa ${v.uno} ${v.g}: ${v.n} × ${v.uno} = ${v.c}.`,
});
const X2 = D4('reactor-2', 2, IG[0], 'h', 'es', 'Que sobra el gas que no encuentra con quién reaccionar.', {
  gente: 28, filas: [['amoniaco', 5, 9], ['agua', 10, 3], ['amoniaco', 2, 9], ['agua', 6, 5], ['amoniaco', 6, 12], ['agua', 12, 2], ['amoniaco', 2, 15]],
  de(id, a, b) { const e = fabricar(id, a, b), s = 1 - e.limita; return { id, a, b, e, s, c: e.sobra[s], f: fX(id, s), g: fX(id, e.limita), de: [a, b], ver: { id, a, b }, error: null }; },
  enunciado: (v, modo) => `${v.quien}, carga el reactor con ${v.a} moléculas de ${fX(v.id, 0)} y ${v.b} de ${fX(v.id, 1)} para fabricar ${QUE_X[v.id]}. ${modo === 'elegir' ? '¿Qué sobra al final?' : '¿Cuántas moléculas quedan sin reaccionar?'}`,
  opciones: (v) => [0, 1].map((i) => [`Sobra ${gasX(v.id, i)}`, i === v.s ? 'bien' : 'el-que-se-acaba']).concat([['No sobra nada', 'los-dos']]),
  solucion: (v, modo) => (modo === 'elegir' ? 'bien' : String(v.c)),
  revisar: (r, v) => numero(r, v.c, [{ valor: Math.abs(v.a - v.b), id: 'resta' }, { valor: v.e.final[2], id: 'producto' }, { valor: v.de[v.s], id: 'no-uso' }, { valor: 0, id: 'los-dos' }].filter((x) => x.valor !== v.c)),
  trampas: [
    ['el-que-se-acaba', 'Ese se acaba', (v) => `El ${v.g} alcanza para ${v.e.max} veces y el ${v.f}, para más.`, 'Vea para cuántas veces alcanza cada uno.'],
    ['los-dos', 'Uno sobra', 'Las cantidades no siguen la proporción de la ecuación.', 'Divida cada cantidad por su coeficiente.'],
    ['resta', 'No es una resta', 'Restó las dos cantidades, como si reaccionaran una con una.', 'Cuente primero cuántas veces ocurre la reacción.'],
    ['producto', 'Eso se formó', (v) => `Contó las moléculas de ${fX(v.id, 2)} que salen.`, 'Busque las que quedaron con aro.'],
    ['no-uso', 'Una parte sí reaccionó', (v) => `Había ${v.de[v.s]} ${v.f} al empezar, y varias se usaron.`, 'Descuente las que reaccionaron.'],
    ...cifras(2, 'Sobran más que esas.', 'Sobran menos que esas.', 'Arme esas cantidades en el reactor y cuente las que tienen aro.'),
  ],
  pistas: (v) => [`La ecuación es ${ecuacionDe(v.id)}.`, `El ${v.g} se acaba después de ${v.e.max} veces.`, `En ${v.e.max} veces se usan ${v.de[v.s] - v.c} ${v.f} de las ${v.de[v.s]}.`],
  porque: (v) => `El ${v.g} alcanza para ${v.e.max} veces. Se usan ${v.de[v.s] - v.c} ${v.f} y había ${v.de[v.s]}: sobran ${v.c}.`,
});
const gX = (n, f) => Math.round(masaDeMol(n, f)), MOLES = 'Divida cada masa por su masa molar y después por su coeficiente.';
const X3 = D4('reactor-3', 3, IG[1], 'j', 'sex', 'Que para saber cuál limita se pasa de gramos a mol, y la masa total no cambia.', {
  unidad: 'g', gente: 35, filas: [['amoniaco', 0.5, 3], ['agua', 3, 1], ['amoniaco', 2, 3], ['agua', 2, 2], ['amoniaco', 1, 6], ['agua', 1, 2], ['amoniaco', 1.5, 3]],
  de(id, m, n) {
    const { f, c } = FABRICA[id], x = [m / c[0], n / c[1]], L0 = x[0] < x[1] ? 0 : 1, van = x[L0], k = m % 1 || (id === 'agua' && m % 2) ? 2 : 1, gr = [gX(m, f[0]), gX(n, f[1])], sobran = [m, n][1 - L0] - van * c[1 - L0];
    return { id, m, n, gr, x, L0, c: gX(van * c[2], f[2]), mol: van * c[2], otro: gX(x[1 - L0] * c[2], f[2]), limita: gasX(id, L0), sobra: gasX(id, 1 - L0), gs: gX(sobran, f[1 - L0]), P: QUE_X[id], ver: { id, a: m * k, b: n * k }, error: null };
  },
  enunciado: (v, modo) => `${v.quien}, mezcla ${v.gr[0]} g de ${gasX(v.id, 0)} con ${v.gr[1]} g de ${gasX(v.id, 1)}. ${modo === 'elegir' ? '¿Cuál se acaba primero?' : `¿Cuántos gramos de ${v.P} se forman como máximo?`}`,
  opciones: (v) => [0, 1].map((i) => [`El ${gasX(v.id, i)}`, i === v.L0 ? 'bien' : 'por-gramos']).concat([['Se acaban los dos', 'los-dos']]),
  explica: 'Explique cuál limita, cuánto sobra y cómo revisó que la masa no cambia.',
  pauta: (v) => [`en la lupa se acaba el ${v.limita} y el ${v.sobra} queda con aro.`, `se forman ${v.c} g de ${v.P} y sobran ${v.gs} g de ${v.sobra}: ${v.c + v.gs} g, lo mismo que al empezar.`, `los mol, y no los gramos, dicen cuántas veces ocurre la reacción.`],
  solucion: (v, modo) => (modo === 'elegir' ? 'bien' : String(v.c)),
  revisar: (r, v) => numero(r, v.c, [{ valor: v.gr[0] + v.gr[1], id: 'suma' }, { valor: v.otro, id: 'del-que-sobra' }, { valor: v.mol, id: 'en-mol' }, { valor: v.gs, id: 'el-sobrante' }].filter((x) => x.valor !== v.c), 0.5),
  trampas: [
    ['por-gramos', 'Compare mol', 'Los gramos engañan: una molécula de H₂ pesa mucho menos que las otras.', MOLES, 'estequiometria-molar'],
    ['los-dos', 'Uno sobra', 'Al pasar a mol, las cantidades no siguen la proporción de la ecuación.', MOLES],
    ['suma', 'Falta lo que sobra', 'Sumó todo lo que entró, pero una parte no reaccionó.', 'Descuente los gramos del que sobra.'],
    ['del-que-sobra', 'Usó el que sobra', 'Calculó con el gas que no llega a reaccionar entero.', 'Calcule con el que alcanza para menos veces.'],
    ['en-mol', 'Eso son mol', (v) => `Encontró los mol de ${v.P}. Falta pasarlos a gramos.`, 'Multiplique por su masa molar.', 'estequiometria-molar'],
    ['el-sobrante', 'Eso es lo que sobra', (v) => `Esos gramos son del ${v.sobra} que no reaccionó.`, 'Réstelos de la masa total.'],
    ...cifras(17, 'Con esas masas se forma más.', 'Con esas masas se forma menos.', 'Parta por los mol del gas que se acaba primero.'),
  ],
  pistas: (v) => ['Primero pase los gramos a mol con las masas molares.', `Son ${cifra(v.m, v.m % 1 ? 1 : 0)} mol de ${fX(v.id, 0)} y ${v.n} mol de ${fX(v.id, 1)}, y la ecuación es ${ecuacionDe(v.id)}.`, `Se acaba el ${v.limita}. Se forman ${cifra(v.mol, v.mol % 1 ? 1 : 0)} mol de ${v.P}.`],
  porque: (v) => `Limita el ${v.limita}: se forman ${v.c} g de ${v.P} y sobran ${v.gs} g de ${v.sobra}. Suman ${v.c + v.gs} g, igual que al empezar.`,
});
export const REACTOR = [X1, X2, X3];

export const RETOS_M1 = { [S]: de(QUEMADOR, Object.values(IND)), [SB]: de(MATRAZ, IB), [SG]: de(GLOBOS, IG), [SF]: de(MESA, IC), [SP]: de(PIGMENTO, IP), [SR]: de(ECUACIONES, [IND.ecuacion, IB[0], IB[1]]), [SX]: de(REACTOR, IG) };
