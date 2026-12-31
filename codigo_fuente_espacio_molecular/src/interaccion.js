// Interacción con el mundo molecular: seleccionar, mover, girar, enlazar, medir y borrar
import * as THREE from 'three';
import { aviso, h } from './ui.js';
import { lineaPuntos, ponerLineaPuntos, spriteTexto, cambiarTexto, MAT } from './graficos.js';
import { EL } from './quimica.js';
import { CAPA_MOLDE } from './lotes.js';
import { masCercano } from './letreros_calc.js';
import { sonido } from './sonido.js';
import { oirToque, conSonido } from './sonido_app.js';

export const ICONOS = {
  mover: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>',
  girar: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>',
  enlazar: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="3.2"/><circle cx="18" cy="12" r="3.2"/><path d="M9.2 12h5.6"/></svg>',
  medir: '<svg viewBox="0 0 24 24"><path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/></svg>',
  borrar: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
};
export const NOMBRES = { mover: 'Mover', girar: 'Girar', enlazar: 'Enlazar', medir: 'Medir', borrar: 'Borrar' };
const TECLAS = { mover: 'V', girar: 'R', enlazar: 'L', medir: 'M', borrar: 'X' };
const AYUDAS = {
  mover: 'Arrastre una molécula para moverla. Si acerca un átomo con un electrón sin pareja a otro, se unen. Mayús + arrastrar la gira.',
  girar: 'Arrastre una molécula para girarla sobre sí misma.',
  enlazar: 'Arrastre desde un átomo hasta otro para unirlos. Toque un enlace para hacerlo doble o triple.',
  medir: 'Toque dos átomos para medir la distancia, o tres para medir el ángulo.',
  borrar: 'Toque un átomo o un enlace para quitarlo.',
};

/** El encaje de un enlace nuevo, o el aviso amable si esos átomos no se unen */
const oirEnlace = (r) => { if (r.ok) sonido.tocar(r.enlace && r.enlace.t === 'ion' ? 'enlace:ion' : 'enlace', { n: (r.enlace && r.enlace.o) || 1 }); else sonido.tocar('aviso'); };

export class Interaccion {
  constructor(app) {
    this.app = app;
    this.mundo = null;
    this.herr = 'mover';
    this.herrs = [];
    this.estado = null;
    this.ray = new THREE.Raycaster();
    this.ray.layers.enable(CAPA_MOLDE); // las piezas instanciadas se tocan por su molde
    this.ptr = new THREE.Vector2();
    this.medidos = [];
    this.medGrupo = new THREE.Group();
    this.lineaMed = null;
    this.etiMed = spriteTexto(' ', 0.024, { color: '#FFFFFF', fondo: '#E0571F', tam: 44, peso: 800, padding: 16, depthTest: false, orden: 9 });
    this.etiMed.material.sizeAttenuation = false;
    this.etiMed.visible = false;
    this.medGrupo.add(this.etiMed);
    app.scene.add(this.medGrupo);
    this.guia = lineaPuntos(9, '#1E6BFF', 0.06);
    this.guia.visible = false;
    app.scene.add(this.guia);
    const el = app.renderer.domElement;
    el.addEventListener('pointerdown', (e) => this.abajo(e), { capture: true });
    el.addEventListener('pointermove', (e) => this.mover(e));
    el.addEventListener('pointerup', (e) => this.arriba(e));
    el.addEventListener('pointercancel', (e) => this.arriba(e));
    this.barra = null;
  }

  activar(mundo, opt = {}) {
    this.mundo = mundo;
    this.herrs = opt.herramientas || ['mover', 'girar', 'enlazar', 'medir', 'borrar'];
    this.herr = this.herrs[0];
    this.alSeleccionar = opt.alSeleccionar || null;
    this.tolPx = opt.tolerancia || 0; // Fase 10B: toque tolerante (px) para átomos chicos como el H; 0 = sin tolerancia
    this.limpiarMedida();
  }
  desactivar() {
    this.mundo = null;
    this.estado = null;
    this.arrastreEsc = null;
    this.limpiarMedida();
    this.guia.visible = false;
    this.app.controls.enabled = true;
  }

