// Glosario: conceptos de los OA que trabaja la app (definiciones de redacción propia) y las habilidades científicas
// de las Bases Curriculares 2015 (solo sus nombres; las definiciones son propias). Sin página: lo revisa
// tools/pruebas/glosario.mjs.
import { OAS, sinTildes, notaPalabra } from './curriculo.js';

/* Cada fila: [id, término, OA, secciones donde se ve (“modo/parte”), definición, extras]
   extras: { ver: [ids relacionados], claves: 'sinónimos sin tildes', curso: ['8', '1m'] } */
const CONCEPTOS = [
  /* ---------- repaso de 7.°: la materia ---------- */
  ['materia', 'Materia', '7r', ['materia/estados'], 'Todo lo que tiene masa y ocupa un lugar en el espacio. Está formada por partículas muy pequeñas, en constante movimiento.', { ver: ['particula', 'atomo'] }],
  ['particula', 'Partícula', '7r', ['materia/estados'], 'Porción muy pequeña de materia que se usa en el modelo de partículas; puede ser un átomo, una molécula o un ion.', { ver: ['materia', 'molecula', 'ion'], curso: ['8', '1m'] }],
  ['estados', 'Estados de la materia', '7r', ['materia/estados'], 'Formas en que se presenta una sustancia (sólido, líquido o gas) según cuánto se mueven sus partículas y cuánto se atraen.', { ver: ['cambio-fisico', 'temperatura'], claves: 'solido liquido gas plasma' }],
  ['sustancia-pura', 'Sustancia pura', '7r', ['materia/mezclas', 'sustancias/clasificar'], 'Materia de composición fija y propiedades propias: no es una mezcla, y puede ser un elemento o un compuesto.', { ver: ['mezcla', 'elemento', 'compuesto'] }],
  ['mezcla', 'Mezcla', '8-13', ['materia/mezclas', 'sustancias/clasificar'], 'Unión de dos o más sustancias que conservan su identidad y se pueden separar por métodos físicos, en proporciones variables.', { ver: ['sustancia-pura', 'mezcla-homogenea'] }],
  ['mezcla-homogenea', 'Mezcla homogénea y heterogénea', '7r', ['materia/mezclas'], 'En la homogénea no se distinguen las partes (como el agua con sal); en la heterogénea sí (como la arena en agua).', { ver: ['mezcla'], claves: 'solucion disolucion homogenea heterogenea' }],

  /* ---------- OA 8: fuerzas eléctricas ---------- */
  ['carga-electrica', 'Carga eléctrica', '8-8', ['experimentos/electrica', 'experimentos/globo'], 'Propiedad de la materia, positiva o negativa, que hace que los cuerpos se atraigan o se repelan. Cargas iguales se repelen y distintas se atraen.', { ver: ['fuerza-electrica', 'electron', 'proton'] }],
  ['fuerza-electrica', 'Fuerza eléctrica', '8-8', ['experimentos/electrica'], 'Atracción o repulsión entre cargas. Es más intensa mientras mayores son las cargas y mientras más cerca están.', { ver: ['carga-electrica'] }],
  ['electrizacion', 'Electrización', '8-8', ['experimentos/globo', 'cargas/electroscopio'], 'Proceso por el que un cuerpo queda con carga neta porque gana o pierde electrones; los protones no se mueven.', { ver: ['friccion', 'contacto', 'induccion'], claves: 'electricidad estatica' }],
  ['friccion', 'Electrización por fricción', '8-8', ['experimentos/globo'], 'Al frotar dos materiales distintos, los electrones pasan de uno al otro: uno queda negativo y el otro, positivo.', { ver: ['electrizacion'], claves: 'frotar frotamiento globo lana' }],
  ['contacto', 'Electrización por contacto', '8-8', ['cargas/electroscopio'], 'Un cuerpo cargado toca a otro neutro y le comparte parte de su carga, de modo que ambos quedan con carga del mismo signo.', { ver: ['electrizacion'] }],
  ['induccion', 'Electrización por inducción', '8-8', ['cargas/electroscopio'], 'Un cuerpo cargado se acerca sin tocar y redistribuye las cargas de otro; con una conexión a tierra, este puede quedar cargado.', { ver: ['electrizacion', 'tierra'] }],
  ['electroscopio', 'Electroscopio', '8-8', ['cargas/electroscopio'], 'Instrumento que muestra si un cuerpo tiene carga: dos láminas de metal se separan porque quedan con cargas del mismo signo.', { ver: ['carga-electrica'] }],
  ['tierra', 'Conexión a tierra', '8-8', ['cargas/electroscopio', 'cargas/riesgos'], 'Unión con un conductor hasta el suelo, que puede entregar o recibir electrones; evita que la carga se acumule.', { ver: ['induccion', 'pararrayos'] }],
  ['conductor', 'Conductor y aislante', '8-8', ['cargas/riesgos', 'circuitos/circuito'], 'En un conductor (como el cobre) las cargas se mueven con facilidad; en un aislante (como el plástico) casi no se desplazan.', { claves: 'aislador conductividad', curso: ['8'] }],
  ['pararrayos', 'Pararrayos', '8-8', ['cargas/riesgos'], 'Barra conductora unida a tierra que ofrece al rayo un camino seguro y protege los edificios.', { ver: ['tierra'], claves: 'rayo tormenta' }],
  ['jaula', 'Jaula de Faraday', '8-8', ['cargas/riesgos'], 'Envoltura conductora que deja la carga en su superficie exterior y protege el interior; por eso un auto resguarda de un rayo.', { claves: 'faraday auto rayo' }],

  /* ---------- OA 9: generación de electricidad ---------- */
  ['pila', 'Pila o batería', '8-9', ['generacion/pila'], 'Dispositivo que transforma energía química en eléctrica: en un electrodo un metal entrega electrones que viajan por el cable hacia el otro.', { ver: ['electrodo', 'oxidacion'], claves: 'baterias daniell limon' }],
  ['electrodo', 'Electrodo', '8-9', ['generacion/pila'], 'Pieza conductora por donde entran o salen los electrones de una pila: en la de zinc y cobre, el zinc los entrega y en el cobre los reciben los iones de la solución.', { ver: ['pila'], claves: 'anodo catodo' }],
  ['panel', 'Panel fotovoltaico', '8-9', ['generacion/panel'], 'Láminas de silicio que, al recibir luz, liberan electrones y producen corriente sin partes móviles.', { ver: ['semiconductor'], claves: 'solar paneles celda' }],
  ['semiconductor', 'Semiconductor', '8-9', ['generacion/panel'], 'Material, como el silicio, que conduce más que un aislante y menos que un metal, y cuya conducción se puede controlar.', { claves: 'silicio' }],
  ['generador', 'Generador eléctrico', '8-9', ['generacion/generador'], 'Máquina que convierte movimiento en electricidad: un imán que gira frente a bobinas empuja a los electrones del alambre.', { ver: ['turbina', 'induccion-em'] }],
  ['induccion-em', 'Inducción electromagnética', '8-9', ['generacion/generador'], 'Aparición de voltaje en una bobina cuando cambia el campo magnético que la atraviesa, por ejemplo al moverse un imán.', { ver: ['generador'], claves: 'iman bobina faraday' }],
  ['turbina', 'Turbina', '8-9', ['generacion/generador'], 'Rueda con aspas que el agua, el vapor o el viento hacen girar para mover el generador de una central.', { ver: ['generador'] }],
  ['renovable', 'Energía renovable', '8-9', ['generacion/matriz'], 'La que viene de fuentes que se reponen de forma natural, como el Sol, el viento o el agua de los ríos.', { ver: ['matriz-electrica'], claves: 'solar eolica hidroelectrica geotermica' }],
  ['matriz-electrica', 'Matriz eléctrica', '8-9', ['generacion/matriz'], 'Reparto de la electricidad de un país según la fuente que la produce: solar, eólica, agua, carbón, gas y otras.', { ver: ['renovable'], claves: 'chile centrales' }],

  /* ---------- OA 10: circuitos ---------- */
  ['circuito', 'Circuito eléctrico', '8-10', ['circuitos/circuito'], 'Camino cerrado por donde circula la corriente: necesita una fuente, cables y algo que use la energía.', { ver: ['corriente', 'serie', 'paralelo'] }],
  ['serie', 'Circuito en serie', '8-10', ['circuitos/circuito'], 'Los componentes van uno tras otro en un solo camino: la corriente es la misma en todos y, si uno se abre, se apagan todos.', { ver: ['paralelo'] }],
  ['paralelo', 'Circuito en paralelo', '8-10', ['circuitos/circuito', 'circuitos/casa'], 'Cada componente tiene su propio camino entre los mismos dos puntos: reciben el mismo voltaje y funcionan por separado.', { ver: ['serie'] }],
  ['voltaje', 'Voltaje', '8-10', ['circuitos/circuito'], 'Energía que la fuente entrega a cada carga eléctrica; es lo que empuja la corriente. Se mide en volts (V).', { ver: ['corriente', 'resistencia'], claves: 'diferencia de potencial tension volt' }],
  ['corriente', 'Corriente eléctrica', '8-10', ['circuitos/circuito'], 'Cantidad de carga que pasa por un punto del circuito cada segundo. Se mide en amperes (A). No se gasta: en serie es la misma en todo el circuito.', { ver: ['voltaje', 'resistencia'], claves: 'intensidad ampere amper' }],
  ['resistencia', 'Resistencia eléctrica', '8-10', ['circuitos/circuito'], 'Dificultad que opone un material al paso de la corriente. Se mide en ohms (Ω); con igual voltaje, a más resistencia, menos corriente.', { ver: ['ohm'] }],
  ['ohm', 'Ley de Ohm', '8-10', ['circuitos/circuito'], 'En muchos conductores, el voltaje es igual a la corriente multiplicada por la resistencia: V = I · R.', { ver: ['voltaje', 'corriente', 'resistencia'] }],
  ['potencia', 'Potencia eléctrica', '8-10', ['circuitos/casa'], 'Energía que un aparato usa cada segundo. Se mide en watts (W) y es el voltaje por la corriente.', { ver: ['kwh', 'eficiencia'], claves: 'watt vatio' }],
  ['kwh', 'Kilowatt-hora (kWh)', '8-10', ['circuitos/casa'], 'Unidad de energía de la boleta: la que usa un aparato de 1 000 W funcionando una hora.', { ver: ['potencia'], claves: 'boleta consumo energia' }],
  ['cortocircuito', 'Cortocircuito', '8-10', ['circuitos/casa'], 'Camino casi sin resistencia entre los dos polos de la fuente: la corriente se dispara, calienta los cables y puede causar incendios.', { ver: ['automatico'] }],
  ['automatico', 'Automático y diferencial', '8-10', ['circuitos/casa'], 'Protecciones del tablero: el automático corta si la corriente es excesiva, y el diferencial, si parte de ella se fuga a tierra.', { claves: 'tablero proteccion fuga interruptor' }],
  ['eficiencia', 'Eficiencia energética', '8-10', ['circuitos/casa'], 'Parte de la energía usada que se aprovecha para lo que se busca; una ampolleta LED da la misma luz gastando menos.', { ver: ['potencia'], claves: 'ampolleta led ahorro' }],

  /* ---------- OA 11: calor ---------- */
  ['calor', 'Calor', '8-11', ['experimentos/calor', 'experimentos/temperatura'], 'Energía que pasa de un cuerpo más caliente a uno más frío por la diferencia de temperatura. No es algo que un cuerpo «tenga».', { ver: ['temperatura', 'equilibrio-termico'] }],
  ['temperatura', 'Temperatura', '8-11', ['experimentos/temperatura', 'materia/estados'], 'Medida de la agitación promedio de las partículas de un cuerpo. Se expresa en grados Celsius o en kelvin.', { ver: ['calor', 'kelvin'], curso: ['8', '1m'] }],
  ['equilibrio-termico', 'Equilibrio térmico', '8-11', ['experimentos/temperatura'], 'Estado en que dos cuerpos en contacto llegan a la misma temperatura y dejan de traspasarse energía neta.', { ver: ['calor', 'temperatura'] }],
  ['conduccion', 'Conducción del calor', '8-11', ['experimentos/calor'], 'Traspaso de energía a través de un material, de partícula a partícula, sin que la materia se desplace. Los metales conducen bien.', { ver: ['conveccion', 'radiacion'] }],
  ['conveccion', 'Convección', '8-11', ['experimentos/conveccion'], 'Transporte de energía en líquidos y gases por corrientes: la parte caliente sube y la fría baja.', { ver: ['conduccion', 'radiacion'] }],
  ['radiacion', 'Radiación térmica', '8-11', ['experimentos/conveccion'], 'Energía que viaja en forma de ondas, sin necesitar materia, como la que llega del Sol a la Tierra.', { ver: ['conduccion', 'conveccion'] }],
  ['kelvin', 'Escala Kelvin', '8-11', ['experimentos/temperatura'], 'Escala de temperatura que parte en el cero absoluto. Los grados Celsius se pasan a kelvin sumando 273,15.', { claves: 'celsius fahrenheit cero absoluto' }],

  /* ---------- OA 12: modelos atómicos ---------- */
  ['atomo', 'Átomo', '8-12', ['atomo/armar', 'modelos/comparar'], 'La unidad más pequeña de un elemento: un núcleo con protones y neutrones, rodeado de electrones. El color, el brillo o la dureza no son de un átomo solo: aparecen cuando hay muchísimos juntos.', { ver: ['nucleo', 'electron', 'proton', 'neutron'], curso: ['8', '1m'] }],
  ['modelo-atomico', 'Modelo atómico', '8-12', ['modelos/comparar'], 'Representación que explica cómo es un átomo según la evidencia disponible; se cambia cuando aparecen datos que no encajan.', { ver: ['dalton-m', 'thomson-m', 'rutherford-m', 'bohr-m', 'cuantico-m'] }],
  ['dalton-m', 'Modelo de Dalton', '8-12', ['modelos/dalton'], 'Los átomos son esferas indivisibles; los de un mismo elemento son iguales y se combinan en proporciones fijas.', { ver: ['modelo-atomico', 'proporciones-definidas'] }],
  ['thomson-m', 'Modelo de Thomson', '8-12', ['modelos/thomson'], 'El átomo es una esfera de carga positiva con electrones incrustados, propuesta tras descubrir el electrón con rayos catódicos.', { ver: ['electron'], claves: 'budin pasas rayos catodicos' }],
  ['rutherford-m', 'Modelo de Rutherford', '8-12', ['modelos/rutherford'], 'La carga positiva y casi toda la masa están en un núcleo diminuto; los electrones se mueven alrededor y hay mucho espacio vacío.', { ver: ['nucleo'], claves: 'lamina de oro particulas alfa' }],
  ['bohr-m', 'Modelo de Bohr', '8-12', ['modelos/bohr', 'experimentos/llama'], 'Los electrones se mueven en niveles de energía definidos y, al saltar de uno a otro, absorben o emiten luz de un color preciso.', { ver: ['nivel', 'espectro'] }],
  ['cuantico-m', 'Modelo mecanocuántico', '8-12', ['modelos/cuantico'], 'Modelo actual: no hay órbitas fijas, sino regiones donde es probable encontrar al electrón, llamadas orbitales.', { ver: ['orbital'] }],
  ['electron', 'Electrón', '8-12', ['atomo/particulas'], 'Partícula de carga negativa y masa muy pequeña que rodea al núcleo y participa en los enlaces.', { ver: ['atomo', 'valencia'], curso: ['8', '1m'] }],
  ['proton', 'Protón', '8-12', ['atomo/particulas'], 'Partícula del núcleo con carga positiva. El número de protones decide de qué elemento es el átomo.', { ver: ['numero-atomico'] }],
  ['neutron', 'Neutrón', '8-12', ['modelos/chadwick', 'atomo/particulas'], 'Partícula del núcleo sin carga, con masa casi igual a la del protón; Chadwick la descubrió en 1932.', { ver: ['isotopo'] }],
  ['nucleo', 'Núcleo atómico', '8-12', ['modelos/rutherford', 'atomo/armar'], 'Centro del átomo, formado por protones y neutrones: ocupa muy poco espacio y concentra casi toda la masa.', { ver: ['proton', 'neutron'] }],
  ['nivel', 'Nivel de energía', '8-12', ['modelos/bohr', 'atomo/armar'], 'Cada uno de los valores de energía que puede tener un electrón en el átomo; se dibujan como capas alrededor del núcleo.', { ver: ['configuracion', 'bohr-m'], claves: 'capa orbita' }],
  ['orbital', 'Orbital', '8-12', ['modelos/cuantico'], 'Región del espacio donde hay alta probabilidad de encontrar un electrón; admite como máximo dos.', { ver: ['cuantico-m'] }],
  ['espectro', 'Espectro de emisión', '8-12', ['experimentos/llama', 'modelos/bohr'], 'Conjunto de líneas de color que emite un elemento excitado; sirve para reconocerlo, como una huella.', { claves: 'llama color luz ensayo' }],
  ['isotopo', 'Isótopo', '8-14', ['atomo/isotopos'], 'Átomos de un mismo elemento (igual número de protones) con distinto número de neutrones y, por eso, distinta masa.', { ver: ['numero-masico', 'masa-atomica'] }],
  ['numero-atomico', 'Número atómico (Z)', '8-14', ['atomo/armar', 'tabla/tabla3d'], 'Cantidad de protones del núcleo. Ordena la tabla periódica.', { ver: ['numero-masico', 'proton'] }],
  ['numero-masico', 'Número másico (A)', '8-14', ['atomo/armar', 'atomo/isotopos'], 'Suma de protones y neutrones de un átomo.', { ver: ['numero-atomico', 'isotopo'] }],
  ['masa-atomica', 'Masa atómica', '8-14', ['atomo/isotopos', 'tabla/tabla3d'], 'Promedio de las masas de los isótopos de un elemento, según cuán abundante es cada uno.', { ver: ['isotopo', 'masa-molar'], curso: ['8', '1m'] }],

  /* ---------- OA 13: átomos que forman sustancias ---------- */
  ['elemento', 'Elemento químico', '8-13', ['sustancias/clasificar', 'tabla/tabla3d'], 'Sustancia formada por átomos con el mismo número de protones; no se puede separar en otras más simples por medios químicos.', { ver: ['compuesto', 'atomo'] }],
  ['compuesto', 'Compuesto', '8-13', ['sustancias/clasificar', 'libre'], 'Sustancia formada por dos o más elementos unidos químicamente en proporción fija, con propiedades distintas de las de ellos.', { ver: ['elemento', 'mezcla'], curso: ['8', '1m'] }],
  ['molecula', 'Molécula', '8-13', ['libre', 'sustancias/zoom'], 'Grupo de átomos unidos por enlaces covalentes que forma una partícula neutra, como H₂O u O₂.', { ver: ['enlace-covalente', 'atomo'], curso: ['8', '1m'] }],
  ['ion', 'Ion', '8-13', ['enlace/ionico', 'atomo/armar'], 'Átomo o grupo de átomos con carga eléctrica porque ganó o perdió electrones.', { ver: ['cation', 'anion'], curso: ['8', '1m'] }],
  ['cation', 'Catión', '8-13', ['enlace/ionico', 'atomo/armar'], 'Ion positivo: un átomo o grupo que perdió uno o más electrones, como Na⁺ o Ca²⁺.', { ver: ['anion', 'ion'], curso: ['8', '1m'] }],
  ['anion', 'Anión', '8-13', ['enlace/ionico', 'atomo/armar'], 'Ion negativo: un átomo o grupo que ganó uno o más electrones, como Cl⁻ u O²⁻.', { ver: ['cation', 'ion'], curso: ['8', '1m'] }],
  ['enlace-quimico', 'Enlace químico', '8-13', ['enlace/formacion'], 'Unión que mantiene juntos a los átomos o iones; resulta de cómo se comparten, ceden o reparten sus electrones.', { ver: ['enlace-covalente', 'enlace-ionico', 'enlace-metalico'], curso: ['8', '1m'] }],
  ['enlace-covalente', 'Enlace covalente', '8-13', ['enlace/covalente'], 'Unión en que dos átomos comparten uno o más pares de electrones; es típica entre no metales.', { ver: ['molecula', 'polaridad'] }],
  ['enlace-ionico', 'Enlace iónico', '8-13', ['enlace/ionico'], 'Atracción eléctrica entre iones de cargas opuestas, que se forman cuando un metal cede electrones a un no metal.', { ver: ['cation', 'anion', 'red-cristalina'], curso: ['8', '1m'] }],
  ['enlace-metalico', 'Enlace metálico', '8-13', ['enlace/metalico'], 'Unión en los metales: cationes ordenados rodeados por electrones que se mueven libremente por toda la pieza.', { ver: ['metal'], claves: 'mar de electrones' }],
  ['octeto', 'Regla del octeto', '8-13', ['enlace/octeto'], 'Muchos átomos se unen de modo que quedan con ocho electrones en su último nivel (dos en el hidrógeno), como los gases nobles.', { ver: ['valencia', 'gas-noble'], claves: 'dueto estabilidad' }],
  ['valencia', 'Electrones de valencia', '8-13', ['enlace/formacion', 'atomo/armar'], 'Electrones del último nivel de un átomo: son los que participan en los enlaces.', { ver: ['lewis', 'octeto'] }],
  ['lewis', 'Estructura de Lewis', '8-13', ['enlace/covalente', 'enlace/prediccion'], 'Dibujo que muestra el símbolo de cada átomo y sus electrones de valencia como puntos o rayas.', { ver: ['valencia'] }],
  ['electronegatividad', 'Electronegatividad', '8-13', ['enlace/prediccion', 'tabla/propiedades'], 'Qué tanto un átomo atrae hacia sí los electrones que comparte en un enlace. El flúor es el más electronegativo.', { ver: ['polaridad'], curso: ['8', '1m'] }],
  ['polaridad', 'Polaridad', '8-13', ['fuerzas/polaridad'], 'Reparto desigual de la carga: una molécula polar tiene un extremo parcialmente positivo y otro negativo.', { ver: ['electronegatividad', 'dipolo'], claves: 'molecula polar apolar' }],
  ['geometria', 'Geometría molecular', '8-13', ['fuerzas/geometria'], 'Forma en el espacio que toman los átomos de una molécula porque los pares de electrones se ubican lo más lejos posible unos de otros.', { claves: 'lineal angular trigonal tetraedrica repulsion' }],
  ['dipolo', 'Fuerzas dipolo-dipolo', '8-13', ['fuerzas/dipolo'], 'Atracción entre moléculas polares: el extremo positivo de una se orienta hacia el negativo de otra.', { ver: ['puente-h', 'polaridad'] }],
  ['puente-h', 'Puente de hidrógeno', '8-13', ['fuerzas/puentes'], 'Atracción intensa entre moléculas donde el H, unido a O, N o F, se acerca a un átomo electronegativo de otra. Explica rarezas del agua.', { ver: ['dipolo'], claves: 'agua hielo' }],
  ['red-cristalina', 'Red cristalina', '8-13', ['enlace/redes'], 'Ordenamiento repetido de partículas en un sólido; en la sal, cada ion está rodeado de iones de carga opuesta.', { ver: ['enlace-ionico'], claves: 'cristal' }],
  ['alotropo', 'Alótropo', '8-13', ['sustancias/alotropos'], 'Formas distintas de un mismo elemento, con átomos unidos de otro modo: el diamante y el grafito son de carbono.', { claves: 'diamante grafito ozono grafeno fulereno' }],

  /* ---------- OA 14: tabla periódica ---------- */
  ['tabla-periodica', 'Tabla periódica', '8-14', ['tabla/tabla3d', 'tabla/historia'], 'Organización de los elementos por número atómico, en la que se repiten propiedades por columnas y permite predecirlas.', { ver: ['grupo', 'periodo'], curso: ['8', '1m'] }],
  ['grupo', 'Grupo (familia)', '8-14', ['tabla/tabla3d'], 'Cada columna de la tabla periódica: sus elementos tienen la misma cantidad de electrones de valencia (en los grupos principales) y se comportan de forma similar.', { ver: ['periodo', 'valencia'] }],
  ['periodo', 'Período', '8-14', ['tabla/tabla3d'], 'Cada fila de la tabla periódica; indica cuántos niveles de energía ocupan los electrones.', { ver: ['grupo', 'nivel'] }],
  ['metal', 'Metal', '8-14', ['tabla/propiedades'], 'Elemento que suele brillar, conducir electricidad y calor, moldearse y ceder electrones.', { ver: ['no-metal', 'metaloide'] }],
  ['no-metal', 'No metal', '8-14', ['tabla/propiedades'], 'Elemento que conduce poco el calor y la electricidad, es frágil si es sólido y tiende a ganar o compartir electrones.', { ver: ['metal'] }],
  ['metaloide', 'Metaloide', '8-14', ['tabla/propiedades'], 'Elemento con propiedades intermedias entre metal y no metal, como el silicio.', { ver: ['semiconductor', 'metal'] }],
  ['gas-noble', 'Gas noble', '8-14', ['tabla/tabla3d'], 'Elementos del grupo 18: tienen 8 electrones en su último nivel (2 en el helio) y casi no forman enlaces.', { ver: ['octeto'], claves: 'helio neon argon inerte' }],
  ['alcalinos', 'Metales alcalinos', '8-14', ['tabla/alcalinos'], 'Elementos del grupo 1 (Li, Na, K…): ceden con facilidad su único electrón de valencia y reaccionan con el agua.', { claves: 'litio sodio potasio grupo 1' }],
  ['radio-atomico', 'Radio atómico', '8-14', ['tabla/propiedades'], 'Tamaño aproximado de un átomo. Disminuye de izquierda a derecha en un período y aumenta al bajar en un grupo.', { claves: 'tamano' }],
  ['energia-ionizacion', 'Energía de ionización', '8-14', ['tabla/propiedades'], 'Energía necesaria para quitar un electrón a un átomo aislado (en estado gaseoso).', { ver: ['cation'] }],
  ['configuracion', 'Configuración electrónica', '8-14', ['atomo/armar', 'tabla/armar'], 'Forma en que se reparten los electrones de un átomo en sus niveles y orbitales.', { ver: ['nivel', 'valencia'] }],

  /* ---------- OA 15: elementos en el entorno y los seres vivos ---------- */
  ['bioelemento', 'Bioelemento', '8-15', ['entorno/chon', 'entorno/cuerpo'], 'Elemento que forma parte de los seres vivos. El carbono, hidrógeno, oxígeno y nitrógeno son los principales.', { ver: ['traza', 'biomolecula'], claves: 'chon' }],
  ['traza', 'Elemento traza', '8-15', ['vida/traza'], 'Bioelemento que se necesita en cantidades muy pequeñas, como hierro, yodo o zinc; faltar o sobrar daña la salud.', { claves: 'oligoelemento anemia bocio' }],
  ['biomolecula', 'Biomolécula', '8-15', ['entorno/bio'], 'Molécula propia de los seres vivos: carbohidratos, lípidos, proteínas y ácidos nucleicos.', { ver: ['bioelemento'], claves: 'proteina lipido azucar adn' }],
  ['ciclo-carbono', 'Ciclo del carbono', '8-15', ['vida/carbono'], 'Recorrido del carbono entre el aire, los seres vivos, los océanos y el suelo, por fotosíntesis, respiración y combustión.', { ver: ['fotosintesis', 'respiracion'] }],
  ['ciclo-nitrogeno', 'Ciclo del nitrógeno', '8-15', ['vida/nitrogeno'], 'Recorrido del nitrógeno: bacterias lo fijan desde el aire, las plantas lo usan y vuelve a la atmósfera.', { claves: 'fijacion bacterias' }],
  ['hidrocarburo', 'Hidrocarburo', '8-15', ['vida/cadenas'], 'Compuesto de carbono e hidrógeno, como el metano; las cadenas de carbono permiten una enorme variedad.', { ver: ['combustion-completa'], curso: ['8', '1m'] }],
  ['fotosintesis', 'Fotosíntesis', '1m-20', ['estequiometria/fotosintesis', 'vida/carbono'], 'Proceso en que las plantas, con energía de la luz, transforman CO₂ y agua en glucosa y liberan oxígeno.', { ver: ['respiracion', 'ciclo-carbono'], curso: ['8', '1m'] }],
  ['respiracion', 'Respiración celular', '8-15', ['vida/carbono'], 'Proceso en que las células obtienen energía de la glucosa usando oxígeno y liberan CO₂ y agua.', { ver: ['fotosintesis'] }],

  /* ---------- OA 17: reacciones en la vida diaria ---------- */
  ['reaccion', 'Reacción química', '1m-17', ['cotidianas/evidencias', 'reacciones'], 'Cambio en que los átomos se reordenan: desaparecen unas sustancias (reactantes) y aparecen otras distintas (productos).', { ver: ['reactante', 'producto', 'cambio-quimico'] }],
  ['cambio-fisico', 'Cambio físico y químico', '1m-17', ['cotidianas/evidencias'], 'En el físico la sustancia sigue siendo la misma (se funde, se disuelve); en el químico se forman sustancias nuevas.', { claves: 'cambio quimico', ver: ['reaccion'] }],
  ['cambio-quimico', 'Evidencias de reacción', '1m-17', ['cotidianas/evidencias'], 'Señales de que puede haber ocurrido una reacción: gas, cambio de color, precipitado, calor o luz. Ninguna basta por sí sola.', { ver: ['reaccion'] }],
  ['reactante', 'Reactante', '1m-17', ['reacciones'], 'Sustancia que se consume en una reacción; se escribe a la izquierda de la flecha.', { ver: ['producto', 'ecuacion'], claves: 'reactivo' }],
  ['producto', 'Producto', '1m-17', ['reacciones'], 'Sustancia que se forma en una reacción; se escribe a la derecha de la flecha.', { ver: ['reactante'] }],
  ['fermentacion', 'Fermentación', '1m-17', ['cotidianas/fermentacion'], 'Proceso en que microorganismos como la levadura transforman azúcar sin oxígeno, en alcohol y CO₂.', { claves: 'levadura pan globo' }],
  ['combustion-completa', 'Combustión completa', '1m-17', ['cotidianas/combustion'], 'Un combustible reacciona con suficiente oxígeno y da CO₂ y agua, liberando calor y luz.', { ver: ['combustion-incompleta'], claves: 'calefactor motor mechero cocina quemador llama azul' }],
  ['combustion-incompleta', 'Combustión incompleta', '1m-17', ['cotidianas/combustion'], 'Ocurre con poco oxígeno: además de agua se forma monóxido de carbono (tóxico) u hollín.', { ver: ['combustion-completa'], claves: 'monoxido hollin llama amarilla tizne olla' }],
  ['oxidacion', 'Oxidación y corrosión', '1m-17', ['cotidianas/oxidacion'], 'Reacción en que un metal se combina con oxígeno, como el hierro, que se oxida (herrumbre) cuando tiene agua y aire. El metal pierde electrones y el oxígeno los recibe. La herrumbre pesa más que el hierro que había, porque incluye ese oxígeno.', { ver: ['estado-oxidacion'], claves: 'corrosion herrumbre clavo' }],
  ['rapidez', 'Rapidez de reacción', '1m-17', ['cotidianas/rapidez'], 'Cuán pronto se consumen los reactantes. Aumenta con la temperatura, la concentración, la superficie de contacto y los catalizadores.', { ver: ['catalizador', 'choques'] }],
  ['choques', 'Teoría de las colisiones', '1m-17', ['cotidianas/rapidez'], 'Las partículas reaccionan cuando chocan con energía suficiente y en una posición favorable.', { ver: ['rapidez'], claves: 'choques colisiones' }],
  ['catalizador', 'Catalizador', '1m-17', ['cotidianas/rapidez'], 'Sustancia que acelera una reacción sin consumirse, porque ofrece un camino que necesita menos energía.', { ver: ['rapidez'], claves: 'enzima catalasa' }],
  ['sintesis', 'Síntesis y descomposición', '1m-17', ['cotidianas/tipos'], 'En la síntesis varias sustancias forman una más compleja; en la descomposición una se divide en otras más simples.', { ver: ['sustitucion'] }],
  ['sustitucion', 'Sustitución', '1m-17', ['cotidianas/tipos'], 'Reacción en que un átomo o grupo de un compuesto es reemplazado por otro.', { ver: ['sintesis'], claves: 'desplazamiento simple doble' }],
  ['acido', 'Ácido', '1m-17', ['cotidianas/neutralizacion'], 'Sustancia que en agua libera iones H⁺; tiene pH menor que 7.', { ver: ['base', 'ph'] }],
  ['base', 'Base', '1m-17', ['cotidianas/neutralizacion'], 'Sustancia que en agua libera iones OH⁻ o capta H⁺; tiene pH mayor que 7.', { ver: ['acido', 'ph'] }],
  ['ph', 'pH', '1m-17', ['cotidianas/neutralizacion'], 'Escala que indica cuán ácida o básica es una disolución: 7 es neutra a 25 °C, menor es ácida y mayor, básica.', { ver: ['acido', 'base', 'indicador'] }],
  ['indicador', 'Indicador', '1m-17', ['cotidianas/neutralizacion'], 'Sustancia que cambia de color según el pH, como el jugo de repollo morado.', { ver: ['ph'], claves: 'repollo' }],
  ['neutralizacion', 'Neutralización', '1m-17', ['cotidianas/neutralizacion'], 'Reacción entre un ácido y una base que forma agua y una sal.', { ver: ['acido', 'base'] }],
  ['invernadero', 'Efecto invernadero', '1m-17', ['cotidianas/atmosfera'], 'Gases como el CO₂ y el vapor de agua absorben parte del calor que sale del suelo y devuelven una parte; en exceso, calientan de más la Tierra.', { claves: 'calentamiento global cambio climatico' }],
  ['lluvia-acida', 'Lluvia ácida', '1m-17', ['cotidianas/atmosfera'], 'Lluvia con pH más bajo de lo normal porque óxidos de azufre y de nitrógeno forman ácidos en el aire.', { ver: ['ph'] }],
  ['esmog', 'Esmog', '1m-17', ['cotidianas/atmosfera'], 'Contaminación visible del aire de una ciudad por humo, gases y ozono cercano al suelo.', { claves: 'smog contaminacion ozono' }],

  /* ---------- OA 18: conservación de la masa ---------- */
  ['conservacion', 'Ley de conservación de la masa', '1m-18', ['conservacion/abierto', 'modelos/leyes'], 'En una reacción la masa total no cambia: los átomos solo se reordenan, ni se crean ni se destruyen (Lavoisier).', { ver: ['sistema-cerrado', 'ecuacion'], claves: 'lavoisier materia balanza matraz' }],
  ['ecuacion', 'Ecuación química', '1m-18', ['reacciones'], 'Representación de una reacción con fórmulas, una flecha y coeficientes.', { ver: ['coeficiente', 'balance'] }],
  ['balance', 'Balancear una ecuación', '1m-18', ['reacciones'], 'Ajustar los coeficientes para que haya los mismos átomos de cada elemento a ambos lados.', { ver: ['ecuacion', 'coeficiente'] }],
  ['coeficiente', 'Coeficiente estequiométrico', '1m-18', ['reacciones', 'estequiometria/proporciones'], 'Número delante de una fórmula que indica cuántas partículas (o moles) participan. No cambia la fórmula.', { ver: ['mol'] }],
  ['sistema-cerrado', 'Sistema abierto y cerrado', '1m-18', ['conservacion/abierto'], 'En el cerrado no entra ni sale materia y la balanza marca lo mismo; en el abierto un gas puede escapar o entrar.', { ver: ['conservacion', 'manometro'], claves: 'tapon globo valvula' }],
  ['manometro', 'Manómetro', '1m-18', ['conservacion/abierto'], 'Instrumento que mide la presión de un gas. Sube cuando se junta más gas en el mismo espacio.', { ver: ['sistema-cerrado'], claves: 'presion atmosfera atm' }],
  ['precipitado', 'Precipitado', '1m-18', ['conservacion/abierto', 'cotidianas/evidencias'], 'Sólido que aparece al mezclar disoluciones porque se forma un compuesto que casi no se disuelve.', { claves: 'sedimento turbio' }],

  /* ---------- OA 19: compuestos y nomenclatura ---------- */
  ['binario', 'Compuesto binario y ternario', '1m-19', ['nomenclatura/clasificar'], 'Binario si tiene dos elementos distintos (NaCl, CO₂); ternario si tiene tres (NaOH, H₂SO₄).', { claves: 'ternario binarios ternarios', ver: ['compuesto'] }],
  ['oxido', 'Óxido', '1m-19', ['nomenclatura/fabrica', 'nomenclatura/formacion'], 'Compuesto de oxígeno con otro elemento: básico si el otro es un metal y ácido (anhídrido) si es un no metal.', { ver: ['anhidrido', 'hidroxido'], claves: 'oxidos' }],
  ['anhidrido', 'Anhídrido', '1m-19', ['nomenclatura/formacion'], 'Óxido de un no metal que, con agua, puede formar un ácido (nombre tradicional).', { ver: ['oxido', 'oxoacido'], claves: 'oxido acido' }],
  ['hidruro', 'Hidruro', '1m-19', ['nomenclatura/fabrica'], 'Compuesto de hidrógeno con un metal (NaH) o con un no metal (NH₃, CH₄).', { ver: ['hidracido'] }],
  ['hidracido', 'Hidrácido', '1m-19', ['nomenclatura/fabrica'], 'Ácido sin oxígeno, formado al disolver en agua un compuesto como HCl o H₂S.', { ver: ['oxoacido', 'acido'] }],
  ['hidroxido', 'Hidróxido', '1m-19', ['nomenclatura/fabrica', 'nomenclatura/formacion'], 'Compuesto de un metal con grupos OH⁻; en general son bases, como la soda cáustica (NaOH).', { ver: ['base', 'oxido'] }],
  ['oxoacido', 'Oxoácido', '1m-19', ['nomenclatura/formacion'], 'Ácido que contiene hidrógeno, un no metal y oxígeno, como H₂SO₄ o HNO₃.', { ver: ['anhidrido', 'oxosal'], claves: 'oxacido' }],
  ['oxosal', 'Oxosal (sal ternaria)', '1m-19', ['nomenclatura/formacion'], 'Sal formada por un catión y un anión con oxígeno, como CaCO₃ o NaNO₃. También se escribe «oxisal».', { ver: ['oxoacido'], claves: 'oxisal' }],
  ['sal', 'Sal', '1m-19', ['nomenclatura/fabrica', 'enlace/ionico'], 'Compuesto iónico formado por un catión y un anión distinto del óxido o el hidróxido; puede ser binaria o ternaria.', { ver: ['oxosal', 'neutralizacion'] }],
  ['ion-poliatomico', 'Ion poliatómico', '1m-19', ['nomenclatura/fabrica'], 'Grupo de átomos unidos entre sí que lleva una carga en total, como OH⁻ o SO₄²⁻. Si se repite en la fórmula, va entre paréntesis.', { ver: ['ion', 'oxosal'], claves: 'parentesis poliatomicos varios atomos' }],
  ['pigmento', 'Pigmento y tinte', '1m-19', ['nomenclatura/pigmentos'], 'El pigmento es un polvo de color que no se disuelve y queda sobre la superficie. El tinte se disuelve y entra en la fibra.', { ver: ['oxido'], claves: 'pigmentos colorante pintura pinturas' }],
  ['peroxido', 'Peróxido', '1m-19', ['nomenclatura/fabrica'], 'Compuesto con el grupo O₂²⁻, dos oxígenos unidos entre sí, como el agua oxigenada (H₂O₂).', { claves: 'agua oxigenada' }],
  ['estado-oxidacion', 'Estado de oxidación', '1m-19', ['nomenclatura/estados'], 'Carga que tendría un átomo si sus enlaces fueran iónicos. En un compuesto neutro la suma es cero.', { ver: ['ion'], claves: 'numero de oxidacion valencia' }],
  ['nom-tradicional', 'Nomenclatura tradicional', '1m-19', ['nomenclatura/nombres'], 'Nombra con terminaciones según el estado de oxidación: «-oso» el menor e «-ico» el mayor, con «hipo-» y «per-».', { ver: ['nom-stock', 'nom-sistematica'], claves: 'ferroso ferrico' }],
  ['nom-stock', 'Nomenclatura de Stock', '1m-19', ['nomenclatura/nombres'], 'Indica el estado de oxidación del metal con un número romano entre paréntesis, como óxido de hierro(III).', { ver: ['nom-tradicional'], claves: 'romano' }],
  ['nom-sistematica', 'Nomenclatura sistemática (IUPAC)', '1m-19', ['nomenclatura/nombres'], 'Usa prefijos griegos (di, tri, tetra…) para decir cuántos átomos de cada tipo hay.', { ver: ['nom-stock'], claves: 'prefijos iupac' }],

  /* ---------- OA 20: relaciones cuantitativas ---------- */
  ['mol', 'Mol', '1m-20', ['estequiometria/mol'], 'Unidad de cantidad de sustancia: agrupa 6,022 × 10²³ partículas, así como una docena agrupa doce.', { ver: ['avogadro', 'masa-molar'] }],
  ['avogadro', 'Número de Avogadro', '1m-20', ['estequiometria/mol'], 'Cantidad de partículas que hay en un mol: 6,022 × 10²³. Desde 2019 es un número exacto.', { ver: ['mol'] }],
  ['masa-molar', 'Masa molar', '1m-20', ['estequiometria/molar'], 'Masa de un mol de una sustancia, en gramos por mol; se suma a partir de las masas atómicas de la fórmula.', { ver: ['mol', 'masa-atomica'] }],
  ['estequiometria', 'Estequiometría', '1m-20', ['estequiometria/proporciones'], 'Parte de la química que calcula las cantidades de reactantes y productos usando los coeficientes de la ecuación.', { ver: ['coeficiente', 'reactivo-limitante'] }],
  ['reactivo-limitante', 'Reactivo limitante', '1m-20', ['estequiometria/limitante'], 'El que se acaba primero y por eso decide cuánto producto se puede formar.', { ver: ['exceso', 'rendimiento'], claves: 'globos botellas bicarbonato completos' }],
  ['exceso', 'Reactivo en exceso', '1m-20', ['estequiometria/limitante'], 'El que sobra cuando el limitante ya se gastó.', { ver: ['reactivo-limitante'], claves: 'sobra sobrante' }],
  ['rendimiento', 'Rendimiento', '1m-20', ['estequiometria/rendimiento'], 'Porcentaje que se obtiene de verdad respecto de lo que se calculó como máximo (rendimiento teórico).', { ver: ['reactivo-limitante'], claves: 'teorico real porcentual' }],
  ['composicion', 'Composición porcentual', '1m-20', ['estequiometria/molar', 'estequiometria/formula'], 'Porcentaje de la masa de un compuesto que aporta cada elemento.', { ver: ['formula-empirica', 'masa-molar'] }],
  ['formula-empirica', 'Fórmula empírica', '1m-20', ['estequiometria/formula'], 'La proporción más simple en que están los átomos de un compuesto, como CH₂O.', { ver: ['formula-molecular'] }],
  ['formula-molecular', 'Fórmula molecular', '1m-20', ['estequiometria/formula'], 'Cuántos átomos de cada tipo tiene de verdad una molécula, como C₆H₁₂O₆; es un múltiplo de la empírica.', { ver: ['formula-empirica'] }],
  ['proporciones-definidas', 'Ley de las proporciones definidas', '1m-20', ['modelos/leyes', 'estequiometria/proporciones'], 'Un compuesto siempre tiene sus elementos en la misma proporción en masa, sin importar de dónde venga (Proust).', { ver: ['proporciones-multiples'], claves: 'proust' }],
  ['proporciones-multiples', 'Ley de las proporciones múltiples', '1m-20', ['modelos/dalton'], 'Si dos elementos forman varios compuestos, las masas de uno que se unen a una masa fija del otro guardan razones de números enteros sencillos.', { ver: ['proporciones-definidas'] }],
];

