export default {
  'modelos-rutherford': {
    oa: '8-12', hab: 'i',
    antes: [['Thomson propuso una esfera positiva con electrones repartidos.', 'modelos-thomson'], ['Cargas iguales se repelen.', 'experimentos-electrica']],
    creen: [
      { dice: 'El núcleo es grande y los electrones están pegados alrededor.', porque: 'Los dibujos agrandan el núcleo para que se alcance a ver.', muestra: 'Cuente con el curso: casi todas las partículas cruzan derecho. Con un núcleo grande rebotarían muchas más. La escena exagera los rebotes para que se vean.', m: 2, q: 'En el experimento real rebotó 1 de cada 8000 partículas. ¿Qué dice eso del tamaño del núcleo?', r: 'Que es diminuto: casi todas pasan lejos de él.', f: 'harrison96' },
      { dice: 'Un modelo atómico es una copia del átomo real, en grande.', porque: 'En otras clases los modelos son maquetas: una casa, un volcán.', muestra: 'Muestre primero la predicción con el modelo de Thomson y después el resultado. El modelo sirvió para predecir, no calzó y hubo que cambiarlo.', m: 1, q: 'Si el dibujo no es una foto del átomo, ¿para qué sirve el modelo?', r: 'Para explicar y predecir. Se usa mientras calce con la evidencia.', f: 'grosslight91' },
    ],
    preg: [
      ['¿Qué hace la mayoría de las partículas alfa? ¿Y unas pocas?', 'La mayoría pasa casi derecho, algunas se desvían y muy pocas rebotan.'],
      ['¿Por qué algunas se devuelven?', 'Pasan muy cerca del núcleo, que es positivo y tiene casi toda la masa: las repele.'],
      ['¿Qué se habría visto si los átomos de oro fueran como los de Thomson?', 'Ninguna partícula se habría desviado mucho, porque la carga positiva estaría repartida.'],
    ],
    c5: [
      ['Muestre la predicción con el modelo de Thomson: ¿qué esperaban ver?', 1],
      ['Cuenten cuántas pasan, se desvían y rebotan, y anoten qué los sorprende.', 2],
      ['Concepto clave: el átomo es casi todo vacío, con un núcleo muy pequeño y positivo que tiene casi toda la masa.', 3],
      ['Escriban qué evidencia obligó a dejar el modelo de Thomson, con una frase «si…, entonces…».', 0],
      ['Con los nombres tapados, digan qué es cada parte y qué evidencia la apoya.', 3, 'interrogar'],
    ],
    t: [[6, 12, 11, 10, 6], [8, 20, 15, 37, 10]],
    mas: 'Con una caja cerrada que esconde una figura y una bolita, averigüen su forma sin abrirla. Dibujen su modelo y compárenlo con el trabajo de Rutherford.',
    niveles: ['Partículas que cruzan una lámina de oro muy delgada, y unas pocas que se devuelven.', 'Un núcleo diminuto y positivo que repele a las partículas alfa.', 'Partícula alfa: He²⁺ · oro: Au, Z = 79'],
    apoyo: 'Dé tres tarjetas (pasa, se desvía, rebota) para unir cada una con el lugar del átomo por donde pasó la partícula.',
    desafio: 'Si el átomo midiera 100 m, como una cancha, y el núcleo es 100.000 veces más chico, ¿de qué tamaño sería? (1 mm).',
  },
  'modelos-bohr': {
    oa: '8-12', hab: 'i',
    antes: [['El átomo tiene un núcleo y electrones alrededor.', 'modelos-rutherford'], ['Cada metal da un color propio a la llama.', 'experimentos-llama']],
    creen: [
      { dice: 'Los electrones giran como planetas alrededor del Sol.', porque: 'Es el dibujo más repetido, en libros, logos y películas.', muestra: 'El electrón pasa de un nivel a otro y nunca queda entre dos. Un planeta sí podría girar a cualquier distancia. Cierre con la sección Mecanocuántico.', m: 4, q: '¿Puede el electrón quedarse entre el nivel 1 y el 2?', r: 'No: solo puede tener ciertas energías. El modelo actual conserva los niveles, pero no las órbitas.', f: 'harrison96' },
      { dice: 'Cada nivel tiene su luz: el color depende solo del nivel de donde salta el electrón.', porque: 'Ven una línea por color y la asocian a una sola órbita.', muestra: 'Mientras el electrón está quieto en su nivel, no emite nada. La luz sale al bajar, y su energía es la diferencia entre los dos niveles.', m: 2, q: '¿De qué depende el color: del nivel de donde sale, del nivel adonde llega o de los dos?', r: 'De los dos: el fotón lleva la diferencia de energía entre ellos.', f: 'savall16' },
    ],
    preg: [
      ['¿El hidrógeno da un arcoíris completo?', 'No: se ven solo cuatro líneas de colores exactos.'],
      ['¿Por qué las líneas del hidrógeno son siempre las mismas?', 'Porque sus niveles son fijos, y las diferencias de energía entre ellos también.'],
      ['¿Cómo se sabe qué elementos hay en una estrella sin ir a ella?', 'Se compara su luz con las líneas de cada elemento, que son como una huella.'],
    ],
    c5: [
      ['Muestre el tubo encendido: ¿por qué hay líneas y no un arcoíris?', 1],
      ['Suban y bajen el electrón, y anoten en cada caso si entra o sale luz.', 3],
      ['Concepto clave: la luz sale cuando el electrón baja de nivel, y lleva la diferencia de energía entre los dos.', 4],
      ['Toquen cada línea y relaciónenla con un salto. Compárenlo con el ensayo a la llama.', 1],
      ['Escriban qué explicó Bohr que Rutherford no podía, y qué parte de su modelo ya no se usa.', 0, 'ticket'],
    ],
    t: [[5, 12, 11, 11, 6], [7, 20, 15, 38, 10]],
    mas: 'Miren el reflejo de una ampolleta LED y de un tubo fluorescente en un CD, y dibujen los colores que ven. Nunca el Sol.',
    niveles: ['El gas hidrógeno brilla y el prisma separa cuatro líneas.', 'Un electrón baja de nivel y entrega un fotón.', 'E del fotón = E de arriba − E de abajo · del 1 al 3: 12,09 eV'],
    apoyo: 'Compare los niveles con los peldaños de una escalera: se puede estar en uno o en otro, no entremedio. Se puede mostrar con el cuerpo.',
    desafio: 'El nivel 3 tiene −1,51 eV y el 2, −3,40 eV. Calculen la energía del fotón al bajar y digan qué línea es (1,89 eV, la roja).',
  },
};
