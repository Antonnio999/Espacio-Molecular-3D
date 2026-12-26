// OA 9 · Pilas y baterías: la pila de zinc y cobre (con puente salino) y las pilas de limón, sueltas y en serie.
// Los electrones van por el cable del zinc al cobre. Todo sale del tiempo del reproductor.
import * as THREE from 'three';
import { h, carrusel, reproductor, ponerTexto, IC } from '../../ui.js';
import { texto, miniAtomos, liberarGrupo } from '../comun.js';
import { cierre, taller, cajaDe, dec, v3 } from './taller.js';
import { montar, atomo, vaso, azar } from './reac_comun.js';
import { torno, juntar, cajita, codos, geoAlambre, geoPinza, geoClavo, fila, mesa, medidorAguja, sinToque } from '../../piezas.js';
import { vidrio } from '../../arte3d.js';
import { LIVIANO } from '../../dispositivo.js';
import { rotulo, escribir, COLOR_FUERTE, COLOR_ROJO } from './estequio_comun.js';
import { graficoVivo } from './grafico_vivo.js';
import { PILAS, V_LED, V_LIMON, enciende, masas, MOL_EJEMPLO } from './energia_calc.js';
import { bloqueCalculo, ponerCalculo, D, producto } from '../../notacion_vista.js';

const PASOS = [{ t: 'Se conecta', dur: 3 }, { t: 'Corren los electrones', dur: 4 }, { t: 'Pasa el tiempo', dur: 5 }];

// lo que comparten los montajes: metales, cables con pinzas y electrones
const METAL = { zinc: { color: '#9AA3B0', metalness: 0.7, roughness: 0.4 }, cobre: { color: '#C87A4A', metalness: 0.7, roughness: 0.3 } };
const matCable = (tl) => tl.mat({ color: '#66789A', roughness: 0.5 });
const matElectron = (tl) => tl.mat({ color: '#2B6FE0', emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.6 });
const cables = (tl, g, caminos, m) => sinToque(tl.malla(tl.guardar(juntar(caminos.map((c) => [geoAlambre(c, 0.06)]))), m, 0, 0, 0, g));
// pinzas de cocodrilo: [[x, y, z, de canto], …]. De canto muerde una lámina que mira hacia adelante
const pinzas = (tl, g, lugares, color, e = 1) => sinToque(tl.malla(tl.guardar(juntar(lugares.map(([x, y, z, canto]) => [geoPinza(e), [x, y, z], [0, canto ? Math.PI / 2 : 0, 0]]))), tl.mat({ color, roughness: 0.55 }), 0, 0, 0, g));

const CAJA = cajaDe(-6.9, -4.15, 6.7, 2.95); // la de la pila de zinc y cobre, que es la primera
const V_TOPE = 1.5; // hasta dónde marca el voltímetro

