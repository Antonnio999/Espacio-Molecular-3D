// Lo que encuentra el buscador (1.5.0): secciones, ejemplos paso a paso, momentos de las escenas, moléculas, elementos, compuestos,
// conceptos, OA y ajustes. Se arma una vez, la primera vez que se busca, con los mismos datos que usa cada sección: aquí no se copia
// ninguno, así un ejemplo nuevo aparece solo. Lo único escrito a mano son los otros nombres (OTROS) y qué momentos vale la pena nombrar.
// Cada entrada dice a dónde lleva en «va»: { a: 'seccion', modo, sub, haz } | { a: 'molecula', k } | { a: 'elemento', s } |
// { a: 'compuesto', par } | { a: 'concepto', id } | { a: 'oa', id } | { a: 'accion', id }. Los pasos «haz» son los de momentos_datos.js.
import { OAS, rotuloOA, buscarOA } from './curriculo.js';
import { TERMINOS } from './glosario_datos.js';
import { ELEMENTOS, MOLECULAS, MOL, EL } from './quimica.js';
import { SUBS, SUPS } from './formulas_texto.js';
import { MODOS, GRUPOS } from './modos/index.js';
import { MOMENTOS } from './momentos_datos.js';
import { claveSeccion } from './momentos_calc.js';
import { ALIAS } from './lab_herramientas.js';
import { TEMAS } from './temas.js';
import { crearBuscador, plano } from './buscador_calc.js';
import { FORMACION } from './enlace_formacion.js';
import { EJ_VARIOS } from './enlace_ejemplos.js';
import { FICHAS, NO_DISP } from './octeto_calc.js';
import { EJEMPLOS } from './modos/formacion.js';
import { REDES } from './modos/enlace.js';
import { CENTRO } from './modos/entorno.js';
import { GEOS } from './modos/fuerzas.js';
import { REACCIONES } from './modos/reacciones.js';
import { SUSTANCIAS } from './modos/escenas/zoom.js';
import { FORMAS as ALOTROPOS } from './modos/escenas/alotropos.js';
import { FORMAS as CADENAS } from './modos/escenas/cadenas.js';
import { SIT } from './modos/escenas/cuatro.js';
import { REGIONES } from './data/regiones_contexto.js';
import { CASOS } from './modos/escenas/evidencias.js';
import { TIPOS } from './modos/escenas/tipos.js';
import { TRAZA, RECURSOS } from './modos/escenas/atomos_datos.js';
import { REACCIONES as BALANZA } from './modos/escenas/conservacion_calc.js';
import { RIESGOS } from './modos/escenas/cargas_calc.js';
import { PILAS, CENTRALES, MATRIZ } from './modos/escenas/energia_calc.js';
import { MUESTRAS, OBJETIVOS } from './modos/escenas/estequio_datos.js';
import { REACCIONES as RECETAS } from './modos/escenas/est_proporciones.js';
import { CASOS as INCOGNITAS } from './modos/escenas/est_formula.js';
import { ELEMENTOS as ARBOLES } from './modos/escenas/nom_arbol.js';
import { COSAS } from './modos/escenas/nom_casa.js';
import { todos, buscarPorNombre, combinarIones, paresDe } from './modos/escenas/nomenclatura_calc.js';
import { todosLosAjustes } from './ajustes_calc.js';

export const TIPO = { seccion: 'Sección', ejemplo: 'Ejemplo', escena: 'Escena', molecula: 'Molécula', elemento: 'Elemento', compuesto: 'Compuesto', concepto: 'Concepto', oa: 'OA', ajuste: 'Ajuste' };
const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const lista = (t) => (t ? t.split(',').map((x) => x.trim()).filter(Boolean) : []);
/** Fe2O3 → Fe₂O₃; los números que van antes de la fórmula o en la carga no cambian */
export const bonita = (f) => f.replace(/([A-Za-z)\]])(\d+)/g, (_, a, n) => a + [...n].map((c) => SUBS[+c]).join(''));

