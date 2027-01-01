export default {
  'estequiometria-mol': {
    oa: '1m-20', hab: 'i',
    antes: [['La masa atómica permite comparar la masa de los átomos.', 'atomo-isotopos'], ['La fórmula dice cuántos átomos hay de cada elemento.', 'enlace-covalente']],
    creen: [
      { dice: 'Un mol es una cierta masa.', porque: 'En los ejercicios casi siempre se llega al mol pesando.', muestra: 'Los seis cubos tienen distinto tamaño y distinta masa, y en todos hay 6,022 × 10²³ partículas. Lo igual es la cantidad.', m: 3, q: '¿Qué pesa más: un mol de agua o un mol de cobre?', r: 'El de cobre: 63,55 g contra 18,02 g. Los dos tienen la misma cantidad de partículas.', f: 'furio02' },
      { dice: 'El mol sirve solo para moléculas.', porque: 'Los primeros ejemplos suelen ser gases o agua.', muestra: 'Toque los cubos: en el carbono y el cobre se cuentan átomos; en el agua y el azúcar, moléculas; en la sal, pares de iones.', m: 3, q: '¿Se puede hablar de un mol de electrones o de un mol de iones Na⁺?', r: 'Sí: el mol cuenta cualquier partícula, siempre que se diga cuál.', f: 'furio02' },
    ],
    preg: [
      ['¿En qué se parecen una docena, una resma y un mol?', 'Son formas de contar por grupos: 12, 500 y 6,022 × 10²³.'],
      ['¿Por qué en el laboratorio se pesa en vez de contar?', 'Porque las partículas son demasiadas y muy pequeñas. La masa molar permite pasar de gramos a mol.'],
      ['¿Cuántos mol hay en 36 g de agua?', 'Cerca de 2 mol: 36 ÷ 18,02.'],
    ],
    c5: [
      ['¿Cómo contarían los granos de un kilo de arroz sin contarlos uno por uno?', 1],
      ['Comparen una docena, una resma y un mol. Toquen los seis cubos y anoten la masa y la cantidad.', 3],
      ['Concepto clave: el mol cuenta partículas. La masa molar dice cuántos gramos tiene un mol.', 4],
      ['Calculen cuántos mol son 36 g de agua y 117 g de sal, y revísenlo en Convertir.', 4],
      ['Expliquen a alguien de 8.° básico qué es un mol, sin usar la palabra «gramos».', 0, 'ticket'],
    ],
    t: [[5, 13, 10, 11, 6], [8, 20, 14, 38, 10]],
    mas: 'Pesen 100 granos de arroz y estimen cuántos hay en 1 kg. Después calculen cuántos mol de azúcar hay en una cucharadita de 5 g (cerca de 0,015).',
    niveles: ['Cubos de distinto tamaño sobre una balanza.', 'La misma cantidad de partículas en cada uno.', 'n = m ÷ M · 36 g ÷ 18,02 g/mol ≈ 2 mol'],
    apoyo: 'Parta con docenas de huevos en una tabla (docenas, huevos, masa) y cambie después la palabra docena por mol.',
    desafio: 'Calculen cuántos átomos de hidrógeno hay en 18,02 g de agua (1,204 × 10²⁴).',
  },
  'estequiometria-limitante': {
    oa: '1m-20', hab: 'j',
    antes: [['Los coeficientes dicen en qué proporción se combinan las partículas.', 'reacciones'], ['Con la masa molar se pasa de gramos a mol.', 'estequiometria-molar']],
    creen: [
      { dice: 'En una reacción los dos reactantes se gastan por completo.', porque: 'En los ejercicios de balancear nunca sobra nada.', muestra: 'Vuelque las cinco botellas y toque la de 2 g: sobran 1,1 g de ácido. En la de 5 g sobran 1,5 g de bicarbonato, y su globo queda igual que el de 4 g.', m: 5, q: 'Con 5 g de bicarbonato en el mismo vinagre, ¿se acaban los dos?', r: 'No: se acaba el ácido y queda bicarbonato en el fondo. Por eso el globo ya no crece.', f: 'gauchon07' },
      { dice: 'Si la ecuación dice 1 de N₂ y 3 de H₂, reaccionan 1 g y 3 g.', porque: 'Los coeficientes se leen como si fueran gramos.', muestra: 'Ponga 10 g de cada uno. Con esa idea se acabaría primero el H₂; la escena muestra que limita el N₂. Hay que pasar a mol.', m: 3, q: 'Con 10 g de N₂ y 10 g de H₂, ¿cuál se acaba primero?', r: 'El N₂: son 0,36 mol contra 4,96 mol de H₂, y se necesitan 3 de H₂ por cada 1 de N₂.', f: 'furio02' },
    ],
    preg: [
      ['Al terminar la reacción, ¿qué queda además del producto?', 'Lo que sobró del reactante que no limita.'],
      ['¿Por qué no basta con ver cuál tiene menos gramos?', 'Porque la reacción va por partículas, y cada sustancia tiene otra masa molar.'],
      ['Con 28 g de N₂ y 3 g de H₂, ¿sirve agregar más N₂ para obtener más amoníaco?', 'No: limita el H₂, y ya sobran 14,10 g de N₂. Hay que agregar H₂.'],
    ],
    c5: [
      ['Con 8 panes y 2 láminas de queso, ¿cuántos sándwiches salen y qué sobra?', 1],
      ['Predigan qué va a sobrar en cada botella, vuelquen y miren dónde el gráfico deja de subir.', 5],
      ['Concepto clave: el reactivo limitante es el que alcanza para menos veces la reacción. Él decide cuánto producto se forma.', 2],
      ['Repitan con gramos: pasen a mol, dividan por el coeficiente y comparen.', 3],
      ['Resuelvan un reto por nivel y el caso de la valla: ¿qué limita, el hierro o el oxígeno? Justifiquen con números.', 4, 'ticket'],
    ],
    t: [[5, 11, 10, 13, 6], [6, 17, 14, 43, 10]],
    mas: 'Háganlo de verdad: 50 mL de vinagre en cada botella y 1, 2, 3, 4 y 5 g de bicarbonato en los globos. Midan su ancho con huincha. Saldrán algo más chicos: parte del CO₂ queda disuelto.',
    niveles: ['Globos que crecen hasta cierto tamaño, y polvo blanco que no reaccionó.', 'Partículas que se combinan en una proporción fija, hasta que una se acaba.', 'N₂ + 3 H₂ → 2 NH₃'],
    apoyo: 'Si el curso responde que se acaban los dos, vuelva a «Panes y queso». Si responde que más bicarbonato siempre da más gas, vuelva a los globos y comparen la botella de 4 g con la de 5 g.',
    desafio: 'Calculen cuántos gramos de H₂ hacen falta para gastar 28 g de N₂ (cerca de 6,05 g).',
  },
};
