// Motor de nomenclatura inorgánica (OA 19): los tres sistemas de nombres, estados de oxidación y todo el catálogo.
//   node --no-warnings tools/pruebas/nomenclatura.mjs
import * as N from '../../src/modos/escenas/nomenclatura_calc.js';
import { masaMolar, leerFormula } from '../../src/modos/escenas/estequio_calc.js';

let bien = 0, mal = 0;
const grupos = {};
function caso(grupo, que, real, esperado) {
  const ok = JSON.stringify(real) === JSON.stringify(esperado);
  grupos[grupo] = (grupos[grupo] || 0) + 1;
  if (ok) bien++; else { mal++; console.log(`MAL [${grupo}] ${que}\n   dio:     ${JSON.stringify(real)}\n   esperaba: ${JSON.stringify(esperado)}`); }
}
const lanza = (fn) => { try { fn(); return null; } catch (e) { return e.codigo || e.message; } };
// [fórmula, tradicional, Stock, sistemática]
function tres(grupo, c, f, t, s, x) {
  caso(grupo, `${f} fórmula`, c.formula, f);
  caso(grupo, `${f} nombres`, [c.nombres.tradicional, c.nombres.stock, c.nombres.sistematica], [t, s, x]);
}

/* ---------- 1. óxidos metálicos: valencia fija y variable, raíces latinas, simplificación ---------- */
tres('óxido básico', N.oxido('Na', 1), 'Na2O', 'óxido de sodio', 'óxido de sodio', 'óxido de disodio');
tres('óxido básico', N.oxido('Ca', 2), 'CaO', 'óxido de calcio', 'óxido de calcio', 'óxido de calcio');
tres('óxido básico', N.oxido('Al', 3), 'Al2O3', 'óxido de aluminio', 'óxido de aluminio', 'trióxido de dialuminio');
tres('óxido básico', N.oxido('Fe', 2), 'FeO', 'óxido ferroso', 'óxido de hierro(II)', 'monóxido de hierro');
tres('óxido básico', N.oxido('Fe', 3), 'Fe2O3', 'óxido férrico', 'óxido de hierro(III)', 'trióxido de dihierro');
tres('óxido básico', N.oxido('Cu', 1), 'Cu2O', 'óxido cuproso', 'óxido de cobre(I)', 'óxido de dicobre');
tres('óxido básico', N.oxido('Cu', 2), 'CuO', 'óxido cúprico', 'óxido de cobre(II)', 'monóxido de cobre');
tres('óxido básico', N.oxido('Pb', 4), 'PbO2', 'óxido plúmbico', 'óxido de plomo(IV)', 'dióxido de plomo');
tres('óxido básico', N.oxido('Pb', 2), 'PbO', 'óxido plumboso', 'óxido de plomo(II)', 'monóxido de plomo');
tres('óxido básico', N.oxido('Au', 3), 'Au2O3', 'óxido áurico', 'óxido de oro(III)', 'trióxido de dioro');
tres('óxido básico', N.oxido('Sn', 4), 'SnO2', 'óxido estánnico', 'óxido de estaño(IV)', 'dióxido de estaño');
tres('óxido básico', N.oxido('Hg', 1), 'Hg2O', 'óxido mercurioso', 'óxido de mercurio(I)', 'óxido de dimercurio');
tres('óxido básico', N.oxido('Hg', 2), 'HgO', 'óxido mercúrico', 'óxido de mercurio(II)', 'monóxido de mercurio');
tres('óxido básico', N.oxido('Ni', 3), 'Ni2O3', 'óxido niquélico', 'óxido de níquel(III)', 'trióxido de diníquel');
caso('óxido básico', 'Na2O tradicional también “óxido sódico”', N.oxido('Na', 1).tambien.tradicional, ['óxido sódico']);
caso('óxido básico', 'CaO clase y enlace', [N.oxido('Ca', 2).clase, N.oxido('Ca', 2).enlace], ['binario', 'iónico']);
caso('óxido básico', 'Fe no tiene +4', N.ErrorNomenclatura && lanza(() => N.oxido('Fe', 4)), 'estado');

