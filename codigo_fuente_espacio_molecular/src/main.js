// Espacio Molecular 3D · aplicación principal
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { h, aviso, limpiarAvisos, hayDestino, notaEstado, destinoAvisos, quitarPanelDer, sincronizarControles, olvidarControles } from './ui.js';
import { Interaccion } from './interaccion.js';
import { MODOS, GRUPOS } from './modos/index.js';
import { iniciarHotbar, desactivarHotbar } from './hotbar.js';
import { accionDe } from './controles.js';
import { cargarAjustes, aplicarAjustes, abrirAjustes, construirPortada, presentar, capturar, EN_EXE, cerrarApp, aplicarTema } from './extras.js';
import { leer, escribir } from './almacen.js';

const raiz = document.getElementById('app');
const lienzo = document.getElementById('lienzo');

/* ---------- motor 3D ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
scene.add(relleno);

// Polvo flotante: da profundidad al espacio sin necesidad de piso
const polvo = (() => {
  const n = 1100, pos = new Float32Array(n * 3);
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
app.interaccion = new Interaccion(app);
window.__em3d = app;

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
  sol.castShadow = v;
  if (v) app.ajustarPiso();
  $('btnPiso').setAttribute('aria-pressed', String(v));
};

/* ---------- menú de modos ---------- */
const menu = $('menu'), btnMenu = $('btnMenu');
function construirMenu() {
  menu.innerHTML = '';
  for (const g of GRUPOS) {
    const sec = h('div', { class: 'mgrupo' }, h('div', { class: 'mgrupo-t' }, g.nombre));
    for (const m of MODOS.filter(x => x.grupo === g.id)) {
      const item = h('div', { class: 'mitem' + (app.modoId === m.id ? ' activo' : '') },
        h('button', { class: 'mbtn', onclick: () => { irModo(m.id, m.subs ? m.subs[0].id : null); cerrarMenu(); } },
          h('span', { class: 'mico', html: m.icono }),
          h('span', { class: 'mtxt' }, h('b', {}, m.nombre), h('small', {}, m.desc))),
        m.subs ? h('div', { class: 'msubs' }, ...m.subs.map(s => h('button', {
          class: 'msub' + (app.modoId === m.id && app.subId === s.id ? ' activo' : ''),
          onclick: () => { irModo(m.id, s.id); cerrarMenu(); },
        }, s.nombre))) : null);
      sec.append(item);
    }
    menu.append(sec);
  }
  menu.append(h('div', { class: 'mpie' },
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); irModo('inicio'); } }, 'Pantalla de inicio'),
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); abrirAjustes(app); } }, 'Ajustes'),
  ), h('div', { class: 'mpie' },
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); $('guia').hidden = false; } }, 'Guía para el docente'),
    h('button', { class: 'btn', onclick: () => { cerrarMenu(); ayuda.hidden = false; } }, 'Cómo se usa')),
    ...(EN_EXE ? [h('div', { class: 'mpie' }, h('button', { class: 'btn peligro', onclick: cerrarApp }, 'Cerrar la aplicación'))] : []));
}
function abrirMenu() { construirMenu(); menu.hidden = false; btnMenu.setAttribute('aria-expanded', 'true'); }
function cerrarMenu() { menu.hidden = true; btnMenu.setAttribute('aria-expanded', 'false'); }
btnMenu.addEventListener('click', () => (menu.hidden ? abrirMenu() : cerrarMenu()));

