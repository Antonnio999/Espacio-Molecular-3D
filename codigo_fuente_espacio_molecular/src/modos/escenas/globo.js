// Electricidad estática para explorar con el mouse: se arrastran los globos y la lana.
// Al frotar, pasan electrones de la lana al globo; las cargas se atraen o se repelen solas.
import * as THREE from 'three';
import { h, seccion, boton, interruptor, aviso, controlesPantalla } from '../../ui.js';
import { GEO, matColor, spriteTexto, cambiarTexto, ponerCilindro } from '../../graficos.js';
import { texto, lista, letrero, encuadrarVisible, rnd } from '../comun.js';
import { suave } from './util.js';

const N = 8; // electrones (y protones) de cada objeto neutro
const MAX_EXTRA = 7;
const RB = 1.15; // radio de choque de un globo
const MESA = -3;
const K = 1.25, K2 = 0.55, G = 9.8;
const FMAX = 12; // fuerza eléctrica máxima: así nada sale disparado
const LD = 1.0; // medio fondo de la lana
const ZMAX = 1.4; // hasta dónde se puede llevar un objeto hacia adelante o hacia atrás
const fib = (i, n, rx, ry, rz, y0, fase) => { const k = (i + 0.5) / n, phi = Math.acos(1 - 2 * k), th = 2.39996 * i + fase; return new THREE.Vector3(Math.sin(phi) * Math.cos(th) * rx, Math.cos(phi) * ry + y0, Math.sin(phi) * Math.sin(th) * rz); };
const OPT = { color: '#17202E', fondo: 'rgba(255,255,255,0.96)', borde: '#D5DBE5', tam: 46, peso: 800, padding: 16, depthTest: false, orden: 20 };
const PLANO = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // el globo azul solo se mueve en este plano (cuelga de un hilo)