/* ---------- 2. óxidos no metálicos (anhídridos) con 1, 2 y 4 estados ---------- */
tres('anhídrido', N.oxido('C', 4), 'CO2', 'anhídrido carbónico', 'óxido de carbono(IV)', 'dióxido de carbono');
tres('anhídrido', N.oxido('C', 2), 'CO', null, 'óxido de carbono(II)', 'monóxido de carbono');
tres('anhídrido', N.oxido('S', 4), 'SO2', 'anhídrido sulfuroso', 'óxido de azufre(IV)', 'dióxido de azufre');
tres('anhídrido', N.oxido('S', 6), 'SO3', 'anhídrido sulfúrico', 'óxido de azufre(VI)', 'trióxido de azufre');
tres('anhídrido', N.oxido('N', 5), 'N2O5', 'anhídrido nítrico', 'óxido de nitrógeno(V)', 'pentaóxido de dinitrógeno');
tres('anhídrido', N.oxido('N', 3), 'N2O3', 'anhídrido nitroso', 'óxido de nitrógeno(III)', 'trióxido de dinitrógeno');
tres('anhídrido', N.oxido('N', 4), 'NO2', null, 'óxido de nitrógeno(IV)', 'dióxido de nitrógeno');
tres('anhídrido', N.oxido('N', 1), 'N2O', null, 'óxido de nitrógeno(I)', 'óxido de dinitrógeno');
tres('anhídrido', N.oxido('Cl', 1), 'Cl2O', 'anhídrido hipocloroso', 'óxido de cloro(I)', 'óxido de dicloro');
tres('anhídrido', N.oxido('Cl', 3), 'Cl2O3', 'anhídrido cloroso', 'óxido de cloro(III)', 'trióxido de dicloro');
tres('anhídrido', N.oxido('Cl', 5), 'Cl2O5', 'anhídrido clórico', 'óxido de cloro(V)', 'pentaóxido de dicloro');
tres('anhídrido', N.oxido('Cl', 7), 'Cl2O7', 'anhídrido perclórico', 'óxido de cloro(VII)', 'heptaóxido de dicloro');
tres('anhídrido', N.oxido('P', 5), 'P2O5', 'anhídrido fosfórico', 'óxido de fósforo(V)', 'pentaóxido de difósforo');
tres('anhídrido', N.oxido('Si', 4), 'SiO2', 'anhídrido silícico', 'óxido de silicio', 'dióxido de silicio');
tres('anhídrido', N.oxido('B', 3), 'B2O3', 'anhídrido bórico', 'óxido de boro', 'trióxido de diboro');
caso('anhídrido', 'Cl2O7 acepta “heptóxido” (sin la a)', N.oxido('Cl', 7).tambien.sistematica, ['heptóxido de dicloro']);
caso('anhídrido', 'CO2 familia, enlace y nombre común', [N.oxido('C', 4).familia, N.oxido('C', 4).enlace, N.oxido('C', 4).comun], ['óxido ácido (anhídrido)', 'covalente polar', 'gas carbónico']);

/* ---------- 3. excepciones: OF₂, agua, peróxidos ---------- */
tres('excepción', N.oxido('F'), 'OF2', null, 'fluoruro de oxígeno', 'difluoruro de oxígeno');
caso('excepción', 'H2O', [N.oxido('H').formula, N.oxido('H').comun, N.oxido('H').nombres.iupac, N.oxido('H').nombres.sistematica], ['H2O', 'agua', 'oxidano', 'óxido de dihidrógeno']);
tres('excepción', N.peroxido('H'), 'H2O2', 'peróxido de hidrógeno', 'peróxido de hidrógeno', 'dióxido de dihidrógeno');
caso('excepción', 'H2O2 común', N.peroxido('H').comun, 'agua oxigenada');
tres('excepción', N.peroxido('Na'), 'Na2O2', 'peróxido de sodio', 'peróxido de sodio', 'dióxido de disodio');
tres('excepción', N.peroxido('Ba'), 'BaO2', 'peróxido de bario', 'peróxido de bario', 'dióxido de bario');

/* ---------- 4. hidruros metálicos y no metálicos ---------- */
tres('hidruro', N.hidruro('Na'), 'NaH', 'hidruro de sodio', 'hidruro de sodio', 'hidruro de sodio');
tres('hidruro', N.hidruro('Ca'), 'CaH2', 'hidruro de calcio', 'hidruro de calcio', 'dihidruro de calcio');
tres('hidruro', N.hidruro('Al'), 'AlH3', 'hidruro de aluminio', 'hidruro de aluminio', 'trihidruro de aluminio');
caso('hidruro', 'NH3', [N.hidruro('N').formula, N.hidruro('N').nombres.tradicional, N.hidruro('N').nombres.iupac, N.hidruro('N').nombres.sistematica, N.hidruro('N').nombres.stock], ['NH3', 'amoníaco', 'azano', 'trihidruro de nitrógeno', null]);
caso('hidruro', 'CH4', [N.hidruro('C').formula, N.hidruro('C').nombres.tradicional, N.hidruro('C').nombres.sistematica], ['CH4', 'metano', 'tetrahidruro de carbono']);
caso('hidruro', 'PH3 fosfano (también fosfina)', [N.hidruro('P').nombres.iupac, N.hidruro('P').nombres.tradicional, N.hidruro('P').tambien.tradicional], ['fosfano', 'fosfina', ['fosfano']]);
caso('hidruro', 'SiH4: el H queda con −1', N.hidruro('Si').eo, { Si: 4, H: -1 });
caso('hidruro', 'Cl no forma hidruro: forma hidrácido', lanza(() => N.hidruro('Cl')), 'hidruro');

