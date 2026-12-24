// Espacio Molecular 3D · aplicación principal
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { h, aviso, limpiarAvisos, crearAnuncios, quitarPanelDer, sincronizarControles, olvidarControles, cerrarVentanitas, escribiendo, abrirDialogo, cerrarDialogo, deslizable, respuestasALaVista, ACOSTADO, COMPACTO } from './ui.js';
import { iniciarClase, atajoClase } from './clase.js';
import { crearLetreros, NIVELES } from './letreros.js';
import { claveProgreso, visitar, estadoProgreso, alCambiarProgreso } from './progreso.js';
import { marcaAvance } from './portada_curriculo.js';
import { Interaccion } from './interaccion.js';
import { MODOS, GRUPOS } from './modos/index.js';
import { iniciarHotbar, desactivarHotbar } from './hotbar.js';
import { accionDe } from './controles.js';
import { cargarAjustes, aplicarAjustes, abrirAjustes, construirPortada, encajarPortada, presentar, capturar, EN_EXE, cerrarApp, aplicarTema, prepararInstalacion } from './extras.js';
import { leer, escribir } from './almacen.js';
import { MOVIL, TACTIL, SOFTWARE, LIVIANO, NOMBRE_GPU } from './dispositivo.js';
import { iniciarComoApp } from './comoapp.js';
import { buscarNovedades } from './novedad.js';
import { prepararLotes } from './lotes.js';
import { crearReposo } from './reposo.js';
import { MAC, rotulo, accionMac, esDeshacer, esRehacer, esGuardar } from './plataforma.js';
import { rotularAtajos } from './atajos.js';
import { iniciarGestos } from './gestos.js';
import { ponerAvisoModelo, claveAviso } from './avisos_modelo.js';
import { crearEfimeros } from './efimeros.js';
import { sesion } from './sesion.js';

const raiz = document.getElementById('app');
const lienzo = document.getElementById('lienzo');

