// Modo docente 2.0 · los momentos de cada sección y su pregunta.
// Cada momento dice con qué controles de la propia sección se arma (momentos.js sabe hacer cada paso):
//   toca / elige / pon   un botón, una opción o un interruptor, por su texto (siHay: solo si el ejemplo lo tiene)
//   ejemplo / suyo       un ejemplo del selector, o el que eligió el docente
//   tramo / paso / inicio / fijar   el reproductor: correr de un paso a otro y detenerse, quedar quieto al inicio de uno…
//   gancho               una función que la escena deja en app.ganchos (donde no hay un botón que sirva)
//   clic                 un objeto 3D, por su nombre
// Regla: cada momento fija todo lo que necesita, así ir directo al 4 deja lo mismo que pasar por 1, 2 y 3.
//   reabrir: la sección parte de nuevo antes de cada momento (donde las acciones se suman)
//   espera: el primer momento es una acción; al entrar, la escena espera
//   parte: el ejemplo con que se entra · ejemplo: se puede cambiar desde la franja · sonEjemplos: los momentos son ejemplos
//   ver: lo que además queda a la vista (ecuacion, hoja, centro, relato) · rep: el nombre se lee del reproductor
// Las preguntas que ya viven en la app no se copian: «de» dice dónde están ('cierre:*' es la del ejemplo a la vista).
const m = (n, ...haz) => ({ n, haz });
const con = (extra, momento) => Object.assign(momento, extra);
const predecir = (en, p) => ({ en, tipo: 'predecir', ...p });
const observar = (en, p) => ({ en, tipo: 'observar', ...p });
const explicar = (en, p) => ({ en, tipo: 'explicar', ...p });
const TODO = ['tramo', 0, 'fin']; // la animación completa
const comparar = (v) => ['pon', 'Comparar los 4', v], ordenar = (v) => ['pon', 'Ordenar para contar (tabla de 10 × 10)', v];
const lugar = (n, p) => ({ m: [m(n, comparar(false), ordenar(false)), m('Ordenados para contar', comparar(false), ordenar(true)), m('Los 4 lugares lado a lado', ordenar(false), comparar(true))], p });