/* ---------- otros nombres: como lo dice un estudiante, en la casa o en la calle ---------- */
const OTROS = {
  libre: 'construir moleculas, armar moleculas, hacer una molecula, laboratorio, espacio vacio',
  'materia-estados': 'solido liquido y gas, cambios de estado, derretir hielo, fusion, ebullicion, evaporacion, congelar, hervir, vapor, punto de ebullicion',
  'materia-mezclas': 'mezcla, sustancia pura, disolver sal en agua, separar mezclas, solucion',
  'entorno-universo': 'estrellas, sol, de que esta hecho el universo, espacio, helio e hidrogeno',
  'entorno-cuerpo': 'de que estamos hechos, elementos del cuerpo, cuerpo humano',
  'entorno-aire': 'atmosfera, de que esta hecho el aire, gases del aire, respirar',
  'entorno-corteza': 'rocas, suelo, minerales, de que estan hechas las rocas',
  'entorno-chon': 'chon, carbono hidrogeno oxigeno nitrogeno, moleculas de la naturaleza',
  'entorno-bio': 'proteinas, lipidos, grasas, carbohidratos, adn, moleculas de la vida',
  'entorno-litio': 'salar de atacama, salmuera, bateria de litio, bateria del celular, mineria del litio, salar',
  'vida-tierra': 'comparar cuerpo y corteza, oceano, agua de mar, elementos de los seres vivos',
  'vida-carbono': 'co2 en el aire, ciclo carbono, plantas y animales',
  'vida-nitrogeno': 'bacterias, fijacion de nitrogeno, abono de las plantas, ciclo nitrogeno',
  'vida-cadenas': 'hidrocarburos, cadenas de carbono, por que el carbono, quimica organica',
  'vida-traza': 'anemia, bocio, hierro en la sangre, vitaminas y minerales, oligoelementos, caries',
  'vida-recursos': 'mineria, minerales de chile, cobre chileno, salitre, oficina salitrera',
  'modelos-cuatro': 'tierra agua aire y fuego, empedocles, aristoteles, griegos, alquimia',
  'modelos-democrito': 'cortar la materia, atomos de los griegos, atomo indivisible',
  'modelos-leyes': 'leyes ponderales, proporciones definidas, ley de proust, ley de lavoisier',
  'modelos-dalton': 'bola de billar, modelo de dalton, proporciones multiples',
  'modelos-thomson': 'budin de pasas, panque de pasas, rayos catodicos, tubo de rayos catodicos, descubrimiento del electron',
  'modelos-millikan': 'gota de aceite, carga del electron',
  'modelos-rutherford': 'lamina de oro, particulas alfa, modelo planetario, descubrimiento del nucleo',
  'modelos-bohr': 'orbitas, niveles de energia, modelo de capas, salto del electron',
  'modelos-cuantico': 'orbitales, nube de electrones, schrodinger, modelo actual, doble rendija, modelo cuantico, mecanica cuantica',
  'modelos-chadwick': 'descubrimiento del neutron, berilio',
  'modelos-comparar': 'linea de tiempo, todos los modelos, historia del atomo, modelos atomicos',
  'atomo-armar': 'construir un atomo, protones neutrones y electrones, hacer un atomo, configuracion electronica, ion',
  'atomo-isotopos': 'carbono 14, uranio, peso atomico, masa promedio, radiactividad',
  'atomo-particulas': 'cuanto pesa un electron, tamano del nucleo, protones y neutrones',
  'tabla-tabla3d': 'tabla de elementos, tabla periodica, elementos quimicos, grupos y periodos, propiedades periodicas, electronegatividad, radio atomico, familias',
  'tabla-historia': 'mendeleiev, mendeleev, quien invento la tabla periodica, moseley, dobereiner, triadas',
  'tabla-propiedades': 'metales y no metales, metaloides, conductividad, conduce electricidad, brillo metalico, maleable',
  'tabla-alcalinos': 'sodio en agua, explosion, litio sodio y potasio, metal que explota en agua',
  'tabla-armar': 'ordenar elementos, rompecabezas de la tabla, juego de la tabla',
  'sustancias-zoom': 'zoom, de que esta hecha el agua, dentro del atomo, microscopio',
  'sustancias-clasificar': 'elemento o compuesto, clasificar sustancias',
  'sustancias-alotropos': 'diamante y grafito, capa de ozono, lapiz, luz ultravioleta',
  'enlace-formacion': 'unir atomos, arrastrar atomos, juntar atomos, formar enlaces',
  'enlace-octeto': 'regla del octeto, regla del ocho, electrones de valencia, 8 electrones, dueto',
  'enlace-prediccion': 'que tipo de enlace es, diferencia de electronegatividad, tipos de enlace, clasificar enlaces',
  'enlace-covalente': 'covalente, compartir electrones, estructura de lewis, enlace simple, enlace doble, enlace triple, no metal con no metal',
  'enlace-ionico': 'ionico, transferir electrones, metal con no metal, cation y anion',
  'enlace-metalico': 'mar de electrones, metalico, por que los metales conducen, maleabilidad',
  'enlace-redes': 'cristal de sal, red cristalina, cristales, red ionica, diamante duro',
  'enlace-propiedades': 'conduce la electricidad, sal y azucar en agua, propiedades de los compuestos',
  'fuerzas-geometria': 'forma de las moleculas, angulos de enlace, trpev, repulsion de pares, por que el agua es angular',
  'fuerzas-polaridad': 'molecula polar, molecula apolar, dipolo, por que el aceite no se mezcla con el agua',
  'fuerzas-puentes': 'por que flota el hielo, hielo flota, puente de hidrogeno, enlaces de hidrogeno, fuerzas intermoleculares',
  'fuerzas-dipolo': 'dipolo, fuerzas intermoleculares, fuerzas de van der waals',
  'experimentos-electrica': 'frotar un globo, papelitos, atraccion y repulsion, cargas iguales se repelen, ley de coulomb, campo electrico, lineas de campo',
  'experimentos-globo': 'globos, estatica, pelo parado, me da la corriente',
  'experimentos-llama': 'color de la llama, fuegos artificiales, mechero, ensayo de llama, luces de colores',
  'experimentos-calor': 'conduccion, cuchara caliente, taza caliente, conductor de calor',
  'experimentos-conveccion': 'conveccion, radiacion, estufa, calor del sol',
  'experimentos-temperatura': 'termometro, cero absoluto, kelvin, celsius, termo, equilibrio termico, aislante',
  'cargas-electroscopio': 'induccion, contacto, detectar cargas, laminas que se separan',
  'cargas-riesgos': 'rayo, tormenta, pararrayos, relampago, bencinera, jaula de faraday, trueno',
  'circuitos-circuito': 'circuito electrico, ampolletas, ley de ohm, voltaje corriente y resistencia, multimetro, en serie, en paralelo, tester',
  'circuitos-casa': 'enchufe, cuenta de la luz, boleta de la luz, automatico, diferencial, cortocircuito, tablero electrico, electrocutarse, kwh',
  'generacion-pila': 'pila, bateria, pila de limon, pila daniell, anodo y catodo, pila electrica',
  'generacion-panel': 'panel solar, energia solar, placa solar, celda solar',
  'generacion-generador': 'iman y bobina, turbina, central electrica, faraday, dinamo, induccion electromagnetica',
  'generacion-matriz': 'energias renovables, de donde viene la electricidad, energia en chile, matriz energetica',
  'cotidianas-evidencias': 'como se si hubo una reaccion, cambio quimico, cambio fisico y quimico, evidencias de reaccion, hervir, hielo',
  'cotidianas-fermentacion': 'levadura, pan, masa que sube, globo que se infla, cerveza',
  'cotidianas-combustion': 'fuego, quemar gas, monoxido de carbono, estufa, llama azul, hollin, bencina, motor, calefont, incendio, cocina, quemador, olla, mechero, sonda, retos',
  'cotidianas-oxidacion': 'oxido, clavo oxidado, corrosion, por que se oxida el hierro, metal oxidado, costa, putre, huasco, isla de pascua, azufre',
  'cotidianas-rapidez': 'velocidad de reaccion, catalizador, como acelerar una reaccion, teoria de las colisiones, cinetica, papa, espuma, catalasa, enzima, fulhame',
  'cotidianas-tipos': 'sintesis y descomposicion, clasificar reacciones',
  'cotidianas-neutralizacion': 'acido y base, ph, repollo morado, indicador, vinagre y bicarbonato, acidez, antiacido, limon',
  'cotidianas-atmosfera': 'efecto invernadero, calentamiento global, cambio climatico, contaminacion, smog, lluvia acida, santiago',
  reacciones: 'balancear, balancear ecuaciones, equilibrar ecuaciones, ecuacion quimica, igualar ecuaciones, reactantes y productos, coeficientes, subindice, agua oxigenada, pistas, retos',
  'conservacion-abierto': 'ley de lavoisier, balanza, sistema cerrado, vinagre con bicarbonato, matraz, globo, tapon, frasco con valvula, manometro, presion, niebla, retos',
  'conservacion-asado': 'asado, carbon, parrilla, por que el carbon pierde masa',
  'conservacion-datos': 'grafico, error de medicion, analizar datos, tabla de datos',
  'nomenclatura-fabrica': 'nombres de compuestos, formar compuestos, cationes y aniones, combinar iones, formulas quimicas, sales y oxidos, mesa de cargas, balanza de cargas, parentesis, subindice, oxosales, oxisales, ternarios, retos',
  'nomenclatura-estados': 'numero de oxidacion, valencia, estado de oxidacion',
  'nomenclatura-formacion': 'oxido acido hidroxido y sal, hidracidos, oxoacidos, como se forma una sal',
  'nomenclatura-clasificar': 'binario, ternario, clasificar compuestos',
  'nomenclatura-nombres': 'nomenclatura, stock, tradicional, iupac, poner nombre, sistematica, como se llama el compuesto',
  'nomenclatura-casa': 'productos de limpieza, quimica en la cocina, sustancias de la casa',
  'nomenclatura-pigmentos': 'pinturas, colores, pigmentos, tintes, cuadro, arte, van gogh, cadmio, ocre, cuprita, cal, retos',
  'estequiometria-mol': 'el mol, numero de avogadro, docena, moles, cuanto es un mol, 6,02, balanza, pesar, contar pesando, hierro y cobre, volumen, densidad, retos',
  'estequiometria-molar': 'peso molecular, calcular masa molar, gramos por mol, composicion porcentual, balanza, pasar gramos a mol, retos',
  'estequiometria-proporciones': 'receta, regla de tres, cuantos gramos se forman, relacion molar, reactor, fabrica de amoniaco, haber, abono, fertilizante, retos',
  'estequiometria-limitante': 'limitante, exceso, reactivo que se acaba, completos, pan y vienesa, analogia, panes con queso, que reactivo sobra, globos, botellas, vinagre con bicarbonato, grafico que deja de subir, retos',
  'estequiometria-rendimiento': 'rendimiento porcentual, rendimiento real y teorico, zinc con sulfato de cobre',
  'estequiometria-fotosintesis': 'cuanto oxigeno produce una planta, glucosa y oxigeno',
  'estequiometria-formula': 'formula minima, analisis por combustion, porcentaje a formula',
  desafios: 'retos, juegos, practicar, ejercicios, actividades, jugar, tarea',
  'inicio-tarjetas': 'inicio, volver al inicio, portada, home, pantalla principal',
  'inicio-mapa': 'curriculum, objetivos de aprendizaje, oa, mapa, unidades, contenidos, planificacion',
};
const OTRAS_MOLECULAS = {
  h2o: 'agua de la llave, agua pura', nacl: 'sal de mar, sal de cocina', o2: 'oxigeno del aire', o3: 'capa de ozono', ch3oh: 'alcohol de quemar', c4h10: 'gas de encendedor', c2h2: 'acetileno',
  c2h4: 'etileno', c3h8: 'gas de balon, balon de gas', ch4: 'gas de cocina', nh3: 'amoniaco de limpieza', h2so4: 'acido de bateria', caoh2: 'cal apagada', cao: 'cal viva', mgoh2: 'leche de magnesia, antiacido',
  nano3: 'salitre', caso4: 'yeso', no: 'oxido nitrico', n2o: 'gas de la risa', hcn: 'acido cianhidrico', hf: 'acido fluorhidrico', h2s: 'olor a huevo podrido, acido sulfhidrico', naf: 'fluor de la pasta de dientes', glucosa: 'azucar de la uva', paracetamol: 'remedio para la fiebre', glicerol: 'glicerina', acetico: 'vinagre, acido del vinagre', urea: 'abono, orina',
};
const OTROS_ELEMENTOS = { W: 'tungsteno', Hg: 'mercurio de los termometros', Au: 'oro de las joyas', Na: 'sodio metalico', He: 'gas de los globos', Ne: 'letreros luminosos', Al: 'papel de aluminio', Cu: 'cables', Si: 'silicona, chips', C: 'carbon' };
const OTROS_TERMINOS = { balance: 'balancear, balanceo', 'cambio-fisico': 'cambio fisico', 'numero-atomico': 'numero atomico, z', 'numero-masico': 'numero masico, a', ph: 'acidez', esmog: 'smog', 'nom-stock': 'stock', 'nom-sistematica': 'sistematica', 'nom-tradicional': 'tradicional', pila: 'bateria', voltaje: 'tension', 'cuantico-m': 'modelo cuantico, modelo actual', avogadro: 'avogadro', choques: 'teoria de choques' };
const OTROS_EJEMPLOS = { 'enlace-ionico NaCl': 'sal, sal de mesa', 'enlace-formacion NaCl': 'sal de mesa', 'cotidianas-evidencias bicarbonato': 'volcan', 'reacciones agua': 'hidrogeno con oxigeno', 'vida-recursos litio': 'salmuera' };