/* ---------- 5. hidrácidos: gas puro y disuelto en agua ---------- */
tres('hidrácido', N.hidracido('Cl', 'g'), 'HCl', 'cloruro de hidrógeno', 'cloruro de hidrógeno', 'cloruro de hidrógeno');
caso('hidrácido', 'HCl(ac)', [N.hidracido('Cl', 'ac').formula, N.hidracido('Cl', 'ac').nombres.tradicional, N.hidracido('Cl', 'ac').comun, N.hidracido('Cl', 'ac').familia], ['HCl', 'ácido clorhídrico', 'ácido muriático', 'hidrácido (disuelto en agua)']);
tres('hidrácido', N.hidracido('S', 'g'), 'H2S', 'sulfuro de hidrógeno', 'sulfuro de hidrógeno', 'sulfuro de dihidrógeno');
caso('hidrácido', 'H2S(ac)', N.hidracido('S', 'ac').nombres.tradicional, 'ácido sulfhídrico');
caso('hidrácido', 'HF, HBr, HI disueltos', ['F', 'Br', 'I'].map((x) => N.hidracido(x, 'ac').nombres.tradicional), ['ácido fluorhídrico', 'ácido bromhídrico', 'ácido yodhídrico']);
caso('hidrácido', 'H2Se(ac)', [N.hidracido('Se', 'ac').formula, N.hidracido('Se', 'ac').nombres.tradicional], ['H2Se', 'ácido selenhídrico']);
caso('hidrácido', 'N no forma hidrácido', lanza(() => N.hidracido('N')), 'hidracido');

/* ---------- 6. sales binarias y binarios covalentes ---------- */
tres('sal binaria', N.binaria('Na', 1, 'Cl'), 'NaCl', 'cloruro de sodio', 'cloruro de sodio', 'cloruro de sodio');
tres('sal binaria', N.binaria('Fe', 3, 'Cl'), 'FeCl3', 'cloruro férrico', 'cloruro de hierro(III)', 'tricloruro de hierro');
tres('sal binaria', N.binaria('Fe', 2, 'Cl'), 'FeCl2', 'cloruro ferroso', 'cloruro de hierro(II)', 'dicloruro de hierro');
tres('sal binaria', N.binaria('Cu', 2, 'S'), 'CuS', 'sulfuro cúprico', 'sulfuro de cobre(II)', 'monosulfuro de cobre');
tres('sal binaria', N.binaria('Cu', 1, 'S'), 'Cu2S', 'sulfuro cuproso', 'sulfuro de cobre(I)', 'sulfuro de dicobre');
tres('sal binaria', N.binaria('Al', 3, 'S'), 'Al2S3', 'sulfuro de aluminio', 'sulfuro de aluminio', 'trisulfuro de dialuminio');
tres('sal binaria', N.binaria('Mg', 2, 'N'), 'Mg3N2', 'nitruro de magnesio', 'nitruro de magnesio', 'dinitruro de trimagnesio');
tres('sal binaria', N.binaria('Pb', 2, 'I'), 'PbI2', 'yoduro plumboso', 'yoduro de plomo(II)', 'diyoduro de plomo');
tres('sal binaria', N.binaria('Hg', 1, 'Cl'), 'Hg2Cl2', 'cloruro mercurioso', 'cloruro de mercurio(I)', 'dicloruro de dimercurio');
tres('sal binaria', N.binaria('Ca', 2, 'F'), 'CaF2', 'fluoruro de calcio', 'fluoruro de calcio', 'difluoruro de calcio');
tres('sal binaria', N.binaria('Pb', 4, 'S'), 'PbS2', 'sulfuro plúmbico', 'sulfuro de plomo(IV)', 'disulfuro de plomo');
tres('binario covalente', N.binaria('P', 3, 'Cl'), 'PCl3', null, 'cloruro de fósforo(III)', 'tricloruro de fósforo');
tres('binario covalente', N.binaria('C', 4, 'Cl'), 'CCl4', null, 'cloruro de carbono(IV)', 'tetracloruro de carbono');
tres('binario covalente', N.binaria('C', 4, 'S'), 'CS2', null, 'sulfuro de carbono(IV)', 'disulfuro de carbono');
tres('binario covalente', N.binaria('S', 6, 'F'), 'SF6', null, 'fluoruro de azufre(VI)', 'hexafluoruro de azufre');
caso('binario covalente', 'Cl no va antes que P', lanza(() => N.binaria('Cl', 1, 'P')), 'orden');
caso('sal binaria', 'NaCl enlace y PCl3 enlace', [N.binaria('Na', 1, 'Cl').enlace, N.binaria('P', 3, 'Cl').enlace], ['iónico', 'covalente polar']);

