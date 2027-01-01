// Qué suena en cada una de las 92 secciones (1.4.1). Lo usan la app, la prueba de Node y el probador: una sola lista.
//   toque    lo que se oye al tocar algo de la escena (si la escena no pide otra cosa en ese momento)
//   pasos    nombre del paso del reproductor → qué suena al empezar; con «~» es una capa que dura lo que dura el paso
//            ('~llama:0.5' = la llama a la mitad mientras el paso corre). En pausa o quieto: silencio
//   directo  [archivo, sonidos] que la propia escena pide en el instante justo (la gota toca el agua, el martillo golpea)
//   oye      la frase del listado del probador
// Rigor: burbujas solo donde de verdad sale un gas (disolver sal no lo hace) y silencio donde nada se mueve (imán quieto).
// Además, en todas suena la interfaz: botones, pestañas, deslizadores, paneles, reproducir, agarrar y cambiar de sección.

// los pasos que comparten varias escenas de reacciones
const ENLACES = { 'Se rompen enlaces': 'enlace:romper', 'Los átomos se reordenan': 'choque', 'Se forman enlaces nuevos': 'enlace' };
const PREGUNTAS = ['taller.js', ['acierto', 'aviso']];

export const GRUPOS_SONIDO = [
  ['inicio', 'Portada'], ['libre', 'Laboratorio libre'], ['materia', 'Materia'], ['entorno', 'Química del entorno'], ['vida', 'Química de la vida'],
  ['modelos', 'Modelos atómicos'], ['atomo', 'El átomo'], ['tabla', 'Tabla periódica'], ['sustancias', 'Sustancias'], ['enlace', 'Enlace químico'],
  ['fuerzas', 'Formas y fuerzas'], ['experimentos', 'Experimentos'], ['cargas', 'Cargas eléctricas'], ['circuitos', 'Circuitos'], ['generacion', 'Generar electricidad'],
  ['cotidianas', 'Reacciones cotidianas'], ['reacciones', 'Reacciones químicas'], ['estequiometria', 'Estequiometría'], ['conservacion', 'Conservación de la masa'],
  ['nomenclatura', 'Nomenclatura'], ['desafios', 'Desafíos'],
];

