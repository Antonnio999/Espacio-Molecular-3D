// «Leer más» del mapa de Chile (Vida → Recursos de Chile): qué pasa hoy en cada región donde está un recurso, preguntas para
// investigar y de dónde sale cada dato. Redacción propia. Cada fuente se abrió y se leyó el 30-12-2026: no se agrega ninguna
// que no se haya leído. Todo va adentro de la app; las direcciones son texto de la referencia, no se cargan.
//   de: de qué fuentes sale el párrafo · corta: cómo se nombra en «Basado en…» · apa: referencia en APA 7 (con <i> donde va cursiva)
export const COTEJADO = '30 de diciembre de 2026';

export const FUENTES = {
  auge: { corta: 'Biblioteca Nacional de Chile (s. f.)', apa: 'Biblioteca Nacional de Chile. (s. f.). <i>Auge y crisis de la industria del salitre</i>. Memoria Chilena. Recuperado el 30 de diciembre de 2026, de https://www.memoriachilena.gob.cl/602/w3-article-92400.html' },
  salitre: { corta: 'Biblioteca Nacional de Chile (s. f.)', apa: 'Biblioteca Nacional de Chile. (s. f.). <i>La industria del salitre en Chile (1880-1930)</i>. Memoria Chilena. Recuperado el 30 de diciembre de 2026, de https://www.memoriachilena.gob.cl/602/w3-article-3309.html' },
  codelco2013: { corta: 'Corporación Nacional del Cobre de Chile (2013)', apa: 'Corporación Nacional del Cobre de Chile. (2013, 18 de junio). <i>Caletones se pone al día con nueva norma de fundiciones</i>. https://codelco.com/operaciones/el-teniente/noticias/caletones-se-pone-al-dia-con-nueva-norma-de-fundiciones' },
  codelcoLitio: { corta: 'Corporación Nacional del Cobre de Chile (2025)', apa: 'Corporación Nacional del Cobre de Chile. (2025, 27 de diciembre). <i>Codelco y SQM forman NovaAndino Litio, la sociedad conjunta para el desarrollo de litio en el Salar de Atacama</i>. https://codelco.com/prensa/2025/codelco-y-sqm-forman-novaandino-litio-la-sociedad-conjunta-para-el' },
  codelcoRelave: { corta: 'Corporación Nacional del Cobre de Chile (2025)', apa: 'Corporación Nacional del Cobre de Chile. (2025, 20 de junio). <i>División El Teniente realiza exitoso simulacro de sismo en Embalse de Relaves Colihues - Cauquenes</i>. https://codelco.com/division-el-teniente-realiza-exitoso-simulacro-de-sismo-en-embalse-de' },
  cochilcoAgua: { corta: 'Comisión Chilena del Cobre (2026a)', apa: 'Comisión Chilena del Cobre. (2026a, 18 de marzo). <i>Agua de mar representará el 67,6% del consumo total de agua de la minería del cobre al 2034</i>. https://www.cochilco.cl/web/https-www-cochilco-cl-web-download-1014-2026-15581-informe-proyeccion-de-la-demanda-de-agua-en-la-mineria-del-cobre-en-chile-periodo-2025-2034-pdf/' },
  cochilcoEnergia: { corta: 'Comisión Chilena del Cobre (2026b)', apa: 'Comisión Chilena del Cobre. (2026b, 8 de octubre). <i>Minería del cobre aumentó su consumo de energía un 27,3% en una década</i>. https://www.cochilco.cl/web/mineria-del-cobre-aumento-su-consumo-de-energia-un-273-en-una-decada/' },
  energiminas: { corta: 'Energiminas (2026)', apa: 'Energiminas. (2026, 27 de abril). <i>Codelco recupera 530 mil toneladas de cobre de sus relaves</i>. https://energiminas.com/2026/04/27/codelco-recupera-530-mil-toneladas-de-cobre-de-sus-relaves/' },
  tamarugo: { corta: 'González Castillo (2020)', apa: 'González Castillo, A. D. (2020). <i>Efecto del descenso del nivel freático sobre la anatomía foliar y relaciones hídricas de</i> Prosopis tamarugo <i>Phil.</i> [Tesis de posgrado, Universidad de Chile]. Repositorio Académico de la Universidad de Chile. https://repositorio.uchile.cl/handle/2250/200230' },
  flamencos: { corta: 'Gutiérrez et al. (2022)', apa: 'Gutiérrez, J. S., Moore, J. N., Donnelly, J. P., Dorador, C., Navedo, J. G., y Senner, N. R. (2022). Climate change and lithium mining influence flamingo abundance in the Lithium Triangle. <i>Proceedings of the Royal Society B: Biological Sciences, 289</i>(1970), 20212388. https://doi.org/10.1098/rspb.2021.2388' },
  huasco: { corta: 'Ministerio de Bienes Nacionales (2023)', apa: 'Ministerio de Bienes Nacionales. (2023, 1 de marzo). <i>Decreto 66: Crea Parque Nacional «Salar del Huasco», en la Región de Tarapacá</i>. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=1189761' },
  norma: { corta: 'Ministerio del Medio Ambiente (2013)', apa: 'Ministerio del Medio Ambiente. (2013, 12 de diciembre). <i>Decreto 28: Establece norma de emisión para fundiciones de cobre y fuentes emisoras de arsénico</i>. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=1057059' },
  caletones: { corta: 'Ministerio Secretaría General de la Presidencia (1998)', apa: 'Ministerio Secretaría General de la Presidencia. (1998, 3 de junio). <i>Decreto 81: Establece plan de descontaminación para el área circundante a la Fundición de Caletones de la División El Teniente de Codelco Chile</i>. Biblioteca del Congreso Nacional de Chile. https://www.bcn.cl/leychile/navegar?idNorma=100153' },
  agua65: { corta: 'Moran et al. (2022)', apa: 'Moran, B. J., Boutt, D. F., McKnight, S. V., Jenckes, J., Munk, L. A., Corkran, D., y Kirshen, A. (2022). Relic groundwater and prolonged drought confound interpretations of water sustainability and lithium extraction in arid lands. <i>Earth’s Future, 10</i>(7), e2021EF002555. https://doi.org/10.1029/2021EF002555' },
  relaves: { corta: 'Servicio Nacional de Geología y Minería (2026)', apa: 'Servicio Nacional de Geología y Minería. (2026). <i>Catastro de depósitos de relaves</i>. Recuperado el 30 de diciembre de 2026, de https://www.sernageomin.cl/catastro-relaves.html' },
  humberstone: { corta: 'UNESCO World Heritage Centre (s. f.)', apa: 'UNESCO World Heritage Centre. (s. f.). <i>Humberstone and Santa Laura Saltpeter Works</i>. Recuperado el 30 de diciembre de 2026, de https://whc.unesco.org/en/list/1178/' },
  sewell: { corta: 'UNESCO World Heritage Centre (s. f.)', apa: 'UNESCO World Heritage Centre. (s. f.). <i>Sewell Mining Town</i>. Recuperado el 30 de diciembre de 2026, de https://whc.unesco.org/en/list/1214/' },
  umass: { corta: 'University of Massachusetts Amherst (2022)', apa: 'University of Massachusetts Amherst. (2022, 12 de julio). <i>Lithium brine mining and environmental responsibility</i>. https://www.umass.edu/natural-sciences/news/lithium-brine-mining' },
  usgs: { corta: 'U.S. Geological Survey (2025)', apa: 'U.S. Geological Survey. (2025). Iodine. En <i>Mineral commodity summaries 2025</i> (pp. 92-93). https://pubs.usgs.gov/periodicals/mcs2025/mcs2025-iodine.pdf' },
};