/* ---------- 7. hidróxidos ---------- */
tres('hidróxido', N.hidroxido('Na'), 'NaOH', 'hidróxido de sodio', 'hidróxido de sodio', 'hidróxido de sodio');
tres('hidróxido', N.hidroxido('Ca'), 'Ca(OH)2', 'hidróxido de calcio', 'hidróxido de calcio', 'dihidróxido de calcio');
tres('hidróxido', N.hidroxido('Fe', 3), 'Fe(OH)3', 'hidróxido férrico', 'hidróxido de hierro(III)', 'trihidróxido de hierro');
tres('hidróxido', N.hidroxido('Al'), 'Al(OH)3', 'hidróxido de aluminio', 'hidróxido de aluminio', 'trihidróxido de aluminio');
tres('hidróxido', N.hidroxido('Cu', 1), 'CuOH', 'hidróxido cuproso', 'hidróxido de cobre(I)', 'monohidróxido de cobre');
tres('hidróxido', N.hidroxido('Pb', 4), 'Pb(OH)4', 'hidróxido plúmbico', 'hidróxido de plomo(IV)', 'tetrahidróxido de plomo');
caso('hidróxido', 'Mg(OH)2 y NaOH comunes, clase ternario', [N.hidroxido('Mg').comun, N.hidroxido('Na').comun, N.hidroxido('Na').clase], ['leche de magnesia', 'soda cáustica', 'ternario']);

/* ---------- 8. oxoácidos con 1, 2, 3 y 4 estados ---------- */
const acido = (X, e) => { const c = N.oxoacido(X, e); return [c.formula, c.nombres.tradicional, c.nombres.sistematica]; };
caso('oxoácido 4 estados', 'Cl +1', acido('Cl', 1), ['HClO', 'ácido hipocloroso', 'oxoclorato(I) de hidrógeno']);
caso('oxoácido 4 estados', 'Cl +3', acido('Cl', 3), ['HClO2', 'ácido cloroso', 'dioxoclorato(III) de hidrógeno']);
caso('oxoácido 4 estados', 'Cl +5', acido('Cl', 5), ['HClO3', 'ácido clórico', 'trioxoclorato(V) de hidrógeno']);
caso('oxoácido 4 estados', 'Cl +7', acido('Cl', 7), ['HClO4', 'ácido perclórico', 'tetraoxoclorato(VII) de hidrógeno']);
caso('oxoácido 4 estados', 'Br +1 e I +7', [acido('Br', 1)[1], acido('I', 7)[0], acido('I', 7)[1]], ['ácido hipobromoso', 'HIO4', 'ácido peryódico']);
caso('oxoácido 3 estados (orto)', 'P +1', acido('P', 1), ['H3PO2', 'ácido hipofosforoso', 'dioxofosfato(I) de hidrógeno']);
caso('oxoácido 3 estados (orto)', 'P +3', acido('P', 3), ['H3PO3', 'ácido fosforoso', 'trioxofosfato(III) de hidrógeno']);
caso('oxoácido 3 estados (orto)', 'P +5', acido('P', 5), ['H3PO4', 'ácido fosfórico', 'tetraoxofosfato(V) de hidrógeno']);
caso('oxoácido 2 estados', 'S +4', acido('S', 4), ['H2SO3', 'ácido sulfuroso', 'trioxosulfato(IV) de hidrógeno']);
caso('oxoácido 2 estados', 'S +6', acido('S', 6), ['H2SO4', 'ácido sulfúrico', 'tetraoxosulfato(VI) de hidrógeno']);
caso('oxoácido 2 estados', 'N +3', acido('N', 3), ['HNO2', 'ácido nitroso', 'dioxonitrato(III) de hidrógeno']);
caso('oxoácido 2 estados', 'N +5', acido('N', 5), ['HNO3', 'ácido nítrico', 'trioxonitrato(V) de hidrógeno']);
caso('oxoácido 1 estado', 'C +4', acido('C', 4), ['H2CO3', 'ácido carbónico', 'trioxocarbonato(IV) de hidrógeno']);
caso('oxoácido 1 estado', 'B +3 (orto, sin número romano)', acido('B', 3), ['H3BO3', 'ácido bórico', 'trioxoborato de hidrógeno']);
caso('oxoácido metal', 'Mn +7 y +6, Cr +6', [acido('Mn', 7)[1], acido('Mn', 6)[0], acido('Mn', 6)[1], acido('Cr', 6)[1]], ['ácido permangánico', 'H2MnO4', 'ácido mangánico', 'ácido crómico']);
caso('oxoácido', 'H2SO4 Stock e IUPAC 2005', [N.oxoacido('S', 6).nombres.stock, N.oxoacido('S', 6).nombres.iupac2005], ['ácido tetraoxosulfúrico(VI)', 'dihidrogeno(tetraoxidosulfato)']);
caso('oxoácido', 'HNO3 y H3PO4 IUPAC 2005', [N.oxoacido('N', 5).nombres.iupac2005, N.oxoacido('P', 5).nombres.iupac2005], ['hidrogeno(trioxidonitrato)', 'trihidrogeno(tetraoxidofosfato)']);
caso('oxoácido', 'Si no tiene oxoácido simple; C no tiene +2 ácido', [lanza(() => N.oxoacido('Si', 4)), lanza(() => N.oxoacido('C', 2))], ['sinAcido', 'estado']);

