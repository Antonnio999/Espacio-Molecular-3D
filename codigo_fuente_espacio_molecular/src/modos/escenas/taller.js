// Base de las escenas de la Fase 4: mallas que se liberan solas, letreros, pregunta de cierre y partes intercambiables
import * as THREE from 'three';
import { h, seccion, segmentado, boton } from '../../ui.js';
import { GEO, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { letrero, liberarGrupo } from '../comun.js';
import { definirHitos, hito } from '../../progreso.js';
import { respuestaOculta, botonMostrar } from '../../docente.js';

const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, depthTest: false, orden: 20 };

export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const dec = (x, d = 1) => x.toFixed(d).replace('.', ',');

export function taller(grupo) {
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const guardar = (x) => { des.push(x); return x; };
  const malla = (geo, m, x = 0, y = 0, z = 0, padre = raiz) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); padre.add(o); return o; };
  return {
    raiz,
    guardar,
    mat: (o) => guardar(new THREE.MeshStandardMaterial(o)),
    basico: (o) => guardar(new THREE.MeshBasicMaterial(o)),
    malla,
    caja: (w, alto, d, m, x, y, z, padre) => malla(guardar(new THREE.BoxGeometry(w, alto, d)), m, x, y, z, padre),
    cil: (r, alto, m, x, y, z, padre, { rb = r, abierto = false } = {}) => malla(guardar(new THREE.CylinderGeometry(r, rb, alto, 40, 1, abierto)), m, x, y, z, padre),
    toro: (R, r, m, x, y, z, padre, arco = Math.PI * 2) => malla(guardar(new THREE.TorusGeometry(R, r, 10, 48, arco)), m, x, y, z, padre),
    bola(r, m, x, y, z, padre) { const o = malla(GEO.esferaB, m, x, y, z, padre); o.scale.setScalar(r); return o; },
    varilla(a, b, r, m, padre = raiz) { const o = new THREE.Mesh(GEO.cil, m); ponerCilindro(o, a, b, r); padre.add(o); return o; },
    cartel(t, alto, x, y, z, extra = {}, padre = raiz) {
      const s = letrero(t, alto, extra); s.position.set(x, y, z);
      s.userData.extra = extra; s.userData.texto = t; padre.add(s); return s;
    },
    escribir(s, t) {
      if (s.userData.texto === t) return;
      s.userData.texto = t;
      cambiarTexto(s, t, { ...OPT, ...s.userData.extra });
    },
    salir() { des.forEach(x => x.dispose()); des.length = 0; },
  };
}

/* ---------- pregunta de cierre: va en el cartel de arriba y, al responder bien, cuenta como avance ----------
   preguntas: [{ id, q, op: [textos], ok: índice correcto, si: explicación, no: pista }] */
