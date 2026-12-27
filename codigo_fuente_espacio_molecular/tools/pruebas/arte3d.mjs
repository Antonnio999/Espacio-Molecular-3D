// Prueba del arte 3D (src/arte3d.js y los números de luz de src/temas.js), sin navegador.
//   node --no-warnings tools/pruebas/arte3d.mjs
// Sale con error si:
//   - un perfil torneado no cierra en el eje, tiene un radio negativo o pasa el tope de triángulos,
//   - el azar con semilla no da siempre lo mismo,
//   - en alguna de las 6 paletas un material no se distingue del fondo (cuerpo u orilla bajo 3 a 1; la sal y los cristales van
//     siempre sobre una base: se les pide que se distingan de la madera y de la tierra),
//   - la luz de una paleta no separa los tonos de una caja (techo, frente y costado), o quema el blanco de un techo,
//   - la orilla no entra en el programa de dibujo, o hay materiales con un programa propio de más,
//   - una figura del paisaje (src/paisaje.js) pasa su tope de triángulos, no queda apoyada, sale distinta cada vez o lleva un color
//     demasiado vivo para ser decorado; o el terreno no queda cerrado por todos lados,
//   - lo mismo, para las figuras del altiplano (src/altiplano.js),
//   - una persona (src/personas.js) pasa su tope, no mide lo que debe, no se distingue del fondo o lo que se señala en su cuerpo queda en el aire,
//   - una pieza del laboratorio (src/piezas.js) pasa su tope de triángulos o de dibujos, tiene un número roto, no queda apoyada, o al
//     salir de la escena deja algo sin soltar; o un líquido se sale de su envase, no hace menisco o marca otra altura,
//   - en una central del generador algo se mueve, corre o brilla con el imán quieto; la turbina no calza con la correa; o al cambiar de
//     central queda algo sin soltar; o el montaje de un modelo atómico (Thomson, Rutherford, Bohr, doble rendija, orbital) pasa su tope, se lleva los toques o no se
//     suelta entero,
//   - el velo de aire se puede tocar o aleja la cámara, o las copias de una malla no siguen a sus objetos.
import './sin-navegador.mjs'; // el paisaje pregunta al cargarse si está en un celular
import * as THREE from 'three';
import { readFileSync, readdirSync } from 'node:fs';
import { azar, PERFILES, pared, MATERIAL, acabado, orillar, ponerOrilla, deAtomo, sinOrilla } from '../../src/arte3d.js';
import { TEMA3D, TEMAS } from '../../src/temas.js';
import * as F from '../../src/paisaje.js';
import { piel, pintar } from '../../src/piel.js';
import * as H from '../../src/personas.js';
import * as Z from '../../src/altiplano.js';
import * as G from '../../src/modos/escenas/tierra_piezas.js';
import { lugarCifras, lugaresCifras, alturaBarra, cifraPct } from '../../src/modos/escenas/tierra_vida.js';
import { ELEMENTOS_BARRA, valorBarra } from '../../src/modos/escenas/atomos_datos.js';
import { pisa as chocan } from '../../src/letreros_calc.js';
import * as Q from '../../src/modos/escenas/recursos.js';
import { copias, enUna } from '../../src/modos/escenas/enjambre.js';
import { formaLisa } from '../../src/finas.js';
import { crearNitidez } from '../../src/nitidez.js';
import { crearLotes, molde } from '../../src/lotes.js';
import { GEO } from '../../src/graficos.js';
import { tuboRayos } from '../../src/modos/escenas/tubo_rayos.js';
import { montajeRutherford, montajeEspectro, montajeRendijas, peanaOrbital, pedestal, losa, trozo } from '../../src/modos/escenas/montajes_atomo.js';
import * as L from '../../src/piezas.js';
import { nube as bolitasNube } from '../../src/modos/escenas/reac_comun.js';
import { DE as CENTRAL, POLEA, generador } from '../../src/modos/escenas/centrales.js';

let n = 0; const fallas = [];
const ok = (cond, txt) => { n++; if (!cond) { fallas.push(txt); console.log('FALLA:', txt); } };

/* ---------- 1. perfiles torneados ---------- */
for (const [tipo, hacer] of Object.entries(PERFILES)) for (const [r, a, g] of [[3.5, 9.5, 0.18], [2.6, 6, 0.18], [1.6, 12, 0.12], [5, 14, 0.25]]) {
  const p = hacer(r, a, g, 0.35), que = `${tipo} de ${r}×${a}`;
  ok(p[0][0] === 0 && p[p.length - 1][0] === 0, `${que}: parte y termina en el eje (cerrado, sin hoyo en el fondo)`);
  ok(p.every(([x, y]) => x >= 0 && y >= 0 && Number.isFinite(x + y)), `${que}: sin radios ni alturas negativas`);
  ok(Math.max(...p.map(([, y]) => y)) <= a + 0.05, `${que}: no pasa de su alto`);
  const geo = new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 40), tri = geo.index.count / 3;
  ok(tri <= 2000, `${que}: ${tri} triángulos (tope 2.000)`);
  geo.dispose();
}

/* ---------- 2. azar con semilla ---------- */
const serie = (s) => { const f = azar(s); return Array.from({ length: 200 }, f); };
const a1 = serie(41), a2 = serie(41), b1 = serie(42);
ok(a1.join() === a2.join(), 'la misma semilla da la misma serie');
ok(a1.join() !== b1.join(), 'otra semilla da otra serie');
ok(a1.every((x) => x >= 0 && x < 1) && Math.abs(a1.reduce((s, x) => s + x, 0) / 200 - 0.5) < 0.08, 'la serie va de 0 a 1, repartida');

