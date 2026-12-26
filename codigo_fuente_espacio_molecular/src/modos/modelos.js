// Tema 2 · Los modelos atómicos, con sus experimentos
import * as THREE from 'three';
import { h, alAncho, aviso, seccion, segmentado, interruptor, boton, num, pestanasTeclado, ponerTexto, enTope } from '../ui.js';
import { EL, porZ, configuracion, porNivel } from '../quimica.js';
import { GEO, matColor, matElemento, spriteTexto, cambiarTexto, ponerCilindro, alFrente } from '../graficos.js';
import { reiniciarUI, liberarGrupo, propia, texto, lista, rnd, encuadrar, encuadrarVisible, letrero, capasElectrones, COLOR_CAPA, reenviarEscena, guardaRespuesta } from './comun.js';
import { torno, cajita, geoViga, copias, juntar, manga } from '../piezas.js';
import { LIVIANO } from '../dispositivo.js';
import { escenaCuatro } from './escenas/cuatro.js';
import { esAlta } from './escenas/taller.js';
import { tableroModelos, juegoModelos } from './escenas/comparar_modelos.js';
import { escenaLeyes } from './escenas/leyes.js';
import { escenaMillikan, escenaChadwick } from './escenas/carga_neutron.js';
import { tuboRayos } from './escenas/tubo_rayos.js';
import { montajeRutherford, montajeEspectro, montajeRendijas, peanaOrbital, PIE_ORBITAL, pedestal, trozo, materia, losa } from './escenas/montajes_atomo.js';
import { sonido } from '../sonido.js';
import { crearRitmo, pulso } from '../sonido_app.js';

// escenas nuevas que se manejan solas (actualizar, salir)
const ESCENAS = { cuatro: escenaCuatro, leyes: escenaLeyes, millikan: escenaMillikan, chadwick: escenaChadwick };

const LINEA = [
  ['cuatro', 'Los cuatro elementos', 'Empédocles · Aristóteles'], ['democrito', 'Demócrito y Leucipo', 's. V a. C.'], ['leyes', 'Lavoisier y Proust', '1789 · 1799'], ['dalton', 'Dalton', '1808'], ['thomson', 'Thomson', '1897-1904'],
  ['millikan', 'Millikan', '1909'],
  ['rutherford', 'Rutherford', '1911'], ['bohr', 'Bohr', '1913'], ['cuantico', 'Mecanocuántico', '1926'], ['chadwick', 'Chadwick', '1932'],
  ['comparar', 'Comparar modelos', 'Resumen'],
];

let grupo = null, sub = null, est = {}, tablero = null;
let dibBohr = null; // vuelve a pintar el panel de Bohr cuando se elige un nivel en 3D
const col = { proton: '#E5484D', neutron: '#9AA3B2', electron: '#2B6FE0', oro: '#E0B23A' };
const OPT_ETQ = { color: '#17202E', fondo: 'rgba(255,255,255,0.94)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18 };
const etq = (t, alto = 0.5, extra = {}) => spriteTexto(t, alto, { ...OPT_ETQ, ...extra });
const suave = (k) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };

// Núcleo como racimo de esferas: protones y neutrones, cada grupo en una sola malla
function nucleo(Z, N, r = 0.22) {
  const g = new THREE.Group();
  const tot = Z + N;
  const R = r * Math.cbrt(tot) * 1.05;
  const pts = [];
  for (let i = 0; i < tot; i++) {
    const k = (i + 0.5) / tot, phi = Math.acos(1 - 2 * k), th = Math.PI * (1 + Math.sqrt(5)) * i;
    const rr = R * Math.cbrt(k);
    pts.push(new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi)).multiplyScalar(rr));
  }
  const orden = pts.map((p, i) => i).sort(() => Math.random() - 0.5);
  for (const [cuales, color] of [[orden.slice(0, Z), col.proton], [orden.slice(Z), col.neutron]]) {
    if (cuales.length) copias(guardar, new THREE.SphereGeometry(1, LIVIANO ? 14 : 18, LIVIANO ? 10 : 12), matColor(color), cuales.length, g).poner((i) => [...pts[cuales[i]].toArray(), r]);
  }
  return g;
}

function electron(r = 0.14) {
  const m = new THREE.Mesh(GEO.esfera, matColor(col.electron, { emissive: new THREE.Color('#1A3FA0'), emissiveIntensity: 0.3 }));
  m.scale.setScalar(r);
  return m;
}

/* ---------- par Experimento | Modelo, igual en todos los modelos ---------- */
// dibujar(app, v) arma la escena en est.g · extra(caja, v) pone lo propio de esa vista en el panel
function conPar(app, { dibujar, extra, antes = [], despues = [] }) {
  const caja = h('div', { class: 'par-extra' });
  const poner = (v) => { soltarPiezas(); liberarGrupo(app, est.g); app.ficha.ocultar(); app.limitarGiro(null); app.soltarEncuadre(); dibujar(app, v); caja.innerHTML = ''; extra(caja, v); };
  const seg = segmentado([['experimento', 'Experimento'], ['modelo', 'Modelo']], 'experimento', poner, 'par-vista');
  seg.setAttribute('aria-label', 'Experimento o modelo');
  app.panel.append(...antes, seccion('Vista', seg), caja, ...despues);
  poner('experimento');
}
// lo que una vista armó con las piezas del laboratorio se suelta antes de cambiar de vista y al salir
function soltarPiezas() { if (est.des) { est.des.forEach((x) => x.dispose()); est.des = null; } }
const guardar = (x) => { est.des.push(x); return x; };
function lienzo(datos) {
  soltarPiezas(); est = datos; est.des = [];
  const g = new THREE.Group(); grupo.add(g); est.g = g;
  return g;
}

