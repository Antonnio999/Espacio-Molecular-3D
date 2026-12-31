// Tema 4 · Enlace químico
import * as THREE from 'three';
import { crearChoques } from '../choques3d_calc.js';
import { h, alAncho, aviso, seccion, interruptor, boton, num, junto, formulaHTML, cargaTexto, panelDerecho, carrusel, reproductor, menuCapas, botonAccion, controlesPantalla, menosMovimiento, IC } from '../ui.js';
import { leer, escribir } from '../almacen.js';
import { EL, esMetal, esNoble, valencia, tipoEnlace, regla, contar, formulaTexto, nombreDe, mcm, radioIon, colorDe, infoMol } from '../quimica.js';
import { GEO, matColor, spriteTexto, flecha, ponerFlecha, colorPar } from '../graficos.js';
import { tramo, seguidorDeGiro } from '../enlace_geom.js';
import { EJ_VARIOS } from '../enlace_ejemplos.js';
import { CATEGORIAS, deSeccion, frases, totales } from '../enlace_formacion.js';
import { Mundo, matFuerza } from '../mundo.js';
import { mostrarFichaMundo } from '../fichas.js';
import { paletaElementos } from '../panel_lab.js';
import { redIonica, redDiamante, redGrafito, redMetal } from '../redes.js';
import { reiniciarUI, liberarGrupo, texto, lista, rnd, cajaMinima, reenviarEscena, miniAtomos } from './comun.js';
import { planCompuesto, ordenConstruccion } from '../compuestos.js';
import { formacion } from './formacion.js';
import { octeto } from './octeto.js';
import { escenaCompuestos } from './escenas/compuestos.js';
import { escenaMetalico, crearMartillo, MAZO } from './escenas/metalico.js';
import { crearEstudio } from './escenas/estudio.js';
import { sonido } from '../sonido.js';

let sub = null, mundo = null, grupo = null, estudio = null, est = {}, cola = [], appRef = null, pausa = 0.45;

/* ---------- animación de formación: acercar y enlazar ---------- */
const T_ELECTRON = 2.5, PAUSA_ION = 0.8; // segundos: viaje del electrón y pausa para ver los dos iones
// Al aparecer un par de iones se ve la atracción: un momento quietos, se juntan (T_ATRAE) y las flechas siguen un poco más (SIGUE)
const T_ATRAE = 1.1, QUIETOS = 0.45, SIGUE = 0.9;
// ¿este par se une pasando electrones? Mientras son átomos neutros no hay iones: tampoco atracción que dibujar
const pasaElectron = (a, b) => esMetal(a.s) !== esMetal(b.s) && !esNoble(a.s) && !esNoble(b.s);
function encolar(pasos) { cola.push(...pasos); }
/* ---------- el átomo que llega se desliza a su lugar (sin saltos de orientación) ----------
   mundo.enlazar() ubica de golpe al ligando en el hueco libre del átomo central: si ese hueco queda de otro lado, el enlace
   «giraba de un cuadro al siguiente». Ahora se guarda dónde estaba y dónde queda, y entre medio se mueve con suavidad. */
const T_DESLIZ = 0.6; // segundos
let desliz = [];
const _qs = new THREE.Quaternion();
const seg = seguidorDeGiro(); // mayor giro del eje entre dos cuadros de pantalla (lo lee la prueba con app.extra.enlace)
function actDesliz(dt) {
  if (!desliz.length) return;
  desliz = desliz.filter((d) => {
    d.t += dt;
    const k = Math.min(1, d.t / (d.dur || T_DESLIZ)), s = k * k * (3 - 2 * k);
    if (d.rig) _qs.identity().slerp(d.rig.q, s);
    d.atomos.forEach((a, i) => {
      if (!mundo || !mundo.atomos.includes(a)) return;
      // un giro de la molécula entera se interpola como giro (no como línea recta entre dos puntos, que la encogería a mitad de camino)
      if (d.rig) a.p.copy(d.ini[i]).sub(d.rig.cen).applyQuaternion(_qs).add(d.rig.cen);
      else a.p.lerpVectors(d.ini[i], d.fin[i], s);
      a.dom = null;
    });
    if (k >= 1 && mundo && mundo.atomos.includes(d.atomos[0])) mundo.compDe(d.atomos[0]).dormido = false; // ya llegó: se reacomoda desde ahí
    return k < 1;
  });
}
let remate = 0; // segundos que faltan para el acorde de «molécula completa»
function oirEnlace(r) {
  if (!r.ok || silencio) return;
  sonido.tocar(r.enlace.t === 'ion' ? 'enlace:ion' : 'enlace', { n: r.enlace.o || 1 });
  if (sub !== 'prediccion' && !cola.some((q, i) => i && q.tipo === 'enlazar')) remate = 0.45;
}
function procesarCola(dt) {
  if (remate > 0) { remate -= dt; if (remate <= 0 && !silencio) sonido.tocar('enlace:completa'); }
  actDesliz(dt);
  campos.filter((c) => c.resta != null).forEach((c) => { c.resta -= dt; if (c.resta <= 0) quitarCampos(c.a, c.b); });
  if (!cola.length || !mundo) return;
  const p = cola[0];
  p.t = (p.t || 0) + dt;
  if (p.tipo === 'acercar') {
    if (!p.ini) { p.ini = p.a.p.clone(); const d = p.a.p.clone().sub(p.b.p).normalize(); p.fin = p.b.p.clone().addScaledVector(d, p.dist); p.campo = pasaElectron(p.a, p.b) ? null : crearCampo(p.a, p.b); }
    const k = Math.min(1, p.t / p.dur);
    const f = k < 0.8 ? Math.pow(k / 0.8, 2.3) : 1 + 0.06 * Math.sin(Math.PI * (k - 0.8) / 0.2) * (1 - (k - 0.8) / 0.2);
    p.a.p.lerpVectors(p.ini, p.fin, f);
    actCampo(p.campo, k);
    if (k >= 1) cola.shift();
  } else if (p.tipo === 'enlazar') {
    // en el enlace iónico se ve viajar el electrón desde el metal hacia el no metal
    if (!p.volado && pasaElectron(p.a, p.b)) {
      const [m, nm] = esMetal(p.a.s) ? [p.a, p.b] : [p.b, p.a];
      p.volado = true; p.enVuelo = p.n || 1; p.m = m; p.nm = nm;
      if (!silencio) sonido.tocar('foton:electron');
      if (est.frases) { m.enViaje = true; m.haciaDonde = nm; } // los que van volando ya no se dibujan en el metal
      for (let i = 0; i < (p.n || 1); i++) volarElectron(m.p, nm.p, mundo.radio(m), mundo.radio(nm), () => { p.enVuelo--; }, p.vuelo || T_ELECTRON, est.frases ? (i ? '' : p.n > 1 ? `${p.n} e⁻` : 'e⁻') : `e⁻ pasa al ${EL[nm.s].n.toLowerCase()}`, i * 0.45);
      return;
    }
    if (p.enVuelo) return;
    // llegó el electrón: se ven los dos iones un momento y recién entonces se atraen
    if (p.volado) {
      if (!p.quieto) {
        p.quieto = 1e-6;
        p.sueltos = !p.a.enl.some((e) => e.a === p.b || e.b === p.b); // ya unidos: el enlace trae su propia nube
        cargar(p, 1); if (!mundo.ver.simbolos) marcarIones(p.m, p.nm); // con los símbolos a la vista, la carga va en cada átomo
      }
      p.quieto += dt;
      const dura = Math.min(p.sueltos ? T_ATRAE : PAUSA_ION, (p.vuelo || T_ELECTRON) / 2);
      if (p.sueltos && !p.campo && p.quieto > QUIETOS * dura) p.campo = crearCampo(p.m, p.nm, true); // primero se ven los iones; después, que se atraen
      if (p.campo && p.colocar !== false && !p.b.enl.length && p.quieto > QUIETOS * dura) juntarIones(p, (p.quieto / dura - QUIETOS) / (1 - QUIETOS));
      if (p.quieto < dura) return;
      quitarIones(); cargar(p, -1); // desde aquí la carga la pone el enlace
    }
    const mueve = p.colocar !== false && mundo.compDe(p.a) !== mundo.compDe(p.b) ? mundo.compDe(p.b).atomos.slice() : null;
    const antes = mueve ? mueve.map((x) => x.p.clone()) : null;
    const r = mundo.enlazar(p.a, p.b, { guardar: false, colocar: p.colocar !== false, efecto: !p.volado });
    for (let i = 1; i < (p.n || 1) && r.ok; i++) mundo.enlazar(p.a, p.b, { guardar: false, efecto: false }); // el Mg cede sus 2 electrones juntos
    if (mueve && r.ok) {
      const despues = mueve.map((x) => x.p.clone());
      if (mueve.some((x, i) => x.p.distanceTo(antes[i]) > 0.02)) { mueve.forEach((x, i) => x.p.copy(antes[i])); desliz.push({ atomos: mueve, ini: antes, fin: despues, t: 0 }); mundo.compDe(p.a).dormido = true; }
    }
    // otro enlace entre medio (p. ej. el segundo del doble) despierta el reacomodo: si algo sigue deslizándose, se vuelve a dormir
    desliz.forEach((d) => { if (mundo.atomos.includes(d.atomos[0])) mundo.compDe(d.atomos[0]).dormido = true; });
    if (p.volado && p.campo) { p.campo.resta = SIGUE; p.campo.nube.visible = false; } // la nube del enlace recién hecho la reemplaza
    else quitarCampos(p.a, p.b);
    oirEnlace(r);
    if (r.msg && p.avisar !== false && !silencio && !est.frases) aviso(r.msg, r.ok ? 'ok' : 'alerta', 3200);
    cola.shift();
    if (cola.length && cola[0].tipo !== 'esperar') cola.unshift({ tipo: 'esperar', dur: pausa });
  } else if (p.tipo === 'esperar') {
    if (p.t >= p.dur) cola.shift();
  } else if (p.tipo === 'fn') { if (silencio && p.visual) omitida = p.f; else p.f(); cola.shift(); }
}

// el electrón ya pasó: el metal y el no metal se dibujan como iones (tamaño, electrones y carga) mientras se forma el enlace
function cargar(p, d) { d *= p.n || 1; p.m.enViaje = false; p.m.qx += d; p.nm.qx -= d; p.m.dom = p.nm.dom = null; mundo.sucio = true; }
// los dos iones se acercan por la línea que los une (k de 0 a 1); el lugar final lo pone después mundo.enlazar()
function juntarIones(p, k) {
  if (!p.cerca) { const d = p.b.p.clone().sub(p.a.p); p.cerca = { de: d.length(), a: Math.min(d.length(), est.frases ? mundo._largoIon(p.a, p.b) : (mundo.radio(p.a) + mundo.radio(p.b)) * 1.12), u: d.normalize() }; }
  const s = Math.min(1, Math.max(0, k)) ** 2;
  p.b.p.copy(p.a.p).addScaledVector(p.cerca.u, p.cerca.de + (p.cerca.a - p.cerca.de) * s); p.b.dom = null;
  ponerIones();
}

/* ---------- la animación de formación como “película” ----------
   El reproductor pide un instante y la cola se avanza hasta él en pasos fijos de 1/60 s (siempre igual), así se puede
   pausar, repetir, saltar de paso y cambiar la velocidad. Para retroceder se vuelve a armar desde el principio. */