/* ---------- 3. luz de una cara, como la calcula three.js (luces físicas, ajuste de tono ACES) ---------- */
const c3 = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const SOL = [9, 15, 7], RELLENO = [-10, 4, 0], CAMARA = [0, 0.42, 0.91]; // direcciones de src/luz.js y una cámara de frente, algo elevada
const uni = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const esc = (a, b) => Math.max(0, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
const AMBIENTE = 0.55; // lo que da el ambiente entero a una cara, medido en la app sobre la tabla periódica
function luzEn(cara, luz) {
  const E = [0, 0, 0], sumar = ([f, tono], k) => c3(tono).forEach((v, i) => { E[i] += v * f * k; });
  sumar(luz.sol, esc(cara, uni(SOL))); sumar(luz.relleno, esc(cara, uni(RELLENO))); sumar(luz.frontal, esc(cara, uni(CAMARA)));
  const w = cara[1] * 0.5 + 0.5, cielo = c3(luz.cielo[1]), suelo = c3(luz.suelo);
  for (let i = 0; i < 3; i++) E[i] = (E[i] + luz.cielo[0] * (suelo[i] + (cielo[i] - suelo[i]) * w)) / Math.PI + AMBIENTE * luz.ambiente;
  return E;
}
function aces(v) { // ACESFilmicToneMapping de three.js con exposición 1
  const mul = (m, x) => [0, 1, 2].map((i) => m[i][0] * x[0] + m[i][1] * x[1] + m[i][2] * x[2]);
  let c = mul([[0.59719, 0.35458, 0.04823], [0.076, 0.90834, 0.01566], [0.0284, 0.13383, 0.83777]], v.map((x) => x / 0.6));
  c = c.map((x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081));
  return mul([[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]], c).map((x) => Math.min(1, Math.max(0, x)));
}
const Y = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const contraste = (a, b) => { const x = Y(a), y = Y(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const pant = (c) => { const v = Y(c); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); };
const TECHO = [0, 1, 0], FRENTE = [0, 0, 1], COSTADO = [-1, 0, 0];
const ver = (tono, cara, luz) => { const E = luzEn(cara, luz); return aces(c3(tono).map((v, i) => v * E[i])); };
const f1 = (x) => x.toFixed(1).replace('.', ',');

for (const t of TEMAS) {
  const T = TEMA3D[t.id], fondo = c3(T.fondo), orilla = c3(T.orilla.tono);
  ok(T.luz && T.orilla && T.polvo > 0, `${t.nombre}: trae luz, orilla y polvo`);
  // silueta: el cuerpo (promedio entre techo y frente) o su orilla
  let peor = [99, ''];
  for (const [nombre, [tono]] of Object.entries(MATERIAL)) {
    const cuerpo = ver(tono, TECHO, T.luz).map((v, i) => (v + ver(tono, FRENTE, T.luz)[i]) / 2);
    const borde = cuerpo.map((v, i) => v + (orilla[i] - v) * T.orilla.objetos);
    const mejor = Math.max(contraste(cuerpo, fondo), contraste(borde, fondo));
    if (nombre === 'cristal' || nombre === 'costra') { // siempre sobre una base
      for (const base of ['madera', 'tierra']) { const k = contraste(cuerpo, ver(MATERIAL[base][0], TECHO, T.luz)); ok(k >= 1.15, `${t.nombre}: ${nombre} se distingue de ${base} (${f1(k)})`); }
    } else { ok(mejor >= 3, `${t.nombre}: ${nombre} se distingue del fondo (${f1(mejor)} a 1, pide 3)`); if (mejor < peor[0]) peor = [mejor, nombre]; }
  }
  // el carbono de los átomos en las paletas oscuras: con su orilla suave
  if (T.oscuro) { const c = ver('#3A3F47', FRENTE, T.luz), b = c.map((v, i) => v + (orilla[i] - v) * T.orilla.atomos); ok(contraste(b, fondo) >= 2, `${t.nombre}: el borde del carbono se separa del fondo (${f1(contraste(b, fondo))})`); }
  else ok(T.orilla.atomos === 0, `${t.nombre}: los átomos van sin orilla (su color no se toca)`);
  // volumen: techo, frente y costado de una caja con tonos distintos, y un techo blanco que no se quema
  const [te, fr, co] = [TECHO, FRENTE, COSTADO].map((c) => pant(ver('#C9A27A', c, T.luz)));
  ok(te - fr >= 8 && te - co >= 30, `${t.nombre}: techo ${f1(te)}, frente ${f1(fr)}, costado ${f1(co)}`);
  ok(pant(ver('#FFFFFF', TECHO, T.luz)) <= 250, `${t.nombre}: un techo blanco no se quema (${f1(pant(ver('#FFFFFF', TECHO, T.luz)))})`);
  console.log(`${t.nombre.padEnd(18)} silueta más baja ${f1(peor[0])} (${peor[1]}) · techo ${f1(te)} · frente ${f1(fr)} · costado ${f1(co)}`);
}

/* ---------- 4. la orilla en el programa de dibujo ---------- */
const fuente = THREE.ShaderLib.standard.fragmentShader;
const armar = (m) => { const sh = { uniforms: {}, fragmentShader: fuente, vertexShader: '' }; m.onBeforeCompile(sh); return sh; };
const obj = new THREE.MeshStandardMaterial(acabado('madera')), ato = deAtomo(new THREE.MeshStandardMaterial()), nada = sinOrilla(new THREE.MeshStandardMaterial()), fis = new THREE.MeshPhysicalMaterial();
ponerOrilla(TEMA3D.noche.orilla);
const [sO, sA, sN] = [obj, ato, nada].map(armar);
ok(sO.fragmentShader.includes('uOrillaF') && sO.fragmentShader.indexOf('ceja') < sO.fragmentShader.indexOf('#include <colorspace_fragment>'), 'la orilla se mezcla antes de pasar al color de la pantalla');
ok(sO.fragmentShader.includes('fwidth(normal)'), 'solo en lo curvo: las caras planas no se tiñen');
ok(fuente.includes('totalEmissiveRadiance') && fuente.includes('vViewPosition'), 'three.js conserva los nombres que usa la cuenta');
ok(sO.uniforms.uOrillaF.value === 0.5 && sA.uniforms.uOrillaF.value === 0.35 && sN.uniforms.uOrillaF.value === 0, 'cada uno con su fuerza: objetos, átomos y ninguno');
ponerOrilla(TEMA3D.claro.orilla);
ok(sO.uniforms.uOrillaF.value === 0.6 && sA.uniforms.uOrillaF.value === 0, 'al cambiar de paleta cambia en todos a la vez');
ok(new Set([obj, ato, nada, fis].map((m) => m.customProgramCacheKey())).size === 1, 'todos comparten el mismo programa');
ok(armar(ato.clone()).uniforms.uOrillaF === sA.uniforms.uOrillaF, 'la copia de un átomo sigue siendo de átomo');
// familias con programa propio: 8 como máximo en toda la app (se guardan para siempre)
const RAIZ = new URL('../../src/', import.meta.url), propias = new Set();
for (const f of readdirSync(RAIZ, { recursive: true })) if (String(f).endsWith('.js')) for (const m of readFileSync(new URL(String(f).replaceAll('\\', '/'), RAIZ), 'utf8').matchAll(/(?:customProgramCacheKey|const clave\w*) = \(\) => ('[^']+');/g)) propias.add(m[1]);
ok(propias.size >= 3 && propias.size <= 8, `familias de material con programa propio: ${propias.size} (tope 8)`);

/* ---------- 5. el paisaje compartido ---------- */
// [figura, tope en computador, tope en celular, ¿se apoya en y = 0?]
const FIGURAS = {
  arbol: [(f) => F.arbol({}, f), 1300, 600, true], pino: [(f) => F.arbol({ tipo: 'pino' }, f), 700, 350, true],
  planta: [(f) => F.planta({}, f), 800, 450, true], hongos: [(f) => F.hongos({}, f), 1300, 800, true], rocas: [(f) => F.rocas({}, f), 900, 400, false],
  nube: [(f) => F.nube({}, f), 1300, 750, true], fabrica: [(f) => F.fabrica({}, f), 900, 700, true], edificio: [() => F.edificio(), 600, 600, true],
  auto: [(f) => F.auto({}, f), 2400, 1400, true], camion: [(f) => F.camion({}, f), 2600, 1600, true], vaca: [(f) => F.vaca(f), 6000, 3000, true],
  // los ciclos de la materia, que se miran de cerca (1.4.1)
  arbolFrondoso: [(f) => F.arbol({ frondoso: true }, f), 2600, 950, false], troncoCaido: [(f) => F.troncoCaido(f), 1700, 950, false], mata: [() => F.mata(), 40, 40, false], brote: [() => F.brote(), 460, 460, false], flor: [() => F.flor(), 70, 70, true], arbusto: [() => F.arbusto(), 260, 260, true], piedraSuelta: [() => F.piedraSuelta(), 80, 80, false],
  terreno: [(f) => F.terreno({ ancho: 30, fondo: 16, relieve: (x, z) => 0.2 * Math.sin(x) * Math.cos(z), trama: () => true }, f), 5800, 1900, false],
  cordillera: [(f) => F.cordillera({}, f), 3100, 1200, false],
  // el altiplano de la maqueta del litio (src/altiplano.js)
  volcan: [(f) => Z.volcan({}, f), 2400, 640, false], cerros: [(f) => Z.cerros({}, f), 3500, 720, false], acopio: [(f) => Z.acopio({}, f), 260, 100, false], caseta: [(f) => Z.caseta(f), 320, 280, true],
  bomba: [(f) => Z.bomba(f), 190, 120, true], paneles: [() => Z.paneles(), 400, 400, true], manga: [(f) => Z.manga(f), 290, 170, false], senal: [() => Z.senal(), 170, 170, true], pasarela: [(f) => Z.pasarela({}, f), 250, 180, false],
};
const datos = (g) => ['position', 'normal', 'color'].map((k) => Array.from(g.attributes[k].array));
const hsl = {}, col = new THREE.Color();
// la más viva de un color de vértice (los casi blancos no cuentan: ahí la cuenta de la saturación no dice nada)
const viveza = (C) => { let m = 0; for (let i = 0; i < C.length; i += 3) { col.setRGB(C[i], C[i + 1], C[i + 2]).getHSL(hsl, THREE.SRGBColorSpace); if (hsl.l < 0.9 && hsl.l > 0.12) m = Math.max(m, hsl.s); } return m; };
for (const [nombre, [hacer, pc, cel, apoyada]] of Object.entries(FIGURAS)) {
  const [g, chica, otra] = [hacer(true), hacer(false), hacer(true)], [P, N, C] = datos(g);
  ok(F.triangulos(g) <= pc && F.triangulos(chica) <= cel, `${nombre}: ${F.triangulos(g)} triángulos y ${F.triangulos(chica)} en celular (topes ${pc} y ${cel})`);
  ok([...P, ...N, ...C].every(Number.isFinite), `${nombre}: sin números rotos`);
  let larga = 0; for (let i = 0; i < N.length; i += 3) larga = Math.max(larga, Math.abs(Math.hypot(N[i], N[i + 1], N[i + 2]) - 1));
  ok(larga < 0.02, `${nombre}: cada punto sabe hacia dónde mira`);
  ok(Math.max(...(g.index ? g.index.array : [0])) < P.length / 3, `${nombre}: los triángulos usan puntos que existen`);
  ok(datos(otra).every((a, i) => a.join() === [P, N, C][i].join()), `${nombre}: sale siempre igual`);
  if (apoyada) for (const f of [g, chica]) { f.computeBoundingBox(); ok(Math.abs(f.boundingBox.min.y) <= 0.03, `${nombre}: queda apoyada (${f.boundingBox.min.y.toFixed(3)})`); }
  ok(viveza(C) <= 0.46, `${nombre}: color apagado de decorado (${Math.round(viveza(C) * 100)} %, tope 45)`);
}
// la vaca: una sola piel sin hoyos, con las manchas recortadas por su borde, y tres poses que no la rompen
{
  const cubo = (x, y, z) => Math.hypot(x, y, z) - 1, esfera = piel(cubo, { min: [-1.3, -1.3, -1.3], max: [1.3, 1.3, 1.3], celda: 0.2 }), P = esfera.attributes.position, lados = new Map();
  ok(Array.from({ length: P.count }, (_, i) => Math.hypot(P.getX(i), P.getY(i), P.getZ(i))).every((r) => Math.abs(r - 1) < 0.005), 'la piel queda justo en la superficie del cuerpo');
  const cerrada = (g) => { lados.clear(); const Q = g.attributes.position, id = (i) => [Q.getX(i), Q.getY(i), Q.getZ(i)].map((x) => Math.round(x * 5000)).join(); for (let t = 0; t < g.index.count; t += 3) { const v = [0, 1, 2].map((k) => id(g.index.getX(t + k))); if (new Set(v).size < 3) continue; v.forEach((a, k) => { const s = `${a}>${v[(k + 1) % 3]}`; lados.set(s, (lados.get(s) || 0) + 1); }); } return [...lados.keys()].every((k) => lados.has(k.split('>').reverse().join('>'))); };
  ok(cerrada(esfera), 'la piel no tiene hoyos y mira hacia afuera');
  const pintada = pintar(esfera, '#FFFFFF', [{ tono: '#000000', f: (x) => x - 0.31 }]), C = pintada.attributes.color, R = pintada.attributes.position;
  ok(cerrada(pintada), 'al recortar una mancha la piel sigue entera');
  ok(Array.from({ length: C.count }, (_, i) => [C.getX(i), R.getX(i)]).every(([c, x]) => (c === 0 ? x > 0.307 : c === 1 && x < 0.313)), 'la mancha termina justo en su borde, sin colores a medias');
  for (const f of [true, false]) {
    const g = F.vaca(f, true), M = g.morphAttributes, B = g.attributes.position; let bajo = 9, corrido = 0;
    ok(M.position.length === 3 && M.normal.length === 3 && [...M.position, ...M.normal].every((a) => a.count === B.count && Array.from(a.array).every(Number.isFinite)), 'la vaca trae sus tres poses completas');
    for (let i = 0; i < B.count; i++) { bajo = Math.min(bajo, B.getY(i) + M.position[1].getY(i)); if (B.getY(i) < 0.45) corrido = Math.max(corrido, ...[0, 1, 2].map((k) => Math.hypot(M.position[k].getX(i), M.position[k].getY(i), M.position[k].getZ(i)))); }
    ok(bajo > -0.01 && corrido < 0.01, `al pastar, las patas quedan firmes y nada se hunde (${bajo.toFixed(3)}, ${corrido.toFixed(3)})`);
  }
}
ok(datos(F.rocas({ semilla: 1 }))[0].join() !== datos(F.rocas({ semilla: 2 }))[0].join(), 'otra semilla, otras rocas');
// el terreno es un sólido cerrado: cada arista la comparten justo dos triángulos
for (const op of [{ ancho: 30, fondo: 16, xs: [-3, 2.5], zs: [1.2], relieve: (x, z) => 0.3 * Math.sin(x * 0.7 + z) }, { ancho: 8, fondo: 4, radio: 0.5, capas: [[-0.5, F.TONO.tierra], [-1, F.TONO.roca], [-1.6, F.TONO.roca]] }]) for (const fino of [true, false]) {
  const g = F.terreno(op, fino), P = g.attributes.position, id = new Map(), lados = new Map(), de = (i) => { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((x) => Math.round(x * 2000)).join(); if (!id.has(k)) id.set(k, id.size); return id.get(k); };
  for (let t = 0; t < g.index.count; t += 3) { const v = [0, 1, 2].map((k) => de(g.index.getX(t + k))); if (new Set(v).size < 3) continue; v.forEach((a, k) => { const b = v[(k + 1) % 3], s = `${a}>${b}`; lados.set(s, (lados.get(s) || 0) + 1); }); }
  const sueltos = [...lados].filter(([k, n]) => n !== 1 || !lados.has(k.split('>').reverse().join('>'))).length;
  ok(sueltos === 0, `terreno de ${op.ancho}×${op.fondo}: cerrado y con todas las caras hacia afuera (${sueltos} aristas sueltas)`);
}
// el agua: 1 en la orilla y 0 adentro, y siempre horizontal
for (const forma of [{ ancho: 4, fondo: 3 }, { contorno: (a) => 2 + 0.3 * Math.sin(3 * a) }]) {
  const g = F.superficieAgua(forma, true), o = Array.from(g.attributes.aOrilla.array), b = g.attributes.position;
  ok(o.includes(1) && o.includes(0) && o.every((x) => x === 0 || x === 1), 'el agua sabe dónde está su orilla');
  ok(Array.from({ length: b.count }, (_, i) => b.getY(i)).every((y) => y === 0) && F.triangulos(g) <= 1000, `agua plana, con ${F.triangulos(g)} triángulos`);
}
// personas (src/personas.js): hombre y mujer, con polera o chaqueta; los brazos nacen en el hombro
const cajaGeo = (g) => { g.computeBoundingBox(); return g.boundingBox; };
for (const quien of ['hombre', 'mujer']) for (const prenda of ['polera', 'chaqueta']) for (const f of [true, false]) {
  const p = H.persona({ quien, prenda }, f), n = `${quien} con ${prenda}${f ? '' : ' (celular)'}`, G = [p.cuerpo, p.brazoI, p.brazoD], t = G.reduce((k, g) => k + F.triangulos(g), 0), c = cajaGeo(p.cuerpo), b = cajaGeo(p.brazoD);
  ok(t <= (f ? 7400 : 3000), `${n}: ${t} triángulos`);
  ok(G.every((g) => datos(g).flat().every(Number.isFinite)), `${n}: sin números rotos`);
  ok(Math.abs(c.min.y) < 0.01 && Math.abs(c.max.y - 1.8) < 0.05, `${n}: de 1,8, va de ${c.min.y.toFixed(2)} a ${c.max.y.toFixed(2)}`);
  ok(b.max.y < 0.12 && b.min.y < -0.6, `${n}: el brazo cuelga del hombro`);
  // lo que se señala en Elementos traza está en el mismo lugar en los dos: boca, cuello y pecho por delante, y el antebrazo del brazo que cuelga
  const quieta = new THREE.Mesh(H.personaQuieta({ quien, prenda }, f), new THREE.MeshBasicMaterial()), toca = (x, y) => new THREE.Raycaster(new THREE.Vector3(x, y, 3), new THREE.Vector3(0, 0, -1)).intersectObject(quieta).length > 0, M = H.MARCAS;
  ok([M.boca, M.cuello, M.pecho].every((y) => toca(0, y)) && [-0.02, 0, 0.02, 0.04].some((d) => toca(M.antebrazo[0] + d, M.antebrazo[1])), `${n}: las marcas del cuerpo caen sobre la figura`);
}
ok(datos(H.persona({ quien: 'mujer' }).cuerpo)[0].join() !== datos(H.persona({ quien: 'hombre' }).cuerpo)[0].join(), 'el hombre y la mujer son figuras distintas');
// en las 6 paletas, la piel y cada prenda se separan del fondo (cuerpo u orilla, 3 a 1), y la ropa se distingue de lo que tiene al lado
for (const t of TEMAS) {
  const T = TEMA3D[t.id], fondo = c3(T.fondo), orilla = c3(T.orilla.tono), color = (tono) => ver(tono, TECHO, T.luz).map((v, i) => (v + ver(tono, FRENTE, T.luz)[i]) / 2);
  for (const [quien, traje] of Object.entries(H.TRAJES)) {
    for (const k of ['ropa', 'abajo', 'piel', 'pelo', 'zapato']) { const c = color(traje[k]), m = Math.max(contraste(c, fondo), contraste(c.map((v, i) => v + (orilla[i] - v) * T.orilla.objetos), fondo)); ok(m >= 3, `${t.nombre}: ${k} de ${quien} se distingue del fondo (${f1(m)} a 1, pide 3)`); }
    for (const [x, y] of [['ropa', 'piel'], ['ropa', 'abajo'], ['piel', 'pelo'], ['piel', 'abajo']]) { const k = contraste(color(traje[x]), color(traje[y])); ok(k >= 1.25, `${t.nombre}: ${quien}, ${x} se distingue de ${y} (${f1(k)} a 1)`); }
  }
}
ok(!/e5484d/i.test(readFileSync(new URL('personas.js', RAIZ), 'utf8')), 'el rojo del calor (#E5484D) no se usa en la ropa');
ok(F.triangulos(F.sol({}, true)) <= 1200 && F.triangulos(F.sol({}, false)) <= 600, 'el Sol no pasa su tope');
for (const f of ['paisaje.js', 'altiplano.js']) ok(!/e5484d/i.test(readFileSync(new URL(f, RAIZ), 'utf8')), `${f}: el rojo del calor (#E5484D) no se usa en el decorado`);

/* ---------- 6. lo que arma cada escena con esas figuras ---------- */
{
  const K = F.crearPaisaje({ ambiente: { t: 0 } }), velo = K.velo({ ancho: 4, alto: 2, planos: [-1, 0, 1], opacidad: 0.3 });
  const C = velo.geometry.attributes.color, alfa = Array.from({ length: C.count }, (_, i) => C.getW(i)), ray = new THREE.Raycaster(new THREE.Vector3(0, 1, 9), new THREE.Vector3(0, 0, -1));
  ok(velo.userData.decorado === true && ray.intersectObject(velo).length === 0, 'el velo es decorado y no se puede tocar');
  ok(C.itemSize === 4 && Math.min(...alfa) === 0 && Math.max(...alfa) <= 1 / 3 + 1e-6, 'el velo se desvanece en los bordes y sus planos se reparten la opacidad');
  let sueltas = 0; [velo.geometry, velo.material].forEach((x) => x.addEventListener('dispose', () => { sueltas++; })); K.dispose();
  ok(sueltas === 2, 'al salir, el paisaje suelta todo lo suyo');
  // copias: siguen a su objeto, las escondidas miden cero y solo se avisa cuando algo cambió
  const padre = new THREE.Group(), c = copias((x) => x, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 3, padre), obj = [0, 1, 2].map((i) => { const o = new THREE.Object3D(); o.position.set(i, 2 * i, 0); return o; }), m = new THREE.Matrix4(), v = c.malla.instanceMatrix;
  obj[2].visible = false; c.seguir(obj); c.malla.getMatrixAt(1, m);
  ok(m.elements[12] === 1 && m.elements[13] === 2 && c.malla.count === 2, 'las copias siguen a su objeto y no se dibujan las escondidas');
  const antes = v.version; c.seguir(obj); ok(v.version === antes, 'si nada se movió, no se avisa a la tarjeta de video'); obj[0].position.x = 5; c.seguir(obj); ok(v.version === antes + 1, 'si algo se movió, se avisa una vez');
  // una molécula en una sola forma: respeta lo escondido (el carbono del viajero) y el lugar de cada pieza
  const mol = new THREE.Group(); [0, 3].forEach((x, i) => { const a = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: i ? '#ff0000' : '#00ff00' })); a.position.x = x; a.visible = i === 1; mol.add(a); });
  const una = enUna(mol); una.computeBoundingBox();
  ok(una.boundingBox.min.x === 2.5 && F.triangulos(una) === 12 && una.attributes.color.getX(0) === 1, 'el modelo fundido conserva lugar y color, y no incluye lo escondido');
  // la versión sencilla (45 CO₂ chicos en una caja de aire) mide lo mismo con la mitad de las caras o menos
  const bola = new THREE.Group(); bola.add(new THREE.Mesh(GEO.esfera, new THREE.MeshBasicMaterial({ color: '#00ff00' })));
  const [fina, simple] = [enUna(bola), enUna(bola, true)]; fina.computeBoundingBox(); simple.computeBoundingBox();
  ok(F.triangulos(simple) <= F.triangulos(fina) / 2 && Math.abs(simple.boundingBox.max.y - fina.boundingBox.max.y) < 1e-6, 'el modelo sencillo conserva el tamaño con la mitad de las caras');
  // de cerca se cambia por una más fina, que sigue sabiendo dónde está cada átomo (si no, los choques se quedaban sin datos y la sección se caía)
  const cerca = formaLisa(simple, 400);
  ok(cerca !== simple && simple.userData.bolas.length === 1 && cerca.userData.bolas === simple.userData.bolas, 'la forma fina de una molécula conserva sus átomos para los choques');
}

/* ---------- 6b. La Tierra y los seres vivos: los tres trozos y las cifras de las barras ---------- */
for (const f of [true, false]) {
  const K = F.crearPaisaje({ ambiente: { t: 0 } }), c = new THREE.Group(); c.add(new THREE.Mesh(G.corteza(f), new THREE.MeshBasicMaterial()));
  for (const [n, o, pc, cel] of [['corteza', c, 8500, 2400], ['agua', G.mar(K, f).g, 9400, 4100], ['aire', G.cielo(K, f).g, 10900, 5500]]) {
    let t = 0, malas = 0; o.traverse((q) => { if (q.isMesh) { t += F.triangulos(q.geometry); if (q.geometry.attributes.position.array.some((x) => !Number.isFinite(x))) malas++; } }); const b = new THREE.Box3().setFromObject(o), m = b.getSize(new THREE.Vector3());
    ok(t <= (f ? pc : cel) && !malas, `${n}${f ? '' : ' (celular)'}: ${Math.round(t)} triángulos, sin números rotos`);
    ok(Math.abs(b.min.y) < 0.06 && m.x < G.ANCHO + 0.25 && m.z < G.FONDO + 0.25 && m.y > G.ALTO - 0.3 && m.y < G.ALTO + 0.3, `${n}: mide lo mismo que los otros (${m.x.toFixed(2)} × ${m.z.toFixed(2)} × ${m.y.toFixed(2)})`);
  }
  K.dispose();
}
{
  const V = [0, 0.04, 0.3, 1.5, 3, 5.2], alto = 0.6, anchos = [1.1, 1.1]; let pisa = 0, tapa = 0;
  for (const a of V) for (const b of V) for (const juntas of [false, true]) {
    const { y, dx } = lugarCifras([a, b], { alto, anchos, juntas });
    if (Math.abs(y[0] - y[1]) < alto - 1e-6 && dx[1] - dx[0] < 1.1 - 1e-6) pisa++;
    if (y[0] - alto / 2 < -2.5 + a - 1e-6 || y[1] - alto / 2 < -2.5 + b - 1e-6) tapa++;
  }
  ok(!pisa && !tapa, `las cifras de una pareja no se pisan ni tapan su barra (${pisa} y ${tapa} de ${V.length ** 2 * 2})`);
  // en un celular vertical las cifras se agrandan: con todas las parejas juntas, ninguna alcanza a la de al lado
  for (const lugar of ['corteza', 'oceano', 'aire']) for (const [alto, letra] of [[0.8, 0.42], [0.95, 0.5]]) {
    const P = ELEMENTOS_BARRA.map((el, i) => { const v = [valorBarra('cuerpo', el), valorBarra(lugar, el)]; return { x: i * 2.2, altos: v.map((q) => alturaBarra(q) * 1.75), anchos: v.map((q) => cifraPct(q).length * letra * 0.8) }; });
    const c = lugaresCifras(P, { alto, juntas: true }).flatMap((l, n) => [0, 1].map((i) => ({ de: `${ELEMENTOS_BARRA[n]} ${cifraPct(valorBarra(i ? lugar : 'cuerpo', ELEMENTOS_BARRA[n]))}`, x: P[n].x + l.dx[i] - P[n].anchos[i] / 2, y: l.y[i] - alto / 2, w: P[n].anchos[i], h: alto })));
    const malas = c.flatMap((p, i) => c.slice(i + 1).filter((q) => chocan(p, q, 0.12)).map((q) => `${p.de} con ${q.de}`));
    ok(!malas.length, `${lugar} en celular vertical (letra de ${alto}): ninguna cifra tapa a otra${malas.length ? ': ' + malas.join(', ') : ''}`);
  }
  // de lado (computador, sala y Modo docente, con la letra cada vez más grande): ninguna tapa a otra y ninguna queda lejos de su barra
  for (const lugar of ['corteza', 'oceano', 'aire']) for (const alto of [0.39, 0.55, 0.705, 0.8]) {
    const P = ELEMENTOS_BARRA.map((el, i) => { const v = [valorBarra('cuerpo', el), valorBarra(lugar, el)]; return { x: i * 2.2, altos: v.map(alturaBarra), anchos: v.map((q) => alto * (0.62 + 0.3 * cifraPct(q).length)) }; });
    const c = lugaresCifras(P, { alto }).flatMap((l, n) => [0, 1].map((i) => ({ de: `${ELEMENTOS_BARRA[n]} ${cifraPct(valorBarra(i ? lugar : 'cuerpo', ELEMENTOS_BARRA[n]))}`, sobra: l.y[i] - alto / 2 + 2.5 - P[n].altos[i], x: P[n].x + l.dx[i] - P[n].anchos[i] / 2, y: l.y[i] - alto / 2, w: P[n].anchos[i], h: alto })));
    const malas = c.flatMap((p, i) => c.slice(i + 1).filter((q) => chocan(p, q, 0.12)).map((q) => `${p.de} con ${q.de}`)), lejos = Math.max(...c.map((p) => p.sobra)) / alto;
    ok(!malas.length && c.every((p) => p.sobra > 0.07) && lejos < 2.2, `${lugar} de lado (letra de ${alto}): ninguna cifra tapa a otra y la que más sube queda a ${lejos.toFixed(1)} renglones de su barra${malas.length ? ': ' + malas.join(', ') : ''}`);
  }
  ok(Math.abs(alturaBarra(80) - 80 * alturaBarra(1)) < 1e-9 && cifraPct(0) === '0 %' && cifraPct(0.02) === '<0,1 %' && cifraPct(9.5) === '9,5 %' && cifraPct(65) === '65 %', 'el alto de una barra es proporcional a su porcentaje y su cifra se escribe con coma');
}

/* ---------- 6c. Recursos de Chile: el anillo que marca el paso no toca ni el mapa ni la pieza ---------- */
for (const [n, S] of Object.entries(Q.REPARTO)) {
  const R = Q.ANILLO * S.k, g = Q.GRUESO * S.k, z0 = Q.FRENTE * S.k - g, p = Q.PORTE[1] * S.k, libre = Math.min(...S.x.map((x) => Math.max(x - R - g - Q.PLANCHA.x1, Q.PLANCHA.y0 - (S.y + R + g))));
  ok(libre > 0.2 && z0 > 0.25, `recursos (${n}): el anillo queda fuera de la plancha del mapa (${libre.toFixed(2)}) y por delante de sus regiones (${z0.toFixed(2)})`);
  const dy = Q.APOYO.y * p, dentro = Math.sqrt((R - g) ** 2 - dy ** 2), apoyo = Math.sqrt(Math.max(0, (Q.APOYO.radio * p) ** 2 - z0 ** 2));
  ok(dentro > apoyo, `recursos (${n}): el apoyo de la pieza no cruza el anillo (${apoyo.toFixed(2)} < ${dentro.toFixed(2)})`);
  ok(S.x.slice(1).every((x, i) => x - S.x[i] > 2 * (R + g)), `recursos (${n}): un anillo no toca la pieza de al lado`);
}

/* ---------- 6d. lo que se siembra por montones no trae triángulos vacíos, y se ve igual ---------- */
{
  const areas = (g) => { const P = g.attributes.position, I = g.index, [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()), L = []; for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)); b.fromBufferAttribute(P, I.getX(i + 1)).sub(a); c.fromBufferAttribute(P, I.getX(i + 2)).sub(a); L.push(b.cross(c).length() / 2); } return L; };
  const suma = (L) => L.reduce((t, x) => t + x, 0);
  for (const [n, g, menos] of [['pasto', F.mata(), 15], ['juncos', F.mata(7, 4), 21], ['flor', F.flor(), 3], ['poroto', F.brote(), 1], ['piedra', F.piedraSuelta(), 0], ['arbusto', F.arbusto(), 0], ['pino', F.arbol({ tipo: 'pino' }, false), 0]]) {
    const antes = areas(g), t0 = F.triangulos(g), despues = areas(F.sinVacios(g)), t1 = F.triangulos(g);
    ok(t0 - t1 >= menos && Math.min(...despues) > 5e-8 && Math.abs(suma(antes) - suma(despues)) < 1e-6, `${n}: de ${t0} a ${t1} triángulos, con la misma superficie`);
  }
}