/* ---------- Demócrito ---------- */
// cada corte dura 2,5 s: aparece la línea roja por donde se corta, el trozo se parte y los pedazos se separan
const CORTES = 4, T_CORTE = 2.5, T_LINEA = 0.8, T_PARTIR = 1.5;
function dividir(app) {
  const g = lienzo({ app, nivel: 0, t: T_CORTE, ini: [], abre: [], fin: [], antes: null, lado: 4 });
  const max = 512;
  const cubos = new THREE.InstancedMesh(trozo(), materia(guardar), max);
  const esferas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, LIVIANO ? 8 : 10, LIVIANO ? 6 : 7), new THREE.MeshStandardMaterial({ color: '#A97F55', roughness: 0.4 }), max);
  const lineas = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#C8102E', transparent: true, depthWrite: false, toneMapped: false }), max * 3);
  for (const m of [cubos, esferas, lineas]) { m.userData.propio = true; m.frustumCulled = false; }
  lineas.userData.corte = true; lineas.count = 0;
  g.add(cubos, esferas, lineas);
  est.cubos = cubos; est.esferas = esferas; est.lineas = lineas;
  est.base = pedestal(g, guardar);
  const titulo = etq('¿Se puede dividir la materia para siempre?', 0.6);
  titulo.position.set(0, 5.6, 0); g.add(titulo);
  est.contador = etq('Todavía sin dividir', 0.6, { color: '#7A1020', borde: '#F2C1C4', depthTest: false, orden: 20 });
  est.contador.position.set(0, -7.2, 0); g.add(est.contador);
  est.titulo = titulo;
  ponerNivel(0);
  ponerTitulos(1);
  // en el Modo docente los cortes van solos, uno tras otro, hasta llegar a los átomos
  Object.assign(app.ganchos, {
    cortar: () => { ponerNivel(1); est.cadena = true; },
    corriendo: () => !!est.cadena,
    completar: () => { if (!est.cadena) return; est.cadena = false; ponerNivel(CORTES); est.t = T_CORTE; pintarTrozos(); ponerTitulos(1); terminarCorte(); },
  });
  app.encuadrarLibre(cajaNivel(), new THREE.Vector3(0.1, 0.25, 1), 1.02);
}
// lugar de cada trozo después de n cortes (el cuarto ya no achica: deja ver los átomos separados)
function rejilla(n) {
  const div = Math.min(n, 3), k = 2 ** div, lado = 4 / k, sep = n >= CORTES ? 2.2 : 1 + 0.35 * div;
  const pos = [];
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) for (let l = 0; l < k; l++) {
    pos.push(new THREE.Vector3((i - (k - 1) / 2) * lado * sep, (j - (k - 1) / 2) * lado * sep, (l - (k - 1) / 2) * lado * sep));
  }
  return { pos, lado, k };
}
// los átomos como los imaginaban: distintas formas moviéndose en el vacío
const FORMAS = [
  { x: -6.5, color: '#4A90E2', n: 'Lisos y redondos', d: 'Resbalan unos sobre otros: por eso el agua fluye.' },
  { x: 0, color: '#7C8798', n: 'Con ganchos', d: 'Se enganchan entre sí: sólidos duros, como el hierro.', tono: '#5B667A', puntas: () => {
    const brazo = new THREE.Object3D();
    return juntar(Array.from({ length: 5 }, (_, i) => {
      brazo.rotation.set(0, i * 1.26, (i - 2) * 0.55);
      return [new THREE.TorusGeometry(0.42, 0.11, 8, 20, Math.PI * 1.35), new THREE.Vector3(1.25, 0, 0).applyEuler(brazo.rotation).toArray(), brazo.rotation.toArray().slice(0, 3)];
    }));
  } },
  { x: 6.5, color: '#E8822E', n: 'Con puntas', d: 'Pinchan la lengua: así explicaban el sabor ácido.', tono: '#C0601A', puntas: () => {
    const v = new THREE.IcosahedronGeometry(1, 0), pos = v.getAttribute('position'), hechos = [], puas = [], giro = new THREE.Object3D();
    for (let i = 0; i < pos.count; i++) {
      const d = new THREE.Vector3().fromBufferAttribute(pos, i).normalize();
      if (hechos.some(o => o.distanceTo(d) < 0.2)) continue;
      hechos.push(d);
      giro.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      puas.push([new THREE.ConeGeometry(0.28, 0.85, 12), d.clone().multiplyScalar(1.25).toArray(), giro.rotation.toArray().slice(0, 3)]);
    }
    v.dispose();
    return juntar(puas);
  } },
];
function formas(app) {
  const g = lienzo({ atomos: [], nombres: [], alta: null, app });
  FORMAS.forEach(f => {
    const puntas = f.puntas && guardar(f.puntas()); // los ganchos o las púas de un átomo, en una malla que comparten los cinco
    for (let i = 0; i < 5; i++) {
      const a = new THREE.Group(); a.add(new THREE.Mesh(GEO.esfera, matColor(f.color)));
      if (puntas) a.add(new THREE.Mesh(puntas, matColor(f.tono)));
      a.scale.setScalar(0.55);
      g.add(a); est.atomos.push({ a, base: new THREE.Vector3(), f: i * 1.7 + f.x, forma: f, i });
    }
    const t = etq(f.n, 0.55, { borde: f.color, depthTest: false, orden: 20 }); g.add(t); est.nombres.push(t);
  });
  est.titulo = etq('Entre los átomos solo hay vacío', 0.6); g.add(est.titulo);
  repartirFormas();
}
// las tres familias una al lado de la otra; en un celular vertical, una sobre otra y con sus átomos en fila (se ven al doble de tamaño)
function repartirFormas() {
  const alta = esAlta(est.app), g = est.g; if (alta === est.alta) return;
  est.alta = alta;
  const y0 = (f) => 4.1 - 4.6 * FORMAS.indexOf(f);
  est.atomos.forEach(({ a, base, forma: f, i }) => {
    if (alta) base.set((i - 2) * 1.95, y0(f) + [0.2, -0.3, 0.25, -0.25, 0.1][i], [0.3, -0.5, 0.5, -0.3, 0.2][i]);
    else base.set(f.x + [-1.5, 1.4, -0.2, -1.3, 1.5][i], [1.9, 1.5, 0, -1.6, -1.8][i], [0.3, -0.8, 0.8, -0.4, 0.2][i]);
    a.position.copy(base);
  });
  // vistas desde arriba, las gradas de más abajo muestran más su cubierta: su nombre va más separado
  est.nombres.forEach((t, j) => { agrandar(t, alta ? 0.72 : 0.55); t.position.set(alta ? 0 : FORMAS[j].x, alta ? y0(FORMAS[j]) - [2.45, 2.75, 3.1][j] : -5.05, 0); });
  agrandar(est.titulo, alta ? 0.8 : 0.6); est.titulo.position.set(0, alta ? 6.4 : 3.9, 0);
  // la base queda abajo: entre los átomos no hay nada
  if (est.base) g.remove(est.base);
  est.base = new THREE.Group(); g.add(est.base);
  losa(est.base, guardar, alta ? FORMAS.map((f) => y0(f) - 1.6) : [-3.45], alta ? 9.8 : 17.4, alta ? 1.2 : 3);
  if (alta) encuadrar(est.app, [-5.2, -8.6, -1], [5.2, 6.8, 1], [0.05, 0.12, 1], 1.02);
  else encuadrar(est.app, [-9.6, -5.4, -1], [9.6, 4.4, 1], [0.05, 0.12, 1], 1.02);
}
function democrito(app) {
  conPar(app, {
    antes: [
      texto('En el siglo V a. C., los filósofos griegos <b>Leucipo</b> y su discípulo <b>Demócrito</b> se preguntaron qué pasaría si se divide un trozo de materia una y otra vez.'),
      texto('Pensaron que se llegaría a partículas que ya no se pueden dividir. Las llamaron <b>átomos</b>, que en griego significa “sin división”.'),
    ],
    dibujar: (a, v) => (v === 'experimento' ? dividir(a) : formas(a)),
    extra: (caja, v) => {
      if (v === 'experimento') caja.append(
        seccion('Experimento mental', h('div', { class: 'acciones' }, boton('Dividir', cortarOtraVez), boton('Volver a empezar', () => ponerNivel(0)))),
        texto('No lo hicieron en un laboratorio: lo razonaron. Aristóteles rechazó la idea y defendió los cuatro elementos; su opinión se impuso durante casi 2000 años.', 'suave'));
      else caja.append(
        texto('Para los atomistas había átomos de muchas <b>formas y tamaños</b>, siempre en movimiento por el vacío. La forma explicaba cómo es cada cosa. Toque un átomo.'),
        texto('Estas ideas se conocen por lo que escribieron autores posteriores, como Aristóteles y Teofrasto.', 'suave'));
    },
  });
}
const agrandar = (s, alto) => { const k = alto / s.userData.alto; s.userData.alto = alto; s.scale.x *= k; s.scale.y *= k; };
// medio ancho de lo que se ve en cada nivel: los dos títulos y la cámara crecen junto con los trozos
const medioNivel = (n) => { const { pos, lado } = rejilla(n); return Math.abs(pos[0].x) + lado / 2; };
const ARRIBA = (m) => 1.2 * m + 0.75, ABAJO = (m) => -(2.2 * m + 0.15); // el contador va bajo el borde de adelante del pedestal
function cajaNivel() {
  const m = medioNivel(est.nivel);
  const x = Math.max(m * 1.42, 4.1); // gira: 1,42 es la diagonal; 4,1 es la mitad del título (en un celular vertical manda el ancho)
  return new THREE.Box3(new THREE.Vector3(-x, ABAJO(m) - 0.4, -0.5), new THREE.Vector3(x, ARRIBA(m) + 0.4, 0.5));
}
function ponerTitulos(k) {
  const a = est.medio, b = medioNivel(est.nivel), m = a + (b - a) * k;
  est.titulo.position.y = ARRIBA(m); est.contador.position.y = ABAJO(m);
  // la cámara se aleja al crecer: los dos letreros crecen con ella (el título, solo hasta donde cabe en un celular vertical)
  agrandar(est.contador, 0.6 * Math.max(1, m * 0.43)); agrandar(est.titulo, 0.6 * Math.max(1, esAlta(est.app) ? m * 0.345 : m * 0.43));
  est.base.position.y = -m; est.base.scale.setScalar(m * 1.38); // los trozos de abajo quedan apoyados en el pedestal
  if (k >= 1) est.medio = b;
}
function ponerNivel(n) {
  est.cadena = false;
  const fin = rejilla(n);
  est.medio = medioNivel(est.nivel);
  est.nivel = n; est.fin = fin.pos; est.lado = fin.lado; est.antes = n ? rejilla(n - 1) : null;
  if (!n) { est.ini = fin.pos; est.abre = fin.pos; est.t = T_CORTE; est.lineas.count = 0; }
  else {
    est.t = 0; sonido.tocar('quiebre', { nivel: 0.75 });
    est.app.anuncio.quitarAviso(); // el recuento anterior ya no vale
    if (n < CORTES) {
      // cada trozo nuevo parte dentro del trozo del que sale y primero se abre una rendija
      const m = fin.k / 2;
      est.ini = []; est.abre = [];
      for (let i = 0; i < fin.k; i++) for (let j = 0; j < fin.k; j++) for (let l = 0; l < fin.k; l++) {
        const p = est.antes.pos[((i >> 1) * m + (j >> 1)) * m + (l >> 1)];
        const d = new THREE.Vector3((i & 1) - 0.5, (j & 1) - 0.5, (l & 1) - 0.5).multiplyScalar(fin.lado);
        est.ini.push(p.clone().add(d)); est.abre.push(p.clone().addScaledVector(d, 1.3));
      }
    } else { est.ini = est.antes.pos; est.abre = est.antes.pos; }
    // la línea de corte: tres láminas rojas por el medio de cada trozo (en la cara se ven como líneas)
    const L = est.antes.lado * 0.975, gr = Math.max(0.045, est.antes.lado * 0.025);
    let c = 0;
    est.antes.pos.forEach((p) => {
      for (let eje = 0; eje < 3; eje++) {
        _s.set(L, L, L).setComponent(eje, gr);
        est.lineas.setMatrixAt(c++, _m4.compose(p, _q, _s));
      }
    });
    est.lineas.count = c; est.lineas.instanceMatrix.needsUpdate = true;
  }
  cambiarTexto(est.contador, n ? `División ${n} de ${CORTES}` : 'Todavía sin dividir', { ...OPT_ETQ, color: '#7A1020', borde: '#F2C1C4' });
  pintarTrozos();
  if (!n) ponerTitulos(1);
  est.app.cambiarEncuadre(cajaNivel());
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
function pintarTrozos() {
  const t = est.t, entero = est.antes && t < T_LINEA;
  const esAtomo = !entero && est.nivel >= CORTES;
  const lista = entero ? est.antes.pos : est.fin;
  const tam = entero ? est.antes.lado * 0.96 : est.lado * (esAtomo ? 0.95 : 0.96);
  const malla = esAtomo ? est.esferas : est.cubos;
  est.cubos.count = esAtomo ? 0 : lista.length;
  est.esferas.count = esAtomo ? lista.length : 0;
  _s.setScalar(tam);
  lista.forEach((p, i) => {
    if (entero) _p.copy(p);
    else if (t < T_PARTIR) _p.copy(est.ini[i]).lerp(est.abre[i], suave((t - T_LINEA) / (T_PARTIR - T_LINEA)));
    else _p.copy(est.abre[i]).lerp(p, suave((t - T_PARTIR) / (T_CORTE - T_PARTIR)));
    malla.setMatrixAt(i, _m4.compose(_p, _q, _s));
  });
  malla.instanceMatrix.needsUpdate = true;
  // la línea aparece, se queda un momento y se borra cuando el trozo ya se abrió
  const op = !est.antes ? 0 : t < T_LINEA ? Math.min(1, t / 0.35) : Math.max(0, 1 - (t - T_LINEA) / 0.35);
  est.lineas.material.opacity = op; est.lineas.visible = op > 0;
}
function actDemocrito(dt) {
  if (!est.fin) return;
  if (est.t < T_CORTE) {
    est.t = Math.min(T_CORTE, est.t + dt);
    pintarTrozos(); ponerTitulos(suave(est.t / T_PARTIR));
    if (est.t >= T_CORTE) terminarCorte();
  }
  est.g.rotation.y += dt * 0.12;
}
function terminarCorte() {
  if (est.cadena && est.nivel < CORTES) { ponerNivel(est.nivel + 1); est.cadena = true; return; }
  est.cadena = false;
  const n = est.nivel, total = est.fin.length;
  cambiarTexto(est.contador, `División ${n} de ${CORTES} · ${n >= CORTES ? 'átomos' : `${total} trozos`}`, { ...OPT_ETQ, color: '#7A1020', borde: '#F2C1C4' });
  if (n >= CORTES) sonido.tocar('nota', { x: 0.8 }); // hasta aquí llega: ya no se divide
  if (n >= CORTES) aviso('Llegamos a partículas que ya no se pueden dividir: los átomos, según Demócrito. En la realidad harían falta unas 27 divisiones seguidas, no 4.', 'ok', undefined, { explica: true });
  else aviso(`Ahora hay ${total} trozos. Cada uno sigue siendo la misma materia.`, 'info', 2400, { explica: true });
}
function cortarOtraVez() {
  if (est.nivel >= CORTES) { aviso('Ya son átomos: según Demócrito, no se pueden dividir más.', 'info'); return; }
  ponerNivel(est.nivel + 1);
}
function actFormas(dt, t) {
  repartirFormas();
  est.atomos.forEach(o => {
    o.a.position.set(o.base.x + Math.sin(t * 0.7 + o.f) * 0.45, o.base.y + Math.cos(t * 0.55 + o.f * 2) * 0.4, o.base.z);
    o.a.rotation.x += dt * 0.4; o.a.rotation.y += dt * 0.3;
  });
}

/* ---------- Dalton ---------- */
// bolitas de una molécula, en fila
function modeloFila(atomos) {
  const g = new THREE.Group();
  atomos.forEach(([s, r, x]) => { const e = new THREE.Mesh(GEO.esfera, matElemento(s)); e.scale.setScalar(r); e.position.x = x; g.add(e); });
  return g;
}
function daltonModelo(app) {
  const g = lienzo({});
  const els = [['H', 1, 0.55], ['C', 12, 0.85], ['N', 14, 0.9], ['O', 16, 0.95]];
  els.forEach(([s, m, r], i) => {
    const x = (i - 1.5) * 3;
    const e = new THREE.Mesh(GEO.esfera, matElemento(s)); e.scale.setScalar(r); e.position.set(x, 2.8, 0);
    const t = etq(`${EL[s].n} · masa ${m}`, 0.42); t.position.set(x, 2.8 + r + 0.6, 0);
    g.add(e, t);
  });
  const comp = [
    ['Monóxido de carbono (1 C : 1 O)', [['C', 0.85, -0.8], ['O', 0.95, 0.85]], -6],
    ['Dióxido de carbono (1 C : 2 O)', [['O', 0.95, -1.75], ['C', 0.85, 0], ['O', 0.95, 1.75]], 0],
    ['Agua según Dalton: HO', [['H', 0.55, -0.7], ['O', 0.95, 0.75]], 6],
  ];
  comp.forEach(([n, at, x0]) => {
    const m = modeloFila(at); m.position.set(x0, -1.6, 0); m.userData.gira = true;
    const t = etq(n, 0.4); t.position.set(x0, -3.2, 0); g.add(m, t);
  });
  encuadrarVisible(app, g, [0, 0.15, 1]);
}
// balanza de platillos: el mismo carbono en cada lado y el oxígeno que se le une
function balanza(app) {
  const g = lienzo({ extra: 0, ang: -0.16 });
  const pieza = (color, x, y, ancho, alto, fondo) => { return con(cajita(ancho, alto, fondo, Math.min(0.12, alto * 0.3)), color, x, y); };
  const con = (geo, color, x = 0, y = 0) => { const m = new THREE.Mesh(geo, matColor(color)); m.userData.soloGeo = true; m.position.set(x, y, 0); return m; };
  // pie torneado con su columna, y la viga más gruesa al centro
  g.add(con(torno([[0, -4.17], [1.7, -4.17], [1.76, -4.08], [1.68, -3.96], [0.7, -3.82], [0.3, -3.6], [0.2, -3.2], [0.17, 1], [0.3, 1.2], [0.32, 1.75], [0.16, 1.92], [0, 1.95]]), '#5B667A'));
  est.brazo = con(geoViga(11.6, 0.52, 0.34), '#8C9BB8', 0, 1.5); g.add(est.brazo);
  const bloque = (color, rotulo) => {
    const b = new THREE.Group();
    b.add(pieza(color, 0, 0, 1.55, 1.05, 1.2));
    const t = spriteTexto(rotulo, 0.46, { color: '#FFFFFF', tam: 60, peso: 900, contorno: 'rgba(10,15,30,0.75)', depthTest: false, orden: 10 }); t.position.z = 0.75; b.add(t);
    return b;
  };
  est.platos = [-1, 1].map(lado => {
    const p = new THREE.Group(); g.add(p);
    p.add(pieza('#B8C2D6', 0, -2.4, 4.4, 0.2, 2));
    for (const x of [-2.1, 2.1]) { const hilo = new THREE.Mesh(GEO.cil, matColor('#8C9BB8')); ponerCilindro(hilo, new THREE.Vector3(x, -2.4, 0), new THREE.Vector3(0, 0, 0), 0.04); p.add(hilo); }
    const c = bloque('#3C4048', '12 g C'); c.position.set(-0.95, -1.75, 0); p.add(c);
    const oxigenos = [0, 1, 2].map(i => { const o = bloque('#D9362B', '16 g O'); o.position.set(0.85, -1.75 + i * 1.12, 0); p.add(o); return o; });
    const mol = modeloFila(lado < 0 ? [['C', 0.42, -0.42], ['O', 0.47, 0.42]] : [['O', 0.47, -0.85], ['C', 0.42, 0], ['O', 0.47, 0.85]]);
    mol.position.set(lado * 5.6, 3.1, 0); mol.userData.gira = true; g.add(mol);
    const t = etq(lado < 0 ? 'Monóxido de carbono (CO)' : 'Dióxido de carbono (CO₂)', 0.5); t.position.set(lado * 5.6, 4.25, 0); g.add(t);
    // la pregunta del Modo docente es cuánto oxígeno lleva este plato: hasta mostrar la respuesta va un solo bloque
    let tapa = null;
    if (lado > 0) { tapa = bloque('#D9362B', '? g O'); tapa.position.set(0.85, -1.19, 0); tapa.children[0].scale.y *= 2.07; tapa.visible = false; p.add(tapa); }
    return { p, lado, oxigenos, tapa };
  });
  est.lectura = etq('Plato del CO: 28 g · Plato del CO₂: 44 g', 0.55); est.lectura.position.set(0, -4.9, 0); g.add(est.lectura);
  est.guarda = false;
  pesar(true);
  actBalanza(0);
  encuadrar(app, [-8.4, -5.3, -1], [8.4, 4.7, 1], [0, 0.1, 1], 1.02); // con el brazo inclinado para cualquiera de los dos lados
}
function pesar(inicio) {
  const k = est.extra;
  est.platos[0].oxigenos.forEach((o, i) => { o.visible = i <= k; });
  est.platos[1].oxigenos.forEach((o, i) => { o.visible = i <= 1 && !est.guarda; });
  est.platos[1].tapa.visible = est.guarda;
  cambiarTexto(est.lectura, `Plato del CO: ${28 + 16 * k} g · Plato del CO₂: ${est.guarda ? '?' : 44} g`);
  if (est.filaCO) est.filaCO.textContent = `${16 * (k + 1)} g`;
  enTope(est.masO, k >= 2); enTope(est.menosO, k <= 0);
  if (inicio) return;
  sonido.tocar(k === 1 ? 'nota' : 'metal:suave', { x: 0.6 });
  if (k === 1) aviso('Equilibrio: con la misma masa de carbono, el CO₂ lleva el doble de oxígeno que el CO. Razón 1 : 2.', 'ok', 4600, { explica: true });
  else if (k === 2) aviso('Ahora pesa más el lado del CO: con una sola porción de más, justo se equilibraba.', 'info', undefined, { explica: true });
}
function actBalanza(dt) {
  const objetivo = (1 - est.extra) * 0.16; // positivo: baja el plato del CO₂
  est.ang += (objetivo - est.ang) * Math.min(1, dt * 4);
  est.brazo.rotation.z = -est.ang;
  est.platos.forEach(({ p, lado }) => p.position.set(lado * 5.6 * Math.cos(est.ang), 1.5 - lado * 5.6 * Math.sin(est.ang), 0));
}
function dalton(app) {
  conPar(app, {
    antes: [texto('En 1808 el químico inglés <b>John Dalton</b> propuso la primera teoría atómica basada en experimentos con gases y en las masas de las sustancias que reaccionan.')],
    dibujar: (a, v) => (v === 'experimento' ? balanza(a) : daltonModelo(a)),
    extra: (caja, v) => {
      if (v === 'experimento') {
        est.filaCO = h('b', {}, '16 g');
        caja.append(
          seccion('Balanza', h('div', { class: 'acciones' },
            est.masO = boton('+ 16 g de O al CO', () => { if (est.extra < 2) { est.extra++; pesar(); } else aviso('En el plato del CO caben hasta 48 g de oxígeno.', 'info'); }),
            est.menosO = boton('Quitar', () => { if (est.extra > 0) { est.extra--; pesar(); } else aviso('Quedan los 16 g de oxígeno del CO: no hay más que quitar.', 'info'); }))),
          h('div', { class: 'leyenda' },
            h('div', { class: 'ley' }, 'Carbono en cada plato', h('b', {}, '12 g')),
            h('div', { class: 'ley' }, 'Oxígeno en el plato del CO', est.filaCO),
            h('div', { class: 'ley' }, 'Oxígeno en el plato del CO₂', h('b', {}, '32 g'))),
          texto('El mismo carbono puede unirse a 16 g o a 32 g de oxígeno. La razón 1 : 2 se entiende si la materia viene en <b>átomos enteros</b>: uno o dos de oxígeno, nunca uno y medio. Es la ley de las proporciones múltiples.'),
          texto('Se usan masas actuales para que los números sean exactos.', 'suave'));
        enTope(est.masO, est.extra >= 2); enTope(est.menosO, est.extra <= 0);
      } else caja.append(
        seccion('Sus postulados', lista([
          'La materia está formada por átomos indivisibles, como esferas macizas.',
          'Los átomos de un mismo elemento son iguales entre sí en masa y propiedades.',
          'Los átomos de elementos distintos tienen masas distintas.',
          'Los compuestos se forman al unirse átomos en proporciones de números enteros sencillos (1:1, 1:2…).',
          'En una reacción química los átomos no se crean ni se destruyen: solo se reordenan.',
        ])),
        texto('Dalton creía que el agua era HO, pero es H₂O. Además, el átomo sí se puede dividir en partículas más pequeñas. Y hoy sabemos que un mismo elemento puede tener átomos de distinta masa: los isótopos.', 'suave'));
    },
  });
}

/* ---------- Thomson ---------- */
function thomsonEscena(app, vistaT) {
  const g = lienzo({ vista: vistaT, placas: false, haz: [] });
  if (vistaT === 'experimento') {
    tuboRayos(g, guardar);
    const pantalla = propia(new THREE.CylinderGeometry(1.62, 1.62, 0.07, 48).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#D9F7D0', emissive: '#7BE07B', emissiveIntensity: 0.25 }));
    pantalla.position.x = 7.4; g.add(pantalla);
    [['Cátodo (−)', -7.3, -2.4], ['Ánodo (+)', -4.8, 2.6], ['Placa +', 0, 2.6], ['Placa −', 0, -2.4], ['Pantalla', 7.4, 2.6]].forEach(([t, x, y]) => { const s = etq(t, 0.42); s.position.set(x, y, 0); g.add(s); });
    est.punto = new THREE.Mesh(GEO.esfera, new THREE.MeshBasicMaterial({ color: '#4CE04C' }));
    est.punto.userData.soloMat = true; est.punto.scale.setScalar(0.22); est.punto.position.set(7.35, 0, 0); g.add(est.punto);
    const bolita = () => new THREE.SphereGeometry(1, 10, 7); // son muchas y muy chicas
    const inst = new THREE.InstancedMesh(bolita(), matColor(col.electron, { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.8 }), 140);
    inst.userData.soloGeo = true;
    g.add(inst); est.inst = inst;
    for (let i = 0; i < 140; i++) est.haz.push({ x: -7 + (i / 140) * 14, y: rnd(-0.05, 0.05), z: rnd(-0.05, 0.05), vy: 0 });
    // rayos canales (Goldstein): partículas positivas que van hacia el cátodo y lo atraviesan por sus perforaciones
    const instC = new THREE.InstancedMesh(bolita(), matColor(col.proton, { emissive: new THREE.Color('#E5484D'), emissiveIntensity: 0.7 }), 70);
    instC.userData.soloGeo = true;
    instC.visible = false; g.add(instC); est.instC = instC; est.canal = [];
    for (let i = 0; i < 70; i++) est.canal.push({ x: rnd(-7.5, 4), y: rnd(-0.6, 0.6), z: rnd(-0.6, 0.6), vy: 0 });
    const brilloC = propia(new THREE.CircleGeometry(1.6, 40), new THREE.MeshStandardMaterial({ color: '#FFD0D0', emissive: '#FF5A5A', emissiveIntensity: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
    brilloC.rotation.y = Math.PI / 2; brilloC.position.x = -7.48; brilloC.visible = false; g.add(brilloC); est.brilloC = brilloC;
    const etC = etq('← Rayos canales (+)', 0.42, { color: '#B4232C', borde: '#F2C1C4' }); etC.position.set(-3.4, -2.4, 0); etC.visible = false; g.add(etC); est.etC = etC;
    // los rayos canales aparecen después: el encuadre también les deja sitio
    etC.visible = true; encuadrarVisible(app, g, [0.05, 0.3, 1]); etC.visible = false;
  } else {
    const masa = propia(new THREE.SphereGeometry(3.2, 64, 48), new THREE.MeshStandardMaterial({ color: '#F28CA0', transparent: true, opacity: 0.38, roughness: 0.4, depthWrite: false }));
    g.add(masa);
    const n = 14;
    est.elec = [];
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, phi = Math.acos(1 - 2 * k), th = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.4 + (i % 3) * 0.55;
      const p = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)).multiplyScalar(r);
      const e = electron(0.22); e.position.copy(p); e.userData.base = p.clone(); e.userData.f = rnd(0, 6);
      const m = spriteTexto('−', 0.42, { color: '#FFFFFF', tam: 80, contorno: 'rgba(20,40,90,0.7)' });
      e.add(m); m.scale.multiplyScalar(1 / 0.22); alFrente(m);
      g.add(e); est.elec.push(e);
    }
    const t1 = etq('Esfera con carga positiva', 0.45); t1.position.set(0, 4.1, 0);
    const t2 = etq('Electrones (−) incrustados', 0.45); t2.position.set(0, -3.8, 0);
    g.add(t1, t2);
    encuadrarVisible(app, g, [0.1, 0.25, 1]);
  }
}
function thomson(app) {
  conPar(app, {
    antes: [texto('En 1897 <b>J. J. Thomson</b> estudió los rayos catódicos y demostró que están formados por partículas con carga negativa, mucho más livianas que un átomo: los <b>electrones</b>.')],
    despues: [texto('Fue la primera evidencia de que el átomo sí se puede dividir: tiene partes más pequeñas.', 'suave')],
    dibujar: thomsonEscena,
    extra: (caja) => {
      if (est.vista === 'experimento') caja.append(seccion('Tubo de rayos catódicos', interruptor('Encender placas con carga', est.placas, (v) => { est.placas = v; if (v) sonido.tocar('chispa:chica'); aviso(v ? 'El haz se curva hacia la placa positiva: sus partículas tienen carga negativa.' : 'Sin placas cargadas, el haz va derecho.', v ? 'ok' : 'info', undefined, { explica: true }); }),
        interruptor('Rayos canales de Goldstein', !!est.goldstein, (v) => { est.goldstein = v; est.instC.visible = v; est.brilloC.visible = v; est.etC.visible = v; aviso(v ? 'Partículas positivas viajan en sentido contrario y atraviesan el cátodo perforado.' : 'Rayos canales ocultos.', v ? 'ok' : 'info', undefined, { explica: true }); })),
        texto('Al aplicar un voltaje, del cátodo sale un haz que hace brillar la pantalla. Entre placas cargadas el haz se desvía hacia la placa <b>positiva</b>.'),
        texto('En 1886 <b>Eugen Goldstein</b> usó un cátodo con perforaciones y vio otros rayos que viajaban en sentido contrario: los <b>rayos canales</b> o anódicos, con carga <b>positiva</b>. La partícula positiva más liviana, la del hidrógeno, se llamó después <b>protón</b>.', 'suave'));
      else caja.append(texto('Thomson imaginó el átomo como una esfera de carga positiva con los electrones incrustados, como las pasas en un queque (por eso se le llama “modelo del budín de pasas”). En total, el átomo es neutro.'));
    },
  });
}
function actThomson(dt, t) {
  if (est.vista === 'experimento' && est.inst) {
    const vx = 9;
    est.haz.forEach((p, i) => {
      p.x += vx * dt;
      if (est.placas && p.x > -2 && p.x < 2) p.vy += 3.2 * dt;
      p.y += p.vy * dt;
      if (p.x > 7.3) { p.x = -7 + rnd(0, 0.3); p.y = rnd(-0.05, 0.05); p.vy = 0; }
      _m4.compose(_p.set(p.x, p.y, p.z), _q, _s.setScalar(0.07));
      est.inst.setMatrixAt(i, _m4);
    });
    est.inst.instanceMatrix.needsUpdate = true;
    if (est.goldstein) {
      est.canal.forEach((p, i) => {
        p.x -= 4 * dt;
        // entre las placas se desvían un poco hacia la placa negativa (son mucho más pesadas que los electrones)
        if (est.placas && p.x > -2 && p.x < 2) p.vy -= 0.5 * dt;
        p.y += p.vy * dt;
        // al llegar al cátodo, solo siguen las que pasan por las perforaciones (se concentran en el centro)
        if (p.x < -7.0) { p.y *= 0.9; p.z *= 0.9; }
        if (p.x < -7.45) { p.x = rnd(-4.5, 4); p.y = rnd(-0.6, 0.6); p.z = rnd(-0.6, 0.6); p.vy = 0; }
        _m4.compose(_p.set(p.x, p.y, p.z), _q, _s.setScalar(0.09));
        est.instC.setMatrixAt(i, _m4);
      });
      est.instC.instanceMatrix.needsUpdate = true;
    }
    const yObj = est.placas ? 1.05 : 0;
    est.punto.position.y += (yObj - est.punto.position.y) * Math.min(1, dt * 4);
  } else if (est.elec) {
    est.elec.forEach(e => { e.position.copy(e.userData.base).addScaledVector(new THREE.Vector3(Math.sin(t * 2 + e.userData.f), Math.cos(t * 1.7 + e.userData.f), 0), 0.06); });
  }
}

/* ---------- Rutherford ---------- */
function rutherfordEscena(app, vistaR) {
  const g = lienzo({ vista: vistaR, thomson: false, part: [], resaltes: [], cuenta: { recto: 0, desv: 0, rebote: 0 }, acum: 0 });
  if (vistaR === 'experimento') {
    montajeRutherford(g, guardar);
    const lam = propia(new THREE.BoxGeometry(0.06, 5.1, 5.1), new THREE.MeshStandardMaterial({ color: col.oro, metalness: 0.55, roughness: 0.3, transparent: true, opacity: 0.5, depthWrite: false }));
    lam.renderOrder = 1; g.add(lam);
    [['Fuente de partículas alfa (+)', -12, 3, 0], ['Lámina de oro muy delgada', 0, 4.7, 0], ['Pantalla detectora', 5, 5.1, -6.2]].forEach(([t, ...p]) => { const s = etq(t, 0.6, { depthTest: false, orden: 20 }); s.userData.prio = 1; s.position.set(...p); g.add(s); }); // siempre delante de los marcos
    const inst = new THREE.InstancedMesh(guardar(new THREE.SphereGeometry(1, LIVIANO ? 8 : 12, LIVIANO ? 6 : 8)), matColor('#F07A2B', { emissive: new THREE.Color('#F07A2B'), emissiveIntensity: 0.6 }), 160); // son muchas y muy chicas
    inst.frustumCulled = false; g.add(inst); est.inst = inst;
    est.marcas = Array(MARCAS).fill(null); est.sigue = 0;
    est.chispas = copias(guardar, new THREE.SphereGeometry(1, LIVIANO ? 6 : 8, LIVIANO ? 4 : 6), guardar(new THREE.MeshBasicMaterial({ color: '#1FC24A', toneMapped: false })), MARCAS, g);
    for (let i = 0; i < 160; i++) est.part.push(nuevaAlfa(rnd(-10, 6)));
    encuadrar(app, [-12, -3.9, -6.4], [8.9, 4.6, 7.4], [0.25, 0.5, 1], 1, [0.25, 0.8, 1]); // fuente, lámina y pantalla
  } else {
    const nuc = nucleo(4, 4, 0.12); g.add(nuc); est.nuc = nuc;
    est.elec = [];
    for (let i = 0; i < 3; i++) {
      const orb = new THREE.Mesh(GEO.toro, matColor('#7F92B8')); orb.scale.setScalar(4.5); orb.rotation.set(rnd(0, 3), rnd(0, 3), 0); g.add(orb);
      const e = electron(0.18); g.add(e); est.elec.push({ e, orb, f: i * 2.1 });
    }
    const t1 = etq('Núcleo: casi toda la masa y la carga positiva', 0.45); t1.position.set(0, 5.3, 0); t1.userData.ancla = new THREE.Vector3(0, 0.34, 0); // por fuera de las órbitas, con su línea hasta el núcleo
    const t2 = etq('Mucho espacio vacío', 0.45); t2.position.set(0, -5.4, 0);
    g.add(t1, t2);
    encuadrar(app, [-4.7, -5.8, -0.5], [4.7, 5.8, 0.5], [0.1, 0.25, 1]); // las tres órbitas, en cualquier inclinación
  }
}
function nuevaAlfa(x) {
  const r = Math.sqrt(Math.random()) * 1.2, a = rnd(0, Math.PI * 2);
  return { p: new THREE.Vector3(x, r * Math.cos(a), r * Math.sin(a)), v: new THREE.Vector3(10, 0, 0), cruzo: x > 0 };
}
function rutherford(app) {
  // los tres contadores se crean una vez y después solo cambian los números: lo que se rehace seguido deja botones sin clic
  const nums = [h('b', {}, '0'), h('b', {}, '0'), h('b', {}, '0')];
  const cont = h('div', { class: 'contadores' }, ['pasan casi derecho', 'se desvían', 'rebotan'].map((t, i) => h('div', {}, nums[i], h('span', {}, t))));
  conPar(app, {
    antes: [texto('Desde 1909, el equipo de <b>Ernest Rutherford</b> lanzó partículas alfa (con carga positiva) contra una lámina de oro muy delgada. En 1911 propuso que el átomo tiene un núcleo.')],
    despues: [
      texto('Conclusión: el átomo tiene un <b>núcleo</b> muy pequeño, con casi toda la masa y la carga positiva. Los electrones se mueven alrededor, en un espacio casi vacío.'),
      texto('Faltaba una pieza: en 1932 <b>James Chadwick</b> descubrió que el núcleo también tiene partículas sin carga, los <b>neutrones</b>, con una masa parecida a la del protón.', 'suave'),
    ],
    dibujar: rutherfordEscena,
    extra: (caja) => {
      est.contEl = nums; nums.forEach(b => ponerTexto(b, '0'));
      if (est.vista === 'experimento') {
        caja.append(
          seccion('Resultados', cont),
          interruptor('Predicción con el modelo de Thomson', est.thomson, (v) => { est.thomson = v; est.cuenta = { recto: 0, desv: 0, rebote: 0 }; aviso(v ? 'Si la carga positiva estuviera repartida, ninguna partícula alfa debería desviarse mucho.' : 'Resultado real: casi todas pasan, algunas se desvían y unas pocas rebotan.', 'info', 4200, { explica: true }); }),
          texto('En el experimento real solo 1 de cada 8000 partículas rebotaba. Aquí se exagera la cantidad para que se alcance a ver. Las que rebotan se marcan en rosado.', 'suave'),
        );
      } else caja.append(texto('Si el núcleo fuera una bolita de 1 cm en el centro de un estadio, los electrones estarían en las graderías más lejanas. Casi todo el átomo es espacio vacío.'));
    },
  });
}
function actRutherford(dt, t) {
  if (est.vista === 'experimento' && est.inst) {
    est.part.forEach((a, i) => {
      const antes = a.p.x;
      a.p.addScaledVector(a.v, dt);
      if (antes < 0 && a.p.x >= 0 && !a.cruzo) {
        a.cruzo = true;
        let th = 0;
        if (!est.thomson) {
          const u = Math.random();
          if (u < 0.02) th = rnd(95, 175); else if (u < 0.1) th = rnd(12, 70); else th = rnd(0, 2.5);
        } else th = rnd(0, 1.5);
        th = THREE.MathUtils.degToRad(th);
        const az = rnd(0, Math.PI * 2);
        a.v.set(Math.cos(th), Math.sin(th) * Math.cos(az), Math.sin(th) * Math.sin(az)).multiplyScalar(10);
        a.th = th;
        if (th >= Math.PI / 2) resaltar(a.p); // rebota: se ve 1 s en color fuerte
      }
      const rr = Math.hypot(a.p.x, a.p.z);
      if ((a.cruzo && rr > 7.9) || Math.abs(a.p.y) > 3.5 || a.p.x < -12 || a.p.x > 12) {
        if (a.cruzo && rr > 7.9 && Math.abs(a.p.y) <= 3.5) {
          destello(a.p.clone());
          const deg = THREE.MathUtils.radToDeg(a.th || 0);
          if (deg < 10) est.cuenta.recto++; else if (deg < 90) est.cuenta.desv++; else est.cuenta.rebote++;
          // detector: las que pasan derecho, tenues y salteadas; las desviadas, claras; las que rebotan, fuertes
          if (deg >= 90) pulso('detector:fuerte'); else if (deg >= 10) pulso('detector', { nivel: 0.8 }); else if (Math.random() < 0.25) pulso('detector:tenue', { nivel: 0.6 });
        }
        Object.assign(a, nuevaAlfa(-10));
        a.cruzo = false; a.th = 0;
      }
      _m4.compose(a.p, _q, _s.setScalar(0.09));
      est.inst.setMatrixAt(i, _m4);
    });
    est.inst.instanceMatrix.needsUpdate = true;
    // cada marca de la pantalla se achica hasta apagarse
    est.chispas.poner((i) => { const m = est.marcas[i]; if (!m) return null; m.t += dt; if (m.t >= T_MARCA) { est.marcas[i] = null; return null; } return [m.p.x, m.p.y, m.p.z, 0.17 * (1 - (m.t / T_MARCA) ** 2)]; });
    for (let i = est.resaltes.length - 1; i >= 0; i--) {
      const r = est.resaltes[i]; r.t += dt;
      r.g.position.copy(r.p); // sigue a la partícula (y se queda donde ella salió)
      if (r.t >= T_REBOTE) { est.g.remove(r.g); est.resaltes.splice(i, 1); }
    }
    est.acum += dt;
    if (est.acum > 0.4 && est.contEl) {
      est.acum = 0;
      const c = est.cuenta;
      [c.recto, c.desv, c.rebote].forEach((n, i) => ponerTexto(est.contEl[i], String(n)));
    }
  } else if (est.elec) {
    est.elec.forEach(({ e, orb, f }) => {
      const a = t * 1.3 + f;
      e.position.set(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0).applyEuler(orb.rotation);
    });
  }
}
const T_REBOTE = 1, T_MARCA = 2.5, MARCAS = 260; // marcas: las que alcanzan a verse a la vez
const MAT_REBOTE = new THREE.MeshBasicMaterial({ color: '#D6006E', toneMapped: false });
const MAT_REBOTE_HALO = new THREE.MeshBasicMaterial({ color: '#FF2D95', transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false });
function resaltar(p) {
  const g = new THREE.Group(); g.userData.rebote = true;
  const bola = new THREE.Mesh(GEO.esferaB, MAT_REBOTE); bola.scale.setScalar(0.22);
  const halo = new THREE.Mesh(GEO.esferaB, MAT_REBOTE_HALO); halo.scale.setScalar(0.5);
  g.add(bola, halo); g.position.copy(p);
  est.g.add(g);
  est.resaltes.push({ g, p, t: 0 });
}
function destello(p) {
  const k = 7.9 / Math.hypot(p.x, p.z); p.x *= k; p.z *= k; // justo sobre la pantalla, por dentro
  est.marcas[est.sigue++ % MARCAS] = { p, t: 0 };
}

/* ---------- Bohr ---------- */
const RYD = 1.0968e7;
function longitudOnda(ni, nf) { return 1e9 / (RYD * Math.abs(1 / (nf * nf) - 1 / (ni * ni))); }
function colorOnda(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else if (nm <= 780) { r = 1; }
  if (nm < 380 || nm > 780) return '#9AA3B2';
  return '#' + [r, g, b].map(v => Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0')).join('');
}
function regionOnda(nm) { return nm < 380 ? 'ultravioleta (invisible)' : nm > 780 ? 'infrarrojo (invisible)' : 'luz visible'; }
function radioOrbita(n) { return 1.3 + n * 1.25; }

function bohrEscena(app, z = 1) {
  const g = lienzo({ vista: 'modelo', z, nivel: 1, seq: null, aros: {} });
  const e = porZ(z);
  const N = Math.max(0, Math.round(e.m) - z);
  const nuc = nucleo(z, N, 0.2); g.add(nuc); est.nuc = nuc;
  const niveles = porNivel(configuracion(z));
  est.niveles = niveles;
  const maxN = z === 1 ? 5 : niveles.length;
  const dist = radioOrbita(maxN) * 3.1 + 5;
  est.elec = capasElectrones(g, niveles, radioOrbita, { total: maxN, rElectron: z === 1 ? 0.2 : 0.16, altoEtq: 0.021 * dist, aroVacio: [0.045, '#93A4C0'] });
  if (z === 1) { est.elec[0].f = 0; est.elec[0].m.material = matColor(col.electron, { emissive: new THREE.Color('#1A3FA0'), emissiveIntensity: 0.3 }); est.elec[0].m.userData.saltarin = true; }
  est.altoRotulo = 0.026 * dist;
  // aro ancho que marca el nivel elegido y el que está bajo el mouse
  for (const [k, op] of [['elegido', 0.34], ['sobre', 0.18]]) {
    est.aros[k] = Array.from({ length: maxN }, (_, i) => {
      const a = propia(new THREE.TorusGeometry(radioOrbita(i + 1), 0.17, 8, 160), new THREE.MeshBasicMaterial({ color: '#1E6BFF', transparent: true, opacity: op, depthWrite: false }));
      a.visible = false; g.add(a); return a;
    });
  }
  marcarNivel();
  const t = letrero(`${e.n} (${e.s}) · Z = ${z} · electrones por capa: ${niveles.join(', ')}`, 0.026 * dist);
  t.position.set(0, radioOrbita(maxN) + 0.9 + 0.03 * dist, 0); g.add(t); est.titulo = t;
  encuadrarVisible(app, g, [0, 0.1, 1]);
}
// las 4 líneas visibles del hidrógeno (serie de Balmer)
const LINEAS_H = [[3, 656], [4, 486], [5, 434], [6, 410]];
function espectro(app) {
  const g = lienzo({ vista: 'experimento', encendido: true, lineas: [] });
  est.gas = guardar(new THREE.MeshStandardMaterial({ color: '#F48FB8', emissive: '#E0488C', emissiveIntensity: 0.9, transparent: true, opacity: 0.9, depthWrite: false }));
  const arriba = montajeEspectro(g, guardar, est.gas);
  const luz = new THREE.Group(); g.add(luz); est.luz = luz;
  const rayo = (a, b, color, grosor) => { const m = new THREE.Mesh(GEO.cil, new THREE.MeshBasicMaterial({ color })); m.userData.soloMat = true; ponerCilindro(m, a, b, grosor); luz.add(m); };
  // la luz entra por una cara del prisma, adentro se empieza a separar y sale por la otra
  const entra = new THREE.Vector3(-2.56, 0, 0);
  rayo(new THREE.Vector3(-8.8, 0, 0), entra, '#F28DB8', 0.08);
  const alturas = [1.9, -0.2, -1.55, -2.9];
  LINEAS_H.forEach(([n, nm], i) => {
    const c = colorOnda(nm), y = alturas[i];
    const ys = 0.12 - i * 0.11, sale = new THREE.Vector3(-1.6 + 0.577 * (1.67 - ys), ys, 0);
    rayo(entra, sale, c, 0.035); rayo(sale, new THREE.Vector3(4.42, y, 0.1), c, 0.055);
    const linea = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 0.1), new THREE.MeshBasicMaterial({ color: c }));
    linea.userData.propio = true; linea.position.set(5.6, y, 0.05); luz.add(linea);
    const t = etq(`${nm} nm`, 0.55, { borde: c }); t.position.set(8.6, y, 0); luz.add(t);
    est.lineas.push({ n, nm, y });
  });
  [['Tubo con hidrógeno', -9, 3.95], ['Rendija', -5.6, arriba + 0.5], ['Prisma', -1.6, 2.25], ['Pantalla', 5.6, 4.2]].forEach(([t, x, y]) => { const e = etq(t, 0.55); e.position.set(x, y, 0); g.add(e); });
  app.limitarGiro(new THREE.Vector3(0, 0, 1)); // por detrás la pantalla del espectro no dice nada
  encuadrarVisible(app, g, [-0.12, 0.2, 1]);
}
function actEspectro(t) {
  est.gas.emissiveIntensity = est.encendido ? 0.85 + Math.sin(t * 9) * 0.1 : 0;
  est.gas.opacity = est.encendido ? 0.9 : 0.16; // apagado, el tubo queda transparente
}
function verLinea(l) {
  sonido.tocar('nota', { x: (l.n - 2) / 5 });
  aviso(`Línea de ${l.nm} nm: la emite el electrón del hidrógeno al bajar del nivel ${l.n} al nivel 2.`, 'ok', 4200, { explica: true });
}
function elegirNivel(n) {
  if (est.z !== 1) {
    sonido.tocar('nota', { x: n / 8 });
    const k = est.niveles[n - 1] || 0;
    aviso(`Nivel ${n}: ${k} ${k === 1 ? 'electrón' : 'electrones'}. Para ver saltos con luz, elija el hidrógeno (Z = 1).`, 'info', 3600, { explica: true });
    return;
  }
  saltar(n, () => { marcarNivel(); if (dibBohr) dibBohr(); });
}
function marcarNivel(sobre = 0) {
  if (!est.aros || !est.aros.elegido) return;
  est.aros.elegido.forEach((a, i) => { a.visible = est.z === 1 && i + 1 === est.nivel; });
  est.aros.sobre.forEach((a, i) => { a.visible = i + 1 === sobre || !!est.seq && i + 1 === est.seq.a; }); // mientras salta, también se ve a dónde va
}
// nivel cuya órbita está bajo el puntero (0 = ninguno)
const planoFrontal = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), enPlano = new THREE.Vector3();
function nivelEn(ray) {
  if (!est.aros || !est.aros.elegido || !ray.ray.intersectPlane(planoFrontal, enPlano)) return 0;
  const r = Math.hypot(enPlano.x, enPlano.y);
  for (let n = 1; n <= est.aros.elegido.length; n++) if (Math.abs(r - radioOrbita(n)) < 0.6) return n;
  return 0;
}
function lineaEn(ray) {
  if (!est.lineas || !est.encendido || !ray.ray.intersectPlane(planoFrontal, enPlano) || enPlano.x < 4 || enPlano.x > 9.8) return null;
  return est.lineas.find(o => Math.abs(enPlano.y - o.y) < 0.55) || null;
}
function bohr(app) {
  let z = 1;
  const irZ = (nuevo) => { z = Math.min(20, Math.max(1, nuevo)); app.ficha.ocultar(); liberarGrupo(app, est.g); bohrEscena(app, z); sel.value = String(z); dib(); };
  const sel = h('select', { class: 'sel', id: 'bohrZ', onchange: (ev) => irZ(+ev.target.value) },
    ...Array.from({ length: 20 }, (_, i) => h('option', { value: i + 1, selected: i === 0 ? true : null }, `${i + 1} · ${porZ(i + 1).n}`)));
  const antZ = boton('◀ Anterior', () => { if (z > 1) irZ(z - 1); else aviso('El hidrógeno (Z = 1) es el primer elemento.', 'info'); }, '', 'Elemento anterior');
  const sigZ = boton('Siguiente ▶', () => { if (z < 20) irZ(z + 1); else aviso('Aquí se puede llegar hasta el calcio (Z = 20).', 'info'); }, '', 'Elemento siguiente');
  enTope(antZ, true);
  const pasos = h('div', { class: 'acciones' }, antZ, sigZ);
  const capasInfo = h('div', { class: 'leyenda' });
  const energias = h('div', { class: 'niveles' }), medNiv = { W: 260, f: 13 };
  const info = h('div', { class: 'nota' });
  const dib = () => {
    enTope(antZ, z <= 1); enTope(sigZ, z >= 20);
    if (!est.niveles) return;
    energias.innerHTML = ''; info.innerHTML = '';
    capasInfo.innerHTML = est.niveles.map((c, k) => `<div class="ley"><span class="punto" style="background:${COLOR_CAPA[k]}"></span>Capa ${k + 1}${k === est.niveles.length - 1 && est.niveles.length > 1 ? ' (de valencia)' : ''}<b>${c} ${c > 1 ? 'electrones' : 'electrón'}</b></div>`).join('');
    if (est.z !== 1) {
      info.innerHTML = 'Elija el hidrógeno (Z = 1) para ver cómo el electrón absorbe y emite energía al cambiar de nivel.';
      return;
    }
    const W = medNiv.W, f = medNiv.f, kH = Math.min(1.4, Math.max(1, W / 260));
    const svg = [`<svg viewBox="0 0 ${W} ${Math.round(190 * kH)}" class="diag diag-niveles">`];
    for (let n = 1; n <= 5; n++) {
      const E = -13.6 / (n * n);
      const yy = [0, 176, 104, 66, 42, 20][n] * kH; // separación no proporcional para que se lean las etiquetas
      const aqui = n === est.nivel;
      svg.push(`<g class="niv" data-n="${n}" role="button" tabindex="0" aria-label="Nivel ${n}" aria-pressed="${aqui}"><rect x="0" y="${yy - 11}" width="${W}" height="22" rx="6"/><line x1="${3 * f}" x2="${W - 5.4 * f}" y1="${yy}" y2="${yy}" stroke="${aqui ? 'var(--vivo)' : 'var(--borde-control)'}" stroke-width="${aqui ? 3 : 1.5}"/><text x="4" y="${yy + 4}" font-size="${f}" style="fill:var(--suave)">n=${n}</text><text x="${W - 5 * f}" y="${yy + 4}" font-size="${f}" style="fill:var(--suave)">${num(E, 2)} eV</text>${aqui ? `<circle cx="${W / 2 - 10}" cy="${yy}" r="6" style="fill:var(--vivo)"/>` : ''}</g>`);
    }
    svg.push('</svg>');
    energias.innerHTML = svg.join('');
    if (est.ultimo) info.innerHTML = est.ultimo;
  };
  const tocarNivel = (ev) => { const n = ev.target.closest('[data-n]'); if (n) { ev.preventDefault(); elegirNivel(+n.dataset.n); } };
  energias.addEventListener('click', tocarNivel);
  energias.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') tocarNivel(ev); });
  dibBohr = dib;
  alAncho(energias, (W, f) => { medNiv.W = W; medNiv.f = f; dib(); });
  const terminarSalto = () => { if (est.seq) { est.seq.t = T_FOTON + T_PAUSA + T_SALTO; actSalto(0); } };
  Object.assign(app.ganchos, {
    // el electrón del hidrógeno, ya en ese nivel y sin saltar
    nivel: (n) => {
      if (z !== 1) irZ(1);
      terminarSalto();
      const e = est.elec[0]; est.nivel = e.n = n; e.r = radioOrbita(n); est.ultimo = '';
      marcarNivel(); dib();
    },
    saltar: (n) => elegirNivel(n),
    corriendo: () => !!est.seq,
    completar: terminarSalto,
  });
  conPar(app, {
    antes: [texto('En 1913 <b>Niels Bohr</b> propuso que los electrones giran en órbitas fijas. A cada órbita le corresponde un <b>nivel de energía</b>. Mientras está en un nivel, el electrón no gana ni pierde energía. El modelo actual conserva los niveles, pero no las órbitas.')],
    dibujar: (a, v) => (v === 'experimento' ? espectro(a) : bohrEscena(a, z)),
    extra: (caja, v) => {
      if (v === 'experimento') {
        caja.append(
          interruptor('Tubo encendido', true, (on) => { est.encendido = on; est.luz.visible = on; }),
          texto('El gas hidrógeno brilla al recibir electricidad. Un prisma separa esa luz y no aparece un arcoíris completo: solo <b>cuatro líneas</b> de colores exactos. Toque una línea.'),
          texto('Bohr explicó cada línea como un salto del electrón entre dos niveles. Pase a <b>Modelo</b> para provocar los saltos.', 'suave'));
        return;
      }
      sel.value = String(z);
      caja.append(
        seccion('Elemento', sel, pasos, capasInfo),
        seccion('Energía del electrón', texto('Toque una <b>órbita</b> en 3D o un <b>nivel</b> del diagrama. Para subir, el electrón <b>absorbe</b> un fotón; al bajar, <b>emite</b> uno.', 'suave'),
          segmentado([['1', 'Salto ×1'], ['0.5', 'Salto ×0,5']], String(velBohr), (v) => { velBohr = +v; }), energias, info),
        texto('Las órbitas no están a escala: en el átomo real, cada nivel está mucho más lejos que el anterior. En el diagrama de energía, los niveles altos se dibujan más separados de lo real para poder leerlos.', 'suave'));
      dib();
    },
  });
}