const H = 1 / 60;
let silencio = false, omitida = null; // omitida: el encuadre final que se saltó al ir directo a un paso; se hace al llegar
function avanzarSim(dt) {
  actVuelos(dt);
  procesarCola(dt);
  if (silencio && mundo) { mundo.actualizar(dt); campos.forEach(posCampo); }
}
function rearmar() {
  const P = est.pel;
  silencio = true; P.armar(); silencio = false; omitida = null; remate = 0;
  P.simT = 0; P.roto = false; seg.cortar(); // volver a empezar no cuenta como un salto
  if (P.cerca || P.etapa) { P.cerca = false; P.etapa = 0; appRef.cambiarEncuadre(P.etapas[0].caja); } // la cámara había cambiado de encuadre en el camino
}
const FRENTE = new THREE.Vector3(0.1, 0.25, 1);
const DE_FRENTE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(FRENTE, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
const comoda = (caja) => cajaMinima(caja.clone().expandByScalar(-0.15), 3.2, 2.6); // mundo.caja() ya trae 0,4 de aire
// prepara la película de lo que arme `armar` (devuelve false si no hay nada que animar)
function pelicula(armar) {
  // ensayo en silencio para saber cuánto dura y cuándo empieza cada paso
  silencio = true;
  const ok = armar() !== false;
  let t = 0, tAcercar = null, tEnlazar = null, tDesliz = null;
  // si todos sus enlaces se forman pasando electrones, se cuentan aparte la transferencia, los iones y la atracción
  const uniones = cola.filter((p) => p.tipo === 'enlazar'), electron = uniones.reduce((k, p) => k + (pasaElectron(p.a, p.b) ? p.n || 1 : 0), 0);
  const solo = uniones.every((p) => pasaElectron(p.a, p.b)), mixta = !!est.frases && electron > 0 && !solo, ionica = electron > 0 && (mixta || solo); // mixta: NaOH, con un par compartido y un electrón que pasa
  let tPasa = null, conIones = null, tIones = null, tAtraen = null, tUnen = null; // con varios electrones manda el último: ahí ya están todos los iones
  const alto = new THREE.Vector3(0, 1, 0), vistas = []; // qué se recorre y cuándo, para que nada salga de la vista
  const medir = () => { const caja = mundo.caja(); vuelos.forEach((v) => caja.expandByPoint(v.m.position.clone().add(alto))); campos.forEach((c) => { if (c.ion) caja.expandByPoint(c.t.position); }); vistas.push({ t, caja }); };
  const entre = (a, b = Infinity) => comoda(vistas.filter((v) => v.t >= a - 1e-6 && v.t <= b + 1e-6).reduce((c, v) => c.union(v.caja), new THREE.Box3()));
  if (ok) medir();
  // la película se encuadra en dos etapas: hasta que algo se desliza a su lugar final, y todo el recorrido. En NaCl los átomos se
  // acercan de lado y al final uno queda sobre el otro: guardar ese alto desde el principio dejaba chico el modelo
  for (let n = 1; ok && (cola.length || vuelos.length || desliz.length) && t < 90; n++) {
    const p = cola[0];
    let nuevo = false; // cambió la etapa: se mide justo ahí
    if (tDesliz === null && desliz.length) { tDesliz = t; nuevo = true; }
    if (ionica && p) {
      if (p.tipo === 'acercar') tPasa = null; else if (p.tipo === 'enlazar' && tPasa === null) { tPasa = t; nuevo = true; }
      if (p.quieto && p !== conIones) { conIones = p; tIones = t; tAtraen = tUnen = null; }
      if (p.cerca && tAtraen === null) tAtraen = t;
      if (conIones && p !== conIones && tUnen === null && desliz.length) { tUnen = t; nuevo = true; }
    }
    if (nuevo || n % 10 === 0) medir();
    if (cola[0]) { if (tAcercar === null && cola[0].tipo === 'acercar') tAcercar = t; if (tEnlazar === null && cola[0].tipo === 'enlazar') tEnlazar = t; }
    avanzarSim(H); t += H;
  }
  silencio = false; omitida = null;
  est.rep.hidden = !ok;
  if (!ok) { est.pel = null; return false; }
  const d1 = Math.max(0.3, tAcercar ?? Math.min(0.8, tEnlazar ?? 0.8)), d2 = Math.max(0.3, ((mixta ? tPasa : tEnlazar) ?? d1 + 0.8) - d1);
  let etapas = [{ t: 0, caja: entre(0) }];
  if (ionica) etapas = [{ t: 0, caja: entre(0, tPasa) }, { t: tPasa, caja: entre(tPasa, tUnen ?? Infinity) }, ...(tUnen === null ? [] : [{ t: tUnen, caja: entre(tUnen) }])];
  else if (tDesliz !== null) {
    const a = entre(0, tDesliz), todo = etapas[0].caja, mide = (c) => c.max.y - c.min.y;
    if (mide(a) < 0.8 * mide(todo)) etapas = [{ t: 0, caja: a }, { t: tDesliz, caja: todo }];
  }
  est.pel = { armar, simT: 0, etapas, etapa: 0, cerca: false };
  rearmar();
  const pasos = [{ t: 'Átomos separados', dur: d1 }, { t: mixta ? 'Comparten un par' : 'Se acercan', dur: d2 }], hasta = Math.max(0.3, t - d1 - d2);
  if (ionica && tIones !== null) {
    const d3 = Math.max(0.3, tIones - d1 - d2), d4 = Math.max(0.3, (tAtraen ?? tIones + QUIETOS * PAUSA_ION) - d1 - d2 - d3);
    pasos.push({ t: electron > 1 ? 'Se transfieren electrones' : 'Se transfiere el electrón', dur: d3 }, { t: 'Iones formados', dur: d4 }, { t: 'Se atraen', dur: Math.max(0.3, hasta - d3 - d4) });
  } else pasos.push({ t: 'Quedan unidos', dur: hasta });
  est.rep.configurar(pasos);
  appRef.encuadrarLibre(etapas[0].caja, FRENTE);
  est.rep.reproducir();
  return true;
}
function actPelicula(dt) {
  const P = est.pel;
  if (!P || !est.rep) return;
  const e = est.rep.actualizar(dt);
  if (P.roto) { if (!e.andando) return; rearmar(); }
  if (e.t < P.simT - H) rearmar();
  silencio = e.t - P.simT > 0.3; // salto de paso: se llega sin mostrar los mensajes intermedios
  if (silencio) seg.cortar();
  while (P.simT + H <= e.t + 1e-6) { avanzarSim(H); P.simT += H; }
  silencio = false;
  let k = P.etapa;
  while (k + 1 < P.etapas.length && P.simT >= P.etapas[k + 1].t) k++;
  if (k !== P.etapa) { P.etapa = k; if (!P.cerca) appRef.cambiarEncuadre(P.etapas[k].caja); }
  if (omitida) { const f = omitida; omitida = null; f(); }
  contar3D(e);
  if (e.fin) for (let g = 0; g < 600 && (cola.length || vuelos.length || desliz.length); g++) avanzarSim(H);
}
function quitarPelicula() { est.pel = null; if (est.rep) { est.rep.pausar(); est.rep.hidden = true; } }

// carrusel + reproductor + Capas en una sola fila
const CAPAS_ENLACE = (extra = []) => [
  { id: 'rotulos', t: 'Tipo de cada enlace', v: true, alCambiar: (v) => mundo.setVer('rotulos', v) },
  { id: 'fuerza', t: 'Fuerza de atracción', v: true, alCambiar: (v) => mundo.setVer('fuerza', v) },
  ...extra,
];
function filaEnlace(app, { items, valor, alElegir, etiqueta, vacio, capas }) {
  const car = carrusel(app, { items, valor, alCambiar: alElegir, etiqueta, vacio, unidad: 'ejemplos' });
  est.rep = reproductor({ accion: { texto: 'Animar' } });
  const d = controlesPantalla(app, car, est.rep, menuCapas(app, capas));
  d.classList.add('una-fila');
  return car;
}
// miniatura de un ejemplo: una bolita por cada símbolo
/* ---------- campo de atracción: mientras se acercan dos átomos que van a compartir electrones, o entre dos iones ya formados ---------- */
let campos = [];
function crearCampo(a, b, ion = false) {
  const g = new THREE.Group();
  const nube = new THREE.Mesh(GEO.esfera, matFuerza(ion ? '#F07A2E' : '#18B4D8')); nube.renderOrder = 3;
  const f1 = flecha('#1F9E4D', 0.05), f2 = flecha('#1F9E4D', 0.05);
  const t = spriteTexto(ion ? 'atracción entre iones (+ y −)' : 'atracción', 0.3, { color: '#1F7A45', fondo: 'rgba(236,250,241,0.95)', borde: '#8FD0A8', tam: 40, peso: 900, padding: 12, depthTest: false, orden: 20 });
  t.userData.ocluible = true;
  g.add(nube, f1, f2, t); grupo.add(g);
  const c = { a, b, g, nube, f1, f2, t, k: 0, ion };
  campos.push(c);
  return c;
}
function actCampo(c, k) { if (c) c.k = k; }
function posCampo(c) {
  const pa = c.a.p, pb = c.b.p;
  const d = pb.clone().sub(pa); const L = d.length() || 1e-6; d.multiplyScalar(1 / L);
  const ra = mundo.radio(c.a), rb = mundo.radio(c.b);
  const cerca = THREE.MathUtils.clamp(1 - (L - ra - rb) / 4, 0.1, 1);
  c.nube.position.copy(pa).lerp(pb, 0.5);
  c.nube.material.uniforms.e1.value.set(pa.x, pa.y, pa.z, ra); c.nube.material.uniforms.e2.value.set(pb.x, pb.y, pb.z, rb);
  c.nube.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d);
  c.nube.scale.set(L * 0.5, 0.18 + 0.22 * cerca, 0.18 + 0.22 * cerca);
  c.nube.material.uniforms.a.value = 0.12 + 0.5 * cerca;
  // las flechas salen de la superficie de cada átomo (no de su centro) y no se cruzan entre sí ni entran en el otro
  const [s0, s1] = tramo(pa.toArray(), pb.toArray(), ra, rb, 0);
  const hueco = Math.hypot(s1[0] - s0[0], s1[1] - s0[1], s1[2] - s0[2]);
  const lf = Math.min(0.45 + 0.75 * cerca, hueco * 0.4);
  const ver = hueco > 0.18;
  c.f1.visible = c.f2.visible = ver;
  if (ver) {
    const i0 = new THREE.Vector3(...s0).addScaledVector(d, 0.04), i1 = new THREE.Vector3(...s1).addScaledVector(d, -0.04);
    ponerFlecha(c.f1, i0, i0.clone().addScaledVector(d, lf));
    ponerFlecha(c.f2, i1, i1.clone().addScaledVector(d, -lf));
  }
  if (c.ion) {
    // bajo los dos iones (arriba van sus rótulos); si están uno sobre otro, bajo el de abajo
    const bajo = pa.y < pb.y ? pa : pb, v = Math.abs(d.y);
    c.t.position.copy(c.nube.position).lerp(bajo, v); c.t.position.y = Math.min(pa.y - ra, pb.y - rb) - 0.5;
  } else {
    // arriba del tramo; si los átomos están uno sobre otro, al costado de afuera (arriba caía encima del átomo)
    const l = Math.hypot(d.x, d.y) || 1, lado = Math.abs(d.y) / l, cx = mundo.atomos.reduce((s, a) => s + a.p.x, 0) / mundo.atomos.length;
    const nx = -d.y / l, s = Math.abs(d.x) / l > 0.35 ? Math.sign(d.x) : Math.sign(nx) * (c.nube.position.x < cx - 0.05 ? -1 : 1);
    c.t.position.copy(c.nube.position).add(new THREE.Vector3(nx * s, d.x / l * s, 0).multiplyScalar(0.75 + 0.2 * (1 - cerca) + 0.4 * lado));
  }
}
// para las pruebas: qué atracciones se están dibujando y si es entre iones
const verCampos = () => campos.map((c) => ({ visible: c.f1.visible, hueco: c.k, iones: c.ion, par: [c.a.s, c.b.s], cruza: pasaElectron(c.a, c.b), nube: c.nube.visible }));
function quitarCampos(a, b) {
  campos = campos.filter(c => {
    if (a && !((c.a === a && c.b === b) || (c.a === b && c.b === a))) return true;
    if (c.g.parent) c.g.parent.remove(c.g);
    c.nube.material.dispose(); c.t.material.dispose();
    return false;
  });
}

