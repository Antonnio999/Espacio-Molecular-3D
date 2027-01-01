// De dónde sale cada idea de «Lo que suelen creer» (1.6.0). Una idea sin fuente no entra: lo revisa tools/pruebas/fichas.mjs.
// Son estudios publicados o materiales de instituciones reconocidas; en la ficha se cita la fuente y la redacción es propia.
//   c: cómo se cita en la ficha · r: la referencia completa
export const FUENTES = {
  osborne83: { c: 'Osborne y Cosgrove, 1983', r: 'Osborne, R. y Cosgrove, M. (1983). Journal of Research in Science Teaching, 20(9), 825-838.' },
  griffiths92: { c: 'Griffiths y Preston, 1992', r: 'Griffiths, A. y Preston, K. (1992). Journal of Research in Science Teaching, 29(6), 611-628.' },
  yeo01: { c: 'Yeo y Zadnik, 2001', r: 'Yeo, S. y Zadnik, M. (2001). The Physics Teacher, 39(8), 496-504.' },
  furio98: { c: 'Furió y Guisasola, 1998', r: 'Furió, C. y Guisasola, J. (1998). Enseñanza de las Ciencias, 16(1), 131-146.' },
  physicsclassroom: { c: 'The Physics Classroom', r: 'The Physics Classroom, unidad «Static Electricity» (physicsclassroom.com).' },
  sanger97: { c: 'Sanger y Greenbowe, 1997', r: 'Sanger, M. y Greenbowe, T. (1997). Journal of Chemical Education, 74(7), 819-823.' },
  mosart: { c: 'MOSART, Harvard y Smithsonian', r: 'MOSART, Center for Astrophysics | Harvard & Smithsonian: ideas frecuentes sobre electricidad y energía.' },
  zuza12: { c: 'Zuza, Almudí y Guisasola, 2012', r: 'Zuza, K., Almudí, J. y Guisasola, J. (2012). Enseñanza de las Ciencias, 30(2), 175-196.' },
  engelhardt04: { c: 'Engelhardt y Beichner, 2004', r: 'Engelhardt, P. y Beichner, R. (2004). American Journal of Physics, 72(1), 98-115.' },
  best: { c: 'BEST, Universidad de York', r: 'Best Evidence Science Teaching (BEST), University of York Science Education Group: «Electrical safety».' },
  harrison96: { c: 'Harrison y Treagust, 1996', r: 'Harrison, A. y Treagust, D. (1996). Science Education, 80(5), 509-534.' },
  grosslight91: { c: 'Grosslight y otros, 1991', r: 'Grosslight, L., Unger, C., Jay, E. y Smith, C. (1991). Journal of Research in Science Teaching, 28(9), 799-822.' },
  savall16: { c: 'Savall-Alemany y otros, 2016', r: 'Savall-Alemany, F. y otros (2016). Physical Review Physics Education Research, 12, 010132.' },
  schmidt03: { c: 'Schmidt, Baumgärtner y Eybe, 2003', r: 'Schmidt, H.-J., Baumgärtner, T. y Eybe, H. (2003). Journal of Research in Science Teaching, 40(3), 257-277.' },
  eymur13: { c: 'Eymur, Çetin y Geban, 2013', r: 'Eymur, G., Çetin, P. y Geban, Ö. (2013). Journal of Chemical Education, 90(8), 976-980.' },
  benzvi86: { c: 'Ben-Zvi, Eylon y Silberstein, 1986', r: 'Ben-Zvi, R., Eylon, B. y Silberstein, J. (1986). Journal of Chemical Education, 63(1), 64-66.' },
  benzvi87: { c: 'Ben-Zvi, Eylon y Silberstein, 1987', r: 'Ben-Zvi, R., Eylon, B. y Silberstein, J. (1987). Education in Chemistry, 24, 117-120.' },
  novick78: { c: 'Novick y Nussbaum, 1978', r: 'Novick, S. y Nussbaum, J. (1978). Science Education, 62(3), 273-281.' },
  taber98: { c: 'Taber, 1998', r: 'Taber, K. (1998). International Journal of Science Education, 20(5), 597-608.' },
  vladusic16: { c: 'Vladušić, Bucat y Ožić, 2016', r: 'Vladušić, R., Bucat, R. y Ožić, M. (2016). Chemistry Education Research and Practice, 17, 685-699.' },
  peterson89: { c: 'Peterson y Treagust, 1989', r: 'Peterson, R. y Treagust, D. (1989). Journal of Chemical Education, 66(6), 459-460.' },
  hartley11: { c: 'Hartley y otros, 2011', r: 'Hartley, L., Wilke, B., Schramm, J., D’Avanzo, C. y Anderson, C. (2011). BioScience, 61(1), 65-75.' },
  nasa: { c: 'NASA eClips', r: 'NASA eClips, guía docente «Composition of Earth’s Atmosphere».' },
  driver94: { c: 'Driver y otros, 1994', r: 'Driver, R., Squires, A., Rushworth, P. y Wood-Robinson, V. (1994). Making Sense of Secondary Science. Routledge.' },
  hesse92: { c: 'Hesse y Anderson, 1992', r: 'Hesse, J. y Anderson, C. (1992). Journal of Research in Science Teaching, 29(3), 277-299.' },
  basheer18: { c: 'Basheer y otros, 2018', r: 'Basheer, A. y otros (2018). EURASIA Journal of Mathematics, Science and Technology Education, 14(7), 3109-3122.' },
  boo98: { c: 'Boo, 1998', r: 'Boo, H. K. (1998). Journal of Research in Science Teaching, 35(5), 569-581.' },
  yarroch85: { c: 'Yarroch, 1985', r: 'Yarroch, W. (1985). Journal of Research in Science Teaching, 22(5), 449-459.' },
  ozmen03: { c: 'Özmen y Ayas, 2003', r: 'Özmen, H. y Ayas, A. (2003). Chemistry Education Research and Practice, 4(3), 279-290.' },
  taneo25: { c: 'Taneo, Narca y Sanchez, 2025', r: 'Taneo, Narca y Sanchez (2025). Orbital: The Electronic Journal of Chemistry, 17(1), 131-144.' },
  furio02: { c: 'Furió, Azcona y Guisasola, 2002', r: 'Furió, C., Azcona, R. y Guisasola, J. (2002). Enseñanza de las Ciencias, 20(2), 229-242.' },
  mineduc16b: { c: 'Mineduc, 2016b', r: 'Ministerio de Educación de Chile (2016b). Ciencias Naturales, Programa de Estudio, Primero medio, págs. 346, 350, 351, 366 y 396.' },
  minsal17: { c: 'Ministerio de Salud, 2017', r: 'Ministerio de Salud de Chile (25 de mayo de 2017). Recomendaciones para evitar intoxicaciones por monóxido de carbono, Magallanes (minsal.cl).' },
  wood06: { c: 'Wood y Breyfogle, 2006', r: 'Wood, C. y Breyfogle, B. (2006). Journal of Chemical Education, 83(5), 741.' },
  ciaaw: { c: 'CIAAW, s. f.', r: 'Commission on Isotopic Abundances and Atomic Weights (s. f.). Abridged standard atomic weights (ciaaw.org).' },
  gauchon07: { c: 'Gauchon y Méheut, 2007', r: 'Gauchon, L. y Méheut, M. (2007). Chemistry Education Research and Practice, 8(4), 362-375.' },
};

// las que respaldan la secuencia, los datos o los indicadores de una ficha, además de las de sus ideas erróneas
export const ADEMAS = { 'conservacion-abierto': ['mineduc16b', 'ciaaw'], 'estequiometria-limitante': ['wood06', 'mineduc16b', 'ciaaw'] };