// un salto completo: al subir llega el fotón (1,8 s), pausa (0,8 s) y el electrón salta (1,5 s);
// al bajar, salta, hay pausa y sale el fotón
const T_FOTON = 1.8, T_PAUSA = 0.8, T_SALTO = 1.5, R_ELECTRON = 0.2;
let velBohr = 1;
function saltar(n, redibujar) {
  if (est.z !== 1) return;
  if (est.seq) { aviso('Espere a que termine este salto.', 'info', 2000); return; }
  const ni = est.nivel;
  if (n === ni) return;
  const nm = longitudOnda(ni, n);
  const c = colorOnda(nm);
  const sube = n > ni;
  const dE = Math.abs(13.6 / (ni * ni) - 13.6 / (n * n));
  est.ultimo = `${sube ? 'Absorbe' : 'Emite'} un fotón de <b>${Math.round(nm)} nm</b> (${regionOnda(nm)}), con ${num(dE, 2)} eV de energía.`;
  const foton = fotonMalla(c); foton.visible = false; foton.userData.foton = true;
  const rotulo = letrero(sube ? 'Absorbe un fotón' : 'Emite un fotón', est.altoRotulo, { color: '#1E5BC6' });
  rotulo.userData.prio = 1; rotulo.visible = false;
  est.g.add(foton, rotulo);
  est.seq = { de: ni, a: n, sube, t: 0, foton, rotulo, alLlegar: redibujar };
  marcarNivel();
  sonido.tocar(sube ? 'foton:absorbe' : 'foton:emite', { x: Math.min(1, dE / 13.6) });
  aviso(est.ultimo, 'info', 5000, { explica: true });
  if (redibujar) redibujar();
}
const _fuera = new THREE.Vector3(), _lejos = new THREE.Vector3();
function actSalto(dt) {
  const q = est.seq, e = est.elec[0];
  q.t += dt * velBohr;
  const iniPausa = q.sube ? T_FOTON : T_SALTO, iniSalto = q.sube ? T_FOTON + T_PAUSA : 0, iniFoton = q.sube ? 0 : T_SALTO + T_PAUSA;
  e.r = radioOrbita(q.de) + (radioOrbita(q.a) - radioOrbita(q.de)) * suave((q.t - iniSalto) / T_SALTO);
  e.m.position.set(Math.cos(e.f) * e.r, Math.sin(e.f) * e.r, 0); // mientras dura, no sigue girando
  // en la pausa el electrón late, para que se note que algo le pasó
  const enPausa = q.t >= iniPausa && q.t < iniPausa + T_PAUSA;
  e.m.scale.setScalar(R_ELECTRON * (enPausa ? 1.25 + 0.35 * Math.sin((q.t - iniPausa) * 16) : 1));
  q.rotulo.visible = q.t >= iniPausa;
  q.rotulo.position.set(e.m.position.x, e.m.position.y + 0.9, 0);
  const k = (q.t - iniFoton) / T_FOTON;
  q.foton.visible = k >= 0 && k < 1;
  if (q.foton.visible) {
    _lejos.copy(e.m.position).addScaledVector(_fuera.copy(e.m.position).normalize(), 9);
    const desde = q.sube ? _lejos : e.m.position, hasta = q.sube ? e.m.position : _lejos;
    q.foton.position.copy(desde).lerp(hasta, k);
    q.foton.lookAt(hasta); q.foton.rotateY(Math.PI / 2);
  }
  if (q.t >= T_FOTON + T_PAUSA + T_SALTO) {
    e.n = q.a; e.r = radioOrbita(q.a); e.m.scale.setScalar(R_ELECTRON);
    liberarGrupo(null, q.foton); liberarGrupo(null, q.rotulo);
    est.seq = null;
    est.nivel = q.a; // recién ahora se marca el nivel nuevo (aro y diagrama)
    if (q.alLlegar) q.alLlegar();
  }
}
// una onda corta con su punta de flecha: avanza hacia −x (actSalto la gira hacia donde va)
function fotonMalla(c) {
  const pts = Array.from({ length: 49 }, (_, i) => { const k = i / 48; return [k * 2.4 - 1.2, Math.sin(k * Math.PI * 8) * 0.34 * Math.sin(k * Math.PI), 0]; });
  const g = new THREE.Group();
  g.add(propia(juntar([[manga(pts, 0.055, 6, 96)], [new THREE.ConeGeometry(0.17, 0.46, 14).rotateZ(Math.PI / 2), [-1.4, 0, 0]]]), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })));
  return g;
}
function actBohr(dt) {
  for (const e of est.elec || []) {
    if (est.seq && e === est.elec[0]) continue; // lo mueve el salto
    e.f += (e.w || 1.4 / Math.pow(e.n, 1.1)) * dt;
    e.m.position.set(Math.cos(e.f) * e.r, Math.sin(e.f) * e.r, 0);
  }
  if (est.seq) actSalto(dt);
  if (est.nuc) est.nuc.rotation.y += dt * 0.3;
}

