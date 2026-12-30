// Electricidad estática para explorar con el mouse: se arrastran los globos y la lana.
// Al frotar, pasan electrones de la lana al globo; las cargas se atraen o se repelen solas.
import * as THREE from 'three';
import { seccion, boton, interruptor, aviso, controlesPantalla } from '../../ui.js';
import { cambiarTexto } from '../../graficos.js';
import { texto, lista, letrero, encuadrar, rnd } from '../comun.js';
import { suave } from './util.js';
import { taller } from './taller.js';
import { mesa } from '../../piezas.js';
import { crearColgantes, curvaHilo } from '../../pendulo_calc.js';
import { RB, MESA, PIVOTE, LARGO, POSTE_X, ALTO_POSTE, LANA, LUGAR, BARRAS, LIMITES, FRENO } from '../../globos_datos.js';
import { VIVO, NUDO, globo, cuerda, lana as crearLana, soporteDePie, papelitos, pegarPapel, cargas, lugaresCargas, lugaresLana, enObjeto, acercarCarga } from './kit_globos.js';
import { sonido } from '../../sonido.js';

const N = 8; // electrones (y protones) de cada objeto neutro
const MAX_EXTRA = 7;
const K = 1.25, K2 = 0.55, G = 9.8;
const FMAX = 12; // fuerza eléctrica máxima: así nada sale disparado
const PAPELES = 18, COLA = 1.3; // cuánto hilo le cuelga al globo rojo
const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 16, depthTest: false, orden: 20 };
const PLANO = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // el globo azul solo se mueve en este plano (cuelga de un hilo)