/* ---------- metal con metal: iones positivos rodeados por un mar de electrones ---------- */
let mar = null;
const ALEACIONES = {
  'Cu|Zn': 'Latón: llaves, bisagras e instrumentos de viento como la trompeta.',
  'Cu|Sn': 'Bronce: estatuas, medallas y campanas.',
  'Au|Cu': 'Oro de joyería (oro de 18 quilates): el cobre lo hace más duro.',
  'Ag|Cu': 'Plata de ley (925): joyas y cubiertos.',
  'Ag|Au': 'Oro blanco y joyas antiguas como el electro.',
  'Fe|Zn': 'Hierro y zinc: el acero galvanizado (techos y clavos) lleva una <b>capa</b> de zinc que protege al hierro; no es una aleación.',
};
function construirMetal(a, b) {
  quitarMar();
  mundo.limpiar();
  const g = new THREE.Group(); grupo.add(g);
  const nx = 4, ny = 2, nz = 2, paso = 2.5;
  let ne = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    const s = (i + j + k) % 2 === 0 ? a : b;
    const q = valencia(s) || 1; ne += q;
    mundo.agregarAtomo(s, new THREE.Vector3((i - (nx - 1) / 2) * paso, (j - (ny - 1) / 2) * paso, (k - (nz - 1) / 2) * paso), { qx: q, fijo: true });
  }
  const caja = new THREE.Vector3(nx * paso / 2, ny * paso / 2, nz * paso / 2);
  const brillo = new THREE.Mesh(new THREE.BoxGeometry(caja.x * 2, caja.y * 2, caja.z * 2), new THREE.MeshBasicMaterial({ color: '#2B6FE0', transparent: true, opacity: 0.07, depthWrite: false }));
  const n = Math.min(90, ne); // uno por cada carga positiva: el trozo completo es neutro
  const inst = new THREE.InstancedMesh(GEO.esferaB, matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.7 }), n);
  const el = []; for (let i = 0; i < n; i++) el.push({ p: new THREE.Vector3(rnd(-1, 1) * caja.x, rnd(-1, 1) * caja.y, rnd(-1, 1) * caja.z), v: new THREE.Vector3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(2) });
  const t = spriteTexto(a === b ? `Enlace metálico: ${EL[a].n.toLowerCase()} sólido` : [a, b].sort().join('|') === 'Fe|Zn' ? 'Enlace metálico: hierro y zinc' : 'Enlace metálico: aleación', 0.5, { color: '#7A5A00', fondo: 'rgba(255,248,225,0.96)', borde: '#E0C060', tam: 46, peso: 900, padding: 16, depthTest: false, orden: 20 });
  t.position.set(0, caja.y + 1.4, 0);
  const t2 = spriteTexto('iones positivos en un mar de electrones (azul)', 0.36, { color: '#1E5AA8', contorno: '#FFFFFF', tam: 42, peso: 800, depthTest: false, orden: 20 });
  t2.position.set(0, -caja.y - 1.1, 0);
  g.add(brillo, inst, t, t2);
  // los electrones pasan entre los iones, sin atravesarlos
  const cuerpos = [...el.map((e) => ({ ...e, m: 1, bolas: [[0, 0, 0, 0.11]] })), ...mundo.atomos.map((a) => ({ p: a.p, v: { x: 0, y: 0, z: 0 }, fijo: true, bolas: [[0, 0, 0, mundo.radio(a) + 0.03]] }))];
  const borde = caja.clone().addScalar(0.11), choques = crearChoques({ cuerpos, min: borde.clone().negate(), max: borde }); choques.acomodar();
  mar = { g, inst, el, caja, brillo, choques };
}
function actMar(dt) {
  if (!mar) return;
  mar.choques.avanzar(dt, (h) => { for (const { v } of mar.el) { v.x += rnd(-1, 1) * h * 6; v.y += rnd(-1, 1) * h * 6; v.z += rnd(-1, 1) * h * 6; v.clampLength(0, 2.6); } });
  mar.el.forEach((e, i) => {
    _m.compose(e.p, _q, _sv.setScalar(0.11)); mar.inst.setMatrixAt(i, _m);
  });
  mar.inst.instanceMatrix.needsUpdate = true;
}
function quitarMar() {
  if (!mar) return;
  if (mar.g.parent) mar.g.parent.remove(mar.g);
  mar.brillo.geometry.dispose(); mar.brillo.material.dispose(); mar.inst.dispose();
  mar.g.children.forEach(o => { if (o.isSprite) o.material.dispose(); });
  mar = null;
}
const vidaHTML = (formula) => { const m = formula ? infoMol(formula) : null; return m ? `<p class="vida"><b>En la vida real:</b> ${m.v}</p>` : ''; };

/* ---------- electrones que viajan (enlace iónico y formación de iones) ---------- */
let vuelos = [], iones = [];
function quitarObjeto(o) { if (!o) return; if (o.parent) o.parent.remove(o); o.material.dispose(); }
function quitarVuelo(v) { quitarObjeto(v.m); quitarObjeto(v.rot); v.estela.forEach(quitarObjeto); }
function limpiarVuelos() { vuelos.forEach(quitarVuelo); vuelos = []; quitarIones(); }
const OPT_ION = { color: '#7A4B00', fondo: 'rgba(255,248,230,0.97)', borde: '#E9C46A', tam: 46, peso: 900, padding: 14, depthTest: false, orden: 22 };
// rótulos “Na⁺” y “Cl⁻” sobre los dos átomos, con la carga que les queda al recibir este electrón
function marcarIones(m, nm) {
  quitarIones();
  const carga = (a) => a.enl.reduce((q, e) => q + (e.t === 'ion' ? e.o : 0), 0) + 1;
  [[m, carga(m)], [nm, -carga(nm)]].forEach(([a, q]) => {
    const s = spriteTexto(`${a.s}${cargaTexto(q)}`, 0.55, OPT_ION);
    s.userData.prio = true; s.userData.atomo = a;
    grupo.add(s); iones.push(s);
  });
  ponerIones();
}
function ponerIones() { iones.forEach((s) => { const a = s.userData.atomo; s.position.copy(a.p); s.position.y += mundo.radio(a) + 0.55; }); }
function quitarIones() { iones.forEach(quitarObjeto); iones = []; }
const MAT_E = () => new THREE.MeshStandardMaterial({ color: '#FFC83D', emissive: '#FFB000', emissiveIntensity: 1.1, roughness: 0.3 });
// el electrón viaja en arco, deja una estela y lleva escrito adónde va
function volarElectron(desde, hasta, rDesde = 0.5, rHasta = 0.5, fin = null, dur = T_ELECTRON, destino = 'e⁻', espera = 0) {
  const m = new THREE.Mesh(GEO.esferaB, MAT_E()); m.scale.setScalar(0.17);
  const rot = destino ? spriteTexto(destino, 0.46, OPT_ION) : null; if (rot) rot.userData.prio = true;
  const estela = Array.from({ length: 9 }, (_, i) => {
    const p = new THREE.Mesh(GEO.esferaB, new THREE.MeshBasicMaterial({ color: '#FFB000', transparent: true, opacity: 0.6 - i * 0.06, depthWrite: false }));
    p.scale.setScalar(0.14 - i * 0.01); grupo.add(p);
    return p;
  });
  const d = hasta.clone().sub(desde); const L = d.length() || 1; d.normalize();
  const ini = desde.clone().addScaledVector(d, rDesde * 0.9), finP = hasta.clone().addScaledVector(d, -rHasta * 0.9);
  const altura = Math.max(0.6, L * 0.35);
  grupo.add(m); if (rot) grupo.add(rot);
  const v = { m, rot, estela, ini, finP, altura, t: -espera, dur, fin };
  ponerVuelo(v, 0); vuelos.push(v);
}
// dónde va el electrón en la fracción k del viaje
function puntoVuelo(v, k, p) {
  const s = k * k * (3 - 2 * k);
  p.lerpVectors(v.ini, v.finP, s); p.y += Math.sin(Math.PI * s) * v.altura;
  return p;
}
function ponerVuelo(v, k) {
  puntoVuelo(v, k, v.m.position);
  if (v.rot) { // su texto va por encima de los átomos: al partir y al llegar quedaba escrito sobre la esfera más grande
    let techo = -Infinity; if (mundo) for (const a of mundo.atomos) techo = Math.max(techo, a.p.y + mundo.radio(a));
    v.rot.position.copy(v.m.position); v.rot.position.y = Math.max(v.m.position.y + 0.6, techo + 0.42);
  }
  v.estela.forEach((p, i) => puntoVuelo(v, Math.max(0, k - (i + 1) * 0.028), p.position));
}
function actVuelos(dt) {
  vuelos = vuelos.filter(v => {
    v.t += dt;
    const k = Math.min(1, Math.max(0, v.t / v.dur));
    ponerVuelo(v, k);
    if (k >= 1) { quitarVuelo(v); if (v.fin) v.fin(); return false; }
    return true;
  });
}

