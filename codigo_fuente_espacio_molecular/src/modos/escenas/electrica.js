// La naturaleza eléctrica de la materia: al frotar, los electrones pasan de un cuerpo a otro.
// Cargas iguales se repelen y cargas distintas se atraen (de Tales de Mileto a Stoney).
import * as THREE from 'three';
import { h, seccion, boton, segmentado, aviso, instruccion } from '../../ui.js';
import { spriteTexto, cambiarTexto } from '../../graficos.js';
import { texto, lista, letrero, encuadrar, rnd, guardaRespuesta } from '../comun.js';
import { suave } from './util.js';
import { taller } from './taller.js';
import { mesa as crearMesa } from '../../piezas.js';
import { crearColgantes, curvaHilo } from '../../pendulo_calc.js';
import { RB, CLAVO, LARGO_2, FRENO_2, LANA, fuerzaCargas } from '../../globos_datos.js';
import { VIVO, NUDO, globo as crearGlobo, cuerda, lana as crearLana, barraColgar, papelitos, cargas, lugarFrente } from './kit_globos.js';
import { sonido } from '../../sonido.js';

const N = 10; // electrones (y protones) que se dibujan en cada objeto neutro
const FROTA = 2.5; // segundos que dura el frotado, también en el atajo de los otros experimentos
const OPT_Q = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 900, padding: 16, depthTest: false, orden: 20 };

const REPOSO = { frotar: [0, 1.9, 0], papelitos: [0, 0.4, 0.2] }, CERCA_Y = -1.25; // dónde queda el globo cuando nadie lo mueve
const MESON = -2.975, LANA_Y = -1.6, LANA_X = 4.6; // la cubierta de la mesa y la lana de cada experimento
const GUIA = '<b>Tome el globo</b> con el mouse o el dedo y muévalo.';