export const MAPA = {
  /* ---------- portada y laboratorio ---------- */
  'inicio-tarjetas': { toque: 'nota', directo: [['sonido_app.js', ['seccion', 'pestana']]], oye: 'Notas suaves al elegir una tarjeta y un soplo con campanitas al entrar.' },
  'inicio-mapa': { toque: 'nota', directo: [['sonido_app.js', ['seccion', 'pestana']]], oye: 'Las mismas notas, al elegir un punto del mapa.' },
  libre: { toque: 'agarrar', directo: [['interaccion.js', ['agarrar', 'agarrar:soltar', 'enlace', 'enlace:romper']]], oye: 'Agarrar y soltar átomos; encaje armónico al unirlos y nota que baja al separarlos.' },

  /* ---------- materia ---------- */
  'materia-estados': { toque: 'vidrio', directo: [['materia.js', ['choque', 'cristal', 'gota', '~burbujas', '~llama']]], oye: 'Choques más seguidos al calentar, cristales al congelarse, gotas al fundirse y burbujas solo mientras hierve.' },
  'materia-mezclas': { toque: 'choque', directo: [['materia.js', ['choque']], ['macro_mezcla.js', ['cristal', 'vidrio', 'gota']], ['clasificador.js', ['acierto', 'aviso', 'agarrar']]], oye: 'Toque de cristal y de agua al disolver (sin burbujas: disolver no libera gas); acierto y aviso al clasificar.' },

  /* ---------- entorno ---------- */
  'entorno-universo': { toque: 'choque', directo: [['entorno.js', ['choque', 'nota']]], oye: 'Pulsos leves de las partículas y notas al ordenarlas.' },
  'entorno-cuerpo': { toque: 'choque', directo: [['entorno.js', ['choque', 'nota']]], oye: 'Pulsos leves, espaciados, que se callan si nadie toca nada.' },
  'entorno-aire': { toque: 'choque', directo: [['entorno.js', ['choque', '~viento', 'nota']]], oye: 'Una brisa muy tenue y choques sueltos.' },
  'entorno-corteza': { toque: 'choque', directo: [['entorno.js', ['choque', 'nota']]], oye: 'Pulsos graves, como de piedra.' },
  'entorno-chon': { toque: 'nota', directo: [['interaccion.js', ['agarrar', 'enlace']], ['entorno.js', ['nota']]], oye: 'Agarrar y girar las moléculas; una nota por elemento.' },
  'entorno-bio': { toque: 'nota', directo: [['interaccion.js', ['agarrar']], ['entorno.js', ['nota']]], oye: 'Agarrar y girar las biomoléculas; una nota al cambiar de molécula.' },
  'entorno-litio': { toque: 'metal:suave', directo: [['litio.js', ['~viento', '~agua', 'cristal', 'foton:electron']]], oye: 'Viento del salar mientras pasan los meses, agua y cristales en la planta, electrones en la batería.' },

  /* ---------- vida ---------- */
  'vida-tierra': { toque: 'nota', directo: [['tierra_vida.js', ['nota']], PREGUNTAS], oye: 'Una nota por columna: más aguda, más a la derecha.' },
  'vida-carbono': { toque: 'choque', pasos: { Fotosíntesis: 'foton', Alimentación: 'agarrar:soltar', Respiración: '~viento:0.3', 'Restos y descomposición': 'choque', 'Millones de años': 'quiebre', Combustión: ['chispa:chica', '~llama:0.5'], 'Intercambio con el mar': 'gota', 'De 1750 a 2024': '~llama:0.25' }, directo: [PREGUNTAS], oye: 'Luz en la fotosíntesis, aire al respirar, piedra en los fósiles y llama en la combustión.' },
  'vida-nitrogeno': { toque: 'choque', pasos: { Fijación: 'chispa:chica', Nitrificación: 'choque', Asimilación: 'gota', Consumo: 'agarrar:soltar', Descomposición: 'choque', Desnitrificación: '~burbujas:0.25' }, directo: [PREGUNTAS], oye: 'Chispa del rayo en la fijación, agua en la raíz y un burbujeo suave cuando el N₂ vuelve al aire.' },
  'vida-cadenas': { toque: 'choque', pasos: { 'Entra aire': '~viento:0.4', 'Lo que pasa': 'enlace:romper' }, directo: [['cadenas.js', ['enlace']], PREGUNTAS], oye: 'Encaje al armar cada cadena; aire que entra y enlaces que se cortan en la de silicio.' },
  'vida-traza': { toque: 'nota', directo: [PREGUNTAS], oye: 'Una nota al tocar cada elemento.' },
  'vida-recursos': { toque: 'metal:suave', pasos: { Mineral: 'quiebre', Producto: '~llama:0.45', Uso: 'interruptor' }, directo: [PREGUNTAS], oye: 'Roca que se quiebra, fundición y el aparato que se enciende.' },

  /* ---------- modelos ---------- */
  'modelos-cuatro': { toque: 'vidrio', pasos: { 'Se calienta': '~llama:0.35', 'Se va': ['gota', '~burbujas:0.3'], Prende: ['chispa:chica', '~llama:0.45'], 'Se quema': '~llama:0.8', 'Con aire y agua': 'gota', Herrumbre: 'cristal', 'En el agua': 'cristal', Disuelta: 'gota' }, directo: [['cuatro.js', ['acierto', 'aviso']]], oye: 'Llama al calentar y quemar, hervor en el agua, y solo cristal y gota al disolver la sal.' },
  'modelos-democrito': { toque: 'choque', directo: [['modelos.js', ['quiebre', 'nota']]], oye: 'La materia se corta y, al llegar al átomo, una nota: ya no se divide más.' },
  'modelos-leyes': { toque: 'metal:suave', pasos: { 'Pesar antes': 'metal:suave', Calentar: '~llama:0.6', 'Pesar después': 'metal:suave', 'Pesar las muestras': 'metal:suave', Descomponer: 'enlace:romper', Comparar: 'nota' }, directo: [PREGUNTAS], oye: 'Platillo de la balanza, llama y enlaces que se cortan.' },
  'modelos-dalton': { toque: 'choque', directo: [['modelos.js', ['metal:suave', 'nota']]], oye: 'Platillos de la balanza; una nota cuando quedan a la par.' },
  'modelos-thomson': { toque: 'choque', directo: [['modelos.js', ['chispa:chica']]], oye: 'Chispita al conectar las placas.' },
  'modelos-millikan': { toque: 'gota', directo: [['carga_neutron.js', ['gota', 'detector:fuerte', 'nota']], PREGUNTAS], oye: 'Gota nueva, una nota cuando queda flotando y clic de detector al anotar.' },
  'modelos-rutherford': { toque: 'choque', directo: [['modelos.js', ['detector', 'detector:fuerte', 'detector:tenue']]], oye: 'Detector: clics tenues para las que pasan, claros para las desviadas y fuertes para las que rebotan.' },
  'modelos-bohr': { toque: 'nota', directo: [['modelos.js', ['foton:absorbe', 'foton:emite', 'nota']]], oye: 'El fotón sube de tono al absorberse y baja al emitirse.' },
  'modelos-cuantico': { toque: 'choque', directo: [['modelos.js', ['detector:tenue']]], oye: 'Clics tenues cuando los electrones llegan a la pantalla.' },
  'modelos-chadwick': { toque: 'choque', pasos: { 'Lanzar alfa': 'choque', 'Sale algo del berilio': 'foton' }, directo: [['carga_neutron.js', ['detector']], PREGUNTAS], oye: 'Un clic de detector por cada señal: con parafina, muchos; sin ella, casi ninguno.' },
  'modelos-comparar': { toque: 'agarrar', directo: [['comparar_modelos.js', ['acierto', 'aviso', 'agarrar']]], oye: 'Tomar una carta, acierto o aviso amable.' },

  /* ---------- átomo ---------- */
  'atomo-armar': { toque: 'choque', directo: [['atomo.js', ['choque', 'foton:electron', 'nota']]], oye: 'Protón, neutrón y electrón con su propio tono; una nota por elemento.' },
  'atomo-isotopos': { toque: 'nota', directo: [['isotopos.js', ['nota', 'choque']]], oye: 'Una nota por isótopo y un golpeteo al tomar la muestra.' },
  'atomo-particulas': { toque: 'choque', directo: [['particulas.js', ['metal:suave', 'choque', 'foton']]], oye: 'Balanza al pesar y un viaje de luz al acercarse al núcleo.' },

  /* ---------- tabla ---------- */
  'tabla-tabla3d': { toque: 'nota', directo: [['tabla.js', ['nota', 'nota:campana']]], oye: 'Marimba según la posición del elemento; los gases nobles, con campana.' },
  'tabla-historia': { toque: 'nota', directo: [['historia.js', ['nota', 'acierto', 'aviso']]], oye: 'La escala de Newlands se oye de verdad: cada ocho elementos vuelve la nota.' },
  'tabla-propiedades': { toque: 'metal:suave', directo: [['metales.js', ['interruptor', 'metal', 'quiebre', '~llama', 'acierto', 'aviso']]], oye: 'Martillo sobre metal, no metal que se quiebra, llama e interruptor.' },
  'tabla-alcalinos': { toque: 'vidrio', directo: [['alcalinos.js', ['gota', '~chisporroteo', 'chispa']]], oye: 'Caída al agua y chisporroteo, de suave (litio) a intenso (cesio).' },
  'tabla-armar': { toque: 'agarrar', directo: [['armar_tabla.js', ['nota', 'acierto', 'aviso', 'agarrar']]], oye: 'Cada elemento bien puesto suena según su lugar.' },

  /* ---------- sustancias ---------- */
  'sustancias-zoom': { toque: 'vidrio', pasos: { 'Lo que vemos': 'vidrio', 'Muchas partículas': 'choque', 'Una partícula': 'enlace', 'Un átomo': 'nota', 'Dentro del átomo': 'foton' }, directo: [PREGUNTAS], oye: 'Del vidrio al átomo: cada acercamiento tiene su sonido.' },
  'sustancias-clasificar': { toque: 'choque', directo: [['sustancias_clasificar.js', ['acierto', 'aviso']]], oye: 'Acierto y aviso amable.' },
  'sustancias-alotropos': { toque: 'choque', pasos: { 'Llega la luz UV': 'foton', 'El ozono se separa': 'enlace:romper', 'Se vuelve a formar': 'enlace', Empujar: 'roce', 'Pasar corriente': 'chispa:chica' }, directo: [PREGUNTAS], oye: 'Luz que llega, ozono que se corta y vuelve a encajar; grafito que se desliza.' },

  /* ---------- enlace ---------- */
  'enlace-formacion': { toque: 'agarrar', directo: [['formacion.js', ['agarrar', 'agarrar:soltar', 'enlace', 'enlace:ion', 'enlace:romper', 'foton:electron']]], oye: 'Átomos que se toman y se sueltan, electrones que viajan y el encaje del enlace (simple, doble o triple).' },
  'enlace-octeto': { toque: 'nota', pasos: { 'La capa nueva': 'foton:electron', 'Como el gas noble': 'nota:campana' }, directo: [['octeto.js', ['nota', 'nota:campana']]], oye: 'Marimba por posición en la tabla y campana al completar la capa.' },
  'enlace-prediccion': { toque: 'choque', directo: [['enlace.js', ['enlace', 'enlace:ion', 'foton:electron']]], oye: 'Encaje covalente o iónico según el par elegido.' },
  'enlace-covalente': { toque: 'choque', directo: [['enlace.js', ['enlace', 'enlace:completa']]], oye: 'Un encaje por enlace y un acorde al completar la molécula.' },
  'enlace-ionico': { toque: 'choque', directo: [['enlace.js', ['foton:electron', 'enlace:ion', 'enlace:completa']]], oye: 'El electrón que salta, los iones que se atraen y el acorde final.' },
  'enlace-metalico': { toque: 'metal:suave', pasos: { 'Se desliza': 'roce' }, directo: [['metalico.js', ['metal', 'quiebre']]], oye: 'Golpe de martillo, capas que se deslizan y el cristal de sal que se quiebra.' },
  'enlace-redes': { toque: 'choque', directo: [['enlace.js', ['metal', 'quiebre', 'roce']]], oye: 'El mismo martillazo: la sal se quiebra, el grafito se desliza y el diamante resiste.' },
  'enlace-propiedades': { toque: 'vidrio', directo: [['compuestos.js', ['cristal', 'gota', 'interruptor', '~llama']]], oye: 'Muestra que cae al agua y se disuelve (sin burbujas), interruptor y mechero.' },

  /* ---------- fuerzas ---------- */
  'fuerzas-geometria': { toque: 'agarrar', directo: [['interaccion.js', ['agarrar']], ['fuerzas.js', ['nota']]], oye: 'Agarrar y girar; una nota al enfocar cada molécula.' },
  'fuerzas-polaridad': { toque: 'agarrar', directo: [['interaccion.js', ['agarrar']]], oye: 'Agarrar y girar la molécula.' },
  'fuerzas-puentes': { toque: 'agarrar', directo: [['interaccion.js', ['agarrar']], ['fuerzas.js', ['choque']]], oye: 'Moléculas que chocan al agitarlas.' },
  'fuerzas-dipolo': { toque: 'agarrar', directo: [['interaccion.js', ['agarrar']], ['fuerzas.js', ['choque']]], oye: 'Moléculas que chocan al agitarlas.' },

  /* ---------- experimentos ---------- */
  'experimentos-electrica': { toque: 'rebote', directo: [['electrica.js', ['roce', 'chispa:chica']]], oye: 'Goma que roza al frotar y chispita al pasar la carga.' },
  'experimentos-globo': { toque: 'rebote', directo: [['globo.js', ['roce', 'chispa:chica', 'chispa', 'rebote']]], oye: 'Roce contra el pelo, rebote elástico y chispa al tocar el metal.' },
  'experimentos-llama': { toque: 'vidrio', directo: [['llama.js', ['~llama', 'vidrio', 'foton:absorbe', 'chispa']]], oye: 'Mechero muy tenue, frascos de sal y fuegos artificiales suaves.' },
  'experimentos-calor': { toque: 'metal:suave', directo: [['calor.js', ['gota', 'metal:suave', 'choque']], PREGUNTAS], oye: 'La cuchara entra al agua y la lenteja cae cuando la mantequilla se derrite.' },
  'experimentos-conveccion': { toque: 'interruptor', directo: [['transporte.js', ['interruptor', '~llama', '~agua']], PREGUNTAS], oye: 'Fuego bajo la olla, agua que circula y la lámpara que se enciende.' },
  'experimentos-temperatura': { toque: 'vidrio', pasos: { 'Juntar los vasos': ['vidrio', '~agua:0.25'], 'Dejar enfriar 30 minutos': '~viento:0.18' }, directo: [PREGUNTAS], oye: 'Vasos que se juntan y un aire leve mientras se enfría.' },

  /* ---------- cargas y circuitos ---------- */
  'cargas-electroscopio': { toque: 'metal:suave', pasos: { 'Acercar sin tocar': 'roce', Acercar: 'roce', Tocar: 'chispa:chica', 'Tocar con el dedo': 'chispa:chica', Alejar: 'roce', 'Retirar la varilla': 'roce', 'Quitar el dedo': 'roce' }, directo: [PREGUNTAS], oye: 'Chispita solo cuando de verdad pasa carga: al tocar.' },
  'cargas-riesgos': { toque: 'choque', pasos: { 'La nube se carga': '~viento:0.5', 'El suelo se carga': '~viento:0.35', Rayo: 'chispa:rayo', 'Cae el rayo': 'chispa:rayo', 'Por dónde pasa': 'metal:suave', 'Bajar del auto': 'roce', 'Antes de la manguera': 'chispa:chica', 'Tomar la manguera': 'agarrar' }, directo: [PREGUNTAS], oye: 'Viento, rayo con su trueno y la chispa antes de cargar bencina.' },
  'circuitos-circuito': { toque: 'vidrio', directo: [['circuito.js', ['interruptor', 'interruptor:no', 'vidrio', 'metal:suave']]], oye: 'Interruptor que se abre y se cierra, ampolletas que se atornillan.' },
  'circuitos-casa': { toque: 'interruptor', directo: [['casa.js', ['interruptor', 'interruptor:no', 'chispa', 'acierto']]], oye: 'Interruptores de verdad, automático que salta y reparación.' },
  'generacion-pila': { toque: 'metal:suave', pasos: { 'Se conecta': 'chispa:chica', 'Corren los electrones': 'foton:electron' }, directo: [PREGUNTAS], oye: 'Contacto al conectar y electrones que parten.' },
  'generacion-panel': { toque: 'foton', pasos: { Mañana: 'foton:absorbe', Tarde: 'foton:emite' }, directo: [PREGUNTAS], oye: 'Luz que sube en la mañana y baja en la tarde.' },
  'generacion-generador': { toque: 'metal:suave', directo: [['generador.js', ['~turbina', '~agua', '~viento', '~llama']], PREGUNTAS], oye: 'La turbina sube con la rapidez, con agua, viento o vapor según la central. Con el imán quieto, silencio total.' },
  'generacion-matriz': { toque: 'nota', directo: [['comun.js', ['toque']]], oye: 'Una nota al tocar cada fuente de energía.' },

  /* ---------- reacciones cotidianas ---------- */
  'cotidianas-evidencias': { toque: 'vidrio', directo: [['evidencias.js', ['vidrio', '~burbujas', '~llama', 'cristal', 'gota', 'chispa:chica']], PREGUNTAS], oye: 'Cada caso con lo suyo: efervescencia, precipitado, llama, hervor o hielo que gotea.' },
  'cotidianas-fermentacion': { toque: 'vidrio', pasos: { 'Tapar con el globo': 'roce', 'A los 30 minutos': '~burbujas:0.25', 'A la hora': '~burbujas:0.45', Amasar: 'agarrar:soltar', 'Leudar 1 hora': '~burbujas:0.18', Hornear: '~llama:0.45', ...ENLACES }, directo: [PREGUNTAS], oye: 'Silencio al entrar. Después, burbujeo de CO₂ que crece y el horno.' },
  'cotidianas-combustion': { toque: 'interruptor', pasos: { ...ENLACES, Admisión: '~viento:0.4', Compresión: 'panel:cerrar', Explosión: ['chispa', '~llama:0.6'], Escape: '~viento:0.45', 'Primera hora': ['chispa:chica', '~llama:0.35'], 'Segunda hora': '~llama:0.4', 'Tercera hora': '~llama:0.45' }, directo: [['quemador.js', ['~llama']], PREGUNTAS], oye: 'La llama de la cocina, los cuatro tiempos del motor y la estufa.' },
  'cotidianas-oxidacion': { toque: 'metal:suave', pasos: { 'Día 3': 'gota', 'Día 10': 'cristal', 'Mes 12': 'cristal' }, directo: [PREGUNTAS], oye: 'Silencio al entrar: oxidarse no hace ruido. Una gota y un crujido leve marcan el paso de los días.' },
  'cotidianas-rapidez': { toque: 'choque', directo: [['espuma.js', ['~burbujas']], ['choques.js', ['choque', 'enlace']], PREGUNTAS], oye: 'La espuma que sube. En el modelo, un pulso por choque y un encaje cuando se forma producto.' },
  'cotidianas-tipos': { toque: 'choque', pasos: { ...ENLACES }, directo: [PREGUNTAS], oye: 'Enlaces que se cortan, átomos que se mueven y enlaces nuevos.' },
  'cotidianas-neutralizacion': { toque: 'vidrio', directo: [['neutralizacion.js', ['gota', 'acierto']], PREGUNTAS], oye: 'Un plop natural por gota y un acorde al llegar a neutro.' },
  'cotidianas-atmosfera': { toque: 'choque', pasos: { 'Salen los gases': '~viento:0.35', 'Reaccionan en las nubes': ['enlace', '~viento:0.4'], Llueve: ['gota', '~agua:0.5'] }, directo: [PREGUNTAS], oye: 'Viento, reacción en las nubes y lluvia.' },

  /* ---------- reacciones y estequiometría ---------- */
  reacciones: { toque: 'agarrar', pasos: { ...ENLACES }, directo: [['reacciones.js', ['nota', 'acierto']]], oye: 'Una nota por coeficiente, acierto al balancear y los tres momentos de la reacción.' },
  'estequiometria-mol': { toque: 'metal:suave', pasos: { 'Una docena': 'choque', 'Una resma': 'choque', 'Un mol': 'nota:campana', Poner: 'metal:suave' }, directo: [PREGUNTAS], oye: 'Contar de a poco, una campana al llegar al mol y el metal de la balanza.' },
  'estequiometria-molar': { toque: 'metal:suave', pasos: { Poner: 'metal:suave' }, directo: [['est_molar.js', ['acierto', 'aviso']], PREGUNTAS], oye: 'Balanza, acierto y aviso amable.' },
  'estequiometria-proporciones': { toque: 'choque', pasos: { Reaccionan: ['choque', 'enlace'] }, directo: [['estequio_comun.js', ['acierto', 'aviso']], ['reactor.js', ['choque']], PREGUNTAS], oye: 'Encaje al reaccionar, uno por vez en el reactor; acierto y aviso en los ejercicios.' },
  'estequiometria-limitante': { toque: 'choque', pasos: { Armar: 'agarrar:soltar', Reaccionan: ['choque', 'enlace'], 'Volcar y medir': 'cristal' }, directo: [['estequio_comun.js', ['acierto', 'aviso']], ['est_globo.js', ['~burbujas']], PREGUNTAS], oye: 'Completos que se arman, moléculas que encajan y burbujas al volcar el bicarbonato.' },
  'estequiometria-rendimiento': { toque: 'vidrio', pasos: { Pesar: 'metal:suave', Disolver: 'cristal', 'Agregar zinc': 'metal:suave', Filtrar: '~agua:0.25', Secar: '~llama:0.25', 'Pesar el cobre': 'metal:suave' }, directo: [['estequio_comun.js', ['acierto', 'aviso']], PREGUNTAS], oye: 'El trabajo de laboratorio: balanza, cristal, filtro y secado.' },
  'estequiometria-fotosintesis': { toque: 'choque', pasos: { Fotosíntesis: 'foton:absorbe' }, directo: [PREGUNTAS], oye: 'La luz que la hoja absorbe.' },
  'estequiometria-formula': { toque: 'nota', pasos: { 'Pasar a mol': 'nota', 'Dividir por el menor': 'nota' }, directo: [['est_formula.js', ['acierto', 'aviso']], PREGUNTAS], oye: 'Una nota por cuenta; acierto y aviso amable.' },

  /* ---------- conservación ---------- */
  'conservacion-abierto': { toque: 'vidrio', pasos: { 'Pesar antes': 'metal:suave', 'Pesar después': 'metal:suave' }, directo: [['cons_balanza.js', ['~burbujas', 'cristal', '~llama', 'rebote']], PREGUNTAS], oye: 'Balanza; efervescencia solo en la reacción que libera CO₂, el corcho que salta, crujido del sólido y llama en la virutilla.' },
  'conservacion-asado': { toque: 'metal:suave', pasos: { 'Encender el carbón': ['chispa:chica', '~llama:0.6'] }, directo: [PREGUNTAS], oye: 'El carbón que prende y la parrilla.' },
  'conservacion-datos': { toque: 'nota', directo: [['cons_datos.js', ['acierto', 'aviso']]], oye: 'Acierto al completar el análisis.' },

  /* ---------- nomenclatura ---------- */
  'nomenclatura-fabrica': { toque: 'choque', directo: [['nom_fabrica.js', ['agarrar:soltar', 'enlace:completa']]], oye: 'Iones que se agregan y un acorde cuando la fórmula queda neutra.' },
  'nomenclatura-estados': { toque: 'metal:suave', directo: [['nom_estados.js', ['acierto', 'aviso', 'metal:suave']]], oye: 'Balanza de cargas, acierto y aviso amable.' },
  'nomenclatura-formacion': { toque: 'choque', pasos: { Formar: 'enlace' }, directo: [['nom_arbol.js', ['enlace']]], oye: 'Encaje al formar cada compuesto.' },
  'nomenclatura-clasificar': { toque: 'agarrar', directo: [['nom_clasificar.js', ['acierto', 'aviso']]], oye: 'Acierto y aviso al llevar cada compuesto a su canasto.' },
  'nomenclatura-nombres': { toque: 'nota', directo: [['nom_nombres.js', ['acierto', 'aviso', 'acierto:logro']]], oye: 'Acierto, aviso amable y un acorde al lograr el nivel.' },
  'nomenclatura-pigmentos': { toque: 'vidrio', directo: [['comun.js', ['toque']]], oye: 'Toque al elegir cada polvo.' },
  'nomenclatura-casa': { toque: 'vidrio', directo: [['comun.js', ['toque']]], oye: 'Toque de envase al elegir cada producto.' },

  desafios: { toque: 'agarrar', directo: [['desafios.js', ['acierto:logro', 'aviso']], ['interaccion.js', ['agarrar', 'enlace']]], oye: 'Agarrar, encajar, acierto al lograrlo y aviso amable si falta algo.' },
};

