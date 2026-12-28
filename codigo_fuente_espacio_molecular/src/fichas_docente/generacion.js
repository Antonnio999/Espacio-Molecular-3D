export default {
  'generacion-pila': {
    oa: '8-9', hab: 'i',
    antes: [['Un ion es un átomo que ganó o perdió electrones.', 'atomo-armar'], ['La corriente necesita un camino cerrado.', 'circuitos-circuito']],
    creen: [
      { dice: 'Los electrones cruzan la solución y el puente salino para cerrar el circuito.', porque: 'Si el camino debe estar cerrado, parece que los electrones tienen que dar toda la vuelta.', muestra: 'Siga los electrones: van solo por el cable, del zinc al cobre. En las soluciones se mueven iones: el Zn²⁺ sale del metal y el Cu²⁺ se pega al cobre.', m: 2, q: '¿Qué se mueve por el cable y qué se mueve por el puente salino?', r: 'Por el cable, electrones. Por el puente y las soluciones, iones.', f: 'sanger97' },
      { dice: 'La pila entrega electricidad que fabrica de la nada.', porque: 'Por fuera no se ve ningún cambio: se conecta y funciona.', muestra: 'Al pasar el tiempo, el zinc pierde masa y el cobre la gana. La energía sale de una reacción que gasta sus materiales.', m: 3, q: '¿Por qué una pila se agota?', r: 'Porque se consumen las sustancias que reaccionan. Cuando casi no quedan, deja de empujar electrones.', f: 'mosart' },
    ],
    preg: [
      ['¿Qué le pasa a cada metal mientras la pila funciona?', 'El zinc se va gastando y al cobre se le pega más cobre.'],
      ['¿Para qué sirve el puente salino?', 'Deja pasar iones que compensan las cargas de cada solución. Sin él, la pila se detiene.'],
      ['¿Por qué cuatro limones encienden el LED y uno no?', 'En serie se suman sus voltajes: 4 × 0,9 V = 3,6 V. Uno solo no alcanza.'],
    ],
    c5: [
      ['Muestre una pila común. ¿Qué tiene adentro que empuja la corriente?', 1],
      ['Sigan un electrón desde el zinc hasta el cobre y anoten qué cambia en cada vaso.', 2],
      ['Concepto clave: la pila transforma energía química en eléctrica. Los electrones van por el cable y los iones, por la solución.', 3],
      ['Comparen 1 limón con 4 limones y expliquen la diferencia de voltaje.', 4],
      ['Expliquen en dos frases por qué se agota una pila y qué hacer con ella después.', 0, 'ticket'],
    ],
    t: [[5, 13, 11, 10, 6], [7, 20, 15, 38, 10]],
    mas: 'Armen una pila de limón con un clavo galvanizado y una lámina de cobre, y midan el voltaje. Ese limón no se come: queda con zinc.',
    niveles: ['El LED se enciende y el zinc se gasta.', 'El zinc suelta electrones y los iones Cu²⁺ los reciben.', 'Zn + Cu²⁺ → Zn²⁺ + Cu · 1,10 V'],
    apoyo: 'Entregue una lámina de la escena con números en vez de nombres y dos colores: uno para electrones y otro para iones.',
    desafio: 'Averigüen dónde se reciben pilas usadas en la comuna y por qué no van a la basura común.',
  },
  'generacion-generador': {
    oa: '8-9', hab: 'c',
    antes: [['La corriente es carga que se mueve por un camino cerrado.', 'circuitos-circuito'], ['La energía se transforma: la de una pila sale de una reacción.', 'generacion-pila']],
    creen: [
      { dice: 'Un imán junto a una bobina produce corriente aunque esté quieto.', porque: 'Un imán atrae sin moverse, y parece que siempre estuviera entregando algo.', muestra: 'Con el imán quieto, el voltaje es 0 %. Hágalo girar y recién ahí aparece. Si lo detiene, vuelve a 0.', m: 1, q: 'Dejamos un imán muy fuerte dentro de la bobina, sin moverlo. ¿Se enciende la ampolleta?', r: 'No: solo hay voltaje mientras el imán y la bobina se mueven uno respecto del otro.', f: 'zuza12' },
      { dice: 'El imán tiene que tocar la bobina para que pase la electricidad.', porque: 'En los circuitos que conocen, todo funciona por contacto.', muestra: 'Acerque la vista al generador: el imán gira sin tocar las bobinas de cobre, y el voltaje aparece igual.', m: 2, q: '¿Qué parte del imán toca el cobre?', r: 'Ninguna. Lo que cambia al girar es el campo magnético que atraviesa la bobina.', f: 'zuza12' },
    ],
    preg: [
      ['¿Qué se repite en las centrales de agua, de viento y de vapor?', 'En todas, algo hace girar un generador.'],
      ['¿De dónde sale la energía eléctrica de un parque eólico?', 'Del movimiento del aire: hace girar las aspas y el generador la transforma en eléctrica.'],
      ['En un año seco, ¿qué le pasa a una central hidroeléctrica?', 'Genera menos, porque hay menos agua. Hay que usar otras fuentes, cada una con sus ventajas e impactos.'],
    ],
    c5: [
      ['¿Qué tienen en común un embalse, un molino de viento y una central a carbón? Anoten una idea.', 1],
      ['Muevan y detengan el imán. Registren cuándo hay voltaje y cuándo marca 0 %.', 2],
      ['Concepto clave: un imán que se mueve frente a una bobina produce voltaje. La central solo cambia qué lo hace girar.', 2],
      ['Cada grupo estudia una central: qué energía usa, si emite CO₂ y qué impacto tiene en el lugar.', 3, 'compartir'],
      ['Escriban la cadena de energía de una central, desde su origen hasta el enchufe.', 0, 'ticket'],
    ],
    t: [[5, 10, 9, 15, 6], [7, 18, 15, 40, 10]],
    mas: 'Comparen sus centrales con los datos de La matriz de Chile y acuerden una propuesta para su región, con una ventaja y un costo.',
    niveles: ['Las aspas giran y se enciende la luz.', 'El campo magnético que cambia empuja a los electrones del cobre.', 'Energía de movimiento → energía eléctrica · voltaje (V)'],
    apoyo: 'Entregue tarjetas (agua, turbina, generador, casa) para ordenar la cadena antes de escribirla.',
    desafio: 'Un panel solar no tiene nada que gire. Averigüen en su escena cómo genera y qué lo limita.',
  },
};
