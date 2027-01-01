// Objetivos de aprendizaje (OA) del currículum chileno y las secciones que trabajan cada uno.
// Lo usan la pantalla de inicio (filtro por curso, buscador por OA y mapa) y el menú.
// Los textos son un resumen del objetivo, no la cita literal, salvo los OA 8, 9, 13 y 15 de 8.° básico y los OA 17 a 20 de 1.° medio (texto de Currículum Nacional).
export const CURSOS = [
  { id: '8', nombre: '8.° básico' },
  { id: '1m', nombre: '1.° medio' },
];

// secciones: [modo, sub]. Un modo sin partes lleva sub = null.
// oficial (1.6.0): [texto, puntos] tal como están en las Bases Curriculares 2015 (7.° básico a 2.° medio), págs. 150 a 159. Lo muestra «Para docentes».
// Donde no aparece, `texto` ya es el literal: textoOficial(o) lo resuelve. No entra en el buscador.
export const OAS = [
  { id: '7r', curso: '8', num: null, eje: 'Repaso', corto: 'Repaso de 7.° básico: la materia',
    texto: 'Modelo de partículas, estados de la materia, sustancias puras y mezclas.',
    claves: 'materia particulas estados solido liquido gas mezclas sustancia pura calentamiento',
    secciones: [['materia', 'estados'], ['materia', 'mezclas']] },

  { id: '8-8', curso: '8', num: 8, eje: 'Física', corto: 'Fuerzas eléctricas',
    texto: 'Analizar las fuerzas eléctricas, considerando: los tipos de electricidad; los métodos de electrización (fricción, contacto e inducción); la planificación, conducción y evaluación de experimentos para evidenciar las interacciones eléctricas; y la evaluación de los riesgos en la vida cotidiana y las posibles soluciones.',
    oficial: ['Analizar las fuerzas eléctricas, considerando:', ['Los tipos de electricidad.', 'Los métodos de electrización (fricción, contacto e inducción).', 'La planificación, conducción y evaluación de experimentos para evidenciar las interacciones eléctricas.', 'La evaluación de los riesgos en la vida cotidiana y las posibles soluciones.']],
    claves: 'electricidad estatica cargas friccion contacto induccion globo electrica fuerzas electricas fisica electroscopio tierra riesgos rayo tormenta pararrayos faraday auto bencinera chispa seguridad',
    secciones: [['cargas', 'electroscopio'], ['cargas', 'riesgos'], ['experimentos', 'electrica'], ['experimentos', 'globo']] },
  { id: '8-9', curso: '8', num: 9, eje: 'Física', corto: 'Generación de electricidad',
    texto: 'Investigar, explicar y evaluar las tecnologías que permiten la generación de energía eléctrica, como ocurre en pilas o baterías, en paneles fotovoltaicos y en generadores (eólicos, hidroeléctricos o nucleares, entre otros).',
    claves: 'generacion energia electrica pila pilas bateria baterias zinc cobre limon panel paneles fotovoltaico solar silicio generador iman bobina central centrales hidroelectrica eolica termica nuclear geotermica turbina matriz chile renovable carbon gas fuentes impacto',
    secciones: [['generacion', 'pila'], ['generacion', 'panel'], ['generacion', 'generador'], ['generacion', 'matriz']] },
  { id: '8-10', curso: '8', num: 10, eje: 'Física', corto: 'Circuitos eléctricos',
    texto: 'Circuitos en serie y en paralelo y el circuito de la casa: energía, voltaje, corriente, potencia, resistencia y eficiencia energética.',
    oficial: ['Analizar un circuito eléctrico domiciliario y comparar experimentalmente los circuitos eléctricos, en serie y en paralelo, en relación con la:', ['Energía eléctrica.', 'Diferencia de potencial.', 'Intensidad de corriente.', 'Potencia eléctrica.', 'Resistencia eléctrica.', 'Eficiencia energética.']],
    claves: 'circuito circuitos serie paralelo voltaje corriente resistencia potencia energia kwh boleta automatico diferencial eficiencia ampolleta multimetro casa electricidad fisica',
    secciones: [['circuitos', 'circuito'], ['circuitos', 'casa']] },
  { id: '8-11', curso: '8', num: 11, eje: 'Física', corto: 'Calor y temperatura',
    texto: 'El calor como transferencia de energía térmica entre cuerpos.',
    oficial: ['Desarrollar modelos e investigaciones experimentales que expliquen el calor como un proceso de transferencia de energía térmica entre dos o más cuerpos que están a diferentes temperaturas, o entre una fuente térmica y un objeto, considerando:', ['Las formas en que se propaga (conducción, convección y radiación).', 'Los efectos que produce (cambio de temperatura, deformación y cambio de estado, entre otros).', 'La cantidad de calor cedida y absorbida en un proceso térmico.', 'Objetos tecnológicos que protegen de altas o bajas temperaturas a seres vivos y objetos.', 'Su diferencia con la temperatura (a nivel de sus partículas).', 'Mediciones de temperatura, usando termómetro y variadas escalas, como Celsius, Kelvin y Fahrenheit, entre otras.']],
    claves: 'calor temperatura conduccion conveccion radiacion equilibrio celsius kelvin fahrenheit aislantes energia termica fisica',
    secciones: [['experimentos', 'calor'], ['experimentos', 'conveccion'], ['experimentos', 'temperatura'], ['materia', 'estados']] },

  { id: '8-12', curso: '8', num: 12, eje: 'Química', corto: 'Historia de los modelos atómicos',
    texto: 'Cómo cambió el conocimiento de la materia: Dalton, Thomson, Rutherford, Bohr y otros aportes.',
    oficial: ['Investigar y analizar cómo ha evolucionado el conocimiento de la constitución de la materia, considerando los aportes y las evidencias de:', ['La teoría atómica de Dalton.', 'Los modelos atómicos desarrollados por Thomson, Rutherford y Bohr, entre otros.']],
    claves: 'modelos atomicos democrito leucipo lavoisier proust dalton thomson millikan rutherford bohr cuantico chadwick historia atomo neutron electron cuatro elementos llama',
    secciones: [['modelos', 'cuatro'], ['modelos', 'democrito'], ['modelos', 'leyes'], ['modelos', 'dalton'], ['modelos', 'thomson'], ['modelos', 'millikan'], ['modelos', 'rutherford'], ['modelos', 'bohr'], ['modelos', 'cuantico'], ['modelos', 'chadwick'], ['modelos', 'comparar'], ['atomo', 'armar'], ['atomo', 'particulas'], ['experimentos', 'llama']] },
  { id: '8-13', curso: '8', num: 13, eje: 'Química', corto: 'Átomos que forman sustancias',
    texto: 'Desarrollar modelos que expliquen que la materia está constituida por átomos que interactúan, generando diversas partículas y sustancias.',
    claves: 'enlace molecula covalente ionico metalico octeto lewis geometria polaridad puentes hidrogeno atomos particulas sustancias elemento compuesto mezcla zoom vaso alotropos ozono oxigeno carbono diamante grafito grafeno fulereno red iones nucleo electrosfera',
    secciones: [['sustancias', 'zoom'], ['sustancias', 'clasificar'], ['sustancias', 'alotropos'], ['enlace', 'formacion'], ['enlace', 'octeto'], ['enlace', 'prediccion'], ['enlace', 'covalente'], ['enlace', 'ionico'], ['enlace', 'metalico'], ['enlace', 'redes'], ['enlace', 'propiedades'], ['fuerzas', 'geometria'], ['fuerzas', 'polaridad'], ['fuerzas', 'puentes'], ['fuerzas', 'dipolo'], ['libre', null]] },
  { id: '8-14', curso: '8', num: 14, eje: 'Química', corto: 'Tabla periódica',
    texto: 'La tabla como modelo para predecir propiedades y enlaces de los elementos.',
    oficial: ['Usar la tabla periódica como un modelo para predecir las propiedades relativas de los elementos químicos basándose en los patrones de sus átomos, considerando:', ['El número atómico.', 'La masa atómica.', 'La conductividad eléctrica.', 'La conductividad térmica.', 'El brillo.', 'Los enlaces que se pueden formar.']],
    claves: 'tabla periodica metales no metales metaloides numero atomico masa conductividad isotopos configuracion alcalinos litio sodio potasio mendeleiev',
    secciones: [['tabla', 'tabla3d'], ['tabla', 'historia'], ['tabla', 'propiedades'], ['tabla', 'alcalinos'], ['tabla', 'armar'], ['atomo', 'isotopos'], ['atomo', 'armar'], ['libre', null]] },
  { id: '8-15', curso: '8', num: 15, eje: 'Química', corto: 'Elementos en el entorno y seres vivos',
    texto: 'Investigar y argumentar, en base a evidencias, que existen algunos elementos químicos más frecuentes en la Tierra que son comunes en los seres vivos y son soporte para la vida, como el carbono, el hidrógeno, el oxígeno y el nitrógeno.',
    oficial: ['Investigar y argumentar, basándose en evidencias, que existen algunos elementos químicos más frecuentes en la Tierra que son comunes en los seres vivos y son soporte para la vida, como el carbono, el hidrógeno, el oxígeno y el nitrógeno.', []],
    claves: 'elementos entorno universo cuerpo aire corteza oceano carbono hidrogeno oxigeno nitrogeno biomoleculas litio chile ciclo co2 fotosintesis respiracion silicio cadenas hidrocarburos traza bioelementos hierro yodo fluor zinc anemia bocio recursos cobre salitre mineria',
    secciones: [['vida', 'tierra'], ['vida', 'carbono'], ['vida', 'nitrogeno'], ['vida', 'cadenas'], ['vida', 'traza'], ['vida', 'recursos'], ['entorno', 'universo'], ['entorno', 'cuerpo'], ['entorno', 'aire'], ['entorno', 'corteza'], ['entorno', 'chon'], ['entorno', 'bio'], ['entorno', 'litio']] },

  { id: '1m-17', curso: '1m', num: 17, eje: 'Química', corto: 'Reacciones en la vida diaria',
    texto: 'Investigar experimentalmente y explicar, usando evidencias, que la fermentación, la combustión provocada por un motor y un calefactor, y la oxidación de metales, entre otras, son reacciones químicas presentes en la vida diaria.',
    oficial: ['Investigar experimentalmente y explicar, usando evidencias, que la fermentación, la combustión provocada por un motor y un calefactor, y la oxidación de metales, entre otras, son reacciones químicas presentes en la vida diaria, considerando:', ['La producción de gas, la formación de precipitados, el cambio de temperatura, color y olor, y la emisión de luz, entre otros.', 'La influencia de la cantidad de sustancia, la temperatura, el volumen y la presión en ellas.', 'Su representación simbólica en ecuaciones químicas.', 'Su impacto en los seres vivos y el entorno.']],
    claves: 'reaccion vida diaria cambio fisico quimico evidencias fermentacion levadura globo pan combustion completa incompleta monoxido hollin motor calefactor oxidacion clavo herrumbre corrosion metales rapidez velocidad factores choques colisiones catalizador superficie tipos sintesis descomposicion sustitucion neutralizacion acido base ph repollo indicador efecto invernadero lluvia acida esmog smog ozono contaminacion llama',
    secciones: [['cotidianas', 'evidencias'], ['cotidianas', 'fermentacion'], ['cotidianas', 'combustion'], ['cotidianas', 'oxidacion'], ['cotidianas', 'rapidez'], ['cotidianas', 'tipos'], ['cotidianas', 'neutralizacion'], ['cotidianas', 'atmosfera'], ['reacciones', null]] },
  { id: '1m-18', curso: '1m', num: 18, eje: 'Química', corto: 'Conservación de la materia',
    texto: 'Desarrollar un modelo que describa cómo el número total de átomos no varía en una reacción química y cómo la masa se conserva aplicando la ley de la conservación de la materia.',
    claves: 'conservacion masa materia lavoisier balanza balance ecuacion atomos reaccion sistema abierto cerrado globo bicarbonato vinagre gas virutilla acero precipitado asado carbon empuje error fuga laboratorio',
    secciones: [['conservacion', 'abierto'], ['conservacion', 'asado'], ['conservacion', 'datos'], ['reacciones', null], ['modelos', 'leyes']] },
  { id: '1m-19', curso: '1m', num: 19, eje: 'Química', corto: 'Formación de compuestos',
    texto: 'Explicar la formación de compuestos binarios y ternarios, considerando las fuerzas eléctricas entre partículas y la nomenclatura inorgánica correspondiente.',
    claves: 'compuestos binarios ternarios ionico oxido oxidos anhidrido hidruro hidracido hidroxido hidroxidos oxoacido oxacido oxosal oxisal sal sales binaria ternaria peroxido nomenclatura tradicional stock iupac sistematica prefijos romano estado oxidacion valencia carga neta cpk ion cation anion amonio excepciones hipoclorito cloro soda caustica cal yeso salitre bicarbonato red',
    secciones: [['nomenclatura', 'fabrica'], ['nomenclatura', 'estados'], ['nomenclatura', 'formacion'], ['nomenclatura', 'clasificar'], ['nomenclatura', 'nombres'], ['nomenclatura', 'casa'], ['nomenclatura', 'pigmentos'], ['enlace', 'ionico'], ['enlace', 'redes'], ['libre', null]] },
  { id: '1m-20', curso: '1m', num: 20, eje: 'Química', corto: 'Relaciones cuantitativas (estequiometría)',
    texto: 'Establecer relaciones cuantitativas entre reactantes y productos en reacciones químicas (estequiometría) y explicar la formación de compuestos útiles para los seres vivos, como la formación de la glucosa en la fotosíntesis.',
    claves: 'mol moles docena quimica avogadro particulas moleculas gramos masa molar composicion porcentual porcentaje coeficientes proporciones definidas multiples proust dalton receta reactivo limitante exceso sobrante sobra rendimiento teorico real amoniaco haber abono lluvia acida cobre sulfato fotosintesis co2 balance formula empirica molecular porcentual combustion multiplicador analisis',
    secciones: [['estequiometria', 'mol'], ['estequiometria', 'molar'], ['estequiometria', 'proporciones'], ['estequiometria', 'limitante'], ['estequiometria', 'rendimiento'], ['estequiometria', 'fotosintesis'], ['estequiometria', 'formula'], ['reacciones', null], ['modelos', 'leyes'], ['modelos', 'dalton']] },
];

