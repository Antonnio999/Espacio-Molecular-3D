// Transferencia de calor (conducción) con objetos de la vida diaria: cucharas, reglas, un clip y un alambre de cobre.
// Se arrastran a una taza con agua caliente; el calor sube por el objeto y derrite una gotita de mantequilla con una lenteja.
import * as THREE from 'three';
import { crearApartar } from '../../choques3d_calc.js';
import { LIVIANO } from '../../dispositivo.js';
import { h, seccion, boton, interruptor, aviso } from '../../ui.js';
import { GEO, cambiarTexto } from '../../graficos.js';
import { texto, lista, letrero, rnd } from '../comun.js';
import { taza as tazaDe, velo, mesa, lupa as lupaKit, copias, juntar, torno, cajita, manga } from '../../piezas.js';
import { frente, caeLenteja } from '../../calor_calc.js';
import { altaLibre } from './taller.js';
import { sonido } from '../../sonido.js';

const MESA = -3;
export const LEN = 5.2; // largo de cada objeto
const NS = 20; // tramos para calcular la temperatura
const T_AMB = 20, T_AGUA = 80, T_FUNDE = 33;
const S_MANT = 0.86; // altura relativa de la mantequilla
const OBJETOS = [
  { id: 'cobre', corto: 'Cobre', nombre: 'Alambre de cobre', forma: 'alambre', color: '#C8754A', metal: 0.85, rug: 0.28, D: 10, tipo: 'metal' },
  { id: 'regla_metal', corto: 'Aluminio', nombre: 'Regla de aluminio', forma: 'regla', color: '#D5D9DE', metal: 0.85, rug: 0.3, D: 7, tipo: 'metal' },
  { id: 'clip', corto: 'Clip', nombre: 'Clip estirado', forma: 'clip', color: '#AEB4BD', metal: 0.9, rug: 0.25, D: 2.6, tipo: 'metal' },
  { id: 'cuchara_metal', corto: 'Cuchara de metal', nombre: 'Cuchara de metal', forma: 'cuchara', color: '#C9CED6', metal: 0.9, rug: 0.18, D: 1.6, tipo: 'metal' },
  { id: 'cuchara_palo', corto: 'Cuchara de palo', nombre: 'Cuchara de palo', forma: 'palo', color: '#B98A55', metal: 0, rug: 0.8, D: 0.05, tipo: 'madera' },
  { id: 'cuchara_plastico', corto: 'Cuchara de plástico', nombre: 'Cuchara de plástico', forma: 'cuchara', color: '#F2C230', metal: 0, rug: 0.45, D: 0.04, tipo: 'plástico' },
  { id: 'regla_plastico', corto: 'Regla de plástico', nombre: 'Regla de plástico', forma: 'regla', color: '#6FB2EA', metal: 0, rug: 0.35, D: 0.04, tipo: 'plástico' },
];
const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 16, depthTest: false, orden: 20 };

// paleta de la cámara térmica: azul (frío) → amarillo → rojo (caliente)
const PALETA = ['#2340D9', '#1FA2E0', '#3CC36B', '#F2D33A', '#F08A24', '#E0301E', '#FFE3D6'];
const PALETA3 = PALETA.map((c) => new THREE.Color(c));
function colorTermico(T, out) {
  const k = THREE.MathUtils.clamp((T - T_AMB) / (T_AGUA - T_AMB), 0, 1) * (PALETA.length - 2);
  const i = Math.floor(k), f = k - i;
  return out.copy(PALETA3[i]).lerp(PALETA3[Math.min(i + 1, PALETA.length - 1)], f);
}

