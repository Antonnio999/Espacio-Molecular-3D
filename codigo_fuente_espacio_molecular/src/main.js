// Espacio Molecular 3D · aplicación principal
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { crearLuz } from './luz.js';
import { h, aviso, limpiarAvisos, crearAnuncios, quitarPanelDer, quitarFigura, quitarRelatos, sincronizarControles, olvidarControles, cerrarVentanitas, escribiendo, abrirDialogo, cerrarDialogo, hayDialogo, deslizable, respuestasALaVista, IC } from './ui.js';
import { barraEnUnaFila } from './barra.js';
import { iniciarMarco } from './marco.js';
import { barraSubs } from './modos/comun.js';
import { mayorLibre, ventanaDe } from './area_calc.js';
import { quitaLugar, crearRetencion } from './quieta_calc.js';
import { iniciarClase, atajoClase } from './clase.js';
import { sonido } from './sonido.js';
import { iniciarSonido, saleSeccion, llegaSeccion } from './sonido_app.js';
import { crearLetreros, NIVELES } from './letreros.js';
import { claveProgreso, visitar, estadoProgreso, alCambiarProgreso } from './progreso.js';
import { marcaAvance } from './portada_curriculo.js';
import { seccionesDe } from './indice.js';
import { iniciarBuscador } from './buscador.js';
import { Interaccion } from './interaccion.js';
import { MODOS, GRUPOS } from './modos/index.js';
import { iniciarHotbar, desactivarHotbar } from './hotbar.js';
import { accionDe, teclaCasa, rotuloCasa } from './controles.js';
import { esCasa } from './ajustes_calc.js';
import { cargarAjustes, aplicarAjustes, abrirAjustes, construirPortada, encajarPortada, capturar, EN_EXE, cerrarApp, aplicarTema } from './extras.js';
import { iniciarSinInternet, avisarQueAbrio, ES_WEB } from './sin_internet.js';
import { leer, escribir } from './almacen.js';
import { MOVIL, TACTIL, SOFTWARE, LIVIANO, NOMBRE_GPU, IOS, POCA_MEMORIA } from './dispositivo.js';
import { nitidezPara, conSuavizado, saltaCuadro } from './nitidez_calc.js';
import { iniciarComoApp } from './comoapp.js';
import { buscarNovedades } from './novedad.js';
import { prepararLotes } from './lotes.js';
import { crearReposo } from './reposo.js';
import { crearAmbiente } from './ambiente.js';
import { MAC, rotulo, accionMac, esDeshacer, esRehacer, esGuardar, esBuscar } from './plataforma.js';
import { rotularAtajos } from './atajos.js';
import { marcarSueltas } from './atajos_sueltos.js';
import { iniciarLectura } from './lectura.js';
import { iniciarCalma } from './calma.js';
import { iniciarInterrogar } from './interrogar.js';
import { iniciarPizarra } from './pizarra.js';
import { soloAtajo } from './pizarra_calc.js';
import { iniciarEstado } from './estado_escena.js';
import { iniciarCompartir } from './compartir.js';
import { iniciarLamina } from './lamina.js';
import { iniciarFichaDocente } from './ficha_docente.js';
import { iniciarSecuencia } from './secuencia.js';
import { iniciarSenas } from './senas_atomos.js';
import { iniciarVoz } from './voz.js';
import { iniciarLeerRegion } from './leer_region.js';
import { nivelMovimiento } from './accesibilidad.js';
import { iniciarGestos } from './gestos.js';
import { iniciarAcercar } from './acercar.js';
import { iniciarToque } from './toque.js';
import { iniciarAtras } from './atras.js';
import { minimoDe, cercaDe } from './acercar_calc.js';
import { crearNitidez } from './nitidez.js';
import { ponerAvisoModelo, claveAviso } from './avisos_modelo.js';
import { crearEfimeros } from './efimeros.js';
import { sesion } from './sesion.js';

const raiz = document.getElementById('app');
const lienzo = document.getElementById('lienzo');

/* ---------- motor 3D ---------- */
// Cuántos píxeles y qué suavizado lleva cada equipo está en nitidez_calc.js: en computador, hasta 2 sin pasar de unos 6,5 millones de píxeles por
// cuadro (en un 4K a pantalla completa queda en 1,77); en celular, hasta 2,5 con los bordes suavizados (2 en iPhone y iPad). Si caen los cuadros
// por segundo, el detector de calidad (app.calidad) baja la nitidez de a poco
const EQUIPO = { dpr: window.devicePixelRatio || 1, movil: MOVIL || IOS, ios: IOS, modesto: POCA_MEMORIA, software: SOFTWARE, mac: MAC };
const calidadGuardada = (leer('ajustes', null) || {}).calidad || 'auto', AHORRO = EQUIPO.movil && calidadGuardada === 'baja';
const renderer = new THREE.WebGLRenderer({ antialias: conSuavizado(calidadGuardada, EQUIPO), alpha: true, preserveDrawingBuffer: false, powerPreference: AHORRO ? 'low-power' : 'high-performance' });
let recorte = 0; // tope de nitidez de esta sesión, si el sistema llegó a quitarle la tarjeta de video a la página
const rango = (modo) => nitidezPara(modo, EQUIPO, innerWidth, innerHeight, recorte);
renderer.setPixelRatio(rango(calidadGuardada).max);
if (TACTIL) document.documentElement.classList.add('tactil');
const SIN_TARJETA = SOFTWARE;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);
lienzo.append(renderer.domElement);
// La vista. Medidas del lienzo, guardadas: la cámara, los letreros y los toques las preguntan muchas veces por segundo, y preguntárselas
// al navegador en medio de un arrastre lo obliga a recalcular la página entera. Se toman de nuevo al cambiar de tamaño y al apretar.
//   n: cambia cuando se mueve algo de la interfaz (hay que volver a medir la zona libre)
//   movida: la persona acercó, giró o corrió la cámara desde donde la dejó la app · quieta: segundos que lleva sin moverse
//   lejos: distancia a lo que se mira en la vista que dejó la app
const vista = { w: 1, h: 1, rect: lienzo.getBoundingClientRect(), n: 0, movida: false, quieta: 0, lejos: 0, casa: false, recintos: false, pos: new THREE.Vector3(), mira: new THREE.Vector3(), pos0: new THREE.Vector3(), mira0: new THREE.Vector3() };
const medirLienzo = () => { vista.rect = lienzo.getBoundingClientRect(); vista.w = lienzo.clientWidth || 1; vista.h = lienzo.clientHeight || 1; };
medirLienzo();
Object.defineProperties(renderer.domElement, { clientWidth: { get: () => vista.w, configurable: true }, clientHeight: { get: () => vista.h, configurable: true } });
renderer.domElement.getBoundingClientRect = () => vista.rect;
window.addEventListener('pointerdown', medirLienzo, { capture: true, passive: true });
window.addEventListener('resize', medirLienzo);

const scene = new THREE.Scene();
// Si el sistema le quita la tarjeta de video a la página (tapa cerrada, controlador reiniciado, WKWebView en segundo plano) el lienzo
// queda en negro. three.js reconstruye lo suyo al volver el contexto; aquí se vuelve a generar el ambiente (vivía en la tarjeta),
// se preparan los programas otra vez y se redibuja, sin recargar la página.
// En un teléfono suele pasar por falta de memoria, al volver desde otra app: por el resto de la sesión se dibuja con un poco menos de nitidez.
let sinDibujo = 0;
const avisarSinDibujo = () => { sinDibujo = 0; if (!document.hidden) aviso('El teléfono o el navegador detuvo el dibujo 3D. Si no vuelve solo, cierre esta página y ábrala otra vez.', 'alerta', 12000); };
const esperarDibujo = () => { clearTimeout(sinDibujo); sinDibujo = 0; if (app.sinContexto && !document.hidden) sinDibujo = setTimeout(avisarSinDibujo, 4000); };
document.addEventListener('visibilitychange', esperarDibujo);
renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); app.sinContexto = true; esperarDibujo(); }, false);
renderer.domElement.addEventListener('webglcontextrestored', () => {
  app.sinContexto = false; esperarDibujo();
  if (EQUIPO.movil) { recorte = 1.5; app.calidad.poner(app.calidad.modo); }
  luz.rehacer();
  if (app.piezas) app.piezas.refrescar();
  app.prepararDibujo();
  app.despertar();
});

const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 600);
camera.position.set(4, 4, 15);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.rotateSpeed = 0.75;
controls.zoomSpeed = MAC ? 0.8 : 1; // (el pellizco del Mac trae su propia medida: gestos.js)
controls.screenSpacePanning = true;
controls.zoomToCursor = true;
controls.minDistance = 0.6; // se ajusta al tamaño de cada escena (seguirVista) y se cuenta desde lo que se apunta (acercar.js)
controls.maxDistance = 120;
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
controls.target.set(0, 0, 0);
controls.addEventListener('change', () => {
  const t = controls.target, L = t.length();
  if (L > 55) { camera.position.addScaledVector(t, 55 / L - 1); t.multiplyScalar(55 / L); }
});

// ambiente, sol, relleno, luz de la cámara y luz del cielo: la paleta les pone color y fuerza (aplicarTema)
const luz = crearLuz(renderer, scene, camera, controls);

// Polvo flotante: da profundidad al espacio sin necesidad de piso
const polvo = (() => {
  const n = LIVIANO ? 450 : 1100, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = 18 + Math.random() * 60, u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    pos.set([r * s * Math.cos(th), r * u, r * s * Math.sin(th)], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const cx = cv.getContext('2d');
  const gr = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(150,165,190,1)'); gr.addColorStop(1, 'rgba(150,165,190,0)');
  cx.fillStyle = gr; cx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.42, map: tex, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true }));
})();
scene.add(polvo);