/* ---------- estructura de Lewis (dibujo plano de lo que hay en el espacio) ---------- */
function lewisSVG() {
  if (!mundo || !mundo.atomos.length || !appRef) return '';
  if (mundo.sucio) mundo._recomponer();
  // dibujo plano: cada átomo reparte a sus vecinos alrededor (como se dibuja en el cuaderno)
  const P = new Map();
  const vecinos = (a) => a.enl.map(e => e.a === a ? e.b : e.a);
  let offX = 0;
  for (const c of mundo.comps) {
    const raiz = c.atomos.slice().sort((x, y) => vecinos(y).length - vecinos(x).length || (x.s === 'H') - (y.s === 'H'))[0];
    const loc = new Map([[raiz, { x: 0, y: 0, ang: null }]]);
    const cola2 = [raiz];
    while (cola2.length) {
      const u = cola2.shift(), pu = loc.get(u);
      const hijos = vecinos(u).filter(v => !loc.has(v));
      const huecos = hijos.length + (pu.ang === null ? 0 : 1);
      hijos.forEach((v, k) => {
        const ang = pu.ang === null ? (k * 2 * Math.PI / huecos) : pu.ang + (k + 1) * 2 * Math.PI / huecos;
        const e = u.enl.find(x => x.a === v || x.b === v);
        const L = e && e.t !== 'cov' ? 74 : 60;
        loc.set(v, { x: pu.x + Math.cos(ang) * L, y: pu.y + Math.sin(ang) * L, ang: ang + Math.PI });
        cola2.push(v);
      });
    }
    const xsC = [...loc.values()].map(q => q.x);
    const mn = Math.min(...xsC), mx = Math.max(...xsC);
    loc.forEach((q, a) => P.set(a, { x: q.x - mn + offX, y: q.y }));
    offX += mx - mn + 90;
  }
  const xs = [...P.values()].map(q => q.x), ys = [...P.values()].map(q => q.y);
  const x0 = Math.min(...xs) - 42, y0 = Math.min(...ys) - 40, W = Math.max(...xs) - x0 + 46, H = Math.max(...ys) - y0 + 40;
  const pt = (a) => { const q = P.get(a); return [q.x - x0, q.y - y0]; };
  let out = '';
  // enlaces covalentes: una línea por par compartido
  mundo.enlaces.forEach(e => {
    if (e.t !== 'cov') return;
    const [x1, y1] = pt(e.a), [x2, y2] = pt(e.b);
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux;
    const offs = e.o === 1 ? [0] : e.o === 2 ? [-3.5, 3.5] : [-6, 0, 6];
    offs.forEach(o => { out += `<line x1="${x1 + ux * 13 + nx * o}" y1="${y1 + uy * 13 + ny * o}" x2="${x2 - ux * 13 + nx * o}" y2="${y2 - uy * 13 + ny * o}" stroke="#17202E" stroke-width="2.2" stroke-linecap="round"/>`; });
  });
  // átomos, pares libres, electrones sin pareja y cargas
  mundo.atomos.forEach(a => {
    const [x, y] = pt(a);
    const el = mundo.electrones(a);
    const angE = a.enl.filter(e => e.t === 'cov').map(e => { const [bx, by] = pt(e.a === a ? e.b : e.a); return Math.atan2(by - y, bx - x); });
    const cand = [0, 1, 2, 3, 4, 5, 6, 7].map(i => i * Math.PI / 4).map(t => ({ t, d: angE.length ? Math.min(...angE.map(b => Math.abs(Math.atan2(Math.sin(t - b), Math.cos(t - b))))) : 9 }))
      .sort((p, q) => q.d - p.d || (p.t % (Math.PI / 2)) - (q.t % (Math.PI / 2)));
    const usar = [];
    for (const c of cand) if (usar.every(u => Math.abs(Math.atan2(Math.sin(c.t - u), Math.cos(c.t - u))) > 1.2)) usar.push(c.t);
    for (const c of cand) if (usar.length < 4 && !usar.includes(c.t)) usar.push(c.t);
    const rx = 9 + 6 * a.s.length;
    const puntos = [];
    for (let i = 0; i < el.lp; i++) puntos.push(2);
    for (let i = 0; i < el.libres; i++) puntos.push(1);
    puntos.slice(0, 4).forEach((n, i) => {
      const t = usar[i], cx = x + Math.cos(t) * rx, cy = y + Math.sin(t) * 15, px = -Math.sin(t) * 3.6, py = Math.cos(t) * 3.6;
      const col = n === 1 ? '#C98A00' : '#2B6FE0';
      if (n === 2) out += `<circle cx="${cx + px}" cy="${cy + py}" r="2.3" fill="${col}"/><circle cx="${cx - px}" cy="${cy - py}" r="2.3" fill="${col}"/>`;
      else out += `<circle cx="${cx}" cy="${cy}" r="2.6" fill="${col}"/>`;
    });
    const q = el.q;
    if (q < 0) out += `<path d="M${x - rx - 8} ${y - 21}h-4v42h4M${x + rx + 8} ${y - 21}h4v42h-4" fill="none" stroke="#5B667A" stroke-width="1.6"/>`;
    out += `<ellipse cx="${x}" cy="${y}" rx="${4 + 6 * a.s.length}" ry="11" fill="#FFFFFF"/>`;
    out += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="900" fill="${colorDe(a.s) === '#FFFFFF' ? '#17202E' : '#17202E'}">${a.s}</text>`;
    if (q) out += `<text x="${x + (q < 0 ? rx + 14 : 6 + 5 * a.s.length)}" y="${y - 12}" font-size="13" font-weight="900" fill="${q > 0 ? '#C8323C' : '#1E5AA8'}">${cargaTexto(q)}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="lewis-svg" role="img" aria-label="Estructura de Lewis">${out}</svg>`;
}
let lewis3D = false;
// Un compuesto iónico no tiene moléculas ni pares compartidos entre sus iones: la caja lo dice con sus propias palabras
const PROPORCION = 'Se dibuja la proporción mínima de iones, no una molécula.';
const enLaSal = (f) => (f === 'NaCl' ? `${PROPORCION} En la sal real cada Na⁺ está rodeado por 6 Cl⁻, y cada Cl⁻ por 6 Na⁺` : `${PROPORCION} En el sólido real cada ion está rodeado por varios iones de carga contraria`);
// con otra proporción de iones, el botón muestra como ejemplo la red del cloruro de sodio
const verRed = () => (est.par && valencia(est.par[0]) !== valencia(est.par[1]) ? ': vea un ejemplo de red cristalina' : ': vea su red cristalina');
const PUNTOS_LEWIS = '<span style="color:#2B6FE0">●●</span> pares libres · <span style="color:#C98A00">●</span> electrones sin pareja';
const LEYENDA_LEWIS = {
  cov: `Cada línea es un par de electrones compartido. ${PUNTOS_LEWIS}.`,
  ion: `Los corchetes [ ] encierran un ion con su carga. Aquí no hay líneas: no se comparten electrones. ${PUNTOS_LEWIS}.`,
  mixto: `Los corchetes [ ] encierran un ion con su carga. Cada línea es un par de electrones compartido, dentro del grupo de no metales; con el metal no hay líneas. ${PUNTOS_LEWIS}.`,
};
function textosLewis() {
  const L = est.txtLewis; if (!L || !mundo) return;
  const hayIon = mundo.enlaces.some((x) => x.t === 'ion'), hayCov = mundo.enlaces.some((x) => x.t === 'cov');
  const de = hayIon ? (hayCov ? 'mixto' : 'ion') : 'cov';
  const f = hayIon ? formulaTexto(contar(mundo.atomos.map((a) => a.s))) : '';
  const html = LEYENDA_LEWIS[de], cmp = hayIon ? `${enLaSal(f)}${sub === 'ionico' ? verRed() : ''}.` : 'Compare: la estructura de Lewis es un dibujo plano; la molécula 3D muestra cómo se ubican de verdad los átomos.';
  if (L.leyenda.dataset.de !== de) { L.leyenda.dataset.de = de; L.leyenda.innerHTML = html; }
  if (L.compare.textContent !== cmp) L.compare.textContent = cmp;
}
function cajaLewis(app, rotulo = 'Transformar la molécula 3D en Lewis') {
  // parte cerrada y sin contenido: su botón del riel se enciende cuando hay algo dibujado. Si la persona la abrió antes, se abre sola
  const pd = panelDerecho(app, 'Estructura de Lewis', { clase: 'pd-lewis', corto: 'Lewis', icono: IC.lewis, abierto: leer('hoja-lewis', false) === true,
    alCambiar: (si) => { if (!app.compacto()) escribir('hoja-lewis', si); } });
  pd.el.hidden = true;
  lewis3D = false;
  const sw = interruptor(rotulo, false, (v) => { lewis3D = v; mundo.setRep(v ? 'lewis' : 'kit'); mundo.setVer('electrones', true); });
  app.ganchos.lewis = (v) => { if (lewis3D !== !!v) sw.click(); }; // Modo docente: sirve aunque la hoja todavía no se muestre
  est.txtLewis = { leyenda: h('p', { class: 'ptxt suave' }), compare: h('p', { class: 'ptxt suave' }) };
  pd.cuerpo.append(h('div', { class: 'lewis lewis-grande', id: 'lewis' }), est.txtLewis.leyenda, sw, est.txtLewis.compare);
  return null;
}
function mostrarLewis(v) {
  const pd = appRef && appRef.panelDer;
  if (!pd || !pd.isConnected || pd.hidden === !v) return;
  pd.hidden = !v;
  if (appRef.libreCfg) appRef.zonaCambio(); else appRef.ajustar();
}
function dibujarLewis() {
  const c = document.getElementById('lewis'); if (!c) return;
  // un metal o una red cristalina no tienen estructura de Lewis
  const svg = mar || est.sinLewis ? '' : lewisSVG();
  c.innerHTML = svg;
  if (svg) textosLewis();
  mostrarLewis(!!svg);
}
function limpiarLewis() {
  const c = document.getElementById('lewis');
  if (c) c.innerHTML = '';
  est.sinLewis = false; mostrarLewis(false);
}

// pedido === true: lo eligió la persona. Los pasos del armado también encuadran solos, y si ella ya se acercó o corrió la vista no se la quitan
// ¿queda algún átomo a la vista? Si la persona se acercó a uno y después se juntaron en otra parte, la pantalla quedaba vacía
function algoALaVista() {
  const c = appRef.camera, p = new THREE.Vector3(); c.updateMatrixWorld();
  return mundo.atomos.some((a) => { p.copy(a.p).applyMatrix4(c.matrixWorldInverse); if (p.z > 0) return false; p.applyMatrix4(c.projectionMatrix); return Math.abs(p.x) < 0.85 && Math.abs(p.y) < 0.8; });
}
function encuadrarMundo(pedido) {
  if (!appRef || !mundo || !mundo.atomos.length) return;
  if (mundo.comps.length === 1) orientarFrente(mundo.comps[0]);
  const caja = comoda(cajaFinal());
  if (mar) caja.expandByPoint(new THREE.Vector3(0, mar.caja.y + 1.8, 0)).expandByPoint(new THREE.Vector3(0, -mar.caja.y - 1.5, 0)); // sus dos letreros
  if (est.pel) est.pel.cerca = true;
  if (pedido !== true && appRef.vista.movida && !appRef.viajando && algoALaVista()) appRef.cambiarEncuadre(caja); else appRef.encuadrarLibre(caja, appRef.camera.position.clone().sub(appRef.controls.target));
  setTimeout(dibujarLewis, 50);
}
// Gira la molécula para que quede "de frente": su plano principal mirando a la cámara y su eje largo horizontal
function orientarFrente(c) {
  const P = c.atomos.map(a => a.p);
  if (P.length < 2) return;
  const cen = P.reduce((v, p) => v.add(p), new THREE.Vector3()).multiplyScalar(1 / P.length);
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  P.forEach(p => { const d = [p.x - cen.x, p.y - cen.y, p.z - cen.z]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += d[i] * d[j]; });
  const mul = (M, v) => new THREE.Vector3(M[0][0] * v.x + M[0][1] * v.y + M[0][2] * v.z, M[1][0] * v.x + M[1][1] * v.y + M[1][2] * v.z, M[2][0] * v.x + M[2][1] * v.y + M[2][2] * v.z);
  const potencia = (M, v) => { for (let k = 0; k < 40; k++) { const w = mul(M, v); if (w.lengthSq() < 1e-12) break; v = w.normalize(); } return v; };
  const e1 = potencia(C, new THREE.Vector3(1, 0.3, 0.2));
  const l1 = mul(C, e1).dot(e1);
  const C2 = C.map((f, i) => f.map((x, j) => x - l1 * e1.getComponent(i) * e1.getComponent(j)));
  let e2 = potencia(C2, new THREE.Vector3(0.2, 1, 0.3));
  e2 = e2.sub(e1.clone().multiplyScalar(e2.dot(e1))).normalize();
  if (e2.lengthSq() < 0.5) return;
  const n = new THREE.Vector3().crossVectors(e1, e2);
  const cam = appRef.camera;
  const der = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), arr = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  const atras = new THREE.Vector3().crossVectors(der, arr);
  if (est.frases) mundo.frente = cam.quaternion.clone();
  const src = new THREE.Matrix4().makeBasis(e1, e2, n), dst = new THREE.Matrix4().makeBasis(der, arr, atras);
  const R = dst.multiply(src.transpose());
  const q = new THREE.Quaternion().setFromRotationMatrix(R);
  if (est.frases) q.premultiply(despejar(P, c.atomos.map((a) => mundo.radio(a)), q, der, arr));
  // antes la molécula giraba de golpe entre un cuadro y el siguiente; ahora gira con suavidad (0,8 s) hasta quedar de frente
  const ini = c.atomos.map(a => a.p.clone());
  mundo.rotarComp(c, q, cen);
  const fin = c.atomos.map(a => a.p.clone());
  if (q.angleTo(_qs.identity()) < 0.01) return;
  c.atomos.forEach((a, i) => a.p.copy(ini[i]));
  desliz.push({ atomos: c.atomos.slice(), ini, fin, rig: { cen: cen.clone(), q: q.clone() }, t: 0, dur: 0.8 });
  c.dormido = true; // mientras se desliza no se reacomoda: así los átomos no «dan latigazos» contra el movimiento
}
// el giro más chico, sobre la vista de frente, con el que ningún átomo tapa a otro (en el metanol un H quedaba delante del C)
function despejar(P, R, q, der, arr) {
  const Q = P.map((p) => p.clone().applyQuaternion(q)), mejor = { v: -Infinity, g: new THREE.Quaternion() }, v = new THREE.Vector3();
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const g = new THREE.Quaternion().setFromAxisAngle(arr, i * 0.2).premultiply(new THREE.Quaternion().setFromAxisAngle(der, j * 0.2));
    const S = Q.map((p) => { v.copy(p).applyQuaternion(g); return [v.dot(der), v.dot(arr)]; });
    let hueco = 1; // 1: se ven enteros y separados
    for (let a = 0; a < S.length; a++) for (let b = a + 1; b < S.length; b++) hueco = Math.min(hueco, Math.hypot(S[a][0] - S[b][0], S[a][1] - S[b][1]) / (R[a] + R[b]));
    const nota = hueco - 0.03 * (Math.abs(i) + Math.abs(j));
    if (nota > mejor.v) Object.assign(mejor, { v: nota, g });
  }
  return mejor.g;
}
// el ácido carbónico es plano: cada H gira en torno a su enlace C–O hasta quedar en el plano, del lado del oxígeno con enlace doble
function aplanar(A, plano) {
  const [c, o1] = [A[0].p, A[1].p];
  for (const [io, ih] of plano) {
    const o = A[io].p, x = A[ih], u = o.clone().sub(c).normalize(), v = x.p.clone().sub(o), w = o1.clone().sub(c), al = v.dot(u);
    w.addScaledVector(u, -w.dot(u)).normalize();
    const fin = o.clone().addScaledVector(u, al).addScaledVector(w, v.addScaledVector(u, -al).length());
    desliz.push({ atomos: [x], ini: [x.p.clone()], fin: [fin], t: 0 });
  }
  mundo.compDe(A[0]).dormido = true;
}
// caja de la escena como quedará cuando termine todo lo que se está deslizando (la cámara encuadra el final, no el principio)
function cajaFinal() {
  const pend = desliz.filter(d => d.fin);
  const guardado = pend.map(d => d.atomos.map(a => a.p.clone()));
  pend.forEach(d => d.atomos.forEach((a, i) => a.p.copy(d.fin[i])));
  const caja = mundo.caja();
  pend.forEach((d, j) => d.atomos.forEach((a, i) => a.p.copy(guardado[j][i])));
  return caja;
}

// Construye un compuesto binario a partir de dos elementos (por valencias)
function predecir(a, b) {
  const t = tipoEnlace(a, b);
  if (t.tipo === 'ninguno' || t.tipo === 'metalico') return { t };
  const va = valencia(a), vb = valencia(b);
  if (!va || !vb) return { t };
  if (a === b) return { t, cuenta: { [a]: 2 }, na: 2, nb: 0, orden: va };
  let A = a, B = b, vA = va, vB = vb;
  const l = mcm(vA, vB);
  const na = l / vA, nb = l / vB;
  const cuenta = {}; cuenta[A] = na; cuenta[B] = (cuenta[B] || 0) + nb;
  return { t, cuenta, na, nb, A, B };
}
function construirCompuesto(pr, centro = new THREE.Vector3()) {
  mundo.limpiar(); cola = []; desliz = []; pausa = 0.5; limpiarVuelos(); quitarCampos(); quitarMar();
  limpiarLewis();
  const { cuenta, na, nb, A, B } = pr;
  if (!cuenta) return false;
  const ionico = pr.t.tipo === 'ionico';
  if (nb === 0) {
    const s = Object.keys(cuenta)[0];
    const x = mundo.agregarAtomo(s, centro.clone().add(new THREE.Vector3(-2.6, 0, 0)));
    const y = mundo.agregarAtomo(s, centro.clone().add(new THREE.Vector3(2.6, 0, 0)));
    const d = (mundo.radio(x) + mundo.radio(y)) * 1.25;
    const pasos = [{ tipo: 'esperar', dur: 0.8 }, { tipo: 'acercar', a: y, b: x, dist: d, dur: 1.6 }];
    for (let i = 0; i < pr.orden; i++) pasos.push({ tipo: 'enlazar', a: x, b: y });
    pasos.push({ tipo: 'esperar', dur: 0.6 }, { tipo: 'fn', f: encuadrarMundo, visual: true }, { tipo: 'esperar', dur: 0.9 });
    encolar(pasos);
    return true;
  }
  let central, lig, nLig;
  if (na === 1) { central = A; lig = B; nLig = nb; } else if (nb === 1) { central = B; lig = A; nLig = na; } else central = null;
  const semillas = [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  if (central) {
    const c = mundo.agregarAtomo(central, centro.clone());
    const L = [];
    for (let i = 0; i < nLig; i++) L.push(mundo.agregarAtomo(lig, centro.clone().add(new THREE.Vector3(...semillas[i]).multiplyScalar(3.6))));
    const pasos = [{ tipo: 'esperar', dur: 0.8 }];
    const orden = ionico ? 1 : valencia(lig);
    L.forEach(x => {
      pasos.push({ tipo: 'acercar', a: x, b: c, dist: (mundo.radio(x) + mundo.radio(c)) * (ionico && est.frases ? 1.55 : 1.3), dur: 1.5 });
      if (ionico && est.frases) pasos.push({ tipo: 'enlazar', a: c, b: x, n: valencia(lig) });
      else for (let i = 0; i < (ionico ? valencia(lig) : orden); i++) pasos.push({ tipo: 'enlazar', a: c, b: x });
    });
    pasos.push({ tipo: 'esperar', dur: 0.8 }, { tipo: 'fn', f: encuadrarMundo, visual: true }, { tipo: 'esperar', dur: 0.9 });
    encolar(pasos);
    return true;
  }
  if (!ionico) return false;
  // iónico con varios de cada uno (ej. Al2O3): reparto de electrones
  const cat = esMetal(A) ? A : B, an = cat === A ? B : A;
  const nCat = cuenta[cat], nAn = cuenta[an];
  const C = [], X = [];
  for (let i = 0; i < nCat; i++) C.push(mundo.agregarAtomo(cat, centro.clone().add(new THREE.Vector3((i - (nCat - 1) / 2) * 3, 1.8, 0))));
  for (let i = 0; i < nAn; i++) X.push(mundo.agregarAtomo(an, centro.clone().add(new THREE.Vector3((i - (nAn - 1) / 2) * 3, -1.8, 0))));
  const pasos = [{ tipo: 'esperar', dur: 0.8 }];
  const resto = new Map(X.map(x => [x, valencia(an)]));
  C.forEach(c => {
    for (let k = 0; k < valencia(cat); k++) {
      const x = [...resto.entries()].filter(([, v]) => v > 0).sort((p, q) => q[1] - p[1])[0];
      if (!x) break;
      pasos.push({ tipo: 'enlazar', a: c, b: x[0], colocar: false, avisar: k === 0 });
      resto.set(x[0], x[1] - 1);
    }
  });
  pasos.push({ tipo: 'esperar', dur: 1.2 }, { tipo: 'fn', f: encuadrarMundo, visual: true }, { tipo: 'esperar', dur: 0.9 });
  encolar(pasos);
  return true;
}


// Arma en el espacio un compuesto planificado (de 3 o 4 elementos), átomo por átomo
function construirPlan(plan) {
  mundo.limpiar(); cola = []; desliz = []; limpiarVuelos(); quitarCampos(); quitarMar();
  limpiarLewis();
  pausa = plan.at.length > 8 ? 0.15 : 0.3;
  const n = plan.at.length;
  const A = plan.at.map((s, i) => {
    const ang = (i / n) * Math.PI * 2 + 0.3, r = i === 0 ? 0 : 4.2 + (i % 2) * 1.2;
    return mundo.agregarAtomo(s, plan.pos ? new THREE.Vector3(...plan.pos[i], 0) : new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r * 0.75, (i % 3 - 1) * 0.8));
  });
  const pasos = [{ tipo: 'esperar', dur: 0.6 }];
  ordenConstruccion(plan).forEach(({ ancla, nuevo, o, t, nuevoAtomo }) => {
    const a = A[ancla], b = A[nuevo];
    if (nuevoAtomo) pasos.push({ tipo: 'acercar', a: b, b: a, dist: (mundo.radio(a) + mundo.radio(b)) * (t === 'ion' && est.frases ? 1.55 : 1.35), dur: n > 8 ? 0.45 : 0.8 });
    if (t === 'ion' && est.frases) pasos.push({ tipo: 'enlazar', a, b, n: o, colocar: nuevoAtomo }); // cada metal cede juntos los que le tocan a ese átomo
    else for (let k = 0; k < o; k++) pasos.push({ tipo: 'enlazar', a, b, colocar: nuevoAtomo && k === 0, avisar: false, vuelo: n > 6 ? 1.2 : T_ELECTRON }); // en compuestos grandes, algo más rápido
  });
  if (!plan.pos) pasos.push({ tipo: 'fn', f: () => acomodarIones(plan, A) });
  pasos.push({ tipo: 'esperar', dur: 0.6 });
  if (plan.plano) pasos.push({ tipo: 'fn', f: () => aplanar(A, plan.plano) }, { tipo: 'esperar', dur: 0.7 });
  pasos.push({ tipo: 'fn', f: encuadrarMundo, visual: true }, { tipo: 'esperar', dur: 0.9 });
  encolar(pasos);
}
// Cada ion metálico se ubica frente a los átomos que recibieron sus electrones, sin encimarse
function acomodarIones(plan, A) {
  if (plan.tipo !== 'ionico' || plan.at.filter(s => s === plan.central).length !== 1) return; // con varios grupos ya quedan alrededor del metal
  const noMet = A.filter(a => a.s !== plan.metal);
  const cen = noMet.reduce((v, a) => v.add(a.p), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, noMet.length));
  A.forEach((m, i) => {
    if (m.s !== plan.metal) return;
    const rec = plan.en.filter(e => e[3] === 'ion' && (e[0] === i || e[1] === i)).map(e => A[e[0] === i ? e[1] : e[0]]);
    if (!rec.length) return;
    const prom = rec.reduce((v, a) => v.add(a.p), new THREE.Vector3()).multiplyScalar(1 / rec.length);
    let dir = prom.clone().sub(cen);
    if (dir.lengthSq() < 1e-3) dir.set(0, 1, 0);
    dir.normalize();
    const d = radioIon(m.s) + radioIon(rec[0].s) + 0.25;
    const lejos = rec.reduce((mx, a) => Math.max(mx, a.p.distanceTo(prom)), 0);
    m.p.copy(prom).addScaledVector(dir, Math.sqrt(Math.max(0.01, d * d - lejos * lejos)) + 0.1);
    m.dom = null;
  });
  mundo.sucio = true;
}

/* ---------- ¿Qué enlace se forma? ---------- */
// los 16 ejemplos (y su revisión contra la regla) están en src/enlace_ejemplos.js
const mismaCombinacion = (e, L) => e.length === L.length && [...e].sort().join('|') === [...L].sort().join('|'); // F₂ = ['F','F']
function barraDEN(d) {
  const el = h('div');
  if (d == null) return el;
  return alAncho(el, (W, f) => {
    const L = W - 20, X = (v) => 10 + v / 3.3 * L, x = X(Math.min(3.3, d)), y = f + 38;
    const tramo = (a, b, c) => `<rect x="${X(a)}" y="14" width="${X(b) - X(a)}" height="16" fill="${c}"/>`, num = (v, t, ancla) => `<text x="${X(v)}" y="${y}" font-size="${f}" text-anchor="${ancla}" style="fill:var(--suave)">${t}</text>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${y + 6}" class="den">${tramo(0, 0.4, '#BFE6C6')}${tramo(0.4, 1.7, '#FFE6A6')}${tramo(1.7, 3.3, '#FFC2B3')}<line x1="${x}" x2="${x}" y1="6" y2="38" style="stroke:var(--tinta)" stroke-width="3"/>${num(0, '0', 'start')}${num(0.4, '0,4', 'middle')}${num(1.7, '1,7', 'middle')}${num(3.3, '3,3', 'end')}</svg>`;
  });
}
function prediccion(app) {
  // el reacomodo de la geometría es lento (se ve cómo los átomos buscan su lugar) y no da un latigazo de un cuadro al siguiente
  mundo = new Mundo(app, { editable: false, parDe: colorPar(), pasosRelajar: 2, escalaPaso: 0.35, ver: { simbolos: true, electrones: true, polaridad: true, auto: true, rotulos: true, fuerza: true } });
  est = { lista: ['Na', 'Cl'] };
  // los rótulos (tipo de enlace, δ+ y δ−, «atracción») bajan a 0,25 si un átomo más cercano los tapa
  app.letreros.esferas = () => (mundo ? mundo.atomos.map((a) => ({ p: a.p, r: mundo.radio(a) })) : []);
  seg.reiniciar();
  const res = h('div', { class: 'psec' });
  const elegidos = h('div', { class: 'chips', 'data-quedar': true });
  let paleta = null, car = null;
  const usar = (L) => { est.lista.splice(0, est.lista.length, ...L); paleta.poner(est.lista); dibujar(); };
  const aclarar = aclaracionIonica(app);
  const ejemploDe = (L) => EJ_VARIOS.find(([e]) => mismaCombinacion(e, L));
  const dibujar = () => {
    const L = est.lista;
    const ej = ejemploDe(L); car.poner(ej ? ej[1] : null);
    elegidos.innerHTML = '';
    L.forEach(s => elegidos.append(h('button', { class: 'chip sel', title: 'Quitar', onclick: () => { est.lista.splice(est.lista.indexOf(s), 1); paleta.poner(est.lista); dibujar(); } }, `${EL[s].n} ✕`)));
    res.innerHTML = '';
    aclarar(formulaIonica(L));
    quitarPelicula(); limpiarLewis();
    mundo.limpiar(); cola = []; desliz = []; limpiarVuelos(); quitarCampos(); quitarMar(); seg.reiniciar();
    if (L.length < 2) {
      res.append(h('p', { class: 'ptxt suave' }, L.length ? 'Elija al menos otro elemento.' : 'Elija de 2 a 4 elementos en la tabla.'));
      L.forEach((s) => mundo.agregarAtomo(s, new THREE.Vector3(0, 0, 0)));
      app.encuadrarLibre(comoda(mundo.caja()), FRENTE);
      return;
    }
    if (L.length === 2) {
      const [a, b] = L;
      const pr = predecir(a, b);
      const t = pr.t;
      const f = pr.cuenta ? formulaTexto(pr.cuenta) : null;
      const nom = f ? nombreDe(f, 2) : null;
      res.append(h('div', { class: 'resultado t-' + t.tipo },
        h('b', {}, t.texto),
        h('p', { html: t.detalle }),
        h('dl', { class: 'fl', html: `<dt>${EL[a].n}</dt><dd>${EL[a].serie} · electronegatividad ${EL[a].en != null ? num(EL[a].en) : '—'}</dd><dt>${EL[b].n}</dt><dd>${EL[b].serie} · electronegatividad ${EL[b].en != null ? num(EL[b].en) : '—'}</dd>${t.d != null ? `<dt>Diferencia</dt><dd>${num(t.d)}</dd>` : ''}${f ? `<dt>Fórmula esperada</dt><dd>${formulaHTML(f)}${nom ? ' · ' + nom : ''}</dd>` : ''}` }),
        barraDEN(t.d),
        t.tipo === 'ionico' && f ? h('p', { class: 'suave' }, `${enLaSal(f)}.`) : null,
        h('div', { html: t.tipo === 'metalico' ? `<p class="vida"><b>En la vida real:</b> ${a === b ? `${EL[a].n} metálico: brilla, conduce la electricidad y se puede doblar.` : ALEACIONES[[a, b].sort().join('|')] || 'Una aleación: metales mezclados y unidos por enlace metálico, como el acero o el bronce.'}</p><p class="ptxt suave">No se dibuja una estructura de Lewis: los electrones de valencia no quedan entre dos átomos, se mueven por todo el metal.</p>` : vidaHTML(f) })));
      if (t.tipo === 'metalico') { construirMetal(a, b); setTimeout(() => encuadrarMundo(true), 60); return; }
      if (pr.cuenta) {
        if (!pelicula(() => construirCompuesto(pr))) res.append(h('p', { class: 'ptxt suave' }, 'Esta combinación forma una estructura más compleja que no se arma automáticamente.'));
      } else { mundo.agregarAtomo(a, new THREE.Vector3(-2, 0, 0)); mundo.agregarAtomo(b, new THREE.Vector3(2, 0, 0)); app.encuadrarLibre(comoda(mundo.caja()), FRENTE); }
      return;
    }
    // 3 o 4 elementos: tipo de enlace de cada par y el compuesto que se arma
    const pares = [];
    for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) pares.push([L[i], L[k], tipoEnlace(L[i], L[k])]);
    res.append(seccion('Enlace entre cada par', h('div', { class: 'tabla-env', html: `<table class="tablita"><thead><tr><th>Par</th><th>Diferencia</th><th>Enlace</th></tr></thead><tbody>${pares.map(([a, b, t]) => `<tr><td>${a} y ${b}</td><td>${t.d != null ? num(t.d) : '—'}</td><td>${t.texto}</td></tr>`).join('')}</tbody></table>` })));
    const plan = planCompuesto(L);
    if (!plan.ok) {
      res.append(h('div', { class: 'resultado t-metalico' }, h('b', {}, 'No se arma un compuesto'), h('p', { html: plan.msg })));
      L.forEach((s, i) => mundo.agregarAtomo(s, new THREE.Vector3((i - (L.length - 1) / 2) * 3, 0, 0)));
      app.encuadrarLibre(comoda(mundo.caja()), FRENTE);
      return;
    }
    const nombre = plan.nombre || `Compuesto de ${L.map(s => EL[s].n.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' y $1')}`;
    res.append(h('div', { class: 'resultado t-' + (plan.tipo === 'ionico' ? 'ionico' : 'polar') },
      h('b', { html: `${plan.formulaVis} · ${nombre}` }),
      h('p', { html: plan.explica }),
      h('p', { class: 'suave', html: plan.tipo === 'ionico' ? 'Tiene enlaces covalentes dentro del grupo de no metales y un enlace iónico con el metal. Cada enlace lleva su rótulo en el dibujo.' : 'Todos sus enlaces son covalentes: los átomos comparten electrones. Cada enlace lleva su rótulo en la molécula.' }),
      plan.tipo === 'ionico' ? h('p', { class: 'suave' }, `${enLaSal(plan.formula)}.`) : null,
      h('div', { html: vidaHTML(plan.formula) })));
    pelicula(() => construirPlan(plan));
  };
  car = filaEnlace(app, {
    items: EJ_VARIOS.map(([L, t]) => ({ id: t, t, sub: L.join(' · '), mini: miniAtomos(L) })), valor: 'NaCl', etiqueta: 'Ejemplos', vacio: 'Mi combinación',
    alElegir: (t) => usar(EJ_VARIOS.find(([, n]) => n === t)[0]),
    capas: CAPAS_ENLACE([{ id: 'polaridad', t: 'Polaridad (δ+ y δ−)', v: true, alCambiar: (v) => mundo.setVer('polaridad', v) }, { id: 'electrones', t: 'Electrones de valencia', v: true, alCambiar: (v) => mundo.setVer('electrones', v) }]),
  });
  paleta = paletaElementos(() => dibujar(), { multi: true, lista: est.lista, max: 4 });
  app.panel.append(
    texto('El tipo de enlace se predice con dos pistas: si cada elemento es <b>metal o no metal</b> y cuánto se diferencian sus <b>electronegatividades</b>. Con 3 o 4 elementos se arma un compuesto que cumple la regla del octeto (dueto en el hidrógeno).'),
    seccion('Elementos elegidos', elegidos, paleta, texto('Combine de 2 a 4 elementos: al tocar uno se agrega y al tocarlo de nuevo se quita. En la barra de la escena hay ejemplos listos.', 'suave')),
    res,
    texto('Los límites 0,4 y 1,7 son una guía escolar: hay excepciones, como el fluoruro de hidrógeno (HF), que es covalente polar aunque su diferencia supera 1,7.', 'suave'),
  );
  cajaLewis(app, 'Pasar el dibujo 3D a Lewis');
  dibujar();
  // ganchos para las pruebas (guion-fase10c): el mayor giro del eje entre dos cuadros y el estado del ejemplo
  app.extra.enlace = {
    mayorGiroEntreCuadros: () => seg.mayor(), reiniciarGiro: () => seg.reiniciar(),
    ejemplos: () => EJ_VARIOS.map(([L, n, t]) => ({ elementos: L, nombre: n, tipo: t })),
    elegir: (nombre) => { const e = EJ_VARIOS.find(([, n]) => n === nombre); if (e) { car.poner(nombre); usar(e[0]); } return !!e; },
    atomos: () => (mundo ? mundo.atomos.map((a) => ({ s: a.s, p: a.p.toArray() })) : []),
    cola: () => ({ pasos: cola.map((q) => q.tipo), desliz: desliz.length, film: est.rep ? est.rep.estado() : null }),
    animando: () => !!(est.pel && est.rep) && (cola.length > 0 || desliz.length > 0),
    flechas: verCampos,
  };
}