  barraHerramientas() {
    const cont = h('div', { class: 'herramientas', role: 'toolbar', 'aria-label': 'Herramientas' });
    this.botones = {};
    for (const k of this.herrs) {
      const b = h('button', { class: 'herr', title: `${NOMBRES[k]} (${TECLAS[k]}) · ${AYUDAS[k]}`, 'aria-pressed': String(k === this.herr), onclick: () => this.poner(k) },
        h('span', { class: 'ico', html: ICONOS[k] }), h('span', { class: 'herr-txt' }, NOMBRES[k]), h('kbd', { class: 'tecla-esq', 'data-suelta': '', 'aria-hidden': 'true' }, TECLAS[k]));
      this.botones[k] = b;
      cont.append(b);
    }
    this.barra = cont;
    return cont;
  }
  poner(k) {
    if (!this.herrs.includes(k)) return;
    this.herr = k; this.app.atomos.marca();
    if (this.botones) Object.entries(this.botones).forEach(([kk, b]) => b.setAttribute('aria-pressed', String(kk === k)));
    if (k !== 'medir') this.limpiarMedida();
    aviso(AYUDAS[k], 'info', 3000);
  }

  rayo(e, dx = 0, dy = 0) {
    const r = this.app.renderer.domElement.getBoundingClientRect();
    this.ptr.set(((e.clientX + dx - r.left) / r.width) * 2 - 1, -((e.clientY + dy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ptr, this.app.camera);
    return this.ray;
  }
  // con el dedo es difícil acertar a un átomo pequeño: si el toque cae justo al lado, se prueba alrededor
  alrededor(e, probar) {
    if (probar(this.rayo(e))) return true;
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return false;
    for (const rad of [12, 24]) {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        if (probar(this.rayo(e, Math.cos(a) * rad, Math.sin(a) * rad))) return true;
      }
    }
    this.rayo(e);
    return false;
  }
  tocar(e) {
    if (!this.mundo) return null;
    let res = null;
    this.alrededor(e, (ray) => {
      const hits = ray.intersectObjects(this.mundo.mallas(), false);
      for (const hit of hits) {
        if (hit.object.userData.atomo) { res = { atomo: hit.object.userData.atomo, punto: hit.point }; return true; }
        if (hit.object.userData.enlace) { res = { enlace: hit.object.userData.enlace, punto: hit.point }; return true; }
      }
      return false;
    });
    if (!res && this.tolPx) res = this.tocarCerca(e);
    return res;
  }
  // Átomo cuyo centro, proyectado en pantalla, queda a menos de tolPx (o de su radio + 8 px) del puntero; gana el más cercano a la cámara.
  tocarCerca(e) {
    const cam = this.app.camera, r = this.app.renderer.domElement.getBoundingClientRect(), k = Math.tan(cam.fov * Math.PI / 360);
    cam.updateMatrixWorld();
    const v = new THREE.Vector3(), puntos = [];
    for (const a of this.mundo.atomos) {
      v.copy(a.p).applyMatrix4(cam.matrixWorldInverse);
      const prof = -v.z; if (prof <= 0) continue;
      v.copy(a.p).project(cam);
      puntos.push({ id: a, x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height, r: this.mundo.radio(a) * r.height / (2 * prof * k), prof });
    }
    const a = masCercano(puntos, e.clientX - r.left, e.clientY - r.top, this.tolPx);
    return a ? { atomo: a, punto: a.p.clone() } : null;
  }
  puntoEnPlano(e, plano) {
    this.rayo(e);
    const p = new THREE.Vector3();
    return this.ray.ray.intersectPlane(plano, p) ? p : null;
  }

  // un segundo dedo con un átomo en la mano: era un pellizco. Se suelta sin enlazar nada y los dos dedos quedan para la cámara
  dejarAlPellizco(e) {
    const p = this.primero;
    if (this.arrastreEsc) { this.arrastreEsc = null; const modo = this.app.modoActivo; if (modo && modo.alSoltar) { this.rayo(p); modo.alSoltar(this.app, this.ray, e); } }
    if (this.estado && this.estado.tipo === 'mover' && this.estado.movio) this.estado.comp.dormido = true;
    this.estado = this.pendiente = this.porMostrar = this.inicio = null;
    this.guia.visible = false;
    this.app.renderer.domElement.style.cursor = '';
    this.app.toque.aPellizco(p);
  }
  abajo(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const T = this.app.toque, dedo = e.pointerType === 'touch';
    if (T.reenvia) return;
    if (dedo && T.dedos() > 1) {
      if (this.estado || this.arrastreEsc) this.dejarAlPellizco(e); else this.pendiente = this.porMostrar = this.inicio = null;
      return;
    }
    if (dedo && this.cede && this.cede()) { this.inicio = null; return; }
    if (dedo) this.primero = { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY };
    this.pendiente = null;
    if (this.app.pizarra && this.app.pizarra.activa) { this.inicio = null; return; } // con la pizarra se raya o se mueve la vista: la escena no se toca
    if (this.app.interrogar && this.app.interrogar.toma(e)) return; // el toque es de una ficha numerada
    const modo = this.app.modoActivo;
    if (!this.mundo) {
      if (modo && (modo.alTocar || modo.alPresionar)) this.inicio = { x: e.clientX, y: e.clientY };
      // escenas con objetos que se arrastran con el mouse (globo, cucharas, frascos…)
      if (modo && modo.alPresionar) {
        if (conSonido(() => this.alrededor(e, (ray) => modo.alPresionar(this.app, ray, e)), (r) => r && sonido.tocar('agarrar'))) {
          this.arrastreEsc = { id: e.pointerId };
          this.app.controls.enabled = false;
          try { this.app.renderer.domElement.setPointerCapture(e.pointerId); } catch (_) {}
          this.app.renderer.domElement.style.cursor = 'grabbing';
          e.stopImmediatePropagation();
        }
      }
      return;
    }
    this.inicio = { x: e.clientX, y: e.clientY };
    if (this.estado) return;
    const t = this.tocar(e);
    if (!t) { this.estado = null; return; }
    const m = this.mundo;
    const cam = this.app.camera;
    const normal = new THREE.Vector3(); cam.getWorldDirection(normal);
    const plano = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, t.punto);
    const tomar = () => { this.app.controls.enabled = false; try { this.app.renderer.domElement.setPointerCapture(e.pointerId); } catch (_) {} };
    const herr = this.herr;
    // la ficha se abre al soltar: si se abriera al tocar, la vista se correría con el átomo en la mano. Midiendo no se abre
    // con el dedo, medir, borrar y tocar un enlace esperan a que se levante: si se desliza o llega otro dedo, era para mover la vista
    const fijo = herr === 'medir' || herr === 'borrar' || (t.enlace && herr === 'enlazar') || (t.atomo && herr === 'mover' && m.editable === 'nada');
    if (dedo && fijo) { this.pendiente = t; return; }
    if (t.atomo && herr !== 'borrar') sonido.tocar('agarrar');
    if (t.atomo) { m.seleccionar(t.atomo); this.porMostrar = herr === 'medir' || herr === 'borrar' ? null : t.atomo; }
    if (herr === 'mover' && t.atomo && this.mundo.editable !== 'nada') {
      const c = m.compDe(t.atomo);
      this.estado = { tipo: e.shiftKey ? 'girar' : 'mover', comp: c, plano, ultimo: t.punto.clone(), x: e.clientX, y: e.clientY, movio: false };
      tomar();
    } else if (herr === 'girar' && t.atomo) {
      this.estado = { tipo: 'girar', comp: m.compDe(t.atomo), x: e.clientX, y: e.clientY, movio: false };
      tomar();
    } else if (herr === 'enlazar') {
      if (t.atomo) { this.estado = { tipo: 'enlazar', desde: t.atomo, plano, movio: false }; tomar(); }
      else if (t.enlace) { this.aplicar(t); this.estado = { tipo: 'nada' }; tomar(); }
    } else if (herr === 'borrar') {
      this.aplicar(t); this.estado = { tipo: 'nada' }; tomar();
    } else if (herr === 'medir' && t.atomo) {
      this.aplicar(t); this.estado = { tipo: 'nada' }; tomar();
    } else if (t.atomo) {
      this.estado = { tipo: 'nada' }; tomar();
    }
  }
  // lo que hace la herramienta de una sola vez sobre lo tocado: subir un enlace, quitar o medir
  aplicar(t) {
    const m = this.mundo, herr = this.herr;
    if (herr === 'enlazar' && t.enlace) {
      const r = m.enlazar(t.enlace.a, t.enlace.b);
      oirEnlace(r);
      aviso(r.msg, r.ok ? 'ok' : 'alerta');
    } else if (herr === 'borrar') {
      m.guardar();
      sonido.tocar('enlace:romper');
      if (t.atomo) { aviso(`Se quitó un átomo de ${EL[t.atomo.s].n.toLowerCase()}.`, 'info', 2200); m.quitarAtomo(t.atomo); }
      else if (t.enlace) { aviso('Se quitó el enlace.', 'info', 2200); m.quitarEnlace(t.enlace); }
      this.alSeleccionar && this.alSeleccionar(null);
    } else if (herr === 'medir' && t.atomo) {
      if (this.medidos.length >= 3 || this.medidos.includes(t.atomo)) this.limpiarMedida();
      this.medidos.push(t.atomo);
    }
  }
  // el dedo se levantó y fue un toque: recién ahora se hace lo que quedó esperando
  cumplir(t) {
    const m = this.mundo, a = t.atomo;
    if (!m || (a ? !m.atomos.includes(a) : !m.enlaces.includes(t.enlace))) return;
    if (a && this.herr !== 'borrar') { sonido.tocar('agarrar'); m.seleccionar(a); }
    if (this.herr === 'mover') { if (this.alSeleccionar) this.alSeleccionar(a); } else this.aplicar(t);
  }