/* ---------- 9. oxosales: -oso → -ito, -ico → -ato, con metales de valencia fija y variable ---------- */
tres('oxosal', N.oxosal('Na', 1, 'Cl', 1), 'NaClO', 'hipoclorito de sodio', 'hipoclorito de sodio', 'oxoclorato(I) de sodio');
tres('oxosal', N.oxosal('K', 1, 'Cl', 5), 'KClO3', 'clorato de potasio', 'clorato de potasio', 'trioxoclorato(V) de potasio');
tres('oxosal', N.oxosal('Ca', 2, 'C', 4), 'CaCO3', 'carbonato de calcio', 'carbonato de calcio', 'trioxocarbonato(IV) de calcio');
tres('oxosal', N.oxosal('Na', 1, 'S', 6), 'Na2SO4', 'sulfato de sodio', 'sulfato de sodio', 'tetraoxosulfato(VI) de sodio');
tres('oxosal', N.oxosal('Na', 1, 'S', 4), 'Na2SO3', 'sulfito de sodio', 'sulfito de sodio', 'trioxosulfato(IV) de sodio');
tres('oxosal', N.oxosal('Fe', 3, 'S', 6), 'Fe2(SO4)3', 'sulfato férrico', 'sulfato de hierro(III)', 'tetraoxosulfato(VI) de hierro(III)');
tres('oxosal', N.oxosal('Fe', 2, 'S', 6), 'FeSO4', 'sulfato ferroso', 'sulfato de hierro(II)', 'tetraoxosulfato(VI) de hierro(II)');
tres('oxosal', N.oxosal('Ca', 2, 'P', 5), 'Ca3(PO4)2', 'fosfato de calcio', 'fosfato de calcio', 'tetraoxofosfato(V) de calcio');
tres('oxosal', N.oxosal('Cu', 2, 'N', 5), 'Cu(NO3)2', 'nitrato cúprico', 'nitrato de cobre(II)', 'trioxonitrato(V) de cobre(II)');
tres('oxosal', N.oxosal('Na', 1, 'N', 3), 'NaNO2', 'nitrito de sodio', 'nitrito de sodio', 'dioxonitrato(III) de sodio');
tres('oxosal', N.oxosal('K', 1, 'Mn', 7), 'KMnO4', 'permanganato de potasio', 'permanganato de potasio', 'tetraoxomanganato(VII) de potasio');
tres('oxosal', N.oxosal('Co', 3, 'Br', 7), 'Co(BrO4)3', 'perbromato cobáltico', 'perbromato de cobalto(III)', 'tetraoxobromato(VII) de cobalto(III)');
tres('oxosal', N.oxosal('Pb', 4, 'S', 6), 'Pb(SO4)2', 'sulfato plúmbico', 'sulfato de plomo(IV)', 'tetraoxosulfato(VI) de plomo(IV)');
tres('oxosal', N.oxosal('Al', 3, 'S', 6), 'Al2(SO4)3', 'sulfato de aluminio', 'sulfato de aluminio', 'tetraoxosulfato(VI) de aluminio');
caso('oxosal', 'Fe2(SO4)3 estequiométrica aceptada', N.oxosal('Fe', 3, 'S', 6).tambien.sistematica, ['tris[tetraoxosulfato(VI)] de dihierro']);
caso('oxosal', 'Ca3(PO4)2 estequiométrica aceptada', N.oxosal('Ca', 2, 'P', 5).tambien.sistematica, ['bis[tetraoxofosfato(V)] de tricalcio']);
caso('oxosal', 'fosfito no se ofrece como sal', lanza(() => N.oxosal('Na', 1, 'P', 3)), 'sinSal');
caso('oxosal', 'NaNO3 salitre, clase y enlace', [N.oxosal('Na', 1, 'N', 5).comun, N.oxosal('Na', 1, 'N', 5).clase, N.oxosal('Na', 1, 'N', 5).enlace], ['salitre', 'ternario', 'iónico entre los iones y covalente dentro del ion poliatómico']);
caso('amonio', 'NH4Cl ternario', [N.salAmonio('Cl').formula, N.salAmonio('Cl').nombres.stock, N.salAmonio('Cl').clase], ['NH4Cl', 'cloruro de amonio', 'ternario']);
caso('amonio', '(NH4)2SO4 cuaternario y NH4NO3 ternario', [N.salAmonio('S', 6).formula, N.salAmonio('S', 6).clase, N.salAmonio('N', 5).formula, N.salAmonio('N', 5).clase], ['(NH4)2SO4', 'cuaternario', 'NH4NO3', 'ternario']);