export function escenaGlobo(app, grupo) {
  const tl = taller(grupo), raiz = tl.raiz;
  const st = { t: 0, acc: {}, arrastre: null, cargas: true, pista: 0, descargaT: 0, frota: null, incl: 0 };

  /* mesa y soporte metálico */
  mesa(tl, { ancho: 20, fondo: 5, alto: 0.4, y: MESA, tono: VIVO.madera, apoyos: [[POSTE_X, 0, 1.25], [-3.1, 0, 1.9, 1.3]] });
  soporteDePie(tl, { x: POSTE_X, suelo: MESA, alto: ALTO_POSTE, clavo: PIVOTE });
  const etPoste = letrero('Soporte de metal', 0.38); etPoste.position.set(POSTE_X + 1.25, -1.6, 0.3); raiz.add(etPoste);

  /* objetos: el globo rojo se sostiene con la mano; el azul cuelga de un hilo. La física (peso, hilo y choques) está en pendulo_calc.js */
  const objeto = (id, nombre, g, extra) => ({ id, nombre, tipo: 'globo', g, r: RB, p: new THREE.Vector3().copy(LUGAR[id]), v: new THREE.Vector3(), e: [], mano: null, ...LIMITES[id], ...extra });
  const rojo = objeto('rojo', 'Globo rojo', globo(tl, VIVO.rojo));
  const azul = objeto('azul', 'Globo azul', globo(tl, VIVO.azul), { plano: true, cuerda: { p: PIVOTE, L: LARGO } });
  const lana = objeto('lana', 'Lana', crearLana(tl, LANA), { tipo: 'lana', ...LANA, piso: LUGAR.lana.y });
  const hiloRojo = cuerda(tl), hiloAzul = cuerda(tl);
  const OBJ = [rojo, azul, lana];
  const fisica = crearColgantes({ cuerpos: [rojo, azul], barras: BARRAS, cajas: [lana], g: G, freno: FRENO });

  // las cargas se reparten por toda la superficie (también por detrás), pegadas a la goma (cargas_globo_calc.js). Van en el sistema
  // del objeto (`off`), así se mueven con él en el mismo cuadro, sin atraso. En la lana, en dos filas por el costado que se mira.
  OBJ.forEach((o) => { o.lugar = o.tipo === 'lana' ? lugaresLana(N, LANA, 0.155) : lugaresCargas(N, N + MAX_EXTRA, o === rojo ? 0.6 : 2.1, 0.195); });
  const masP = cargas(tl, app, '+', 3 * N), menosP = cargas(tl, app, '−', 3 * N), atras = () => app.camera.position.z < lana.p.z;
  const electrones = [], _w = new THREE.Vector3();
  function nuevoE(dueño, desdeMundo) {
    const e = { dueño, off: new THREE.Vector3(), r: 0.195 }; dueño.e.push(e); electrones.push(e);
    if (desdeMundo) e.off.copy(dueño.g.worldToLocal(_w.copy(desdeMundo))); else e.off.copy(slotDe(dueño, dueño.e.length - 1).p);
    return e;
  }
  const slotDe = (o, i) => o.lugar.menos[i];
  const carga = (o) => N - o.e.length;
  function pintarCargas() {
    OBJ.forEach((o) => o.g.updateMatrixWorld(true)); const at = atras();
    masP.poner((i, q) => { const o = OBJ[Math.floor(i / N)]; return st.cargas && enObjeto(q, o.g, o.lugar.mas[i % N], null, at); });
    menosP.poner((i, q) => {
      const e = electrones[i]; if (!e || (!st.cargas && e.dueño)) return false;
      if (e.dueño) return enObjeto(q, e.dueño.g, slotDe(e.dueño, e.dueño.e.indexOf(e)), e, at);
      q.p.copy(e.off); q.n.set(0, 0, 1); q.lado.set(1, 0, 0); q.d = 9; q.r = e.r; q.curva = 0.8; return true; // por el soporte: siempre de frente
    });
  }

  // papelitos
  const papel = papelitos(tl, PAPELES), papeles = [];
  for (let i = 0; i < PAPELES; i++) {
    const m = papel.objs[i];
    const p0 = new THREE.Vector3(rnd(-4.3, -1.9), MESA + 0.02, rnd(-1.3, 1.3));
    m.position.copy(p0); m.rotation.y = rnd(0, 3);
    papeles.push({ m, p0, estado: 'mesa', k: 0, de: null, lugar: null, giro: new THREE.Quaternion(), desde: new THREE.Vector3(), vy: 0 });
  }
  const etPapel = letrero('Papelitos', 0.38); etPapel.position.set(-3.1, -2.2, 1.6); raiz.add(etPapel);

  // etiquetas de carga
  const etq = {};
  OBJ.forEach(o => { etq[o.id] = letrero('', 0.44); etq[o.id].userData.prio = 2; etq[o.id].userData.ocluible = true; raiz.add(etq[o.id]); });
  // para que un rótulo no se dibuje encima de un globo que está más cerca de la cámara
  if (app.letreros) app.letreros.esferas = () => [rojo, azul].map((o) => ({ p: o.g.getWorldPosition(new THREE.Vector3()), r: RB }));
  const TXT_PISTA = 'Arrastre el globo rojo y frótelo contra la lana (o use «Frotar»)';
  const pista = letrero(TXT_PISTA, 0.55, { color: '#1E5AA8', borde: '#9DB8E8' });
  pista.userData.prio = 3;
  pista.position.set(0, 7.2, 0); raiz.add(pista);
  function ponerEtiquetas() {
    OBJ.forEach(o => {
      const q = carga(o);
      const t = q === 0 ? `${o.nombre}: ${o === lana ? 'neutra' : 'neutro'}` : `${o.nombre}: ${q > 0 ? '+' : '−'}${Math.abs(q)}`;
      cambiarTexto(etq[o.id], t, { ...OPT, color: q < 0 ? '#1E5BC6' : q > 0 ? '#C8323C' : '#17202E' });
    });
  }

  function reiniciar() {
    electrones.length = 0; st.frota = null; soltar();
    OBJ.forEach(o => { o.e = []; o.v.set(0, 0, 0); o.p.copy(LUGAR[o.id]); });
    OBJ.forEach(o => { for (let i = 0; i < N; i++) nuevoE(o); });
    papeles.forEach(p => { p.estado = 'mesa'; p.de = null; p.m.position.copy(p.p0); p.m.rotation.set(0, rnd(0, 3), 0); });
    st.acc = {}; st.pista = 0;
    cambiarTexto(pista, TXT_PISTA, { ...OPT, color: '#1E5AA8', borde: '#9DB8E8' });
    colocar(); ponerEtiquetas(); pintarCargas(); papel.pintar();
  }

  /* panel y controles */
  app.panel.append(
    texto('Hace más de 2500 años, <b>Tales de Mileto</b> notó que el ámbar frotado atraía pelusas. En griego, ámbar se dice <i>élektron</i>.'),
    seccion('Pruebe con el mouse o el dedo', lista([
      'Frote un globo contra la lana (arrastrándolo, o con el botón «Frotar»): pasan <b>electrones</b> de la lana al globo.',
      'Acerque el globo cargado a los papelitos.',
      'Cargue los dos globos y acérquelos. Después acerque la lana.',
      'Toque el soporte de metal con un globo cargado.',
      'Empuje el globo azul con el rojo y aléjelo: su peso lo devuelve a su lugar.',
    ])),
    texto('Cargas iguales se repelen y distintas se atraen. Un objeto cargado también atrae a uno neutro, porque reordena un poco sus cargas. En 1874, George Stoney llamó <b>electrones</b> a estas partículas.', 'suave'),
  );
  controlesPantalla(app,
    interruptor('Ver las cargas (+ y −)', true, (v) => { st.cargas = v; }),
    boton('Frotar el globo rojo', () => { soltar(); st.frota = { t: 0 }; app.despertar(4000); }),
    boton('Reiniciar', () => reiniciar()));

  const soltar = () => { st.arrastre = null; OBJ.forEach((o) => { o.mano = null; }); };
  // distancia de un punto a la lana
  const enLana = (p) => Math.hypot(Math.max(Math.abs(p.x - lana.p.x) - LANA.w, 0), Math.max(Math.abs(p.y - lana.p.y) - LANA.h, 0), Math.max(Math.abs(p.z - lana.p.z) - LANA.d, 0));
  const enMetal = (p) => Math.min(...BARRAS.map(({ a, b, r }) => Math.hypot(Math.max(a.x - p.x, p.x - b.x, 0), Math.max(a.y - p.y, p.y - b.y, 0), p.z) - r));

  const _r = new THREE.Vector3(), _n = new THREE.Vector3(), _g = new THREE.Quaternion();
  function colocar() {
    OBJ.forEach(o => o.g.position.copy(o.p));
    // globo azul: con el hilo tirante, el nudo apunta al clavo; con el hilo flojo se endereza
    _r.copy(PIVOTE).sub(azul.p); const d = _r.length(), tenso = suave(THREE.MathUtils.clamp((d / LARGO - 0.7) / 0.3, 0, 1));
    _r.normalize().multiplyScalar(tenso).add(_n.set(0, 1.0001 - tenso, 0)).normalize();
    azul.g.rotation.z = Math.PI + Math.atan2(-_r.x, _r.y);
    hiloAzul.poner(curvaHilo(PIVOTE, _n.copy(azul.p).addScaledVector(_r, NUDO), LARGO - NUDO, hiloAzul.n));
    rojo.g.rotation.z = st.incl;
    _r.set(Math.sin(st.incl), -Math.cos(st.incl), 0).multiplyScalar(NUDO).add(rojo.p);
    hiloRojo.poner(curvaHilo(_r, _n.set(_r.x + st.incl * 1.2, _r.y - COLA, _r.z), COLA + 0.02, hiloRojo.n));
    etq.lana.position.set(lana.p.x, lana.p.y + 1.0, lana.p.z + 0.4);
    etq.rojo.position.set(rojo.p.x, rojo.p.y + 1.75, rojo.p.z + 0.4);
    etq.azul.position.set(azul.p.x, azul.p.y - 1.75, 0.4);
  }

  function fuerzaSobre(a, F) {
    const qa = carga(a);
    _n.set(0, 0, 0);
    for (const b of OBJ) {
      if (b === a) continue;
      const qb = carga(b);
      _r.copy(a.p).sub(b.p); if (b === lana) _r.y -= LANA.h;
      const d = Math.max(_r.length(), 1.7);
      _r.normalize();
      if (qa && qb) _n.addScaledVector(_r, K * qa * qb / (d * d));
      else if (qa || qb) _n.addScaledVector(_r, -K2 * (qa || qb) ** 2 / (d * d * d));
    }
    _n.clampLength(0, FMAX); F.x = _n.x; F.y = _n.y; F.z = _n.z;
  }

  function transferir(globo) {
    if (lana.e.length <= 1 || globo.e.length >= N + MAX_EXTRA) return false;
    const e = lana.e.pop();
    lana.g.updateMatrixWorld(true); globo.g.updateMatrixWorld(true);
    if (atras()) e.off.z *= -1;
    globo.g.worldToLocal(lana.g.localToWorld(e.off)); // sigue en el mismo lugar del espacio y de ahí viaja hasta su sitio en el globo
    e.dueño = globo; globo.e.push(e);
    return true;
  }

  reiniciar();
  encuadrar(app, [-10, MESA - 0.4, -1.2], [10, 7.6, 1.2], [0, 0.1, 1], 1.03);

  const _pt = new THREE.Vector3(), _dir = new THREE.Vector3();
  const _caja = new THREE.Box3();
  // qué hay bajo el puntero o el dedo: el más cercano a quien mira
  const tocar = (ray) => {
    let mejor = null, cerca = Infinity;
    for (const o of [rojo, azul]) if (ray.ray.distanceToPoint(o.p) < RB * 1.12) { const d = _r.copy(o.p).sub(ray.ray.origin).dot(ray.ray.direction); if (d < cerca) { cerca = d; mejor = o; } }
    _caja.min.set(lana.p.x - LANA.w, lana.p.y - LANA.h - 0.1, lana.p.z - LANA.d); _caja.max.set(lana.p.x + LANA.w, lana.p.y + LANA.h + 0.3, lana.p.z + LANA.d);
    if (ray.ray.intersectBox(_caja, _r) && _r.distanceTo(ray.ray.origin) < cerca) mejor = lana;
    return mejor;
  };
  // lugar del espacio (en el mundo) donde cae el rayo, sobre el plano del arrastre
  const puntoEn = (ray, plano) => ray.ray.intersectPlane(plano, _pt);

  app.extra.globo = {
    centro: (id = 'rojo') => { const o = OBJ.find((x) => x.id === id) || rojo; return o.g.getWorldPosition(new THREE.Vector3()).toArray(); },
    // distancia media entre cada carga y el lugar del globo (o la lana) donde tiene que estar: casi cero aun en pleno arrastre
    atrasoCargas: () => {
      const con = electrones.filter((e) => e.dueño);
      return con.reduce((s, e) => s + e.off.distanceTo(slotDe(e.dueño, e.dueño.e.indexOf(e)).p), 0) / Math.max(1, con.length);
    },
    carga: (id) => carga(OBJ.find((x) => x.id === id) || rojo),
    frotando: () => !!st.frota,
    aire: () => 0 - fisica.masMetido(), // lo que falta para que algo se toque (nunca negativo)
  };

  // «Frotar» en el Modo docente deja siempre la misma carga; después los dos globos cargados se acercan
  const cargar = (o, n) => { while (carga(o) > -n && transferir(o)); ponerEtiquetas(); };
  Object.assign(app.ganchos, {
    momento: (k) => {
      reiniciar(); app.despertar(4000);
      if (k === 2) st.frota = { t: 0, hasta: 4 };
      if (k < 3) return;
      cargar(rojo, 4); cargar(azul, 3);
      rojo.p.set(-0.2, 1.3, 0); st.pista = 2;
      colocar();
    },
    corriendo: () => !!st.frota, asienta: () => !!st.frota || fisica.vivo(), // con «Todo quieto», lo que se echó a andar termina antes de detenerse
    completar: () => { for (let g = 0; g < 400 && st.frota; g++) escena.actualizar(1 / 60, st.t); },
  });
  const escena = {
    alPasar(ray) { return !!tocar(ray); },
    alPresionar(ray) {
      const o = tocar(ray);
      if (!o) return false;
      // plano frente a la cámara, a la profundidad del objeto (el globo azul cuelga de un hilo: solo se mueve en su plano)
      app.camera.getWorldDirection(_dir);
      const plano = o === azul ? PLANO : new THREE.Plane().setFromNormalAndCoplanarPoint(_dir.clone(), o.p);
      if (!puntoEn(ray, plano)) return false;
      st.frota = null; soltar();
      st.arrastre = { o, plano, off: o.p.clone().sub(_pt) };
      o.mano = { p: o.p.clone(), k: 18 };
      app.despertar(1500);
      return true;
    },
    alArrastrar(ray) {
      if (!st.arrastre || !puntoEn(ray, st.arrastre.plano)) return;
      const { o, off } = st.arrastre;
      o.mano.p.copy(_pt).add(off).clamp(o.min, o.max);
      app.despertar(1500);
    },
    alSoltar() { soltar(); app.despertar(1500); },
    actualizar(dt, t) {
      st.t += dt;
      pista.visible = st.pista < 2 && !app.ajustes.docente; // en la sala mandan los momentos
      dt = Math.min(dt, 0.05); // si la pestaña estuvo detenida, nada se teletransporta
      const arr = st.arrastre;
      // «Frotar»: el globo rojo va a la lana y la recorre de un lado a otro
      if (st.frota && !arr) {
        st.frota.t += dt;
        if (st.frota.t > 3) { if (st.frota.hasta) cargar(rojo, st.frota.hasta); st.frota = null; rojo.mano = null; }
        else rojo.mano = { p: _pt.set(lana.p.x + Math.sin(st.frota.t * 5.5) * 1.05, lana.p.y + LANA.h + RB - 0.05, lana.p.z).clamp(rojo.min, rojo.max), k: st.frota.t < 0.7 ? 5 : 18 };
      }
      fisica.avanzar(dt, { fuerza: fuerzaSobre });
      st.incl += (THREE.MathUtils.clamp(-rojo.v.x * 0.03, -0.25, 0.25) - st.incl) * Math.min(1, dt * 10);
      colocar();
      if (st.frota || fisica.vivo() || Math.abs(st.incl) > 0.002) app.despertar(400);

      // frotar: globo en contacto con la lana y moviéndose respecto de ella (la carga sube con el camino recorrido en contacto)
      let paso = false;
      for (const b of [rojo, azul]) {
        const enContacto = enLana(b.p) < RB + 0.18;
        const vrel = b.v.clone().sub(lana.v).length();
        if (enContacto && vrel > 0.5) sonido.tocar('roce', { nivel: Math.min(1, 0.4 + vrel * 0.12) });
        // rebote: iba rápido hacia un lado y de golpe va hacia el otro
        const v0 = b.vAntes || (b.vAntes = b.v.clone()), rap = v0.length();
        if (!enContacto && rap > 1.2 && b.v.dot(v0) < -0.3 * rap * b.v.length() && b.v.length() > 0.4) sonido.tocar('rebote', { x: b === rojo ? 0.4 : 0.6, nivel: Math.min(1, rap / 5) });
        v0.copy(b.v);
        if (enContacto && vrel > 0.5) {
          st.acc[b.id] = (st.acc[b.id] || 0) + vrel * dt;
          if (st.acc[b.id] > 1.4) { st.acc[b.id] = 0; if (!(st.frota && carga(b) <= -st.frota.hasta) && transferir(b)) paso = true; }
        }
        // tocar el metal descarga el globo (los electrones se van por el soporte)
        const tocaMetal = enMetal(b.p) < RB + 0.06;
        if (tocaMetal && carga(b) !== 0) {
          st.descargaT += dt;
          if (st.descargaT > 0.22) {
            st.descargaT = 0; sonido.tocar(Math.abs(carga(b)) === 1 ? 'chispa' : 'chispa:chica');
            if (carga(b) < 0) { const e = b.e.pop(); e.huye = new THREE.Vector3(POSTE_X, MESA, 0.2); e.dueño = null; b.g.localToWorld(e.off); }
            else nuevoE(b, new THREE.Vector3(POSTE_X, MESA, 0));
            ponerEtiquetas();
            if (carga(b) === 0) aviso('El metal conduce: las cargas del globo se fueron por el soporte y quedó neutro.', 'info', 4000, { explica: true });
          }
        }
      }
      if (paso) {
        sonido.tocar('chispa:chica');
        ponerEtiquetas();
        if (st.pista === 0) { st.pista = 1; cambiarTexto(pista, 'Ahora acerque el globo a los papelitos o al globo azul', { ...OPT, color: '#1E5AA8', borde: '#9DB8E8' }); }
      }
      if (st.pista === 1 && papeles.some(p => p.estado !== 'mesa')) st.pista = 2;

      // electrones: son hijos de su objeto, así que ya van pegados a él; solo los que cambian de objeto viajan a su lugar
      // (con la misma rapidez que el globo, dt * 18) y los que se van por el metal
      for (let i = electrones.length - 1; i >= 0; i--) {
        const e = electrones[i];
        if (!e.dueño) {
          e.off.lerp(e.huye, Math.min(1, dt * 4)); app.despertar(300);
          if (e.off.distanceTo(e.huye) < 0.2) electrones.splice(i, 1);
          continue;
        }
        acercarCarga(e, slotDe(e.dueño, e.dueño.e.indexOf(e)), Math.min(1, dt * 18));
      }
      pintarCargas();

      // papelitos: los atrae un objeto cargado que pasa cerca
      papeles.forEach(p => {
        if (p.estado === 'mesa') {
          for (const o of OBJ) {
            const q = Math.abs(carga(o));
            if (q < 2 || (o.tipo === 'lana' && o.p.y < MESA + LANA.h + 0.4)) continue;
            const pegados = papeles.filter(x => x.de === o && x.estado !== 'cae').length;
            if (pegados >= 7) continue;
            const dist = o.tipo === 'lana' ? enLana(p.m.position) : p.m.position.distanceTo(o.p) - RB;
            if (dist < 0.45 + q * 0.24) {
              p.estado = 'vuela'; p.de = o; p.k = 0; p.desde.copy(p.m.position);
              p.giro.copy(p.m.quaternion);
              p.lugar = o.tipo === 'lana' ? { p: new THREE.Vector3(rnd(-1.2, 1.2), -LANA.h - 0.04, rnd(-0.6, 0.6)), q: new THREE.Quaternion() }
                : pegarPapel(o.g, p.m.position.clone().sub(o.p).normalize().multiplyScalar(RB).add(_n.set(rnd(-0.25, 0.25), 0, rnd(-0.25, 0.3))).add(o.p), rnd(0, 3));
              break;
            }
          }
        } else if (p.estado === 'vuela' || p.estado === 'pegado') {
          if (Math.abs(carga(p.de)) < 2) { p.estado = 'cae'; p.vy = 0; return; }
          // pegado queda acostado sobre la goma y se mueve con ella
          const meta = _n.copy(p.lugar.p).applyMatrix4(p.de.g.matrixWorld), giro = _g.copy(p.de.g.quaternion).multiply(p.lugar.q);
          if (p.estado === 'vuela') { p.k = Math.min(1, p.k + dt * 3); p.m.position.lerpVectors(p.desde, raiz.worldToLocal(meta), p.k * p.k); p.m.quaternion.slerpQuaternions(p.giro, giro, suave(p.k)); if (p.k >= 1) p.estado = 'pegado'; }
          else { p.m.position.copy(raiz.worldToLocal(meta)); p.m.quaternion.copy(giro); }
        } else if (p.estado === 'cae') {
          p.vy -= G * dt; p.m.position.y += p.vy * dt;
          if (p.m.position.y <= MESA + 0.02) { p.m.position.y = MESA + 0.02; p.estado = 'mesa'; p.de = null; p.m.rotation.set(0, p.m.rotation.y, 0); }
        }
        if (p.estado === 'cae' || p.estado === 'vuela') app.despertar(300);
      });
      papel.pintar();
    },
    salir() { tl.salir(); if (app.letreros) app.letreros.esferas = null; app.extra.globo = null; },
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
  return escena;
}