  mover(e) {
    if (e.pointerType === 'touch' && this.primero && e.pointerId !== this.primero.pointerId) return; // el que tiene el átomo es el primer dedo
    if (e.pointerType === 'touch' && this.primero) { this.primero.clientX = e.clientX; this.primero.clientY = e.clientY; }
    const st = this.estado;
    const modo = this.app.modoActivo;
    if (!this.mundo && modo) {
      if (this.arrastreEsc) { this.rayo(e); modo.alArrastrar && modo.alArrastrar(this.app, this.ray, e); return; }
      if (modo.alPasar && e.pointerType === 'mouse' && !e.buttons) {
        this.rayo(e);
        const r = modo.alPasar(this.app, this.ray); // true = se puede arrastrar; un texto = ese cursor (p. ej. 'pointer')
        this.app.renderer.domElement.style.cursor = typeof r === 'string' ? r : r ? 'grab' : '';
      }
      return;
    }
    if (!st) {
      if (this.mundo && e.pointerType === 'mouse' && !e.buttons) {
        const t = this.tocar(e);
        this.app.renderer.domElement.style.cursor = t ? (this.herr === 'borrar' ? 'not-allowed' : this.herr === 'mover' ? 'grab' : 'pointer') : '';
      }
      return;
    }
    const m = this.mundo;
    if (!m) return;
    if (st.tipo === 'mover') {
      const p = this.puntoEnPlano(e, st.plano);
      if (!p) return;
      const d = p.clone().sub(st.ultimo);
      m.moverComp(st.comp, d);
      st.ultimo = p; st.movio = true;
      this.app.renderer.domElement.style.cursor = 'grabbing';
      st.candidato = m.editable ? this.buscarCandidato(st.comp) : null;
      if (st.candidato) {
        this.guia.visible = true;
        ponerLineaPuntos(this.guia, st.candidato.x.p, st.candidato.y.p, m.radio(st.candidato.x), m.radio(st.candidato.y));
      } else this.guia.visible = false;
    } else if (st.tipo === 'girar') {
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      st.x = e.clientX; st.y = e.clientY;
      const cam = this.app.camera;
      const arriba = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
      const der = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
      const q = new THREE.Quaternion().setFromAxisAngle(arriba, dx * 0.012).multiply(new THREE.Quaternion().setFromAxisAngle(der, dy * 0.012));
      m.rotarComp(st.comp, q);
      st.movio = true;
    } else if (st.tipo === 'enlazar') {
      const p = this.puntoEnPlano(e, st.plano);
      if (!p) return;
      st.movio = true;
      this.guia.visible = true;
      const t = this.tocar(e);
      const fin = t && t.atomo && t.atomo !== st.desde ? t.atomo.p : p;
      ponerLineaPuntos(this.guia, st.desde.p, fin, m.radio(st.desde), t && t.atomo ? m.radio(t.atomo) : 0);
    }
  }

