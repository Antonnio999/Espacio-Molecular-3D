// La naturaleza eléctrica de la materia: al frotar, los electrones pasan de un cuerpo a otro.
// Cargas iguales se repelen y cargas distintas se atraen (de Tales de Mileto a Stoney).
import * as THREE from 'three';
import { h, seccion, boton, segmentado, aviso } from '../../ui.js';
import { GEO, matColor, spriteTexto, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { texto, lista, letrero, encuadrar, rnd, guardaRespuesta } from '../comun.js';
import { suave } from './util.js';

const N = 10; // electrones (y protones) que se dibujan en cada objeto neutro
const FROTA = 2.5; // segundos que dura el frotado, también en el atajo de los otros experimentos
const OPT_Q = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 900, padding: 16 };

export function escenaElectrica(app, grupo) {
  const st = { modo: 'frotar', q: 0, frotando: 0, t: 0, ang: 0.04, papeles: [] };
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const matGlobo = new THREE.MeshStandardMaterial({ color: '#E5484D', roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.93 }); des.push(matGlobo);
  const matGlobo2 = new THREE.MeshStandardMaterial({ color: '#2B6FE0', roughness: 0.22, metalness: 0.05, transparent: true, opacity: 0.93 }); des.push(matGlobo2);
  const RX = 1.15, RY = 1.45;

  function crearGlobo(mat) {
    const g = new THREE.Group();
    const cuerpo = new THREE.Mesh(GEO.esfera, mat); cuerpo.scale.set(RX, RY, RX); g.add(cuerpo);
    const nudo = new THREE.Mesh(GEO.cono, mat); nudo.scale.set(0.16, 0.22, 0.16); nudo.position.y = -RY - 0.05; nudo.rotation.x = Math.PI; g.add(nudo);
    const hilo = new THREE.Mesh(GEO.cil, matColor('#5B667A')); g.add(hilo); g.userData.hilo = hilo;
    // protones fijos (+) en la superficie
    for (let i = 0; i < N; i++) {
      const k = (i + 0.5) / N, phi = Math.acos(1 - 2 * k), th = 2.4 * i;
      const p = new THREE.Vector3(Math.sin(phi) * Math.cos(th) * RX, Math.cos(phi) * RY, Math.sin(phi) * Math.sin(th) * RX).multiplyScalar(1.02);
      if (p.z < -0.2) p.z = -p.z; // al frente, para que se vean
      const s = spriteTexto('+', 0.36, { color: '#C8323C', tam: 80, peso: 900, contorno: '#FFFFFF' }); s.position.copy(p); g.add(s);
    }
    return g;
  }
  const slotsGlobo = (i) => { const k = (i + 0.37) / 26, phi = Math.acos(1 - 2 * k), th = 2.39996 * i + 1; const p = new THREE.Vector3(Math.sin(phi) * Math.cos(th) * RX, Math.cos(phi) * RY, Math.abs(Math.sin(phi) * Math.sin(th)) * RX + 0.1); return p.multiplyScalar(1.05); };

  // lana
  const lana = new THREE.Group();
  const matLana = new THREE.MeshStandardMaterial({ color: '#D8C8A6', roughness: 1 }); des.push(matLana);
  const paño = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.32, 2.4), matLana); des.push(paño.geometry); lana.add(paño);
  for (let i = 0; i < 60; i++) { const b = new THREE.Mesh(GEO.esferaB, matLana); b.scale.setScalar(rnd(0.12, 0.2)); b.position.set(rnd(-1.7, 1.7), 0.16, rnd(-1.1, 1.1)); lana.add(b); }
  for (let i = 0; i < N; i++) { const s = spriteTexto('+', 0.36, { color: '#C8323C', tam: 80, peso: 900, contorno: '#FFFFFF' }); s.position.set(-1.5 + (i % 5) * 0.75, 0.45, i < 5 ? 0.75 : 1.15); lana.add(s); }
  const slotsLana = (i) => new THREE.Vector3(-1.5 + (i % 5) * 0.75 + 0.3, 0.5, i < 5 ? 0.75 : 1.15);

  const globo = crearGlobo(matGlobo); raiz.add(globo); raiz.add(lana);
  const globo2 = crearGlobo(matGlobo2); raiz.add(globo2);
  const qGlobo = spriteTexto('Globo: neutro (0)', 0.42, OPT_Q), qLana = spriteTexto('Lana: neutra (0)', 0.42, OPT_Q);
  raiz.add(qGlobo, qLana);
  const titulo = letrero('', 0.5); raiz.add(titulo);

  // electrones: cada uno pertenece a la lana o al globo
  const matE = matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.5 });
  const elec = [];
  const mallaE = () => {
    const m = new THREE.Mesh(GEO.esferaB, matE); m.scale.setScalar(0.15);
    const s = spriteTexto('−', 0.34, { color: '#FFFFFF', tam: 80, peso: 900, contorno: 'rgba(20,40,90,0.8)', depthTest: false, orden: 12 }); s.scale.multiplyScalar(1 / 0.15); m.add(s);
    return m;
  };
  const nuevoE = (dueño, i) => { const m = mallaE(); raiz.add(m); const e = { m, dueño, i }; elec.push(e); return e; };
  // el segundo globo tiene sus propios electrones (neutro) y, al frotarlo, los mismos de más que el primero
  const elec2 = [];
  for (let i = 0; i < N + 6; i++) { const m = mallaE(); m.position.copy(slotsGlobo(i)); globo2.add(m); elec2.push(m); }
  for (let i = 0; i < N; i++) { nuevoE('lana', i); nuevoE('globo', i); }
  const objDe = (d) => (d === 'lana' ? lana : d === 'globo' ? globo : globo2);
  const slot = (e) => (e.dueño === 'lana' ? slotsLana(e.i) : slotsGlobo(e.i));

  // papelitos sobre la mesa
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(9, 0.25, 4), new THREE.MeshStandardMaterial({ color: '#C9A27A', roughness: 0.8 })); des.push(mesa.geometry, mesa.material);
  mesa.position.set(0, -3.1, 0); raiz.add(mesa);
  const matPapel = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9 }); des.push(matPapel);
  const geoPapel = new THREE.BoxGeometry(0.42, 0.03, 0.3); des.push(geoPapel);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(geoPapel, matPapel); const p0 = new THREE.Vector3(rnd(-2.4, 2.4), -2.96, rnd(-1.2, 1.4));
    m.position.copy(p0); m.rotation.y = rnd(0, 3);
    raiz.add(m); st.papeles.push({ m, p0, estado: 'mesa', k: 0, destino: null });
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
      texto('Frote el globo con la lana y cuente los electrones que pasan de uno a otro.'),
      h('div', { class: 'acciones' }, boton('Frotar', () => frotar(), 'primario'), boton('Descargar (tocar con la mano)', () => descargar())));
    else if (st.modo === 'papelitos') cuerpoModo.append(
      texto(q ? `El globo tiene carga ${q}: atrae los papelitos. En cada papel, sus electrones se corren un poco y el lado más cercano queda positivo.` : 'El globo está neutro: no atrae nada. Vuelva a “Frotar” o use el botón.'),
      h('div', { class: 'acciones' }, boton('Frotar y acercar', () => { if (!st.q) frotar(); }, 'primario'), boton('Soltar los papelitos', () => soltarPapeles())));
    else if (st.modo === 'globos') cuerpoModo.append(texto(q ? 'Los dos globos se frotaron con lana: ambos tienen carga negativa y <b>se repelen</b>.' : 'Los globos están neutros y cuelgan juntos. Frótelos para ver qué pasa.'),
      h('div', { class: 'acciones' }, boton('Frotar los dos globos', () => { if (!st.q) frotar(); }, 'primario'), boton('Descargar', () => descargar())));
    else cuerpoModo.append(texto(q ? 'El globo (−) y la lana (+) tienen cargas distintas: <b>se atraen</b>.' : 'Frote el globo con la lana y luego acérquelos.'),
      h('div', { class: 'acciones' }, boton('Frotar', () => { if (!st.q) frotar(); }, 'primario'), boton('Descargar', () => descargar())));
  }

  // lo que ocupa cada experimento durante toda su animación (globo arriba y abajo, hilos separados y el letrero más largo)
  const VISTAS = {
    frotar: [[-4, -2.8, -0.6], [7.2, 4.5, 0.6], [0, 0.15, 1], 1.02],
    papelitos: [[-4.6, -3.4, -0.8], [7.2, 3.2, 0.8], [0, 0.15, 1], 1.02],
    globos: [[-5, -2.9, -0.6], [5, 5.6, 0.6], [0, 0.1, 1], 1.02],
    lana: [[-5, -2.9, -0.6], [5.6, 5.6, 0.6], [0, 0.1, 1], 1.02],
  };
  function poner(m) {
    st.modo = m;
    if (m !== 'papelitos') soltarPapeles(true);
    globo2.visible = m === 'globos';
    lana.visible = m === 'frotar' || m === 'lana';
    mesa.visible = m === 'papelitos';
    st.papeles.forEach(p => { p.m.visible = m === 'papelitos'; });
    cambiarTexto(titulo, { frotar: 'Frotar el globo con lana', papelitos: 'Un globo cargado atrae papelitos', globos: 'Dos globos con la misma carga', lana: 'Globo (−) y lana (+)' }[m], { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 18 });
    ponerCuerpo();
    encuadrar(app, ...VISTAS[m]);
  }

  function frotar() {
    if (st.frotando > 0) return;
    st.frotando = FROTA; st.pasos = 0;
  }
  // un electrón cada 0,4 s mientras se frota (hasta 6)
  function frotado() {
    const pasadas = Math.floor((FROTA - st.frotando) / 0.4);
    if (pasadas > st.pasos && st.q > -6) { st.pasos = pasadas; pasarUno(); }
  }
  function pasarUno() {
    const e = elec.find(x => x.dueño === 'lana');
    if (!e) return;
    e.dueño = 'globo'; e.i = elec.filter(x => x.dueño === 'globo').length - 1;
    st.q -= 1; ponerCargas();
  }
  function descargar() {
    elec.forEach((e, k) => { if (e.dueño === 'globo' && e.i >= N) { e.dueño = 'lana'; } });
    // se reordenan los índices para que cada uno vuelva a su lugar
    let il = 0, ig = 0; elec.forEach(e => { if (e.dueño === 'lana') e.i = il++; else e.i = ig++; });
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

  poner('frotar'); ponerCargas();

  const _v = new THREE.Vector3();
  // Modo docente: el frotado dura un momento; otro Av Pág lo completa
  Object.assign(app.ganchos, { corriendo: () => st.frotando > 0, completar: () => { for (let g = 0; g < 200 && st.frotando > 0; g++) escena.actualizar(1 / 60, st.t); app.despertar(600); } });
  const escena = {
    actualizar(dt, t) {
      st.t += dt;
      const m = st.modo;
      // posiciones de los objetos según el experimento
      const pivote = new THREE.Vector3(0, 4.8, 0);
      if (m === 'frotar') {
        lana.position.set(0, -1.6, 0);
        if (st.frotando > 0) {
          const antes = st.frotando; st.frotando = Math.max(0, st.frotando - dt);
          globo.position.set(Math.sin(st.t * 9) * 1.2, -1.6 + 0.16 + RY + 0.05, 0.1);
          // un electrón pasa en cada pasada, hasta 6
          const pasadas = Math.floor((FROTA - st.frotando) / 0.4);
          if (pasadas > st.pasos && st.q > -6) { st.pasos = pasadas; pasarUno(); }
          if (antes > 0 && st.frotando === 0) { aviso(`Pasaron ${-st.q} electrones de la lana al globo.`, 'ok', undefined, { explica: true }); ponerCuerpo(); }
        } else globo.position.lerp(_v.set(0, 1.9, 0), Math.min(1, dt * 3));
        qGlobo.position.copy(globo.position).add(new THREE.Vector3(4.2, 0.6, 0));
        qLana.position.set(lana.position.x + 3.6, lana.position.y - 0.9, 0);
        titulo.position.set(0, 4.2, 0);
      } else if (m === 'papelitos') {
        if (st.frotando > 0) { st.frotando = Math.max(0, st.frotando - dt); frotado(); if (!st.frotando) ponerCuerpo(); }
        const alto = st.q ? -1.25 : 0.4;
        globo.position.lerp(_v.set(0, alto, 0.2), Math.min(1, dt * 1.6));
        qGlobo.position.copy(globo.position).add(new THREE.Vector3(4.2, 0.8, 0));
        titulo.position.set(0, 2.9, 0);
        // los papelitos cercanos saltan al globo si tiene carga suficiente
        st.papeles.forEach((p, i) => {
          if (p.estado === 'mesa' && st.q <= -3 && i < -st.q * 2 + 2 && globo.position.y < -0.9) { p.estado = 'sube'; p.k = 0; p.destino = new THREE.Vector3(rnd(-0.7, 0.7), -RY * 0.92, rnd(-0.4, 0.6)); }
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
        const L = 5.2;
        if (m === 'globos') {
          const meta = st.q ? 0.3 + 0.05 * -st.q : 0.235;
          st.ang += (meta - st.ang) * Math.min(1, dt * 2.2);
          globo.position.set(pivote.x - Math.sin(st.ang) * L, pivote.y - Math.cos(st.ang) * L, 0);
          globo2.position.set(pivote.x + Math.sin(st.ang) * L, pivote.y - Math.cos(st.ang) * L, 0);
          qGlobo.position.set(0, -2.6, 0);
          cambiarTexto(qGlobo, st.q ? `Cada globo: carga ${st.q}${guardaRespuesta(app) ? '' : ' → se repelen'}` : 'Globos neutros: cuelgan juntos', OPT_Q);
        } else {
          lana.position.set(4.6, -0.8, 0); lana.rotation.z = Math.PI / 2;
          const meta = st.q ? 0.32 : 0;
          st.ang += (meta - st.ang) * Math.min(1, dt * 2.2);
          globo.position.set(pivote.x + Math.sin(st.ang) * L, pivote.y - Math.cos(st.ang) * L, 0);
          qGlobo.position.set(-1.5, -2.6, 0);
          cambiarTexto(qGlobo, st.q ? `Globo (${st.q}) y lana (+${-st.q}) → se atraen` : 'Sin carga: no pasa nada', OPT_Q);
        }
        titulo.position.set(0, 5.3, 0);
      }
      if (m !== 'lana') lana.rotation.z = 0;
      // hilos de los globos
      [globo, globo2].forEach(g => {
        const hilo = g.userData.hilo;
        if (m === 'globos' || m === 'lana') { const tope = pivote.clone().sub(g.position); ponerCilindro(hilo, new THREE.Vector3(0, -0.0, 0).add(new THREE.Vector3(0, RY * 0, 0)), tope, 0.02); }
        hilo.visible = m === 'globos' || m === 'lana';
      });
      qLana.visible = m === 'frotar';
      // electrones hacia su lugar
      elec.forEach(e => {
        const obj = objDe(e.dueño);
        e.m.visible = obj.visible && (m !== 'globos' || e.dueño !== 'lana');
        let local = slot(e);
        if (e.dueño === 'lana') local = local.clone().applyEuler(lana.rotation);
        const meta = obj.position.clone().add(local);
        e.m.position.lerp(meta, Math.min(1, dt * 5));
      });
      // el segundo globo gana los mismos electrones que el primero
      if (globo2.visible) elec2.forEach((mm, i) => { mm.visible = i < N - st.q; });
    },
    salir() { des.forEach(x => x.dispose()); },
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
  return escena;
}