export const textoOficial = (o) => (o.num == null ? null : { texto: o.oficial ? o.oficial[0] : o.texto, puntos: o.oficial ? o.oficial[1] : [] });
// Habilidades de investigación científica que citan las fichas para docentes, con su texto de las Bases Curriculares
export const HABILIDADES_OA = {
  '8': {
    a: 'Observar y describir objetos, procesos y fenómenos del mundo natural y tecnológico, usando los sentidos.',
    c: 'Formular y fundamentar predicciones basadas en conocimiento científico.',
    i: 'Crear, seleccionar, usar y ajustar modelos simples, en forma colaborativa, para apoyar explicaciones de eventos frecuentes y regulares.',
    j: 'Examinar los resultados de una investigación científica para plantear inferencias y conclusiones.',
  },
  '1m': {
    c: 'Formular y fundamentar hipótesis comprobables, basándose en conocimiento científico.',
    d: 'Planificar diversos diseños de investigaciones experimentales que den respuesta a una pregunta y/o problema sobre la base de diversas fuentes de información científica.',
    f: 'Conducir rigurosamente investigaciones científicas para obtener evidencias precisas y confiables con el apoyo de las TIC.',
    h: 'Organizar datos cuantitativos y/o cualitativos con precisión, fundamentando su confiabilidad, y presentarlos en tablas, gráficos, modelos u otras representaciones, con la ayuda de las TIC.',
    i: 'Crear, seleccionar, usar y ajustar modelos para describir mecanismos y para predecir y apoyar explicaciones sobre las relaciones entre las partes de un sistema.',
    j: 'Analizar y explicar los resultados de una investigación científica, para plantear inferencias y conclusiones.',
  },
};