/* ---------- 7. los instrumentos del laboratorio ---------- */
const triObj = (o) => { let t = 0; o.traverseVisible((q) => { if (q.isMesh) t += F.triangulos(q.geometry) * (q.isInstancedMesh ? q.count : 1); }); return t; };
const cuantas = (o) => { let c = 0; o.traverseVisible((q) => { if (q.isMesh) c++; }); return c; };
// un «dueño» como el taller de una escena: anota lo que se guarda y cuenta lo que se suelta
const dueno = () => { const des = new Set(), t = { raiz: new THREE.Group(), guardar(x) { des.add(x); return x; }, sueltas: 0, des }; return t; };
const enCaja = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };
// los de 0,45 a 3 de radio (la probeta se usa solo a tamaño real): ningún envase puede cerrarse sobre sí mismo ni tener la pared de adentro por fuera
for (const [tipo, hacer] of Object.entries(PERFILES)) if (tipo !== 'probeta') for (const [r, a] of [[0.45, 1.25], [0.75, 2.2], [1.45, 2.8], [3, 5]]) {
  const g = Math.min(0.18, r * 0.055), f = Math.min(a * 0.06, r * 0.11), p = hacer(r, a, g, f), dentro = pared(p), que = `${tipo} chico de ${r}×${a}`;
  ok(p[0][0] === 0 && p[p.length - 1][0] === 0 && p.every(([x, y]) => x >= 0 && y >= 0), `${que}: cerrado y sin radios negativos`);
  ok(dentro[0][0] === 0 && dentro.every(([, y], i) => !i || y >= dentro[i - 1][1]), `${que}: la pared de adentro sube del fondo a la boca`);
  const fuera = p.slice(0, p.length - dentro.length), radioEn = (L0, y) => { for (let i = 1; i < L0.length; i++) if (y <= L0[i][1] && L0[i][1] > L0[i - 1][1]) { const k = (y - L0[i - 1][1]) / (L0[i][1] - L0[i - 1][1]); return L0[i - 1][0] + (L0[i][0] - L0[i - 1][0]) * k; } return L0[L0.length - 1][0]; };
  ok([0.2, 0.4, 0.55, 0.66, 0.78, 0.9].every((k) => radioEn(dentro, a * k) < radioEn(fuera, a * k)), `${que}: el vidrio tiene grosor en todo el alto`);
  // el líquido: no se sale, marca justo la altura pedida y trepa por el vidrio (menisco hacia abajo)
  const geo = L.geoLiquido(dentro, 24), P = geo.attributes.position, radio = geo.userData.radio;
  for (const h of [f + 0.1 * Math.min(1, r / 3.5), a * 0.3, a * 0.62, a * 0.9]) {
    geo.userData.nivel(h); let sale = -1, centro = 0, borde = 0;
    for (let i = 0; i < P.count; i++) { const R = Math.hypot(P.getX(i), P.getZ(i)); sale = Math.max(sale, R - radio(P.getY(i))); if (R < 1e-6) centro = Math.max(centro, P.getY(i)); borde = Math.max(borde, P.getY(i)); }
    ok(sale < 0.012 * r && Math.abs(centro - Math.max(h, dentro[0][1] + 1e-3)) < 1e-5 && borde >= centro && borde - centro <= 0.151, `${que}: líquido a ${h.toFixed(2)} (sale ${sale.toFixed(4)}, centro ${centro.toFixed(3)}, borde ${borde.toFixed(3)})`);
  }
  ok(F.triangulos(geo) <= 1000 && Array.from(geo.attributes.normal.array).every(Number.isFinite), `${que}: líquido con ${F.triangulos(geo)} triángulos`);
}
// [cómo se arma, tope de triángulos, tope de dibujos, ¿se apoya en y = 0?]
const PIEZAS = {
  vaso: [(t) => L.vasoPrecipitado(t, { r: 0.92, alto: 2.2 }).g, 3000, 3, true], matraz: [(t) => L.erlenmeyer(t, { color: '#E8EEF4' }).g, 3500, 3, true],
  corcho: [(t) => L.corcho(t, 0.43, t.raiz), 500, 1, false], globo: [(t) => { const g = L.globoDeGoma(t, 0.43, t.raiz); g.medir(0.92, 0.98); return g.g; }, 2200, 2, false],
  tubo: [(t) => L.tuboEnsayo(t, { color: '#6FB4EC' }).g, 4000, 3, true], gradilla: [(t) => L.gradilla(t, [-3, 0, 3], 0.85), 1200, 1, true],
  botella: [(t) => L.envase(t, { forma: 'botella', contenido: { color: '#E6F0B8' } }).g, 3600, 5, true], frasco: [(t) => L.envase(t, { forma: 'frasco', contenido: { color: '#F4F4F0', solido: true } }).g, 3600, 5, true],
  botica: [(t) => L.envase(t, { forma: 'botica' }).g, 3600, 5, true], bidon: [(t) => L.envase(t, { forma: 'bidon', opaco: '#E9EDF3' }).g, 3600, 5, true],
  gota: [(t) => { const g = L.gota(t); g.poner(0.2, 3, 0); return g.malla; }, 400, 1, false], gotero: [(t) => L.gotero(t).g, 3000, 4, true], bureta: [(t) => L.bureta(t).g, 3500, 5, true],
  soporte: [(t) => L.soporte(t, 5, [[3, 1.5], [4, 1.5]]), 1300, 1, true], embudo: [(t) => L.embudo(t).g, 1500, 3, true],
  mechero: [(t) => L.mechero(t).g, 2600, 4, true], tripode: [(t) => L.tripode(t).g, 1500, 2, true], tripodeSolo: [(t) => L.tripode(t, { rejilla: false }).g, 700, 1, true],
  balanza: [(t) => L.balanzaDigital(t).g, 1500, 3, true], balanzaChica: [(t) => L.balanzaDigital(t, { ancho: 2.6, alto: 0.5, hondo: 1.5, cuadrado: [2.3, 0.14, 1.35] }).g, 1500, 3, true],
  termometro: [(t) => L.termometro(t).g, 1500, 4, true], ampolleta: [(t) => L.ampolleta(t).g, 3400, 3, true], lupa: [(t) => L.lupa(t).g, 1600, 4, false],
  cubos: [(t) => { const c = L.cristales(t, { tipo: 'cubo', n: 60 }); c.poner((i) => [i, 0, 0, 0.1]); return c.malla; }, 800, 1, false], prismas: [(t) => { const c = L.cristales(t, { tipo: 'prisma', n: 60, color: '#2F6FD0' }); c.poner((i) => [i, 0, 0, 0.1]); return c.malla; }, 1300, 1, false],
  granos: [(t) => { const c = L.cristales(t, { tipo: 'grano', n: 60 }); c.poner((i) => [i, 0, 0, 0.1]); return c.malla; }, 1300, 1, false], trozos: [(t) => { const c = L.cristales(t, { tipo: 'trozo', n: 12 }); c.poner((i) => [i, 0, 0, 0.1]); return c.malla; }, 1000, 1, false],
  burbujas: [(t) => { const b = L.burbujas(t); b.poner(2, 0, 2); return b.malla; }, 8000, 1, false], velo: [(t) => { const v = L.velo(t); v.vivir(2, 1); return v.malla; }, 60, 1, false], humo: [(t) => { const v = L.humo(t); v.vivir(2, 1); return v.malla; }, 60, 1, false],
  mesa: [(t) => L.mesa(t, { ancho: 12, fondo: 3, apoyos: [[0, 0, 1], [3, 0, 1]] }).g, 400, 2, false],
  poste: [(t) => new THREE.Mesh(t.guardar(L.geoPoste(3)), t.guardar(new THREE.MeshStandardMaterial())), 700, 1, false],
  alambre: [(t) => { const g = new THREE.Group(); g.add(new THREE.Mesh(t.guardar(L.geoAlambre(L.codos([[0, 0, 0], [0, 2, 0], [3, 2, 0], [3, 0, 0]], 0.4))), t.guardar(new THREE.MeshStandardMaterial()))); return g; }, 1100, 1, false],
  pinza: [(t) => new THREE.Mesh(t.guardar(L.geoPinza()), t.guardar(new THREE.MeshStandardMaterial())), 450, 1, false], medidor: [(t) => L.medidorAguja(t).g, 1700, 4, false],
  fila: [(t) => { const f = L.fila(t, L.codos([[0, 0, 0], [0, 2, 0], [3, 2, 0]]), 12, t.guardar(new THREE.MeshStandardMaterial())); f.poner(0.3); return f.malla; }, 3400, 1, false],
  fuego: [(t) => L.fuegoEnCapas(t, ['#F08A24', '#F4C542', '#E0571F']).g, 1100, 3, false],
};
const revisarPiezas = () => { for (const [nombre, [hacer, tope, dibujos, apoyada]] of Object.entries(PIEZAS)) {
  const t = dueno(), o = hacer(t), n1 = triObj(o), c1 = cuantas(o), b = enCaja(o);
  ok(n1 > 0 && n1 <= tope && c1 <= dibujos, `${nombre}: ${n1} triángulos en ${c1} dibujos (topes ${tope} y ${dibujos})`);
  let roto = 0; const hechas = new Set(); o.traverse((q) => { if (q.isMesh) { if (!q.geometry.isBufferGeometry || !q.material.isMaterial) roto++; hechas.add(q.geometry); hechas.add(q.material); for (const k of ['position', 'normal']) if (!Array.from(q.geometry.attributes[k].array).every(Number.isFinite)) roto++; } });
  ok(!roto, `${nombre}: sin números rotos`);
  if (apoyada) ok(Math.abs(b.min.y) < 0.03, `${nombre}: queda apoyado (${b.min.y.toFixed(3)})`);
  // la cara de atrás del vidrio cuelga de la de adelante: su material se suelta con ella (conFondo)
  let sin = 0; for (const x of hechas) if (!t.des.has(x) && !x.userData.fondo && !(x.side === THREE.BackSide)) sin++;
  ok(!sin, `${nombre}: todo queda anotado para soltarlo al salir (${sin} sin anotar)`);
  // si la escena suelta lo suyo y lo pide de nuevo, no se usa algo ya soltado
  const viejas = new Set(t.des); t.des.forEach((x) => x.dispose()); t.des.clear(); const o2 = hacer(t); let repetidas = 0; o2.traverse((q) => { if (q.isMesh && (viejas.has(q.geometry) || viejas.has(q.material))) repetidas++; });
  ok(!repetidas, `${nombre}: después de salir se hace de nuevo`);
} };
revisarPiezas();
ok(!/e5484d/i.test(readFileSync(new URL('piezas.js', RAIZ), 'utf8')), 'el rojo del calor (#E5484D) no se usa en los instrumentos');
{ // la llama: cada color en su capa (el más oscuro, por fuera), se lee y se cambia como un material y apagada no se dibuja
  const f = L.fuegoEnCapas(dueno(), ['#F08A24', '#F4C542', '#5A1F0A'], { escala: 0.8 }), alto = (m) => { let h = 0; f.g.traverse((q) => { if (q.isMesh && q.material === m) h = q.scale.y; }); return h; };
  ok(f.mats.length === 3 && f.mats[1].color.getHexString() === 'f4c542' && f.mats[1].emissive.getHexString() === 'f4c542', 'la llama entrega sus materiales con color y brillo');
  ok(alto(f.mats[2]) > alto(f.mats[0]) && alto(f.mats[0]) > alto(f.mats[1]), 'el tono más oscuro va por fuera y el más claro es el cono de adentro');
  f.color(['#2458E6', '#4F8CFF', '#A9D4FF']); ok(f.mats[0].color.getHexString() === '2458e6' && f.mats[0].uniforms.uColor.value.getHexString() === '2458e6', 'al cambiar el color cambia la llama');
  f.vivir(1, 0); ok(!f.g.visible, 'apagada no se dibuja'); f.vivir(1, 0.5); ok(f.g.visible && Math.abs(f.g.scale.x - 0.4) < 1e-9, 'la fuerza le da el tamaño');
}
{ // la balanza conserva la altura de su plato (0,82), el termómetro sube con su valor y la ampolleta solo brilla si se lo piden
  const t = dueno(), b = L.balanzaDigital(t, { y: 1 }), P = new THREE.Raycaster(new THREE.Vector3(0.4, 9, 0.2), new THREE.Vector3(0, -1, 0)); b.g.updateMatrixWorld(true);
  ok(Math.abs(b.arriba - 1.82) < 1e-9 && Math.abs(P.intersectObject(b.g, true)[0].point.y - 1.82) < 1e-6 && b.plato.isMeshStandardMaterial, 'el plato de la balanza queda a la misma altura de siempre');
  const m = L.termometro(t), alto = () => { let h = 0; m.g.traverse((q) => { if (q.isMesh && q.material === m.mat) h = Math.max(h, enCaja(q).max.y); }); return h; }; m.poner(0.2); const h1 = alto(); m.poner(1); ok(alto() > h1 + 1 && alto() < 2.9, 'la columna del termómetro sube y no se sale del tubo');
  const a = L.ampolleta(t); ok(a.luz.emissiveIntensity === 0 && a.alambre.emissiveIntensity === 0, 'la ampolleta parte apagada, sin brillo'); a.encender(1); ok(a.luz.emissiveIntensity > 1 && a.alambre.emissiveIntensity > 1, 'y se enciende cuando se lo piden'); a.encender(0); ok(a.luz.emissiveIntensity === 0 && a.luz.color.getHexString() === 'dce6f2', 'al apagarla queda como al principio');
}
{ // las bolitas conservan la forma de usarlas de siempre, en un solo dibujo; las burbujas nunca salen del líquido y sin fuerza no hay ninguna
  const t = dueno(), c = bolitasNube(t, 20, new THREE.MeshStandardMaterial()), M = new THREE.Matrix4(); c.poner((i) => (i % 2 ? null : [i, 1, 2, 0.3])); c.malla.getMatrixAt(4, M);
  ok(c.bolas.length === 20 && c.bolas[4].visible && !c.bolas[5].visible && c.bolas[4].position.x === 4 && c.bolas[4].scale.x === 0.3 && M.elements[12] === 4 && cuantas(t.raiz) === 1, 'nube(): sus bolas siguen ahí, con lugar, tamaño y si se ven');
  c.poner(() => null); ok(!c.malla.visible, 'una nube vacía no se dibuja');
  const b = L.burbujas(t, { n: 40 }); let alta = -9, baja = 9; for (let s = 0; s < 12; s += 0.31) { b.poner(s, 0.2, 1.6); for (let i = 0; i < b.malla.count; i++) { b.malla.getMatrixAt(i, M); if (M.elements[0] > 0.002) { alta = Math.max(alta, M.elements[13] + M.elements[0]); baja = Math.min(baja, M.elements[13]); } } }
  ok(alta <= 1.6 && baja >= 0.2, `las burbujas se quedan dentro del líquido (${baja.toFixed(2)} a ${alta.toFixed(2)})`); b.poner(3, 0.2, 1.6, 0); ok(!b.malla.visible, 'sin gas no hay burbujas');
  const v = L.velo(t); ok(!v.malla.visible, 'el vapor parte apagado'); v.vivir(1, 1); const o = Array.from(v.malla.geometry.attributes.aOp.array); ok(v.malla.visible && Math.max(...o) <= 0.25 && Math.max(...o) > 0.05, 'el vapor es tenue'); v.vivir(1, 0); ok(!v.malla.visible, 'y se apaga');
  // cada cristal con su forma: 6 caras para la sal, 8 para el sulfato de cobre
  const caras = (g) => { const h = g.index ? g.toNonIndexed() : g, N = h.attributes.normal, s = new Set(); for (let i = 0; i < N.count; i++) s.add([N.getX(i), N.getY(i), N.getZ(i)].map((x) => Math.round(x * 50)).join()); return s.size; };
  ok(caras(L.CRISTAL.cubo()) === 6 && caras(L.CRISTAL.prisma()) === 8, `sal en cubos (${caras(L.CRISTAL.cubo())} caras) y sulfato en prismas (${caras(L.CRISTAL.prisma())} caras)`);
  const g = L.CRISTAL.prisma(), P = g.attributes.position, N = g.attributes.normal; let fuera = 0; for (let i = 0; i < P.count; i++) if (P.getX(i) * N.getX(i) + P.getY(i) * N.getY(i) + P.getZ(i) * N.getZ(i) > 0) fuera++; ok(fuera === P.count, 'las caras del prisma miran hacia afuera');
}
{ // el camino con codos pasa por donde se le pide y no se sale; lo que corre por él queda dentro; la aguja parte en cero, a la izquierda
  const c = L.codos([[0, 0, 0], [0, 2, 0], [3, 2, 0], [3, 0, 0]], 0.4), a = c.getPoint(0), b = c.getPoint(1), M = new THREE.Matrix4(), t = dueno(), f = L.fila(t, c, 9, new THREE.MeshBasicMaterial()); f.poner(0.37, 6);
  ok(a.length() < 1e-9 && b.distanceTo(new THREE.Vector3(3, 0, 0)) < 1e-9 && c.getSpacedPoints(60).every((p) => p.x > -1e-6 && p.x < 3 + 1e-6 && p.y > -1e-6 && p.y < 2 + 1e-6), 'el cable con codos une sus dos puntas sin salirse');
  let bien = f.malla.count === 6; for (let i = 0; i < 6; i++) { f.malla.getMatrixAt(i, M); const [x, y] = [M.elements[12], M.elements[13]]; bien = bien && x > -1e-6 && x < 3.001 && y > -1e-6 && y < 2.001; } ok(bien, 'las bolitas corren por el cable, y solo las que se piden');
  const m = L.medidorAguja(t); ok(m.aguja.rotation.z > 0.9, 'el medidor parte en cero'); m.poner(1); ok(m.aguja.rotation.z < -0.9, 'y la aguja llega al otro lado');
}
// los experimentos históricos: cada montaje se suelta entero y deja paso al haz y a los toques. [cómo se arma, dibujos, triángulos]
for (const [que, armar, maxD, maxT] of [['el tubo de rayos catódicos', tuboRayos, 16, 18000], ['el montaje de Rutherford', montajeRutherford, 14, 15000],
  ['el espectro del hidrógeno', (g, guardar) => montajeEspectro(g, guardar, guardar(new THREE.MeshStandardMaterial())), 18, 12000], ['las dos rendijas', montajeRendijas, 10, 9000], ['la peana del orbital', peanaOrbital, 3, 2000],
  ['el pedestal de Demócrito', pedestal, 3, 3000], ['las gradas de las tres familias', (g, guardar) => losa(g, guardar, [0, -4, -8], 9.8, 1.2), 4, 1000]]) {
  const g = new THREE.Group(), des = []; let soltados = 0; armar(g, (x) => { des.push(x); return x; });
  let tris = 0, dibujos = 0; g.traverse((o) => { if (o.isMesh) { dibujos++; tris += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3; } });
  ok(dibujos <= maxD && tris < maxT, `${que}: ${dibujos} dibujos y ${Math.round(tris)} triángulos (topes ${maxD} y ${maxT})`);
  const ray = new THREE.Raycaster(); g.updateMatrixWorld(true); let toca = 0; g.traverse((o) => { if (o.isMesh) toca += ray.intersectObject(o, false).length; }); ok(toca === 0, `${que}: no se lleva los toques`);
  const suyos = new Set(des); let sueltos = 0; g.traverse((o) => { if (o.isMesh && (!suyos.has(o.geometry) || !(suyos.has(o.material) || o.userData.derivado))) sueltos++; }); ok(sueltos === 0, `${que}: todo queda anotado para soltarse`);
  des.forEach((x) => { x.addEventListener('dispose', () => soltados++); x.dispose(); }); ok(soltados >= des.length, `${que}: se suelta entero`);
  ok(!des.some((x) => x.color && x.color.getHexString() === 'e5484d') || armar === tuboRayos, `${que}: sin el rojo del calor en lo que no es una carga`);
}
{ // el trozo de materia: 512 a la vez, así que con muy pocas caras. Sigue siendo una BoxGeometry de lado 1, cerrada y con las caras hacia afuera
  const g = trozo(), P = g.attributes.position, N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3(); let vol = 0, mal = 0;
  for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); nn.fromBufferAttribute(N, i); const n = b.clone().sub(a).cross(c.clone().sub(a)); vol += a.dot(n) / 6; if (n.dot(nn) <= 0 || nn.dot(a) <= 0) mal++; }
  g.computeBoundingBox(); const t = g.boundingBox.getSize(new THREE.Vector3());
  ok(g.type === 'BoxGeometry' && P.count === 132 && [t.x, t.y, t.z].every((x) => Math.abs(x - 1) < 1e-6), `trozo: ${g.type} de lado 1 con ${P.count / 3} caras`); ok(!mal && vol > 0.98 && vol < 1, `trozo: cerrado y con las caras hacia afuera (volumen ${vol.toFixed(3)})`);
}
{ // juntarTonos: cada forma conserva su color en la malla común
  const g = L.juntarTonos([[[new THREE.BoxGeometry(1, 1, 1)], '#ff0000'], [[new THREE.BoxGeometry(1, 1, 1), [2, 0, 0]], '#0000ff']]), C = g.attributes.color; ok(C.count === 48 && C.getX(0) === 1 && C.getZ(0) === 0 && C.getX(47) === 0 && C.getZ(47) === 1, 'juntarTonos: cada forma con su color');
}
{ // las graduaciones son solo rayas
  const g = L.geoRayas(1, [0.5, 0.7, 0.9]), P = g.attributes.position; ok(Array.from({ length: P.count }, (_, i) => Math.hypot(P.getX(i), P.getZ(i))).every((r) => Math.abs(r - 1) < 1e-6), 'las rayas van pegadas al vidrio');
}