// Piso opcional
const piso = new THREE.Group();
const grilla = new THREE.GridHelper(90, 90, 0xC9D1DE, 0xE3E8EF);
grilla.material.transparent = true; grilla.material.opacity = 0.8;
const sombra = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.12 }));
sombra.rotation.x = -Math.PI / 2; sombra.receiveShadow = true;
piso.add(sombra, grilla);
piso.visible = false;
scene.add(piso);

/* ---------- interfaz ---------- */
const $ = (id) => document.getElementById(id);
const panel = $('panelCuerpo'), barra = $('barra'), fichaEl = $('ficha');

const app = {
  THREE, renderer, scene, camera, controls, luz, sol: luz.sol, raiz, panel, barra, piso,
  modoActivo: null, modoId: null, subId: null, t: 0, vista,
  extra: {}, polvo,
};
app.ajustes = cargarAjustes(); app.esWeb = ES_WEB;
app.gpu = NOMBRE_GPU;
app.sinTarjeta = SIN_TARJETA;
app.ambiente = crearAmbiente(app);
app.reposo = crearReposo(app);
app.despertar = (ms) => app.reposo.despertar(ms);

// Nodos sueltos en <body> (clon de arrastre de las fichas, fichita de la tabla): quien los crea los registra aquí y se barren al
// cambiar de sección, al perder el foco la ventana, al ocultarse la pestaña, al cerrar la página y con Escape (Fase 10A).
// Red de seguridad: lo que quede en <body> con data-em3d-efimero o .tb-sombra sin registrar también se quita, y se cuenta
// en app.efimerosHuerfanos (las pruebas exigen 0: significa que alguien no se registró).
// Memoria de la sesión (Fase 10B): dura mientras la app está abierta; no usa localStorage. “Borrar progreso” de Ajustes la vacía.
app.sesion = sesion;
app.efimeros = crearEfimeros();
app.efimerosHuerfanos = 0;
app.barrer = (motivo) => {
  const n = app.efimeros.barrer(motivo);
  document.querySelectorAll('body > [data-em3d-efimero], body > .tb-sombra').forEach((x) => { app.efimerosHuerfanos++; x.remove(); });
  return n;
};
const barrerSiHay = (motivo) => { if (app.efimeros.cuantos()) app.barrer(motivo); };
window.addEventListener('blur', () => barrerSiHay('blur'));
document.addEventListener('visibilitychange', () => { if (document.hidden) barrerSiHay('oculta'); });
window.addEventListener('pagehide', () => barrerSiHay('pagehide'));

// Calidad automática: si el equipo no alcanza unos 45 cuadros por segundo, la imagen se dibuja con menos
// píxeles (un poco menos nítida, pero fluida); cuando sobra rendimiento, vuelve a la nitidez completa.
app.calidad = {
  modo: 'auto', actual: 0, max: 1, min: 1, techo: 1, ints: [], acum: 0, espera: 0, buenos: 0, prev: null, sinMejora: false, fps: 0, objetivo: 60,
  poner(m) {
    this.modo = m;
    // en automático nunca baja tanto que se vea borroso (salvo sin tarjeta de video, donde la fluidez manda)
    Object.assign(this, rango(m)); // max y min
    this.sinMejora = false;
    this.fijar(this.max);
    this.reiniciar();
  },
  // con otro tamaño de ventana cambia el tope de píxeles
  alMedir() {
    if (EQUIPO.movil) EQUIPO.dpr = window.devicePixelRatio || 1; // un teléfono plegable tiene dos pantallas distintas
    if ((this.modo === 'auto' || EQUIPO.movil) && !SOFTWARE && this.actual && Math.abs(rango(this.modo).max - this.max) > 0.02) this.poner(this.modo);
  },
  fijar(v) { v = Math.round(v * 100) / 100; if (v !== this.actual) { this.actual = v; renderer.setPixelRatio(v); } },
  // en reposo no se dibuja: esos cuadros no sirven para saber qué tan rápido es el equipo
  pausa() { this.ints = []; this.acum = 0; this.prev = null; },
  // al cambiar de sección cambia lo que hay que dibujar: se vuelve a medir desde cero
  reiniciar() { this.ints = []; this.acum = 0; this.buenos = 0; this.prev = null; this.techo = this.max; this.espera = performance.now() + 2000; },
  medir(crudo) {
    if (crudo > 0.6) { this.ints = []; this.acum = 0; return; } // una pausa (pestaña oculta, carga) no cuenta
    this.ints.push(crudo); this.acum += crudo;
    if (this.acum < 1) return;
    // se usa la mediana: una pausa aislada no debe hacer creer que el equipo es lento
    const ord = this.ints.sort((x, y) => x - y), med = ord[ord.length >> 1];
    this.ints = []; this.acum = 0;
    const fps = 1 / med;
    this.fps = fps;
    if (this.modo !== 'auto') return;
    const meta = Math.min(this.objetivo, 60);
    const ahora = performance.now();
    if (ahora < this.espera) return;
    if (this.prev) {
      // si bajar la nitidez no ayudó, el límite no es el dibujo (ahorro de batería, ventana en segundo plano): se deshace y no se vuelve a intentar
      if (fps < this.prev.fps * 1.12) { this.fijar(this.prev.nivel); this.sinMejora = true; }
      this.prev = null;
      return;
    }
    if (fps < meta * 0.86 && this.actual > this.min && !this.sinMejora) {
      this.prev = { nivel: this.actual, fps };
      this.techo = this.actual * 0.97;
      this.fijar(Math.max(this.min, this.actual * 0.85));
      this.espera = ahora + 1500; this.buenos = 0;
    } else if (fps > meta * 0.95) {
      if (++this.buenos >= 3 && this.actual < this.techo) { this.fijar(Math.min(this.techo, this.actual * 1.12)); this.espera = ahora + 1200; this.buenos = 0; }
    } else this.buenos = 0;
  },
};

// Los "programas de dibujo" (shaders) que prepara la tarjeta de video se guardan para siempre:
// así, al volver a una sección, no hay que prepararlos de nuevo (eso congelaba la app hasta medio segundo)
// Los de código propio (la llama, el vapor, la nube de atracción) no: three.js les da un número nuevo cada vez que se vuelven a
// crear, así que el guardado no servía y se juntaba uno más en cada visita. Esos se sueltan con su escena
function fijarProgramas() {
  for (const p of renderer.info.programs || []) if (!p.__fijo && p.type !== 'ShaderMaterial') { p.__fijo = true; p.usedTimes++; }
}
// Al entrar a una sección, los programas nuevos se preparan en segundo plano (sin congelar la página);
// mientras tanto se sigue viendo el último cuadro y el panel ya responde
let dibujar = true, preparando = null;
app.prepararDibujo = () => {
  if (!renderer.compile || !renderer.properties) return;
  const yo = {};
  preparando = yo; dibujar = false;
  const fin = () => { if (preparando === yo) { preparando = null; dibujar = true; fijarProgramas(); app.despertar(); } };
  setTimeout(fin, 3000); // por si el navegador nunca avisa
  // como compileAsync de three.js, pero sin caerse si una sección cambia un letrero (y libera su material)
  // mientras todavía se está preparando
  try {
    prepararLotes(app);
    const pendientes = renderer.compile(scene, camera);
    const revisar = () => {
      for (const m of pendientes) { const pr = renderer.properties.get(m).currentProgram; if (!pr || pr.isReady()) pendientes.delete(m); }
      if (pendientes.size) setTimeout(revisar, 10); else fin();
    };
    setTimeout(revisar, 10);
  } catch (_) { fin(); }
};

iniciarToque(app); // antes que nadie: los demás le preguntan si fue un toque
app.interaccion = new Interaccion(app);
app.letreros = crearLetreros(app);
app.nitidez = crearNitidez(app);
iniciarAcercar(app);
// zona de arriba al centro: los selectores principales de cada sección. La guía y los avisos van sobre la barra (anuncio)
app.centro = $('arribaCentro');
app.anuncio = crearAnuncios(app);
app.reencuadrar = () => {}; app.zonaCambio = () => {}; app.ajustar = () => {}; // los de verdad están más abajo
const marco = iniciarMarco(app);
deslizable(barra);
barraEnUnaFila(app);
respuestasALaVista(app);
window.__em3d = app;
window.__em3dAviso = aviso; // la app de escritorio lo usa para avisar que descargó una versión nueva

app.ficha = {
  // quieta: la ficha va encima de la escena y la vista no se corre al abrirla, al desplegarla ni al cerrarla (Laboratorio libre)
  quieta: false,
  mostrar({ titulo, html, acciones = [] }) {
    fichaEl.innerHTML = '';
    // la ficha quieta es corta: «Escuchar» va arriba, junto a la X, y no ocupa otra fila
    const voz = app.voz.boton((b) => app.voz.ficha(b)), corta = app.ficha.quieta && !acciones.length;
    if (corta) voz.setAttribute('aria-label', 'Escuchar la ficha');
    fichaEl.append(
      h('div', { class: 'ficha-cab' }, h('h2', { html: titulo }), corta ? voz : null, h('button', { class: 'cerrar hoja-x', title: 'Cerrar ficha', 'aria-label': 'Cerrar ficha', onclick: () => app.ficha.ocultar(), html: IC.x })),
      h('div', { class: 'ficha-cuerpo', html }),
      corta ? '' : h('div', { class: 'ficha-acc' }, ...acciones.map(([t, f, c]) => h('button', { class: 'btn ' + (c || ''), onclick: f, html: t })), voz),
    );
    fichaEl.scrollTop = 0;
    if (fichaEl.hidden) { if (app.ficha.quieta) app.retenerVista(() => { app.dejarLugar('ficha'); fichaEl.hidden = false; }); else app.dejarLugar('ficha'); }
    fichaEl.hidden = false;
  },
  ocultar() { if (app.ficha.quieta && !fichaEl.hidden) app.retenerVista(() => { fichaEl.hidden = true; }); else fichaEl.hidden = true; },
};