const MONTAJES = {
  daniell(tl, g) {
    mesa(tl, { ancho: 9.6, fondo: 3.7, alto: 0.3, y: -3.0, padre: g, apoyos: [[-2.6, 0, 1.62], [2.6, 0, 1.62]] });
    const vasos = [-2.6, 2.6].map((x) => vaso(tl, x, -3.0, 1.55, 2.8, g));
    vasos[0].liquido(0.8, '#C9D8E8', 0.35); vasos[1].liquido(0.8, '#2E7BE0', 0.4);
    const lamina = (w, m, x) => tl.malla(tl.guardar(cajita(w, 3.3, 0.16, 0.035)), tl.mat(m), x, -1.15, 0, g);
    const zinc = lamina(0.7, METAL.zinc, -2.9); lamina(0.55, METAL.cobre, 2.9);
    // el cobre nuevo: una costra de granitos que crece sobre la lámina
    const costra = Array.from({ length: LIVIANO ? 40 : 90 }, (_, i) => { const cara = i % 5, u = azar(i, 1) - 0.5, v = azar(i, 2) - 0.5; return [new THREE.IcosahedronGeometry(0.05 + 0.05 * azar(i, 3), 0), cara === 4 ? [(i % 2 ? 1 : -1) * 0.29, v * 1.84, u * 0.18] : [u * 0.58, v * 1.84, cara === 3 ? -0.11 : 0.11], [azar(i, 4) * 3, azar(i, 5) * 3, 0]]; });
    const capa = tl.malla(tl.guardar(juntar([[new THREE.BoxGeometry(0.6, 1.86, 0.22)], ...costra])), tl.mat({ color: '#A8502A', roughness: 0.85 }), 2.9, -1.75, 0, g);
    // puente salino: un tubo de vidrio en U invertida, con el gel adentro y un algodón en cada punta
    const ZU = -0.15, u = codos([[-1.6, -2.0, ZU], [-1.6, 0.35, ZU], [1.6, 0.35, ZU], [1.6, -2.0, ZU]], 0.75), lados = LIVIANO ? 10 : 18;
    sinToque(tl.malla(tl.guardar(geoAlambre(u, 0.2, lados, 0.14)), tl.mat({ color: '#E9E4D8', transparent: true, opacity: 0.42, roughness: 0.5, depthWrite: false }), 0, 0, 0, g)).renderOrder = 1;
    sinToque(tl.malla(tl.guardar(geoAlambre(u, 0.27, lados, 0.14)), tl.guardar(vidrio({ opacidad: 0.3 })), 0, 0, 0, g)).renderOrder = 1.5;
    sinToque(tl.malla(tl.guardar(juntar([-1.6, 1.6].map((x) => [new THREE.SphereGeometry(0.23, 14, 10), [x, -1.98, ZU], [0, 0, 0], [1, 0.7, 1]]))), tl.mat({ color: '#F1EEE6', roughness: 1 }), 0, 0, 0, g));
    // cables, pinzas y voltímetro: los electrones van por dentro del cable y cruzan el medidor
    const YV = 2.15, medidor = medidorAguja(tl, { ancho: 2.1, alto: 1.4, y: YV, padre: g });
    cables(tl, g, [codos([[-2.9, 0.98, 0], [-2.9, YV, 0], [-1.08, YV, 0]], 0.45), codos([[2.9, 0.98, 0], [2.9, YV, 0], [1.08, YV, 0]], 0.45)], matCable(tl));
    pinzas(tl, g, [[-2.9, 0.38, 0, true]], '#3B465A'); pinzas(tl, g, [[2.9, 0.38, 0, true]], '#B23A3A');
    const ev = rotulo(tl, '0,00 V', 0, 1.1, { padre: g, z: 0.5, prio: 3, extra: COLOR_FUERTE });
    const electrones = fila(tl, codos([[-2.9, 0.5, 0], [-2.9, YV, 0], [2.9, YV, 0], [2.9, 0.5, 0]], 0.45), 12, matElectron(tl), { padre: g });
    // iones: el zinc pasa a la solución; el cobre se deposita
    const zn = Array.from({ length: 4 }, () => { const a = atomo('Zn', 0.24); g.add(a); return a; });
    const cu = Array.from({ length: 4 }, () => { const a = atomo('Cu', 0.24); g.add(a); return a; });
    const sal = tl.mat({ color: '#8E6BB8', roughness: 0.4 }), sal2 = tl.mat({ color: '#2E9E7A', roughness: 0.4 });
    // van en sentido contrario, cada uno por su lado del tubo: así no se atraviesan
    const anion = fila(tl, u, 5, sal, { r: 0.095, padre: g, corre: [0, 0, 0.1] }), cation = fila(tl, u, 5, sal2, { r: 0.095, padre: g, corre: [0, 0, -0.1] });
    rotulo(tl, 'zinc (−)', -4.85, 0.55, { padre: g, prio: 3 });
    rotulo(tl, 'cobre (+)', 4.9, 0.55, { padre: g, prio: 3 });
    const eIzq = rotulo(tl, 'el zinc pasa\na la solución\n(Zn²⁺)', -5.35, -1.6, { padre: g, prio: 2 });
    const eDer = rotulo(tl, 'el Cu²⁺\nse pega\nal cobre', 5.05, -1.6, { padre: g, prio: 2 });
    rotulo(tl, 'puente\nsalino', 0, -0.55, { padre: g, prio: 1 });
    rotulo(tl, 'solución con zinc', -2.6, -3.86, { padre: g, prio: 2 });
    rotulo(tl, 'solución con cobre', 2.6, -3.86, { padre: g, prio: 2 });
    return {
      caja: CAJA,
      pintar(t, paso, k, nuevo, pila) {
        const conectada = !nuevo && (paso > 0 || k > 0.5);
        const corre = !nuevo && (paso > 0 || k > 0.6);
        const avance = nuevo || paso < 2 ? 0 : k;
        escribir(tl, ev, `${dec(conectada ? pila.voltaje : 0, 2)} V`);
        medidor.poner(conectada ? pila.voltaje / V_TOPE : 0);
        electrones.poner(t * 0.22, corre ? 12 : 0);
        anion.poner(-t * 0.16, corre ? 5 : 0); cation.poner(t * 0.16, corre ? 5 : 0); // los aniones van hacia el zinc; los cationes, hacia el cobre
        zinc.scale.x = 1 - 0.4 * avance;
        capa.visible = avance > 0.02; capa.scale.set(0.9 + 0.5 * avance, Math.max(0.01, avance), 1);
        zn.forEach((a, i) => {
          const f = (t * 0.22 + i / 4) % 1;
          a.visible = corre; a.position.set(-2.5 + 0.95 * f - (i % 2) * 1.4 * f, -2.3 + i * 0.45, 0.35);
        });
        cu.forEach((a, i) => {
          const f = (t * 0.22 + i / 4) % 1;
          a.visible = corre; a.position.set(1.7 + 0.9 * f + (i % 2) * 1.9 * (1 - f), -2.3 + i * 0.45, 0.35);
        });
        eIzq.visible = corre; eDer.visible = corre;
      },
    };
  },
  limon: (tl, g) => limones(tl, g, 1),
  limones: (tl, g) => limones(tl, g, 4),
};