export const rotuloOA = (o) => (o.num == null ? 'Repaso 7.°' : `OA ${o.num}`);

const sin = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const sinTildes = sin;

// OA que trabaja un modo (según las secciones declaradas arriba)
export const oasDeModo = (id) => OAS.filter(o => o.secciones.some(s => s[0] === id));
export const cursosDeModo = (id) => [...new Set(oasDeModo(id).map(o => o.curso))];

// Busca por número ("OA 12", "oa12", "12") o por palabras ("tabla", "electricidad").
// No hacen falta tildes, y si una palabra tiene una letra de menos, de más o cambiada ("clor" por "calor")
// se busca por parecido. Los resultados salen ordenados: primero los que calzan tal cual.
export function buscarOA(consulta, curso = 'todos') {
  const base = OAS.filter(o => curso === 'todos' || o.curso === curso);
  const q = sin((consulta || '').trim());
  if (!q) return base;
  const m = q.match(/^(?:oa)?\s*0*(\d{1,2})$/);
  if (m) return base.filter(o => o.num === +m[1]);
  if (q === 'oa') return base;
  const palabras = q.replace(/\boa\s*(\d+)/g, 'oa$1').split(/[^a-z0-9]+/).filter(Boolean);
  if (!palabras.length) return base;
  return base
    .map((o) => {
      let total = 0;
      for (const p of palabras) {
        const n = nota(p, palabrasDe(o));
        if (n === null) return null;
        total += n;
      }
      return { o, total };
    })
    .filter(Boolean)
    .sort((a, b) => a.total - b.total) // el orden es estable: a igual nota se mantiene el del currículum
    .map(x => x.o);
}

