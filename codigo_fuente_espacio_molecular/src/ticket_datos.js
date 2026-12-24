// Ticket de salida: banco de preguntas por objetivo de aprendizaje (redacción propia) y funciones puras.
// Sin página: lo revisa tools/pruebas/ticket.mjs.
import { OAS } from './curriculo.js';
import { bancoConPreset } from './preset_calc.js';

// [pregunta, [alternativas], índice de la correcta, explicación de una línea]
const P = {
  '7r': [
    ['Según el modelo de partículas, ¿qué pasa con las partículas de un líquido al calentarlo?', ['Se mueven más rápido', 'Se hacen más grandes', 'Se vuelven más livianas'], 0, 'Al calentar aumenta su movimiento; el tamaño de las partículas no cambia.'],
    ['¿En qué estado las partículas están muy juntas y solo vibran en su lugar?', ['Gas', 'Sólido', 'Líquido'], 1, 'En el sólido las partículas vibran alrededor de posiciones fijas.'],
    ['¿Cuál de estas es una mezcla?', ['Oxígeno puro', 'Agua destilada', 'Aire'], 2, 'El aire reúne varios gases que conservan su identidad.'],
    ['¿Qué caracteriza a una sustancia pura?', ['Tiene composición y propiedades fijas', 'Está formada siempre por un solo tipo de átomo', 'Viene de la naturaleza, sin nada agregado'], 0, 'Lo fijo es su composición. El agua es pura y tiene dos tipos de átomo: hidrógeno y oxígeno.'],
    ['Cuando el hielo se derrite, ¿qué cambia?', ['La identidad de la sustancia', 'Cómo están ordenadas y se mueven las partículas', 'El tamaño de las partículas'], 1, 'Sigue siendo agua: cambia el orden y el movimiento de sus partículas.'],
  ],
  '8-8': [
    ['Al frotar un globo con lana y quedar el globo negativo, ¿qué ocurrió?', ['La lana le traspasó electrones', 'El globo perdió protones', 'Se crearon cargas nuevas'], 0, 'En la fricción pasan electrones de un material al otro; los protones no se mueven.'],
    ['Dos globos cargados con el mismo signo, al acercarlos…', ['se atraen', 'se repelen', 'se neutralizan entre sí'], 1, 'Cargas iguales se repelen y distintas se atraen.'],
    ['Un cuerpo cargado se acerca, sin tocar, a un electroscopio y sus láminas se separan. Eso es por…', ['contacto', 'fricción', 'inducción'], 2, 'Las cargas del electroscopio se redistribuyen a distancia.'],
    ['Durante una tormenta eléctrica, ¿dónde es más seguro estar?', ['Dentro de un auto con carrocería metálica', 'Bajo un árbol, que recibe el rayo en su lugar', 'Al aire libre, con zapatillas de goma que aíslan'], 0, 'El metal lleva la carga por fuera (jaula de Faraday). El árbol no protege, y unas zapatillas de goma no detienen un rayo.'],
    ['¿Para qué sirve conectar un objeto a tierra?', ['Para aislarlo del suelo y que no se cargue', 'Para que la carga acumulada se vaya al suelo', 'Para que guarde su carga por más tiempo'], 1, 'La conexión a tierra da un camino a la carga y evita chispas.'],
  ],
  '8-9': [
    ['En la pila de zinc y cobre, ¿qué hace el zinc?', ['Entrega electrones', 'Recibe electrones', 'Entrega protones'], 0, 'El zinc se oxida y entrega los electrones que viajan por el cable.'],
    ['¿Qué transforma un panel fotovoltaico?', ['El calor del Sol en electricidad', 'Luz en electricidad', 'La luz en calor para calentar agua'], 1, 'Es la luz, no el calor, la que libera electrones en el silicio y produce corriente.'],
    ['En una central hidroeléctrica, ¿de dónde sale la electricidad?', ['De electrones que ya venían sueltos en el agua', 'Del roce del agua con las cañerías', 'De un generador que gira movido por una turbina'], 2, 'El agua mueve la turbina y esta, el generador, que convierte el movimiento en electricidad.'],
    ['Para producir electricidad con un imán y una bobina se necesita…', ['que uno se mueva respecto del otro', 'que el imán sea muy fuerte, aunque esté quieto', 'que el imán toque el alambre de la bobina'], 0, 'Hace falta que cambie el campo magnético que atraviesa la bobina.'],
    ['¿Cuál de estas fuentes es renovable?', ['Carbón', 'Viento', 'Gas natural'], 1, 'El viento se repone naturalmente; el carbón y el gas, no en tiempos humanos.'],
  ],
  '8-10': [
    ['En un circuito en serie, si se quema una ampolleta…', ['se apagan todas', 'las demás siguen igual', 'las demás brillan más'], 0, 'Hay un solo camino: al cortarse, no circula corriente.'],
    ['¿Por qué las casas usan circuitos en paralelo?', ['Porque así los aparatos, juntos, gastan menos energía', 'Porque cada aparato funciona por separado con el mismo voltaje', 'Porque la corriente pasa por un aparato y sigue al otro'], 1, 'En paralelo cada aparato tiene su propio camino.'],
    ['En un circuito en serie, la corriente después de una ampolleta es…', ['menor, porque la ampolleta la gasta', 'mayor que antes de la ampolleta', 'la misma que antes de la ampolleta'], 2, 'La corriente no se gasta: lo que la ampolleta entrega como luz y calor es energía.'],
    ['Un hervidor de 2 000 W usado 1 hora consume…', ['2 kWh', '2 000 kWh', '0,2 kWh'], 0, '2 000 W son 2 kW; en 1 hora son 2 kWh.'],
    ['¿A quién o qué protege el diferencial del tablero?', ['A las personas, ante una fuga de corriente', 'A la instalación, si hay demasiados aparatos enchufados', 'A los aparatos, ante un cortocircuito'], 0, 'El diferencial corta cuando parte de la corriente se va a tierra.'],
  ],
  '8-11': [
    ['El calor es…', ['energía que pasa de lo caliente a lo frío', 'lo mismo que la temperatura', 'una sustancia que se guarda en los cuerpos'], 0, 'Es energía que pasa por diferencia de temperatura; no se guarda dentro de los cuerpos.'],
    ['Una cuchara metálica se calienta en la sopa principalmente por…', ['radiación', 'conducción', 'convección'], 1, 'En un sólido la energía pasa de partícula a partícula: conducción.'],
    ['La parte de arriba de una olla de agua se calienta porque…', ['el agua caliente sube y la fría baja', 'el agua conduce como un metal', 'el calor sube solo, sin que el agua se mueva'], 0, 'Lo que sube es el agua caliente, que es menos densa; la fría baja. Es la convección.'],
    ['¿Cómo llega a la Tierra la energía del Sol?', ['Por conducción', 'Por convección', 'Por radiación'], 2, 'En el espacio casi no hay materia: la radiación no la necesita.'],
    ['Dos cuerpos en contacto llegan al equilibrio térmico cuando…', ['tienen la misma temperatura', 'tienen la misma cantidad de calor guardada', 'el frío del más helado pasa todo al más caliente'], 0, 'Se igualan las temperaturas. El frío no pasa: lo que pasa es energía, de lo caliente a lo frío.'],
  ],
  '8-12': [
    ['En el experimento de Rutherford, casi todas las partículas atravesaron la lámina de oro. Eso indica que…', ['el átomo es casi todo espacio vacío', 'el átomo es macizo', 'la carga positiva está repartida en todo el átomo'], 0, 'Solo unas pocas rebotaron: había un núcleo muy pequeño.'],
    ['¿Qué partícula descubrió Thomson con los rayos catódicos?', ['El protón', 'El electrón', 'El neutrón'], 1, 'Thomson identificó el electrón, de carga negativa.'],
    ['Según Bohr, un átomo emite luz cuando un electrón…', ['salta a un nivel de menor energía', 'salta a un nivel de mayor energía', 'gira más rápido sin cambiar de nivel'], 0, 'Al bajar de nivel libera la diferencia de energía como luz.'],
    ['Si un átomo tiene 6 protones, 6 electrones y 8 neutrones, su número másico es…', ['6', '12', '14'], 2, 'A = protones + neutrones = 6 + 8 = 14.'],
    ['¿Por qué cambian los modelos atómicos con el tiempo?', ['Porque aparece evidencia que el modelo anterior no explica', 'Porque el modelo anterior estaba equivocado en todo', 'Porque ya se pueden fotografiar las órbitas del átomo'], 0, 'Un modelo se ajusta a la evidencia. El anterior no era puro error: explicaba menos cosas.'],
  ],
  '8-13': [
    ['En el agua (H₂O), ¿cómo están unidos los átomos?', ['Comparten pares de electrones', 'Un átomo cede electrones y quedan iones', 'Se unen solo por puentes de hidrógeno'], 0, 'Es enlace covalente. Los puentes de hidrógeno unen una molécula con otra, no los átomos de una misma.'],
    ['En el cloruro de sodio, el sodio…', ['gana un electrón', 'pierde un electrón y queda como catión', 'comparte un par de electrones'], 1, 'El metal cede y queda Na⁺; el cloro queda como Cl⁻.'],
    ['¿Cuál es un elemento y no un compuesto?', ['H₂O', 'CO₂', 'O₃'], 2, 'El ozono tiene solo átomos de oxígeno: es un elemento.'],
    ['El diamante y el grafito son distintos porque…', ['sus átomos de carbono están unidos de otra manera', 'los átomos de carbono del diamante son más duros', 'el diamante es un compuesto y el grafito, un elemento'], 0, 'Son alótropos: los mismos átomos unidos de otra forma. Un átomo solo no es duro ni blando.'],
    ['¿Por qué el agua es una molécula polar?', ['Porque el oxígeno les quita un electrón a los hidrógenos y forma iones', 'Porque el oxígeno atrae más los electrones y la forma es angular', 'Porque tiene dos átomos de hidrógeno y solo uno de oxígeno'], 1, 'El par sigue compartido, pero más cerca del oxígeno: hay cargas parciales, no iones.'],
  ],
  '8-14': [
    ['¿Con qué criterio se ordena la tabla periódica moderna?', ['El número atómico (protones)', 'La masa atómica, siempre de menor a mayor', 'El número de neutrones'], 0, 'Se ordena por número atómico.'],
    ['Los elementos de una misma columna (grupo) se parecen porque…', ['tienen el mismo número de electrones de valencia', 'tienen el mismo número de niveles de energía', 'tienen casi el mismo número de protones'], 0, 'Electrones de valencia parecidos dan propiedades parecidas.'],
    ['Al bajar en un grupo, el radio atómico en general…', ['disminuye', 'no cambia', 'aumenta'], 2, 'Cada período suma un nivel de energía.'],
    ['Un elemento brilla, conduce la electricidad y se aplana al golpearlo. Probablemente es…', ['un no metal', 'un metal', 'un compuesto iónico'], 1, 'Brillo, conductividad y maleabilidad son propiedades de metales.'],
    ['El sodio y el potasio reaccionan con el agua de forma parecida porque…', ['son alcalinos, con un electrón de valencia', 'están en el mismo período de la tabla', 'tienen masas atómicas muy parecidas'], 0, 'Ambos pierden con facilidad su único electrón externo.'],
  ],
  '8-15': [
    ['¿Cuáles son los cuatro elementos principales de los seres vivos?', ['C, H, O y N', 'O, Si, Al y Fe', 'C, Ca, Na y Fe'], 0, 'Carbono, hidrógeno, oxígeno y nitrógeno forman casi toda la materia viva.'],
    ['¿Por qué el carbono forma tantos compuestos?', ['Porque forma cuatro enlaces y arma cadenas', 'Porque es el elemento más abundante del planeta', 'Porque forma enlaces iónicos con casi todo'], 0, 'Sus cuatro enlaces permiten cadenas y anillos.'],
    ['¿Qué proceso quita CO₂ del aire?', ['La respiración', 'La fotosíntesis', 'La combustión'], 1, 'Las plantas usan CO₂ y liberan oxígeno.'],
    ['Las bacterias fijadoras sirven porque…', ['pasan el nitrógeno del aire a formas que las plantas usan', 'devuelven al aire el nitrógeno del suelo', 'ayudan a las hojas a absorber N₂ del aire'], 0, 'El N₂ del aire no lo puede usar la mayoría de los seres vivos.'],
    ['El hierro en el cuerpo es un elemento traza. Si falta, puede producir…', ['anemia', 'bocio', 'osteoporosis'], 0, 'El bocio se asocia a la falta de yodo; la anemia, a la de hierro.'],
  ],
  '1m-17': [
    ['¿Cuál es un cambio químico?', ['Derretir hielo', 'Oxidar un clavo', 'Disolver sal en agua'], 1, 'Al oxidarse aparece una sustancia distinta.'],
    ['En una combustión completa de gas se obtienen principalmente…', ['CO₂ y agua', 'CO y hollín', 'solo calor, porque el gas desaparece'], 0, 'Con suficiente oxígeno salen CO₂ y H₂O. El gas no desaparece: sus átomos quedan en esos productos.'],
    ['¿Qué gas peligroso se forma cuando falta oxígeno en un calefactor?', ['Dióxido de carbono', 'Metano', 'Monóxido de carbono'], 2, 'El CO es tóxico: por eso se necesita ventilación.'],
    ['Para que un clavo de hierro se oxide se necesita…', ['agua y oxígeno', 'solo agua', 'solo aire'], 0, 'En los tres clavos, se oxida el que tiene agua y aire a la vez.'],
    ['¿Qué acelera una reacción?', ['Usar el sólido en un solo trozo grande', 'Aumentar la superficie de contacto', 'Diluir los reactantes con más agua'], 1, 'Más superficie significa más choques útiles.'],
  ],
  '1m-18': [
    ['En una reacción química, el número total de átomos…', ['se mantiene', 'aumenta', 'disminuye'], 0, 'Los átomos solo se reordenan.'],
    ['En un frasco cerrado reaccionan vinagre y bicarbonato. La balanza marca…', ['menos que antes', 'lo mismo que antes', 'más que antes'], 1, 'El gas no puede salir: la masa total no cambia.'],
    ['¿Por qué una virutilla de acero pesa más después de quemarse al aire?', ['Se unió oxígeno del aire a sus átomos', 'El calor del fuego quedó guardado y pesa', 'Se le pegaron el humo y las cenizas de la llama'], 0, 'El óxido incluye átomos de oxígeno que antes estaban en el aire.'],
    ['En 2 H₂ + O₂ → 2 H₂O, ¿cuántos átomos de oxígeno hay a cada lado?', ['1', '2', '4'], 1, 'Una molécula de O₂ trae 2 átomos y hay 2 en las moléculas de agua.'],
    ['Si al pesar después de la reacción en un sistema abierto hay menos masa, lo más probable es que…', ['haya escapado un gas', 'se hayan destruido átomos', 'parte de la materia se haya convertido en calor'], 0, 'Los átomos no se destruyen ni se vuelven calor: salieron del sistema como gas.'],
  ],
  '1m-19': [
    ['En un compuesto neutro, la suma de las cargas de los iones es…', ['cero', 'positiva', 'negativa'], 0, 'Las cargas positivas y negativas se compensan.'],
    ['¿Qué fórmula corresponde al óxido de aluminio (Al³⁺ y O²⁻)?', ['AlO', 'Al₂O₃', 'Al₃O₂'], 1, '2 × (+3) + 3 × (−2) = 0.'],
    ['El NaOH es un…', ['óxido', 'ácido', 'hidróxido'], 2, 'Tiene un metal unido a grupos OH⁻.'],
    ['¿Cuál de estos es un compuesto binario?', ['CO₂', 'H₂SO₄', 'NaNO₃'], 0, 'Binario: solo dos elementos distintos (C y O).'],
    ['En «óxido de hierro(III)», el número III indica…', ['el estado de oxidación del hierro', 'cuántos oxígenos hay', 'cuántos átomos de hierro hay'], 0, 'La nomenclatura de Stock usa números romanos para el estado de oxidación.'],
  ],
  '1m-20': [
    ['Un mol de moléculas de agua contiene…', ['6,022 × 10²³ moléculas', '18 moléculas', '6,022 × 10²³ átomos en total'], 0, 'Un mol siempre agrupa 6,022 × 10²³ partículas.'],
    ['La masa molar del agua (H = 1, O = 16) es…', ['17 g/mol', '18 g/mol', '33 g/mol'], 1, '2 × 1 + 16 = 18 g/mol.'],
    ['En N₂ + 3 H₂ → 2 NH₃, con 1 mol de N₂ y 3 mol de H₂ se forman como máximo…', ['1 mol', '2 mol', '4 mol'], 1, 'Los coeficientes dicen 2 mol de NH₃.'],
    ['El reactivo limitante es el que…', ['se acaba primero', 'sobra', 'tiene menos gramos al empezar'], 0, 'Cuando se gasta, la reacción se detiene. No siempre es el de menos gramos: importa la proporción.'],
    ['Si se esperaban 10 g y se obtienen 8 g, el rendimiento es…', ['8 %', '125 %', '80 %'], 2, '8 ÷ 10 × 100 = 80 %.'],
  ],
};