// unaVez: la pregunta ya acertada no vuelve a salir, aunque la escena pase por el final otra vez
export function cierre(app, clave, preguntas, { unaVez = false } = {}) {
  definirHitos(clave, preguntas.length);
  const hechas = new Set();
  let actual = null, elegida = null, revelada = false;
  const acertar = (p) => { hechas.add(p.id); hito(clave, p.id); };
  function pintar() {
    const p = preguntas.find(x => x.id === actual);
    // modo docente: tocar solo marca la alternativa; el ✓ o ✗ sale con “Mostrar respuesta”
    const oculta = respuestaOculta(app) && !revelada;
    const bien = !oculta && elegida === p.ok;
    const tocar = (i) => {
      elegida = i;
      if (oculta) { pintar(); return; }
      const nuevo = i === p.ok && !bien; if (i === p.ok) acertar(p); pintar(); if (nuevo && p.alAcertar) p.alAcertar();
    };
    const mostrar = () => { revelada = true; if (elegida === p.ok) acertar(p); pintar(); if (p.alAcertar) p.alAcertar(); };
    const respuesta = () => {
      if (elegida === p.ok) return h('p', { class: 'preg-res ok', html: `✓ ${p.si}` });
      if (revelada) return h('p', { class: 'preg-res ok', html: `Respuesta: <b>${p.op[p.ok]}</b>. ${p.si}` });
      return h('p', { class: 'preg-res no', html: `Todavía no. ${p.no}` });
    };
    app.anuncio.pregunta(h('div', { class: 'preg' },
      h('b', {}, p.q),
      ...p.op.map((t, i) => {
        const b = boton(t, () => tocar(i), !oculta && i === p.ok && (bien || revelada) ? 'primario' : '');
        if (oculta && i === elegida) b.dataset.elegida = '';
        return b;
      }),
      oculta ? h('div', { class: 'preg-fila' }, botonMostrar(mostrar)) : elegida === null && !revelada ? null : h('div', { class: 'preg-fila' }, respuesta())),
    { id: `${clave}/${actual}`, hecha: bien && !respuestaOculta(app) });
  }
  // la pregunta que se cerró sin contestar vuelve a salir; la que ya se acertó, no
  const acertada = () => elegida !== null && elegida === preguntas.find(x => x.id === actual).ok && (revelada || !respuestaOculta(app));
  return {
    decir(html, detalle = '') { actual = null; app.anuncio.quitarPregunta(); app.anuncio.guia(html, detalle); },
    preguntar(id) { if ((unaVez && hechas.has(id)) || (actual === id && (acertada() || app.anuncio.hayPregunta()))) return; actual = id; elegida = null; revelada = false; pintar(); },
    // la escena dejó de estar en el final (se repite un paso): la pregunta no se queda pegada
    ocultar() { actual = null; app.anuncio.quitarPregunta(); },
    quitar() { actual = null; app.anuncio.quitar(); },
  };
}

/* ---------- escena con varias partes: un selector abajo y cada parte arma su propio montaje ----------
   partes: [[id, nombre, armar(taller, caja) → { actualizar, caja, dir, salir, alTocar… }]] */
export function conPartes(app, grupo, partes, { titulo = 'Experimento', antes = [], despues = [], inicial = partes[0][0] } = {}) {
  const zona = h('div', { class: 'par-extra' });
  let act = null, sub = null, tl = null;
  function quitar() {
    if (!act) return;
    if (act.salir) act.salir();
    liberarGrupo(app, sub); tl.salir(); act = null;
  }
  function encuadrar() { if (act) app.encuadrarLibre(act.caja ? act.caja() : new THREE.Box3().setFromObject(sub), act.dir || v3(0, 0.15, 1)); }
  function poner(id) {
    quitar();
    sub = new THREE.Group(); grupo.add(sub); tl = taller(sub);
    zona.innerHTML = '';
    act = partes.find(p => p[0] === id)[2](tl, zona);
    requestAnimationFrame(encuadrar);
  }
  const selector = partes.length > 1 ? seccion(titulo, segmentado(partes.map(p => [p[0], p[1]]), inicial, poner)) : null;
  app.panel.append(...antes, ...(selector ? [selector] : []), zona, ...despues);
  poner(inicial);
  const reenviar = (n) => (...a) => (act && act[n] ? act[n](...a) : false);
  return {
    actualizar(dt, t) { if (act && act.actualizar) act.actualizar(dt, t); },
    alTocar: reenviar('alTocar'), alPasar: reenviar('alPasar'), alPresionar: reenviar('alPresionar'),
    alArrastrar: reenviar('alArrastrar'), alSoltar: reenviar('alSoltar'),
    caja() { return act && act.caja ? act.caja() : new THREE.Box3().setFromObject(grupo); },
    salir: quitar,
  };
}

// caja que envuelve un rectángulo del escenario (para encuadrar sin que los letreros la agranden)
export const cajaDe = (x0, y0, x1, y1, z = 1) => new THREE.Box3(v3(x0, y0, -z), v3(x1, y1, z));