/* ---------- 8. las centrales del generador ---------- */
// todo lo que se ve en un instante: dónde está cada malla, sus copias, los colores que corren y cuánto brilla
const foto = (g) => { g.updateMatrixWorld(true); const L = []; g.traverseVisible((q) => { if (q.isMesh) L.push([...q.matrixWorld.elements, ...(q.isInstancedMesh ? q.instanceMatrix.array.slice(0, q.count * 16) : []), ...(q.geometry.attributes.color?.usage === THREE.DynamicDrawUsage ? q.geometry.attributes.color.array.slice(0, 60) : []), q.material.emissiveIntensity || 0].map((x) => Math.round(x * 1e4)).join()); }); return L.join('|'); };
ok(Math.abs(POLEA.iman / POLEA.rueda - 0.6) < 1e-9, 'las poleas dan 0,6 vueltas de turbina por cada una del imán');
for (const [id, hacer] of Object.entries(CENTRAL)) {
  const g = new THREE.Group(), c = hacer({ ambiente: { t: 0 } }, g); c.giro(0); c.mover(0, false); const quieta = foto(g), dib = cuantas(g);
  for (const t of [0.4, 3.7, 11]) c.mover(t, false);
  ok(foto(g) === quieta, `${id}: con el imán quieto nada se mueve, corre ni brilla`);
  c.giro(1); c.mover(1, true); const a = foto(g), n1 = triObj(g), d1 = cuantas(g); c.giro(2); c.mover(1.6, true); ok(a !== quieta && foto(g) !== a && d1 > dib - 1, `${id}: al girar, sí`);
  c.giro(0); c.mover(5, false); ok(foto(g) === quieta, `${id}: al detenerse queda igual que al empezar`);
  ok(n1 <= 26000 && d1 <= 20, `${id}: ${n1} triángulos en ${d1} dibujos (topes 26.000 y 20)`);
  const cosas = new Set(); g.traverse((q) => { if (q.isMesh) { cosas.add(q.geometry); cosas.add(q.material); } }); let sueltas = 0; cosas.forEach((x) => x.addEventListener('dispose', () => { x.yaSuelta = true; })); c.salir(); cosas.forEach((x) => { if (!x.yaSuelta) sueltas++; });
  ok(!sueltas, `${id}: al cambiar de central suelta todo lo suyo (${sueltas} sin soltar)`);
}
{ const g = new THREE.Group(), K = F.crearPaisaje({ ambiente: { t: 0 } }), o = generador(K, g); ok(triObj(g) <= 20000 && cuantas(g) <= 4 && o.iman.position.y === -0.3 && o.aguja.position.x === 4.4, `generador: ${triObj(g)} triángulos en ${cuantas(g)} dibujos`); K.dispose(); }
ok(!/e5484d/i.test(readFileSync(new URL('modos/escenas/centrales.js', RAIZ), 'utf8')), 'el rojo del calor (#E5484D) no se usa en las centrales');