/* ---------- los momentos que se buscan por su nombre ----------
   sección: [número del momento] o [número, título propio, 'otros nombres']. «Antes», «Se acercan» o «Muestra 2» no se buscan. */
const ESCENAS = {
  'materia-estados': [1, 2, [3, 'Vapor de agua']],
  'materia-mezclas': [[3, 'Disolver sal en agua', 'disolucion']],
  'entorno-litio': [[1, 'Salar', 'salmuera, piscinas del salar'], [2, 'Planta de litio'], [3, 'Batería de litio que se carga', 'cargar el celular']],
  'vida-carbono': [1, 2, 3, 4, [5, 'El CO₂ del aire desde 1750', 'cambio climatico']],
  'vida-nitrogeno': [1, 2, 3, 4, 5],
  'vida-cadenas': [4],
  'modelos-leyes': [[4, 'Las proporciones de Proust']],
  'modelos-thomson': [[2, 'Rayos catódicos entre placas cargadas'], [3, 'Rayos canales de Goldstein']],
  'modelos-bohr': [[3, 'El electrón absorbe energía y sube', 'salto cuantico'], [4, 'El electrón baja y emite luz']],
  'modelos-cuantico': [[1, 'Doble rendija con electrones', 'doble rendija'], 3],
  'atomo-armar': [1, [4, 'Quitar un electrón al carbono', 'formar un ion']],
  'atomo-isotopos': [1, 3, [4, 'Isótopos que se usan en medicina', 'radioterapia']],
  'atomo-particulas': [[1, '¿Cuánto pesan las partículas?'], [3, '¿Cuánto espacio ocupan las partículas?']],
  'tabla-tabla3d': [[1, 'Tabla por familias', 'grupos de la tabla'], [2, 'Tabla: metales y no metales'], [3, 'Tabla: radio atómico'], [4, 'Átomos a escala', 'tamano de los atomos']],
  'tabla-historia': [[1, 'Tríadas de Döbereiner'], [2, 'Espiral de Chancourtois'], [3, 'Octavas de Newlands'], [4, 'La tabla de Mendeléyev', 'mendeleiev, huecos de la tabla'], [5, 'El orden de Moseley']],
  'tabla-alcalinos': [1, 2, 3, 4, 5],
  'sustancias-alotropos': [[2, 'La luz UV separa el ozono', 'capa de ozono']],
  'enlace-metalico': [[4, 'Cristal de sal golpeado'], [5, 'Metal conectado a una pila']],
  'enlace-redes': [2, 3, 4, 5],
  'enlace-propiedades': [[3, '¿Conduce la electricidad?']],
  'fuerzas-polaridad': [[2, 'Cargas parciales y dipolo']],
  'fuerzas-puentes': [[1, 'Moléculas de agua en el hielo', 'por que flota el hielo']],
  'experimentos-electrica': [[2, 'Papelitos atraídos'], [3, 'Dos globos que se repelen'], 4],
  'experimentos-llama': [[1, 'Llama del sodio', 'llama amarilla'], [2, 'Llama del potasio', 'llama violeta'], [3, 'Llama del estroncio', 'llama roja'], [4, 'Llama del cobre', 'llama verde'], 5],
  'experimentos-calor': [[3, 'Cámara térmica']],
  'experimentos-conveccion': [2, [3, 'Radiación de una lámpara']],
  'experimentos-temperatura': [[2, 'Equilibrio térmico entre dos vasos'], [3, 'Escalas y cero absoluto', 'cero absoluto, 0 k'], [4, 'Aislantes durante 30 minutos', 'termo']],
  'cargas-electroscopio': [[4, 'Electrizar por contacto'], [5, 'Electrizar por inducción']],
  'cargas-riesgos': [1, 2],
  'circuitos-circuito': [[1, 'Ampolletas en serie'], [2, 'En serie, si falta una ampolleta'], [3, 'Ampolletas en paralelo'], [4, 'En paralelo, si falta una ampolleta']],
  'circuitos-casa': [[1, 'Sobrecarga', 'muchos enchufes'], 2, [3, 'Fuga a tierra', 'golpe de corriente'], 4],
  'generacion-panel': [[4, 'Panel solar en un día nublado']],
  'generacion-matriz': [[2, 'Fuentes renovables'], [3, 'Combustibles fósiles', 'petroleo']],
  'cotidianas-fermentacion': [[4, 'El pan', 'masa del pan'], [5, 'La levadura por dentro']],
  'cotidianas-combustion': [[1, 'Combustión completa', 'llama azul, cocina, quemador'], [3, 'Combustión incompleta', 'monoxido de carbono, llama amarilla'], [4, 'El motor', 'auto, bencina, tubo de escape'], [5, 'El calefactor en una pieza cerrada', 'intoxicacion por gas, estufa']],
  'cotidianas-oxidacion': [[4, 'Proteger un clavo del óxido', 'pintura, galvanizado']],
  'cotidianas-rapidez': [[2, 'Reacción en caliente'], [4, 'Reacción con catalizador'], [5, 'Sólido molido', 'superficie de contacto']],
  'cotidianas-neutralizacion': [[1, 'Repollo morado como indicador'], [4, 'Ácido y una gota de base']],
  'cotidianas-atmosfera': [[1, 'La Tierra sin gases de invernadero'], [3, 'El doble de CO₂', 'calentamiento global'], 4, [5, 'Esmog de invierno', 'smog, contaminacion']],
  'estequiometria-mol': [[3, 'Un mol de partículas'], 4, [5, 'Un mol en cada plato', 'balanza, hierro, azucar, mismo numero']],
  'estequiometria-molar': [[5, 'Dos masas en la balanza', 'agua, sal, pesar un mol']],
  'estequiometria-proporciones': [[5, 'El reactor de agua y amoníaco', 'haber, amoniaco, fabrica']],
  'estequiometria-limitante': [[1, 'Panes y vienesas', 'receta, completos, mesa de once'], 4, [5, 'El globo que deja de crecer', 'globos, botellas, bicarbonato']],
  'nomenclatura-fabrica': [[4, 'El paréntesis en la fórmula', 'hidroxido de calcio, cal apagada']],
  'nomenclatura-pigmentos': [[3, 'El amarillo que se aclara', 'cuadro antiguo, sulfuro de cadmio, sulfato de cadmio, van gogh']],
  'conservacion-abierto': [[4, 'La reacción con globo'], [5, 'El frasco con válvula', 'manometro, presion']],
  'conservacion-asado': [2],
};

