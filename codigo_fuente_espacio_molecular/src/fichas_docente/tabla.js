export default {
  'tabla-tabla3d': {
    oa: '8-14', hab: 'c',
    antes: [['El número atómico es la cantidad de protones.', 'atomo-armar'], ['Los electrones externos participan en los enlaces.', 'enlace-octeto']],
    creen: [
      { dice: 'Mientras más protones tiene un átomo, más grande es.', porque: 'Parece lógico: más partículas ocupan más espacio.', muestra: 'Con el relieve de radio atómico, recorra un período de izquierda a derecha: el número atómico sube y el relieve baja.', m: 3, q: '¿Qué átomo es más grande: el sodio (Z = 11) o el cloro (Z = 17)?', r: 'El sodio. En un mismo período, más protones atraen con más fuerza a los electrones y el átomo se achica.', f: 'eymur13' },
      { dice: 'La masa atómica de un elemento es un número entero.', porque: 'Se obtiene de contar protones y neutrones, y esas cantidades son enteras.', muestra: 'Toque el cloro y lea su masa atómica: 35,45 u. Es el promedio de sus isótopos, según cuánto hay de cada uno.', m: 1, q: 'Ningún átomo de cloro tiene masa 35,45. ¿De dónde sale ese número?', r: 'Es un promedio: hay más cloro-35 que cloro-37.', f: 'schmidt03' },
    ],
    preg: [
      ['¿Dónde están los metales y dónde los no metales?', 'Los metales, a la izquierda y al centro: son la mayoría. Los no metales, arriba a la derecha, más el hidrógeno.'],
      ['¿Por qué el sodio y el potasio reaccionan de forma parecida?', 'Están en el mismo grupo: los dos tienen 1 electrón de valencia.'],
      ['Mendeléyev dejó casillas vacías. ¿Cómo pudo predecir elementos que nadie conocía?', 'Por sus vecinos: las propiedades se repiten con un patrón.'],
    ],
    c5: [
      ['Elija una casilla sin decir sus datos: ¿qué podemos adivinar solo por su lugar?', 1],
      ['Cada grupo levanta una propiedad distinta y describe cómo cambia en un grupo y en un período.', 3, 'compartir'],
      ['Concepto clave: el lugar en la tabla permite predecir. El grupo indica los electrones de valencia y el período, los niveles.', 1],
      ['Ordenen por tamaño Li, Na y K, y después Na, Mg y Al. Compruébenlo con los átomos a escala.', 4],
      ['Dé tres pistas de un elemento y pida ubicarlo en la tabla, con su justificación.', 2, 'ticket'],
    ],
    t: [[5, 14, 10, 10, 6], [7, 22, 14, 37, 10]],
    mas: 'Cada grupo hace la ficha de un elemento importante en Chile (cobre, litio, molibdeno, yodo): lugar en la tabla, propiedades y uso.',
    niveles: ['El cobre brilla y conduce la corriente; el azufre es opaco y se quiebra.', 'Átomos con distinto tamaño y distinta cantidad de electrones externos.', 'Cu · Z = 29 · grupo 11 · período 4'],
    apoyo: 'Trabaje con los primeros 18 elementos y los colores por familia. Una tabla impresa permite rayar los patrones.',
    desafio: 'Busquen en el relieve una casilla que rompa el patrón y propongan por qué podría ocurrir.',
  },
};
