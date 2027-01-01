// Base de las escenas de la Fase 4: mallas que se liberan solas, letreros, pregunta de cierre y partes intercambiables
import * as THREE from 'three';
import { h, seccion, segmentado, boton } from '../../ui.js';
import { GEO, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { letrero, liberarGrupo } from '../comun.js';
import { conFondo } from '../../arte3d.js';
import { definirHitos, hito } from '../../progreso.js';
import { respuestaOculta, botonMostrar } from '../../docente.js';
import { sonido } from '../../sonido.js';

const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18, depthTest: false, orden: 20 };

export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const dec = (x, d = 1) => x.toFixed(d).replace('.', ',');

export function taller(grupo) {
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const guardar = (x) => { des.push(x); return x; };
  const malla = (geo, m, x = 0, y = 0, z = 0, padre = raiz) => { const o = conFondo(new THREE.Mesh(geo, m)); o.position.set(x, y, z); padre.add(o); return o; }; // el vidrio va en dos pasadas
  return {
    raiz,
    guardar,
    mat: (o) => guardar(new THREE.MeshStandardMaterial(o)),
    basico: (o) => guardar(new THREE.MeshBasicMaterial(o)),
    malla,
    caja: (w, alto, d, m, x, y, z, padre) => malla(guardar(new THREE.BoxGeometry(w, alto, d)), m, x, y, z, padre),
    cil: (r, alto, m, x, y, z, padre, { rb = r, abierto = false } = {}) => malla(guardar(new THREE.CylinderGeometry(r, rb, alto, 40, 1, abierto)), m, x, y, z, padre),
    toro: (R, r, m, x, y, z, padre, arco = Math.PI * 2) => malla(guardar(new THREE.TorusGeometry(R, r, 10, 48, arco)), m, x, y, z, padre),
    // las grandes, con más caras: de cerca se les notaba el borde quebrado
    bola(r, m, x, y, z, padre) { const o = malla(r >= 0.4 ? GEO.esfera : GEO.esferaB, m, x, y, z, padre); o.scale.setScalar(r); return o; },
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
  (app.cierresAqui = app.cierresAqui || []).push(...preguntas); // de ahí las toma la pregunta del Modo docente
  definirHitos(clave, preguntas.filter((p) => !p.libre).length); // libre: se pregunta, pero no cambia la cuenta de avance que la persona ya tenía
  // siempre las de la app: el «2 de 4» de la sección no cambia con un preset (D18)
  // Preset de clase (capa no destructiva): sus preguntas se agregan a las de la sección o las reemplazan, pero nunca
  // marcan hitos. app.presetCierre(clave) → { preguntas: [{ id, q, op, ok, si, no, preset: true }], modo } o null.
  const pre = app.presetCierre ? app.presetCierre(clave) : null;
  const extra = pre ? pre.preguntas : [];
  const reemplaza = !!pre && pre.modo === 'reemplazar' && extra.length > 0;
  const todas = [...preguntas, ...extra];
  const vistas = new Set();
  // las que ninguna escena pide (todas, si se agregan; las que sobran, si se reemplaza) salen con «Pregunta de la clase»
  const pendientes = () => (reemplaza ? extra.slice(preguntas.length) : extra).filter((q) => !vistas.has(q.id));
  const hechas = new Set();
  let actual = null, elegida = null, revelada = false, abrirAlPintar = false;
  if (app.anuncio.habilitarPreguntas) app.anuncio.habilitarPreguntas(); // botón «Preguntas» a la vista desde que entra la sección
  const acertar = (p) => { hechas.add(p.id); if (!p.preset && !p.libre) hito(clave, p.id); };
  function pintar() {
    const p = todas.find(x => x.id === actual);
    // modo docente: tocar solo marca la alternativa; el ✓ o ✗ sale con “Mostrar respuesta”
    const oculta = respuestaOculta(app) && !revelada;
    const bien = !oculta && elegida === p.ok;
    const activar = () => { if (actual !== p.id) { actual = p.id; elegida = null; revelada = false; } }; // una pregunta que quedó en la lista (Fase 10D) vuelve a ser la activa al tocarla
    const tocar = (i) => {
      activar(); elegida = i;
      if (oculta) { pintar(); return; }
      const nuevo = i === p.ok && !bien; if (i !== p.ok) sonido.tocar('aviso'); else if (nuevo) sonido.tocar('acierto');
      if (i === p.ok) acertar(p); pintar(); if (nuevo && p.alAcertar) p.alAcertar();
    };
    const mostrar = () => { activar(); revelada = true; if (elegida === p.ok) { sonido.tocar('acierto'); acertar(p); } pintar(); if (p.alAcertar) p.alAcertar(); };
    // lo que escribió el profesor en un preset va siempre como texto plano (nunca como HTML)
    const respuesta = () => {
      if (p.preset) {
        if (elegida === p.ok) return h('p', { class: 'preg-res ok' }, `✓ ${p.si}`);
        if (revelada) return h('p', { class: 'preg-res ok' }, 'Respuesta: ', h('b', {}, p.op[p.ok]), `. ${p.si}`);
        return h('p', { class: 'preg-res no' }, p.no);
      }
      if (elegida === p.ok) return h('p', { class: 'preg-res ok', html: `✓ ${p.si}` });
      if (revelada) return h('p', { class: 'preg-res ok', html: `Respuesta: <b>${p.op[p.ok]}</b>. ${p.si}` });
      return h('p', { class: 'preg-res no', html: `Todavía no. ${p.no}` });
    };
    const sigue = pendientes()[0];
    const contestada = (!oculta && elegida === p.ok) || revelada;
    const masClase = sigue && contestada ? h('button', { class: 'btn pre-sigue', onclick: () => { vistas.add(sigue.id); actual = sigue.id; elegida = null; revelada = false; pintar(); } }, 'Pregunta de la clase ›') : null;
    app.anuncio.pregunta(h('div', { class: 'preg' },
      h('b', {}, p.q),
      ...p.op.map((t, i) => {
        const clase = !oculta && i === p.ok && (bien || revelada) ? 'primario' : '';
        const b = p.preset ? h('button', { class: `btn ${clase}`.trim(), onclick: () => tocar(i) }, t) : boton(t, () => tocar(i), clase); // el texto de un preset nunca es HTML
        if (oculta && i === elegida) b.dataset.elegida = '';
        return b;
      }),
      oculta ? h('div', { class: 'preg-fila' }, botonMostrar(mostrar)) : elegida === null && !revelada ? null : h('div', { class: 'preg-fila' }, respuesta(), masClase)),
    { id: `${clave}/${actual}`, hecha: bien && !respuestaOculta(app), abrir: abrirAlPintar });
    abrirAlPintar = false;
  }
  // la pregunta que se cerró sin contestar vuelve a salir; la que ya se acertó, no
  const acertada = () => elegida !== null && elegida === todas.find(x => x.id === actual).ok && (revelada || !respuestaOculta(app));
  // la pregunta sin contestar sale de la lista; la contestada se queda, con su ✓
  const soltarActual = () => { if (actual && !acertada()) app.anuncio.quitarPregunta(`${clave}/${actual}`); actual = null; };
  return {
    // la pregunta sin contestar ya no corresponde, salvo con { conservar: true }: la persona la está leyendo y se queda en la lista
    decir(html, detalle = '', { conservar = false } = {}) { if (!conservar) soltarActual(); app.anuncio.guia(html, detalle); },
    // La pregunta se agrega al botón «Preguntas» y lo hace pulsar: no se abre sola (abrir: true solo si la persona pidió verla)
    preguntar(id, { abrir = false } = {}) {
      // con un preset que reemplaza, la pregunta que pide la escena (la n.º i) es la n.º i del preset; si no hay, no se pregunta
      if (reemplaza) {
        const q = extra[preguntas.findIndex((x) => x.id === id)];
        if (!q) { actual = null; return; }
        id = q.id; vistas.add(id);
      }
      if ((unaVez && hechas.has(id)) || (actual === id && (acertada() || app.anuncio.hayPregunta()))) return;
      actual = id; elegida = null; revelada = false; abrirAlPintar = abrir; pintar();
    },
    // la escena dejó de estar en el final (se repite un paso): la pregunta no se queda pegada
    ocultar() { soltarActual(); },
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
    app.letreros.solidos = null; // cada parte dice cuáles de sus piezas tapan textos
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
  const vistas = partes.length > 1 ? segmentado(partes.map(p => [p[0], p[1]]), inicial, poner) : null;
  if (vistas) vistas.dataset.vistas = ''; // la barra lo deja a la vista (barra.js)
  const selector = vistas ? seccion(titulo, vistas) : null;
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

// en un celular vertical sobra alto: la escena usa otra caja y otros lugares para sus letreros
export const esAlta = (app) => app.camera.aspect < 0.8;
// un celular acostado: hay tan poco alto que la letra, para poder leerse, ocupa mucho más de la escena
export const esBaja = (app) => app.renderer.domElement.clientHeight < 520;
// lo mismo, pero con «Leer» abierto queda una franja baja y ancha: ahí sirve el reparto ancho
export const altaLibre = (app) => esAlta(app) && !(app.libreCfg && app.libreCfg.franja);
export function porForma(app, letreros, alCambiar, alPoner = () => {}, forma = esAlta) {
  let antes = null;
  return () => {
    const alta = forma(app); if (alta === antes) return;
    const primera = antes === null; antes = alta;
    letreros.forEach(([s, ancha, vertical]) => s.position.set(...(alta ? vertical : ancha), s.position.z));
    alPoner(alta);
    if (!primera) alCambiar();
  };
}