/* ---------- los ejemplos de cada selector ---------- */
const ej = (id) => [['ejemplo', id]];
const conMenu = (parte) => (id) => [['elige', parte], ['ejemplo', id]];
const deFormacion = (sec) => FORMACION.filter((m) => m.sec === sec).map((m) => ({ id: m.id, t: m.nombre, f: m.f }));
const nombreMol = new Map([...FORMACION.map((m) => [m.f, m.nombre])]);
const simples = (l) => l.map((x) => ({ id: x.id, t: x.t || x.n || x.nombre }));
/** [sección, ejemplos { id, t, f, alt }, cómo se ponen, cuánto bajan respecto de los demás] */
const ejemplos = () => [
  ['enlace-covalente', deFormacion('covalente'), ej, 0],
  ['enlace-ionico', deFormacion('ionico'), ej, 0],
  ['enlace-formacion', EJEMPLOS.map((x) => ({ id: x.f, t: x.nombre || { 'Cl + 2 H': 'Cloro con dos hidrógenos', Metal: 'Mar de electrones', 'Gas noble': 'Gas noble junto al cloro' }[x.f] || x.f, f: x.nombre && x.f })), ej, 0.02],
  ['enlace-prediccion', EJ_VARIOS.map(([, n]) => ({ id: n, t: nombreMol.get(n) || { 'Ca(OH)₂': 'Hidróxido de calcio', 'CaCO₃': 'Carbonato de calcio', 'C, H, O y N': 'Un compuesto con C, H, O y N', CaO: 'Óxido de calcio', 'MgCl₂': 'Cloruro de magnesio', 'F₂': 'Flúor' }[n] || n, f: /^[A-Z][A-Za-z₀-₉()]*$/.test(n) && !/^(Metanol|Freón)$/.test(n) ? n : null })), ej, 0.06],
  ['enlace-octeto', FICHAS.filter((s) => !NO_DISP.includes(s)).map((s) => ({ id: s, t: `Regla del octeto: ${EL[s].n.toLowerCase()}` })), ej, 0.3],
  ['enlace-redes', Object.entries(REDES).map(([k, r]) => ({ id: k, t: `Red de ${k === 'nacl' ? 'sal' : r.n.toLowerCase()}`, alt: `red cristalina del ${r.n}, ${r.n}` })), (k) => [['gancho', 'red', k]], 0.05],
  ['fuerzas-geometria', GEOS.map(([k, forma, f, , ang]) => ({ id: k, t: `Forma ${forma.toLowerCase()}`, f, alt: `${forma}, ${ang.replace(',', '.')}` })), ej, 0.1],
  ['entorno-chon', CENTRO.map((k) => ({ id: k, t: MOL[k].n, f: MOL[k].f })), ej, 0.14],
  ['sustancias-zoom', SUSTANCIAS.map((s) => ({ id: s.id, t: `${s.t}: del vaso al átomo`, alt: s.t })), ej, 0.1],
  ['sustancias-alotropos', simples(ALOTROPOS), conMenu('Carbono'), -0.02],
  ['vida-cadenas', CADENAS.map((c) => ({ id: c.id, t: c.t, f: c.f, alt: c.idea })), conMenu('Formas'), 0.1],
  ['vida-traza', TRAZA.map((x) => ({ id: x.id, t: `${x.n} en el cuerpo`, alt: `falta de ${x.n}` })), (id) => [['gancho', 'fijar', id, 50]], 0.05],
  ['vida-recursos', RECURSOS.map((r) => ({ id: r.id, t: `${r.n} de Chile`, alt: `mineria del ${r.n}` })), ej, 0.02],
  ['modelos-cuatro', Object.entries(SIT).map(([id, s]) => ({ id, t: s.t })), ej, 0.1],
  ['conservacion-abierto', simples(Object.values(BALANZA)), ej, 0.1],
  ['cotidianas-evidencias', simples(CASOS), ej, 0.05],
  ['cotidianas-tipos', TIPOS.map((t) => ({ id: t.id, t: `Reacción de ${t.n.toLowerCase()}`, alt: t.n })), ej, 0],
  ['cargas-riesgos', RIESGOS.map((r) => ({ id: r.id, t: r.n, alt: r.corto })), ej, 0],
  ['generacion-pila', PILAS.map((p) => ({ id: p.id, t: p.n, alt: p.corto })), ej, 0],
  ['generacion-generador', CENTRALES.map((c) => ({ id: c.id, t: c.n, alt: c.n.replace(/^(Central|Parque) /, 'energia ') })), ej, 0],
  ['generacion-matriz', MATRIZ.map((m) => ({ id: m.id, t: `${m.n} en la matriz de Chile`, alt: `energia ${m.corto}` })), ej, 0.15],
  ['estequiometria-mol', MUESTRAS.map((m) => ({ id: m.f, t: `Un mol de ${m.n.toLowerCase()}`, f: m.f.length > 2 ? m.f : null })), (f) => [['elige', 'Convertir'], ['ejemplo', f]], 0.16],
  ['estequiometria-molar', OBJETIVOS.map((o) => ({ id: o.f, t: `Masa molar: ${o.n.toLowerCase()}`, f: o.f })), (f) => [['gancho', 'completa', f]], 0.12],
  ['estequiometria-proporciones', RECETAS.map((r) => ({ id: r.id, t: `Receta: ${r.n.toLowerCase()}` })), (id) => [['elige', 'En mol'], ['ejemplo', id]], 0.14],
  ['estequiometria-formula', simples(INCOGNITAS), ej, 0.1],
  ['nomenclatura-formacion', Object.entries(ARBOLES).map(([s, x]) => ({ id: s, t: `Árbol del ${x.t.toLowerCase()}`, alt: `oxidos del ${x.t}` })), ej, 0.15],
  ['nomenclatura-casa', COSAS.map((c) => ({ id: c.id, t: mayus(c.comun), f: c.f })), ej, 0],
  ['reacciones', REACCIONES.map((r) => ({ id: r.id, t: r.n })), (id) => [['selecciona', 'Reacción', id]], 0],
];