// fórmula del compuesto si lleva enlace iónico; si no, null
function formulaIonica(L) {
  if (L.length < 2) return null;
  if (L.length === 2) { const pr = predecir(L[0], L[1]); return pr.t.tipo === 'ionico' && pr.cuenta ? formulaTexto(pr.cuenta) : null; }
  const plan = planCompuesto(L);
  return plan.ok && plan.tipo === 'ionico' ? plan.formula : null;
}
// La aclaración de los compuestos iónicos va también en la frase de la escena: se lee sin abrir «Leer» ni la caja de Lewis.
// Devuelve una función: con la fórmula la pone y con null la quita.
function aclaracionIonica(app) {
  let puesta = null;
  return (f) => {
    const t = f ? `${enLaSal(f)}.` : null;
    if (t === puesta) return;
    if (puesta) app.anuncio.ocultar(puesta);
    puesta = t;
    if (t) app.anuncio.guia(t);
  };
}

/* ---------- Covalente e iónico ----------
   Las moléculas, por categoría (un elemento, dos o tres), y las frases de cada paso salen de src/enlace_formacion.js. */
const itemsDe = (sec) => deSeccion(sec).map((m) => ({ id: m.id, t: m.f, sub: m.sub, mini: miniAtomos(m.at), grupo: CATEGORIAS[m.cat] }));
// con tres elementos se arma en su orden (primero el grupo –OH) y desde sus lugares; con uno o dos, por las valencias
function armarMolecula(m) {
  mundo.frente = DE_FRENTE;
  const ok = m.pos ? construirPlan(m) : construirCompuesto(predecir(...(m.at.length === 2 ? m.at : [...new Set(m.at)])));
  const A = mundo.atomos; // en el mismo orden que m.at
  A.forEach((a, i) => { a.socios = m.en.filter((e) => e[0] === i || e[1] === i).map((e) => [A[e[0] === i ? e[1] : e[0]], e[2]]); });
  return ok;
}
// la frase de la escena cuenta el paso que se está viendo: qué le falta a cada átomo, qué se comparte o qué pasa, y cómo queda
function contar3D(e) {
  const F = est.frases; if (!F || !mundo) return;
  const q = cola[0], hecho = (t) => mundo.enlaces.reduce((k, x) => k + (x.t === t ? x.o : 0), 0), ion = est.mol.en.some((x) => x[3] === 'ion');
  const pares = hecho('cov'), van = hecho('ion');
  let t = F.antes, detalle = '';
  if (e.fin) { const chico = appRef.compacto(); t = F.fin + (ion && !chico ? ` ${PROPORCION}` : ''); detalle = ion ? `${enLaSal(est.mol.f).slice(chico ? 0 : PROPORCION.length + 1)}.` : ''; }
  else if (e.paso === 0) t = F.antes;
  else if (q && q.m && (q.enVuelo || van + (q.n || 1) < est.pasan)) t = F.pasa(q.n || 1, q.m.s, q.nm.s, van + (q.n || 1));
  else if (q && q.m && !q.campo) t = F.iones;
  else if (van === est.pasan && van) t = F.atraen;
  else if (van) t = est.ultima || F.acercan; // entre un electrón y el siguiente
  else if (q && q.m) t = F.atraen;
  else t = pares ? F.pares(pares) : F.acercan;
  if (t === est.ultima) return;
  est.ultima = t;
  appRef.anuncio.guia(`<span class="fr-paso">${junto(t)}</span>`, detalle, true);
}
function verMolecula(m) { est.mol = m; est.frases = frases(m); est.pasan = totales(m).pasan; est.ultima = null; }