/* ---------- habilidades científicas (los nombres son los del glosario de las Bases; las definiciones, propias) ---------- */
export const HABILIDADES = [
  ['h-analizar', 'Analizar', ['conservacion/datos'], 'Separar algo que se estudia en sus partes y ver cómo se relacionan entre sí y con el conjunto.', 'analisis'],
  ['h-argumentar', 'Argumentar', ['cotidianas/evidencias'], 'Defender una idea o conclusión apoyándose en datos y observaciones, no solo en opiniones.', 'argumento'],
  ['h-comparar', 'Comparar', ['modelos/comparar'], 'Poner dos o más cosas lado a lado, con un criterio claro, para encontrar en qué se parecen y en qué difieren.', 'semejanzas diferencias'],
  ['h-comunicar', 'Comunicar', ['cuaderno'], 'Contar a otras personas lo que se observó o se piensa, hablando, escribiendo o con dibujos, gráficos y tablas.', 'comunicacion'],
  ['h-concluir', 'Concluir', ['conservacion/datos'], 'Responder la pregunta de la investigación según lo que muestra la evidencia, y ver qué queda por averiguar.', 'conclusion'],
  ['h-modelos', 'Desarrollar y usar modelos', ['modelos/comparar', 'libre'], 'Crear o usar representaciones, como dibujos, maquetas, fórmulas o simulaciones, para explicar algo que no siempre se ve.', 'modelar modelo'],
  ['h-evaluar', 'Evaluar', ['generacion/matriz'], 'Juzgar qué estuvo bien y qué se puede mejorar en una investigación y en el trabajo propio y del grupo.', 'evaluacion'],
  ['h-hipotesis', 'Formular hipótesis', ['tabla/armar'], 'Proponer una respuesta posible a un problema, basada en lo que ya se sabe, para ponerla a prueba.', 'hipotesis'],
  ['h-problemas', 'Formular problemas', ['cotidianas/rapidez'], 'Convertir lo que llama la atención al observar o experimentar en una pregunta que se pueda investigar.', 'problema pregunta'],
  ['h-variables', 'Identificar variables', ['cotidianas/rapidez'], 'Reconocer qué factores intervienen y separarlos en el que se cambia, el que se mide y los que se mantienen iguales.', 'independiente dependiente controlada'],
  ['h-interpretar', 'Interpretar', ['experimentos/temperatura'], 'Darles sentido a datos, gráficos o fenómenos y explicarlos con el lenguaje de la ciencia.', 'interpretacion grafico'],
  ['h-investigar', 'Investigar', ['generacion/matriz'], 'Buscar respuestas con un conjunto de actividades: experimentar, observar o revisar fuentes confiables.', 'investigacion experimental documental'],
  ['h-medir', 'Medir', ['conservacion/datos'], 'Obtener un valor con un instrumento adecuado y escribirlo con su unidad.', 'medicion unidades'],
  ['h-observar', 'Observar', ['sustancias/zoom'], 'Recoger información de un objeto o hecho con los sentidos, sin adelantar explicaciones.', 'observacion'],
  ['h-planificar', 'Planificar', ['conservacion/abierto'], 'Organizar antes de empezar qué se hará, con qué materiales y en qué orden para responder una pregunta.', 'plan diseno'],
  ['h-predecir', 'Predecir', ['tabla/propiedades', 'tabla/armar'], 'Decir qué ocurrirá en ciertas condiciones, usando lo que se sabe, antes de comprobarlo.', 'prediccion'],
  ['h-preguntar', 'Preguntar', ['cotidianas/evidencias'], 'Plantear dudas a partir de lo que se observa, se lee o se conversa sobre la naturaleza.', 'pregunta curiosidad'],
  ['h-procesar', 'Procesar evidencias', ['conservacion/datos'], 'Ordenar y transformar los datos en tablas, gráficos o modelos para leerlos con más facilidad.', 'datos grafico tabla'],
  ['h-registrar', 'Registrar evidencias', ['cuaderno'], 'Anotar de forma ordenada lo observado y medido, con palabras, dibujos o tablas. El cuaderno de la app sirve para esto.', 'anotar cuaderno registro'],
  ['h-instrumentos', 'Usar instrumentos', ['cargas/electroscopio'], 'Manejar correctamente los instrumentos, sabiendo para qué sirven, sus límites y cómo trabajar con seguridad.', 'instrumento seguridad'],
  ['h-tic', 'Usar TIC', ['libre'], 'Usar computadores, sensores o programas, como este simulador, para recoger, modelar y comunicar datos.', 'tecnologia computador simulador'],
];
export const ETAPAS = ['Observar y plantear preguntas', 'Planificar y conducir una investigación', 'Procesar y analizar la evidencia', 'Evaluar', 'Comunicar'];

