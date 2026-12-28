// «Interrogar al curso» (1.5.0): qué se tapa, qué número lleva cada cosa, en qué orden se muestra y qué palabras delatan la respuesta.
import { trozos, seTapa, resto, pista, sugerido, crearFichas, prepararSecretos, secretosDe, conocidos, esAviso, BANDA, QUE } from '../../src/interrogar_calc.js';
import { ELEMENTOS } from '../../src/data/elementos.js';

let fallas = 0, van = 0;
const ok = (que, si, mas = '') => { van++; if (!si) { fallas++; console.log(`✗ ${que}${mas ? `: ${mas}` : ''}`); } };
const igual = (que, a, b) => ok(que, JSON.stringify(a) === JSON.stringify(b), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const clases = (t) => trozos(t).filter((z) => z.c !== 'signo').map((z) => z.c).join();

/* ---------- clases ---------- */
for (const [t, c] of [['Sodio', 'nombre'], ['Na', 'formula'], ['Na⁺', 'formula'], ['CO₂', 'formula'], ['H', 'formula'], ['1s² 2s²', 'formula'], ['78 %', 'numero'], ['25 °C', 'numero'], ['220 V', 'numero'], ['2 e⁻', 'numero'], ['1.200 km', 'numero'],
  ['Nitrógeno\n78 %', 'nombre,numero'], ['CO₂ disuelto', 'formula,nombre'], ['Grupo 17', 'nombre,numero'], ['Átomo de sodio', 'nombre'], ['+', ''], ['→', ''], ['⇌', ''], ['8A', ''], ['20\nCa\n40,1', 'numero,formula,numero'], ['Si se calienta', 'nombre'], ['Un gramo de Ca', 'nombre,formula']]) igual(`clase de «${t.replace('\n', '/')}»`, clases(t), c);
for (const t of ['Nitrógeno 78 %', 'CO₂ y H₂O → H₂CO₃', '3 L', '']) ok(`trozos sin huecos ni encimes: «${t}»`, trozos(t).map((z) => t.slice(z.i, z.fin)).join('') === t);

/* ---------- qué se tapa ---------- */
const tabla = { Sodio: '1100', 'Na⁺': '1010', '78 %': '1001', '+': '0000', 'Nitrógeno 78 %': '1101', 'Peligro: alta tensión': '0000', 'No está a escala': '0000', 'Riesgo de incendio': '0000' };
for (const [t, r] of Object.entries(tabla)) igual(`se tapa «${t}» (${QUE.map(([q]) => q).join(', ')})`, QUE.map(([q]) => (seTapa(t, q) ? 1 : 0)).join(''), r);
igual('a medio tapar: solo la cifra', resto('Nitrógeno 78 %', 'numeros'), `Nitrógeno ${BANDA}`);
igual('a medio tapar: solo el nombre', resto('Nitrógeno 78 %', 'nombres'), `${BANDA} 78 %`);
igual('a medio tapar: solo la fórmula', resto('Ion Na⁺', 'formulas'), `Ion ${BANDA}`);
ok('la banda mide siempre lo mismo', resto('Ion Na⁺', 'formulas') === resto('Ion SO₄²⁻', 'formulas'));
igual('con «todo» no queda nada a la vista', resto('Nitrógeno 78 %', 'todo'), '');
igual('pista: una sola letra', [pista('sodio metálico'), pista('  78 %'), pista('Óxido'), pista('H')], ['S…', '7…', 'Ó…', 'H…']);
ok('lo de seguridad y los límites del modelo nunca se tapan', ['Precaución: ácido', 'PELIGRO', 'Nunca mezcle cloro con ácido', 'Fuera de escala'].every(esAviso) && !['Sodio', 'Peligroso no es', 'Escala de Pauling'].some(esAviso));
igual('sugerencia: tabla, Tierra y seres vivos, y lo demás', [sugerido('tabla', ['Na\nSodio']), sugerido('vida', ['O 46 %']), sugerido('vida', ['Raíz']), sugerido('enlace', ['Na', '5 %'])], ['formulas', 'numeros', 'todo', 'todo']);

/* ---------- fichas ---------- */
{
  const F = crearFichas();
  const A = [{ id: 'a', texto: 'Núcleo', prio: 0, x: 300, y: 300 }, { id: 'b', texto: 'Átomo de sodio', prio: 3, x: 10, y: 500 }, { id: 'c', texto: 'Capa 1', prio: 0, x: 100, y: 100 }, { id: 'd', texto: 'Capa 2', prio: 0, x: 200, y: 105 }];
  const n = F.registrar(A);
  igual('numeración: de lo general a lo particular y como se lee', ['b', 'c', 'd', 'a'].map((k) => n.get(k)), [1, 2, 3, 4]);
  for (let g = 0; g < 24; g++) { const m = F.registrar(A.map((c) => ({ ...c, x: 400 + 300 * Math.cos(g + c.x), y: 300 + 200 * Math.sin(g + c.y) })).sort(() => (g % 2 ? 1 : -1))); ok(`al girar nadie cambia de número (vuelta ${g})`, A.every((c) => m.get(c.id) === n.get(c.id))); }
  igual('el mismo texto lleva el mismo número', F.registrar([...A, { id: 'e', texto: 'Núcleo', prio: 0 }]).get('e'), 4);
  igual('la escena rehace su letrero: conserva el número', F.registrar(A.map((c) => ({ ...c, id: `${c.id}-otra` }))).get('a-otra'), 4);
  F.registrar(A); const orden = []; for (let f = F.siguiente(); f; f = F.siguiente()) orden.push(f.n);
  igual('se muestran en orden', orden, [1, 2, 3, 4]); igual('cuenta', F.cuenta(), { de: 4, van: 4 });
  igual('deshacer tapa la última', F.anterior().n, 4); igual('y después la anterior', F.anterior().n, 3); igual('cuenta tras deshacer', F.cuenta().van, 2);
  igual('tocar una la da vuelta', F.alternar(4).estado, 'visible'); igual('tocarla de nuevo la esconde', F.alternar(4).estado, 'oculto');
  igual('la pista no la muestra', [F.pista(3).estado, F.cuenta().van], ['pista', 2]); igual('de la pista se pasa a mostrarla', F.alternar(3).estado, 'visible'); ok('lo que ya está a la vista no necesita pista', F.pista(3) === null);
  F.todo(true); igual('mostrar todo', F.cuenta(), { de: 4, van: 4 }); ok('sin nada más que mostrar', F.siguiente() === null); F.todo(false); igual('tapar todo', F.cuenta().van, 0); ok('nada que deshacer', F.anterior() === null); ok('una ficha que no existe no rompe nada', F.alternar(99) === null);
  // un contador que corre es la misma ficha; otro nombre es otra pregunta
  const G = crearFichas(); G.registrar([{ id: 'k', texto: '45 %' }]); G.alternar(1);
  igual('un contador que corre sigue siendo la misma', [G.registrar([{ id: 'k', texto: '46 %' }]).get('k'), G.ficha(1).estado, G.ficha(1).texto], [1, 'visible', '46 %']);
  const G2 = G.registrar([{ id: 'k', texto: 'Cloro' }]).get('k'); igual('otro nombre parte tapado y con otro número', [G2, G.ficha(G2).estado], [2, 'oculto']);
  G.reiniciar(); igual('otra escena parte del 1', G.registrar([{ id: 'z', texto: 'Agua' }]).get('z'), 1);
  igual('con número propio (la tabla periódica)', crearFichas().registrar([{ id: 'z17', texto: 'Cl\nCloro', n: 17 }]).get('z17'), 17);
}

/* ---------- las palabras que delatan ---------- */
const ver = (t, h, o) => { let s = '', k = 0; for (const q of h(t, o)) { s += t.slice(k, q.i) + `[${q.n ?? ''}]`; k = q.fin; } return s + t.slice(k); };
{
  const l = (e = {}) => [[1, 'Sodio'], [2, 'Cl⁻'], [3, '78 %'], [4, 'H'], [5, 'Enlace iónico']].map(([n, texto]) => ({ n, texto, estado: e[n] ? 'visible' : 'oculto' }));
  const h = prepararSecretos({ fichas: l(), otros: ['Sal de mesa'] });
  for (const [t, r] of [['El sodio (Na) da un electrón al cloro.', 'El [1] ([1]) da un electrón al [2].'], ['Queda Na⁺ y el Cl⁻ gana uno.', 'Queda [] y el [2] gana uno.'], ['Hay 78 % de nitrógeno a 300 K', 'Hay [3] de [] a []'],
    ['Los átomos de H se unen', 'Los átomos de [4] se unen'], ['La sal de mesa es NaCl', 'La [] es []'], ['Radio atómico', 'Radio atómico'], ['Estado a 25 °C', 'Estado a []'], ['Enlaces iónicos y ENLACE IÓNICO', 'Enlaces iónicos y [5]'], ['No', 'No'], ['Na', '[1]'],
    ['Peligro: el cloro es tóxico', 'Peligro: el cloro es tóxico'], ['Se mezcla. La sal se disuelve. Es agua.', 'Se mezcla. La sal se disuelve. Es agua.'], ['1A', '1A'], ['', '']]) igual(`se tapa en «${t}»`, ver(t, h), r);
  const hO = prepararSecretos({ fichas: ['O', 'C', 'Si', 'La', 'No'].map((texto, i) => ({ n: i + 1, texto, estado: 'oculto' })) });
  for (const [t, r] of [['CHON: C, H, O y N', 'CHON: [2], H, [1] y N'], ['O: 2', '[1]: 2'], ['O bien se funde', 'O bien se funde'], ['Si se enfría, el Si es sólido', 'Si se enfría, el [3] es sólido'], ['Pese. La muestra no cambia', 'Pese. La muestra no cambia'], ['No, gracias', 'No, gracias'], ['Tiene Si', 'Tiene [3]'], ['O oxígeno', '[1] [1]']]) igual(`símbolo o palabra en «${t}»`, ver(t, hO), r);
  const hS = prepararSecretos({ fichas: [{ n: 1, texto: '+3', estado: 'oculto' }] });
  for (const [t, r] of [['+3', '[1]'], ['Al: +3 siempre', 'Al: [1] siempre'], ['6 +3 = 9', '6 +3 = 9'], ['+30', '+30']]) igual(`número de oxidación en «${t}»`, ver(t, hS), r);
  const hA = prepararSecretos({ fichas: [{ n: 1, texto: 'A', estado: 'oculto' }, { n: 2, texto: 'B', estado: 'oculto' }] });
  for (const [t, r] of [['Síntesis: A + B → AB', 'Síntesis: [1] + [2] → AB'], ['A mayor temperatura', 'A mayor temperatura']]) igual(`piezas con letra en «${t}»`, ver(t, hA), r);
  igual('en una perilla las cifras quedan', ver('Temperatura: 25 °C con sodio', h, { numeros: false }), 'Temperatura: 25 °C con [1]');
  const h1 = prepararSecretos({ fichas: l({ 1: true }), otros: [] });
  igual('al mostrar el sodio vuelven su nombre y su símbolo', ver('El sodio (Na) y el cloro', h1), 'El sodio (Na) y el [2]');
  const c = conocidos(l({ 1: true })); igual('se sabe cuáles ya se mostraron', [c('Na'), c('Cl')], [true, false]);
  igual('solo números', ver('El sodio, Na⁺, es 78 %', prepararSecretos({ fichas: l(), que: 'numeros' })), 'El sodio, Na⁺, es [3]');
  igual('solo fórmulas', ver('El sodio, Na⁺, es 78 %', prepararSecretos({ fichas: l(), que: 'formulas' })), 'El sodio, [], es 78 %');
  igual('solo nombres', ver('El sodio, Na⁺, es 78 %', prepararSecretos({ fichas: l(), que: 'nombres' })), 'El [1], Na⁺, es 78 %');
  ok('no se nombra ningún elemento, ni en plural', ELEMENTOS.filter((e) => !['Radio', 'Indio'].includes(e.n)).every((e) => !ver(`el ${e.n.toLowerCase()} y ${e.n}`, h).toLowerCase().includes(e.n.toLowerCase())));
  ok('nunca se enciman dos bandas', ['H₂O, NaCl y 78 % de sodio 23 g', 'Na Na⁺ NaCl Cl Cl⁻'].every((t) => h(t).every((q, i, a) => !i || q.i >= a[i - 1].fin)));
  igual('secretos de un letrero de dos líneas', secretosDe('Nitrógeno\n78 %'), { frases: ['Nitrógeno'], exactos: ['78 %'] });
}
console.log(`interrogar: ${van - fallas} de ${van}`);
if (fallas) process.exit(1);