function irModo(id, sub) {
  const def = MODOS.find(m => m.id === id) || MODOS[0];
  if (def.subs && !def.subs.find(s => s.id === sub)) sub = def.subs[0].id;
  app.inmersiva = false; teclasInm.clear(); desactivarHotbar();
  if (app.modoActivo && app.modoId === def.id && app.modoActivo.cambiarSub) {
    app.subId = sub;
    app.modoActivo.cambiarSub(app, sub);
  } else {
    if (app.modoActivo) {
      app.interaccion.desactivar();
      app.modoActivo.salir && app.modoActivo.salir(app);
    }
    panel.innerHTML = ''; barra.innerHTML = ''; olvidarControles(); app.ficha.ocultar(); quitarPanelDer(app);
    barra.hidden = true;
    limpiarAvisos();
    app.modoActivo = def.mod; app.modoId = def.id; app.subId = sub;
    def.mod.entrar(app, sub);
  }
  // si la sección no eligió dónde mostrar sus mensajes, se pone una línea de estado junto a sus primeros botones
  if (!hayDestino() && def.id !== 'inicio') {
    const nota = notaEstado();
    const acc = panel.querySelector('.acciones');
    if (acc) acc.after(nota); else panel.prepend(nota);
    destinoAvisos(nota);
  }
  sincronizarControles(app);
  barra.hidden = !barra.children.length;
  const enPortada = def.id === 'inicio';
  raiz.classList.toggle('en-portada', enPortada);
  if (enPortada) construirPortada(app, MODOS, GRUPOS); else escribir('ultimo', { id: def.id, sub });
  $('portada').hidden = !enPortada;
  ajustar();
  cerrarMenu();
  const subNom = def.subs ? def.subs.find(s => s.id === sub)?.nombre : null;
  const grupoNom = GRUPOS.find(g => g.id === def.grupo)?.nombre || '';
  $('modoTitulo').textContent = subNom || def.nombre;
  $('modoSub').textContent = subNom ? def.nombre : grupoNom.replace(/^Tema (\d) · .*/, 'Tema $1');
  try { history.replaceState(null, '', '#' + def.id + (sub ? '-' + sub : '')); } catch (_) {}
  if (piso.visible) setTimeout(app.ajustarPiso, 50);
}
app.irModo = irModo;
let pendienteDock = false;
new MutationObserver(() => {
  if (pendienteDock) return;
  pendienteDock = true;
  requestAnimationFrame(() => { pendienteDock = false; if (app.modoId !== 'inicio') sincronizarControles(app); });
}).observe(panel, { childList: true, subtree: true });
app.refrescarBarra = () => { barra.hidden = !barra.children.length; };
// tecla de cada botón de vista, arriba a la derecha del botón (para no tener que memorizarlas)
[['btnCentrar', 'C'], ['btnAcercar', '+'], ['btnAlejar', '−'], ['btnPresentar', 'F2'], ['btnCompleta', 'F11'], ['btnAyuda', 'F1']].forEach(([id, t]) => { const b = $(id); if (b) b.append(h('kbd', { class: 'tecla-esq', 'aria-hidden': 'true' }, t)); });