/* ---------- armado ---------- */
const OA_POR_ID = new Map(OAS.map((o) => [o.id, o]));
// “modo/parte” → [modo, parte]; 'cuaderno' es un lugar especial: abre el cuaderno
const ruta = (r) => { const [m, s] = r.split('/'); return [m, s || null]; };

export const TERMINOS = [
  ...CONCEPTOS.map(([id, t, oa, ir, def, x = {}]) => {
    const o = OA_POR_ID.get(oa);
    return { id, t, def, oa, curso: x.curso || [o.curso], eje: o.eje === 'Repaso' ? 'Química' : o.eje, ir: ir.map(ruta), ver: x.ver || [], claves: x.claves || '' };
  }),
  ...HABILIDADES.map(([id, t, ir, def, claves]) => ({ id, t, def, oa: null, curso: ['8', '1m'], eje: 'Habilidad', ir: ir.map(ruta), ver: [], claves })),
].sort((a, b) => a.t.localeCompare(b.t, 'es'));

export const porId = new Map(TERMINOS.map((x) => [x.id, x]));

/* ---------- búsqueda: sin tildes y con errores de tecleo, como el buscador del inicio ---------- */
const palabrasDe = (t) => sinTildes(t).split(/[^a-z0-9]+/).filter(Boolean);
const PALABRAS = new Map(TERMINOS.map((x) => [x.id, { t: palabrasDe(x.t), c: palabrasDe(x.claves), d: palabrasDe(x.def) }]));
let vocab = null;
const vocabulario = () => vocab || (vocab = new Set([...PALABRAS.values()].flatMap((p) => [...p.t, ...p.c, ...p.d])));