/* ---------- ajustes y herramientas ---------- */
export const ACCIONES = [
  ...TEMAS.map((t) => ({ id: `tema-${t.id}`, t: `Colores: ${t.nombre}`, d: 'Cambia los colores de la app', alt: { claro: 'modo claro, modo dia, fondo blanco', noche: 'modo noche, modo oscuro, tema oscuro, fondo negro', pizarra: 'modo pizarra', papel: 'modo papel, sepia', contraste: 'alto contraste, contraste, ver mejor', daltonismo: 'colores seguros, daltonismo, daltonico' }[t.id] || '' })),
  { id: 'letra-grande', t: 'Letra grande', d: 'Agranda el texto de «Leer», las fichas y el glosario', alt: 'agrandar la letra, texto grande, letra mas grande, no veo bien' },
  { id: 'letra-espacio', t: 'Lectura con más espacio', d: 'Letra más legible y más aire entre palabras', alt: 'mas espacio, dislexia, letra legible, atkinson' },
  { id: 'letra-comoda', t: 'Lectura cómoda', d: 'Un poco más de aire entre renglones', alt: 'leer mejor' },
  { id: 'letra-normal', t: 'Lectura de siempre', d: 'El texto vuelve a como estaba', alt: 'letra normal' },
  { id: 'atomos-senas', t: 'Símbolos sobre los átomos', d: 'Colores distinguibles y el símbolo escrito en cada átomo', alt: 'señas, colores distinguibles, daltonismo' },
  { id: 'sonido-no', t: 'Apagar el sonido', d: 'La app queda en silencio', alt: 'sin sonido, silencio, mudo, silenciar', si: (app) => app.conSonido() },
  { id: 'sonido-si', t: 'Encender el sonido', d: 'Vuelven los sonidos de la app', alt: 'con sonido, activar sonido, volumen, no se escucha', si: (app) => !app.conSonido() },
  { id: 'calma', t: 'Necesito calma', d: 'Quieta la app: sin movimientos ni sonidos', alt: 'modo calma, sin movimiento, me mareo, tranquilo, sin animaciones' },
  { id: 'interrogar', t: 'Practicar sin nombres', d: 'Cambia los nombres por números y los muestra de a uno', alt: 'interrogar al curso, sin etiquetas, esconder los nombres, tapar respuestas, preguntar, estudiar, prueba muda, autoevaluacion', si: (app) => app.modoId !== 'inicio' && !app.interrogar.activo },
  { id: 'interrogar', t: 'Volver a mostrar los nombres', d: 'Quita los números y deja la escena como siempre', alt: 'interrogar, sin etiquetas, practicar sin nombres', si: (app) => app.interrogar.activo },
  { id: 'rayar', t: 'Rayar sobre el modelo', d: 'Lápiz, flechas y círculos encima del 3D, que no se guardan', alt: 'pizarra, dibujar, lapiz, marcar, flecha, circulo, resaltador, destacador, anotar, subrayar, encerrar, señalar, seleccionar trazo, mover trazo', si: (app) => app.modoId !== 'inicio' && !app.pizarra.activa },
  { id: 'rayar', t: 'Dejar de rayar', d: 'Apaga la pizarra y borra los trazos', alt: 'pizarra, borrar pizarra, quitar trazos, dibujar', si: (app) => app.pizarra.activa },
  { id: 'compartir', t: 'Compartir esta vista', d: 'Un código QR y un enlace que abren lo mismo que se ve', alt: 'qr, codigo qr, enlace, link, copiar enlace, mandar a los estudiantes, abrir en el celular, un ejemplo por grupo, compartir la molecula que arme', si: (app) => app.modoId !== 'inicio' },
  { id: 'lamina', t: 'Crear lámina', d: 'Una imagen grande y limpia de lo que se ve, para guías y presentaciones', alt: 'guardar imagen, captura, foto, png, lamina, imprimir, guia, prueba, pauta, powerpoint, word, copiar imagen, fondo transparente, fondo blanco', si: (app) => app.modoId !== 'inicio' },
  { id: 'pegar-enlace', t: 'Abrir un enlace que me dieron', d: 'Pega el enlace y salta a la misma vista, sin internet', alt: 'pegar enlace, link, codigo, abrir vista compartida' },
  { id: 'preparar-curso', t: 'Preparar el curso', d: 'Un código para que cada celular guarde la app y la use sin internet', alt: 'instalar, instalar en el celular, sin internet, sin conexion, offline, modo avion, descargar la app, celulares del curso' },
  { id: 'docente', t: 'Modo docente', d: 'La pantalla para proyectar en la sala', alt: 'proyectar, presentar, modo profesor, modo clase, proyector, data', si: (app) => !app.ajustes.docente },
  { id: 'docente', t: 'Salir del Modo docente', d: 'Vuelve la pantalla con todos los botones', alt: 'modo docente', si: (app) => !!app.ajustes.docente },
  { id: 'completa', t: 'Pantalla completa', d: 'Usa toda la pantalla, o vuelve a la ventana', alt: 'agrandar la ventana' },
  { id: 'letreros-todos', t: 'Mostrar todos los letreros', d: 'Los nombres siempre a la vista en el 3D', alt: 'letreros, etiquetas, nombres' },
  { id: 'letreros-ninguno', t: 'Esconder los letreros', d: 'El 3D queda sin textos', alt: 'sin letreros, quitar etiquetas, sin nombres' },
  { id: 'piso', t: 'Piso con sombras', d: 'Pone o quita el piso del 3D', alt: 'suelo, sombra' },
  { id: 'ajustes', t: 'Ajustes', d: 'Colores, letra, sonido, controles y accesibilidad', alt: 'configuracion, opciones, preferencias, accesibilidad, teclas, controles, atajos' },
  { id: 'ayuda', t: 'Ayuda: cómo se usa', d: 'Los controles y las teclas de la app', alt: 'ayuda, instrucciones, como se usa, manual, tutorial, atajos de teclado' },
  { id: 'glosario', t: 'Glosario', d: 'Las palabras de la clase, explicadas', alt: 'diccionario, definiciones, significado, vocabulario' },
  { id: 'cuaderno', t: 'Cuaderno', d: 'Para anotar en esta sección', alt: 'apuntes, notas, anotar, escribir' },
  { id: 'ticket', t: 'Ticket de salida', d: 'Preguntas para cerrar la clase', alt: 'prueba, evaluacion, preguntas, quiz' },
  { id: 'para-docentes', t: 'Para docentes: ficha de esta sección', d: 'OA, errores frecuentes, preguntas y la clase en 5E', alt: 'ficha docente, guia didactica, planificacion, planificar, errores conceptuales, errores frecuentes, ideas previas, concepciones alternativas, 5e, ciclo 5e, secuencia de clase, objetivo de aprendizaje, bases curriculares, mineduc, johnstone, dua, pie' },
  { id: 'preguntas', t: 'Preguntas para el curso', d: 'Elegir, ordenar, editar o agregar las que se proyectan', alt: 'banco de preguntas, editar preguntas, agregar preguntas, crear preguntas, mis preguntas, alternativas, seleccion multiple, verdadero o falso, prediccion, guion de preguntas, cuestionario' },
  { id: 'secuencia', t: 'Secuencia de clase', d: 'Ordena la clase en pasos con minutos y la proyecta', alt: 'armar la clase, planificar la clase, plan de clase, pasos, minutos, tiempo, temporizador, cronometro, reloj, 45 minutos, 90 minutos, 5e, mi clase' },
  ...REGIONES.map((r) => ({ id: `region:${r.cod}`, t: `${r.n} hoy`, d: 'Qué pasa en la región, preguntas para investigar y fuentes', alt: `${r.alt}, mas informacion de la region, noticias, medio ambiente, investigar, fuentes, referencias apa`, peso: 0.25 })),
  { id: 'guia', t: 'Ideas para la clase', d: 'Sugerencias para usar la app con su curso', alt: 'guia docente, planificar, actividades para la clase' },
  { id: 'voz', t: 'Escuchar la explicación', d: 'La app lee en voz alta', alt: 'leer en voz alta, voz, audio, narrador' },
  // cada ajuste, por su nombre: abre Ajustes en su categoría y lo deja a la vista
  ...todosLosAjustes().map((x) => ({ id: `aj:${x.id}`, t: x.t, d: `Ajustes, ${x.donde}. ${x.d}`, alt: x.alt, peso: 0.3, ...(x.solo === 'web' ? { si: (app) => !!app.esWeb } : {}) })),
];