/* ---------- botones de vista ---------- */
$('btnCentrar').addEventListener('click', () => {
  const m = app.modoActivo;
  app.encuadrar(m && m.caja ? m.caja(app) : null);
});
const zoom = (k) => {
  const d = camera.position.clone().sub(controls.target);
  const L = THREE.MathUtils.clamp(d.length() * k, controls.minDistance, controls.maxDistance);
  app.irA(controls.target.clone(), L, d, 0.3);
};
$('btnAcercar').addEventListener('click', () => zoom(0.75));
$('btnAlejar').addEventListener('click', () => zoom(1.33));
$('btnPiso').addEventListener('click', () => app.ponerPiso(!piso.visible));
$('btnCompleta').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else if (raiz.requestFullscreen) raiz.requestFullscreen().catch(() => aviso('Este navegador no permite pantalla completa aquí.', 'alerta'));
});
const ayuda = $('ayuda');
$('btnAyuda').addEventListener('click', () => { ayuda.hidden = false; });
$('cerrarAyuda').addEventListener('click', () => { ayuda.hidden = true; });
$('btnAjustes').addEventListener('click', () => abrirAjustes(app));
$('cerrarAjustes').addEventListener('click', () => { $('ajustes').hidden = true; });
$('ajustes').addEventListener('click', (e) => { if (e.target.id === 'ajustes') e.target.hidden = true; });
$('btnPresentar').addEventListener('click', () => presentar(app, true));
$('salirPres').addEventListener('click', () => presentar(app, false));
$('btnCaptura').addEventListener('click', () => capturar(app, $('modoTitulo').textContent));
app.capturar = (n) => capturar(app, n);
$('abrirGuia').addEventListener('click', () => { ayuda.hidden = true; $('guia').hidden = false; });
$('cerrarGuia').addEventListener('click', () => { $('guia').hidden = true; });
$('guia').addEventListener('click', (e) => { if (e.target.id === 'guia') e.target.hidden = true; });
ayuda.addEventListener('click', (e) => { if (e.target === ayuda) ayuda.hidden = true; });
$('btnPanel').addEventListener('click', () => {
  const p = $('panel');
  const col = p.classList.toggle('plegado');
  $('btnPanel').setAttribute('aria-expanded', String(!col));
  ajustar();
});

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
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  const k = e.key.toLowerCase();
  const it = app.interaccion;
  const mundo = it.mundo;
  if (app.inmersiva && !(e.ctrlKey && e.code === 'KeyZ')) {
    const acc = accionDe(app, e);
    if (MOV_INM.includes(acc)) {
      teclasInm.add(acc); e.preventDefault();
      if (acc === 'subir' && document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
      return;
    }
  }
  if ((e.ctrlKey || e.metaKey) && k === 'z') {
    if (mundo && mundo.deshacer()) { aviso('Se deshizo el último cambio.', 'info', 1800); app.ficha.ocultar(); }
    e.preventDefault(); return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'f1') { e.preventDefault(); ayuda.hidden = !ayuda.hidden; return; }
  if (k === 'f2') { e.preventDefault(); if (app.modoId !== 'inicio') presentar(app); return; }
  if (k === 'f8') { e.preventDefault(); irModo('inicio'); return; }
  if (k === 'enter' && app.modoId === 'inicio' && $('portada').dataset.continuar && document.activeElement === document.body) { const [i, s] = JSON.parse($('portada').dataset.continuar); irModo(i, s); return; }
  if (k === 'escape' && raiz.classList.contains('presentar')) { presentar(app, false); return; }
  if (k === 'escape') { cerrarMenu(); ayuda.hidden = true; $('guia').hidden = true; $('ajustes').hidden = true; if (mundo) { mundo.seleccionar(null); app.ficha.ocultar(); } return; }
  if (mundo && { v: 'mover', r: 'girar', l: 'enlazar', m: 'medir', x: 'borrar' }[k]) { it.poner({ v: 'mover', r: 'girar', l: 'enlazar', m: 'medir', x: 'borrar' }[k]); return; }
  if ((k === 'delete' || k === 'backspace') && mundo && mundo.sel && mundo.editable) {
    mundo.guardar(); mundo.quitarAtomo(mundo.sel); app.ficha.ocultar(); e.preventDefault(); return;
  }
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
function ajustar() {
  const w = raiz.clientWidth, hh = raiz.clientHeight;
  if (!w || !hh) return;
  renderer.setSize(w, hh, false);
  camera.aspect = w / hh;
  const plegado = $('panel').classList.contains('plegado');
  const izq = ((!plegado || raiz.classList.contains('en-portada')) && !raiz.classList.contains('presentar') && w > 1100) ? 182 : 0;
  // con el panel derecho abierto, el centro de la vista se corre a la izquierda para que no tape lo que se muestra
  const pd = app.panelDer;
  const der = pd && pd.isConnected && !pd.classList.contains('plegado') && !raiz.classList.contains('presentar') && w > 1100 ? Math.round(pd.offsetWidth / 2 + 6) : 0;
  const off = izq - der;
  if (off) camera.setViewOffset(w, hh, -off, 0, w, hh); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
app.ajustar = () => ajustar();
new ResizeObserver(ajustar).observe(raiz);
ajustar();

const reloj = new THREE.Clock();
let primero = true;
function cuadro() {
  requestAnimationFrame(cuadro);
  if (document.hidden) { reloj.getDelta(); return; }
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
  if (!anim) moverCamara(dt);
  controls.update();
  polvo.rotation.y += dt * 0.004;
  if (app.modoActivo && app.modoActivo.actualizar) app.modoActivo.actualizar(app, dt, app.t);
  app.interaccion.actualizar();
  sol.position.copy(controls.target).add(new THREE.Vector3(8, 14, 10));
  sol.target.position.copy(controls.target);
  renderer.render(scene, camera);
  if (primero) { primero = false; $('carga').classList.add('fuera'); setTimeout(() => $('carga').remove(), 600); }
}

/* ---------- inicio ---------- */
function inicio() {
  iniciarHotbar(app);
  let id = 'inicio', sub = null;
  const ult = leer('ultimo', null);
  if (app.ajustes.directo && ult && MODOS.find(m => m.id === ult.id)) { id = ult.id; sub = ult.sub; }
  const hsh = (location.hash || '').slice(1);
  if (hsh) {
    const def = MODOS.find(m => hsh === m.id || hsh.startsWith(m.id + '-'));
    if (def) { id = def.id; sub = hsh.length > def.id.length ? hsh.slice(def.id.length + 1) : null; }
  }
  if (window.matchMedia('(max-width: 760px)').matches) $('panel').classList.add('plegado');
  aplicarAjustes(app);
  aplicarTema(app, app.ajustes.tema, false);
  if (app.ajustes.piso) app.ponerPiso(true);
  irModo(id, sub);
  requestAnimationFrame(cuadro);
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(inicio); else inicio();