/* ---------- motor 3D ---------- */
// en celulares y pantallas de alta densidad el suavizado de bordes cuesta mucho y casi no se nota
const DPR = window.devicePixelRatio || 1;
const renderer = new THREE.WebGLRenderer({ antialias: !LIVIANO && DPR < 2, alpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
// Pantalla Retina de un Mac: hasta 2. Si caen los cuadros por segundo, el detector de calidad (app.calidad) baja la nitidez de a poco (pasa por 1,5)
const TOPE_DPR = MOVIL ? 1.5 : MAC ? 2 : 1.75;
renderer.setPixelRatio(SOFTWARE ? 0.75 : Math.min(DPR, TOPE_DPR));
if (TACTIL) document.documentElement.classList.add('tactil');
const SIN_TARJETA = SOFTWARE;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setClearColor(0x000000, 0);
lienzo.append(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
// Si el sistema le quita la tarjeta de video a la página (tapa cerrada, controlador reiniciado, WKWebView en segundo plano) el lienzo
// queda en negro. three.js reconstruye lo suyo al volver el contexto; aquí se vuelve a generar el ambiente (vivía en la tarjeta),
// se preparan los programas otra vez y se redibuja, sin recargar la página.
renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }, false);
renderer.domElement.addEventListener('webglcontextrestored', () => {
  nProgramas = 0;
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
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
controls.zoomSpeed = 0.8;
controls.screenSpacePanning = true;
controls.zoomToCursor = true;
controls.minDistance = 1.2;
controls.maxDistance = 120;
controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
controls.target.set(0, 0, 0);
controls.addEventListener('change', () => {
  const t = controls.target;
  if (t.length() > 55) { const k = 55 / t.length(); const d = camera.position.clone().sub(t); t.multiplyScalar(k); camera.position.copy(t).add(d); }
});

scene.add(new THREE.HemisphereLight(0xFFFFFF, 0xC9D1DE, 0.7));
const sol = new THREE.DirectionalLight(0xFFFFFF, 1.6);
sol.position.set(8, 14, 10);
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 80 });
sol.shadow.bias = -0.0006;
scene.add(sol, sol.target);
const relleno = new THREE.DirectionalLight(0xDCE7FF, 0.5);
relleno.position.set(-10, 4, -6);
scene.add(relleno, relleno.target);
// luz suave que sale de la cámara: así al girar nunca se mira una cara totalmente a oscuras
const frontal = new THREE.DirectionalLight(0xFFFFFF, 0.6);
scene.add(frontal, frontal.target);
// las tres luces acompañan el giro de la cámara: se ven igual de iluminadas las cosas por delante y por detrás
const SOL = new THREE.Vector3(8, 14, 10), RELLENO = new THREE.Vector3(-10, 4, -6), EJE_Y = new THREE.Vector3(0, 1, 0);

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
  THREE, renderer, scene, camera, controls, sol, raiz, panel, barra, piso,
  modoActivo: null, modoId: null, subId: null, t: 0,
  extra: {}, polvo,
};
app.ajustes = cargarAjustes();
app.gpu = NOMBRE_GPU;
app.sinTarjeta = SIN_TARJETA;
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
    const tope = MOVIL ? 1.5 : 2;
    this.max = m === 'alta' ? Math.min(DPR, tope) : m === 'media' ? Math.min(DPR, 1.25) : m === 'baja' ? Math.min(DPR, 1) * 0.75 : SOFTWARE ? Math.min(DPR, 1) * 0.85 : Math.min(DPR, TOPE_DPR);
    // en automático nunca baja tanto que se vea borroso (salvo sin tarjeta de video, donde la fluidez manda)
    this.min = m === 'auto' ? Math.min(this.max, SOFTWARE ? 0.5 : MOVIL ? 0.65 : 0.8) : this.max;
    this.sinMejora = false;
    this.fijar(this.max);
    this.reiniciar();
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
let nProgramas = 0;
function fijarProgramas() {
  const P = renderer.info.programs || [];
  if (P.length === nProgramas) return;
  for (const p of P) if (!p.__fijo) { p.__fijo = true; p.usedTimes++; }
  nProgramas = P.length;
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

app.interaccion = new Interaccion(app);
app.letreros = crearLetreros(app);
// zona de arriba al centro: selectores principales de cada sección y, debajo, el cartel (guía, pregunta o aviso)
app.centro = $('arribaCentro');
app.anuncio = crearAnuncios(app);
deslizable(barra);
respuestasALaVista(app);
// la zona empieza después del título y termina antes de los botones de arriba a la derecha, midan lo que midan
{
  const medirTope = () => {
    const vista = $('vistaCtl').offsetWidth, menu_ = $('btnMenu').offsetWidth;
    if (vista) raiz.style.setProperty('--ancho-vista', `${vista}px`);
    if (menu_) raiz.style.setProperty('--fin-menu', `${menu_ + 12}px`);
    // alto que ocupa el botón ☰: en el celular acostado las láminas empiezan más abajo
    if (menu_) raiz.style.setProperty('--fin-menu-y', `${Math.round($('btnMenu').getBoundingClientRect().bottom - raiz.getBoundingClientRect().top) + 6}px`);
  };
  const ojo = new ResizeObserver(medirTope);
  ojo.observe($('vistaCtl')); ojo.observe($('btnMenu'));
}
// en el celular el panel baja lo que ocupe esa zona, para no quedar debajo
new ResizeObserver(() => { const a = app.centro.offsetHeight; raiz.style.setProperty('--alto-centro', a ? `${a + 4}px` : '0px'); app.anuncio.acomodar(); medirPanel(); }).observe(app.centro);
window.__em3d = app;
window.__em3dAviso = aviso; // la app de escritorio lo usa para avisar que descargó una versión nueva

app.ficha = {
  mostrar({ titulo, html, acciones = [] }) {
    fichaEl.innerHTML = '';
    fichaEl.append(
      h('div', { class: 'ficha-cab' }, h('h2', { html: titulo }), h('button', { class: 'cerrar', title: 'Cerrar ficha', 'aria-label': 'Cerrar ficha', onclick: () => app.ficha.ocultar(), html: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>' })),
      h('div', { class: 'ficha-cuerpo', html }),
      ...(acciones.length ? [h('div', { class: 'ficha-acc' }, ...acciones.map(([t, f, c]) => h('button', { class: 'btn ' + (c || ''), onclick: f, html: t })))] : []),
    );
    fichaEl.hidden = false;
  },
  ocultar() { fichaEl.hidden = true; },
};

// Cámara: transición suave
let anim = null;
app.irA = (destino, distancia, dir, dur = 0.7) => {
  const d = dir ? dir.clone().normalize() : camera.position.clone().sub(controls.target).normalize();
  if (app.libreCfg) app.libreCfg.llegando = false; // este viaje no es el del encuadre
  anim = {
    t: 0, dur,
    t0: controls.target.clone(), t1: destino.clone(),
    p0: camera.position.clone(), p1: destino.clone().addScaledVector(d, distancia),
  };
};
app.encuadrar = (caja, dir, margen = 1.15) => {
  if (!caja || caja.isEmpty()) { app.irA(new THREE.Vector3(), 16, dir); return; }
  const c = caja.getCenter(new THREE.Vector3());
  const r = Math.max(caja.getSize(new THREE.Vector3()).length() / 2, 1.5);
  const fv = THREE.MathUtils.degToRad(camera.fov);
  const fh = 2 * Math.atan(Math.tan(fv / 2) * camera.aspect);
  const dist = (r / Math.sin(Math.min(fv, fh) / 2)) * margen;
  app.irA(c, Math.min(Math.max(dist, 4), 100), dir);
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
  sol.castShadow = v;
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
  const ver = !!(e && e.total);
  el.hidden = !ver;
  if (!ver) return;
  el.classList.toggle('ok', e.completo);
  el.textContent = (e.completo ? '✓ ' : '') + `${e.hechos} de ${e.total}`;
  el.title = `Avance en esta sección: ${e.hechos} de ${e.total}`;
}
alCambiarProgreso(() => pintarAvance());
function construirMenu() {
  menu.innerHTML = '';
  for (const g of GRUPOS) {
    const sec = h('div', { class: 'mgrupo' }, h('div', { class: 'mgrupo-t' }, g.nombre));
    for (const m of MODOS.filter(x => x.grupo === g.id)) {
      const item = h('div', { class: 'mitem' + (app.modoId === m.id ? ' activo' : '') },
        h('button', { class: 'mbtn', onclick: () => { irModo(m.id, m.subs ? m.subs[0].id : null); cerrarMenu(); } },
          h('span', { class: 'mico', html: m.icono }),
          h('span', { class: 'mtxt' }, h('b', {}, m.nombre, m.subs ? null : marcaAvance(claveProgreso(m.id))), h('small', {}, m.desc))),
        m.subs ? h('div', { class: 'msubs' }, ...m.subs.filter(s => !s.en).map(s => h('button', {
          class: 'msub' + (app.modoId === m.id && (m.subs.find(x => x.id === app.subId)?.en || app.subId) === s.id ? ' activo' : ''),
          onclick: () => { irModo(m.id, s.id); cerrarMenu(); },
        }, s.nombre, marcaAvance(claveProgreso(m.id, s.id))))) : null);
      sec.append(item);
    }
    menu.append(sec);
  }
  menu.append(h('div', { class: 'mpie' },
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); irModo('inicio', 'tarjetas'); } }, 'Pantalla de inicio'),
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); irModo('inicio', 'mapa'); } }, 'Mapa del currículum'),
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); abrirAjustes(app, btnMenu); } }, 'Ajustes'),
  ), h('div', { class: 'mpie' },
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); abrirDialogo($('guia'), { origen: btnMenu }); } }, 'Guía para el docente'),
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); abrirAyuda(btnMenu); } }, 'Cómo se usa')),
    ...(EN_EXE ? [h('div', { class: 'mpie' }, h('button', { class: 'btn peligro', onclick: cerrarApp }, 'Cerrar la aplicación'))] : []));
}
function abrirMenu() { construirMenu(); menu.hidden = false; btnMenu.setAttribute('aria-expanded', 'true'); }
function cerrarMenu() { menu.hidden = true; btnMenu.setAttribute('aria-expanded', 'false'); }
btnMenu.addEventListener('click', () => (menu.hidden ? abrirMenu() : cerrarMenu()));

