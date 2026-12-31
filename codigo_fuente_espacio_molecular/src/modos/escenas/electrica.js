// La naturaleza eléctrica de la materia: al frotar, los electrones pasan de un cuerpo a otro.
// Cargas iguales se repelen y cargas distintas se atraen (de Tales de Mileto a Stoney).
import * as THREE from 'three';
import { h, seccion, boton, segmentado, interruptor, aviso, instruccion, menosMovimiento, ponerTexto } from '../../ui.js';
import { spriteTexto, cambiarTexto, cambiarAlto } from '../../graficos.js';
import { texto, lista, letrero, encuadrar, rnd, guardaRespuesta } from '../comun.js';
import { suave } from './util.js';
import { taller, esAlta, esBaja } from './taller.js';
import { mesa as crearMesa } from '../../piezas.js';
import { crearColgantes, curvaHilo } from '../../pendulo_calc.js';
import { salidas, trazar, papelPolarizado } from '../../campo_calc.js';
import { RB, CLAVO, LARGO_2, FRENO_2, FRENO_QUIETO, REBOTE, LANA, fuerzaCargas } from '../../globos_datos.js';
import { VIVO, NUDO, globo as crearGlobo, cuerda, lana as crearLana, barraColgar, papelitos, pegarPapel, cargas, lugaresCargas, lugaresLana, enObjeto, acercarCarga } from './kit_globos.js';
import { dibujoCampo } from './campo.js';
import { sonido } from '../../sonido.js';

const N = 10, PASAN = 6; // electrones (y protones) que se dibujan en cada objeto neutro; cuántos pasan al frotar
const FROTA = 2.5, EMPIEZA = 0.5, CADA = 0.33; // segundos que dura el frotado, cuándo pasa el primer electrón y cada cuánto los que siguen
const OPT_Q = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 900, padding: 16, depthTest: false, orden: 20 };

const MESON = -2.975, LANA_Y = -1.6;        // la cubierta de la mesa de los papelitos y la altura de la lana en «Frotar»
const LANA_X = 4.6, CUELGA_Y = 0.45;        // la lana que cuelga, en «Globo y lana»
const LANA_P = 5.6;                         // la lana sobre la mesa, en «Papelitos»
const LEJOS_Y = 1.15, CERCA_Y = -0.95;      // «Papelitos»: el globo arriba, donde no alcanza a atraerlos, y abajo, donde sí
const BAJO_Y = -1.83, FUERA_Y = -6;         // «Dos globos»: la lana que los frota por abajo, y donde espera
const GUIA = '<b>Tome el globo</b> con el mouse o el dedo y muévalo.';
const conSigno = (q) => `${q < 0 ? '−' : q > 0 ? '+' : ''}${Math.abs(q)}`;
const ESPERA = { frotar: [0, 1.9, 0], papelitos: [0, LEJOS_Y, 0.2] };