  buscarCandidato(comp) {
    const m = this.mundo;
    let mejor = null, dmin = Infinity;
    for (const x of comp.atomos) {
      if (m.electrones(x).libres < 1) continue;
      for (const y of m.atomos) {
        if (y.comp === comp || m.electrones(y).libres < 1) continue;
        const d = x.p.distanceTo(y.p);
        const lim = (m.radio(x) + m.radio(y)) * 1.15 + 0.6;
        if (d < lim && d < dmin && m.puedeEnlazar(x, y).ok) { dmin = d; mejor = { x, y }; }
      }
    }
    return mejor;
  }

  arriba(e) {
    const st = this.estado;
    const modo = this.app.modoActivo;
    if (this.arrastreEsc) {
      this.arrastreEsc = null; this.app.toque.usar();
      this.app.controls.enabled = true;
      this.app.renderer.domElement.style.cursor = '';
      if (modo && modo.alSoltar) { this.rayo(e); conSonido(() => modo.alSoltar(this.app, this.ray, e), () => sonido.tocar('agarrar:soltar')); }
      this.inicio = null;
      return;
    }
    const dedo = e.pointerType === 'touch', T = this.app.toque;
    const corto = this.inicio && e.type === 'pointerup' && (dedo ? T.corto() : Math.hypot(e.clientX - this.inicio.x, e.clientY - this.inicio.y) < 5);
    const espera = this.pendiente; this.pendiente = null;
    if (espera) { this.inicio = null; if (corto) { T.usar(); this.cumplir(espera); } return; }
    if (!this.mundo && modo && modo.alTocar && corto && e.type === 'pointerup') {
      const encima = e.pointerType === 'mouse' && this.app.renderer.domElement.style.cursor !== ''; // el cursor ya decía que ahí había algo
      this.rayo(e); conSonido(() => modo.alTocar(this.app, this.ray, e), (r) => { if (r === true || encima) { oirToque(); T.usar(); } });
    }
    if (!st) {
      if (this.mundo && corto && e.type === 'pointerup') {
        const t = this.tocar(e);
        if (t) T.usar();
        if (!t) { this.mundo.seleccionar(null); this.alSeleccionar && this.alSeleccionar(null, e); }
      }
      this.inicio = null;
      return;
    }
    const m = this.mundo;
    if (st.tipo === 'mover' && st.candidato && m && e.type !== 'pointercancel') {
      const { x, y } = st.candidato;
      const r = m.enlazar(y, x);
      oirEnlace(r);
      aviso(r.msg, r.ok ? 'ok' : 'alerta');
      this.alSeleccionar && this.alSeleccionar(m.sel);
    } else if (st.tipo === 'mover' && st.movio && m) {
      st.comp.dormido = true;
      sonido.tocar('agarrar:soltar');
    } else if (st.tipo === 'enlazar' && m && e.type !== 'pointercancel') {
      const t = this.tocar(e);
      if (t && t.atomo && t.atomo !== st.desde) {
        const r = m.enlazar(st.desde, t.atomo);
        oirEnlace(r);
        if (r.msg) aviso(r.msg, r.ok ? 'ok' : 'alerta');
        this.alSeleccionar && this.alSeleccionar(m.sel);
      }
    }
    if (corto) T.usar();
    // con el dedo, la ficha se abre solo si fue un toque: al mover un átomo de un lado a otro no aparece
    const a = this.porMostrar; this.porMostrar = null;
    if (a && (corto || !dedo) && m && m.sel === a && this.alSeleccionar) this.alSeleccionar(a);
    this.guia.visible = false;
    this.estado = null;
    this.inicio = null;
    this.app.controls.enabled = true;
    try { this.app.renderer.domElement.releasePointerCapture(e.pointerId); } catch (_) {}
    this.app.renderer.domElement.style.cursor = '';
  }