export const BANCO = OAS.flatMap((o) => (P[o.id] || []).map(([q, op, ok, por], i) => ({ id: `${o.id}-${i + 1}`, oa: o.id, q, op, ok, por })));

export const SEMAFORO = [['verde', '🟢', 'Lo entendí bien'], ['amarillo', '🟡', 'Lo entendí a medias'], ['rojo', '🔴', 'Todavía no lo entiendo']];
export const REFLEXIONES = [['idea', 'Una idea que me llevo'], ['duda', 'Algo que todavía no entiendo'], ['pregunta', 'Una pregunta para la próxima clase']];
export const MAX_REFLEXION = 280;

// los OA que trabaja la sección en que se está, en el orden del currículum
export const oasDeSeccion = (modo, sub) => OAS.filter((o) => o.secciones.some(([m, s]) => m === modo && (s === null || s === sub))).map((o) => o.id);
// clave aparte del progreso de las secciones: así un ticket no cambia el “2 de 4” de ninguna
export const claveTicket = (oa) => `ticket:${oa}`;
// las respuestas a preguntas de un preset de clase van en otra clave (D18): no se mezclan con las del banco de la app
export const claveTicketPreset = (oa) => `ticket-preset:${oa}`;

// generador de números al azar repetible (para elegir preguntas y ordenar alternativas)
export function azarDe(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mezclar = (l, azar) => { const c = [...l]; for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };

// n preguntas distintas del OA, cada una con sus alternativas en otro orden.
// preset (opcional): { preguntas, modo } de un preset de clase; se suma al banco o lo reemplaza sin tocarlo (D18).
export function elegirPreguntas(oa, n = 2, semilla = Date.now(), preset = null) {
  const azar = azarDe(semilla);
  const banco = preset ? bancoConPreset(BANCO.filter((p) => p.oa === oa), preset.preguntas, preset.modo) : BANCO.filter((p) => p.oa === oa);
  return mezclar(banco, azar).slice(0, n).map((p) => {
    const orden = mezclar(p.op.map((_, i) => i), azar);
    return { ...p, op: orden.map((i) => p.op[i]), ok: orden.indexOf(p.ok) };
  });
}

// texto plano para copiar o guardar. respuestas: índice elegido por pregunta (o null)
export function textoTicket({ fecha = '', seccion = '', oa = '', preguntas = [], respuestas = [], semaforo = null, tipo = 'idea', reflexion = '', conResultado = true }) {
  const l = ['Ticket de salida · Espacio Molecular 3D'];
  if (fecha) l.push(`Fecha: ${fecha}`);
  if (seccion) l.push(`Sección: ${seccion}`);
  if (oa) l.push(`Objetivo: ${oa}`);
  preguntas.forEach((p, i) => {
    const r = respuestas[i];
    l.push('', `${i + 1}. ${p.q}`, `   Respuesta: ${r == null ? '(sin responder)' : p.op[r]}${r == null || !conResultado ? '' : r === p.ok ? '  ✓' : '  ✗'}`);
  });
  const s = SEMAFORO.find((x) => x[0] === semaforo);
  l.push('', `¿Cuánto entendí? ${s ? `${s[1]} ${s[2]}` : '(sin marcar)'}`);
  const t = REFLEXIONES.find((x) => x[0] === tipo) || REFLEXIONES[0];
  l.push(`${t[1]}: ${reflexion.trim() || '(vacío)'}`);
  return l.join('\n');
}