const memo = new Map();
function palabrasDe(o) {
  if (!memo.has(o.id)) memo.set(o.id, sin(`oa${o.num ?? ''} ${o.eje} ${o.corto} ${o.texto} ${o.claves}`).split(/[^a-z0-9]+/).filter(Boolean));
  return memo.get(o.id);
}
let todas = null;
const vocabulario = () => todas || (todas = new Set(OAS.flatMap(palabrasDe)));

const nota = (p, lista) => notaPalabra(p, lista, vocabulario());

// Las mismas reglas las usa el glosario. 0: la palabra empieza igual; 1 o 2: se parece (letras de diferencia);
// null: no tiene que ver. vocab: todas las palabras bien escritas del texto en que se busca.
export function notaPalabra(p, lista, vocab) {
  if (lista.some(w => w === p || (p.length !== 4 && w.startsWith(p)))) return 0;
  // cuatro letras que empiezan una palabra pesan igual que un error de tecleo: “clor” puede ser cloro o calor
  if (p.length === 4 && lista.some(w => w.startsWith(p))) return 1;
  // no se adivina con números, con palabras muy cortas ni con palabras que ya están bien escritas
  if (p.length < 4 || /\d/.test(p) || vocab.has(p)) return null;
  const max = p.length >= 7 ? 2 : 1;
  let mejor = null;
  for (const w of lista) {
    if (w.length < 4 || (p.length === 4 && w[0] !== p[0])) continue;
    let d = distancia(p, w);
    // palabra a medio escribir y con un error: se compara con el comienzo
    if (p.length >= 5 && w.length > p.length) d = Math.min(d, distancia(p, w.slice(0, p.length)), distancia(p, w.slice(0, p.length + 1)));
    if (d <= max && (mejor === null || d < mejor)) mejor = d;
  }
  return mejor;
}

// Letras que hay que agregar, quitar, cambiar o intercambiar (vecinas) para pasar de una palabra a la otra
export function distancia(a, b) {
  let antes = null, previa = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const fila = [i];
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(previa[j] + 1, fila[j - 1] + 1, previa[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, antes[j - 2] + 1);
      fila.push(v);
    }
    antes = previa; previa = fila;
  }
  return previa[b.length];
}