export function escenaElectrica(app, grupo) {
  const st = { modo: 'frotar', q: 0, frotando: 0, t: 0, papeles: [], arrastre: null, roce: 0, suelto: false };
  const tl = taller(grupo), raiz = tl.raiz;

  // los globos se mueven con la física de pendulo_calc.js: peso, hilo y choques
  const cuerpo = (g) => ({ g, r: RB, p: g.position, v: new THREE.Vector3(), mano: null, cuerda: null });
  const globo = crearGlobo(tl, VIVO.rojo), globo2 = crearGlobo(tl, VIVO.azul), A = cuerpo(globo), B = cuerpo(globo2);
  const hilos = [cuerda(tl), cuerda(tl)];
  const lana = crearLana(tl, LANA);
  const barras = { globos: barraColgar(tl, { x0: -1.7, x1: 1.7, y: CLAVO.y, ganchos: [0] }), lana: barraColgar(tl, { x0: -1.7, x1: LANA_X + 1.1, y: CLAVO.y, ganchos: [0, LANA_X] }) };
  const hiloLana = cuerda(tl); hiloLana.poner(curvaHilo({ x: LANA_X, y: CLAVO.y, z: 0 }, { x: LANA_X, y: -0.8 + LANA.w, z: 0 }, 1, hiloLana.n));
  let fisica = null;

  // las cargas van en el sistema de su objeto: se mueven con él en el mismo cuadro
  // de los 26 lugares del frente, 10 son de los protones y 16 de los electrones (los 6 últimos, para los que lleguen al frotar)
  const frente = Array.from({ length: 2 * N + 6 }, (_, i) => i), deMas = frente.filter((i) => i % 5 === 1 || i % 5 === 3), libres = frente.filter((i) => !deMas.includes(i));
  const mas = deMas.map((i) => lugarFrente(i, 26)), menos = libres.map((_, j) => lugarFrente(libres[(j * 7) % libres.length], 26));
  const enLana = (i, corre) => new THREE.Vector3(-1.3 + (i % 5) * 0.58 + corre, LANA.h + 0.12, i < 5 ? 0.75 : 0.15);
  const slotsGlobo = (i) => menos[i], slotsLana = (i) => lanaMenos[i], lanaMas = Array.from({ length: N }, (_, i) => enLana(i, 0)), lanaMenos = Array.from({ length: N }, (_, i) => enLana(i, 0.29));
  const masP = cargas(tl, app, '+', 3 * N, { r: 0.165 }), menosP = cargas(tl, app, '−', 4 * N, { r: 0.165 });

  const qGlobo = spriteTexto('Globo: neutro (0)', 0.42, OPT_Q), qLana = spriteTexto('Lana: neutra (0)', 0.42, OPT_Q);
  raiz.add(qGlobo, qLana);
  const titulo = letrero('', 0.5); raiz.add(titulo);

  // electrones: cada uno pertenece a la lana o al globo. El segundo globo muestra los mismos que el primero
  const elec = [], _w = new THREE.Vector3();
  const objDe = (d) => (d === 'lana' ? lana : globo);
  const slot = (e) => (e.dueño === 'lana' ? slotsLana(e.i) : slotsGlobo(e.i));
  for (let i = 0; i < N; i++) for (const dueño of ['lana', 'globo']) { const e = { dueño, i }; e.off = slot(e).clone(); elec.push(e); }
  // el electrón cambia de dueño sin moverse del lugar donde está; de ahí viaja al que le toca
  function pasar(e, dueño, i) {
    if (e.dueño !== dueño) { [lana, globo].forEach((o) => o.updateMatrixWorld(true)); objDe(e.dueño).localToWorld(e.off); objDe(dueño).worldToLocal(e.off); }
    e.dueño = dueño; e.i = i;
  }
  function pintarCargas() {
    const m = st.modo, dos = m === 'globos';
    [lana, globo, globo2].forEach((o) => o.updateMatrix());
    masP.poner((i) => { const k = i % N; if (i < N) return _w.copy(mas[k]).applyMatrix4(globo.matrix); if (i < 2 * N) return dos ? _w.copy(mas[k]).applyMatrix4(globo2.matrix) : null; return lana.visible ? _w.copy(lanaMas[k]).applyMatrix4(lana.matrix) : null; });
    menosP.poner((i) => {
      if (i < 2 * N) { const e = elec[i], o = objDe(e.dueño); return o.visible ? _w.copy(e.off).applyMatrix4(o.matrix) : null; }
      return dos && i - 2 * N < N - st.q ? _w.copy(menos[i - 2 * N]).applyMatrix4(globo2.matrix) : null;
    });
  }

  // papelitos sobre la mesa
  const mesa = crearMesa(tl, { ancho: 9, fondo: 4, alto: 0.3, y: MESON, tono: VIVO.madera }).g;
  const papel = papelitos(tl, 16);
  for (let i = 0; i < 16; i++) {
    const m = papel.objs[i], p0 = new THREE.Vector3(rnd(-2.4, 2.4), MESON + 0.02, rnd(-1.2, 1.4));
    m.position.copy(p0); m.rotation.y = rnd(0, 3);
    st.papeles.push({ m, p0, estado: 'mesa', k: 0, destino: null });
  }

  // panel
  const cuerpoModo = h('div');
  app.panel.append(
    texto('Hace más de 2500 años, <b>Tales de Mileto</b> notó que el ámbar frotado con piel atraía objetos pequeños. En griego, ámbar se dice <i>élektron</i>: de ahí vienen las palabras <b>electricidad</b> y <b>electrón</b>.'),
    seccion('Experimento', segmentado([['frotar', 'Frotar'], ['papelitos', 'Papelitos'], ['globos', 'Dos globos'], ['lana', 'Globo y lana']], st.modo, (v) => poner(v)), cuerpoModo),
    seccion('Lo que muestra el modelo', lista([
      'Toda la materia tiene cargas: protones (+) en los núcleos y electrones (−) a su alrededor. Si hay igual cantidad, el cuerpo es <b>neutro</b>.',
      'Al frotar, algunos <b>electrones pasan</b> de la lana al globo. Los protones no se mueven: están en el núcleo.',
      'El globo queda con electrones de más (carga −) y la lana con electrones de menos (carga +).',
      'Cargas <b>iguales se repelen</b> y cargas <b>distintas se atraen</b>.',
    ])),
    texto('Estas observaciones hicieron pensar que el átomo tenía partes con carga. En 1874 George Stoney propuso llamar <b>electrones</b> a esas partículas, y en 1897 Thomson las detectó.', 'suave'),
  );

  function ponerCuerpo() {
    cuerpoModo.innerHTML = '';
    const q = st.q;
    if (st.modo === 'frotar') cuerpoModo.append(
      texto('Tome el globo y frótelo contra la lana, o use el botón. Cuente los electrones que pasan de uno a otro.'),
      h('div', { class: 'acciones' }, boton('Frotar', () => frotar(), 'primario'), boton('Descargar (tocar con la mano)', () => descargar())));
    else if (st.modo === 'papelitos') cuerpoModo.append(
      texto(q ? `El globo tiene carga ${q}: atrae los papelitos. En cada papel, sus electrones se corren un poco y el lado más cercano queda positivo. Tome el globo y páselo por encima.` : 'El globo está neutro: no atrae nada. Vuelva a “Frotar” o use el botón.'),
      h('div', { class: 'acciones' }, boton('Frotar y acercar', () => { if (!st.q) frotar(); }, 'primario'), boton('Soltar los papelitos', () => soltarPapeles())));
    else if (st.modo === 'globos') cuerpoModo.append(texto(q ? 'Los dos globos se frotaron con lana: ambos tienen carga negativa y <b>se repelen</b>. Acerque uno al otro con la mano y suéltelo.' : 'Los globos están neutros y cuelgan juntos. Frótelos para ver qué pasa.'),
      h('div', { class: 'acciones' }, boton('Frotar los dos globos', () => { if (!st.q) frotar(); }, 'primario'), boton('Descargar', () => descargar())));
    else cuerpoModo.append(texto(q ? 'El globo (−) y la lana (+) tienen cargas distintas: <b>se atraen</b>. Aleje el globo con la mano y suéltelo.' : 'Frote el globo con la lana y luego acérquelos.'),
      h('div', { class: 'acciones' }, boton('Frotar', () => { if (!st.q) frotar(); }, 'primario'), boton('Descargar', () => descargar())));
  }

  // lo que ocupa cada experimento durante toda su animación (globo arriba y abajo, hilos separados y el letrero más largo)
  const VISTAS = {
    frotar: [[-4.4, -3.2, -0.6], [7.2, 4.5, 0.6], [0, 0.15, 1], 1.02],
    papelitos: [[-4.6, -3.4, -0.8], [7.2, 3.2, 0.8], [0, 0.15, 1], 1.02],
    globos: [[-5, -2.9, -0.6], [5, 6.2, 0.6], [0, 0.1, 1], 1.02],
    lana: [[-5, -2.9, -0.6], [5.8, 6.2, 0.6], [0, 0.1, 1], 1.02],
  };
  // el montaje de cada experimento: de dónde cuelga cada globo y con qué puede chocar
  function armar(m) {
    const cuelga = m === 'globos' || m === 'lana', caja = [];
    st.arrastre = null; A.mano = B.mano = null;
    for (const c of [A, B]) { c.v.set(0, 0, 0); c.plano = cuelga; c.cuerda = cuelga ? { p: CLAVO, L: LARGO_2 } : null; c.min = cuelga ? { x: -9, y: MESON, z: 0 } : { x: -3.8, y: MESON + RB + 0.45, z: -1 }; c.max = cuelga ? { x: 9, y: CLAVO.y, z: 0 } : { x: 3.8, y: 3, z: 1.2 }; }
    lana.rotation.z = m === 'lana' ? Math.PI / 2 : 0;
    lana.position.set(...(m === 'lana' ? [LANA_X, -0.8, 0] : [0, LANA_Y, 0]));
    if (m === 'frotar') { A.min.y = LANA_Y + LANA.h + RB - 0.1; caja.push({ p: lana.position, ...LANA }); }
    if (m === 'lana') caja.push({ p: lana.position, w: LANA.h, h: LANA.w, d: LANA.d });
    mesa.position.y = m === 'frotar' ? LANA_Y - LANA.h : MESON;
    const lado = m === 'globos' ? Math.max(1.23, Math.sin(st.q ? 0.55 : 0) * LARGO_2) : 0;
    if (cuelga) { const y = CLAVO.y - Math.sqrt(LARGO_2 ** 2 - lado ** 2); A.p.set(-lado, y, 0); B.p.set(lado, y, 0); } else A.p.clamp(A.min, A.max);
    fisica = crearColgantes({ cuerpos: m === 'globos' ? [A, B] : [A], cajas: caja, freno: FRENO_2 });
  }
  // las cargas de los dos globos se repelen; la del globo y la de la lana se atraen
  function fuerza(c, F) {
    if (!st.q) return;
    if (st.modo === 'globos') { const o = c === A ? B : A, d = c.p.distanceTo(o.p), f = fuerzaCargas(st.q, st.q, d); F.x = (c.p.x - o.p.x) / d * f; F.y = (c.p.y - o.p.y) / d * f; }
    else if (st.modo === 'lana') { const dx = LANA_X - LANA.h - c.p.x; F.x = -fuerzaCargas(st.q, -st.q, Math.max(1, Math.abs(dx))) * Math.sign(dx); }
  }
  function poner(m) {
    st.modo = m; st.suelto = false;
    if (m !== 'papelitos') soltarPapeles(true);
    globo2.visible = m === 'globos';
    lana.visible = m === 'frotar' || m === 'lana';
    mesa.visible = m === 'papelitos' || m === 'frotar';
    st.papeles.forEach(p => { p.m.visible = m === 'papelitos'; });
    barras.globos.visible = m === 'globos'; barras.lana.visible = hiloLana.malla.visible = m === 'lana';
    hilos[0].malla.visible = m === 'globos' || m === 'lana'; hilos[1].malla.visible = m === 'globos';
    armar(m);
    cambiarTexto(titulo, { frotar: 'Frotar el globo con lana', papelitos: 'Un globo cargado atrae papelitos', globos: 'Dos globos con la misma carga', lana: 'Globo (−) y lana (+)' }[m], { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18 });
    ponerCuerpo();
    encuadrar(app, ...VISTAS[m]);
  }

  function frotar() {
    if (st.frotando > 0) return;
    soltar(); st.frotando = FROTA; st.pasos = 0; app.despertar(3000);
  }
  // un electrón cada 0,4 s mientras se frota (hasta 6)
  function frotado() {
    const pasadas = Math.floor((FROTA - st.frotando) / 0.4);
    if (pasadas > st.pasos && st.q > -6) { st.pasos = pasadas; pasarUno(); }
  }
  function pasarUno() {
    const e = elec.find(x => x.dueño === 'lana');
    if (!e) return;
    pasar(e, 'globo', elec.filter(x => x.dueño === 'globo').length);
    st.q -= 1; ponerCargas(); sonido.tocar('chispa:chica', { nivel: 0.6 });
  }
  function descargar() {
    if (st.q) sonido.tocar('chispa:chica');
    // los que ganó el globo vuelven a la lana, y cada uno toma un lugar
    let il = 0, ig = 0; elec.forEach((e) => { const d = e.dueño === 'globo' && e.i >= N ? 'lana' : e.dueño; pasar(e, d, d === 'lana' ? il++ : ig++); });
    app.despertar(1500);
    st.q = 0; ponerCargas(); soltarPapeles(); ponerCuerpo();
  }
  function soltarPapeles(inmediato) {
    st.papeles.forEach(p => { p.estado = 'mesa'; p.k = 0; if (inmediato) { p.m.position.copy(p.p0); } });
  }
  function ponerCargas() {
    const q = st.q;
    cambiarTexto(qGlobo, q ? `Globo: ${-q} electrones de más (carga ${q})` : 'Globo: neutro (0)', OPT_Q);
    cambiarTexto(qLana, q ? `Lana: ${-q} electrones de menos (carga +${-q})` : 'Lana: neutra (0)', OPT_Q);
  }

  const soltar = () => { st.arrastre = null; A.mano = B.mano = null; };
  poner('frotar'); ponerCargas();
  const guia = instruccion(app, GUIA);

  // el rótulo de la carga: al lado del globo; mientras lo mueven, encima
  function rotular(dt, arr, sube) {
    const p = globo.position;
    if (arr) _v.set(THREE.MathUtils.clamp(p.x, -1.2, 3.4), p.y + 1.85, 0); else _v.set(p.x + 4.2, p.y + sube, 0);
    if (st.suelto === arr) qGlobo.position.copy(_v); else { qGlobo.position.lerp(_v, Math.min(1, dt * 9)); if (qGlobo.position.distanceTo(_v) < 0.05) st.suelto = arr; }
  }

  const _v = new THREE.Vector3(), _pt = new THREE.Vector3(), _n = new THREE.Vector3();
  const FRENTE = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  // el globo que está bajo el puntero o el dedo
  const tocado = (ray) => (st.modo === 'globos' ? [A, B] : [A]).filter((c) => ray.ray.distanceToPoint(c.p) < RB * 1.15).sort((a, b) => ray.ray.distanceToPoint(a.p) - ray.ray.distanceToPoint(b.p))[0] || null;
  app.extra.electrica = {
    centro: (i = 0) => [A, B][i].g.getWorldPosition(new THREE.Vector3()).toArray(), carga: () => st.q, modo: () => st.modo, tomado: () => !!st.arrastre,
    aire: () => 0 - fisica.masMetido(), papeles: () => st.papeles.filter((p) => p.estado !== 'mesa').length,
  };
  // Modo docente: el frotado dura un momento; otro Av Pág lo completa
  Object.assign(app.ganchos, { corriendo: () => st.frotando > 0, completar: () => { for (let g = 0; g < 200 && st.frotando > 0; g++) escena.actualizar(1 / 60, st.t); app.despertar(600); } });
  const escena = {
    // tomar el globo detiene el giro de la cámara (interaccion.js) hasta soltarlo
    alPasar(ray) { return !!tocado(ray); },
    alPresionar(ray) {
      const c = tocado(ray);
      if (!c || st.frotando > 0) return false;
      const plano = c.plano ? FRENTE : new THREE.Plane().setFromNormalAndCoplanarPoint(app.camera.getWorldDirection(_n).clone(), c.p);
      if (!ray.ray.intersectPlane(plano, _pt)) return false;
      soltar(); st.arrastre = { c, plano, off: c.p.clone().sub(_pt) }; c.mano = { p: c.p.clone(), k: 20 };
      guia.ocultar(); app.despertar(1500);
      return true;
    },
    alArrastrar(ray) {
      const a = st.arrastre;
      if (!a || !ray.ray.intersectPlane(a.plano, _pt)) return;
      a.c.mano.p.copy(_pt).add(a.off).clamp(a.c.min, a.c.max); app.despertar(1500);
    },
    alSoltar() { soltar(); app.despertar(3000); },
    actualizar(dt, t) {
      dt = Math.min(dt, 0.05); // si la pestaña estuvo detenida, nada salta
      st.t += dt;
      const arr = !!st.arrastre;
      const m = st.modo;
      if (st.frotando > 0) sonido.tocar('roce'); // el roce de la lana, mientras dura el frotado
      if (m === 'frotar') {
        if (st.frotando > 0) {
          const antes = st.frotando; st.frotando = Math.max(0, st.frotando - dt);
          A.mano = { p: _pt.set(Math.sin(st.t * 9) * 1.15, LANA_Y + LANA.h + RB, 0.1), k: 16 };
          // un electrón pasa en cada pasada, hasta 6
          const pasadas = Math.floor((FROTA - st.frotando) / 0.4);
          if (pasadas > st.pasos && st.q > -6) { st.pasos = pasadas; pasarUno(); }
          if (antes > 0 && st.frotando === 0) { aviso(`Pasaron ${-st.q} electrones de la lana al globo.`, 'ok', undefined, { explica: true }); ponerCuerpo(); }
        } else if (!arr) A.mano = { p: _pt.set(...REPOSO.frotar), k: 3 };
        fisica.avanzar(dt);
        // frotando con la mano: pasa un electrón cada cierto roce, hasta 6
        if (arr && globo.position.y < LANA_Y + LANA.h + RB + 0.16 && Math.abs(globo.position.x) < LANA.w + 0.6) {
          const rapidez = Math.hypot(A.v.x, A.v.z);
          st.roce += rapidez * dt; if (rapidez > 0.6) sonido.tocar('roce', { nivel: Math.min(1, 0.4 + rapidez * 0.12) });
          if (st.roce > 1.3 && st.q > -6) { st.roce = 0; pasarUno(); if (st.q === -6) aviso('Pasaron 6 electrones de la lana al globo.', 'ok', undefined, { explica: true }); }
        }
        rotular(dt, arr, 0.6);
        qLana.position.set(0, lana.position.y - 1.12, 2.1); // bajo el canto de la mesa
        titulo.position.set(0, 4.2, 0);
      } else if (m === 'papelitos') {
        if (st.frotando > 0) { st.frotando = Math.max(0, st.frotando - dt); frotado(); if (!st.frotando) ponerCuerpo(); }
        if (!arr) A.mano = { p: _pt.set(0, st.q ? CERCA_Y : REPOSO.papelitos[1], 0.2), k: 1.6 };
        fisica.avanzar(dt);
        rotular(dt, arr, 0.8);
        titulo.position.set(0, 2.9, 0);
        // los papelitos cercanos saltan al globo si tiene carga suficiente
        st.papeles.forEach((p, i) => {
          if (p.estado === 'mesa' && st.q <= -3 && i < -st.q * 2 + 2 && p.p0.distanceTo(globo.position) < 1.35 - st.q * 0.3) { p.estado = 'sube'; p.k = 0; p.destino = new THREE.Vector3(rnd(-0.7, 0.7), -RB * 0.92, rnd(-0.4, 0.6)); }
          if (p.estado === 'sube') {
            p.k = Math.min(1, p.k + dt * 1.8);
            const meta = globo.position.clone().add(p.destino);
            p.m.position.lerpVectors(p.p0, meta, suave(p.k)); p.m.rotation.x = p.k * 1.2;
            if (p.k >= 1) p.estado = 'pegado';
          } else if (p.estado === 'pegado') p.m.position.copy(globo.position).add(p.destino);
          else p.m.position.lerp(p.p0, Math.min(1, dt * 4));
        });
      } else {
        if (st.frotando > 0) { st.frotando = Math.max(0, st.frotando - dt); frotado(); if (!st.frotando) ponerCuerpo(); }
        fisica.avanzar(dt, { fuerza });
        if (m === 'globos') {
          qGlobo.position.set(0, -2.6, 0);
          cambiarTexto(qGlobo, st.q ? `Cada globo: carga ${st.q}${guardaRespuesta(app) ? '' : ' → se repelen'}` : 'Globos neutros: cuelgan juntos', OPT_Q);
        } else {
          qGlobo.position.set(-1.5, -2.6, 0);
          cambiarTexto(qGlobo, st.q ? `Globo (${st.q}) y lana (+${-st.q}) → se atraen` : 'Sin carga: no pasa nada', OPT_Q);
        }
        titulo.position.set(0, 5.85, 0);
      }
      titulo.visible = !(arr && (m === 'frotar' || m === 'papelitos')); // mientras se mueve el globo, el rótulo de su carga va arriba de él
      qLana.visible = m === 'frotar';
      // el globo que cuelga lleva el nudo arriba, hacia el clavo; el que se lleva en la mano, abajo
      [A, B].forEach((c, i) => {
        if (!c.cuerda) { c.g.rotation.z += (THREE.MathUtils.clamp(-c.v.x * 0.03, -0.25, 0.25) - c.g.rotation.z) * Math.min(1, dt * 10); return; }
        _v.copy(CLAVO).sub(c.p); const tenso = suave(THREE.MathUtils.clamp((_v.length() / LARGO_2 - 0.7) / 0.3, 0, 1));
        _v.normalize().multiplyScalar(tenso); _v.y += 1.0001 - tenso; _v.normalize();
        c.g.rotation.z = Math.PI + Math.atan2(-_v.x, _v.y);
        if (hilos[i].malla.visible) hilos[i].poner(curvaHilo(CLAVO, _n.copy(c.p).addScaledVector(_v, NUDO), LARGO_2 - NUDO, hilos[i].n));
      });
      // electrones hacia su lugar
      let viaja = 0;
      elec.forEach((e) => { const s = slot(e); e.off.lerp(s, Math.min(1, dt * 5)); viaja = Math.max(viaja, e.off.distanceTo(s)); });
      pintarCargas(); papel.pintar();
      if (viaja > 0.01 || st.frotando > 0 || arr || Math.hypot(A.v.x, A.v.y, A.v.z) > 0.01 || (globo2.visible && Math.hypot(B.v.x, B.v.y) > 0.01)) app.despertar(400);
    },
    salir() { tl.salir(); app.extra.electrica = null; },
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
  return escena;
}
