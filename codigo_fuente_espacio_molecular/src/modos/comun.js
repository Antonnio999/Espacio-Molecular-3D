// Ayudas comunes para los modos
import * as THREE from 'three';
import { h, limpiarAvisos, quitarPanelDer, olvidarControles, cerrarVentanitas, pestanasPlegables, pestanasTeclado, menosMovimiento } from '../ui.js';
import { GEO, matColor, spriteTexto } from '../graficos.js';
import { colorDe } from '../quimica.js';

// dibujo chico de una sustancia (un círculo por átomo) para el carrusel
export function miniAtomos(simbolos) {
  const n = Math.min(simbolos.length, 5);
  const pos = n === 1 ? [[24, 24]] : n === 2 ? [[15, 24], [33, 24]] : n === 3 ? [[24, 14], [13, 32], [35, 32]] : n === 4 ? [[15, 15], [33, 15], [15, 33], [33, 33]] : [[24, 24], [12, 12], [36, 12], [12, 36], [36, 36]];
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${simbolos.slice(0, 5).map((s, i) => `<circle cx="${pos[i][0]}" cy="${pos[i][1]}" r="${n > 2 ? 9.5 : 11}" style="fill:${colorDe(s)};stroke:#5B667A;stroke-width:1"/>`).join('')}</svg>`;
}

export function reiniciarUI(app) {
  limpiarAvisos();
  app.interaccion.desactivar();
  app.panel.innerHTML = '';
  app.barra.innerHTML = '';
  if (app.centro) app.centro.innerHTML = '';
  cerrarVentanitas();
  app.carrusel = null; app.libreCfg = null;
  olvidarControles();
  app.ficha.ocultar();
  quitarPanelDer(app);
}

export function liberarGrupo(app, g) {
  if (!g) return;
  if (g.parent) g.parent.remove(g); // puede colgar de la escena o de otro grupo
  g.traverse(o => {
    if (o.isSprite) o.material.dispose();
    if (o.userData && o.userData.soloGeo) o.geometry.dispose();
    if (o.userData && o.userData.propio) { o.geometry && o.geometry.dispose(); o.material && o.material.dispose && o.material.dispose(); }
  });
}

// Malla con geometría y material propios (se liberan al salir)
export function propia(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.userData.propio = true;
  return m;
}

export function texto(html, clase = '') { return h('p', { class: 'ptxt ' + clase, html }); }

export function lista(items) { return h('ul', { class: 'plista' }, ...items.map(t => h('li', { html: t }))); }

export function rnd(a, b) { return a + Math.random() * (b - a); }

// Ordena la cámara al entrar a un modo
export function vista(app, centro, dist, dir) {
  const a = app.camera.aspect;
  const k = a < 1 ? Math.min(2.3, 0.85 / a) : 1;
  app.irA(centro, dist * k, dir || new THREE.Vector3(0.1, 0.25, 1));
}

// Encuadra en la parte de la pantalla que no tapan los paneles (app.encuadrarLibre):
// lo que queda entre las esquinas “a” y “b” del escenario…
export function encuadrar(app, a, b, dir, margen = 1.05) {
  app.encuadrarLibre(new THREE.Box3(new THREE.Vector3(...a), new THREE.Vector3(...b)), new THREE.Vector3(...dir), margen);
}
// agranda la caja hasta un ancho y un alto mínimos, sin correr su centro: una molécula chica no debe llenar la pantalla
export function cajaMinima(caja, ancho, alto) {
  const b = caja.isEmpty() ? new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()) : caja.clone(), t = b.getSize(new THREE.Vector3());
  return b.expandByVector(new THREE.Vector3(Math.max(0, ancho - t.x) / 2, Math.max(0, alto - t.y) / 2, 0));
}
// …o todo lo que se ve de un grupo (Box3.setFromObject también contaría lo escondido)
export function encuadrarVisible(app, obj, dir, margen = 1.05) {
  const caja = new THREE.Box3(), pieza = new THREE.Box3(), p = new THREE.Vector3(), e = new THREE.Vector3();
  obj.updateWorldMatrix(true, true);
  obj.traverseVisible((o) => {
    if (!o.geometry) return;
    if (o.isSprite) { // el texto se dibuja hacia un lado de su punto de anclaje (center)
      p.setFromMatrixPosition(o.matrixWorld); o.getWorldScale(e);
      pieza.min.set(p.x - o.center.x * e.x, p.y - o.center.y * e.y, p.z);
      pieza.max.set(p.x + (1 - o.center.x) * e.x, p.y + (1 - o.center.y) * e.y, p.z);
      caja.union(pieza);
      return;
    }
    const de = o.isInstancedMesh ? o : o.geometry;
    if (o.isInstancedMesh) o.computeBoundingBox(); else if (!de.boundingBox) de.computeBoundingBox();
    caja.union(pieza.copy(de.boundingBox).applyMatrix4(o.matrixWorld));
  });
  if (!caja.isEmpty()) app.encuadrarLibre(caja, new THREE.Vector3(...dir), margen);
}

// Etiqueta que siempre queda al frente (no la tapan órbitas ni moléculas)
export function letrero(t, alto = 0.5, extra = {}) {
  return spriteTexto(t, alto, { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, depthTest: false, orden: 20, ...extra });
}

// Capas de electrones de un átomo (modelo de Bohr): cada capa con su color, su etiqueta y sus electrones
export const COLOR_CAPA = ['#E0571F', '#1E6BFF', '#2E8B57', '#8E44AD', '#C08A00', '#C8323C', '#17202E'];
export function capasElectrones(g, niveles, radio, { total = niveles.length, conEtiquetas = true, rElectron = 0.16, altoEtq = 0.36, izquierda = false } = {}) {
  const elec = [];
  for (let k = 0; k < total; k++) {
    const r = radio(k + 1), cant = niveles[k] || 0, c = COLOR_CAPA[k % COLOR_CAPA.length];
    const vacia = cant === 0;
    const anillo = new THREE.Mesh(new THREE.TorusGeometry(r, vacia ? 0.025 : 0.045, 8, 160), matColor(vacia ? '#C9D1DE' : c, vacia ? {} : { transparent: true, opacity: 0.8 }));
    anillo.userData.soloGeo = true; g.add(anillo);
    const mat = matColor(c, { emissive: new THREE.Color(c), emissiveIntensity: 0.18 });
    for (let i = 0; i < cant; i++) {
      const m = new THREE.Mesh(GEO.esfera, mat); m.scale.setScalar(rElectron); g.add(m);
      elec.push({ m, n: k + 1, r, f: (i / cant) * Math.PI * 2 + k * 0.4, w: 1.3 / Math.pow(k + 1, 1.1) });
    }
    if (conEtiquetas) {
      const a = -0.42 - k * 0.07;
      const txt = vacia ? `n = ${k + 1}` : `n = ${k + 1} · ${cant} e⁻${k === niveles.length - 1 && niveles.length > 1 ? ' (valencia)' : ''}`;
      const s = spriteTexto(txt, altoEtq, { color: vacia ? '#7A8499' : c, fondo: 'rgba(255,255,255,0.92)', borde: vacia ? '#D5DBE5' : c, tam: 42, peso: 900, padding: 14, depthTest: false, orden: 15 });
      if (izquierda) { s.position.set(-Math.cos(a) * r - 0.25, Math.sin(a) * r, 0); s.center.set(1, 0.5); }
      else { s.position.set(Math.cos(a) * r + 0.25, Math.sin(a) * r, 0); s.center.set(0, 0.5); }
      g.add(s);
    }
  }
  return elec;
}

// Cuadro de comparación sobre la escena: llega hasta arriba de la barra de abajo
export function pegarSobreBarra(app, el) {
  const ajustar = () => {
    const A = app.raiz.getBoundingClientRect(), b = app.barra.getBoundingClientRect();
    el.style.bottom = b.height ? `${Math.max(8, A.bottom - b.top + 8)}px` : '12px';
  };
  const ro = new ResizeObserver(ajustar); ro.observe(app.barra); ro.observe(app.raiz);
  app.raiz.append(el);
  requestAnimationFrame(ajustar);
  return { el, quitar() { ro.disconnect(); el.remove(); } };
}

// Ecuación escrita en la pantalla, fija sobre la barra de abajo: no gira con la escena ni se lee al revés.
// partes: trozos en HTML · marcar(índices, nota) resalta los que corresponden al paso actual.
export function ecuacionFija(app, partes, etiqueta) {
  const trozos = partes.map((t) => h('span', { class: 'ecf-p', html: t }));
  const nota = h('div', { class: 'ecf-nota', 'aria-live': 'polite' });
  const caja = h('div', { class: 'ecf', role: 'group', 'aria-label': etiqueta }, h('div', { class: 'ecf-fila' }, ...trozos), nota);
  const el = h('div', { class: 'ecuacion-fija', 'data-reserva-abajo': '' }, caja);
  let antes = '';
  const ajustar = () => {
    const A = app.raiz.getBoundingClientRect(), b = app.barra.getBoundingClientRect(), a = app.areaLibre();
    el.style.left = `${a.x0}px`; el.style.width = `${a.x1 - a.x0}px`;
    el.style.bottom = b.height ? `${Math.max(8, A.bottom - b.top + 8)}px` : '12px';
    const ahora = `${a.x0}|${a.x1}|${el.style.bottom}|${caja.offsetHeight}`;
    if (ahora !== antes) { antes = ahora; app.reencuadrar(); } // la escena se corre para no quedar debajo
  };
  const ro = new ResizeObserver(ajustar);
  app.raiz.append(el);
  for (const o of [app.barra, app.raiz, app.panel, caja]) ro.observe(o);
  requestAnimationFrame(ajustar);
  return {
    el,
    marcar(indices, t = '') { trozos.forEach((s, i) => s.classList.toggle('on', indices.includes(i))); nota.textContent = t; },
    quitar() { ro.disconnect(); el.remove(); },
  };
}

// Pestañas inferiores para cambiar entre las partes de una sección (mismo estilo que la línea de tiempo)
export function barraSubs(app, modoId, lista, actual) {
  const cont = h('div', { class: 'linea', role: 'tablist', 'aria-label': 'Partes de la sección' });
  lista.forEach(([id, nombre, peq]) => cont.append(h('button', { class: 'hito', role: 'tab', 'aria-selected': String(id === actual), onclick: () => { if (id !== actual) app.irModo(modoId, id); } }, h('small', {}, peq), h('b', {}, nombre))));
  app.barra.append(cont);
  pestanasPlegables(app, cont);
  pestanasTeclado(cont, 'panel');
  if (app.refrescarBarra) app.refrescarBarra();
  return cont;
}

// Reenvía los toques y arrastres del mouse a la escena activa de una sección
export function reenviarEscena(obtener) {
  return {
    alPresionar(app, ray, e) { const s = obtener(); return !!(s && s.alPresionar && s.alPresionar(ray, e)); },
    alArrastrar(app, ray, e) { const s = obtener(); if (s && s.alArrastrar) s.alArrastrar(ray, e); },
    alSoltar(app, ray, e) { const s = obtener(); if (s && s.alSoltar) s.alSoltar(ray, e); },
    alPasar(app, ray) { const s = obtener(); return (s && s.alPasar && s.alPasar(ray)) || false; },
  };
}

// Sección armada solo con escenas (cada parte es una escena con actualizar, salir y caja)
// “en”: rutas que no tienen pestaña propia y se abren dentro de otra (se marca esa)
export function seccionDeEscenas(modoId, ESCENAS, PARTES, en = {}) {
  let esc = null, grupo = null;
  return {
    entrar(app, sub) {
      const id = ESCENAS[sub] ? sub : PARTES[0][0];
      grupo = new THREE.Group(); app.scene.add(grupo);
      barraSubs(app, modoId, PARTES, en[id] || id);
      esc = ESCENAS[id](app, grupo);
    },
    salir(app) { if (esc) { esc.salir(); esc = null; } liberarGrupo(app, grupo); grupo = null; },
    actualizar(app, dt, t) { if (esc) esc.actualizar(dt, t); },
    caja() { return esc ? esc.caja() : null; },
    alTocar(app, ray, e) { if (esc && esc.alTocar) esc.alTocar(ray, e); },
    ...reenviarEscena(() => esc),
  };
}

/* ---------- objetos 3D que se pueden tocar ----------
   Cada sección registra sus objetos con un nombre y una acción. Al pasar el mouse crecen un poco y muestran
   su nombre; un punto discreto (hotspot) avisa que se pueden tocar. La sección reenvía alPasar y alTocar. */
let texPunto = null;
function texturaPunto() {
  if (texPunto) return texPunto;
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const g = cv.getContext('2d');
  g.beginPath(); g.arc(48, 48, 40, 0, Math.PI * 2); g.fillStyle = 'rgba(30,107,255,0.18)'; g.fill();
  g.beginPath(); g.arc(48, 48, 24, 0, Math.PI * 2); g.fillStyle = '#FFFFFF'; g.fill();
  g.lineWidth = 7; g.strokeStyle = '#1E6BFF'; g.stroke();
  g.beginPath(); g.arc(48, 48, 10, 0, Math.PI * 2); g.fillStyle = '#1E6BFF'; g.fill();
  texPunto = new THREE.CanvasTexture(cv); texPunto.colorSpace = THREE.SRGBColorSpace;
  return texPunto;
}
const seVe = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

export function crearClickeables(app) {
  const lista = []; // { obj, nombre, alClic, base, punto }
  let sobre = null;
  const pista = h('div', { class: 'pista3d', role: 'tooltip', hidden: true });
  app.raiz.append(pista);
  const lienzo = app.renderer.domElement;
  const seguir = (e) => {
    if (!sobre) return;
    const r = app.raiz.getBoundingClientRect();
    pista.style.transform = `translate(${Math.round(e.clientX - r.left + 14)}px, ${Math.round(e.clientY - r.top + 18)}px)`;
  };
  const fuera = () => marcar(null);
  lienzo.addEventListener('pointermove', seguir);
  lienzo.addEventListener('pointerleave', fuera);
  function marcar(it) {
    if (it === sobre) return;
    sobre = it;
    pista.hidden = !it;
    if (it) pista.textContent = it.nombre;
  }
  function buscar(ray) {
    const visibles = lista.filter(it => seVe(it.obj));
    const hits = ray.intersectObjects(visibles.map(it => it.obj), true);
    for (const hit of hits) {
      for (let o = hit.object; o; o = o.parent) {
        const it = visibles.find(x => x.obj === o);
        if (it) return it;
      }
    }
    return null;
  }
  return {
    // punto: dónde va el hotspot respecto del objeto (en sus unidades), o null para no ponerlo
    agregar(obj, { nombre, alClic, punto = [0, 1, 0], tam = 0.55 }) {
      const it = { obj, nombre, alClic, base: obj.scale.clone(), k: 0, punto: null };
      if (punto) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaPunto(), transparent: true, depthTest: false, depthWrite: false }));
        s.position.set(punto[0], punto[1], punto[2] || 0);
        s.renderOrder = 18; s.scale.setScalar(tam); s.userData.tam = tam;
        obj.add(s); it.punto = s;
      }
      lista.push(it);
      return it;
    },
    quitar(obj) { const i = lista.findIndex(it => it.obj === obj); if (i >= 0) { const [it] = lista.splice(i, 1); if (it.punto) { it.punto.material.dispose(); obj.remove(it.punto); } } },
    alPasar(ray) { const it = buscar(ray); marcar(it); return it ? 'pointer' : false; },
    alTocar(ray) { const it = buscar(ray); if (!it) return false; marcar(null); it.alClic(); return true; },
    actualizar(dt, t) {
      const latido = menosMovimiento() ? 0 : 0.14 * Math.sin(t * 3.2);
      for (const it of lista) {
        it.k += ((it === sobre ? 1 : 0) - it.k) * Math.min(1, dt * 12);
        it.obj.scale.copy(it.base).multiplyScalar(1 + 0.12 * it.k);
        if (it.punto) it.punto.scale.setScalar(it.punto.userData.tam * (1 + latido) / Math.max(0.01, it.obj.scale.x));
      }
    },
    limpiar() {
      lienzo.removeEventListener('pointermove', seguir);
      lienzo.removeEventListener('pointerleave', fuera);
      lista.forEach(it => { if (it.punto) { it.punto.material.dispose(); it.obj.remove(it.punto); } });
      lista.length = 0; sobre = null; pista.remove();
    },
  };
}