/* ---------- compuestos que se arman en la Fábrica ---------- */
const CATIONES = 'Li1 Na1 K1 Mg2 Ca2 Ba2 Al3 Zn2 Ag1 Fe2 Fe3 Cu1 Cu2 Pb2 Pb4 Sn2 Sn4 NH4 Cd2'.split(' '), ANIONES = 'O H Cl S OH NO3 SO4 CO3 PO4'.split(' ');
const nombresDe = (c) => [...new Set([c.nombres.tradicional, c.nombres.stock, c.nombres.sistematica, ...lista(c.comun), ...Object.values(c.tambien || {}).flat()].filter(Boolean))];
function compuesto(c, par) {
  const [t, ...alt] = nombresDe(c), stock = c.nombres.stock || t;
  return { id: `compuesto:${c.formula}`, tipo: 'compuesto', t: mayus(stock), f: bonita(c.formula), alt: [t, ...alt].filter((n) => n !== stock), d: 'Armarlo en la Fábrica de compuestos', va: { a: 'compuesto', par } };
}
let porFormula = null;
const libro = () => porFormula || (porFormula = new Map(todos().map((c) => [c.formula.toLowerCase(), c])));
/** Un compuesto que no está en la lista: por su fórmula (MnO2) o por su nombre (permanganato de potasio). null si no existe */
export function compuestoSuelto(consulta) {
  const q = consulta.trim(), junta = plano(q).replace(/\s/g, '');
  let c = null;
  if (/^[A-Za-z()\d]{2,14}$/.test(junta) && /\d|[A-Z].*[A-Z]/.test(junta)) {
    const par = paresDe([junta])[0]; // tal cual (MnO2); si no, sin mirar las mayúsculas (feo)
    c = par ? combinarIones(...par.split(' ')).c : libro().get(junta.toLowerCase());
  }
  if (!c && q.includes(' ') && q.length > 7) c = (buscarPorNombre(q)[0] || {}).c;
  const par = c && paresDe([c.formula])[0];
  return par ? compuesto(c, par.split(' ')) : null;
}