// Cámara: transición suave
let anim = null;
// dur = 'vivo': no parte de nuevo cada vez que se pide; persigue el destino (el borde del panel se está arrastrando)
const SIGUE = 14; // qué tan rápido lo persigue (por segundo)
app.irA = (destino, distancia, dir, dur = 0.7) => {
  const d = dir ? dir.clone().normalize() : camera.position.clone().sub(controls.target).normalize();
  if (app.libreCfg) app.libreCfg.llegando = false; // este viaje no es el del encuadre
  // movimiento suave: viajes cortos. Quieto: la vista cambia de una vez, con un fundido breve si el cambio es grande
  const nivel = nivelMovimiento();
  if (dur !== 'vivo' && nivel < 2) {
    if (!nivel && dur > 0.3 && lienzo.animate) lienzo.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
    dur = nivel ? Math.min(dur, 0.35) : 0.001;
  }
  anim = {
    t: 0, dur, vivo: dur === 'vivo',
    t0: controls.target.clone(), t1: destino.clone(),
    p0: camera.position.clone(), p1: destino.clone().addScaledVector(d, distancia),
  };
};
// a qué distancia se ve completa una caja en esta pantalla
app.lejosDe = (caja, margen = 1.15) => {
  const r = Math.max(caja.getSize(new THREE.Vector3()).length() / 2, 1.5);
  const fv = THREE.MathUtils.degToRad(camera.fov);
  const fh = 2 * Math.atan(Math.tan(fv / 2) * camera.aspect);
  return Math.min(Math.max((r / Math.sin(Math.min(fv, fh) / 2)) * margen, 4), 100);
};
app.encuadrar = (caja, dir, margen = 1.15) => {
  if (!caja || caja.isEmpty()) { app.irA(new THREE.Vector3(), 16, dir); return; }
  app.irA(caja.getCenter(new THREE.Vector3()), app.lejosDe(caja, margen), dir);
};
app.ajustarPiso = () => {
  const m = app.modoActivo;
  let y = -5;
  const caja = m && m.caja ? m.caja(app) : null;
  if (caja && !caja.isEmpty()) y = caja.min.y - 0.6;
  piso.position.y = y;
};
app.ponerPiso = (v) => {
  piso.visible = v;
  controls.maxPolarAngle = v ? Math.PI / 2 - 0.04 : Math.PI; // con el piso a la vista no se mira desde abajo de él
  luz.sol.castShadow = v;
  if (v) app.ajustarPiso();
  $('btnPiso').setAttribute('aria-pressed', String(v));
};

// Las vistas que por detrás no se entendían (textos, fichas, pantallas y planos) dicen su “frente”: la cámara ya NO se detiene
// ahí (Fase 10A: giro de 360° libre); el frente queda como vista sugerida para el encuadre y para “Centrar vista”.
// Con { estricto: true } el giro vuelve a tener tope de “grados” hacia cada lado (ninguna escena lo usa hoy).
app.giro = null;
app.limitarGiro = (frente, grados = 75, opciones = {}) => {
  controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
  if (!frente) { app.giro = null; return; }
  const az = Math.atan2(frente.x, frente.z), tope = THREE.MathUtils.degToRad(grados);
  app.giro = { dir: frente.clone().normalize(), min: az - tope, max: az + tope, estricto: !!(opciones && opciones.estricto) };
};

/* ---------- menú de modos ---------- */
const menu = $('menu'), btnMenu = $('btnMenu');
function pintarAvance() {
  const el = $('modoAvance');
  const e = app.modoId && app.modoId !== 'inicio' ? estadoProgreso(claveProgreso(app.modoId, app.subId)) : null;
  const ver = !!(e && e.total && e.hechos); // en cero no dice nada: se muestra desde el primer avance
  el.hidden = !ver;
  if (!ver) return;
  el.classList.toggle('ok', e.completo);
  el.textContent = (e.completo ? '✓ ' : '') + `${e.hechos} de ${e.total}`;
  el.title = `Avance en esta sección: ${e.hechos} de ${e.total}`;
}
alCambiarProgreso(() => pintarAvance());
// Menú de temas: arriba el buscador; cada módulo cerrado, salvo el que se está viendo
function construirMenu() {
  menu.innerHTML = '';
  const filas = [], grupos = [];
  for (const g of GRUPOS) {
    const sec = h('div', { class: 'mgrupo' }, h('div', { class: 'mgrupo-t' }, g.nombre));
    grupos.push(sec);
    for (const m of MODOS.filter(x => x.grupo === g.id)) {
      const aqui = app.modoId === m.id, partes = (m.subs || []).filter(s => !s.en);
      const botones = partes.map(s => h('button', {
        class: 'msub' + (aqui && (m.subs.find(x => x.id === app.subId)?.en || app.subId) === s.id ? ' activo' : ''),
        onclick: () => { irModo(m.id, s.id); cerrarMenu(); },
      }, s.nombre, marcaAvance(claveProgreso(m.id, s.id))));
      const lista = partes.length ? h('div', { class: 'msubs', hidden: !aqui }, ...botones) : null;
      const abrir = (si) => { if (lista) { lista.hidden = !si; plg.setAttribute('aria-expanded', String(si)); } };
      const plg = lista ? h('button', { class: 'm-plg', 'aria-expanded': String(aqui), 'aria-label': `Secciones de ${m.nombre}`, title: 'Ver sus secciones', html: IC.abajo, onclick: () => abrir(lista.hidden) }) : null;
      const item = h('div', { class: 'mitem' + (aqui ? ' activo' : '') },
        h('div', { class: 'mfila' }, h('button', { class: 'mbtn', onclick: () => { irModo(m.id, m.subs ? m.subs[0].id : null); cerrarMenu(); } },
          h('span', { class: 'mico', html: m.icono }),
          h('span', { class: 'mtxt' }, h('b', {}, m.nombre, m.subs ? null : marcaAvance(claveProgreso(m.id))), h('small', {}, m.desc))), plg), lista);
      sec.append(item);
      filas.push({ m, item, sec, partes, botones, abrir, aqui });
    }
    menu.append(sec);
  }
  // las mismas reglas del buscador de toda la app, pero solo secciones: por nombre, por otros nombres y por objetivo de aprendizaje
  const vacio = h('p', { class: 'm-vacio', hidden: true }, 'No hay nada con ese nombre. Pruebe con otra palabra o con un número de OA.');
  let primera = null; // la que mejor calza: a esa lleva Enter
  const enTodo = h('button', { class: 'btn m-todo', hidden: true, onclick: () => app.abrirBuscador(btnMenu, buscar.value.trim()) });
  const filtrar = () => {
    const q = buscar.value.trim(), son = q ? seccionesDe(q) : null;
    primera = son && son.size ? [...son][0].split('/') : null;
    enTodo.hidden = !q; enTodo.textContent = `Buscar “${q}” en toda la app`;
    let hay = false;
    for (const f of filas) {
      const porNombre = !son || son.has(`${f.m.id}/`);
      const van = f.partes.map(s => !!son && [s, ...f.m.subs.filter(x => x.en === s.id)].some(x => son.has(`${f.m.id}/${x.id}`))), alguna = van.includes(true);
      f.botones.forEach((b, i) => { b.hidden = alguna && !van[i]; });
      f.item.hidden = !porNombre && !alguna; f.abrir(q ? alguna : f.aqui);
      hay = hay || !f.item.hidden;
    }
    grupos.forEach(g => { g.hidden = ![...g.querySelectorAll('.mitem')].some(x => !x.hidden); });
    vacio.hidden = hay;
    if (q) menu.scrollTop = 0;
  };
  const buscar = h('input', { type: 'search', class: 'm-buscar', placeholder: 'Buscar una sección, un tema o un OA', 'aria-label': 'Buscar una sección, un tema o un OA', spellcheck: false, autocomplete: 'off', oninput: filtrar,
    onkeydown: (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); if (buscar.value) { buscar.value = ''; filtrar(); } else { cerrarMenu(); btnMenu.focus(); } }
      if (e.key === 'Enter' && primera) { irModo(primera[0], primera[1] || null); cerrarMenu(); }
    } });
  menu.prepend(buscar); menu.append(vacio, enTodo);
  menu.append(h('div', { class: 'mpie' },
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); irModo('inicio', 'tarjetas'); } }, 'Pantalla de inicio'),
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); irModo('inicio', 'mapa'); } }, 'Mapa del currículum')),
    ...(EN_EXE ? [h('div', { class: 'mpie' }, h('button', { class: 'btn peligro', onclick: cerrarApp }, 'Cerrar la aplicación'))] : []));
}
function abrirMenu() {
  construirMenu(); menu.hidden = false; btnMenu.setAttribute('aria-expanded', 'true');
  const aqui = menu.querySelector('.mitem.activo');
  if (aqui) menu.scrollTop = Math.max(0, aqui.offsetTop - 60); // el módulo actual, a la vista bajo el buscador
  if (!app.compacto()) menu.querySelector('.m-buscar').focus({ preventScroll: true }); // en el celular no se abre el teclado solo
}
function cerrarMenu() { menu.hidden = true; btnMenu.setAttribute('aria-expanded', 'false'); }
btnMenu.addEventListener('click', () => (menu.hidden ? abrirMenu() : cerrarMenu()));