// un limón acostado, con su punta y su ombligo, y la cáscara apenas irregular
function geoLimon(semilla) {
  const geo = torno(new THREE.SplineCurve([[0, -1.4], [0.13, -1.37], [0.2, -1.26], [0.42, -1.1], [0.74, -0.76], [0.92, -0.3], [0.94, 0.12], [0.82, 0.62], [0.5, 1.04], [0.24, 1.2], [0.15, 1.3], [0, 1.31]].map((p) => new THREE.Vector2(...p))).getPoints(LIVIANO ? 18 : 28).map((p) => [Math.max(0, p.x), p.y]), LIVIANO ? 20 : 32);
  const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.012 * Math.sin(5 * x + semilla) * Math.sin(6 * y) * Math.sin(5 * z + 1) + 0.015 * Math.sin(2.2 * y + semilla); P.setXYZ(i, x * k, y, z * k); }
  geo.computeVertexNormals();
  const N = geo.attributes.normal, fin = P.count - geo.parameters.points.length; // donde se junta la vuelta, la misma luz a los dos lados
  for (let i = 0; i < geo.parameters.points.length; i++) { const v = [0, 1, 2].map((k) => N.array[i * 3 + k] + N.array[(fin + i) * 3 + k]), l = Math.hypot(...v) || 1; N.setXYZ(i, ...v.map((q) => q / l)); N.setXYZ(fin + i, ...v.map((q) => q / l)); }
  return geo.rotateZ(Math.PI / 2);
}
const geoMoneda = () => juntar([[new THREE.CylinderGeometry(0.34, 0.34, 0.07, LIVIANO ? 22 : 36).rotateX(Math.PI / 2)], ...[-1, 1].map((s) => [new THREE.TorusGeometry(0.335, 0.028, 6, LIVIANO ? 22 : 36), [0, 0, s * 0.03]]), [new THREE.TorusGeometry(0.17, 0.014, 5, 20), [0, 0, 0.036]]]);
// resplandor: un disco que se deshace hacia el borde
function geoHalo() {
  const geo = new THREE.CircleGeometry(1, 36), n = geo.attributes.position.count;
  geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => (i % 4 < 3 || i === 3 ? 1 : 0)), 4));
  return geo;
}
const geoLed = () => torno([[0, 0], [0.4, 0], [0.42, 0.03], [0.42, 0.12], [0.34, 0.14], [0.34, 0.46], ...Array.from({ length: 7 }, (_, i) => { const a = (i + 1) * Math.PI / 14; return [0.34 * Math.cos(a), 0.46 + 0.34 * Math.sin(a)]; })], LIVIANO ? 18 : 28);

