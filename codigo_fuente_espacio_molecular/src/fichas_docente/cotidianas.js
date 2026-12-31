export default {
  'cotidianas-oxidacion': {
    oa: '1m-17', hab: 'c',
    antes: [['En un cambio químico se forman sustancias nuevas.', 'cotidianas-evidencias'], ['El oxígeno es uno de los gases del aire.', 'entorno-aire']],
    creen: [
      { dice: 'Un clavo oxidado pesa menos, porque el óxido se come el metal.', porque: 'El metal se adelgaza y el óxido se desprende en polvo.', muestra: 'Lea la ecuación con el curso: el hierro se une con oxígeno y agua que vienen de afuera. Si no se pierde nada, la masa del clavo con su óxido sube.', m: 3, q: 'Pesamos un clavo, dejamos que se oxide y lo pesamos con todo su óxido. ¿Pesa más, menos o igual?', r: 'Más: se le sumaron oxígeno y agua.', f: 'driver94' },
      { dice: 'Oxidarse es solo un cambio de aspecto: el aire no tiene nada que ver.', porque: 'Es lento, no hay llamas ni burbujas, y el oxígeno no se ve.', muestra: 'Compare los tres tubos en el día 10: solo se oxida el clavo que tiene agua y aire a la vez. El oxígeno participa en la reacción.', m: 3, q: 'En el tubo 2 hay agua, pero hervida y con aceite encima. ¿Por qué no se oxida?', r: 'Porque casi no tiene oxígeno disuelto, y el aceite impide que entre más.', f: 'hesse92' },
    ],
    preg: [
      ['¿En qué tubo aparece óxido?', 'Solo en el tubo 3, que tiene agua y aire.'],
      ['¿Qué necesita el hierro para oxidarse?', 'Agua y oxígeno juntos. Con uno solo no basta.'],
      ['¿Por qué las rejas de la costa se oxidan antes que las del interior?', 'La humedad y la sal del aire marino aceleran la reacción.'],
    ],
    c5: [
      ['Muestre un clavo oxidado y uno nuevo: ¿qué le pasó? ¿Pesa más o menos?', 1],
      ['Planteen una hipótesis sobre qué tubo se oxida, y digan qué cambia y qué se mantiene en cada uno.', 2],
      ['Concepto clave: el hierro reacciona con oxígeno y agua, y forma una sustancia nueva.', 3],
      ['Comparen las formas de protegerlo y elijan una para una reja junto al mar. Justifiquen.', 4],
      ['Expliquen por qué pintar un clavo evita que se oxide, usando las palabras agua y oxígeno.', 0, 'ticket'],
    ],
    t: [[5, 13, 9, 12, 6], [8, 20, 14, 38, 10]],
    mas: 'Preparen los tres tubos y fotografíenlos durante 10 días. El agua hervida la prepara usted, no el curso.',
    niveles: ['El clavo brillante se cubre de un sólido café rojizo.', 'Átomos de hierro que se unen con oxígeno y agua.', '4 Fe + 3 O₂ + 2n H₂O → 2 Fe₂O₃·nH₂O'],
    apoyo: 'Entregue una tabla de los tres tubos con dos preguntas de sí o no: ¿hay agua?, ¿hay oxígeno?',
    desafio: 'El zinc sigue protegiendo al hierro aunque la capa se raye. Averigüen por qué la pintura no lo logra.',
  },
  'cotidianas-combustion': {
    oa: '1m-17', hab: 'f',
    antes: [['Una ecuación balanceada tiene los mismos átomos a ambos lados.', 'reacciones'], ['Cerca de 21 de cada 100 moléculas del aire son de oxígeno.', 'entorno-aire']],
    creen: [
      { dice: 'El fuego consume la materia: el gas y el oxígeno desaparecen.', porque: 'Los gases que salen no se ven, y se habla de «gastar» gas.', muestra: 'Con «Mucho» aire, apriete Reaccionar y siga un carbono en la lupa: entra en CH₄ y sale en CO₂. Entran y salen los mismos átomos.', m: 1, q: 'Quemamos metano en un recipiente cerrado. ¿Cambia la masa total?', r: 'No: adentro quedan los mismos átomos, en otras sustancias.', f: 'mineduc16b' },
      { dice: 'Al romper los enlaces del combustible se libera su energía.', porque: 'Se suele decir que la energía está guardada en los enlaces.', muestra: 'Avance por los tres pasos de la reacción. Romper enlaces absorbe energía; la que se libera viene de formar los del CO₂ y del agua.', m: 1, q: '¿Cuándo se libera energía: al romper enlaces o al formarlos?', r: 'Al formarlos. En una combustión se libera más de lo que costó romper los primeros.', f: 'boo98' },
      { dice: 'Una llama amarilla y grande calienta más.', porque: 'Se ve más alta y más brillante que la azul.', muestra: 'Pase de «Mucho» a «Poco»: la llama crece, pero el agua demora más. El Ministerio de Salud advierte que la llama amarilla pierde energía y puede formar CO.', m: 2, q: 'Dos cocinas gastan el mismo gas: una con llama azul y otra amarilla. ¿En cuál hierve antes el agua?', r: 'En la azul: todo el carbono llega a CO₂ y se libera más energía.', f: 'minsal17' },
    ],
    preg: [
      ['¿Cómo cambia la llama cuando entra menos aire?', 'Pasa de azul a amarilla, crece y aparece hollín.'],
      ['¿Por qué se forma CO cuando falta aire?', 'Porque no alcanza el oxígeno para que cada carbono se una con dos átomos de O.'],
      ['La llama de un calefactor a gas se puso amarilla. ¿Qué hay que hacer?', 'Apagarlo, ventilar y llamar a una persona autorizada por la SEC. Puede estar formando CO, que no se ve ni se huele.'],
    ],
    c5: [
      ['En Magallanes hubo 113 accidentes por CO entre 1986 y mayo de 2017 (Ministerio de Salud, 2017). ¿Por qué piden ventilar?', 5],
      ['Muevan la perilla de 130 % a 40 % y anoten en una tabla el color de la llama, el CO, el hollín y la demora.', 2],
      ['Concepto clave: con oxígeno de sobra se forman CO₂ y agua. Si falta, aparecen CO y hollín. El color es una pista; el CO se mide.', 3],
      ['Comparen la cocina, el motor y el calefactor: ¿por dónde entra el aire y adónde van los gases?', 4],
      ['Resuelvan un reto por nivel y hagan un aviso para la casa con dos señales de peligro y dos medidas.', 0, 'ticket'],
    ],
    t: [[5, 13, 10, 10, 7], [7, 20, 15, 36, 12]],
    mas: 'Demostración a su cargo: tape una vela con frascos de distinto tamaño y midan cuánto dura encendida. Lentes de seguridad, pelo tomado y nada inflamable cerca.',
    niveles: ['Una llama azul o amarilla, la olla tiznada y la aguja de la sonda.', 'Moléculas de metano y de oxígeno que reordenan sus átomos.', 'CH₄ + 2 O₂ → CO₂ + 2 H₂O'],
    apoyo: 'Si el curso responde que el gas desaparece, vuelva a «Con mucho aire» y cuenten los carbonos. Si responde que basta mirar el color, vuelva a «Con poco aire» y lean la sonda.',
    desafio: 'Balanceen la combustión del propano, C₃H₈ (C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O).',
  },

};
