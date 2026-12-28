export default {
  'circuitos-circuito': {
    oa: '8-10', hab: 'j',
    antes: [['En un metal hay electrones que se pueden mover.', 'enlace-metalico'], ['Una pila empuja electrones gracias a una reacción química.', 'generacion-pila']],
    creen: [
      { dice: 'La corriente se gasta: a la segunda ampolleta le llega menos.', porque: 'La pila se agota y en la casa se habla de «consumo».', muestra: 'En serie, mida la corriente (A) en la pila y en cada ampolleta: siempre es 0,25 A. Lo que sale como luz y calor es energía.', m: 1, q: 'Antes de la primera ampolleta pasan 0,25 A. ¿Cuánto pasa después de la segunda?', r: '0,25 A: en serie la corriente es la misma en todo el circuito.', f: 'engelhardt04' },
      { dice: 'La pila entrega siempre la misma corriente, sin importar qué se conecte.', porque: 'En el envase sale un número fijo (1,5 V), y lo leen como «cuánta electricidad da».', muestra: 'Con la misma pila de 6 V, compare la corriente total: 0,25 A en serie y 1,00 A en paralelo.', m: 3, q: 'Cambiamos el circuito y dejamos la misma pila. ¿Cambia la corriente?', r: 'Sí: depende también de la resistencia. Lo que la pila mantiene es el voltaje.', f: 'engelhardt04' },
    ],
    preg: [
      ['¿Qué pasa con las demás ampolletas al desatornillar una, en serie y en paralelo?', 'En serie se apagan todas: se cortó el único camino. En paralelo, las demás siguen encendidas.'],
      ['¿Por qué en paralelo cada ampolleta brilla más que en serie?', 'Porque recibe los 6 V completos. En serie se los reparten: 3 V cada una.'],
      ['¿Cómo están conectadas las luces de su casa? ¿Cómo lo saben?', 'En paralelo: se puede apagar una y las demás siguen encendidas.'],
    ],
    c5: [
      ['En una guirnalda antigua se quema una ampolleta y se apagan todas. ¿Por qué?', 2],
      ['Midan V, A y W en los dos circuitos y completen una tabla.', 1],
      ['Concepto clave: en serie hay un solo camino; en paralelo, uno para cada ampolleta. La corriente no se gasta: la energía se transforma.', 3],
      ['Agreguen una tercera ampolleta a cada circuito. Predigan antes el brillo y la corriente total.', 3],
      ['Dibujen un circuito para dos piezas con una luz cada una, y expliquen por qué lo eligieron.', 0, 'ticket'],
    ],
    t: [[5, 14, 10, 10, 6], [7, 20, 13, 40, 10]],
    mas: 'Armen los dos circuitos con pilas AA, cables y ampolletas de linterna. Nunca con el enchufe de la pared.',
    niveles: ['Las ampolletas brillan más, brillan menos o se apagan.', 'Electrones que avanzan por un camino o por varios.', 'I = V ÷ R · 6 V ÷ 24 Ω = 0,25 A'],
    apoyo: 'Imprima una lámina de cada circuito y siga el camino con el dedo. Parta con dos ideas: un camino, dos caminos.',
    desafio: 'Calculen la corriente total con tres ampolletas de 12 Ω en serie y en paralelo, y compruébenlo (0,17 A y 1,50 A).',
  },
  'circuitos-casa': {
    oa: '8-10', hab: 'j',
    antes: [['En paralelo, cada aparato recibe todo el voltaje y se apaga sin afectar a los demás.', 'circuitos-circuito'], ['La corriente que pasa por el cuerpo es peligrosa.', 'cargas-riesgos']],
    creen: [
      { dice: 'Cada enchufe tiene su propio cable directo al tablero.', porque: 'En la pared los enchufes se ven separados, y los cables van escondidos.', muestra: 'Los aparatos de la cocina y la lavadora suman 17,5 A en un mismo circuito de 16 A. El automático corta ese circuito y las luces siguen.', m: 1, q: 'Al prender el hervidor se corta toda la cocina, pero no las luces. ¿Por qué?', r: 'Porque los enchufes de la cocina comparten un circuito y las luces van en otro.', f: 'best' },
      { dice: 'Si hay un automático o un fusible, el aparato ya no puede dar la corriente.', porque: 'Se llama protección y corta cuando algo falla.', muestra: 'En la fuga sin diferencial pasan 0,11 A por la persona y el automático no salta: corta recién sobre los 16 A.', m: 4, q: '¿Qué protege a la persona: el automático o el diferencial?', r: 'El diferencial: corta cuando se escapan 0,03 A. El automático protege los cables.', f: 'best' },
    ],
    preg: [
      ['En la sobrecarga, ¿qué circuito se corta y cuáles siguen?', 'Se corta el de cocina y lavado. Alumbrado y enchufes siguen.'],
      ['¿Por qué se calienta el cable cuando hay muchos aparatos en un mismo circuito?', 'En paralelo sus corrientes se suman, y con más corriente el cable se calienta más.'],
      ['Una LED de 9 W y una incandescente de 60 W dan casi la misma luz. ¿Cuánta energía se ahorra en 30 días, con 5 horas diarias?', '51 W × 150 h = 7.650 Wh: cerca de 7,7 kWh.'],
    ],
    c5: [
      ['¿A quién se le ha cortado la luz al prender un aparato? ¿Se cortó toda la casa o una parte?', 0],
      ['Cada grupo estudia una falla y anota qué pasó, por qué y cómo se arregla.', 1, 'compartir'],
      ['Concepto clave: el automático protege los cables y el diferencial protege a las personas.', 3],
      ['Con la boleta del mes de la escena, propongan dos cambios que ahorren más energía.', 0],
      ['Dé tres casos (muchos aparatos, cables que se tocan, alguien recibe la corriente) y pida decir qué protección actúa.', 0, 'ticket'],
    ],
    t: [[5, 14, 10, 10, 6], [7, 23, 15, 35, 10]],
    mas: 'Anoten la potencia que sale en la etiqueta de cinco aparatos y sus horas de uso, y calculen los kWh del mes. Solo leer: no abrir ni desarmar nada.',
    niveles: ['Se corta la luz de la cocina.', 'Más electrones por segundo en el mismo cable: más choques y más calor.', 'I = P ÷ V · 3.850 W ÷ 220 V = 17,5 A'],
    apoyo: 'Use la tarjeta de la escena (Qué pasó, Por qué, Cómo se arregla) como tabla para completar con palabras o dibujos.',
    desafio: 'Repartan los ocho aparatos de la escena en tres circuitos (10, 16 y 16 A) para usarlos todos a la vez sin que salte ninguno.',
  },
};