export const inicial = (t) => sinTildes(t[0]).toUpperCase();

export function buscarTerminos(consulta, { curso = 'todos', eje = 'todos', letra = '' } = {}) {
  const base = TERMINOS.filter((x) => (curso === 'todos' || x.curso.includes(curso)) && (eje === 'todos' || x.eje === eje) && (!letra || inicial(x.t) === letra));
  const q = sinTildes((consulta || '').trim());
  const palabras = q.split(/[^a-z0-9]+/).filter(Boolean);
  if (!palabras.length) return base;
  const V = vocabulario();
  return base.map((x) => {
    const P = PALABRAS.get(x.id);
    let total = 0;
    for (const p of palabras) {
      let n = notaPalabra(p, P.t, V);
      if (n === null) { const c = notaPalabra(p, P.c, V); if (c !== null) n = c + 0.5; }
      // en la definición solo cuenta la palabra escrita como está: si no, todo se parece a todo
      if (n === null && p.length >= 4 && P.d.some((w) => w.startsWith(p))) n = 3;
      if (n === null) return null;
      total += n;
    }
    const nombre = sinTildes(x.t);
    // el término que se llama así va primero; después, los que parten con lo escrito
    if (nombre === q) total -= 2; else if (nombre.startsWith(q)) total -= 0.6; else if (nombre.includes(q)) total -= 0.3;
    return { x, total };
  }).filter(Boolean).sort((a, b) => a.total - b.total || a.x.t.localeCompare(b.x.t, 'es')).map((r) => r.x);
}