export const MOMENTOS = {
  libre: {
    espera: true, // no toca lo que hay en el espacio hasta que se pide un momento
    m: [m('Una molécula de agua', ['gancho', 'momento', 1]), m('Los átomos se acomodan solos', ['gancho', 'momento', 2]), m('¿Qué construimos?', ['gancho', 'momento', 3])],
    p: predecir(1, { q: 'Vamos a unir hidrógenos a un carbono. ¿Cuántos aceptará? ¿Por qué no más?', r: 'Cuatro: el carbono comparte sus 4 electrones de valencia y completa 8.' }),
  },

  /* ---------- la materia ---------- */
  'materia-estados': {
    m: [m('Hielo', ['toca', 'Hielo (−20 °C)']), m('Agua líquida', ['toca', 'Agua (25 °C)']), m('Vapor', ['toca', 'Vapor (120 °C)'])],
    p: predecir(2, { de: 'ticket:7r#1' }),
  },
  'materia-mezclas': {
    m: [m('Cajas con partículas', ['elige', 'Ver las cajas']), m('Clasificar muestras', ['elige', 'Clasificar (arrastrar)']), m('Disolver en agua', ['toca', 'Disolver en agua'])],
    p: predecir(3, { q: 'Echamos sal al agua y deja de verse. ¿Desapareció? ¿Cómo lo comprobarían?', r: 'No: sus partículas quedan repartidas entre las del agua. La masa es la misma y, si el agua se evapora, la sal vuelve a verse.' }),
  },

  /* ---------- de qué está hecho el entorno ---------- */
  'entorno-universo': lugar('100 átomos del universo', predecir(1, { q: 'Si tomamos 100 átomos del universo al azar, ¿cuántos serán de hidrógeno?', r: 'Unos 92 de cada 100.' })),
  'entorno-cuerpo': lugar('100 átomos del cuerpo', explicar(2, { q: '¿Por qué el hidrógeno es el átomo que más se repite en el cuerpo?', r: 'Porque el agua y casi todas las moléculas del cuerpo lo llevan: son 62 de cada 100 átomos.' })),
  'entorno-aire': lugar('100 moléculas de aire', predecir(1, { q: 'Al respirar, ¿qué gas entra en mayor cantidad?', r: 'Nitrógeno: cerca de 78 de cada 100 moléculas. El oxígeno es cerca de 21.' })),
  'entorno-corteza': {
    m: [m('Masa de la corteza', comparar(false)), m('Los 4 lugares lado a lado', comparar(true))],
    p: explicar(1, { q: 'El oxígeno es casi la mitad de la masa de las rocas. ¿Dónde está, si no es gas?', r: 'Unido al silicio, al aluminio y a otros elementos: ahí no es O₂.' }),
  },
  'entorno-chon': {
    m: [m('Glucosa al centro', ['ejemplo', 'glucosa']), m('Metano al centro', ['ejemplo', 'ch4']), m('Etanol al centro', ['ejemplo', 'etanol']), m('Volver a ordenar', ['ejemplo', 'etanol'], ['toca', 'Volver a ordenar'])],
    p: observar(1, { q: 'Sigan un carbono y un hidrógeno: ¿cuántos enlaces forma cada uno?', r: 'El carbono 4 y el hidrógeno 1, en todas las moléculas de la escena.' }),
  },
  'entorno-bio': {
    m: [[false, false, 'Moléculas sin nombre'], [false, true, 'Con nombres'], [true, true, 'Con símbolos']].map(([s, n, t]) => m(t, ['pon', 'Símbolos de los átomos', s], ['pon', 'Nombres', n])),
    p: observar(3, { q: '¿Qué elementos se repiten en casi todas estas moléculas?', r: 'Carbono, hidrógeno y oxígeno; algunas también llevan nitrógeno, fósforo o azufre.' }),
  },
  'entorno-litio': {
    reabrir: true,
    m: [m('Salar', ['elige', '1 · Salar']), m('Planta', ['elige', '2 · Planta']), m('Batería que se carga', ['elige', '3 · Batería'], ['gancho', 'cargada', 0.15], ['toca', '⚡ Cargar']), m('Batería en uso', ['elige', '3 · Batería'], ['gancho', 'cargada', 1], ['toca', 'Usar el celular'])],
    p: predecir(1, { q: 'El sol evaporará el agua de estas piscinas. ¿Qué pasará con el litio disuelto?', r: 'Se queda en la salmuera: solo se evapora el agua. Por eso el litio pasa de 0,2 % a cerca de 6 %.' }),
  },

  /* ---------- la química de la vida ---------- */
  'vida-tierra': {
    m: [m('Cuerpo y corteza', ['elige', 'Corteza']), m('Cuerpo y agua', ['elige', 'Agua']), m('Cuerpo y aire', ['elige', 'Aire'])],
    p: predecir(1, { de: 'cierre:carbono' }),
  },
  'vida-carbono': {
    espera: true,
    m: [...[['Fotosíntesis', 0], ['Alimentación', 1], ['Respiración', 2], ['Combustión', 5]].map(([t, i]) => m(t, ['elige', 'El ciclo'], ['tramo', i])), m('El aire desde 1750', ['elige', 'El aire cambia'], TODO)],
    p: explicar(5, { de: 'cierre:extra' }),
  },
  'vida-nitrogeno': {
    espera: true,
    m: [['Fijación', 0], ['Nitrificación', 1], ['Asimilación', 2], ['Descomposición', 4], ['Desnitrificación', 5]].map(([t, i]) => m(t, ['tramo', i])),
    p: explicar(1, { de: 'cierre:triple' }),
  },
  'vida-cadenas': {
    m: [...[['Cadena recta', 'butano'], ['Cadena ramificada', 'isobutano'], ['Anillo', 'ciclohexano']].map(([t, id]) => m(t, ['elige', 'Formas'], ['ejemplo', id])),
      m('Cadena de silicio', ['elige', 'Carbono o silicio'], ['inicio']), m('Le entra aire', ['elige', 'Carbono o silicio'], TODO)],
    p: explicar(5, { de: 'cierre:base' }),
  },
  'vida-traza': {
    ejemplo: true, sonEjemplos: true,
    m: [['Hierro', 'Fe'], ['Yodo', 'I'], ['Flúor', 'F'], ['Zinc', 'Zn']].map(([t, id]) => m(t, ['gancho', 'fijar', id, 50])),
    p: explicar(1, { de: 'cierre:que' }),
  },
  'vida-recursos': {
    ejemplo: true, espera: true,
    m: [m('Mineral', ['tramo', 0]), m('Producto', ['tramo', 1]), m('Uso', ['tramo', 2])],
    p: explicar(2, { de: 'cierre:salitre' }),
  },

  /* ---------- modelos del átomo ---------- */
  'modelos-cuatro': {
    ejemplo: true, parte: 'agua', espera: true,
    m: [...['El agua', 'Se calienta', 'Se va'].map((t, i) => con({ rep: i }, m(t, ['pon', 'Comparar lado a lado', false], ['tramo', i]))), m('Las dos miradas juntas', ['pon', 'Comparar lado a lado', true], ['fin'])],
    p: explicar(3, { q: '¿Por qué hoy decimos que el agua no es un elemento?', r: 'Porque está formada por hidrógeno y oxígeno.' }),
  },
  'modelos-democrito': {
    m: [m('Trozo entero', ['elige', 'Experimento'], ['toca', 'Volver a empezar']), m('Cortes y más cortes', ['elige', 'Experimento'], ['toca', 'Volver a empezar'], ['gancho', 'cortar']), m('Átomos con formas', ['elige', 'Modelo'])],
    p: predecir(1, { q: '¿Se puede dividir la materia para siempre?', r: 'Demócrito pensó que no: se llegaría a partículas que ya no se pueden dividir.' }),
  },
  'modelos-leyes': {
    m: [...['Pesar antes', 'Calentar', 'Pesar después'].map((t, i) => m(t, ['elige', 'Lavoisier'], ['elige', 'Cerrado'], ['tramo', i])),
      m('Dos muestras (Proust)', ['elige', 'Proust'], ['tramo', 0]), m('Comparar', ['elige', 'Proust'], ['tramo', 1, 2])],
    p: observar(3, { de: 'cierre:lavoisier' }),
  },
  'modelos-dalton': {
    reabrir: true,
    m: [m('Un óxido de carbono', ['elige', 'Experimento']), m('Otro óxido de carbono', ['elige', 'Experimento'], ['toca', '+ 16 g de O al CO']), m('Modelo de Dalton', ['elige', 'Modelo'])],
    p: predecir(1, { q: 'El CO tiene 16 g de oxígeno por cada 12 g de carbono. ¿Cuántos gramos tendrá el CO₂?', r: '32 g: el doble exacto. Calza con átomos enteros, que no se parten.' }),
  },
  'modelos-thomson': {
    m: [...[['Haz sin desviar', false, false], ['Con placas cargadas', true, false], ['Rayos en sentido contrario', false, true]].map(([t, placas, canales]) => m(t, ['elige', 'Experimento'], ['pon', 'Encender placas con carga', placas], ['pon', 'Rayos canales de Goldstein', canales])),
      m('Modelo de Thomson', ['elige', 'Modelo'])],
    p: predecir(1, { q: 'Vamos a encender las placas. Si el haz tiene carga negativa, ¿hacia cuál se curvará?', r: 'Hacia la placa positiva: cargas distintas se atraen.' }),
  },
  'modelos-millikan': {
    m: ['La gota cae', 'La gota quieta', 'Cargas anotadas', 'Otra gota'].map((t, i) => m(t, ['gancho', 'momento', i + 1])),
    p: observar(3, { de: 'cierre:millikan' }),
  },
  'modelos-rutherford': {
    m: [m('Lo que se esperaba', ['elige', 'Experimento'], ['pon', 'Predicción con el modelo de Thomson', true]), m('Lo que pasó', ['elige', 'Experimento'], ['pon', 'Predicción con el modelo de Thomson', false]), m('Modelo con núcleo', ['elige', 'Modelo'])],
    p: explicar(2, { q: 'Casi todas las partículas atravesaron el oro. ¿Qué nos dice eso del átomo?', de: 'ticket:8-12#1' }),
  },
  'modelos-bohr': {
    m: [m('Tubo encendido', ['elige', 'Experimento'], ['pon', 'Tubo encendido', true]), m('Electrón en su nivel', ['elige', 'Modelo'], ['gancho', 'nivel', 1]), m('Absorbe y sube', ['elige', 'Modelo'], ['gancho', 'nivel', 1], ['gancho', 'saltar', 3]), m('Baja y emite luz', ['elige', 'Modelo'], ['gancho', 'nivel', 3], ['gancho', 'saltar', 2])],
    p: predecir(3, { q: '¿Qué tiene que hacer el electrón para que el átomo emita luz?', de: 'ticket:8-12#3' }),
  },
  'modelos-cuantico': {
    m: [m('Electrones de a uno', ['elige', 'Experimento'], ['pon', 'Mirar por cuál rendija pasa', false]), m('Si se mira por dónde pasan', ['elige', 'Experimento'], ['pon', 'Mirar por cuál rendija pasa', true]), m('Orbital', ['elige', 'Modelo'])],
    p: predecir(1, { q: 'Si los electrones fueran solo bolitas, ¿cuántas bandas marcarían en la pantalla?', r: 'Dos. Aparecen muchas franjas: también se comportan como ondas.' }),
  },
  'modelos-chadwick': {
    espera: true,
    m: [...['Lanzar alfa', 'Sale algo del berilio', 'Detectar'].map((t, i) => m(t, ['pon', 'Bloque de parafina', true], ['pon', 'Placas cargadas', false], ['tramo', i])), m('Con placas cargadas', ['pon', 'Bloque de parafina', true], ['pon', 'Placas cargadas', true], ['tramo', 1, 2])],
    p: explicar(4, { de: 'cierre:neutro' }),
  },
  'modelos-comparar': {
    m: [m('Cuadro de modelos', ['elige', 'Cuadro']), m('Ordenar las tarjetas', ['elige', 'Ordenar tarjetas'])],
    p: explicar(1, { q: '¿Por qué decimos que ningún modelo es una “foto” del átomo?', r: 'Es una representación que explica lo observado; cambia cuando aparece evidencia que no calza.' }),
  },

  /* ---------- el átomo ---------- */
  'atomo-armar': {
    m: [m('Carbono-12', ['selecciona', 'Ir a un elemento', 6]), m('Un neutrón más', ['selecciona', 'Ir a un elemento', 6], ['toca', 'Agregar neutrones']), m('Un protón más', ['selecciona', 'Ir a un elemento', 6], ['toca', 'Agregar protones']), m('Un electrón menos', ['selecciona', 'Ir a un elemento', 6], ['toca', 'Quitar electrones'])],
    p: predecir(2, { q: 'Si le agregamos un protón al carbono, ¿sigue siendo carbono?', r: 'No: es nitrógeno. El número de protones dice qué elemento es.' }),
  },
  'atomo-isotopos': {
    m: [m('Isótopos del cloro', ['selecciona', 'Elemento', 'Cl']), m('100 átomos al azar', ['selecciona', 'Elemento', 'Cl'], ['toca', 'Tomar 100 átomos al azar']), m('Isótopos del carbono', ['selecciona', 'Elemento', 'C']), m('Usos en medicina', ['selecciona', 'Elemento', 'med'])],
    p: explicar(2, { q: 'Los átomos de cloro tienen masa 35 o 37. ¿Por qué la tabla dice 35,45?', r: 'Es un promedio: hay cerca de 3 átomos de cloro-35 por cada uno de cloro-37.' }),
  },
  'atomo-particulas': {
    m: ['¿Cuánto pesan?', 'Balanza en equilibrio', '¿Cuánto espacio ocupan?', 'Cerca del núcleo'].map((t, i) => m(t, ['gancho', 'momento', i + 1])),
    p: predecir(1, { q: '¿Cuántos electrones hay que poner para igualar la masa de un solo protón?', r: 'Unos 1836.' }),
  },

  /* ---------- la tabla periódica ---------- */
  'tabla-tabla3d': {
    m: [m('Por familias', ['elige', 'Sin relieve'], ['pon', 'Mostrar átomos a escala', false], ['elige', 'Familia']), m('Metales y no metales', ['elige', 'Sin relieve'], ['pon', 'Mostrar átomos a escala', false], ['elige', 'Metal o no metal']), m('Relieve: radio atómico', ['pon', 'Mostrar átomos a escala', false], ['toca', 'Radio atómico']), m('Átomos a escala', ['elige', 'Sin relieve'], ['elige', 'Familia'], ['pon', 'Mostrar átomos a escala', true])],
    p: predecir(2, { q: 'Al bajar en un grupo, ¿los átomos serán más grandes o más chicos?', r: 'Más grandes: el radio atómico aumenta, porque cada fila tiene un nivel de energía más.' }),
  },
  'tabla-historia': {
    m: [['1829 · Tríadas', 'Döbereiner · 1829'], ['1862 · Espiral', 'Chancourtois · 1862'], ['1864 · Octavas', 'Newlands · 1864'], ['1869 · Con huecos', 'Mendeléyev · 1869'], ['1913 · Otro orden', 'Moseley · 1913']].map(([t, b]) => m(t, ['elige', b])),
    p: explicar(5, { q: 'Mendeléyev puso el telurio antes que el yodo. ¿Por qué ese “error” era correcto?', r: 'El yodo tiene un protón más que el telurio: el orden es por número atómico y no por masa.' }),
  },
  'tabla-propiedades': {
    ejemplo: true, sigue: true, espera: true,
    m: [['Brillo', 'brillo'], ['Electricidad', 'elec'], ['Calor', 'term'], ['Golpe', 'mal']].map(([t, k]) => m(t, ['elige', 'Explorar'], ['gancho', 'probar', k])),
    p: predecir(2, { q: '¿Se encenderá la ampolleta?', segun: true }),
  },
  'tabla-alcalinos': {
    espera: true,
    m: ['Litio al agua', 'Sodio al agua', 'Potasio al agua', 'Rubidio al agua', 'Cesio al agua'].map((t, i) => m(t, ['gancho', 'momento', i + 1])),
    p: predecir(3, { de: 'cierre:prediccion' }),
  },
  'tabla-armar': {
    m: [m('Por configuración', ['elige', 'Por configuración']), m('Como Mendeléiev', ['elige', 'Como Mendeléiev'])],
    p: explicar(2, { q: '¿Qué propuso Mendeléiev para esos huecos?', r: 'Que faltaban elementos por descubrir. Acertó con el galio y el germanio.' }),
  },

  /* ---------- sustancias ---------- */
  'sustancias-zoom': {
    ejemplo: true,
    // se detiene un poco antes de acercarse al paso siguiente: ahí se leen los letreros
    m: ['Lo que vemos', 'Muchas partículas', 'Una partícula', 'Un átomo', 'Dentro del átomo'].map((t, i) => m(t, i < 4 ? ['tramo', i, i, 0.8] : ['tramo', 4])),
    p: predecir(2, { de: 'cierre:*' }),
  },
  'sustancias-clasificar': {
    ejemplo: true, sonEjemplos: true,
    m: ['helio', 'agua', 'oxigeno', 'sal', 'aire'].map((id, i) => m(`Muestra ${i + 1}`, ['ejemplo', id])),
    p: explicar(3, { de: 'cierre:o2' }),
  },
  'sustancias-alotropos': {
    espera: true,
    m: [...['Llega la luz UV', 'El ozono se separa', 'Se vuelve a formar'].map((t, i) => m(t, ['elige', 'Oxígeno'], ['tramo', i])), m('Diamante', ['elige', 'Carbono'], ['ejemplo', 'diamante']), m('Grafito', ['elige', 'Carbono'], ['ejemplo', 'grafito'])],
    p: explicar(5, { de: 'cierre:solo' }),
  },

  /* ---------- enlaces ---------- */
  'enlace-formacion': {
    m: [['Agua', 'H₂O'], ['Sal', 'NaCl'], ['Dióxido de carbono', 'CO₂'], ['Un gas noble', 'Gas noble']].map(([t, b]) => m(t, ['ejemplo', b])),
    p: explicar(4, { q: 'El neón está junto al cloro y no se unen. ¿Por qué?', r: 'El neón tiene 8 electrones en su último nivel: es estable sin formar enlaces.' }),
  },
  'enlace-octeto': {
    espera: true,
    m: [m('Sodio', ['gancho', 'elegir', 'Na', 'pierde'], TODO), m('Cloro como ion', ['gancho', 'elegir', 'Cl', 'gana'], TODO), m('Cloro en una molécula', ['gancho', 'elegir', 'Cl', 'comparte'], TODO), m('Un gas noble', ['gancho', 'elegir', 'Ne'])],
    p: predecir(1, { q: 'El sodio tiene 1 electrón de valencia y el cloro, 7. ¿Cuál perderá uno y cuál ganará uno?', r: 'El sodio lo pierde y el cloro lo gana: los dos quedan con 8 en su último nivel.' }),
  },
  'enlace-prediccion': {
    ejemplo: true,
    m: [m('Átomos separados', ['tramo', 0]), m('Se acercan', ['tramo', 1]), m('Quedan unidos', ['tramo', 2, 'fin'])],
    p: predecir(1, { q: 'Miren dónde está cada elemento en la tabla: ¿cederán electrones o los compartirán?', r: 'Metal con no metal: ceden. No metal con no metal: comparten. La barra de electronegatividad lo confirma.' }),
  },
  'enlace-covalente': {
    ejemplo: true,
    m: [m('Átomos separados', ['gancho', 'lewis', false], ['tramo', 0]), m('Se acercan', ['gancho', 'lewis', false], ['tramo', 1]), m('Comparten electrones', ['gancho', 'lewis', false], ['tramo', 2, 'fin']), m('Como estructura de Lewis', ['fin'], ['gancho', 'lewis', true])],
    p: explicar(3, { de: 'ticket:8-13#1' }),
  },
  'enlace-ionico': {
    ejemplo: true,
    m: [m('Antes', ['gancho', 'sinRed'], ['tramo', 0]), m('Se transfiere el electrón', ['gancho', 'sinRed'], ['tramo', 1, 2]), m('Iones formados', ['gancho', 'sinRed'], ['tramo', 3]), m('Se atraen', ['gancho', 'sinRed'], ['tramo', 4]), m('Red cristalina', ['fin'], ['toca', 'Ver su red cristalina'])],
    p: predecir(1, { q: '¿Qué le pasará al electrón del sodio cuando se acerque el cloro?', r: 'Pasa al cloro: el sodio pierde un electrón y queda como catión.' }),
  },
  'enlace-metalico': {
    m: [...[['Antes', 0, 0], ['El golpe', 1, 2], ['Después del golpe', 3, 3], ['Cristal de sal golpeado', 4, 4]].map(([t, a, b]) => m(t, ['pon', 'Conectar a una pila', false], ['tramo', a, b])), m('Conectado a una pila', ['inicio'], ['pon', 'Conectar a una pila', true])],
    p: predecir(1, { q: 'Si golpeamos el metal y sus capas se corren, ¿se quebrará o cambiará de forma?', r: 'Cambia de forma: los iones siguen rodeados de electrones móviles.' }),
  },
  'enlace-redes': {
    m: [m('Red de sal', ['gancho', 'red', 'nacl']), ...[['Golpe a la sal', 'nacl'], ['Golpe al cobre', 'cobre'], ['Golpe al grafito', 'grafito'], ['Golpe al diamante', 'diamante']].map(([t, k]) => m(t, ['gancho', 'red', k], ['toca', 'Golpear']))],
    p: predecir(1, { q: 'Al golpear cada red: ¿se quiebra, se deforma o resiste?', r: 'La sal se quiebra. El cobre se deforma. En el grafito se deslizan sus capas. El diamante resiste.' }),
  },
  'enlace-propiedades': {
    m: ['El mesón', 'Echar al agua', '¿Conduce?', 'Calentar', 'Con otra sustancia'].map((t, i) => m(t, ['gancho', 'momento', i + 1])),
    p: explicar(3, { q: '¿Sus partículas son iones o moléculas?', r: 'Las que conducen disueltas tienen iones que se mueven (la sal). Las que no, son moléculas (el azúcar y el alcohol).' }),
  },

  /* ---------- fuerzas entre moléculas ---------- */
  'fuerzas-geometria': {
    m: [['Lineal', 'co2'], ['Trigonal plana', 'bf3'], ['Tetraédrica', 'ch4'], ['Piramidal', 'nh3'], ['Angular', 'h2o']].map(([t, id]) => m(t, ['ejemplo', id])),
    p: explicar(5, { q: 'El CO₂ y el agua tienen 3 átomos cada uno. ¿Por qué uno es recto y el otro, angular?', r: 'El oxígeno del agua tiene 2 pares de electrones libres que también ocupan lugar y repelen a los enlaces.' }),
  },
  'fuerzas-polaridad': {
    m: [m('Sin mostrar cargas', ['pon', 'Cargas parciales y dipolo', false]), m('Con cargas y dipolo', ['pon', 'Cargas parciales y dipolo', true])],
    p: explicar(2, { de: 'ticket:8-13#5' }),
  },
  'fuerzas-puentes': {
    m: [['Ordenadas, como en el hielo', false, false], ['Se agitan al calentar', true, false], ['Modelo compacto', false, true]].map(([t, a, c]) => m(t, ['pon', 'Ver como modelo compacto', c], ['pon', 'Agitar (calentar)', a])),
    p: predecir(1, { q: 'Al calentar agua, ¿qué se rompe: los puentes entre moléculas o los enlaces O–H?', r: 'Los puentes de hidrógeno, que son más débiles. Cada molécula de agua sigue entera.' }),
  },
  'fuerzas-dipolo': {
    m: [m('Ordenadas', ['pon', 'Agitar (calentar)', false]), m('Se agitan al calentar', ['pon', 'Agitar (calentar)', true])],
    p: observar(1, { q: '¿Qué extremo de cada molécula queda frente a su vecina? ¿Por qué?', r: 'El positivo (δ+) frente al negativo (δ−): cargas distintas se atraen.' }),
  },

  /* ---------- cargas y experimentos ---------- */
  'experimentos-electrica': {
    reabrir: true, espera: true,
    m: [m('Frotar', ['toca', 'Frotar', '.acciones']), m('Papelitos', ['elige', 'Papelitos'], ['toca', 'Frotar y acercar']), m('Dos globos', ['elige', 'Dos globos'], ['toca', 'Frotar los dos globos']), m('Globo y lana', ['elige', 'Globo y lana'], ['toca', 'Frotar', '.acciones'])],
    p: predecir(3, { q: 'Los dos globos tienen carga del mismo signo. ¿Qué harán al acercarlos?', de: 'ticket:8-8#2' }),
  },
  'experimentos-globo': {
    m: ['Todo neutro', 'Frotar un globo', 'Acercar los globos', 'Sin ver las cargas'].map((t, i) => m(t, ['gancho', 'momento', i + 1], ['pon', 'Ver las cargas (+ y −)', i < 3])),
    p: explicar(2, { de: 'ticket:8-8#1' }),
  },
  'experimentos-llama': {
    espera: true,
    m: [...[['Sodio', 'Cloruro de sodio (sal de mesa)'], ['Potasio', 'Cloruro de potasio'], ['Estroncio', 'Cloruro de estroncio'], ['Cobre', 'Cloruro de cobre(II)']].map(([t, sal]) => m(t, ['clic', sal])), m('Fuegos artificiales', ['gancho', 'enLlama', 'Cu'], ['toca', 'Lanzar fuego artificial'])],
    p: explicar(2, { q: 'La llama es la misma. ¿Por qué cada sal da un color distinto?', r: 'Cada elemento tiene sus propios niveles de energía; sus electrones, al volver, emiten luz de colores propios.' }),
  },
  'experimentos-calor': {
    m: [m('Antes de la taza', ['elige', 'Conducción'], ['toca', 'Reiniciar'], ['pon', 'Cámara térmica', false]), m('Todos al agua caliente', ['elige', 'Conducción'], ['toca', 'Reiniciar'], ['pon', 'Cámara térmica', false], ['toca', 'Meter todos a la taza']), m('Con cámara térmica', ['elige', 'Conducción'], ['toca', 'Reiniciar'], ['pon', 'Cámara térmica', true], ['toca', 'Meter todos a la taza'])],
    p: predecir(1, { q: '¿En cuál se derrite primero la mantequilla y se cae la lenteja?', r: 'En el alambre de cobre, que es el que mejor conduce de estos.' }),
  },
  'experimentos-conveccion': {
    m: [m('Conducción', ['elige', 'Conducción'], ['toca', 'Reiniciar'], ['toca', 'Meter todos a la taza']), m('Convección con colorante', ['toca', 'Convección'], ['toca', 'Echar colorante']), m('Radiación', ['toca', 'Radiación'], ['pon', 'Lámpara', true]), m('Las tres juntas', ['toca', 'Comparar'])],
    p: explicar(2, { de: 'cierre:sube' }),
  },
  'experimentos-temperatura': {
    m: [m('Dos vasos separados', ['elige', 'Equilibrio'], ['inicio']), m('Juntar los vasos', ['elige', 'Equilibrio'], TODO), m('Escalas y 0 K', ['elige', 'Escalas'], ['toca', '0 K']), m('Aislantes, 30 minutos', ['elige', 'Aislantes'], TODO)],
    p: explicar(2, { de: 'cierre:pasa' }),
  },
  'cargas-electroscopio': {
    m: [...['Neutro', 'Se acerca la varilla', 'Se aleja'].map((t, i) => m(t, ['elige', 'Solo acercar'], ['elige', 'Plástico (−)'], ['tramo', i])), ...['Por contacto', 'Por inducción'].map((t) => m(t, ['elige', t], ['elige', 'Plástico (−)'], TODO))],
    p: explicar(3, { de: 'cierre:acercar' }),
  },
  'cargas-riesgos': {
    espera: true,
    m: [m('Rayo sin pararrayos', ['ejemplo', 'rayo'], ['elige', 'Sin pararrayos'], TODO), m('Rayo con pararrayos', ['ejemplo', 'rayo'], ['elige', 'Con pararrayos'], TODO), m('Rayo sobre un auto', ['ejemplo', 'auto'], TODO), m('Chispa en la bencinera', ['ejemplo', 'bencina'], ['elige', 'Sin descargarse'], TODO)],
    p: explicar(3, { de: 'cierre:auto' }),
  },

  /* ---------- circuitos y generación ---------- */
  'circuitos-circuito': {
    m: [m('En serie', ['gancho', 'fijar', 'serie']), m('En serie, falta una', ['gancho', 'fijar', 'serie', 1]), m('En paralelo', ['gancho', 'fijar', 'paralelo']), m('En paralelo, falta una', ['gancho', 'fijar', 'paralelo', 1])],
    p: observar(2, { de: 'cierre:serie' }),
  },
  'circuitos-casa': {
    espera: true,
    m: [...['Sobrecarga', 'Cortocircuito', 'Fuga a tierra'].map((t) => m(t, ['toca', t], TODO)), m('La fuga sin diferencial', ['toca', 'Fuga a tierra'], ['pon', '¿Y sin diferencial?', true], ['tramo', 3])],
    p: explicar(3, { de: 'cierre:diferencial' }),
  },
  'generacion-pila': {
    espera: true,
    m: [...['Se conecta', 'Corren los electrones', 'Pasa el tiempo'].map((t, i) => m(t, ['ejemplo', 'daniell'], ['tramo', i])), m('Cuatro limones', ['ejemplo', 'limones'], TODO)],
    p: explicar(2, { de: 'cierre:energia' }),
  },
  'generacion-panel': {
    m: [m('Amanece', ['pon', 'Nublado', false], ['inicio']), m('Mediodía', ['pon', 'Nublado', false], ['tramo', 0]), m('Tarde', ['pon', 'Nublado', false], ['tramo', 1, 1, 0.65]), m('Día nublado', ['pon', 'Nublado', true], ['fijar', 7])],
    p: predecir(3, { de: 'cierre:noche' }),
  },
  'generacion-generador': {
    m: [m('Imán quieto', ['ejemplo', 'hidro'], ['inicio']), m('Imán que gira', ['ejemplo', 'hidro'], TODO), ...[['Con agua', 'hidro'], ['Con viento', 'eolica'], ['Con vapor', 'termica']].map(([t, id]) => m(t, ['ejemplo', id], TODO))],
    p: predecir(1, { de: 'cierre:quieto' }),
  },
  'generacion-matriz': {
    m: [m('Todas las fuentes', ['elige', 'Todas']), m('Renovables', ['elige', 'Renovables']), m('Fósiles', ['elige', 'Fósiles'])],
    p: explicar(3, { de: 'cierre:carbon' }),
  },

  /* ---------- reacciones de todos los días ---------- */
  'cotidianas-evidencias': {
    ejemplo: true, espera: true,
    m: [...['Antes', 'Algo ocurre', 'Resultado'].map((t, i) => m(t, ['suyo'], ['tramo', i])), m('Otro caso: hervir agua', ['ejemplo', 'hervir'], TODO), m('Predecir: el hielo', ['ejemplo', 'hielo'], ['inicio'])],
    p: explicar(3, { de: 'cierre:*' }),
  },
  'cotidianas-fermentacion': {
    espera: true,
    m: [...['Se tapan las botellas', 'A los 30 minutos', 'A la hora'].map((t, i) => m(t, ['elige', 'El globo'], ['tramo', i])), m('El pan', ['elige', 'El pan'], TODO), m('Por dentro', ['elige', 'Por dentro'], TODO)],
    p: explicar(3, { de: 'cierre:globo' }),
  },
  'cotidianas-combustion': {
    espera: true,
    m: [...[['Con mucho aire', 'Mucho'], ['Con poco aire', 'Poco'], ['Con muy poco aire', 'Muy poco']].map(([t, b]) => m(t, ['elige', 'La cocina'], ['elige', b], TODO)), m('El motor', ['elige', 'El motor'], ['pon', 'Convertidor catalítico', true], TODO), m('El calefactor cerrado', ['elige', 'El calefactor'], ['pon', 'Abrir la ventana', false], TODO)],
    p: explicar(2, { de: 'cierre:completa' }),
  },
  'cotidianas-oxidacion': {
    espera: true,
    m: [...['Día 1', 'Día 3', 'Día 10'].map((t, i) => m(t, ['elige', 'Los 3 clavos'], ['tramo', i])), m('Cómo protegerlo', ['elige', 'Cómo protegerlo'], TODO), m('Un año junto al mar', ['elige', 'Costa y altura'], ['elige', 'Huasco'], TODO)],
    p: explicar(3, { de: 'cierre:oxido' }),
  },
  'cotidianas-rapidez': {
    espera: true,
    m: [...[['En frío', 'Fría', 'Pocas', false], ['En caliente', 'Caliente', 'Pocas', false], ['Con más partículas', 'Templada', 'Muchas', false], ['Con catalizador', 'Templada', 'Pocas', true]].map(([t, temp, cuantas, cata]) => m(t, ['elige', 'Ver el modelo'], ['elige', temp], ['elige', cuantas], ['pon', 'Catalizador', cata], TODO)),
      m('Sólido molido', ['elige', 'Superficie'], ['elige', 'Templada'], ['elige', 'Molido'], TODO)],
    p: explicar(5, { de: 'cierre:superficie' }),
  },
  'cotidianas-tipos': {
    espera: true,
    m: [['Síntesis', 'sintesis'], ['Descomposición', 'descomposicion'], ['Sustitución', 'sustitucion'], ['Doble sustitución', 'doble']].map(([t, id]) => m(t, ['ejemplo', id], TODO)),
    p: { en: 4, tipo: 'repasar', de: 'cierre:sintesis' },
  },
  'cotidianas-neutralizacion': {
    m: [m('Vasos con repollo', ['elige', 'Repollo morado'], ['toca', '↺ Empezar de nuevo']), m('Echar en el siguiente vaso', ['elige', 'Repollo morado'], ['toca', '↺ Empezar de nuevo'], ['toca', 'Echar en el siguiente vaso']), m('Ácido solo', ['elige', 'Neutralizar'], ['toca', '↺ Vaciar']), m('Una gota de base', ['elige', 'Neutralizar'], ['toca', '↺ Vaciar'], ['toca', '+ Gota de base'])],
    p: explicar(4, { de: 'cierre:neutral' }),
  },
  'cotidianas-atmosfera': {
    m: [...[['Sin gases', 'Sin gases'], ['El aire de hoy', 'Hoy'], ['El doble de CO₂', 'El doble']].map(([t, b]) => m(t, ['elige', 'Invernadero'], ['elige', b])), m('Lluvia ácida', ['elige', 'Lluvia ácida'], ['pon', 'Poner filtros', false], TODO), m('Esmog de invierno', ['elige', 'Esmog'], ['elige', 'Invierno'])],
    p: explicar(5, { de: 'cierre:smog' }),
  },
  reacciones: {
    ejemplo: true, ver: ['ecuacion'],
    m: [m('Ecuación sin balancear', ['elige', '1 · Armar la ecuación'], ['toca', '↺ Reiniciar']), m('Balanceada', ['elige', '1 · Armar la ecuación'], ['gancho', 'resolver']), ...['Se rompen los enlaces', 'Los átomos se reordenan', 'Se forman enlaces nuevos'].map((t, i) => m(t, ['elige', '1 · Armar la ecuación'], ['gancho', 'resolver'], ['elige', '2 · Ver la animación'], ['tramo', i]))],
    p: predecir(2, { q: 'Después de reaccionar, ¿habrá más átomos, menos o los mismos?', r: 'Los mismos: solo se unen de otra manera.' }),
  },

  /* ---------- estequiometría ---------- */
  'estequiometria-mol': {
    espera: true,
    m: [...['Una docena', 'Una resma', 'Un mol'].map((t, i) => m(t, ['elige', 'Docena química'], ['tramo', i])), m('Pesar un mol', ['elige', 'Convertir']), m('Un mol en cada plato', ['elige', 'En la balanza'], TODO)],
    p: predecir(3, { de: 'cierre:misma' }),
  },
  'estequiometria-molar': {
    ejemplo: true, sonEjemplos: true, espera: true,
    m: [...[['Agua', 'H2O'], ['Dióxido de carbono', 'CO2'], ['Sal de mesa', 'NaCl'], ['Glucosa', 'C6H12O6']].map(([t, f]) => m(t, ['elige', 'La suma'], ['gancho', 'completa', f])), m('Dos masas en la balanza', ['elige', 'En la balanza'], TODO)],
    p: predecir(4, { de: 'cierre:porcentaje' }),
  },
  'estequiometria-proporciones': {
    m: [m('La receta una vez', ['elige', 'En mol'], ['toca', '1', '.seg'], ['inicio']), m('Reaccionan', ['elige', 'En mol'], ['toca', '1', '.seg'], TODO), m('La receta dos veces', ['elige', 'En mol'], ['toca', '2', '.seg'], ['inicio']), m('En gramos', ['elige', 'En gramos'], TODO), m('El reactor', ['elige', 'Reactor'], TODO)],
    p: predecir(3, { de: 'cierre:recta' }),
  },
  'estequiometria-limitante': {
    espera: true,
    m: [m('Panes y vienesas', ['elige', 'Receta'], TODO), m('Con moléculas', ['elige', 'Moléculas'], TODO), m('En gramos', ['elige', 'En gramos'], TODO), m('La valla de hierro', ['elige', 'Valla de hierro'], TODO), m('El globo que deja de crecer', ['elige', 'Globos'], ['toca', 'Volcar las cinco'])],
    p: predecir(1, { de: 'cierre:receta' }),
  },
  'estequiometria-rendimiento': {
    espera: true,
    m: [...[['Pesar', 0], ['Agregar zinc', 2], ['Filtrar', 3], ['Pesar el cobre', 5]].map(([t, i]) => m(t, ['elige', 'Con cuidado'], ['elige', 'Bien seco'], ['tramo', i])), m('Con otro secado', ['elige', 'Con cuidado'], ['elige', 'Todavía húmedo'], ['tramo', 4, 5])],
    p: explicar(5, { de: 'cierre:imposible' }),
  },
  'estequiometria-fotosintesis': {
    m: [m('Antes', ['elige', '1 mol'], ['inicio']), m('Después de la luz', ['elige', '1 mol'], TODO), m('Con 6 mol', ['elige', '6 mol'], TODO)],
    p: predecir(1, { de: 'cierre:origen' }),
  },
  'estequiometria-formula': {
    ejemplo: true, espera: true,
    m: ['100 g de muestra', 'Pasar a mol', 'Dividir por el menor'].map((t, i) => con({ rep: i }, m(t, ['tramo', i]))),
    p: explicar(1, { de: 'cierre:mol' }),
  },

  /* ---------- conservación de la masa ---------- */
  'conservacion-abierto': {
    m: [...['Pesar antes', 'Reaccionan', 'Pesar después'].map((t, i) => m(t, ['elige', 'Abierto'], ['tramo', i])), m('Repetir con globo', ['elige', 'Con globo'], TODO), m('Con el frasco de válvula', ['elige', 'Con válvula'], TODO)],
    p: explicar(3, { de: 'cierre:abierto' }),
  },
  'conservacion-asado': {
    m: [m('Antes de encender', ['inicio']), m('Carbón encendido', TODO)],
    p: explicar(2, { de: 'cierre:cocina' }),
  },
  'conservacion-datos': {
    m: ['Grupo A', 'Grupo B', 'Grupo C', 'Grupo D'].map((t) => m(t, ['elige', t])),
    p: explicar(1, { q: '¿Qué causó la diferencia?', segun: true }),
  },

  /* ---------- nombres y fórmulas ---------- */
  'nomenclatura-fabrica': {
    m: [m('Iones sueltos', ['pon', 'Fuerzas eléctricas', false], ['gancho', 'sueltos']), m('Compuesto neutro', ['pon', 'Fuerzas eléctricas', false], ['gancho', 'sueltos'], ['toca', 'Completar solo']), m('Fuerzas entre iones', ['gancho', 'sueltos'], ['toca', 'Completar solo'], ['pon', 'Fuerzas eléctricas', true]), m('El paréntesis de Ca(OH)₂', ['pon', 'Fuerzas eléctricas', false], ['gancho', 'compuesto', 'Ca2', 'OH'])],
    p: explicar(2, { de: 'cierre:alumina' }),
  },
  'nomenclatura-pigmentos': {
    m: [[{}, 'Recién pintado'], [{ anios: 50 }, '50 años con luz y humedad'], [{ anios: 100 }, '100 años con luz y humedad'], [{ anios: 100, luz: false, humedad: false }, '100 años bien cuidado']].map(([r, t]) => m(t, ['gancho', 'pigmentos', { pig: 'cds', todos: true, ...r }])),
    p: predecir(3, { q: 'El cuadro pasará 100 años con luz y aire húmedo. ¿Qué parte cambiará y por qué?', r: 'El sol: el amarillo de cadmio (CdS) pasa a sulfato de cadmio (CdSO₄), que no tiene color. Los otros pigmentos no cambian en este modelo.' }),
  },
  'nomenclatura-estados': {
    m: [...[['Cloro −1', '−1'], ['Cloro +1', '+1'], ['Cloro +7', '+7']].map(([t, b]) => m(t, ['elige', 'Escalera del cloro'], ['elige', b])), m('Deducir otro', ['elige', 'Deducir'])],
    p: explicar(3, { de: 'cierre:cloro' }),
  },
  'nomenclatura-formacion': {
    ejemplo: true, parte: 'Cl', espera: true, // se entra con el cloro: tiene oxoácido e hidrácido, que es lo que se pregunta
    m: [m('Se une con oxígeno', ['siHay', 'Con oxígeno'], ['tramo', 0]), m('Se le agrega agua', ['siHay', 'Con oxígeno'], ['tramo', 1]), con({ si: 'Con hidrógeno' }, m('Se une con hidrógeno', ['elige', 'Con hidrógeno'], ['tramo', 0]))],
    p: explicar(3, { de: 'cierre:hidrogeno' }),
  },
  'nomenclatura-clasificar': {
    m: [m('Primera ronda', ['gancho', 'ronda', 0]), m('Segunda ronda', ['gancho', 'ronda', 1])],
    p: explicar(1, { de: 'cierre:clases' }),
  },
  'nomenclatura-nombres': {
    m: [m('Un estado de oxidación', ['toca', '1 · Un estado']), m('Con número romano', ['toca', '2 · Romanos']), m('Ternarios', ['toca', '3 · Ternarios']), m('Ver la respuesta', ['elige', '3 · Ternarios'], ['gancho', 'verRespuesta'])],
    p: explicar(2, { q: '¿Qué nos dice el III en «óxido de hierro(III)»?', de: 'ticket:1m-19#5' }),
  },
  'nomenclatura-casa': {
    ejemplo: true, sonEjemplos: true,
    m: [['Bicarbonato', 'NaHCO3'], ['Cloro doméstico', 'NaClO'], ['Cal viva', 'CaO'], ['Herrumbre', 'Fe2O3'], ['Salitre', 'NaNO3']].map(([t, id]) => m(t, ['ejemplo', id])),
    p: predecir(2, { de: 'cierre:cloro' }),
  },
};

// las que no llevan momentos, y por qué
export const SIN_MOMENTOS = {
  'inicio-tarjetas': 'Es la portada: aquí se elige la clase.',
  'inicio-mapa': 'Es el mapa del currículum: cada objetivo tiene «Dar esta clase».',
  desafios: 'Son 16 retos para hacer solos o en grupo: entra en la clase como actividad y conserva su pantalla.',
};
