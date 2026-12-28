export default {
  'nomenclatura-fabrica': {
    oa: '1m-19', hab: 'i',
    antes: [['Los metales forman cationes y muchos no metales forman aniones.', 'enlace-ionico'], ['La carga de un ion sale de los electrones que perdió o ganó.', 'atomo-armar']],
    creen: [
      { dice: 'El compuesto queda con carga, igual que los iones que lo forman.', porque: 'Vienen de escribir los iones con sus signos y los siguen copiando en la fórmula.', muestra: 'Mire «Carga neta»: con un Al³⁺ y un O²⁻ queda en +1. Complete hasta llegar a 0: recién ahí hay un compuesto, Al₂O₃, sin carga.', m: 1, q: '¿Qué carga tiene el Al₂O₃?', r: '0, porque 2 × (+3) + 3 × (−2) = 0.', f: 'taneo25' },
      { dice: 'La fórmula de un compuesto iónico muestra una molécula.', porque: 'En H₂O y en CO₂ sí es así.', muestra: 'Con las fuerzas a la vista, cada ion atrae a todos los de carga opuesta que tiene cerca. La fórmula solo da la proporción.', m: 3, q: '¿Qué significan el 2 y el 3 en Al₂O₃?', r: 'Que en el cristal hay 2 iones de aluminio por cada 3 de oxígeno.', f: 'vladusic16' },
    ],
    preg: [
      ['¿Cuántos Al³⁺ y cuántos O²⁻ hacen falta para llegar a carga 0?', '2 de Al³⁺ y 3 de O²⁻.'],
      ['¿Por qué el óxido de aluminio no se escribe AlO?', 'Porque quedaría con carga +1: falta carga negativa.'],
      ['La cal apagada tiene iones Ca²⁺ y OH⁻. ¿Cuáles son su fórmula y su nombre?', 'Ca(OH)₂, hidróxido de calcio: dos OH⁻ por cada Ca²⁺.'],
    ],
    c5: [
      ['¿Por qué la sal es NaCl, pero el óxido de aluminio es Al₂O₃?', 1],
      ['Cada pareja arma cuatro compuestos y anota la carga neta en cada intento.', 1],
      ['Concepto clave: las cargas opuestas se atraen y se combinan en la proporción que da carga total 0.', 2],
      ['Armen un compuesto ternario con OH⁻ u otro anión con oxígeno, y escriban su nombre.', 0],
      ['Dicte un nombre y pida la fórmula. Después, al revés.', 0, 'ticket'],
    ],
    t: [[4, 15, 9, 11, 6], [6, 24, 13, 37, 10]],
    mas: 'Busquen en casa tres etiquetas con compuestos (sal, bicarbonato, antiácido) y escriban su fórmula y sus iones. Sin abrir ni mezclar productos.',
    niveles: ['Sólidos como la sal, la cal o la alúmina.', 'Cationes y aniones que se atraen y compensan sus cargas.', '2 × (+3) + 3 × (−2) = 0 → Al₂O₃'],
    apoyo: 'Use piezas de papel con dientes y huecos según la carga, para que calcen antes de escribir la fórmula.',
    desafio: 'Escriban y nombren los óxidos que forman el Fe²⁺ y el Fe³⁺, y digan qué indica el número romano (FeO y Fe₂O₃).',
  },
};