/* ---------- 10. palabras: tildes de las raíces y transición -oso/-ico → -ito/-ato ---------- */
caso('palabras', 'tildes', ['ferr', 'cupr', 'aur', 'plumb', 'estann', 'niquel', 'nitr', 'sulfur', 'fosfor', 'carbon', 'yod', 'mangan'].map(N.acentuar),
  ['férr', 'cúpr', 'áur', 'plúmb', 'estánn', 'niquél', 'nítr', 'sulfúr', 'fosfór', 'carbón', 'yód', 'mangán']);
caso('palabras', 'aniones', [['clor', 'hipooso'], ['clor', 'perico'], ['sulf', 'oso'], ['sulf', 'ico'], ['fosf', 'ico'], ['nitr', 'oso']].map(([r, t]) => N.anionTradicional(r, t)),
  ['hipoclorito', 'perclorato', 'sulfito', 'sulfato', 'fosfato', 'nitrito']);
caso('palabras', 'prefijos', [N.prefijar(1, 'óxido', { mono: true }), N.prefijar(1, 'sulfuro', { mono: true }), N.prefijar(1, 'óxido'), N.prefijar(5, 'óxido'), N.prefijar(10, 'óxido')],
  ['monóxido', 'monosulfuro', 'óxido', 'pentaóxido', 'decaóxido']);

/* ---------- 11. estados de oxidación por neutralidad ---------- */
const eo = (f, q = 0) => N.deducirEO(f, q).eo;
caso('estados', 'Fe2O3', eo('Fe2O3'), { O: -2, Fe: 3 });
caso('estados', 'KMnO4', eo('KMnO4'), { K: 1, O: -2, Mn: 7 });
caso('estados', 'H2SO4', eo('H2SO4'), { H: 1, O: -2, S: 6 });
caso('estados', 'H2O2 (peróxido)', eo('H2O2'), { H: 1, O: -1 });
caso('estados', 'OF2 (oxígeno positivo)', eo('OF2'), { F: -1, O: 2 });
caso('estados', 'NaH (hidrógeno negativo)', eo('NaH'), { Na: 1, H: -1 });
caso('estados', 'NH3 y CH4', [eo('NH3').N, eo('CH4').C], [-3, -4]);
caso('estados', 'SiH4', eo('SiH4'), { H: -1, Si: 4 });
caso('estados', 'Fe2(SO4)3 con ion sulfato', eo('Fe2(SO4)3'), { O: -2, S: 6, Fe: 3 });
caso('estados', 'Ca3(PO4)2', eo('Ca3(PO4)2').P, 5);
caso('estados', 'PCl3 y CS2', [eo('PCl3').P, eo('CS2').C], [3, 4]);
caso('estados', 'ion dicromato Cr2O7 (2−) y permanganato', [eo('Cr2O7', -2).Cr, eo('MnO4', -1).Mn], [6, 7]);
caso('estados', 'Fe3O4 da 8/3: óxido mixto', [N.deducirEO('Fe3O4').entero, +eo('Fe3O4').Fe.toFixed(3)], [false, 2.667]);
caso('estados', 'N2O4, NO y N2O', [eo('N2O4').N, eo('NO').N, eo('N2O').N], [4, 2, 1]);

