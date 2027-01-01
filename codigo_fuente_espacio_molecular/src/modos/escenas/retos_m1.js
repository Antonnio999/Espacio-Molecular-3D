// Retos de 1.° medio (1.7.0): los datos de cada escenario. Sin página ni gráficos: los revisa tools/pruebas/retos.mjs y también los lee la ficha del
// docente (tabla de especificaciones). El motor y la plantilla (escenario) están en src/retos_calc.js; lo que se ve, en kit_retos.js.
// Indicadores: Programa de Estudio Ciencias Naturales 1° medio, Mineduc 2016, Unidad 1 de Química, copiados de la fuente con su página.
import { escenario, numero, cifras } from '../../retos_calc.js';
import { estado } from './quemador_calc.js';
import { cifra } from './estequio_calc.js';
import { matrazCon, botella, QUIEBRE } from './globo_calc.js';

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

/** Por sección: los tres retos de cada escenario. Sus indicadores son los que esos retos miden */
const de = (retos, declara) => ({ retos, indicadores: declara.map(([t, p]) => ({ t, p })) });
export const RETOS_M1 = { [S]: de(QUEMADOR, Object.values(IND)), [SB]: de(MATRAZ, IB), [SG]: de(GLOBOS, IG) };