/* ---------- de cerca: con más caras solo lo que está cerca y a la vista ---------- */
{
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200), des = [], n = 10, app = { scene, camera, renderer: { domElement: { height: 1080 } }, despertar() {} };
  const m = copias((x) => { des.push(x); return x; }, new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial(), n, scene), N = crearNitidez(app), C = m.malla.userData.cerca;
  const mirar = (lugares, z = 0) => { m.poner((i) => [...lugares[i], 0.4]); camera.position.set(0, 0, z); camera.lookAt(0, 0, z - 10); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true); N.actualizar(1); m.poner((i) => [...lugares[i], 0.4]); };
  const fila = (z) => Array.from({ length: n }, (_, i) => [(i - 4.5) * 1.2, 0, z]), caras = () => { let s = 0; scene.traverseVisible((o) => { if (o.isInstancedMesh) s += o.geometry.index.count / 3 * o.count; }); return s; };
  mirar(fila(-60)); const lejos = caras(); ok(!C.lista.length && C.forma === null, 'copias lejos: ninguna lleva más caras');
  const una = fila(-60); una[3] = [0, 0, -3]; mirar(una);
  const fina = m.malla.children[0], M = new THREE.Matrix4(), A = new THREE.Vector3(); fina.getMatrixAt(0, M); A.setFromMatrixPosition(M);
  ok(C.lista.join() === '3' && fina.count === 1 && fina.geometry.parameters.widthSegments > 40 && m.malla.geometry.parameters.widthSegments === 14, `una copia cerca: solo esa se afina (${fina.geometry.parameters.widthSegments} lados); las otras nueve, como siempre`);
  una[3] = [0.3, 0.1, -3]; m.poner((i) => [...una[i], 0.4]); fina.getMatrixAt(0, M); ok(A.setFromMatrixPosition(M).distanceTo(new THREE.Vector3(0.3, 0.1, -3)) < 1e-6, 'y la afinada la sigue cuando se mueve, sin esperar al próximo repaso');
  una[3] = [0, 0, 3]; mirar(una); ok(!C.lista.length && !fina.visible && caras() === lejos, 'cerca, pero detrás de la cámara: no gasta caras');
  mirar(fila(-9)); ok(!C.lista.length && m.malla.geometry.parameters.widthSegments > 14, 'todas cerca: se afinan todas, sin dibujarlas dos veces');
  mirar(fila(-60)); ok(m.malla.geometry.parameters.widthSegments === 14 && caras() === lejos, 'al alejarse vuelven a las de siempre');
  des.forEach((x) => x.dispose()); ok(des.includes(fina), 'la malla de cerca se suelta con la escena');
}
{
  const scene = new THREE.Scene(), g = new THREE.Group(), camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200), geo = new THREE.SphereGeometry(1, 14, 10), mat = new THREE.MeshStandardMaterial(), L = crearLotes({ scene }, g);
  scene.add(g); const P = [[0, 0, -4], [0, 0, 4], [0, 0, -60]].map((p) => { const o = molde(new THREE.Mesh(geo, mat)); o.position.set(...p); o.scale.setScalar(0.5); g.add(o); return o; });
  const mirar = () => { scene.updateMatrixWorld(true); camera.updateMatrixWorld(true); L.sincronizar({ domElement: { height: 1080 } }, camera); const r = {}; scene.traverse((o) => { if (o.isInstancedMesh && o.count) r[o.geometry.parameters.widthSegments] = (r[o.geometry.parameters.widthSegments] || 0) + o.count; }); return r; };
  const r = mirar(), lados = Object.keys(r).map(Number); ok(r[14] === 1 && lados.length === 2 && Math.max(...lados) > 40 && r[Math.max(...lados)] === 1, `piezas sueltas: la de cerca con más caras, la de lejos normal y la de atrás no se dibuja (${JSON.stringify(r)})`);
  P[1].castShadow = true; const s = mirar(); ok(s[14] === 2, 'la que da sombra se sigue dibujando aunque quede fuera, sin más caras'); L.quitar();
}

console.log(fallas.length ? `\n${fallas.length} fallas de ${n}` : `\nTodo bien: ${n} comprobaciones de arte 3D`);
process.exit(fallas.length ? 1 : 0);