/* ---------- la lista entera ---------- */
export function armarIndice() {
  const l = [], poner = (e) => l.push({ ...e, alt: Array.isArray(e.alt) ? e.alt : lista(e.alt) });
  const nombre = new Map(), oas = new Map();
  for (const o of OAS) for (const [m, s] of o.secciones) { const k = claveSeccion(m, s); oas.set(k, `${oas.get(k) || ''} ${rotuloOA(o)}`); }
  // secciones y módulos
  for (const m of MODOS) {
    if (m.id === 'inicio') continue;
    const g = GRUPOS.find((x) => x.id === m.grupo).nombre, tema = (/^(Tema \d) · (.+)/.exec(g) || []), unidad = tema[1] ? [tema[1], tema[1].replace('Tema', 'Unidad'), tema[2]] : [];
    if (!m.subs) { nombre.set(m.id, m.nombre); poner({ id: `seccion:${m.id}`, tipo: 'seccion', t: m.nombre, alt: OTROS[m.id], claves: `${m.desc} ${oas.get(m.id) || ''}`, d: m.desc, va: { a: 'seccion', modo: m.id, sub: null } }); continue; }
    if (!m.subs.some((s) => s.nombre === m.nombre)) poner({ id: `modulo:${m.id}`, tipo: 'seccion', t: m.nombre, alt: unidad, claves: `${m.desc} ${m.subs.map((s) => s.nombre).join(' ')}`, peso: 0.04, d: `${m.subs.length} secciones · ${m.desc}`, va: { a: 'seccion', modo: m.id, sub: m.subs[0].id } });
    for (const s of m.subs) {
      const k = claveSeccion(m.id, s.id);
      nombre.set(k, s.nombre.replace(/ \((arrastrar|OA).*\)$/, ''));
      poner({ id: `seccion:${k}`, tipo: 'seccion', t: nombre.get(k), alt: OTROS[k], claves: `${m.nombre} ${s.nombre} ${oas.get(k) || ''}`, d: m.nombre, va: { a: 'seccion', modo: m.id, sub: s.id } });
    }
  }
  poner({ id: 'seccion:inicio-tarjetas', tipo: 'seccion', t: 'Pantalla de inicio', alt: OTROS['inicio-tarjetas'], d: 'Todos los módulos', va: { a: 'seccion', modo: 'inicio', sub: 'tarjetas' } });
  poner({ id: 'seccion:inicio-mapa', tipo: 'seccion', t: 'Mapa del currículum', alt: OTROS['inicio-mapa'], d: 'Los OA y sus secciones', va: { a: 'seccion', modo: 'inicio', sub: 'mapa' } });
  const ruta = (k) => { const [modo, sub = null] = k.split('-'); return { a: 'seccion', modo, sub }; };
  // ejemplos y momentos
  for (const [k, items, haz, peso] of ejemplos()) for (const x of items) poner({ id: `ejemplo:${k}:${x.id}`, tipo: 'ejemplo', t: x.t, f: x.f ? bonita(x.f) : null, alt: [...lista(x.alt), ...lista(OTROS_EJEMPLOS[`${k} ${x.f && k.startsWith('enlace') ? x.f : x.id}`])], claves: nombre.get(k), peso, d: `En «${nombre.get(k)}»`, va: { ...ruta(k), haz: haz(x.id), ej: x.id } });
  for (const [k, cuales] of Object.entries(ESCENAS)) for (const c of cuales) {
    const [n, t, alt] = [].concat(c), m = MOMENTOS[k].m[n - 1];
    poner({ id: `escena:${k}:${n}`, tipo: 'escena', t: t || m.n, alt, claves: nombre.get(k), d: `En «${nombre.get(k)}»`, va: { ...ruta(k), haz: m.haz, momento: n - 1 } });
  }
  // moléculas, con los nombres que también les da la Fábrica
  const puestas = new Set();
  for (const m of MOLECULAS) {
    const ion = /[⁺⁻]$/.test(m.f), c = ion ? null : libro().get(m.f.toLowerCase());
    puestas.add(m.f);
    poner({ id: `molecula:${m.k}`, tipo: 'molecula', t: m.n, f: bonita(m.f), alt: [...(ALIAS[m.k] || []), ...lista(OTRAS_MOLECULAS[m.k]), ...(c ? nombresDe(c).filter((n) => n !== m.n.toLowerCase()) : []), ...(ion ? [`ion ${m.n}`] : [])], claves: ion ? 'ion poliatomico' : '', d: 'Ponerla en el Laboratorio libre', va: { a: 'molecula', k: m.k } });
  }
  for (const cat of CATIONES) for (const an of ANIONES) {
    let c; try { c = combinarIones(cat, an).c; } catch (_) { continue; } // no todos los pares existen
    if (puestas.has(c.formula)) continue;
    puestas.add(c.formula); poner(compuesto(c, [cat, an]));
  }
  // elementos
  const VARIAS = { Fe: [2, 3], Cu: [1, 2], Pb: [2, 4], Sn: [2, 4] };
  for (const e of ELEMENTOS) {
    const cargas = VARIAS[e.s] || (e.ion ? [e.ion[0]] : []);
    poner({ id: `elemento:${e.s}`, tipo: 'elemento', t: e.n, f: e.s, num: e.z, formas: cargas.filter(Boolean).map((q) => `${e.s}${Math.abs(q) > 1 ? SUPS[Math.abs(q)] : ''}${q > 0 ? '⁺' : '⁻'}`), alt: OTROS_ELEMENTOS[e.s], claves: `elemento ${e.serie} ${e.clase} ${e.est}`, d: `Número atómico ${e.z}. Ver su ficha en la tabla`, va: { a: 'elemento', s: e.s } });
  }
  for (const t of TERMINOS) poner({ id: `concepto:${t.id}`, tipo: 'concepto', t: t.t, alt: [t.t.replace(/ \(.*\)$/, ''), ...lista(OTROS_TERMINOS[t.id])].filter((x) => x !== t.t), claves: t.claves, peso: t.eje === 'Habilidad' ? 0.2 : 0, d: 'Qué significa, en el glosario', va: { a: 'concepto', id: t.id } });
  for (const o of OAS) poner({ id: `oa:${o.id}`, tipo: 'oa', t: `${rotuloOA(o)} · ${o.corto}`, alt: [rotuloOA(o), o.num ? `oa${o.num}` : '', o.corto].filter(Boolean), claves: `${o.eje} ${o.claves}`, d: `${o.eje || 'Repaso'} · ver sus secciones en el mapa`, va: { a: 'oa', id: o.id } });
  ACCIONES.forEach((a, i) => poner({ id: `ajuste:${i}`, tipo: 'ajuste', t: a.t, alt: a.alt, d: a.d, si: a.si, va: { a: 'accion', id: a.id } }));
  return l;
}

/** Las secciones que calzan con lo escrito, para el buscador del menú: { 'enlace/covalente', … }. Suma las de los OA que calzan, con la misma
 *  regla de la pantalla de inicio */
export const seccionesDe = (q) => new Set([...buscador().buscar(q, { max: 200, filtro: (e) => e.tipo === 'seccion' }).l.map(({ e }) => [e.va.modo, e.id.startsWith('modulo:') ? null : e.va.sub]),
  ...buscarOA(q, 'todos').flatMap((o) => o.secciones)].map(([m, s]) => `${m}/${s || ''}`));

let motor = null;
/** El buscador, armado la primera vez que se pide */
export const buscador = () => motor || (motor = crearBuscador(armarIndice()));
export const entrada = (id) => buscador().entradas.find((e) => e.id === id);
/** Busca en todo; si no hay nada, prueba si es un compuesto que la Fábrica sabe armar */
export function buscarTodo(q, opciones) {
  const r = buscador().buscar(q, opciones);
  if (r.total && !r.cerca) return r;
  const e = compuestoSuelto(q);
  return e ? { l: [{ e, nota: 0 }], total: 1, cerca: false } : r;
}