  limpiarMedida() {
    this.medidos = [];
    if (this.lineaMed) { this.medGrupo.remove(this.lineaMed); this.lineaMed.geometry.dispose(); this.lineaMed = null; }
    this.etiMed.visible = false;
  }

  actualizar() {
    const md = this.medidos;
    if (!this.mundo || !md.length) { this.etiMed.visible = false; if (this.lineaMed) this.lineaMed.visible = false; return; }
    if (md.some(a => !this.mundo.atomos.includes(a))) { this.limpiarMedida(); return; }
    const pts = md.map(a => a.p.clone());
    if (!this.lineaMed) {
      this.lineaMed = new THREE.Line(new THREE.BufferGeometry(), MAT.medida);
      this.lineaMed.renderOrder = 8;
      this.medGrupo.add(this.lineaMed);
    }
    this.lineaMed.visible = pts.length > 1;
    this.lineaMed.geometry.setFromPoints(pts.length > 1 ? pts : [pts[0], pts[0]]);
    let txt = null, pos = null;
    if (md.length === 2) {
      const d = md[0].p.distanceTo(md[1].p) * 100;
      txt = `${Math.round(d)} pm`;
      pos = md[0].p.clone().lerp(md[1].p, 0.5);
    } else if (md.length === 3) {
      const v1 = md[0].p.clone().sub(md[1].p), v2 = md[2].p.clone().sub(md[1].p);
      txt = `${(THREE.MathUtils.radToDeg(v1.angleTo(v2))).toFixed(1).replace('.', ',')}°`;
      pos = md[1].p.clone();
    } else if (md.length === 1) {
      txt = 'Toque otro átomo'; pos = md[0].p.clone();
    }
    if (txt) {
      if (this.etiMed.userData.t !== txt) { cambiarTexto(this.etiMed, txt, { color: '#FFFFFF', fondo: '#E0571F', tam: 44, peso: 800, padding: 16 }); this.etiMed.userData.t = txt; }
      const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.app.camera.quaternion);
      this.etiMed.position.copy(pos).addScaledVector(up, 0.6);
      this.etiMed.visible = true;
    }
  }
}