function irModo(id, sub) {
  // lo primero, en los dos caminos (otra pestaña del mismo módulo y otro módulo)
  app.barrer('irModo'); quitarRelatos(); quitarFigura(); saleSeccion();
  const def = MODOS.find(m => m.id === id) || MODOS[0];
  if (def.subs && !def.subs.find(s => s.id === sub)) sub = def.subs[0].id;
  app.inmersiva = false; teclasInm.clear(); desactivarHotbar();
  app.limitarGiro(null); app.letreros.solidos = null;
  app.clics = []; app.ganchos = {}; app.cierresAqui = []; // lo que usan los momentos: cada sección anota lo suyo al entrar
  if (app.modoActivo && app.modoId === def.id && app.modoActivo.cambiarSub) {
    app.subId = sub;
    app.anuncio.reiniciarPreguntas();
    app.modoActivo.cambiarSub(app, sub);
    app.prepararDibujo();
  } else {
    if (app.modoActivo) {
      app.interaccion.desactivar();
      app.modoActivo.salir && app.modoActivo.salir(app);
    }
    panel.innerHTML = ''; barra.innerHTML = ''; olvidarControles(); app.ficha.ocultar(); quitarPanelDer(app); app.ponerSecciones(null);
    app.centro.innerHTML = ''; cerrarVentanitas(); app.carrusel = null; app.libreCfg = null;
    barra.hidden = true;
    limpiarAvisos();
    app.calidad.reiniciar();
    app.modoActivo = def.mod; app.modoId = def.id; app.subId = sub;
    def.mod.entrar(app, sub);
    app.prepararDibujo();
  }
  sincronizarControles(app);
  barra.hidden = !barra.children.length;
  // los módulos que no arman su propia lista de secciones usan la del menú
  if (!$('secciones').children.length && def.subs && def.subs.length > 1) {
    const aqui = def.subs.find((s) => s.id === sub);
    barraSubs(app, def.id, def.subs.filter((s) => !s.en).map((s) => [s.id, s.nombre, '']), (aqui && aqui.en) || sub);
  }
  app.letreros.reiniciar();
  vista.casa = vista.movida = false;
  raiz.classList.toggle('en-portada', def.id === 'inicio');
  marco.entrada();
  // las secciones que encuadran en la zona libre lo hacen de nuevo cuando la barra ya está a la vista
  if (app.libreCfg) requestAnimationFrame(() => app.reencuadrar());
  const enPortada = def.id === 'inicio';
  if (!enPortada) visitar(claveProgreso(def.id, sub));
  else verInterfaz(true);
  if (enPortada) construirPortada(app, MODOS, GRUPOS); else escribir('ultimo', { id: def.id, sub });
  $('portada').hidden = !enPortada;
  ajustar();
  cerrarMenu();
  let parte = def.subs ? def.subs.find(s => s.id === sub) : null;
  if (parte && parte.en) parte = def.subs.find(s => s.id === parte.en); // el título es el de la pestaña que la contiene
  const subNom = parte ? parte.nombre : null;
  const grupoNom = GRUPOS.find(g => g.id === def.grupo)?.nombre || '';
  $('modoTitulo').textContent = subNom || def.nombre;
  $('modoSub').textContent = subNom && subNom !== def.nombre ? def.nombre : grupoNom.replace(/^Tema (\d) · .*/, 'Tema $1');
  pintarAvance();
  ponerAvisoModelo(app, claveAviso(def.id, sub)); // «Límites del modelo»: solo en las secciones que tienen aviso
  app.despertar();
  app.direccion = '#' + def.id + (sub ? '-' + sub : '');
  try { history.replaceState(history.state, '', app.direccion); } catch (_) {}
  if (piso.visible) setTimeout(app.ajustarPiso, 50);
  for (const f of app.alEntrar || []) f();
  llegaSeccion(); // después de todo: lo que se arma al entrar no suena
}
app.irModo = irModo;
app.nombreSeccion = (id, sub) => {
  const def = MODOS.find((m) => m.id === id);
  if (!def) return id;
  const parte = def.subs && def.subs.find((s) => s.id === sub);
  return parte ? parte.nombre : def.nombre;
};
let pendienteDock = false;
new MutationObserver(() => {
  if (pendienteDock) return;
  pendienteDock = true;
  requestAnimationFrame(() => { pendienteDock = false; if (app.modoId !== 'inicio') sincronizarControles(app); });
}).observe(panel, { childList: true, subtree: true });
app.refrescarBarra = () => { barra.hidden = !barra.children.length; };
// tecla de cada botón de vista, arriba a la derecha del botón (para no tener que memorizarlas)
[['btnInicio', rotulo('inicio')], ['btnCentrar', 'C'], ['btnAcercar', '+'], ['btnAlejar', '−'], ['btnPresentar', rotulo('presentar')], ['btnCompleta', rotulo('completa')], ['btnEsconder', 'H'], ['btnSonido', 'U'], ['btnInterrogar', 'I'], ['btnRayar', 'Y'], ['btnCompartir', 'Q'], ['btnCalma', MAC ? '' : 'Pausa'], ['btnAyuda', rotulo('ayuda')]].forEach(([id, t]) => { const b = $(id); if (b && t) b.append(h('kbd', { class: 'tecla-esq', 'aria-hidden': 'true' }, t)); });

/* ---------- botones de vista ---------- */
$('btnCentrar').addEventListener('click', () => {
  const c = app.libreCfg;
  if (c) {
    if (c.frente) c.dir = c.frente;
    // donde la persona pone y mueve cosas (Formación de enlaces), se centra lo que hay ahora y no lo que había al entrar
    const viva = app.modoActivo && app.modoActivo.cajaViva ? app.modoActivo.cajaViva(app) : null;
    if (viva) app.encuadrarLibre(viva, c.dir, c.margen); else app.reencuadrar();
    return;
  }
  const m = app.modoActivo;
  app.encuadrar(m && m.caja ? m.caja(app) : null, app.giro ? app.giro.dir : undefined);
});
const zoom = (k) => {
  if (k < 1) app.alAcercar();
  const d = camera.position.clone().sub(controls.target);
  const L = THREE.MathUtils.clamp(d.length() * k, controls.minDistance, controls.maxDistance);
  app.irA(controls.target.clone(), L, d, 0.3);
  anim.propia = true; // este viaje lo pidió la persona: la vista ya no es la que dejó la app
};
$('btnAcercar').addEventListener('click', () => zoom(0.75));
$('btnAlejar').addEventListener('click', () => zoom(1.33));
$('btnPiso').addEventListener('click', () => app.ponerPiso(!piso.visible));
/* sonido: apagado hasta que alguien lo activa; la app recuerda la elección */
const btnSonido = $('btnSonido');
function pintarSonido() {
  const v = sonido.activo;
  btnSonido.setAttribute('aria-pressed', String(v));
  btnSonido.title = `Sonido: ${v ? 'activado' : 'apagado'} (U)`;
  document.querySelectorAll('[data-sonido]').forEach((b) => b.poner && b.poner(v));
}
sonido.alCambiar(pintarSonido); pintarSonido();
app.alternarSonido = () => {
  if (!sonido.disponible) { aviso('Este navegador no puede reproducir los sonidos de la app.', 'alerta', 3000); return; }
  const v = sonido.alternar();
  if (v) sonido.tocar('acierto');
  aviso(v ? 'Sonido activado.' : 'Sonido apagado.', 'info', 1800);
};
btnSonido.addEventListener('click', app.alternarSonido);
// Pantalla completa: en la app de escritorio la pone la ventana misma (Esc no la quita); en el navegador se
// "reserva" la tecla Esc para la app, así que para salir se usa F11, el botón o mantener apretado Esc
const ESCRITORIO = window.escritorio && typeof window.escritorio.pantallaCompleta === 'function' ? window.escritorio : null;
let pcEscritorio = false;
if (ESCRITORIO && ESCRITORIO.alCambiar) ESCRITORIO.alCambiar((v) => { pcEscritorio = !!v; });
if (ESCRITORIO && ESCRITORIO.estado) ESCRITORIO.estado().then((v) => { pcEscritorio = !!v; }).catch(() => {});
app.enPantallaCompleta = () => (ESCRITORIO ? pcEscritorio : !!document.fullscreenElement);
app.pantallaCompleta = () => {
  if (ESCRITORIO) { ESCRITORIO.pantallaCompleta().then((v) => { pcEscritorio = !!v; }).catch(() => {}); return; }
  if (document.fullscreenElement) { try { navigator.keyboard.unlock(); } catch (_) {} document.exitFullscreen().catch(() => {}); return; }
  if (!raiz.requestFullscreen) { aviso('Este navegador no permite pantalla completa aquí.', 'alerta'); return; }
  raiz.requestFullscreen({ navigationUI: 'hide' }).then(() => {
    try { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {}); } catch (_) {}
  }).catch(() => aviso('Este navegador no permite pantalla completa aquí.', 'alerta'));
};
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { try { navigator.keyboard.unlock(); } catch (_) {} } });
$('btnCompleta').addEventListener('click', () => app.pantallaCompleta());
$('btnEsconder').addEventListener('click', () => { cerrarVentanitas(); app.verInterfaz(false); });
const ayuda = $('ayuda');
function abrirAyuda(origen) { abrirDialogo(ayuda, { origen: origen || document.activeElement, tecla: 'F1' }); }
$('btnAyuda').addEventListener('click', () => abrirAyuda($('btnAyuda')));
$('cerrarAyuda').addEventListener('click', () => cerrarDialogo());
$('btnAjustes').addEventListener('click', () => abrirAjustes(app));
$('btnInicio').addEventListener('click', () => irModo('inicio'));
// la casa, junto al menú: lo mismo, siempre a la vista. No trae tecla; se le puede dar una en Ajustes, Teclado
const irACasa = () => { cerrarVentanitas(); cerrarMenu(); irModo('inicio'); };
$('btnCasa').addEventListener('click', irACasa);
app.rotularCasa = () => { const t = rotuloCasa(app), b = $('btnCasa'); b.title = t ? `Inicio (${t})` : 'Inicio'; if (t) b.setAttribute('aria-keyshortcuts', t.replace('⌥ ', 'Alt+').replace('Inicio', 'Home')); else b.removeAttribute('aria-keyshortcuts'); };
app.rotularCasa();
$('cerrarAjustes').addEventListener('click', () => cerrarDialogo());
$('ajustes').addEventListener('click', (e) => { if (e.target.id === 'ajustes') cerrarDialogo(); });
$('btnPresentar').addEventListener('click', () => app.alternarDocente($('btnPresentar')));
app.capturar = (n) => capturar(app, n);
$('abrirGuia').addEventListener('click', () => abrirDialogo($('guia')));
$('cerrarGuia').addEventListener('click', () => cerrarDialogo());
$('guia').addEventListener('click', (e) => { if (e.target.id === 'guia') cerrarDialogo(); });
ayuda.addEventListener('click', (e) => { if (e.target === ayuda) cerrarDialogo(); });
$('btnGuia').addEventListener('click', () => app.anuncio.alternar());