/* ---------- Mecanocuántico ---------- */
function laguerre(k, a, x) {
  if (k === 0) return 1;
  let l0 = 1, l1 = 1 + a - x;
  for (let i = 1; i < k; i++) { const l2 = ((2 * i + 1 + a - x) * l1 - (i + a) * l0) / (i + 1); l0 = l1; l1 = l2; }
  return l1;
}
function radial(n, l, r) { const rho = 2 * r / n; return Math.pow(rho, l) * Math.exp(-rho / 2) * laguerre(n - l - 1, 2 * l + 1, rho); }
function angular(l, m, x, y, z, r) {
  if (r < 1e-9) return l === 0 ? 1 : 0;
  const X = x / r, Y = y / r, Z = z / r;
  if (l === 0) return 1;
  if (l === 1) return [Y, Z, X][m + 1];
  if (l === 2) return [X * Y, Y * Z, 3 * Z * Z - 1, X * Z, X * X - Y * Y][m + 2];
  return [Y * (3 * X * X - Y * Y), X * Y * Z, Y * (5 * Z * Z - 1), Z * (5 * Z * Z - 3), X * (5 * Z * Z - 1), Z * (X * X - Y * Y), X * (X * X - 3 * Y * Y)][m + 3];
}
const NOMBRE_M = { 1: { '-1': 'p_y', 0: 'p_z', 1: 'p_x' }, 2: { '-2': 'd_xy', '-1': 'd_yz', 0: 'd_z²', 1: 'd_xz', 2: 'd_x²−y²' } };
function nombreOrbital(n, l, m) {
  const letra = 'spdf'[l];
  if (l === 0) return `${n}s`;
  if (NOMBRE_M[l]) return `${n}${NOMBRE_M[l][m].replace('_', '')}`;
  return `${n}f (m = ${m})`;
}
function muestrear(n, l, m, N = 7000) {
  // distribución radial por tabla acumulada, dirección por rechazo
  const rmax = n * n * 2.6 + 6;
  const B = 1600, cdf = new Float64Array(B + 1);
  for (let i = 1; i <= B; i++) { const r = (i / B) * rmax; const R = radial(n, l, r); cdf[i] = cdf[i - 1] + r * r * R * R; }
  const tot = cdf[B];
  let r95 = rmax;
  for (let i = 1; i <= B; i++) if (cdf[i] / tot > 0.93) { r95 = (i / B) * rmax; break; }
  let amax = 0;
  for (let i = 0; i < 4000; i++) { const u = rnd(-1, 1), th = rnd(0, Math.PI * 2), s = Math.sqrt(1 - u * u); const v = angular(l, m, s * Math.cos(th), s * Math.sin(th), u, 1); amax = Math.max(amax, v * v); }
  amax *= 1.1;
  const pos = new Float32Array(N * 3), colr = new Float32Array(N * 3);
  const cA = new THREE.Color('#2B6FE0'), cB = new THREE.Color('#F07A2B');
  let k = 0, guard = 0;
  while (k < N && guard++ < 4e6) {
    const q = Math.random() * tot;
    let lo = 0, hi = B;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cdf[mid] < q) lo = mid; else hi = mid; }
    const r = ((lo + Math.random()) / B) * rmax;
    const u = rnd(-1, 1), th = rnd(0, Math.PI * 2), s = Math.sqrt(1 - u * u);
    const x = s * Math.cos(th), y = s * Math.sin(th), z = u;
    const a = angular(l, m, x, y, z, 1);
    if (Math.random() * amax > a * a) continue;
    const fase = Math.sign(radial(n, l, r) * a) >= 0;
    pos.set([x * r, z * r, y * r], k * 3);
    const c = fase ? cA : cB;
    colr.set([c.r, c.g, c.b], k * 3);
    k++;
  }
  return { pos: pos.subarray(0, k * 3), col: colr.subarray(0, k * 3), r95 };
}
const QN = { n: 2, l: 1, m: 0 }; // números cuánticos elegidos
const EJE = 5.7, ARRIBA_Y = new THREE.Vector3(0, 1, 0); // medio largo de los ejes
function dibujarOrbital(app) {
  if (est.g) liberarGrupo(app, est.g);
  const g = lienzo({ vista: 'modelo', ...QN });
  peanaOrbital(g, guardar);
  const { pos, col: cc, r95 } = muestrear(est.n, est.l, est.m);
  const esc = 5 / r95;
  const geo = new THREE.BufferGeometry();
  const p2 = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i++) p2[i] = pos[i] * esc;
  geo.setAttribute('position', new THREE.BufferAttribute(p2, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cc), 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.085, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }));
  pts.userData.propio = true;
  g.add(pts);
  const nuc = new THREE.Mesh(GEO.esfera, matColor(col.proton)); nuc.scale.setScalar(0.16); g.add(nuc);
  // ejes
  const ejes = [['x', new THREE.Vector3(1, 0, 0), '#C8323C'], ['y', new THREE.Vector3(0, 0, -1), '#2E8B57'], ['z', new THREE.Vector3(0, 1, 0), '#1E5AA8']];
  ejes.forEach(([n, v, c]) => {
    // una varilla delgada con su punta; la vertical baja hasta la peana
    const desde = n === 'z' ? PIE_ORBITAL + 0.9 : -EJE, l = propia(juntar([[new THREE.CylinderGeometry(0.022, 0.022, EJE - desde, 6), [0, (EJE + desde) / 2, 0]], [new THREE.ConeGeometry(0.1, 0.34, 12), [0, EJE + 0.1, 0]]]), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6 }));
    l.quaternion.setFromUnitVectors(ARRIBA_Y, v); g.add(l);
    const s = spriteTexto(n, 0.42, { color: c, tam: 60, contorno: '#FFFFFF' }); s.position.copy(v).multiplyScalar(EJE + 0.65); g.add(s);
  });
  const t = letrero(`Orbital ${nombreOrbital(est.n, est.l, est.m)} · n = ${est.n}, l = ${est.l}, m = ${est.m}`, 0.5);
  t.position.set(0, EJE + 1.45, 0); g.add(t); est.titulo = t; // sobre la letra del eje, sin que la varilla lo cruce
}
// doble rendija: los electrones llegan de a uno y entre todos dibujan franjas
const MAXI = 2600;
const SALE = 0.12; // fracción del viaje en que se ve cada electrón cuando no se mira la rendija: apenas asoma del cañón
function rendija(app) {
  const g = lienzo({ vista: 'experimento', mirar: false, n: 0, acum: 0, vuelo: [], marca: null });
  const arriba = montajeRendijas(g, guardar);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXI * 3), 3));
  geo.setDrawRange(0, 0);
  const puntos = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#7CF2A0', size: 0.11 }));
  puntos.userData.propio = true; puntos.frustumCulled = false; g.add(puntos); est.puntos = puntos;
  for (let i = 0; i < 12; i++) { const e = electron(0.12); e.visible = false; g.add(e); est.vuelo.push({ e, t: i / 12, y: i % 2 ? 0.95 : -0.95 }); }
  [['Cañón de electrones', -9.2, 1.45], ['Dos rendijas', -3, arriba + 0.5], ['Pantalla (vista de frente)', 5.2, 4.5]].forEach(([t, x, y]) => { const s = etq(t, 0.55); s.position.set(x, y, 0); g.add(s); });
  app.limitarGiro(new THREE.Vector3(0, 0, 1)); // la pantalla se mira de frente
  encuadrar(app, [-11.1, -4.95, -1.2], [8.8, 5, 1.2], [-0.12, 0.2, 1], 1.02);
}
function caidaY() {
  if (est.mirar) { // sabiendo por dónde pasó: dos bandas, como harían unas bolitas
    const u = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(Math.PI * 2 * Math.random());
    return (Math.random() < 0.5 ? 0.95 : -0.95) + u * 0.42;
  }
  for (;;) { const y = rnd(-3.4, 3.4); if (Math.random() < Math.pow(Math.cos(Math.PI * y / 1.3), 2) * Math.exp(-(y * y) / 4.4)) return y; }
}
const ritmo = crearRitmo();
function actRendija(dt) {
  est.vuelo.forEach(v => {
    v.t += dt * 1.1;
    if (v.t >= 1) { v.t -= 1; v.y = Math.random() < 0.5 ? 0.95 : -0.95; }
    const k = v.t / 0.6;
    // sin mirar no se sabe por dónde va: solo se lo ve salir del cañón y, después, su punto en la pantalla
    v.e.visible = est.mirar ? v.t < 0.95 : v.t < SALE;
    if (k < 1) v.e.position.set(-7.9 + k * 4.9, est.mirar ? v.y * k : 0, 0.2);
    else v.e.position.set(-3 + (v.t - 0.6) / 0.4 * 5, v.y * (1 + (v.t - 0.6)), 0.2);
  });
  est.acum += dt * 90;
  const pos = est.puntos.geometry.getAttribute('position');
  let nuevo = false;
  while (est.acum >= 1 && est.n < MAXI) {
    est.acum -= 1;
    pos.setXYZ(est.n++, rnd(2.3, 8.1), Math.max(-3.6, Math.min(3.6, caidaY())), 0.02);
    nuevo = true;
  }
  if (est.n >= MAXI) est.acum = 0;
  if (nuevo && ritmo(dt, 0.28)) pulso('detector:tenue', { nivel: 0.7 }); // llegan de a muchos: se oyen unos pocos
  if (nuevo) { pos.needsUpdate = true; est.puntos.geometry.setDrawRange(0, est.n); }
  if (est.marca) ponerTexto(est.marca, String(est.n));
}
function limpiarPantalla() { est.n = 0; est.acum = 0; est.puntos.geometry.setDrawRange(0, 0); }
function cuantico(app) {
  const zona = h('div');
  const ficha = h('div', { class: 'nota' });
  const dib = () => {
    zona.innerHTML = '';
    const segN = segmentado([1, 2, 3, 4].map(v => [v, String(v)]), QN.n, (v) => { QN.n = +v; if (QN.l > QN.n - 1) QN.l = QN.n - 1; if (Math.abs(QN.m) > QN.l) QN.m = 0; dibujarOrbital(app); dib(); });
    const segL = segmentado(Array.from({ length: QN.n }, (_, i) => [i, `${i} (${'spdf'[i]})`]), QN.l, (v) => { QN.l = +v; if (Math.abs(QN.m) > QN.l) QN.m = 0; dibujarOrbital(app); dib(); });
    const segM = segmentado(Array.from({ length: 2 * QN.l + 1 }, (_, i) => [i - QN.l, String(i - QN.l)]), QN.m, (v) => { QN.m = +v; dibujarOrbital(app); dib(); });
    zona.append(
      h('div', { class: 'qn' }, h('b', {}, 'n · nivel de energía'), segN),
      h('div', { class: 'qn' }, h('b', {}, 'l · tipo de orbital (forma)'), segL),
      h('div', { class: 'qn' }, h('b', {}, 'm · orientación'), segM),
    );
    ficha.innerHTML = `<b>Orbital ${nombreOrbital(QN.n, QN.l, QN.m)}</b>. El nivel ${QN.n} tiene ${QN.n * QN.n} orbitales y caben hasta ${2 * QN.n * QN.n} electrones. Cada orbital acepta 2 electrones con espín opuesto (s = +½ y s = −½).`;
  };
  conPar(app, {
    antes: [texto('Desde 1926, con los aportes de <b>Schrödinger</b>, <b>Heisenberg</b> y <b>De Broglie</b>, el electrón ya no se describe en una órbita. Se habla de <b>orbitales</b>: zonas donde es más probable encontrarlo.')],
    dibujar: (a, v) => {
      if (v === 'experimento') rendija(a);
      else { dibujarOrbital(a); encuadrar(a, [-3.5, PIE_ORBITAL - 0.1, -1], [3.5, EJE + 1.8, 1], [0.6, 0.3, 1], 1.02); } // los ejes horizontales giran y tienen ancho de sobra
    },
    extra: (caja, v) => {
      if (v === 'experimento') {
        est.marca = h('b', {}, '0');
        caja.append(
          seccion('Doble rendija',
            interruptor('Mirar por cuál rendija pasa', false, (on) => { est.mirar = on; limpiarPantalla(); aviso(on ? 'Al averiguar por dónde pasa cada electrón, las franjas desaparecen: quedan solo dos bandas.' : 'Sin mirar, solo se sabe dónde llegó cada electrón. Su camino no se conoce. Vuelven las franjas, como las de una onda.', on ? 'info' : 'ok', 4600, { explica: true }); }),
            h('div', { class: 'acciones' }, boton('Limpiar pantalla', limpiarPantalla))),
          h('div', { class: 'leyenda' }, h('div', { class: 'ley' }, 'Electrones en la pantalla', est.marca)),
          texto('Sin mirar, solo se sabe <b>dónde llegó</b> cada electrón. Su camino no se conoce. Cada uno deja un solo punto, pero entre miles forman <b>franjas</b>, como lo harían dos ondas.'),
          texto('Esquema: los electrones y las rendijas no están a escala.', 'suave'));
        return;
      }
      caja.append(
        seccion('Números cuánticos', zona, ficha),
        texto('Cada punto es un lugar donde podría encontrarse el electrón. Donde hay más puntos, es más probable hallarlo. Los colores azul y naranjo indican las dos fases del orbital.', 'suave'));
      dib();
    },
  });
}

