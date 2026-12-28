export default {
  'experimentos-temperatura': {
    oa: '8-11', hab: 'c',
    antes: [['Mientras más alta es la temperatura, más se agitan las partículas.', 'materia-estados'], ['El calor puede pasar por contacto de un cuerpo a otro.', 'experimentos-calor']],
    creen: [
      { dice: 'El chaleco de lana da calor.', porque: 'Al ponérselo, uno se siente más abrigado.', muestra: 'Los tres vasos parten iguales y nadie les entrega calor. A los 30 minutos la lata está a 20,9 °C, la loza a 27,3 °C y el plumavit a 52,9 °C: el aislante solo frena la salida.', m: 4, q: 'Envolvemos un hielo en un chaleco de lana. ¿Se derrite antes o después que uno sin envolver?', r: 'Después: la lana frena el paso del calor hacia el hielo.', f: 'yeo01' },
      { dice: 'Lo que pasa de un cuerpo a otro es la temperatura.', porque: 'Decimos «me pasó el frío», y el termómetro solo muestra temperaturas.', muestra: 'Al juntar los vasos, el panel cuenta en kJ el calor que pasó de A a B. Repita con 300 g y 100 g: el final ya no queda al medio.', m: 2, q: 'Juntamos 300 g de agua a 80 °C con 100 g a 20 °C. ¿El final queda en 50 °C?', r: 'No: queda en 65 °C. La energía que pierde el agua caliente es la que gana la fría, pero hay más agua caliente.', f: 'yeo01' },
    ],
    preg: [
      ['¿Cuándo cambian más rápido las temperaturas: al principio o al final?', 'Al principio, cuando la diferencia es mayor. Al final casi no cambian.'],
      ['¿Por qué los dos vasos se detienen en la misma temperatura?', 'Porque ya no hay diferencia de temperatura: quedaron en equilibrio.'],
      ['Un termo mantiene caliente el té y fría la bebida. ¿Cómo hace las dos cosas?', 'Frena el paso del calor hacia afuera y hacia adentro. No calienta ni enfría.'],
    ],
    c5: [
      ['Toquen la pata metálica y la cubierta de la mesa. ¿Cuál está más fría? Midan o discutan: llevan horas en la misma sala.', 0],
      ['Predigan la temperatura final antes de juntar los vasos. Prueben 100 g con 100 g y después 300 g con 100 g.', 2],
      ['Concepto clave: el calor es energía que pasa del cuerpo más caliente al más frío, hasta que las temperaturas se igualan.', 2],
      ['Elijan un vaso para llevar un café al recreo y justifiquen con los datos de la escena.', 4],
      ['Cada estudiante corrige la frase «cierra la ventana, que entra el frío» y explica su cambio.', 0, 'ticket'],
    ],
    t: [[6, 14, 9, 10, 6], [8, 22, 15, 35, 10]],
    mas: 'Háganlo con agua tibia, agua fría y dos termómetros. Comparen con la escena y expliquen la diferencia: el aire también se lleva calor.',
    niveles: ['El té se enfría y la bebida se entibia.', 'Las partículas más agitadas chocan con las más lentas y les entregan energía.', '100 g a 80 °C + 100 g a 20 °C → 50 °C · K = °C + 273'],
    apoyo: 'Use masas iguales y una recta de 0 a 100 °C para marcar dónde creen que quedará el final. Se puede responder señalando.',
    desafio: 'Calculen el final con 300 g a 60 °C y 100 g a 20 °C, y revísenlo en la escena (50 °C).',
  },
  'experimentos-globo': {
    oa: '8-8', hab: 'c',
    antes: [['Un cuerpo neutro tiene cargas positivas y negativas en igual cantidad.', 'atomo-armar'], ['Cargas iguales se repelen y cargas distintas se atraen.', 'experimentos-electrica']],
    creen: [
      { dice: 'Al frotar se crea una carga que antes no existía.', porque: 'Antes de frotar no se nota nada y después el globo atrae papelitos.', muestra: 'Con las cargas a la vista, frote el globo: los electrones salen de la lana y pasan al globo. El total no cambia.', m: 2, q: 'Después de frotar, el globo queda negativo. ¿Cómo quedó la lana?', r: 'Positiva: perdió los mismos electrones que ganó el globo.', f: 'furio98' },
      { dice: 'Si el papelito se mueve es porque también se cargó: algo neutro no puede ser atraído.', porque: 'Aprendieron que se atraen las cargas distintas, y el papel no tiene carga.', muestra: 'Con el globo ya cargado, acérquelo a los papelitos que nadie frotó: suben igual. El globo corre un poco las cargas del papel, que sigue neutro.', m: 2, q: 'El globo atrae un papelito que nadie frotó. ¿El papelito tiene carga?', r: 'No: sigue neutro. Sus cargas se reordenaron, y por eso el globo lo atrae.', f: 'furio98' },
    ],
    preg: [
      ['¿Qué pasa al acercar dos globos frotados con la misma lana?', 'Se repelen: los dos quedaron con carga negativa.'],
      ['¿Por qué el globo y la lana se atraen después de frotarlos?', 'Porque quedaron con cargas distintas: el globo negativo y la lana positiva.'],
      ['¿Por qué en un día seco saltan chispas al sacarse el chaleco?', 'Al rozar pasan electrones entre la ropa y el pelo. Cuando la carga acumulada salta por el aire, se ve la chispa.'],
    ],
    c5: [
      ['Frote un globo de verdad y péguelo a la pared. ¿Qué lo sostiene?', 1],
      ['En parejas: froten, acerquen los dos globos, la lana y los papelitos. Anoten qué se atrae y qué se repele.', 3],
      ['Concepto clave: frotar no crea carga, la traslada de un cuerpo a otro.', 2],
      ['Dibujen con + y − por qué el globo atrae un papelito neutro.', 0],
      ['Muestre los globos sin sus cargas: cada estudiante dibuja las que faltan.', 4],
    ],
    t: [[5, 15, 10, 9, 6], [8, 24, 14, 34, 10]],
    mas: 'Planifiquen un experimento con regla plástica, bolsa y trocitos de papel de aluminio: qué cambian, qué mantienen y qué miden.',
    niveles: ['El globo frotado atrae papelitos y empuja a otro globo.', 'Electrones que pasan de la lana al globo.', 'Globo: carga − · lana: carga + · total: 0'],
    apoyo: 'Deje las cargas a la vista y use fichas de dos colores para contar los + y los −.',
    desafio: 'Diseñen una prueba para saber qué signo tiene un objeto cargado, usando un globo frotado con lana.',
  },
};
