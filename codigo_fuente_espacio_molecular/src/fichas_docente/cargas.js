export default {
  'cargas-electroscopio': {
    oa: '8-8', hab: 'i',
    antes: [['Al frotar, los electrones pasan de un cuerpo a otro.', 'experimentos-globo'], ['En un metal, los electrones se mueven con facilidad.', 'enlace-metalico']],
    creen: [
      { dice: 'Si las hojas se abren sin tocar, es porque de alguna forma el electroscopio se cargó.', porque: 'Se ve el mismo efecto que cuando sí hay contacto.', muestra: 'Con la varilla cerca, la esfera tiene +4 y las hojas −4: suman 0. Al alejarla, las hojas se cierran.', m: 3, q: 'Acercamos la varilla sin tocar y las hojas se abren. ¿Cuánta carga ganó el electroscopio?', r: 'Ninguna: +4 y −4 suman 0. Los electrones solo se corrieron.', f: 'furio98' },
      { dice: 'Un objeto queda positivo porque gana protones.', porque: 'Si quedar negativo es ganar electrones, parece lógico que quedar positivo sea ganar protones.', muestra: 'Por inducción, la esfera y las hojas terminan positivas: los electrones se fueron por el dedo a tierra. Los protones no se movieron.', m: 5, q: 'El electroscopio quedó positivo. ¿Qué entró o salió?', r: 'Salieron electrones. Los protones están en los núcleos y no se mueven.', f: 'physicsclassroom' },
    ],
    preg: [
      ['Con la varilla negativa, ¿qué signo toman las hojas en cada método?', 'Al acercar, negativas solo mientras está cerca. Por contacto, negativas. Por inducción, positivas.'],
      ['¿Por qué se separan las hojas si nadie las toca?', 'Las dos quedan con carga del mismo signo y se repelen.'],
      ['¿Por qué conviene tocar un metal conectado a tierra antes de cargar bencina?', 'Para descargarse antes y evitar que salte una chispa cerca de los vapores.'],
    ],
    c5: [
      ['Muestre el electroscopio neutro. ¿Cómo podríamos saber si un objeto está cargado sin tocarlo?', 1],
      ['Cada grupo predice qué harán las hojas con los tres métodos, y lo anota antes de probar.', 2],
      ['Concepto clave: acercar reordena las cargas. Para cargar de verdad, tienen que entrar o salir electrones.', 3],
      ['Repitan contacto e inducción con la varilla de vidrio (+) y completen una tabla de signos.', 5],
      ['Con los nombres tapados, digan qué carga tiene cada parte y por qué.', 4, 'interrogar'],
    ],
    t: [[5, 14, 10, 10, 6], [7, 22, 15, 36, 10]],
    mas: 'Armen un electroscopio con un frasco de vidrio, un clip y dos tiras de papel de aluminio, y prueben una regla frotada.',
    niveles: ['Las hojas de metal se abren y se cierran.', 'Electrones que se corren dentro del metal, entran o salen.', 'Al acercar: (+4) + (−4) = 0'],
    apoyo: 'Use solo la varilla de plástico y los pasos Acercar y Alejar, con fichas de dos colores para mostrar dónde quedan las cargas.',
    desafio: 'Con el electroscopio ya cargado, averigüen el signo de una varilla desconocida: ¿las hojas se abren más o se cierran?',
  },
};