export function escenaElectrica(app, grupo) {
  const st = { modo: 'frotar', q: 0, fuerza: 0, frotando: 0, vuelve: 0, pasos: 0, t: 0, arrastre: null, roce: 0, suelto: false, cerca: false, sueltos: false, campo: false, seVe: 0, quieto: 0 };
  const tl = taller(grupo), raiz = tl.raiz;

  // los globos se mueven con la física de pendulo_calc.js: peso, hilo y choques. Siempre con el nudo hacia arriba: por ahí cuelgan o los lleva la mano
  const cuerpo = (g) => ({ g, r: RB, p: g.position, v: new THREE.Vector3(), mano: null, cuerda: null });
  const globo = crearGlobo(tl, VIVO.rojo), globo2 = crearGlobo(tl, VIVO.azul), A = cuerpo(globo), B = cuerpo(globo2);
  globo.rotation.z = globo2.rotation.z = Math.PI;
  const hilos = [cuerda(tl), cuerda(tl)];
  const lana = crearLana(tl, LANA);
  const barras = { globos: barraColgar(tl, { x0: -1.7, x1: 1.7, y: CLAVO.y, ganchos: [0] }), lana: barraColgar(tl, { x0: -1.7, x1: LANA_X + 1.1, y: CLAVO.y, ganchos: [0, LANA_X] }) };
  const hiloLana = cuerda(tl); hiloLana.poner(curvaHilo({ x: LANA_X, y: CLAVO.y, z: 0 }, { x: LANA_X, y: CUELGA_Y + LANA.w, z: 0 }, 1, hiloLana.n));
  let fisica = null;

  // las cargas van en el sistema de su objeto: se mueven con él en el mismo cuadro. De los 26 lugares del globo, 10 son de los protones y 16 de los
  // electrones (los 6 últimos, para los que lleguen al frotar)
  const RC = 0.185, { mas, menos } = lugaresCargas(N, N + PASAN, 0.6, RC), enLana = lugaresLana(N, LANA, 0.145);
  const masP = cargas(tl, app, '+', 3 * N), menosP = cargas(tl, app, '−', 4 * N);

  const qGlobo = spriteTexto('Globo: neutro (0)', 0.42, OPT_Q), qLana = spriteTexto('Lana: neutra (0)', 0.42, OPT_Q);
  // tres cosas distintas, cada una en su lugar: qué hay que hacer va fijo arriba, en la página; el nombre «Globo» acompaña al globo; y la
  // cuenta de sus electrones queda quieta al costado, a la vista también mientras se frota. Los demás letreros le hacen lugar
  const consigna = h('p', { class: 'consigna' }), nombre = letrero('Globo', 0.42);
  qGlobo.userData.prio = qLana.userData.prio = 2; nombre.userData.prio = 1;
  raiz.add(qGlobo, qLana, nombre); app.centro.append(consigna);

  // electrones: cada uno pertenece a la lana o al globo. El segundo globo muestra los mismos que el primero
  const elec = [], ganados = Array(PASAN).fill(0); // ganados: el radio de los que ganó el segundo globo, que aparecen creciendo
  const objDe = (d) => (d === 'lana' ? lana : globo), atras = () => app.camera.position.z < lana.position.z;
  const lugarDe = (e) => (e.dueño === 'lana' ? enLana.menos[e.i] : menos[e.i]);
  for (let i = 0; i < N; i++) for (const dueño of ['lana', 'globo']) { const e = { dueño, i }; e.off = lugarDe(e).p.clone(); e.r = lugarDe(e).r; elec.push(e); }
  // el electrón cambia de dueño sin moverse del lugar donde está; de ahí viaja al que le toca
  function pasar(e, dueño, i) {
    if (e.dueño !== dueño) {
      [lana, globo].forEach((o) => o.updateMatrixWorld(true)); const cara = atras() ? -1 : 1;
      if (e.dueño === 'lana') e.off.z *= cara; objDe(e.dueño).localToWorld(e.off); objDe(dueño).worldToLocal(e.off); if (dueño === 'lana') e.off.z *= cara;
    }
    e.dueño = dueño; e.i = i;
  }
  function pintarCargas() {
    const dos = st.modo === 'globos', at = atras();
    [lana, globo, globo2].forEach((o) => o.updateMatrix());
    masP.poner((i, q) => { const k = i % N; if (i < N) return enObjeto(q, globo, mas[k]); if (i < 2 * N) return dos && enObjeto(q, globo2, mas[k]); return lana.visible && enObjeto(q, lana, enLana.mas[k], null, at); });
    menosP.poner((i, q) => {
      if (i < 2 * N) { const e = elec[i]; return enObjeto(q, objDe(e.dueño), lugarDe(e), e, at); }
      const k = i - 2 * N; if (!dos || k >= N + PASAN) return false;
      enObjeto(q, globo2, menos[k]); if (k >= N) q.r = ganados[k - N]; return true;
    });
  }

  // papelitos sobre la mesa
  const mesas = { frotar: crearMesa(tl, { ancho: 9, fondo: 4, alto: 0.3, y: LANA_Y - LANA.h, tono: VIVO.madera }).g, papelitos: crearMesa(tl, { ancho: 12.2, fondo: 4, alto: 0.3, y: MESON, tono: VIVO.madera }).g };
  mesas.papelitos.position.x += 1.6;
  const papel = papelitos(tl, 16), papeles = papel.objs.map((m) => {
    m.position.set(rnd(-2.4, 2.4), MESON + 0.02, rnd(-1.2, 1.4)); m.rotation.y = rnd(0, 3);
    return { m, p0: m.position.clone(), q0: m.quaternion.clone(), estado: 'mesa', k: 0, vy: 0, desde: new THREE.Vector3(), giro: new THREE.Quaternion(), lugar: null };
  });

  // panel
  const cuerpoModo = h('div'), cuenta = h('p', { class: 'ptxt suave', role: 'status' }), notaCampo = h('p', { class: 'ptxt', hidden: '' });
  const bCampo = interruptor('Ver campo eléctrico', false, (v) => { st.campo = v; decirCampo(); app.despertar(900); }, 'Dibuja las líneas del campo: van de lo positivo a lo negativo');
  app.panel.append(
    texto('Hace más de 2500 años, <b>Tales de Mileto</b> notó que el ámbar frotado con piel atraía objetos pequeños. En griego, ámbar se dice <i>élektron</i>: de ahí vienen las palabras <b>electricidad</b> y <b>electrón</b>.'),
    seccion('Experimento', segmentado([['frotar', 'Frotar'], ['papelitos', 'Papelitos'], ['globos', 'Dos globos'], ['lana', 'Globo y lana']], st.modo, (v) => poner(v)), cuerpoModo, cuenta),
    seccion('Campo eléctrico', bCampo, notaCampo),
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
    const q = st.q, acciones = (...b) => h('div', { class: 'acciones' }, ...b), bajar = () => boton('Descargar (tocar con la mano)', () => descargar());
    if (st.modo === 'frotar') cuerpoModo.append(
      texto('Tome el globo y frótelo contra la lana, o use el botón. Cuente los electrones que pasan de uno a otro.'),
      acciones(boton('Frotar', () => frotar(), 'primario'), bajar()));
    else if (st.modo === 'papelitos') cuerpoModo.append(
      texto(!q ? 'El globo está neutro: al acercarlo, los papelitos se quedan en la mesa. Frótelo con la lana y vuelva a probar.'
        : st.cerca ? 'El globo atrae los papelitos aunque estén neutros: en cada papel, los electrones se corren un poco y el lado más cercano queda positivo.'
          : `El globo ya tiene carga ${conSigno(q)}: la ganó al frotarlo con la lana y la conserva. Aquí arriba está lejos y no alcanza a mover los papelitos.`),
      acciones(...(!q ? [boton('Frotar y acercar', () => { st.cerca = true; frotar(); }, 'primario'), boton(st.cerca ? 'Alejar el globo' : 'Acercar sin frotar', () => acercar(!st.cerca))]
        : [st.cerca ? boton('Soltar los papelitos', () => soltarPapeles(), 'primario') : boton('Atraer los papelitos', () => acercar(true), 'primario'), bajar()])));
    else if (st.modo === 'globos') cuerpoModo.append(texto(q ? 'Los dos globos se frotaron con lana: ambos tienen carga negativa y <b>se repelen</b>. Acerque uno al otro con la mano y suéltelo.' : 'Los globos están neutros y cuelgan juntos. Frótelos para ver qué pasa.'),
      acciones(boton('Frotar los dos globos', () => { if (!st.q) frotar(); }, 'primario'), boton('Descargar', () => descargar())));
    else cuerpoModo.append(texto(q ? 'El globo (−) y la lana (+) tienen cargas distintas: <b>se atraen</b>. Aleje el globo con la mano y suéltelo.' : 'Frote el globo con la lana y luego acérquelos.'),
      acciones(boton('Frotar', () => { if (!st.q) frotar(); }, 'primario'), boton('Descargar', () => descargar())));
    // la carga no se crea ni se pierde: lo que gana uno es lo que pierde el otro
    const g = st.modo === 'globos' ? 2 : 1;
    ponerTexto(cuenta, q ? `${g > 1 ? 'Cada globo' : 'Globo'}: ${conSigno(q)} · Lana: +${-q * g}. La suma sigue siendo 0: los electrones solo cambiaron de lugar.` : 'Globo: 0 · Lana: 0. Nada ha pasado todavía de un cuerpo al otro.');
    decirCampo();
  }
  function decirCampo() {
    notaCampo.hidden = !st.campo; if (!st.campo) return;
    ponerTexto(notaCampo, !st.q ? 'Sin carga de más no hay campo que dibujar. Frote el globo para verlo aparecer.'
      : { frotar: 'Las flechas van de lo positivo (la lana) a lo negativo (el globo). Donde las líneas están más juntas, la fuerza es mayor.',
        papelitos: 'Las líneas llegan al globo porque es negativo. Las que pasan por un papelito son las que lo tiran hacia arriba.',
        globos: 'Las líneas llegan a cada globo y, entre los dos, se doblan y se apartan: nunca se juntan ni se cruzan. Así se ve una repulsión.',
        lana: 'Las líneas salen de la lana (+) y llegan al globo (−): unen los dos cuerpos. Así se ve una atracción.' }[st.modo]);
  }

  // lo que ocupa cada experimento durante toda su animación (globo arriba y abajo, hilos separados y el letrero más largo) y dónde va la cuenta
  // de sus electrones. En un celular la letra es más grande; con la pantalla vertical la cuenta va sobre el globo, para no achicar la escena
  const FORMAS = {
    ancha: { letra: 0.42,
      frotar: { q: [4.2, 2.5, 0], vista: [[-4.4, -3.3, -0.6], [7.2, 4.2, 0.6]] }, papelitos: { q: [4.2, 1.9, 0], vista: [[-4.4, -4, -0.8], [7.7, 3.5, 0.8]] },
      globos: { q: [0, -2.7, 1.2], vista: [[-5, -2.9, -0.6], [5, 5.4, 0.6]] }, lana: { q: [-1.5, -2.6, 0], vista: [[-5, -2.9, -0.6], [5.8, 5.4, 0.6]] } },
    baja: { letra: 0.56,
      frotar: { q: [5.4, 2.5, 0], vista: [[-4.6, -3.3, -0.6], [9.2, 4.2, 0.6]] }, papelitos: { q: [5.4, 1.9, 0], vista: [[-4.6, -4, -0.8], [9.2, 3.5, 0.8]] },
      globos: { q: [0, -2.7, 1.2], vista: [[-5, -2.9, -0.6], [5, 5.4, 0.6]] }, lana: { q: [-0.9, -2.6, 0], vista: [[-5, -2.9, -0.6], [5.8, 5.4, 0.6]] } },
    alta: { letra: 0.6,
      frotar: { q: [0, 4.7, 0], vista: [[-5.5, -3.4, -0.6], [5.5, 5, 0.6]] }, papelitos: { q: [1.6, 4, 0], vista: [[-4.6, -4.1, -0.8], [7.8, 4.4, 0.8]] },
      globos: { q: [0, -2.7, 1.2], vista: [[-5, -2.9, -0.6], [5, 5.4, 0.6]] }, lana: { q: [0, -2.6, 0], vista: [[-5, -2.9, -0.6], [5.8, 5.4, 0.6]] } },
  };
  const forma = () => (esAlta(app) ? 'alta' : esBaja(app) ? 'baja' : 'ancha');
  function acomodar() {
    st.forma = forma(); const F = FORMAS[st.forma], { q, vista } = F[st.modo];
    [qGlobo, qLana, nombre].forEach((s) => cambiarAlto(s, F.letra));
    qGlobo.position.set(...q);
    encuadrar(app, ...vista, [0, st.modo === 'frotar' || st.modo === 'papelitos' ? 0.15 : 0.1, 1], 1.02);
  }
  // el montaje de cada experimento: de dónde cuelga cada globo y con qué puede chocar
  function armar(m) {
    const cuelga = m === 'globos' || m === 'lana', caja = [];
    st.arrastre = null; A.mano = B.mano = null;
    const piso = (m === 'frotar' ? LANA_Y + LANA.h : MESON) + RB + 0.02;
    for (const c of [A, B]) { c.v.set(0, 0, 0); c.plano = cuelga; c.cuerda = cuelga ? { p: CLAVO, L: LARGO_2 } : null; c.min = cuelga ? { x: -9, y: MESON, z: 0 } : { x: -3.8, y: piso, z: -1 }; c.max = cuelga ? { x: 9, y: CLAVO.y, z: 0 } : { x: m === 'papelitos' ? 6.6 : 3.8, y: m === 'papelitos' ? 2 : 2.6, z: 1.2 }; }
    lana.rotation.z = m === 'lana' ? Math.PI / 2 : 0;
    lana.position.set(...{ frotar: [0, LANA_Y, 0], papelitos: [LANA_P, MESON + LANA.h, 0], globos: [0, FUERA_Y, 0], lana: [LANA_X, CUELGA_Y, 0] }[m]);
    if (m === 'lana') caja.push({ p: lana.position, w: LANA.h, h: LANA.w, d: LANA.d }); else if (m !== 'globos') caja.push({ p: lana.position, ...LANA });
    const lado = m === 'globos' ? Math.max(1.23, Math.sin(st.q ? 0.55 : 0) * LARGO_2) : 0;
    if (cuelga) { const y = CLAVO.y - Math.sqrt(LARGO_2 ** 2 - lado ** 2); A.p.set(-lado, y, 0); B.p.set(lado, y, 0); } else A.p.set(...ESPERA[m]);
    fisica = crearColgantes({ cuerpos: m === 'globos' ? [A, B] : [A], cajas: caja, freno: menosMovimiento() ? FRENO_QUIETO : FRENO_2, rebote: REBOTE });
    st.fuerza = st.q;
  }
  // las cargas de los dos globos se repelen; la del globo y la de la lana se atraen
  function fuerza(c, F) {
    const q = st.fuerza; if (Math.abs(q) < 0.05) return;
    if (st.modo === 'globos') { const o = c === A ? B : A, d = c.p.distanceTo(o.p), f = fuerzaCargas(q, q, d); F.x = (c.p.x - o.p.x) / d * f; F.y = (c.p.y - o.p.y) / d * f; }
    else if (st.modo === 'lana') { const dx = LANA_X - LANA.h - c.p.x; F.x = -fuerzaCargas(q, -q, Math.max(1, Math.abs(dx))) * Math.sign(dx); }
  }
  function poner(m) {
    if (st.frotando > 0) { while (st.pasos < PASAN && st.q > -PASAN) { st.pasos++; pasarUno(true); } } // si se cambia de experimento a medio frotar, el globo llega con su carga entera
    Object.assign(st, { modo: m, suelto: false, frotando: 0, vuelve: 0, cerca: false, sueltos: false, quieto: 0 });
    papeles.forEach((p) => { p.estado = 'mesa'; p.m.position.copy(p.p0); p.m.quaternion.copy(p.q0); p.m.visible = m === 'papelitos'; });
    globo2.visible = m === 'globos';
    lana.visible = m !== 'globos';
    mesas.frotar.visible = m === 'frotar'; mesas.papelitos.visible = m === 'papelitos';
    barras.globos.visible = m === 'globos'; barras.lana.visible = hiloLana.malla.visible = m === 'lana';
    hilos[0].malla.visible = m === 'globos' || m === 'lana'; hilos[1].malla.visible = m === 'globos';
    papel.pintar(); armar(m); ganados.fill(0); ganados.forEach((_, i) => { if (i < -st.q) ganados[i] = RC; });
    elec.forEach((e) => { e.off.copy(lugarDe(e).p); e.r = e.dueño === 'lana' && !lana.visible ? 0 : lugarDe(e).r; });
    consigna.textContent = { frotar: 'Frotar el globo con la lana', papelitos: 'Un globo cargado atrae papelitos', globos: 'Dos globos con la misma carga', lana: 'Globo (−) y lana (+)' }[m];
    nombre.visible = qLana.visible = m === 'frotar' || m === 'papelitos';
    ponerCargas(); ponerCuerpo(); st.firma = '';
    acomodar();
  }

  function frotar() {
    if (st.frotando > 0) return;
    soltar(); st.frotando = FROTA; st.pasos = 0; st.vuelve = 0; app.despertar(3000);
  }
  // mientras se frota pasa un electrón cada un tercio de segundo, hasta 6
  function frotado(dt) {
    st.frotando = Math.max(0, st.frotando - dt); const van = Math.min(PASAN, Math.floor((FROTA - st.frotando - EMPIEZA) / CADA));
    while (van > st.pasos && st.q > -PASAN) { st.pasos++; pasarUno(); }
    if (st.frotando) return;
    if (st.modo === 'lana') st.vuelve = 0.9;
    if (st.modo === 'frotar') aviso(st.pasos ? `Pasaron ${-st.q} electrones de la lana al globo.` : `El globo ya tenía sus ${-st.q} electrones de más: en este modelo no pasan otros.`, 'ok', undefined, { explica: true });
    ponerCuerpo();
  }
  function pasarUno(callado = false) {
    const e = elec.find(x => x.dueño === 'lana');
    if (!e) return;
    pasar(e, 'globo', elec.filter(x => x.dueño === 'globo').length);
    st.q -= 1; ponerCargas(); if (!callado) sonido.tocar('chispa:chica', { nivel: 0.6 });
  }
  function descargar() {
    if (st.q) { sonido.tocar('chispa:chica'); aviso(`La mano conduce: los ${-st.q} electrones que ganó ${st.modo === 'globos' ? 'cada globo' : 'el globo'} vuelven a la lana y todo queda neutro.`, 'info', 4000, { explica: true }); }
    // los que ganó el globo vuelven a la lana, y cada uno toma un lugar
    let il = 0, ig = 0; elec.forEach((e) => { const d = e.dueño === 'globo' && e.i >= N ? 'lana' : e.dueño; pasar(e, d, d === 'lana' ? il++ : ig++); });
    app.despertar(1500);
    st.frotando = 0; st.vuelve = 0; st.q = 0; ponerCargas(); caen(); ponerCuerpo();
  }
  function ponerCargas() {
    const q = st.q;
    cambiarTexto(qGlobo, q ? `Globo: ${-q} electrones de más (carga ${conSigno(q)})` : 'Globo: neutro (0)', OPT_Q);
    cambiarTexto(qLana, st.modo === 'papelitos' ? `Lana: ${q ? '+' + -q : 'neutra (0)'}` : q ? `Lana: ${-q} electrones de menos (carga +${-q})` : 'Lana: neutra (0)', OPT_Q);
  }

  /* ---------- papelitos: en la mesa, subiendo, pegados a la goma o cayendo ----------
     Al soltarlos, caen y el globo se va hacia arriba, donde ya no los alcanza: por eso no vuelven a subir solos. */
  function caen() { papeles.forEach((p) => { if (p.estado === 'sube' || p.estado === 'pegado') { p.estado = 'cae'; p.vy = 0; p.desde.copy(p.m.position); p.giro.copy(p.m.quaternion); } }); }
  function soltarPapeles() { st.sueltos = true; caen(); acercar(false); }
  function acercar(si) { soltar(); st.cerca = si; if (si) st.sueltos = false; ponerCuerpo(); app.despertar(1500); }
  const alcanza = () => (st.q <= -3 && !st.sueltos ? 1.35 - st.q * 0.3 : 0); // hasta qué distancia de su centro los levanta
  const _m = new THREE.Vector3(), _q = new THREE.Quaternion();
  function moverPapeles(dt) {
    const llega = alcanza(); if (st.sueltos && globo.position.y > LEJOS_Y - 0.3) st.sueltos = false;
    let vivos = 0;
    papeles.forEach((p, i) => {
      if (p.estado === 'mesa') {
        if (!llega || i >= -st.q * 2 + 2 || p.p0.distanceTo(globo.position) > llega) return;
        p.estado = 'sube'; p.k = 0; p.desde.copy(p.m.position); p.giro.copy(p.m.quaternion);
        // se reparten por la mitad de abajo, más hacia adelante, y quedan un poco levantados: así se ven todos
        p.lugar = pegarPapel(globo, _m.set(globo.position.x + (p.p0.x - globo.position.x) * 0.5, globo.position.y - 0.95 + (i % 3) * 0.2, globo.position.z + 0.35 + (p.p0.z - globo.position.z) * 0.6), i * 1.9);
        p.lugar.q.multiply(_q.setFromAxisAngle(_m.set(1, 0, 0), 0.45)); p.lugar.p.addScaledVector(_m.copy(p.lugar.p).normalize(), 0.06);
      }
      if (p.estado === 'cae') {
        // cae como papel: el aire lo frena y lo mece, y termina plano en su lugar de la mesa
        p.vy = Math.max(-2.6, p.vy - 7 * dt); const y = p.m.position.y + p.vy * dt, k = suave(THREE.MathUtils.clamp((p.desde.y - y) / Math.max(0.05, p.desde.y - p.p0.y), 0, 1));
        p.m.position.set(p.desde.x + (p.p0.x - p.desde.x) * k + Math.sin(st.t * 7 + i) * 0.12 * k * (1 - k) * 4, y, p.desde.z + (p.p0.z - p.desde.z) * k); p.m.quaternion.slerpQuaternions(p.giro, p.q0, k);
        if (y <= p.p0.y) { p.estado = 'mesa'; p.m.position.copy(p.p0); p.m.quaternion.copy(p.q0); } vivos++; return;
      }
      _m.copy(p.lugar.p).applyMatrix4(globo.matrix); _q.copy(globo.quaternion).multiply(p.lugar.q);
      if (p.estado === 'sube') { p.k = Math.min(1, p.k + dt * 1.9); const k = p.k * p.k; p.m.position.lerpVectors(p.desde, _m, k); p.m.quaternion.slerpQuaternions(p.giro, _q, suave(p.k)); if (p.k >= 1) p.estado = 'pegado'; vivos++; } // parte lento y llega rápido: mientras más cerca, más fuerza
      else { p.m.position.copy(_m); p.m.quaternion.copy(_q); }
    });
    papel.pintar(); return vivos > 0;
  }

  /* ---------- el campo ---------- */
  const SALEN = salidas(); let dibujo = null, lineas = [];
  const ZONA = { frotar: [-7, -4.6, -4.4, 7.4, 6.4, 4.4], papelitos: [-6.4, -2.9, -4.4, 9, 5, 4.4], globos: [-8.4, -4.4, -4.4, 8.4, 6, 4.4], lana: [-6.6, -4.4, -4.4, 8.6, 6, 4.4] };
  // la carga del globo cuenta como si estuviera en su centro; la de la lana, repartida en diez lugares
  const REPARTO = [-1.24, -0.62, 0, 0.62, 1.24].flatMap((x) => [[x, 0.45], [x, -0.45]]);
  function fuentes() {
    const q = st.fuerza, cuerpos = [], F = [{ x: A.p.x, y: A.p.y, z: A.p.z, q, r: 0.95 }], nacen = [{ x: A.p.x, y: A.p.y, z: A.p.z, q, r: 1, desde: SALEN, fuente: 0 }];
    if (st.modo === 'globos') { F.push({ x: B.p.x, y: B.p.y, z: B.p.z, q, r: 0.95 }); nacen.push({ x: B.p.x, y: B.p.y, z: B.p.z, q, r: 1, desde: SALEN.map(([x, y, z]) => [-x, y, z]), fuente: 1 }); } // el espejo del otro
    else {
      const c = Math.cos(lana.rotation.z), s = Math.sin(lana.rotation.z), p = lana.position; for (const [x, z] of REPARTO) F.push({ x: p.x + x * c, y: p.y + x * s, z: p.z + z, q: -q / REPARTO.length });
      cuerpos.push({ x: p.x, y: p.y, z: p.z, w: (s ? LANA.h : LANA.w) - 0.12, h: (s ? LANA.w : LANA.h) - 0.12, d: LANA.d - 0.12 });
      if (st.modo === 'papelitos') for (const o of papeles.filter((v) => v.estado === 'mesa' && Math.hypot(v.p0.x - A.p.x, v.p0.y - A.p.y, v.p0.z - A.p.z) < 3.6).sort((u, v) => u.p0.distanceToSquared(A.p) - v.p0.distanceToSquared(A.p)).slice(0, 8)) {
        const par = papelPolarizado(F, o.p0), [m] = par, l = o.p0.distanceTo(A.p); F.push(...par); nacen.push({ x: m.x, y: m.y, z: m.z, q: m.q, r: 0.05, desde: [[(A.p.x - m.x) / l, (A.p.y - m.y) / l, (A.p.z - m.z) / l]], fuente: F.length - 2 });
      }
    }
    return [F, nacen, ZONA[st.modo], cuerpos];
  }
  function pintarCampo(dt) {
    const quiere = st.campo && Math.abs(st.q) > 0 && !st.frotando ? 1 : 0;
    st.seVe += Math.sign(quiere - st.seVe) * Math.min(Math.abs(quiere - st.seVe), dt / 0.35);
    if (st.seVe <= 0) { if (dibujo) dibujo.apagar(); st.firma = ''; return false; }
    if (!dibujo) dibujo = dibujoCampo(tl, 52);
    // se calcula de nuevo solo si algo se movió
    const firma = [st.modo, st.fuerza, st.seVe, ...A.p.toArray(), ...(st.modo === 'globos' ? B.p.toArray() : lana.position.toArray()), papeles.reduce((s, p, i) => s + (p.estado === 'mesa' ? 2 ** i : 0), 0)].map((v) => (typeof v === 'number' ? v.toFixed(3) : v)).join();
    if (firma !== st.firma) { st.firma = firma; lineas = trazar(...fuentes()); dibujo.poner(lineas, ZONA[st.modo], st.seVe * Math.min(1, Math.abs(st.fuerza) / 3)); }
    return st.seVe < 1;
  }

  const soltar = () => { st.arrastre = null; A.mano = B.mano = null; };
  const _v = new THREE.Vector3(), _pt = new THREE.Vector3(), _n = new THREE.Vector3();
  poner('frotar');
  const guia = instruccion(app, GUIA);

  // a dónde lleva la mano el globo mientras se frota: baja, va y viene contra la lana, y vuelve
  function llevar(m) {
    const t = FROTA - st.frotando, va = suave(THREE.MathUtils.clamp((t - 0.35) / 0.35, 0, 1)), onda = Math.sin((t - 0.35) * 8.2) * va;
    if (m === 'frotar') A.mano = { p: _pt.set(onda * 1.05, LANA_Y + LANA.h + RB, 0.1), k: t < 0.4 ? 8 : 18 };
    else if (m === 'papelitos') A.mano = { p: _pt.set(LANA_P + onda * 0.8, MESON + 2 * LANA.h + RB, 0.1), k: t < 0.5 ? 8 : 18 };
    else if (m === 'lana') A.mano = { p: _pt.set(LANA_X - LANA.h - RB, 1.05 + onda * 0.45, 0), k: t < 0.5 ? 8 : 18 };
  }
  const enContacto = () => { const l = lana.position, g = !!lana.rotation.z, p = globo.position; return Math.hypot(Math.max(Math.abs(p.x - l.x) - (g ? LANA.h : LANA.w), 0), Math.max(Math.abs(p.y - l.y) - (g ? LANA.w : LANA.h), 0), Math.max(Math.abs(p.z - l.z) - LANA.d, 0)) < RB + 0.16; };

  const FRENTE = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  // el globo que está bajo el puntero o el dedo
  const tocado = (ray) => (st.modo === 'globos' ? [A, B] : [A]).filter((c) => ray.ray.distanceToPoint(c.p) < RB * 1.15).sort((a, b) => ray.ray.distanceToPoint(a.p) - ray.ray.distanceToPoint(b.p))[0] || null;
  app.extra.electrica = {
    centro: (i = 0) => [A, B][i].g.getWorldPosition(new THREE.Vector3()).toArray(), carga: () => st.q, modo: () => st.modo, tomado: () => !!st.arrastre,
    aire: () => 0 - fisica.masMetido(), papeles: () => papeles.filter((p) => p.estado !== 'mesa').length, estados: () => papeles.map((p) => p.estado),
    rapidez: () => Math.max(...(st.modo === 'globos' ? [A, B] : [A]).map((c) => c.v.length())), vive: () => app.ganchos.asienta(),
    campo: () => ({ lineas: dibujo ? dibujo.cuantas : 0, flechas: dibujo ? dibujo.flechas : 0, L: lineas.slice(0, dibujo ? dibujo.cuantas : 0) }),
  };
  // Modo docente: el frotado dura un momento; otro Av Pág lo completa. asienta: con «Todo quieto», lo que se echó a andar termina antes de detenerse
  Object.assign(app.ganchos, { corriendo: () => st.frotando > 0 || st.vuelve > 0, completar: () => { for (let g = 0; g < 260 && (st.frotando > 0 || st.vuelve > 0); g++) escena.actualizar(1 / 60, st.t); app.despertar(600); }, asienta: () => st.frotando > 0 || st.vuelve > 0 || st.quieto < 0.6 });
  const escena = {
    // tomar el globo detiene el giro de la cámara (interaccion.js) hasta soltarlo
    alPasar(ray) { return !!tocado(ray); },
    alPresionar(ray) {
      const c = tocado(ray);
      if (!c || st.frotando > 0) return false;
      const plano = c.plano ? FRENTE : new THREE.Plane().setFromNormalAndCoplanarPoint(app.camera.getWorldDirection(_n).clone(), c.p);
      if (!ray.ray.intersectPlane(plano, _pt)) return false;
      soltar(); st.vuelve = 0; st.arrastre = { c, plano, off: c.p.clone().sub(_pt) }; c.mano = { p: c.p.clone(), k: 20 };
      guia.ocultar(); app.despertar(1500);
      return true;
    },
    alArrastrar(ray) {
      const a = st.arrastre;
      if (!a || !ray.ray.intersectPlane(a.plano, _pt)) return;
      a.c.mano.p.copy(_pt).add(a.off).clamp(a.c.min, a.c.max); app.despertar(1500);
    },
    alSoltar() {
      const eraA = !!st.arrastre && st.modo === 'papelitos'; soltar(); app.despertar(3000);
      // el globo se queda del lado donde lo dejaron: abajo, con los papelitos, o arriba
      if (eraA) { const si = globo.position.y < 0.1 && globo.position.x < 3; if (si !== st.cerca) { st.cerca = si; ponerCuerpo(); } }
    },
    actualizar(dt, t) {
      dt = Math.min(dt, 0.05); // si la pestaña estuvo detenida, nada salta
      st.t += dt;
      const arr = !!st.arrastre, m = st.modo; let vive = arr;
      if (st.frotando > 0) { sonido.tocar('roce'); llevar(m); frotado(dt); vive = true; } // el roce de la lana, mientras dura el frotado
      else if (st.vuelve > 0) { st.vuelve = Math.max(0, st.vuelve - dt); A.mano = st.vuelve ? { p: _pt.set(-1.3, -0.2, 0), k: 5 } : null; vive = true; } // la mano lo aleja y lo suelta
      else if (!arr && m === 'frotar') A.mano = { p: _pt.set(...ESPERA.frotar), k: 3 };
      // hacia los papelitos: primero sobre ellos y después baja; y al irse, primero sube
      else if (!arr && m === 'papelitos') A.mano = { p: _pt.set(0, st.cerca && Math.abs(globo.position.x) < 0.5 ? CERCA_Y : LEJOS_Y, 0.2), k: 3 };
      // los globos sienten la carga de a poco; mientras la lana los está frotando, todavía no se separan
      const pide = st.frotando > 0 ? 0 : st.q; st.fuerza += (pide - st.fuerza) * (1 - Math.exp(-dt * 4)); if (Math.abs(pide - st.fuerza) < 0.01) st.fuerza = pide;
      // colgados y ya quietos no se vuelven a calcular: así la app descansa y no gasta batería
      const cuelgan = m === 'globos' || m === 'lana', duermen = cuelgan && !arr && st.quieto >= 0.6 && st.fuerza === pide && !A.mano;
      if (!duermen) fisica.avanzar(dt, { fuerza: cuelgan ? fuerza : null });
      // frotando con la mano: pasa un electrón cada cierto roce, hasta 6
      if (arr && m !== 'globos' && enContacto()) {
        const rapidez = A.v.length();
        st.roce += rapidez * dt; if (rapidez > 0.6) sonido.tocar('roce', { nivel: Math.min(1, 0.4 + rapidez * 0.12) });
        if (st.roce > 1.3 && st.q > -PASAN) { st.roce = 0; pasarUno(); if (st.q === -PASAN) aviso(`Pasaron ${PASAN} electrones de la lana al globo.`, 'ok', undefined, { explica: true }); ponerCuerpo(); }
      }
      if (m === 'globos') { // la lana sube, frota los dos por abajo y se va
        const u = FROTA - st.frotando, y = st.frotando > 0 ? BAJO_Y : FUERA_Y; lana.position.y += (y - lana.position.y) * (1 - Math.exp(-dt * (y > lana.position.y ? 9 : 5)));
        lana.position.x = st.frotando > 0 ? Math.sin(u * 8.2) * 0.4 * suave(THREE.MathUtils.clamp((u - 0.4) / 0.3, 0, 1)) : lana.position.x * Math.exp(-dt * 6);
        lana.visible = lana.position.y > FUERA_Y + 0.3; if (lana.visible) vive = true;
      }
      if (m === 'frotar') {
        qLana.position.set(0, lana.position.y - 1.22, 2.1); // bajo el canto de la mesa
      } else if (m === 'papelitos') {
        qLana.position.set(LANA_P, MESON - 0.82, 2.1);
        globo.updateMatrix(); if (moverPapeles(dt)) vive = true;
      } else if (m === 'globos') {
        cambiarTexto(qGlobo, st.q ? `Cada globo: carga ${conSigno(st.q)}${guardaRespuesta(app) ? '' : ' → se repelen'}` : 'Globos neutros: cuelgan juntos', OPT_Q);
      } else {
        cambiarTexto(qGlobo, st.q ? `Globo (${conSigno(st.q)}) y lana (+${-st.q}) → se atraen` : 'Sin carga: no pasa nada', OPT_Q);
      }
      if (forma() !== st.forma) acomodar(); // giraron el celular
      nombre.position.set(A.p.x, Math.min(A.p.y + 1.95, FORMAS[st.forma][m].vista[1][1]), 0); // sobre el nudo: va con el globo, sin apagarse ni salirse por arriba
      // el nudo va arriba, hacia el clavo o hacia la mano; al moverlo rápido se inclina
      [A, B].forEach((c, i) => {
        if (!c.cuerda) { const inclina = Math.PI + THREE.MathUtils.clamp(-c.v.x * 0.03, -0.25, 0.25); c.g.rotation.z += (inclina - c.g.rotation.z) * (1 - Math.exp(-dt * 10)); return; }
        _v.copy(CLAVO).sub(c.p); const tenso = suave(THREE.MathUtils.clamp((_v.length() / LARGO_2 - 0.7) / 0.3, 0, 1));
        _v.normalize().multiplyScalar(tenso); _v.y += 1.0001 - tenso; _v.normalize();
        c.g.rotation.z = Math.PI + Math.atan2(-_v.x, _v.y);
        if (hilos[i].malla.visible && !duermen) hilos[i].poner(curvaHilo(CLAVO, _n.copy(c.p).addScaledVector(_v, NUDO), LARGO_2 - NUDO, hilos[i].n));
      });
      // electrones hacia su lugar
      let viaja = 0; const k = 1 - Math.exp(-dt * 5);
      elec.forEach((e) => { const s = lugarDe(e), ve = e.dueño === 'globo' || lana.visible; acercarCarga(e, s, k, ve); if (ve) viaja = Math.max(viaja, e.off.distanceTo(s.p)); });
      for (let i = 0; i < PASAN; i++) { const r = i < -st.q ? RC : 0, f = r - ganados[i]; ganados[i] = Math.abs(f) < 0.002 ? r : ganados[i] + f * k; }
      pintarCargas();
      if (pintarCampo(dt)) vive = true;
      // se da por quieto cuando lleva un rato sin moverse: en la punta de cada vaivén la rapidez también es cero
      if (vive || viaja > 0.01 || A.v.length() > 0.02 || (globo2.visible && B.v.length() > 0.02)) st.quieto = 0; else st.quieto += dt;
      if (st.quieto < 0.6) app.despertar(400);
    },
    salir() { tl.salir(); consigna.remove(); app.extra.electrica = null; },
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
  return escena;
}