const partir = (s) => { const capa = s[0] === '~', [n, x] = (capa ? s.slice(1) : s).split(':'); return capa ? { capa: n, nivel: x === undefined ? 0.5 : +x } : { golpe: s }; };
const memoria = new Map();
/** Lo que suena en un paso: { golpes: ['gota'], capas: [['agua', 0.5]] } */
export function sonidosDelPaso(clave, paso) {
  const k = `${clave}|${paso}`;
  if (memoria.has(k)) return memoria.get(k);
  const s = MAPA[clave], v = s && s.pasos && Object.hasOwn(s.pasos, paso) ? [].concat(s.pasos[paso]).map(partir) : [];
  const r = { golpes: v.filter((x) => x.golpe).map((x) => x.golpe), capas: v.filter((x) => x.capa).map((x) => [x.capa, x.nivel]) };
  memoria.set(k, r);
  return r;
}
/** Todos los sonidos de una sección, sin repetir (para la prueba y el probador). Las capas llevan «~» */
export function sonidosDe(clave) {
  const s = MAPA[clave]; if (!s) return [];
  const l = [s.toque, ...Object.values(s.pasos || {}).flat().map((x) => (x[0] === '~' ? x.split(':')[0] : x)), ...(s.directo || []).flatMap(([, x]) => x)];
  return [...new Set(l.filter((x) => x && x !== 'toque'))];
}