export function escenaGlobo(app, grupo) {
  const raiz = new THREE.Group(); grupo.add(raiz);
  const des = [];
  const mat = (o) => { const m = new THREE.MeshStandardMaterial(o); des.push(m); return m; };
  const st = { t: 0, acc: {}, arrastre: null, cargas: true, pista: 0, descargaT: 0, frota: null };

  /* mesa y soporte metálico */
  const mesa = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 5), mat({ color: '#D9C2A0', roughness: 0.75 })); des.push(mesa.geometry);
  mesa.position.set(0, MESA - 0.2, 0); raiz.add(mesa);
  const matMetal = mat({ color: '#9AA6B8', metalness: 0.75, roughness: 0.3 });
  const POSTE_X = 6.6, PIVOTE = new THREE.Vector3(3.0, 5.3, 0), L = 4.0;
  const poste = new THREE.Mesh(GEO.cil, matMetal); ponerCilindro(poste, new THREE.Vector3(POSTE_X, MESA, 0), new THREE.Vector3(POSTE_X, 5.5, 0), 0.09); raiz.add(poste);
  const brazo = new THREE.Mesh(GEO.cil, matMetal); ponerCilindro(brazo, new THREE.Vector3(POSTE_X, 5.35, 0), new THREE.Vector3(PIVOTE.x - 0.2, 5.35, 0), 0.07); raiz.add(brazo);
  const pie = new THREE.Mesh(GEO.cil, matMetal); pie.scale.set(0.9, 0.12, 0.9); pie.position.set(POSTE_X, MESA + 0.06, 0); raiz.add(pie);
  const etPoste = letrero('Soporte de metal', 0.38); etPoste.position.set(POSTE_X + 1.25, -1.6, 0.3); raiz.add(etPoste);

  /* objetos */
  function crearGlobo(color) {
    const g = new THREE.Group();
    const m = mat({ color, roughness: 0.18, metalness: 0.05, transparent: true, opacity: 0.95 });
    const cuerpo = new THREE.Mesh(GEO.esfera, m); cuerpo.scale.set(1.05, 1.32, 1.05); g.add(cuerpo);
    const nudo = new THREE.Mesh(GEO.cono, m); nudo.scale.set(0.15, 0.22, 0.15); nudo.position.y = -1.38; nudo.rotation.x = Math.PI; g.add(nudo);
    g.userData.cuerpo = cuerpo;
    raiz.add(g);
    return g;
  }
  const rojo = { id: 'rojo', nombre: 'Globo rojo', tipo: 'globo', g: crearGlobo('#E5484D'), p: new THREE.Vector3(-1.4, 1.0, 0), v: new THREE.Vector3(), e: [] };
  const azul = { id: 'azul', nombre: 'Globo azul', tipo: 'globo', g: crearGlobo('#2B6FE0'), p: new THREE.Vector3(), v: new THREE.Vector3(), e: [], th: 0, w: 0 };
  // el globo rojo se sostiene con la mano; el azul cuelga de un hilo
  const hiloRojo = new THREE.Mesh(GEO.cil, matColor('#5B667A')); raiz.add(hiloRojo);
  const hiloAzul = new THREE.Mesh(GEO.cil, matColor('#5B667A')); raiz.add(hiloAzul);
  // lana
  const gl = new THREE.Group(); raiz.add(gl);
  const matLana = mat({ color: '#D8C8A6', roughness: 1 });
  const pano = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 2.0), matLana); des.push(pano.geometry); gl.add(pano);
  for (let i = 0; i < 46; i++) { const b = new THREE.Mesh(GEO.esferaB, matLana); b.scale.setScalar(rnd(0.12, 0.2)); b.position.set(rnd(-1.5, 1.5), rnd(-0.1, 0.2), rnd(-0.9, 0.9)); gl.add(b); }
  const LW = 1.6, LH = 0.26; // medio ancho y medio alto de la lana (para los choques)
  const lana = { id: 'lana', nombre: 'Lana', tipo: 'lana', g: gl, p: new THREE.Vector3(-7.4, MESA + LH, 0), v: new THREE.Vector3(), e: [] };
  const OBJ = [rojo, azul, lana];

  // protones fijos (+) en cada objeto
  const SIGNO = { tam: 80, peso: 900 };
  // las cargas se reparten por toda la superficie (también por detrás), como puntos de Fibonacci
  const slotGlobo = (i) => fib(i, 16, 1.08, 1.36, 1.08, 0, 0.6);
  const slotLana = (i) => fib(i, 16, 1.72, 0.42, 1.12, 0.02, 1.1);
  const masSprites = [];
  OBJ.forEach(o => {
    for (let i = 0; i < N; i++) {
      const s = spriteTexto('+', 0.36, { color: '#C8323C', contorno: '#FFFFFF', ...SIGNO });
      const pos = o.tipo === 'lana' ? slotLana(i * 2 + 1) : slotGlobo(i * 2 + 1);
      s.position.copy(pos); s.userData.base = pos; o.g.add(s); masSprites.push(s);
    }
  });
  // electrones: cada uno tiene dueño y lugar
  // sin escribir profundidad: así el signo (−) no queda tapado por su propia esfera y los de atrás los tapa el globo
  const matE = matColor('#2B6FE0', { emissive: new THREE.Color('#2B6FE0'), emissiveIntensity: 0.5, transparent: true, depthWrite: false });
  const electrones = [];
  // cada electrón es hijo del grupo de su objeto (posición local): se mueve con él en el mismo cuadro, sin atraso
  function nuevoE(dueño, desdeMundo) {
    const m = new THREE.Mesh(GEO.esferaB, matE); m.scale.setScalar(0.14);
    const s = spriteTexto('−', 0.3, { color: '#FFFFFF', contorno: 'rgba(20,40,90,0.8)', depthTest: true, orden: 12, ...SIGNO }); s.scale.multiplyScalar(1 / 0.14); m.add(s);
    if (desdeMundo) { m.position.copy(desdeMundo); raiz.add(m); dueño.g.attach(m); } else dueño.g.add(m);
    const e = { m, dueño }; dueño.e.push(e); electrones.push(e);
    return e;
  }
  const slotDe = (o, i) => (o.tipo === 'lana' ? slotLana(i * 2) : slotGlobo(i * 2));
  const carga = (o) => N - o.e.length;

  // papelitos
  const matPapel = mat({ color: '#FFFFFF', roughness: 0.9 });
  const geoPapel = new THREE.BoxGeometry(0.4, 0.025, 0.3); des.push(geoPapel);
  const papeles = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(geoPapel, matPapel);
    const p0 = new THREE.Vector3(rnd(-4.3, -1.9), MESA + 0.02, rnd(-1.3, 1.3));
    m.position.copy(p0); m.rotation.y = rnd(0, 3); raiz.add(m);
    papeles.push({ m, p0, estado: 'mesa', k: 0, de: null, off: new THREE.Vector3(), desde: new THREE.Vector3(), vy: 0 });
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
      const t = q === 0 ? `${o.nombre}: neutro` : `${o.nombre}: ${q > 0 ? '+' : '−'}${Math.abs(q)}`;
      cambiarTexto(etq[o.id], t, { ...OPT, color: q < 0 ? '#1E5BC6' : q > 0 ? '#C8323C' : '#17202E' });
    });
  }

  function reiniciar() {
    electrones.splice(0).forEach(e => { if (e.m.parent) e.m.parent.remove(e.m); });
    OBJ.forEach(o => { o.e = []; o.v.set(0, 0, 0); });
    OBJ.forEach(o => { for (let i = 0; i < N; i++) nuevoE(o); });
    rojo.p.set(-1.4, 1.0, 0); azul.th = 0; azul.w = 0; lana.p.set(-7.4, MESA + LH, 0); st.frota = null; st.arrastre = null;
    papeles.forEach(p => { p.estado = 'mesa'; p.de = null; p.m.position.copy(p.p0); p.m.rotation.set(0, rnd(0, 3), 0); });
    st.acc = {}; st.pista = 0;
    cambiarTexto(pista, TXT_PISTA, { ...OPT, color: '#1E5AA8', borde: '#9DB8E8' }); pista.visible = !app.ajustes.docente; // en la sala mandan los momentos
    colocar(); ponerEtiquetas();
    electrones.forEach(e => { const o = e.dueño; e.m.position.copy(slotDe(o, o.e.indexOf(e))); });
  }

  /* panel y controles */
  app.panel.append(
    texto('Hace más de 2500 años, <b>Tales de Mileto</b> notó que el ámbar frotado atraía pelusas. En griego, ámbar se dice <i>élektron</i>.'),
    seccion('Pruebe con el mouse', lista([
      'Frote un globo contra la lana (arrastrándolo, o con el botón «Frotar»): pasan <b>electrones</b> de la lana al globo.',
      'Acerque el globo cargado a los papelitos.',
      'Cargue los dos globos y acérquelos. Después acerque la lana.',
      'Toque el soporte de metal con un globo cargado.',
    ])),
    texto('Cargas iguales se repelen y distintas se atraen. Un objeto cargado también atrae a uno neutro, porque reordena un poco sus cargas. En 1874, George Stoney llamó <b>electrones</b> a estas partículas.', 'suave'),
  );
  controlesPantalla(app,
    interruptor('Ver las cargas (+ y −)', true, (v) => { st.cargas = v; }),
    boton('Frotar el globo rojo', () => { st.frota = { t: 0 }; st.arrastre = null; app.despertar(4000); }),
    boton('Reiniciar', () => reiniciar()));

  /* geometría de choques */
  const enLana = (p, margen = 0) => { // distancia en 3D del punto p a la caja de la lana
    const dx = Math.max(Math.abs(p.x - lana.p.x) - LW, 0), dy = Math.max(Math.abs(p.y - lana.p.y) - LH, 0), dz = Math.max(Math.abs(p.z - lana.p.z) - LD, 0);
    return Math.hypot(dx, dy, dz) - margen;
  };
  function separarDeLana(o) { // empuja un globo fuera de la lana
    const dx = o.p.x - lana.p.x, dy = o.p.y - lana.p.y, dz = o.p.z - lana.p.z;
    const cx = THREE.MathUtils.clamp(dx, -LW, LW), cy = THREE.MathUtils.clamp(dy, -LH, LH), cz = THREE.MathUtils.clamp(dz, -LD, LD);
    let nx = dx - cx, ny = dy - cy, nz = dz - cz; let d = Math.hypot(nx, ny, nz);
    if (d < 1e-4) { nx = 0; ny = 1; nz = 0; d = 0; } else { nx /= d; ny /= d; nz /= d; }
    if (d < RB) return new THREE.Vector3(nx, ny, nz).multiplyScalar(RB - d);
    return null;
  }

  function colocar() {
    // globo azul colgando: el nudo apunta al pivote
    azul.p.set(PIVOTE.x + Math.sin(azul.th) * L, PIVOTE.y - Math.cos(azul.th) * L, 0);
    OBJ.forEach(o => o.g.position.copy(o.p));
    azul.g.rotation.z = Math.PI + azul.th;
    rojo.g.rotation.z = THREE.MathUtils.clamp(-rojo.v.x * 0.03, -0.25, 0.25);
    const nudoAzul = azul.p.clone().add(new THREE.Vector3(-Math.sin(azul.th), Math.cos(azul.th), 0).multiplyScalar(1.45));
    ponerCilindro(hiloAzul, PIVOTE, nudoAzul, 0.018);
    const nudoRojo = rojo.p.clone().add(new THREE.Vector3(0, -1.48, 0));
    ponerCilindro(hiloRojo, nudoRojo, nudoRojo.clone().add(new THREE.Vector3(Math.sin(st.t * 1.3) * 0.08 - rojo.v.x * 0.04, -1.4, 0)), 0.016);
    OBJ.forEach(o => { etq[o.id].position.copy(o.p).add(new THREE.Vector3(0, o.tipo === 'lana' ? 0.95 : 2.05, 0.4)); });
    if (azul.th < -0.05 || azul.th > 0.05) etq.azul.position.y = azul.p.y + 2.05;
  }

  function fuerzaSobre(a) {
    const F = new THREE.Vector3();
    const qa = carga(a);
    for (const b of OBJ) {
      if (b === a) continue;
      const qb = carga(b);
      const r = a.p.clone().sub(b.tipo === 'lana' ? b.p.clone().setY(b.p.y + LH) : b.p);
      const d = Math.max(r.length(), 1.7);
      r.normalize();
      if (qa && qb) F.addScaledVector(r, K * qa * qb / (d * d));
      else if (qa || qb) F.addScaledVector(r, -K2 * (qa || qb) ** 2 / (d * d * d));
    }
    return F.clampLength(0, FMAX);
  }

  function transferir(globo) {
    if (lana.e.length <= 1 || globo.e.length >= N + MAX_EXTRA) return false;
    const e = lana.e.pop();
    e.dueño = globo; globo.e.push(e);
    globo.g.attach(e.m); // sigue en el mismo lugar del espacio y de ahí viaja hasta su sitio en el globo
    return true;
  }

  reiniciar();
  encuadrarVisible(app, raiz, [0, 0.1, 1]);

  const _pt = new THREE.Vector3(), _dir = new THREE.Vector3();
  const tocar = (ray) => {
    const mallas = [rojo.g.userData.cuerpo, azul.g.userData.cuerpo, pano, ...gl.children];
    const hit = ray.intersectObjects(mallas, false)[0];
    if (!hit) return null;
    if (hit.object === rojo.g.userData.cuerpo) return rojo;
    if (hit.object === azul.g.userData.cuerpo) return azul;
    return lana;
  };
  const limitar = (v, o) => { // dónde puede estar cada objeto
    v.x = THREE.MathUtils.clamp(v.x, o === lana ? -9 : -9.5, o === lana ? 9 : 9.5);
    v.y = THREE.MathUtils.clamp(v.y, o === lana ? MESA + LH : MESA + 1.45, 8);
    v.z = THREE.MathUtils.clamp(v.z, -ZMAX, ZMAX);
    return v;
  };
  // lugar del espacio (en el mundo) donde cae el rayo, sobre el plano del arrastre
  const puntoEn = (ray, plano) => ray.ray.intersectPlane(plano, _pt);

  app.extra.globo = {
    centro: (id = 'rojo') => { const o = OBJ.find((x) => x.id === id) || rojo; return o.g.getWorldPosition(new THREE.Vector3()).toArray(); },
    // distancia media entre cada carga y el lugar del globo (o la lana) donde tiene que estar, en unidades: con las cargas
    // como hijas del objeto debe ser casi cero aun en pleno arrastre
    atrasoCargas: () => {
      raiz.updateMatrixWorld(true);
      let suma = 0, n = 0; const a = new THREE.Vector3(), b = new THREE.Vector3();
      electrones.forEach((e) => { if (!e.dueño) return; e.m.getWorldPosition(a); b.copy(slotDe(e.dueño, e.dueño.e.indexOf(e))); e.dueño.g.localToWorld(b); suma += a.distanceTo(b); n++; });
      return n ? suma / n : 0;
    },
    carga: (id) => carga(OBJ.find((x) => x.id === id) || rojo),
    frotando: () => !!st.frota,
  };

  // «Frotar» en el Modo docente deja siempre la misma carga; después los dos globos cargados se acercan
  const cargar = (o, n) => { while (carga(o) > -n && transferir(o)); ponerEtiquetas(); };
  Object.assign(app.ganchos, {
    momento: (k) => {
      reiniciar(); app.despertar(4000);
      if (k === 2) st.frota = { t: 0, hasta: 4 };
      if (k < 3) return;
      cargar(rojo, 4); cargar(azul, 3);
      rojo.p.set(-0.2, 1.3, 0); st.pista = 2; pista.visible = false;
      colocar();
    },
    corriendo: () => !!st.frota,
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
      st.frota = null;
      st.arrastre = { o, plano, off: o.p.clone().sub(_pt), meta: o.p.clone() };
      app.despertar(1500);
      return true;
    },
    alArrastrar(ray) {
      if (!st.arrastre || !puntoEn(ray, st.arrastre.plano)) return;
      st.arrastre.meta.copy(_pt).add(st.arrastre.off);
      app.despertar(1500);
    },
    alSoltar() { st.arrastre = null; app.despertar(1500); },
    actualizar(dt, t) {
      st.t += dt;
      dt = Math.min(dt, 0.05); // si la pestaña estuvo detenida, nada se teletransporta
      const arr = st.arrastre;
      const antesR = rojo.p.clone(), antesL = lana.p.clone();
      // «Frotar»: el globo rojo va a la lana y la recorre de un lado a otro
      let guia = null;
      if (st.frota && !arr) {
        st.frota.t += dt;
        if (st.frota.t > 3) { if (st.frota.hasta) cargar(rojo, st.frota.hasta); st.frota = null; }
        else guia = { p: new THREE.Vector3(lana.p.x + Math.sin(st.frota.t * 5.5) * 1.05, lana.p.y + LH + RB - 0.05, lana.p.z), k: st.frota.t < 0.7 ? 5 : 18 };
      }
      // globo rojo: lo mueve la mano (o la guía de «Frotar»)
      if (arr && arr.o === rojo) rojo.p.lerp(limitar(arr.meta.clone(), rojo), Math.min(1, dt * 18));
      else if (guia) rojo.p.lerp(limitar(guia.p, rojo), Math.min(1, dt * guia.k));
      else rojo.p.y += Math.sin(st.t * 1.4) * dt * 0.05;
      limitar(rojo.p, rojo);
      const emp = separarDeLana(rojo); if (emp) rojo.p.add(emp);
      { // el poste de metal es un cilindro vertical: se rodea en el plano horizontal
        const dxp = rojo.p.x - POSTE_X, dzp = rojo.p.z, dp = Math.hypot(dxp, dzp);
        if (dp < RB && rojo.p.y < 5.6) { const nx = dp > 1e-3 ? dxp / dp : -1, nz = dp > 1e-3 ? dzp / dp : 0; rojo.p.x = POSTE_X + nx * RB; rojo.p.z = nz * RB; }
      }
      // lana: la mueve la mano o cae a la mesa
      if (arr && arr.o === lana) {
        lana.p.lerp(limitar(arr.meta.clone(), lana), Math.min(1, dt * 18));
      } else { lana.v.y -= G * dt; lana.p.y = Math.max(MESA + LH, lana.p.y + lana.v.y * dt); if (lana.p.y <= MESA + LH) lana.v.y = 0; }
      limitar(lana.p, lana);
      // globo azul: péndulo con fuerzas eléctricas, o lo mueve la mano a lo largo del arco del hilo
      const thAntes = azul.th;
      if (arr && arr.o === azul) {
        const d = arr.meta.clone().sub(PIVOTE);
        const meta = Math.atan2(d.x, -d.y);
        azul.th += THREE.MathUtils.clamp(meta - azul.th, -0.25, 0.25) * Math.min(1, dt * 14);
        azul.w = (azul.th - thAntes) / Math.max(dt, 1e-4);
      } else {
        const F = fuerzaSobre(azul);
        const tan = new THREE.Vector3(Math.cos(azul.th), Math.sin(azul.th), 0);
        const a = (-G * Math.sin(azul.th) + F.dot(tan)) / L - 1.4 * azul.w;
        azul.w += a * dt; azul.th += azul.w * dt;
      }
      azul.th = THREE.MathUtils.clamp(azul.th, -1.35, 1.35);
      // choques del globo azul con el rojo, la lana y el poste (esferas de radio real, sin atravesarse; el choque amortigua 0,4)
      const pAzul = () => new THREE.Vector3(PIVOTE.x + Math.sin(azul.th) * L, PIVOTE.y - Math.cos(azul.th) * L, 0);
      for (let it = 0; it < 12; it++) {
        const p = pAzul();
        let push = 0;
        const dr = p.clone().sub(rojo.p); if (dr.length() < RB * 2) push = Math.sign(dr.x || 1);
        else if (enLana(p) < RB) push = Math.sign(p.x - lana.p.x || 1);
        else if (Math.abs(p.x - POSTE_X) < RB) push = -1;
        if (!push) break;
        azul.th += push * 0.02; azul.w *= 0.4;
      }
      { // si el hilo ya no deja correr al azul, el rojo es el que cede
        const dr = rojo.p.clone().sub(pAzul()), dd = dr.length();
        if (dd < RB * 2 && dd > 1e-4) { rojo.p.add(dr.multiplyScalar((RB * 2 - dd) / dd)); limitar(rojo.p, rojo); const e2 = separarDeLana(rojo); if (e2) rojo.p.add(e2); }
      }
      rojo.v.copy(rojo.p).sub(antesR).divideScalar(Math.max(dt, 1e-4));
      lana.v.copy(lana.p).sub(antesL).divideScalar(Math.max(dt, 1e-4));
      azul.v.set(Math.cos(azul.th), Math.sin(azul.th), 0).multiplyScalar(azul.w * L);
      colocar();
      if (arr || st.frota || azul.th !== thAntes || Math.abs(azul.w) > 0.01) app.despertar(400);

      // frotar: globo en contacto con la lana y moviéndose respecto de ella (la carga sube con el camino recorrido en contacto)
      let paso = false;
      for (const b of [rojo, azul]) {
        const enContacto = enLana(b.p) < RB + 0.18;
        const vrel = b.v.clone().sub(lana.v).length();
        if (enContacto && vrel > 0.5) {
          st.acc[b.id] = (st.acc[b.id] || 0) + vrel * dt;
          if (st.acc[b.id] > 1.4) { st.acc[b.id] = 0; if (!(st.frota && carga(b) <= -st.frota.hasta) && transferir(b)) paso = true; }
        }
        // tocar el metal descarga el globo (los electrones se van por el soporte)
        const tocaMetal = Math.hypot(b.p.x - POSTE_X, b.p.z) < RB + 0.12 && b.p.y < 5.6;
        if (tocaMetal && carga(b) !== 0) {
          st.descargaT += dt;
          if (st.descargaT > 0.22) {
            st.descargaT = 0;
            if (carga(b) < 0) { const e = b.e.pop(); e.huye = new THREE.Vector3(POSTE_X, MESA, 0); e.dueño = null; raiz.attach(e.m); }
            else nuevoE(b, new THREE.Vector3(POSTE_X, MESA, 0));
            ponerEtiquetas();
            if (carga(b) === 0) aviso('El metal conduce: las cargas del globo se fueron por el soporte y quedó neutro.', 'info', 4000, { explica: true });
          }
        }
      }
      if (paso) {
        ponerEtiquetas();
        if (st.pista === 0) { st.pista = 1; cambiarTexto(pista, 'Ahora acerque el globo a los papelitos o al globo azul', { ...OPT, color: '#1E5AA8', borde: '#9DB8E8' }); }
      }
      if (st.pista === 1 && papeles.some(p => p.estado !== 'mesa')) { st.pista = 2; pista.visible = false; }

      // electrones: son hijos de su objeto, así que ya van pegados a él; solo los que cambian de objeto viajan a su lugar
      // (con la misma rapidez que el globo, dt * 18) y los que se van por el metal
      for (let i = electrones.length - 1; i >= 0; i--) {
        const e = electrones[i];
        if (!e.dueño) {
          e.m.position.lerp(e.huye, Math.min(1, dt * 4));
          if (e.m.position.distanceTo(e.huye) < 0.2) { raiz.remove(e.m); electrones.splice(i, 1); }
          continue;
        }
        const o = e.dueño, idx = o.e.indexOf(e);
        e.m.position.lerp(slotDe(o, idx), Math.min(1, dt * 18));
        e.m.visible = st.cargas;
      }
      masSprites.forEach(s => { s.visible = st.cargas; });

      // papelitos: los atrae un objeto cargado que pasa cerca
      papeles.forEach(p => {
        if (p.estado === 'mesa') {
          for (const o of OBJ) {
            const q = Math.abs(carga(o));
            if (q < 2 || (o.tipo === 'lana' && o.p.y < MESA + LH + 0.4)) continue;
            const pegados = papeles.filter(x => x.de === o && x.estado !== 'cae').length;
            if (pegados >= 7) continue;
            const dist = o.tipo === 'lana' ? enLana(p.m.position) : p.m.position.distanceTo(o.p) - RB;
            if (dist < 0.45 + q * 0.24) {
              p.estado = 'vuela'; p.de = o; p.k = 0; p.desde.copy(p.m.position);
              const dir = p.m.position.clone().sub(o.p).normalize();
              p.off.copy(o.tipo === 'lana' ? new THREE.Vector3(rnd(-1.2, 1.2), -LH - 0.04, rnd(-0.6, 0.6)) : dir.multiplyScalar(RB * 0.98).add(new THREE.Vector3(rnd(-0.2, 0.2), 0, rnd(-0.2, 0.3))));
              break;
            }
          }
        } else if (p.estado === 'vuela' || p.estado === 'pegado') {
          if (Math.abs(carga(p.de)) < 2) { p.estado = 'cae'; p.vy = 0; return; }
          const meta = p.de.p.clone().add(p.off);
          if (p.estado === 'vuela') { p.k = Math.min(1, p.k + dt * 3); p.m.position.lerpVectors(p.desde, meta, suave(p.k)); p.m.rotation.x = p.k * 1.3; if (p.k >= 1) p.estado = 'pegado'; }
          else p.m.position.copy(meta);
        } else if (p.estado === 'cae') {
          p.vy -= G * dt; p.m.position.y += p.vy * dt;
          if (p.m.position.y <= MESA + 0.02) { p.m.position.y = MESA + 0.02; p.estado = 'mesa'; p.de = null; p.m.rotation.x = 0; }
        }
      });
    },
    salir() { des.forEach(x => x.dispose()); if (app.letreros) app.letreros.esferas = null; app.extra.globo = null; },
    caja() { return new THREE.Box3().setFromObject(raiz); },
  };
  return escena;
}