/* ---------- 12. revisión de respuestas escritas ---------- */
const fecl3 = N.binaria('Fe', 3, 'Cl');
caso('respuestas', 'bien con tildes y espacios distintos', N.revisarNombre('Cloruro de Fierro (III)', fecl3, 'stock'), 'bien');
caso('respuestas', 'sin tildes', N.revisarNombre('cloruro ferrico', fecl3, 'tradicional'), 'bien');
caso('respuestas', 'otro sistema', N.revisarNombre('cloruro férrico', fecl3, 'stock'), 'otroSistema');
caso('respuestas', 'falta número', N.revisarNombre('cloruro de hierro', fecl3, 'stock'), 'faltaNumero');
caso('respuestas', 'número mal', N.revisarNombre('cloruro de hierro(II)', fecl3, 'stock'), 'numeroMal');
caso('respuestas', 'número que sobra', N.revisarNombre('cloruro de sodio(I)', N.binaria('Na', 1, 'Cl'), 'stock'), 'numeroSobra');
caso('respuestas', 'otro compuesto', N.revisarNombre('óxido ferroso', N.oxido('Fe', 3), 'tradicional'), 'otroCompuesto');
caso('respuestas', 'prefijo mal', N.revisarNombre('dióxido de dihierro', N.oxido('Fe', 3), 'sistematica'), 'prefijoMal');
caso('respuestas', 'pentóxido aceptado', N.revisarNombre('pentóxido de dinitrógeno', N.oxido('N', 5), 'sistematica'), 'bien');
caso('respuestas', 'nombre → fórmula', ['ácido sulfúrico', 'sulfato de hierro(III)', 'trióxido de dihierro', 'ácido clorhídrico', 'azano'].map((t) => N.buscarPorNombre(t).map((x) => x.c.formula).join()),
  ['H2SO4', 'Fe2(SO4)3', 'Fe2O3', 'HCl', 'NH3']);

/* ---------- 13. invariantes sobre TODO el catálogo ---------- */
const todos = N.todos();
const sinNombre = todos.filter((c) => !c.nombres.stock && !c.nombres.sistematica);
caso('catálogo', 'todos tienen nombre Stock o sistemático', sinNombre.map((c) => c.formula), []);
const ilegibles = todos.filter((c) => { try { masaMolar(c.formula); return false; } catch { return true; } });
caso('catálogo', 'toda fórmula se puede leer y pesar con estequio_calc', ilegibles.map((c) => c.formula), []);
// carga neta 0 con sus estados (armar ya lo exige; aquí se recalcula por fuera)
const cargados = todos.filter((c) => !c.mixto).filter((c) => { const k = leerFormula(c.formula); return Math.abs(Object.entries(c.eo).reduce((t, [s, e]) => t + e * k[s], 0)) > 1e-9; });
caso('catálogo', 'carga neta 0 en todos', cargados.map((c) => c.formula), []);
// el deductor de estados coincide con el motor (cuando no hay elementos con dos estados ni óxidos mixtos)
const distintos = todos.filter((c) => !c.mixto && !c.peroxido).filter((c) => { try { const d = N.deducirEO(c.formula).eo; return Object.keys(c.eo).some((s) => d[s] !== c.eo[s]); } catch { return true; } });
caso('catálogo', 'deducirEO coincide con el motor', distintos.map((c) => c.formula), []);
// ningún nombre (sin tildes) lleva a dos fórmulas distintas
const choques = [];
const mapa = new Map();
for (const c of todos) for (const [, t] of N.nombresDe(c)) {
  const k = N.normalizar(t);
  if (mapa.has(k) && mapa.get(k) !== c.formula) choques.push(`${t}: ${mapa.get(k)} / ${c.formula}`);
  else mapa.set(k, c.formula);
}
caso('catálogo', 'ningún nombre apunta a dos fórmulas', choques, []);
// cada nombre canónico vuelve a su fórmula
const vuelta = todos.filter((c) => ['tradicional', 'stock', 'sistematica'].some((s) => c.nombres[s] && !N.buscarPorNombre(c.nombres[s]).some((x) => x.c.formula === c.formula)));
caso('catálogo', 'nombre → fórmula → mismo compuesto', vuelta.map((c) => c.formula), []);
// ninguna fórmula representa a dos compuestos distintos (el HCl gas y disuelto es el mismo compuesto)
const porFormula = new Map();
for (const c of todos) { const k = c.formula; porFormula.set(k, (porFormula.get(k) || 0) + (c.estado === 'ac' ? 0 : 1)); }
caso('catálogo', 'ninguna fórmula es dos compuestos', [...porFormula].filter(([, n]) => n > 1).map(([f]) => f), []);
caso('oxosal', 'permanganato con metal de dos estados: ambiguo', lanza(() => N.oxosal('Cu', 1, 'Mn', 7)), 'ambiguo');
// la clase coincide con la cantidad de elementos
caso('catálogo', 'binario/ternario según elementos', todos.filter((c) => c.clase !== ['', 'elemento', 'binario', 'ternario', 'cuaternario'][Math.min(4, Object.keys(leerFormula(c.formula)).length)]).map((c) => c.formula), []);