/* ---------- la forma de cada objeto: de una sola pieza, con tramos a lo alto para pintar su temperatura ---------- */
// vara de sección ovalada: ancho(k) y grueso(k) son sus radios, con k de 0 (abajo) a 1 (arriba)
export function vara(y0, y1, ancho, grueso, lados = 14) {
  const g = new THREE.CylinderGeometry(1, 1, y1 - y0, lados, 24), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const k = P.getY(i) / (y1 - y0) + 0.5; P.setXYZ(i, P.getX(i) * ancho(k), P.getY(i) + (y0 + y1) / 2, P.getZ(i) * grueso(k)); }
  g.computeVertexNormals(); return g;
}
// la pala de una cuchara: ovalada y hundida por delante
function pala(ancho, alto, hondo, grueso) {
  const g = new THREE.SphereGeometry(1, LIVIANO ? 18 : 28, LIVIANO ? 12 : 18), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); P.setXYZ(i, x * ancho * (1 - 0.16 * y), y * alto, z * grueso - z * z * hondo); }
  g.computeVertexNormals(); return g;
}
const punta = (k, desde = 0.95) => (k > desde ? Math.sqrt(Math.max(0.02, 1 - ((k - desde) / (1 - desde)) ** 2)) : 1); // el extremo redondeado de un mango
export const FORMAS = {
  cuchara: () => juntar([[pala(0.42, 0.62, 0.16, 0.035), [0, 0.62, 0]], [vara(1.1, LEN, (k) => (0.075 + 0.1 * k * k) * punta(k), () => 0.04)]]),
  cuchara_plastico: () => juntar([[pala(0.42, 0.62, 0.15, 0.06), [0, 0.62, 0]], [vara(1.08, LEN, (k) => (0.11 + 0.05 * k) * punta(k), () => 0.065)]]),
  palo: () => juntar([[pala(0.42, 0.62, 0.1, 0.1), [0, 0.62, 0]], [vara(1.08, LEN, (k) => (0.13 - 0.025 * Math.sin(k * Math.PI)) * punta(k, 0.97), (k) => (0.13 - 0.025 * Math.sin(k * Math.PI)) * punta(k, 0.97))]]),
  regla: () => {
    const s = new THREE.Shape([[-0.31, -0.035], [0.27, -0.035], [0.31, 0], [0.31, 0.035], [-0.31, 0.035]].map(([x, y]) => new THREE.Vector2(x, y)));
    return juntar([[new THREE.ExtrudeGeometry(s, { depth: LEN, steps: 24, bevelEnabled: false }), [0, 0, 0], [-Math.PI / 2, 0, 0]]]);
  },
  // un clip que se enderezó: queda la última curva
  clip: () => juntar([[manga([[0, 0, 0], [0, 1.5, 0], [0, 3, 0], [0, 4.2, 0], [0.05, 4.75, 0], [0.22, 5.1, 0], [0.4, 4.9, 0], [0.42, 4.5, 0], [0.42, 4.15, 0]], 0.045, 8, 56)]]),
  alambre: () => juntar([[vara(0, LEN, () => 0.07, () => 0.07, 12)]]),
};
// rayas de una regla: sin números, de medio en medio
const geoRayasRegla = () => juntar(Array.from({ length: 19 }, (_, i) => { const L = (i + 1) % 5 ? 0.12 : 0.22; return [new THREE.BoxGeometry(L, 0.014, 0.004), [0.26 - L / 2, ((i + 1) * LEN) / 20, 0.037]]; }));

