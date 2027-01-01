// Textos de «Límites del modelo» (Fase 9B): datos puros, sin DOM. Cada escena simplifica algo (los átomos no son bolitas
// de colores, la sal no se ve así, la oxidación real no dura segundos). Aquí se dice qué, con 1 a 4 frases cortas.
//   clave = 'modo/sub' (o 'modo' si la sección no tiene partes), con '#parte' para un modelo dentro de la sección.
// tools/pruebas/avisos_modelo.mjs comprueba que cada clave existe en MODOS, el largo de las frases y que no haya HTML.
export const TITULO_LIMITES = 'Límites del modelo';

const BALANZA = [
  'Los cubos están a escala entre sí: cada uno ocupa lo que le corresponde a esa masa, a temperatura ambiente.',
  'En la lupa se ve una parte muy pequeña de cada muestra y todas las partículas se dibujan del mismo tamaño. De verdad unas son más grandes que otras.',
  'La sal no está hecha de moléculas: en ella cada partícula dibujada es un par de iones, Na⁺ y Cl⁻.',
];
export const AVISOS = {
  'estequiometria/mol#balanza': BALANZA, 'estequiometria/molar#balanza': BALANZA,
  'enlace/formacion': [
    'Los átomos son esferas de colores y los enlaces se dibujan como varillas: es una maqueta. En la realidad los átomos no tienen bordes ni color.',
    'Aquí los átomos se unen al acercarlos; en la naturaleza el enlace depende de la energía y de los electrones, no de “encajar” piezas.',
    'Los tamaños y las distancias son aproximados y están agrandados para poder verlos.',
    'Los anillos sirven para contar electrones; los electrones reales no giran en círculos.',
  ],
  'libre': [
    'Las moléculas se arman con esferas y varillas para entender su forma; un átomo real no es una bolita con bordes.',
    'La app acomoda los átomos con un cálculo simple de distancias y ángulos. No resuelve la mecánica cuántica, así que los ángulos son aproximados.',
    'Se pueden armar combinaciones que no existen en la naturaleza: que se pueda dibujar no significa que sea estable.',
  ],
  'materia/mezclas': [
    'Las partículas de las cajas son pocas y están agrandadas millones de veces; en un vaso de agua real hay unos 7 cuatrillones de moléculas (un 7 con 24 ceros).',
    'Se dibujan en cajas separadas para poder compararlas; en la realidad las partículas se mueven y chocan todo el tiempo.',
  ],
  'materia/mezclas#agua': [
    'Los cristales están agrandados millones de veces: un grano real de sal tiene cerca de un trillón de iones (un 1 con 18 ceros).',
    'El agua real es transparente y la sal o el azúcar disueltos no se ven; aquí los cristalitos se achican para mostrar que se disuelven.',
    'El agua tiene densidad fija de 1,00 g/mL y las solubilidades (sal ≈ 36 g, sacarosa ≈ 200 g por 100 mL a 20 °C) son aproximadas.',
    'El azúcar de mesa es sacarosa (C₁₂H₂₂O₁₁), no la glucosa que arma el Laboratorio libre; esa molécula no se dibuja aquí.',
  ],
  'estequiometria/mol': [
    'Las moléculas de las escenas son pocas y están agrandadas. Un mol tiene 6,022 × 10²³ partículas: no cabe en ninguna pantalla.',
    'Las masas molares usan valores redondeados de la tabla periódica; por eso puede haber diferencias pequeñas con otros textos.',
  ],
  'estequiometria/molar': [
    'Las masas molares son promedios redondeados de la tabla periódica. En un laboratorio real se considera la masa de cada isótopo.',
    'Las moléculas dibujadas son modelos de esferas: muestran cuántos átomos hay, no su tamaño ni su forma exacta.',
  ],
  'estequiometria/proporciones': [
    'La reacción se muestra con pocas moléculas y se supone que todo reacciona por completo, sin pérdidas.',
    'Los coeficientes de la ecuación cuentan moléculas o mol, no gramos: para pasar a gramos hay que usar la masa molar.',
  ],
  'estequiometria/proporciones#reactor': [
    'Es un modelo ideal: reacciona todo lo que puede. En la industria la mezcla no se convierte entera, y el amoníaco necesita presión, calor y un catalizador.',
    'Las moléculas reaccionan por turnos para poder contarlas. De verdad lo hacen muchísimas a la vez y en desorden.',
    'El producto se dibuja líquido porque se enfría al salir. Los colores de los cilindros y de las barras son solo para distinguirlos.',
  ],
  'estequiometria/limitante': [
    'Se supone que la reacción es completa: el reactivo limitante se gasta del todo y nada se pierde ni se ensucia.',
    'Las mezclas están simplificadas: una reacción real depende de la temperatura, de cómo se mezcla y del tiempo.',
  ],
  'estequiometria/limitante#completos': [
    'Los completos y las moléculas solo se parecen en las cuentas: el pan sigue siendo pan, pero el N₂ y el H₂ se rompen y se forma otra sustancia.',
    'Se supone que reacciona todo lo que puede, y por turnos para poder contarlo. De verdad el amoníaco necesita presión, calor y un catalizador.',
  ],
  'estequiometria/limitante#globos': [
    'Las cuentas son a 25 °C y 1 atm y suponen que todo el CO₂ llega al globo. En la realidad una parte queda disuelta y los globos salen algo más chicos.',
    'Cada partícula de la lupa representa muchísimas: muestra la proporción, no la cantidad real.',
    'La goma del globo aprieta un poco el gas: aquí no se toma en cuenta.',
  ],
  'nomenclatura/pigmentos': [
    'Los años, la luz y la humedad siguen un modelo sencillo de esta app: sirven para comparar, no para fechar un cuadro.',
    'En la lupa los iones se ven enormes. En el polvo de verdad hay muchísimos en cada grano.',
    'Aquí el amarillo cambia solo por la luz y la humedad. En un cuadro real influyen también el barniz, la mezcla y cómo se fabricó.',
  ],
  'estequiometria/limitante#valla': [
    'La valla es una maqueta: el hierro real se oxida en semanas o años y necesita agua y aire húmedo; aquí se muestra acelerado.',
    'Se supone que todo el hierro reacciona con el O₂ y forma solo Fe₂O₃; en la realidad también se forman otros óxidos e hidróxidos.',
    'Cada molécula de O₂ dibujada representa 0,01 mol, solo para poder contarlas; un mol real tiene 6,022 × 10²³ moléculas.',
    'Las masas molares están redondeadas: Fe 55,85 g/mol, O₂ 32,00 g/mol y Fe₂O₃ 159,70 g/mol.',
  ],
  'estequiometria/rendimiento': [
    'El rendimiento real depende de muchos factores; aquí se usan porcentajes sencillos para practicar el cálculo.',
    'Los números de la escena son ejemplos redondeados, no mediciones de un laboratorio.',
  ],
  'estequiometria/fotosintesis': [
    'La fotosíntesis real ocurre en muchos pasos dentro de la célula. Aquí se resume en una sola ecuación para calcular masas.',
    'Se supone que todo el CO₂ y el agua se transforman en glucosa, algo que no pasa en una planta real.',
  ],
  'estequiometria/formula': [
    'Los porcentajes de los ejemplos son datos redondeados; en el laboratorio las mediciones traen un pequeño error.',
    'La fórmula empírica da la proporción más simple de átomos: no dice cómo están unidos ni qué forma tiene la molécula.',
  ],
  'conservacion/abierto': [
    'La balanza y el recipiente son una maqueta; en un experimento real también influyen el empuje del aire y la sensibilidad de la balanza.',
    'Las partículas están agrandadas y son pocas: sirven para seguir los átomos, no para medir masas.',
    'El CO₂ no tiene color: la niebla se dibuja para ver por dónde baja.',
    'Aquí el corcho salta siempre a las 3 atm. De verdad depende de cuán apretado está: nunca tape esta mezcla, el envase puede romperse.',
  ],
  'conservacion/asado': [
    'Los gases se dibujan como esferas que se escapan; en la realidad son invisibles y se reparten por todo el aire.',
    'Las cantidades son un ejemplo: se supone que todo el carbono se quema y forma solo CO₂. En un asado real también salen humo y monóxido de carbono.',
  ],
  'conservacion/datos': [
    'Los datos son ejemplos preparados, con pocos decimales. En un laboratorio real las mediciones traen un pequeño error.',
    'Que la suma no cuadre por unas décimas suele ser error de medición o de redondeo, no que la masa deje de conservarse.',
  ],
  'atomo/armar': [
    'Este dibujo es el modelo de capas: sirve para contar electrones. Los electrones reales no giran en anillos; se describen con zonas de probabilidad (vea Mecanocuántico).',
    'El núcleo está muy agrandado: en un átomo real es entre 10 000 y 100 000 veces más chico que el átomo.',
    'El color solo indica la capa: todos los electrones son iguales.',
  ],
  'atomo/isotopos': [
    'Se dibuja sobre todo el núcleo, muy agrandado. En los átomos grandes los electrones no se dibujan, aunque el rótulo diga cuántos son.',
    'Los isótopos de un elemento tienen el mismo número de protones; solo cambian los neutrones y, con ellos, la masa.',
  ],
  'tabla/alcalinos': [
    'Los anillos sirven para contar electrones por capa: los electrones reales no giran en círculos.',
    'La reacción está resumida y acelerada; la llama y las chispas dependen del tamaño del trozo.',
  ],
  'enlace/octeto': [
    'La regla del octeto ayuda a predecir muchas fórmulas, pero no es la causa del enlace: lo que une son atracciones eléctricas.',
    'Hay excepciones: por ejemplo, el boro queda con 6 electrones y el azufre puede tener más de 8.',
    'Los anillos sirven para contar electrones; los electrones reales no giran en círculos.',
  ],
  'enlace/ionico': [
    'Se dibuja la proporción mínima de iones, no una molécula. En el sólido cada ion está rodeado por varios de carga contraria.',
    'El paso del electrón explica cómo aparecen los iones; lo que mantiene unido al sólido es la atracción entre todos ellos.',
  ],
  'enlace/prediccion': [
    'El tipo de enlace se predice con una regla escolar: hay muchos casos intermedios y excepciones.',
    'Si el enlace es iónico, se dibuja la proporción mínima de iones, no una molécula.',
    'Si es metálico, se dibuja un trozo pequeño del metal; el tamaño de los iones y de los electrones móviles no está a escala.',
  ],
  'enlace/covalente': [
    'Las varillas y los puntos son una forma de contar: los electrones compartidos forman una nube que rodea a los dos núcleos.',
    'Los átomos no tienen bordes ni color. Los tamaños son aproximados.',
  ],
  'enlace/redes': [
    'Se dibuja un trozo pequeño: la red real continúa en todas direcciones, con muchísimos más iones o átomos.',
    'Las esferas se dibujan separadas o juntas para poder ver el orden; no tienen bordes ni color.',
  ],
  'materia/estados': [
    'Las moléculas están agrandadas millones de veces y son muy pocas. Entre ellas no hay aire ni otra cosa: hay espacio vacío.',
    'Al calentar no cambia el tamaño de las moléculas: cambia cuánto se mueven y qué tan separadas están.',
    'El vapor de agua real no se ve. La niebla que aparece sobre el agua caliente o al enfriarse el vapor representa gotitas de agua líquida.',
  ],
  'fuerzas/geometria': [
    'Las nubes de los pares libres se dibujan como globos para mostrar el espacio que ocupan; no son objetos.',
    'La forma se predice contando pares de electrones. Los ángulos reales pueden variar un poco.',
  ],
  'fuerzas/puentes': [
    'Las líneas punteadas son atracciones entre moléculas, mucho más débiles que el enlace O–H, que no se rompe al derretir ni al hervir.',
    'En el agua líquida los puentes se forman y se rompen todo el tiempo.',
  ],
  'experimentos/llama': [
    'El dibujo de niveles es el modelo de Bohr: explica bien los colores, pero los electrones reales no giran en órbitas.',
  ],
  'experimentos/calor': [
    'El color de las partículas indica la temperatura: en la realidad no cambian de color ni de tamaño, solo se mueven más.',
    'Las partículas están agrandadas millones de veces.',
  ],
  'experimentos/conveccion': [
    'Cada bolita representa una porción de agua, no una molécula. El color indica la temperatura.',
    'El movimiento está acelerado y simplificado.',
  ],
  'circuitos/circuito': [
    'Los puntos que se mueven muestran el sentido de los electrones; los reales avanzan muy lento y son muchísimos más.',
    'Los electrones ya están en el cable: la pila los pone en movimiento, no los fabrica ni los gasta la ampolleta.',
  ],
  'cotidianas/combustion': [
    'En una llama real los productos salen más mezclados: con poco aire puede haber CO, CO₂, hollín y gas sin quemar al mismo tiempo. Aquí cada carbono sigue un orden fijo.',
    'La sonda cuenta moléculas de CO por cada 100 de metano. Un detector de verdad mide cuánto CO hay en el aire de la pieza.',
    'La demora en hervir compara solo la energía que entrega cada reacción; no cuenta el calor que se pierde ni la olla.',
    'La lupa muestra 6 moléculas de metano y redondea el oxígeno a moléculas enteras.',
  ],
  'cotidianas/evidencias': [
    'Las cantidades son un ejemplo, sin contar el vaso. Las masas y los litros salen de la ecuación; la temperatura es aproximada.',
    'La lupa muestra pocas moléculas. La celulosa del papel es una cadena larguísima: se ve un eslabón.',
  ],
  'cotidianas/oxidacion#costa': [
    'Lo medido son tres números: lo que perdió el acero en un año en Huasco, Isla de Pascua y Putre (Vera y otros, 2012). La humedad y la sal de 0 a 10, el taller, los meses y lo que queda entre medio son un modelo.',
    'La balanza supone que no se cae nada de óxido. De verdad, la lluvia y el viento se llevan una parte.',
    'El relieve está exagerado: 67 µm es menos que el grosor de una hoja de papel.',
  ],
  'cotidianas/rapidez#espuma': [
    'El orden es real: MnO₂ muy rápido, papa cruda más lenta, Fe₂O₃ y papa cocida casi nada (Royal Society of Chemistry, s. f.). Las alturas son «unidades de espuma» de un modelo, no centímetros.',
    'La lupa muestra 10 moléculas de H₂O₂ y un catalizador mucho más chico que el real: una catalasa tiene miles de átomos.',
    'Un minuto se muestra en 6 segundos. La reacción también entibia el líquido; aquí la temperatura queda fija.',
  ],
  'cotidianas/rapidez': [
    'A y B son partículas de ejemplo y son pocas; en un gas real hay muchísimas más y cada una choca miles de millones de veces por segundo.',
    'Aquí solo importa la energía del choque. En la realidad también importa por qué lado chocan.',
  ],
  'cotidianas/atmosfera': [
    'La luz y el calor se dibujan como bolitas para seguirlos: no son partículas de materia.',
    'Solo se dibuja CO₂. En el aire real la mayoría es N₂ y O₂, y el CO₂ es cerca de 4 de cada 10 000 moléculas.',
  ],
  'reacciones': [
    'Separar todos los átomos es una forma de contarlos: en la reacción real no quedan todos sueltos a la vez.',
    'Los colores distinguen elementos; los átomos no cambian de tipo durante la reacción.',
    'La animación no muestra la energía: romper enlaces la absorbe y formar enlaces la libera.',
    'La ecuación es un modelo: dice qué sustancias y en qué proporción, pero no cuán rápido reaccionan ni en qué orden.',
  ],
  'entorno/chon': [
    'Las varillas muestran cuántos enlaces suele formar cada átomo. En la realidad no hay varillas, sino pares de electrones compartidos.',
    'Las esferas grandes no están a escala con las moléculas de al lado.',
  ],
  'vida/carbono': [
    'Nuestro átomo lleva un aro amarillo y se dibuja más grande para poder seguirlo. Siempre viaja unido a otros: en CO₂, glucosa, proteínas o gas natural.',
    'Un recorrido real puede durar desde días hasta millones de años y no sigue siempre el mismo orden.',
  ],
};

// nombre corto para el título del diálogo cuando la clave lleva '#parte'
export const NOMBRE_PARTE = {
  'materia/mezclas#agua': 'Sal o azúcar con agua',
  'estequiometria/limitante#globos': 'Globos con vinagre y bicarbonato',
  'estequiometria/limitante#completos': 'Completos y moléculas',
  'estequiometria/mol#balanza': 'Balanza de 1 mol',
  'estequiometria/molar#balanza': 'Balanza de 1 mol',
  'estequiometria/proporciones#reactor': 'Reactor de agua y amoníaco',
  'estequiometria/limitante#valla': 'Valla de hierro y O₂',
  'cotidianas/oxidacion#costa': 'Hierro en la costa y en la altura',
  'cotidianas/rapidez#espuma': 'Agua oxigenada y una papa',
};
