// Lectura en voz alta (1.5.0): de lo que se ve en pantalla a lo que se dice en español. «H₂O» es «hache dos o», «Na⁺» es «ion sodio, carga uno
// más» y una ecuación se cuenta entera. También parte el texto en frases cortas, que ningún navegador corta, y ordena las voces del equipo.
// Puro: se prueba en Node (tools/pruebas/voz.mjs). Trabaja con subíndices y cargas Unicode, como los entrega textoDe() de lectura.js.
import { ELEMENTOS } from './data/elementos.js';
import { hallarFormulas, NUCLEO_QUIMICO, CARGA, SUBS, SUPS } from './formulas_texto.js';

export const LARGO = 160; // letras por frase: con más, Chrome se queda callado a la mitad
const EL = Object.fromEntries(ELEMENTOS.map((e) => [e.s, e]));

/* ---------- números ---------- */
const HASTA29 = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' ');
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const CIENTOS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
export function numero(n) {
  if (n < 30) return HASTA29[n];
  if (n < 100) return DECENAS[Math.floor(n / 10)] + (n % 10 ? ` y ${HASTA29[n % 10]}` : '');
  if (n === 100) return 'cien';
  if (n < 1000) return CIENTOS[Math.floor(n / 100)] + (n % 100 ? ` ${numero(n % 100)}` : '');
  if (n < 1e6) { const m = Math.floor(n / 1000), un = (t) => t.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un'); return (m === 1 ? 'mil' : `${un(numero(m))} mil`) + (n % 1000 ? ` ${numero(n % 1000)}` : ''); }
  return String(n);
}
// 6,022 → «seis coma cero veintidós»: los ceros de adelante se dicen uno por uno
function decimal(ent, dec) {
  const ceros = /^0*/.exec(dec)[0].length, resto = dec.slice(ceros);
  const cola = resto.length > 3 ? [...resto].map((d) => HASTA29[+d]).join(' ') : resto ? numero(+resto) : '';
  return `${numero(+ent)} coma ${[...Array(ceros).fill('cero'), cola].filter(Boolean).join(' ')}`;
}
const arriba = (t) => +[...t].map((c) => SUPS.indexOf(c)).filter((k) => k >= 0).join('');
const abajo = (t) => +[...t].map((c) => SUBS.indexOf(c)).join('');

/* ---------- fórmulas ---------- */
const LETRA = { a: 'a', b: 'be', c: 'ce', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hache', i: 'i', j: 'jota', k: 'ka', l: 'ele', m: 'eme', n: 'ene', o: 'o', p: 'pe', q: 'cu', r: 'erre', s: 'ese', t: 'te', u: 'u', v: 'uve', w: 'doble ve', x: 'equis', y: 'ye', z: 'zeta' };
export const deletrear = (t) => [...t.toLowerCase()].map((c) => LETRA[c] || c).join(' ');
const PIEZA = new RegExp(`([A-Z][a-z]?)([${SUBS}]*)|[(\\[]|([)\\]])([${SUBS}]*)`, 'gu');
/** «Fe₂O₃» → «efe e dos, o tres». Tras un subíndice hay coma solo si lo que sigue también lo trae: si no, «hache dos o» sale de corrido */
export function decirFormula(cuerpo) {
  const trozos = [[]]; // cada paréntesis abierto junta aparte lo que lleva dentro
  for (const [t, s, n, cierra, veces] of cuerpo.matchAll(PIEZA)) {
    if (s) trozos[trozos.length - 1].push({ t: deletrear(s) + (n ? ` ${numero(abajo(n))}` : ''), n: !!n });
    else if (!cierra) trozos.push([]);
    else if (trozos.length > 1) { const dentro = unir(trozos.pop()); trozos[trozos.length - 1].push({ t: `${dentro}${veces ? `, ${numero(abajo(veces))} veces` : ''}`, aparte: true }); }
    if (!t) break;
  }
  while (trozos.length > 1) { const dentro = unir(trozos.pop()); trozos[trozos.length - 1].push({ t: dentro }); }
  return unir(trozos[0]);
}
const unir = (l) => l.reduce((r, p, i) => r + (i ? (p.aparte || l[i - 1].aparte || (l[i - 1].n && p.n) ? ', ' : ' ') : '') + p.t, '');
const ANIONES = { F: 'fluoruro', Cl: 'cloruro', Br: 'bromuro', I: 'yoduro', O: 'óxido', S: 'sulfuro', N: 'nitruro', P: 'fosfuro', H: 'hidruro', 'OH': 'hidróxido', 'NO₃': 'nitrato', 'NO₂': 'nitrito', 'SO₄': 'sulfato', 'SO₃': 'sulfito', 'CO₃': 'carbonato', 'HCO₃': 'bicarbonato', 'PO₄': 'fosfato', 'MnO₄': 'permanganato', 'ClO': 'hipoclorito', 'ClO₃': 'clorato', 'CN': 'cianuro', 'CH₃COO': 'acetato', 'HSO₄': 'bisulfato' };
const CATIONES = { 'NH₄': 'amonio', 'H₃O': 'hidronio' };
const CON = { s: 'sólido', l: 'líquido', g: 'gas', ac: 'disuelto en agua' };
function decirIon(cuerpo, carga, yaDijo) {
  const mas = carga.includes('⁺'), n = arriba(carga) || 1, nombre = mas ? CATIONES[cuerpo] || (EL[cuerpo] && EL[cuerpo].n.toLowerCase()) : ANIONES[cuerpo];
  return `${nombre ? yaDijo + nombre : decirFormula(cuerpo)}, carga ${numero(n)} ${mas ? 'más' : 'menos'}`;
}
const cuantosAtomos = (c) => (c.match(/[A-Z]/g) || []).length + (/[₂-₉]/.test(c) ? 1 : 0);
// ¿se puede decir «molécula»? Sin metales y con dos átomos o más: la sal o el hierro no forman moléculas
const esMolecula = (c) => cuantosAtomos(c) > 1 && (c.match(/[A-Z][a-z]?/g) || []).every((s) => EL[s] && EL[s].clase !== 'metal');

/* ---------- ecuaciones ---------- */
// el número de adelante puede llevar una «n» (2n H₂O) y la fórmula, su agua (Fe₂O₃·nH₂O)
const TERMINO = `(?:(\\d*n|\\d+)\\s*)?(e⁻|(?:${NUCLEO_QUIMICO})(?:·\\d*n?H₂O|${CARGA})?)(?:\\s?\\((s|l|g|ac)\\))?`;
const SIN = TERMINO.replace(/\((?!\?)/g, '(?:').replace(/\\\(\?:/g, '\\('); // el mismo sin grupos, para encontrar la ecuación entera
const ECUACION = new RegExp(`(?<![\\p{L}\\d])${SIN}(?:\\s*\\+\\s*${SIN})*\\s*[→⇌]\\s*${SIN}(?:\\s*\\+\\s*${SIN})*(?![\\p{L}₀-₉⁺⁻])`, 'yu');
const UNO = new RegExp(`^${TERMINO}$`, 'u'), SOLO_CARGA = new RegExp(`${CARGA}$`, 'u');
const cuantas = (n) => (/n/.test(n) ? `${n.length > 1 ? `${numero(parseInt(n, 10))} ` : ''}ene` : numero(+n));
const conAgua = (f) => { const [sal, agua] = f.split('·'); return decirFormula(sal) + (agua ? `, por ${/^H/.test(agua) ? '' : `${cuantas(agua.replace('H₂O', ''))} `}hache dos o` : ''); };
function decirEcuacion(t) {
  const lados = t.split(/[→⇌]/).map((l) => l.trim().split(/\s+\+\s+|\+(?=\s*\d*n?\s*[A-Z(])/).map((x) => { const m = UNO.exec(x.trim()); return m && { n: /n/.test(m[1] || '') ? m[1] : +(m[1] || 1), f: m[2], e: m[3] }; }));
  const todos = lados.flat();
  if (todos.some((x) => !x)) return null;
  const contar = todos.some((x) => x.n !== 1), moleculas = todos.every((x) => !SOLO_CARGA.test(x.f) && esMolecula(x.f));
  let primero = true;
  const uno = (x) => {
    const carga = SOLO_CARGA.exec(x.f), que = (x.f === 'e⁻' ? (x.n > 1 ? 'electrones' : 'electrón') : carga ? decirIon(x.f.slice(0, carga.index), carga[0], 'ion ') : conAgua(x.f)) + (x.e ? `, ${CON[x.e]}` : '');
    if (x.f === 'e⁻') return `${x.n > 1 ? numero(x.n) : 'un'} ${que}`;
    if (!contar) return que;
    const n = x.n === 1 ? 'una' : cuantas(x.n), de = moleculas && primero ? (x.n === 1 ? ' molécula' : ' moléculas') : ''; primero = false;
    return `${n}${de} de ${que}`;
  };
  const solo = lados[0].length === 1 && lados[0][0].n === 1;
  const verbo = t.includes('⇌') ? 'está en equilibrio con' : solo ? 'produce' : 'producen';
  return lados.map((l) => l.map(uno).join(', más ')).join(`, ${verbo} `);
}

/* ---------- unidades: [una, varias] ---------- */
const UNIDADES = {
  '°C': ['un grado Celsius', 'grados Celsius'], '°': ['un grado', 'grados'], K: ['un kelvin', 'kelvin'], '%': ['uno por ciento', 'por ciento'],
  g: ['un gramo', 'gramos'], kg: ['un kilogramo', 'kilogramos'], mg: ['un miligramo', 'miligramos'], t: ['una tonelada', 'toneladas'], u: ['una unidad de masa atómica', 'unidades de masa atómica'],
  mol: ['un mol', 'moles'], L: ['un litro', 'litros'], mL: ['un mililitro', 'mililitros'], 'cm³': ['un centímetro cúbico', 'centímetros cúbicos'], 'm³': ['un metro cúbico', 'metros cúbicos'], 'm²': ['un metro cuadrado', 'metros cuadrados'], 'cm²': ['un centímetro cuadrado', 'centímetros cuadrados'],
  km: ['un kilómetro', 'kilómetros'], m: ['un metro', 'metros'], cm: ['un centímetro', 'centímetros'], mm: ['un milímetro', 'milímetros'], nm: ['un nanómetro', 'nanómetros'], pm: ['un picómetro', 'picómetros'],
  s: ['un segundo', 'segundos'], ms: ['un milisegundo', 'milisegundos'], min: ['un minuto', 'minutos'], h: ['una hora', 'horas'],
  V: ['un volt', 'volts'], kV: ['un kilovolt', 'kilovolts'], mV: ['un milivolt', 'milivolts'], A: ['un ampere', 'amperes'], mA: ['un miliampere', 'miliamperes'], 'Ω': ['un ohm', 'ohms'],
  W: ['un watt', 'watts'], kW: ['un kilowatt', 'kilowatts'], MW: ['un megawatt', 'megawatts'], GW: ['un gigawatt', 'gigawatts'], kWh: ['un kilowatt hora', 'kilowatts hora'], GWh: ['un gigawatt hora', 'gigawatts hora'], TWh: ['un terawatt hora', 'terawatts hora'],
  J: ['un joule', 'joules'], kJ: ['un kilojoule', 'kilojoules'], cal: ['una caloría', 'calorías'], kcal: ['una kilocaloría', 'kilocalorías'], Hz: ['un hertz', 'hertz'], kHz: ['un kilohertz', 'kilohertz'], atm: ['una atmósfera', 'atmósferas'], ppm: ['una parte por millón', 'partes por millón'],
};
const POR = { L: 'litro', mL: 'mililitro', mol: 'mol', 'cm³': 'centímetro cúbico', 'm³': 'metro cúbico', 'm²': 'metro cuadrado', s: 'segundo', h: 'hora', kg: 'kilogramo', g: 'gramo', '°C': 'grado Celsius' };
const largas = (o) => Object.keys(o).sort((a, b) => b.length - a.length).join('|');
const MEDIDA = new RegExp(`(\\s?)(${largas(UNIDADES)})(?:/(${largas(POR)}))?(?![\\p{L}\\d₀-₉⁰¹²³⁴-⁹⁺⁻/])`, 'yu');
const UNIDAD_SOLA = /(kJ|kWh|GWh|TWh|kW|MW|GW|kV|mV|mA|mL|kg|mg|cm³|m³|m²|cm²|kcal|kHz|Hz|nm|pm|ppm)(?![\p{L}\d\/⁻⁰¹²³])/yu;
function decirMedida(valor, m) {
  const [, , u, por] = m, uno = valor === '1', cola = por ? ` por ${POR[por]}` : '';
  if (uno) return UNIDADES[u][0] + cola;
  const dicho = valor.includes(',') ? decimal(...valor.split(',')) : valor;
  return `${dicho} ${u === 'mol' && por ? 'mol' : UNIDADES[u][1]}${cola}`;
}

/* ---------- lo demás ---------- */
const ORDINAL = ['', 'primero', 'segundo', 'tercero', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];
const ROMANO = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7 };
const SIGLAS = { pH: 'pe hache', UV: 'u ve', ADN: 'a de ene', ARN: 'a erre ene', ATP: 'a te pe', CPK: 'ce pe ka', OMS: 'o eme ese', GEI: 'ge e i', OA: 'objetivo de aprendizaje', LED: 'led', IUPAC: 'iupac', INE: 'ine' };
const ABREVIADAS = [['p. ej.', 'por ejemplo'], ['etc.', 'etcétera.'], ['aprox.', 'aproximadamente'], ['N.°', 'número'], ['n.°', 'número']];
const SIGNOS = { '≈': ' aproximadamente ', '≤': ' menor o igual que ', '≥': ' mayor o igual que ', '×': ' por ', '÷': ' dividido por ', '=': ' es igual a ', '±': ' más o menos ', '½': 'un medio', '¼': 'un cuarto', '¾': 'tres cuartos', 'Δ': 'delta ', 'λ': 'lambda', '✓': ', correcto, ', '✗': ', incorrecto, ', '→': ' pasa a ', '⇌': ' en equilibrio con ', '—': ', ', '…': '. ', '\n': '. ', '%': ' por ciento', '°': ' grados', 'µ': 'micro' };
const CALLAN = /[«»“”"„›‹←↑↓↺↻●○▶◀■□▪•⚠⚡✕★☆*_|]/u;
const SUBNIVEL = new RegExp(`([1-7])([spdf])([${SUPS}]+)(?!\\p{L})`, 'yu'), ISOTOPO = new RegExp(`([${SUPS}]+)([A-Z][a-z]?)(?![\\p{L}${SUBS}])`, 'yu'), NUMERO = /(\d{1,3}(?:[.\u00A0\u202F ]\d{3})+|\d+)(?:,(\d+))?(?!\d)/y;
const PARTICULA = { 'e⁻': ['electrón', 'electrones'], 'p⁺': ['protón', 'protones'], 'n⁰': ['neutrón', 'neutrones'] };
// símbolos sueltos que no son también una palabra («Si», «No», «He», «Al», «La»… se dejan como están)
const SUELTOS = new Set('Li Na Be Mg Ca Sr Ba Cl Br Fe Cu Zn Ag Au Hg Pb Sn Mn Cr Ti Pt Ne Ar Kr Xe Rb Cs Cd Rn'.split(' '));
const PEGADA = new RegExp(`(\\d*n|\\d+)((?:${NUCLEO_QUIMICO}))(?![\\p{L}₀-₉⁺⁻])`, 'yu');
const enLetra = (c) => !!c && /[\p{L}\d]/u.test(c);

/** Lo que se dice al leer este texto */
export function hablar(t) {
  const formulas = hallarFormulas(t); let r = '', i = 0, f = 0;
  const con = (re) => { re.lastIndex = i; return re.exec(t); };
  const di = (x, hasta) => { r += x; i = hasta; };
  const antesHay = (re) => re.test(r.trimEnd());
  while (i < t.length) {
    const c = t[i], previa = t[i - 1], suelta = !enLetra(previa); let m;
    while (f < formulas.length && formulas[f].i < i) f++;
    if (suelta && /[\dA-Z(e]/.test(c) && (m = con(ECUACION))) { const e = decirEcuacion(m[0]); if (e) { di(e, i + m[0].length); continue; } }
    if (suelta && (m = con(SUBNIVEL))) { di(`${numero(+m[1])} ${LETRA[m[2]]} ${numero(arriba(m[3]))}`, i + m[0].length); if (/^\s*[1-7][spdf][⁰¹²³⁴-⁹]/u.test(t.slice(i))) r += ','; continue; }
    if (f < formulas.length && formulas[f].i === i) {
      const x = formulas[f], ion = antesHay(/\b(ion|iones|catión|cationes|anión|aniones)$/i) ? '' : antesHay(/\b(dos|tres|cuatro|cinco|seis|[2-9]|\d\d+)$/) ? 'iones ' : 'ion ';
      di((x.carga ? `${decirIon(x.cuerpo, x.carga, ion)},` : decirFormula(x.cuerpo)) + (x.estado ? `, ${CON[x.estado]}` : ''), x.fin); continue;
    }
    if (suelta && (m = /^(e⁻|p⁺|n⁰)/.exec(t.slice(i, i + 2)))) { const n = /(\d+)$/.exec(r.trimEnd()); di(PARTICULA[m[1]][n && n[1] !== '1' ? 1 : 0], i + 2); continue; }
    if (suelta && (m = con(ISOTOPO)) && EL[m[2]]) { di(`${EL[m[2]].n.toLowerCase()} ${numero(arriba(m[1]))}`, i + m[0].length); continue; }
    if (/[\dn]/.test(c) && (suelta || previa === 'n') && (m = con(PEGADA)) && /[₂-₉]/.test(m[2])) { di(`${cuantas(m[1])} ${decirFormula(m[2])}`, i + m[0].length); continue; } // «5H₂O»
    if (/\d/.test(c) && suelta) {
      if ((m = /^(10)([⁻]?)([⁰¹²³⁴-⁹]+)/u.exec(t.slice(i)))) { di(`diez elevado a ${m[2] ? 'menos ' : ''}${numero(arriba(m[3]))}`, i + m[0].length); const u = con(MEDIDA); if (u) di(` ${u[3] && u[2] === 'mol' ? 'mol' : UNIDADES[u[2]][1]}${u[3] ? ` por ${POR[u[3]]}` : ''}`, i + u[0].length); continue; }
      if ((m = /^(\d{1,2})\.([°ºª])/.exec(t.slice(i))) && ORDINAL[+m[1]]) { di(m[2] === 'ª' ? ORDINAL[+m[1]].replace(/o$/, 'a') : ORDINAL[+m[1]], i + m[0].length); continue; }
      if ((m = con(NUMERO))) {
        const ent = m[1].replace(/\D/g, ''), valor = ent + (m[2] ? `,${m[2]}` : ''); i += m[0].length;
        const u = con(MEDIDA);
        // «2 K» puede ser potasio y «298 K», kelvin
        if (u && !(u[2] === 'K' && +ent < 10 && !m[2])) { di(decirMedida(valor, u), i + u[0].length); continue; }
        r += m[2] ? decimal(ent, m[2]) : ent;
        const x = formulas.find((y) => y.i > i && /^\s$/.test(t.slice(i, y.i))); // «2 H₂O» suelto en una frase
        if (x && !x.carga) { r += esMolecula(x.cuerpo) ? (ent === '1' ? ' molécula de' : ' moléculas de') : ' de'; }
        continue;
      }
    }
    // una unidad sin número: «en mL», «por kJ»
    if (suelta && (m = con(UNIDAD_SOLA))) { di(UNIDADES[m[1]][antesHay(/\bpor$/) ? 0 : 1].replace(/^una? /, ''), i + m[1].length); continue; }
    if ((m = /^°([CF])(?!\p{L})/u.exec(t.slice(i)))) { di(` grados ${m[1] === 'C' ? 'Celsius' : 'Fahrenheit'}`, i + 2); continue; }
    if (suelta && (m = /^([A-Za-z]{2,5})(?![\p{L}\d])/u.exec(t.slice(i))) && (SIGLAS[m[1]] || SUELTOS.has(m[1]))) { di(SIGLAS[m[1]] || deletrear(m[1]), i + m[1].length); continue; }
    if (suelta && (m = ABREVIADAS.find(([a]) => t.startsWith(a, i)))) { di(m[1], i + m[0].length); continue; }
    if (c === '(' && (m = /^\((I|II|III|IV|V|VI|VII)\)/.exec(t.slice(i)))) { di(`${/\s$/.test(r) || !r ? '' : ' '}${numero(ROMANO[m[1]])}`, i + m[0].length); continue; }
    if (c === '(' && (m = /^\(([A-Z][a-z]?)\)/.exec(t.slice(i))) && EL[m[1]]) { di(`, ${deletrear(m[1])},`, i + m[0].length); continue; }
    if (c === '(' && (m = /^\((\+|−|-)\)/.exec(t.slice(i)))) { di(m[1] === '+' ? 'más' : 'menos', i + 3); continue; }
    if (c === '(' || c === ')') { di(c === '(' ? ', ' : ', ', i + 1); continue; }
    if ((m = /^δ\s?([+⁺−⁻-])/.exec(t.slice(i)))) { di(`delta ${/[+⁺]/.test(m[1]) ? 'más' : 'menos'}`, i + m[0].length); continue; }
    if (c === '−' || (c === '-' && !enLetra(previa) && /\d/.test(t[i + 1] || ''))) { di(' menos ', i + 1); continue; }
    if (c === '–') { di(/\d\s?$/.test(t.slice(0, i)) && /^\s?\d/.test(t.slice(i + 1)) ? ' a ' : ', ', i + 1); continue; }
    if (c === '+') { di(' más ', i + 1); continue; }
    if (c === '·') { di(/\d\s*$/.test(t.slice(0, i)) && /^\s*\d/.test(t.slice(i + 1)) ? ' por ' : ', ', i + 1); continue; }
    if (c === '/') { di(/\d$/.test(t.slice(0, i)) && /^\d/.test(t.slice(i + 1)) ? ' sobre ' : ' o ', i + 1); continue; }
    if ((c === '<' || c === '>') && /\s/.test(previa || ' ')) { di(c === '<' ? 'menor que' : 'mayor que', i + 1); continue; }
    if (c === '²' || c === '³') { di(c === '²' ? ' al cuadrado' : ' al cubo', i + 1); continue; }
    if (SIGNOS[c]) { di(SIGNOS[c], i + 1); continue; }
    if (SUBS.includes(c)) { di(` ${numero(SUBS.indexOf(c))}`, i + 1); continue; }
    if (SUPS.includes(c)) { di(` ${numero(SUPS.indexOf(c))}`, i + 1); continue; }
    if (CALLAN.test(c)) { di(' ', i + 1); continue; }
    di(c, i + 1);
  }
  return limpio(r);
}
const limpio = (t) => t.replace(/[\u00A0\u202F\s]+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/([,;:])(?:\s*,)+/g, '$1').replace(/,\s*([.;:!?])/g, '$1').replace(/([.!?])(?:\s*[.,;:])+/g, '$1').replace(/([,.;:!?])(?=[\p{L}¿¡])/gu, '$1 ').replace(/^[\s,.;:]+|[\s,]+$/g, '');

/* ---------- frases ---------- */
const FIN = /[.!?…;:]["”»)]?\s+(?=[¿¡"“«(]?[\p{L}\d⁰¹²³⁴-⁹])/gu, NO_ES_FIN = /(?:^|\s)(?:p|ej|aprox|etc|N|n|Sr|Sra|Dr|Dra)\.\s+$/;
/** [{ i, fin, dice }]: frases de hasta 160 letras habladas, con su lugar en el texto para marcarlas */
export function aFrases(t) {
  const cortes = [0];
  for (const m of t.matchAll(FIN)) { const a = m.index + m[0].length; if (!NO_ES_FIN.test(t.slice(0, a))) cortes.push(a); }
  for (const m of t.matchAll(/\n+/g)) cortes.push(m.index + m[0].length);
  const orden = [...new Set([...cortes, t.length])].sort((a, b) => a - b), r = [];
  const agregar = (a, b) => {
    while (a < b && /\s/.test(t[a])) a++;
    while (b > a && /\s/.test(t[b - 1])) b--;
    if (a >= b) return;
    const dice = hablar(t.slice(a, b));
    if (!/[\p{L}\d]/u.test(dice)) return;
    const k = dice.length > LARGO ? partir(a, b) : 0;
    if (k) { agregar(a, k); agregar(k, b); } else r.push({ i: a, fin: b, dice });
  };
  // por dónde partir una frase larga: en la coma más cercana al medio, si no en una «y» o una «o», y si no entre dos palabras
  function partir(a, b) {
    const trozo = t.slice(a, b), medio = trozo.length / 2, juntas = [...trozo.matchAll(new RegExp(ECUACION.source, 'gu'))].map((m) => [m.index, m.index + m[0].length]);
    for (const re of [/[,)]\s+/g, /\s+(?=(?:y|o|pero|porque|que|con|para|en|de)\s)/g, /(?<=[\p{L},.;:]{2})\s+(?=\p{L}{2})/gu, /\s+/g]) {
      const l = [...trozo.matchAll(re)].map((m) => m.index + m[0].length).filter((k) => k > 8 && k < trozo.length - 8 && !juntas.some(([x, y]) => k > x && k < y));
      if (l.length) return a + l.reduce((p, k) => (Math.abs(k - medio) < Math.abs(p - medio) ? k : p));
    }
    return 0;
  }
  for (let k = 1; k < orden.length; k++) agregar(orden[k - 1], orden[k]);
  return r;
}

/* ---------- voces ---------- */
const REGIONES = ['cl', 'mx', 'us', '419', 'es'], PAIS = { cl: 'Chile', mx: 'México', us: 'Estados Unidos', 419: 'Latinoamérica', es: 'España', ar: 'Argentina', co: 'Colombia', pe: 'Perú', uy: 'Uruguay', ve: 'Venezuela', ec: 'Ecuador', bo: 'Bolivia', py: 'Paraguay', cr: 'Costa Rica' };
const region = (v) => String(v.lang || '').toLowerCase().replace('_', '-').split('-')[1] || '';
const enLinea = (v) => v.localService === false;
/** Las voces en español, en el orden en que convienen: primero las del equipo y, entre ellas, la más cercana a Chile */
export function ordenarVoces(lista) {
  const puesto = (v) => { const k = REGIONES.indexOf(region(v)); return (enLinea(v) ? 100 : 0) + (k < 0 ? REGIONES.length : k); };
  return [...(lista || [])].filter((v) => /^es([-_]|$)/i.test(v.lang || '')).map((v, i) => ({ v, i, p: puesto(v) })).sort((a, b) => a.p - b.p || a.i - b.i)
    .map(({ v }) => ({ voz: v, id: v.voiceURI || v.name, enLinea: enLinea(v), nombre: `${String(v.name || 'Voz').replace(/^(Microsoft|Google)\s+/, '').replace(/\s*(Online \(Natural\)|- .*|\(.*\))\s*/g, ' ').trim()}${PAIS[region(v)] ? ` · ${PAIS[region(v)]}` : ''}` }));
}
/** La que se usa: la que eligió la persona o, si no eligió, la primera del equipo. Una en línea nunca se elige sola: manda el texto a internet */
export function elegirVoz(lista, id = '') {
  const l = ordenarVoces(lista);
  return (id && l.find((v) => v.id === id)) || l.find((v) => !v.enLinea) || null;
}