/* ---------- letreros 3D: Todos / Al pasar / Ninguno ---------- */
const btnLetreros = $('btnLetreros');
app.ponerLetreros = (v, op) => {
  app.letreros.poner(v, op);
  const n = app.letreros.nivel, nombre = NIVELES.find(x => x[0] === n)[1];
  btnLetreros.dataset.nivel = n;
  btnLetreros.title = `Letreros 3D: ${nombre} (toque para cambiar)`;
  btnLetreros.setAttribute('aria-label', btnLetreros.title);
};
app.ponerLetreros(app.letreros.nivel);
btnLetreros.addEventListener('click', () => {
  const i = NIVELES.findIndex(x => x[0] === app.letreros.nivel);
  app.ponerLetreros(NIVELES[(i + 1) % NIVELES.length][0]);
  aviso({ todos: 'Letreros: se ven todos.', pasar: 'Letreros: aparecen al pasar el mouse (o tocar) cerca.', ninguno: 'Letreros: ocultos.' }[app.letreros.nivel], 'info', 2400);
});

/* ---------- ocultar toda la interfaz (tecla H) ---------- */
function verInterfaz(v) {
  raiz.classList.toggle('sin-ui', !v);
  $('verUI').hidden = v;
  cerrarVentanitas();
  if (!v) { cerrarMenu(); app.ficha.ocultar(); }
  setTimeout(() => app.zonaCambio(), 30);
}
app.verInterfaz = verInterfaz;
$('verUI').addEventListener('click', () => verInterfaz(true));

// al girar la cámara arrastrando, la barra y los selectores se atenúan para no estorbar la vista
{
  let ini = null, hecho = null, atenuada = false;
  renderer.domElement.addEventListener('pointerdown', (e) => { ini = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointermove', (e) => {
    if (!ini || atenuada || !e.buttons || !controls.enabled) return;
    if (Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 8) { atenuada = true; clearTimeout(hecho); raiz.classList.add('girando'); } // una vez por arrastre
  });
  const soltar = () => { if (!ini) return; ini = null; atenuada = false; clearTimeout(hecho); hecho = setTimeout(() => raiz.classList.remove('girando'), 250); };
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);
}