export function escenaCalor(app, grupo, zona = app.panel) {
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };
  const kit = { raiz, guardar: (x) => { des.push(x); return x; } }; // el dueño de las piezas del laboratorio
  const st = { t: 0, termica: false, particulas: true, arrastre: null, ultimo: null };

  // taza de loza con agua caliente
  const TX = -3.9, TR = 1.5, TH = 2.5, AGUA_Y = MESA + 2.0;
  const taza = tazaDe(kit, { r: TR, alto: TH, x: TX, y: MESA, material: mat({ color: '#F4F1EA', roughness: 0.35 }), color: '#7FB6E6', opacidad: 0.4 });
  taza.liq.nivel(AGUA_Y - MESA);
  const matAgua = taza.liq.mat;
  const etTaza = letrero('Agua caliente (80 °C)', 0.5); etTaza.position.set(TX, MESA - 0.75, 2.2); raiz.add(etTaza);
  const vapor = velo(kit, { x: TX, y: AGUA_Y + 0.25, ancho: 1.7, alto: 2.9, r: 0.55 });

  // soporte de madera para los objetos
  const RX0 = 0.4, RDX = 1.3;
  mesa(kit, { ancho: 20, fondo: 4.6, alto: 0.34, x: -0.85, y: MESA, apoyos: [[TX + 0.85, 0, TR * 0.95], [RX0 + RDX * 3 + 0.85, 0, 4.9, 0.75]] });
  const soporte = new THREE.Mesh(cajita(RDX * 7 + 0.4, 0.55, 1.0, 0.07), mat({ color: '#8C6239', roughness: 0.8 })); des.push(soporte.geometry);
  soporte.position.set(RX0 + RDX * 3, MESA + 0.275, 0); raiz.add(soporte);
  const hoyos = new THREE.Mesh(juntar(Array.from({ length: 7 }, (_, i) => [new THREE.CircleGeometry(1, 24), [i * RDX, 0, 0], [-Math.PI / 2, 0, 0], [0.4, 0.22, 1]])), mat({ color: '#3E2A17', roughness: 1 })); des.push(hoyos.geometry);
  hoyos.position.set(RX0, MESA + 0.555, 0); raiz.add(hoyos);

  /* objetos */
  const geoRayas = kit.guardar(geoRayasRegla()), matRayas = mat({ color: '#2B3445', roughness: 0.8 }), geoLenteja = kit.guardar(torno([[0, -0.5], [0.45, -0.42], [0.8, -0.22], [1, 0], [0.8, 0.22], [0.45, 0.42], [0, 0.5]], 20));
  const geoCaja = new THREE.BoxGeometry(1, 1, 1); des.push(geoCaja);
  const matInv = new THREE.MeshBasicMaterial({ visible: false }); des.push(matInv);
  const _v = new THREE.Vector3(), _c = new THREE.Color(), _t = new THREE.Color();
  function construir(o) {
    const g = new THREE.Group();
    const partes = [new THREE.Mesh(kit.guardar(FORMAS[FORMAS[o.id] ? o.id : o.forma]()), mat({ color: '#FFFFFF', metalness: o.metal * 0.5, roughness: o.rug, vertexColors: true }))];
    if (o.forma === 'regla') g.add(new THREE.Mesh(geoRayas, matRayas));
    // posición relativa (0 abajo, 1 arriba) de cada vértice, para pintarlo según su temperatura
    partes.forEach(m => {
      g.add(m); m.updateMatrix();
      const pos = m.geometry.attributes.position;
      const s = new Float32Array(pos.count);
      for (let i = 0; i < pos.count; i++) { _v.fromBufferAttribute(pos, i).applyMatrix4(m.matrix); s[i] = THREE.MathUtils.clamp(_v.y / LEN, 0, 1); }
      m.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3));
      m.userData.s = s; m.userData.obj = o;
    });
    // gotita de mantequilla con una lenteja pegada
    const mant = new THREE.Mesh(GEO.esferaB, mat({ color: '#F6E27A', roughness: 0.4 })); mant.scale.set(0.26, 0.16, 0.2);
    const ancho = o.forma === 'regla' ? 0.08 : o.forma === 'palo' ? 0.16 : 0.1;
    mant.position.set(0, S_MANT * LEN, ancho); g.add(mant);
    const lenteja = new THREE.Mesh(geoLenteja, mat({ color: '#C47A2C', roughness: 0.6 })); lenteja.scale.set(0.16, 0.09, 0.16); lenteja.rotation.x = Math.PI / 2;
    raiz.add(lenteja);
    // zona invisible para tomar el objeto con el mouse (los clips y alambres son muy delgados)
    const hit = new THREE.Mesh(geoCaja, matInv); hit.scale.set(0.75, LEN, 0.5); hit.position.y = LEN / 2; hit.userData.obj = o; g.add(hit);
    o.g = g; o.partes = partes; o.mant = mant; o.lenteja = lenteja; o.ancho = ancho; o.hit = hit;
    o.pintado = null; // los objetos se comparten entre visitas: la malla nueva hay que pintarla de nuevo
    raiz.add(g);
  }
  // En qué piso de la escalera va cada nombre y desde dónde crece (0: hacia la derecha; 1: hacia la izquierda). En un celular vertical los
  // nombres largos no caben hacia la derecha: crecen hacia la izquierda y el del último objeto va más arriba, así ninguna línea guía cruza otro nombre
  const ESCALERA = { ancha: [[0, 1, 0, 3, 2, 1, 0], [0.5, 0.5, 0.5, 0.1, 0.1, 0.1, 0.2]], alta: [[0, 1, 0, 2, 3, 4, 5], [0.5, 0.5, 0.5, 0.92, 0.92, 0.92, 0.92]] };
  let nombresAlta = null;
  function repartirNombres() {
    const alta = altaLibre(app); if (alta === nombresAlta) return; nombresAlta = alta;
    const [pisos, lado] = ESCALERA[alta ? 'alta' : 'ancha'];
    // en el celular vertical la escala de la lupa va arriba del aro, bajo su título: abajo la cruzaban el mango y los objetos de la taza
    etLupa.position.y = LY + (alta ? 4.15 : 2.75); etLupa2.position.y = LY + (alta ? 3.2 : -2.65);
    OBJETOS.forEach((o, i) => { o.et.userData.piso = pisos[i]; o.et.center.x = lado[i]; if (o.et.userData.lt) o.et.userData.lt.centro.x = lado[i]; });
  }
  OBJETOS.forEach((o, i) => {
    construir(o);
    o.rack = new THREE.Vector3(RX0 + i * RDX, MESA + 0.08, 0);
    // los nombres largos van en escalera, cada uno parte sobre su objeto y una línea fina baja hasta él: así no se pisan
    o.et = letrero(o.corto, 0.44);
    o.et.userData.ancla = new THREE.Vector3(); raiz.add(o.et);
  });

  // puntos que muestran el calor subiendo por el objeto
  const geoPunto = new THREE.SphereGeometry(1, 8, 6); des.push(geoPunto);
  const puntos = new THREE.InstancedMesh(geoPunto, mat({ color: '#FF7A2F', emissive: new THREE.Color('#FF5A1F'), emissiveIntensity: 0.6 }), 160);
  puntos.count = 0; puntos.frustumCulled = false; raiz.add(puntos);

  // lupa: las partículas del objeto vibran más donde está más caliente
  const LX = -8.3, LY = 3.9, LR = 2.3;
  const lupa = lupaKit(kit, { x: LX, y: LY, r: LR, largo: 0.8, tono: '#2B3445', disco: '#F3F7FC' }).g;
  // una sola malla para las 36 partículas
  const bolitas = copias(kit.guardar, new THREE.SphereGeometry(1, LIVIANO ? 12 : 18, LIVIANO ? 8 : 12), mat({ color: '#FFFFFF', roughness: 0.4 }), 36, lupa);
  const parts = [];
  for (let f = 0; f < 4; f++) for (let c = 0; c < 9; c++) {
    parts.push({ base: new THREE.Vector3(-1.6 + c * 0.4, -0.6 + f * 0.4, (f + c) % 2 ? 0.34 : 0.02), lugar: new THREE.Vector3(), s: 0.15 + (c / 8) * 0.8, fase: rnd(0, 6) });
  }
  const apartar = crearApartar(parts.map((p) => p.lugar), 0.19); // al vibrar se empujan, sin meterse una en otra
  const etLupa = letrero('Partículas del objeto', 0.42); etLupa.position.set(LX, LY + 2.75, 0); raiz.add(etLupa);
  const etLupa2 = letrero('← más caliente      más frío →', 0.32, { color: '#5B667A' }); etLupa2.position.set(LX, LY - 2.65, 0.2); raiz.add(etLupa2);

  // anillo que marca el objeto que se está mirando con la lupa
  const marca = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 40), mat({ color: '#1E6BFF', emissive: new THREE.Color('#1E6BFF'), emissiveIntensity: 0.5 }));
  des.push(marca.geometry); marca.rotation.x = Math.PI / 2; marca.visible = false; raiz.add(marca);

  /* panel y controles (los botones pasan solos a la barra de abajo) */
  const tbody = h('tbody');
  zona.append(
    texto('El calor pasa de un cuerpo caliente a uno frío. En un sólido viaja por <b>conducción</b>: las partículas que reciben energía vibran más y empujan a sus vecinas.'),
    seccion('Pruebe con el mouse', lista([
      'Arrastre un objeto a la taza con agua caliente, o meta todos.',
      'Prediga: ¿en cuál se derrite primero la mantequilla y se cae la lenteja?',
      'Use la cámara térmica para ver cómo aumenta la <b>temperatura</b> a lo largo de cada objeto.',
    ])),
    h('div', { class: 'acciones' }, boton('Meter todos a la taza', () => { OBJETOS.forEach(o => { if (!o.enTaza) meter(o); }); st.ultimo = OBJETOS[0]; }, 'primario')),
    interruptor('Cámara térmica', false, (v) => { st.termica = v; }),
    interruptor('Lupa de partículas', true, (v) => { st.particulas = v; lupa.visible = v; etLupa.visible = v; etLupa2.visible = v; }),
    h('div', { class: 'acciones' }, boton('Reiniciar', () => reiniciar())),
    seccion('Tiempos', h('div', { class: 'tabla-env' }, h('table', { class: 'tablita compacta' }, h('thead', {}, h('tr', {}, h('th', {}, 'Objeto'), h('th', {}, 'Material'), h('th', {}, 'Se cayó'))), tbody))),
    texto('El color indica la temperatura; las partículas no cambian de color ni de tamaño: solo se mueven más.', 'suave'),
    texto('Los metales son <b>buenos conductores</b> del calor; la madera y el plástico son <b>aislantes</b>. Por eso las ollas son de metal y sus mangos, de madera o plástico.', 'suave'),
  );
  const ESPERA = 30; // segundos sin derretirse para darlo por aislante
  const clase = (o) => (o.tipo === 'metal' ? 'conductor' : 'aislante');
  const segundos = (t) => `${t.toFixed(1).replace('.', ',')} s`;
  // terminó la carrera: todo lo que está en la taza ya cayó o lleva mucho rato sin caer
  const terminado = () => {
    const dentro = OBJETOS.filter(o => o.enTaza);
    return dentro.length > 0 && dentro.every(o => o.cayo != null || st.t - o.tEntrada > ESPERA);
  };
  // primero los que cayeron (del más rápido al más lento) y después el resto
  const porTiempo = () => [...OBJETOS].sort((a, b) => (a.cayo ?? 1e9) - (b.cayo ?? 1e9) || (b.enTaza ? 1 : 0) - (a.enTaza ? 1 : 0));
  function pintarTabla() {
    tbody.innerHTML = '';
    const fin_ = terminado();
    (fin_ ? porTiempo() : OBJETOS).forEach(o => {
      const juzgado = fin_ && (o.cayo != null || o.enTaza);
      tbody.append(h('tr', { class: o.cayo != null ? 'ok' : '' }, h('td', {}, o.nombre),
        h('td', {}, juzgado ? h('span', { class: `conduce ${clase(o)}` }, clase(o)) : o.tipo),
        h('td', {}, o.cayo != null ? segundos(o.cayo) : o.enTaza ? (st.t - o.tEntrada > ESPERA ? 'no se derrite' : 'esperando…') : '·')));
    });
  }

  // pizarra con el orden en que se cayeron las lentejas
  const podio = [];
  const PX = -2.4;
  const etPodio = letrero('Orden de llegada del calor', 0.44); etPodio.position.set(PX, 6.4, 0); etPodio.visible = false; raiz.add(etPodio);
  function ponerPodio() {
    podio.splice(0).forEach(s => { raiz.remove(s); s.material.dispose(); });
    const fin_ = terminado();
    const filas = porTiempo().filter(o => o.cayo != null || (fin_ && o.enTaza));
    etPodio.visible = filas.length > 0;
    filas.forEach((o, i) => {
      const txt = (o.cayo != null ? `${i + 1}.º ${o.nombre}: ${segundos(o.cayo)}` : `${o.nombre}: no se derritió`) + (fin_ ? ` · ${clase(o)}` : '');
      const color = fin_ && clase(o) === 'aislante' ? { color: '#1D4ED8', borde: '#BFD3F9' } : { color: '#B4411A', borde: '#F1C7B4' };
      const s = letrero(txt, 0.4, color);
      s.position.set(PX, 5.8 - i * 0.48, 0); raiz.add(s); podio.push(s);
    });
  }
  let ultimaRev = 0, yaTermino = false;

  /* lógica */
  function libreEnTaza() {
    const usados = OBJETOS.filter(o => o.enTaza).map(o => o.hueco);
    for (let i = 0; i < 7; i++) if (!usados.includes(i)) return i;
    return 0;
  }
  function meter(o) {
    if (!o.enTaza) { sonido.tocar('gota'); sonido.tocar('metal:suave', { nivel: 0.6 }); }
    o.enTaza = true; o.hueco = libreEnTaza(); o.tEntrada = st.t; st.ultimo = o; o.tFrente = null; o.tCaida = null;
    const a = (o.hueco / 7) * Math.PI * 2 + 0.3;
    o.meta = { p: new THREE.Vector3(TX + Math.cos(a) * 0.55, MESA + 0.2, Math.sin(a) * 0.55), rz: -Math.cos(a) * 0.22, rx: Math.sin(a) * 0.22 };
    pintarTabla();
  }
  function sacar(o) { o.enTaza = false; o.meta = { p: o.rack.clone(), rz: 0, rx: 0 }; pintarTabla(); }
  function reiniciar() {
    OBJETOS.forEach(o => {
      o.T = new Float32Array(NS).fill(T_AMB); o.enTaza = false; o.cayo = null; o.hueco = -1; o.tFrente = null; o.tCaida = null;
      o.meta = { p: o.rack.clone(), rz: 0, rx: 0 }; o.g.position.copy(o.rack); o.g.rotation.set(0, 0, 0);
      o.mant.scale.set(0.26, 0.16, 0.2); o.mant.material.opacity = 1; o.mant.material.transparent = false; o.mant.visible = true;
      o.lenteja.userData = { estado: 'pegada', vy: 0 };
    });
    st.ultimo = null; pintarTabla(); ponerPodio();
  }
  const Tde = (o, s) => { const x = THREE.MathUtils.clamp(s * (NS - 1), 0, NS - 1), i = Math.floor(x), f = x - i; return o.T[i] * (1 - f) + o.T[Math.min(i + 1, NS - 1)] * f; };
  const sInm = (o) => (o.enTaza && o.g.position.distanceTo(o.meta.p) < 0.3 ? THREE.MathUtils.clamp((AGUA_Y - o.g.position.y) / LEN, 0, 1) : 0);

  reiniciar();
  const PLANO = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const _p = new THREE.Vector3(), _w = new THREE.Vector3();
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), PEGADA = new THREE.Vector3(0, 0, 0.12);
  const tocar = (ray) => { const hit = ray.intersectObjects(OBJETOS.map(o => o.hit), false)[0]; return hit ? hit.object.userData.obj : null; };

  const escena = {
    alPasar(ray) { return !!tocar(ray); },
    alPresionar(ray) {
      const o = tocar(ray);
      if (!o || !ray.ray.intersectPlane(PLANO, _p)) return false;
      st.arrastre = { o, off: o.g.position.clone().sub(_p).setZ(0), meta: o.g.position.clone() };
      st.ultimo = o;
      if (o.enTaza) { o.enTaza = false; pintarTabla(); }
      return true;
    },
    alArrastrar(ray) { if (st.arrastre && ray.ray.intersectPlane(PLANO, _p)) st.arrastre.meta.copy(_p).add(st.arrastre.off).setZ(0); },
    alSoltar() {
      const a = st.arrastre; st.arrastre = null;
      if (!a) return;
      const o = a.o, p = o.g.position;
      if (Math.abs(p.x - TX) < TR + 0.9 && p.y > MESA - 0.5) meter(o); else sacar(o);
    },
    actualizar(dt, t) {
      lupa.quaternion.copy(app.camera.quaternion); // la lupa mira siempre a la cámara
      st.t += dt;
      dt = Math.min(dt, 1 / 20);
      vapor.vivir(t, 1);
      repartirNombres();
      let nPuntos = 0;
      OBJETOS.forEach(o => {
        // movimiento: la mano o hacia su lugar (taza o soporte)
        if (st.arrastre && st.arrastre.o === o) {
          o.g.position.lerp(st.arrastre.meta, Math.min(1, dt * 16)); o.g.position.y = Math.max(o.g.position.y, MESA + 0.1);
          o.g.rotation.z += (0 - o.g.rotation.z) * Math.min(1, dt * 8); o.g.rotation.x += (0 - o.g.rotation.x) * Math.min(1, dt * 8);
        } else {
          o.g.position.lerp(o.meta.p, Math.min(1, dt * 6));
          o.g.rotation.z += (o.meta.rz - o.g.rotation.z) * Math.min(1, dt * 6); o.g.rotation.x += (o.meta.rx - o.g.rotation.x) * Math.min(1, dt * 6);
        }
        // conducción del calor a lo largo del objeto
        const si = sInm(o), nInm = Math.round(si * NS);
        const sub = Math.max(1, Math.ceil(dt * o.D / 0.4));
        const h_ = dt / sub, T = o.T;
        for (let k = 0; k < sub; k++) {
          for (let i = 0; i < nInm; i++) T[i] += (T_AGUA - T[i]) * Math.min(1, h_ * 8);
          const nuevo = T.slice();
          for (let i = 0; i < NS; i++) {
            const izq = T[Math.max(0, i - 1)], der = T[Math.min(NS - 1, i + 1)];
            nuevo[i] += h_ * (o.D * (izq + der - 2 * T[i]) - (si ? 0.012 : 0.05) * (T[i] - T_AMB));
          }
          T.set(nuevo);
        }
        // colores: natural o cámara térmica
        const base = _c.set(o.color);
        if (st.termica || o.pintado !== 'natural') o.partes.forEach(m => {
          const col = m.geometry.attributes.color, s = m.userData.s;
          for (let i = 0; i < s.length; i++) {
            const c = st.termica ? colorTermico(Tde(o, s[i]), _t) : base;
            col.setXYZ(i, c.r, c.g, c.b);
          }
          col.needsUpdate = true;
        });
        o.pintado = st.termica ? 'termica' : 'natural';
        // mantequilla y lenteja
        o.g.updateMatrixWorld();
        // un solo frente, con el umbral de fusión de la mantequilla: lo usan los puntos que suben y la caída de la lenteja
        const fr = frente(o.T, si, T_FUNDE);
        if (si > 0 && o.tFrente == null && fr >= S_MANT - 1e-9) o.tFrente = st.t;
        const len = o.lenteja.userData;
        if (len.estado === 'pegada') {
          o.lenteja.position.copy(o.mant.position).add(PEGADA).applyMatrix4(o.g.matrixWorld);
          o.lenteja.rotation.set(Math.PI / 2 + o.g.rotation.x, 0, o.g.rotation.z);
          if (caeLenteja(o.T, Math.max(si, 1e-6), S_MANT, T_FUNDE)) {
            len.estado = 'cae'; len.vy = 0; o.tCaida = st.t; if (o.tFrente == null) o.tFrente = st.t;
            o.cayo = o.enTaza ? st.t - o.tEntrada : null;
            o.mant.material.transparent = true;
            if (o.cayo != null) { ponerPodio(); aviso(`${o.nombre}: la mantequilla se derritió y la lenteja cayó a los ${o.cayo.toFixed(1).replace('.', ',')} s.`, 'ok', 3500, { explica: true }); }
            pintarTabla();
          }
        } else if (len.estado === 'cae') {
          len.vy -= 9.8 * dt; o.lenteja.position.y += len.vy * dt; o.lenteja.rotation.x += dt * 6;
          const sobreTaza = Math.hypot(o.lenteja.position.x - TX, o.lenteja.position.z) < TR;
          const piso = sobreTaza ? AGUA_Y - 0.05 : MESA + 0.03;
          if (o.lenteja.position.y <= piso) { o.lenteja.position.y = piso; len.estado = 'suelo'; sonido.tocar('choque', { x: 0.7 }); o.lenteja.rotation.set(Math.PI / 2, 0, 0); }
        }
        if (len.estado !== 'pegada') { o.mant.scale.x = Math.max(0.14, o.mant.scale.x - dt * 0.06); o.mant.scale.y = Math.max(0.05, o.mant.scale.y - dt * 0.05); o.mant.material.opacity = Math.max(0.55, o.mant.material.opacity - dt * 0.2); }
        // etiquetas: el nombre sobre el objeto
        _w.set(0, LEN + 0.45, 0).applyMatrix4(o.g.matrixWorld);
        o.et.userData.ancla.copy(_w).y -= 0.35;
        o.et.position.copy(_w).y += o.et.userData.piso * Math.max(0.6, o.et.scale.y * 1.06); // en un celular la letra es más alta: el piso también
        o.et.visible = !o.enTaza || !!(st.arrastre && st.arrastre.o === o); // dentro de la taza no se pisan los nombres
        // puntos de calor subiendo desde el agua
        if (si > 0) {
          const n = Math.min(12, Math.round((fr - si) * 30));
          for (let j = 0; j < n && nPuntos < 160; j++) {
            const u = ((st.t * (0.15 + Math.sqrt(o.D) * 0.12) + j / Math.max(n, 1)) % 1);
            const s = si + (fr - si) * u;
            _w.set(0, s * LEN, o.ancho + 0.04).applyMatrix4(o.g.matrixWorld);
            mm.compose(_w, q, sc.setScalar(0.07)); puntos.setMatrixAt(nPuntos++, mm);
          }
        }
      });
      puntos.count = nPuntos; puntos.instanceMatrix.needsUpdate = true;
      if (terminado() !== yaTermino) { yaTermino = !yaTermino; pintarTabla(); ponerPodio(); }
      else if (st.t - ultimaRev > 2) { ultimaRev = st.t; if (OBJETOS.some(o => o.enTaza && o.cayo == null)) pintarTabla(); }
      // agua en la cámara térmica
      matAgua.color.set(st.termica ? '#E0301E' : '#7FB6E6');
      // lupa: partículas del último objeto puesto en la taza
      const o = st.ultimo;
      parts.forEach((p, i) => {
        const T = o ? Tde(o, p.s) : T_AMB;
        const amp = 0.02 + 0.13 * THREE.MathUtils.clamp((T - T_AMB) / (T_AGUA - T_AMB), 0, 1);
        const irregular = o && o.tipo !== 'metal' ? 0.06 : 0;
        p.lugar.set(p.base.x + Math.sin(t * 23 + p.fase) * amp + Math.sin(i * 7.1) * irregular, p.base.y + Math.cos(t * 19 + p.fase * 1.3) * amp + Math.cos(i * 3.3) * irregular, p.base.z);
        bolitas.malla.setColorAt(i, colorTermico(T, _t));
      });
      apartar();
      bolitas.poner((i) => [parts[i].lugar.x, parts[i].lugar.y, parts[i].lugar.z, 0.19]); bolitas.malla.instanceColor.needsUpdate = true;
      if (o && st.particulas) cambiarTexto(etLupa, `Partículas: ${o.nombre.toLowerCase()}`, OPT);
      else if (!o) cambiarTexto(etLupa, 'Partículas del objeto', OPT);
      marca.visible = !!o && st.particulas;
      if (marca.visible) marca.position.set(0, LEN * 0.55, 0).applyMatrix4(o.g.matrixWorld);
    },
    salir() { des.forEach(x => x.dispose()); puntos.dispose(); app.extra.calor = null; },
    caja: () => new THREE.Box3(new THREE.Vector3(-10.9, -4, -2.3), new THREE.Vector3(9.2, 6.9, 2.3)),
    dir: new THREE.Vector3(0, 0.2, 1),
  };
  // ganchos de las pruebas (Fase 10D): meter un objeto en la taza, avanzar el tiempo y leer cuándo llegó el frente y cuándo cayó la lenteja
  const buscar = (id) => OBJETOS.find((x) => x.id === id);
  app.extra.calor = {
    meter: (id) => { const o = buscar(id); if (o) { meter(o); o.g.position.copy(o.meta.p); } },
    avanzar: (seg, paso = 0.05) => { for (let k = 0; k < Math.round(seg / paso); k++) escena.actualizar(paso, st.t + paso); },
    tiempos: (id) => { const o = buscar(id); return o ? { entra: o.tEntrada, frente: o.tFrente, cae: o.tCaida } : null; },
    // segundos entre que el frente visible llega a la altura de la mantequilla y la lenteja cae (99 si aún no cayó)
    desfaseLenteja: (id) => { const o = buscar(id); return o && o.tCaida != null && o.tFrente != null ? o.tCaida - o.tFrente : 99; },
    tiempoCaida: (id) => { const o = buscar(id); return o && o.tCaida != null && o.tEntrada != null ? o.tCaida - o.tEntrada : null; },
  };
  return escena;
}