/* ---------- Comparar modelos ---------- */
function comparar(app) {
  app.panel.append(
    texto('Un <b>modelo</b> es una representación que explica lo que se observa. Cuando aparece evidencia que no calza, el modelo se corrige o se reemplaza.'),
    seccion('Para conversar', lista([
      '¿Qué experimento obligó a poner un núcleo en el átomo?',
      '¿Qué idea de Dalton sigue sirviendo hoy para balancear ecuaciones?',
      '¿Por qué decimos que ningún modelo es una “foto” del átomo?',
    ])),
  );
  const poner = (v) => { if (tablero) tablero.quitar(); tablero = v === 'juego' ? juegoModelos(app) : tableroModelos(app); };
  app.panel.append(seccion('Vista', segmentado([['cuadro', 'Cuadro'], ['juego', 'Ordenar tarjetas']], 'cuadro', poner)));
  poner('cuadro');
}

/* ---------- control del modo ---------- */
function linea(app) {
  const cont = h('div', { class: 'linea', role: 'tablist', 'aria-label': 'Línea de tiempo', 'aria-orientation': 'vertical' });
  LINEA.forEach(([id, n, a]) => cont.append(h('button', { class: 'hito', role: 'tab', 'aria-selected': String(id === sub), onclick: () => app.irModo('modelos', id) }, h('b', {}, n), h('small', {}, a))));
  app.ponerSecciones(cont);
  pestanasTeclado(cont, 'panel');
}

