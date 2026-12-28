export default {
  'atomo-armar': {
    oa: '8-14', hab: 'i',
    antes: [['El átomo tiene un núcleo muy pequeño y electrones alrededor.', 'modelos-rutherford'], ['Los protones son positivos, los electrones negativos y los neutrones no tienen carga.', 'atomo-particulas']],
    creen: [
      { dice: 'El átomo normal tiene igual número de protones que de neutrones. Los isótopos son otra cosa.', porque: 'Casi siempre se parte con carbono-12 y oxígeno-16, que cumplen esa igualdad.', muestra: 'Agregue un neutrón al carbono-12: queda con A = 13 y sigue siendo carbono. Los dos son isótopos del carbono.', m: 2, q: 'El carbono-13 tiene 6 protones y 7 neutrones. ¿Es carbono u otro elemento?', r: 'Es carbono, porque tiene 6 protones. El carbono-12 también es un isótopo.', f: 'schmidt03' },
      { dice: 'Todos los átomos pesan lo mismo.', porque: 'En muchos dibujos los átomos son bolitas iguales.', muestra: 'Mire el número A: 12 en el carbono-12 y 13 con un neutrón más. Cada protón o neutrón suma 1; el electrón, casi nada.', m: 2, q: '¿Qué átomo tiene más masa: uno de carbono-12 o uno de carbono-13?', r: 'El de carbono-13: tiene un neutrón más.', f: 'griffiths92' },
    ],
    preg: [
      ['¿Qué cambia al agregar un protón, al agregar un neutrón y al quitar un electrón?', 'Con un protón más cambia el elemento; con un neutrón más, el isótopo; con un electrón menos queda un ion positivo.'],
      ['¿Por qué el átomo queda positivo al quitarle un electrón, si no se agregó nada?', 'Porque quedan más protones que electrones: 6 contra 5.'],
      ['El litio de una batería está como Li⁺ (Z = 3). ¿Cuántos protones y electrones tiene?', '3 protones y 2 electrones.'],
    ],
    c5: [
      ['¿Qué habría que cambiarle a un átomo de carbono para que fuera nitrógeno?', 1],
      ['En parejas: uno pide un átomo (Z, A y carga) y el otro lo arma.', 1],
      ['Concepto clave: los protones definen el elemento; los neutrones, el isótopo; los electrones, la carga.', 3],
      ['Armen Na⁺ y Cl⁻, y busquen un gas noble con los mismos electrones que cada uno.', 4],
      ['Con los nombres tapados, digan qué átomo es, solo contando sus partículas.', 2, 'interrogar'],
    ],
    t: [[5, 14, 9, 11, 6], [7, 22, 13, 38, 10]],
    mas: 'Con porotos de tres colores, cada grupo arma un átomo y los demás lo identifican. Registren Z, A y carga.',
    niveles: ['El carbono y el nitrógeno son sustancias muy distintas: un sólido negro y un gas sin color.', 'Un solo protón de diferencia en el núcleo.', 'Carbono-12 · carbono-13 · C⁺ · A = protones + neutrones'],
    apoyo: 'Cambie una sola partícula a la vez y complete una tabla con tres filas: protones, neutrones, electrones.',
    desafio: 'Encuentren dos iones distintos con 10 electrones y expliquen por qué no son el mismo elemento.',
  },
};