function covalente(app) {
  mundo = new Mundo(app, { editable: false, parDe: colorPar(), pasoAPaso: true, frente: DE_FRENTE, ver: { simbolos: true, electrones: true, pares: true, polaridad: false, auto: true, rotulos: true, fuerza: true } });
  est = {};
  const nota = h('div', { class: 'resultado', 'data-escena': true });
  const ir = (id) => {
    const m = deSeccion('covalente').find((x) => x.id === id), [a, b] = [...new Set(m.at)];
    let que = m.nota;
    if (!b) que = 'Dos átomos iguales comparten los electrones de forma pareja: enlace apolar.';
    else if (m.cat === 'bin') { const tp = tipoEnlace(a, b); que = `Diferencia de electronegatividad ${num(tp.d)}: ${tp.tipo === 'polar' ? `el ${EL[EL[a].en > EL[b].en ? a : b].n.toLowerCase()} atrae más los electrones compartidos (polar).` : 'se comparten casi de forma pareja (apolar).'}`; }
    nota.innerHTML = `<b>${m.f} · ${m.nombre}</b><p>${que}</p>${vidaHTML(formulaTexto(contar(m.at)))}`;
    verMolecula(m);
    pelicula(() => armarMolecula(m));
  };
  filaEnlace(app, {
    items: itemsDe('covalente'), valor: 5, etiqueta: 'Moléculas', alElegir: ir,
    capas: CAPAS_ENLACE([{ id: 'polaridad', t: 'Polaridad (δ+ y δ−)', v: false, alCambiar: (v) => mundo.setVer('polaridad', v) }, { id: 'electrones', t: 'Electrones de valencia', v: true, alCambiar: verElectrones }]),
  });
  app.panel.append(
    texto('En el enlace covalente los no metales <b>comparten</b> pares de electrones. Quedan unidos porque los <b>dos núcleos</b> (+) atraen a la vez ese par (−). El enlace es simple (1 par), doble (2) o triple (3), y cada par cuenta para los dos átomos: así completan 8 electrones (octeto) o 2 en el hidrógeno (dueto).'),
    texto('La barra de la escena trae moléculas de un solo elemento, binarias y ternarias. En cada paso se ven los electrones que se comparten.', 'suave'),
    nota,
    lista(['<b>Apolar</b>: átomos iguales o de electronegatividad parecida comparten los electrones de forma pareja.', '<b>Polar</b>: el átomo más electronegativo atrae más el par compartido y queda con carga parcial negativa (δ−).']),
  );
  cajaLewis(app);
  app.extra.enlace = { frase: () => est.ultima, atomos: () => mundo.atomos.map((x) => ({ s: x.s, q: x.q, ...mundo.electrones(x) })) };
  ir(5);
}
// los electrones de valencia y los pares compartidos se encienden y se apagan juntos
function verElectrones(v) { mundo.ver.pares = v; mundo.setVer('electrones', v); mundo.setRep(mundo.rep); }

