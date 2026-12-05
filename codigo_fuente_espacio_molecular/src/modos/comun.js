// Ayudas comunes para los modos
import * as THREE from 'three';
import { h, limpiarAvisos, quitarPanelDer, olvidarControles } from '../ui.js';
import { GEO, matColor, spriteTexto } from '../graficos.js';

export function reiniciarUI(app) {
  limpiarAvisos();
  app.interaccion.desactivar();
  app.panel.innerHTML = '';
  app.barra.innerHTML = '';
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

// Pestañas inferiores para cambiar entre las partes de una sección (mismo estilo que la línea de tiempo)
export function barraSubs(app, modoId, lista, actual) {
  const cont = h('div', { class: 'linea', role: 'tablist', 'aria-label': 'Partes de la sección' });
  lista.forEach(([id, nombre, peq]) => cont.append(h('button', { class: 'hito', role: 'tab', 'aria-selected': String(id === actual), onclick: () => { if (id !== actual) app.irModo(modoId, id); } }, h('small', {}, peq), h('b', {}, nombre))));
  app.barra.append(cont);
  if (app.refrescarBarra) app.refrescarBarra();
  return cont;
}

// Reenvía los toques y arrastres del mouse a la escena activa de una sección
export function reenviarEscena(obtener) {
  return {
    alPresionar(app, ray, e) { const s = obtener(); return !!(s && s.alPresionar && s.alPresionar(ray, e)); },
    alArrastrar(app, ray, e) { const s = obtener(); if (s && s.alArrastrar) s.alArrastrar(ray, e); },
    alSoltar(app, ray, e) { const s = obtener(); if (s && s.alSoltar) s.alSoltar(ray, e); },
    alPasar(app, ray) { const s = obtener(); return !!(s && s.alPasar && s.alPasar(ray)); },
  };
}

// Sección armada solo con escenas (cada parte es una escena con actualizar, salir y caja)
export function seccionDeEscenas(modoId, ESCENAS, PARTES) {
  let esc = null, grupo = null;
  return {
    entrar(app, sub) {
      const id = ESCENAS[sub] ? sub : PARTES[0][0];
      grupo = new THREE.Group(); app.scene.add(grupo);
      barraSubs(app, modoId, PARTES, id);
      esc = ESCENAS[id](app, grupo);
    },
    salir(app) { if (esc) { esc.salir(); esc = null; } liberarGrupo(app, grupo); grupo = null; },
    actualizar(app, dt, t) { if (esc) esc.actualizar(dt, t); },
    caja() { return esc ? esc.caja() : null; },
    alTocar(app, ray, e) { if (esc && esc.alTocar) esc.alTocar(ray, e); },
    ...reenviarEscena(() => esc),
  };
}