function limones(tl, g, n) {
  const Z = 0.25, paso = 3.1, x0 = -(n - 1) * paso / 2, xs = Array.from({ length: n }, (_, i) => x0 + i * paso);
  mesa(tl, { ancho: (n - 1) * paso + 4.4, fondo: 2.8, alto: 0.26, y: -2.63, padre: g, apoyos: xs.map((x) => [x, 0.05, 1.15, 0.72]) });
  tl.malla(tl.guardar(juntar(xs.map((x, i) => [geoLimon(i * 1.7), [x, -1.7, 0], [0.4 * i, 0, 0.03 * (i % 2 ? 1 : -1)]]))), tl.mat({ color: '#FBDD42', roughness: 0.55, emissive: new THREE.Color('#3A2C00') }), 0, 0, 0, g);
  // en cada limón, un clavo galvanizado y una moneda de cobre
  tl.malla(tl.guardar(juntar(xs.map((x) => [geoClavo(), [x - 0.6, -0.86, Z], [0, 0, 0], 0.5]))), tl.mat(METAL.zinc), 0, 0, 0, g);
  tl.malla(tl.guardar(juntar(xs.map((x) => [geoMoneda(), [x + 0.6, -0.72, Z]]))), tl.mat(METAL.cobre), 0, 0, 0, g);
  const YC = -0.22, YM = -0.47, E = 0.8, sube = 0.5; // dónde muerden las pinzas y desde dónde sale el cable
  pinzas(tl, g, xs.map((x) => [x - 0.6, YC, Z]), '#3B465A', E); pinzas(tl, g, xs.map((x) => [x + 0.6, YM, Z, true]), '#B23A3A', E);
  const primero = xs[0], ultimo = xs[n - 1], ALTO = 1.85;
  const sale = [[primero - 0.6, YC + sube, Z], [primero - 0.6, 0.62, Z], [primero - 1.7, 0.62, Z], [primero - 1.7, ALTO, Z], [-0.14, ALTO, Z], [-0.14, 2.12, Z]];
  const vuelve = [[0.14, 2.12, Z], [0.14, ALTO, Z], [ultimo + 1.7, ALTO, Z], [ultimo + 1.7, 0.62, Z], [ultimo + 0.6, 0.62, Z], [ultimo + 0.6, YM + sube, Z]];
  // en serie: el cobre de un limón se une al zinc del siguiente
  const entre = xs.slice(1).map((x) => codos([[x - 0.6, YC + sube, Z], [x - 0.6, 0.72, Z], [x - paso + 0.6, 0.72, Z], [x - paso + 0.6, YM + sube, Z]], 0.3));
  cables(tl, g, [codos(sale, 0.3), codos(vuelve, 0.3), ...entre], matCable(tl));
  // el LED: cápsula de plástico rojo; apagado se ve opaco y oscuro
  const led = tl.mat({ color: '#7A2A2A', emissive: new THREE.Color('#000000'), roughness: 0.45, envMapIntensity: 0.4 });
  tl.malla(tl.guardar(geoLed()), led, 0, 2.1, Z, g);
  const brillo = sinToque(tl.malla(tl.guardar(geoHalo()), tl.basico({ color: '#FF5A4A', transparent: true, opacity: 0.75, depthWrite: false, vertexColors: true, toneMapped: false }), 0, 2.45, Z + 0.4, g));
  // el primer zinc entrega electrones: van por arriba, encienden el LED y llegan al último cobre
  const e = matElectron(tl), N = n > 1 ? 14 : 9;
  const electrones = fila(tl, codos([...sale.slice(0, -1), ...vuelve.slice(1)], 0.3), N, e, { padre: g });
  const internos = entre.map((c) => fila(tl, c, 3, e, { r: 0.1, padre: g })); // el cable entre limones también lleva electrones
  const ev = rotulo(tl, '0,00 V', 1.9, 2.55, { padre: g, prio: 3, extra: COLOR_FUERTE });
  const eLed = rotulo(tl, 'LED apagado', -2.4, 2.55, { padre: g, prio: 3 });
  rotulo(tl, 'zinc (−)', primero - 0.6, -3.3, { padre: g, prio: 2 });
  rotulo(tl, 'cobre (+)', ultimo + 0.95, -3.3, { padre: g, prio: 2 });
  return {
    caja: n > 1 ? cajaDe(-7.0, -3.65, 7.0, 3.1) : cajaDe(-4.4, -3.65, 4.4, 3.1),
    pintar(t, p, k, nuevo, pila) {
      const conectada = !nuevo && (p > 0 || k > 0.5);
      const corre = !nuevo && (p > 0 || k > 0.6);
      const luz = corre && enciende(pila.voltaje);
      escribir(tl, ev, `${dec(conectada ? pila.voltaje : 0, 2)} V`);
      electrones.poner(t * 0.14, corre ? N : 0); internos.forEach((f) => f.poner(t * 0.3, corre ? 3 : 0));
      led.color.set(luz ? '#FF4A3A' : '#7A2A2A'); led.emissive.set(luz ? '#E0301F' : '#000000');
      brillo.visible = luz; brillo.scale.setScalar(1 + 0.08 * Math.sin(t * 6));
      eLed.userData.extra = luz ? COLOR_ROJO : {};
      eLed.userData.texto = null;
      escribir(tl, eLed, luz ? 'LED encendido' : corre ? `no alcanza: pide ${dec(V_LED)} V` : 'LED apagado');
    },
  };
}

