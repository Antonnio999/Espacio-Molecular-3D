// Banco de preguntas del Modo docente: laboratorio, la materia, el entorno y la vida. Cómo se escriben: base.js
import { pr, ab, al, vf, C, A, D } from './base.js';
export default {
  libre: [
    pr('Si acercamos dos átomos de oxígeno sueltos, ¿cuántos pares de electrones compartirán?', 'Dos pares: a cada oxígeno le faltan 2 electrones para completar 8. Por eso el O₂ tiene un enlace doble.', 'Cuenten cuántos electrones le faltan a cada uno para llegar a 8.'),
    al(C, '¿Qué indica el número de electrones disponibles de un átomo en el laboratorio?', ['Cuántos enlaces más puede formar', 'Cuánta masa tiene', 'Cuántos neutrones le faltan'], 0, 'Cada electrón sin pareja puede formar un par con el de otro átomo: eso es un enlace.', 'Miren qué pasa con ese número después de unirlo a otro átomo.'),
    ab(A, 'Con 2 carbonos, 6 hidrógenos y 1 oxígeno se arman dos sustancias distintas. ¿Pueden armar las dos?', 'El etanol (CH₃–CH₂–OH) y el dimetil éter (CH₃–O–CH₃). Misma fórmula, C₂H₆O, y átomos unidos en otro orden: son isómeros.', 'Prueben el oxígeno en una punta y después entre los dos carbonos.'),
    vf(D, 'Si dos moléculas tienen la misma fórmula, son la misma sustancia.', false, 'La fórmula dice cuántos átomos hay, no cómo están unidos. Con otro orden de enlaces es otra sustancia, con otras propiedades.', 'Piensen en dos palabras escritas con las mismas letras.'),
  ],
  'materia-estados': [
    pr('Pasamos del hielo al agua líquida. ¿Las partículas quedarán más separadas o apenas cambiará su distancia?', 'La distancia casi no cambia; en el agua, incluso se juntan un poco. Lo que cambia es que ya no tienen un lugar fijo y pueden deslizarse.', 'Recuerden qué hace el hielo cuando está en un vaso de agua.'),
    al(C, '¿Qué diferencia a las partículas del vapor de las del agua líquida?', ['Están muy separadas y se mueven libremente', 'Son más grandes', 'Son de otra sustancia'], 0, 'Siguen siendo moléculas de H₂O del mismo tamaño: cambian la distancia entre ellas y su movimiento.'),
    ab(A, 'En una olla a presión tapada, ¿por qué el vapor empuja la tapa por todos lados?', 'Sus partículas se mueven en todas direcciones y chocan contra las paredes y la tapa. Esos choques son la presión del gas.', 'Sigan una sola partícula del gas y vean contra qué choca.'),
    vf(D, 'Las burbujas del agua que hierve están llenas de aire.', false, 'Son de vapor de agua: moléculas de H₂O que se separaron unas de otras dentro del líquido. El poco aire disuelto sale antes, en burbujas pequeñas.', '¿De dónde saldría tanto aire si la olla sigue hirviendo por media hora?'),
  ],
  'materia-mezclas': [
    pr('Ponemos en cajas oxígeno, agua y aire. ¿En cuál habrá más de un tipo de partícula?', 'En la del aire: reúne nitrógeno, oxígeno, argón y otros gases. El oxígeno y el agua tienen un solo tipo de partícula cada uno.'),
    al(C, '¿Qué distingue a un compuesto de una mezcla?', ['Sus átomos están unidos en una proporción fija', 'Tiene más de un elemento', 'Se ve de un solo color'], 0, 'Una mezcla también puede tener varios elementos, pero en cualquier proporción y sin formar una sustancia nueva.'),
    ab(A, 'Tenemos agua con sal y arena. ¿En qué orden separarían las tres cosas?', 'Primero se filtra: la arena queda en el papel. Después se evapora el agua y queda la sal. Si se quiere guardar el agua, se destila.', '¿Cuál de las tres se ve? Partan por esa.'),
    vf(D, 'Si una mezcla se ve pareja, entonces es una sustancia pura.', false, 'El agua con sal o el bronce se ven parejos y son mezclas homogéneas. Que sea pura depende de sus partículas, no de cómo se ve.', 'Piensen en el agua de mar filtrada.'),
  ],
  'entorno-universo': [
    pr('Después del hidrógeno, ¿qué elemento creen que se repite más en el universo?', 'El helio. Entre los dos suman casi todos los átomos; los demás elementos juntos son una fracción muy pequeña.', 'Piensen en qué se forma en el interior del Sol.'),
    al(C, '¿Dónde se formó la mayor parte de los átomos de carbono y oxígeno que hay hoy?', ['En el interior de las estrellas', 'En la Tierra', 'En los volcanes'], 0, 'Las estrellas fusionan núcleos livianos y forman otros más pesados, que luego se reparten por el espacio.'),
    ab(A, 'Si el hidrógeno es lo que más hay en el universo, ¿por qué casi no hay H₂ en el aire de la Tierra?', 'Sus moléculas son tan livianas y rápidas que la gravedad terrestre no logra retenerlas. El hidrógeno que quedó está unido a otros átomos, sobre todo en el agua.', 'Comparen la masa del H₂ con la del N₂.'),
    ab(D, 'Contar átomos y pesar átomos da distintos porcentajes. ¿Cómo puede ser, si es el mismo universo?', 'Porque no todos los átomos pesan lo mismo. El helio es una parte pequeña de los átomos, pero cada uno pesa unas 4 veces lo que uno de hidrógeno: en masa, su parte es mayor.', 'Imaginen una caja con 9 pelotas de ping-pong y 1 de fútbol.'),
  ],
  'entorno-cuerpo': [
    pr('Si en vez de contar los átomos del cuerpo los pesamos, ¿qué elemento gana?', 'El oxígeno, con cerca del 65 % de la masa: cada átomo suyo pesa unas 16 veces lo que uno de hidrógeno.', '¿De qué está hecha la mayor parte del cuerpo?'),
    al(C, '¿Qué cuatro elementos forman casi todos los átomos del cuerpo?', ['H, O, C y N', 'Fe, Ca, Na y K', 'O, Si, Al y Fe'], 0, 'Carbono, hidrógeno, oxígeno y nitrógeno (CHON) forman el agua, las proteínas, las grasas y los azúcares.'),
    ab(A, 'El calcio es apenas 1 de cada varios cientos de átomos del cuerpo. ¿Significa que no importa?', 'No: sin él no habría huesos ni dientes firmes, ni se contraerían los músculos. Que algo esté en poca cantidad no dice cuán necesario es.', '¿Dónde está casi todo el calcio?'),
    vf(D, 'Los átomos de nuestro cuerpo son distintos de los átomos de una roca.', false, 'Un átomo de oxígeno es igual en la sangre y en una piedra. Cambian qué elementos hay, en qué proporción y cómo están unidos.', '¿Un átomo guarda algo del lugar donde estuvo?'),
  ],
  'entorno-aire': [
    pr('De cada 100 moléculas de aire seco, ¿cuántas serán de dióxido de carbono?', 'Ni una entera: hay cerca de 4 por cada 10.000. Aun siendo tan poco, retiene calor y alimenta a las plantas.'),
    al(C, '¿Por qué el aire es una mezcla y no un compuesto?', ['Sus gases están juntos sin unirse entre ellos', 'Porque es invisible', 'Porque tiene oxígeno'], 0, 'Cada gas conserva sus propiedades y se pueden separar enfriando el aire hasta que se hace líquido.'),
    ab(A, 'Al subir a 5.000 metros en el altiplano cuesta respirar. ¿Hay menos porcentaje de oxígeno?', 'No: sigue siendo cerca del 21 %. Lo que baja es la cantidad total de moléculas en cada bocanada, porque la presión es menor.', 'Comparen cuántas moléculas caben en el mismo litro arriba y abajo.'),
    vf(D, 'El aire que botamos al respirar es solo dióxido de carbono.', false, 'Sale sobre todo nitrógeno, igual que entró. El oxígeno baja de 21 % a cerca de 16 % y el CO₂ sube hasta cerca de 4 %.', '¿Cómo podría revivir a alguien la respiración boca a boca?'),
  ],
  'entorno-corteza': [
    pr('Sin mirar: ¿qué metal es el que más abunda en la corteza, hierro, cobre o aluminio?', 'El aluminio, con cerca del 8 % de la masa. El hierro va después, con cerca del 5 %. El cobre no llega al 0,01 %.'),
    al(C, '¿Cómo está el silicio en las rocas?', ['Unido a oxígeno, en silicatos', 'Como un metal puro', 'Como gas atrapado'], 0, 'La mayoría de las rocas son silicatos: redes de silicio y oxígeno con otros metales, como aluminio, hierro y calcio.'),
    ab(A, 'Si el cobre es tan escaso en la corteza, ¿cómo puede Chile producir tanto?', 'En los yacimientos el agua caliente del subsuelo lo juntó en un mismo lugar durante millones de años. Ahí hay decenas o cientos de veces más que en una roca común.', 'Piensen en la diferencia entre un promedio y un lugar concreto.'),
    ab(D, 'Los gráficos de la corteza hablan de masa y los del universo, de átomos. ¿Se pueden comparar directamente?', 'No tal como están: hay que pasar los dos a la misma medida. Un átomo de hierro pesa como 56 de hidrógeno, así que los porcentajes cambian mucho según qué se cuente.', '¿Qué dice exactamente el título de cada gráfico?'),
  ],
  'entorno-chon': [
    pr('¿Cuál de estos cuatro átomos formará más enlaces: hidrógeno, oxígeno, nitrógeno o carbono?', 'El carbono, con 4. El nitrógeno forma 3, el oxígeno 2 y el hidrógeno 1.', 'Cuenten cuántos electrones le faltan a cada uno.'),
    al(C, '¿Por qué el carbono sirve de esqueleto a las moléculas de los seres vivos?', ['Forma 4 enlaces y se une consigo mismo', 'Es el que más pesa', 'Es el más abundante en el aire'], 0, 'Con 4 enlaces arma cadenas, ramas y anillos, y todavía le quedan lugares para otros átomos.'),
    ab(A, 'La glucosa (C₆H₁₂O₆) y el metano (CH₄) tienen carbono e hidrógeno. ¿Por qué se disuelve en agua solo la glucosa?', 'La glucosa tiene varios grupos O–H que forman puentes de hidrógeno con el agua. El metano es apolar y no se une así.', 'Busquen dónde está el oxígeno y qué lleva al lado.'),
    vf(D, 'Una molécula «orgánica» es una molécula sana o natural.', false, 'En química, orgánica quiere decir que tiene un esqueleto de carbono. La bencina y muchos plásticos también son orgánicos.', 'En la feria y en el laboratorio la misma palabra dice cosas distintas.'),
  ],
  'entorno-bio': [
    pr('Antes de ver los nombres: ¿cuál de estas moléculas será un azúcar? ¿En qué se fijaron?', 'La que tiene varios grupos O–H y, muchas veces, un anillo con un oxígeno. Las grasas, en cambio, tienen largas cadenas de carbono e hidrógeno.'),
    al(C, '¿Qué elemento tienen todas las proteínas y no tienen los azúcares ni las grasas simples?', ['Nitrógeno', 'Oxígeno', 'Hidrógeno'], 0, 'Los aminoácidos, que son las piezas de las proteínas, llevan un grupo con nitrógeno.'),
    ab(A, '¿Por qué una dieta sin ninguna fuente de nitrógeno haría imposible crecer?', 'El cuerpo no podría fabricar proteínas nuevas ni ADN, y no sabe tomar el N₂ del aire. El nitrógeno llega en legumbres, huevos, carnes y otros alimentos.', '¿Qué parte del cuerpo se hace de proteínas?'),
    ab(D, 'La vitamina C de una naranja y la de una pastilla, ¿son moléculas distintas?', 'No: si la molécula tiene los mismos átomos unidos igual, es la misma sustancia y actúa igual. La naranja trae además agua, fibra y otras sustancias.', '¿Una molécula puede «recordar» de dónde viene?'),
  ],
  'entorno-litio': [
    pr('El litio está en la salmuera como ion Li⁺. ¿Se vería como un metal brillante en el agua?', 'No: disuelto no se ve. El metal litio es una sustancia muy distinta, que reacciona con el agua; el ion Li⁺ ya perdió un electrón y es estable.'),
    al(C, 'Cuando la batería entrega energía, ¿qué viaja por el cable y qué por dentro?', ['Electrones por el cable; iones Li⁺ por dentro', 'Iones Li⁺ por el cable; electrones por dentro', 'Átomos de litio por los dos lados'], 0, 'Los electrones van por el circuito de afuera y los iones atraviesan el electrolito: así se compensan las cargas.'),
    ab(A, '¿Por qué el litio sirve para baterías livianas y el plomo no?', 'El litio es el metal menos denso y con solo 7 g, un mol, entrega un mol de electrones. Con plomo hay que mover más de 100 g para lo mismo.', 'Comparen la masa atómica de los dos.'),
    ab(D, 'Un auto eléctrico no bota gases al andar. ¿Significa que no tiene impacto ambiental?', 'No. Hay que considerar el agua y la energía de extraer sus materiales, cómo se genera la electricidad y qué se hace con la batería usada. Puede ser mejor que uno a bencina y aun así tener impacto.', 'Sigan la batería desde el salar hasta que se bota.'),
  ],
  'vida-tierra': [
    pr('¿Qué elemento abunda en el cuerpo y también en las rocas?', 'El oxígeno: cerca del 65 % de la masa del cuerpo y casi la mitad de la masa de la corteza. En los dos está unido a otros átomos.'),
    al(C, '¿Qué elemento es muy importante en la vida y muy escaso en la corteza?', ['Carbono', 'Silicio', 'Aluminio'], 0, 'En la corteza el carbono es una fracción muy pequeña; en el cuerpo es cerca del 18 % de la masa.'),
    ab(A, 'Una planta crece casi sin gastar la tierra del macetero. ¿De dónde sale su masa?', 'Sobre todo del CO₂ del aire y del agua. Del suelo toma minerales, que son una parte pequeña pero indispensable.', '¿Qué entra por las hojas?'),
    vf(D, 'Los seres vivos tienen elementos que no existen en la materia sin vida.', false, 'Son los mismos elementos de la tabla. Lo particular es la proporción y la forma en que están organizados.', 'Nombren un elemento del cuerpo y búsquenlo fuera de él.'),
  ],
  'vida-carbono': [
    pr('Quemamos un tronco y quedan apenas cenizas. ¿Dónde fue a dar su carbono?', 'Al aire, como CO₂. La ceniza son los minerales que el árbol había tomado del suelo.', 'Recuerden qué gas sale de la combustión.'),
    al(C, '¿Qué proceso saca dióxido de carbono del aire?', ['Fotosíntesis', 'Respiración', 'Combustión'], 0, 'Las plantas y las algas unen el CO₂ con agua usando la energía de la luz. Los otros dos devuelven CO₂ al aire.'),
    ab(A, 'Quemar leña de un bosque que se vuelve a plantar no es lo mismo que quemar carbón mineral. ¿Por qué?', 'El árbol nuevo vuelve a tomar en décadas el carbono que se liberó. El del carbón mineral llevaba millones de años fuera del ciclo y se suma al aire.', '¿Hace cuánto salió del aire cada carbono?'),
    vf(D, 'Las plantas hacen fotosíntesis de día y respiran solo de noche.', false, 'Respiran todo el tiempo, como nosotros. De día la fotosíntesis es más rápida y por eso el resultado es que toman CO₂.', '¿Una célula puede dejar de usar energía durante el día?'),
  ],
  'vida-nitrogeno': [
    pr('El aire es 78 % nitrógeno. ¿Podrá una planta tomarlo directamente con sus hojas?', 'No: el triple enlace del N₂ es muy difícil de romper. Lo toma por las raíces, como nitrato o amonio disueltos.'),
    al(C, '¿Quiénes convierten el N₂ del aire en formas que las plantas pueden usar?', ['Algunas bacterias y los rayos', 'Las hojas al sol', 'Los animales al respirar'], 0, 'A eso se le llama fijación. Hoy también se hace en fábricas de fertilizantes.'),
    ab(A, '¿Por qué en el campo se plantan porotos o lupino antes de sembrar trigo?', 'En sus raíces viven bacterias que fijan nitrógeno. Al quedar los restos en el suelo, el trigo aprovecha ese nitrógeno y necesita menos fertilizante.', 'Fíjense en qué hay en las raíces de una legumbre.'),
    ab(D, 'Si el nitrógeno hace crecer las plantas, ¿por qué es un problema que llegue mucho fertilizante a un lago?', 'Las algas crecen de golpe y tapan la luz. Al morir, las bacterias que las descomponen gastan el oxígeno del agua y los peces se ahogan.', '¿Quién más, aparte del cultivo, aprovecha el fertilizante?'),
  ],
  'vida-cadenas': [
    pr('El silicio también forma 4 enlaces. ¿Por qué creen que la vida usa carbono y no silicio?', 'Las cadenas de silicio son menos firmes y, al aire, el silicio prefiere unirse al oxígeno y forma sólidos como la arena. El carbono forma CO₂, un gas que puede entrar y salir.'),
    al(C, 'Una cadena recta y una ramificada, con los mismos átomos, son…', ['Isómeros', 'Isótopos', 'Iones'], 0, 'Isómeros: misma fórmula, átomos unidos en otro orden. Los isótopos son átomos del mismo elemento con distinto número de neutrones.'),
    ab(A, 'La bencina tiene cadenas de unos 8 carbonos y la parafina de las velas, de más de 20. ¿Cuál es líquida y por qué?', 'La bencina: sus moléculas son cortas y se atraen poco entre sí. En la parafina, las cadenas largas se tocan en más lugares y la atracción alcanza para que sea sólida.', '¿Qué cuesta más separar, dos hilos cortos o dos largos?'),
    vf(D, 'Mientras más larga es la cadena de carbono, más enlaces forma cada carbono.', false, 'Cada carbono forma siempre 4 enlaces. En una cadena más larga hay más carbonos, no más enlaces por carbono.', 'Cuenten los enlaces de uno del medio y de uno de la punta.'),
  ],
  'vida-traza': [
    pr('En todo el cuerpo de un adulto hay entre 3 y 4 gramos de hierro. ¿A qué objeto se parece esa masa?', 'A un clavo pequeño. Con eso basta para llevar el oxígeno por toda la sangre.'),
    al(C, '¿Por qué se le agrega yodo a la sal de mesa en Chile?', ['La tiroides lo necesita y se come poco', 'Para que no se humedezca', 'Para que sea más salada'], 0, 'La tiroides usa yodo para fabricar sus hormonas. Con la sal yodada llega a toda la población en cantidades pequeñas y parejas.'),
    ab(A, 'Un suplemento de hierro ayuda a quien tiene anemia. ¿Por qué no conviene tomarlo «por si acaso»?', 'El cuerpo no sabe botar bien el exceso, que se acumula y daña órganos como el hígado. Lo indica un profesional de la salud, después de un examen.', '¿Más de algo necesario es siempre mejor?'),
    ab(D, 'El flúor en poca cantidad protege los dientes y en mucha los mancha. Entonces, ¿es bueno o malo?', 'Depende de la dosis, como casi todas las sustancias. Por eso su cantidad en el agua potable y en la pasta de dientes está regulada.', 'Piensen en la sal o en el agua misma.'),
  ],
  'vida-recursos': [
    pr('El cobre sale de la mina como mineral. ¿Qué parte de una roca de ese mineral creen que es cobre?', 'Muy poca: hoy, en Chile, en general menos del 1 %. Por eso hay que mover y moler enormes cantidades de roca.'),
    al(C, '¿Qué diferencia hay entre un mineral y el metal que se obtiene de él?', ['En el mineral, el metal está unido a otros elementos', 'El mineral es el metal pintado de tierra', 'Ninguna, solo cambia el precio'], 0, 'En la calcopirita, por ejemplo, el cobre está unido con hierro y azufre. Para obtenerlo hay que romper esas uniones: es un cambio químico.'),
    ab(A, 'Un celular tiene cobre, oro, litio y otros. ¿Por qué conviene reciclarlo en vez de guardarlo en un cajón?', 'Por cada kilo, un aparato puede tener más metal útil que muchos minerales, y se ahorra agua, energía y roca removida.', 'Comparen un kilo de roca con un kilo de celulares.'),
    ab(D, 'Una mina da trabajo y también usa agua en una zona seca. ¿Se puede decidir solo con la química?', 'No. La química dice cuánta agua se usa, qué residuos quedan y cómo tratarlos. Decidir qué hacer requiere además escuchar a las personas y cuidar los ecosistemas del lugar.', '¿Quiénes deberían participar en la conversación?'),
  ],
};