function irModo(id, sub) {
  app.barrer('irModo'); // lo primero, en los dos caminos (otra pestaña del mismo módulo y otro módulo)
  const def = MODOS.find(m => m.id === id) || MODOS[0];
  if (def.subs && !def.subs.find(s => s.id === sub)) sub = def.subs[0].id;
  app.inmersiva = false; teclasInm.clear(); desactivarHotbar();
  app.limitarGiro(null);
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
    panel.innerHTML = ''; barra.innerHTML = ''; olvidarControles(); app.ficha.ocultar(); quitarPanelDer(app);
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
  app.letreros.reiniciar();
  // las secciones que encuadran en la zona libre lo hacen de nuevo cuando la barra ya está a la vista
  if (app.libreCfg) requestAnimationFrame(() => { if (app.libreCfg) app.encuadrarLibre(app.libreCfg.caja, app.libreCfg.dir, app.libreCfg.margen); });
  const enPortada = def.id === 'inicio';
  if (!enPortada) visitar(claveProgreso(def.id, sub));
  else verInterfaz(true);
  raiz.classList.toggle('en-portada', enPortada);
  if (enPortada) construirPortada(app, MODOS, GRUPOS); else escribir('ultimo', { id: def.id, sub });
  $('portada').hidden = !enPortada;
  ajustar();
  cerrarMenu();
  let parte = def.subs ? def.subs.find(s => s.id === sub) : null;
  if (parte && parte.en) parte = def.subs.find(s => s.id === parte.en); // el título es el de la pestaña que la contiene
  const subNom = parte ? parte.nombre : null;
  const grupoNom = GRUPOS.find(g => g.id === def.grupo)?.nombre || '';
  $('modoTitulo').textContent = subNom || def.nombre;
  $('modoSub').textContent = subNom ? def.nombre : grupoNom.replace(/^Tema (\d) · .*/, 'Tema $1');
  pintarAvance();
  ponerAvisoModelo(app, claveAviso(def.id, sub)); // «Límites del modelo»: solo en las secciones que tienen aviso
  app.despertar();
  try { history.replaceState(null, '', '#' + def.id + (sub ? '-' + sub : '')); } catch (_) {}
  if (piso.visible) setTimeout(app.ajustarPiso, 50);
  for (const f of app.alEntrar || []) f();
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
[['btnInicio', rotulo('inicio')], ['btnCentrar', 'C'], ['btnAcercar', '+'], ['btnAlejar', '−'], ['btnPresentar', rotulo('presentar')], ['btnCompleta', rotulo('completa')], ['btnAyuda', rotulo('ayuda')]].forEach(([id, t]) => { const b = $(id); if (b) b.append(h('kbd', { class: 'tecla-esq', 'aria-hidden': 'true' }, t)); });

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
  const d = camera.position.clone().sub(controls.target);
  const L = THREE.MathUtils.clamp(d.length() * k, controls.minDistance, controls.maxDistance);
  app.irA(controls.target.clone(), L, d, 0.3);
};
$('btnAcercar').addEventListener('click', () => zoom(0.75));
$('btnAlejar').addEventListener('click', () => zoom(1.33));
$('btnPiso').addEventListener('click', () => app.ponerPiso(!piso.visible));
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
const ayuda = $('ayuda');
function abrirAyuda(origen) { abrirDialogo(ayuda, { origen: origen || document.activeElement, tecla: 'F1' }); }
$('btnAyuda').addEventListener('click', () => abrirAyuda($('btnAyuda')));
$('cerrarAyuda').addEventListener('click', () => cerrarDialogo());
$('btnAjustes').addEventListener('click', () => abrirAjustes(app));
$('btnInicio').addEventListener('click', () => irModo('inicio'));
$('cerrarAjustes').addEventListener('click', () => cerrarDialogo());
$('ajustes').addEventListener('click', (e) => { if (e.target.id === 'ajustes') cerrarDialogo(); });
$('btnPresentar').addEventListener('click', () => presentar(app, true));
$('salirPres').addEventListener('click', () => presentar(app, false));
$('btnCaptura').addEventListener('click', () => capturar(app, $('modoTitulo').textContent));
app.capturar = (n) => capturar(app, n);
$('abrirGuia').addEventListener('click', () => abrirDialogo($('guia')));
$('cerrarGuia').addEventListener('click', () => cerrarDialogo());
$('guia').addEventListener('click', (e) => { if (e.target.id === 'guia') cerrarDialogo(); });
ayuda.addEventListener('click', (e) => { if (e.target === ayuda) cerrarDialogo(); });
// celular acostado: el recuadro parte plegado, para dejarle la pantalla al 3D; si la persona lo abre, se recuerda
const CLAVE_PANEL = 'panel-acostado';
const recordarPanel = () => { if (ACOSTADO.matches) escribir(CLAVE_PANEL, $('panel').classList.contains('plegado') ? 'plegado' : 'abierto'); };
function plegar(si) {
  $('panel').classList.toggle('plegado', si);
  $('btnPanel').setAttribute('aria-expanded', String(!si));
  // en un celular no caben los dos recuadros abiertos: al abrir este se pliega el de la derecha
  if (!si && COMPACTO.matches) for (const e of [app.panelDer, $('graficoVivo')]) if (e && e.plegarRecuadro && !e.classList.contains('plegado')) e.plegarRecuadro();
  app.reencuadrar(); ajustar();
}
app.plegarPanel = () => { if (!$('panel').classList.contains('plegado')) plegar(true); };
ACOSTADO.addEventListener('change', () => { if (ACOSTADO.matches && leer(CLAVE_PANEL, null) !== 'abierto') app.plegarPanel(); }); // al girar el celular
$('btnPanel').addEventListener('click', () => {
  plegar(!$('panel').classList.contains('plegado'));
  recordarPanel();
});
// ocultar el recuadro hacia la izquierda: queda una pestaña; al volver aparece achicado, no abierto
const ocultarPanel = (si) => {
  const p = $('panel');
  p.classList.add('plegado');
  p.classList.toggle('oculto', si);
  $('btnPanel').setAttribute('aria-expanded', 'false');
  app.reencuadrar(); ajustar();
  $(si ? 'btnVolver' : 'btnPanel').focus({ preventScroll: true });
};
$('btnOcultar').addEventListener('click', () => { ocultarPanel(true); recordarPanel(); });
$('btnVolver').addEventListener('click', () => ocultarPanel(false));
// los tableros empiezan justo debajo del recuadro achicado, mida lo que mida
function medirPanel() {
  const r = $('panel').getBoundingClientRect();
  if (r.height) raiz.style.setProperty('--panel-fin', `${Math.ceil(r.bottom - raiz.getBoundingClientRect().top)}px`);
}
new ResizeObserver(() => medirPanel()).observe($('panel'));

