// Textos de «Límites del modelo» (Fase 9B): datos puros, sin DOM. Cada escena simplifica algo (los átomos no son bolitas
// de colores, la sal no se ve así, la oxidación real no dura segundos). Aquí se dice qué, con 1 a 4 frases cortas.
//   clave = 'modo/sub' (o 'modo' si la sección no tiene partes), con '#parte' para un modelo dentro de la sección.
// tools/pruebas/avisos_modelo.mjs comprueba que cada clave existe en MODOS, el largo de las frases y que no haya HTML.
export const TITULO_LIMITES = 'Límites del modelo';

export const AVISOS = {
  'enlace/formacion': [
    'Los átomos son esferas de colores y los enlaces son palitos: es una maqueta. En la realidad los átomos no tienen bordes ni color.',
    'Aquí los átomos se unen al acercarlos; en la naturaleza el enlace depende de la energía y de los electrones, no de “encajar” piezas.',
    'Los tamaños y las distancias son aproximados y están agrandados para poder verlos.',
  ],
  'libre': [
    'Las moléculas se arman con esferas y palitos para entender su forma; un átomo real no es una bolita con bordes.',
    'La app acomoda los átomos con un cálculo simple de distancias y ángulos. No resuelve la mecánica cuántica, así que los ángulos son aproximados.',
    'Se pueden armar combinaciones que no existen en la naturaleza: que se pueda dibujar no significa que sea estable.',
  ],
  'materia/mezclas': [
    'Las partículas de las cajas son pocas y están agrandadas millones de veces; en un vaso real hay billones de ellas.',
    'Se dibujan en cajas separadas para poder compararlas; en la realidad las partículas se mueven y chocan todo el tiempo.',
  ],
  'materia/mezclas#agua': [
    'Los cristales están agrandados millones de veces: un grano real de sal o de azúcar tiene billones de partículas.',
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
  'estequiometria/limitante': [
    'Se supone que la reacción es completa: el reactivo limitante se gasta del todo y nada se pierde ni se ensucia.',
    'El sándwich y las moléculas están simplificados: una reacción real depende de la temperatura, de la mezcla y del tiempo.',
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
  ],
  'conservacion/asado': [
    'Los gases se dibujan como esferas que se escapan; en la realidad son invisibles y se reparten por todo el aire.',
    'Las cantidades son aproximadas: la masa del carbón y de las cenizas se redondea para que se vea que la masa se conserva.',
  ],
  'conservacion/datos': [
    'Los datos son ejemplos preparados, con pocos decimales. En un laboratorio real las mediciones traen un pequeño error.',
    'Que la suma no cuadre por unas décimas suele ser error de medición o de redondeo, no que la masa deje de conservarse.',
  ],
};

// nombre corto para el título del diálogo cuando la clave lleva '#parte'
export const NOMBRE_PARTE = {
  'materia/mezclas#agua': 'Sal o azúcar con agua',
  'estequiometria/limitante#valla': 'Valla de hierro y O₂',
};
