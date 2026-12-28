export default {
  'enlace-covalente': {
    oa: '8-13', hab: 'i',
    antes: [['Los electrones externos participan en los enlaces.', 'enlace-octeto'], ['Los no metales están arriba a la derecha de la tabla.', 'tabla-tabla3d']],
    creen: [
      { dice: 'En un enlace covalente los electrones siempre se comparten por igual.', porque: 'La palabra «compartir» suena a mitad y mitad.', muestra: 'Compare H₂ con H₂O. En el primero los átomos son iguales y el enlace es apolar. En el agua, el oxígeno atrae más el par: la diferencia de electronegatividad es 1,24.', m: 3, q: 'En el agua, ¿qué átomo atrae más los electrones compartidos?', r: 'El oxígeno, que es más electronegativo. Por eso queda con carga parcial negativa (δ−).', f: 'peterson89' },
      { dice: 'Los átomos se unen porque quieren completar 8 electrones.', porque: 'Así se suele contar la regla del octeto, y es fácil de recordar.', muestra: 'Mientras los átomos se acercan, señale que los dos núcleos (+) atraen a la vez el mismo par (−). Eso los mantiene unidos; el octeto sirve para contar.', m: 2, q: '¿Qué mantiene unidos a los dos átomos de H₂?', r: 'La atracción de los dos núcleos por el par de electrones que comparten.', f: 'taber98' },
    ],
    preg: [
      ['¿Cuántos pares comparten H₂, O₂ y N₂?', '1, 2 y 3: enlace simple, doble y triple.'],
      ['¿Por qué el hidrógeno queda con 2 electrones y el oxígeno con 8?', 'Porque el primer nivel se llena con 2 (dueto), y el oxígeno completa 8 en el segundo (octeto).'],
      ['Al respirar sale CO₂. ¿Cuántos pares comparte el carbono en total?', 'Cuatro: dos con cada oxígeno.'],
    ],
    c5: [
      ['Con los átomos separados: ¿cuántos hidrógenos se unirán al oxígeno y por qué?', 1],
      ['Cada pareja recorre tres moléculas paso a paso y cuenta los pares compartidos.', 2, 'compartir'],
      ['Concepto clave: los átomos quedan unidos porque los dos núcleos atraen los electrones que comparten.', 3],
      ['Pasen la molécula a Lewis: ¿qué muestra cada dibujo y qué esconde?', 4],
      ['Dibujen la estructura de Lewis del NH₃ y revísenla en la escena.', 0, 'ticket'],
    ],
    t: [[5, 14, 9, 11, 6], [7, 22, 14, 37, 10]],
    mas: 'Armen las mismas moléculas en el Laboratorio libre o con plasticina y palitos, y comparen cuántos pares tiene cada una.',
    niveles: ['El agua, el oxígeno del aire y el gas natural.', 'Átomos de no metales que comparten pares de electrones.', 'H–O–H · O=O · N≡N'],
    apoyo: 'Parta con H₂ y Cl₂. Use porotos de dos colores para los electrones de cada átomo y muévalos hasta compartir un par.',
    desafio: 'Ordenen HCl, H₂O y NH₃ según su diferencia de electronegatividad. ¿Cuál tiene el enlace más polar? (El agua: 1,24).',
  },
  'enlace-ionico': {
    oa: '8-13', hab: 'i',
    antes: [['Un catión perdió electrones y un anión los ganó.', 'atomo-armar'], ['Cargas distintas se atraen.', 'experimentos-electrica']],
    creen: [
      { dice: 'El enlace iónico es el paso del electrón del metal al no metal.', porque: 'Es lo primero que muestra casi todo dibujo.', muestra: 'Separe los pasos: al transferirse el electrón se forman los iones. El enlace es lo que viene después: la atracción entre cargas opuestas.', m: 4, q: 'Si se evapora agua con sal, los iones ya venían formados. ¿Hay enlace iónico en los cristales que quedan?', r: 'Sí, aunque ningún electrón pase de uno a otro: el enlace es la atracción entre los iones.', f: 'vladusic16' },
      { dice: 'La sal está hecha de moléculas de NaCl.', porque: 'La fórmula se escribe igual que la del agua, H₂O.', muestra: 'Pase a la red cristalina: cada Na⁺ está rodeado por 6 Cl⁻, y no se ven parejas.', m: 5, q: 'En el cristal, ¿cuál es la pareja de un Na⁺?', r: 'Ninguna en especial: atrae a los 6 Cl⁻ que lo rodean. NaCl solo indica la proporción 1 : 1.', f: 'vladusic16' },
    ],
    preg: [
      ['¿Qué le pasa al tamaño del sodio y del cloro al formar iones?', 'El sodio se achica y el cloro crece.'],
      ['¿Por qué el cloruro de calcio es CaCl₂?', 'Cada Ca²⁺ necesita dos Cl⁻ para que la carga total sea 0.'],
      ['¿Por qué un grano de sal se parte con un golpe y no se aplasta como el cobre?', 'Al correrse una capa, quedan juntos iones de igual carga: se repelen y el cristal se parte.'],
    ],
    c5: [
      ['Muestre sal gruesa: ¿por qué sus granos tienen caras planas?', 0],
      ['Recorran NaCl, MgO y CaCl₂, y anoten cuántos electrones cede y recibe cada átomo.', 2],
      ['Concepto clave: el enlace iónico es la atracción entre iones de carga opuesta, en todas las direcciones.', 4],
      ['En la red, cuenten los vecinos de un Na⁺ y de un Cl⁻, y vuelvan a la pregunta de la sal gruesa.', 5],
      ['Con los nombres tapados, digan qué ion es cada uno y cómo lo saben.', 3, 'interrogar'],
    ],
    t: [[5, 13, 10, 11, 6], [7, 20, 14, 39, 10]],
    mas: 'Disuelvan sal en agua, déjenla evaporar en un plato oscuro hasta la clase siguiente y miren los cristales con lupa.',
    niveles: ['Cristales duros que se funden a temperaturas muy altas.', 'Iones positivos y negativos que se atraen y forman una red.', 'Na⁺ + Cl⁻ → NaCl · (+1) + (−1) = 0'],
    apoyo: 'Antes de los símbolos, use fichas con + y − que se combinen hasta sumar 0.',
    desafio: 'Predigan la fórmula del compuesto de aluminio y oxígeno, y revísenla en la escena (Al₂O₃).',
  },
};