/* ---------- teclado ---------- */
// Recorrido con WASD / flechas: movimiento continuo y suave mientras se mantiene la tecla (Shift = más rápido)
const MOV = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, 1], w: [0, 1], arrowdown: [0, -1], s: [0, -1] };
const teclasMov = new Set();
const velCam = new THREE.Vector3();
let rapido = false, velZoom = 0;
const teclasInm = new Set(); // acciones de movimiento apretadas (modo inmersivo)
const MOV_INM = ['adelante', 'atras', 'izquierda', 'derecha', 'subir', 'bajar', 'rapido'];
window.addEventListener('keydown', (e) => { rapido = e.shiftKey; });
window.addEventListener('keyup', (e) => { rapido = e.shiftKey; });
// (los vectores se reutilizan: esto corre en cada cuadro)
const ARRIBA = new THREE.Vector3(0, 1, 0), obj = new THREE.Vector3(), adelante = new THREE.Vector3(), der = new THREE.Vector3(), arr = new THREE.Vector3(), paso = new THREE.Vector3();
function moverCamara(dt) {
  if (!teclasMov.size && !teclasInm.size && !velZoom && !velCam.x && !velCam.y && !velCam.z) return;
  let x = 0, y = 0;
  for (const k of teclasMov) { const m = MOV[k]; if (m) { x += m[0]; y += m[1]; } }
  obj.set(0, 0, 0);
  if (app.inmersiva && teclasInm.size) {
    // como en un juego: W avanza hacia donde se mira (en horizontal), A y D de lado, Espacio sube y Ctrl baja
    camera.getWorldDirection(adelante); adelante.y = 0;
    if (adelante.lengthSq() < 1e-4) adelante.set(0, 0, -1).applyQuaternion(camera.quaternion).setY(0);
    adelante.normalize();
    der.crossVectors(adelante, ARRIBA).normalize();
    const f = (teclasInm.has('adelante') ? 1 : 0) - (teclasInm.has('atras') ? 1 : 0);
    const l = (teclasInm.has('derecha') ? 1 : 0) - (teclasInm.has('izquierda') ? 1 : 0);
    const u = (teclasInm.has('subir') ? 1 : 0) - (teclasInm.has('bajar') ? 1 : 0);
    obj.addScaledVector(adelante, f).addScaledVector(der, l).addScaledVector(ARRIBA, u);
    if (obj.lengthSq()) obj.normalize().multiplyScalar(teclasInm.has('rapido') ? 10 : 4);
  } else if (x || y) {
    const dist = camera.position.distanceTo(controls.target);
    const v = dist * (rapido ? 0.9 : 0.35); // unidades por segundo, según qué tan lejos está la cámara
    der.set(1, 0, 0).applyQuaternion(camera.quaternion);
    arr.set(0, 1, 0).applyQuaternion(camera.quaternion);
    obj.addScaledVector(der, x).addScaledVector(arr, y).normalize().multiplyScalar(v);
  }
  // acercar / alejar continuo con + y −
  const z = (teclasMov.has('+') ? -1 : 0) + (teclasMov.has('-') ? 1 : 0);
  velZoom += (z * 1.1 - velZoom) * (1 - Math.exp(-dt * 7));
  if (Math.abs(velZoom) > 1e-3) {
    if (z < 0) app.alAcercar();
    paso.copy(camera.position).sub(controls.target);
    const L = THREE.MathUtils.clamp(paso.length() * Math.exp(velZoom * dt), controls.minDistance, controls.maxDistance);
    camera.position.copy(controls.target).add(paso.setLength(L));
  } else velZoom = 0;
  velCam.lerp(obj, 1 - Math.exp(-dt * 7)); // acelera y frena con suavidad
  if (velCam.lengthSq() < 1e-6) { velCam.set(0, 0, 0); return; }
  controls.target.addScaledVector(velCam, dt); camera.position.addScaledVector(velCam, dt);
  const L = controls.target.length();
  if (L > 55) { camera.position.addScaledVector(controls.target, 55 / L - 1); controls.target.setLength(55); }
}
// ¿sigue la cámara donde la dejó la app, o ya la movió la persona? (los letreros se comportan distinto: letreros.js)
function seguirVista(dt) {
  const v = vista, p = camera.position, t = controls.target, lejos = p.distanceTo(t);
  if (p.distanceTo(v.pos) + t.distanceTo(v.mira) > 2e-4 * lejos) { v.pos.copy(p); v.mira.copy(t); v.quieta = 0; } else v.quieta += dt;
  if (anim) { v.movida = !!anim.propia; v.casa = false; return; }
  if (v.movida) return;
  if (!v.casa) { v.casa = true; v.recintos = false; v.pos0.copy(p); v.mira0.copy(t); v.lejos = lejos; controls.minDistance = minimoDe(lejos); }
  else if (p.distanceTo(v.pos0) + t.distanceTo(v.mira0) > 0.01 * lejos) v.movida = true;
}
// Alt + flechas: gira la vista de a 15° alrededor de lo que se mira, sin mouse
const GRADOS_TECLA = 15, giroTecla = new THREE.Spherical();
app.girarVista = (dx, dy) => {
  const d = (anim && !anim.vivo ? anim.p1.clone().sub(anim.t1) : camera.position.clone().sub(controls.target)), mira = (anim && !anim.vivo ? anim.t1 : controls.target).clone(), a = THREE.MathUtils.degToRad(GRADOS_TECLA);
  giroTecla.setFromVector3(d);
  giroTecla.theta += dx * a;
  giroTecla.phi = THREE.MathUtils.clamp(giroTecla.phi + dy * a, Math.max(0.02, controls.minPolarAngle), Math.min(Math.PI - 0.02, controls.maxPolarAngle));
  app.irA(mira, d.length(), new THREE.Vector3().setFromSpherical(giroTecla), 0.25);
  anim.propia = true;
};
const GIRO_TECLA = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const pasoDocente = (d) => { if (app.modoId === 'inicio') app.pasoRuta(d); else app.momentos.paso(d); };
app.pasoDocente = pasoDocente;
window.addEventListener('keydown', (e) => {
  // Escape a mitad de un arrastre solo lo cancela: no abre Ajustes ni cierra el menú en esa misma pulsación
  if (e.key === 'Escape' && app.efimeros.cuantos()) { app.barrer('escape'); e.preventDefault(); return; }
  // buscar en toda la app: también desde una casilla. Ctrl solo es «bajar» en el laboratorio: se suelta para no seguir bajando
  if (esBuscar(e)) { e.preventDefault(); if (!e.repeat) { teclasInm.clear(); app.abrirBuscador(); } return; }
  // con el foco en una lista o un deslizador, el control remoto (Av Pág y Re Pág) sigue moviendo la clase
  const remoto = app.ajustes.docente && /^Page(Up|Down)$/.test(e.key) && e.target.matches('select, input[type="range"]');
  if (escribiendo(e) && !remoto) return;
  const k = e.key.toLowerCase();
  if (app.pizarra.tecla(e)) { e.preventDefault(); return; } // al rayar: deshacer, borrar todo, el cursor con las flechas y Espacio para mover la vista
  const it = app.interaccion;
  const mundo = it.mundo;
  // Guardar (⌘S en Mac, Ctrl+S en los demás): solo donde hay algo que guardar (Laboratorio libre). Va antes de WASD, que también usa la S
  if (esGuardar(e)) { e.preventDefault(); if (e.repeat) return; if (app.alGuardar) app.alGuardar(); return; }
  // Deshacer y rehacer (⌘Z y ⇧⌘Z en Mac; Ctrl+Z, Ctrl+Mayús+Z y Ctrl+Y en los demás)
  if (esDeshacer(e)) {
    if (mundo && mundo.deshacer()) { aviso('Se deshizo el último cambio.', 'info', 1800); app.ficha.ocultar(); }
    e.preventDefault(); return;
  }
  if (esRehacer(e)) {
    if (mundo && mundo.rehacer()) { aviso('Se rehizo el cambio.', 'info', 1800); app.ficha.ocultar(); }
    e.preventDefault(); return;
  }
  // Alternativas de Mac a las teclas F (que allí manejan brillo, volumen y Launchpad). Van antes del filtro de modificadores de más abajo
  const mac = MAC && accionMac(e);
  if (mac && (app.ajustes.docente || !/^(anterior|siguiente)$/.test(mac))) { // fuera del Modo docente, ⌥← y ⌥→ giran la vista
    e.preventDefault();
    if (e.repeat) return;
    if (mac === 'presentar' || mac === 'docente') app.alternarDocente();
    else if (mac === 'inicio') irModo('inicio');
    else if (mac === 'completa') app.pantallaCompleta();
    else if (mac === 'ayuda') abrirAyuda();
    else if ((mac === 'anterior' || mac === 'siguiente') && app.ajustes.docente) pasoDocente(mac === 'siguiente' ? 1 : -1);
    return;
  }
  if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && GIRO_TECLA[e.key]) {
    e.preventDefault(); // Alt + ← es «atrás» en el navegador
    if (app.modoId !== 'inicio' && controls.enabled) app.girarVista(...GIRO_TECLA[e.key]);
    return;
  }
  if (app.interrogar.tecla(e)) { e.preventDefault(); return; } // sin nombres: Av Pág y Espacio muestran el siguiente
  // Modo docente: Av Pág, 1 a 5, P, B y «.» mandan antes que las teclas de movimiento
  if (!(e.ctrlKey || e.metaKey || e.altKey) && app.momentos.tecla(e)) { e.preventDefault(); return; }
  if (app.inmersiva && !e.metaKey && !soloAtajo(e, app.pizarra.activa)) { // al rayar, Ctrl es solo para Ctrl+Z y Ctrl+Y: no baja la cámara
    const acc = accionDe(app, e);
    if (MOV_INM.includes(acc)) {
      teclasInm.add(acc); e.preventDefault();
      if (acc === 'subir' && document.activeElement && /^(BUTTON|SUMMARY)$/.test(document.activeElement.tagName)) document.activeElement.blur();
      return;
    }
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (atajoClase(app, e)) { e.preventDefault(); return; }
  if (k === '/') { e.preventDefault(); if (!e.repeat) app.abrirBuscador(); return; } // de una letra: se apaga o pide Alt según Ajustes
  if (k === 'f1') { e.preventDefault(); abrirAyuda(); return; }
  if (k === 'f2') { e.preventDefault(); if (!e.repeat) app.alternarDocente(); return; } // lo mismo que F4
  if (k === 'f11') { e.preventDefault(); app.pantallaCompleta(); return; }
  if (k === 'f8') { e.preventDefault(); irModo('inicio'); return; }
  // la tecla que la persona le dio a la casa. Inicio, en un texto que se desliza o en una lista, sigue subiendo al principio
  if (app.modoId !== 'inicio' && !hayDialogo() && esCasa(e, teclaCasa(app)) && !(e.key === 'Home' && e.target.closest && e.target.closest('#panel, .panel-der, .ventanita, #menu, [role="tablist"], [role="listbox"]'))) { e.preventDefault(); irACasa(); return; }
  if (k === 'enter' && app.modoId === 'inicio' && $('portada').dataset.continuar && document.activeElement === document.body) { const [i, s] = JSON.parse($('portada').dataset.continuar); irModo(i, s); return; }
  // Esc abre y cierra la pantalla de Ajustes (si hay otra ventana abierta, primero cierra esa)
  if (k === 'escape') {
    e.preventDefault();
    if (cerrarVentanitas()) return;
    if (app.atomos.abierta()) { app.atomos.abrir(false, true); return; }
    if (app.anuncio.cerrarPreguntas()) return; // la caja «Preguntas» abierta se cierra primero
    if (raiz.classList.contains('sin-ui')) { verInterfaz(true); return; }
    const menuAbierto = $('menu') && !$('menu').hidden;
    if (menuAbierto) { cerrarMenu(); return; }
    if (app.pizarra.escape()) return;
    if (app.interrogar.escape()) return;
    if (app.momentos.escape()) return; // Modo docente: de a uno, hasta salir del modo
    abrirAjustes(app);
    return;
  }
  if (mundo && { v: 'mover', r: 'girar', l: 'enlazar', m: 'medir', x: 'borrar' }[k]) { it.poner({ v: 'mover', r: 'girar', l: 'enlazar', m: 'medir', x: 'borrar' }[k]); return; }
  if ((k === 'delete' || k === 'backspace') && mundo && mundo.sel && mundo.editable) {
    mundo.guardar(); mundo.quitarAtomo(mundo.sel); app.ficha.ocultar(); e.preventDefault(); return;
  }
  if (k === 'h' && app.modoId !== 'inicio') { verInterfaz(raiz.classList.contains('sin-ui')); return; }
  if ((k === ',' || k === '.') && app.carrusel && app.carrusel.isConnected) { app.carrusel.paso(k === ',' ? -1 : 1); e.preventDefault(); return; }
  if (k === 'c') { $('btnCentrar').click(); return; }
  if (k === 'u') { if (!e.repeat) app.alternarSonido(); return; }
  if (k === 'f' && mundo && mundo.sel) { app.irA(mundo.sel.p.clone(), 6); return; }
  if (k === '+' || k === '=' || k === '-' || k === '_') { teclasMov.add(k === '=' ? '+' : k === '_' ? '-' : k); e.preventDefault(); return; }
  const mov = MOV[k];
  if (mov) { teclasMov.add(k); e.preventDefault(); }
});
window.addEventListener('keyup', (e) => { const acc = accionDe(app, e); if (acc) teclasInm.delete(acc); const k = e.key.toLowerCase(); teclasMov.delete(k); if (k === '=' || k === '+') teclasMov.delete('+'); if (k === '_' || k === '-') teclasMov.delete('-'); });
window.addEventListener('blur', () => { teclasMov.clear(); teclasInm.clear(); });
app.soltarTeclas = () => { teclasMov.clear(); teclasInm.clear(); velCam.set(0, 0, 0); velZoom = 0; };
// Ctrl sirve para bajar, pero Ctrl + W cierra la ventana del navegador: si pasa por accidente, se pide confirmar
window.addEventListener('beforeunload', (e) => { if (app.inmersiva && teclasInm.has('bajar')) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- tamaño y ciclo ---------- */
// El rectángulo más grande de la pantalla que no tapa ningún recuadro, según la forma de lo que se muestra (area_calc.js).
// { cartel: false }: sin descontar la frase de la escena (los letreros la esquivan por su cuenta), pero siempre en el mismo hueco
// donde la cámara puso el modelo. Los avisos, que duran poco, no cuentan: no mueven la cámara.
// { camara: true }: para centrar la vista. Con la ficha quieta no se descuenta (los letreros sí la esquivan)
app.areaLibre = ({ cartel = true, camara = false } = {}) => {
  const A = raiz.getBoundingClientRect(), tapas = [];
  const pon = (el) => {
    if (!el || el.hidden || !el.offsetWidth) return;
    const r = el.getBoundingClientRect();
    if (r.height > 1) tapas.push({ x0: r.left - A.left, y0: r.top - A.top, x1: r.right - A.left, y1: r.bottom - A.top });
  };
  if (app.compacto()) [...$('arribaIzq').children].forEach(pon); else pon($('arribaIzq'));
  // en la sala el modelo va al centro: el título cuenta como una franja completa (en un celular acostado el alto vale más)
  const tit = $('docTitulo');
  if (tit && !tit.hidden && tit.offsetWidth && A.height >= 520) { const r = tit.getBoundingClientRect(); tapas.push({ x0: 0, y0: 0, x1: A.width, y1: r.bottom - A.top }); } else pon(tit);
  for (const el of [$('panel'), $('panelPestana'), $('docSalir'), $('docPregunta'), $('verUI'), $('desafio'), $('desLista'), $('graficoVivo'), raiz.querySelector('.ficha-enlace'), ...app.centro.children]) if (el && el.matches('.consigna') && el.offsetWidth) { const r = el.getBoundingClientRect(); tapas.push({ x0: 0, y0: 0, x1: A.width, y1: r.bottom - A.top }); } else pon(el); // la consigna va sola en su franja: la escena queda debajo, al centro
  if (quitaLugar({ abierta: !fichaEl.hidden, quieta: app.ficha.quieta, camara })) pon(fichaEl); else pon(app.panelDer);
  if (A.width > A.height) pon(app.atomos.el); // de pie va abajo, baja, y la vista no se mueve; acostado va al costado
  for (const el of $('inferior').children) if (el.id !== 'fraseCaja') { if (el.matches('[data-reserva-abajo]')) [...el.children].forEach(pon); else pon(el); }
  const sinCartel = [...tapas], ventana = ventanaDe(A.width, A.height, tapas);
  const hueco = (t) => Object.assign(mayorLibre({ W: A.width, H: A.height, tapas: t, prop: app.libreCfg ? app.libreCfg.prop : 0 }), { ventana, tapas });
  const c = app.anuncio.rectCartel({ guia: true });
  if (c) tapas.push({ x0: c.x, y0: c.y, x1: c.x + c.w, y1: c.y + c.h }); else pon($('fraseCaja').querySelector('.relato'));
  const a = hueco(tapas);
  if (cartel || tapas.length === sinCartel.length) return a;
  // al no contar la frase puede ganar otro hueco (el de debajo de «Leer», y el título caía sobre el modelo): se busca en las columnas de la cámara
  const l = hueco(sinCartel);
  if (l.x0 <= a.x0 + 1 && l.x1 >= a.x1 - 1 && l.y0 <= a.y0 + 1 && l.y1 >= a.y1 - 1) return l;
  return hueco([...sinCartel, { x0: -99, y0: 0, x1: a.x0 - 8, y1: A.height }, { x0: a.x1 + 8, y0: 0, x1: A.width + 99, y1: A.height }]);
};
// Centra y acerca la cámara para que la caja se vea completa dentro de la zona libre.
// angosta: desde dónde mirar en un celular vertical (una escena ancha se mira en diagonal: su largo corre hacia el fondo)
const esAngosta = () => raiz.clientWidth < 500 && raiz.clientWidth < raiz.clientHeight;
// dur: cuánto demora el viaje (sin decirlo, lo de siempre)
app.encuadrarLibre = (cajaMundo, dir, margen = 1.06, { suave = false, angosta = null, dur } = {}) => {
  const ancha = dir || new THREE.Vector3(0, 0.08, 1);
  app.libreCfg = { caja: cajaMundo.clone(), dir: angosta && esAngosta() ? angosta : ancha, margen, ancha, angosta };
  // distancia justa para que las 8 esquinas de la caja, miradas desde “dir”, queden dentro de la zona libre
  const n = app.libreCfg.dir.clone().normalize();
  // un cristal que gira solo cabe igual desde cualquier lado: la distancia no depende de hacia dónde mira la cámara
  if (app.modoActivo && app.modoActivo.vistaRedonda && app.modoActivo.vistaRedonda()) n.set(0, n.y, Math.hypot(n.x, n.z));
  const r = new THREE.Vector3(0, 1, 0).cross(n).normalize(), u = n.clone().cross(r);
  const c = cajaMundo.getCenter(new THREE.Vector3());
  const puntas = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(i & 1 ? cajaMundo.max.x : cajaMundo.min.x, i & 2 ? cajaMundo.max.y : cajaMundo.min.y, i & 4 ? cajaMundo.max.z : cajaMundo.min.z).sub(c));
  // su forma vista desde ahí (ancho dividido por alto) decide cuál de los huecos de la pantalla le conviene más
  app.libreCfg.prop = Math.max(0.05, ...puntas.map((v) => Math.abs(v.dot(r)))) / Math.max(0.05, ...puntas.map((v) => Math.abs(v.dot(u))));
  ajustar(suave);
  const a = app.areaLibre({ camara: true }), tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const kx = tan * (a.x1 - a.x0) / a.H, ky = tan * (a.y1 - a.y0) / a.H;
  let d = 4;
  for (const v of puntas) { const z = v.dot(n); d = Math.max(d, Math.abs(v.dot(r)) / kx + z, Math.abs(v.dot(u)) / ky + z); }
  app.irA(c, THREE.MathUtils.clamp(d * margen, 4, 100), app.libreCfg.dir, suave === 'vivo' ? suave : dur);
  // franja: queda un espacio bajo y ancho, o casi nada (en un celular vertical, con «Leer» abierto)
  const ancho = a.x1 - a.x0, alto = a.y1 - a.y0;
  Object.assign(app.libreCfg, { llegando: true, ancho, alto, franja: a.entera || alto < ancho || ancho < 240 });
};
// ¿la cámara sigue donde la dejó el encuadre? (si la persona la movió, no se la quita de ahí)
const encuadreIntacto = () => {
  const c = app.libreCfg;
  if (!c) return false;
  if (c.llegando) return true;
  const tol = 0.01 * camera.position.distanceTo(controls.target);
  return !!c.pos && camera.position.distanceTo(c.pos) < tol && controls.target.distanceTo(c.mira) < tol;
};
// La escena creció o se achicó (se parte un cubo, salta un trozo de cristal): se encuadra la caja nueva desde el ángulo
// en que se está mirando. Si la persona acercó o corrió la vista no se la mueve; girarla no cuenta como moverla.
app.cambiarEncuadre = (caja) => {
  const c = app.libreCfg;
  if (!c) return;
  const lejos = camera.position.distanceTo(controls.target), tol = 0.01 * lejos;
  if (!c.llegando && !(c.pos && controls.target.distanceTo(c.mira) < tol && Math.abs(c.pos.distanceTo(c.mira) - lejos) < tol)) { c.caja = caja.clone(); return; }
  const frente = c.frente || c.dir;
  app.encuadrarLibre(caja, c.llegando ? c.dir : camera.position.clone().sub(controls.target), c.margen, { suave: true });
  app.libreCfg.frente = frente; // “Centrar vista” vuelve al frente de la sección
};
// para las vistas de una sección que se miran con la cámara libre (acercamientos): ya no se vuelve a encuadrar
app.soltarEncuadre = () => { app.libreCfg = null; ajustar(); };

// corrimiento del centro de la vista, en píxeles; con `suave` llega de a poco, junto con la cámara ('vivo': la persigue)
const desf = { x: 0, y: 0, mx: 0, my: 0, x0: 0, y0: 0, t: 1, vivo: false };
let medida = '';
function aplicarDesfase() {
  const { w, h: hh } = vista;
  if (desf.x || desf.y) camera.setViewOffset(w, hh, -desf.x, -desf.y, w, hh); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
Object.defineProperty(app, 'viajando', { get: () => !!anim || desf.t < 1 });
// «Crear lámina»: la escena se queda quieta en el instante que se ve (la cámara, si iba en camino, llega de una vez)
let pausa = null;
app.desfase = () => desf;
app.pausar = (si) => {
  if (!si) { pausa = null; return; }
  if (anim) { controls.target.copy(anim.t1); camera.position.copy(anim.p1); anim = null; controls.update(); }
  if (desf.t < 1) { Object.assign(desf, { x: desf.mx, y: desf.my, t: 1, vivo: false }); aplicarDesfase(); }
  pausa = { medida };
};
function ajustar(suave = false) {
  const w = raiz.clientWidth, hh = raiz.clientHeight;
  if (!w || !hh) return;
  marco.medir(); // antes de medir la zona libre
  medirLienzo(); vista.n++;
  // cambiar el tamaño borra la imagen (y se veía un parpadeo): solo si de verdad cambió
  if (medida !== `${w}x${hh}`) { medida = `${w}x${hh}`; renderer.setSize(w, hh, false); app.calidad.alMedir(); }
  app.despertar(0);
  camera.aspect = w / hh;
  // en pantallas angostas (celular vertical) se abre el ángulo de visión para que a lo ancho se vea lo mismo que en un computador
  const asp = w / hh, tanH = Math.tan(THREE.MathUtils.degToRad(21)) * 1.25;
  camera.fov = asp < 1.25 ? Math.min(80, THREE.MathUtils.radToDeg(2 * Math.atan(tanH / asp))) : 42;
  // el centro de la vista es el de la zona libre (en la pantalla de inicio, un poco a la derecha de los textos)
  let off = w > 1100 ? 182 : 0, offY = 0;
  if (!raiz.classList.contains('en-portada')) {
    const a = app.areaLibre({ camara: true });
    off = Math.round((a.x0 + a.x1) / 2 - w / 2);
    offY = Math.round((a.y0 + a.y1) / 2 - hh / 2);
  }
  if (off !== desf.mx || offY !== desf.my) Object.assign(desf, { mx: off, my: offY, vivo: suave === 'vivo' }, suave ? { x0: desf.x, y0: desf.y, t: 0 } : { x: off, y: offY, t: 1 });
  aplicarDesfase();
  if (raiz.classList.contains('en-portada')) encajarPortada(app);
}
app.ajustar = () => ajustar();
// el mismo encuadre otra vez: con la pantalla de ahora se elige de nuevo entre la vista ancha y la angosta, salvo que la escena
// o la persona ya la hayan girado
const rehacerEncuadre = (suave = false) => {
  const c = app.libreCfg;
  if (!c) return;
  const propia = c.dir !== c.ancha && c.dir !== c.angosta;
  app.encuadrarLibre(c.caja, propia ? c.dir : c.ancha, c.margen, { suave, angosta: propia ? null : c.angosta });
};
// En un teléfono el alto cambia solo (la barra de direcciones que se esconde, el teclado): si la persona ya movió la vista, se respeta
let anchoDeAntes = 0;
new ResizeObserver(() => { const giro = raiz.clientWidth !== anchoDeAntes; anchoDeAntes = raiz.clientWidth; if (app.libreCfg && (giro || !app.compacto() || encuadreIntacto())) rehacerEncuadre(); else ajustar(); }).observe(raiz);
// la barra de abajo cambia de alto (preguntas, pestañas plegadas) o la guía de arriba aparece o se va: se recalculan el
// centro y también la distancia, salvo que la persona haya movido la cámara o que el cambio casi no se note
// En el celular, abrir la ficha cierra «Leer»: la zona libre cambia, pero la vista se queda donde está hasta que cambie por otra cosa
const retencion = crearRetencion(() => { const a = app.areaLibre({ camara: true }); return [a.x0, a.y0, a.x1, a.y1, a.W, a.H].map(Math.round).join(); });
app.retenerVista = (hacer) => retencion.retener(() => { hacer(); app.medirMarco(); });
app.zonaCambio = () => {
  if (retencion.aguanta()) return;
  if (app.anchoEnMarcha) return; // el borde del panel se está arrastrando: encuadrarVivo() lleva la cámara
  if (!app.libreCfg) { ajustar(true); return; }
  if (!encuadreIntacto()) { ajustar(true); return; }
  const a = app.areaLibre({ camara: true }), c = app.libreCfg, cambia = (x, y) => Math.abs(x - y) > 0.03 * y;
  if (cambia(a.x1 - a.x0, c.ancho) || cambia(a.y1 - a.y0, c.alto)) rehacerEncuadre(true);
  else ajustar(true);
};
{ const ojo = new ResizeObserver(() => app.zonaCambio()); ojo.observe($('inferior')); ojo.observe(app.anuncio.cartel); ojo.observe(app.centro); ojo.observe($('desafio')); ojo.observe(fichaEl); app.alCambiarTamano = (el) => ojo.observe(el); }
// vuelve a encuadrar cuando aparece o desaparece algo que tapa parte de la vista
app.reencuadrar = () => rehacerEncuadre();
app.encuadrarVivo = () => { if (encuadreIntacto()) rehacerEncuadre('vivo'); else ajustar('vivo'); };
ajustar();

const reloj = new THREE.Clock();
let primero = true;
// Límite de cuadros: en pantallas de 120 o 144 Hz se dibuja un cuadro de cada dos (60 a 72 por segundo, parejos):
// se ve igual de fluido y la tarjeta de video trabaja y se calienta menos
let ultRaf = 0, rafInts = [], refresco = 60, tick = 0, ultCuadro = 0;
function cuadro() {
  requestAnimationFrame(cuadro);
  if (document.hidden) { reloj.getDelta(); ultRaf = 0; return; }
  if (pausa) { // solo se repone la imagen si cambió el tamaño de la ventana
    reloj.getDelta(); ultRaf = 0;
    if (pausa.medida !== medida && !app.lamina.ocupada) { pausa.medida = medida; renderer.render(scene, camera); }
    return;
  }
  const ahora = performance.now();
  if (ultRaf) {
    const d = ahora - ultRaf;
    if (d > 2 && d < 100) { rafInts.push(d); if (rafInts.length >= 90) { rafInts.sort((x, y) => x - y); refresco = 1000 / rafInts[45]; rafInts = []; } }
  }
  ultRaf = ahora;
  const div = app.ajustes.fps === 'max' ? 1 : Math.max(1, Math.floor(refresco / 60 + 0.15));
  app.calidad.objetivo = refresco / div;
  if (saltaCuadro(div, ++tick, ahora - ultCuadro)) return;
  tick = 0; ultCuadro = ahora;
  const crudo = reloj.getDelta();
  const dt = Math.min(crudo, 0.05), dtE = app.marcha(dt); // dtE: el tiempo de la escena, según el movimiento elegido en Accesibilidad
  app.t += dtE;
  if (anim) {
    if (anim.vivo) {
      const k = 1 - Math.exp(-SIGUE * Math.min(crudo, 0.1)), fin = camera.position.distanceTo(anim.p1) < 1e-3 * anim.p1.distanceTo(anim.t1);
      controls.target.lerp(anim.t1, fin ? 1 : k); camera.position.lerp(anim.p1, fin ? 1 : k);
      if (fin) anim = null;
    } else {
      anim.t += Math.min(crudo, 0.25);
      const k = Math.min(1, anim.t / anim.dur), s = k * k * (3 - 2 * k);
      controls.target.lerpVectors(anim.t0, anim.t1, s);
      camera.position.lerpVectors(anim.p0, anim.p1, s);
      if (k >= 1) anim = null;
    }
  }
  if (desf.t < 1) {
    if (desf.vivo) {
      const k = 1 - Math.exp(-SIGUE * Math.min(crudo, 0.1));
      desf.x += (desf.mx - desf.x) * k; desf.y += (desf.my - desf.y) * k;
      if (Math.abs(desf.mx - desf.x) + Math.abs(desf.my - desf.y) < 0.4) Object.assign(desf, { x: desf.mx, y: desf.my, t: 1, vivo: false });
    } else {
      desf.t = Math.min(1, desf.t + Math.min(crudo, 0.25) / [0.001, 0.35, 0.7][nivelMovimiento()]);
      const s = desf.t * desf.t * (3 - 2 * desf.t);
      desf.x = desf.x0 + (desf.mx - desf.x0) * s; desf.y = desf.y0 + (desf.my - desf.y0) * s;
    }
    aplicarDesfase();
  }
  if (!anim) moverCamara(dt);
  // el tope de giro se pone cuando la cámara ya llegó: así no salta a mitad de camino
  if (app.giro && app.giro.estricto) { controls.minAzimuthAngle = anim ? -Infinity : app.giro.min; controls.maxAzimuthAngle = anim ? Infinity : app.giro.max; }
  controls.update();
  if (app.cuidarCamara) app.cuidarCamara();
  seguirVista(crudo);
  const cerca = cercaDe(camera.position.distanceTo(controls.target));
  if (Math.abs(cerca - camera.near) > 0.04 * camera.near) { camera.near = cerca; camera.updateProjectionMatrix(); }
  if (app.libreCfg && app.libreCfg.llegando && !anim) Object.assign(app.libreCfg, { llegando: false, pos: camera.position.clone(), mira: controls.target.clone() });
  app.ambiente.actualizar(dt);
  // con la app quieta y la vista detenida no hay nada que poner al día: así vuelve a reposo y no gasta batería
  if (app.modoActivo && app.modoActivo.actualizar && (dtE || vista.quieta < 0.3 || desf.t < 1)) app.modoActivo.actualizar(app, dtE, app.t);
  app.interaccion.actualizar();
  app.letreros.actualizar(Math.min(crudo, 0.1));
  app.interrogar.actualizar(crudo); app.pizarra.actualizar();
  app.nitidez.actualizar(crudo);
  luz.seguir();
  if (!dibujar || app.sinContexto) return;
  // si nada cambió, no se vuelve a dibujar (la pantalla conserva la imagen anterior)
  if (!app.reposo.hayCambios()) { app.calidad.pausa(); return; }
  app.calidad.medir(crudo);
  polvo.rotation.y += dt * 0.002 * nivelMovimiento();
  renderer.render(scene, camera); fijarProgramas();
  app.reposo.dibujado();
  if (primero) { primero = false; $('carga').classList.add('fuera'); setTimeout(() => $('carga').remove(), 600); avisarQueAbrio(); }
}

/* ---------- inicio ---------- */
function inicio() {
  rotularAtajos(); // Ayuda y botones: en Mac, ⌘ ⌥ ⌃ ⇧ en vez de Ctrl, Alt y F1 a F11
  iniciarGestos(app); // pellizco, dos dedos, ⌥ + arrastrar y gestos de Safari
  iniciarComoApp();
  iniciarSinInternet(app);
  iniciarHotbar(app);
  iniciarAtras(app, () => { // lo que esté encima de la escena, de lo más nuevo a lo de abajo
    if (cerrarVentanitas()) return true;
    if (hayDialogo()) { cerrarDialogo(); return true; }
    if (!menu.hidden) { cerrarMenu(); return true; }
    return app.cerrarHojas();
  });
  let id = 'inicio', sub = null;
  const ult = leer('ultimo', null);
  if (app.ajustes.directo && ult && MODOS.find(m => m.id === ult.id)) { id = ult.id; sub = ult.sub; }
  const hsh = (location.hash || '').slice(1);
  if (hsh) {
    const def = MODOS.find(m => hsh === m.id || hsh.startsWith(m.id + '-'));
    if (def) { id = def.id; sub = hsh.length > def.id.length ? hsh.slice(def.id.length + 1) : null; }
  }
  aplicarAjustes(app);
  aplicarTema(app, app.ajustes.tema, false);
  iniciarSonido(app);
  const clase = iniciarClase(app); iniciarInterrogar(app); iniciarPizarra(app); clase.aplicar();
  iniciarBuscador(app);
  marcarSueltas();
  iniciarLectura(app);
  iniciarCalma(app);
  iniciarSenas(app);
  iniciarVoz(app);
  iniciarLeerRegion(app);
  iniciarEstado(app, MODOS); iniciarCompartir(app); iniciarLamina(app); iniciarFichaDocente(app); iniciarSecuencia(app);
  const enlace = hsh ? app.estado.leerEnlace(hsh) : null; // con el estado exacto o, como siempre, solo la sección
  if (app.ajustes.piso) app.ponerPiso(true);
  if (SIN_TARJETA && (enlace || id !== 'inicio')) setTimeout(() => aviso('La app se está dibujando sin la tarjeta de video y por eso va lenta. En Más → Ajustes están los pasos para arreglarlo.', 'alerta', 9000), 2500);
  if (enlace) app.compartir.abrirEnlace(hsh); else irModo(id, sub);
  if (hsh === 'glosario') app.abrirGlosario(); // acceso directo del ícono instalado
  requestAnimationFrame(cuadro);
  // versión oficial más nueva: se busca en segundo plano y, si hay, aparece un botón en la pantalla de inicio
  buscarNovedades(() => encajarPortada(app));
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(inicio); else inicio();