/* ---------- 15. los compuestos de “¿Binario o ternario?” y de la casa (se usan en la pantalla) ---------- */
for (const [c, f, stock, clase] of [
  [N.oxido('Li', 1), 'Li2O', 'óxido de litio', 'binario'], [N.binaria('Ba', 2, 'Cl'), 'BaCl2', 'cloruro de bario', 'binario'],
  [N.hidruro('K'), 'KH', 'hidruro de potasio', 'binario'], [N.hidroxido('K'), 'KOH', 'hidróxido de potasio', 'ternario'],
  [N.hidroxido('Fe', 2), 'Fe(OH)2', 'hidróxido de hierro(II)', 'ternario'], [N.oxosal('Ca', 2, 'S', 6), 'CaSO4', 'sulfato de calcio', 'ternario'],
  [N.binaria('Cu', 1, 'Cl'), 'CuCl', 'cloruro de cobre(I)', 'binario'], [N.oxosal('Na', 1, 'N', 5), 'NaNO3', 'nitrato de sodio', 'ternario'],
  [N.oxosal('Na', 1, 'C', 4), 'Na2CO3', 'carbonato de sodio', 'ternario'], [N.oxosal('Cu', 2, 'S', 6), 'CuSO4', 'sulfato de cobre(II)', 'ternario'],
]) caso('lista', `${f}: fórmula, Stock y clase`, [c.formula, c.nombres.stock, c.clase], [f, stock, clase]);

/* ---------- 16. más estados de oxidación (iones y sales) ---------- */
caso('estados', 'cloro en las sales del cloro', ['NaClO', 'NaClO2', 'NaClO3', 'NaClO4'].map((f) => eo(f).Cl), [1, 3, 5, 7]);
caso('estados', 'amonio y nitrato sueltos', [eo('NH4', 1).N, eo('NO3', -1).N, eo('SO4', -2).S, eo('CO3', -2).C], [-3, 5, 6, 4]);
caso('estados', 'Fe(OH)2 y CuSO4', [eo('Fe(OH)2').Fe, eo('CuSO4').Cu], [2, 2]);
caso('estados', 'un elemento solo queda en 0', eo('O2'), { O: 0 });

/* ---------- 17. errores que la pantalla debe poder explicar ---------- */
caso('errores', 'elemento que no está', lanza(() => N.oxido('Xx', 1)), 'elemento');
caso('errores', 'sodio con +2', lanza(() => N.binaria('Na', 2, 'Cl')), 'estado');
caso('errores', 'hidróxido de un no metal', lanza(() => N.hidroxido('S', 4)), 'hidroxido');
caso('errores', 'cromato con un metal de dos estados', lanza(() => N.oxosal('Fe', 3, 'Cr', 6)), 'ambiguo');
caso('errores', 'los errores son ErrorNomenclatura', (() => { try { N.oxido('Fe', 7); } catch (e) { return e instanceof N.ErrorNomenclatura && !!e.message; } return false; })(), true);

/* ---------- 18. lo que se escribe distinto y los nombres de la casa ---------- */
caso('escritura', 'corchetes, “cinc” y espacio antes del romano', ['Sulfato  de HIERRO (III)', 'óxido de cinc', 'tris [tetraoxosulfato(VI)] de dihierro'].map((t) => N.buscarPorNombre(t).map((x) => x.c.formula).join()), ['Fe2(SO4)3', 'ZnO', 'Fe2(SO4)3']);
caso('escritura', 'nombres comunes', ['soda cáustica', 'sal de mesa', 'agua oxigenada', 'cal viva'].map((t) => N.buscarPorNombre(t).map((x) => x.c.formula).join()), ['NaOH', 'NaCl', 'H2O2', 'CaO']);
caso('escritura', 'sin nombre no hay resultados', N.buscarPorNombre('sulfito de nada'), []);
caso('escritura', 'IUPAC 2005 de la sulfúrico y del fosfato se aceptan', [N.revisarNombre('dihidrogeno(tetraoxidosulfato)', N.oxoacido('S', 6), 'iupac2005'), N.revisarNombre('tris[tetraoxosulfato(VI)] de dihierro', N.oxosal('Fe', 3, 'S', 6), 'sistematica')], ['bien', 'bien']);
caso('escritura', 'una respuesta sin sentido queda lejos', N.revisarNombre('agua de colonia', fecl3, 'stock'), 'lejos');
/* ---------- resumen ---------- */
console.log('\nCasos por grupo:');
for (const [g, n] of Object.entries(grupos)) console.log(`  ${g.padEnd(28)} ${n}`);
console.log(`\nCompuestos en el catálogo: ${todos.length} · nombres distintos: ${mapa.size}`);
console.log(`\n${bien} bien · ${mal} mal · total ${bien + mal}`);
console.log(mal ? '\nHay fallas' : '\nTodo bien');
process.exit(mal ? 1 : 0);
