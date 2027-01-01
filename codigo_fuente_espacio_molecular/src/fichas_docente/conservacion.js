export default {
  'conservacion-abierto': {
    oa: '1m-18', hab: 'c',
    antes: [['En una reacción los átomos se reordenan y su cantidad no cambia.', 'reacciones'], ['El aire es materia: está hecho de moléculas.', 'entorno-aire']],
    creen: [
      { dice: 'Si se forma un sólido, la masa aumenta, porque lo sólido pesa más.', porque: 'Un sólido se siente más pesado que un líquido.', muestra: 'Elija el ejemplo Dos disoluciones claras y haga reaccionar: aparece un sólido blanco y la balanza marca lo mismo.', m: 0, q: 'Juntamos dos líquidos claros y se forma un sólido blanco. ¿La balanza sube, baja o queda igual?', r: 'Queda igual: no entró ni salió nada. Los átomos solo se reordenaron.', f: 'ozmen03' },
      { dice: 'Si la balanza marca menos, parte de la materia se destruyó.', porque: 'El gas que sale no se ve, y parece que no pesara.', muestra: 'La balanza marca 0,79 g menos y la niebla cae por el borde. En la lupa, 3 CO₂ quedan con un aro que dice «fuera»: ahí están esos átomos.', m: 3, q: 'La balanza bajó de 115,62 g a 114,83 g. ¿Dónde están esos 0,79 g?', r: 'En el aire: es el CO₂ que salió del matraz.', f: 'basheer18' },
    ],
    preg: [
      ['¿Qué cambia entre el matraz abierto y el matraz con tapón?', 'Abierto, la balanza baja 0,79 g. Con tapón no cambia, mientras aguante: con más gas salta y la masa baja de golpe.'],
      ['Con el globo, la balanza baja 0,52 g aunque no salió ningún átomo. ¿Por qué?', 'El globo inflado ocupa más lugar y el aire lo empuja hacia arriba. La masa es la misma: baja lo que marca la balanza.'],
      ['Al arder, un trozo de virutilla de acero queda más pesado. ¿Se creó materia?', 'No: se le unió oxígeno del aire.'],
    ],
    c5: [
      ['Haga votar: al mezclar vinagre y bicarbonato, ¿la masa sube, baja o queda igual?', 1],
      ['Prueben los cuatro cierres y anoten en una tabla la masa, el globo y la presión, antes y después.', 3],
      ['Concepto clave: la masa se conserva. Hay que contar también lo que entra o sale.', 3],
      ['Comparen el globo con el frasco de válvula: en los dos quedó todo dentro. ¿Por qué uno marca un poco menos?', 5],
      ['Resuelvan un reto por nivel y el caso de la virutilla que arde: ¿sube o baja?, ¿de dónde sale la diferencia?', 0, 'ticket'],
    ],
    t: [[5, 13, 10, 11, 6], [7, 20, 14, 39, 10]],
    mas: 'Háganlo con una botella plástica, vinagre, bicarbonato y una balanza de cocina: abierta y con globo. Nunca con la tapa puesta, porque el gas la puede reventar.',
    niveles: ['Burbujas, una niebla que baja y una balanza que marca menos.', 'Los mismos átomos: unos dentro del matraz y otros fuera.', 'NaHCO₃ + CH₃COOH → CH₃COONa + CO₂ + H₂O'],
    apoyo: 'Si el curso responde que la masa se perdió, vuelva a «Abierto» y cuenten los átomos de fuera. Si responde que el gas no pesa, vuelva a «Con válvula»: el gas sigue dentro y la balanza marca lo mismo.',
    desafio: 'Calculen cuánto CO₂ puede salir de 1,50 g de bicarbonato y compárenlo con la balanza (0,79 g).',
  },
};