export const REGIONES = [
  { cod: 1, id: 'tarapaca', n: 'Tarapacá', alt: 'iquique, humberstone, santa laura, salar del huasco, tamarugo, pampino, salitre, yodo', recursos: ['salitre', 'yodo'],
    entrada: 'Un desierto que alimentó campos de todo el mundo, y que hoy vive de un agua que casi no se ve.',
    puntos: [
      { t: 'Las oficinas del salitre', x: 'En la pampa llegó a haber más de 200 oficinas que sacaban salitre del caliche. Humberstone y Santa Laura, a unos 45 km de Iquique, son hoy Patrimonio de la Humanidad. Ahí vivió y trabajó gente de Chile, Perú y Bolivia, que formó la cultura pampina y luchó por sus derechos.', de: ['humberstone'] },
      { t: 'Cuando la química cambia la economía', x: 'Desde 1914 el salitre tuvo que competir con los fertilizantes artificiales, y la guerra le cerró sus principales compradores. En 1929 estalló otra gran crisis. Depender tanto de un solo producto dejó al país expuesto a lo que pasaba afuera.', de: ['auge'] },
      { t: 'El mismo caliche, ahora por su yodo', x: 'Las minas de nitrato del desierto chileno son una de las tres grandes fuentes de yodo del planeta. En 2024 Chile produjo unas 22.000 toneladas, cerca de dos tercios del total mundial (sin contar a Estados Unidos, que no publica su cifra). Su principal uso está en los hospitales: hace visibles los órganos en las radiografías.', de: ['usgs'] },
      { t: 'El agua de la Pampa del Tamarugal', x: 'El agua subterránea ha bajado porque se saca para beber, para la minería y para la agricultura. El tamarugo, un árbol propio de esta pampa, vive de esa agua y está en peligro de extinción. Donde el nivel bajó unos 11 metros, los árboles tienen menos follaje.', de: ['tamarugo'] },
      { t: 'Un humedal que se decidió cuidar', x: 'En el altiplano, el Salar del Huasco es parque nacional desde 2023. El decreto lo describe como uno de los humedales más intactos de Chile. En él viven tres especies de flamencos, todas en estado vulnerable.', de: ['huasco'] },
    ],
    preguntas: [
      { tipo: 'Con el modelo', x: 'Compare en la app el nitrato de sodio (NaNO₃), que forma el salitre, con el yodo (I₂). ¿Cuál es un elemento y cuál un compuesto? ¿Qué átomo del salitre es el que buscan los agricultores, y para qué lo usan las plantas?', ir: ['vida', 'nitrogeno', 'Ver el ciclo del nitrógeno'] },
      { tipo: 'Para investigar', x: 'Busque en su casa o en una farmacia tres productos que lleven yodo. ¿Aparece como elemento o dentro de un compuesto? ¿Para qué sirve en cada uno?' },
      { tipo: 'Para debatir', x: 'Una ciudad, un campo, una mina y un bosque de tamarugos usan la misma agua subterránea. ¿Qué datos pediría antes de decidir cuánta agua se puede sacar? ¿Quiénes deberían participar en esa decisión?' },
    ] },
  { cod: 2, id: 'antofagasta', n: 'Antofagasta', alt: 'salar de atacama, litio, flamencos, agua de mar, relaves, codelco, sqm', recursos: ['cobre', 'litio', 'yodo'],
    entrada: 'Aquí se juntan el cobre, el litio y el lugar más seco del país: por eso casi todas las preguntas llevan al agua.',
    puntos: [
      { t: 'Cobre con agua de mar', x: 'Procesar cobre ocupa mucha agua, y en el norte es escasa. En 2024 la minería del cobre de Chile usó 18,5 m³ por segundo, y el 40,7 % ya venía del mar. Para 2034 se calculan 20,6 m³ por segundo, con un 67,6 % de agua de mar. Así se alivian los ríos y las aguas subterráneas.', de: ['cochilcoAgua'] },
      { t: 'Subir el agua también cuesta', x: 'El mar está abajo y muchas minas están en altura. La energía que se gasta por usar agua de mar se multiplicó por 5,6 en una década, sobre todo por las bombas que la suben. Resolver un problema puede agrandar otro.', de: ['cochilcoEnergia'] },
      { t: 'El litio del Salar de Atacama', x: 'Bajo el salar hay salmuera con cerca del 42 % de las reservas de litio del planeta. En diciembre de 2025 Codelco y SQM formaron una sociedad, con mayoría del Estado, para trabajar ahí hasta 2060.', de: ['agua65', 'codelcoLitio'] },
      { t: 'Dos estudios, un mismo salar', x: 'Un estudio de 2022 mostró que casi toda el agua que llega a la cuenca cayó hace más de 65 años, y que la lluvia de hoy es clave para los humedales. Según su universidad, el litio ocupa menos del 10 % del agua dulce; el trabajo lo financiaron dos empresas, BMW y BASF. Otro estudio del mismo año reunió 30 años de datos de flamencos: en este salar, a más minería, menos aves de dos de las tres especies. Es una relación, y por sí sola no prueba la causa.', de: ['agua65', 'umass', 'flamencos'] },
      { t: 'Caliche hasta Taltal', x: 'Los mantos de caliche iban desde la quebrada de Camarones hasta Taltal. De ahí salió el salitre, la principal actividad económica de Chile entre 1880 y 1930. Del mismo mineral se saca hoy el yodo, del que Chile es el mayor productor del mundo.', de: ['salitre', 'usgs'] },
      { t: 'Lo que queda después del cobre', x: 'El catastro oficial de 2026 anota 57 depósitos de relaves en la región: 15 activos, 31 inactivos, 9 abandonados y 2 en construcción. Ocupan 18.435 hectáreas, casi la mitad de la superficie de relaves de todo Chile.', de: ['relaves'] },
    ],
    preguntas: [
      { tipo: 'Con el modelo', x: 'Siga al litio desde la salmuera hasta la batería. ¿En qué paso es un ion disuelto y en cuál parte de un compuesto sólido? ¿Cambia el átomo de litio, o cambia con quién está unido?', ir: ['entorno', 'litio', 'Ver litio: del salar a la batería'] },
      { tipo: 'Para calcular', x: 'Con las cifras de 2024 y 2034, calcule cuántos m³ por segundo de agua que no viene del mar usaría la minería del cobre en cada año. ¿Sube o baja, aunque el total crezca?' },
      { tipo: 'Para debatir', x: 'Compare los dos estudios del salar. ¿Qué midió cada uno? ¿Pueden ser ciertos los dos? ¿Importa quién pagó la investigación? ¿Qué dato falta para saber la causa?' },
    ] },
  { cod: 6, id: 'ohiggins', n: 'O’Higgins', alt: 'sewell, rancagua, el teniente, caletones, fundicion, dioxido de azufre, relaves', recursos: ['cobre'],
    entrada: 'Cobre bajo la cordillera, con pueblos, campos y ríos justo al lado.',
    puntos: [
      { t: 'Una ciudad para una mina', x: 'Sewell se construyó en 1905 a más de 2.000 metros de altura, a 60 km de Rancagua, para la gente que trabajaba en El Teniente, la mina subterránea de cobre más grande del mundo. Llegó a tener 15.000 habitantes. Hoy es Patrimonio de la Humanidad.', de: ['sewell'] },
      { t: 'El azufre que sale por la chimenea', x: 'Muchos minerales de cobre llevan azufre. Al fundirlos, el azufre se une con el oxígeno del aire y forma dióxido de azufre (SO₂), un gas que irrita los pulmones. En 1994 la zona de la Fundición Caletones se declaró saturada por ese gas y por polvo fino, y en 1998 comenzó un plan para descontaminarla.', de: ['caletones'] },
      { t: 'Una norma para todo el país', x: 'Un decreto de 2013 pide a las fundiciones de cobre que ya funcionaban capturar al menos el 95 % del azufre y del arsénico, para cuidar la salud de las personas y el ambiente. Ese año Codelco calculó que adaptar Caletones costaría cerca de 300 millones de dólares.', de: ['norma', 'codelco2013'] },
      { t: 'Relaves que se vuelven a usar', x: 'El catastro de 2026 anota 20 depósitos de relaves en la región: 3 activos, 12 inactivos, 4 abandonados y 1 eliminado. En los de Colihues y Cauquenes, en Requínoa, el relave antiguo se mezcla otra vez con agua y pasa por una planta que le saca el cobre que quedaba.', de: ['relaves', 'codelcoRelave', 'energiminas'] },
    ],
    preguntas: [
      { tipo: 'Con el modelo', x: 'La calcopirita, un mineral de cobre, es CuFeS₂. Busque en la app la molécula de SO₂ y explique de dónde sale cada uno de sus átomos cuando el mineral se funde con aire. ¿Se pierde algún átomo?', ir: ['mol', 'so2', 'Ver el SO₂ en 3D'] },
      { tipo: 'Para calcular', x: 'Una fundición recibe 1.000 toneladas de azufre y captura el 95 %. ¿Cuántas escapan? Cada tonelada de azufre forma unas 2 toneladas de SO₂: ¿cuánto gas sale? ¿Y si capturara el 97 %?' },
      { tipo: 'Para investigar', x: 'Entre con una persona adulta al catastro de relaves de Sernageomin y busque el depósito más cercano a su comuna. ¿Está activo, inactivo o abandonado? ¿Qué le preguntaría a quien lo cuida?' },
    ] },
];
/** La región con información, por su código; null si solo tiene nombre */
export const contextoDe = (cod) => REGIONES.find((r) => r.cod === cod) || null;
/** Las fuentes de una región, sin repetir y en orden alfabético (como pide APA) */
export const fuentesDe = (r) => [...new Set(r.puntos.flatMap((p) => p.de))].map((id) => FUENTES[id]).sort((a, b) => a.apa.replace(/<[^>]+>/g, '').localeCompare(b.apa.replace(/<[^>]+>/g, ''), 'es'));