function ionico(app) {
  mundo = new Mundo(app, { editable: false, parDe: colorPar(), pasoAPaso: true, frente: DE_FRENTE, ver: { simbolos: true, electrones: true, pares: true, auto: true, rotulos: true, fuerza: true } });
  est = {};
  const nota = h('div', { class: 'resultado t-ionico', 'data-escena': true });
  app.ganchos.sinRed = () => { if (est.pel && est.pel.roto) rearmar(); }; // Modo docente: volver de la red cristalina al par de átomos
  const btnRed = boton('Ver su red cristalina', () => {
    const [c, a] = est.par;
    if (est.rep) est.rep.pausar();
    if (est.pel) est.pel.roto = true; // ▶ vuelve a armar la animación
    mundo.limpiar(); cola = []; limpiarVuelos(); quitarCampos(); limpiarLewis(); est.sinLewis = true;
    const vc = valencia(c), va = valencia(a);
    if (vc === va && est.mol.cat !== 'ter') redIonica(mundo, new THREE.Vector3(), c, a, vc, 3);
    else { redIonica(mundo, new THREE.Vector3(), 'Na', 'Cl', 1, 3); aviso(`La red del ${est.mol.nombre.toLowerCase()} es distinta; como ejemplo se muestra la del cloruro de sodio.`, 'info'); }
    mundo.setRep('compacto');
    encuadrarMundo(true);
    aviso('En el cristal no hay moléculas: cada ion queda rodeado por iones de carga opuesta.', 'ok', undefined, { explica: true });
  });
  const ir = (id) => {
    const m = deSeccion('ionico').find((x) => x.id === id), c = m.at.find(esMetal), a = m.at.find((s) => !esMetal(s));
    est.par = [c, a];
    const vc = valencia(c), va = valencia(a), nc = m.at.filter((s) => s === c).length, na = m.at.filter((s) => s === a).length;
    const que = m.nota ? `<p>${m.nota}</p>` : `<p>Cada ${EL[c].n.toLowerCase()} cede ${vc} ${vc > 1 ? 'electrones' : 'electrón'} y queda como <b>${c}${cargaTexto(vc)}</b>; cada ${EL[a].n.toLowerCase()} recibe ${va} y queda como <b>${a}${cargaTexto(-va)}</b>.</p><p>Cargas: ${nc} × (+${vc}) + ${na} × (−${va}) = 0, por eso la fórmula es ${m.f}.</p>`;
    nota.innerHTML = `<b>${m.nombre} (${m.f})</b>${que}<p>${enLaSal(m.f)}${verRed()}.</p>${vidaHTML(formulaTexto(contar(m.at)))}`;
    verMolecula(m);
    pelicula(() => { mundo.setRep(lewis3D ? 'lewis' : 'kit'); return armarMolecula(m); });
  };
  filaEnlace(app, { items: itemsDe('ionico'), valor: 0, etiqueta: 'Compuestos', alElegir: ir, capas: CAPAS_ENLACE() });
  app.panel.append(
    texto('El <b>enlace iónico</b> es la atracción entre iones de carga opuesta. Esos iones aparecen cuando un metal cede electrones a un no metal. En el sólido, cada ion atrae a todos los que lo rodean, no solo al que le entregó el electrón. Observe el tamaño: el catión se achica y el anión crece.'),
    texto('La barra de la escena trae compuestos de dos elementos y uno ternario, el NaOH, que tiene un enlace iónico y otro covalente. En cada paso se ven los electrones que se ceden.', 'suave'),
    nota,
    h('div', { class: 'acciones', 'data-quedar': true }, btnRed),
    texto('Los compuestos iónicos forman cristales sólidos con puntos de fusión altos. Disueltos en agua o fundidos conducen la electricidad.', 'suave'),
  );
  cajaLewis(app, 'Pasar el dibujo 3D a Lewis');
  app.extra.enlace = { flechas: verCampos, frase: () => est.ultima, atomos: () => mundo.atomos.map((x) => ({ s: x.s, q: x.q, ...mundo.electrones(x) })) };
  ir(0);
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _sv = new THREE.Vector3();

/* ---------- Redes ---------- */
export const REDES = {
  nacl: { n: 'Cloruro de sodio', f: (m) => { redIonica(m, new THREE.Vector3(), 'Na', 'Cl', 1, 3); m.setRep('compacto'); }, t: 'Red iónica. Cada Na⁺ está rodeado por 6 Cl⁻ y cada Cl⁻ por 6 Na⁺. Es dura y quebradiza, y funde a 801 °C.' },
  diamante: { n: 'Diamante', f: (m) => { redDiamante(m, new THREE.Vector3(), 2); m.setRep('kit'); }, t: 'Red covalente. Cada carbono forma 4 enlaces en forma de tetraedro. Por eso es el material natural más duro.' },
  grafito: { n: 'Grafito', f: (m) => { redGrafito(m, new THREE.Vector3()); m.setRep('kit'); }, t: 'También es carbono puro, pero en capas de hexágonos. Las capas se deslizan entre sí: por eso el grafito de los lápices deja marca en el papel.' },
  cobre: { n: 'Cobre', f: (m) => { redMetal(m, new THREE.Vector3(), 'Cu', 'fcc', 3); m.setRep('compacto'); }, t: 'Red metálica: los átomos se ordenan muy juntos (cúbica centrada en las caras). Los electrones móviles (el “mar” de electrones) no se dibujan aquí; véalos en Enlace metálico.' },
};
const RES_GOLPE = {
  nacl: ['Se quebró', 'Al deslizarse la capa, quedan enfrentados iones de igual carga (Na⁺ con Na⁺ y Cl⁻ con Cl⁻). Se repelen y el cristal se rompe: los sólidos iónicos son <b>duros pero quebradizos</b>.'],
  cobre: ['Se deformó sin romperse', 'La capa se desliza y los iones siguen rodeados por el mar de electrones: el metal es <b>maleable</b>.'],
  grafito: ['Las capas se deslizaron', 'Entre capa y capa las fuerzas son débiles: se deslizan con facilidad. Por eso el grafito es blando y el lápiz deja marca.'],
  diamante: ['Resistió el golpe', 'Cada carbono está unido a otros 4 con enlaces covalentes fuertes en todas las direcciones: nada se desliza. Es el material natural más duro.'],
};
const RES_CARTEL = {
  nacl: 'Cargas iguales quedaron enfrentadas y se repelen.',
  cobre: 'La capa se deslizó y el metal siguió unido: es maleable.',
  grafito: 'Entre capa y capa las fuerzas son débiles.',
  diamante: 'Sus enlaces covalentes son fuertes en todas las direcciones.',
};
// botón principal: golpear; mientras corre se puede pausar y, al terminar, sirve para rearmar.
// Segundos: el martillo llega (golpe), se quiebra (rompe, solo la sal), el martillo empieza a subir (sube) y termina (fin)
const FASES = {
  nacl: { golpe: 1, rompe: 2.4, sube: 4.3, fin: 5 },
  cobre: { golpe: 1, sube: 3.2, fin: 4 },
  grafito: { golpe: 1, sube: 3.2, fin: 4 },
  diamante: { golpe: 0.9, sube: 2.2, fin: 3 },
};
/* ---- sal golpeada: solo los signos + y −, y las flechas de repulsión ---- */
function crearSignos() {
  const g = new THREE.Group(); grupo.add(g);
  const iones = mundo.atomos.map(a => {
    const s = spriteTexto(esMetal(a.s) ? '+' : '−', 0.95, { color: '#FFFFFF', contorno: '#17202E', tam: 64, peso: 900, orden: 22 });
    s.userData.prio = true; g.add(s); a.mesh.userData.conSimbolo = true; // con las señas de Accesibilidad, aquí manda el signo
    return { a, s };
  });
  est.signos = { g, iones, pares: [] };
}
function crearRepulsion(G) {
  const S = est.signos; if (!S) return;
  const mat = matColor('#E5484D').clone(); mat.depthTest = false; mat.transparent = true;
  S.mat = mat;
  G.capa.forEach(a => {
    // vecino de abajo que quedó con la misma carga
    let b = null, d = Infinity;
    G.resto.forEach(x => { const e = x.p.distanceTo(a.p); if (e < d) { d = e; b = x; } });
    if (!b || b.s !== a.s || d > G.desl * 1.2) return;
    const f = [flecha('#E5484D', 0.11), flecha('#E5484D', 0.11)];
    f.forEach(x => { x.children.forEach(m => { m.material = mat; m.renderOrder = 21; }); S.g.add(x); });
    S.pares.push({ a, b, f });
  });
}
const _c = new THREE.Vector3(), _med = new THREE.Vector3(), _eje = new THREE.Vector3(), _cam = new THREE.Vector3(), _ini = new THREE.Vector3(), _fin = new THREE.Vector3();
function actSignos() {
  const S = est.signos; if (!S) return;
  const camara = appRef.camera.position;
  S.iones.forEach(({ a, s }) => { _cam.copy(camara).sub(a.p).normalize(); s.position.copy(a.p).addScaledVector(_cam, mundo.radio(a) * 1.08); });
  _c.set(0, 0, 0); mundo.atomos.forEach(a => _c.add(a.p)); _c.multiplyScalar(1 / Math.max(1, mundo.atomos.length));
  S.pares.forEach(({ a, b, f }) => {
    _med.copy(a.p).add(b.p).multiplyScalar(0.5); _eje.copy(a.p).sub(b.p).normalize();
    _cam.copy(camara).sub(_med).normalize(); _med.addScaledVector(_cam, mundo.radio(a) + 0.5);
    ponerFlecha(f[0], _ini.copy(_med).addScaledVector(_eje, 0.15), _fin.copy(_med).addScaledVector(_eje, 1.35));
    ponerFlecha(f[1], _ini.copy(_med).addScaledVector(_eje, -0.15), _fin.copy(_med).addScaledVector(_eje, -1.35));
    // solo las de la cara que mira a la cámara, para que no se amontonen
    _med.sub(_c).setY(0); _cam.setY(0).normalize();
    const delante = _med.dot(_cam) > 0.6;
    f[0].visible = f[1].visible = delante;
  });
}
function quitarSignos() {
  const S = est.signos; if (!S) return;
  if (S.g.parent) S.g.parent.remove(S.g);
  S.iones.forEach(({ a, s }) => { s.material.dispose(); a.mesh.userData.conSimbolo = false; });
  if (S.mat) S.mat.dispose();
  est.signos = null;
}
function golpearRed() {
  if (!mundo.atomos.length) return;
  if (est.golpeR) { est.golpeR.pausa = !est.golpeR.pausa; est.ui.golpe.estado(est.golpeR.pausa ? 'pausado' : 'corriendo'); return; }
  if (est.roto) { est.ui.ir(est.red); return; }
  est.ui.golpe.estado('corriendo');
  const maxY = Math.max(...mundo.atomos.map(a => a.p.y));
  const capa = mundo.atomos.filter(a => a.p.y > maxY - 0.45);
  const resto = mundo.atomos.filter(a => !capa.includes(a));
  let nn = Infinity;
  capa.forEach(a => capa.forEach(b => { if (a !== b) nn = Math.min(nn, a.p.distanceTo(b.p)); }));
  const caja = mundo.caja(), cx = (caja.min.x + caja.max.x) / 2, cz = (caja.min.z + caja.max.z) / 2;
  if (!est.mart) { est.mart = crearMartillo(); grupo.add(est.mart); }
  est.mart.position.set(cx, maxY + 7, cz);
  const desl = est.red === 'grafito' ? 1.6 : est.red === 'diamante' ? 0 : (isFinite(nn) ? nn : 2);
  est.golpeR = { t: 0, capa, resto, base: new Map(mundo.atomos.map(a => [a, a.p.clone()])), desl, maxY, dir: new Map(capa.map(a => [a, new THREE.Vector3(rnd(-1, 1), 0.6 + Math.random(), rnd(-1, 1)).normalize()])) };
  // la vista se abre para que quepan el martillo y los trozos que saltan
  const G = est.golpeR, llega = capa.map((a) => { const p = a.p.clone(); p.x += desl; return est.red === 'nacl' ? p.addScaledVector(G.dir.get(a), 3.2) : p; });
  appRef.cambiarEncuadre(cajaGiro([...resto.map((a) => a.p), ...llega], maxY + 3.6));
}
function actGolpeRed(dt) {
  const G = est.golpeR; if (!G || G.pausa) return;
  const antes = G.t;
  G.t += dt;
  const F = FASES[est.red], sal = est.red === 'nacl';
  if (antes < F.golpe && G.t >= F.golpe) { sonido.tocar('metal'); if (est.red === 'grafito') sonido.tocar('roce'); }
  est.ui.golpe.avance(G.t / F.fin);
  const M = est.mart, top = G.maxY + 1.2, alto = G.maxY + 7;
  M.visible = true;
  const mover = (a, v) => { a.p.copy(v); a.dom = null; };
  if (G.t < F.golpe) { M.position.y = alto - (alto - top) * (G.t / F.golpe) ** 2; return; }
  if (sal && !est.signos) { crearSignos(); aviso('El golpe desliza la capa de arriba…', 'info', (F.rompe - F.golpe) * 1000, { explica: true }); }
  if (est.red === 'diamante') {
    if (G.t < F.sube) {
      const fuerza = 1 - (G.t - F.golpe) / (F.sube - F.golpe); // el temblor se va apagando
      M.position.y = top + Math.sin(G.t * 40) * 0.08 * fuerza;
      mundo.atomos.forEach(a => mover(a, G.base.get(a).clone().add(new THREE.Vector3(Math.sin(G.t * 45 + a.p.x) * 0.07 * fuerza, 0, 0))));
      return;
    }
    mundo.atomos.forEach(a => mover(a, G.base.get(a)));
  } else if (G.t < (F.rompe || F.sube)) {
    const k = (G.t - F.golpe) / ((F.rompe || F.sube) - F.golpe), s2 = k * k * (3 - 2 * k);
    M.position.y = top;
    G.capa.forEach(a => mover(a, G.base.get(a).clone().add(new THREE.Vector3(s2 * G.desl, 0, 0))));
    return;
  } else if (sal && G.t < F.sube) {
    if (!G.rotos) {
      G.rotos = true; sonido.tocar('quiebre');
      G.capa.forEach(a => mover(a, G.base.get(a).clone().add(new THREE.Vector3(G.desl, 0, 0))));
      crearRepulsion(G);
      [...mundo.enlaces].forEach(e => { if (G.capa.includes(e.a) !== G.capa.includes(e.b)) mundo.quitarEnlace(e); });
      aviso('¡Cargas iguales enfrentadas! Se repelen y el cristal se quiebra.', 'alerta', (F.sube - F.rompe) * 1000, { explica: true });
    }
    // primero se quedan un momento frente a frente, con las flechas, y después se separan
    const k = Math.max(0, Math.min(1, (G.t - F.rompe - 0.6) / (F.sube - F.rompe - 0.6))), s2 = k * k;
    G.capa.forEach(a => mover(a, G.base.get(a).clone().add(new THREE.Vector3(G.desl, 0, 0)).addScaledVector(G.dir.get(a), s2 * 3.2)));
    M.position.y = top + s2 * 4;
    return;
  }
  // el martillo sube y se muestra el resultado
  const k = Math.min(1, (G.t - F.sube) / (F.fin - F.sube)), desde = sal ? top + 4 : top;
  M.position.y = desde + (alto - desde) * k;
  if (k >= 1) {
    M.visible = false;
    est.golpeR = null; est.roto = true;
    appRef.cambiarEncuadre(cajaGiro(mundo.atomos.map((a) => a.p))); // ya sin el martillo
    est.ui.golpe.rotular('Rearmar', IC.reiniciar); est.ui.golpe.estado('hecho'); est.ui.golpe.avance(0);
    const [t, d] = RES_GOLPE[est.red];
    est.ui.res.innerHTML = `<b>${t}</b><p>${d}</p>`; est.ui.res.hidden = false;
    aviso(`<b>${t}.</b> ${RES_CARTEL[est.red]}`, sal ? 'alerta' : 'ok', 9000, { explica: true });
  }
}
// La vista gira sola: la caja abarca el círculo que barren esos puntos alrededor del centro del cristal.
// (la profundidad va a 0,7 del radio: las esquinas de la caja no existen en algo redondo)
function cajaGiro(puntos, arriba = -Infinity) {
  const c = mundo.caja().getCenter(new THREE.Vector3()), b = new THREE.Box3(), r = Math.max(...mundo.atomos.map((a) => mundo.radio(a)));
  let R = 0;
  puntos.forEach((p) => { R = Math.max(R, Math.hypot(p.x - c.x, p.z - c.z) + r); b.expandByPoint(p); });
  return new THREE.Box3(new THREE.Vector3(c.x - R, b.min.y - r, c.z - R * 0.7), new THREE.Vector3(c.x + R, Math.max(b.max.y + r, arriba), c.z + R * 0.7));
}
function redes(app) {
  mundo = new Mundo(app, { editable: false, lotes: true, ver: { simbolos: false, auto: false } });
  const girar = !menosMovimiento();
  app.controls.autoRotate = girar; app.controls.autoRotateSpeed = 0.8;
  const nota = h('div', { class: 'resultado corrido' });
  const res = h('div', { class: 'resultado t-ionico', hidden: true });
  const golpe = botonAccion({ icono: MAZO, texto: 'Golpear', alPresionar: golpearRed });
  const capas = menuCapas(app, [
    { id: 'compacto', t: 'Vista compacta', v: true, alCambiar: (v) => mundo.setRep(v ? 'compacto' : 'kit') },
    { id: 'simbolos', t: 'Símbolos', v: false, alCambiar: (v) => mundo.setVer('simbolos', v) },
    { id: 'girar', t: 'Girar sola', v: girar, alCambiar: (v) => { app.controls.autoRotate = v; } },
    { id: 'medir', t: 'Medir distancias (toque 2 partículas)', v: false, alCambiar: (v) => app.interaccion.poner(v ? 'medir' : 'girar') },
  ]);
  const ir = (k) => {
    est.red = k; est.golpeR = null; est.roto = false; res.hidden = true;
    quitarSignos(); app.anuncio.quitarAviso();
    if (est.mart) est.mart.visible = false;
    golpe.rotular('Golpear', MAZO); golpe.estado('listo'); golpe.avance(0);
    mundo.limpiar(); REDES[k].f(mundo);
    capas.poner('compacto', k === 'nacl' || k === 'cobre');
    nota.innerHTML = `<b>${REDES[k].n}</b><p>${REDES[k].t}</p><p class="suave">${mundo.atomos.length} partículas en este trozo de cristal.</p>`;
    app.encuadrarLibre(cajaGiro(mundo.atomos.map((a) => a.p)), est.visto ? app.camera.position.clone().sub(app.controls.target) : FRENTE);
    est.visto = true;
  };
  est.ui = { res, golpe, ir };
  app.interaccion.activar(mundo, { herramientas: ['girar', 'medir'], alSeleccionar: (a) => mostrarFichaMundo(app, mundo, a) });
  const car = carrusel(app, {
    items: Object.keys(REDES).map(k => ({ id: k, t: REDES[k].n, mini: miniAtomos(MINI_RED[k]) })), valor: 'nacl', etiqueta: 'Redes cristalinas', unidad: 'redes', alCambiar: ir,
  });
  controlesPantalla(app, car, golpe, capas).classList.add('una-fila');
  app.panel.append(
    texto('Muchos sólidos no están formados por moléculas sueltas, sino por <b>redes</b> de partículas que se repiten en las tres direcciones.'),
    nota,
    res,
    texto('<b>Golpee</b> cada red y compare: ¿se quiebra, se deforma o resiste? Al tocar una partícula de la escena aparece su ficha.', 'suave'),
  );
  ir('nacl');
  Object.assign(app.ganchos, {
    red: (k) => { if (car.valor() === k) ir(k); else car.elegir(k); },
    corriendo: () => !!est.golpeR && !est.golpeR.pausa,
    completar: () => { for (let g = 0; g < 900 && est.golpeR; g++) actGolpeRed(H); },
  });
}
const MINI_RED = { nacl: ['Na', 'Cl', 'Cl', 'Na'], diamante: ['C', 'C', 'C'], grafito: ['C', 'C'], cobre: ['Cu', 'Cu', 'Cu', 'Cu'] };

/* ---------- control ---------- */
const masBajo = () => { let y = Infinity; if (mundo) for (const a of mundo.atomos) y = Math.min(y, a.p.y - mundo.radio(a)); return y; };
function entrarSub(app, s) {
  appRef = app;
  sub = s; cola = []; est = {};
  grupo = new THREE.Group(); app.scene.add(grupo);
  if (s === 'formacion') formacion.entrar(app);
  else if (s === 'octeto') est.esc = octeto(app, grupo);
  else if (s === 'prediccion') prediccion(app);
  else if (s === 'covalente') covalente(app);
  else if (s === 'ionico') ionico(app);
  else if (s === 'metalico') est.esc = escenaMetalico(app, grupo);
  else if (s === 'redes') redes(app);
  else if (s === 'propiedades') est.esc = escenaCompuestos(app, grupo);
  if (s !== 'propiedades') estudio = crearEstudio(app, { piso: s === 'formacion' ? formacion.piso : null, bajo: masBajo }); // (las propiedades tienen su propio mesón)
  if (mundo && s !== 'redes') {
    app.interaccion.activar(mundo, { herramientas: ['girar', 'medir'], alSeleccionar: (a) => mostrarFichaMundo(app, mundo, a) });
  }
}

export const enlace = {
  ...reenviarEscena(() => est.esc),
  alTocar(app, ray, e) { return !!(est.esc && est.esc.alTocar) && est.esc.alTocar(ray, e); },
  entrar(app, s) { entrarSub(app, s); },
  cambiarSub(app, s) { this.salir(app); reiniciarUI(app); entrarSub(app, s); app.refrescarBarra(); },
  salir(app) {
    app.controls.autoRotate = false;
    if (estudio) { estudio.salir(); estudio = null; }
    if (sub === 'formacion') formacion.salir(app);
    if (est.esc) est.esc.salir();
    quitarSignos();
    if (app.letreros) app.letreros.esferas = null;
    if (mundo) { mundo.destruir(); mundo = null; }
    desliz = []; limpiarVuelos(); quitarCampos(); quitarMar(); liberarGrupo(app, grupo); grupo = null; cola = []; est = {};
  },
  actualizar(app, dt, t) {
    if (est.pel) actPelicula(dt);
    else {
      if (est.rep) est.rep.actualizar(dt);
      actVuelos(dt);
      procesarCola(dt);
    }
    if (mundo) mundo.actualizar(dt);
    if (mundo) campos.forEach(posCampo);
    if (sub === 'prediccion' && mundo && mundo.atomos.length >= 2) { const a = mundo.atomos[0].p, b = mundo.atomos[1].p; seg.muestrear([b.x - a.x, b.y - a.y, b.z - a.z]); }
    actMar(dt);
    if (sub === 'redes') { actGolpeRed(dt); actSignos(); }
    if (sub === 'formacion') formacion.actualizar(app, dt);
    if (est.esc) est.esc.actualizar(dt, t);
    if (estudio) estudio.actualizar(dt);
  },
  vistaRedonda: () => sub === 'redes',
  cajaViva() { return sub === 'formacion' ? formacion.cajaViva() : null; },
  caja() {
    if (sub === 'formacion') return formacion.caja();
    if (est.esc) return est.esc.caja();
    if (mundo && mundo.atomos.length) return mundo.caja();
    return grupo ? new THREE.Box3().setFromObject(grupo) : null;
  },
};