export function escenaPila(app, grupo) {
  const tl = montar(app, grupo, CAJA, [0, 0.08, 1], 30);
  const fin = cierre(app, 'generacion/pila', [
    { id: 'energia', q: '¿De dónde sale la energía eléctrica de una pila?', op: ['De una reacción química entre los metales y la solución', 'De electricidad que estaba guardada en el cable', 'Del calor del ambiente'], ok: 0,
      si: 'El zinc entrega electrones; en el cobre los reciben los iones Cu²⁺ de la solución. Es energía química que pasa a eléctrica.', no: 'Mire qué le pasa a cada metal mientras corren los electrones.' },
    { id: 'serie', q: '¿Por qué 4 limones encienden el LED y 1 no?', op: ['Porque en serie se suman sus voltajes', 'Porque 4 limones tienen más jugo en total', 'Porque el LED se calienta'], ok: 0,
      si: '4 × 0,9 V = 3,6 V, más que los 1,8 V que pide el LED.', no: 'Compare los voltajes de 1 limón y de 4.' },
  ], { unaVez: true });
  const rep = reproductor({ pasos: PASOS, accion: { texto: 'Conectar la pila', icono: IC.play } });
  let actual = PILAS[0], sub = null, tls = null, obj = null, graf = null, ultimo = 0, listo = false, previo = '';
  const car = carrusel(app, { etiqueta: 'Pila', valor: actual.id, unidad: 'pilas', alCambiar: (id) => poner(id), items: PILAS.map((p) => ({ id: p.id, t: p.corto, sub: `${dec(p.voltaje)} V`, mini: miniAtomos(['Zn', 'Cu']) })) });
  const estadoTxt = h('p', { class: 'nota-estado', role: 'status' });
  const nota = h('p', { class: 'ptxt suave' });
  const bSerie = bloqueCalculo(null); // voltaje de los limones en serie, con la notación de Ajustes
  app.panel.append(
    texto('Una <b>pila</b> transforma energía química en eléctrica: en un metal salen electrones y en el otro llegan y reaccionan con iones de la solución.'),
    h('div', { 'data-dock': '' }, car), h('div', { 'data-dock': '' }, rep), estadoTxt, nota, bSerie,
    h('table', { class: 'tablita compacta', 'data-quedar': '' }, h('thead', {}, h('tr', {}, h('th', {}, 'Pila de uso diario'), h('th', {}, 'Voltaje'))),
      h('tbody', {}, h('tr', {}, h('td', {}, 'Alcalina (AA, AAA)'), h('td', {}, '1,5 V')), h('tr', {}, h('td', {}, 'Batería de litio (celular)'), h('td', {}, 'cerca de 3,7 V')))),
    texto('Una <b>batería</b> recargable es una pila cuya reacción se puede devolver conectándola a la corriente.', 'suave'));

  const FRASES = {
    daniell: ['Al unir los dos metales con un cable y poner el puente salino, el circuito queda cerrado.', 'El zinc entrega electrones: viajan por el cable hasta el cobre. Los iones del puente cierran el circuito.', 'El zinc se adelgaza y sobre el cobre se pega cobre nuevo: los reactivos se van gastando.'],
    limon: ['Se clavan un clavo galvanizado (zinc) y una moneda de cobre en el limón, y se cierra el circuito.', 'El jugo ácido deja pasar iones; los electrones van del zinc al cobre por el cable.', 'Con un solo limón hay cerca de 0,9 V: no alcanza para el LED.'],
    limones: ['Cada cobre se une al zinc del limón siguiente: eso es conectar en serie.', 'Los voltajes se suman: 4 × 0,9 V = 3,6 V.', 'Ya alcanza y el LED enciende, aunque poco: un limón entrega muy poca corriente.'],
  };

  function armarGrafico() {
    if (graf) { graf.quitar(); graf = null; }
    if (actual.id === 'daniell') graf = graficoVivo(app, { titulo: 'Cambio de masa (ejemplo)', ejeX: 'avance de la reacción (%)', ejeY: 'g', x: [0, 100], y: [0, 0.8], series: [{ nombre: 'Zn perdido', color: '#5B667A' }, { nombre: 'Cu ganado', color: '#C8643A' }], unidad: 'g', decimales: 2, puedeExplorar: () => !rep.estado().andando });
    ultimo = 0;
  }
  function poner(id) {
    actual = PILAS.find((p) => p.id === id);
    if (sub) { liberarGrupo(app, sub); tls.salir(); }
    sub = new THREE.Group(); tl.raiz.add(sub); tls = taller(sub);
    obj = MONTAJES[id](tls, tls.raiz);
    rep.reiniciar(); listo = false; previo = '';
    armarGrafico();
    nota.textContent = id === 'daniell' ? `Gráfico de ejemplo: cuando reaccionan ${dec(MOL_EJEMPLO, 2)} mol, el zinc pierde masa y el cobre la gana. Voltaje en condiciones estándar.` : 'El voltaje del limón es un valor típico: cambia con el limón y con los metales.';
    car.poner(id);
    if (actual.celdas > 1) ponerCalculo(bSerie, producto(D(actual.celdas), D(V_LIMON, 'V')), { d: 1, titulo: 'Voltaje total: en serie se suman' });
    else ponerCalculo(bSerie, null);
    fin.decir(`<b>${actual.n}.</b> Apriete <b>Conectar la pila</b>: ¿hacia dónde van los electrones?`);
    requestAnimationFrame(() => { if (grupo.parent) app.encuadrarLibre(obj.caja, v3(0, 0.08, 1)); });
    if (app.despertar) app.despertar(600);
  }
  poner(actual.id);
  app.extra.vida = {
    pila: () => actual.id, paso: () => (rep.estado().nuevo ? -1 : rep.estado().paso),
    voltaje: () => actual.voltaje, enciende: () => enciende(actual.voltaje),
  };
  let reloj = 0;
  return {
    actualizar(dt) {
      const e = rep.actualizar(Math.min(dt, 1 / 20));
      reloj += dt;
      const paso = e.nuevo ? 0 : e.paso, k = e.fin ? 1 : e.nuevo ? 0 : e.k;
      // el movimiento sigue mientras está conectada, aunque el reproductor haya terminado
      obj.pintar(e.fin ? e.t + reloj : e.t, paso, k, e.nuevo, actual);
      if (graf) {
        const a = paso < 2 || e.nuevo ? 0 : k * 100;
        if (a < ultimo - 0.01) graf.limpiar();
        if (a - ultimo > 8 || a < ultimo - 0.01) { graf.limpiar(); for (let s = 0; s < a; s += 4) { const m = masas(s / 100); graf.poner(s, [m.zn, m.cu]); } }
        const m = masas(a / 100); graf.poner(a, [m.zn, m.cu]);
        ultimo = a;
      }
      const t = e.nuevo ? `${PASOS.length} pasos.` : `${paso + 1} de ${PASOS.length} · ${FRASES[actual.id][paso]}`;
      if (t !== previo) { previo = t; ponerTexto(estadoTxt, t); estadoTxt.hidden = false; }
      if (e.fin && !listo) { listo = true; if (actual.id === 'daniell') fin.preguntar('energia'); if (actual.id === 'limones') fin.preguntar('serie'); }
      if (!e.fin && listo) { listo = false; fin.ocultar(); }
    },
    caja: () => obj.caja,
    salir() { if (graf) graf.quitar(); if (sub) { liberarGrupo(app, sub); tls.salir(); } tl.salir(); fin.quitar(); },
  };
}