function entrarSub(app, s) {
  sub = s;
  grupo = new THREE.Group(); app.scene.add(grupo);
  est = {}; dibBohr = null;
  const PARTES = { democrito, dalton, thomson, rutherford, bohr, cuantico, comparar };
  if (ESCENAS[s]) est.esc = ESCENAS[s](app, grupo);
  else if (PARTES[s]) PARTES[s](app);
  linea(app);
}

export const modelos = {
  ...reenviarEscena(() => est.esc),
  alPasar(app, ray) {
    if (est.esc) return (est.esc.alPasar && est.esc.alPasar(ray)) || false;
    if (sub === 'bohr' && est.aros) { const n = nivelEn(ray); marcarNivel(n); return n ? 'pointer' : false; }
    return sub === 'bohr' && lineaEn(ray) ? 'pointer' : false;
  },
  alTocar(app, ray, e) {
    if (est.esc) return !!est.esc.alTocar && est.esc.alTocar(ray, e);
    if (sub === 'bohr') {
      if (est.aros) { const n = nivelEn(ray); if (n) elegirNivel(n); }
      else { const l = lineaEn(ray); if (l) verLinea(l); }
    } else if (sub === 'democrito' && est.atomos) {
      const t = ray.intersectObjects(est.atomos.map(o => o.a), true)[0];
      if (!t) return;
      const o = est.atomos.find(x => { let n = t.object; while (n && n !== x.a) n = n.parent; return !!n; });
      if (o) aviso(`${o.forma.n}. ${o.forma.d}`, 'info', 3600, { explica: true });
    }
  },
  entrar(app, s) { entrarSub(app, s); },
  cambiarSub(app, s) { this.salir(app); reiniciarUI(app); entrarSub(app, s); app.refrescarBarra(); },
  salir(app) {
    if (tablero) { tablero.quitar(); tablero = null; }
    if (est.esc && est.esc.salir) est.esc.salir();
    soltarPiezas(); liberarGrupo(app, grupo); grupo = null; est = {}; dibBohr = null;
  },
  actualizar(app, dt, t) {
    if (!grupo) return;
    if (est.esc) { est.esc.actualizar(dt, t); return; }
    if (!est.g) return;
    const exp = est.vista === 'experimento';
    if (sub === 'democrito') { if (est.cubos) actDemocrito(dt); else actFormas(dt, t); }
    else if (sub === 'dalton') { if (est.platos) { const g = guardaRespuesta(app); if (g !== est.guarda) { est.guarda = g; pesar(true); } actBalanza(dt); } est.g.children.forEach(c => { if (c.userData.gira) c.rotation.y += dt * 0.5; }); }
    else if (sub === 'thomson') actThomson(dt, t);
    else if (sub === 'rutherford') actRutherford(dt, t);
    else if (sub === 'bohr') { if (exp) actEspectro(t); else actBohr(dt, t); }
    else if (sub === 'cuantico') { if (exp) actRendija(dt); else est.g.rotation.y += dt * 0.08; }
  },
  caja() { return est.esc && est.esc.caja ? est.esc.caja() : grupo ? new THREE.Box3().setFromObject(grupo) : null; },
};