$('btnGuia').addEventListener('click', () => app.anuncio.alternar());

/* ---------- letreros 3D: Todos / Al pasar / Ninguno ---------- */
const btnLetreros = $('btnLetreros');
app.ponerLetreros = (v) => {
  app.letreros.poner(v);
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
  setTimeout(() => app.ajustar(), 30);
}
app.verInterfaz = verInterfaz;
$('verUI').addEventListener('click', () => verInterfaz(true));

// al girar la cámara arrastrando, la barra y los selectores se atenúan para no estorbar la vista
{
  let ini = null, hecho = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { ini = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('pointermove', (e) => {
    if (!ini || !e.buttons || !controls.enabled) return;
    if (Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 8) { clearTimeout(hecho); raiz.classList.add('girando'); }
  });
  const soltar = () => { ini = null; clearTimeout(hecho); hecho = setTimeout(() => raiz.classList.remove('girando'), 250); };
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
function moverCamara(dt) {
  let x = 0, y = 0;
  teclasMov.forEach(k => { const m = MOV[k]; if (m) { x += m[0]; y += m[1]; } });
  const obj = new THREE.Vector3();
  if (app.inmersiva && teclasInm.size) {
    // como en un juego: W avanza hacia donde se mira (en horizontal), A y D de lado, Espacio sube y Ctrl baja
    const adelante = new THREE.Vector3(); camera.getWorldDirection(adelante); adelante.y = 0;
    if (adelante.lengthSq() < 1e-4) adelante.set(0, 0, -1).applyQuaternion(camera.quaternion).setY(0);
    adelante.normalize();
    const der = new THREE.Vector3().crossVectors(adelante, new THREE.Vector3(0, 1, 0)).normalize();
    const f = (teclasInm.has('adelante') ? 1 : 0) - (teclasInm.has('atras') ? 1 : 0);
    const l = (teclasInm.has('derecha') ? 1 : 0) - (teclasInm.has('izquierda') ? 1 : 0);
    const u = (teclasInm.has('subir') ? 1 : 0) - (teclasInm.has('bajar') ? 1 : 0);
    obj.addScaledVector(adelante, f).addScaledVector(der, l).addScaledVector(new THREE.Vector3(0, 1, 0), u);
    if (obj.lengthSq()) obj.normalize().multiplyScalar(teclasInm.has('rapido') ? 10 : 4);
  } else if (x || y) {
    const dist = camera.position.distanceTo(controls.target);
    const v = dist * (rapido ? 0.9 : 0.35); // unidades por segundo, según qué tan lejos está la cámara
    const der = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const arr = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    obj.addScaledVector(der, x).addScaledVector(arr, y).normalize().multiplyScalar(v);
  }
  // acercar / alejar continuo con + y −
  const z = (teclasMov.has('+') ? -1 : 0) + (teclasMov.has('-') ? 1 : 0);
  velZoom += (z * 1.1 - velZoom) * (1 - Math.exp(-dt * 7));
  if (Math.abs(velZoom) > 1e-3) {
    const off = camera.position.clone().sub(controls.target);
    const L = THREE.MathUtils.clamp(off.length() * Math.exp(velZoom * dt), controls.minDistance, controls.maxDistance);
    camera.position.copy(controls.target).add(off.setLength(L));
  }
  velCam.lerp(obj, 1 - Math.exp(-dt * 7)); // acelera y frena con suavidad
  if (velCam.lengthSq() < 1e-6) { velCam.set(0, 0, 0); return; }
  const d = velCam.clone().multiplyScalar(dt);
  controls.target.add(d); camera.position.add(d);
  if (controls.target.length() > 55) { const c = controls.target.clone().setLength(55).sub(controls.target); controls.target.add(c); camera.position.add(c); }
}
window.addEventListener('keydown', (e) => {
  // Escape a mitad de un arrastre solo lo cancela: no abre Ajustes ni cierra el menú en esa misma pulsación
  if (e.key === 'Escape' && app.efimeros.cuantos()) { app.barrer('escape'); e.preventDefault(); return; }
  if (escribiendo(e)) return;
  const k = e.key.toLowerCase();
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
  if (mac) {
    e.preventDefault();
    if (e.repeat) return;
    if (mac === 'presentar') { if (app.modoId !== 'inicio') presentar(app); }
    else if (mac === 'docente') { if (app.ponerDocente) app.ponerDocente(!app.ajustes.docente); }
    else if (mac === 'inicio') irModo('inicio');
    else if (mac === 'completa') app.pantallaCompleta();
    else if (mac === 'ayuda') abrirAyuda();
    else if ((mac === 'anterior' || mac === 'siguiente') && app.ajustes.docente) app.pasoRuta(mac === 'siguiente' ? 1 : -1);
    return;
  }
  if (app.inmersiva && !e.metaKey) {
    const acc = accionDe(app, e);
    if (MOV_INM.includes(acc)) {
      teclasInm.add(acc); e.preventDefault();
      if (acc === 'subir' && document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
      return;
    }
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (atajoClase(app, e)) { e.preventDefault(); return; }
  if (k === 'f1') { e.preventDefault(); abrirAyuda(); return; }
  if (k === 'f2') { e.preventDefault(); if (app.modoId !== 'inicio') presentar(app); return; }
  if (k === 'f11') { e.preventDefault(); app.pantallaCompleta(); return; }
  if (k === 'f8') { e.preventDefault(); irModo('inicio'); return; }
  if (k === 'enter' && app.modoId === 'inicio' && $('portada').dataset.continuar && document.activeElement === document.body) { const [i, s] = JSON.parse($('portada').dataset.continuar); irModo(i, s); return; }
  // Esc abre y cierra la pantalla de Ajustes (si hay otra ventana abierta, primero cierra esa)
  if (k === 'escape') {
    e.preventDefault();
    if (cerrarVentanitas()) return;
    if (app.anuncio.cerrarPreguntas()) return; // la caja «Preguntas» abierta se cierra primero
    if (raiz.classList.contains('sin-ui')) { verInterfaz(true); return; }
    const menuAbierto = $('menu') && !$('menu').hidden;
    if (menuAbierto) { cerrarMenu(); return; }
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
  if (k === 'f' && mundo && mundo.sel) { app.irA(mundo.sel.p.clone(), 6); return; }
  if (k === '+' || k === '=' || k === '-' || k === '_') { teclasMov.add(k === '=' ? '+' : k === '_' ? '-' : k); e.preventDefault(); return; }
  const mov = MOV[k];
  if (mov) { teclasMov.add(k); e.preventDefault(); }
});
window.addEventListener('keyup', (e) => { const acc = accionDe(app, e); if (acc) teclasInm.delete(acc); const k = e.key.toLowerCase(); teclasMov.delete(k); if (k === '=' || k === '+') teclasMov.delete('+'); if (k === '_' || k === '-') teclasMov.delete('-'); });
window.addEventListener('blur', () => { teclasMov.clear(); teclasInm.clear(); });
// Ctrl sirve para bajar, pero Ctrl + W cierra la ventana del navegador: si pasa por accidente, se pide confirmar
window.addEventListener('beforeunload', (e) => { if (app.inmersiva && teclasInm.has('bajar')) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- tamaño y ciclo ---------- */
// Rectángulo de la pantalla que no tapan los paneles ni las barras (para las secciones que piden app.encuadrarLibre)
// { cartel: false }: sin descontar el cartel de guía de arriba (los letreros lo esquivan por su cuenta)
app.areaLibre = ({ cartel = true } = {}) => {
  const A = raiz.getBoundingClientRect();
  let x0 = 0, x1 = A.width, y0 = 0, y1 = A.height;
  const caja = (el) => { if (!el || el.hidden || !el.offsetWidth) return null; return el.getBoundingClientRect(); };
  const izq = caja($('panel'));
  if (izq && !$('panel').classList.contains('plegado') && izq.width < A.width * 0.5) x0 = izq.right - A.left + 8;
  // (la ficha de Arma un átomo es alta aun plegada: también se le deja sitio)
  const pd = app.panelDer;
  const tapa = pd && pd.isConnected && !pd.classList.contains('oculto') && (!pd.classList.contains('plegado') || pd.classList.contains('pd-atomo'));
  const gv = $('graficoVivo'); // el gráfico en vivo también va a la derecha
  for (const el of [fichaEl, tapa ? pd : null, gv && !gv.classList.contains('plegado') ? gv : null]) {
    const r = caja(el); if (r && r.left - A.left > A.width * 0.5) x1 = Math.min(x1, r.left - A.left - 8);
  }
  const vc = caja($('vistaCtl'));
  if (vc) y0 = Math.max(y0, vc.bottom - A.top + 4);
  // durante un desafío: el letrero de arriba y la lista de la derecha también ocupan espacio
  const des = caja($('desafio'));
  if (des) y0 = Math.max(y0, des.bottom - A.top + 4);
  const dl = caja($('desLista'));
  if (dl && dl.left - A.left > A.width * 0.5) x1 = Math.min(x1, dl.left - A.left - 8);
  for (const el of app.centro.querySelectorAll('[data-reserva]')) { const r = caja(el); if (r) y0 = Math.max(y0, r.bottom - A.top + 4); }
  // en el celular vertical, el título del panel (plegado) queda a lo ancho: tampoco se dibuja debajo de él
  if (izq && $('panel').classList.contains('plegado') && !$('panel').classList.contains('oculto') && izq.width >= A.width * 0.5) y0 = Math.max(y0, izq.bottom - A.top + 4);
  if (ACOSTADO.matches) {
    // celular acostado: los recuadros plegados quedan en una franja, bajo los botones de arriba; la escena va debajo de ella
    for (const el of [$('panel'), pd, gv]) if (el && el.classList.contains('plegado') && !el.classList.contains('oculto') && !el.classList.contains('pd-atomo')) { const r = caja(el); if (r) y0 = Math.max(y0, r.bottom - A.top + 4); }
    const fe = caja(raiz.querySelector('.ficha-enlace')); // Formación de enlaces: su ficha va en una columna a la derecha
    if (fe) x1 = Math.min(x1, fe.left - A.left - 8);
  }
  const bc = caja(barra);
  if (bc && bc.height > 0) y1 = Math.min(y1, bc.top - A.top - 4);
  // lo que va fijo justo sobre la barra (la ecuación de una reacción)
  for (const el of raiz.querySelectorAll('[data-reserva-abajo] > *')) { const r = caja(el); if (r) y1 = Math.min(y1, r.top - A.top - 4); }
  // la guía de arriba tampoco debe tapar la escena (los avisos, que duran poco, no mueven la cámara); si casi no queda alto, no
  const ct = cartel && app.anuncio ? app.anuncio.rectCartel({ guia: true }) : null;
  if (ct && ct.x < x1 && ct.x + ct.w > x0 && y1 - (ct.y + ct.h + 4) >= A.height * 0.35) y0 = Math.max(y0, ct.y + ct.h + 4);
  if (x1 - x0 < A.width * 0.22) { x0 = 0; x1 = A.width; } // en el celular acostado, entre los dos recuadros abiertos queda un 24 %
  if (y1 - y0 < A.height * 0.3) { y0 = 0; y1 = A.height; }
  return { x0, x1, y0, y1, W: A.width, H: A.height };
};
// Centra y acerca la cámara para que la caja se vea completa dentro de la zona libre
app.encuadrarLibre = (cajaMundo, dir, margen = 1.06, { suave = false } = {}) => {
  app.libreCfg = { caja: cajaMundo.clone(), dir: dir || new THREE.Vector3(0, 0.08, 1), margen };
  ajustar(suave);
  const a = app.areaLibre(), tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const kx = tan * (a.x1 - a.x0) / a.H, ky = tan * (a.y1 - a.y0) / a.H;
  // distancia justa para que las 8 esquinas de la caja, miradas desde “dir”, queden dentro de la zona libre
  const n = app.libreCfg.dir.clone().normalize();
  // un cristal que gira solo cabe igual desde cualquier lado: la distancia no depende de hacia dónde mira la cámara
  if (app.modoActivo && app.modoActivo.vistaRedonda && app.modoActivo.vistaRedonda()) n.set(0, n.y, Math.hypot(n.x, n.z));
  const r = new THREE.Vector3(0, 1, 0).cross(n).normalize(), u = n.clone().cross(r);
  const c = cajaMundo.getCenter(new THREE.Vector3()), v = new THREE.Vector3();
  let d = 4;
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? cajaMundo.max.x : cajaMundo.min.x, i & 2 ? cajaMundo.max.y : cajaMundo.min.y, i & 4 ? cajaMundo.max.z : cajaMundo.min.z).sub(c);
    const z = v.dot(n);
    d = Math.max(d, Math.abs(v.dot(r)) / kx + z, Math.abs(v.dot(u)) / ky + z);
  }
  app.irA(c, THREE.MathUtils.clamp(d * margen, 4, 100), app.libreCfg.dir);
  Object.assign(app.libreCfg, { llegando: true, ancho: a.x1 - a.x0, alto: a.y1 - a.y0 });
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

// corrimiento del centro de la vista, en píxeles; con `suave` llega de a poco, junto con la cámara
const desf = { x: 0, y: 0, mx: 0, my: 0, x0: 0, y0: 0, t: 1 };
function aplicarDesfase() {
  const w = raiz.clientWidth, hh = raiz.clientHeight;
  if (desf.x || desf.y) camera.setViewOffset(w, hh, -desf.x, -desf.y, w, hh); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
Object.defineProperty(app, 'viajando', { get: () => !!anim || desf.t < 1 });
function ajustar(suave = false) {
  const w = raiz.clientWidth, hh = raiz.clientHeight;
  if (!w || !hh) return;
  if (app.anuncio) app.anuncio.acomodar(); // antes de medir la zona libre
  renderer.setSize(w, hh, false);
  app.despertar(0); // cambiar el tamaño borra la imagen: hay que volver a dibujarla
  medirPanel();
  camera.aspect = w / hh;
  // en pantallas angostas (celular vertical) se abre el ángulo de visión para que a lo ancho se vea lo mismo que en un computador
  const asp = w / hh, tanH = Math.tan(THREE.MathUtils.degToRad(21)) * 1.25;
  camera.fov = asp < 1.25 ? Math.min(80, THREE.MathUtils.radToDeg(2 * Math.atan(tanH / asp))) : 42;
  const plegado = $('panel').classList.contains('plegado');
  const izq = ((!plegado || raiz.classList.contains('en-portada')) && !raiz.classList.contains('presentar') && w > 1100) ? 182 : 0;
  // con el panel derecho abierto, el centro de la vista se corre a la izquierda para que no tape lo que se muestra
  const pd = app.panelDer;
  // (la ficha de Arma un átomo es alta aun plegada: también se le deja sitio)
  const der = pd && pd.isConnected && !pd.hidden && !pd.classList.contains('oculto') && (!pd.classList.contains('plegado') || pd.classList.contains('pd-atomo')) && !raiz.classList.contains('presentar') && w > 1100 ? Math.round(pd.offsetWidth / 2 + 6) : 0;
  let off = izq - der, offY = 0;
  if (app.libreCfg && !raiz.classList.contains('en-portada')) {
    const a = app.areaLibre();
    off = Math.round((a.x0 + a.x1) / 2 - w / 2);
    offY = Math.round((a.y0 + a.y1) / 2 - hh / 2);
  } else if (ACOSTADO.matches && !raiz.classList.contains('en-portada')) {
    // celular acostado: las barras ocupan buena parte del alto, así que el dibujo se centra en lo que queda libre
    const a = app.areaLibre();
    off = Math.round((a.x0 + a.x1) / 2 - w / 2);
    offY = Math.round((a.y0 + a.y1) / 2 - hh / 2);
  }
  if (off !== desf.mx || offY !== desf.my) Object.assign(desf, { mx: off, my: offY }, suave ? { x0: desf.x, y0: desf.y, t: 0 } : { x: off, y: offY, t: 1 });
  aplicarDesfase();
  if (raiz.classList.contains('en-portada')) encajarPortada(app);
}
app.ajustar = () => ajustar();
new ResizeObserver(() => { if (app.libreCfg) app.encuadrarLibre(app.libreCfg.caja, app.libreCfg.dir, app.libreCfg.margen); else ajustar(); }).observe(raiz);
// la barra de abajo cambia de alto (preguntas, pestañas plegadas) o la guía de arriba aparece o se va: se recalculan el
// centro y también la distancia, salvo que la persona haya movido la cámara o que el cambio casi no se note
app.zonaCambio = () => {
  if (!app.libreCfg) { if (ACOSTADO.matches) ajustar(true); return; }
  if (!encuadreIntacto()) { ajustar(true); return; }
  const a = app.areaLibre(), c = app.libreCfg, cambia = (x, y) => Math.abs(x - y) > 0.03 * y;
  if (cambia(a.x1 - a.x0, c.ancho) || cambia(a.y1 - a.y0, c.alto)) app.encuadrarLibre(c.caja, c.dir, c.margen, { suave: true });
  else ajustar(true);
};
{ const ojo = new ResizeObserver(() => app.zonaCambio()); ojo.observe(barra); ojo.observe(app.anuncio.cartel); }
// vuelve a encuadrar cuando aparece o desaparece algo que tapa parte de la vista
app.reencuadrar = () => { if (app.libreCfg) app.encuadrarLibre(app.libreCfg.caja, app.libreCfg.dir, app.libreCfg.margen); };
// el letrero del desafío cambia de alto según su texto: los selectores de arriba se corren justo debajo
new ResizeObserver(() => { raiz.style.setProperty('--des-alto', `${$('desafio').offsetHeight}px`); app.reencuadrar(); }).observe($('desafio'));
ajustar();

const reloj = new THREE.Clock();
let primero = true;
// Límite de cuadros: en pantallas de 120 o 144 Hz se dibuja un cuadro de cada dos (60 a 72 por segundo, parejos):
// se ve igual de fluido y la tarjeta de video trabaja y se calienta menos
let ultRaf = 0, rafInts = [], refresco = 60, tick = 0;
function cuadro() {
  requestAnimationFrame(cuadro);
  if (document.hidden) { reloj.getDelta(); ultRaf = 0; return; }
  const ahora = performance.now();
  if (ultRaf) {
    const d = ahora - ultRaf;
    if (d > 2 && d < 100) { rafInts.push(d); if (rafInts.length >= 90) { rafInts.sort((x, y) => x - y); refresco = 1000 / rafInts[45]; rafInts = []; } }
  }
  ultRaf = ahora;
  const div = app.ajustes.fps === 'max' ? 1 : Math.max(1, Math.floor(refresco / 60 + 0.15));
  app.calidad.objetivo = refresco / div;
  if (div > 1 && (++tick % div) !== 0) return;
  const crudo = reloj.getDelta();
  const dt = Math.min(crudo, 0.05);
  app.t += dt;
  if (anim) {
    anim.t += Math.min(crudo, 0.25);
    const k = Math.min(1, anim.t / anim.dur), s = k * k * (3 - 2 * k);
    controls.target.lerpVectors(anim.t0, anim.t1, s);
    camera.position.lerpVectors(anim.p0, anim.p1, s);
    if (k >= 1) anim = null;
  }
  if (desf.t < 1) {
    desf.t = Math.min(1, desf.t + Math.min(crudo, 0.25) / 0.7);
    const s = desf.t * desf.t * (3 - 2 * desf.t);
    desf.x = desf.x0 + (desf.mx - desf.x0) * s; desf.y = desf.y0 + (desf.my - desf.y0) * s;
    aplicarDesfase();
  }
  if (!anim) moverCamara(dt);
  // el tope de giro se pone cuando la cámara ya llegó: así no salta a mitad de camino
  if (app.giro && app.giro.estricto) { controls.minAzimuthAngle = anim ? -Infinity : app.giro.min; controls.maxAzimuthAngle = anim ? Infinity : app.giro.max; }
  controls.update();
  if (app.libreCfg && app.libreCfg.llegando && !anim) Object.assign(app.libreCfg, { llegando: false, pos: camera.position.clone(), mira: controls.target.clone() });
  if (app.modoActivo && app.modoActivo.actualizar) app.modoActivo.actualizar(app, dt, app.t);
  app.interaccion.actualizar();
  app.letreros.actualizar(Math.min(crudo, 0.1));
  const giro = controls.getAzimuthalAngle();
  sol.position.copy(SOL).applyAxisAngle(EJE_Y, giro).add(controls.target);
  sol.target.position.copy(controls.target);
  relleno.position.copy(RELLENO).applyAxisAngle(EJE_Y, giro).add(controls.target); relleno.target.position.copy(controls.target);
  frontal.position.copy(camera.position); frontal.target.position.copy(controls.target);
  if (!dibujar) return;
  // si nada cambió, no se vuelve a dibujar (la pantalla conserva la imagen anterior)
  if (!app.reposo.hayCambios()) { app.calidad.pausa(); return; }
  app.calidad.medir(crudo);
  polvo.rotation.y += dt * 0.004;
  renderer.render(scene, camera); fijarProgramas();
  app.reposo.dibujado();
  if (primero) { primero = false; $('carga').classList.add('fuera'); setTimeout(() => $('carga').remove(), 600); }
}

/* ---------- inicio ---------- */
function inicio() {
  rotularAtajos(); // Ayuda y botones: en Mac, ⌘ ⌥ ⌃ ⇧ en vez de Ctrl, Alt y F1 a F11
  iniciarGestos(app); // pellizco, dos dedos, ⌥ + arrastrar y gestos de Safari
  iniciarComoApp();
  prepararInstalacion();
  iniciarHotbar(app);
  let id = 'inicio', sub = null;
  const ult = leer('ultimo', null);
  if (app.ajustes.directo && ult && MODOS.find(m => m.id === ult.id)) { id = ult.id; sub = ult.sub; }
  const hsh = (location.hash || '').slice(1);
  if (hsh) {
    const def = MODOS.find(m => hsh === m.id || hsh.startsWith(m.id + '-'));
    if (def) { id = def.id; sub = hsh.length > def.id.length ? hsh.slice(def.id.length + 1) : null; }
  }
  if (window.matchMedia('(max-width: 760px), (max-height: 520px)').matches && !(ACOSTADO.matches && leer(CLAVE_PANEL, null) === 'abierto')) plegar(true);
  aplicarAjustes(app);
  aplicarTema(app, app.ajustes.tema, false);
  iniciarClase(app).aplicar();
  if (app.ajustes.piso) app.ponerPiso(true);
  if (SIN_TARJETA && id !== 'inicio') setTimeout(() => aviso('La app se está dibujando sin la tarjeta de video y por eso va lenta. En Ajustes (engranaje de arriba a la derecha) están los pasos para arreglarlo.', 'alerta', 9000), 2500);
  irModo(id, sub);
  requestAnimationFrame(cuadro);
  // versión oficial más nueva: se busca en segundo plano y, si hay, aparece un botón en la pantalla de inicio
  buscarNovedades(() => encajarPortada(app));
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(inicio); else inicio();
